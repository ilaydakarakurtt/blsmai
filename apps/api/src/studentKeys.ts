import { randomInt } from "crypto";

// Karışabilecek harfler (I, L, O) ve 0/1 rakamları anahtarda kullanılmaz
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const KEY_LENGTH = 8;

export function generateKey(): string {
  let key = "";
  for (let i = 0; i < KEY_LENGTH; i++) {
    key += ALPHABET[randomInt(ALPHABET.length)];
  }
  return key;
}

// Öğrenci "abcd efgh" ya da "ABCD-EFGH" yazsa da aynı anahtar sayılır
export function normalizeKey(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// Ekranda gösterim: ABCD-EFGH
export function formatKey(key: string): string {
  return `${key.slice(0, 4)}-${key.slice(4)}`;
}

// Ad karşılaştırması: büyük/küçük harf, fazla boşluk ve Türkçe karakter farkını yok sayar
export function normalizeName(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
}