'use strict'
const { contextBridge, ipcRenderer } = require('electron')

// Keep the network listener and credentials outside the renderer.
contextBridge.exposeInMainWorld('lunlo', {
  phoneOn: () => ipcRenderer.invoke('study:phoneOn'),
  phoneOff: () => ipcRenderer.invoke('study:phoneOff'),
  phonePoll: () => ipcRenderer.invoke('study:phonePoll'),
  phoneClaim: id => ipcRenderer.invoke('study:phoneClaim', id),
  phoneRelease: () => ipcRenderer.invoke('study:phoneRelease'),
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
