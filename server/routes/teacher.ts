import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { authenticateTeacher, AuthRequest, isAdmin } from "../middleware/auth.js";
import {
  categoriesRepo, subcategoriesRepo, quizzesRepo, classesRepo,
  sectionsRepo, studentsRepo, attemptsRepo, pendingRegRepo,
  leaderboardRepo, sourcesRepo, teachersRepo,
} from "../db/repositories.js";
import {
  cachedCategories, cachedQuizzes, cachedClasses,
  cachedLeaderboard, cachedAttempts, cachedPlans,
} from "../cache/cachedRepos.js";
import { query } from "../db/pool.js";

const router = Router();
const uuid = () => crypto.randomUUID();
router.use(authenticateTeacher);

// ─── Categories ─────────────────────────────────────────────
router.get("/categories", async (req: AuthRequest, res: Response) => {
  const data = await cachedCategories.findByTeacher(req.teacher.id);
  res.json(data);
});

router.post("/categories", async (req: AuthRequest, res: Response) => {
  if (!req.body.name) return res.status(400).json({ error: "اسم التصنيف مطلوب" });
  const cat = await categoriesRepo.create({ id: uuid(), teacher_id: req.teacher.id, ...req.body });
  await cachedCategories.invalidate(req.teacher.id);
  res.json(cat);
});

router.put("/categories/:id", async (req: AuthRequest, res: Response) => {
  await categoriesRepo.update(req.params.id, req.body);
  await cachedCategories.invalidate(req.teacher.id);
  res.json({ success: true });
});

router.delete("/categories/:id", async (req: AuthRequest, res: Response) => {
  await categoriesRepo.delete(req.params.id);
  await cachedCategories.invalidate(req.teacher.id);
  res.json({ success: true });
});

// ─── Subcategories ──────────────────────────────────────────
router.post("/subcategories", async (req: AuthRequest, res: Response) => {
  if (!req.body.category_id || !req.body.name) return res.status(400).json({ error: "بيانات ناقصة" });
  const sub = await subcategoriesRepo.create({ id: uuid(), teacher_id: req.teacher.id, ...req.body });
  await cachedCategories.invalidate(req.teacher.id);
  res.json(sub);
});

router.put("/subcategories/:id", async (req: AuthRequest, res: Response) => {
  await subcategoriesRepo.update(req.params.id, req.body.name);
  await cachedCategories.invalidate(req.teacher.id);
  res.json({ success: true });
});

router.delete("/subcategories/:id", async (req: AuthRequest, res: Response) => {
  await subcategoriesRepo.delete(req.params.id);
  await cachedCategories.invalidate(req.teacher.id);
  res.json({ success: true });
});

// ─── Quizzes ────────────────────────────────────────────────
router.get("/quizzes", async (req: AuthRequest, res: Response) => {
  const quizzes = await cachedQuizzes.findByTeacher(req.teacher.id);
  res.json(quizzes);
});

router.get("/quizzes/:id", async (req: AuthRequest, res: Response) => {
  const quiz = await quizzesRepo.findById(req.params.id);
  if (!quiz || quiz.teacher_id !== req.teacher.id) return res.status(404).json({ error: "الاختبار غير موجود" });
  res.json(quiz);
});

router.post("/quizzes", async (req: AuthRequest, res: Response) => {
  const { title, category_id, subcategory_id, duration_minutes, questions } = req.body;
  if (!title || !category_id) return res.status(400).json({ error: "عنوان الاختبار والتصنيف مطلوبان" });
  const quiz = await quizzesRepo.create({
    id: uuid(), teacher_id: req.teacher.id, category_id,
    subcategory_id, title, duration_minutes: duration_minutes || 30, questions: questions || [],
  });
  await cachedQuizzes.invalidate(req.teacher.id);
  res.json(quiz);
});

