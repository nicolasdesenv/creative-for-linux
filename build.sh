#!/usr/bin/env bash
set -uo pipefail

cd "$(dirname "$0")"
root="$(pwd)"

all_apps=(express firefly acrobat lightroom frameio photoshop illustrator)
spoof_apps=(photoshop illustrator)
targets="deb,appimage,rpm"
mode="pake"
fallback=1
apps=()

ua='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

usage() {
  cat <<EOF
Usage: ./build.sh [options] [app...]

Apps: ${all_apps[*]}

Options:
  -t, --targets LIST   Pake targets (default: $targets)
  -b, --browser        Skip Pake and create Chrome/Chromium/Edge launchers instead
      --no-fallback    Do not create browser launchers when a Photoshop/Illustrator build fails
  -h, --help           Show this help
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    -t|--targets) targets="$2"; shift 2 ;;
    -b|--browser) mode="browser"; shift ;;
    --no-fallback) fallback=0; shift ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "Unknown option: $1" >&2; usage; exit 1 ;;
    *) apps+=("$1"); shift ;;
  esac
done

[ ${#apps[@]} -eq 0 ] && apps=("${all_apps[@]}")

for app in "${apps[@]}"; do
  if [ ! -f "apps/$app.json" ]; then
    echo "Unknown app: $app" >&2
    exit 1
  fi
done

json_field() {
  python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get(sys.argv[2], ""))' "$1" "$2"
}

is_spoof() {
  local a
  for a in "${spoof_apps[@]}"; do [ "$a" = "$1" ] && return 0; done
  return 1
}

find_browser() {
  local b
  for b in google-chrome-stable google-chrome chromium chromium-browser microsoft-edge-stable microsoft-edge brave-browser brave; do
    if command -v "$b" >/dev/null 2>&1; then
      command -v "$b"
      return 0
    fi
  done
  return 1
}

make_launcher() {
  local app="$1"
  local config="apps/$app.json"
  local url title browser data_dir apps_dir icons_dir desktop
  url="$(json_field "$config" url)"
  title="$(json_field "$config" title)"

  if ! browser="$(find_browser)"; then
    echo "No Chrome, Chromium, Edge or Brave found; cannot create launcher for $title" >&2
    return 1
  fi

  data_dir="${XDG_DATA_HOME:-$HOME/.local/share}"
  apps_dir="$data_dir/applications"
  icons_dir="$data_dir/icons/hicolor/512x512/apps"
  mkdir -p "$apps_dir" "$icons_dir" "$data_dir/adobe-suite/$app" "$root/dist/launchers"

  cp "icons/$app.png" "$icons_dir/adobe-suite-$app.png"

  desktop="$root/dist/launchers/adobe-suite-$app.desktop"
  cat > "$desktop" <<EOF
[Desktop Entry]
Type=Application
Name=$title
Comment=$title (browser launcher)
Exec="$browser" --app=$url --user-agent="$ua" --user-data-dir="$data_dir/adobe-suite/$app" --class=adobe-suite-$app --no-first-run --no-default-browser-check
Icon=adobe-suite-$app
Terminal=false
Categories=Graphics;Office;
StartupWMClass=adobe-suite-$app
EOF
  install -m 644 "$desktop" "$apps_dir/adobe-suite-$app.desktop"
  command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$apps_dir" >/dev/null 2>&1
  echo "Launcher installed: $apps_dir/adobe-suite-$app.desktop ($browser)"
}

prepare_pake() {
  local pake_dir="$root/.pake"
  if [ ! -x "$pake_dir/node_modules/.bin/pake" ]; then
    npm install --prefix "$pake_dir" --no-audit --no-fund pake-cli@latest || return 1
  fi
  python3 "$root/patches/apply.py" "$pake_dir/node_modules/pake-cli" || return 1
  pake_bin="$pake_dir/node_modules/.bin/pake"
}

build_app() {
  local app="$1"
  local name stamp
  name="$(json_field "apps/$app.json" name | tr '[:upper:]' '[:lower:]')"
  stamp="$(mktemp)"

  echo "==> Building $app ($targets)"
  if ! "$pake_bin" --config "apps/$app.json" --targets "$targets"; then
    rm -f "$stamp"
    return 1
  fi

  mkdir -p dist
  find . -maxdepth 1 -type f -newer "$stamp" \( -name '*.deb' -o -name '*.AppImage' -o -name '*.rpm' -o -name '*.pkg.tar.zst' \) -exec mv -f {} dist/ \;
  rm -f "$stamp"
  ls dist | grep -i "^$name" >/dev/null
}

if [ "$mode" = "pake" ] && ! prepare_pake; then
  echo "Could not install or patch pake-cli" >&2
  exit 1
fi

ok=()
failed=()
launched=()

for app in "${apps[@]}"; do
  if [ "$mode" = "browser" ]; then
    if make_launcher "$app"; then launched+=("$app"); else failed+=("$app"); fi
    continue
  fi

  if build_app "$app"; then
    ok+=("$app")
  elif is_spoof "$app" && [ $fallback -eq 1 ]; then
    echo "Pake build failed for $app, falling back to browser launcher" >&2
    if make_launcher "$app"; then launched+=("$app"); else failed+=("$app"); fi
  else
    failed+=("$app")
  fi
done

echo
echo "Built:     ${ok[*]:-none}"
echo "Launchers: ${launched[*]:-none}"
echo "Failed:    ${failed[*]:-none}"
[ -d dist ] && ls -lh dist

[ ${#failed[@]} -eq 0 ]
