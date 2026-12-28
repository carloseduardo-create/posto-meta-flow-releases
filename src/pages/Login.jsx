import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Fuel, Mail, Lock, Eye, EyeOff, WifiOff, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';
import { listOfflineUsers } from '@/lib/offline/localAuth';

export default function Login() {
  const { loginOffline, createOfflineUser, establishOnlineSession, rememberOfflineAccount, loginAdmin } = useAuth();
  const navigate = useNavigate();
  const desktop = isDesktopShell();
  const [mode, setMode] = useState('online');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [offlineAccounts, setOfflineAccounts] = useState([]);
  const [rememberThisDevice, setRememberThisDevice] = useState(true);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  const offlineMode = desktop && mode === 'offline';

  useEffect(() => {
    if (!offlineMode) return;
    let active = true;
    listOfflineUsers().then(accounts => { if (active) setOfflineAccounts(accounts); }).catch(() => {});
    return () => { active = false; };
  }, [offlineMode]);

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await base44.auth.loginViaEmailPassword(email, password);
      // No Desktop, mantém a identidade offline selecionada no armazenamento.
      // A sessão online vale para esta abertura; no próximo início a conta offline
      // volta a ter prioridade, permitindo trabalhar sem precisar desvincular nada.
      // No Electron a interface roda por file://: navega pelo router e sincroniza
      // a sessão antes, para o app não voltar à tela de login.
      if (desktop) {
        await establishOnlineSession(email);
        navigate('/', { replace: true });
      } else {
        window.location.href = '/';
      }
    } catch (err) {
      setError(err?.message || 'Não foi possível entrar na conta online. Verifique e-mail, senha e conexão.');
    } finally {
      setLoading(false);
    }
  };

  const selectOfflineAccount = async (account) => {
    setEmail(account.email);
    setPassword('');
    try {
      const savedPassword = await window.metaFlowDesktop?.getSavedOfflinePassword?.(account.email);
      if (savedPassword) setPassword(savedPassword);
    } catch (_) {}
  };

  const handleOffline = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const localUser = await loginOffline({ email, password });
      await rememberOfflineAccount(localUser.id, rememberThisDevice, { email: localUser.email, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.message || 'Não foi possível entrar no acesso offline.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOffline = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const localUser = await createOfflineUser({ name, email, password });
      await rememberOfflineAccount(localUser.id, rememberThisDevice, { email: localUser.email, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.message || 'Não foi possível criar o acesso offline.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminLoading(true);
    try {
      await loginAdmin({ username: adminUsername, password: adminPassword });
      navigate('/codigo-fonte', { replace: true });
    } catch (err) {
      setAdminError(err?.message || 'Não foi possível validar o acesso administrativo.');
    } finally {
      setAdminLoading(false);
    }
  };

  const handleGoogle = () => {
    base44.auth.loginWithProvider('google', window.location.origin);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary mx-auto flex items-center justify-center mb-4">
            <Fuel className="w-7 h-7 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Posto 29</h1>
          <p className="text-sm text-muted-foreground mt-1">Gestão de Metas</p>
        </div>

        {adminOpen ? (
          <div className="space-y-4 rounded-xl border border-orange-300/60 bg-orange-500/5 p-4">
            <div><h2 className="text-base font-bold">Acesso administrativo</h2><p className="mt-1 text-xs text-muted-foreground">Entre com suas credenciais de Administrador Geral.</p></div>
            <form onSubmit={handleAdminLogin} className="space-y-3">
              <div className="space-y-1.5"><Label className="text-xs">Usuário</Label><Input autoComplete="username" value={adminUsername} onChange={e => setAdminUsername(e.target.value)} placeholder="Usuário administrativo" required /></div>
              <div className="space-y-1.5"><Label className="text-xs">Senha</Label><Input type="password" autoComplete="current-password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="Senha administrativa" required /></div>
              {adminError && <p className="text-xs text-destructive">{adminError}</p>}
              <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={adminLoading}>{adminLoading ? 'Validando...' : 'Entrar como Administrador Geral'}</Button>
            </form>
            <Button type="button" variant="outline" className="w-full" onClick={() => { setAdminOpen(false); setAdminError(''); setAdminPassword(''); }}>Voltar ao login principal</Button>
          </div>
        ) : <>
        {desktop && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={mode === 'online' ? 'default' : 'outline'}
              onClick={() => switchMode('online')}
            >
              Conectar Online
            </Button>
            <Button
              type="button"
              variant={mode === 'offline' ? 'default' : 'outline'}
              onClick={() => switchMode('offline')}
              className="gap-2"
            >
              <WifiOff className="w-4 h-4" /> Conectar Offline
            </Button>
          </div>
        )}

        {offlineMode && (
          <div className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
            O acesso offline é criado neste computador e é independente da conta Base44. Os dados são sincronizados quando uma conta online estiver vinculada.
          </div>
        )}

        {offlineMode && offlineAccounts.length > 0 && (
          <div className="space-y-2 rounded-lg border border-border p-3">
            <div className="text-xs font-semibold text-foreground">Contas offline cadastradas neste computador</div>
            <div className="space-y-1">
              {offlineAccounts.map(account => (
                <button key={account.id} type="button"
                  onClick={() => selectOfflineAccount(account)}
                  className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-colors hover:border-primary hover:bg-primary/5 ${email === account.email ? 'border-primary bg-primary/5' : 'border-border'}`}>
                  <span><span className="block font-medium text-foreground">{account.name}</span><span className="text-muted-foreground">{account.email}</span></span>
                  <span className="text-primary">Selecionar</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={offlineMode ? handleOffline : handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-medium">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="pl-10"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Senha</Label>
              {!offlineMode && (
                <Link to="/forgot-password" className="text-xs text-primary hover:underline">Esqueci a senha</Link>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-10 pr-10"
                required
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2">
                {showPassword ? <EyeOff className="w-4 h-4 text-muted-foreground" /> : <Eye className="w-4 h-4 text-muted-foreground" />}
              </button>
            </div>
          </div>
          {offlineMode && (
            <label className="flex cursor-pointer items-start gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={rememberThisDevice} onChange={e => setRememberThisDevice(e.target.checked)} className="mt-0.5 accent-primary" />
              <span><span className="font-medium text-foreground">Manter conectado neste computador</span><span className="mt-0.5 block">Na próxima abertura, entrar automaticamente nesta conta. Qualquer pessoa que usar este perfil do Windows poderá acessá-la.</span></span>
            </label>
          )}
          {error && <p className="text-xs text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Conectando...' : offlineMode ? 'Entrar offline' : (desktop ? 'Entrar online' : 'Entrar')}
          </Button>
        </form>

        {offlineMode ? (
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <UserPlus className="w-4 h-4" /> Criar usuário offline neste computador
            </div>
            <form onSubmit={handleCreateOffline} className="space-y-3">
              <div className="space-y-2">
                <Label className="text-xs font-medium">Nome</Label>
                <Input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Nome do usuário"
                  required
                />
              </div>
              <Button type="submit" variant="secondary" className="w-full" disabled={loading}>
                Criar acesso offline
              </Button>
            </form>
            <p className="text-xs text-muted-foreground">
              Usa o e-mail e a senha acima, com no mínimo 8 caracteres. O cadastro offline não cria uma conta Base44.
            </p>
          </div>
        ) : (
          <>
            {!desktop && (
              <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">ou</span></div>
                </div>
                <Button variant="outline" className="w-full" onClick={handleGoogle}>
                  Continuar com Google
                </Button>
              </>
            )}
            <p className="text-center text-xs text-muted-foreground">
              Não tem conta? <Link to="/register" className="text-primary hover:underline font-medium">Cadastre-se</Link>
            </p>
          </>
        )}
        {desktop && <Button type="button" variant="outline" className="w-full border-orange-400/60 text-orange-600 hover:bg-orange-500/10" onClick={() => { setAdminOpen(true); setAdminError(''); setAdminPassword(''); }}>Acesso administrativo</Button>}
        </>}
      </div>
    </div>
  );
}