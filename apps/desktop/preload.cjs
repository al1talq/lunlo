'use strict'
const { contextBridge, ipcRenderer } = require('electron')

// Only the six local operations are visible to the sandboxed study view.
contextBridge.exposeInMainWorld('lunlo', {
  onUnlock: listener => {
    ipcRenderer.removeAllListeners('study:unlocked')
    ipcRenderer.on('study:unlocked', () => listener())
  },
  load: () => ipcRenderer.invoke('study:load'),
  save: state => ipcRenderer.invoke('study:save', state),
  pick: kind => ipcRenderer.invoke('study:pick', kind),
  register: url => ipcRenderer.invoke('study:register', url),
  open: (id, operationId) => ipcRenderer.invoke('study:open', id, operationId),
  forget: id => ipcRenderer.invoke('study:forget', id)
})
