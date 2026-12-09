const { contextBridge, ipcRenderer } = require('electron');

const payload = ipcRenderer.sendSync('adobe:inject');

if (payload && payload.desktop) {
  contextBridge.executeInMainWorld({
    func: new Function('cfg', '(' + payload.desktop + ')(cfg);'),
    args: [payload.cfg]
  });
  contextBridge.executeInMainWorld({
    func: new Function('(' + payload.launcher + ')();')
  });
}
