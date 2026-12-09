<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
    <img alt="Creative for Linux" src="assets/logo-light.png" width="520">
  </picture>
</p>

<p align="center">
  <b>Photoshop, Illustrator, Express, Firefly, Acrobat, Lightroom and Frame.io as a real Linux desktop app.</b><br>
  Sign in with your own Adobe account and get to work.
</p>

<p align="center">
  <a href="../../releases/latest">Download</a> ·
  <a href="#install">Install</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#build-from-source">Build from source</a>
</p>

---

## Why

Adobe ships web versions of its creative apps, but they refuse to run on Linux. Open Photoshop or Illustrator on the web from a Linux browser and you get *"Your device or browser is not fully supported"* or *"Unsupported browser"*, even though the apps run perfectly well in the same engine on Windows, macOS and ChromeOS.

**Creative for Linux** removes that block. It gives you a single desktop app with its own icon, window and app switcher. The web apps think they are running on a supported system, and nothing in the interface tells you that you are in a browser.

You still need your own Adobe account and subscription. This project does not unlock paid features. It only lets Linux users run what they already pay for.

## Screenshots

<p align="center">
  <img src="assets/screenshots/photoshop.png" alt="Photoshop running in Creative for Linux" width="900">
</p>
<p align="center"><i>Photoshop home</i></p>

<p align="center">
  <img src="assets/screenshots/illustrator.png" alt="Illustrator editing a path with the Pen tool in Creative for Linux" width="900">
</p>
<p align="center"><i>Illustrator with the Pen tool on a GPU-rendered artboard</i></p>

<p align="center">
  <img src="assets/screenshots/app-drawer.png" alt="App drawer listing Photoshop, Illustrator, Express, Firefly, Acrobat, Lightroom and Frame.io" width="320">
</p>
<p align="center"><i>The app drawer switches between apps from anywhere</i></p>

## Features

- **Runs on Linux.** Photoshop and Illustrator open without the unsupported device or browser screens.
- **One app for the whole suite.** A small app drawer in the bottom-right corner switches between Photoshop, Illustrator, Express, Firefly, Acrobat, Lightroom and Frame.io, from anywhere, including apps that have no way back on their own.
- **Feels like a desktop app.** The "Get desktop app" and "Install browser app" prompts are hidden. There is no browser chrome and no tabs, and the window is always titled *Creative for Linux*.
- **Fast.** Runs on Chromium with GPU acceleration, so the canvas renders and draws like it does in Chrome.
- **Native on Wayland and X11.** Works on GNOME, KDE Plasma, COSMIC, Hyprland, Niri, Sway, Xfce and others.
- **Stays signed in.** Uses an isolated persistent profile, and Adobe, Google, Apple, Microsoft and Facebook sign-in all happen inside the app.
- **Safe by default.** Only Adobe and sign-in domains load inside the app. Every other link opens in your normal browser.
- **Remembers your place.** The window size and the last app you used are restored on the next launch.

## Install

Download the package for your distribution from the [latest release](../../releases/latest).

| Distribution | File | Install |
|---|---|---|
| Arch, CachyOS, EndeavourOS, Manjaro | `creative-for-linux-<version>-x64.pacman` | `sudo pacman -U creative-for-linux-*.pacman` |
| Ubuntu, Debian, Pop!_OS, Mint, Zorin | `creative-for-linux-<version>-amd64.deb` | `sudo apt install ./creative-for-linux-*.deb` |
| Fedora, openSUSE, Nobara | `creative-for-linux-<version>-x86_64.rpm` | `sudo dnf install ./creative-for-linux-*.rpm` |
| Any distribution | `creative-for-linux-<version>-x86_64.AppImage` | `chmod +x creative-for-linux-*.AppImage` and run it |

Then open **Creative for Linux** from your app menu and sign in with your Adobe account.

Checksums for every file are in `SHA256SUMS.txt` on the release page.

### Uninstall

```sh
sudo pacman -R creative-for-linux
sudo apt remove creative-for-linux
sudo dnf remove creative-for-linux
```

Your session and settings live in `~/.config/Creative for Linux`. Delete that folder to sign out and start fresh.

## Usage

| Action | How |
|---|---|
| Switch apps | Click the app drawer in the bottom-right corner, or press `Ctrl` + `Shift` + `Space` |
| Move the app drawer | Drag it anywhere. Its position is remembered |
| Go back | `Alt` + `←`, or **Back** in the app drawer |
| Go forward | `Alt` + `→` |
| Reload | `Ctrl` + `R` or `F5` |
| Full screen | `F11` |

