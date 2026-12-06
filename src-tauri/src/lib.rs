// CodeT - Rust Backend

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()

        // File System Plugin
        .plugin(tauri_plugin_fs::init())

        // Folder and File Dialog Plugin
        .plugin(tauri_plugin_dialog::init())

        // Opener Plugin
        .plugin(tauri_plugin_opener::init())

        .run(tauri::generate_context!())
        .expect("error while running CodeT");
}