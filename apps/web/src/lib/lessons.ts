import { API_URL } from "@/lib/api";

export type Role = "teacher" | "student";

export interface TopicView {
  id: string;
  title: string;
}

export interface GradeView {
  grade: number;
  available: boolean;
  note: string | null;
  topics: TopicView[];
}

export interface SubjectView {
  slug: string;
  label: string;
  grades: GradeView[];
}

export interface LessonQuestion {
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonContent {
  summary: string[];
  keyPoints: string[];
  questions: LessonQuestion[];
}

// Token yok ya da süresi dolmuş: kullanıcı giriş sayfasına gönderilir
export class AuthError extends Error {}

export function basePathFor(role: Role): string {
  return role === "teacher" ? "/dashboard/subjects" : "/student/subjects";
}

// "Selamlaşma (Hello! / Goodbye!)" -> { main: "Selamlaşma", hint: "Hello! / Goodbye!" }
export function splitTitle(title: string): { main: string; hint: string | null } {
  const match = title.match(/^(.*?)\s*\((.*)\)\s*$/);
  if (match && match[1]) return { main: match[1], hint: match[2] };
  return { main: title, hint: null };
}

export function describeError(e: unknown): string {
  if (e instanceof TypeError) {
    return "Sunucuya ulaşılamadı. Backend çalışıyor mu kontrol et.";
  }
  return e instanceof Error ? e.message : "Bir hata oluştu";
}

function getToken(): string {
  const token = localStorage.getItem("token");
  if (!token) throw new AuthError("Giriş gerekli");
  return token;
}

// Bir dersin sınıf ve konu listesi
export async function fetchCurriculum(slug: string): Promise<SubjectView> {
  const res = await fetch(`${API_URL}/api/lessons/${slug}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (res.status === 401) throw new AuthError("Oturum süresi doldu");

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Ders bilgisi alınamadı");
  return data as SubjectView;
}

// Bir konunun anlatımı ve soruları (ilk seferde AI üretir, sonra kayıtlı halini getirir)
export async function requestLesson(params: {
  slug: string;
  grade: number;
  topicId: string;
  force?: boolean;
  signal?: AbortSignal;
}): Promise<{ lesson: LessonContent; topic: string; cached: boolean }> {
  const res = await fetch(`${API_URL}/api/lessons/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      subject: params.slug,
      grade: params.grade,
      topicId: params.topicId,
      force: params.force === true,
    }),
    signal: params.signal,
  });
  if (res.status === 401) throw new AuthError("Oturum süresi doldu");

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Ders hazırlanamadı");
  return data;
}