const { app, BrowserWindow, BrowserView, ipcMain, shell, session } = require('electron');
const path = require('path');
const Database = require('./db/database');

let mainWindow;
let db;
const isDev = process.argv.includes('--dev');

// BrowserViews para WA Web (uma por sessão)
const waBrowserViews = {};   // sessionId → BrowserView
let activeWaSession = null;

const WA_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const WA_PRELOAD   = path.join(__dirname, 'wa-webview-preload.js');
const TITLEBAR_H   = 36;
const SIDEBAR_W    = 220;
const TOOLBAR_H    = 44;

// Remove detecção de automação do Chromium
app.commandLine.appendSwitch('disable-blink-features', 'AutomationControlled');

// ── BrowserView helpers ──────────────────────────────────────

function getWaViewBounds(rendererBounds) {
  if (!mainWindow) return { x: 0, y: 0, width: 0, height: 0 };

  // Usa coordenadas medidas pelo renderer (mais preciso que hardcode)
  if (rendererBounds && rendererBounds.width > 0) {
    return {
      x: Math.round(rendererBounds.x),
      y: Math.round(rendererBounds.y),
      width: Math.round(rendererBounds.width),
      height: Math.round(rendererBounds.height),
    };
  }

  // Fallback com constantes
  const [w, h] = mainWindow.getContentSize();
  return {
    x: SIDEBAR_W,
    y: TITLEBAR_H + TOOLBAR_H,
    width: w - SIDEBAR_W,
    height: h - TITLEBAR_H - TOOLBAR_H,
  };
}

function getOrCreateWaView(sessionId) {
  if (waBrowserViews[sessionId]) return waBrowserViews[sessionId];

  const partition = `persist:wa-${sessionId}`;
  const sess = session.fromPartition(partition);
  sess.setUserAgent(WA_USER_AGENT);

  const view = new BrowserView({
    webPreferences: {
      preload: WA_PRELOAD,
      contextIsolation: false,
      nodeIntegration: false,
      session: sess,
    },
  });

  view.webContents.loadURL('https://web.whatsapp.com');
  waBrowserViews[sessionId] = view;
  return view;
}

function showWaView(sessionId, rendererBounds) {
  if (activeWaSession && waBrowserViews[activeWaSession]) {
    mainWindow.removeBrowserView(waBrowserViews[activeWaSession]);
  }
  const view = getOrCreateWaView(sessionId);
  mainWindow.addBrowserView(view);
  const b = getWaViewBounds(rendererBounds);
  view.setBounds(b);
  view.setAutoResize({ width: true, height: true });
  activeWaSession = sessionId;
}

function hideWaView() {
  if (activeWaSession && waBrowserViews[activeWaSession]) {
    mainWindow.removeBrowserView(waBrowserViews[activeWaSession]);
  }
  activeWaSession = null;
}

