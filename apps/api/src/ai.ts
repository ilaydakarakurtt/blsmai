import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isOverloaded(e: unknown): boolean {
  const msg = String((e as { message?: string })?.message ?? e);
  return msg.includes("UNAVAILABLE") || msg.includes("503");
}

// Google "yoğunluk" (503) dediğinde 2 sn, sonra 4 sn bekleyip yeniden dener
async function generateWithRetry(prompt: string): Promise<string> {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
      });
      return response.text ?? "";
    } catch (e) {
      if (!isOverloaded(e) || attempt === maxAttempts) throw e;
      await sleep(attempt * 2000);
    }
  }
  return "";
}

export interface GeneratedQuestion {
  text: string;
  visual?: string; // mantık/matematik/dikkat için sürekli görünen emoji bulmaca
  memorize?: string; // hafıza için: kısa süre gösterilip gizlenen içerik
  memorizeSeconds?: number;
  options: string[];
  correctIndex: number;
}

async function askForQuestions(prompt: string): Promise<GeneratedQuestion[]> {
  const rawText = await generateWithRetry(prompt);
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

const categoryPrompts: Record<string, string> = {
  LOGIC:
    "mantıksal çıkarım ve problem çözme becerisini ölçen (örneğin sayı/şekil dizileri, mantık bulmacaları)",
  MATH: "temel matematik işlem ve problem çözme becerisini ölçen",
  ATTENTION:
    "dikkat ve odaklanma becerisini ölçen (örneğin farkı bulma, hızlı gözlem, detaylara dikkat)",
};

async function generateMemoryQuestions(count: number): Promise<GeneratedQuestion[]> {
  const prompt = `7-12 yaş arası çocukların KISA SÜRELİ GÖRSEL HAFIZASINI ölçen ${count} adet çoktan seçmeli soru üret, Türkçe olarak.

Çalışma mantığı: Çocuğa önce "memorize" alanındaki içerik birkaç saniye gösterilir, sonra içerik EKRANDAN KAYBOLUR ve ancak ondan sonra "text" sorusu ile seçenekler görünür. Yani çocuk soruyu cevaplarken "memorize" içeriğini göremez, aklında tutmuş olması gerekir.

Soru tipleri (aralarında çeşitlilik olsun):
- Sayı dizisi: "7  2  9  4" ➜ "Az önce gördüğün sayılardan 3. sıradaki hangisiydi?"
- Emoji dizisi: "🍎 🚗 ⭐ 🐱 🌸" ➜ "⭐'ten hemen sonra hangisi geliyordu?"
- Eksik/fazla olan: "🔴 🔵 🟢 🟡" ➜ "Az önce gösterilenler arasında hangisi YOKTU?" (seçeneklerden biri gösterilmeyen bir emoji olsun)
- Konum: "⬜ ⬜ ⭐ ⬜ ⬜" ➜ "Yıldız kaçıncı kutudaydı?"
- Renk/şekil sırası: "🔺 🔵 🟩" ➜ "Ortadaki şekil hangisiydi?"

ZORUNLU KURALLAR:
- "memorize" alanı 4 ile 6 öğe içersin; ilk sorular daha kolay (4 öğe), sonraki sorular daha zor (5-6 öğe) olsun
- Öğeler arası boşluk bırak (örn. "7  2  9  4")
- Sıra ya da komşuluk soruluyorsa "memorize" içindeki öğeler birbirinden FARKLI olsun, aksi halde cevap belirsiz olur
- "text" alanı ASLA doğru cevabı ele vermesin ve "görseldeki", "yukarıdaki" gibi ifadeler kullanmasın (içerik artık gizli); bunun yerine "Az önce gördüğün..." gibi ifadeler kullan
- "memorizeSeconds" 3 ile 5 arasında bir tam sayı olsun
- Her sorunun tam olarak 4 seçeneği olsun ve sadece biri doğru olsun
- Cevabı vermeden önce her sorunun doğru cevabını "memorize" içeriğiyle karşılaştırıp kontrol et
- SADECE aşağıdaki JSON formatında, başka hiçbir açıklama olmadan cevap ver:

[
  {
    "text": "Az önce gördüğün sayılardan 3. sıradaki hangisiydi?",
    "memorize": "7  2  9  4",
    "memorizeSeconds": 3,
    "options": ["9", "2", "4", "7"],
    "correctIndex": 0
  }
]`;

  const questions = await askForQuestions(prompt);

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

  const description = categoryPrompts[category] ?? categoryPrompts.LOGIC;

  const prompt = `${description} ${count} adet çoktan seçmeli soru üret, Türkçe olarak.

ZORUNLU KURALLAR:
- Her sorunun tam olarak 4 seçeneği olsun
- Sadece bir doğru cevap olsun
- Sorular kısa, net ve eğlenceli olsun (bir egzersiz/oyun havasında)
- Zorluk seviyesi orta düzeyde olsun
- HER SORUDA "visual" alanı ZORUNLU ve DOLU olmalı, asla boş bırakma. "visual" alanı, soruyu çözmek için gereken TÜM bilgiyi (örüntü, eşleştirme, sayılar, semboller) içermeli.
- Eğer "text" alanında "görseldeki", "yukarıdaki", "örüntüye göre", "eşleştirmelere göre" gibi bir ifade kullanıyorsan, o örüntünün/eşleştirmenin TAMAMI mutlaka "visual" alanında eksiksiz yazılı olmalı. Öğrenci SADECE "visual" alanına bakarak soruyu çözebilmeli.
- "visual" alanında satır atlamak için \\n kullan

Örnekler:
- Mantık/dizi sorusu: "visual": "🚗🟢 ➜ 68\\n🚗🔵 ➜ 87\\n🚗🔴 ➜ ?"
- Matematik: "visual": "🍇 = 5\\n🍏 = 8\\n🍇 + 🍏 = ?"
- Dikkat: "visual": "🔵🔵🔵🔴🔵🔵"

SADECE aşağıdaki JSON formatında, başka hiçbir açıklama/metin olmadan cevap ver:

[
  {
    "text": "Soru metni?",
    "visual": "🚗🟢 ➜ 68\\n🚗🔵 ➜ 87\\n🚗🔴 ➜ ?",
    "options": ["Seçenek A", "Seçenek B", "Seçenek C", "Seçenek D"],
    "correctIndex": 0
  }
]`;

  return askForQuestions(prompt);
}

export async function generateQuestions(
  topic: string,
  count: number
): Promise<GeneratedQuestion[]> {
  const prompt = `"${topic}" konusu hakkında, Türkçe olarak ${count} adet çoktan seçmeli quiz sorusu üret.

Kurallar:
- Her sorunun tam olarak 4 seçeneği olsun
- Sadece bir doğru cevap olsun
- Sorular net, kısa ve anlaşılır olsun
- SADECE aşağıdaki JSON formatında, başka hiçbir açıklama/metin olmadan cevap ver:

[
  {
    "text": "Soru metni?",
    "options": ["Seçenek A", "Seçenek B", "Seçenek C", "Seçenek D"],
    "correctIndex": 0
  }
]

correctIndex, doğru cevabın options dizisindeki index'i olsun (0'dan başlar).`;

  return askForQuestions(prompt);
}