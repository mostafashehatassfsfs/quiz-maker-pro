import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt.js";
import { teachersRepo } from "../db/repositories.js";

export interface AuthRequest extends Request {
  teacher?: any;
  student?: { id: string; role: string; teacherId: string };
  tokenType?: "teacher" | "student";
}

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)
);

export function isAdmin(email: string): boolean {
  return ADMIN_EMAILS.has(email.toLowerCase().trim());
}

export async function authenticateTeacher(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "لا يوجد توكن" });
  }
  const token = header.slice(7);
  const decoded = verifyToken<{ id: string; role: string }>(token);
  if (!decoded || decoded.role !== "teacher") {
    return res.status(401).json({ error: "توكن غير صالح" });
  }
  const teacher = await teachersRepo.findById(decoded.id);
  if (!teacher) {
    return res.status(401).json({ error: "المستخدم غير موجود" });
  }
  req.teacher = teacher;
  req.tokenType = "teacher";
  next();
}

export async function authenticateStudent(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "لا يوجد توكن" });

  const token = header.slice(7);
  const decoded = verifyToken<{ id: string; role: string; teacherId: string }>(token);
  if (!decoded || decoded.role !== "student") return res.status(401).json({ error: "توكن غير صالح" });

  req.student = decoded;
  req.tokenType = "student";
  next();
}
