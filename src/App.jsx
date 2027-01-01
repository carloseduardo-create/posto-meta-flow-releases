import { Toaster } from "@/components/ui/toaster"
import GlobalRefreshButton from "@/components/desktop/GlobalRefreshButton"
import GlobalButtonSounds from "@/components/desktop/GlobalButtonSounds"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter, HashRouter, Route, Routes, Navigate } from 'react-router-dom';
import { lazy, Suspense, useState, useEffect } from 'react';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import AppLayout from '@/components/layout/AppLayout';
import Dashboard from '@/pages/Dashboard';
import DailySales from '@/pages/DailySales';
import GoalSettings from '@/pages/GoalSettings';
import Projecoes from '@/pages/Projecoes';
import AnaliseAlavancagem from '@/pages/AnaliseAlavancagem';
import ComparativoSemanal from '@/pages/ComparativoSemanal';
import Indicadores from '@/pages/Indicadores';
import Comissoes from '@/pages/Comissoes';
import Tutorial from '@/pages/Tutorial';
import SplashScreen from '@/components/SplashScreen';
import DesktopUpdatePrompts from '@/components/desktop/DesktopUpdatePrompts';
import { StationProvider } from '@/lib/StationContext';
import { ThemeProvider } from '@/lib/ThemeContext';
import StationGate from '@/components/StationGate';
import StationSettings from '@/pages/StationSettings';
import Updates from '@/pages/Updates';
import MyAccount from '@/pages/MyAccount';
import { useNavigate } from 'react-router-dom';
import SyncService from '@/components/SyncService';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';
import UpdateDataPanel from '@/components/UpdateDataPanel';
import DesktopMenuBar from '@/components/desktop/DesktopMenuBar';
import { getOfflineSession } from '@/lib/offline/localAuth';
import { getSyncMeta } from '@/lib/offline/localDb';