router.delete("/quizzes/:id", async (req: AuthRequest, res: Response) => {
  const quiz = await quizzesRepo.findById(req.params.id);
  if (!quiz || quiz.teacher_id !== req.teacher.id) return res.status(404).json({ error: "الاختبار غير موجود" });
  await quizzesRepo.delete(req.params.id);
  await cachedQuizzes.invalidate(req.teacher.id);
  res.json({ success: true });
});

// ─── Classes + Sections ─────────────────────────────────────
router.get("/classes", async (req: AuthRequest, res: Response) => {
  const classes = await cachedClasses.findByTeacher(req.teacher.id);
  const result = [];
  for (const c of classes) {
    const sections = await sectionsRepo.findByClass(c.id);
    result.push({ ...c, sections });
  }
  res.json(result);
});

router.post("/classes", async (req: AuthRequest, res: Response) => {
  if (!req.body.name) return res.status(400).json({ error: "اسم الفصل مطلوب" });
  const cls = await classesRepo.create({ id: uuid(), teacher_id: req.teacher.id, name: req.body.name });
  await cachedClasses.invalidate(req.teacher.id);
  res.json(cls);
});

router.delete("/classes/:id", async (req: AuthRequest, res: Response) => {
  await classesRepo.delete(req.params.id);
  await cachedClasses.invalidate(req.teacher.id);
  res.json({ success: true });
});

router.post("/sections", async (req: AuthRequest, res: Response) => {
  if (!req.body.class_id || !req.body.name) return res.status(400).json({ error: "بيانات ناقصة" });
  const sec = await sectionsRepo.create({ id: uuid(), class_id: req.body.class_id, name: req.body.name });
  await cachedClasses.invalidate(req.teacher.id);
  res.json(sec);
});

router.delete("/sections/:id", async (req: AuthRequest, res: Response) => {
  await sectionsRepo.delete(req.params.id);
  await cachedClasses.invalidate(req.teacher.id);
  res.json({ success: true });
});

// ─── Students ───────────────────────────────────────────────
router.get("/students", async (req: AuthRequest, res: Response) => {
  const students = await studentsRepo.findByTeacher(req.teacher.id);
  res.json(students);
});

router.post("/students", async (req: AuthRequest, res: Response) => {
  const { name, email, password, class_id, section_id } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "بيانات ناقصة" });
  const hash = await bcrypt.hash(password, 10);
  const student = await studentsRepo.create({
    id: uuid(), teacher_id: req.teacher.id, name, email, password_hash: hash, class_id, section_id,
  });
  res.json(student);
});

router.delete("/students/:id", async (req: AuthRequest, res: Response) => {
  await studentsRepo.delete(req.params.id);
  res.json({ success: true });
});

// ─── Attempts ───────────────────────────────────────────────
router.get("/attempts", async (req: AuthRequest, res: Response) => {
  const attempts = await cachedAttempts.findByTeacher(req.teacher.id);
  res.json(attempts);
});

router.delete("/attempts/:id", async (req: AuthRequest, res: Response) => {
  await attemptsRepo.delete(req.params.id);
  await cachedAttempts.invalidate(req.teacher.id);
  res.json({ success: true });
});

// ─── Pending Registrations ──────────────────────────────────
router.get("/pending-registrations", async (req: AuthRequest, res: Response) => {
  res.json(await pendingRegRepo.findByTeacher(req.teacher.id));
});

router.post("/pending-registrations", async (req: AuthRequest, res: Response) => {
  const { name, email, class_id } = req.body;
  if (!name || !email) return res.status(400).json({ error: "بيانات ناقصة" });
  const reg = await pendingRegRepo.create({ id: uuid(), teacher_id: req.teacher.id, name, email, class_id });
  res.json(reg);
});

router.put("/pending-registrations/:id", async (req: AuthRequest, res: Response) => {
  await pendingRegRepo.updateStatus(req.params.id, req.body.status);
  res.json({ success: true });
});

router.delete("/pending-registrations/:id", async (req: AuthRequest, res: Response) => {
  await pendingRegRepo.delete(req.params.id);
  res.json({ success: true });
});

