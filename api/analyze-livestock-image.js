const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_REQUESTS_PER_MINUTE = 10;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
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

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (Devanagari)',
  ur: 'Urdu',
  pa: 'Punjabi (Gurmukhi)',
  kn: 'Kannada',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  mr: 'Marathi',
  bn: 'Bengali',
  gu: 'Gujarati',
  or: 'Odia',
  as: 'Assamese',
  bho: 'Bhojpuri (Devanagari)',
};

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeSeverity(value) {
  return ['mild', 'moderate', 'severe'].includes(value) ? value : 'moderate';
}

function normalizeBbox(bbox) {
  if (!Array.isArray(bbox) || bbox.length !== 4) return [20, 20, 40, 40];
  const x = clampNumber(bbox[0], 2, 85, 20);
  const y = clampNumber(bbox[1], 2, 85, 20);
  const w = clampNumber(bbox[2], 8, 96 - x, 30);
  const h = clampNumber(bbox[3], 8, 96 - y, 30);
  return [Math.round(x), Math.round(y), Math.round(w), Math.round(h)];
}

function parseGeminiResponse(payload) {
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof rawText !== 'string') {
    throw new Error('Gemini returned no analysis result.');
  }

  const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (!Number.isFinite(Number(parsed.bcsScore)) || !Number.isFinite(Number(parsed.overallScore))) {
    throw new Error('Gemini returned an invalid analysis result.');
  }

  const anomalies = Array.isArray(parsed.anomalies)
    ? parsed.anomalies.map((ano, idx) => ({
        id: typeof ano?.id === 'string' && ano.id.trim() ? ano.id : `ANO-${idx + 1}`,
        label: typeof ano?.label === 'string' && ano.label.trim() ? ano.label.trim() : 'Observed Anomaly',
        confidence: clampNumber(ano?.confidence, 0.1, 1, 0.8),
        severity: normalizeSeverity(ano?.severity),
        description: typeof ano?.description === 'string' && ano.description.trim() ? ano.description.trim() : '',
        bbox: normalizeBbox(ano?.bbox),
      }))
    : [];

  return {
    observedSubject: typeof parsed.observedSubject === 'string' ? parsed.observedSubject.trim() : 'Livestock',
    conditionSummary: typeof parsed.conditionSummary === 'string' ? parsed.conditionSummary.trim() : 'Routine visual check',
    diseaseRisk: ['none', 'low', 'moderate', 'high', 'critical'].includes(parsed.diseaseRisk) ? parsed.diseaseRisk : 'low',
    bcsScore: Number(clampNumber(parsed.bcsScore, 1, 9, 3).toFixed(2)),
    overallScore: Math.round(clampNumber(parsed.overallScore, 0, 100, 80)),
    lamenessRisk: ['low', 'moderate', 'high'].includes(parsed.lamenessRisk) ? parsed.lamenessRisk : 'low',
    anomalies,
    recommendations: Array.isArray(parsed.recommendations)
      ? parsed.recommendations.filter((r) => typeof r === 'string' && r.trim().length > 0)
      : [],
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

    const body = typeof request.body === 'string'
      ? JSON.parse(request.body || '{}')
      : (request.body || {});
    const { imageData, mimeType, species, animalName, language } = body;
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

    const targetLanguage = LANGUAGE_NAMES[language] || 'English';
    const contextHint = species || animalName
      ? `Patient context: species=${species || 'livestock'}, name=${animalName || 'unknown'}.`
      : '';

    const prompt = `You are an expert veterinary triage and livestock disease vision system.
Carefully inspect this image for visible livestock health issues or diseases (such as Lumpy Skin Disease nodules, Foot-and-Mouth Disease oral/hoof vesicles, mastitis udder swelling/erythema, foot rot, ringworm/dermatitis, pinkeye/ocular or nasal discharge, mange/ticks, bloat, dehydration, trauma, or body condition issues).
${contextHint}
Write all human-readable text values ("observedSubject", "conditionSummary", "anomalies[].label", "anomalies[].description", "recommendations[]") in ${targetLanguage}, keeping any medicine/drug names clear.
If the image is NOT an animal/livestock or is completely unclear, set "overallScore": 50, "diseaseRisk": "low", "conditionSummary" explaining the image is unclear or not livestock, and empty "anomalies".
Return ONLY valid JSON matching this exact structure (no markdown code fences):
{
  "observedSubject": "Short animal species/breed description",
  "conditionSummary": "Primary condition or suspected disease, or 'Healthy / No visible disease signs'",
  "diseaseRisk": ("none", "low", "moderate", "high", or "critical"),
  "bcsScore": (number 1-9, Body Condition Score),
  "overallScore": (number 0-100),
  "lamenessRisk": ("low", "moderate", or "high"),
  "anomalies": [{
    "id": "ANO-1",
    "label": "Short finding or symptom name",
    "confidence": (number 0-1),
    "severity": ("mild", "moderate", or "severe"),
    "description": "Detailed veterinary observation",
    "bbox": [xPercent, yPercent, widthPercent, heightPercent]
  }],
  "recommendations": ["string array of practical farmer/vet next steps"]
}`;

    const configuredModel = process.env.GEMINI_MODEL?.trim();
    const candidateModels = configuredModel
      ? [configuredModel, ...DEFAULT_MODELS.filter((m) => m !== configuredModel)]
      : DEFAULT_MODELS;

    let geminiPayload = null;
    let modelUsed = candidateModels[0];
    let lastError = 'Image analysis service failed.';

    for (const model of candidateModels) {
      modelUsed = model;
      const geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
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

    const analysis = parseGeminiResponse(geminiPayload);
    return json(response, 200, { data: { ...analysis, modelUsed } });
  } catch (error) {
    console.error('Livestock image analysis failed:', error);
    return json(response, 502, { error: 'Image analysis is temporarily unavailable.' });
  }
}
