const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');

const KEEP_VERSIONS = 2;

function bundlePaths(app) {
  const root = path.join(app.getPath('userData'), 'ui-bundles');
  return {
    root,
    pointer: path.join(root, 'active.json'),
    staging: path.join(root, 'staging'),
    versions: path.join(root, 'versions'),
    baseline: path.join(process.resourcesPath, 'app-dist')
  };
}

function readPointerSync(app) {
  const { pointer } = bundlePaths(app);
  try {
    const raw = fs.readFileSync(pointer, 'utf8');
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch (_) {
    return null;
  }
}

async function writePointer(app, data) {
  const { root, pointer } = bundlePaths(app);
  await fsp.mkdir(root, { recursive: true });
  const temp = `${pointer}.tmp`;
  await fsp.writeFile(temp, JSON.stringify(data, null, 2), 'utf8');
  await fsp.rename(temp, pointer);
}

// Pasta que a janela deve carregar: a versão ativa em userData ou, na primeira
// execução, o bundle que veio dentro do instalador.
function resolveActiveDir(app) {
  const { versions, baseline } = bundlePaths(app);
  const pointer = readPointerSync(app);
  const activeId = pointer?.active?.buildId;
  const currentAppVersion = app.getVersion();

  // Um bundle baixado só pode substituir a interface do instalador que o
  // ativou. Ao instalar uma nova versão do Desktop, bundles antigos deixam
  // de ter prioridade automaticamente. Eles permanecem no disco como backup.
  if (activeId && pointer?.active?.appVersion === currentAppVersion) {
    const dir = path.join(versions, activeId);
    if (fs.existsSync(path.join(dir, 'index.html'))) return { dir, buildId: activeId, source: 'downloaded' };
  }
  return { dir: baseline, buildId: `baseline-${currentAppVersion}`, source: 'baseline' };
}

async function activate(app, buildId) {
  const { versions, baseline } = bundlePaths(app);
  const dir = path.join(versions, buildId);
  if (!fs.existsSync(path.join(dir, 'index.html'))) throw new Error('Pacote da interface incompleto.');
  const previous = readPointerSync(app);
  const active = { buildId, appVersion: app.getVersion(), installedAt: new Date().toISOString() };
  await writePointer(app, {
    active,
    previous: previous?.active && previous.active.buildId !== buildId ? previous.active : previous?.previous || null,
    baseline: previous?.baseline || { buildId: 'baseline', dir: baseline }
  });
  return active;
}

// Volta para a versão anterior (rollback) ou para o bundle do instalador.
async function rollback(app) {
  const pointer = readPointerSync(app);
  const candidate = pointer?.previous;
  const target = candidate?.appVersion === app.getVersion() ? candidate.buildId : null;
  if (!target) {
    await writePointer(app, {
      active: null,
      previous: null,
      baseline: pointer?.baseline || { buildId: 'baseline' }
    });
    return { buildId: 'baseline' };
  }
  const active = { buildId: target, appVersion: app.getVersion(), installedAt: new Date().toISOString() };
  await writePointer(app, { active, previous: null, baseline: pointer?.baseline || { buildId: 'baseline' } });
  return active;
}

async function pruneOldVersions(app, activeBuildId) {
  const { versions } = bundlePaths(app);
  let entries = [];
  try {
    entries = await fsp.readdir(versions);
  } catch (_) {
    return;
  }
  const stats = [];
  for (const name of entries) {
    if (name === activeBuildId) continue;
    try {
      const stat = await fsp.stat(path.join(versions, name));
      if (stat.isDirectory()) stats.push({ name, time: stat.mtimeMs });
    } catch (_) {}
  }
  stats.sort((a, b) => b.time - a.time);
  for (const extra of stats.slice(Math.max(0, KEEP_VERSIONS - 1))) {
    await fsp.rm(path.join(versions, extra.name), { recursive: true, force: true });
  }
}

module.exports = { bundlePaths, readPointerSync, writePointer, resolveActiveDir, activate, rollback, pruneOldVersions };