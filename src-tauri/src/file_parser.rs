use crate::models::Apartment;
use calamine::{open_workbook, Reader, Xlsx, Data};
use std::path::Path;

pub fn parse_file(path: &str) -> Result<Vec<Apartment>, Box<dyn std::error::Error>> {
    let extension = Path::new(path).extension().and_then(|s| s.to_str()).unwrap_or("");
    
    match extension.to_lowercase().as_str() {
        "csv" => parse_csv(path),
        "xlsx" => parse_xlsx(path),
        _ => Err("Unsupported file format. Please provide .csv or .xlsx".into())
    }
}

fn parse_csv(path: &str) -> Result<Vec<Apartment>, Box<dyn std::error::Error>> {
    let mut reader = csv::Reader::from_path(path)?;
    let mut apartments = Vec::new();

    // Assuming columns are in order: Apt#, Condominium, Name, Area, Tariff, Payment, Debt
    for result in reader.records() {
        let record = result?;
        
        let area: f64 = record.get(3).unwrap_or("0.0").parse().unwrap_or(0.0);
        let tariff: f64 = record.get(4).unwrap_or("0.0").parse().unwrap_or(0.0);
        // Sometimes Debt or payment comes with comma instead of dot, replace it first
        let current_debt: f64 = record.get(6).unwrap_or("0.0").replace(",", ".").parse().unwrap_or(0.0);

        let apt = Apartment {
            apartment_number: record.get(0).unwrap_or("").to_string(),
            condominium: record.get(1).unwrap_or("").to_string(),
            owner_name: record.get(2).unwrap_or("").to_string(),
            area_sq_m: area,
            tariff,
            monthly_payment: area * tariff, // Example calculated via area * tariff
            current_debt,
        };
        apartments.push(apt);
    }
    
    Ok(apartments)
}

fn parse_xlsx(path: &str) -> Result<Vec<Apartment>, Box<dyn std::error::Error>> {
    let mut workbook: Xlsx<_> = open_workbook(path)?;
    let mut apartments = Vec::new();

    let sheet_names = workbook.sheet_names().to_owned();
    if let Some(first_sheet_name) = sheet_names.first() {
        if let Some(Ok(r)) = workbook.worksheet_range(first_sheet_name) {
            for (i, row) in r.rows().enumerate() {
                if i == 0 { continue; } // Skip header
                
                let area = get_float(&row[3]);
                let tariff = get_float(&row[4]);
                let debt = get_float(&row[6]);

                let apt = Apartment {
                    apartment_number: get_string(&row[0]),
                    condominium: get_string(&row[1]),
                    owner_name: get_string(&row[2]),
                    area_sq_m: area,
                    tariff,
                    monthly_payment: area * tariff,
                    current_debt: debt,
                };
                apartments.push(apt);
            }
        }
    }
    
    Ok(apartments)
}

fn get_string(data: &Data) -> String {
    match data {
        Data::String(s) => s.clone(),
        Data::Int(i) => i.to_string(),
        Data::Float(f) => f.to_string(),
        _ => String::new(),
    }
}

fn get_float(data: &Data) -> f64 {
    match data {
        Data::Float(f) => *f,
        Data::Int(i) => *i as f64,
        Data::String(s) => s.replace(",", ".").parse().unwrap_or(0.0),
        _ => 0.0,
    }
}
