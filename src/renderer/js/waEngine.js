// Motor WA — usa BrowserView via IPC (window.api.wa.exec)

class WaEngine {
  constructor() {
    this.sessionId = 'default';
    this.isInjected = false;
    this._wppScript = null;
    this._statusListeners = [];
  }

  setSession(sessionId) {
    if (this.sessionId !== sessionId) this.isInjected = false;
    this.sessionId = sessionId || 'default';
  }

  // Mantém compatibilidade com código antigo que usava setWebview
  setWebview() {}
  get webview() { return true; }

  onStatus(fn) { this._statusListeners.push(fn); }
  _emit(status, detail = '') {
    this._statusListeners.forEach((fn) => fn({ status, detail }));
  }

  // ── Exec ─────────────────────────────────────────────────────

  async exec(code) {
    return window.api.wa.exec(code, this.sessionId);
  }

  // ── Injection ─────────────────────────────────────────────────

  async _loadScript() {
    if (this._wppScript) return;
    const resp = await fetch('./js/wppconnect-wa.js');
    this._wppScript = await resp.text();
  }

  async inject() {
    try {
      await this._loadScript();
      await this.exec(this._wppScript);
      const ok = await this._waitForWPP();
      if (ok) {
        this.isInjected = true;
        this._emit('injected', 'WPP pronto');
      }
      return ok;
    } catch (e) {
      console.error('[WaEngine] inject error:', e);
      return false;
    }
  }

  async ensureInjected() {
    const alive = await this.exec(`typeof WPP !== 'undefined' && !!WPP.isInjected`).catch(() => false);
    if (!alive) {
      this.isInjected = false;
      return this.inject();
    }
    return true;
  }

  async _waitForWPP(timeoutMs = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ready = await this.exec(`typeof WPP !== 'undefined' && !!WPP.isInjected`).catch(() => false);
      if (ready) return true;
      await sleep(1000);
    }
    return false;
  }

  // ── Connection ────────────────────────────────────────────────

  async isAuthenticated() {
    return this.exec(`WPP.conn.isAuthenticated()`).catch(() => false);
  }

  async waitForLogin(timeoutMs = 120000) {
    this._emit('waiting_login', 'Aguardando login...');
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (!this.isInjected) await this.inject();
      const auth = await this.isAuthenticated();
      if (auth) { this._emit('authenticated', 'Autenticado'); return true; }
      await sleep(2000);
    }
    return false;
  }

  // ── Number utils ──────────────────────────────────────────────

  normalizeNumber(raw) {
    return String(raw).replace(/[+\s \-\/\\()，]/g, '');
  }

  async queryExists(number) {
    try {
      const result = await this.exec(
        `WPP.contact.queryExists(${JSON.stringify(number + '@c.us')})`
      );
      return result?.id?._serialized?.replace('@c.us', '') || null;
    } catch { return null; }
  }

  async chatExists(number) {
    try {
      return await this.exec(`WPP.chat.exists(${JSON.stringify(number + '@c.us')})`);
    } catch { return false; }
  }

  // ── Sending ───────────────────────────────────────────────────

  async sendText(number, text, options = {}) {
    const chatId = number.includes('@') ? number : number + '@c.us';
    const opts = JSON.stringify({ linkPreview: options.linkPreview !== false, ...options });
    return this.exec(
      `WPP.chat.sendTextMessage(${JSON.stringify(chatId)}, ${JSON.stringify(text)}, ${opts})`
    );
  }

  async sendImage(number, base64, caption = '', mimeType = 'image/jpeg') {
    const chatId = number.includes('@') ? number : number + '@c.us';
    const dataUri = base64.startsWith('data:') ? base64 : `data:${mimeType};base64,${base64}`;
    return this.exec(`WPP.chat.sendFileMessage(${JSON.stringify(chatId)}, ${JSON.stringify(dataUri)}, { type: 'image', caption: ${JSON.stringify(caption)} })`);
  }

  async sendFile(number, base64, filename, caption = '', mimeType = 'application/octet-stream') {
    const chatId = number.includes('@') ? number : number + '@c.us';
    const dataUri = base64.startsWith('data:') ? base64 : `data:${mimeType};base64,${base64}`;
    return this.exec(`WPP.chat.sendFileMessage(${JSON.stringify(chatId)}, ${JSON.stringify(dataUri)}, { type: 'document', filename: ${JSON.stringify(filename)}, caption: ${JSON.stringify(caption)} })`);
  }

  async sendAudio(number, base64) {
    const chatId = number.includes('@') ? number : number + '@c.us';
    const dataUri = base64.startsWith('data:') ? base64 : `data:audio/ogg;base64,${base64}`;
    return this.exec(`WPP.chat.sendFileMessage(${JSON.stringify(chatId)}, ${JSON.stringify(dataUri)}, { type: 'audio' })`);
  }

  async sendPoll(number, pollName, choices) {
    const chatId = number.includes('@') ? number : number + '@c.us';
    return this.exec(`WPP.chat.sendPollMessage(${JSON.stringify(chatId)}, ${JSON.stringify(pollName)}, ${JSON.stringify(choices)})`);
  }

  async sendLocation(number, lat, lng, name = '', address = '') {
    const chatId = number.includes('@') ? number : number + '@c.us';
    return this.exec(`WPP.chat.sendLocationMessage(${JSON.stringify(chatId)}, { lat: ${lat}, lng: ${lng}, name: ${JSON.stringify(name)}, address: ${JSON.stringify(address)} })`);
  }
}

window.waEngine = new WaEngine();
