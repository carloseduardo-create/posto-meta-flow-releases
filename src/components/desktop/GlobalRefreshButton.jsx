import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

export default function GlobalRefreshButton() {
  const [refreshing, setRefreshing] = useState(false);

  const refreshScreen = () => {
    if (refreshing) return;
    setRefreshing(true);
    window.location.reload();
  };

  return (
    <button
      type="button"
      onClick={refreshScreen}
      disabled={refreshing}
      title="Atualizar tela"
      aria-label="Atualizar tela"
      className="fixed bottom-5 right-5 z-[9000] inline-flex h-12 w-12 items-center justify-center rounded-full border border-cyan-300/40 bg-[#081426] text-cyan-200 shadow-[0_8px_28px_rgba(0,0,0,.35)] transition-all hover:-translate-y-0.5 hover:border-orange-300 hover:bg-[#10233d] hover:text-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:cursor-wait disabled:opacity-70"
    >
      <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
    </button>
  );
}
