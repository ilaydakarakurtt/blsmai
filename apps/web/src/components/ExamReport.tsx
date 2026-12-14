"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthError, describeError } from "@/lib/lessons";
import type { Role } from "@/lib/lessons";
import { examsBasePath, fetchReport, formatSpent } from "@/lib/exams";
import type { ExamReportData, ReportCategory } from "@/lib/exams";

const LETTERS = ["A", "B", "C", "D"];

type Filter = "all" | "wrong" | "blank";

function levelFor(percent: number) {
  if (percent >= 90) {
    return {
      emoji: "🏆",
      title: "Muhteşem!",
      text: "Neredeyse hepsini doğru yaptın. Böyle devam!",
      gradient: "from-amber-400 to-orange-500",
      stars: 3,
    };
  }
  if (percent >= 70) {
    return {
      emoji: "🎉",
      title: "Harika!",
      text: "Çok iyi bir deneme çıkardın.",
      gradient: "from-emerald-400 to-teal-500",
      stars: 2,
    };
  }
  if (percent >= 40) {
    return {
      emoji: "💪",
      title: "İyi gidiyorsun!",
      text: "Yanlışlarına bakıp kuralları bulursan daha da iyi olacak.",
      gradient: "from-sky-400 to-blue-500",
      stars: 1,
    };
  }
  return {
    emoji: "🌱",
    title: "Gelişmeye devam!",
    text: "Her deneme seni güçlendirir. Açıklamalara bakıp tekrar dene.",
    gradient: "from-violet-400 to-purple-500",
    stars: 0,
  };
}

function ratio(c: ReportCategory): number {
  return c.total > 0 ? c.correct / c.total : 0;
}

