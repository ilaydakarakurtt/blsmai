import { Router } from "express";
import type { Response } from "express";
import { prisma } from "./prisma";
import { requireAuth, AuthRequest } from "./middleware";
import { categoryLabel, generateExamQuestions } from "./examAi";
import type { ExamQuestion } from "./examAi";

export const examsRouter = Router();

const GRADES = [1, 2, 3];
const QUESTION_COUNT = 20;
const configuredMinutes = Number(process.env.EXAM_DURATION_MINUTES);
const DURATION_MINUTES = configuredMinutes > 0 ? configuredMinutes : 30;
const TIME_LIMIT_SEC = Math.round(DURATION_MINUTES * 60);

function parseGrade(value: unknown): number | null {
  const grade = Number(value);
  return GRADES.includes(grade) ? grade : null;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function readQuestions(json: unknown): ExamQuestion[] {
  return Array.isArray(json) ? (json as ExamQuestion[]) : [];
}

function readAnswers(json: unknown, length: number): (number | null)[] {
  const list: unknown[] = Array.isArray(json) ? json : [];
  return Array.from({ length }, (_, i) => {
    const v = list[i];
    return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 4 ? v : null;
  });
}

function percentOf(correct: number, total: number): number {
  return total > 0 ? Math.round((correct / total) * 100) : 0;
}

function sendAiError(res: Response, e: any) {
  console.error("Sınav hatası:", e);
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
  return res.status(400).json({ error: e?.message ?? "Bir hata oluştu" });
}

// Aynı sınıf için aynı anda yeni set isteyenler tek bir Gemini çağrısını paylaşır
const inflight = new Map<number, Promise<string>>();

function createExamSet(grade: number): Promise<string> {
  const existing = inflight.get(grade);
  if (existing) return existing;

  const promise = (async () => {
    const questions = await generateExamQuestions(grade, QUESTION_COUNT);
    const set = await prisma.examSet.create({
      data: { grade, questions: questions as any },
    });
    return set.id;
  })();

  inflight.set(grade, promise);
  const clear = () => {
    inflight.delete(grade);
  };
  promise.then(clear, clear);
  return promise;
}

interface AttemptForReport {
  id: string;
  grade: number;
  timeLimitSec: number;
  startedAt: Date;
  finishedAt: Date | null;
  answers: unknown;
  timedOut: boolean;
}

function buildReport(attempt: AttemptForReport, questions: ExamQuestion[]) {
  const answers = readAnswers(attempt.answers, questions.length);
  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  const categories = new Map<
    string,
    { key: string; label: string; total: number; correct: number }
  >();

  const items = questions.map((q, index) => {
    const selected = answers[index];
    const isCorrect = selected !== null && selected === q.correctIndex;

    if (selected === null) blankCount++;
    else if (isCorrect) correctCount++;
    else wrongCount++;

    const cat = categories.get(q.category) ?? {
      key: q.category,
      label: categoryLabel(q.category),
      total: 0,
      correct: 0,
    };
    cat.total++;
    if (isCorrect) cat.correct++;
    categories.set(q.category, cat);

    return {
      index,
      text: q.text,
      visual: q.visual,
      options: q.options,
      category: q.category,
      categoryLabel: categoryLabel(q.category),
      selected,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      isCorrect,
    };
  });

  const finishedAt = attempt.finishedAt ?? new Date();
  const usedSec = Math.min(
    attempt.timeLimitSec,
    Math.max(0, Math.round((finishedAt.getTime() - attempt.startedAt.getTime()) / 1000))
  );

  return {
    attemptId: attempt.id,
    grade: attempt.grade,
    questionCount: questions.length,
    correctCount,
    wrongCount,
    blankCount,
    percent: percentOf(correctCount, questions.length),
    timeLimitSec: attempt.timeLimitSec,
    usedSec,
    timedOut: attempt.timedOut,
    startedAt: attempt.startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    categories: Array.from(categories.values()),
    questions: items,
  };
}

// Sınıf seçim ekranı: ayarlar, her sınıfın özeti, devam eden sınav ve geçmiş
examsRouter.get("/overview", requireAuth, async (req: AuthRequest, res) => {
  try {
    const attempts = await prisma.examAttempt.findMany({
      where: { userId: req.userId! },
      orderBy: { startedAt: "desc" },
      take: 200,
    });

    const finished = attempts.filter((a) => a.finishedAt !== null);
    const percentFor = (a: (typeof attempts)[number]) =>
      percentOf(
        a.correctCount ?? 0,
        (a.correctCount ?? 0) + (a.wrongCount ?? 0) + (a.blankCount ?? 0)
      );

    const grades = GRADES.map((grade) => {
      const list = finished.filter((a) => a.grade === grade);
      return {
        grade,
        attemptCount: list.length,
        bestPercent: list.length > 0 ? Math.max(...list.map(percentFor)) : null,
        lastPercent: list.length > 0 ? percentFor(list[0]) : null,
      };
    });

    const cutoff = Date.now() - TIME_LIMIT_SEC * 1000;
    const running = attempts.find(
      (a) => a.finishedAt === null && a.startedAt.getTime() > cutoff
    );

    res.json({
      questionCount: QUESTION_COUNT,
      durationMinutes: DURATION_MINUTES,
      grades,
      running: running
        ? {
            attemptId: running.id,
            grade: running.grade,
            startedAt: running.startedAt.toISOString(),
            timeLimitSec: running.timeLimitSec,
          }
        : null,
      history: finished.slice(0, 10).map((a) => ({
        id: a.id,
        grade: a.grade,
        percent: percentFor(a),
        correctCount: a.correctCount ?? 0,
        wrongCount: a.wrongCount ?? 0,
        blankCount: a.blankCount ?? 0,
        timedOut: a.timedOut,
        finishedAt: (a.finishedAt as Date).toISOString(),
      })),
    });
  } catch (e: any) {
    console.error("Sınav özeti hatası:", e);
    res.status(500).json({ error: "Bir hata oluştu, tekrar dene" });
  }
});

// Sınavı başlat: devam eden varsa onu sürdürür, yoksa yeni bir sınav (set) seçer
examsRouter.post("/start", requireAuth, async (req: AuthRequest, res) => {
  try {
    const grade = parseGrade(req.body?.grade);
    if (!grade) return res.status(400).json({ error: "Geçerli bir sınıf seç" });

    const userId = req.userId!;

    const running = await prisma.examAttempt.findFirst({
      where: {
        userId,
        grade,
        finishedAt: null,
        startedAt: { gt: new Date(Date.now() - TIME_LIMIT_SEC * 1000) },
      },
      orderBy: { startedAt: "desc" },
    });
    if (running) return res.json({ attemptId: running.id, resumed: true });

    // Bu öğrencinin daha önce çözmediği bir set var mı?
    const unseen = await prisma.examSet.findMany({
      where: { grade, attempts: { none: { userId } } },
      select: { id: true },
      take: 20,
    });

    let examSetId: string | null = unseen.length > 0 ? pickRandom(unseen).id : null;

    if (!examSetId) {
      try {
        examSetId = await createExamSet(grade);
      } catch (e) {
        // Yeni set üretilemedi (kota / yoğunluk): daha önce çözdüğü bir sınavı tekrar ver
        const all = await prisma.examSet.findMany({
          where: { grade },
          select: { id: true },
          take: 50,
        });
        if (all.length === 0) throw e;
        console.log("Yeni sınav üretilemedi, mevcut bir set tekrar veriliyor");
        examSetId = pickRandom(all).id;
      }
    }

    const attempt = await prisma.examAttempt.create({
      data: { userId, examSetId, grade, timeLimitSec: TIME_LIMIT_SEC },
    });

    res.json({ attemptId: attempt.id, resumed: false });
  } catch (e: any) {
    sendAiError(res, e);
  }
});

// Devam eden sınavın soruları (doğru cevaplar GÖNDERİLMEZ)
examsRouter.get("/attempts/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const attempt = await prisma.examAttempt.findFirst({
      where: { id: req.params.id as string, userId: req.userId! },
      include: { examSet: true },
    });
    if (!attempt) return res.status(404).json({ error: "Sınav bulunamadı" });

    if (attempt.finishedAt) return res.json({ finished: true, id: attempt.id });

    const questions = readQuestions(attempt.examSet.questions);
    const sameSetBefore = await prisma.examAttempt.count({
      where: {
        userId: req.userId!,
        examSetId: attempt.examSetId,
        id: { not: attempt.id },
      },
    });

    res.json({
      finished: false,
      id: attempt.id,
      grade: attempt.grade,
      timeLimitSec: attempt.timeLimitSec,
      startedAt: attempt.startedAt.toISOString(),
      serverNow: new Date().toISOString(),
      isRepeat: sameSetBefore > 0,
      questions: questions.map((q) => ({
        text: q.text,
        visual: q.visual,
        options: q.options,
        category: q.category,
        categoryLabel: categoryLabel(q.category),
      })),
    });
  } catch (e: any) {
    console.error("Sınav getirme hatası:", e);
    res.status(500).json({ error: "Bir hata oluştu, tekrar dene" });
  }
});

