import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import { prisma } from "./prisma";

const JWT_SECRET = process.env.JWT_SECRET!;

export interface AuthRequest extends Request {
  userId?: string;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token gerekli" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ error: "Geçersiz token" });
  }
}

// Sadece öğretmen (ya da admin) hesapları geçebilir. requireAuth'tan SONRA kullanılır.
export async function requireTeacher(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || user.role === "STUDENT") {
      res.status(403).json({ error: "Bu işlem için öğretmen hesabı gerekli" });
      return;
    }
    next();
  } catch {
    res.status(500).json({ error: "Bir hata oluştu, tekrar dene" });
  }
}