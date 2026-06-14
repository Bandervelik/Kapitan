// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod models;
mod file_parser;
mod pdf_generator;

use std::sync::Mutex;
use std::fs;
use file_parser::parse_file;
use models::{Apartment, Settings, BuildingRef};
use pdf_generator::generate_pdf;
use tauri::State;

// State to remember current file path
struct AppState {
    current_file_path: Mutex<Option<String>>,
}

#[tauri::command]
fn load_condominium_file(path: String, state: State<'_, AppState>) -> Result<Vec<Apartment>, String> {
    match parse_file(&path) {
        Ok(apartments) => {
            let mut current_path = state.current_file_path.lock().unwrap();
            *current_path = Some(path);
            Ok(apartments)
        }
        Err(e) => Err(format!("Error parsing file: {}", e)),
    }
}

#[tauri::command]
fn generate_receipt_pdf(apartment: Apartment, settings: Settings, save_path: String) -> Result<String, String> {
    match generate_pdf(&apartment, &settings, &save_path) {
        Ok(out_path) => Ok(out_path),
        Err(e) => Err(format!("Failed to generate PDF: {}", e)),
    }
}

// Dummy mock commands for settings
#[tauri::command]
fn load_settings() -> Result<Settings, String> {
    // In reality, you would read from a local config JSON file or DB
    // e.g. std::fs::read_to_string("app_settings.json")
    Ok(Settings {
        condominium_name: "Example OSBB".into(),
        iban: "UA00000000000000000000000".into(),
        edrpou: "12345678".into(),
    })
}

#[tauri::command]
fn save_settings(settings: Settings) -> Result<(), String> {
    // Implement save logic here...
    Ok(())
}

#[tauri::command]
fn load_buildings() -> Result<Vec<BuildingRef>, String> {
    match fs::read_to_string("buildings.json") {
        Ok(data) => {
            let buildings: Vec<BuildingRef> = serde_json::from_str(&data).unwrap_or_default();
            Ok(buildings)
        }
        Err(_) => Ok(vec![]),
    }
}

#[tauri::command]
fn save_buildings(buildings: Vec<BuildingRef>) -> Result<(), String> {
    let json = serde_json::to_string(&buildings).map_err(|e| e.to_string())?;
    fs::write("buildings.json", json).map_err(|e| e.to_string())?;
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState {
            current_file_path: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            load_condominium_file,
            generate_receipt_pdf,
            load_settings,
            save_settings,
            load_buildings,
            save_buildings
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
