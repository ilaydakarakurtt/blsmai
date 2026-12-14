"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from "@/lib/api";

interface Student {
  id: string;
  name: string;
  email: string | null;
  key: string | null;
  hasPassword: boolean;
}

interface ClassroomDetail {
  id: string;
  name: string;
  code: string;
  students: Student[];
}

export default function ClassroomDetailPage() {
  const { classroomId } = useParams<{ classroomId: string }>();
  const router = useRouter();

  const [classroom, setClassroom] = useState<ClassroomDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [namesText, setNamesText] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function getToken() {
    return localStorage.getItem("token");
  }

  async function load() {
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }

    const res = await fetch(`${API_URL}/api/classrooms/${classroomId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      localStorage.removeItem("token");
      router.push("/login");
      return;
    }
    if (!res.ok) {
      router.push("/dashboard/classrooms");
      return;
    }

    setClassroom(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classroomId]);

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    const names = namesText
      .split("\n")
      .map((n) => n.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    setAdding(true);
    try {
      const res = await fetch(`${API_URL}/api/students/bulk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ names, classroomId }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Öğrenciler eklenemedi");
        return;
      }

      setNamesText("");
      setMessage(
        `${data.students.length} öğrenci eklendi. Anahtarlar aşağıda.`,
      );
      await load();
    } catch {
      setError("Sunucuya ulaşılamadı.");
    } finally {
      setAdding(false);
    }
  }

  async function handleReset(student: Student) {
    if (
      !window.confirm(
        `${student.name} için şifre sıfırlansın mı? Öğrenci anahtarıyla yeni bir şifre belirleyecek.`,
      )
    ) {
      return;
    }

    setMessage("");
    setError("");

    const res = await fetch(
      `${API_URL}/api/students/${student.id}/reset-password`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
      },
    );

    if (res.ok) {
      setMessage(`${student.name} için şifre sıfırlandı.`);
      await load();
    } else {
      setError("Şifre sıfırlanamadı.");
    }
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setError("");
      setMessage(`${label} kopyalandı.`);
    } catch {
      setMessage("");
      setError("Kopyalanamadı, elle seçip kopyala.");
    }
  }

  if (loading)
    return (
      <div className="p-8 font-semibold text-violet-600">Yükleniyor...</div>
    );
  if (!classroom) return null;

  const studentsWithKey = classroom.students.filter((s) => s.key);
  const listText = studentsWithKey
    .map((s) => `${s.name} - ${s.key}`)
    .join("\n");

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
      <Link
        href="/dashboard/classrooms"
        className="text-sm font-bold text-violet-600 hover:underline"
      >
        ← Sınıflarıma dön
      </Link>

      <div className="rounded-3xl bg-linear-to-br from-violet-500 to-fuchsia-500 p-6 text-white shadow-xl shadow-violet-200">
        <h1 className="text-3xl font-extrabold">🏫 {classroom.name}</h1>
        <p className="mt-1 text-sm font-semibold text-violet-100">
          {classroom.students.length} öğrenci · Sınıf kodu: {classroom.code}
        </p>
      </div>

      {(message || error) && (
        <p
          className={`rounded-2xl px-4 py-3 text-sm font-semibold ${
            error
              ? "bg-rose-50 text-rose-600"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {error || message}
        </p>
      )}

      <form
        onSubmit={handleAdd}
        className="space-y-3 rounded-3xl bg-white p-6 shadow-xl shadow-violet-100"
      >
        <h2 className="text-lg font-extrabold text-violet-800">
          ➕ Öğrenci Ekle
        </h2>
        <p className="text-sm font-semibold text-gray-500">
          Her satıra bir öğrencinin adını ve soyadını yaz. Her öğrenciye özel
          bir anahtar üretilir.
        </p>
        <textarea
          value={namesText}
          onChange={(e) => setNamesText(e.target.value)}
          rows={5}
          placeholder={"Ayşe Yılmaz\nMehmet Demir\nZeynep Kaya"}
          className="w-full rounded-2xl border-2 border-gray-200 px-4 py-3 text-sm font-semibold outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-200"
        />
        <button
          type="submit"
          disabled={adding || namesText.trim().length === 0}
          className="rounded-2xl bg-violet-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-300/60 transition hover:bg-violet-700 active:scale-95 disabled:opacity-50"
        >
          {adding ? "Ekleniyor..." : "Öğrencileri Ekle"}
        </button>
      </form>

      <div className="space-y-3 rounded-3xl bg-white p-6 shadow-xl shadow-violet-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-violet-800">
            👩‍🎓 Öğrenciler ({classroom.students.length})
          </h2>
          {studentsWithKey.length > 0 && (
            <button
              onClick={() => copy(listText, "Öğrenci listesi")}
              className="rounded-xl bg-violet-100 px-3 py-2 text-xs font-extrabold text-violet-700 transition hover:bg-violet-200 active:scale-95"
            >
              📋 Listeyi kopyala
            </button>
          )}
        </div>

        <ul className="space-y-2">
          {classroom.students.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-100 p-4"
            >
              <div className="min-w-0">
                <p className="truncate font-extrabold text-violet-900">
                  {s.name}
                </p>
                <p className="text-xs font-semibold text-gray-500">
                  {s.key
                    ? s.hasPassword
                      ? "✅ Şifresini belirledi"
                      : "⏳ İlk giriş bekleniyor"
                    : (s.email ?? "Eski hesap")}
                </p>
              </div>

              {s.key && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => copy(s.key as string, `${s.name} anahtarı`)}
                    title="Anahtarı kopyala"
                    className="rounded-xl bg-amber-100 px-3 py-2 font-mono text-sm font-extrabold tracking-widest text-amber-800 transition hover:bg-amber-200 active:scale-95"
                  >
                    {s.key}
                  </button>
                  {s.hasPassword && (
                    <button
                      onClick={() => handleReset(s)}
                      className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-600 transition hover:bg-rose-100 active:scale-95"
                    >
                      Şifreyi sıfırla
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
          {classroom.students.length === 0 && (
            <p className="text-sm font-semibold text-gray-400">
              Henüz öğrenci yok. Yukarıdan ekleyebilirsin.
            </p>
          )}
        </ul>
      </div>
    </div>
  );
}
