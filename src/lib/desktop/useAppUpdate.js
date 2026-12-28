import { useCallback, useEffect, useState } from 'react';

export function useAppUpdate() {
  const bridge = typeof window !== 'undefined' ? window.metaFlowDesktop : null;
  const [version, setVersion] = useState('');
  const [update, setUpdate] = useState({ status: 'idle' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!bridge) return undefined;
    bridge.getVersion().then(setVersion).catch(() => {});
    if (!bridge.onAppUpdateStatus) return undefined;
    return bridge.onAppUpdateStatus(payload => setUpdate(payload));
  }, [bridge]);

  const check = useCallback(async () => {
    if (!bridge) return;
    setBusy(true);
    setUpdate({ status: 'checking' });
    try {
      const result = await bridge.checkForAppUpdate();
      if (result?.status === 'no-release') setUpdate(result);
    } catch (e) {
      setUpdate({ status: 'error', message: e?.message || 'Não foi possível consultar atualizações.' });
    } finally {
      setBusy(false);
    }
  }, [bridge]);

  const download = useCallback(async () => {
    if (!bridge) return;
    setBusy(true);
    try {
      await bridge.downloadAppUpdate();
      setUpdate({ status: 'downloading', percent: 0 });
    } catch (e) {
      setUpdate({ status: 'error', message: e?.message || 'Não foi possível baixar a atualização.' });
    } finally {
      setBusy(false);
    }
  }, [bridge]);

  const install = useCallback(async () => {
    if (!bridge) return;
    try {
      await bridge.installAppUpdate();
      setUpdate({ status: 'installing' });
    } catch (e) {
      setUpdate({ status: 'error', message: e?.message || 'Não foi possível instalar a atualização.' });
    }
  }, [bridge]);

  return { available: !!bridge, version, update, busy, check, download, install };
}