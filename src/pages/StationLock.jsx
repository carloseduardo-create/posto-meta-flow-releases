import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useStation } from '@/lib/StationContext';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';
import { Fuel, Lock, ArrowRight, Eye, EyeOff, ArrowLeft, Code2, RefreshCw, LogOut, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import StationComparison from '@/components/StationComparison';

export default function StationLock() {
  const { unlock } = useStation();
  const navigate = useNavigate();
  const { user, logout, isAdminGeneral } = useAuth();
  const canAccessAllStations = isAdminGeneral === true;
  const desktop = isDesktopShell();
  const canViewSourceCode = desktop && isAdminGeneral && user?.id === 'local-admin-general';
  const [selectedStation, setSelectedStation] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const { data: stations = [], isLoading } = useQuery({
    queryKey: ['stations'],
    queryFn: () => base44.entities.Station.filter({ active: true }, 'name')
  });

  const handleSelectStation = (station) => {
    setError('');
    setPassword('');
    if (canAccessAllStations) {
      unlock(station, '');
      return;
    }
    setSelectedStation(station);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedStation) return;
    const ok = unlock(selectedStation, password);
    if (!ok) {
      setError('Senha incorreta. Tente novamente.');
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 py-8 overflow-y-auto" style={{ background: 'hsl(var(--surface-0))' }}>
      <div className="w-full max-w-2xl">
        <StationComparison />
        {desktop && (
          <div className="flex justify-start mb-5">
            <Button type="button" variant="outline" onClick={() => logout(true)} className="gap-2 rounded-full bg-orange-500 text-white border-orange-600 hover:bg-orange-600 hover:text-white shadow-md">
              <LogOut className="w-4 h-4" /> Voltar para seleção de conta online/offline
            </Button>
          </div>
        )}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg shadow-primary/30" style={{ background: 'hsl(220 80% 50%)' }}>
            <Fuel className="w-8 h-8 text-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Selecione o Posto</h1>
          <p className="text-sm text-muted-foreground mt-1">{canAccessAllStations ? 'Escolha um posto para acessar diretamente' : 'Escolha um posto e digite a senha de acesso'}</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4">
            {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
          </div>
        ) : stations.length === 0 ? (
          <div className="text-center py-12 rounded-2xl" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
            <Fuel className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Nenhum posto cadastrado.</p>
            <p className="text-xs text-muted-foreground mt-1">Solicite ao administrador que cadastre um posto.</p>
            {canAccessAllStations && (
              <Button type="button" onClick={() => navigate('/postos')} className="mt-5 rounded-full bg-orange-500 text-white hover:bg-orange-600">
                <Plus className="mr-2 h-4 w-4" /> Criar Novo Posto
              </Button>
            )}
          </div>
        ) : !selectedStation ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {stations.map(station => (
              <button
                key={station.id}
                onClick={() => handleSelectStation(station)}
                className="group flex items-center gap-4 p-5 rounded-2xl text-left transition-all hover:scale-[1.02]"
                style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ background: 'hsl(220 80% 50%)' }}>
                  {station.logo_url ? (
                    <img src={station.logo_url} alt={station.name} className="w-full h-full object-cover" />
                  ) : (
                    <Fuel className="w-6 h-6 text-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-foreground">{station.name}</h3>
                  <p className="text-xs text-muted-foreground">Clique para acessar</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-blue-400 transition-colors" />
              </button>
            ))}
            {canAccessAllStations && (
              <button
                type="button"
                onClick={() => navigate('/postos')}
                className="group flex min-h-[88px] items-center gap-4 rounded-2xl border-2 border-dashed border-orange-400/70 p-5 text-left transition-all hover:scale-[1.02] hover:bg-orange-500/10"
              >
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white">
                  <Plus className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-foreground">Criar Novo Posto</h3>
                  <p className="text-xs text-muted-foreground">Cadastrar um novo posto na rede</p>
                </div>
                <ArrowRight className="h-5 w-5 text-orange-500 transition-colors" />
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="max-w-md mx-auto">
            <div className="rounded-2xl p-6" style={{ background: 'hsl(var(--surface-2))', border: '1px solid hsl(var(--surface-border))' }}>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ background: 'hsl(220 80% 50%)' }}>
                  {selectedStation.logo_url ? (
                    <img src={selectedStation.logo_url} alt={selectedStation.name} className="w-full h-full object-cover" />
                  ) : (
                    <Fuel className="w-5 h-5 text-foreground" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-foreground">{selectedStation.name}</h3>
                  <p className="text-xs text-muted-foreground">{canAccessAllStations ? 'Acesso administrativo liberado' : 'Digite a senha de acesso'}</p>
                </div>
              </div>

              {!canAccessAllStations && <div className="space-y-3">
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(''); }}
                    autoFocus
                    placeholder="Senha de acesso"
                    className="w-full pl-10 pr-10 py-3 rounded-xl text-foreground text-sm outline-none"
                    style={{ background: 'hsl(var(--surface-0))', border: '1px solid hsl(var(--surface-border))' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {error && <p className="text-xs text-red-400">{error}</p>}

                <Button type="submit" className="w-full" disabled={!password}>
                  Entrar
                </Button>

                <button
                  type="button"
                  onClick={() => { setSelectedStation(null); setPassword(''); setError(''); }}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-orange-600"
                >
                  <ArrowLeft className="w-3 h-3" />
                  Voltar para lista de postos
                </button>
              </div>}
            </div>
          </form>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {canAccessAllStations && <Button type="button" onClick={() => navigate('/postos')} className="rounded-full bg-orange-500 text-white hover:bg-orange-600">Gerenciar / cadastrar postos</Button>}
          <Link
            to="/atualizacoes"
            className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-md transition-colors hover:bg-orange-600"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Atualizações
          </Link>
          {canViewSourceCode && (
            <Link
              to="/codigo-fonte"
              className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-md transition-colors hover:bg-orange-600"
            >
              <Code2 className="w-3.5 h-3.5" /> Código-fonte do app
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}