## How it works

Creative for Linux is an [Electron](https://www.electronjs.org/) app. It is Chromium plus a small amount of glue code, so everything Adobe's web apps need is available natively: WebAssembly with SIMD and threads, `SharedArrayBuffer`, the Origin Private File System with synchronous access handles, WebGL 2 in workers and GPU rasterization.

Adobe's web apps do not fail on Linux for technical reasons. They read the platform and refuse to start. The app takes care of that in a few layers:

1. **Platform identity per app.** The main process rewrites the `User-Agent` and the `sec-ch-ua` client hints on every request. In the page, a preload script overrides `navigator.userAgent`, `navigator.platform` and `navigator.userAgentData`, including the high-entropy values. Each app gets the profile it is happy with: ChromeOS for Photoshop and the rest of the suite, Windows for Illustrator, which rejects Linux and ChromeOS outright.
2. **Browser check bypass.** Photoshop and Illustrator both support a `no_browsercheck` URL flag for their own testing. The app keeps that flag on every navigation inside those two apps.
3. **Installed-app mode.** `matchMedia('(display-mode: standalone)')` reports true, so the apps behave as an installed app and stop offering to install themselves.
4. **No "get the desktop app" upsells.** A lightweight observer hides the buttons and menu items that send you to the Windows or macOS installers or to the browser install flow, including ones inside shadow DOM. A stylesheet keeps them hidden when the app re-renders.
5. **GPU identity.** Illustrator treats Mesa as software rendering and refuses to start, so the WebGL unmasked renderer string reports a common desktop GPU. Rendering itself still uses your real GPU.
6. **App drawer.** The switcher is injected into a closed shadow root, so it cannot clash with or be styled by the page. Its icons are inline SVG.
7. **Desktop shell.** A single-instance window, a persistent partition, a permission policy limited to Adobe origins, external links sent to your default browser, and an unload handler that lets you switch apps while a document is open.

### Why not a lighter WebView?

The first version was built with [Pake](https://github.com/tw93/Pake), which wraps WebKitGTK and produces a ~5 MB app. It got surprisingly far. That required enabling hidden WebKit features, exposing `SharedArrayBuffer` through JavaScriptCore flags and polyfilling OPFS sync access handles inside Photoshop's worker threads. But WebKitGTK cannot run Illustrator's WebGL-in-a-worker renderer, which leaves a black canvas, and GPU compositing had to be disabled for stability across Wayland compositors, which made Photoshop slow. Chromium solves both, so the app moved to Electron.

## Build from source

Requirements: Node.js 20 or newer. Building `.rpm` needs `rpm`, and building `.pacman` needs `bsdtar` (`libarchive-tools` on Debian and Ubuntu).

```sh
git clone https://github.com/nicolasdesenv/creative-for-linux.git
cd creative-for-linux
npm install
npm start
```

Build packages:

```sh
npm run dist
npm run dist:pacman
npm run dist:deb
npm run dist:rpm
npm run dist:appimage
```

The first command builds all four formats. The others build one format each. Packages are written to `dist/`.

Pushing a `v*` tag runs the GitHub Actions workflow, which builds every format and publishes a release.

### Project layout

```
src/main.js             window, session, request headers, permissions, navigation rules
src/preload.js          injects the page scripts into the main world at document start
src/inject/desktop.js   platform identity, install-mode, upsell hiding
src/inject/launcher.js  app drawer
build/                  app icon
assets/                 logos
```

## Privacy

The app talks only to Adobe and to the sign-in provider you choose. There is no telemetry, analytics or update server of its own. Your credentials go straight to Adobe in the same way they would in Chrome.

## Disclaimer

Creative for Linux is an independent, unofficial project. It is not affiliated with, endorsed by or sponsored by Adobe Inc. Adobe, Photoshop, Illustrator, Express, Firefly, Acrobat, Lightroom, Creative Cloud and Frame.io are trademarks or registered trademarks of Adobe Inc. in the United States and other countries.

The app does not modify, redistribute or crack any Adobe software. It loads Adobe's own web apps from Adobe's servers and requires a valid Adobe account. Use it in accordance with Adobe's terms of use.

## License

[MIT](LICENSE)