// ─── Leaderboard ────────────────────────────────────────────
router.get("/leaderboard", async (req: AuthRequest, res: Response) => {
  res.json(await cachedLeaderboard.findByTeacher(req.teacher.id));
});

router.post("/leaderboard", async (req: AuthRequest, res: Response) => {
  const { student_name, photo_url, achievement_text, score_label, sort_order } = req.body;
  if (!student_name) return res.status(400).json({ error: "اسم الطالب مطلوب" });
  const entry = await leaderboardRepo.create({
    id: uuid(), teacher_id: req.teacher.id, student_name, photo_url, achievement_text, score_label, sort_order,
  });
  await cachedLeaderboard.invalidate(req.teacher.id);
  res.json(entry);
});

router.put("/leaderboard/:id", async (req: AuthRequest, res: Response) => {
  await leaderboardRepo.update(req.params.id, req.body);
  await cachedLeaderboard.invalidate(req.teacher.id);
  res.json({ success: true });
});

router.delete("/leaderboard/:id", async (req: AuthRequest, res: Response) => {
  await leaderboardRepo.delete(req.params.id);
  await cachedLeaderboard.invalidate(req.teacher.id);
  res.json({ success: true });
});

// ─── Sources ────────────────────────────────────────────────
router.get("/sources", async (req: AuthRequest, res: Response) => {
  res.json(await sourcesRepo.findByTeacher(req.teacher.id));
});

router.post("/sources/image", async (req: AuthRequest, res: Response) => {
  if (!req.body.name || !req.body.file_url) return res.status(400).json({ error: "بيانات ناقصة" });
  const source = await sourcesRepo.create({
    id: uuid(), teacher_id: req.teacher.id,
    name: req.body.name, type: "image", file_type: req.body.file_type || "image/png",
    file_url: req.body.file_url,
  });
  res.json(source);
});

router.post("/sources", async (req: AuthRequest, res: Response) => {
  if (!req.body.name) return res.status(400).json({ error: "الاسم مطلوب" });
  const source = await sourcesRepo.create({ id: uuid(), teacher_id: req.teacher.id, ...req.body });
  res.json(source);
});

router.delete("/sources/:id", async (req: AuthRequest, res: Response) => {
  await sourcesRepo.delete(req.params.id);
  res.json({ success: true });
});

// ─── Plans ──────────────────────────────────────────────────
router.get("/plans", async (_req: AuthRequest, res: Response) => {
  res.json(await cachedPlans.findAll());
});

// ─── Stats ──────────────────────────────────────────────────
router.get("/stats", async (req: AuthRequest, res: Response) => {
  const tid = req.teacher.id;
  const [q, s, a] = await Promise.all([
    query("SELECT COUNT(*)::int AS count FROM quizzes WHERE teacher_id = $1", [tid]),
    query("SELECT COUNT(*)::int AS count FROM students WHERE teacher_id = $1", [tid]),
    attemptsRepo.countByTeacher(tid),
  ]);
  res.json({ quizzes: q.rows[0].count, students: s.rows[0].count, attempts: a });
});

// ─── Account ────────────────────────────────────────────────
router.put("/account", async (req: AuthRequest, res: Response) => {
  const upd: Record<string, any> = {};
  if (req.body.name) upd.name = req.body.name;
  if (req.body.country) upd.country = req.body.country;
  if (Object.keys(upd).length) await teachersRepo.update(req.teacher.id, upd);
  res.json({ success: true });
});

// ─── Admin ──────────────────────────────────────────────────
router.get("/admin/teachers", async (req: AuthRequest, res: Response) => {
  if (!isAdmin(req.teacher.email)) return res.status(403).json({ error: "غير مصرح" });
  res.json(await teachersRepo.findAll());
});

router.put("/admin/teachers/:id", async (req: AuthRequest, res: Response) => {
  if (!isAdmin(req.teacher.email)) return res.status(403).json({ error: "غير مصرح" });
  await teachersRepo.update(req.params.id, req.body);
  res.json({ success: true });
});

export default router;
