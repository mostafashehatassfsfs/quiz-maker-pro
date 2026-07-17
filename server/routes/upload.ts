import { Router, Response } from "express";
import { authenticateTeacher, AuthRequest } from "../middleware/auth.js";
import { upload, handleUpload } from "../storage/upload.js";
import { sourcesRepo } from "../db/repositories.js";
import crypto from "crypto";

const router = Router();
const uuid = () => crypto.randomUUID();

router.post("/image", authenticateTeacher, upload.single("file"), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ error: "الملف مطلوب" });

    const { url } = await handleUpload(req.file);

    // Save as a source
    await sourcesRepo.create({
      id: uuid(),
      teacher_id: req.teacher.id,
      name: req.file.originalname,
      type: "image",
      file_type: req.file.mimetype,
      file_url: url,
    });

    res.json({ url, filename: req.file.originalname });
  } catch (err: any) {
    console.error("Upload error:", err);
    res.status(500).json({ error: err.message || "فشل رفع الملف" });
  }
});

router.post("/file", authenticateTeacher, upload.single("file"), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ error: "الملف مطلوب" });

    const { url } = await handleUpload(req.file);

    await sourcesRepo.create({
      id: uuid(),
      teacher_id: req.teacher.id,
      name: req.file.originalname,
      type: "file",
      file_type: req.file.mimetype,
      file_url: url,
    });

    res.json({ url, filename: req.file.originalname, size: req.file.size });
  } catch (err: any) {
    console.error("Upload error:", err);
    res.status(500).json({ error: err.message || "فشل رفع الملف" });
  }
});

export default router;
