"use client";

import Link from "next/link";
import { getSubject } from "@/lib/subjects";
import { basePathFor, splitTitle } from "@/lib/lessons";
import type { Role } from "@/lib/lessons";
import { useCurriculum } from "@/lib/useCurriculum";

interface GradeTopicsPageProps {
  slug: string;
  grade: number;
  role: Role;
}

export default function GradeTopicsPage({
  slug,
  grade,
  role,
}: GradeTopicsPageProps) {
  const subject = getSubject(slug);
  const basePath = basePathFor(role);
  const { view, error, loading } = useCurriculum(slug);

  if (!subject) return null;

  const gradeData = view?.grades.find((g) => g.grade === grade);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <Link
        href={`${basePath}/${slug}`}
        className="text-sm font-bold text-violet-600 hover:underline"
      >
        ← {subject.label}
      </Link>

      <div
        className={`rounded-3xl bg-linear-to-br p-6 text-white shadow-xl ${subject.gradient}`}
      >
        <div className="flex items-center gap-4">
          <div className="text-5xl">{subject.emoji}</div>
          <div>
            <h1 className="text-2xl font-extrabold">
              {subject.label} · {grade}. Sınıf
            </h1>
            <p className="text-sm font-semibold text-white/90">
              Bir konu seç, yapay zeka sana anlatsın ve soru sorsun!
            </p>
          </div>
        </div>
      </div>

      {/* Sınıflar arası geçiş */}
      {view && (
        <div className="flex flex-wrap gap-2">
          {view.grades.map((g) =>
            g.available ? (
              <Link
                key={g.grade}
                href={`${basePath}/${slug}/${g.grade}`}
                className={`rounded-full px-4 py-2 text-sm font-extrabold transition active:scale-95 ${
                  g.grade === grade
                    ? `bg-linear-to-br text-white shadow ${subject.gradient}`
                    : "bg-white text-violet-700 shadow-sm hover:shadow-md"
                }`}
              >
                {g.grade}. Sınıf
              </Link>
            ) : (
              <span
                key={g.grade}
                className="rounded-full bg-gray-100 px-4 py-2 text-sm font-extrabold text-gray-400"
              >
                🔒 {g.grade}. Sınıf
              </span>
            ),
          )}
        </div>
      )}

      {loading && (
        <p className="font-semibold text-violet-500">Konular yükleniyor...</p>
      )}

      {error && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
          {error}
        </p>
      )}

      {view && !gradeData && (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
          Bu sınıf bulunamadı.
        </p>
      )}

      {gradeData && !gradeData.available && (
        <div className="rounded-3xl border-2 border-dashed border-gray-300 bg-white p-8 text-center">
          <div className="text-5xl">🔒</div>
          <p className="mt-3 font-extrabold text-gray-600">
            {subject.label} dersi {grade}. sınıfta yok
          </p>
          <p className="mt-1 text-sm font-semibold text-gray-500">
            {gradeData.note ?? "Bu ders bu sınıfta okutulmuyor."}
          </p>
        </div>
      )}

      {gradeData && gradeData.available && (
        <div className="grid gap-3 sm:grid-cols-2">
          {gradeData.topics.map((topic, i) => {
            const { main, hint } = splitTitle(topic.title);
            return (
              <Link
                key={topic.id}
                href={`${basePath}/${slug}/${grade}/${topic.id}`}
                className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-md shadow-violet-100 transition hover:-translate-y-1 hover:shadow-xl active:scale-95"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-xl font-extrabold text-white ${subject.gradient}`}
                >
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-violet-900">{main}</p>
                  {hint && (
                    <p className="truncate text-xs font-semibold text-gray-500">
                      {hint}
                    </p>
                  )}
                </div>
                <span className="text-xl text-violet-400">›</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
