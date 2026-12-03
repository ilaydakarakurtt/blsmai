"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";

type Role = "teacher" | "student";
type Mode = "login" | "register";

interface AuthScreenProps {
  initialRole: Role | null;
  initialMode: Mode;
}

interface RoleStyle {
  emoji: string;
  title: string;
  description: string;
  gradient: string;
  ring: string;
  soft: string;
  text: string;
  button: string;
  focus: string;
  tabActive: string;
}

const ROLE_STYLES: Record<Role, RoleStyle> = {
  teacher: {
    emoji: "🧑‍🏫",
    title: "Öğretmen",
    description: "Quiz hazırla, sınıf yönet, ödev ver ve canlı oyun başlat.",
    gradient: "from-violet-500 to-indigo-500",
    ring: "ring-violet-400",
    soft: "bg-violet-50",
    text: "text-violet-700",
    button: "bg-violet-600 hover:bg-violet-700 shadow-violet-300/60",
    focus: "focus:border-violet-400 focus:ring-violet-200",
    tabActive: "bg-violet-600 text-white shadow",
  },
  student: {
    emoji: "🧒",
    title: "Öğrenci",
    description: "Ödevlerini çöz, beyin egzersizleriyle kendini geliştir.",
    gradient: "from-amber-400 to-pink-500",
    ring: "ring-pink-400",
    soft: "bg-pink-50",
    text: "text-pink-700",
    button: "bg-pink-500 hover:bg-pink-600 shadow-pink-300/60",
    focus: "focus:border-pink-400 focus:ring-pink-200",
    tabActive: "bg-pink-500 text-white shadow",
  },
};

function friendlyError(message: string | undefined): string {
  if (!message) return "Bir hata oluştu, tekrar dene.";
  if (message.includes("Unique constraint")) {
    return "Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.";
  }
  if (message.length > 140) return "Bir hata oluştu, tekrar dene.";
  return message;
}

function AuthForm({ role, mode }: { role: Role; mode: Mode }) {
  const router = useRouter();
  const style = ROLE_STYLES[role];

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : {
              email,
              password,
              name,
              role: role === "student" ? "STUDENT" : "TEACHER",
            };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(friendlyError(data.error));
        return;
      }

      // Hesabın gerçek rolünü kontrol et (yanlış panelden girişi engelle)
      const meRes = await fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      if (!meRes.ok) {
        setError("Giriş doğrulanamadı, tekrar dene.");
        return;
      }
      const me = await meRes.json();
      const actualRole: Role = me.role === "STUDENT" ? "student" : "teacher";

      if (actualRole !== role) {
        setError(
          actualRole === "student"
            ? "Bu hesap bir öğrenci hesabı. Lütfen Öğrenci panelinden giriş yap."
            : "Bu hesap bir öğretmen hesabı. Lütfen Öğretmen panelinden giriş yap.",
        );
        return;
      }

      localStorage.setItem("token", data.token);
      router.push(
        actualRole === "student" ? "/student/classrooms" : "/dashboard",
      );
    } catch {
      setError("Sunucuya ulaşılamadı. Backend çalışıyor mu kontrol et.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = `w-full rounded-2xl border-2 border-gray-200 bg-white px-4 py-3 text-sm font-semibold outline-none transition focus:ring-4 ${style.focus}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
          {error}
        </p>
      )}

      {mode === "register" && (
        <input
          type="text"
          placeholder="Ad Soyad"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
          required
        />
      )}
      <input
        type="email"
        placeholder="E-posta"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={inputClass}
        required
      />
      <input
        type="password"
        placeholder="Şifre"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputClass}
        required
      />

      <button
        type="submit"
        disabled={loading}
        className={`w-full rounded-2xl px-4 py-3 text-sm font-extrabold text-white shadow-lg transition active:scale-95 disabled:opacity-60 ${style.button}`}
      >
        {loading
          ? "Lütfen bekle..."
          : mode === "login"
            ? "Giriş Yap"
            : "Kayıt Ol"}
      </button>
    </form>
  );
}

function RolePanel({
  role,
  selected,
  dimmed,
  mode,
  onSelect,
  onModeChange,
}: {
  role: Role;
  selected: boolean;
  dimmed: boolean;
  mode: Mode;
  onSelect: () => void;
  onModeChange: (mode: Mode) => void;
}) {
  const style = ROLE_STYLES[role];

  return (
    <div
      onClick={!selected ? onSelect : undefined}
      className={`rounded-3xl bg-white p-6 shadow-xl shadow-violet-100 transition ${
        selected
          ? `ring-4 ${style.ring}`
          : `cursor-pointer hover:-translate-y-1 hover:shadow-2xl ${dimmed ? "opacity-60" : ""}`
      }`}
    >
      <div className="mb-5 flex items-center gap-4">
        <div
          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-4xl shadow-md ${style.gradient}`}
        >
          {style.emoji}
        </div>
        <div>
          <h2 className={`text-2xl font-extrabold ${style.text}`}>
            {style.title}
          </h2>
          <p className="text-sm font-semibold text-gray-500">
            {style.description}
          </p>
        </div>
      </div>

      {selected ? (
        <div className="space-y-4">
          <div
            className={`grid grid-cols-2 gap-1 rounded-2xl p-1 ${style.soft}`}
          >
            {(["login", "register"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onModeChange(m)}
                className={`rounded-xl px-3 py-2 text-sm font-extrabold transition ${
                  mode === m
                    ? style.tabActive
                    : `${style.text} hover:bg-white/70`
                }`}
              >
                {m === "login" ? "Giriş Yap" : "Kayıt Ol"}
              </button>
            ))}
          </div>

          <AuthForm key={`${role}-${mode}`} role={role} mode={mode} />
        </div>
      ) : (
        <button
          type="button"
          onClick={onSelect}
          className={`w-full rounded-2xl px-4 py-3 text-sm font-extrabold ${style.soft} ${style.text}`}
        >
          Giriş / Kayıt için seç →
        </button>
      )}
    </div>
  );
}

export default function AuthScreen({
  initialRole,
  initialMode,
}: AuthScreenProps) {
  const [role, setRole] = useState<Role | null>(initialRole);
  const [mode, setMode] = useState<Mode>(initialMode);

  return (
    <div className="min-h-screen bg-linear-to-br from-violet-100 via-white to-amber-50 px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-linear-to-br from-violet-500 to-fuchsia-500 text-4xl shadow-lg shadow-violet-300/50">
            🚀
          </div>
          <h1 className="text-3xl font-extrabold text-violet-800">
            Fedu Clone
          </h1>
          <p className="mt-1 font-semibold text-violet-500">
            Eğlenerek öğren! Kim olduğunu seç ve başlayalım.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {(["teacher", "student"] as Role[]).map((r) => (
            <RolePanel
              key={r}
              role={r}
              selected={role === r}
              dimmed={role !== null && role !== r}
              mode={mode}
              onSelect={() => setRole(r)}
              onModeChange={setMode}
            />
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/join"
            className="inline-block rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-violet-700 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg active:scale-95"
          >
            🎮 Hesabın yok mu? Kodla oyuna katıl
          </Link>
        </div>
      </div>
    </div>
  );
}
