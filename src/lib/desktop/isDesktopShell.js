export const isDesktopShell = () =>
  typeof window !== 'undefined' &&
  (!!window.metaFlowDesktop || window.location.protocol === 'file:');