export interface Apartment {
  apartmentNumber: string;
  condominium: string;
  ownerName: string;
  areaSqM: number;
  tariff: number;
  monthlyPayment: number;
  currentDebt: number;
}

export interface BuildingRef {
  id: string;
  name: string;
  path: string;
}

export interface Settings {
  condominiumName: string;
  iban: string;
  edrpou: string;
}
