import { API_URL } from "@/lib/api";
import { AuthError } from "@/lib/lessons";
import type { Role } from "@/lib/lessons";

export function examsBasePath(role: Role): string {
  return role === "teacher" ? "/dashboard/exams" : "/student/exams";
}

export const GRADE_AGE: Record<number, string> = {
  1: "6-7 yaş",
  2: "7-8 yaş",
  3: "8-9 yaş",
};

export interface ExamGradeSummary {
  grade: number;
  attemptCount: number;
  bestPercent: number | null;
  lastPercent: number | null;
}

export interface ExamHistoryItem {
  id: string;
  grade: number;
  percent: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  timedOut: boolean;
  finishedAt: string;
}

export interface ExamOverview {
  questionCount: number;
  durationMinutes: number;
  grades: ExamGradeSummary[];
  running: {
    attemptId: string;
    grade: number;
    startedAt: string;
    timeLimitSec: number;
  } | null;
  history: ExamHistoryItem[];
}

export interface ExamQuestionPublic {
  text: string;
  visual: string;
  options: string[];
  category: string;
  categoryLabel: string;
}

export type AttemptResponse =
  | { finished: true; id: string }
  | {
      finished: false;
      id: string;
      grade: number;
      timeLimitSec: number;
      startedAt: string;
      serverNow: string;
      isRepeat: boolean;
      questions: ExamQuestionPublic[];
    };

export interface ReportQuestion {
  index: number;
  text: string;
  visual: string;
  options: string[];
  category: string;
  categoryLabel: string;
  selected: number | null;
  correctIndex: number;
  explanation: string;
  isCorrect: boolean;
}

export interface ReportCategory {
  key: string;
  label: string;
  total: number;
  correct: number;
}

export interface ExamReportData {
  attemptId: string;
  grade: number;
  questionCount: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  percent: number;
  timeLimitSec: number;
  usedSec: number;
  timedOut: boolean;
  startedAt: string;
  finishedAt: string;
  categories: ReportCategory[];
  questions: ReportQuestion[];
}

// 754 -> "12:34"
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

// 754 -> "12 dk 34 sn"
export function formatSpent(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m} dk ${r} sn` : `${r} sn`;
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    signal?: AbortSignal;
    fallbackError: string;
  }
): Promise<T> {
  const token = localStorage.getItem("token");
  if (!token) throw new AuthError("Giriş gerekli");

  const res = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });
  if (res.status === 401) throw new AuthError("Oturum süresi doldu");

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || options.fallbackError);
  return data as T;
}

export function fetchOverview(): Promise<ExamOverview> {
  return request<ExamOverview>("/api/exams/overview", {
    fallbackError: "Sınav bilgileri alınamadı",
  });
}

export function startExam(
  grade: number,
  signal?: AbortSignal
): Promise<{ attemptId: string; resumed: boolean }> {
  return request("/api/exams/start", {
    method: "POST",
    body: { grade },
    signal,
    fallbackError: "Sınav başlatılamadı",
  });
}

export function fetchAttempt(attemptId: string): Promise<AttemptResponse> {
  return request<AttemptResponse>(`/api/exams/attempts/${attemptId}`, {
    fallbackError: "Sınav yüklenemedi",
  });
}

export function submitExam(
  attemptId: string,
  answers: (number | null)[]
): Promise<ExamReportData> {
  return request<ExamReportData>(`/api/exams/attempts/${attemptId}/submit`, {
    method: "POST",
    body: { answers },
    fallbackError: "Sınav gönderilemedi",
  });
}

export function fetchReport(attemptId: string): Promise<ExamReportData> {
  return request<ExamReportData>(`/api/exams/attempts/${attemptId}/report`, {
    fallbackError: "Rapor alınamadı",
  });
}