// Sınavı bitir: cevapları değerlendirir ve raporu döndürür
examsRouter.post("/attempts/:id/submit", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { answers } = req.body ?? {};
    if (!Array.isArray(answers)) {
      return res.status(400).json({ error: "answers dizisi gerekli" });
    }

    const attempt = await prisma.examAttempt.findFirst({
      where: { id: req.params.id as string, userId: req.userId! },
      include: { examSet: true },
    });
    if (!attempt) return res.status(404).json({ error: "Sınav bulunamadı" });

    const questions = readQuestions(attempt.examSet.questions);

    // Zaten bitmişse aynı raporu döndür (çift gönderim sorun olmasın)
    if (attempt.finishedAt) return res.json(buildReport(attempt, questions));

    const cleanAnswers = readAnswers(answers, questions.length);
    const finishedAt = new Date();
    const elapsedMs = finishedAt.getTime() - attempt.startedAt.getTime();
    const timedOut = elapsedMs >= attempt.timeLimitSec * 1000 - 2000;

    const report = buildReport(
      { ...attempt, finishedAt, answers: cleanAnswers, timedOut },
      questions
    );

    await prisma.examAttempt.update({
      where: { id: attempt.id },
      data: {
        finishedAt,
        answers: cleanAnswers as any,
        correctCount: report.correctCount,
        wrongCount: report.wrongCount,
        blankCount: report.blankCount,
        timedOut,
      },
    });

    res.json(report);
  } catch (e: any) {
    console.error("Sınav bitirme hatası:", e);
    res.status(500).json({ error: "Bir hata oluştu, tekrar dene" });
  }
});

// Bitmiş bir sınavın raporu
examsRouter.get("/attempts/:id/report", requireAuth, async (req: AuthRequest, res) => {
  try {
    const attempt = await prisma.examAttempt.findFirst({
      where: { id: req.params.id as string, userId: req.userId! },
      include: { examSet: true },
    });
    if (!attempt) return res.status(404).json({ error: "Sınav bulunamadı" });
    if (!attempt.finishedAt) {
      return res.status(400).json({ error: "Bu sınav henüz bitmedi" });
    }

    res.json(buildReport(attempt, readQuestions(attempt.examSet.questions)));
  } catch (e: any) {
    console.error("Rapor hatası:", e);
    res.status(500).json({ error: "Bir hata oluştu, tekrar dene" });
  }
});