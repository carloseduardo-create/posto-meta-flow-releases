const DB_NAME = 'posto-meta-flow-local';
const DB_VERSION = 2;
const STORES = ['Station', 'DailySale', 'MonthlyGoal', 'outbox', 'remoteLinks', 'syncMeta', 'offlineUsers'];
let dbPromise;

function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB indisponível neste ambiente.'));
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORES) if (!db.objectStoreNames.contains(name)) {
        const store = db.createObjectStore(name, { keyPath: 'id' });
        if (name === 'outbox') store.createIndex('createdAt', 'createdAt');
        if (name === 'remoteLinks') store.createIndex('localId', 'localId');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Falha ao abrir banco local.'));
  });
  return dbPromise;
}

export async function dbGetAll(name) { const db = await openDb(); return new Promise((res, rej) => { const r = db.transaction(name, 'readonly').objectStore(name).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); }); }
export async function dbGet(name, id) { const db = await openDb(); return new Promise((res, rej) => { const r = db.transaction(name, 'readonly').objectStore(name).get(String(id)); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); }); }
export async function dbPut(name, value) { const db = await openDb(); return new Promise((res, rej) => { const tx = db.transaction(name, 'readwrite'); tx.objectStore(name).put(value); tx.oncomplete = () => res(value); tx.onerror = () => rej(tx.error); }); }
export async function dbDelete(name, id) { const db = await openDb(); return new Promise((res, rej) => { const tx = db.transaction(name, 'readwrite'); tx.objectStore(name).delete(String(id)); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
export async function dbClear(name) { const db = await openDb(); return new Promise((res, rej) => { const tx = db.transaction(name, 'readwrite'); tx.objectStore(name).clear(); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }

export async function addOutbox(op) {
  const item = { id: crypto.randomUUID(), ...op, createdAt: new Date().toISOString(), attempts: 0, status: 'pending' };
  await dbPut('outbox', item);
  return item;
}
export async function getOutbox() { return (await dbGetAll('outbox')).sort((a, b) => a.createdAt.localeCompare(b.createdAt)); }
export async function getRemoteId(entity, localId) { const x = (await dbGetAll('remoteLinks')).find(v => v.entity === entity && v.localId === String(localId)); return x?.remoteId || null; }
export async function saveRemoteLink(entity, localId, remoteId) { return dbPut('remoteLinks', { id: `${entity}:${localId}`, entity, localId: String(localId), remoteId: String(remoteId), updatedAt: new Date().toISOString() }); }

export async function cacheRemoteRows(entity, rows) {
  for (const row of rows || []) {
    if (!row?.id) continue;
    const old = await dbGet(entity, row.id);
    if (old?._syncState === 'pending' || old?._syncState === 'deleted') continue;
    await dbPut(entity, { ...row, _syncState: 'synced' });
    await saveRemoteLink(entity, row.id, row.id);
  }
}

export async function replaceEntityCache(entity, rows) {
  const keep = new Set((rows || []).map(row => String(row.id)));
  for (const current of await dbGetAll(entity)) {
    if (current?._syncState === 'pending' || current?._syncState === 'deleted' || String(current.id).startsWith('local_')) continue;
    if (!keep.has(String(current.id))) await dbDelete(entity, current.id);
  }
  await cacheRemoteRows(entity, rows);
}

export function matchesFilter(row, filter = {}) { return Object.entries(filter || {}).every(([k, v]) => v === undefined || v === null || row?.[k] === v); }
export async function markOutboxDone(id) { await dbDelete('outbox', id); }
export async function markOutboxRetry(item, error) { await dbPut('outbox', { ...item, attempts: (item.attempts || 0) + 1, lastError: String(error?.message || error || 'Falha'), lastAttemptAt: new Date().toISOString() }); }
export async function setSyncMeta(id, value) { return dbPut('syncMeta', { id, value, updatedAt: new Date().toISOString() }); }
export async function getSyncMeta(id) { return (await dbGet('syncMeta', id))?.value ?? null; }