const MAX_TEXT_LENGTH = 1500;
const MAX_REQUESTS_PER_MINUTE = 15;
const TTS_MODELS = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
  'gemini-2.5-flash-preview-tts',
  'gemini-3.1-flash-tts-preview',
];
const requestsByClient = new Map();

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
};

function json(response, status, body) {
  response.status(status).json(body);
}

function getClientKey(request) {
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return request.socket?.remoteAddress || 'anonymous';
}

function isRateLimited(clientKey) {
  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (requestsByClient.get(clientKey) || []).filter((ts) => ts >= windowStart);
  if (recent.length >= MAX_REQUESTS_PER_MINUTE) {
    requestsByClient.set(clientKey, recent);
    return true;
  }
  recent.push(now);
  requestsByClient.set(clientKey, recent);
  return false;
}

function wrapPcm16ToWavBase64(pcmBase64, sampleRate = 24000) {
  const pcmBuffer = Buffer.from(pcmBase64, 'base64');
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20);  // PCM format
  header.writeUInt16LE(1, 22);  // Mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(2, 32);  // Block align
  header.writeUInt16LE(16, 34); // Bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]).toString('base64');
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return json(response, 405, { error: 'Method not allowed.' });
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    return json(response, 503, { error: 'Assistant service is not configured.' });
  }

  const clientKey = getClientKey(request);
  if (isRateLimited(clientKey)) {
    return json(response, 429, { error: 'Too many messages. Please wait a minute and try again.' });
  }

  try {
    const body = typeof request.body === 'string'
      ? JSON.parse(request.body || '{}')
      : (request.body || {});

    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      return json(response, 400, { error: 'Text is required for audio synthesis.' });
    }

    const cleanText = rawText.slice(0, MAX_TEXT_LENGTH);
    let lastError = 'Audio synthesis failed.';

    for (const model of TTS_MODELS) {
      const geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Read the following veterinary guidance clearly and naturally:\n\n${cleanText}` }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          }),
        },
      );

      const rawResp = await geminiResponse.text();
      let payload = null;
      try {
        payload = rawResp ? JSON.parse(rawResp) : null;
      } catch {
        payload = null;
      }

      const inlineData = payload?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (geminiResponse.ok && inlineData?.data) {
        const mimeType = String(inlineData.mimeType || 'audio/wav');
        if (mimeType.includes('audio/L16') || mimeType.includes('pcm')) {
          const rateMatch = mimeType.match(/rate=(\d+)/);
          const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
          return json(response, 200, {
            data: {
              audioData: wrapPcm16ToWavBase64(inlineData.data, sampleRate),
              mimeType: 'audio/wav',
              modelUsed: model,
            },
          });
        }
        return json(response, 200, {
          data: {
            audioData: inlineData.data,
            mimeType,
            modelUsed: model,
          },
        });
      }

      lastError = payload?.error?.message || `HTTP ${geminiResponse.status}`;
      if (geminiResponse.status !== 404 && geminiResponse.status !== 503 && geminiResponse.status !== 429) {
        break;
      }
    }

    throw new Error(lastError);
  } catch (error) {
    console.error('TTS synthesis failed:', error);
    return json(response, 502, { error: 'Audio playback failed.' });
  }
}
