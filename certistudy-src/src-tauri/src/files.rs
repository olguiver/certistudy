/// Escribe un archivo de texto en la ruta elegida con el diálogo "Guardar como".
#[tauri::command]
pub fn write_text_file(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content).map_err(|e| format!("No se pudo escribir el archivo: {e}"))
}
