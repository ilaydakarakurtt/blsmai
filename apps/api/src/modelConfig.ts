// Hangi görevde hangi Gemini modellerinin, hangi sırayla deneneceğini belirler.
// Model adlarını değiştirmek için kodu değil, apps/api/.env dosyasını düzenle.

export type AiTask = "quiz" | "exercise_memory" | "exercise_general";

// .env'de hiçbir şey yazmıyorsa kullanılacak liste (en tercih edilenden başlar)
const DEFAULT_MODELS = [
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
];

// Göreve özel liste için .env anahtarları
const TASK_ENV_KEYS: Record<AiTask, string> = {
  quiz: "GEMINI_MODELS_QUIZ",
  exercise_memory: "GEMINI_MODELS_MEMORY",
  exercise_general: "GEMINI_MODELS_EXERCISE",
};

function parseList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
}

function numberFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

// Öncelik sırası:
// 1) göreve özel liste (örn. GEMINI_MODELS_MEMORY)
// 2) genel liste (GEMINI_MODELS)
// 3) yukarıdaki varsayılan liste
export function getModelsForTask(task: AiTask): string[] {
  const forTask = parseList(process.env[TASK_ENV_KEYS[task]]);
  if (forTask.length > 0) return Array.from(new Set(forTask));

  const general = parseList(process.env.GEMINI_MODELS);
  if (general.length > 0) return Array.from(new Set(general));

  return DEFAULT_MODELS;
}

// Zaman sınırları (milisaniye). İstersen .env'den değiştirilebilir.
export function getAiLimits() {
  return {
    perModelTimeoutMs: numberFromEnv("GEMINI_TIMEOUT_MS", 15000),
    totalBudgetMs: numberFromEnv("GEMINI_TOTAL_BUDGET_MS", 45000),
  };
}