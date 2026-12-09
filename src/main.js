const { app, BrowserWindow, Menu, session, shell, ipcMain, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

const START_URL = 'https://photoshop.adobe.com/';
const PARTITION = 'persist:adobe';
const TITLE = 'Creative for Linux';

const safeDomains = [
  'adobe.com',
  'adobelogin.com',
  'adobe.io',
  'adobecc.com',
  'adobe-identity.com',
  'adobeccstatic.com',
  'frame.io',
  'behance.net',
  'typekit.net',
  'typekit.com'
];
const authDomains = [
  'adobelogin.com',
  'accounts.google.com',
  'appleid.apple.com',
  'facebook.com',
  'login.microsoftonline.com',
  'login.live.com'
];
const windowsHosts = ['illustrator.adobe.com'];

const chromeVersion = process.versions.chrome;
const chromeMajor = chromeVersion.split('.')[0];
const profiles = {
  chromeos: {
    platform: 'Chrome OS',
    platformVersion: '16181.0.0',
    navigatorPlatform: 'Linux x86_64',
    userAgent: `Mozilla/5.0 (X11; CrOS x86_64 16181.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeMajor}.0.0.0 Safari/537.36`,
    gpuVendor: '',
    gpuRenderer: ''
  },
  windows: {
    platform: 'Windows',
    platformVersion: '15.0.0',
    navigatorPlatform: 'Win32',
    userAgent: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeMajor}.0.0.0 Safari/537.36`,
    gpuVendor: 'Google Inc. (NVIDIA)',
    gpuRenderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)'
  }
};

const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch (e) {
    return '';
  }
};
const matchesDomain = (host, domains) => domains.some((d) => host === d || host.endsWith('.' + d));
const isSafe = (url) => {
  const u = (() => {
    try {
      return new URL(url);
    } catch (e) {
      return null;
    }
  })();
  if (!u) return false;
  if (u.protocol === 'about:' || u.protocol === 'blob:' || u.protocol === 'data:') return true;
  if (u.protocol !== 'https:') return false;
  return matchesDomain(u.hostname, safeDomains) || matchesDomain(u.hostname, authDomains);
};
const profileFor = (url) => (windowsHosts.includes(hostOf(url)) ? profiles.windows : profiles.chromeos);

const readInject = (name) => fs.readFileSync(path.join(__dirname, 'inject', name), 'utf8');
const injected = {
  desktop: readInject('desktop.js'),
  launcher: readInject('launcher.js')
};

const statePath = () => path.join(app.getPath('userData'), 'window-state.json');
const loadState = () => {
  try {
    return JSON.parse(fs.readFileSync(statePath(), 'utf8'));
  } catch (e) {
    return {};
  }
};
const saveState = (state) => {
  try {
    fs.writeFileSync(statePath(), JSON.stringify(state));
  } catch (e) {}
};

app.setName('Creative for Linux');
app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
app.commandLine.appendSwitch('enable-features', 'WaylandWindowDecorations');

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let mainWindow = null;

const configureSession = (ses) => {
  ses.setUserAgent(profiles.chromeos.userAgent);

  ses.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = details.requestHeaders;
    let topUrl = details.url;
    if (details.resourceType !== 'mainFrame' && details.webContents) {
      try {
        topUrl = details.webContents.getURL() || details.url;
      } catch (e) {}
    }
    const profile = profileFor(topUrl);
    headers['User-Agent'] = profile.userAgent;
    const brandList = `"Google Chrome";v="${chromeMajor}", "Chromium";v="${chromeMajor}", "Not_A Brand";v="24"`;
    if ('sec-ch-ua' in headers || 'Sec-CH-UA' in headers) headers['sec-ch-ua'] = brandList;
    if ('sec-ch-ua-platform' in headers || 'Sec-CH-UA-Platform' in headers) headers['sec-ch-ua-platform'] = `"${profile.platform}"`;
    delete headers['Sec-CH-UA'];
    delete headers['Sec-CH-UA-Platform'];
    callback({ requestHeaders: headers });
  });

  const allowed = new Set([
    'clipboard-read',
    'clipboard-sanitized-write',
    'notifications',
    'fullscreen',
    'media',
    'persistent-storage',
    'local-fonts',
    'fileSystem',
    'window-management',
    'pointerLock',
    'keyboardLock',
    'storage-access',
    'top-level-storage-access'
  ]);
  ses.setPermissionRequestHandler((wc, permission, callback, details) => {
    const origin = (details && (details.requestingUrl || details.securityOrigin)) || (wc && wc.getURL()) || '';
    callback(allowed.has(permission) && isSafe(origin));
  });
  ses.setPermissionCheckHandler((wc, permission, requestingOrigin) => allowed.has(permission) && isSafe(requestingOrigin));
};

const guardContents = (contents) => {
  contents.on('will-prevent-unload', (event) => event.preventDefault());

  contents.on('will-navigate', (event, url) => {
    if (!isSafe(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  contents.on('did-start-navigation', (details) => {
    if (details.isMainFrame) contents.setUserAgent(profileFor(details.url).userAgent);
  });

  contents.setWindowOpenHandler(({ url }) => {
    const host = hostOf(url);
    if (url === 'about:blank' || matchesDomain(host, authDomains)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          parent: BrowserWindow.fromWebContents(contents) || undefined,
          width: 520,
          height: 720,
          autoHideMenuBar: true,
          title: TITLE,
          webPreferences: {
            partition: PARTITION,
            contextIsolation: true,
            sandbox: true,
            nodeIntegration: false
          }
        }
      };
    }
    if (isSafe(url)) {
      const target = BrowserWindow.fromWebContents(contents);
      const owner = target && target.getParentWindow() ? target.getParentWindow() : target;
      if (owner) owner.webContents.loadURL(url);
      return { action: 'deny' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  contents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = input.key;
    const ctrl = input.control || input.meta;
    if ((ctrl && !input.shift && key.toLowerCase() === 'r') || key === 'F5') {
      event.preventDefault();
      contents.reload();
    } else if (key === 'F11') {
      event.preventDefault();
      const win = BrowserWindow.fromWebContents(contents);
      if (win) win.setFullScreen(!win.isFullScreen());
    } else if (input.alt && key === 'ArrowLeft') {
      event.preventDefault();
      if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
    } else if (input.alt && key === 'ArrowRight') {
      event.preventDefault();
      if (contents.navigationHistory.canGoForward()) contents.navigationHistory.goForward();
    } else if (ctrl && input.shift && key.toLowerCase() === 'i' && process.env.ADOBE_LINUX_DEVTOOLS === '1') {
      event.preventDefault();
      contents.toggleDevTools();
    }
  });
};

const createWindow = () => {
  const state = loadState();
  const icon = nativeImage.createFromPath(path.join(__dirname, '..', 'build', 'icon.png'));
  mainWindow = new BrowserWindow({
    width: state.width || 1440,
    height: state.height || 900,
    x: state.x,
    y: state.y,
    minWidth: 1024,
    minHeight: 640,
    title: TITLE,
    icon,
    backgroundColor: '#1d1d1d',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      partition: PARTITION,
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false
    }
  });
  if (state.maximized) mainWindow.maximize();

  mainWindow.on('page-title-updated', (event) => {
    event.preventDefault();
    mainWindow.setTitle(TITLE);
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());

  const persist = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const bounds = mainWindow.getNormalBounds();
    let lastUrl = state.lastUrl;
    try {
      const current = mainWindow.webContents.getURL();
      if (isSafe(current) && !matchesDomain(hostOf(current), authDomains)) lastUrl = current;
    } catch (e) {}
    saveState({ ...bounds, maximized: mainWindow.isMaximized(), lastUrl });
  };
  mainWindow.on('close', persist);

  const startUrl = state.lastUrl && isSafe(state.lastUrl) ? state.lastUrl : START_URL;
  mainWindow.loadURL(startUrl);
};

ipcMain.on('adobe:inject', (event) => {
  let url = '';
  try {
    url = event.senderFrame ? event.senderFrame.url : event.sender.getURL();
  } catch (e) {}
  event.returnValue = {
    desktop: injected.desktop,
    launcher: injected.launcher,
    cfg: { profile: profileFor(url), chromeVersion, chromeMajor }
  };
});

app.on('web-contents-created', (event, contents) => guardContents(contents));

app.on('second-instance', () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  configureSession(session.fromPartition(PARTITION));
  createWindow();
});

app.on('window-all-closed', () => app.quit());
