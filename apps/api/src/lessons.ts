import { Router } from "express";
import { prisma } from "./prisma";
import { requireAuth, AuthRequest } from "./middleware";
import { findTopic, getCurriculumView } from "./curriculum";
import { generateLesson } from "./lessonAi";
import type { LessonContent } from "./lessonAi";

export const lessonsRouter = Router();

// Aynı konu için aynı anda gelen istekler tek bir Gemini çağrısını paylaşır
const inflight = new Map<string, Promise<LessonContent>>();

// Bir dersin sınıf ve konu listesi
lessonsRouter.get("/:subject", requireAuth, (req: AuthRequest, res) => {
  const view = getCurriculumView(req.params.subject as string);
  if (!view) return res.status(404).json({ error: "Ders bulunamadı" });
  res.json(view);
});

// Bir konunun anlatımını ve sorularını getir. Daha önce üretildiyse kayıtlı halini verir.
lessonsRouter.post("/generate", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { subject, grade, topicId, force } = req.body ?? {};
    const subjectSlug = String(subject);
    const gradeNum = Number(grade);
    const topicKey = String(topicId);

    const found = findTopic(subjectSlug, gradeNum, topicKey);
    if (!found) return res.status(404).json({ error: "Konu bulunamadı" });

    const where = {
      subject_grade_topicId: { subject: subjectSlug, grade: gradeNum, topicId: topicKey },
    };

    if (force === true) {
      // Yeniden üretme sadece öğretmenlere açık
      const user = await prisma.user.findUnique({ where: { id: req.userId } });
      if (!user || user.role === "STUDENT") {
        return res.status(403).json({ error: "Bu işlem için öğretmen hesabı gerekli" });
      }
    } else {
      const cached = await prisma.lesson.findUnique({ where });
      if (cached) {
        return res.json({
          lesson: cached.content as unknown as LessonContent,
          topic: found.title,
          cached: true,
        });
      }
    }

    const key = `${subjectSlug}|${gradeNum}|${topicKey}`;
    let pending = inflight.get(key);

    if (!pending) {
      pending = (async () => {
        const content = await generateLesson(found.subjectLabel, gradeNum, found.title);
        await prisma.lesson.upsert({
          where,
          create: {
            subject: subjectSlug,
            grade: gradeNum,
            topicId: topicKey,
            content: content as any,
          },
          update: { content: content as any },
        });
        return content;
      })();

      inflight.set(key, pending);
      const clear = () => {
        inflight.delete(key);
      };
      pending.then(clear, clear);
    }

    const lesson = await pending;
    res.json({ lesson, topic: found.title, cached: false });
  } catch (e: any) {
    console.error("Ders üretme hatası:", e);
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