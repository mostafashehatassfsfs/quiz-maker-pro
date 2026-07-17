import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { authenticateStudent, AuthRequest } from "../middleware/auth.js";
import { signToken } from "../utils/jwt.js";
import { quizzesRepo, attemptsRepo } from "../db/repositories.js";
import { query } from "../db/pool.js";

const router = Router();
const uuid = () => crypto.randomUUID();

router.post("/login", async (req, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "البريد الإلكتروني وكلمة المرور مطلوبان" });

  const { rows } = await query("SELECT * FROM students WHERE email = $1", [email.toLowerCase().trim()]);
  const student = rows[0];
  if (!student) return res.status(401).json({ error: "بيانات الدخول غير صحيحة" });

  if (!(await bcrypt.compare(password, student.password_hash))) {
    return res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
  }

  const token = signToken({ id: student.id, role: "student", teacherId: student.teacher_id }, "7d");
  res.json({
    token,
    student: {
      id: student.id, name: student.name, email: student.email,
      class_id: student.class_id, section_id: student.section_id,
    },
  });
});

// Public quiz access (no auth)
router.get("/quiz/:id", async (req, res: Response) => {
  const quiz = await quizzesRepo.findById(req.params.id);
  if (!quiz) return res.status(404).json({ error: "الاختبار غير موجود" });
  res.json({
    id: quiz.id, title: quiz.title, duration_minutes: quiz.duration_minutes, questions: quiz.questions,
  });
});

router.post("/quiz/:id/submit", async (req, res: Response) => {
  const quiz = await quizzesRepo.findById(req.params.id);
  if (!quiz) return res.status(404).json({ error: "الاختبار غير موجود" });

  const { student_name, answers, time_taken_seconds, student_id, class_id, teacher_id } = req.body;
  if (!student_name || !answers) return res.status(400).json({ error: "بيانات ناقصة" });

  const questions: any[] = quiz.questions;
  let score = 0;
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const userAns = answers[i];
    if (q.type === "true_false") {
      if (String(userAns) === String(q.correctAnswer)) score++;
    } else if (q.type === "mcq") {
      if (String(userAns) === String(q.correctOptionIndex)) score++;
    } else if (q.type === "multi_select") {
      const correct = (Array.isArray(q.correctAnswers) ? [...q.correctAnswers] : []).sort();
      const user = (Array.isArray(userAns) ? [...userAns] : []).sort();
      if (JSON.stringify(correct) === JSON.stringify(user)) score++;
    } else if (q.type === "short_answer") {
      if ((userAns || "").toString().trim().toLowerCase() === (q.correctAnswer || "").toString().trim().toLowerCase()) score++;
    }
  }

  const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
  const attempt = await attemptsRepo.create({
    id: uuid(),
    teacher_id: teacher_id || quiz.teacher_id,
    quiz_id: quiz.id,
    quiz_title: quiz.title,
    student_name,
    student_id: student_id || null,
    class_id: class_id || null,
    duration_minutes_allotted: quiz.duration_minutes,
    score,
    total_questions: questions.length,
    percentage,
    time_taken_seconds: time_taken_seconds || 0,
    answers,
  });

  res.json({ id: attempt.id, score, total: questions.length, percentage });
});

// Protected student routes
router.use(authenticateStudent);

router.get("/attempts", async (req: AuthRequest, res: Response) => {
  const { rows } = await query(
    "SELECT * FROM attempts WHERE student_id = $1 ORDER BY date_taken DESC",
    [req.student!.id]
  );
  res.json(rows);
});

export default router;
