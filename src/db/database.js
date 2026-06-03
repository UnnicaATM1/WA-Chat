const path = require('path');
const fs = require('fs');
const { app } = require('electron');

class Database {
  constructor() {
    this.db = null;
    this.SQL = null;
    this.dbPath = path.join(app.getPath('userData'), 'wa-chat.db');
  }

  async init() {
    const initSqlJs = require('sql.js');
    this.SQL = await initSqlJs({
      locateFile: (file) =>
        path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', file),
    });

    if (fs.existsSync(this.dbPath)) {
      const buf = fs.readFileSync(this.dbPath);
      this.db = new this.SQL.Database(buf);
    } else {
      this.db = new this.SQL.Database();
    }

    this._createTables();
    this._seedDefaultSettings();
    this._persist();
    console.log(`[DB] Iniciado em: ${this.dbPath}`);
  }

  _persist() {
    const data = this.db.export();
    fs.writeFileSync(this.dbPath, Buffer.from(data));
  }

  _run(sql, params = []) {
    this.db.run(sql, params);
    this._persist();
  }

  _all(sql, params = []) {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  _get(sql, params = []) {
    const rows = this._all(sql, params);
    return rows[0] || null;
  }

  _createTables() {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT UNIQUE NOT NULL,
        session_name TEXT NOT NULL,
        is_default INTEGER DEFAULT 0,
        proxy_settings TEXT DEFAULT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS schedules (
        id TEXT PRIMARY KEY,
        schedule_name TEXT NOT NULL,
        json_string TEXT NOT NULL,
        type TEXT NOT NULL,
        day INTEGER NOT NULL,
        month INTEGER NOT NULL,
        year INTEGER NOT NULL,
        hour INTEGER NOT NULL,
        minutes INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING',
        result TEXT DEFAULT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS block_list (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        number TEXT UNIQUE NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS auto_reply_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trigger_word TEXT NOT NULL,
        response TEXT NOT NULL,
        session_id TEXT DEFAULT NULL,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
    this._persist();
  }

  _seedDefaultSettings() {
    const defaults = [
      ['browserType', '2'],
      ['selectedLanguage', 'pt-BR'],
      ['scollDelay', '4'],
      ['filterNumbersBeforeSending', 'false'],
      ['disableLinkPreview', 'false'],
    ];
    for (const [key, value] of defaults) {
      try {
        this.db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`, [key, value]);
      } catch (_) {}
    }
    this._persist();
  }

  // ── Sessions ─────────────────────────────────────────────────

  getSessions() {
    return this._all('SELECT * FROM sessions ORDER BY is_default DESC, session_name ASC');
  }

  createSession(name) {
    const id = `session_${Date.now()}`;
    this._run('INSERT INTO sessions (session_id, session_name) VALUES (?, ?)', [id, name]);
    const row = this._get('SELECT * FROM sessions WHERE session_id = ?', [id]);
    return row;
  }

  deleteSession(id) {
    this._run('DELETE FROM sessions WHERE id = ?', [id]);
    return true;
  }

  // ── Schedules ─────────────────────────────────────────────────

  getSchedules() {
    return this._all('SELECT * FROM schedules ORDER BY year, month, day, hour, minutes');
  }

  createSchedule(data) {
    const id = `sched_${Date.now()}`;
    this._run(
      `INSERT INTO schedules (id, schedule_name, json_string, type, day, month, year, hour, minutes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
      [id, data.schedule_name, data.json_string, data.type,
       data.day, data.month, data.year, data.hour, data.minutes]
    );
    return { id, ...data };
  }

  deleteSchedule(id) {
    this._run('DELETE FROM schedules WHERE id = ?', [id]);
    return true;
  }

  updateScheduleStatus(id, status, result = null) {
    this._run('UPDATE schedules SET status = ?, result = ? WHERE id = ?', [status, result, id]);
    return true;
  }

  getPendingSchedules() {
    return this._all(`SELECT * FROM schedules WHERE status = 'PENDING'`);
  }

  // ── Block list ────────────────────────────────────────────────

  getBlockList() {
    return this._all('SELECT * FROM block_list ORDER BY id DESC');
  }

  addToBlockList(number) {
    const normalized = number.replace(/[+\s\-\/\\()，]/g, '');
    try {
      this._run('INSERT OR IGNORE INTO block_list (number) VALUES (?)', [normalized]);
    } catch (_) {}
    const row = this._get('SELECT * FROM block_list WHERE number = ?', [normalized]);
    return row;
  }

  removeFromBlockList(id) {
    this._run('DELETE FROM block_list WHERE id = ?', [id]);
    return true;
  }

  isBlocked(number) {
    const normalized = number.replace(/[+\s\-\/\\()，]/g, '');
    const row = this._get('SELECT 1 as found FROM block_list WHERE number = ?', [normalized]);
    return !!row;
  }

  // ── Auto-reply ────────────────────────────────────────────────

  getAutoReplyRules() {
    return this._all('SELECT * FROM auto_reply_rules ORDER BY id');
  }

  createAutoReplyRule(rule) {
    this._run(
      'INSERT INTO auto_reply_rules (trigger_word, response, session_id) VALUES (?, ?, ?)',
      [rule.trigger, rule.response, rule.session_id || null]
    );
    const row = this._get(
      'SELECT * FROM auto_reply_rules WHERE trigger_word = ? ORDER BY id DESC LIMIT 1',
      [rule.trigger]
    );
    return row;
  }

  deleteAutoReplyRule(id) {
    this._run('DELETE FROM auto_reply_rules WHERE id = ?', [id]);
    return true;
  }

  // ── Settings ──────────────────────────────────────────────────

  getSettings() {
    const rows = this._all('SELECT key, value FROM settings');
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  saveSettings(settings) {
    for (const [key, value] of Object.entries(settings)) {
      this.db.run(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, String(value)]
      );
    }
    this._persist();
    return true;
  }
}

module.exports = Database;
