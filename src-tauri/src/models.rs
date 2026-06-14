use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")] // Maps snake_case struct fields to camelCase in TS/React
pub struct Apartment {
    pub apartment_number: String,
    pub condominium: String,
    pub owner_name: String,
    pub area_sq_m: f64,
    pub tariff: f64,
    pub monthly_payment: f64,
    pub current_debt: f64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub condominium_name: String,
    pub iban: String,
    pub edrpou: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct BuildingRef {
    pub id: String,
    pub name: String,
    pub path: String,
}