// ── Window ────────────────────────────────────────────────────

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    title: 'WA Chat',
    backgroundColor: '#1a1a2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
    },
    frame: false,
    titleBarStyle: 'hidden',
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  if (isDev) mainWindow.webContents.openDevTools({ mode: 'detach' });

  // Mantém o BrowserView redimensionado junto com a janela
  mainWindow.on('resize', () => {
    if (activeWaSession && waBrowserViews[activeWaSession]) {
      waBrowserViews[activeWaSession].setBounds(getWaViewBounds());
    }
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ── App lifecycle ─────────────────────────────────────────────

app.whenReady().then(async () => {
  db = new Database();
  await db.init();

  // Remove CSP/X-Frame-Options dos responses (WA e GMaps precisam)
  session.defaultSession.webRequest.onHeadersReceived({ urls: ['*://*/*'] }, (details, callback) => {
    const headers = { ...details.responseHeaders };
    delete headers['content-security-policy'];
    delete headers['Content-Security-Policy'];
    delete headers['x-frame-options'];
    delete headers['X-Frame-Options'];
    callback({ responseHeaders: headers });
  });

  createWindow();

  // Inicia o scheduler de agendamentos (verifica a cada 60s)
  startScheduler();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// ── Scheduler ─────────────────────────────────────────────────

function startScheduler() {
  checkSchedules(); // verifica imediatamente ao abrir
  setInterval(checkSchedules, 60 * 1000);
}

function checkSchedules() {
  if (!db || !mainWindow) return;
  try {
    const pending = db.getPendingSchedules();
    const now = new Date();

    for (const sched of pending) {
      const schedTime = new Date(
        sched.year, sched.month - 1, sched.day, sched.hour, sched.minutes, 0
      );
      const diffMs = now - schedTime;
      const diffMin = diffMs / 60000;

      if (diffMin > 3) {
        // Passou mais de 3 min sem disparar → MISSED (RN-007)
        db.updateScheduleStatus(sched.id, 'MISSED');
        console.log(`[Scheduler] MISSED: ${sched.schedule_name}`);
        continue;
      }

      if (diffMin >= 0) {
        // Chegou a hora — dispara
        db.updateScheduleStatus(sched.id, 'RUNNING');
        console.log(`[Scheduler] FIRING: ${sched.schedule_name}`);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('schedule:fire', sched);
        }
      }
    }
  } catch (e) {
    console.error('[Scheduler] Erro:', e.message);
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ── IPC: window controls ──────────────────────────────────────

ipcMain.handle('window:minimize', () => mainWindow.minimize());
ipcMain.handle('window:maximize', () => {
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.handle('window:close', () => mainWindow.close());

// ── IPC: WhatsApp BrowserView ─────────────────────────────────

ipcMain.handle('wa:show', (_, sessionId, bounds) => {
  showWaView(sessionId || 'default', bounds);
  return true;
});

ipcMain.handle('wa:hide', () => {
  hideWaView();
  return true;
});

ipcMain.handle('wa:reload', (_, sessionId) => {
  const id = sessionId || activeWaSession || 'default';
  if (waBrowserViews[id]) waBrowserViews[id].webContents.reload();
});

ipcMain.handle('wa:exec', async (_, code, sessionId) => {
  const id = sessionId || activeWaSession || 'default';
  if (!waBrowserViews[id]) return null;
  return waBrowserViews[id].webContents.executeJavaScript(code);
});

ipcMain.handle('wa:getStatus', async (_, sessionId) => {
  const id = sessionId || activeWaSession || 'default';
  if (!waBrowserViews[id]) return { exists: false };
  const wc = waBrowserViews[id].webContents;
  return {
    exists: true,
    url: wc.getURL(),
    loading: wc.isLoading(),
  };
});

// ── IPC: sessions ─────────────────────────────────────────────

ipcMain.handle('sessions:list', () => db.getSessions());
ipcMain.handle('sessions:create', (_, name) => db.createSession(name));
ipcMain.handle('sessions:delete', (_, id) => db.deleteSession(id));

// ── IPC: schedules ────────────────────────────────────────────

ipcMain.handle('schedules:list', () => db.getSchedules());
ipcMain.handle('schedules:create', (_, data) => db.createSchedule(data));
ipcMain.handle('schedules:delete', (_, id) => db.deleteSchedule(id));
ipcMain.handle('schedules:setCompleted', (_, id) => db.updateScheduleStatus(id, 'COMPLETED'));
ipcMain.handle('schedules:setMissed', (_, id) => db.updateScheduleStatus(id, 'MISSED'));

// ── IPC: block list ───────────────────────────────────────────

ipcMain.handle('blocklist:list', () => db.getBlockList());
ipcMain.handle('blocklist:add', (_, number) => db.addToBlockList(number));
ipcMain.handle('blocklist:remove', (_, id) => db.removeFromBlockList(id));

// ── IPC: auto-reply ───────────────────────────────────────────

ipcMain.handle('autoreply:list', () => db.getAutoReplyRules());
ipcMain.handle('autoreply:create', (_, rule) => db.createAutoReplyRule(rule));
ipcMain.handle('autoreply:delete', (_, id) => db.deleteAutoReplyRule(id));

// ── IPC: settings ─────────────────────────────────────────────

ipcMain.handle('settings:get', () => db.getSettings());
ipcMain.handle('settings:save', (_, settings) => db.saveSettings(settings));

// ── IPC: shell ────────────────────────────────────────────────

ipcMain.handle('shell:openExternal', (_, url) => shell.openExternal(url));

// ── IPC: email extractor ──────────────────────────────────────

const { getEmail, getEmailsBatch } = require('./services/emailExtractor');

ipcMain.handle('extractor:email', (_, url) => getEmail(url));

ipcMain.handle('extractor:email-batch', async (event, urls, concurrency) => {
  return getEmailsBatch(urls, concurrency || 5, (done, total, email, url) => {
    if (!event.sender.isDestroyed())
      event.sender.send('extractor:email-progress', { done, total, email, url });
  });
});

ipcMain.handle('extractor:export-csv', async (_, { rows, filename }) => {
  const { dialog } = require('electron');
  const fs = require('fs');
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: filename || 'export.csv',
    filters: [{ name: 'CSV', extensions: ['csv'] }],
  });
  if (result.canceled) return false;
  const header = Object.keys(rows[0] || {}).join(',');
  const body = rows.map((r) =>
    Object.values(r).map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  fs.writeFileSync(result.filePath, `﻿${header}\n${body}`, 'utf8');
  return result.filePath;
});

ipcMain.handle('fs:readFileBase64', async (_, { filters }) => {
  const { dialog } = require('electron');
  const fs = require('fs');
  const result = await dialog.showOpenDialog(mainWindow, {
    filters: filters || [{ name: 'All Files', extensions: ['*'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths.length) return null;
  const filePath = result.filePaths[0];
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mimeMap = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
    '.mp4': 'video/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg',
    '.pdf': 'application/pdf',
  };
  return {
    base64: buf.toString('base64'),
    name: path.basename(filePath),
    type: mimeMap[ext] || 'application/octet-stream',
    size: buf.length,
  };
});