export default function ExamReport({
  attemptId,
  role,
}: {
  attemptId: string;
  role: Role;
}) {
  const router = useRouter();
  const base = examsBasePath(role);

  const [report, setReport] = useState<ExamReportData | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    let cancelled = false;

    fetchReport(attemptId)
      .then((data) => {
        if (!cancelled) setReport(data);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof AuthError) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }
        setError(describeError(e));
      });

    return () => {
      cancelled = true;
    };
  }, [attemptId, router]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-8 text-center">
        <div className="mt-10 text-6xl">😕</div>
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
          {error}
        </p>
        <Link
          href={base}
          className="inline-block rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-violet-700 shadow-md transition active:scale-95"
        >
          ← Sınavlara dön
        </Link>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <div className="mt-16 animate-bounce text-6xl">📊</div>
        <p className="mt-4 text-lg font-extrabold text-violet-800">
          Rapor hazırlanıyor...
        </p>
      </div>
    );
  }

  const level = levelFor(report.percent);

  const ranked = [...report.categories].sort((a, b) => ratio(b) - ratio(a));
  const strongest = ranked[0];
  const weakest = ranked[ranked.length - 1];
  const showStrengths =
    ranked.length >= 2 &&
    strongest &&
    weakest &&
    ratio(strongest) !== ratio(weakest);

  const wrongTotal = report.questions.filter(
    (q) => q.selected !== null && !q.isCorrect,
  ).length;
  const visible = report.questions.filter((q) => {
    if (filter === "wrong") return q.selected !== null && !q.isCorrect;
    if (filter === "blank") return q.selected === null;
    return true;
  });

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: `Tümü (${report.questions.length})` },
    { key: "wrong", label: `❌ Yanlışlar (${wrongTotal})` },
    { key: "blank", label: `⬜ Boşlar (${report.blankCount})` },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <Link
        href={base}
        className="text-sm font-bold text-violet-600 hover:underline"
      >
        ← BİLSEM Deneme Sınavları
      </Link>

      {/* Özet */}
      <div
        className={`rounded-3xl bg-linear-to-br p-6 text-white shadow-xl sm:p-8 ${level.gradient}`}
      >
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-full bg-white/20 ring-4 ring-white/40">
            <span className="text-4xl font-extrabold">%{report.percent}</span>
            <span className="text-xs font-bold">başarı</span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white/80">
              {report.grade}. Sınıf Denemesi
            </p>
            <h1 className="text-3xl font-extrabold">
              {level.emoji} {level.title}
            </h1>
            <p className="mt-1 font-semibold text-white/90">{level.text}</p>
            <p className="mt-2 text-2xl">
              {"⭐".repeat(level.stars) + "☆".repeat(3 - level.stars)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-emerald-50 p-4 text-center">
          <p className="text-3xl font-extrabold text-emerald-700">
            {report.correctCount}
          </p>
          <p className="text-xs font-bold text-emerald-700">✅ Doğru</p>
        </div>
        <div className="rounded-2xl bg-rose-50 p-4 text-center">
          <p className="text-3xl font-extrabold text-rose-700">
            {report.wrongCount}
          </p>
          <p className="text-xs font-bold text-rose-700">❌ Yanlış</p>
        </div>
        <div className="rounded-2xl bg-gray-100 p-4 text-center">
          <p className="text-3xl font-extrabold text-gray-700">
            {report.blankCount}
          </p>
          <p className="text-xs font-bold text-gray-700">⬜ Boş</p>
        </div>
        <div className="rounded-2xl bg-violet-50 p-4 text-center">
          <p className="text-lg font-extrabold text-violet-700">
            {formatSpent(report.usedSec)}
          </p>
          <p className="text-xs font-bold text-violet-700">
            ⏱ Süre ({Math.round(report.timeLimitSec / 60)} dk)
          </p>
        </div>
      </div>

      {report.timedOut && (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          ⏰ Sınav süresi doldu, o ana kadar verdiğin cevaplar değerlendirildi.
        </p>
      )}

      {/* Soru türüne göre başarı */}
      <section className="space-y-4 rounded-3xl bg-white p-6 shadow-xl shadow-violet-100">
        <h2 className="text-lg font-extrabold text-violet-800">
          🧩 Soru Türlerine Göre Başarın
        </h2>

        <ul className="space-y-3">
          {ranked.map((c) => {
            const percent = Math.round(ratio(c) * 100);
            const color =
              percent >= 70
                ? "bg-emerald-500"
                : percent >= 40
                  ? "bg-amber-400"
                  : "bg-rose-400";
            return (
              <li key={c.key}>
                <div className="mb-1 flex justify-between text-sm font-bold text-gray-700">
                  <span>{c.label}</span>
                  <span>
                    {c.correct} / {c.total}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-gray-100">
                  <div
                    className={`h-3 rounded-full ${color}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        {showStrengths && (
          <div className="grid gap-3 sm:grid-cols-2">
            <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
              💪 Güçlü yönün: {strongest.label}
            </p>
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
              🎯 Geliştirebileceğin: {weakest.label}
            </p>
          </div>
        )}
      </section>

      {/* Soru soru inceleme */}
      <section className="space-y-4 rounded-3xl bg-white p-6 shadow-xl shadow-violet-100">
        <h2 className="text-lg font-extrabold text-violet-800">
          🔍 Soruları İncele
        </h2>

        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold transition active:scale-95 ${
                filter === f.key
                  ? "bg-violet-600 text-white shadow"
                  : "bg-violet-50 text-violet-700 hover:bg-violet-100"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {visible.length === 0 && (
          <p className="text-sm font-semibold text-gray-400">
            Bu listede gösterilecek soru yok. 🎉
          </p>
        )}

        <ul className="space-y-5">
          {visible.map((q) => {
            const status =
              q.selected === null
                ? { label: "⬜ Boş", cls: "bg-gray-100 text-gray-600" }
                : q.isCorrect
                  ? {
                      label: "✅ Doğru",
                      cls: "bg-emerald-100 text-emerald-700",
                    }
                  : { label: "❌ Yanlış", cls: "bg-rose-100 text-rose-700" };

            return (
              <li
                key={q.index}
                className="space-y-3 rounded-2xl border border-violet-100 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold text-violet-900">
                    Soru {q.index + 1}{" "}
                    <span className="ml-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700">
                      {q.categoryLabel}
                    </span>
                  </p>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${status.cls}`}
                  >
                    {status.label}
                  </span>
                </div>

                <p className="font-bold text-gray-800">{q.text}</p>

                {q.visual && (
                  <div className="whitespace-pre-wrap rounded-2xl bg-violet-50/60 p-4 text-center text-2xl leading-relaxed">
                    {q.visual}
                  </div>
                )}

                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, i) => {
                    const isCorrectOpt = i === q.correctIndex;
                    const isSelected = i === q.selected;

                    let cls = "border-gray-200 bg-white text-gray-700";
                    if (isCorrectOpt)
                      cls = "border-emerald-500 bg-emerald-50 text-emerald-800";
                    else if (isSelected)
                      cls = "border-rose-500 bg-rose-50 text-rose-800";

                    const tag =
                      isCorrectOpt && isSelected
                        ? "Senin cevabın · Doğru"
                        : isCorrectOpt
                          ? "Doğru cevap"
                          : isSelected
                            ? "Senin cevabın"
                            : "";

                    return (
                      <div
                        key={i}
                        className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-lg font-bold ${cls}`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/70 text-xs font-extrabold">
                          {LETTERS[i]}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {tag && (
                          <span className="text-[11px] font-extrabold">
                            {tag}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
                    💡 {q.explanation}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="space-y-3 text-center">
        <Link
          href={base}
          className="inline-block rounded-2xl bg-violet-600 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-300/60 transition hover:bg-violet-700 active:scale-95"
        >
          🔁 Yeni sınav çöz
        </Link>
        <p className="text-xs font-semibold text-gray-400">
          🤖 Sorular yapay zeka ile hazırlandı ve hata içerebilir. Şüpheli bir
          soru görürsen öğretmenine söyle.
        </p>
      </div>
    </div>
  );
}
