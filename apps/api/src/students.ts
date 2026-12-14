import { Router } from "express";
import { prisma } from "./prisma";
import { requireAuth, requireTeacher, AuthRequest } from "./middleware";
import { formatKey, generateKey } from "./studentKeys";

export const studentsRouter = Router();

async function uniqueKey(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const key = generateKey();
    const exists = await prisma.user.findUnique({ where: { studentKey: key } });
    if (!exists) return key;
  }
  throw new Error("Benzersiz anahtar üretilemedi, tekrar dene");
}

// Öğretmen bir ya da birden fazla öğrenci ekler (her isim için özel anahtar üretilir)
studentsRouter.post("/bulk", requireAuth, requireTeacher, async (req: AuthRequest, res) => {
  try {
    const { names, classroomId } = req.body ?? {};
    if (!Array.isArray(names)) {
      return res.status(400).json({ error: "names dizisi gerekli" });
    }

    const cleanNames: string[] = names
      .filter((n: unknown): n is string => typeof n === "string")
      .map((n) => n.trim().replace(/\s+/g, " "))
      .filter((n) => n.length > 0);

    if (cleanNames.length === 0) {
      return res.status(400).json({ error: "En az bir öğrenci adı yaz" });
    }
    if (cleanNames.length > 100) {
      return res.status(400).json({ error: "Tek seferde en fazla 100 öğrenci eklenebilir" });
    }

    let classroom: { id: string } | null = null;
    if (classroomId) {
      classroom = await prisma.classroom.findFirst({
        where: { id: classroomId, ownerId: req.userId },
        select: { id: true },
      });
      if (!classroom) return res.status(404).json({ error: "Sınıf bulunamadı" });
    }

    const created: { id: string; name: string; key: string }[] = [];

    for (const name of cleanNames) {
      const key = await uniqueKey();

      const student = await prisma.user.create({
        data: {
          name,
          role: "STUDENT",
          studentKey: key,
          createdById: req.userId!,
        },
      });

      if (classroom) {
        await prisma.classroom.update({
          where: { id: classroom.id },
          data: { students: { connect: { id: student.id } } },
        });
      }

      created.push({ id: student.id, name: student.name, key: formatKey(key) });
    }

    res.json({ students: created });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Öğrenci şifresini unuttuysa: şifre silinir, öğrenci anahtarıyla yeniden belirler
studentsRouter.post(
  "/:id/reset-password",
  requireAuth,
  requireTeacher,
  async (req: AuthRequest, res) => {
    try {
      const student = await prisma.user.findFirst({
        where: {
          id: req.params.id as string,
          role: "STUDENT",
          createdById: req.userId,
        },
      });
      if (!student) return res.status(404).json({ error: "Öğrenci bulunamadı" });

      await prisma.user.update({
        where: { id: student.id },
        data: { password: null },
      });

      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  }
);