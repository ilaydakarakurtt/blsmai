import { GoogleGenAI } from "@google/genai";
import { getAiLimits, getModelsForTask } from "./modelConfig";
import type { AiTask } from "./modelConfig";
import { exercisePrompt, memoryPrompt, quizPrompt } from "./prompts";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export interface GeneratedQuestion {
  text: string;
  visual?: string; // mantık/matematik/dikkat için sürekli görünen emoji bulmaca
  memorize?: string; // hafıza için: kısa süre gösterilip gizlenen içerik
  memorizeSeconds?: number;
  options: string[];
  correctIndex: number;
}

function errorText(e: unknown): string {
  return String((e as { message?: string })?.message ?? e);
}

type ErrorKind = "overloaded" | "quota" | "model" | "other";

function errorKind(e: unknown): ErrorKind {
  const msg = errorText(e);
  if (msg.includes("UNAVAILABLE") || msg.includes('"code":503')) return "overloaded";
  if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes('"code":429')) return "quota";
  if (msg.includes("NOT_FOUND") || msg.includes('"code":404')) return "model";
  return "other";
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("UNAVAILABLE: model zamanında yanıt vermedi")),
      ms
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

// Görev için ayarlanmış modelleri sırayla dener.
// Model yoğun / kotası dolu / bulunamıyorsa sıradakine geçer.
export async function generateText(prompt: string, task: AiTask): Promise<string> {
  const models = getModelsForTask(task);
  const { perModelTimeoutMs, totalBudgetMs } = getAiLimits(task);

  const overallStart = Date.now();
  let lastError: unknown = new Error("UNAVAILABLE: hiçbir model denenemedi");

  for (const model of models) {
    if (Date.now() - overallStart > totalBudgetMs) break;

    const started = Date.now();
    try {
      console.log(`[Gemini] istek başladı (görev: ${task}, model: ${model})`);
      const response = await withTimeout(
        ai.models.generateContent({ model, contents: prompt }),
        perModelTimeoutMs
      );
      console.log(`[Gemini] cevap geldi (${Date.now() - started} ms, model: ${model})`);
      return response.text ?? "";
    } catch (e) {
      lastError = e;
      const kind = errorKind(e);
      console.log(
        `[Gemini] hata (${kind}, ${Date.now() - started} ms, model: ${model}):`,
        errorText(e).slice(0, 160)
      );
      // API key hatası vb.: diğer modeller de aynı sonucu verir, boşuna denemeyelim
      if (kind === "other") throw e;
    }
  }

  throw lastError;
}

async function askForQuestions(prompt: string, task: AiTask): Promise<GeneratedQuestion[]> {
  const rawText = await generateText(prompt, task);
  const cleaned = rawText.replace(/```json|```/g, "").trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("AI çıktısı okunamadı, tekrar dene");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("AI çıktısı okunamadı, tekrar dene");
  }

  const valid = (parsed as GeneratedQuestion[]).filter(
    (q) =>
      q &&
      typeof q.text === "string" &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      Number.isInteger(q.correctIndex) &&
      q.correctIndex >= 0 &&
      q.correctIndex < 4
  );

  if (valid.length === 0) {
    throw new Error("AI geçerli soru üretemedi, tekrar dene");
  }

  return valid;
}

async function generateMemoryQuestions(count: number): Promise<GeneratedQuestion[]> {
  const questions = await askForQuestions(memoryPrompt(count), "exercise_memory");

  const withMemorize = questions
    .filter((q) => typeof q.memorize === "string" && q.memorize.trim().length > 0)
    .map((q) => ({
      ...q,
      memorizeSeconds: Math.min(8, Math.max(3, Math.round(q.memorizeSeconds ?? 4))),
    }));

  if (withMemorize.length === 0) {
    throw new Error("AI geçerli hafıza sorusu üretemedi, tekrar dene");
  }

  return withMemorize;
}

export async function generateExerciseQuestions(
  category: string,
  count: number
): Promise<GeneratedQuestion[]> {
  if (category === "MEMORY") {
    return generateMemoryQuestions(count);
  }
  return askForQuestions(exercisePrompt(category, count), "exercise_general");
}

export async function generateQuestions(
  topic: string,
  count: number
): Promise<GeneratedQuestion[]> {
  return askForQuestions(quizPrompt(topic, count), "quiz");
}