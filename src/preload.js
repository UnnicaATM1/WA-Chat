const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Window controls
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
  },

  // Sessions
  sessions: {
    list: () => ipcRenderer.invoke('sessions:list'),
    create: (name) => ipcRenderer.invoke('sessions:create', name),
    delete: (id) => ipcRenderer.invoke('sessions:delete', id),
  },

  // Schedules
  schedules: {
    list: () => ipcRenderer.invoke('schedules:list'),
    create: (data) => ipcRenderer.invoke('schedules:create', data),
    delete: (id) => ipcRenderer.invoke('schedules:delete', id),
  },

  // Block list
  blocklist: {
    list: () => ipcRenderer.invoke('blocklist:list'),
    add: (number) => ipcRenderer.invoke('blocklist:add', number),
    remove: (id) => ipcRenderer.invoke('blocklist:remove', id),
  },

  // Auto-reply
  autoreply: {
    list: () => ipcRenderer.invoke('autoreply:list'),
    create: (rule) => ipcRenderer.invoke('autoreply:create', rule),
    delete: (id) => ipcRenderer.invoke('autoreply:delete', id),
  },

  // Settings
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    save: (settings) => ipcRenderer.invoke('settings:save', settings),
  },

  // Shell
  shell: {
    openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  },

  // WhatsApp BrowserView
  wa: {
    show: (sessionId, bounds) => ipcRenderer.invoke('wa:show', sessionId, bounds),
    hide: () => ipcRenderer.invoke('wa:hide'),
    reload: (sessionId) => ipcRenderer.invoke('wa:reload', sessionId),
    exec: (code, sessionId) => ipcRenderer.invoke('wa:exec', code, sessionId),
    getStatus: (sessionId) => ipcRenderer.invoke('wa:getStatus', sessionId),
  },

  // Scheduler events (main → renderer)
  scheduler: {
    onFire: (fn) => ipcRenderer.on('schedule:fire', (_, sched) => fn(sched)),
    setCompleted: (id) => ipcRenderer.invoke('schedules:setCompleted', id),
    setMissed: (id) => ipcRenderer.invoke('schedules:setMissed', id),
  },

  // Extractors
  extractor: {
    email: (url) => ipcRenderer.invoke('extractor:email', url),
    emailBatch: (urls, concurrency) => ipcRenderer.invoke('extractor:email-batch', urls, concurrency),
    onEmailProgress: (fn) => ipcRenderer.on('extractor:email-progress', (_, data) => fn(data)),
    exportCsv: (rows, filename) => ipcRenderer.invoke('extractor:export-csv', { rows, filename }),
  },

  // File system
  fs: {
    readFileBase64: (filters) => ipcRenderer.invoke('fs:readFileBase64', { filters }),
  },
});
