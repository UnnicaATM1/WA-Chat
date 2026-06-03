// Runner de campanha — injeta WPP uma vez, loop simples com delay real

function getRandom(min, max) {
  if (min >= max) return min;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Mapa de aliases PT-BR → chave interna do objeto contact
const KEY_ALIASES = {
  nome:     'name',
  cidade:   'city',
  telefone: 'number',
  phone:    'number',
  fone:     'number',
};

function replaceKeyMarkers(text, contact) {
  if (!text) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (key === 'RANDOM') return String(Math.random()).slice(2, 8);
    const lower  = key.toLowerCase();
    const mapped = KEY_ALIASES[lower] || lower;
    // tenta: chave original → lowercase → alias mapeado → ''
    return contact[key] || contact[lower] || contact[mapped] || '';
  });
}

class CampaignRunner {
  constructor() {
    this.state   = 'idle';
    this.results = [];
    this._onProgress = null;
    this._onComplete  = null;
    this._pauseResolvers = [];
  }

  onProgress(fn) { this._onProgress = fn; }
  onComplete(fn)  { this._onComplete  = fn; }

  _progress(index, total, contact, status, detail = '') {
    const item = { index, total, contact, status, detail, ts: Date.now() };
    this.results.push(item);
    if (this._onProgress) this._onProgress(item);
  }

  pause()  {
    if (this.state === 'running') this.state = 'paused';
  }
  resume() {
    if (this.state === 'paused') {
      this.state = 'running';
      this._pauseResolvers.forEach(r => r());
      this._pauseResolvers = [];
    }
  }
  stop() {
    this.state = 'stopped';
    this._pauseResolvers.forEach(r => r());
    this._pauseResolvers = [];
  }

  async _waitResume() {
    while (this.state === 'paused') {
      await new Promise(r => this._pauseResolvers.push(r));
    }
  }

  // ── Entry point ───────────────────────────────────────────────

  async start(config) {
    const {
      contacts       = [],
      messages       = [],
      delayFrom      = 3,
      delayTo        = 8,
      safeMode       = false,
      blockList      = [],
      disableLinkPreview = false,
    } = config;

    this.state   = 'running';
    this.results = [];

    const engine      = window.waEngine;
    const blockSet    = new Set(blockList.map(n => n.replace(/\D/g, '')));
    const filledMsgs  = messages.filter(m => m && (m.text || m.files?.length || m.polls?.length));
    const total       = contacts.length;

    if (!filledMsgs.length) {
      alert('Configure ao menos uma mensagem antes de iniciar.');
      this.state = 'idle';
      return;
    }

    // ── Injeta WPP uma única vez ──────────────────────────────

    this._progress(0, total, null, 'info', 'Injetando WPP...');
    const injected = await engine.inject();
    if (!injected) {
      this._progress(0, total, null, 'error', 'WPP não iniciou. Abra o WhatsApp Web e faça login.');
      this.state = 'idle';
      if (this._onComplete) this._onComplete(this.results);
      return;
    }

    const auth = await engine.isAuthenticated().catch(() => false);
    if (!auth) {
      this._progress(0, total, null, 'error', 'Faça login no WhatsApp Web antes de iniciar.');
      this.state = 'idle';
      if (this._onComplete) this._onComplete(this.results);
      return;
    }

    this._progress(0, total, null, 'info', `WPP ativo — iniciando ${total} contatos...`);

    // ── Loop de envio ─────────────────────────────────────────

    for (let i = 0; i < total; i++) {
      if (this.state === 'stopped') break;
      await this._waitResume();

      const contact = contacts[i];
      const rawNum  = String(contact.number || contact).replace(/[+\s \-\/\\()，]/g, '');

      // Block list
      if (blockSet.has(rawNum)) {
        this._progress(i + 1, total, contact, 'blocked', `${rawNum} — bloqueado`);
        continue;
      }

      // Normalização BR/AR via WPP (não bloqueia se falhar)
      let number = rawNum;
      if (rawNum.startsWith('55') || rawNum.startsWith('54')) {
        const q = await engine.queryExists(rawNum).catch(() => null);
        if (q) number = q.replace(/\D/g, '');
      }

      // Safe Mode
      if (safeMode) {
        const exists = await engine.chatExists(number).catch(() => false);
        if (!exists) {
          this._progress(i + 1, total, contact, 'safemode', `${number} — sem chat (SafeMode)`);
          continue;
        }
      }

      // Seleciona 1 mensagem aleatória dentre as preenchidas
      const toSend = [filledMsgs[Math.floor(Math.random() * filledMsgs.length)]];

      // Envia
      let success = true;
      for (const msg of toSend) {
        if (this.state === 'stopped') break;

        try {
          const text = replaceKeyMarkers(msg.text || '', contact);

          if (msg.files?.length) {
            for (const file of msg.files) {
              await engine.sendFile(number, file.base64, file.name, text, file.type);
            }
          } else if (text) {
            await engine.sendText(number, text, { linkPreview: !disableLinkPreview });
          }

          if (msg.polls?.length) {
            for (const poll of msg.polls) {
              await engine.sendPoll(number, poll.name, poll.choices);
              await new Promise(r => setTimeout(r, 500));
            }
          }

          // Delay entre mensagens do mesmo contato (multi-slot)
          if (toSend.length > 1) {
            await new Promise(r => setTimeout(r, getRandom(800, 2000)));
          }

        } catch (e) {
          success = false;
          console.error('[Campaign] Erro enviando para', number, ':', e.message);
        }
      }

      this._progress(i + 1, total, contact, success ? 'success' : 'failed', number);

      // Delay entre contatos
      if (i < total - 1 && this.state === 'running') {
        const ms = getRandom(delayFrom * 1000, delayTo * 1000);
        this._progress(i + 1, total, contact, 'info',
          `Aguardando ${(ms / 1000).toFixed(1)}s antes do próximo...`);
        await new Promise(r => setTimeout(r, ms));
      }
    }

    this.state = 'idle';
    if (this._onComplete) this._onComplete(this.results);
    this._generateReport();
  }

