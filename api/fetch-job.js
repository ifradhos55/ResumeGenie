function decodeEntities(str) {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function htmlToCleanText(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<(header|footer|nav|aside)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<(h[1-6]|p|div|section|article|tr|br)[^>]*>/gi, '\n')
      .replace(/<li[^>]*>/gi, '\n- ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function extractJobPostingJsonLd(html) {
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const items = Array.isArray(parsed)
        ? parsed
        : parsed['@graph']
          ? parsed['@graph']
          : [parsed];

      for (const item of items) {
        const type = item?.['@type'];
        const isJob =
          type === 'JobPosting' ||
          (Array.isArray(type) && type.includes('JobPosting'));
        if (isJob && item.description) {
          const title = item.title || '';
          const company = item.hiringOrganization?.name || '';
          const location =
            item.jobLocation?.address?.addressLocality ||
            (Array.isArray(item.jobLocation)
              ? item.jobLocation[0]?.address?.addressLocality
              : '') ||
            '';
          const desc = htmlToCleanText(String(item.description));
          const header = [title, company, location].filter(Boolean).join(' — ');
          return {
            title,
            company,
            text: header ? `${header}\n\n${desc}` : desc
          };
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { url } = req.body || {};
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Please provide a valid URL.' });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url.trim());
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('Invalid protocol');
    }
  } catch {
    return res.status(400).json({ error: 'Invalid URL. Use a full http(s):// job link.' });
  }

  const userFirecrawlKey = req.headers['x-firecrawl-api-key'];
  const firecrawlKey =
    (typeof userFirecrawlKey === 'string' && userFirecrawlKey.trim()) ||
    process.env.FIRECRAWL_API_KEY ||
    process.env.VITE_FIRECRAWL_API_KEY;

  // 1. Try Firecrawl if configured
  if (firecrawlKey) {
    try {
      const fcRes = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${firecrawlKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: parsedUrl.toString(),
          formats: ['markdown'],
          onlyMainContent: true
        })
      });

      if (fcRes.ok) {
        const fcData = await fcRes.json();
        const md = fcData?.data?.markdown;
        if (md && md.trim().length > 80) {
          return res.status(200).json({
            text: md.trim(),
            title: fcData?.data?.metadata?.title || '',
            source: 'firecrawl'
          });
        }
      }
    } catch (err) {
      console.warn('Firecrawl scrape failed, falling back to direct fetch:', err?.message);
    }
  }

  // 2. Direct server-side fetch + JSON-LD / HTML extraction fallback
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(parsedUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return res.status(502).json({
        error: `Could not fetch URL (HTTP ${response.status}). Some sites block automated requests — try pasting the job description directly.`
      });
    }

    const html = await response.text();

    // Prefer structured JobPosting JSON-LD if available
    const structured = extractJobPostingJsonLd(html);
    if (structured && structured.text.length > 100) {
      return res.status(200).json({
        text: structured.text.slice(0, 20000),
        title: structured.title,
        company: structured.company,
        source: 'json-ld'
      });
    }

    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const pageTitle = titleMatch ? decodeEntities(titleMatch[1]).trim() : '';

    // Try <main> or <article> first for cleaner output
    const mainMatch =
      html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
      html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
    const cleaned = htmlToCleanText(mainMatch ? mainMatch[1] : html);

    if (!cleaned || cleaned.length < 80) {
      return res.status(422).json({
        error:
          'This page appears to be dynamically rendered or gated. Paste the job description directly or add a Firecrawl API key in Settings.'
      });
    }

    return res.status(200).json({
      text: cleaned.slice(0, 20000),
      title: pageTitle,
      source: 'direct'
    });
  } catch (err) {
    return res.status(502).json({
      error:
        err?.name === 'AbortError'
          ? 'Timed out fetching the job URL. Try pasting the job description directly.'
          : err?.message || 'Failed to fetch job description from URL.'
    });
  }
}
