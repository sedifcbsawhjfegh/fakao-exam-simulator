
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('fakaoDesktop', {
  isDesktop: true,
  setExamState: (s) => ipcRenderer.send('exam-state', s),
  quit: () => ipcRenderer.send('quit-app'),
  saveRecord: (rec) => ipcRenderer.send('save-record', rec),
  loadRecords: () => ipcRenderer.invoke('load-records'),
  clearRecords: () => ipcRenderer.send('clear-records'),
  loadRecordsSync: () => ipcRenderer.sendSync('load-records-sync'),
  loadWrongbookSync: () => ipcRenderer.sendSync('load-wrongbook-sync'),
  saveWrongbook: (arr) => ipcRenderer.send('save-wrongbook', arr),
  clearWrongbook: () => ipcRenderer.send('clear-wrongbook'),
  loadLaws: () => ipcRenderer.invoke('load-laws'),
  saveDraft: (d) => ipcRenderer.send('save-draft', d),
  clearDraft: () => ipcRenderer.send('clear-draft'),
  loadDraft: () => ipcRenderer.invoke('load-draft'),
  loadDraftSync: () => ipcRenderer.sendSync('load-draft-sync'),
  appInfo: () => ipcRenderer.invoke('app-info')
});
