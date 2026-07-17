import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { teachersRepo } from "../db/repositories.js";
import { signToken } from "../utils/jwt.js";
import { authenticateTeacher, AuthRequest, isAdmin } from "../middleware/auth.js";

const router = Router();
const uuid = () => crypto.randomUUID();

const registerSchema = z.object({
  name: z.string().min(1, "الاسم مطلوب"),
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  password: z.string().min(6, "كلمة المرور 6 أحرف على الأقل"),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/register", async (req: Request, res: Response) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await teachersRepo.findByEmail(data.email);
    if (existing) return res.status(409).json({ error: "البريد الإلكتروني مستخدم بالفعل" });

    const hash = await bcrypt.hash(data.password, 10);
    const teacher = await teachersRepo.create({
      id: uuid(), name: data.name, email: data.email, password_hash: hash,
    });
    const token = signToken({ id: teacher.id, role: "teacher" });
    res.json({ token, teacher: { id: teacher.id, name: teacher.name, email: teacher.email } });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    console.error("Register error:", err);
    res.status(500).json({ error: "حدث خطأ أثناء التسجيل" });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const data = loginSchema.parse(req.body);
    const teacher = await teachersRepo.findByEmail(data.email);
    if (!teacher) return res.status(401).json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });

    const match = await bcrypt.compare(data.password, teacher.password_hash);
    if (!match) return res.status(401).json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });

    const token = signToken({ id: teacher.id, role: "teacher" });
    res.json({
      token,
      teacher: {
        id: teacher.id, name: teacher.name, email: teacher.email,
        isAdmin: isAdmin(teacher.email),
        subscription_status: teacher.subscription_status,
        token_balance: teacher.token_balance,
      },
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    console.error("Login error:", err);
    res.status(500).json({ error: "حدث خطأ أثناء تسجيل الدخول" });
  }
});

router.get("/me", authenticateTeacher, (req: AuthRequest, res: Response) => {
  const t = req.teacher;
  res.json({
    id: t.id, name: t.name, email: t.email,
    isAdmin: isAdmin(t.email),
    subscription_status: t.subscription_status,
    token_balance: t.token_balance,
    country: t.country,
  });
});

export default router;
