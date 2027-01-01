import { useEffect, useRef, useState } from 'react';
import { Menu as MenuIcon, Edit3, Eye, PanelsTopLeft, CircleHelp, Mail, Phone, Maximize2, Minimize2, Minus, Square, RotateCw, ZoomIn, ZoomOut, Info, Home, Building2, LayoutDashboard, TableProperties, TrendingUp, DollarSign, BarChart3, CalendarRange, Calculator, GraduationCap, RefreshCw, UserCircle, Image, FileText } from 'lucide-react';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';
import { Settings } from 'lucide-react';
import { useStation } from '@/lib/StationContext';

const MENUS = [
  { label: 'Menu', icon: MenuIcon, items: [
    { label: 'Tela inicial / Seleção de postos', icon: Home, action: 'stationHome' },
    { label: 'Gerenciar postos', icon: Building2, action: 'navigate', path: '/postos' },
    { divider: true },
    { label: 'Dashboard', icon: LayoutDashboard, action: 'navigate', path: '/' },
    { label: 'Vendas diárias', icon: TableProperties, action: 'navigate', path: '/vendas' },
    { label: 'Projeções', icon: TrendingUp, action: 'navigate', path: '/projecoes' },
    { label: 'Comissões', icon: DollarSign, action: 'navigate', path: '/comissoes' },
    { label: 'Análise 7 dias', icon: BarChart3, action: 'navigate', path: '/analise' },
    { label: 'Comparativo', icon: CalendarRange, action: 'navigate', path: '/comparativo' },
    { label: 'Indicadores', icon: Calculator, action: 'navigate', path: '/indicadores' },
    { label: 'Metas', icon: Settings, action: 'navigate', path: '/metas' },
    { label: 'Tutorial', icon: GraduationCap, action: 'navigate', path: '/tutorial' },
    { label: 'Atualizações', icon: RefreshCw, action: 'navigate', path: '/atualizacoes' },
    { label: 'Minha conta', icon: UserCircle, action: 'navigate', path: '/minha-conta' },
    { divider: true },
    { label: 'Salvar tela como imagem (PNG)', icon: Image, action: 'savePng' },
    { label: 'Salvar tela como imagem (JPEG)', icon: Image, action: 'saveJpeg' },
    { label: 'Salvar tela como PDF', icon: FileText, action: 'savePdf' },
    { divider: true },
    { label: 'Recarregar aplicativo', icon: RotateCw, action: 'reload', shortcut: 'Ctrl+R' },
    { label: 'Sair', action: 'quit' }
  ]},
  { label: 'Edit', icon: Edit3, items: [
    { label: 'Desfazer', action: 'undo', shortcut: 'Ctrl+Z' },
    { label: 'Refazer', action: 'redo', shortcut: 'Ctrl+Y' },
    { divider: true },
    { label: 'Recortar', action: 'cut', shortcut: 'Ctrl+X' },
    { label: 'Copiar', action: 'copy', shortcut: 'Ctrl+C' },
    { label: 'Colar', action: 'paste', shortcut: 'Ctrl+V' },
    { label: 'Selecionar tudo', action: 'selectAll', shortcut: 'Ctrl+A' }
  ]},
  { label: 'View', icon: Eye, items: [
    { label: 'Tela cheia', icon: Maximize2, action: 'fullscreen', shortcut: 'F11' },
    { divider: true },
    { label: 'Aumentar zoom', icon: ZoomIn, action: 'zoomIn', shortcut: 'Ctrl++' },
    { label: 'Diminuir zoom', icon: ZoomOut, action: 'zoomOut', shortcut: 'Ctrl+-' },
    { label: 'Zoom padrão', action: 'zoomReset' },
    { divider: true },
    { label: 'Fixar tamanho atual da janela', action: 'saveWindowSize' },
    { label: 'Remover tamanho fixado', action: 'clearWindowSize' }
  ]},
  { label: 'Window', icon: PanelsTopLeft, items: [
    { label: 'Minimizar', icon: Minus, action: 'minimize' },
    { label: 'Maximizar / Restaurar', icon: Square, action: 'maximize' }
  ]}
];

