"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthError, describeError } from "@/lib/lessons";
import type { Role } from "@/lib/lessons";
import {
  examsBasePath,
  fetchAttempt,
  formatClock,
  submitExam,
} from "@/lib/exams";
import type { ExamQuestionPublic } from "@/lib/exams";

const LETTERS = ["A", "B", "C", "D"];

interface LoadedExam {
  grade: number;
  timeLimitSec: number;
  deadline: number; // bu bilgisayarın saatine göre bitiş zamanı (ms)
  isRepeat: boolean;
  questions: ExamQuestionPublic[];
}

interface SavedProgress {
  answers: (number | null)[];
  flags: boolean[];
  current: number;
}

// Sayfa yenilense ya da kapansa bile cevaplar bu tarayıcıdan geri yüklenir
function restoreProgress(key: string, count: number): SavedProgress {
  const empty: SavedProgress = {
    answers: Array.from({ length: count }, () => null),
    flags: Array.from({ length: count }, () => false),
    current: 0,
  };

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return empty;
    const saved = JSON.parse(raw) as Partial<SavedProgress>;

    const answers = Array.from({ length: count }, (_, i) => {
      const v = saved.answers?.[i];
      return typeof v === "number" && v >= 0 && v < 4 ? v : null;
    });
    const flags = Array.from(
      { length: count },
      (_, i) => saved.flags?.[i] === true,
    );
    const current =
      typeof saved.current === "number" &&
      saved.current >= 0 &&
      saved.current < count
        ? saved.current
        : 0;

    return { answers, flags, current };
  } catch {
    return empty;
  }
}

