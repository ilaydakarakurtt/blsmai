"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";

type Step = "identify" | "create" | "enter";

const inputClass =
  "w-full rounded-2xl border-2 border-gray-200 bg-white px-4 py-3 text-sm font-semibold outline-none transition focus:border-pink-400 focus:ring-4 focus:ring-pink-200";
const buttonClass =
  "w-full rounded-2xl bg-pink-500 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-pink-300/60 transition hover:bg-pink-600 active:scale-95 disabled:opacity-60";

export default function StudentAuthForm() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("identify");
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function call(path: string, body: Record<string, string>) {
    const res = await fetch(`${API_URL}/api/auth/student${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  }

  function finish(token: string) {
    localStorage.setItem("token", token);
    router.push("/student/home");
  }

  function goBack() {
    setStep("identify");
    setPassword("");
    setPassword2("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (step === "create") {
      if (password.length < 4) {
        setError("Şifre en az 4 karakter olmalı.");
        return;
      }
      if (password !== password2) {
        setError("Şifreler aynı değil.");
        return;
      }
    }

    setLoading(true);
    try {
      if (step === "identify") {
        const { ok, data } = await call("/check", { name, key });
        if (!ok) {
          setError(data.error || "Bir hata oluştu, tekrar dene.");
          return;
        }
        setStep(data.status === "NEEDS_PASSWORD" ? "create" : "enter");
        return;
      }

      const path = step === "create" ? "/activate" : "/login";
      const { ok, data } = await call(path, { name, key, password });
      if (!ok) {
        setError(data.error || "Bir hata oluştu, tekrar dene.");
        return;
      }
      finish(data.token);
    } catch {
      setError("Sunucuya ulaşılamadı. Backend çalışıyor mu kontrol et.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
          {error}
        </p>
      )}

      {step === "identify" && (
        <>
          <p className="rounded-2xl bg-pink-50 px-4 py-3 text-sm font-semibold text-pink-700">
            Öğretmenin sana özel bir anahtar verdi. Ad soyadını ve anahtarını
            yaz.
          </p>
          <input
            type="text"
            placeholder="Ad Soyad"
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            required
          />
          <input
            type="text"
            placeholder="Anahtar (örn. ABCD-EFGH)"
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={10}
            value={key}
            onChange={(e) => setKey(e.target.value.toUpperCase())}
            className={`${inputClass} text-center font-mono tracking-widest`}
            required
          />
          <button type="submit" disabled={loading} className={buttonClass}>
            {loading ? "Kontrol ediliyor..." : "Devam"}
          </button>
        </>
      )}

      {step !== "identify" && (
        <div className="flex items-center justify-between rounded-2xl bg-pink-50 px-4 py-3">
          <p className="text-sm font-extrabold text-pink-700">👋 {name}</p>
          <button
            type="button"
            onClick={goBack}
            className="text-xs font-bold text-pink-600 underline"
          >
            Değiştir
          </button>
        </div>
      )}

      {step === "create" && (
        <>
          <p className="text-sm font-semibold text-gray-600">
            İlk girişin! 🎉 Kendine bir şifre belirle. Bir dahaki sefere bu
            şifreyi kullanacaksın.
          </p>
          <input
            type="password"
            placeholder="Yeni şifre (en az 4 karakter)"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            required
          />
          <input
            type="password"
            placeholder="Şifreyi tekrar yaz"
            autoComplete="new-password"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
            className={inputClass}
            required
          />
          <button type="submit" disabled={loading} className={buttonClass}>
            {loading ? "Kaydediliyor..." : "Şifremi Kaydet ve Gir"}
          </button>
        </>
      )}

      {step === "enter" && (
        <>
          <input
            type="password"
            placeholder="Şifren"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            required
          />
          <button type="submit" disabled={loading} className={buttonClass}>
            {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
          </button>
          <p className="text-center text-xs font-semibold text-gray-400">
            Şifreni unuttuysan öğretmenine söyle, şifreni sıfırlasın.
          </p>
        </>
      )}
    </form>
  );
}