const SourceCode = lazy(() => import('@/pages/SourceCode'));

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin, user, isAuthenticated, isOfflineSession, isOnlineAccountLinked, isAdminGeneral } = useAuth();
  const desktopShell = isDesktopShell();
  const navigate = useNavigate();
  const [offlineAccount, setOfflineAccount] = useState(null);
  const [linkedAccount, setLinkedAccount] = useState(null);
  const [networkOnline, setNetworkOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : false);
  const [lastSyncError, setLastSyncError] = useState(null);
  const [screenRefreshKey, setScreenRefreshKey] = useState(0);

  useEffect(() => {
    const refreshCurrentScreen = () => setScreenRefreshKey(value => value + 1);
    window.addEventListener('metaflow:refresh-current-screen', refreshCurrentScreen);
    return () => window.removeEventListener('metaflow:refresh-current-screen', refreshCurrentScreen);
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (!desktopShell || !isAuthenticated) return;
      try {
        const [offline, linked, syncError] = await Promise.all([getOfflineSession(), getSyncMeta('linkedOnlineAccount'), getSyncMeta('lastSyncError')]);
        if (!active) return;
        setOfflineAccount(offline || null);
        setLinkedAccount(linked || null);
        setLastSyncError(syncError || null);
      } catch (error) { console.warn('Falha ao carregar o status do Desktop:', error); }
    };
    refresh();
    return () => { active = false; };
  }, [desktopShell, isAuthenticated, isOfflineSession, isOnlineAccountLinked, user]);

  useEffect(() => {
    if (!desktopShell) return undefined;

    let active = true;
    let checking = false;
    let timer = null;
    let controller = null;

    // navigator.onLine pode continuar true quando o cabo é removido.
    // Confirmamos conectividade real por dois serviços independentes.
    const checkInternet = async () => {
      if (!active || checking) return;
      if (!navigator.onLine) {
        controller?.abort();
        setNetworkOnline(false);
        return;
      }

      checking = true;
      const currentController = new AbortController();
      controller = currentController;
      const timeout = window.setTimeout(() => currentController.abort(), 2500);
      const endpoints = [
        'https://www.google.com/generate_204',
        'https://cloudflare.com/cdn-cgi/trace'
      ];

      try {
        await Promise.any(endpoints.map(url => fetch(url, {
          method: 'GET',
          mode: 'no-cors',
          cache: 'no-store',
          signal: currentController.signal
        })));
        if (active && navigator.onLine) setNetworkOnline(true);
      } catch (_) {
        if (active) setNetworkOnline(false);
      } finally {
        window.clearTimeout(timeout);
        checking = false;
        if (controller === currentController) controller = null;
      }
    };

    const handleOffline = () => {
      controller?.abort();
      setNetworkOnline(false);
    };
    const handleOnline = () => {
      setNetworkOnline(false);
      checkInternet();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    checkInternet();

    timer = window.setInterval(() => {
      checkInternet();
      getSyncMeta('lastSyncError').then(value => {
        if (active) setLastSyncError(value);
      }).catch(() => {});
    }, 5000);

    return () => {
      active = false;
      if (timer) window.clearInterval(timer);
      controller?.abort();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [desktopShell]);

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <ThemeProvider>
    <StationProvider>
    <>
    <DesktopMenuBar />
    {desktopShell && isAuthenticated && (
      <div className="sticky top-0 z-[70] flex min-h-12 w-full flex-wrap items-center justify-between gap-3 border-b bg-background/95 px-4 py-2 text-xs backdrop-blur">
        {isAdminGeneral ? (
          <div className="mr-auto flex items-center gap-2"><span className="rounded-full bg-orange-100 px-3 py-1.5 font-bold text-orange-800">ACESSO ADMINISTRATIVO</span><span className="font-semibold text-foreground">Administrador Geral</span></div>
        ) : isOfflineSession ? (
          <div className="mr-auto flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex flex-col gap-0.5">
              <span className="font-bold uppercase tracking-wide text-foreground">VOCÊ ESTÁ CONECTADO COM A CONTA OFFLINE</span>
              <span className="font-semibold text-foreground">{offlineAccount?.name || user?.name || user?.full_name || 'Usuário offline'}</span>
              <span className="text-muted-foreground">{offlineAccount?.email || user?.email || ''}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3 py-1.5 font-bold text-amber-900"><span className="h-2 w-2 rounded-full bg-amber-600" /> CONTA OFFLINE ATIVA</span>
            <span className={`rounded-full px-2.5 py-1.5 font-medium ${isOnlineAccountLinked || linkedAccount ? 'bg-emerald-100 text-emerald-800' : 'bg-muted text-muted-foreground'}`}>{isOnlineAccountLinked || linkedAccount ? (linkedAccount?.source === 'base-meta-default' ? 'Sincronização vinculada: Conta Base Meta' : `Sincronização vinculada${linkedAccount?.email ? `: ${linkedAccount.email}` : ''}`) : 'Conta Base44 não vinculada'}</span>
            {lastSyncError?.message && <span className="max-w-[260px] truncate text-red-700" title={lastSyncError.message}>Falha na sincronização: {lastSyncError.message}</span>}
          </div>
        ) : (
          <div className="mr-auto flex flex-wrap items-center gap-2">
            <span className="font-semibold text-foreground">CONTA ONLINE CONECTADA</span>
            <span className="text-muted-foreground">{user?.name || user?.full_name || user?.email || ''}</span>
          </div>
        )}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 font-bold ${networkOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}><span className={`h-2.5 w-2.5 rounded-full ${networkOnline ? 'bg-emerald-600' : 'bg-red-600'}`} />Internet: {networkOnline ? 'Online' : 'Offline'}</span>
          {isOfflineSession && <button type="button" onClick={() => navigate('/minha-conta')} className="rounded-lg border px-3 py-2 font-semibold hover:bg-muted">Minha conta</button>}
          {!isAdminGeneral && <UpdateDataPanel />}
        </div>
      </div>
    )}
    <Routes key={screenRefreshKey}>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/minha-conta" element={<MyAccount />} />
        <Route
          path="/codigo-fonte"
          element={
            (isAdminGeneral && user?.id === 'local-admin-general') ? (
              <Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Carregando código-fonte...</div>}>
                <SourceCode />
              </Suspense>
            ) : <Navigate to="/postos" replace />
          }
        />
        <Route path="/atualizacoes" element={<Updates />} />
        <Route path="/postos" element={<StationSettings />} />
        <Route element={<StationGate />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
          <Route path="/vendas" element={<DailySales />} />
          <Route path="/projecoes" element={<Projecoes />} />
          <Route path="/comissoes" element={<Comissoes />} />
          <Route path="/analise" element={<AnaliseAlavancagem />} />
          <Route path="/comparativo" element={<ComparativoSemanal />} />
          <Route path="/indicadores" element={<Indicadores />} />
          <Route path="/metas" element={<GoalSettings />} />
          <Route path="/tutorial" element={<Tutorial />} />
        </Route>
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </>
    </StationProvider>
    </ThemeProvider>
  );
};


function App() {
  const [splashDone, setSplashDone] = useState(false);
  useEffect(() => {
    const showSplash = () => setSplashDone(false);
    window.addEventListener('metaflow:show-splash', showSplash);
    return () => window.removeEventListener('metaflow:show-splash', showSplash);
  }, []);
  // Electron carrega o bundle por file://; HashRouter evita que o caminho do
  // Windows seja interpretado como rota. Na web continua BrowserRouter.
  const Router = window.location.protocol === 'file:' ? HashRouter : BrowserRouter;
  const desktopShell = isDesktopShell();

  // O áudio fica no componente raiz, fora do SplashScreen. Assim, quando a
  // tela de abertura termina e desmonta, a reprodução continua na próxima tela.
  // É iniciado uma única vez por abertura do aplicativo e não interfere no tempo do Splash.
  useEffect(() => {
    if (!desktopShell) return undefined;

    const startupAudio = new Audio('./brand/posto-meta-flow-startup.mp3');
    startupAudio.preload = 'auto';
    startupAudio.volume = 0.9;
    startupAudio.play().catch((error) => {
      console.warn('Não foi possível iniciar o áudio de abertura:', error);
    });

    return () => {
      startupAudio.pause();
      startupAudio.currentTime = 0;
    };
  }, [desktopShell]);

  // No Desktop, respeita a sessão persistida pelo AuthProvider.
  // O login só será solicitado quando não houver uma sessão válida salva.

  return (
    <>
      {!splashDone && <SplashScreen onDone={() => setSplashDone(true)} />}
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          {desktopShell && <SyncService />}
          {desktopShell && splashDone && <DesktopUpdatePrompts />}
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          {splashDone && <GlobalRefreshButton />}
          {splashDone && <GlobalButtonSounds />}
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </>
  )
}

export default App