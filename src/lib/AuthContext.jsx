import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { createAxiosClient } from '@base44/sdk/dist/utils/axios-client';
import { base44 } from '@/api/base44Client';
import { appParams } from '@/lib/app-params';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';
import { clearOfflineSession, getOfflineSession, loginOfflineUser, registerOfflineUser, setRememberedOfflineUser, updateOfflineUserProfile } from '@/lib/offline/localAuth';
import { getSyncMeta, setSyncMeta } from '@/lib/offline/localDb';

const AuthContext = createContext();
const desktop = isDesktopShell();

// Conta Base de teste solicitada para vinculação rápida no Desktop.
// As credenciais ficam no código do aplicativo e não são exibidas na interface.
const META_BASE_TEST_ACCOUNT = {
  email: "carlosgedon@gmail.com",
  password: "Ceu260190+-"
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isOfflineSession, setIsOfflineSession] = useState(false);
  const [isOnlineAccountLinked, setIsOnlineAccountLinked] = useState(false);
  const [isAdminGeneral, setIsAdminGeneral] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [appPublicSettings, setAppPublicSettings] = useState(null); // Contains only { id, public_settings }

  const applyOfflineSession = useCallback(async () => {
    if (!desktop) return false;
    const localUser = await getOfflineSession();
    if (!localUser) return false;
    setUser(localUser);
    setIsAuthenticated(true);
    setIsOfflineSession(true);
    setIsAdminGeneral(false);
    setIsAdminGeneral(false);
    try {
      const linked = await getSyncMeta('linkedOnlineAccount');
      if (linked?.email?.toLowerCase() === META_BASE_TEST_ACCOUNT.email.toLowerCase() && linked.source !== 'base-meta-default') {
        await setSyncMeta('linkedOnlineAccount', { ...linked, source: 'base-meta-default' });
      }
      setIsOnlineAccountLinked(!!linked);
    } catch { setIsOnlineAccountLinked(false); }
    setAuthError(null);
    setAuthChecked(true);
    setIsLoadingAuth(false);
    setIsLoadingPublicSettings(false);
    return true;
  }, []);

  useEffect(() => {
    checkAppState();
  }, []);

  const checkAppState = async () => {
    // No Desktop (file://), não chamar o endpoint relativo /api/apps/public:
    // ele resolveria para file:///api/... . A sessão offline persistida tem
    // prioridade; o acesso online usa a sessão registrada após o login.
    if (desktop) {
      setIsLoadingPublicSettings(false);
      // A sessão offline persistida sempre tem prioridade sobre o token Base44
      // usado exclusivamente para sincronização.
      if (await applyOfflineSession()) return;
      // Não consultar a entidade protegida Users apenas para descobrir quem
      // está conectado. A sessão online do Desktop é registrada no login.
      await checkUserAuth();
      return;
    }
    try {
      setIsLoadingPublicSettings(true);
      setAuthError(null);

      // First, check app public settings (with token if available)
      // This will tell us if auth is required, user not registered, etc.
      const appClient = createAxiosClient({
        baseURL: `/api/apps/public`,
        headers: {
          'X-App-Id': appParams.appId
        },
        token: appParams.token, // Include token if available
        interceptResponses: true
      });

      try {
        const publicSettings = await appClient.get(`/prod/public-settings/by-id/${appParams.appId}`);
        setAppPublicSettings(publicSettings);

        // If we got the app public settings successfully, check if user is authenticated
        if (appParams.token) {
          await checkUserAuth();
        } else {
          setIsLoadingAuth(false);
          setIsAuthenticated(false);
          setAuthChecked(true);
        }
        setIsLoadingPublicSettings(false);
      } catch (appError) {
        console.error('App state check failed:', appError);

        if (await applyOfflineSession()) return;

        // Handle app-level errors
        if (appError.status === 403 && appError.data?.extra_data?.reason) {
          const reason = appError.data.extra_data.reason;
          if (reason === 'auth_required') {
            setAuthError({
              type: 'auth_required',
              message: 'Authentication required'
            });
          } else if (reason === 'user_not_registered') {
            setAuthError({
              type: 'user_not_registered',
              message: 'User not registered for this app'
            });
          } else {
            setAuthError({
              type: reason,
              message: appError.message
            });
          }
        } else {
          setAuthError({
            type: 'unknown',
            message: appError.message || 'Failed to load app'
          });
        }
        setIsLoadingPublicSettings(false);
        setIsLoadingAuth(false);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      if (await applyOfflineSession()) return;
      setAuthError({
        type: 'unknown',
        message: error.message || 'An unexpected error occurred'
      });
      setIsLoadingPublicSettings(false);
      setIsLoadingAuth(false);
    }
  };

  const checkUserAuth = async () => {
    if (desktop) {
      setIsLoadingAuth(true);
      if (await applyOfflineSession()) return;
      const savedOnline = await getSyncMeta('desktopOnlineSession').catch(() => null);
      const token = localStorage.getItem('base44_access_token') || localStorage.getItem('token');
      if (savedOnline && token) {
        setUser(savedOnline);
        setIsAuthenticated(true);
        setIsOfflineSession(false);
        setIsAdminGeneral(false);
        setIsLoadingAuth(false);
        setAuthChecked(true);
        setAuthError(null);
        return;
      }
      setUser(null);
      setIsAuthenticated(false);
      setIsOfflineSession(false);
      setIsAdminGeneral(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
      setAuthError(null);
      return;
    }

    try {
      setIsLoadingAuth(true);
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      setIsAuthenticated(true);
      setIsOfflineSession(false);
      setIsAdminGeneral(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
      setAuthError(null);
    } catch (error) {
      console.error('User auth check failed:', error);
      setIsLoadingAuth(false);
      setIsAuthenticated(false);
      setIsAdminGeneral(false);
      setAuthChecked(true);
      if (error.status === 401 || error.status === 403) {
        setAuthError({ type: 'auth_required', message: 'Authentication required' });
      }
    }
  };

  const loginAdmin = async ({ username, password }) => {
    if (!desktop || !window.metaFlowDesktop?.authenticateAdmin) throw new Error('Acesso administrativo disponível somente no aplicativo Windows.');
    const result = await window.metaFlowDesktop.authenticateAdmin({ username, password });
    if (!result?.authenticated) throw new Error(result?.temporarilyBlocked ? 'Muitas tentativas. Aguarde 30 segundos e tente novamente.' : 'Usuário ou senha administrativa incorretos.');
    setUser({ id: 'local-admin-general', name: 'Administrador Geral', full_name: 'Administrador Geral', role: 'admin', isAdminGeneral: true });
    setIsAuthenticated(true);
    setIsOfflineSession(false);
    setIsAdminGeneral(true);
    setIsLoadingAuth(false);
    setIsLoadingPublicSettings(false);
    setAuthChecked(true);
    setAuthError(null);
    return true;
  };

  const establishOnlineSession = async (email) => {
    const session = { email: String(email || '').trim().toLowerCase(), name: String(email || '').trim(), online: true, connectedAt: new Date().toISOString() };
    await setSyncMeta('desktopOnlineSession', session);
    setUser(session);
    setIsAuthenticated(true);
    setIsOfflineSession(false);
    setIsAdminGeneral(false);
    setIsLoadingAuth(false);
    setIsLoadingPublicSettings(false);
    setAuthChecked(true);
    setAuthError(null);
    return session;
  };

  const loginOffline = async (credentials) => {
    const localUser = await loginOfflineUser(credentials);
    setUser(localUser);
    setIsAuthenticated(true);
    setIsOfflineSession(true);
    try { setIsOnlineAccountLinked(!!(await getSyncMeta('linkedOnlineAccount'))); } catch { setIsOnlineAccountLinked(false); }
    setAuthError(null);
    setAuthChecked(true);
    setIsLoadingAuth(false);
    setIsLoadingPublicSettings(false);
    return localUser;
  };

  const rememberOfflineAccount = async (userId, enabled, credentials = null) => {
    await setRememberedOfflineUser(userId, enabled);
    if (!desktop || !window.metaFlowDesktop) return;
    if (enabled && credentials?.email && credentials?.password) {
      await window.metaFlowDesktop.saveOfflineCredentials(credentials);
    } else if (!enabled && credentials?.email) {
      await window.metaFlowDesktop.clearOfflineCredentials(credentials.email);
    }
  };

  const updateOfflineProfile = async (details) => {
    if (!isOfflineSession || !user?.id) throw new Error('Entre com sua conta offline para alterar os dados.');
    const updated = await updateOfflineUserProfile({ ...details, userId: user.id });
    setUser(updated);
    return updated;
  };

  const createOfflineUser = async (details) => {
    const localUser = await registerOfflineUser(details);
    setUser(localUser);
    setIsAuthenticated(true);
    setIsOfflineSession(true);
    try { setIsOnlineAccountLinked(!!(await getSyncMeta('linkedOnlineAccount'))); } catch { setIsOnlineAccountLinked(false); }
    setAuthError(null);
    setAuthChecked(true);
    setIsLoadingAuth(false);
    setIsLoadingPublicSettings(false);
    return localUser;
  };

  const linkOnlineAccount = async ({ email, password, useBaseAccount = false }) => {
    if (useBaseAccount) {
      email = META_BASE_TEST_ACCOUNT.email;
      password = META_BASE_TEST_ACCOUNT.password;
    }
    if (!isOfflineSession) throw new Error('Entre primeiro com seu usuário offline para vincular a conta Base44.');
    if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Error('Conecte o computador à internet para vincular a conta online.');

    // Reutiliza exatamente o fluxo do SDK que já funcionava na versão antiga.
    // O login grava o token no armazenamento do SDK; mantemos intacta a sessão
    // offline no AuthContext e apenas registramos os dados da conta vinculada.
    // loginViaEmailPassword validates credentials and stores the SDK token.
    // Avoid auth.me()/the protected built-in Users entity, which can return
    // 'Authentication required to view users' for ordinary app users.
    await base44.auth.loginViaEmailPassword(String(email || '').trim(), password);
    const linked = {
      email: String(email || '').trim().toLowerCase(),
      name: '',
      source: useBaseAccount ? 'base-meta-default' : 'custom',
      linkedAt: new Date().toISOString()
    };
    await setSyncMeta('linkedOnlineAccount', linked);
    setIsOnlineAccountLinked(true);
    return linked;
  };

  const unlinkOnlineAccount = async () => {
    await setSyncMeta('linkedOnlineAccount', null);
    setIsOnlineAccountLinked(false);
    // Mantém a sessão local ativa; a sincronização deixa de iniciar sem o vínculo salvo.
  };

  const logout = (shouldRedirect = true) => {
    if (isAdminGeneral) {
      window.metaFlowDesktop?.logoutAdmin?.().catch(() => {});
      setIsAdminGeneral(false);
      setUser(null);
      setIsAuthenticated(false);
      setIsOfflineSession(false);
      setIsAdminGeneral(false);
      setAuthChecked(true);
      setAuthError(null);
      if (shouldRedirect) window.location.hash = '#/login';
      return;
    }
    if (isOfflineSession) {
      clearOfflineSession().catch(() => {});
      setUser(null);
      setIsAuthenticated(false);
      setIsOfflineSession(false);
      setAuthChecked(true);
      setAuthError(null);
      if (shouldRedirect) window.location.hash = '#/login';
      return;
    }
    setSyncMeta('desktopOnlineSession', null).catch(() => {});
    setUser(null);
    setIsAuthenticated(false);
    setIsOfflineSession(false);
    setIsAdminGeneral(false);

    if (desktop) {
      // O redirect padrão do SDK aponta para /api/apps/auth/login. Em file://
      // isso vira um caminho local C:\api\..., causando ERR_FILE_NOT_FOUND.
      // No Desktop limpamos o token sem redirect e usamos a rota HashRouter.
      Promise.resolve(base44.auth.logout()).finally(() => {
        if (shouldRedirect) window.location.hash = '#/login';
      });
    } else if (shouldRedirect) {
      base44.auth.logout(window.location.href);
    } else {
      base44.auth.logout();
    }
  };

  const navigateToLogin = () => {
    if (desktop) {
      window.location.hash = '#/login';
      return;
    }
    base44.auth.redirectToLogin(window.location.href);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      isOfflineSession,
      isLoadingAuth,
      isLoadingPublicSettings,
      authError,
      appPublicSettings,
      authChecked,
      isOnlineAccountLinked,
      isAdminGeneral,
      loginAdmin,
      linkOnlineAccount,
      unlinkOnlineAccount,
      loginOffline,
      createOfflineUser,
      rememberOfflineAccount,
      updateOfflineProfile,
      logout,
      navigateToLogin,
      checkUserAuth,
      establishOnlineSession,
      checkAppState
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};