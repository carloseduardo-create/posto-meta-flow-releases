import { remoteBase44 } from '@/api/base44Client';
import { dbDelete, dbGet, dbGetAll, dbPut, getOutbox, markOutboxDone, markOutboxRetry, replaceEntityCache, saveRemoteLink, setSyncMeta, getSyncMeta } from './localDb';

const ENTITIES = ['Station', 'DailySale', 'MonthlyGoal'];
let running = false;

function replaceIds(value, from, to) {
  if (Array.isArray(value)) return value.map(v => replaceIds(v, from, to));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceIds(v, from, to)]));
  return value === from ? to : value;
}

async function remapLocalId(entity, local, remote) {
  const row = await dbGet(entity, local);
  if (row) {
    await dbDelete(entity, local);
    await dbPut(entity, { ...replaceIds(row, local, remote), id: remote, _syncState: 'synced' });
  }
  await saveRemoteLink(entity, local, remote);
  // Replace foreign-key references in all locally cached records and queued payloads.
  for (const name of ENTITIES) {
    for (const item of await dbGetAll(name)) {
      const next = replaceIds(item, local, remote);
      if (JSON.stringify(next) !== JSON.stringify(item)) await dbPut(name, next);
    }
  }
  for (const op of await getOutbox()) {
    const next = replaceIds(op, local, remote);
    if (JSON.stringify(next) !== JSON.stringify(op)) await dbPut('outbox', next);
  }
}

async function resolveRefs(value) {
  if (Array.isArray(value)) return Promise.all(value.map(v => resolveRefs(v)));
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'string' && v.startsWith('local_')) {
      let found = null;
      const links = await dbGetAll('remoteLinks');
      for (const e of ENTITIES) {
        const link = links.find(x => x.entity === e && x.localId === v)?.remoteId;
        if (link) { found = link; break; }
      }
      out[k] = found || v;
    } else out[k] = await resolveRefs(v);
  }
  return out;
}

function hasUnresolvedLocalId(value) {
  if (Array.isArray(value)) return value.some(hasUnresolvedLocalId);
  if (!value || typeof value !== 'object') return typeof value === 'string' && value.startsWith('local_');
  return Object.values(value).some(hasUnresolvedLocalId);
}

function normalizeStationName(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
}

async function findMatchingRemoteStation(data) {
  const rows = await remoteBase44.entities.Station.filter({});
  const all = rows || [];

  // O nome é apenas um rótulo e pode variar entre instalações. A senha de
  // acesso do posto é o identificador funcional disponível nos dois lados.
  // Quando ela existe, só fazemos o vínculo por igualdade exata da senha;
  // nunca associamos silenciosamente um posto diferente pelo nome.
  const accessPassword = String(data?.access_password ?? '');
  const matches = accessPassword
    ? all.filter(row => String(row?.access_password ?? '') === accessPassword)
    : all.filter(row => normalizeStationName(row?.name) === normalizeStationName(data?.name));

  // Cadastros duplicados no Base44 não devem interromper toda a fila local.
  // Quando houver mais de uma correspondência exata, reutiliza o primeiro
  // registro retornado e vincula o ID local a ele, sem criar outra Station.
  return matches[0] || null;
}

