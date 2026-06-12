/**
 * Text Cleaning Module
 */

export function removeHeaders(text: string): string {
  // Removes common header patterns (like "Vol. 12", "Journal of...", "arXiv:...", etc.)
  return text.replace(/^[^\n]{1,80}(?:journal of|proceedings|society|conference|vol\.|no\.|arXiv:|page \d+|pp\.|issue)[^\n]*\n/gim, "");
}

export function removeFooters(text: string): string {
  // Footers, copyright notes, often small text lines at bottom of pages
  return text.replace(/\n[^\n]{1,80}(?:all rights reserved|copyright|\d{4} IEEE|published by|doi:)[^\n]*$/gim, "");
}

export function removePageNumbers(text: string): string {
  // e.g., "12", "Page 12 of 45", "1234", etc. on sole lines
  return text
    .replace(/^\s*\d+\s*$/gm, "")
    .replace(/^\s*page\s+\d+\s*(?:of\s*\d+)?\s*$/gim, "");
}

export function removeExtraSpaces(text: string): string {
  // Multiple spaces -> single space, empty newlines restricted to max 2
  return text
    .replace(/[ \t]+/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

export function cleanText(text: string): string {
  if (!text) return "";
  let cleaned = text;
  cleaned = removeHeaders(cleaned);
  cleaned = removeFooters(cleaned);
  cleaned = removePageNumbers(cleaned);
  cleaned = removeExtraSpaces(cleaned);
  return cleaned.trim();
}
