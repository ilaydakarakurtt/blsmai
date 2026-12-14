"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthError, describeError } from "@/lib/lessons";
import type { Role } from "@/lib/lessons";
import {
  GRADE_AGE,
  examsBasePath,
  fetchOverview,
  startExam,
} from "@/lib/exams";
import type { ExamOverview } from "@/lib/exams";

const START_TIMEOUT_MS = 150000;

const GRADE_GRADIENTS: Record<number, string> = {
  1: "from-sky-400 to-blue-500",
  2: "from-violet-400 to-purple-500",
  3: "from-fuchsia-400 to-pink-500",
};

function PercentBar({ percent }: { percent: number }) {
  const color =
    percent >= 70
      ? "bg-emerald-500"
      : percent >= 40
        ? "bg-amber-400"
        : "bg-rose-400";
  return (
    <div className="h-2 w-full rounded-full bg-gray-100">
      <div
        className={`h-2 rounded-full ${color}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export default function ExamHome({ role }: { role: Role }) {
  const router = useRouter();
  const base = examsBasePath(role);

  const [overview, setOverview] = useState<ExamOverview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [starting, setStarting] = useState<number | null>(null);
  const [startError, setStartError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchOverview()
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof AuthError) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }
        setLoadError(describeError(e));
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleStart(grade: number) {
    if (starting !== null) return;
    setStartError("");
    setStarting(grade);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), START_TIMEOUT_MS);

    try {
      const { attemptId } = await startExam(grade, controller.signal);
      router.push(`${base}/attempt/${attemptId}`);
    } catch (e) {
      if (e instanceof AuthError) {
        localStorage.removeItem("token");
        router.push("/login");
        return;
      }
      if ((e as Error)?.name === "AbortError") {
        setStartError("Sınav hazırlanması çok uzun sürdü. Lütfen tekrar dene.");
      } else {
        setStartError(describeError(e));
      }
      setStarting(null);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  const questionCount = overview?.questionCount ?? 20;
  const durationMinutes = overview?.durationMinutes ?? 30;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      {starting !== null && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/95 px-6 text-center">
          <div className="animate-bounce text-7xl">🧠</div>
          <h2 className="mt-6 text-2xl font-extrabold text-violet-800">
            Sınavın hazırlanıyor...
          </h2>
          <p className="mt-2 max-w-md font-semibold text-gray-500">
            {starting}. sınıf için yeni bir deneme hazırlanıyor. İlk seferde
            20-60 saniye sürebilir, lütfen sayfayı kapatma.
          </p>
        </div>
      )}

      <div className="rounded-3xl bg-linear-to-br from-indigo-500 to-violet-600 p-6 text-white shadow-xl shadow-violet-200 sm:p-8">
        <div className="flex items-center gap-4">
          <div className="text-6xl">🎓</div>
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              BİLSEM Deneme Sınavları
            </h1>
            <p className="mt-1 text-sm font-semibold text-violet-100">
              Örüntü, analoji, matris, şifre çözme gibi zihinsel yetenek
              sorularıyla kendini dene!
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-sm font-extrabold">
          <span className="rounded-full bg-white/20 px-4 py-2">
            📝 {questionCount} soru
          </span>
          <span className="rounded-full bg-white/20 px-4 py-2">
            ⏱ {durationMinutes} dakika
          </span>
          <span className="rounded-full bg-white/20 px-4 py-2">
            ↔️ Sorular arasında gezebilirsin
          </span>
          <span className="rounded-full bg-white/20 px-4 py-2">
            📊 Sonunda başarı raporu
          </span>
        </div>
      </div>

      <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
        Bu denemeler yapay zeka ile hazırlanan çalışma sınavlarıdır, resmî
        BİLSEM sınavı değildir ve zaman zaman hatalı soru içerebilir. Bir hata
        görürsen raporda soruların açıklamalarına bakabilirsin.
      </p>

      {loadError && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
          {loadError}
        </p>
      )}

      {startError && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
          {startError}
        </p>
      )}

      {overview?.running && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-amber-300 bg-amber-50 p-5">
          <div>
            <p className="font-extrabold text-amber-900">
              ⏳ Devam eden bir sınavın var!
            </p>
            <p className="text-sm font-semibold text-amber-800">
              {overview.running.grade}. sınıf denemesi. Sayaç çalışmaya devam
              ediyor.
            </p>
          </div>
          <Link
            href={`${base}/attempt/${overview.running.attemptId}`}
            className="rounded-2xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-amber-300/60 transition hover:bg-amber-600 active:scale-95"
          >
            Sınava dön →
          </Link>
        </div>
      )}

      <section>
        <h2 className="mb-3 text-xl font-extrabold text-violet-800">
          Sınıf seviyeni seç 👇
        </h2>

        <div className="grid gap-5 sm:grid-cols-3">
          {[1, 2, 3].map((grade) => {
            const summary = overview?.grades.find((g) => g.grade === grade);
            return (
              <div
                key={grade}
                className="flex flex-col rounded-3xl bg-white p-6 text-center shadow-lg shadow-violet-100 transition hover:-translate-y-1 hover:shadow-2xl"
              >
                <div
                  className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-br text-4xl font-extrabold text-white shadow-md ${GRADE_GRADIENTS[grade]}`}
                >
                  {grade}
                </div>
                <p className="mt-3 text-xl font-extrabold text-violet-900">
                  {grade}. Sınıf
                </p>
                <p className="text-xs font-semibold text-gray-500">
                  {GRADE_AGE[grade]}
                </p>

                <div className="mt-4 min-h-12 space-y-1 text-xs font-bold text-gray-600">
                  {summary ? (
                    summary.attemptCount > 0 ? (
                      <>
                        <p>{summary.attemptCount} sınav çözdün</p>
                        <p>🏅 En iyi: %{summary.bestPercent}</p>
                      </>
                    ) : (
                      <p>Henüz bu sınıfta sınav çözmedin</p>
                    )
                  ) : (
                    <p className="animate-pulse text-gray-400">Yükleniyor...</p>
                  )}
                </div>

                <button
                  onClick={() => handleStart(grade)}
                  disabled={starting !== null}
                  className={`mt-4 rounded-2xl bg-linear-to-br px-5 py-3 text-sm font-extrabold text-white shadow-lg transition active:scale-95 disabled:opacity-60 ${GRADE_GRADIENTS[grade]}`}
                >
                  Sınava Başla
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-xl shadow-violet-100">
        <h2 className="mb-4 text-xl font-extrabold text-violet-800">
          📊 Geçmiş Sınavlarım
        </h2>

        {overview && overview.history.length === 0 && (
          <p className="text-sm font-semibold text-gray-400">
            Henüz bir sınav çözmedin. İlk denemeni başlatmak için yukarıdan
            sınıfını seç.
          </p>
        )}

        <ul className="space-y-3">
          {overview?.history.map((h) => (
            <li key={h.id}>
              <Link
                href={`${base}/report/${h.id}`}
                className="block rounded-2xl border border-violet-100 p-4 transition hover:bg-violet-50 active:scale-[0.99]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-violet-900">
                      {h.grade}. Sınıf Denemesi{" "}
                      {h.timedOut && <span title="Süre doldu">⏰</span>}
                    </p>
                    <p className="text-xs font-semibold text-gray-500">
                      {new Date(h.finishedAt).toLocaleString("tr-TR", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      · ✅ {h.correctCount} · ❌ {h.wrongCount} · ⬜{" "}
                      {h.blankCount}
                    </p>
                  </div>
                  <p className="text-2xl font-extrabold text-violet-700">
                    %{h.percent}
                  </p>
                </div>
                <div className="mt-3">
                  <PercentBar percent={h.percent} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
