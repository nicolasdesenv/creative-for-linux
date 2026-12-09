(() => {
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const gpuVendor = 'Google Inc. (NVIDIA)';
  const gpuRenderer = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)';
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
    platform: 'Windows',
    platformVersion: '15.0.0',
    uaFullVersion: '131.0.6778.86',
    wow64: false,
    formFactors: ['Desktop']
  };
  const userAgentData = {
    brands,
    mobile: false,
    platform: 'Windows',
    getHighEntropyValues: (hints) => {
      const out = { brands, mobile: false, platform: 'Windows' };
      (hints || []).forEach((h) => {
        if (h in highEntropy) out[h] = highEntropy[h];
      });
      return Promise.resolve(out);
    },
    toJSON: () => ({ brands, mobile: false, platform: 'Windows' })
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
    define(target, 'platform', 'Win32');
    define(target, 'vendor', 'Google Inc.');
    define(target, 'userAgentData', userAgentData);
    define(target, 'deviceMemory', 16);
    define(target, 'hardwareConcurrency', Math.max(navigator.hardwareConcurrency || 0, 8));
  });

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
})();
