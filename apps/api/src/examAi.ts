import { generateText } from "./ai";
import { examPrompt } from "./prompts";

export const EXAM_CATEGORIES: Record<string, string> = {
  PATTERN: "Örüntü",
  ANALOGY: "Analoji",
  MATRIX: "Matris",
  CODE: "Şifre Çözme",
  NUMBER: "Sayı Dizisi",
  LOGIC: "Mantık",
  ODD: "Farklı Olanı Bulma",
  ATTENTION: "Dikkat ve Sayma",
};

function hasCategory(key: string): boolean {
  return Object.prototype.hasOwnProperty.call(EXAM_CATEGORIES, key);
}

export function categoryLabel(key: string): string {
  return hasCategory(key) ? EXAM_CATEGORIES[key] : key;
}

export interface ExamQuestion {
  text: string;
  visual: string; // emoji ile kurulmuş görsel bulmaca
  options: string[];
  correctIndex: number;
  explanation: string;
  category: string;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

// Yapay zeka doğru cevabı çoğu zaman aynı şıkka koyar, şıkları karıştırıyoruz
function shuffleOptions(q: ExamQuestion): ExamQuestion {
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    ...q,
    options: order.map((i) => q.options[i]),
    correctIndex: order.indexOf(q.correctIndex),
  };
}

export async function generateExamQuestions(
  grade: number,
  count: number
): Promise<ExamQuestion[]> {
  // Bazı soruların elenme ihtimaline karşı 2 fazla ister
  const raw = await generateText(examPrompt(grade, count + 2), "exam");

  const cleaned = raw.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end <= start) {
    throw new Error("AI çıktısı okunamadı, tekrar dene");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    throw new Error("AI çıktısı okunamadı, tekrar dene");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("AI çıktısı okunamadı, tekrar dene");
  }

  const seen = new Set<string>();
  const valid: ExamQuestion[] = [];

  for (const item of parsed as any[]) {
    if (!item || !isNonEmptyString(item.text)) continue;

    // model bazen sayıları tırnaksız yazar (5 gibi), metne çeviriyoruz
    const options: string[] = Array.isArray(item.options)
      ? item.options.map((o: unknown) => String(o).trim())
      : [];
    if (options.length !== 4 || options.some((o) => o.length === 0)) continue;
    if (new Set(options).size !== 4) continue; // aynı şık iki kez yazılmış

    if (!Number.isInteger(item.correctIndex)) continue;
    if (item.correctIndex < 0 || item.correctIndex > 3) continue;

    // model bazen satır atlamayı "\\n" yazısı olarak bırakır
    const visual =
      typeof item.visual === "string" ? item.visual.replace(/\\n/g, "\n").trim() : "";

    const key = `${item.text.trim()}|${visual}`;
    if (seen.has(key)) continue; // aynı soru iki kez gelmiş
    seen.add(key);

    valid.push(
      shuffleOptions({
        text: item.text.trim(),
        visual,
        options,
        correctIndex: item.correctIndex,
        explanation: isNonEmptyString(item.explanation) ? item.explanation.trim() : "",
        category:
          typeof item.category === "string" && hasCategory(item.category)
            ? item.category
            : "LOGIC",
      })
    );
  }

  if (valid.length < count) {
    throw new Error("AI yeterli sayıda geçerli soru üretemedi, tekrar dene");
  }

  return valid.slice(0, count);
}