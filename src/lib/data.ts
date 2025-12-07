
import type { City } from '@/types';

export const cities: City[] = [
  { name: 'Ramallah', governorate: 'Ramallah and al-Bireh', lat: 31.903, lng: 35.203 },
  { name: 'Nablus', governorate: 'Nablus', lat: 32.221, lng: 35.257 },
  { name: 'Hebron', governorate: 'Hebron', lat: 31.533, lng: 35.095 },
  { name: 'Gaza', governorate: 'Gaza', lat: 31.500, lng: 34.467 },
  { name: 'Jenin', governorate: 'Jenin', lat: 32.457, lng: 35.298 },
  { name: 'Bethlehem', governorate: 'Bethlehem', lat: 31.705, lng: 35.202 },
  { name: 'Jericho', governorate: 'Jericho', lat: 31.857, lng: 35.461 },
  { name: 'Tulkarm', governorate: 'Tulkarm', lat: 32.309, lng: 35.028 },
  { name: 'Qalqilya', governorate: 'Qalqilya', lat: 32.193, lng: 34.978 },
  { name: 'Salfit', governorate: 'Salfit', lat: 32.083, lng: 35.183 },
  { name: 'Tubas', governorate: 'Tubas', lat: 32.321, lng: 35.371 },
  { name: 'Jerusalem', governorate: 'Jerusalem', lat: 31.768, lng: 35.213 },
];

export { propertyCategories, propertyTypes, rentalPeriods, finishingStatuses, chaletRentalTypes, hotelRentalTypes } from '@/types';

export const FORBIDDEN_PATTERNS: RegExp[] = [
  // Phone numbers (Palestinian + Israeli prefixes)
  /(?:\+97[02]|0)?(5[0-9]|2|4|8|9|50|52|53|54|55|56|58|59)\s?-?[0-9]{3}\s?-?[0-9]{4}/gi,
  // Social media and communication platforms
  /facebook|فيس\s*بوك|fb|whatsapp|واتس\s*اب|telegram|تلغرام|instagram|انستغرام/gi,
  // Profanity (examples)
  /kill|murder|terrorist|attack|bomb|gun|weapon|fuck|dick|ass/gi,
  /قتل|إرهابي|سلاح|قنبلة|اغتيال|كس|زب|طيز|كس\s*امك|كس\s*اختك/gi,
  // Add other profanities or sensitive words as needed
];
