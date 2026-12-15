const ALLOWED_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-2.0-flash'
]);

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const hasServerGeminiKey = Boolean(
      process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY
    );
    const hasServerFirecrawlKey = Boolean(
      process.env.FIRECRAWL_API_KEY || process.env.VITE_FIRECRAWL_API_KEY
    );
    return res.status(200).json({
      ok: true,
      hasServerGeminiKey,
      hasServerFirecrawlKey
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const userKey = req.headers['x-gemini-api-key'];
  const apiKey =
    (typeof userKey === 'string' && userKey.trim()) ||
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY;

  if (!apiKey || apiKey === 'your_actual_key_here' || apiKey === 'your_gemini_api_key_here') {
    return res.status(401).json({
      error: 'Missing Gemini API key. Add GEMINI_API_KEY in Vercel or enter your key in Settings.'
    });
  }

  const { model = 'gemini-2.5-flash', payload } = req.body || {};

  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Missing request payload.' });
  }

  const safeModel = ALLOWED_MODELS.has(model) ? model : 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${safeModel}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error?.message || `Gemini API Error (${upstream.status})`,
        details: data?.error || null
      });
    }

    return res.status(200).json(data);
  } catch (err) {
    console.error('Gemini proxy error:', err);
    return res.status(502).json({
      error: err?.message || 'Failed to reach Gemini API.'
    });
  }
}
