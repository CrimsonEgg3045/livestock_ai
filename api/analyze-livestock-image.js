const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_REQUESTS_PER_MINUTE = 10;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const requestsByUser = new Map();

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '6mb',
    },
  },
};

function json(response, status, body) {
  response.status(status).json(body);
}

function isRateLimited(userId) {
  const now = Date.now();
  const windowStart = now - 60_000;
  const recentRequests = (requestsByUser.get(userId) || []).filter((timestamp) => timestamp >= windowStart);

  if (recentRequests.length >= MAX_REQUESTS_PER_MINUTE) {
    requestsByUser.set(userId, recentRequests);
    return true;
  }

  recentRequests.push(now);
  requestsByUser.set(userId, recentRequests);
  return false;
}

function parseGeminiResponse(payload) {
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== 'string') {
    throw new Error('Gemini returned no analysis result.');
  }

  const parsed = JSON.parse(text);
  if (!Number.isFinite(parsed.bcsScore) || !Number.isFinite(parsed.overallScore)) {
    throw new Error('Gemini returned an invalid analysis result.');
  }

  return {
    bcsScore: parsed.bcsScore,
    overallScore: parsed.overallScore,
    lamenessRisk: ['low', 'moderate', 'high'].includes(parsed.lamenessRisk) ? parsed.lamenessRisk : 'low',
    anomalies: Array.isArray(parsed.anomalies) ? parsed.anomalies : [],
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
  };
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return json(response, 405, { error: 'Method not allowed.' });
  }

  const authorization = request.headers.authorization;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY;

  if (!authorization?.startsWith('Bearer ')) {
    return json(response, 401, { error: 'Sign in before analyzing an image.' });
  }

  if (!supabaseUrl || !supabaseAnonKey || !geminiApiKey) {
    return json(response, 503, { error: 'Image analysis is not configured.' });
  }

  try {
    const sessionResponse = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: authorization,
      },
    });

    if (!sessionResponse.ok) {
      return json(response, 401, { error: 'Sign in before analyzing an image.' });
    }

    const sessionUser = await sessionResponse.json();
    if (!sessionUser?.id || isRateLimited(sessionUser.id)) {
      return json(response, 429, { error: 'Too many analysis requests. Please try again in a minute.' });
    }

    const { imageData, mimeType } = request.body || {};
    if (
      !ALLOWED_MIME_TYPES.has(mimeType)
      || typeof imageData !== 'string'
      || imageData.length % 4 !== 0
      || !/^[A-Za-z0-9+/]+={0,2}$/.test(imageData)
    ) {
      return json(response, 400, { error: 'Upload a JPEG, PNG, or WebP image.' });
    }

    const imageBytes = Buffer.from(imageData, 'base64');
    if (imageBytes.length === 0 || imageBytes.length > MAX_IMAGE_BYTES) {
      return json(response, 413, { error: 'Image must be smaller than 4 MB.' });
    }

    const prompt = `Analyze this livestock image. You are an expert veterinary AI.
Return ONLY valid JSON matching this exact structure, with no markdown formatting:
{
  "bcsScore": (number 1-9),
  "overallScore": (number 0-100),
  "lamenessRisk": ("low", "moderate", or "high"),
  "anomalies": [{
    "id": "ANO-X",
    "label": "Short name",
    "confidence": (number 0-1),
    "severity": ("mild", "moderate", or "severe"),
    "description": "Detailed explanation",
    "bbox": [20, 20, 30, 30]
  }],
  "recommendations": ["string array of actionable vet advice"]
}`;

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: imageData } },
            ],
          }],
          generationConfig: { response_mime_type: 'application/json' },
        }),
      },
    );

    const geminiPayload = await geminiResponse.json();
    if (!geminiResponse.ok || geminiPayload?.error) {
      throw new Error(geminiPayload?.error?.message || 'Image analysis service failed.');
    }

    return json(response, 200, { data: parseGeminiResponse(geminiPayload) });
  } catch (error) {
    console.error('Livestock image analysis failed:', error);
    return json(response, 502, { error: 'Image analysis is temporarily unavailable.' });
  }
}
