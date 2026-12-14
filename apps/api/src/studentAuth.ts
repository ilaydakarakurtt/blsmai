import { Router } from "express";
import type { Request } from "express";
import bcrypt from "bcrypt";
import { prisma } from "./prisma";
import { generateToken } from "./auth";
import { KEY_LENGTH, normalizeKey, normalizeName } from "./studentKeys";

export const studentAuthRouter = Router();

const MIN_PASSWORD_LENGTH = 4;
const WRONG_CREDENTIALS = "Ad soyad veya öğrenci anahtarı hatalı";
const TOO_MANY = "Çok fazla hatalı deneme yaptın. Birkaç dakika sonra tekrar dene.";
const SERVER_ERROR = "Bir hata oluştu, tekrar dene";

// Basit deneme sınırlayıcı: aynı kişi + aynı anahtar için art arda hatalı denemeleri sınırlar
const failures = new Map<string, { count: number; resetAt: number }>();
const MAX_FAILURES = 10;
const WINDOW_MS = 10 * 60 * 1000;

function limiterId(req: Request): string {
  const rawKey = typeof req.body?.key === "string" ? req.body.key : "";
  return `${req.ip}|${normalizeKey(rawKey)}`;
}

function isBlocked(id: string): boolean {
  const entry = failures.get(id);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    failures.delete(id);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

function recordFailure(id: string): void {
  const now = Date.now();
  const entry = failures.get(id);
  if (!entry || now > entry.resetAt) {
    failures.set(id, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailures(id: string): void {
  failures.delete(id);
}

// Anahtar + ad soyad eşleşiyorsa öğrenciyi döndürür
async function findStudent(name: unknown, key: unknown) {
  if (typeof name !== "string" || typeof key !== "string") return null;

  const normalizedKey = normalizeKey(key);
  if (normalizedKey.length !== KEY_LENGTH) return null;

  const user = await prisma.user.findUnique({ where: { studentKey: normalizedKey } });
  if (!user || user.role !== "STUDENT") return null;
  if (normalizeName(user.name) !== normalizeName(name)) return null;

  return user;
}

// 1. adım: ad soyad + anahtar doğru mu, şifre belirlenmiş mi?
studentAuthRouter.post("/check", async (req, res) => {
  const id = limiterId(req);
  if (isBlocked(id)) return res.status(429).json({ error: TOO_MANY });

  try {
    const { name, key } = req.body ?? {};
    const user = await findStudent(name, key);
    if (!user) {
      recordFailure(id);
      return res.status(401).json({ error: WRONG_CREDENTIALS });
    }

    res.json({
      status: user.password ? "HAS_PASSWORD" : "NEEDS_PASSWORD",
      name: user.name,
    });
  } catch {
    res.status(500).json({ error: SERVER_ERROR });
  }
});

// İlk giriş: öğrenci kendi şifresini belirler
studentAuthRouter.post("/activate", async (req, res) => {
  const id = limiterId(req);
  if (isBlocked(id)) return res.status(429).json({ error: TOO_MANY });

  try {
    const { name, key, password } = req.body ?? {};
    const user = await findStudent(name, key);
    if (!user) {
      recordFailure(id);
      return res.status(401).json({ error: WRONG_CREDENTIALS });
    }

    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
      return res
        .status(400)
        .json({ error: `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı` });
    }

    const hash = await bcrypt.hash(password, 10);

    // Sadece şifresi hâlâ boşsa yaz (aynı anda iki istek gelirse ikincisi geçmez)
    const updated = await prisma.user.updateMany({
      where: { id: user.id, password: null },
      data: { password: hash },
    });
    if (updated.count === 0) {
      return res
        .status(400)
        .json({ error: "Bu hesabın şifresi zaten belirlenmiş. Şifrenle giriş yap." });
    }

    clearFailures(id);
    res.json({ token: generateToken(user.id) });
  } catch {
    res.status(500).json({ error: SERVER_ERROR });
  }
});

// Sonraki girişler: ad soyad + anahtar + şifre
studentAuthRouter.post("/login", async (req, res) => {
  const id = limiterId(req);
  if (isBlocked(id)) return res.status(429).json({ error: TOO_MANY });

  try {
    const { name, key, password } = req.body ?? {};
    const user = await findStudent(name, key);
    if (!user) {
      recordFailure(id);
      return res.status(401).json({ error: WRONG_CREDENTIALS });
    }

    if (!user.password) {
      return res.status(400).json({ error: "Önce şifreni belirlemelisin" });
    }

    const valid = typeof password === "string" && (await bcrypt.compare(password, user.password));
    if (!valid) {
      recordFailure(id);
      return res.status(401).json({ error: "Şifre hatalı" });
    }

    clearFailures(id);
    res.json({ token: generateToken(user.id) });
  } catch {
    res.status(500).json({ error: SERVER_ERROR });
  }
});