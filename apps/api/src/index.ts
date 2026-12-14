import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { prisma } from "./prisma";
import { register, login } from "./auth";
import { quizRouter } from "./quiz";
import { gameRouter } from "./game";
import { classroomRouter } from "./classroom";
import { assignmentRouter } from "./assignment";
import { brainExerciseRouter } from "./brainExercise";
import { lessonsRouter } from "./lessons";
import { examsRouter } from "./exams";
import { studentAuthRouter } from "./studentAuth";
import { studentsRouter } from "./students";
import { registerGameSocket } from "./gameSocket";
import { formatKey } from "./studentKeys";

const app = express();
app.use(cors());
app.use(express.json());

// Öğretmen kaydı (öğrenci hesapları öğretmen tarafından oluşturulur)
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password, name } = req.body ?? {};
    if (!email || !password || !name) {
      return res.status(400).json({ error: "Ad, e-posta ve şifre gerekli" });
    }
    const token = await register(email, password, name);
    res.json({ token });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Öğretmen girişi (e-posta + şifre)
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    const token = await login(email, password);
    res.json({ token });
  } catch (e: any) {
    res.status(401).json({ error: e.message });
  }
});

// Giriş yapmış kullanıcının bilgileri
app.get("/api/auth/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token gerekli" });
  }

  let userId: string;
  try {
    const payload = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET!) as {
      userId: string;
    };
    userId = payload.userId;
  } catch {
    return res.status(401).json({ error: "Geçersiz token" });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(401).json({ error: "Kullanıcı bulunamadı" });

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      studentKey: user.studentKey ? formatKey(user.studentKey) : null,
    });
  } catch {
    res.status(500).json({ error: "Bir hata oluştu, tekrar dene" });
  }
});

app.use("/api/auth/student", studentAuthRouter);
app.use("/api/students", studentsRouter);
app.use("/api/quizzes", quizRouter);
app.use("/api/game", gameRouter);
app.use("/api/classrooms", classroomRouter);
app.use("/api/assignments", assignmentRouter);
app.use("/api/brain-exercises", brainExerciseRouter);
app.use("/api/lessons", lessonsRouter);
app.use("/api/exams", examsRouter);

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
});

registerGameSocket(io);

httpServer.listen(4000, () => console.log("API çalışıyor: http://localhost:4000"));