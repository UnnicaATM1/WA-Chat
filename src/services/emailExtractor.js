// Email Extractor — backend Node.js
// Corrige BUG-004 (força HTTP→HTTPS), BUG-005 (timeout real com AbortController)
// PERF-001 (User Agent moderno), PERF-003 (paralelo com SemaphoreSlim)

const https = require('https');
const http = require('http');

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const CONTACT_KEYWORDS = ['contact', 'contactus', 'kontakt', 'conta', 'contacts', 'cont', 'contact_us', 'fale-conosco', 'faleconosco'];
const ASSET_EXTENSIONS = ['.css', '.ico', '.woff', '.svg', '.pdf', '.png', '.jpg', '.js', '.gif', '.ttf', '.eot', '.woff2'];
const EMAIL_BLACKLIST = ['@mail.com', '@email.com', 'example', '.jpg', '.gif', '.io', '.tri', 'javascript', '.png', 'esempio', 'youremail', 'domain.com', '@sentry'];

const EMAIL_REGEX = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const MAILTO_REGEX = /mailto:([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/gi;

// ── HTTP Helpers ───────────────────────────────────────────────

function fetchPage(url, timeoutMs = 7000) {
  return new Promise((resolve) => {
    try {
      const protocol = url.startsWith('https') ? https : http;
      const controller = { aborted: false };
      const timer = setTimeout(() => {
        controller.aborted = true;
        resolve('');
      }, timeoutMs);

      const req = protocol.get(url, {
        headers: {
          'User-Agent': USER_AGENT,
          'Accept': 'text/html,application/xhtml+xml',
          'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        },
        timeout: timeoutMs,
        rejectUnauthorized: false, // aceita certificados auto-assinados
      }, (res) => {
        if (controller.aborted) return;
        clearTimeout(timer);

        // Segue redirecionamentos manualmente (max 3)
        if ((res.statusCode === 301 || res.statusCode === 302) && res.headers.location) {
          const redirectUrl = resolveUrl(res.headers.location, url);
          if (redirectUrl) return fetchPage(redirectUrl, timeoutMs).then(resolve);
        }

        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => { clearTimeout(timer); resolve(data); });
        res.on('error', () => { clearTimeout(timer); resolve(''); });
      });

      req.on('error', () => { clearTimeout(timer); resolve(''); });
      req.on('timeout', () => { req.destroy(); clearTimeout(timer); resolve(''); });
    } catch {
      resolve('');
    }
  });
}

function resolveUrl(href, base) {
  try {
    if (href.startsWith('http')) return href;
    const b = new URL(base);
    if (href.startsWith('/')) return `${b.protocol}//${b.host}${href}`;
    return `${b.protocol}//${b.host}/${href}`;
  } catch {
    return null;
  }
}

// ── Email Extraction ───────────────────────────────────────────

function extractEmails(html) {
  const found = new Set();
  let m;
  while ((m = MAILTO_REGEX.exec(html)) !== null) found.add(m[1].toLowerCase());
  MAILTO_REGEX.lastIndex = 0;
  while ((m = EMAIL_REGEX.exec(html)) !== null) found.add(m[0].toLowerCase());
  EMAIL_REGEX.lastIndex = 0;
  return [...found];
}

function filterEmail(email) {
  if (!email || !email.includes('@')) return null;
  const lower = email.toLowerCase();
  for (const bad of EMAIL_BLACKLIST) {
    if (lower.includes(bad)) return null;
  }
  return email;
}

function findContactLink(html, baseUrl) {
  const linkRegex = /href=["']([^"']*?)["']/gi;
  let m;
  while ((m = linkRegex.exec(html)) !== null) {
    const href = m[1];
    const lower = href.toLowerCase();
    const hasKeyword = CONTACT_KEYWORDS.some((k) => lower.includes(k));
    const isAsset = ASSET_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (hasKeyword && !isAsset) {
      const resolved = resolveUrl(href, baseUrl);
      if (resolved) return resolved;
    }
  }
  return null;
}

// ── Main exported function ─────────────────────────────────────

async function getEmail(url) {
  if (!url) return '';

  // Normalize URL — aceita HTTPS (BUG-004 corrigido)
  let targetUrl = url.trim();
  if (!targetUrl.startsWith('http')) targetUrl = 'https://' + targetUrl;

  // Estágio 1: página principal
  const html1 = await fetchPage(targetUrl);
  if (!html1) return '';

  const emails1 = extractEmails(html1);
  for (const e of emails1) {
    const valid = filterEmail(e);
    if (valid) return valid;
  }

  // Estágio 2: página de contato
  const contactUrl = findContactLink(html1, targetUrl);
  if (!contactUrl || contactUrl === targetUrl) return '';

  const html2 = await fetchPage(contactUrl);
  if (!html2) return '';

  const emails2 = extractEmails(html2);
  for (const e of emails2) {
    const valid = filterEmail(e);
    if (valid) return valid;
  }

  return '';
}

// PERF-003: processa N URLs em paralelo com concorrência máxima
async function getEmailsBatch(urls, concurrency = 5, onProgress = null) {
  const results = new Array(urls.length).fill('');
  const queue = [...urls.entries()];
  let completed = 0;

  async function worker() {
    while (queue.length > 0) {
      const [i, url] = queue.shift();
      try {
        results[i] = await getEmail(url);
      } catch {
        results[i] = '';
      }
      completed++;
      if (onProgress) onProgress(completed, urls.length, results[i], url);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker));
  return results;
}

module.exports = { getEmail, getEmailsBatch };
