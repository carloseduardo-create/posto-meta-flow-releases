import { Button } from '@/components/ui/button';
import { PackageCheck, RefreshCw, Download } from 'lucide-react';
import { useAppUpdate } from '@/lib/desktop/useAppUpdate';

const label = (update) => {
  switch (update.status) {
    case 'checking': return 'Verificando nova versão...';
    case 'available': return `Nova versão ${update.version} disponível.`;
    case 'downloading': return `Baixando: ${update.percent ?? 0}%`;
    case 'downloaded': return `Versão ${update.version} baixada e pronta para instalar.`;
    case 'not-available': return 'O aplicativo já está atualizado.';
    case 'no-release': return update.message || 'Ainda não existe instalador publicado no GitHub. A interface Base44 atualiza separadamente.';
    case 'installing': return 'Instalando e reiniciando o aplicativo...';
    case 'error': return update.message || 'Erro ao atualizar.';
    case 'dev-mode': return update.message;
    default: return 'Instala uma versão completa nova do programa.';
  }
};

export default function AppUpdateSection() {
  const { available, version, update, busy, check, download, install } = useAppUpdate();

  return (
    <section
      className="rounded-xl p-4 space-y-3"
      style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}
    >
      <div className="flex items-center gap-2">
        <PackageCheck className="w-4 h-4 text-primary" />
        <h2 className="text-sm font-bold text-foreground">Aplicativo (instalador)</h2>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Usado apenas quando muda a estrutura do programa. Fecha e reabre o aplicativo; seus dados locais são preservados.
      </p>
      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div>
          <span className="text-muted-foreground block">Versão instalada</span>
          <span className="font-mono text-foreground">{available ? version || '—' : 'somente no app Windows'}</span>
        </div>
        <div>
          <span className="text-muted-foreground block">Situação</span>
          <span className="text-foreground">{available ? label(update) : 'Indisponível no navegador'}</span>
        </div>
      </div>
      {update.status === 'downloading' && (
        <div className="w-full h-1.5 rounded-full bg-foreground/10 overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${update.percent ?? 0}%` }} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={check} disabled={!available || busy || update.status === 'installing'}>
          <RefreshCw className={`w-3.5 h-3.5 ${update.status === 'checking' ? 'animate-spin' : ''}`} /> Verificar
        </Button>
        {update.status === 'available' && (
          <Button size="sm" variant="outline" onClick={download} disabled={busy}>
            <Download className="w-3.5 h-3.5" /> Baixar {update.version}
          </Button>
        )}
        {update.status === 'downloaded' && (
          <Button size="sm" onClick={install}>
            <PackageCheck className="w-3.5 h-3.5" /> Instalar e reiniciar
          </Button>
        )}
      </div>
    </section>
  );
}