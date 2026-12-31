const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('metaFlowDesktop', {
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  authenticateAdmin: credentials => ipcRenderer.invoke('admin:authenticate', credentials),
  isAdminAuthenticated: () => ipcRenderer.invoke('admin:is-authenticated'),
  logoutAdmin: () => ipcRenderer.invoke('admin:logout'),
  saveLinkedAccountPassword: payload => ipcRenderer.invoke('account:save-linked-password', payload),
  clearLinkedAccountPassword: () => ipcRenderer.invoke('account:clear-linked-password'),
  saveOfflineCredentials: payload => ipcRenderer.invoke('account:save-offline-credentials', payload),
  getSavedOfflinePassword: email => ipcRenderer.invoke('account:get-offline-password', email),
  clearOfflineCredentials: email => ipcRenderer.invoke('account:clear-offline-credentials', email),
  quit: () => ipcRenderer.invoke('app:quit'),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window:is-fullscreen'),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:maximize-toggle'),
  reload: () => ipcRenderer.invoke('window:reload'),
  saveScreen: format => ipcRenderer.invoke('window:save-screen', format),
  setZoom: direction => ipcRenderer.invoke('window:zoom', direction),
  getZoomPercent: () => ipcRenderer.invoke('window:get-zoom-percent'),
  setZoomPercent: value => ipcRenderer.invoke('window:set-zoom-percent', value),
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