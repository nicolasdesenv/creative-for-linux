(cfg) => {
  const profile = cfg.profile;
  const define = (obj, key, value) => {
    try {
      Object.defineProperty(obj, key, { get: () => value, configurable: true });
    } catch (e) {}
  };

  const brands = [
    { brand: 'Google Chrome', version: cfg.chromeMajor },
    { brand: 'Chromium', version: cfg.chromeMajor },
    { brand: 'Not_A Brand', version: '24' }
  ];
  const fullVersionList = [
    { brand: 'Google Chrome', version: cfg.chromeVersion },
    { brand: 'Chromium', version: cfg.chromeVersion },
    { brand: 'Not_A Brand', version: '24.0.0.0' }
  ];
  const highEntropy = {
    architecture: 'x86',
    bitness: '64',
    brands,
    fullVersionList,
    mobile: false,
    model: '',
    platform: profile.platform,
    platformVersion: profile.platformVersion,
    uaFullVersion: cfg.chromeVersion,
    wow64: false,
    formFactors: ['Desktop']
  };
  const userAgentData = {
    brands,
    mobile: false,
    platform: profile.platform,
    getHighEntropyValues: (hints) => {
      const out = { brands, mobile: false, platform: profile.platform };
      (hints || []).forEach((h) => {
        if (h in highEntropy) out[h] = highEntropy[h];
      });
      return Promise.resolve(out);
    },
    toJSON: () => ({ brands, mobile: false, platform: profile.platform })
  };
  const navProto = Object.getPrototypeOf(navigator);
  define(navProto, 'userAgent', profile.userAgent);
  define(navProto, 'appVersion', profile.userAgent.replace('Mozilla/', ''));
  define(navProto, 'platform', profile.navigatorPlatform);
  define(navProto, 'vendor', 'Google Inc.');
  define(navProto, 'userAgentData', userAgentData);

  const bypassHosts = ['illustrator.adobe.com', 'photoshop.adobe.com'];
  if (bypassHosts.includes(location.hostname)) {
    const withBypass = (url) => {
      try {
        const u = new URL(url, location.href);
        if (u.origin !== location.origin || u.searchParams.has('no_browsercheck')) return url;
        u.searchParams.set('no_browsercheck', '1');
        return u.toString();
      } catch (e) {
        return url;
      }
    };
    const current = withBypass(location.href);
    if (current !== location.href) history.replaceState(history.state, '', current);
    ['pushState', 'replaceState'].forEach((name) => {
      const original = history[name];
      history[name] = function (state, title, url) {
        return original.call(this, state, title, url === undefined || url === null ? url : withBypass(url));
      };
    });
  }

  const nativeMatchMedia = window.matchMedia;
  const modes = { standalone: true, 'minimal-ui': false, browser: false, fullscreen: false, 'window-controls-overlay': false, tabbed: false, 'picture-in-picture': false };
  window.matchMedia = function (query) {
    const q = String(query);
    const m = q.match(/display-mode\s*:\s*([a-z-]+)/i);
    if (!m) return nativeMatchMedia.call(window, query);
    return {
      matches: !!modes[m[1].toLowerCase()],
      media: q,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {
        return false;
      }
    };
  };
  try {
    if (location.hostname === 'photoshop.adobe.com' && !localStorage.getItem('PWA_INSTALLED')) {
      localStorage.setItem('PWA_INSTALLED', String(Date.now()));
    }
  } catch (e) {}

  if (profile.gpuRenderer) {
    const UNMASKED_VENDOR = 0x9245;
    const UNMASKED_RENDERER = 0x9246;
    [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach((Ctx) => {
      if (!Ctx) return;
      const getParameter = Ctx.prototype.getParameter;
      Ctx.prototype.getParameter = function (p) {
        if (p === UNMASKED_VENDOR) return profile.gpuVendor;
        if (p === UNMASKED_RENDERER) return profile.gpuRenderer;
        return getParameter.call(this, p);
      };
    });
  }

  const hiddenPhrases = [
    'get desktop app',
    'get the desktop app',
    'open desktop app',
    'open in desktop app',
    'always open in desktop app',
    'install photoshop (beta)',
    'open in photoshop (beta)',
    'get browser app',
    'install browser app',
    'install app',
    'get the app',
    'obtenha o aplicativo para desktop',
    'obter o aplicativo para desktop',
    'obter aplicativo para desktop',
    'abrir aplicativo para desktop',
    'abrir no aplicativo para desktop',
    'abrir o aplicativo para desktop',
    'sempre abrir no aplicativo para desktop',
    'instalar o photoshop (beta)',
    'abrir no photoshop (beta)',
    'obter aplicativo do navegador',
    'obtenha o aplicativo do navegador',
    'adquirir aplicativo para navegador',
    'adquirir o aplicativo para navegador',
    'instalar aplicativo para navegador',
    'instalar o aplicativo'
  ];
  const containers = 'sp-menu-item,sp-button,sp-action-button,sp-switch,sp-checkbox,button,a,[role="menuitem"],[role="button"],li';
  const normalize = (t) => t.replace(/\s+/g, ' ').trim().toLowerCase();
  const hideCss = '[data-desktop-hidden], .context_view_topbar_open_in_desktop { display: none !important; }';
  const hideSheet = new CSSStyleSheet();
  hideSheet.replaceSync(hideCss);
  const styledRoots = new WeakSet();
  const adoptSheet = (root) => {
    if (styledRoots.has(root)) return;
    styledRoots.add(root);
    try {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, hideSheet];
    } catch (e) {}
  };
  const scanRoot = (root) => {
    adoptSheet(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let node = walker.currentNode;
    while (node) {
      if (node.shadowRoot) scanRoot(node.shadowRoot);
      if (node.nodeType === 1 && node.hasAttribute('data-desktop-hidden') && node.style.getPropertyValue('display') !== 'none') {
        node.style.setProperty('display', 'none', 'important');
      }
      if (node.nodeType === 1 && node.childElementCount < 6 && !node.hasAttribute('data-desktop-hidden') && node !== document.body && node !== document.documentElement) {
        const raw = node.textContent || '';
        if (raw.length < 200) {
          const text = normalize(raw);
          const exact = text && hiddenPhrases.includes(text);
          const prefixed = text && node.matches && node.matches(containers) && hiddenPhrases.some((p) => text.startsWith(p));
          if (exact || prefixed) {
            node.setAttribute('data-desktop-hidden', '');
            node.style.setProperty('display', 'none', 'important');
          }
        }
      }
      node = walker.nextNode();
    }
  };
  const scan = () => {
    try {
      adoptSheet(document);
      if (document.body) scanRoot(document.body);
    } catch (e) {}
  };
  let scanTimer = 0;
  const queueScan = () => {
    if (scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = 0;
      scan();
    }, 300);
  };
  const startScanning = () => {
    scan();
    new MutationObserver(queueScan).observe(document.documentElement, { childList: true, subtree: true });
    setInterval(scan, 2000);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startScanning, { once: true });
  } else {
    startScanning();
  }
}
