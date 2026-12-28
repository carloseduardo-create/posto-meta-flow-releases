import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RefreshCw, Link2, Unlink } from 'lucide-react';
import { getOutbox } from '@/lib/offline/localDb';
import { syncNow } from '@/lib/offline/syncEngine';
import { useAuth } from '@/lib/AuthContext';

export default function SyncSection() {
  const { isOfflineSession, isOnlineAccountLinked, linkOnlineAccount, unlinkOnlineAccount } = useAuth();
  const [pending, setPending] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');\n  const [showOwnAccount, setShowOwnAccount] = useState(false);

  const refreshPending = async () => {
    try { setPending((await getOutbox()).length); } catch { setPending(0); }
  };

  useEffect(() => { refreshPending(); }, []);

  const sync = async (onlyPush) => {
    setBusy(true);
    setMessage(onlyPush ? 'Enviando pendências...' : 'Sincronizando dados...');
    try {
      const result = await syncNow({ pull: !onlyPush, push: true });
      await refreshPending();
      setMessage(
        onlyPush
          ? `${result.sent} alteração(ões) enviada(s).${result.failed ? ' Há pendências para nova tentativa.' : ''}`
          : `Sincronização concluída: ${result.sent} enviada(s), ${result.received} recebida(s)${result.failed ? `, ${result.failed} pendência(s)` : ''}.`
      );
    } catch (e) {
      setMessage(e?.message || 'Não foi possível sincronizar.');
    } finally {
      setBusy(false);
    }
  };

  const connect = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage('Validando conta Base44...');
    try {
      const info = await linkOnlineAccount({ email, password });
      setPassword('');
      setMessage(`Conta vinculada: ${info.email}. A sincronização ocorre a cada 30 segundos.`);
    } catch (err) {
      setMessage(err?.message || 'Não foi possível vincular a conta.');
    } finally {
      setBusy(false);
    }
  };

  const connectBase = async () => {
    setBusy(true);
    setMessage('Conectando com a conta Base do Meta...');
    try {
      const info = await linkOnlineAccount({ useBaseAccount: true });
      setMessage(`Conta Base vinculada: ${info.email}. A sincronização ocorre a cada 30 segundos.`);
    } catch (err) {
      setMessage(err?.message || 'Não foi possível vincular a conta Base.');
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      await unlinkOnlineAccount();
      setMessage('Conta desvinculada. Os dados locais e as pendências foram mantidos.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="rounded-xl p-4 space-y-3"
      style={{ background: 'hsl(var(--surface-1))', border: '1px solid hsl(var(--surface-border))' }}
    >
      <h2 className="text-sm font-bold text-foreground">Sincronização de dados</h2>
      <p className="text-[11px] text-muted-foreground">
        Independente da atualização do programa. Alterações aguardando envio: <strong className="text-foreground">{pending}</strong>
      </p>

      {isOfflineSession && (
        <div className="space-y-2 rounded-lg p-3" style={{ background: 'hsl(var(--surface-0))', border: '1px solid hsl(var(--surface-border))' }}>
          <p className="text-[11px] text-muted-foreground">
            {isOnlineAccountLinked
              ? 'Conta online vinculada. A sincronização roda automaticamente.'
              : 'Vincule a conta Base44 para enviar os dados deste computador.'}
          </p>
          {isOnlineAccountLinked ? (
            <Button size="sm" variant="outline" onClick={disconnect} disabled={busy}>
              <Unlink className="w-3.5 h-3.5" /> Desvincular conta
            </Button>
          ) : (
            <div className="space-y-2">
              <Button size="sm" onClick={connectBase} disabled={busy} className="w-full sm:w-auto">
                <Link2 className="w-3.5 h-3.5" /> Usar conta Base do Meta
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowOwnAccount(v => !v)} disabled={busy} className="w-full sm:w-auto">
                Vincular nova conta ou conta própria
              </Button>
              {showOwnAccount && <form onSubmit={connect} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="E-mail Base44" className="h-8 text-xs" />
                <Input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Senha" className="h-8 text-xs" />
                <Button size="sm" type="submit" disabled={busy}>
                  <Link2 className="w-3.5 h-3.5" /> Vincular
                </Button>
              </form>}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => sync(true)} disabled={busy}>
          <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Enviar pendências
        </Button>
        <Button size="sm" variant="secondary" onClick={() => sync(false)} disabled={busy}>
          Sincronizar agora
        </Button>
      </div>
      {message && <p className="text-[11px] text-muted-foreground">{message}</p>}
    </section>
  );
}