  // ── Relatório HTML ────────────────────────────────────────────

  _generateReport() {
    const byStatus = k => this.results.filter(r => r.status === k).length;
    const success  = byStatus('success');
    const failed   = byStatus('failed');
    const blocked  = byStatus('blocked');
    const safemode = byStatus('safemode');

    const rows = this.results
      .filter(r => r.status !== 'info')
      .map(r => `<tr class="${r.status}">
        <td>${r.index}</td>
        <td>${r.detail || r.contact?.number || '—'}</td>
        <td>${r.contact?.name || '—'}</td>
        <td><span class="badge">${r.status}</span></td>
        <td>${new Date(r.ts).toLocaleTimeString('pt-BR')}</td>
      </tr>`).join('');

    const html = `<!DOCTYPE html><html lang="pt-BR">
<head><meta charset="UTF-8"><title>Relatório WA Chat</title>
<style>
  body{font-family:Inter,sans-serif;background:#0f0f1a;color:#e8eaf0;margin:0;padding:24px}
  h1{color:#25D366}
  .stats{display:flex;gap:16px;margin:20px 0;flex-wrap:wrap}
  .stat{background:#1a1a2e;border:1px solid #2a3550;border-radius:8px;padding:16px 24px;text-align:center}
  .stat .n{font-size:28px;font-weight:700}
  .stat .l{font-size:11px;color:#8892a4;text-transform:uppercase}
  table{width:100%;border-collapse:collapse;background:#16213e;border-radius:8px;overflow:hidden}
  th{padding:10px 14px;background:#1a1a2e;text-align:left;font-size:11px;color:#5a6478;text-transform:uppercase}
  td{padding:9px 14px;border-bottom:1px solid #2a3550;font-size:13px;color:#8892a4}
  .badge{padding:2px 10px;border-radius:20px;font-size:11px;font-weight:500}
  .success .badge{background:rgba(37,211,102,.15);color:#25D366}
  .failed  .badge{background:rgba(255,71,87,.15);color:#ff4757}
  .blocked .badge{background:rgba(90,100,120,.2);color:#8892a4}
  .safemode .badge{background:rgba(255,165,2,.15);color:#ffa502}
</style></head>
<body>
  <h1>WA Chat — Relatório</h1>
  <p style="color:#5a6478">${new Date().toLocaleString('pt-BR')}</p>
  <div class="stats">
    <div class="stat"><div class="n" style="color:#25D366">${success}</div><div class="l">Enviados</div></div>
    <div class="stat"><div class="n" style="color:#ff4757">${failed}</div><div class="l">Falhos</div></div>
    <div class="stat"><div class="n" style="color:#8892a4">${blocked}</div><div class="l">Bloqueados</div></div>
    <div class="stat"><div class="n" style="color:#ffa502">${safemode}</div><div class="l">SafeMode</div></div>
    <div class="stat"><div class="n">${this.results.filter(r=>r.status!=='info').length}</div><div class="l">Total</div></div>
  </div>
  <table>
    <thead><tr><th>#</th><th>Número</th><th>Nome</th><th>Status</th><th>Hora</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body></html>`;

    const blob = new Blob([html], { type: 'text/html' });
    window.open(URL.createObjectURL(blob), '_blank');
  }
}

window.CampaignRunner  = CampaignRunner;   // classe disponível para o scheduler
window.campaignRunner  = new CampaignRunner();
