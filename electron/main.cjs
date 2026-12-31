const { app, BrowserWindow, ipcMain, safeStorage, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const crypto = require('node:crypto');
const versions = require('./uiVersions.cjs');
const uiUpdater = require('./uiUpdater.cjs');

// IMPORTANTE: manter o perfil local usado pelas versões anteriores.
// O productName atual criou uma pasta nova em %APPDATA%\\Posto Meta Flow,
// enquanto os dados existentes estão em %APPDATA%\\posto-meta-flow.
// Definir userData antes de app.whenReady() faz o Electron reutilizar o
// IndexedDB, Local Storage e demais dados do perfil antigo, sem copiá-los.
const legacyUserDataPath = path.join(app.getPath('appData'), 'posto-meta-flow');
app.setPath('userData', legacyUserDataPath);

const isDev = !app.isPackaged;
let mainWindow = null;
let stopPolling = null;
let bootTimer = null;
// A recuperação acontece no máximo uma vez por sessão, para nunca entrar em
// laço de rollback caso o próprio bundle do instalador também falhe.
let recoveryAttempted = false;
let downloadedUpdateInfo = null;
let adminAuthorized = false;
let adminFailedAttempts = 0;
let adminBlockedUntil = 0;
let promptedAppVersion = null;
let promptedUiBuildId = null;



function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('app:update-status', payload);
  writeAppLog(`Atualizador: ${JSON.stringify(payload)}`);
}

function sendUiStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('ui:status', payload);
  if (payload?.status === 'available' && payload.available && payload.available !== payload.active?.buildId && promptedUiBuildId !== payload.available) {
    promptedUiBuildId = payload.available;
    void (async () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const answer = await dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Atualização disponível',
        message: 'Uma nova atualização da interface do Posto Meta Flow está disponível.',
        detail: 'Deseja baixar e aplicar a atualização agora? O aplicativo será recarregado ao concluir.',
        buttons: ['Atualizar agora', 'Depois'],
        defaultId: 0,
        cancelId: 1,
        noLink: true
      });
      if (answer.response !== 0) return;
      const result = await uiUpdater.apply();
      if (result?.status === 'applying' && mainWindow && !mainWindow.isDestroyed()) loadInterface(mainWindow);
    })().catch(error => writeAppLog(`Falha ao oferecer atualização da interface: ${error?.stack || error?.message || error}`));
  }
}

function configureAutoUpdater() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowDowngrade = false;
  autoUpdater.on('checking-for-update', () => sendUpdateStatus({ status: 'checking' }));
  autoUpdater.on('update-available', info => {
    sendUpdateStatus({ status: 'available', version: info.version });
    if (promptedAppVersion === info.version) return;
    promptedAppVersion = info.version;
    void (async () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const answer = await dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Nova versão disponível',
        message: `O Posto Meta Flow ${info.version} está disponível.`,
        detail: 'Deseja baixar a atualização agora?',
        buttons: ['Sim, baixar', 'Depois'],
        defaultId: 0,
        cancelId: 1,
        noLink: true
      });
      if (answer.response === 0) await autoUpdater.downloadUpdate();
    })().catch(error => sendUpdateStatus({ status: 'error', message: error?.message || 'Não foi possível baixar a atualização.' }));
  });
  autoUpdater.on('update-not-available', info => sendUpdateStatus({ status: 'not-available', version: info.version }));
  autoUpdater.on('download-progress', progress => sendUpdateStatus({ status: 'downloading', percent: Math.round(progress.percent || 0) }));
  autoUpdater.on('update-downloaded', info => {
    downloadedUpdateInfo = info;
    writeAppLog(`Atualizador: pacote pronto para instalar; versão=${info.version}`);
    sendUpdateStatus({ status: 'downloaded', version: info.version });
    void (async () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const answer = await dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Atualização pronta',
        message: `A versão ${info.version} foi baixada.`,
        detail: 'Deseja instalar agora e reiniciar o aplicativo?',
        buttons: ['Instalar e reiniciar', 'Mais tarde'],
        defaultId: 0,
        cancelId: 1,
        noLink: true
      });
      if (answer.response === 0) autoUpdater.quitAndInstall(true, true);
    })().catch(error => writeAppLog(`Falha ao solicitar instalação: ${error?.message || error}`));
  });
  autoUpdater.on('error', error => {
    const message = error?.message || 'Falha ao verificar/baixar atualização.';
    if (/No published versions/i.test(message)) {
      sendUpdateStatus({ status: 'no-release', message: 'Ainda não existe uma versão do instalador publicada no GitHub. As atualizações da interface Base44 continuam funcionando separadamente.' });
      return;
    }
    sendUpdateStatus({ status: 'error', message });
  });
}

