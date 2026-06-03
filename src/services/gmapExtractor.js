// Google Maps Extractor — script injetado no webview do Google Maps

// Script que roda NO CONTEXTO do Google Maps (injetado via executeJavaScript)
const GMAP_INJECT_SCRIPT = `
(function() {
  if (window.__wmExtractorRunning) return 'already_running';
  window.__wmExtractorRunning = true;
  window.__wmExtractorResults = [];
  window.__wmExtractorDone = false;

  function extractCurrentCard() {
    try {
      const name = document.querySelector('h1.DUwDvf, h1[class*="fontHeadlineLarge"]')?.textContent?.trim() || '';
      const phone = document.querySelector('button[data-item-id^="phone"] .Io6YTe, [data-tooltip="Copiar número de telefone"] .Io6YTe, [aria-label*="phone"] .Io6YTe')?.textContent?.trim()
        || [...document.querySelectorAll('.rogA2c .Io6YTe, .CsEnBe .Io6YTe')].find(el => /^[+\\d\\s\\(\\)\\-]{7,}$/.test(el.textContent.trim()))?.textContent?.trim()
        || '';
      const rating = document.querySelector('.F7nice span[aria-hidden]')?.textContent?.trim() || '';
      const reviews = document.querySelector('.F7nice span[aria-label]')?.getAttribute('aria-label')?.match(/[\\d,.]+/)?.[0] || '';
      const category = document.querySelector('.DkEaL')?.textContent?.trim() || '';
      const address = [...document.querySelectorAll('.rogA2c .Io6YTe')].find(el => /\\d/.test(el.textContent) && !el.closest('[data-item-id^="phone"]'))?.textContent?.trim() || '';
      const website = document.querySelector('a[data-item-id="authority"] .Io6YTe, a[href*="http"][aria-label*="site"] .Io6YTe')?.textContent?.trim()
        || document.querySelector('a[data-item-id="authority"]')?.href || '';

      // Coordenadas da URL
      const urlMatch = location.href.match(/@(-?[\\d.]+),(-?[\\d.]+)/);
      const lat = urlMatch?.[1] || '';
      const lng = urlMatch?.[2] || '';

      return { name, phone, rating, reviews, category, address, website, lat, lng };
    } catch(e) {
      return null;
    }
  }

  // Observa mudanças na sidebar para capturar resultados da lista
  function observeResults(scrollDelay) {
    const resultList = document.querySelector('div[role="feed"], .m6QErb[aria-label]');
    if (!resultList) {
      setTimeout(() => observeResults(scrollDelay), 1000);
      return;
    }

    const seen = new Set();

    function processVisible() {
      const items = document.querySelectorAll('.Nv2PK, .bfdHYd');
      items.forEach(item => {
        const nameEl = item.querySelector('.qBF1Pd, .fontHeadlineSmall');
        if (!nameEl) return;
        const key = nameEl.textContent.trim();
        if (seen.has(key)) return;
        seen.add(key);

        const phone = '';
        const rating = item.querySelector('.MW4etd')?.textContent?.trim() || '';
        const reviews = item.querySelector('.UY7F9')?.textContent?.replace(/[()]/g,'').trim() || '';
        const category = item.querySelector('.W4Efsd span:last-child')?.textContent?.trim() || '';
        const address = [...item.querySelectorAll('.W4Efsd span')].map(s => s.textContent.trim()).filter(t => t && t !== '·').slice(-1)[0] || '';

        const data = { name: key, phone, rating, reviews, category, address, website: '', lat: '', lng: '' };
        window.__wmExtractorResults.push(data);

        // Sinaliza para o processo Electron
        if (window.__wmExtractorCallback) window.__wmExtractorCallback(data);
      });
    }

    // Scroll automático para carregar mais
    let scrollCount = 0;
    const maxScrolls = 50;

    function doScroll() {
      processVisible();
      resultList.scrollTop += resultList.clientHeight;
      scrollCount++;

      const endMsg = document.querySelector('.HlvSq, .m6QErb .OJgerd');
      if (endMsg || scrollCount >= maxScrolls) {
        window.__wmExtractorDone = true;
        if (window.__wmDoneCallback) window.__wmDoneCallback(window.__wmExtractorResults.length);
        return;
      }
      setTimeout(doScroll, scrollDelay || 4000);
    }

    setTimeout(doScroll, 1500);
  }

  return 'started';
})()
`;

const GMAP_SEARCH_SCRIPT = (query) => `
(function() {
  window.__wmExtractorResults = [];
  window.__wmExtractorDone = false;
  window.__wmExtractorRunning = false;
  const q = ${JSON.stringify(query)};
  const searchBox = document.querySelector('#searchboxinput');
  if (searchBox) {
    searchBox.value = q;
    searchBox.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#searchbox-searchbutton, button[aria-label="Pesquisar"], button[jsaction*="search"]')?.click();
    return 'searching';
  }
  location.href = 'https://www.google.com/maps/search/' + encodeURIComponent(q);
  return 'navigating';
})()
`;

const GMAP_START_EXTRACT = (scrollDelay) => `
(function() {
  ${GMAP_INJECT_SCRIPT.replace(/^.*\(function\(\)/, '').replace(/\}\)\(\)\s*$/, '')}

  window.__wmExtractorRunning = true;
  window.__wmExtractorResults = [];
  window.__wmExtractorDone = false;

  const seen = new Set();
  const scrollDelay = ${scrollDelay || 4000};

  function processVisible() {
    const items = document.querySelectorAll('.Nv2PK, .bfdHYd');
    items.forEach(item => {
      const nameEl = item.querySelector('.qBF1Pd, .fontHeadlineSmall');
      if (!nameEl) return;
      const key = nameEl.textContent.trim();
      if (seen.has(key) || !key) return;
      seen.add(key);

      const rating = item.querySelector('.MW4etd')?.textContent?.trim() || '';
      const reviews = item.querySelector('.UY7F9')?.textContent?.replace(/[()]/g,'').trim() || '';
      const category = [...item.querySelectorAll('.W4Efsd span')].map(s => s.textContent.trim()).filter(t => t && t !== '·')[0] || '';
      const allSpans = [...item.querySelectorAll('.W4Efsd span')].map(s => s.textContent.trim()).filter(Boolean);
      const address = allSpans.length > 1 ? allSpans[allSpans.length - 1] : '';

      const data = { name: key, phone: '', rating, reviews, category, address, website: '', lat: '', lng: '' };
      window.__wmExtractorResults.push(data);
    });
  }

  const feed = document.querySelector('div[role="feed"], .m6QErb[aria-label]');
  if (!feed) { window.__wmExtractorDone = true; return JSON.stringify({ error: 'feed_not_found' }); }

  let scrolls = 0;
  function scroll() {
    processVisible();
    feed.scrollTop += 600;
    scrolls++;
    const endMsg = document.querySelector('.HlvSq, .qjESne');
    if (endMsg || scrolls > 60) {
      window.__wmExtractorDone = true;
      return;
    }
    setTimeout(scroll, scrollDelay);
  }
  setTimeout(scroll, 1000);
  return JSON.stringify({ status: 'started' });
})()
`;

const GMAP_GET_RESULTS = `
JSON.stringify({
  results: window.__wmExtractorResults || [],
  done: !!window.__wmExtractorDone
})
`;

module.exports = { GMAP_SEARCH_SCRIPT, GMAP_START_EXTRACT, GMAP_GET_RESULTS };
