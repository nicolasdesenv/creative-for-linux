# Adobe Express Desktop For Linux

Unofficial Linux desktop app for Adobe's web apps (Photoshop, Illustrator, Express, Firefly, Acrobat, Lightroom and Frame.io), built with [Pake](https://github.com/tw93/Pake) (Tauri + WebKitGTK).

> This project is not affiliated with, endorsed by, or sponsored by Adobe. Adobe, Creative Cloud, Photoshop, Illustrator, Express, Firefly, Acrobat, Lightroom and Frame.io are trademarks of Adobe Inc. The app loads Adobe's own web apps in a native window; you sign in with your own Adobe account and plan.

## Features

- One window for every Adobe web app, starting at Photoshop.
- App switcher in the bottom-right corner (or `Ctrl+Shift+Space`) to jump between Photoshop, Illustrator, Express, Firefly, Acrobat, Lightroom and Frame.io, plus a Back button. Drag it anywhere; the position is remembered.
- Adobe ID / SSO sign-in stays inside the app.
- Runs as an installed app: no "get the desktop app" or "install browser app" prompts.
- Photoshop editing works on WebKitGTK (see below).

## Download

Get the `.deb`, `.rpm` or `.AppImage` from the [Releases](../../releases) page.

```bash
sudo apt install ./adobeforlinux.deb
sudo dnf install ./adobeforlinux.rpm
chmod +x adobeforlinux.AppImage && ./adobeforlinux.AppImage
```

## Build from source

Requirements: Node.js 18+, Rust 1.85+, Python 3 and the Tauri Linux dependencies.

Debian / Ubuntu:

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

Arch Linux:

```bash
sudo pacman -S webkit2gtk-4.1 base-devel curl wget file openssl libappindicator-gtk3 librsvg xdotool
```

Build:

```bash
./build.sh
./build.sh -t deb
./build.sh -t zst
./build.sh -b
./build.sh --help
```

Packages are written to `dist/`. `-b` skips Pake and installs a launcher that opens the same start page in Chrome, Chromium, Edge or Brave as an app window with an isolated profile.

## How it works

| Piece | What it does |
| --- | --- |
| [`apps/adobe.json`](apps/adobe.json) | Pake config: start URL, window, allowed sign-in domains, user agent. |
| [`patches/`](patches) | Patch applied to Pake before building. Turns on WebKitGTK features that ship disabled (`StorageAPI`, `StorageAPIEstimate`, `FileSystem`/OPFS, `AccessHandle`, `FileSystemWritableStream`, `FileSystemHandleSerialization`) and sets `JSC_useSharedArrayBuffer=1` so WebAssembly threads get `SharedArrayBuffer`. |
| [`inject/desktop.js`](inject/desktop.js) | Runs before each page. Presents the app as Chrome on ChromeOS (Windows on Illustrator, which rejects ChromeOS), reports `display-mode: standalone`, adds the storage quota and GPU details Adobe checks for, and hides desktop-app and browser-app prompts. In Photoshop and Illustrator workers it adds an in-memory `createSyncAccessHandle`, because WebKitGTK's OPFS backend does not support sync access handles; files are written back to OPFS asynchronously. |
| [`inject/launcher.js`](inject/launcher.js) | The app switcher. |

## Releases

Pushing a tag that starts with `v` builds the app on GitHub Actions and attaches the packages to a release:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## Credits

Tux by Larry Ewing (lewing@isc.tamu.edu) with The GIMP, Simon Budig and Garrett LeSage, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tux.svg).

## License

[MIT](LICENSE)
