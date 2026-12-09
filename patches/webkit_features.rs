#[cfg(target_os = "linux")]
mod imp {
    use std::ffi::{c_char, c_int, c_void, CStr};
    use webkit2gtk::glib::translate::ToGlibPtr;
    use webkit2gtk::WebViewExt;

    const FEATURES: &[&str] = &[
        "StorageAPI",
        "StorageAPIEstimate",
        "FileSystem",
        "AccessHandle",
        "FileSystemWritableStream",
        "FileSystemHandleSerialization",
    ];

    extern "C" {
        fn webkit_settings_get_all_features() -> *mut c_void;
        fn webkit_feature_list_get_length(list: *mut c_void) -> usize;
        fn webkit_feature_list_get(list: *mut c_void, index: usize) -> *mut c_void;
        fn webkit_feature_list_unref(list: *mut c_void);
        fn webkit_feature_get_identifier(feature: *mut c_void) -> *const c_char;
        fn webkit_settings_set_feature_enabled(
            settings: *mut webkit2gtk::ffi::WebKitSettings,
            feature: *mut c_void,
            enabled: c_int,
        );
    }

    pub fn apply_env() {
        if std::env::var_os("JSC_useSharedArrayBuffer").is_none() {
            std::env::set_var("JSC_useSharedArrayBuffer", "1");
        }
    }

    pub fn enable(window: &tauri::WebviewWindow) {
        let _ = window.with_webview(|webview| {
            let view = webview.inner();
            let Some(settings) = WebViewExt::settings(&view) else {
                return;
            };
            unsafe {
                let raw: *mut webkit2gtk::ffi::WebKitSettings = settings.to_glib_none().0;
                let list = webkit_settings_get_all_features();
                if list.is_null() {
                    return;
                }
                for i in 0..webkit_feature_list_get_length(list) {
                    let feature = webkit_feature_list_get(list, i);
                    let id = webkit_feature_get_identifier(feature);
                    if id.is_null() {
                        continue;
                    }
                    if let Ok(name) = CStr::from_ptr(id).to_str() {
                        if FEATURES.contains(&name) {
                            webkit_settings_set_feature_enabled(raw, feature, 1);
                        }
                    }
                }
                webkit_feature_list_unref(list);
            }
            view.reload();
        });
    }
}

#[cfg(not(target_os = "linux"))]
mod imp {
    pub fn apply_env() {}

    pub fn enable(_window: &tauri::WebviewWindow) {}
}

pub use imp::{apply_env, enable};
