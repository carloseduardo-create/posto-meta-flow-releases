import { useCallback, useEffect, useState } from 'react';

const INITIAL = { active: null, previous: null, available: null, lastCheck: null, status: 'idle', percent: 0, message: '' };

export function useUiBundle() {
  const bridge = typeof window !== 'undefined' ? window.metaFlowDesktop?.uiBundle : null;
  const [info, setInfo] = useState(INITIAL);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!bridge) return undefined;
    let alive = true;
    bridge.getInfo()
      .then(data => { if (alive && data) setInfo(prev => ({ ...prev, ...data })); })
      .catch(() => {});
    const off = bridge.onStatus
      ? bridge.onStatus(payload => setInfo(prev => ({ ...prev, ...payload })))
      : null;
    return () => { alive = false; if (off) off(); };
  }, [bridge]);

  const check = useCallback(async () => {
    if (!bridge) return;
    setBusy(true);
    try {
      const data = await bridge.check();
      if (data) setInfo(prev => ({ ...prev, ...data }));
    } catch (e) {
      setInfo(prev => ({ ...prev, status: 'error', message: e?.message || 'Falha ao verificar a interface.' }));
    } finally {
      setBusy(false);
    }
  }, [bridge]);

  const apply = useCallback(async () => {
    if (!bridge) return;
    setBusy(true);
    try {
      await bridge.apply();
    } catch (e) {
      setInfo(prev => ({ ...prev, status: 'error', message: e?.message || 'Falha ao aplicar a atualização.' }));
      setBusy(false);
    }
  }, [bridge]);

  return { available: !!bridge, info, busy, check, apply };
}