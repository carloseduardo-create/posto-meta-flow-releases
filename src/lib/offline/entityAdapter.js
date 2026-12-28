import { addOutbox, dbGet, dbGetAll, dbPut, matchesFilter } from './localDb';

const ENTITY_NAMES = new Set(['Station', 'DailySale', 'MonthlyGoal']);
const localId = () => `local_${crypto.randomUUID()}`;

function sortRows(rows, sort) {
  if (!sort) return rows;
  const f = String(sort).replace(/^-/, '');
  const d = String(sort).startsWith('-') ? -1 : 1;
  return rows.sort((a, b) => String(a?.[f] ?? '').localeCompare(String(b?.[f] ?? ''), undefined, { numeric: true }) * d);
}

function wrapEntity(name, remote) {
  return new Proxy(remote, {
    get(target, prop) {
      const original = Reflect.get(target, prop);
      if (typeof original !== 'function') return original;

      if (prop === 'filter') return async (filter = {}, sort, ...rest) => {
        if (typeof navigator !== 'undefined' && navigator.onLine) {
          try {
            const rows = await original.call(target, filter, sort, ...rest);
            for (const row of rows || []) {
              const old = await dbGet(name, row.id);
              if (old?._syncState !== 'pending' && old?._syncState !== 'deleted') await dbPut(name, { ...row, _syncState: 'synced' });
            }
            const local = (await dbGetAll(name)).filter(r => matchesFilter(r, filter) && r._syncState !== 'deleted');
            const map = new Map((rows || []).map(r => [String(r.id), r]));
            for (const r of local) if (r._syncState === 'pending' || String(r.id).startsWith('local_')) map.set(String(r.id), r);
            return sortRows([...map.values()], sort);
          } catch (error) {
            const cached = (await dbGetAll(name)).filter(r => matchesFilter(r, filter) && r._syncState !== 'deleted');
            if (cached.length || typeof navigator === 'undefined' || !navigator.onLine) return sortRows(cached, sort);
            throw error;
          }
        }
        return sortRows((await dbGetAll(name)).filter(r => matchesFilter(r, filter) && r._syncState !== 'deleted'), sort);
      };

      if (prop === 'create') return async (data) => {
        const id = localId();
        const row = { ...data, id, _syncState: 'pending', _localUpdatedAt: new Date().toISOString() };
        await dbPut(name, row);
        await addOutbox({ entity: name, action: 'create', localId: id, data });
        return row;
      };

      if (prop === 'update') return async (id, data) => {
        const current = await dbGet(name, id) || { id };
        const row = { ...current, ...data, id, _syncState: 'pending', _localUpdatedAt: new Date().toISOString() };
        await dbPut(name, row);
        await addOutbox({ entity: name, action: 'update', localId: String(id), data });
        return row;
      };

      if (prop === 'delete') return async (id) => {
        const current = await dbGet(name, id) || { id };
        await dbPut(name, { ...current, _syncState: 'deleted', _localUpdatedAt: new Date().toISOString() });
        await addOutbox({ entity: name, action: 'delete', localId: String(id), data: current });
        return { id, deleted: true, pending: true };
      };

      return original.bind(target);
    }
  });
}

export function withOfflineEntities(client) {
  return new Proxy(client, {
    get(target, prop) {
      if (prop !== 'entities') return Reflect.get(target, prop);
      const entities = Reflect.get(target, prop);
      return new Proxy(entities, {
        get(t, n) {
          const e = Reflect.get(t, n);
          return ENTITY_NAMES.has(String(n)) && e ? wrapEntity(String(n), e) : e;
        }
      });
    }
  });
}