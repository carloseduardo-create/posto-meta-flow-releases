import { Button } from '@/components/ui/button';
import { LayoutTemplate, RefreshCw, Download } from 'lucide-react';
import { useUiBundle } from '@/lib/desktop/useUiBundle';

const when = (value) => (value ? new Date(value).toLocaleString('pt-BR') : '—');
const short = (buildId) => (buildId ? String(buildId).slice(0, 8) : 'original do instalador');

const label = (info) => {
  switch (info.status) {
    case 'checking': return 'Verificando interface publicada...';
    case 'available': return `Interface ${short(info.available)} disponível.`;
    case 'downloading': return `Baixando interface: ${info.percent ?? 0}%`;
    case 'validating': return 'Verificando os arquivos baixados...';
    case 'applying': return 'Aplicando e recarregando...';
    case 'up-to-date': return 'A interface já está na versão publicada.';
    case 'incompatible': return info.message || 'Atualização bloqueada para proteger os recursos Desktop/offline.';
    case 'rolled-back': return 'A atualização falhou e a versão anterior foi restaurada.';
    case 'error': return info.message || 'Erro ao atualizar a interface.';
    default: return 'Atualiza telas e relatórios sem gerar novo instalador.';
  }
};

export default function UiUpdateSection() {
  const { available, info, busy, check, apply } = useUiBundle();
  const hasUpdate = info.status === 'available' && info.available && info.available !== info.active?.buildId;

  return (
    <section
      className="rounded-xl p-4 space-y-3"
      style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}
    >
      <div className="flex items-center gap-2">
        <LayoutTemplate className="w-4 h-4 text-primary" />
        <h2 className="text-sm font-bold text-foreground">Interface (publicada no Base44)</h2>
      </div>
      <p className="text-[11px] text-muted-foreground">
        A interface Base44 só poderá ser aplicada quando a publicação declarar compatibilidade com o Desktop. Isso protege o cabeçalho, a navegação, a conta offline e os recursos locais contra substituição por uma versão exclusivamente web. A sincronização de dados continua independente.
      </p>
      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div>
          <span className="text-muted-foreground block">Interface instalada</span>
          <span className="font-mono text-foreground">{available ? short(info.active?.buildId) : 'somente no app Windows'}</span>
        </div>
        <div>
          <span className="text-muted-foreground block">Disponível</span>
          <span className="font-mono text-foreground">{available ? (info.available ? short(info.available) : '—') : '—'}</span>
        </div>
        <div>
          <span className="text-muted-foreground block">Última verificação</span>
          <span className="text-foreground">{available ? when(info.lastCheck) : '—'}</span>
        </div>
        <div>
          <span className="text-muted-foreground block">Situação</span>
          <span className="text-foreground">{available ? label(info) : 'Indisponível no navegador'}</span>
        </div>
      </div>
      {info.status === 'incompatible' && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">{info.message}</div>
      )}
      {info.status === 'downloading' && (
        <div className="w-full h-1.5 rounded-full bg-foreground/10 overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${info.percent ?? 0}%` }} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={check} disabled={!available || busy}>
          <RefreshCw className="w-3.5 h-3.5" /> Verificar agora
        </Button>
        {hasUpdate && info.status !== 'incompatible' && (
          <Button size="sm" onClick={apply} disabled={busy}>
            <Download className="w-3.5 h-3.5" /> Atualizar interface
          </Button>
        )}
      </div>
    </section>
  );
}