export default function ExamRunner({
  attemptId,
  role,
}: {
  attemptId: string;
  role: Role;
}) {
  const router = useRouter();
  const base = examsBasePath(role);
  const storageKey = `examProgress:${attemptId}`;

  const [exam, setExam] = useState<LoadedExam | null>(null);
  const [loadError, setLoadError] = useState("");
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [flags, setFlags] = useState<boolean[]>([]);
  const [current, setCurrent] = useState(0);
  const [now, setNow] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const answersRef = useRef<(number | null)[]>([]);
  const submittingRef = useRef(false);

  // Sınavı yükle ve sayacı sunucu saatine göre kur
  useEffect(() => {
    let cancelled = false;

    fetchAttempt(attemptId)
      .then((res) => {
        if (cancelled) return;
        if (res.finished) {
          router.replace(`${base}/report/${attemptId}`);
          return;
        }

        const clientNow = Date.now();
        const offset = clientNow - Date.parse(res.serverNow);
        const deadline =
          Date.parse(res.startedAt) + res.timeLimitSec * 1000 + offset;
        const saved = restoreProgress(storageKey, res.questions.length);

        setExam({
          grade: res.grade,
          timeLimitSec: res.timeLimitSec,
          deadline,
          isRepeat: res.isRepeat,
          questions: res.questions,
        });
        setAnswers(saved.answers);
        setFlags(saved.flags);
        setCurrent(saved.current);
        setNow(clientNow);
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
  }, [attemptId, base, router, storageKey]);

  // Son cevapları ref'te tut (otomatik gönderimde güncel hali kullanılsın)
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // İlerlemeyi tarayıcıya kaydet
  useEffect(() => {
    if (!exam) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ answers, flags, current }),
      );
    } catch {
      // depolama kapalıysa sessizce geç
    }
  }, [exam, answers, flags, current, storageKey]);

  const submit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    setConfirmOpen(false);

    try {
      await submitExam(attemptId, answersRef.current);
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // önemli değil
      }
      router.replace(`${base}/report/${attemptId}`);
    } catch (e) {
      if (e instanceof AuthError) {
        localStorage.removeItem("token");
        router.push("/login");
        return;
      }
      submittingRef.current = false;
      setSubmitting(false);
      setSubmitError(
        `${describeError(e)} Cevapların bu tarayıcıda kayıtlı, tekrar dene.`,
      );
    }
  }, [attemptId, base, router, storageKey]);

  // Sayaç ve süre bitince otomatik gönderim
  useEffect(() => {
    if (!exam) return;
    const id = setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);
      if (currentNow >= exam.deadline) {
        clearInterval(id);
        void submit();
      }
    }, 500);
    return () => clearInterval(id);
  }, [exam, submit]);

  const remainingSec = exam
    ? Math.max(0, Math.ceil((exam.deadline - now) / 1000))
    : 0;
  const timeUp = exam !== null && now > 0 && now >= exam.deadline;

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-8 text-center">
        <div className="mt-10 text-6xl">😕</div>
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
          {loadError}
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

  if (!exam) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <div className="mt-16 animate-bounce text-6xl">📝</div>
        <p className="mt-4 text-lg font-extrabold text-violet-800">
          Sınav yükleniyor...
        </p>
      </div>
    );
  }

  const q = exam.questions[current];
  const total = exam.questions.length;
  const answeredCount = answers.filter((a) => a !== null).length;
  const blankCount = total - answeredCount;
  const flaggedCount = flags.filter(Boolean).length;
  const locked = submitting || timeUp;
  const isLast = current === total - 1;

  const timerTone =
    remainingSec <= 60
      ? "bg-rose-100 text-rose-700 animate-pulse"
      : remainingSec <= 300
        ? "bg-amber-100 text-amber-700"
        : "bg-violet-100 text-violet-700";

  function selectOption(i: number) {
    if (locked) return;
    setAnswers((prev) => prev.map((a, idx) => (idx === current ? i : a)));
  }

  function clearAnswer() {
    if (locked) return;
    setAnswers((prev) => prev.map((a, idx) => (idx === current ? null : a)));
  }

  function toggleFlag() {
    if (locked) return;
    setFlags((prev) => prev.map((f, idx) => (idx === current ? !f : f)));
  }

  function goTo(index: number) {
    if (index >= 0 && index < total) setCurrent(index);
  }

  return (
    <div className="mx-auto max-w-5xl pb-10">
      {/* Üst çubuk: sayaç ve bitir butonu */}
      <div className="sticky top-[4.4rem] z-20 border-b border-violet-100 bg-white/95 px-4 py-3 backdrop-blur md:top-0">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-extrabold text-violet-900">
              🎓 {exam.grade}. Sınıf Denemesi
            </p>
            <p className="text-xs font-semibold text-gray-500">
              {answeredCount} / {total} soru cevaplandı
            </p>
          </div>

          <div
            className={`rounded-2xl px-5 py-2 text-2xl font-extrabold tabular-nums ${timerTone}`}
            aria-label="Kalan süre"
          >
            ⏱ {formatClock(remainingSec)}
          </div>

          <button
            onClick={() => setConfirmOpen(true)}
            disabled={locked}
            className="rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-300/60 transition hover:bg-emerald-600 active:scale-95 disabled:opacity-50"
          >
            Sınavı Bitir
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        {exam.isRepeat && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
            Bu sınavı daha önce çözmüştün (yeni bir sınav hazırlanamadığı için
            tekrar verildi).
          </p>
        )}

        {submitError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
            <span>{submitError}</span>
            <button
              onClick={() => void submit()}
              className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-extrabold text-white transition active:scale-95"
            >
              Tekrar dene
            </button>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
          {/* Soru kartı */}
          <section className="space-y-5 rounded-3xl bg-white p-5 shadow-xl shadow-violet-100 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-violet-700">
                Soru {current + 1} / {total}
              </p>
              <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-700">
                {q.categoryLabel}
              </span>
            </div>

            <h2 className="text-lg font-extrabold text-gray-900 sm:text-xl">
              {q.text}
            </h2>

            {q.visual && (
              <div className="whitespace-pre-wrap rounded-2xl border-2 border-violet-100 bg-violet-50/50 p-5 text-center text-3xl leading-relaxed sm:text-4xl">
                {q.visual}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {q.options.map((opt, i) => {
                const selected = answers[current] === i;
                return (
                  <button
                    key={i}
                    onClick={() => selectOption(i)}
                    disabled={locked}
                    aria-pressed={selected}
                    className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-4 text-left text-xl font-bold transition active:scale-95 disabled:opacity-70 ${
                      selected
                        ? "border-violet-600 bg-violet-50 text-violet-900 shadow-md"
                        : "border-gray-200 bg-white hover:border-violet-300 hover:bg-violet-50/50"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                        selected
                          ? "bg-violet-600 text-white"
                          : "bg-violet-100 text-violet-700"
                      }`}
                    >
                      {LETTERS[i]}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={toggleFlag}
                disabled={locked}
                className={`rounded-xl px-4 py-2 text-xs font-extrabold transition active:scale-95 disabled:opacity-50 ${
                  flags[current]
                    ? "bg-amber-400 text-white"
                    : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                }`}
              >
                🚩 {flags[current] ? "İşareti kaldır" : "Sonra bak"}
              </button>
              {answers[current] !== null && (
                <button
                  onClick={clearAnswer}
                  disabled={locked}
                  className="rounded-xl bg-gray-100 px-4 py-2 text-xs font-extrabold text-gray-600 transition hover:bg-gray-200 active:scale-95 disabled:opacity-50"
                >
                  Seçimi temizle
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-violet-100 pt-5">
              <button
                onClick={() => goTo(current - 1)}
                disabled={current === 0}
                className="rounded-2xl bg-violet-100 px-5 py-3 text-sm font-extrabold text-violet-700 transition hover:bg-violet-200 active:scale-95 disabled:opacity-40"
              >
                ← Önceki
              </button>

              {isLast ? (
                <button
                  onClick={() => setConfirmOpen(true)}
                  disabled={locked}
                  className="rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-300/60 transition hover:bg-emerald-600 active:scale-95 disabled:opacity-50"
                >
                  Sınavı Bitir 🏁
                </button>
              ) : (
                <button
                  onClick={() => goTo(current + 1)}
                  className="rounded-2xl bg-violet-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-300/60 transition hover:bg-violet-700 active:scale-95"
                >
                  {answers[current] === null ? "Geç →" : "Sonraki →"}
                </button>
              )}
            </div>
          </section>

          {/* Soru paleti */}
          <aside className="h-fit space-y-4 rounded-3xl bg-white p-5 shadow-xl shadow-violet-100 lg:sticky lg:top-24">
            <h3 className="font-extrabold text-violet-800">Sorular</h3>

            <div className="grid grid-cols-5 gap-2">
              {exam.questions.map((_, idx) => {
                const isCurrent = idx === current;
                const answered = answers[idx] !== null;
                const flagged = flags[idx];

                let cls =
                  "border-gray-200 bg-white text-gray-600 hover:border-violet-300";
                if (answered)
                  cls = "border-violet-600 bg-violet-600 text-white";

                let ring = "";
                if (isCurrent) ring = "ring-4 ring-fuchsia-300";
                else if (flagged) ring = "ring-2 ring-amber-400";

                return (
                  <button
                    key={idx}
                    onClick={() => goTo(idx)}
                    aria-label={`Soru ${idx + 1}`}
                    className={`relative h-10 rounded-xl border-2 text-sm font-extrabold transition active:scale-90 ${cls} ${ring}`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span className="absolute -right-1 -top-2 text-xs">
                        🚩
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1 text-xs font-semibold text-gray-500">
              <p>
                <span className="mr-2 inline-block h-3 w-3 rounded bg-violet-600 align-middle" />
                Cevaplandı ({answeredCount})
              </p>
              <p>
                <span className="mr-2 inline-block h-3 w-3 rounded border-2 border-gray-300 align-middle" />
                Boş ({blankCount})
              </p>
              <p>🚩 Sonra bakılacak ({flaggedCount})</p>
            </div>
          </aside>
        </div>
      </div>

      {/* Bitirme onayı */}
      {confirmOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-extrabold text-violet-900">
              Sınavı bitirmek istiyor musun?
            </h3>

            <div className="grid grid-cols-3 gap-2 text-center text-sm font-extrabold">
              <div className="rounded-2xl bg-violet-50 p-3 text-violet-700">
                <p className="text-2xl">{answeredCount}</p>
                <p className="text-xs">Cevaplanan</p>
              </div>
              <div className="rounded-2xl bg-gray-100 p-3 text-gray-600">
                <p className="text-2xl">{blankCount}</p>
                <p className="text-xs">Boş</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                <p className="text-2xl">{flaggedCount}</p>
                <p className="text-xs">İşaretli</p>
              </div>
            </div>

            {blankCount > 0 && (
              <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                {blankCount} soruyu boş bıraktın. Boş sorulardan puan alamazsın.
                Kalan süren varsa dönüp cevaplayabilirsin.
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-2xl bg-violet-100 px-4 py-3 text-sm font-extrabold text-violet-700 transition hover:bg-violet-200 active:scale-95"
              >
                Devam et
              </button>
              <button
                onClick={() => void submit()}
                className="flex-1 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-300/60 transition hover:bg-emerald-600 active:scale-95"
              >
                Evet, bitir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gönderiliyor */}
      {submitting && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/95 px-6 text-center">
          <div className="animate-bounce text-7xl">📊</div>
          <h2 className="mt-6 text-2xl font-extrabold text-violet-800">
            {timeUp ? "Süre doldu! " : ""}Sonuçların hesaplanıyor...
          </h2>
        </div>
      )}
    </div>
  );
}
