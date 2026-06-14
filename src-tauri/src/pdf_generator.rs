use crate::models::{Apartment, Settings};
use printpdf::*;
use std::fs::File;
use std::io::BufWriter;
use chrono::Local;

pub fn generate_pdf(apt: &Apartment, settings: &Settings, save_path: &str) -> Result<String, Box<dyn std::error::Error>> {
    let doc_title = format!("Receipt_{}", apt.apartment_number);
    let (doc, page1, layer1) = PdfDocument::new(&doc_title, Mm(210.0), Mm(297.0), "Layer 1");
    let current_layer = doc.get_page(page1).get_layer(layer1);

    // Using built-in Helvetica as an example standard font.
    // In production, load a standard TrueType font (e.g. Arial or Roboto) 
    // to support Cyrillic characters if needed.
    let font = doc.add_builtin_font(BuiltinFont::Helvetica)?;
    let bold_font = doc.add_builtin_font(BuiltinFont::HelveticaBold)?;

    let mut current_y = 270.0;
    
    // --- Header Block ---
    current_layer.use_text(format!("Квитанція на оплату (Дата: {})", Local::now().format("%Y-%m-%d")), 16.0, Mm(20.0), Mm(current_y), &bold_font);
    current_y -= 15.0;

    // --- Block 1: Where to pay ---
    current_layer.use_text("ОДЕРЖУВАЧ", 12.0, Mm(20.0), Mm(current_y), &bold_font);
    current_y -= 8.0;
    current_layer.use_text(format!("ОСББ: {}", settings.condominium_name), 11.0, Mm(20.0), Mm(current_y), &font);
    current_y -= 6.0;
    current_layer.use_text(format!("IBAN: {}", settings.iban), 11.0, Mm(20.0), Mm(current_y), &font);
    current_y -= 6.0;
    current_layer.use_text(format!("ЄДРПОУ: {}", settings.edrpou), 11.0, Mm(20.0), Mm(current_y), &font);
    current_y -= 15.0;

    // --- Block 2: Who pays ---
    current_layer.use_text("ПЛАТНИК", 12.0, Mm(20.0), Mm(current_y), &bold_font);
    current_y -= 8.0;
    current_layer.use_text(format!("Власник: {}", apt.owner_name), 11.0, Mm(20.0), Mm(current_y), &font);
    current_y -= 6.0;
    current_layer.use_text(format!("Квартира: № {}", apt.apartment_number), 11.0, Mm(20.0), Mm(current_y), &font);
    current_y -= 15.0;

    // --- Block 3: Calculation ---
    current_layer.use_text("РОЗРАХУНОК", 12.0, Mm(20.0), Mm(current_y), &bold_font);
    current_y -= 8.0;
    
    let area_str = format!("{:.1} кв.м.", apt.area_sq_m);
    let tariff_str = format!("{:.2}", apt.tariff);
    let monthly_calc = apt.area_sq_m * apt.tariff;
    
    current_layer.use_text(format!("Площа ({}) x Тариф ({}) = Разом: {:.2}", area_str, tariff_str, monthly_calc), 11.0, Mm(20.0), Mm(current_y), &font);
    current_y -= 6.0;

    if apt.current_debt > 0.0 {
        current_layer.use_text(format!("Попередній борг: {:.2}", apt.current_debt), 11.0, Mm(20.0), Mm(current_y), &font);
        current_y -= 6.0;
    } else if apt.current_debt < 0.0 {
        current_layer.use_text(format!("Переплата: {:.2}", apt.current_debt.abs()), 11.0, Mm(20.0), Mm(current_y), &font);
        current_y -= 6.0;
    }

    let total_to_pay = monthly_calc + apt.current_debt;
    current_y -= 5.0;
    current_layer.use_text(format!("ДО СПЛАТИ: {:.2}", total_to_pay), 14.0, Mm(20.0), Mm(current_y), &bold_font);
    current_y -= 20.0;

    // --- Block 4: Payment Purpose ---
    current_layer.use_text("ПРИЗНАЧЕННЯ ПЛАТЕЖУ (скопіюйте)", 12.0, Mm(20.0), Mm(current_y), &bold_font);
    current_y -= 8.0;
    let purpose = format!("Внесок на утримання будинку, кв. {}, {}", apt.apartment_number, apt.owner_name);
    current_layer.use_text(purpose, 11.0, Mm(20.0), Mm(current_y), &font);

    // Save PDF using provided path
    doc.save(&mut BufWriter::new(File::create(save_path)?))?;

    Ok(save_path.to_string())
}