export default function DesktopMenuBar() {
  const desktop = isDesktopShell();
  const { lock } = useStation();
  const [opened, setOpened] = useState(null);
  const [version, setVersion] = useState('...');
  const [fullscreen, setFullscreen] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!desktop) return;
    window.metaFlowDesktop?.getVersion?.().then(setVersion).catch(() => setVersion('indisponível'));
    window.metaFlowDesktop?.isFullscreen?.().then(setFullscreen).catch(() => {});
    window.metaFlowDesktop?.getZoomPercent?.().then(setZoomPercent).catch(() => {});
    const outside = event => { if (!rootRef.current?.contains(event.target)) setOpened(null); };
    const keydown = event => {
      if (event.key === 'Escape') setOpened(null);
      if (event.key === 'F11') { event.preventDefault(); run('fullscreen'); }
      if (event.ctrlKey || event.metaKey) {
        const key = event.key;
        if (key === '+' || key === '=' || event.code === 'NumpadAdd') { event.preventDefault(); run('zoomIn'); }
        else if (key === '-' || key === '_' || event.code === 'NumpadSubtract') { event.preventDefault(); run('zoomOut'); }
        else if (key === '0' || event.code === 'Numpad0') { event.preventDefault(); run('zoomReset'); }
      }
    };
    const wheel = event => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      run(event.deltaY < 0 ? 'zoomIn' : 'zoomOut');
    };
    document.addEventListener('mousedown', outside);
    window.addEventListener('keydown', keydown);
    window.addEventListener('wheel', wheel, { passive: false });
    return () => { document.removeEventListener('mousedown', outside); window.removeEventListener('keydown', keydown); window.removeEventListener('wheel', wheel); };
  }, [desktop]);

  if (!desktop) return null;

  async function run(action, path) {
    setOpened(null);
    const api = window.metaFlowDesktop;
    switch (action) {
      case 'navigate': window.location.hash = `#${path || '/'}`; return;
      case 'stationHome': lock(); window.location.hash = '#/'; return;
      case 'savePng': return api?.saveScreen?.('png');
      case 'saveJpeg': return api?.saveScreen?.('jpeg');
      case 'savePdf': return api?.saveScreen?.('pdf');
      case 'reload': return api?.reload?.();
      case 'quit': return api?.quit?.();
      case 'fullscreen': {
        const state = await api?.toggleFullscreen?.();
        setFullscreen(!!state);
        return;
      }
      case 'minimize': return api?.minimize?.();
      case 'maximize': return api?.toggleMaximize?.();
      case 'zoomIn': { const current = await api?.getZoomPercent?.() ?? zoomPercent; const next = Math.min(150, current + 1); setZoomPercent(next); return api?.setZoomPercent?.(next); }
      case 'zoomOut': { const current = await api?.getZoomPercent?.() ?? zoomPercent; const next = Math.max(75, current - 1); setZoomPercent(next); return api?.setZoomPercent?.(next); }
      case 'zoomReset': setZoomPercent(100); return api?.setZoomPercent?.(100);
      case 'saveWindowSize': {
        const accepted = window.confirm('Deseja salvar o tamanho atual da janela como padrão? Nas próximas vezes, o Posto Meta Flow abrirá nesse tamanho, em modo janela.');
        if (!accepted) return;
        const result = await api?.setWindowSizePreference?.(true);
        if (result?.enabled) window.alert(`Tamanho salvo: ${result.width} × ${result.height} pixels. O programa abrirá nesse tamanho nas próximas inicializações.`);
        return;
      }
      case 'clearWindowSize': {
        const accepted = window.confirm('Remover o tamanho salvo? O programa voltará a abrir em tela cheia.');
        if (!accepted) return;
        await api?.setWindowSizePreference?.(false);
        window.alert('Tamanho fixado removido. O programa voltará a abrir em tela cheia.');
        return;
      }
      case 'undo': case 'redo': case 'cut': case 'copy': case 'paste': case 'selectAll': {
        const commands = { undo: 'undo', redo: 'redo', cut: 'cut', copy: 'copy', paste: 'paste', selectAll: 'selectAll' };
        document.execCommand(commands[action]);
        return;
      }
    }
  }

  const openLink = url => { setOpened(null); window.metaFlowDesktop?.openExternal?.(url); };

  return (
    <div ref={rootRef} className="relative z-[120] flex h-9 w-full select-none items-center gap-1 border-b border-slate-700/70 bg-[#0b1423] px-3 text-[12px] text-slate-200 shadow-sm">
      <div style={{ WebkitAppRegion: "drag" }} className="mr-3 flex items-center gap-2 pr-2">
        <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
        <span className="font-semibold tracking-wide text-white">POSTO META FLOW</span>
      </div>
      {MENUS.map(menu => (
        <div key={menu.label} className="relative h-full">
          <button type="button" onClick={() => setOpened(opened === menu.label ? null : menu.label)}
            className={`flex h-full items-center gap-1.5 rounded px-2.5 transition-colors hover:bg-white/10 ${opened === menu.label ? 'bg-white/10 text-white' : 'text-slate-300'}`}>
            <menu.icon className="h-3.5 w-3.5 opacity-75" />{menu.label}
          </button>
          {opened === menu.label && <div className="absolute left-0 top-[34px] min-w-[230px] overflow-hidden rounded-lg border border-slate-700 bg-[#101d30] p-1.5 text-slate-100 shadow-2xl">
            {menu.items.map((item, index) => item.divider
              ? <div key={index} className="my-1 border-t border-slate-700/80" />
              : <button key={`${item.action}-${item.path || index}`} type="button" onClick={() => run(item.action, item.path)}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-2 text-left text-[12px] hover:bg-cyan-500/15 hover:text-cyan-100">
                  {item.icon ? <item.icon className="h-3.5 w-3.5 opacity-70" /> : <span className="w-3.5" />}
                  <span className="flex-1">{item.label}</span>
                  {item.shortcut && <span className="text-[10px] text-slate-500">{item.shortcut}</span>}
                </button>
            )}
            {menu.label === 'View' && <div className="mt-1 border-t border-slate-700/80 px-3 py-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-300">Escala da interface</span>
                <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-semibold tabular-nums text-cyan-200">{zoomPercent}%</span>
              </div>
              <input aria-label="Escala da interface" type="range" min="75" max="150" step="1" value={zoomPercent}
                onChange={event => { const value = Number(event.target.value); setZoomPercent(value); window.metaFlowDesktop?.setZoomPercent?.(value); }}
                className="h-1.5 w-full cursor-pointer accent-cyan-400" />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500"><span>75%</span><button type="button" onClick={() => run('zoomReset')} className="text-cyan-300 hover:text-cyan-100">Padrão 100%</button><span>150%</span></div>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-500">Ajusta fontes e enquadramento. O valor fica salvo neste computador.</p>
            </div>}
          </div>}
        </div>
      ))}
      <div className="relative h-full">
        <button type="button" onClick={() => setOpened(opened === 'Help' ? null : 'Help')}
          className={`flex h-full items-center gap-1.5 rounded px-2.5 hover:bg-white/10 ${opened === 'Help' ? 'bg-white/10 text-white' : 'text-slate-300'}`}>
          <CircleHelp className="h-3.5 w-3.5 opacity-75" />Help
        </button>
        {opened === 'Help' && <div className="absolute left-0 top-[34px] w-[310px] rounded-lg border border-slate-700 bg-[#101d30] p-3 text-slate-100 shadow-2xl">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-700 pb-3">
            <Info className="h-4 w-4 text-cyan-300" />
            <div><div className="text-sm font-semibold">Posto Meta Flow</div><div className="text-[11px] text-slate-400">Versão {version}</div></div>
          </div>
          <div className="mb-3 text-xs text-slate-300">Criado Por <span className="font-semibold text-white">Carlos Eduardo Uliana</span></div>
          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Suporte</div>
          <button onClick={() => openLink('mailto:carlos.eduardo@redesãoroque.com.br')} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs hover:bg-white/10">
            <Mail className="h-3.5 w-3.5 text-cyan-300" />carlos.eduardo@redesãoroque.com.br
          </button>
          <button onClick={() => openLink('tel:+5561996994302')} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs hover:bg-white/10">
            <Phone className="h-3.5 w-3.5 text-cyan-300" />(61) 99699-4302
          </button>
          <div className="mt-3 border-t border-slate-700 pt-2 text-[10px] text-slate-500">Posto Meta Flow Desktop · {fullscreen ? 'Tela cheia' : 'Janela maximizada'}</div>
        </div>}
      </div>
      <div className="ml-auto flex items-center gap-1 text-[10px] text-slate-500">
        <span>v{version}</span>
        <span className="px-1">•</span>
        <button title={fullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'} onClick={() => run('fullscreen')} className="rounded p-1.5 hover:bg-white/10 hover:text-white">
          {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
