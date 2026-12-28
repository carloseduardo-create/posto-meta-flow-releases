import { dbGet, dbGetAll, dbPut, dbDelete, getSyncMeta, setSyncMeta } from './localDb';

const SESSION_KEY = 'posto-meta-flow-offline-session';
const ITERATIONS = 210000;

function normalizeEmail(email) { return String(email || '').trim().toLowerCase(); }
function bytesToBase64(bytes) { let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte); return btoa(binary); }
function base64ToBytes(value) { return Uint8Array.from(atob(value), c => c.charCodeAt(0)); }

async function derive(password, salt) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, material, 256);
  return new Uint8Array(bits);
}

export async function registerOfflineUser({ name, email, password }) {
  const normalized = normalizeEmail(email);
  if (!String(name || '').trim()) throw new Error('Informe o nome do usuário.');
  if (!normalized || !normalized.includes('@')) throw new Error('Informe um e-mail válido.');
  if (String(password || '').length < 8) throw new Error('A senha offline deve ter pelo menos 8 caracteres.');
  const id = `offline_${crypto.randomUUID()}`;
  const existing = await dbGet('offlineUsers', normalized);
  if (existing) throw new Error('Já existe um usuário offline com este e-mail neste computador.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const role = (await dbGetAll('offlineUsers')).length === 0 ? 'admin' : 'user';
  const hash = await derive(password, salt);
  const user = {
    id: normalized,
    userId: id,
    name: String(name).trim(),
    email: normalized,
    role,
    salt: bytesToBase64(salt),
    passwordHash: bytesToBase64(hash),
    iterations: ITERATIONS,
    createdAt: new Date().toISOString()
  };
  await dbPut('offlineUsers', user);
  localStorage.setItem(SESSION_KEY, id);
  await setSyncMeta('activeOfflineUserId', id);
  await setSyncMeta('desktopOnlineSession', null);
  return { id, name: user.name, email: normalized, role: user.role, offline: true };
}

export async function loginOfflineUser({ email, password }) {
  const normalized = normalizeEmail(email);
  const user = await dbGet('offlineUsers', normalized);
  if (!user) throw new Error('Usuário offline não encontrado neste computador.');
  const actual = await derive(password, base64ToBytes(user.salt));
  const expected = base64ToBytes(user.passwordHash);
  let diff = actual.length ^ expected.length;
  for (let i = 0; i < Math.min(actual.length, expected.length); i++) diff |= actual[i] ^ expected[i];
  if (diff !== 0) throw new Error('Senha offline incorreta.');
  localStorage.setItem(SESSION_KEY, user.userId);
  await setSyncMeta('activeOfflineUserId', user.userId);
  await setSyncMeta('desktopOnlineSession', null);
  return { id: user.userId, name: user.name, email: user.email, role: user.role, offline: true };
}

export async function getOfflineSession() {
  // IndexedDB is the durable source of truth. localStorage can be scoped to a
  // changed file:// bundle path after a Desktop UI update, so recover the
  // selected offline user from syncMeta when the browser key is absent.
  let userId = localStorage.getItem(SESSION_KEY);
  if (!userId) userId = await getSyncMeta('activeOfflineUserId');
  // Se o usuário marcou este computador como confiável, recuperar a conta
  // lembrada mesmo após uma limpeza da sessão ativa.
  if (!userId) userId = await getSyncMeta('rememberedOfflineUserId');
  if (!userId) return null;
  const users = await dbGetAll('offlineUsers');
  const user = users.find(item => item.userId === userId);
  if (!user) return null;
  localStorage.setItem(SESSION_KEY, user.userId);
  await setSyncMeta('activeOfflineUserId', user.userId);
  await setSyncMeta('desktopOnlineSession', null);
  return { id: user.userId, name: user.name, email: user.email, role: user.role, offline: true };
}

export async function clearOfflineSession() {
  localStorage.removeItem(SESSION_KEY);
  // Keep linkedOnlineAccount and the SDK token; they are needed for sync.
  await setSyncMeta('activeOfflineUserId', null);
  await setSyncMeta('rememberedOfflineUserId', null);
}

export async function listOfflineUsers() {
  const users = await dbGetAll('offlineUsers');
  return users
    .map(user => ({ id: user.userId, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'));
}

export async function setRememberedOfflineUser(userId, enabled) {
  if (!enabled) {
    await setSyncMeta('rememberedOfflineUserId', null);
    // Mantém a sessão apenas na memória desta abertura; ao fechar o app,
    // será solicitado o login novamente se o usuário não marcou a opção.
    localStorage.removeItem(SESSION_KEY);
    await setSyncMeta('activeOfflineUserId', null);
    return false;
  }
  const users = await dbGetAll('offlineUsers');
  const user = users.find(item => item.userId === userId);
  if (!user) throw new Error('A conta offline selecionada não foi encontrada neste computador.');
  await setSyncMeta('rememberedOfflineUserId', user.userId);
  return true;
}


// Permite que cada usuário altere seus próprios dados offline, sem depender
// do papel admin. A senha atual é validada antes de qualquer alteração.
export async function updateOfflineUserProfile({ userId, currentPassword, name, email, newPassword }) {
  const users = await dbGetAll('offlineUsers');
  const user = users.find(item => item.userId === userId);
  if (!user) throw new Error('A conta offline ativa não foi encontrada neste computador.');
  if (!String(currentPassword || '')) throw new Error('Informe sua senha atual para confirmar as alterações.');

  const actual = await derive(currentPassword, base64ToBytes(user.salt));
  const expected = base64ToBytes(user.passwordHash);
  let diff = actual.length ^ expected.length;
  for (let i = 0; i < Math.min(actual.length, expected.length); i++) diff |= actual[i] ^ expected[i];
  if (diff !== 0) throw new Error('A senha atual está incorreta.');

  const nextName = String(name || '').trim();
  const nextEmail = normalizeEmail(email);
  if (!nextName) throw new Error('Informe o nome do usuário.');
  if (!nextEmail || !nextEmail.includes('@')) throw new Error('Informe um e-mail válido.');
  const duplicate = users.find(item => item.email === nextEmail && item.userId !== userId);
  if (duplicate) throw new Error('Já existe outra conta offline com este e-mail neste computador.');
  if (newPassword && String(newPassword).length < 8) throw new Error('A nova senha deve ter pelo menos 8 caracteres.');

  const updated = { ...user, id: nextEmail, name: nextName, email: nextEmail, updatedAt: new Date().toISOString() };
  if (newPassword) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    updated.salt = bytesToBase64(salt);
    updated.passwordHash = bytesToBase64(await derive(newPassword, salt));
    updated.iterations = ITERATIONS;
  }

  if (updated.id !== user.id) await dbDelete('offlineUsers', user.id);
  await dbPut('offlineUsers', updated);
  await setSyncMeta('activeOfflineUserId', updated.userId);
  return { id: updated.userId, name: updated.name, email: updated.email, role: updated.role, offline: true };
}
