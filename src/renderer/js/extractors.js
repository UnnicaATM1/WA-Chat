// Páginas de Extração — Google Maps, Email/Web, Contatos WA

// ── Helpers ────────────────────────────────────────────────────

function makeTable(columns, rows, emptyMsg = 'Nenhum dado ainda.') {
  if (!rows.length) {
    return `<div class="empty-state" style="padding:24px"><p>${emptyMsg}</p></div>`;
  }
  const header = columns.map((c) => `<th>${c.label}</th>`).join('');
  const body = rows
    .map(
      (r) =>
        `<tr>${columns
          .map((c) => `<td style="${c.style || ''}">${r[c.key] || '—'}</td>`)
          .join('')}</tr>`
    )
    .join('');
  return `<div class="table-wrap"><table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function statusBar(text, type = 'info') {
  const colors = {
    info: 'var(--info)',
    success: 'var(--accent)',
    warning: 'var(--warning)',
    error: 'var(--danger)',
    running: 'var(--warning)',
  };
  return `<div style="padding:8px 12px;background:rgba(79,195,247,0.08);border:1px solid rgba(79,195,247,0.2);border-radius:6px;font-size:12px;color:${colors[type]}">${text}</div>`;
}

// ── Google Maps Extractor ─────────────────────────────────────

registerPage('gmap-extractor', async (container) => {
  let gmapResults = [];
  let isRunning = false;
  let gmapWv = null;
  let pollInterval = null;

  const render = () => {
    container.innerHTML = `
      <div class="page-header">
        <h1>Extrator Google Maps</h1>
        <p>Extraia dados de negócios do Google Maps — nome, telefone, avaliação, endereço, website</p>
      </div>
      <div style="display:grid;grid-template-columns:340px 1fr;height:calc(100vh - var(--titlebar-height) - 73px);overflow:hidden">

        <!-- Painel esquerdo -->
        <div style="padding:20px;border-right:1px solid var(--border);overflow-y:auto;display:flex;flex-direction:column;gap:14px">
          <div class="card" style="margin:0">
            <div class="card-title">Queries de Busca</div>
            <p style="font-size:12px;color:var(--text-secondary);margin-bottom:8px">Uma busca por linha. Ex: <em>restaurantes em São Paulo SP</em></p>
            <textarea class="form-textarea" id="gmap-queries" style="min-height:120px"
              placeholder="padarias em São Paulo SP&#10;restaurantes em Rio de Janeiro RJ&#10;dentistas em Curitiba PR"></textarea>
            <label class="form-label" style="margin-top:10px;display:flex;align-items:center;gap:6px">
              <input type="checkbox" id="gmap-grab-email" />
              Extrair e-mails dos websites (mais lento)
            </label>
          </div>

          <div class="card" style="margin:0">
            <div class="card-title">Velocidade</div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Delay de scroll (ms)</label>
              <input class="form-input" id="gmap-scroll-delay" type="number" value="4000" min="1000" max="15000" />
              <p style="font-size:11px;color:var(--text-muted);margin-top:4px">Mais baixo = mais rápido mas menos resultados</p>
            </div>
          </div>

          <button class="btn btn-primary" id="btn-gmap-start" style="justify-content:center;padding:10px" ${isRunning ? 'disabled' : ''}>
            ${isRunning ? '⏳ Extraindo...' : '▶ Iniciar Extração'}
          </button>
          <button class="btn btn-danger" id="btn-gmap-stop" style="justify-content:center;padding:8px" ${!isRunning ? 'disabled' : ''}>
            ⏹ Parar
          </button>

          <div id="gmap-status"></div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-ghost" id="btn-gmap-export" style="flex:1;justify-content:center;font-size:12px" ${!gmapResults.length ? 'disabled' : ''}>
              ⬇ Exportar CSV
            </button>
            <button class="btn btn-ghost" id="btn-gmap-to-sender" style="flex:1;justify-content:center;font-size:12px" ${!gmapResults.length ? 'disabled' : ''}>
              → Envio Individual
            </button>
          </div>

          <div style="font-size:12px;color:var(--text-muted);padding:8px 0">
            Resultados: <strong style="color:var(--text-primary)" id="gmap-count">${gmapResults.length}</strong>
          </div>
        </div>

        <!-- Painel direito: webview + tabela -->
        <div style="display:flex;flex-direction:column;overflow:hidden">
          <div style="display:flex;border-bottom:1px solid var(--border);background:var(--bg-card)">
            <button class="pill active" id="tab-webview" style="border-radius:0;padding:8px 16px">🗺 Mapa</button>
            <button class="pill" id="tab-results" style="border-radius:0;padding:8px 16px">📋 Resultados (${gmapResults.length})</button>
          </div>
          <div id="gmap-panel-webview" style="flex:1;display:flex;flex-direction:column">
            <webview
              id="gmap-webview"
              src="https://www.google.com/maps"
              style="flex:1;border:none;background:#fff;"
              useragent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
              partition="persist:gmap-session"
            ></webview>
          </div>
          <div id="gmap-panel-results" style="flex:1;overflow-y:auto;padding:16px;display:none">
            <div id="gmap-results-table">
              <div class="empty-state"><p>Inicie uma extração para ver resultados aqui.</p></div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Tabs
    document.getElementById('tab-webview')?.addEventListener('click', () => {
      document.getElementById('gmap-panel-webview').style.display = 'flex';
      document.getElementById('gmap-panel-results').style.display = 'none';
      document.getElementById('tab-webview').classList.add('active');
      document.getElementById('tab-results').classList.remove('active');
    });
    document.getElementById('tab-results')?.addEventListener('click', () => {
      document.getElementById('gmap-panel-webview').style.display = 'none';
      document.getElementById('gmap-panel-results').style.display = 'block';
      document.getElementById('tab-webview').classList.remove('active');
      document.getElementById('tab-results').classList.add('active');
      renderResultsTable();
    });

    gmapWv = document.getElementById('gmap-webview');

    // ── Start ────────────────────────────────────────────────
    document.getElementById('btn-gmap-start')?.addEventListener('click', async () => {
      const queriesRaw = document.getElementById('gmap-queries')?.value?.trim();
      if (!queriesRaw) return alert('Adicione pelo menos uma query de busca.');
      const queries = queriesRaw.split('\n').map((q) => q.trim()).filter(Boolean);
      const scrollDelay = Number(document.getElementById('gmap-scroll-delay')?.value) || 4000;
      const grabEmail = document.getElementById('gmap-grab-email')?.checked;

      isRunning = true;
      gmapResults = [];
      render();

      const statusEl = document.getElementById('gmap-status');
      if (statusEl) statusEl.innerHTML = statusBar('Iniciando extração...', 'running');

      await runGmapExtraction(queries, scrollDelay, grabEmail, statusEl);
    });

    // ── Stop ─────────────────────────────────────────────────
    document.getElementById('btn-gmap-stop')?.addEventListener('click', () => {
      isRunning = false;
      if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
      const statusEl = document.getElementById('gmap-status');
      if (statusEl) statusEl.innerHTML = statusBar(`Parado. ${gmapResults.length} resultados coletados.`, 'warning');
      render();
    });

    // ── Export ────────────────────────────────────────────────
    document.getElementById('btn-gmap-export')?.addEventListener('click', async () => {
      if (!gmapResults.length) return;
      await window.api.extractor.exportCsv(gmapResults, 'GMapData.csv');
    });

    // ── Send to Single Sender ─────────────────────────────────
    document.getElementById('btn-gmap-to-sender')?.addEventListener('click', () => {
      const lines = gmapResults
        .filter((r) => r.phone)
        .map((r) => `${r.phone.replace(/\D/g, '')}, ${r.name}`)
        .join('\n');
      if (!lines) return alert('Nenhum resultado com telefone para importar.');
      navigate('single-sender');
      setTimeout(() => {
        const inp = document.getElementById('contacts-input');
        if (inp) {
          inp.value = lines;
          inp.dispatchEvent(new Event('input'));
        }
      }, 300);
    });
  };

  function renderResultsTable() {
    const el = document.getElementById('gmap-results-table');
    if (!el) return;
    el.innerHTML = makeTable(
      [
        { key: 'name', label: 'Nome' },
        { key: 'phone', label: 'Telefone', style: 'font-family:monospace' },
        { key: 'rating', label: 'Nota' },
        { key: 'category', label: 'Categoria' },
        { key: 'address', label: 'Endereço' },
        { key: 'website', label: 'Website' },
        { key: 'email', label: 'E-mail' },
      ],
      gmapResults,
      'Nenhum resultado ainda.'
    );
    document.getElementById('tab-results').textContent = `📋 Resultados (${gmapResults.length})`;
  }

  async function runGmapExtraction(queries, scrollDelay, grabEmail, statusEl) {
    const { GMAP_SEARCH_SCRIPT, GMAP_START_EXTRACT, GMAP_GET_RESULTS } = await import('./gmapScripts.js').catch(() => null) || {};

    for (let qi = 0; qi < queries.length; qi++) {
      if (!isRunning) break;
      const query = queries[qi];
      if (statusEl) statusEl.innerHTML = statusBar(`Query ${qi + 1}/${queries.length}: "${query}"...`, 'running');

      // Navega para Google Maps com a busca
      const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(query)}`;
      gmapWv.src = searchUrl;

      // Aguarda carregar
      await new Promise((resolve) => {
        const onLoad = async () => {
          gmapWv.removeEventListener('did-finish-load', onLoad);
          await sleep(3000); // espera resultados renderizarem
          resolve();
        };
        gmapWv.addEventListener('did-finish-load', onLoad);
      });

      if (!isRunning) break;

      // Injeta script de extração com scroll
      const script = `
(function() {
  window.__wmExtractorResults = [];
  window.__wmExtractorDone = false;
  const scrollDelay = ${scrollDelay};
  const feed = document.querySelector('div[role="feed"], .m6QErb[aria-label]');
  if (!feed) { window.__wmExtractorDone = true; return; }
  const seen = new Set();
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
      const spans = [...item.querySelectorAll('.W4Efsd:first-child span')].map(s => s.textContent.trim()).filter(t => t && t !== '·');
      const category = spans[0] || '';
      const address = spans[spans.length-1] || '';
      const website = item.querySelector('a[href^="http"]')?.href || '';
      window.__wmExtractorResults.push({ name: key, phone: '', rating, reviews, category, address, website, email: '', lat: '', lng: '', query: ${JSON.stringify(query)} });
    });
  }
  let scrolls = 0;
  function doScroll() {
    processVisible();
    feed.scrollTop += 600;
    scrolls++;
    const end = document.querySelector('.HlvSq, .qjESne');
    if (end || scrolls > 60) { window.__wmExtractorDone = true; return; }
    setTimeout(doScroll, scrollDelay);
  }
  setTimeout(doScroll, 1000);
})()`;

      await gmapWv.executeJavaScript(script).catch(() => {});

      // Polling para coletar resultados
      await new Promise((resolve) => {
        pollInterval = setInterval(async () => {
          try {
            const raw = await gmapWv.executeJavaScript(
              'JSON.stringify({ results: window.__wmExtractorResults || [], done: !!window.__wmExtractorDone })'
            );
            const data = JSON.parse(raw);

            // Merge novos resultados
            for (const item of data.results) {
              const exists = gmapResults.find((r) => r.name === item.name && r.query === item.query);
              if (!exists) gmapResults.push(item);
            }

            const countEl = document.getElementById('gmap-count');
            if (countEl) countEl.textContent = gmapResults.length;
            document.getElementById('tab-results').textContent = `📋 Resultados (${gmapResults.length})`;
            if (statusEl) statusEl.innerHTML = statusBar(`Extraindo query ${qi + 1}/${queries.length}... ${gmapResults.length} encontrados`, 'running');

            if (data.done || !isRunning) {
              clearInterval(pollInterval);
              pollInterval = null;
              resolve();
            }
          } catch {
            clearInterval(pollInterval);
            pollInterval = null;
            resolve();
          }
        }, 2000);
      });
    }

    // Email scraping pós-extração
    if (isRunning && grabEmail) {
      const withWebsite = gmapResults.filter((r) => r.website && !r.email);
      if (withWebsite.length > 0) {
        if (statusEl) statusEl.innerHTML = statusBar(`Extraindo e-mails de ${withWebsite.length} websites...`, 'running');
        const urls = withWebsite.map((r) => r.website);

        window.api.extractor.onEmailProgress(({ done, total, email, url }) => {
          const item = gmapResults.find((r) => r.website === url);
          if (item) item.email = email;
          if (statusEl) statusEl.innerHTML = statusBar(`E-mails: ${done}/${total}`, 'running');
        });

        await window.api.extractor.emailBatch(urls, 5);
      }
    }

    isRunning = false;
    if (statusEl) statusEl.innerHTML = statusBar(`Concluído! ${gmapResults.length} resultados extraídos.`, 'success');
    render();
    renderResultsTable();
  }

  render();
});

// ── Email / Web Extractor ─────────────────────────────────────

registerPage('email-extractor', async (container) => {
  let results = [];
  let isRunning = false;

  const render = () => {
    container.innerHTML = `
      <div class="page-header">
        <h1>Extrator de E-mails</h1>
        <p>Extrai e-mails de websites com 2 estágios: página principal → página de contato</p>
      </div>
      <div style="display:grid;grid-template-columns:320px 1fr;height:calc(100vh - var(--titlebar-height) - 73px);overflow:hidden">

        <div style="padding:20px;border-right:1px solid var(--border);overflow-y:auto;display:flex;flex-direction:column;gap:14px">
          <div class="card" style="margin:0">
            <div class="card-title">URLs para Extrair</div>
            <p style="font-size:12px;color:var(--text-secondary);margin-bottom:8px">Uma URL por linha</p>
            <textarea class="form-textarea" id="email-urls" style="min-height:180px"
              placeholder="https://empresa1.com.br&#10;https://empresa2.com.br&#10;https://empresa3.com"></textarea>
            <span id="url-count" style="font-size:11px;color:var(--text-muted);margin-top:4px;display:block">0 URLs</span>
          </div>

          <div class="card" style="margin:0">
            <div class="card-title">Configurações</div>
            <div class="form-group" style="margin-bottom:8px">
              <label class="form-label">Requisições paralelas (1-10)</label>
              <input class="form-input" id="email-concurrency" type="number" value="5" min="1" max="10" />
            </div>
          </div>

          <button class="btn btn-primary" id="btn-email-start" style="justify-content:center;padding:10px" ${isRunning ? 'disabled' : ''}>
            ${isRunning ? '⏳ Extraindo...' : '▶ Iniciar'}
          </button>

          <div id="email-progress-box" style="display:${isRunning ? 'block' : 'none'}">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px">
              <span style="font-size:12px;color:var(--text-secondary)">Progresso</span>
              <span id="email-progress-text" style="font-size:12px;font-weight:600;color:var(--text-primary)">0 / 0</span>
            </div>
            <div style="background:var(--bg-primary);border-radius:4px;height:6px;overflow:hidden">
              <div id="email-progress-bar" style="height:100%;background:var(--accent);transition:width .3s;width:0%"></div>
            </div>
          </div>

          <div id="email-status"></div>

          <div style="display:flex;gap:8px">
            <button class="btn btn-ghost" id="btn-email-export" style="flex:1;justify-content:center;font-size:12px" ${!results.length ? 'disabled' : ''}>
              ⬇ Exportar CSV
            </button>
          </div>

          <div style="font-size:12px;color:var(--text-muted)">
            Total: <strong style="color:var(--text-primary)" id="email-count">${results.length}</strong> |
            Com e-mail: <strong style="color:var(--accent)" id="email-with-count">${results.filter((r) => r.email).length}</strong>
          </div>
        </div>

        <div style="padding:20px;overflow-y:auto">
          <div id="email-results-table">
            <div class="empty-state"><p>Inicie uma extração para ver resultados.</p></div>
          </div>
        </div>
      </div>
    `;

    const urlsTextarea = document.getElementById('email-urls');
    urlsTextarea?.addEventListener('input', () => {
      const n = urlsTextarea.value.split('\n').filter((l) => l.trim()).length;
      const el = document.getElementById('url-count');
      if (el) el.textContent = `${n} URL${n !== 1 ? 's' : ''}`;
    });

    renderEmailTable();

    document.getElementById('btn-email-start')?.addEventListener('click', async () => {
      const urlsRaw = document.getElementById('email-urls')?.value?.trim();
      if (!urlsRaw) return alert('Adicione URLs para extrair.');
      const urls = urlsRaw.split('\n').map((u) => u.trim()).filter(Boolean);
      const concurrency = Number(document.getElementById('email-concurrency')?.value) || 5;

      isRunning = true;
      results = urls.map((u) => ({ url: u, email: '', status: 'pending' }));
      render();

      const statusEl = document.getElementById('email-status');

      window.api.extractor.onEmailProgress(({ done, total, email, url }) => {
        const item = results.find((r) => r.url === url);
        if (item) { item.email = email; item.status = 'done'; }
        const pct = Math.round((done / total) * 100);
        const bar = document.getElementById('email-progress-bar');
        const text = document.getElementById('email-progress-text');
        const cnt = document.getElementById('email-count');
        const withCnt = document.getElementById('email-with-count');
        if (bar) bar.style.width = `${pct}%`;
        if (text) text.textContent = `${done} / ${total}`;
        if (cnt) cnt.textContent = results.length;
        if (withCnt) withCnt.textContent = results.filter((r) => r.email).length;
        if (statusEl) statusEl.innerHTML = statusBar(`Processando... ${done}/${total}`, 'running');
        renderEmailTable();
      });

      await window.api.extractor.emailBatch(urls, concurrency);

      isRunning = false;
      const found = results.filter((r) => r.email).length;
      if (statusEl) statusEl.innerHTML = statusBar(`Concluído! ${found} e-mails encontrados de ${urls.length} sites.`, 'success');
      render();
    });

    document.getElementById('btn-email-export')?.addEventListener('click', async () => {
      if (!results.length) return;
      await window.api.extractor.exportCsv(results, 'EmailData.csv');
    });
  };

  function renderEmailTable() {
    const el = document.getElementById('email-results-table');
    if (!el) return;
    el.innerHTML = makeTable(
      [
        { key: 'url', label: 'Website', style: 'max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' },
        { key: 'email', label: 'E-mail', style: 'color:var(--accent);font-family:monospace' },
        { key: 'status', label: 'Status' },
      ],
      results,
      'Nenhum resultado ainda.'
    );
  }

  render();
});

// ── WA Contacts/Groups Extractor ──────────────────────────────

registerPage('wa-extractor', async (container) => {
  let waResults = [];
  let extractMode = 'contacts';

  const render = () => {
    container.innerHTML = `
      <div class="page-header">
        <h1>Extrator WhatsApp</h1>
        <p>Extraia contatos, grupos e membros de grupos via WPP</p>
      </div>
      <div style="display:grid;grid-template-columns:300px 1fr;height:calc(100vh - var(--titlebar-height) - 73px);overflow:hidden">

        <div style="padding:20px;border-right:1px solid var(--border);overflow-y:auto;display:flex;flex-direction:column;gap:14px">
          <div class="card" style="margin:0">
            <div class="card-title">Tipo de Extração</div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${[
                ['contacts', '👥 Contatos Salvos'],
                ['groups', '📢 Meus Grupos'],
                ['group-members', '👤 Membros de um Grupo'],
                ['chats', '💬 Chats Ativos'],
              ]
                .map(
                  ([val, label]) =>
                    `<label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding:8px;border-radius:6px;border:1px solid ${extractMode === val ? 'var(--accent)' : 'var(--border)'};background:${extractMode === val ? 'var(--accent-glow)' : 'transparent'}">
                      <input type="radio" name="wa-mode" value="${val}" ${extractMode === val ? 'checked' : ''} style="accent-color:var(--accent)" />
                      <span style="font-size:13px;color:${extractMode === val ? 'var(--accent)' : 'var(--text-secondary)'}">${label}</span>
                    </label>`
                )
                .join('')}
            </div>
          </div>

          <div class="card" id="group-id-box" style="margin:0;display:${extractMode === 'group-members' ? 'block' : 'none'}">
            <div class="card-title">ID do Grupo</div>
            <input class="form-input" id="wa-group-id" placeholder="120363000000000000@g.us" />
            <p style="font-size:11px;color:var(--text-muted);margin-top:4px">Ou cole o link de convite do grupo</p>
          </div>

          <div id="wa-status"></div>

          <button class="btn btn-primary" id="btn-wa-extract" style="justify-content:center;padding:10px">
            ▶ Extrair
          </button>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-ghost" id="btn-wa-export" style="flex:1;justify-content:center;font-size:12px" ${!waResults.length ? 'disabled' : ''}>
              ⬇ Exportar CSV
            </button>
            <button class="btn btn-ghost" id="btn-wa-to-sender" style="flex:1;justify-content:center;font-size:12px" ${!waResults.length ? 'disabled' : ''}>
              → Envio Individual
            </button>
          </div>

          <div style="font-size:12px;color:var(--text-muted)">
            Extraídos: <strong style="color:var(--text-primary)" id="wa-count">${waResults.length}</strong>
          </div>

          <div style="background:rgba(255,165,2,0.08);border:1px solid rgba(255,165,2,0.2);border-radius:6px;padding:10px;font-size:11px;color:var(--warning)">
            ⚠️ O WhatsApp Web deve estar aberto e conectado na página lateral.
          </div>
        </div>

        <div style="padding:20px;overflow-y:auto">
          <div id="wa-results-table">
            <div class="empty-state"><p>Selecione um modo e clique em Extrair.</p></div>
          </div>
        </div>
      </div>
    `;

    // Mode radio change
    document.querySelectorAll('input[name="wa-mode"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        extractMode = e.target.value;
        const groupBox = document.getElementById('group-id-box');
        if (groupBox) groupBox.style.display = extractMode === 'group-members' ? 'block' : 'none';
        document.querySelectorAll('label[for]').forEach((l) => l.classList.remove('selected'));
      });
    });

    renderWaTable();

    document.getElementById('btn-wa-extract')?.addEventListener('click', async () => {
      const statusEl = document.getElementById('wa-status');

      // Verifica se WPP está ativo e autenticado
      if (statusEl) statusEl.innerHTML = statusBar('Verificando conexão WA...', 'running');
      const wppAlive = await window.waEngine.exec(`typeof WPP !== 'undefined' && !!WPP.isInjected`).catch(() => false);
      if (!wppAlive) {
        if (statusEl) statusEl.innerHTML = statusBar('⚠️ WPP não está ativo. Abra WhatsApp Web, faça login e clique em "⚡ Injetar WPP".', 'error');
        return;
      }
      const auth = await window.waEngine.isAuthenticated().catch(() => false);
      if (!auth) {
        if (statusEl) statusEl.innerHTML = statusBar('⚠️ Conta não autenticada. Escaneie o QR code no WhatsApp Web primeiro.', 'error');
        return;
      }

      if (statusEl) statusEl.innerHTML = statusBar('Extraindo...', 'running');

      try {
        let script = '';
        if (extractMode === 'contacts') {
          script = `
            JSON.stringify(
              (await WPP.contact.list()).slice(0, 2000).map(c => ({
                number: c.id._serialized.replace('@c.us',''),
                name: c.name || c.pushname || '',
                isMyContact: !!c.isMyContact,
                isWAContact: !!c.isUser,
              }))
            )`;
        } else if (extractMode === 'groups') {
          script = `
            JSON.stringify(
              (await WPP.group.list()).map(g => ({
                groupId: g.id._serialized,
                name: g.name || '',
                participants: g.groupMetadata?.participants?.length || 0,
                description: g.groupMetadata?.desc || '',
              }))
            )`;
        } else if (extractMode === 'group-members') {
          const groupId = document.getElementById('wa-group-id')?.value?.trim();
          if (!groupId) { if (statusEl) statusEl.innerHTML = statusBar('Informe o ID do grupo.', 'error'); return; }
          script = `
            JSON.stringify(
              ((await WPP.group.getParticipants(${JSON.stringify(groupId)})) || []).map(p => ({
                number: p.id._serialized.replace('@c.us',''),
                name: p.name || p.pushname || '',
                isAdmin: !!p.isAdmin,
              }))
            )`;
        } else if (extractMode === 'chats') {
          script = `
            JSON.stringify(
              (await WPP.chat.list()).slice(0, 1000).map(c => ({
                number: c.id._serialized.replace(/@.*/,''),
                name: c.name || c.formattedTitle || '',
                isGroup: !!c.isGroup,
                unread: c.unreadCount || 0,
                lastMsgTime: c.t ? new Date(c.t * 1000).toLocaleString('pt-BR') : '',
              }))
            )`;
        }

        const raw = await window.waEngine.exec(script);
        waResults = JSON.parse(raw) || [];
        const countEl = document.getElementById('wa-count');
        if (countEl) countEl.textContent = waResults.length;
        if (statusEl) statusEl.innerHTML = statusBar(`${waResults.length} itens extraídos!`, 'success');
        renderWaTable();
      } catch (e) {
        console.error('[WA Extractor]', e);
        if (statusEl) statusEl.innerHTML = statusBar(`Erro: ${e.message}. WPP está injetado?`, 'error');
      }
    });

    document.getElementById('btn-wa-export')?.addEventListener('click', async () => {
      if (!waResults.length) return;
      await window.api.extractor.exportCsv(waResults, 'WA_Extract.csv');
    });

    document.getElementById('btn-wa-to-sender')?.addEventListener('click', () => {
      const lines = waResults
        .filter((r) => r.number && !r.isGroup)
        .map((r) => `${r.number}, ${r.name || ''}`)
        .join('\n');
      if (!lines) return alert('Nenhum contato individual para importar.');
      navigate('single-sender');
      setTimeout(() => {
        const inp = document.getElementById('contacts-input');
        if (inp) {
          inp.value = lines;
          inp.dispatchEvent(new Event('input'));
        }
      }, 300);
    });
  };

  function renderWaTable() {
    const el = document.getElementById('wa-results-table');
    if (!el || !waResults.length) return;
    const colMaps = {
      contacts: [
        { key: 'number', label: 'Número', style: 'font-family:monospace' },
        { key: 'name', label: 'Nome' },
        { key: 'isMyContact', label: 'Contato Salvo' },
        { key: 'isWAContact', label: 'No WA' },
      ],
      groups: [
        { key: 'groupId', label: 'ID do Grupo', style: 'font-family:monospace;font-size:11px' },
        { key: 'name', label: 'Nome' },
        { key: 'participants', label: 'Participantes' },
        { key: 'description', label: 'Descrição' },
      ],
      'group-members': [
        { key: 'number', label: 'Número', style: 'font-family:monospace' },
        { key: 'name', label: 'Nome' },
        { key: 'isAdmin', label: 'Admin' },
      ],
      chats: [
        { key: 'number', label: 'Número/ID', style: 'font-family:monospace' },
        { key: 'name', label: 'Nome' },
        { key: 'isGroup', label: 'Grupo' },
        { key: 'unread', label: 'Não Lidas' },
        { key: 'lastMsgTime', label: 'Última Mensagem' },
      ],
    };
    el.innerHTML = makeTable(colMaps[extractMode] || colMaps.contacts, waResults);
  }

  render();
});

// sleep é definido em waEngine.js (escopo global compartilhado)
