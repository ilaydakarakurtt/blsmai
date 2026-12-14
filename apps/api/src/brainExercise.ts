import { Router } from "express";
import { ExerciseCategory } from "../generated/prisma/client";
import { prisma } from "./prisma";
import { requireAuth, AuthRequest } from "./middleware";
import { generateExerciseQuestions } from "./ai";

export const brainExerciseRouter = Router();

// Arka planda sessizce havuzu dolduran yardımcı fonksiyon
async function replenishPoolInBackground(category: ExerciseCategory, batchSize = 10) {
  try {
    const freshQuestions = await generateExerciseQuestions(category, batchSize);
    if (Array.isArray(freshQuestions) && freshQuestions.length > 0) {
      await prisma.exercisePoolItem.createMany({
        data: freshQuestions.map((q) => ({
          category,
          question: q as any,
        })),
      });
    }
  } catch (err) {
    // Arka plan hatası kullanıcıyı etkilemez, sadece loglanır
    console.warn("[ExercisePool] Arka plan üretim uyarısı:", err);
  }
}

// Kategoriye göre soru üret (Önce havuzdan sun, yoksa Gemini'den üret ve havuza ekle)
brainExerciseRouter.post("/generate", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { category, count } = req.body;
    if (!category) return res.status(400).json({ error: "Kategori gerekli" });

    const requestedCount = Number(count ?? 5);
    const studentId = req.userId!;
    const validCategory = category as ExerciseCategory;

    try {
      // 1. Öğrencinin daha önce görmediği havuz sorularını getir
      const unseenItems = await prisma.exercisePoolItem.findMany({
        where: {
          category: validCategory,
          seenBy: {
            none: { studentId },
          },
        },
        orderBy: { usageCount: "asc" },
        take: requestedCount,
      });

      // 2. Havuzda yeterli soru varsa API çağırmadan anında dön
      if (unseenItems.length >= requestedCount) {
        const selectedIds = unseenItems.map((item) => item.id);

        // Görüldü kaydı ekle ve kullanım sayacını artır
        await prisma.$transaction([
          prisma.studentExerciseHistory.createMany({
            data: selectedIds.map((exerciseId) => ({
              studentId,
              exerciseId,
            })),
            skipDuplicates: true,
          }),
          prisma.exercisePoolItem.updateMany({
            where: { id: { in: selectedIds } },
            data: { usageCount: { increment: 1 } },
          }),
        ]);

        // Kalan görülmemiş soru sayısı 15'in altına düştüyse arka planda havuzu besle
        const remainingCount = await prisma.exercisePoolItem.count({
          where: {
            category: validCategory,
            seenBy: { none: { studentId } },
          },
        });

        if (remainingCount < 15) {
          void replenishPoolInBackground(validCategory, 10);
        }

        return res.json({
          questions: unseenItems.map((item) => item.question),
        });
      }
    } catch (poolError) {
      // Havuz sorgusunda beklenmedik bir hata olursa akışı bozmadan doğrudan Gemini'ye geç
      console.error("[ExercisePool] Havuz okuma hatası, canlı üretime geçiliyor:", poolError);
    }

    // 3. Havuzda yeterli yeni soru yoksa (Cold Start): Gemini'den üret
    const questions = await generateExerciseQuestions(category, requestedCount);

    // Üretilen soruları havuza kaydet ve öğrenci için görüldü işaretle
    if (Array.isArray(questions) && questions.length > 0) {
      try {
        for (const q of questions) {
          await prisma.exercisePoolItem.create({
            data: {
              category: validCategory,
              question: q as any,
              usageCount: 1,
              seenBy: {
                create: { studentId },
              },
            },
          });
        }
        // Bir sonraki oturum için arka planda 10 soru daha hazırla
        void replenishPoolInBackground(validCategory, 10);
      } catch (saveError) {
        console.error("[ExercisePool] Havuza kaydetme hatası:", saveError);
      }
    }

    res.json({ questions });
  } catch (e: any) {
    console.error("Soru üretme hatası:", e);
    const msg = String(e?.message ?? "");
    if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
      return res.status(429).json({
        error: "Yapay zeka günlük kullanım sınırına ulaştı. Lütfen daha sonra tekrar dene.",
      });
    }
    if (msg.includes("UNAVAILABLE") || msg.includes("503")) {
      return res.status(503).json({
        error: "Yapay zeka şu an çok yoğun. Birkaç saniye sonra tekrar dene.",
      });
    }
    res.status(400).json({ error: e.message });
  }
});

// Öğrenci egzersizi tamamlayınca sonucu kaydet (Değişmedi)
brainExerciseRouter.post("/submit", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { category, correctCount, totalQuestions } = req.body;
    if (!category || correctCount === undefined || !totalQuestions) {
      return res.status(400).json({ error: "Eksik bilgi" });
    }

    const score = Math.round((correctCount / totalQuestions) * 100);

    const session = await prisma.brainExerciseSession.create({
      data: {
        studentId: req.userId!,
        category,
        score,
        correctCount,
        totalQuestions,
      },
    });

    res.json(session);
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Öğrencinin geçmiş sonuçlarını listele (Değişmedi)
brainExerciseRouter.get("/mine", requireAuth, async (req: AuthRequest, res) => {
  const sessions = await prisma.brainExerciseSession.findMany({
    where: { studentId: req.userId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  res.json(sessions);
});