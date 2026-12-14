"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SUBJECTS } from "@/lib/subjects";
import type { Subject } from "@/lib/subjects";
import { AuthError, basePathFor, fetchCurriculum } from "@/lib/lessons";
import type { Role, SubjectView } from "@/lib/lessons";

type Tab = "all" | "mine";

function BookmarkIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    >
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
    </svg>
  );
}

interface SubjectCardProps {
  subject: Subject;
  view: SubjectView | undefined;
  loading: boolean;
  saved: boolean;
  href: string;
  onToggle: () => void;
}

function SubjectCard({
  subject,
  view,
  loading,
  saved,
  href,
  onToggle,
}: SubjectCardProps) {
  const grades = view?.grades.filter((g) => g.available) ?? [];
  const topicCount = grades.reduce((sum, g) => sum + g.topics.length, 0);

  let chips: React.ReactNode = null;
  if (view) {
    chips =
      grades.length > 0 ? (
        <>
          {grades.map((g) => (
            <span
              key={g.grade}
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${subject.chip}`}
            >
              {g.grade}. Sınıf
            </span>
          ))}
          <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-gray-600 ring-1 ring-black/10">
            {topicCount} konu
          </span>
        </>
      ) : (
        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-extrabold text-gray-500">
          1-3. sınıfta okutulmuyor
        </span>
      );
  } else if (loading) {
    chips = (
      <>
        <span className="h-6 w-16 animate-pulse rounded-full bg-black/10" />
        <span className="h-6 w-16 animate-pulse rounded-full bg-black/10" />
      </>
    );
  }

  return (
    <div
      className={`flex flex-col rounded-3xl border-2 p-5 transition hover:-translate-y-1 hover:shadow-xl ${subject.card}`}
    >
      <Link href={href} className="flex flex-1 flex-col gap-4">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-4xl shadow-md ${subject.gradient}`}
          >
            {subject.emoji}
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-extrabold text-gray-900">
              {subject.label}
            </h3>
            <p className="text-sm font-semibold text-gray-600">
              {subject.description}
            </p>
          </div>
        </div>
        <div className="flex min-h-8 flex-wrap gap-2">{chips}</div>
      </Link>

      <div className="mt-4 flex items-center justify-between border-t border-black/10 pt-4">
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={saved}
          title={saved ? "Derslerimden çıkar" : "Derslerime ekle"}
          className={`rounded-xl p-1 transition active:scale-90 ${
            saved ? "text-violet-700" : "text-gray-400 hover:text-violet-600"
          }`}
        >
          <BookmarkIcon filled={saved} />
        </button>
        <Link
          href={href}
          className={`rounded-full border-2 bg-white px-5 py-2 text-sm font-extrabold transition active:scale-95 ${subject.button}`}
        >
          Aç ›
        </Link>
      </div>
    </div>
  );
}

export default function SubjectsHome({ role }: { role: Role }) {
  const router = useRouter();
  const basePath = basePathFor(role);
  const storageKey = `favoriteSubjects:${role}`;

  const [tab, setTab] = useState<Tab>("all");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [views, setViews] = useState<Record<string, SubjectView>>({});
  const [loadFailed, setLoadFailed] = useState(false);

  // İşaretlenen dersleri bu tarayıcıdan oku
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFavorites(parsed.filter((x): x is string => typeof x === "string"));
      }
    } catch {
      // bozuk kayıt varsa yok say
    }
  }, [storageKey]);

  // Etiketlerde gösterilecek sınıf ve konu bilgileri (yapay zeka çağrısı yapmaz)
  useEffect(() => {
    let cancelled = false;

    Promise.all(SUBJECTS.map((s) => fetchCurriculum(s.slug)))
      .then((list) => {
        if (cancelled) return;
        const map: Record<string, SubjectView> = {};
        for (const v of list) map[v.slug] = v;
        setViews(map);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof AuthError) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }
        setLoadFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  function toggleFavorite(slug: string) {
    const next = favorites.includes(slug)
      ? favorites.filter((s) => s !== slug)
      : [...favorites, slug];
    setFavorites(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // depolama kapalıysa sessizce geç
    }
  }

  const loading = Object.keys(views).length === 0 && !loadFailed;
  const visible =
    tab === "mine"
      ? SUBJECTS.filter((s) => favorites.includes(s.slug))
      : SUBJECTS;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
      <div className="rounded-3xl bg-linear-to-br from-violet-500 to-fuchsia-500 p-6 text-white shadow-xl shadow-violet-200">
        <h1 className="text-2xl font-extrabold">Hoş geldin! 👋</h1>
        <p className="mt-1 text-sm font-semibold text-violet-100">
          {role === "teacher"
            ? "Derslere göz at, konuları incele ve yapay zekayla hazırlanan içerikleri kontrol et."
            : "Bir ders seç, konuyu öğren ve soruları çözerek kendini dene!"}
        </p>
      </div>

      <section className="rounded-3xl border-t-4 border-violet-700 bg-white p-5 shadow-xl shadow-violet-100 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-violet-900">Dersler</h2>

          <div className="inline-flex rounded-2xl bg-violet-50 p-1">
            {(
              [
                { key: "all", label: "📚 Tüm Dersler" },
                { key: "mine", label: "🔖 Derslerim" },
              ] as { key: Tab; label: string }[]
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-xl px-4 py-2 text-sm font-extrabold transition active:scale-95 ${
                  tab === t.key
                    ? "bg-violet-700 text-white shadow"
                    : "text-violet-700 hover:bg-white/70"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loadFailed && (
          <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
            Sınıf ve konu bilgileri yüklenemedi. Kartlar yine de açılır, backend
            çalışıyor mu kontrol et.
          </p>
        )}

        {visible.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-violet-200 p-10 text-center">
            <div className="text-5xl">🔖</div>
            <p className="mt-3 font-extrabold text-violet-800">
              Henüz ders işaretlemedin
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-500">
              Kartlardaki 🔖 simgesine tıklayarak derslerini buraya
              ekleyebilirsin.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((s) => (
              <SubjectCard
                key={s.slug}
                subject={s}
                view={views[s.slug]}
                loading={loading}
                saved={favorites.includes(s.slug)}
                href={`${basePath}/${s.slug}`}
                onToggle={() => toggleFavorite(s.slug)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
