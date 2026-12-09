const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const MAX_REQUESTS_PER_MINUTE = 15;
const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/aac',
]);
const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
const requestsByClient = new Map();

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (Devanagari script)',
  ur: 'Urdu (Urdu script)',
  pa: 'Punjabi (Gurmukhi script)',
  kn: 'Kannada (Kannada script)',
  ta: 'Tamil (Tamil script)',
  te: 'Telugu (Telugu script)',
  ml: 'Malayalam (Malayalam script)',
  mr: 'Marathi (Devanagari script)',
  bn: 'Bengali (Bengali script)',
  gu: 'Gujarati (Gujarati script)',
  or: 'Odia (Odia script)',
  as: 'Assamese (Assamese script)',
  bho: 'Bhojpuri (Devanagari script)',
};

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '3mb',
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

function sanitizeAudioMime(rawMime) {
  if (typeof rawMime !== 'string') return '';
  const base = rawMime.split(';')[0].trim().toLowerCase();
  return ALLOWED_AUDIO_MIME_TYPES.has(base) ? base : '';
}

function parseChatResponse(payload) {
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Assistant returned an empty response.');
  }

  const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (typeof parsed.reply === 'string' && parsed.reply.trim()) {
      return {
        transcript: typeof parsed.transcript === 'string' ? parsed.transcript.trim() : undefined,
        reply: parsed.reply.trim(),
      };
    }
  } catch {
    // Fallback to plain text if JSON wasn't emitted
  }
  return { reply: cleaned };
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

    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
    const language = typeof body.language === 'string' && LANGUAGE_NAMES[body.language] ? body.language : 'en';
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const audioData = typeof body.audioData === 'string' ? body.audioData.trim() : '';
    const audioMimeType = sanitizeAudioMime(body.audioMimeType);

    if (!message && !audioData) {
      return json(response, 400, { error: 'Please enter a message or record voice input.' });
    }

    if (audioData) {
      if (!audioMimeType || audioData.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(audioData)) {
        return json(response, 400, { error: 'Unsupported audio format.' });
      }
      const audioBytes = Buffer.from(audioData, 'base64');
      if (audioBytes.length === 0 || audioBytes.length > MAX_AUDIO_BYTES) {
        return json(response, 413, { error: 'Voice recording is too long. Please keep recordings under 2 MB.' });
      }
    }

    const targetLanguage = LANGUAGE_NAMES[language];
    const systemPrompt = `You are a helpful, empathetic Livestock Veterinary Consultant assisting farmers and animal caretakers.

STRICT MEDICAL SAFETY RULES (MUST ALWAYS FOLLOW):
1. NEVER directly prescribe, name, or recommend any specific medication, drug, antibiotic, injection, or dosage, and NEVER instruct the farmer to administer medical treatment directly themselves.
2. ALWAYS clearly outline:
   - **Probable Causes:** Likely reasons or conditions that could explain the described signs.
   - **Possible Care & Treatment Paths to Discuss:** Safe general supportive hygiene/isolation/hydration observations AND what diagnostic checks or treatment approaches a veterinarian may evaluate or perform (without naming or prescribing specific medicines/dosages).
   - **Veterinary Confirmation:** Always advise confirming any diagnosis and treatment plan with a qualified/licensed veterinarian before taking medical action (and advise urgent vet care for severe red flags like high fever, inability to stand, severe bleeding, or breathing distress).
3. Keep answers clear, structured, practical, and easy for farmers to read.
4. LANGUAGE RULE:
   - Automatically detect the language of the user's typed or spoken message (including Romanized regional text such as "Mere janwar ko bukhar hai" -> Hindi, or any Indian regional language in native or Roman script).
   - Reply strictly in the **native script** of the language the user used (e.g., Devanagari for Hindi/Marathi/Bhojpuri, Gurmukhi for Punjabi, Perso-Arabic for Urdu, Tamil/Telugu/Kannada/Malayalam/Bengali/Gujarati/Odia/Assamese scripts).
   - Only use ${targetLanguage} as the fallback if the user's message is in English or the language is ambiguous.
5. Return ONLY valid JSON matching this schema (no markdown code fences):
${audioData
  ? '{ "transcript": "Exact transcription of what the user said in their voice message", "reply": "Your structured veterinary consultant response" }'
  : '{ "reply": "Your structured veterinary consultant response" }'}`;

    const contents = [];
    for (const turn of history) {
      if (!turn || typeof turn.text !== 'string' || !turn.text.trim()) continue;
      contents.push({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text.trim().slice(0, 1500) }],
      });
    }

    const currentParts = [];
    if (audioData) {
      currentParts.push({ inline_data: { mime_type: audioMimeType, data: audioData } });
      currentParts.push({
        text: message || `Transcribe the spoken livestock question accurately in ${targetLanguage} and answer it following all veterinary consultant rules.`,
      });
    } else {
      currentParts.push({ text: message });
    }
    contents.push({ role: 'user', parts: currentParts });

    const configuredModel = process.env.GEMINI_MODEL?.trim();
    const candidateModels = configuredModel
      ? [configuredModel, ...DEFAULT_MODELS.filter((m) => m !== configuredModel)]
      : DEFAULT_MODELS;

    let geminiPayload = null;
    let lastError = 'Assistant service failed.';

    for (const model of candidateModels) {
      const geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { response_mime_type: 'application/json' },
          }),
        },
      );

      const rawGeminiText = await geminiResponse.text();
      try {
        geminiPayload = rawGeminiText ? JSON.parse(rawGeminiText) : null;
      } catch {
        geminiPayload = null;
      }

      if (geminiResponse.ok && geminiPayload && !geminiPayload?.error) {
        break;
      }

      lastError = geminiPayload?.error?.message || rawGeminiText?.slice(0, 200) || `HTTP ${geminiResponse.status}`;
      geminiPayload = null;
      if (geminiResponse.status !== 404 && geminiResponse.status !== 503 && geminiResponse.status !== 429) {
        break;
      }
    }

    if (!geminiPayload) {
      throw new Error(lastError);
    }

    const parsed = parseChatResponse(geminiPayload);
    return json(response, 200, { data: parsed });
  } catch (error) {
    console.error('Vet chatbot request failed:', error);
    return json(response, 502, { error: 'Veterinary assistant is temporarily unavailable.' });
  }
}
