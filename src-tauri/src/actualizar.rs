//! Busca e instala versiones nuevas desde los releases de GitHub.
//!
//! El plugin compara la versión y comprueba la firma del instalador antes de ejecutarlo:
//! un archivo que no se firmó con la clave privada del proyecto se rechaza.

use std::{sync::Mutex, time::Duration};

use serde::Serialize;
use tauri::{AppHandle, State, ipc::Channel};
use tauri_plugin_updater::{Error, Update, UpdaterExt};

/// La versión encontrada, a la espera de que la persona decida instalarla.
#[derive(Default)]
pub struct Pendiente(Mutex<Option<Update>>);

#[derive(Serialize)]
pub struct Nueva {
    version: String,
    notas: Option<String>,
}

#[derive(Clone, Serialize)]
pub struct Avance {
    bytes: usize,
    total: Option<u64>,
    fin: bool,
}

/// La página traduce estos códigos a un mensaje.
fn codigo(e: &Error) -> &'static str {
    eprintln!("actualización: {e}");
    match e {
        Error::EmptyEndpoints => "sin_config",
        Error::ReleaseNotFound => "sin_version",
        _ => "red",
    }
}

#[tauri::command]
pub async fn buscar_actualizacion(
    app: AppHandle,
    pendiente: State<'_, Pendiente>,
) -> Result<Option<Nueva>, &'static str> {
    let update = app
        .updater_builder()
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| codigo(&e))?
        .check()
        .await
        .map_err(|e| codigo(&e))?;
    let nueva = update.as_ref().map(|u| Nueva {
        version: u.version.clone(),
        notas: u.body.clone(),
    });
    *pendiente.0.lock().unwrap() = update;
    Ok(nueva)
}

#[tauri::command]
pub async fn instalar_actualizacion(
    app: AppHandle,
    pendiente: State<'_, Pendiente>,
    avance: Channel<Avance>,
) -> Result<(), &'static str> {
    let Some(mut update) = pendiente.0.lock().unwrap().clone() else {
        return Err("instalar");
    };
    // El límite de la consulta es corto para una descarga
    update.timeout = Some(Duration::from_secs(15 * 60));
    let fin = avance.clone();
    update
        .download_and_install(
            move |bytes, total| {
                let _ = avance.send(Avance { bytes, total, fin: false });
            },
            move || {
                let _ = fin.send(Avance { bytes: 0, total: None, fin: true });
            },
        )
        .await
        .map_err(|e| {
            eprintln!("actualización: {e}");
            "instalar"
        })?;
    // En Windows el instalador ya cerró la app y la vuelve a abrir; en Linux se reinicia aquí
    app.restart()
}
