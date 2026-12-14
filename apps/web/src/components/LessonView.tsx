"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSubject } from "@/lib/subjects";
import {
  AuthError,
  basePathFor,
  describeError,
  requestLesson,
  splitTitle,
} from "@/lib/lessons";
import type { LessonContent, LessonQuestion, Role } from "@/lib/lessons";

const REQUEST_TIMEOUT_MS = 100000;
const LETTERS = ["A", "B", "C", "D"];

interface LessonViewProps {
  slug: string;
  grade: number;
  topicId: string;
  role: Role;
}

function Practice({ questions }: { questions: LessonQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = questions[index];

  function choose(i: number) {
    if (selected !== null) return;
    setSelected(i);
    if (i === q.correctIndex) setCorrectCount((c) => c + 1);
  }

  function next() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setSelected(null);
    } else {
      setFinished(true);
    }
  }

  function restart() {
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  }

  if (finished) {
    const ratio = correctCount / questions.length;
    const stars = Math.round(ratio * 3);
    const message =
      ratio === 1
        ? "Harikasın! Hepsini bildin! 🏆"
        : ratio >= 0.6
          ? "Çok iyi gittin! 🎉"
          : "Biraz daha çalışalım! Konu anlatımını tekrar oku ve yeniden dene 💪";

    return (
      <div className="space-y-3 text-center">
        <div className="text-5xl">
          {"⭐".repeat(stars) + "☆".repeat(3 - stars)}
        </div>
        <p className="text-3xl font-extrabold text-violet-800">
          {correctCount} / {questions.length}
        </p>
        <p className="font-bold text-gray-600">{message}</p>
        <button
          onClick={restart}
          className="rounded-2xl bg-violet-600 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-300/60 transition hover:bg-violet-700 active:scale-95"
        >
          🔁 Tekrar çöz
        </button>
      </div>
    );
  }

  const answered = selected !== null;
  const isCorrect = selected === q.correctIndex;

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1 flex justify-between text-xs font-bold text-gray-500">
          <span>
            Soru {index + 1} / {questions.length}
          </span>
          <span>✅ {correctCount}</span>
        </div>
        <div className="h-2 w-full rounded-full bg-violet-100">
          <div
            className="h-2 rounded-full bg-violet-500 transition-all"
            style={{
              width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%`,
            }}
          />
        </div>
      </div>

      <h3 className="text-lg font-extrabold text-violet-900">{q.text}</h3>

      <div className="grid gap-3">
        {q.options.map((opt, i) => {
          let cls =
            "border-gray-200 bg-white hover:border-violet-300 hover:bg-violet-50";
          if (answered) {
            if (i === q.correctIndex)
              cls = "border-emerald-500 bg-emerald-50 text-emerald-800";
            else if (i === selected)
              cls = "border-rose-500 bg-rose-50 text-rose-800";
            else cls = "border-gray-200 bg-white opacity-60";
          }

          return (
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={answered}
              className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-base font-bold transition active:scale-95 ${cls}`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-extrabold text-violet-700">
                {LETTERS[i]}
              </span>
              <span className="flex-1">{opt}</span>
              {answered && i === q.correctIndex && <span>✅</span>}
              {answered && i === selected && i !== q.correctIndex && (
                <span>❌</span>
              )}
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-bold ${
            isCorrect
              ? "bg-emerald-50 text-emerald-800"
              : "bg-amber-50 text-amber-800"
          }`}
        >
          <p>
            {isCorrect
              ? "🎉 Doğru!"
              : `Doğru cevap: ${LETTERS[q.correctIndex]}`}
          </p>
          {q.explanation && <p className="mt-1">💡 {q.explanation}</p>}
        </div>
      )}

      {answered && (
        <button
          onClick={next}
          className="w-full rounded-2xl bg-violet-600 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-300/60 transition hover:bg-violet-700 active:scale-95"
        >
          {index + 1 < questions.length ? "Sonraki soru →" : "Sonucu gör 🏁"}
        </button>
      )}
    </div>
  );
}

export default function LessonView({
  slug,
  grade,
  topicId,
  role,
}: LessonViewProps) {
  const router = useRouter();
  const subject = getSubject(slug);
  const basePath = basePathFor(role);
  const topicsHref = `${basePath}/${slug}/${grade}`;

  // attempt: "Tekrar dene" / "Yeniden üret" ile yeni bir istek başlatır
  const [attempt, setAttempt] = useState({ n: 0, force: false });
  const [result, setResult] = useState<{
    id: string;
    lesson?: LessonContent;
    topic?: string;
    error?: string;
  } | null>(null);

  const requestId = `${slug}|${grade}|${topicId}|${attempt.n}`;
  const current = result?.id === requestId ? result : null;

  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    requestLesson({
      slug,
      grade,
      topicId,
      force: attempt.force,
      signal: controller.signal,
    })
      .then((data) =>
        setResult({ id: requestId, lesson: data.lesson, topic: data.topic }),
      )
      .catch((e: unknown) => {
        if (e instanceof AuthError) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }
        if ((e as Error)?.name === "AbortError") {
          if (!timedOut) return; // sayfadan ayrıldık, bir şey gösterme
          setResult({
            id: requestId,
            error: "Ders hazırlanması çok uzun sürdü. Lütfen tekrar dene.",
          });
          return;
        }
        setResult({ id: requestId, error: describeError(e) });
      })
      .finally(() => clearTimeout(timeoutId));

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [slug, grade, topicId, attempt, requestId, router]);

  function retry() {
    setAttempt({ n: attempt.n + 1, force: false });
  }

  function regenerate() {
    const ok = window.confirm(
      "Bu konunun ders içeriği yapay zeka ile yeniden üretilecek ve eskisinin yerine geçecek. Devam edilsin mi?",
    );
    if (ok) setAttempt({ n: attempt.n + 1, force: true });
  }

  if (!subject) return null;

  // Yükleniyor
  if (!current) {
    return (
      <div className="mx-auto max-w-2xl p-8 text-center">
        <div className="mt-16 animate-bounce text-7xl">🧠</div>
        <h1 className="mt-6 text-2xl font-extrabold text-violet-800">
          Ders hazırlanıyor...
        </h1>
        <p className="mt-2 font-semibold text-gray-500">
          Yapay zeka senin için konuyu hazırlıyor. İlk açılışta 10-30 saniye
          sürebilir.
        </p>
        <Link
          href={topicsHref}
          className="mt-6 inline-block text-sm font-bold text-violet-600 hover:underline"
        >
          ← Konulara dön
        </Link>
      </div>
    );
  }

  // Hata
  if (current.error || !current.lesson) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-8 text-center">
        <div className="mt-10 text-6xl">😕</div>
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
          {current.error ?? "Ders hazırlanamadı."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={retry}
            className="rounded-2xl bg-violet-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-300/60 transition hover:bg-violet-700 active:scale-95"
          >
            Tekrar dene
          </button>
          <Link
            href={topicsHref}
            className="rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-violet-700 shadow-md transition active:scale-95"
          >
            ← Konulara dön
          </Link>
        </div>
      </div>
    );
  }

  const { lesson } = current;
  const { main, hint } = splitTitle(current.topic ?? "");

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
      <Link
        href={topicsHref}
        className="text-sm font-bold text-violet-600 hover:underline"
      >
        ← {subject.label} · {grade}. Sınıf konuları
      </Link>

      <div
        className={`rounded-3xl bg-linear-to-br p-6 text-white shadow-xl ${subject.gradient}`}
      >
        <div className="text-5xl">{subject.emoji}</div>
        <h1 className="mt-2 text-2xl font-extrabold">{main}</h1>
        {hint && <p className="text-sm font-semibold text-white/90">{hint}</p>}
        <p className="mt-2 text-xs font-bold text-white/80">
          {subject.label} · {grade}. Sınıf
        </p>
      </div>

      <section className="space-y-3 rounded-3xl bg-white p-6 shadow-xl shadow-violet-100">
        <h2 className="text-lg font-extrabold text-violet-800">
          📖 Konu Anlatımı
        </h2>
        {lesson.summary.map((paragraph, i) => (
          <p
            key={i}
            className="text-base font-semibold leading-relaxed text-gray-700"
          >
            {paragraph}
          </p>
        ))}
      </section>

      {lesson.keyPoints.length > 0 && (
        <section className="space-y-2 rounded-3xl bg-amber-50 p-6 shadow-md">
          <h2 className="text-lg font-extrabold text-amber-800">
            ⭐ Hatırlanacaklar
          </h2>
          <ul className="space-y-2">
            {lesson.keyPoints.map((point, i) => (
              <li
                key={i}
                className="flex gap-2 text-base font-bold text-amber-900"
              >
                <span>✔️</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4 rounded-3xl bg-white p-6 shadow-xl shadow-violet-100">
        <h2 className="text-lg font-extrabold text-violet-800">
          🎯 Hadi Soruları Çözelim!
        </h2>
        <Practice key={requestId} questions={lesson.questions} />
      </section>

      <div className="space-y-3 text-center">
        <p className="text-xs font-semibold text-gray-400">
          {role === "teacher"
            ? "🤖 Bu içerik yapay zeka ile hazırlandı ve hata içerebilir. Kontrol et, beğenmezsen yeniden üret."
            : "🤖 Bu içerik yapay zeka ile hazırlandı. Yanlış bir şey görürsen öğretmenine söyle."}
        </p>
        {role === "teacher" && (
          <button
            onClick={regenerate}
            className="rounded-2xl bg-violet-100 px-4 py-2 text-xs font-extrabold text-violet-700 transition hover:bg-violet-200 active:scale-95"
          >
            🔄 Yeniden üret
          </button>
        )}
      </div>
    </div>
  );
}
