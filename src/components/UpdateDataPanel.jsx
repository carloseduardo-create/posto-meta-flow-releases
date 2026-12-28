import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FolderOpen, RefreshCw, X, Link2, Unlink, ExternalLink } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { replaceEntityCache, getOutbox } from '@/lib/offline/localDb';
import { syncNow } from '@/lib/offline/syncEngine';
import { useAuth } from '@/lib/AuthContext';

export default function UpdateDataPanel() {
  const { isOfflineSession, isOnlineAccountLinked, linkOnlineAccount, unlinkOnlineAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [syncMessage, setSyncMessage] = useState('');
  const [linkEmail, setLinkEmail] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const [showOwnAccount, setShowOwnAccount] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkedInfo, setLinkedInfo] = useState(null);
  const desktop = typeof window !== 'undefined' && !!window.metaFlowDesktop;

  const refreshPending = async () => { try { setPendingCount((await getOutbox()).length); } catch { setPendingCount(0); } };
  useEffect(() => { if (open) { refreshPending(); getLinkedInfo(); } }, [open]);
  const getLinkedInfo = async () => { try { const { getSyncMeta } = await import('@/lib/offline/localDb'); setLinkedInfo(await getSyncMeta('linkedOnlineAccount')); } catch { setLinkedInfo(null); } };
  const connectAccount = async (e) => { e.preventDefault(); setLinkBusy(true); setSyncMessage('Validando conta Base44...'); try { const info = await linkOnlineAccount({ email: linkEmail, password: linkPassword }); setLinkedInfo(info); setLinkPassword(''); setSyncMessage(`Conta online vinculada: ${info.email}. A sincronização automática ocorrerá a cada 30 segundos.`); } catch (err) { setSyncMessage(err?.message || 'Não foi possível vincular a conta online.'); } finally { setLinkBusy(false); } };
  const connectBaseAccount = async () => { setLinkBusy(true); setSyncMessage('Conectando com a conta Base do Meta...'); try { const info = await linkOnlineAccount({ useBaseAccount: true }); setLinkedInfo(info); setSyncMessage(`Conta Base vinculada: ${info.email}. A sincronização automática ocorrerá a cada 30 segundos.`); } catch (err) { setSyncMessage(err?.message || 'Não foi possível vincular a conta Base.'); } finally { setLinkBusy(false); } };
  const disconnectAccount = async () => { setLinkBusy(true); try { await unlinkOnlineAccount(); setLinkedInfo(null); setSyncMessage('Conta online desvinculada. Os dados locais e as pendências foram mantidos.'); } catch (err) { setSyncMessage(err?.message || 'Não foi possível desvincular a conta.'); } finally { setLinkBusy(false); } };
  const openOnlineApp = () => window.open('https://antique-posto-meta-flow.base44.app', '_blank', 'noopener,noreferrer');

  const sendPending = async () => {
    setBusy(true); setSyncMessage('Enviando alterações pendentes...');
    try { const result = await syncNow({ pull: false, push: true }); await refreshPending(); setSyncMessage(`${result.sent} alteração(ões) enviada(s). ${result.failed ? 'Há operações aguardando nova tentativa.' : 'Tudo enviado.'}`); }
    catch (e) { setSyncMessage(e?.message || 'Não foi possível sincronizar.'); } finally { setBusy(false); }
  };
  const syncBoth = async () => {
    setBusy(true); setSyncMessage('Sincronizando dados...');
    try { const result = await syncNow(); await refreshPending(); setSyncMessage(`Sincronização concluída: ${result.sent} enviada(s), ${result.received} registro(s) recebidos${result.failed ? `, ${result.failed} pendência(s)` : ''}.`); }
    catch (e) { setSyncMessage(e?.message || 'Não foi possível sincronizar.'); } finally { setBusy(false); }
  };

  const download = async () => {
    setBusy(true); setMessage('');
    try {
      if (!desktop) throw new Error('Esta função fica disponível na versão instalada do Windows.');
      const folder = await window.metaFlowDesktop.chooseFolder();
      if (!folder) { setBusy(false); return; }
      setMessage('Conectando ao Base44 e baixando os dados...');
      const [stations, sales, goals] = await Promise.all([
        base44.entities.Station.filter({}, 'name'),
        base44.entities.DailySale.filter({}),
        base44.entities.MonthlyGoal.filter({})
      ]);
      await Promise.all([replaceEntityCache('Station', stations), replaceEntityCache('DailySale', sales), replaceEntityCache('MonthlyGoal', goals)]);
      await refreshPending();
      const payload = { app: 'Posto Meta Flow', appId: '6a22aa98f249ce09d655d5d5', exportedAt: new Date().toISOString(), entities: { Station: stations, DailySale: sales, MonthlyGoal: goals } };
      const result = await window.metaFlowDesktop.saveData({ folder, fileName: `meta-flow-atualizacao-${new Date().toISOString().slice(0,10)}.json`, content: payload });
      setMessage(`Atualização concluída. ${stations.length} postos, ${sales.length} vendas e ${goals.length} metas salvos em: ${result.path}`);
    } catch (e) { setMessage(e?.message || 'Não foi possível baixar os dados.'); }
    finally { setBusy(false); }
  };

  return <>
    <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-2"><Download className="w-4 h-4"/>Atualização</Button>
    {open && createPortal(<div className="fixed inset-0 z-[10000] flex items-start sm:items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="update-data-title">
      <div className="relative my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-y-auto rounded-2xl border border-border bg-background p-4 sm:p-6 shadow-2xl">
        <div className="mb-4 flex shrink-0 items-start justify-between gap-3"><div><h2 id="update-data-title" className="text-lg font-bold">Atualização de dados</h2><p className="text-sm text-muted-foreground">Baixar os dados atuais do Base44 para a base local e gerar uma cópia de segurança.</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Fechar janela de atualização" title="Fechar" className="sticky top-0 z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"><X className="h-5 w-5"/></button></div>
        <div className="space-y-4">
        <div className="rounded-xl border border-border p-4 text-sm text-muted-foreground">Baixa os postos, vendas diárias e metas mensais do Base44, atualiza a cópia local deste computador e também gera um arquivo JSON de segurança. Não apaga os dados online.</div>
        <div className="text-xs text-muted-foreground">Alterações aguardando sincronização: {pendingCount}</div>
        {isOfflineSession && <div className="rounded-xl border border-border p-4 space-y-3">
          <div><h3 className="font-semibold text-sm">Vincular conta online</h3><p className="text-xs text-muted-foreground">Conecte sua conta Base44 sem sair do usuário offline. Após o vínculo, os dados serão sincronizados automaticamente a cada 30 segundos quando houver internet.</p></div>
          {isOnlineAccountLinked || linkedInfo ? <div className="space-y-2"><p className="text-xs text-green-600">Conta vinculada: {linkedInfo?.source === 'base-meta-default' ? `Conta padrão do programa · ${linkedInfo.email}` : (linkedInfo?.email || 'Conta Base44 conectada')}</p><Button type="button" variant="outline" size="sm" onClick={disconnectAccount} disabled={linkBusy} className="gap-2"><Unlink className="w-4 h-4"/>Desvincular conta online</Button></div> : <div className="space-y-2"><Button type="button" onClick={connectBaseAccount} disabled={linkBusy || !navigator.onLine} className="w-full gap-2"><Link2 className="w-4 h-4"/>Usar conta Base do Meta</Button><Button type="button" variant="outline" onClick={()=>setShowOwnAccount(v=>!v)} disabled={linkBusy} className="w-full">Vincular nova conta ou conta própria</Button>{showOwnAccount && <form onSubmit={connectAccount} className="space-y-2"><input type="email" required value={linkEmail} onChange={e=>setLinkEmail(e.target.value)} placeholder="E-mail da conta Base44" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"/><input type="password" required value={linkPassword} onChange={e=>setLinkPassword(e.target.value)} placeholder="Senha da conta Base44" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"/><Button type="submit" disabled={linkBusy || !navigator.onLine} className="w-full gap-2">{linkBusy?<RefreshCw className="w-4 h-4 animate-spin"/>:<Link2 className="w-4 h-4"/>}Vincular conta online</Button></form>}</div>}
        </div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button variant="secondary" onClick={sendPending} disabled={busy || !navigator.onLine || (isOfflineSession && !isOnlineAccountLinked)}>Enviar pendências</Button>
          <Button variant="secondary" onClick={syncBoth} disabled={busy || !navigator.onLine || (isOfflineSession && !isOnlineAccountLinked)}>Sincronizar agora</Button>
        </div>
        <Button variant="outline" onClick={openOnlineApp} className="w-full gap-2"><ExternalLink className="w-4 h-4"/>Abrir versão atual do Base44</Button>
        <p className="text-xs text-muted-foreground">As alterações de dados sincronizam automaticamente. O botão acima abre a versão publicada no Base44; ele não substitui os arquivos do programa Windows. Para aplicar modificações de código do Base44 no aplicativo instalado, ainda é necessário gerar e instalar uma nova versão do instalador.</p>
        {syncMessage && <p className="text-xs break-words text-muted-foreground">{syncMessage}</p>}
        <Button onClick={download} disabled={busy || !desktop || (isOfflineSession && !isOnlineAccountLinked) || !navigator.onLine} className="w-full gap-2">{busy ? <RefreshCw className="w-4 h-4 animate-spin"/> : <FolderOpen className="w-4 h-4"/>}{busy ? 'Baixando...' : 'Selecionar pasta e baixar'}</Button>
        {!desktop && <p className="text-xs text-amber-500">Disponível no aplicativo instalado para Windows.</p>}
        {message && <p className="text-xs break-words text-muted-foreground">{message}</p>}
        </div>
      </div>
    </div>, document.body)}
  </>;
}