async function writeAppLog(message) {
  try {
    const logPath = path.join(app.getPath('userData'), 'posto-meta-flow.log');
    await fsp.appendFile(logPath, `[${new Date().toISOString()}] ${message}\n`, 'utf8');
  } catch (_) {}
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// Tela exibida quando nenhum bundle de interface consegue ser aberto.
// Mostra o motivo, o caminho tentado e onde está o log, e deixa claro que
// os dados locais continuam intactos.
function showFatal(win, { title, message, detail }) {
  const logPath = path.join(app.getPath('userData'), 'posto-meta-flow.log');
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Posto Meta Flow</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0f172a;color:#e2e8f0;font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
  .card{width:min(580px,90vw);padding:32px;background:#111c33;border:1px solid #1e2d4a;border-radius:16px}
  .brand{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#5b8def;margin-bottom:18px}
  h1{font-size:18px;margin:0 0 10px}
  p{font-size:13px;line-height:1.65;color:#9fb0c9;margin:0 0 14px}
  .box{background:#0b1526;border:1px solid #1e2d4a;border-radius:10px;padding:12px 14px;margin-bottom:14px}
  code{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:#dbe6f5;word-break:break-all;white-space:pre-wrap}
  .hint{font-size:12px;color:#6f819c;margin:0}
</style></head><body><div class="card">
  <div class="brand">Posto Meta Flow</div>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(message)}</p>
  <div class="box"><code>${escapeHtml(detail)}</code></div>
  <p class="hint">Seus dados locais (vendas, metas, usuários e pendências de sincronização) não foram alterados. Se o problema continuar, reinstale o aplicativo por cima da instalação atual e envie o arquivo de log para o suporte:</p>
  <div class="box"><code>${escapeHtml(logPath)}</code></div>
</div></body></html>`;
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
    .catch(error => writeAppLog(`Falha ao exibir tela de erro: ${error.message}`));
}

// Carrega a interface ativa (baixada em userData) ou o bundle do instalador.
function loadInterface(win) {
  const active = versions.resolveActiveDir(app);
  const indexFile = path.join(active.dir, 'index.html');
  writeAppLog(`Interface ativa: ${active.buildId} (${active.source}) em ${indexFile}`);

  if (!fs.existsSync(indexFile)) {
    writeAppLog('ERRO: index.html não encontrado no bundle ativo.');
    showFatal(win, {
      title: 'A interface não pôde ser carregada',
      message: active.source === 'downloaded'
        ? 'A versão baixada da interface não está mais disponível e o pacote original do instalador também não foi encontrado.'
        : 'Nenhuma versão da interface foi encontrada nesta instalação.',
      detail: `Versão tentada: ${active.buildId} (${active.source})\nCaminho: ${indexFile}`
    });
    return;
  }

  if (bootTimer) clearTimeout(bootTimer);
  bootTimer = setTimeout(async () => {
    if (recoveryAttempted || win.isDestroyed()) return;
    recoveryAttempted = true;
    writeAppLog('Watchdog: interface não confirmou carregamento. Revertendo.');
    await versions.rollback(app).catch(() => {});
    sendUiStatus({ status: 'rolled-back', message: 'A versão anterior foi restaurada.' });
    loadInterface(win);
  }, 20000);

  win.loadFile(indexFile).catch(error => writeAppLog(`Erro ao abrir janela: ${error.stack || error.message}`));
}

function createWindow() {
  const savedWindow = readWindowPreference();
  const savedZoom = readZoomPreference();
  const win = new BrowserWindow({
    icon: app.isPackaged ? path.join(process.resourcesPath, 'app-icon.ico') : path.join(__dirname, '..', 'build', 'icon.ico'),
    width: savedWindow?.width || 1440,
    height: savedWindow?.height || 920,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow = win;
  win.webContents.setZoomFactor(savedZoom / 100);
  win.removeMenu();
  win.once('ready-to-show', () => {
    win.show();
    // Quando há tamanho salvo, iniciar em janela normal nesse tamanho.
    // Sem preferência salva, preservar a abertura em tela cheia já existente.
    if (savedWindow) win.setFullScreen(false);
    else win.setFullScreen(true);
  });
  win.on('closed', () => { if (mainWindow === win) mainWindow = null; });

  win.webContents.on('did-finish-load', () => {
    if (bootTimer) { clearTimeout(bootTimer); bootTimer = null; }
    writeAppLog(`Interface carregada com sucesso: ${win.webContents.getURL()}`);
  });

  win.webContents.on('did-fail-load', async (_event, code, description, url, isMainFrame) => {
    writeAppLog(`Falha ao carregar interface: codigo=${code}; descricao=${description}; url=${url}`);
    if (!isMainFrame || recoveryAttempted || isDev) return;
    recoveryAttempted = true;
    await versions.rollback(app).catch(() => {});
    sendUiStatus({ status: 'rolled-back', message: 'A versão anterior foi restaurada.' });
    loadInterface(win);
  });

  win.webContents.on('render-process-gone', (_event, details) => {
    writeAppLog(`Processo de renderização encerrado: ${JSON.stringify(details)}`);
  });

  win.webContents.on('console-message', (_event, details) => {
    if (details.level >= 2) writeAppLog(`Console ${details.level}: ${details.message}`);
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    loadInterface(win);
  }
}

app.whenReady().then(() => {
  configureAutoUpdater();
  createWindow();

  if (app.isPackaged) {
    // Consultar automaticamente o instalador após a abertura; a confirmação
    // será apresentada pelo evento update-available.
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(error => {
        writeAppLog(`Falha na verificação automática de atualização: ${error?.message || error}`);
      });
    }, 12000);
    // A interface Base44 é verificada separadamente a cada 30 segundos.
    stopPolling = uiUpdater.startPolling(sendUiStatus);
  }

  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (stopPolling) stopPolling();
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('app:get-version', () => app.getVersion());

// Acesso administrativo local do Desktop. A validação ocorre no processo principal.
// O hash evita manter a senha em texto puro no código-fonte.
const ADMIN_CREDENTIALS_SHA256 = 'd9e7c26a1aa6b13f24fbb1aa607a9614e417f90e25ff3a75fd99f421b2341c21';
ipcMain.handle('admin:authenticate', (_event, payload) => {
  if (Date.now() < adminBlockedUntil) return { authenticated: false, temporarilyBlocked: true };
  const username = String(payload?.username || '').trim().toLowerCase();
  const password = String(payload?.password || '');
  const supplied = crypto.createHash('sha256').update(`${username}:${password}`).digest();
  const expected = Buffer.from(ADMIN_CREDENTIALS_SHA256, 'hex');
  adminAuthorized = supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
  if (adminAuthorized) {
    adminFailedAttempts = 0;
    adminBlockedUntil = 0;
  } else {
    adminFailedAttempts += 1;
    if (adminFailedAttempts >= 5) {
      adminBlockedUntil = Date.now() + 30000;
      adminFailedAttempts = 0;
    }
  }
  return { authenticated: adminAuthorized, temporarilyBlocked: Date.now() < adminBlockedUntil };
});
ipcMain.handle('admin:is-authenticated', () => adminAuthorized);
ipcMain.handle('admin:logout', () => { adminAuthorized = false; return { loggedOut: true }; });


ipcMain.handle('app:update-check', async () => {
  if (!app.isPackaged) return { status: 'dev-mode', message: 'Atualizações disponíveis somente na versão instalada.' };
  try {
    const result = await autoUpdater.checkForUpdates();
    if (downloadedUpdateInfo) return { status: 'downloaded', version: downloadedUpdateInfo.version };
    return { status: result?.updateInfo?.version && result.updateInfo.version !== app.getVersion() ? 'available' : 'checked', version: result?.updateInfo?.version || app.getVersion() };
  } catch (error) {
    if (/No published versions/i.test(error?.message || '')) {
      return { status: 'no-release', version: app.getVersion(), message: 'Ainda não há instalador publicado em Releases do GitHub. A atualização da interface Base44 é independente.' };
    }
    throw error;
  }
});

ipcMain.handle('app:update-download', async () => {
  if (!app.isPackaged) throw new Error('Atualização disponível somente na versão instalada.');
  writeAppLog('Atualizador: solicitação de download recebida.');
  try {
    const files = await autoUpdater.downloadUpdate();
    const version = downloadedUpdateInfo?.version || autoUpdater.updateInfo?.version || 'nova versão';
    // A resolução desta Promise confirma que o pacote terminou de baixar.
    // Guardamos a informação para que a tela possa oferecer a instalação mesmo
    // se o evento update-downloaded e a resposta IPC chegarem em ordem diferente.
    downloadedUpdateInfo = downloadedUpdateInfo || autoUpdater.updateInfo || { version };
    writeAppLog(`Atualizador: downloadUpdate concluído; arquivos=${Array.isArray(files) ? files.length : 0}; versão=${version}`);
    sendUpdateStatus({ status: 'downloaded', version });
    return { status: 'downloaded', version };
  } catch (error) {
    writeAppLog(`Atualizador: falha no download: ${error?.stack || error?.message || error}`);
    throw error;
  }
});

ipcMain.handle('app:update-install', () => {
  if (!app.isPackaged) throw new Error('Atualização disponível somente na versão instalada.');
  if (!downloadedUpdateInfo) {
    writeAppLog('Atualizador: instalação solicitada, mas nenhum pacote baixado foi confirmado nesta sessão.');
    throw new Error('O pacote da atualização ainda não foi confirmado como baixado. Verifique novamente e tente baixar a atualização.');
  }
  writeAppLog(`Atualizador: comando de instalação iniciado; versão=${downloadedUpdateInfo.version}`);
  try {
    autoUpdater.quitAndInstall(true, true);
    return { status: 'installing', version: downloadedUpdateInfo.version };
  } catch (error) {
    writeAppLog(`Atualizador: falha ao iniciar instalação: ${error?.stack || error?.message || error}`);
    throw error;
  }
});

ipcMain.handle('ui:get-info', () => uiUpdater.getInfo());

ipcMain.handle('ui:check', async () => {
  if (!app.isPackaged) return { ...uiUpdater.getInfo(), status: 'dev-mode', message: 'Verificação da interface ativa apenas na versão instalada.' };
  return uiUpdater.check({});
});

ipcMain.handle('ui:apply', async () => {
  if (!app.isPackaged) throw new Error('Atualização da interface disponível somente na versão instalada.');
  const result = await uiUpdater.apply();
  if (result?.status === 'applying' && mainWindow && !mainWindow.isDestroyed()) {
    setTimeout(() => { if (mainWindow && !mainWindow.isDestroyed()) loadInterface(mainWindow); }, 600);
  }
  return result;
});

// Controles da janela e ações do menu integrado à interface.
function windowPreferencePath() {
  return path.join(app.getPath('userData'), 'window-preference.json');
}
function zoomPreferencePath() {
  return path.join(app.getPath('userData'), 'zoom-preference.json');
}
function readZoomPreference() {
  try {
    const value = Number(JSON.parse(fs.readFileSync(zoomPreferencePath(), 'utf8'))?.zoomPercent);
    if (Number.isFinite(value)) return Math.max(75, Math.min(150, Math.round(value)));
  } catch (_) {}
  return 100;
}
function saveZoomPreference(value) {
  const zoomPercent = Math.max(75, Math.min(150, Math.round(Number(value) || 100)));
  fs.writeFileSync(zoomPreferencePath(), JSON.stringify({ zoomPercent }, null, 2), 'utf8');
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.setZoomFactor(zoomPercent / 100);
  return zoomPercent;
}
function readWindowPreference() {
  try {
    const value = JSON.parse(fs.readFileSync(windowPreferencePath(), 'utf8'));
    const width = Number(value?.width), height = Number(value?.height);
    if (Number.isFinite(width) && Number.isFinite(height) && width >= 1024 && height >= 700) return { width: Math.round(width), height: Math.round(height) };
  } catch (_) {}
  return null;
}
ipcMain.handle('window:get-size-preference', () => readWindowPreference());
ipcMain.handle('window:set-size-preference', (_event, enabled) => {
  const file = windowPreferencePath();
  if (!enabled) {
    try { fs.rmSync(file, { force: true }); } catch (_) {}
    return { enabled: false };
  }
  if (!mainWindow || mainWindow.isDestroyed()) throw new Error('A janela principal não está disponível.');
  const bounds = mainWindow.getBounds();
  const preference = { width: Math.max(1024, Math.round(bounds.width)), height: Math.max(700, Math.round(bounds.height)) };
  fs.writeFileSync(file, JSON.stringify(preference, null, 2), 'utf8');
  mainWindow.setFullScreen(false);
  mainWindow.setSize(preference.width, preference.height);
  mainWindow.center();
  return { enabled: true, ...preference };
});

ipcMain.handle('window:toggle-fullscreen', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  mainWindow.setFullScreen(!mainWindow.isFullScreen());
  return mainWindow.isFullScreen();
});
ipcMain.handle('window:is-fullscreen', () => !!mainWindow && !mainWindow.isDestroyed() && mainWindow.isFullScreen());
ipcMain.handle('window:minimize', () => { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize(); });
ipcMain.handle('window:maximize-toggle', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize();
  return mainWindow.isMaximized();
});
ipcMain.handle('window:reload', () => { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.reload(); });
ipcMain.handle('window:save-screen', async (_event, format) => {
  if (!mainWindow || mainWindow.isDestroyed()) throw new Error('A janela principal não está disponível.');
  const type = String(format || '').toLowerCase();
  if (!['png', 'jpeg', 'pdf'].includes(type)) throw new Error('Formato de arquivo não suportado.');
  const isPdf = type === 'pdf';
  const extension = isPdf ? 'pdf' : type;
  const result = await dialog.showSaveDialog(mainWindow, {
    title: isPdf ? 'Salvar tela como PDF' : 'Salvar tela como imagem',
    defaultPath: `Posto-Meta-Flow-Tela-${new Date().toISOString().replace(/[:.]/g, '-') }.${extension}`,
    buttonLabel: 'Salvar',
    filters: [{ name: isPdf ? 'Documento PDF' : type.toUpperCase() + ' imagem', extensions: [extension] }]
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  if (isPdf) {
    const pdf = await mainWindow.webContents.printToPDF({ printBackground: true, pageSize: 'A4', landscape: true, margins: { top: 0.25, bottom: 0.25, left: 0.25, right: 0.25 } });
    await fsp.writeFile(result.filePath, pdf);
  } else {
    const image = await mainWindow.webContents.capturePage();
    const bytes = type === 'png' ? image.toPNG() : image.toJPEG(92);
    await fsp.writeFile(result.filePath, bytes);
  }
  return { saved: true, filePath: result.filePath };
});
ipcMain.handle('window:zoom', (_event, direction) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const currentPercent = Math.round(mainWindow.webContents.getZoomFactor() * 100);
  const nextPercent = direction === 'reset' ? 100 : Math.max(75, Math.min(150, currentPercent + (direction === 'in' ? 1 : -1)));
  return saveZoomPreference(nextPercent);
});
ipcMain.handle('window:get-zoom-percent', () => readZoomPreference());
ipcMain.handle('window:set-zoom-percent', (_event, value) => saveZoomPreference(value));
ipcMain.handle('app:open-external', async (_event, url) => {
  if (typeof url !== 'string' || !/^https?:|^mailto:|^tel:/i.test(url)) return false;
  const { shell } = require('electron');
  await shell.openExternal(url);
  return true;
});

// Credenciais da conta Base vinculada: armazenadas criptografadas pelo
// Electron safeStorage no perfil privado deste usuário do Windows.
function linkedAccountPasswordPath() {
  return path.join(app.getPath('userData'), 'linked-account-password.bin');
}
ipcMain.handle('account:save-linked-password', (_event, payload) => {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('A criptografia segura do Windows não está disponível neste computador.');
  if (!payload || typeof payload.email !== 'string' || typeof payload.password !== 'string' || !payload.password) {
    throw new Error('Dados da conta inválidos para salvar a senha.');
  }
  const encrypted = safeStorage.encryptString(JSON.stringify({ email: payload.email, password: payload.password }));
  fs.writeFileSync(linkedAccountPasswordPath(), encrypted);
  return { saved: true };
});
ipcMain.handle('account:clear-linked-password', () => {
  try { fs.rmSync(linkedAccountPasswordPath(), { force: true }); } catch (_) {}
  return { cleared: true };
});

// Senhas de usuários offline também ficam criptografadas pelo Windows.
// O arquivo guarda um mapa por e-mail para permitir várias contas neste PC.
function offlineCredentialsPath() {
  return path.join(app.getPath('userData'), 'offline-credentials.bin');
}
function readOfflineCredentials() {
  try {
    if (!safeStorage.isEncryptionAvailable()) return {};
    const encrypted = fs.readFileSync(offlineCredentialsPath());
    return JSON.parse(safeStorage.decryptString(encrypted)) || {};
  } catch (_) {
    return {};
  }
}
function writeOfflineCredentials(credentials) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('A criptografia segura do Windows não está disponível neste computador.');
  const encrypted = safeStorage.encryptString(JSON.stringify(credentials));
  fs.writeFileSync(offlineCredentialsPath(), encrypted);
}
ipcMain.handle('account:save-offline-credentials', (_event, payload) => {
  if (!payload || typeof payload.email !== 'string' || typeof payload.password !== 'string' || !payload.password) {
    throw new Error('Dados da conta offline inválidos.');
  }
  const credentials = readOfflineCredentials();
  credentials[payload.email.trim().toLowerCase()] = payload.password;
  writeOfflineCredentials(credentials);
  return { saved: true };
});
ipcMain.handle('account:get-offline-password', (_event, email) => {
  if (typeof email !== 'string') return null;
  return readOfflineCredentials()[email.trim().toLowerCase()] || null;
});
ipcMain.handle('account:clear-offline-credentials', (_event, email) => {
  if (typeof email !== 'string') return { cleared: false };
  const credentials = readOfflineCredentials();
  delete credentials[email.trim().toLowerCase()];
  writeOfflineCredentials(credentials);
  return { cleared: true };
});

ipcMain.handle('app:quit', () => { app.quit(); });
