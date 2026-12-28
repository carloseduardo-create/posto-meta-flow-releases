const { app } = require('electron');
const crypto = require('node:crypto');
const fsp = require('node:fs/promises');
const path = require('node:path');
const versions = require('./uiVersions.cjs');

const PUBLISHED_URL = process.env.PMF_UI_URL || 'https://antique-posto-meta-flow.base44.app/';
const POLL_MS = 30000;
const REF_RE = /(?:src|href)="([^"]+)"/g;
// Somente o bundle de assets entra no pacote. Rotas e arquivos da plataforma
// (/login, /manifest.json, /static/js/badge.js) ficam de fora.
const ASSET_PREFIX = '/assets/';
// Bloqueia bundles web que não preservam o shell Desktop/offline.
function isDesktopCompatible(html) {
  return /<meta\s+name=["']pmf-desktop-compatible["']\s+content=["']true["']\s*\/?\s*>/i.test(html);
}

let timer = null;
let sender = () => {};
let checking = false;
let lastCheck = null;
let status = { status: 'idle', percent: 0, active: null, available: null, lastCheck: null, message: '' };

function emit(patch) {
  status = { ...status, ...patch, lastCheck };
  try { sender({ ...status }); } catch (_) {}
  return { ...status };
}

function hash(text) { return crypto.createHash('sha256').update(text).digest('hex'); }

async function fetchText(url) {
  const response = await fetch(url, { cache: 'no-store', headers: { 'User-Agent': 'Posto-Meta-Flow-Updater' } });
  if (!response.ok) throw new Error(`HTTP ${response.status} ao acessar ${url}`);
  return response.text();
}

// Somente recursos locais do bundle publicado entram no pacote.
function localAssets(html) {
  const found = new Set();
  let match;
  while ((match = REF_RE.exec(html))) {
    const value = match[1];
    if (!value || !value.startsWith(ASSET_PREFIX)) continue;
    found.add(value);
  }
  return [...found];
}

// O build publicado usa caminhos absolutos (/assets/...). Sob file:// isso
// apontaria para C:\assets, então a reescrita acontece antes da verificação.
function rewriteHtml(html) {
  return html
    .replace(/(src|href)="\/assets\//g, '$1="./assets/')
    .replace(/<link[^>]+rel="manifest"[^>]*>/gi, '');
}

function activeInfo() {
  const active = versions.resolveActiveDir(app);
  return { buildId: active.buildId, source: active.source };
}

async function check({ silent = false } = {}) {
  if (checking) return { ...status };
  checking = true;
  try {
    if (!silent) emit({ status: 'checking', message: '' });
    const html = await fetchText(PUBLISHED_URL);
    const buildId = hash(html).slice(0, 12);
    lastCheck = new Date().toISOString();
    const active = activeInfo();
    if (!isDesktopCompatible(html)) {
      return emit({ status: 'incompatible', active, available: buildId, percent: 0,
        message: 'Atualização Base44 bloqueada para proteger o cabeçalho, a navegação e os recursos exclusivos do Desktop/offline. A publicação atual não declara compatibilidade com o shell Desktop. A sincronização de dados continua independente.' });
    }
    const hasUpdate = buildId !== active.buildId;
    return emit({ status: hasUpdate ? 'available' : 'up-to-date', active, available: buildId, percent: 0, message: '' });
  } catch (error) {
    if (silent) {
      status = { ...status, lastCheck };
      return { ...status };
    }
    return emit({ status: 'error', message: error.message, active: activeInfo() });
  } finally {
    checking = false;
  }
}

async function downloadAndStage() {
  const html = await fetchText(PUBLISHED_URL);
  if (!isDesktopCompatible(html)) throw new Error('Atualização bloqueada: a publicação Base44 não declara compatibilidade com os recursos exclusivos do Desktop/offline.');
  const buildId = hash(html).slice(0, 12);
  const assets = localAssets(html);
  const { staging } = versions.bundlePaths(app);

  await fsp.rm(staging, { recursive: true, force: true });
  await fsp.mkdir(staging, { recursive: true });

  const rewritten = rewriteHtml(html);
  const manifest = { buildId, source: PUBLISHED_URL, createdAt: new Date().toISOString(), files: {} };
  await fsp.writeFile(path.join(staging, 'index.html'), rewritten, 'utf8');
  manifest.files['index.html'] = hash(rewritten);

  let done = 0;
  for (const asset of assets) {
    const url = new URL(asset, PUBLISHED_URL).toString();
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status} em ${asset}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length) throw new Error(`Arquivo vazio: ${asset}`);
    const relative = asset.replace(/^\//, '');
    const target = path.join(staging, relative);
    await fsp.mkdir(path.dirname(target), { recursive: true });
    await fsp.writeFile(target, buffer);
    manifest.files[relative] = crypto.createHash('sha256').update(buffer).digest('hex');
    done++;
    emit({ status: 'downloading', percent: Math.round((done / Math.max(assets.length, 1)) * 100) });
  }

  await fsp.writeFile(path.join(staging, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  return manifest;
}

async function verifyStaged(manifest) {
  const { staging } = versions.bundlePaths(app);
  for (const [relative, expected] of Object.entries(manifest.files)) {
    const buffer = await fsp.readFile(path.join(staging, relative));
    if (hash(buffer) !== expected) throw new Error(`Arquivo corrompido: ${relative}`);
  }
  const html = await fsp.readFile(path.join(staging, 'index.html'), 'utf8');
  for (const asset of localAssets(html.replace(/\.\/assets\//g, '/assets/'))) {
    await fsp.access(path.join(staging, asset.replace(/^\//, '')));
  }
  return true;
}

async function apply() {
  emit({ status: 'downloading', percent: 0, message: '' });
  let manifest;
  try {
    manifest = await downloadAndStage();
  } catch (error) {
    // Download interrompido: a versão ativa nunca é trocada.
    const { staging } = versions.bundlePaths(app);
    await fsp.rm(staging, { recursive: true, force: true }).catch(() => {});
    return emit({ status: 'error', message: `Download interrompido: ${error.message}`, active: activeInfo() });
  }
  emit({ status: 'validating', percent: 100 });

  try {
    await verifyStaged(manifest);
  } catch (error) {
    const { staging } = versions.bundlePaths(app);
    await fsp.rm(staging, { recursive: true, force: true }).catch(() => {});
    return emit({ status: 'error', message: `Verificação falhou: ${error.message}` });
  }

  const { staging, versions: versionsDir } = versions.bundlePaths(app);
  const target = path.join(versionsDir, manifest.buildId);
  await fsp.rm(target, { recursive: true, force: true });
  await fsp.mkdir(versionsDir, { recursive: true });
  await fsp.rename(staging, target);
  await versions.activate(app, manifest.buildId);
  await versions.pruneOldVersions(app, manifest.buildId);

  return emit({ status: 'applying', percent: 100, active: { buildId: manifest.buildId, source: 'downloaded' }, available: manifest.buildId });
}

function getInfo() {
  return { ...status, active: activeInfo(), lastCheck };
}

function startPolling(sendStatus) {
  sender = sendStatus;
  if (timer) clearInterval(timer);
  const run = () => { check({ silent: true }).catch(() => {}); };
  setTimeout(run, 8000);
  timer = setInterval(run, POLL_MS);
  return () => { if (timer) clearInterval(timer); timer = null; };
}

module.exports = { check, apply, getInfo, startPolling, POLL_MS, PUBLISHED_URL, isDesktopCompatible };