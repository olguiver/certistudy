mod config;
mod db;
mod files;
mod images;
mod questions;
mod study;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            app.manage(db::init()?);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            config::get_config,
            config::set_theme,
            files::write_text_file,
            images::get_images_dir,
            questions::get_questions_bank,
            questions::create_question,
            questions::update_question,
            questions::delete_question,
            questions::set_question_oculta,
            questions::import_questions,
            questions::export_questions,
            questions::add_questions_json,
            study::get_study_state,
            study::record_answer,
            study::reset_study_progress,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
