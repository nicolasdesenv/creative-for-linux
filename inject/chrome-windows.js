(() => {
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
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
  });
  if (!window.chrome) {
    define(window, 'chrome', { app: { isInstalled: false }, runtime: {}, loadTimes: () => ({}), csi: () => ({}) });
  }
})();
