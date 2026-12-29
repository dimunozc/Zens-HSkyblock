// Sin ventana de consola en Windows
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod actualizar;

use tauri::Manager;

#[tauri::command]
fn version(app: tauri::AppHandle) -> String {
    app.package_info().version.to_string()
}

fn main() {
    tauri::Builder::default()
        // Debe ir primero: si la app ya está abierta, trae su ventana al frente
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(v) = app.get_webview_window("main") {
                let _ = v.unminimize();
                let _ = v.set_focus();
            }
        }))
        // Abre los enlaces externos en el navegador del sistema
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(actualizar::Pendiente::default())
        .invoke_handler(tauri::generate_handler![
            version,
            actualizar::buscar_actualizacion,
            actualizar::instalar_actualizacion
        ])
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar la aplicación");
}
