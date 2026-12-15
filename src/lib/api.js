const STORAGE_KEYS = {
  geminiKey: 'resumegenie_gemini_key',
  firecrawlKey: 'resumegenie_firecrawl_key'
};

export function getStoredKeys() {
  try {
    return {
      geminiKey: localStorage.getItem(STORAGE_KEYS.geminiKey) || '',
      firecrawlKey: localStorage.getItem(STORAGE_KEYS.firecrawlKey) || ''
    };
  } catch {
    return { geminiKey: '', firecrawlKey: '' };
  }
}

export function saveStoredKeys({ geminiKey, firecrawlKey }) {
  try {
    if (geminiKey?.trim()) {
      localStorage.setItem(STORAGE_KEYS.geminiKey, geminiKey.trim());
    } else {
      localStorage.removeItem(STORAGE_KEYS.geminiKey);
    }

    if (firecrawlKey?.trim()) {
      localStorage.setItem(STORAGE_KEYS.firecrawlKey, firecrawlKey.trim());
    } else {
      localStorage.removeItem(STORAGE_KEYS.firecrawlKey);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function checkServerCapabilities() {
  try {
    const res = await fetch('/api/gemini', { method: 'GET' });
    if (!res.ok) return { proxyAvailable: false, hasServerGeminiKey: false, hasServerFirecrawlKey: false };
    const data = await res.json();
    return {
      proxyAvailable: Boolean(data?.ok),
      hasServerGeminiKey: Boolean(data?.hasServerGeminiKey),
      hasServerFirecrawlKey: Boolean(data?.hasServerFirecrawlKey)
    };
  } catch {
    return { proxyAvailable: false, hasServerGeminiKey: false, hasServerFirecrawlKey: false };
  }
}

export function getEffectiveClientGeminiKey() {
  const { geminiKey } = getStoredKeys();
  const envKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (geminiKey) return geminiKey;
  if (envKey && envKey !== 'your_actual_key_here' && envKey !== 'your_gemini_api_key_here') {
    return envKey;
  }
  return '';
}

export async function callGemini({ model, payload, onCooldown }) {
  const clientKey = getEffectiveClientGeminiKey();
  const maxRetries = 3;
  const delays = [1000, 2000, 4000];

  const handleRateLimit = (errorMessage) => {
    const match = errorMessage.match(/Please retry in ([\d.]+)s/i);
    if (match && onCooldown) {
      onCooldown(model, Date.now() + parseFloat(match[1]) * 1000);
    }
  };

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      // 1. Try Vercel serverless proxy first (keeps server-side key secure)
      const headers = { 'Content-Type': 'application/json' };
      if (clientKey) headers['x-gemini-api-key'] = clientKey;

      let res = await fetch('/api/gemini', {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, payload })
      });

      // 2. If running in local `vite dev` without Vercel functions (404), fall back to direct API
      if (res.status === 404) {
        if (!clientKey) {
          throw new Error(
            'NO_API_KEY: Add your Gemini API key in Settings (or configure GEMINI_API_KEY on Vercel).'
          );
        }
        res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(clientKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }
        );
      }

      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;

      const errorMessage =
        typeof data?.error === 'string'
          ? data.error
          : data?.error?.message || `Gemini API Error (${res.status})`;

      if (res.status === 401 || res.status === 403 || errorMessage.includes('API key')) {
        throw new Error(`AUTH_ERROR: ${errorMessage}`);
      }

      if (res.status === 429 || errorMessage.toLowerCase().includes('quota')) {
        handleRateLimit(errorMessage);
        throw new Error(`RATE_LIMIT: ${errorMessage}`);
      }

      if (attempt === maxRetries - 1) throw new Error(errorMessage);
    } catch (err) {
      const msg = err?.message || '';
      if (
        msg.startsWith('NO_API_KEY:') ||
        msg.startsWith('AUTH_ERROR:') ||
        msg.startsWith('RATE_LIMIT:')
      ) {
        throw err;
      }
      if (attempt === maxRetries - 1) throw err;
    }

    await new Promise((r) => setTimeout(r, delays[attempt]));
  }
}

export async function fetchJobDescriptionFromUrl(url) {
  const { firecrawlKey } = getStoredKeys();
  const envFirecrawl = import.meta.env.VITE_FIRECRAWL_API_KEY || '';
  const effectiveFirecrawl = firecrawlKey || envFirecrawl;

  const headers = { 'Content-Type': 'application/json' };
  if (effectiveFirecrawl) headers['x-firecrawl-api-key'] = effectiveFirecrawl;

  const res = await fetch('/api/fetch-job', {
    method: 'POST',
    headers,
    body: JSON.stringify({ url: url.trim() })
  });

  // Fallback for local `vite dev` when `/api/fetch-job` isn't mounted
  if (res.status === 404) {
    if (effectiveFirecrawl) {
      const fcRes = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${effectiveFirecrawl}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: url.trim(),
          formats: ['markdown'],
          onlyMainContent: true
        })
      });
      const fcData = await fcRes.json().catch(() => ({}));
      if (fcRes.ok && fcData?.data?.markdown) {
        return {
          text: fcData.data.markdown,
          title: fcData?.data?.metadata?.title || '',
          source: 'firecrawl'
        };
      }
      throw new Error(fcData?.error || `Firecrawl Error (${fcRes.status})`);
    }
    throw new Error(
      'URL fetching requires Vercel deployment (for /api/fetch-job) or a Firecrawl API key in Settings. You can paste the job description directly below.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Failed to fetch URL (${res.status})`);
  }

  return data;
}
