import { generateText } from "./ai";
import { lessonPrompt } from "./prompts";

export interface LessonQuestion {
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonContent {
  summary: string[]; // kısa konu anlatımı paragrafları
  keyPoints: string[]; // hatırlanacaklar
  questions: LessonQuestion[];
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function generateLesson(
  subjectLabel: string,
  grade: number,
  topic: string
): Promise<LessonContent> {
  const raw = await generateText(lessonPrompt(subjectLabel, grade, topic), "lesson");

  // Model bazen JSON'u ``` ile sarar ya da önüne/ardına açıklama ekler
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("AI çıktısı okunamadı, tekrar dene");
  }

  let parsed: any;
  try {
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    throw new Error("AI çıktısı okunamadı, tekrar dene");
  }

  const summary: string[] = Array.isArray(parsed?.summary)
    ? parsed.summary.filter(isNonEmptyString)
    : [];
  const keyPoints: string[] = Array.isArray(parsed?.keyPoints)
    ? parsed.keyPoints.filter(isNonEmptyString)
    : [];

  const questions: LessonQuestion[] = (Array.isArray(parsed?.questions) ? parsed.questions : [])
    .map((q: any) => ({
      text: q?.text,
      // model bazen sayıları tırnaksız yazar (5 gibi), metne çeviriyoruz
      options: Array.isArray(q?.options) ? q.options.map((o: unknown) => String(o)) : [],
      correctIndex: q?.correctIndex,
      explanation: isNonEmptyString(q?.explanation) ? q.explanation : "",
    }))
    .filter(
      (q: LessonQuestion) =>
        isNonEmptyString(q.text) &&
        q.options.length === 4 &&
        Number.isInteger(q.correctIndex) &&
        q.correctIndex >= 0 &&
        q.correctIndex < 4
    );

  if (summary.length === 0 || questions.length < 3) {
    throw new Error("AI geçerli ders içeriği üretemedi, tekrar dene");
  }

  return { summary, keyPoints, questions };
}