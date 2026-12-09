import pathlib
import shutil
import sys

src = pathlib.Path(sys.argv[1]) / "src-tauri" / "src"
here = pathlib.Path(__file__).resolve().parent

shutil.copy(here / "webkit_features.rs", src / "app" / "webkit_features.rs")

mod_rs = src / "app" / "mod.rs"
text = mod_rs.read_text()
if "pub mod webkit_features;" not in text:
    mod_rs.write_text(text.rstrip("\n") + "\npub mod webkit_features;\n")

lib_rs = src / "lib.rs"
text = lib_rs.read_text()
anchor = "let window = set_window(app.app_handle(), &pake_config, &tauri_config)?;"
call = "crate::app::webkit_features::enable(&window);"
if call not in text:
    if anchor not in text:
        sys.exit("pake patch: anchor not found in lib.rs")
    text = text.replace(anchor, anchor + "\n            " + call, 1)
    lib_rs.write_text(text)

print("pake patch applied")
