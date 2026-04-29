const { contextBridge, ipcRenderer } = require('electron')

const electronAPI = {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  saveFile: () => ipcRenderer.invoke('dialog:saveFile')
}

try {
  contextBridge.exposeInMainWorld('electronAPI', electronAPI)
} catch (e) {
  if (process.contextIsolated) {
    console.error('Failed to expose electronAPI via contextBridge:', e)
  } else {
    window.electronAPI = electronAPI
  }
}

if (!process.contextIsolated) {
  window.electronAPI = electronAPI
}
