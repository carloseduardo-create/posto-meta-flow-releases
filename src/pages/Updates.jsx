import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import AppUpdateSection from '@/components/updates/AppUpdateSection';
import UiUpdateSection from '@/components/updates/UiUpdateSection';
import SyncSection from '@/components/updates/SyncSection';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';

export default function Updates() {
  const desktop = isDesktopShell();

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 max-w-4xl mx-auto space-y-4">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors mb-1"
        >
          <ArrowLeft className="w-3 h-3" /> Voltar aos postos
        </Link>
        <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-primary" /> Atualizações
        </h1>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {desktop
            ? 'Verifica a interface publicada a cada 30 segundos e mantém a última versão válida para uso offline.'
            : 'Este painel funciona no aplicativo Windows. No navegador as verificações ficam desativadas.'}
        </p>
      </div>

      <UiUpdateSection />
      <AppUpdateSection />
      <SyncSection />
    </div>
  );
}