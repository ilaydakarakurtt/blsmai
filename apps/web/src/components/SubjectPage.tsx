"use client";

import Link from "next/link";
import { SUBJECTS, getSubject } from "@/lib/subjects";
import { basePathFor } from "@/lib/lessons";
import type { Role } from "@/lib/lessons";
import { useCurriculum } from "@/lib/useCurriculum";

interface SubjectPageProps {
  slug: string;
  role: Role;
}

export default function SubjectPage({ slug, role }: SubjectPageProps) {
  const subject = getSubject(slug);
  const basePath = basePathFor(role);
  const { view, error, loading } = useCurriculum(slug);

  if (!subject) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      {/* Diğer derslere hızlı geçiş */}
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((s) => (
          <Link
            key={s.slug}
            href={`${basePath}/${s.slug}`}
            className={`rounded-full px-4 py-2 text-sm font-extrabold transition active:scale-95 ${
              s.slug === slug
                ? `bg-linear-to-br text-white shadow ${s.gradient}`
                : "bg-white text-violet-700 shadow-sm hover:shadow-md"
            }`}
          >
            {s.emoji} {s.label}
          </Link>
        ))}
      </div>

      <div
        className={`rounded-3xl bg-linear-to-br p-8 text-white shadow-xl ${subject.gradient}`}
      >
        <div className="text-6xl">{subject.emoji}</div>
        <h1 className="mt-3 text-3xl font-extrabold">{subject.label}</h1>
        <p className="mt-1 font-semibold text-white/90">
          {subject.description}
        </p>
      </div>

      <div>
        <h2 className="mb-3 text-xl font-extrabold text-violet-800">
          Sınıfını seç 👇
        </h2>

        {loading && (
          <p className="font-semibold text-violet-500">
            Sınıflar yükleniyor...
          </p>
        )}

        {error && (
          <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
            {error}
          </p>
        )}

        {view && (
          <div className="grid gap-4 sm:grid-cols-3">
            {view.grades.map((g) =>
              g.available ? (
                <Link
                  key={g.grade}
                  href={`${basePath}/${slug}/${g.grade}`}
                  className="rounded-3xl bg-white p-6 text-center shadow-lg shadow-violet-100 transition hover:-translate-y-1 hover:shadow-2xl active:scale-95"
                >
                  <div
                    className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-br text-4xl font-extrabold text-white shadow-md ${subject.gradient}`}
                  >
                    {g.grade}
                  </div>
                  <p className="mt-3 text-xl font-extrabold text-violet-900">
                    {g.grade}. Sınıf
                  </p>
                  <p className="text-sm font-semibold text-gray-500">
                    {g.topics.length} konu
                  </p>
                </Link>
              ) : (
                <div
                  key={g.grade}
                  className="rounded-3xl bg-gray-50 p-6 text-center opacity-80 ring-1 ring-gray-200"
                >
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gray-200 text-4xl">
                    🔒
                  </div>
                  <p className="mt-3 text-xl font-extrabold text-gray-500">
                    {g.grade}. Sınıf
                  </p>
                  <p className="mt-1 text-xs font-semibold text-gray-500">
                    {g.note ?? "Bu ders bu sınıfta okutulmuyor."}
                  </p>
                </div>
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
