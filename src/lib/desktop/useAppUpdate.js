import { useCallback, useEffect, useRef, useState } from 'react';

export function useAppUpdate() {
  const bridge = typeof window !== 'undefined' ? window.metaFlowDesktop : null;
  const [version, setVersion] = useState('');
  const [update, setUpdate] = useState({ status: 'idle' });
  const [busy, setBusy] = useState(false);
  const downloadedRef = useRef(false);

  useEffect(() => {
    if (!bridge) return undefined;
    bridge.getVersion().then(setVersion).catch(() => {});
    if (!bridge.onAppUpdateStatus) return undefined;
    return bridge.onAppUpdateStatus(payload => {
      if (payload?.status === 'downloaded') downloadedRef.current = true;
      if (payload?.status === 'available') downloadedRef.current = false;
      setUpdate(payload);
    });
  }, [bridge]);

  const check = useCallback(async () => {
    if (!bridge) return;
    setBusy(true);
    if (!downloadedRef.current) setUpdate({ status: 'checking' });
    try {
      const result = await bridge.checkForAppUpdate();
      if (result?.status === 'no-release') setUpdate(result);
      else if (result?.status === 'downloaded') { downloadedRef.current = true; setUpdate(result); }
      else if (result?.status === 'available' && !downloadedRef.current) setUpdate(result);
      else if (result?.status === 'checked' && !downloadedRef.current) setUpdate({ status: 'not-available', version: result.version });
    } catch (e) {
      setUpdate({ status: 'error', message: e?.message || 'Não foi possível consultar atualizações.' });
    } finally {
      setBusy(false);
    }
  }, [bridge]);

  const download = useCallback(async () => {
    if (!bridge) return;
    setBusy(true);
    downloadedRef.current = false;
    setUpdate({ status: 'downloading', percent: 0 });
    try {
      const result = await bridge.downloadAppUpdate();
      if (result?.status === 'downloaded') { downloadedRef.current = true; setUpdate(result); }
    } catch (e) {
      setUpdate({ status: 'error', message: e?.message || 'Não foi possível baixar a atualização.' });
    } finally {
      setBusy(false);
    }
  }, [bridge]);

  const install = useCallback(async () => {
    if (!bridge) return;
    try {
      setUpdate({ status: 'installing' });
      await bridge.installAppUpdate();
    } catch (e) {
      setUpdate({ status: 'error', message: e?.message || 'Não foi possível instalar a atualização.' });
    }
  }, [bridge]);

  return { available: !!bridge, version, update, busy, check, download, install };
}