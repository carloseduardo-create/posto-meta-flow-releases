const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('metaFlowDesktop', {
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  checkForAppUpdate: () => ipcRenderer.invoke('app:update-check'),
  downloadAppUpdate: () => ipcRenderer.invoke('app:update-download'),
  installAppUpdate: () => ipcRenderer.invoke('app:update-install'),
  onAppUpdateStatus: callback => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('app:update-status', listener);
    return () => ipcRenderer.removeListener('app:update-status', listener);
  },
  uiBundle: {
    getInfo: () => ipcRenderer.invoke('ui:get-info'),
    check: () => ipcRenderer.invoke('ui:check'),
    apply: () => ipcRenderer.invoke('ui:apply'),
    onStatus: callback => {
      const listener = (_event, payload) => callback(payload);
      ipcRenderer.on('ui:status', listener);
      return () => ipcRenderer.removeListener('ui:status', listener);
    }
  }
});