import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, RefreshCw, Sparkles, X, CheckCircle2, PackageCheck } from 'lucide-react';
import { useAppUpdate } from '@/lib/desktop/useAppUpdate';
import { useUiBundle } from '@/lib/desktop/useUiBundle';

export default function DesktopUpdatePrompts() {
  const app = useAppUpdate();
  const ui = useUiBundle();
  const [dismissed, setDismissed] = useState([]);
  const [busy, setBusy] = useState(false);
  const dismissedRef = useRef(dismissed);
  dismissedRef.current = dismissed;

  const prompt = useMemo(() => {
    if (app.update.status === 'downloaded') {
      return { key: `app-ready-${app.update.version || 'latest'}`, kind: 'app-ready', version: app.update.version };
    }
    if (app.update.status === 'available') {
      return { key: `app-${app.update.version || 'latest'}`, kind: 'app', version: app.update.version };
    }
    if (ui.info.status === 'available' && ui.info.available && ui.info.available !== ui.info.active?.buildId) {
      return { key: `ui-${ui.info.available}`, kind: 'ui', version: String(ui.info.available).slice(0, 8) };
    }
    return null;
  }, [app.update.status, app.update.version, ui.info.status, ui.info.available, ui.info.active?.buildId]);

  const visible = !!prompt && !dismissed.includes(prompt.key);

  const close = () => {
    if (prompt) setDismissed(current => [...current, prompt.key]);
  };

  const perform = async () => {
    if (!prompt) return;
    setBusy(true);
    try {
      if (prompt.kind === 'app') await app.download();
      else if (prompt.kind === 'app-ready') await app.install();
      else if (prompt.kind === 'ui') await ui.apply();
      if (prompt.kind !== 'app-ready') {
        setDismissed(current => [...current, prompt.key]);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!visible) return null;

  const ready = prompt.kind === 'app-ready';
  const isUi = prompt.kind === 'ui';
  const isDownloading = app.update.status === 'downloading' && prompt.kind === 'app';
  const percent = app.update.percent ?? 0;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="desktop-update-title" className="w-full max-w-md overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#081426] text-white shadow-[0_24px_80px_rgba(0,0,0,.55)]">
        <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-amber-300 to-cyan-400" />
        <div className="flex items-start gap-3 p-5 pb-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-200">
            {ready ? <PackageCheck className="h-5 w-5" /> : isUi ? <Sparkles className="h-5 w-5" /> : <Download className="h-5 w-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[.22em] text-cyan-200/75">Posto Meta Flow • Atualização</p>
            <h2 id="desktop-update-title" className="text-lg font-bold tracking-tight">
              {ready ? 'Atualização pronta para instalar' : isUi ? 'Nova interface disponível' : 'Nova versão disponível'}
            </h2>
          </div>
          <button type="button" onClick={close} disabled={busy} aria-label="Fechar aviso" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 pb-5">
          <p className="text-sm leading-relaxed text-slate-300">
            {ready
              ? `A versão ${prompt.version || 'nova'} foi baixada. Instale agora para reiniciar o aplicativo e concluir a atualização.`
              : isUi
                ? 'Uma atualização da interface do sistema está disponível. O aplicativo será recarregado quando a aplicação terminar.'
                : `O Posto Meta Flow ${prompt.version || ''} está disponível. Deseja baixar a nova versão?`}
          </p>

          {isDownloading && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-cyan-100"><span>Baixando atualização</span><span>{percent}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-200 transition-all" style={{ width: `${percent}%` }} />
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={close} disabled={busy} className="rounded-lg border border-white/15 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/5 disabled:opacity-40">
              {ready ? 'Mais tarde' : 'Depois'}
            </button>
            <button type="button" onClick={perform} disabled={busy || isDownloading} className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-orange-400 to-amber-300 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-orange-500/10 transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60">
              {busy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : ready ? <CheckCircle2 className="h-3.5 w-3.5" : isUi ? <Sparkles className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
              {busy ? 'Aguarde...' : ready ? 'Instalar e reiniciar' : isUi ? 'Atualizar interface' : 'Baixar atualização'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