export async function syncNow({ pull = true, push = true } = {}) {
  if (running) return { skipped: true };
  if (!navigator.onLine) throw new Error('Sem conexão com a internet.');
  running = true;
  let sent = 0, received = 0, failed = 0;
  try {
    // Não chamar auth.me(): em apps Base44 essa chamada pode tentar ler a
    // entidade interna Users, bloqueada para usuários comuns. O login por
    // e-mail/senha já validou a credencial; as entidades abaixo validam o token.
    const linkedAccount = await getSyncMeta('linkedOnlineAccount');
    const onlineSession = await getSyncMeta('desktopOnlineSession');
    if (!linkedAccount && !onlineSession) throw new Error('Nenhuma conta online está vinculada para sincronização.');
    // Não validar manualmente localStorage: versões do SDK podem mudar a chave
    // interna do token. As chamadas às entidades abaixo usam o armazenamento
    // oficial do SDK e retornam o erro real de autenticação, se houver.
    if (push) {
      for (const op of await getOutbox()) {
        try {
          const api = remoteBase44.entities[op.entity];
          if (!api) throw new Error(`Entidade desconhecida: ${op.entity}`);
          const remoteId = op.localId?.startsWith('local_') ? null : op.localId;
          const mapped = remoteId || await (async () => {
            const links = await dbGetAll('remoteLinks');
            return links.find(x => x.entity === op.entity && x.localId === String(op.localId))?.remoteId || null;
          })();

          if (op.action === 'create') {
            // Postos podem já existir no Base44. Nesse caso, vincular o registro
            // local ao remoto em vez de tentar criar uma segunda Station.
            let result = null;
            if (op.entity === 'Station') result = await findMatchingRemoteStation(op.data);
            if (!result && op.entity === 'Station') {
              throw new Error('Não foi possível vincular este posto a um cadastro existente no Base44 usando a senha de acesso. A conta operacional não pode criar postos. Peça ao Administrador Geral para conferir o cadastro e a senha de acesso. Os dados permanecem salvos neste computador.');
            }
            if (!result) {
              const payload = await resolveRefs(op.data);
              if (hasUnresolvedLocalId(payload)) {
                throw new Error('Este registro depende de um posto ainda não sincronizado. Os dados foram mantidos na fila local.');
              }
              result = await api.create(payload);
            }
            if (!result?.id) throw new Error('O Base44 não retornou o identificador do registro.');
            if (String(op.localId).startsWith('local_')) await remapLocalId(op.entity, op.localId, String(result.id));
            else await saveRemoteLink(op.entity, op.localId, result.id);
            await dbPut(op.entity, { ...result, _syncState: 'synced' });
          } else if (op.action === 'update') {
            if (!mapped) throw new Error('Não foi encontrado o vínculo do registro para atualização.');
            const payload = await resolveRefs(op.data, op.entity);
            const result = await api.update(mapped, payload);
            const cached = await dbGet(op.entity, mapped);
            await dbPut(op.entity, { ...cached, ...(result || {}), ...payload, id: mapped, _syncState: 'synced' });
          } else if (op.action === 'delete') {
            if (mapped) await api.delete(mapped);
            await dbDelete(op.entity, op.localId);
            if (mapped && mapped !== op.localId) await dbDelete(op.entity, mapped);
          }
          await markOutboxDone(op.id);
          sent++;
        } catch (error) {
          failed++;
          await markOutboxRetry(op, error);
          await setSyncMeta('lastSyncError', { at: new Date().toISOString(), message: String(error?.message || error), entity: op.entity, action: op.action });
          // Não bloquear operações independentes por uma falha isolada.
          continue;
        }
      }
    }
    if (pull) {
      for (const name of ENTITIES) {
        try {
          const rows = await remoteBase44.entities[name].filter({});
          await replaceEntityCache(name, rows);
          received += rows.length;
        } catch (error) {
          failed++;
          await setSyncMeta('lastSyncError', { at: new Date().toISOString(), message: String(error?.message || error), entity: name, action: 'pull' });
          break;
        }
      }
    }
    const summary = { at: new Date().toISOString(), sent, received, failed };
    await setSyncMeta('lastSync', summary);
    if (!failed) await setSyncMeta('lastSyncError', null);
    return { sent, received, failed };
  } finally {
    running = false;
  }
}

export function startAutoSync() {
  let stopped = false;
  const run = async () => {
    if (stopped || !navigator.onLine || running) return;
    try {
      const linked = await getSyncMeta('linkedOnlineAccount');
      const online = await getSyncMeta('desktopOnlineSession');
      if (!linked && !online) return;
      await syncNow();
    } catch (error) {
      await setSyncMeta('lastSyncError', { at: new Date().toISOString(), message: String(error?.message || error), action: 'auto-sync' }).catch(() => {});
    }
  };
  run();
  const timer = setInterval(run, 30000);
  window.addEventListener('online', run);
  return () => { stopped = true; clearInterval(timer); window.removeEventListener('online', run); };
}
