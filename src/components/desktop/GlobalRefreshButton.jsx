import { useState } from 'react';
import { RefreshCw, Home } from 'lucide-react';
import { queryClientInstance } from '@/lib/query-client';

export default function GlobalRefreshButton() {
  const [refreshing, setRefreshing] = useState(false);

  const refreshScreen = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await queryClientInstance.invalidateQueries();
      window.dispatchEvent(new Event('metaflow:refresh-current-screen'));
    } finally {
      setRefreshing(false);
    }
  };

  const returnToStart = () => {
    window.dispatchEvent(new Event('metaflow:show-splash'));
  };

  const buttonClass = "inline-flex h-12 w-12 items-center justify-center rounded-full border border-cyan-300/40 bg-[#081426] text-cyan-200 shadow-[0_8px_28px_rgba(0,0,0,.35)] transition-all hover:-translate-y-0.5 hover:border-orange-300 hover:bg-[#10233d] hover:text-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400";

  return (
    <div className="fixed bottom-5 right-5 z-[9000] flex items-center gap-2">
      <button
        type="button"
        onClick={returnToStart}
        title="Voltar à tela inicial"
        aria-label="Voltar à tela inicial"
        className={buttonClass}
      >
        <Home className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={refreshScreen}
        disabled={refreshing}
        title="Atualizar tela atual"
        aria-label="Atualizar tela atual"
        className={buttonClass}
      >
        <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
      </button>
    </div>
  );
}
