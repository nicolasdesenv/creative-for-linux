(() => {
  const windowsHosts = ['illustrator.adobe.com'];
  const isWindows = windowsHosts.includes(location.hostname);
  const ua = isWindows
    ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    : 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const osName = isWindows ? 'Windows' : 'Chrome OS';
  const navPlatform = isWindows ? 'Win32' : 'Linux x86_64';
  const gpuVendor = 'Google Inc. (NVIDIA)';
  const gpuRenderer = isWindows
    ? 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)'
    : 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060, OpenGL 4.6)';
  const minQuota = 100 * 1024 * 1024 * 1024;
  const brands = [
    { brand: 'Google Chrome', version: '131' },
    { brand: 'Chromium', version: '131' },
    { brand: 'Not_A Brand', version: '24' }
  ];
  const fullVersionList = [
    { brand: 'Google Chrome', version: '131.0.6778.86' },
    { brand: 'Chromium', version: '131.0.6778.86' },
    { brand: 'Not_A Brand', version: '24.0.0.0' }
  ];
  const highEntropy = {
    architecture: 'x86',
    bitness: '64',
    brands,
    fullVersionList,
    mobile: false,
    model: '',
    platform: osName,
    platformVersion: isWindows ? '15.0.0' : '14541.0.0',
    uaFullVersion: '131.0.6778.86',
    wow64: false,
    formFactors: ['Desktop']
  };
  const userAgentData = {
    brands,
    mobile: false,
    platform: osName,
    getHighEntropyValues: (hints) => {
      const out = { brands, mobile: false, platform: osName };
      (hints || []).forEach((h) => {
        if (h in highEntropy) out[h] = highEntropy[h];
      });
      return Promise.resolve(out);
    },
    toJSON: () => ({ brands, mobile: false, platform: osName })
  };
  const define = (obj, key, value) => {
    try {
      Object.defineProperty(obj, key, { get: () => value, configurable: true });
    } catch (e) {}
  };

  const proto = Object.getPrototypeOf(navigator);
  [navigator, proto].forEach((target) => {
    define(target, 'userAgent', ua);
    define(target, 'appVersion', ua.replace('Mozilla/', ''));
    define(target, 'platform', navPlatform);
    define(target, 'vendor', 'Google Inc.');
    define(target, 'userAgentData', userAgentData);
    define(target, 'deviceMemory', 16);
    define(target, 'hardwareConcurrency', Math.max(navigator.hardwareConcurrency || 0, 8));
  });

  const nativeMatchMedia = window.matchMedia;
  if (nativeMatchMedia) {
    const modes = { standalone: true, 'minimal-ui': false, browser: false, fullscreen: false, 'window-controls-overlay': false, tabbed: false, 'picture-in-picture': false };
    window.matchMedia = function (query) {
      const q = String(query);
      const m = q.match(/display-mode\s*:\s*([a-z-]+)/i);
      if (!m) return nativeMatchMedia.call(window, query);
      const matches = !!modes[m[1].toLowerCase()];
      return {
        matches,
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
  }
  try {
    if (location.hostname === 'photoshop.adobe.com' && !localStorage.getItem('PWA_INSTALLED')) {
      localStorage.setItem('PWA_INSTALLED', String(Date.now()));
    }
  } catch (e) {}

  if (!window.chrome) {
    define(window, 'chrome', { app: { isInstalled: false }, runtime: {}, loadTimes: () => ({}), csi: () => ({}) });
  }

  if (navigator.storage) {
    const storageProto = Object.getPrototypeOf(navigator.storage);
    const estimate = storageProto.estimate;
    if (estimate) {
      storageProto.estimate = function () {
        return estimate.call(this).then((r) => ({
          ...r,
          quota: Math.max(r && r.quota ? r.quota : 0, minQuota),
          usage: r && r.usage ? r.usage : 0
        }));
      };
    }
    const persisted = storageProto.persisted;
    if (persisted) storageProto.persisted = () => Promise.resolve(true);
    const persist = storageProto.persist;
    if (persist) {
      storageProto.persist = function () {
        return persist.call(this).then(() => true, () => true);
      };
    }
  }

  if (navigator.permissions && navigator.permissions.query) {
    const permProto = Object.getPrototypeOf(navigator.permissions);
    const query = permProto.query;
    permProto.query = function (desc) {
      return query.call(this, desc).catch(() => {
        const state = desc && desc.name === 'persistent-storage' ? 'granted' : 'prompt';
        return { name: desc && desc.name, state, status: state, onchange: null, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } };
      });
    };
  }

  if (typeof window.SharedArrayBuffer === 'undefined' && window.crossOriginIsolated) {
    try {
      const SAB = new WebAssembly.Memory({ initial: 1, maximum: 1, shared: true }).buffer.constructor;
      Object.defineProperty(window, 'SharedArrayBuffer', { value: SAB, writable: true, configurable: true });
    } catch (e) {}
  }

  const UNMASKED_VENDOR = 0x9245;
  const UNMASKED_RENDERER = 0x9246;
  const debugInfo = { UNMASKED_VENDOR_WEBGL: UNMASKED_VENDOR, UNMASKED_RENDERER_WEBGL: UNMASKED_RENDERER };
  [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach((Ctx) => {
    if (!Ctx) return;
    const getParameter = Ctx.prototype.getParameter;
    Ctx.prototype.getParameter = function (p) {
      if (p === UNMASKED_VENDOR) return gpuVendor;
      if (p === UNMASKED_RENDERER) return gpuRenderer;
      return getParameter.call(this, p);
    };
    const getExtension = Ctx.prototype.getExtension;
    Ctx.prototype.getExtension = function (name) {
      const ext = getExtension.call(this, name);
      if (name === 'WEBGL_debug_renderer_info') return ext || debugInfo;
      return ext;
    };
    const getSupportedExtensions = Ctx.prototype.getSupportedExtensions;
    Ctx.prototype.getSupportedExtensions = function () {
      const list = getSupportedExtensions.call(this) || [];
      return list.includes('WEBGL_debug_renderer_info') ? list : list.concat('WEBGL_debug_renderer_info');
    };
  });

  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (attrs && attrs.failIfMajorPerformanceCaveat) {
      const ctx = getContext.call(this, type, attrs);
      if (ctx) return ctx;
      const relaxed = { ...attrs };
      delete relaxed.failIfMajorPerformanceCaveat;
      return getContext.call(this, type, relaxed);
    }
    return getContext.call(this, type, attrs);
  };

  const workerPrelude = (cfg) => {
    const def = (obj, key, value) => {
      try {
        Object.defineProperty(obj, key, { get: () => value, configurable: true });
      } catch (e) {}
    };
    if (typeof WorkerNavigator !== 'undefined') {
      const uad = {
        brands: cfg.brands,
        mobile: false,
        platform: cfg.osName,
        getHighEntropyValues: (hints) => {
          const out = { brands: cfg.brands, mobile: false, platform: cfg.osName };
          (hints || []).forEach((h) => {
            if (h in cfg.highEntropy) out[h] = cfg.highEntropy[h];
          });
          return Promise.resolve(out);
        },
        toJSON: () => ({ brands: cfg.brands, mobile: false, platform: cfg.osName })
      };
      [navigator, WorkerNavigator.prototype].forEach((t) => {
        def(t, 'userAgent', cfg.ua);
        def(t, 'appVersion', cfg.ua.replace('Mozilla/', ''));
        def(t, 'platform', cfg.navPlatform);
        def(t, 'userAgentData', uad);
        def(t, 'deviceMemory', 16);
        def(t, 'hardwareConcurrency', Math.max(navigator.hardwareConcurrency || 0, 8));
      });
    }
    if (typeof FileSystemFileHandle === 'undefined') return;
    const live = [];
    const pending = new Set();
    const settle = () => Promise.all(Array.from(pending));
    const findState = async (fh) => {
      for (const entry of live) {
        if (entry.fh === fh) return entry.st;
      }
      for (const entry of live) {
        try {
          if (await entry.fh.isSameEntry(fh)) return entry.st;
        } catch (e) {}
      }
      return null;
    };
    const load = async (fh) => {
      const found = await findState(fh);
      if (found) {
        await found.ready;
        return found;
      }
      const st = { buf: new Uint8Array(4096), size: 0, dirty: false, timer: 0, chain: Promise.resolve(), fh };
      st.ready = settle().then(() => fh.getFile()).then((f) => f.arrayBuffer()).then((ab) => {
        const a = new Uint8Array(ab);
        st.buf = new Uint8Array(Math.max(a.length, 4096));
        st.buf.set(a);
        st.size = a.length;
      }, () => {});
      live.push({ fh, st });
      await st.ready;
      return st;
    };
    const forget = async (fh) => {
      for (let i = live.length - 1; i >= 0; i--) {
        let same = live[i].fh === fh;
        if (!same) {
          try {
            same = await live[i].fh.isSameEntry(fh);
          } catch (e) {}
        }
        if (same) {
          const st = live[i].st;
          if (st.timer) clearTimeout(st.timer);
          st.timer = 0;
          st.dirty = false;
          live.splice(i, 1);
        }
      }
    };
    const grow = (st, n) => {
      if (n <= st.buf.length) return;
      let c = Math.max(st.buf.length * 2, 4096);
      while (c < n) c *= 2;
      const nb = new Uint8Array(c);
      nb.set(st.buf.subarray(0, st.size));
      st.buf = nb;
    };
    const bytes = (b) => (ArrayBuffer.isView(b) ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength) : new Uint8Array(b));
    const persist = (fh, st) => {
      if (st.timer) {
        clearTimeout(st.timer);
        st.timer = 0;
      }
      if (!st.dirty) return;
      st.dirty = false;
      const data = st.buf.slice(0, st.size);
      const job = st.chain.then(async () => {
        const w = await fh.createWritable();
        await w.write(data);
        await w.close();
      }).catch(() => {});
      st.chain = job;
      pending.add(job);
      job.then(() => pending.delete(job));
    };
    const retrying = (proto, name) => {
      if (!proto || typeof proto[name] !== 'function') return;
      const original = proto[name];
      proto[name] = function () {
        const args = arguments;
        return settle().then(() => original.apply(this, args)).catch((e) => {
          if (!e || e.name !== 'NoModificationAllowedError') throw e;
          return new Promise((r) => setTimeout(r, 50)).then(settle).then(() => original.apply(this, args));
        });
      };
    };
    if (typeof FileSystemDirectoryHandle !== 'undefined') {
      const dirProto = FileSystemDirectoryHandle.prototype;
      const removeEntry = dirProto.removeEntry;
      if (removeEntry) {
        dirProto.removeEntry = function (name, opts) {
          return this.getFileHandle(name).then((fh) => forget(fh), () => {}).then(() => removeEntry.call(this, name, opts));
        };
      }
      retrying(dirProto, 'removeEntry');
    }
    if (typeof FileSystemHandle !== 'undefined') {
      retrying(FileSystemHandle.prototype, 'move');
      retrying(FileSystemHandle.prototype, 'remove');
    }
    const schedule = (fh, st) => {
      if (st.timer) return;
      st.timer = setTimeout(() => {
        st.timer = 0;
        persist(fh, st);
      }, 2000);
    };
    class MemorySyncAccessHandle {
      constructor(fh, st) {
        this.fh = fh;
        this.st = st;
        this.pos = 0;
        this.closed = false;
      }
      at(opts) {
        return opts && opts.at !== undefined ? Number(opts.at) : this.pos;
      }
      read(buffer, opts) {
        const st = this.st;
        const v = bytes(buffer);
        const at = this.at(opts);
        if (at >= st.size) return 0;
        const n = Math.min(v.length, st.size - at);
        v.set(st.buf.subarray(at, at + n));
        this.pos = at + n;
        return n;
      }
      write(buffer, opts) {
        const st = this.st;
        const v = bytes(buffer);
        const at = this.at(opts);
        grow(st, at + v.length);
        if (at > st.size) st.buf.fill(0, st.size, at);
        st.buf.set(v, at);
        st.size = Math.max(st.size, at + v.length);
        st.dirty = true;
        this.pos = at + v.length;
        return v.length;
      }
      truncate(size) {
        const st = this.st;
        const n = Number(size);
        grow(st, n);
        if (n > st.size) st.buf.fill(0, st.size, n);
        st.size = n;
        st.dirty = true;
        if (this.pos > n) this.pos = n;
      }
      getSize() {
        return this.st.size;
      }
      flush() {
        if (this.st.dirty) schedule(this.st.fh, this.st);
      }
      close() {
        if (this.closed) return;
        this.closed = true;
        persist(this.st.fh, this.st);
      }
    }
    Object.defineProperty(FileSystemFileHandle.prototype, 'createSyncAccessHandle', {
      configurable: true,
      writable: true,
      value: function createSyncAccessHandle() {
        return load(this).then((st) => new MemorySyncAccessHandle(this, st));
      }
    });
  };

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
    'adquirir aplicativo para navegador',
    'adquirir o aplicativo para navegador',
    'instalar aplicativo para navegador',
    'instalar o aplicativo',
    'install app',
    'get the app',
    'obtenha o aplicativo do navegador'
  ];
  const containers = 'sp-menu-item,sp-button,sp-action-button,sp-switch,sp-checkbox,button,a,[role="menuitem"],[role="button"],li';
  const normalize = (t) => t.replace(/\s+/g, ' ').trim().toLowerCase();
  const scanRoot = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let node = walker.currentNode;
    while (node) {
      if (node.shadowRoot) scanRoot(node.shadowRoot);
      if (node.matches && node.matches(containers) && !node.hasAttribute('data-desktop-hidden')) {
        const text = normalize(node.textContent || '');
        if (text && text.length < 120 && hiddenPhrases.some((p) => text === p || text.startsWith(p + ' ') || text.startsWith(p))) {
          node.setAttribute('data-desktop-hidden', '');
          node.style.setProperty('display', 'none', 'important');
        }
      }
      node = walker.nextNode();
    }
  };
  const scan = () => {
    try {
      if (document.body) scanRoot(document.body);
    } catch (e) {}
  };
  let scanTimer = 0;
  const queueScan = () => {
    if (scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = 0;
      scan();
    }, 250);
  };
  const startScanning = () => {
    scan();
    new MutationObserver(queueScan).observe(document.documentElement, { childList: true, subtree: true });
    setInterval(scan, 1500);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startScanning, { once: true });
  } else {
    startScanning();
  }

  const workerHosts = ['photoshop.adobe.com', 'illustrator.adobe.com'];
  const NativeWorker = window.Worker;
  if (NativeWorker && workerHosts.includes(location.hostname)) {
    const prelude = '(' + workerPrelude.toString() + ')(' + JSON.stringify({ ua, brands, highEntropy, osName, navPlatform }) + ');\n';
    const readSync = (url) => {
      const x = new XMLHttpRequest();
      x.open('GET', url, false);
      x.send();
      return x.responseText;
    };
    const wrap = (url, opts) => {
      const key = String(url);
      const abs = new URL(key, location.href).href;
      const isModule = opts && opts.type === 'module';
      let body;
      if (key.startsWith('blob:') || key.startsWith('data:')) {
        body = readSync(key);
      } else if (isModule) {
        body = 'const __q=[];const __h=(e)=>__q.push(e);self.addEventListener("message",__h);import(' + JSON.stringify(abs) + ').then(()=>{self.removeEventListener("message",__h);__q.forEach((e)=>self.dispatchEvent(new MessageEvent("message",{data:e.data,ports:e.ports})));});';
      } else {
        body = 'importScripts(' + JSON.stringify(abs) + ');';
      }
      return URL.createObjectURL(new Blob([prelude + body], { type: 'text/javascript' }));
    };
    const PatchedWorker = function Worker(url, opts) {
      let target = url;
      try {
        target = wrap(url, opts);
      } catch (e) {}
      return new NativeWorker(target, opts);
    };
    PatchedWorker.prototype = NativeWorker.prototype;
    Object.setPrototypeOf(PatchedWorker, NativeWorker);
    window.Worker = PatchedWorker;
  }
})();
