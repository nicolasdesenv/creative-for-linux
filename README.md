# Adobe Express Desktop For Linux

Unofficial Linux desktop apps for Adobe Express and other Adobe web apps, built with [Pake](https://github.com/tw93/Pake) (Tauri + WebKitGTK).

> This project is not affiliated with, endorsed by, or sponsored by Adobe. Adobe, Adobe Express, Firefly, Acrobat, Lightroom, Photoshop, Illustrator and Frame.io are trademarks of Adobe Inc. Each app only loads the official website in a native window; you need your own Adobe account and plan.

## Apps

| App | URL | Config |
| --- | --- | --- |
| Adobe Express | https://new.express.adobe.com/ | [`apps/express.json`](apps/express.json) |
| Adobe Firefly | https://firefly.adobe.com/ | [`apps/firefly.json`](apps/firefly.json) |
| Adobe Acrobat | https://acrobat.adobe.com/link/home/ | [`apps/acrobat.json`](apps/acrobat.json) |
| Adobe Lightroom | https://lightroom.adobe.com/ | [`apps/lightroom.json`](apps/lightroom.json) |
| Frame.io | https://next.frame.io/ | [`apps/frameio.json`](apps/frameio.json) |
| Adobe Photoshop | https://photoshop.adobe.com/ | [`apps/photoshop.json`](apps/photoshop.json) |
| Adobe Illustrator | https://illustrator.adobe.com/ | [`apps/illustrator.json`](apps/illustrator.json) |

## Download

Get the `.deb`, `.rpm` or `.AppImage` for each app from the [Releases](../../releases) page.

```bash
sudo apt install ./adobeexpress.deb
sudo dnf install ./adobeexpress.rpm
chmod +x adobeexpress.AppImage && ./adobeexpress.AppImage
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
./build.sh express firefly
./build.sh -t deb photoshop
./build.sh -b photoshop illustrator
./build.sh --help
```

Packages are written to `dist/`.

## Sign-in

Every app keeps these domains inside the window so Adobe ID / SSO login does not jump to the external browser:

```
adobe.com, adobelogin.com, adobe.io, adobecc.com, frame.io,
google.com, apple.com, facebook.com, microsoftonline.com, live.com
```

Google may still block sign-in inside embedded webviews. If that happens, use email or another provider.

## Photoshop and Illustrator

Photoshop Web and Illustrator Web refuse to load on Linux ("Unsupported browser"). Their Pake builds:

- send a Chrome 131 on Windows `User-Agent` header (`userAgent` in the config);
- inject [`inject/chrome-windows.js`](inject/chrome-windows.js) at document start, overriding `navigator.userAgent`, `platform`, `vendor`, `appVersion`, `userAgentData` (Client Hints, including `getHighEntropyValues`) and `window.chrome`.

Both also start with `?no_browsercheck=1`, and every app is built with a small patch to Pake ([`patches/`](patches)) that turns on WebKitGTK features that ship disabled: `StorageAPI`, `StorageAPIEstimate`, `FileSystem` (OPFS), `AccessHandle`, `FileSystemWritableStream` and `FileSystemHandleSerialization`. Photoshop needs OPFS as its scratch disk; without it the editor reports that the device does not meet the minimum requirements.

This gets past the browser check, but WebKitGTK may still fail to run the editors (WebGL2, WebAssembly threads, heavy canvas work). If that happens, use browser launchers:

```bash
./build.sh -b photoshop illustrator
```

This creates `.desktop` entries in `~/.local/share/applications` that open Chrome, Chromium, Edge or Brave with `--app=<url>`, the Windows `--user-agent`, and an isolated profile in `~/.local/share/adobe-suite/<app>`, so they sit in the app menu next to the Pake apps. When a Photoshop or Illustrator Pake build fails, `build.sh` creates the launcher automatically (disable with `--no-fallback`).

## Releases

Pushing a tag that starts with `v` builds every app on GitHub Actions and attaches the packages to a release:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## License

[MIT](LICENSE)
