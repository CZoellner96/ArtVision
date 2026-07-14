/**
 * Zensiert personenbezogene Daten (PII) aus einem Text, 
 * bevor dieser an das KI-Modell gesendet wird.
 */
export function sanitizeMessage(input: string): string {
  if (!input) return "";

  let sanitized = input;

  // 1. E-Mail-Adressen erkennen und zensieren
  // Sucht nach typischen Mustern wie "name@domain.de"
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  sanitized = sanitized.replace(emailRegex, "[E-MAIL ENTFERNT]");

  // 2. Telefonnummern erkennen und zensieren
  // Sucht nach Nummern, die mit +, 00 oder 0 anfangen und min. 7-15 Ziffern lang sind (inkl. Leerzeichen/Bindestriche)
  const phoneRegex = /\b(?:\+\d{1,3}|00\d{1,3}|0)\s?(?:[0-9][\s-]?){7,14}\b/g;
  sanitized = sanitized.replace(phoneRegex, "[TELEFONNUMMER ENTFERNT]");

  // 3. (Optional) IBAN / Kontodaten
  const ibanRegex = /\b[a-zA-Z]{2}[0-9]{2}(?:[\s-]?[0-9]{4}){3,5}\b/g;
  sanitized = sanitized.replace(ibanRegex, "[IBAN ENTFERNT]");

  return sanitized;
}