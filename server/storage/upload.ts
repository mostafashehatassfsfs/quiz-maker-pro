import multer from "multer";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import { fileURLToPath } from "url";
import { uploadFile, isS3Enabled } from "./s3.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Local temp storage when S3 is not available
const uploadsDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(png|jpg|jpeg|gif|webp|svg|pdf|docx?|xlsx?)$/i;
    if (!allowed.test(path.extname(file.originalname))) {
      return cb(new Error("نوع الملف غير مدعوم"));
    }
    cb(null, true);
  },
});

export async function handleUpload(
  file: Express.Multer.File
): Promise<{ url: string; key: string }> {
  if (isS3Enabled()) {
    const buffer = fs.readFileSync(file.path);
    const result = await uploadFile(buffer, file.originalname, file.mimetype);
    fs.unlink(file.path, () => {}); // cleanup temp
    return result;
  }

  // Fallback: local storage
  const url = `/uploads/${file.filename}`;
  return { url, key: file.filename };
}
