use tauri::{AppHandle, Manager};

use crate::db::exe_dir;

/// Carpeta imagenes/ junto al ejecutable. Las imágenes se nombran por id:
/// `001p1.png` ({{img1}} del enunciado) y `001r.png` (respuesta correcta).
/// Se habilita en el scope del protocolo asset:// para que el webview
/// pueda mostrarlas con convertFileSrc.
#[tauri::command]
pub fn get_images_dir(app: AppHandle) -> Result<String, String> {
    let dir = exe_dir()?.join("imagenes");
    std::fs::create_dir_all(&dir)
        .map_err(|_| "No se pudo crear la carpeta imagenes/ junto al ejecutable".to_string())?;
    app.asset_protocol_scope()
        .allow_directory(&dir, true)
        .map_err(|e| e.to_string())?;
    Ok(dir.to_string_lossy().replace('\\', "/"))
}
