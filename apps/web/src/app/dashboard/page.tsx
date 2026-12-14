"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "@/lib/api";

interface QuizItem {
  id: string;
  title: string;
  questionCount?: number;
  _count?: { questions?: number };
}

type ActivePanel = "quizzes" | "ai" | "tips" | null;

export default function DashboardHomePage() {
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  async function fetchQuizzes() {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/quizzes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setQuizzes(Array.isArray(data) ? data : (data.quizzes ?? []));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;

    async function init() {
      const token = localStorage.getItem("token");
      if (!token) {
        if (!ignore) setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/api/quizzes`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && !ignore) {
          const data = await res.json();
          setQuizzes(Array.isArray(data) ? data : (data.quizzes ?? []));
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    init();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    setCreating(true);
    try {
      const res = await fetch(`${API_URL}/api/quizzes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: newTitle.trim() }),
      });
      if (res.ok) {
        setNewTitle("");
        await fetchQuizzes();
      }
    } finally {
      setCreating(false);
    }
  }

  function togglePanel(panel: Exclude<ActivePanel, null>) {
    setActivePanel((prev) => (prev === panel ? null : panel));
  }

  return (
    <div className="relative min-h-full overflow-hidden p-4 sm:p-8">
      {/* Eğlenceli arka plan ışık lekeleri */}
      <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-fuchsia-200/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-10 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl" />

      <div className="relative mx-auto max-w-5xl space-y-6">
        {/* Üst Karşılama Banner'ı */}
        <div className="rounded-3xl bg-linear-to-r from-violet-600 via-purple-600 to-fuchsia-500 p-6 text-white shadow-xl shadow-violet-200/70 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold backdrop-blur">
                🎉 Öğretmen Oyun & Quiz Merkezi
              </span>
              <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                Bugün hangi eğlenceli etkinliği başlatalım?
              </h1>
              <p className="mt-1 text-sm font-semibold text-white/90">
                Aşağıdaki kartlara tıklayarak quizlerini açabilir veya yeni
                fikirlerle yola çıkabilirsin.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 self-start rounded-2xl bg-white/15 px-4 py-3 backdrop-blur sm:self-center">
              <span className="text-3xl">🏆</span>
              <div>
                <p className="text-xs font-bold text-white/80">Toplam Quiz</p>
                <p className="text-xl font-extrabold">{quizzes.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tıklanınca Açılan Eğlenceli Kartlar */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => togglePanel("quizzes")}
            className={`group cursor-pointer rounded-3xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-95 ${
              activePanel === "quizzes"
                ? "border-violet-400 bg-violet-50/90 shadow-md ring-2 ring-violet-300"
                : "border-violet-100 bg-white/90 shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 to-indigo-500 text-2xl text-white shadow">
                📚
              </span>
              <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-700">
                {activePanel === "quizzes"
                  ? "Açık • Kapat"
                  : "Açmak için tıkla"}
              </span>
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-violet-950">
              Quizlerim & Yeni Quiz
            </h2>
            <p className="mt-1 text-xs font-semibold text-gray-500">
              Mevcut quizlerini görüntüle veya saniyeler içinde yeni bir quiz
              başlığı ekle.
            </p>
          </button>

          <button
            type="button"
            onClick={() => togglePanel("ai")}
            className={`group cursor-pointer rounded-3xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-95 ${
              activePanel === "ai"
                ? "border-fuchsia-400 bg-fuchsia-50/90 shadow-md ring-2 ring-fuchsia-300"
                : "border-violet-100 bg-white/90 shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-fuchsia-500 to-pink-500 text-2xl text-white shadow">
                ✨
              </span>
              <span className="rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-extrabold text-fuchsia-700">
                {activePanel === "ai" ? "Açık • Kapat" : "Yakında / AI"}
              </span>
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-violet-950">
              AI Soru Atölyesi
            </h2>
            <p className="mt-1 text-xs font-semibold text-gray-500">
              Ders konusundan otomatik quiz taslağı çıkarma alanını önizle.
            </p>
          </button>

          <button
            type="button"
            onClick={() => togglePanel("tips")}
            className={`group cursor-pointer rounded-3xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-95 ${
              activePanel === "tips"
                ? "border-amber-400 bg-amber-50/90 shadow-md ring-2 ring-amber-300"
                : "border-violet-100 bg-white/90 shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-amber-400 to-orange-500 text-2xl text-white shadow">
                🚀
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-700">
                {activePanel === "tips" ? "Açık • Kapat" : "İlham Al"}
              </span>
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-violet-950">
              Hızlı Kısayollar
            </h2>
            <p className="mt-1 text-xs font-semibold text-gray-500">
              Sınıflarına, ödevlerine ve ders içeriklerine tek tıkla geç.
            </p>
          </button>
        </div>

        {/* 1) Quizlerim Açılır Alanı */}
        {activePanel === "quizzes" && (
          <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-md transition-all">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold text-violet-950">
                📚 Quizlerim
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="cursor-pointer rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-extrabold text-violet-700 hover:bg-violet-100"
              >
                Kapat ✕
              </button>
            </div>

            <form
              onSubmit={handleCreateQuiz}
              className="mt-4 flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Yeni quiz başlığı yaz..."
                className="flex-1 rounded-2xl border border-violet-200 bg-violet-50/40 px-4 py-3 text-sm font-semibold text-violet-950 placeholder:text-gray-400 focus:border-violet-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={creating}
                className="cursor-pointer rounded-2xl bg-linear-to-r from-violet-600 to-fuchsia-600 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-violet-200 transition hover:opacity-95 active:scale-95 disabled:opacity-50"
              >
                {creating ? "Oluşturuluyor..." : "+ Oluştur"}
              </button>
            </form>

            <div className="mt-5 space-y-3">
              {loading ? (
                <div className="space-y-2">
                  <div className="h-14 animate-pulse rounded-2xl bg-violet-50" />
                  <div className="h-14 animate-pulse rounded-2xl bg-violet-50" />
                </div>
              ) : quizzes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-violet-200 p-6 text-center text-sm font-semibold text-gray-500">
                  Henüz quiz yok. Yukarıdan ilk eğlenceli quizini
                  oluşturabilirsin!
                </div>
              ) : (
                quizzes.map((quiz) => {
                  const count =
                    quiz.questionCount ?? quiz._count?.questions ?? 0;
                  return (
                    <Link
                      key={quiz.id}
                      href={`/dashboard/${quiz.id}`}
                      className="flex items-center justify-between rounded-2xl border border-violet-100 bg-violet-50/30 px-5 py-4 transition hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50"
                    >
                      <span className="font-extrabold text-violet-950">
                        {quiz.title}
                      </span>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-violet-600 shadow-2xs">
                        {count} soru
                      </span>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 2) AI Soru Atölyesi Açılır Alanı */}
        {activePanel === "ai" && (
          <div className="rounded-3xl border border-fuchsia-100 bg-white p-6 shadow-md">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-violet-950">
                ✨ AI ile Konudan Quiz Taslağı
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="cursor-pointer rounded-xl bg-fuchsia-50 px-3 py-1.5 text-xs font-extrabold text-fuchsia-700 hover:bg-fuchsia-100"
              >
                Kapat ✕
              </button>
            </div>
            <p className="mt-2 text-sm font-semibold text-gray-600">
              İleride buraya konu başlığı veya ders metni girip Gemini API ile
              otomatik çoktan seçmeli / boşluk doldurmalı sorular
              üretebileceksin.
            </p>
            <div className="mt-4 rounded-2xl bg-linear-to-r from-fuchsia-50 to-violet-50 p-4 text-xs font-bold text-violet-800">
              💡 İpucu: Taslak üretildikten sonra tek tıkla quizlerine ekleyip
              sınıflarına ödev olarak atayabilirsin.
            </div>
          </div>
        )}

        {/* 3) Hızlı Kısayollar Açılır Alanı */}
        {activePanel === "tips" && (
          <div className="rounded-3xl border border-amber-100 bg-white p-6 shadow-md">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-violet-950">
                🚀 Hızlı Kısayollar
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="cursor-pointer rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-700 hover:bg-amber-100"
              >
                Kapat ✕
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/dashboard/classrooms"
                className="rounded-2xl bg-violet-100 px-4 py-2.5 text-sm font-extrabold text-violet-800 transition hover:bg-violet-200"
              >
                🏫 Sınıflarım
              </Link>
              <Link
                href="/dashboard/assignments"
                className="rounded-2xl bg-sky-100 px-4 py-2.5 text-sm font-extrabold text-sky-800 transition hover:bg-sky-200"
              >
                📝 Verilen Ödevler
              </Link>
              <Link
                href="/dashboard/subjects/ingilizce"
                className="rounded-2xl bg-indigo-100 px-4 py-2.5 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-200"
              >
                🔤 İngilizce Kelime Kartları
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
