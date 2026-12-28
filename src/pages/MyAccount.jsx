import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { isDesktopShell } from '@/lib/desktop/isDesktopShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, UserRound, Save, ShieldCheck } from 'lucide-react';

export default function MyAccount() {
  const { user, isOfflineSession, updateOfflineProfile } = useAuth();
  const navigate = useNavigate();
  const desktop = isDesktopShell();
  const [name, setName] = useState(user?.name || user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { setName(user?.name || user?.full_name || ''); setEmail(user?.email || ''); }, [user]);

  if (!desktop || !isOfflineSession) return (
    <div className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-bold">Minha conta</h1>
      <p className="mt-2 text-sm text-muted-foreground">A edição local de usuário, e-mail e senha está disponível quando você entra com uma conta offline no Desktop.</p>
      <Button className="mt-5" variant="outline" onClick={() => navigate(-1)}>Voltar</Button>
    </div>
  );

  const handleSave = async (e) => {
    e.preventDefault(); setError(''); setMessage('');
    if (newPassword && newPassword !== confirmPassword) { setError('A confirmação da nova senha não confere.'); return; }
    setSaving(true);
    try {
      const updated = await updateOfflineProfile({ name, email, currentPassword, newPassword });
      setName(updated.name); setEmail(updated.email); setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      setMessage('Dados da conta offline atualizados neste computador.');
    } catch (err) { setError(err?.message || 'Não foi possível atualizar a conta.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 md:p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10"><UserRound className="h-6 w-6 text-primary" /></div>
        <div><h1 className="text-2xl font-bold">Minha conta offline</h1><p className="text-sm text-muted-foreground">Altere seus próprios dados sem precisar de administrador.</p></div>
      </div>
      <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2 font-medium text-foreground"><ShieldCheck className="h-4 w-4" /> Segurança da conta</div>
        Para salvar qualquer alteração, informe sua senha atual. A nova senha é opcional e deve ter pelo menos 8 caracteres.
      </div>
      <form onSubmit={handleSave} className="space-y-4 rounded-xl border bg-card p-5">
        <div className="space-y-2"><Label>Nome de usuário</Label><Input value={name} onChange={e => setName(e.target.value)} required /></div>
        <div className="space-y-2"><Label>E-mail</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <div className="space-y-2"><Label>Senha atual (obrigatória para confirmar)</Label><Input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required autoComplete="current-password" /></div>
        <div className="border-t pt-4"><p className="mb-3 text-sm font-semibold">Alterar senha (opcional)</p><div className="space-y-2"><Label>Nova senha</Label><Input type="password" minLength={8} value={newPassword} onChange={e => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="Deixe em branco para manter a atual" /></div><div className="mt-3 space-y-2"><Label>Confirmar nova senha</Label><Input type="password" minLength={8} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} autoComplete="new-password" /></div></div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {message && <p role="status" className="text-sm text-emerald-600">{message}</p>}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving || !currentPassword} className="gap-2"><Save className="h-4 w-4" />{saving ? 'Salvando...' : 'Salvar alterações'}</Button><Button type="button" variant="outline" onClick={() => navigate(-1)}><ArrowLeft className="mr-2 h-4 w-4" />Voltar</Button></div>
      </form>
    </div>
  );
}
