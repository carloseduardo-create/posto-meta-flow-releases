const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('metaFlowDesktop', {
  getVersion: () => ipcRenderer.invoke('app:get-version'),\n  saveLinkedAccountPassword: payload => ipcRenderer.invoke('account:save-linked-password', payload),\n  clearLinkedAccountPassword: () => ipcRenderer.invoke('account:clear-linked-password'),
  quit: () => ipcRenderer.invoke('app:quit'),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window:is-fullscreen'),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:maximize-toggle'),
  reload: () => ipcRenderer.invoke('window:reload'),
  setZoom: direction => ipcRenderer.invoke('window:zoom', direction),
  getWindowSizePreference: () => ipcRenderer.invoke('window:get-size-preference'),
  setWindowSizePreference: enabled => ipcRenderer.invoke('window:set-size-preference', enabled),
  openExternal: url => ipcRenderer.invoke('app:open-external', url),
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