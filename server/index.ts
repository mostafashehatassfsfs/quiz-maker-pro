import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import { runMigrations } from "./db/schema.js";
import { plansRepo } from "./db/repositories.js";
import { getRedis } from "./cache/redis.js";
import { requestLogger } from "./middleware/logger.js";
import authRoutes from "./routes/auth.js";
import teacherRoutes from "./routes/teacher.js";
import studentRoutes from "./routes/student.js";
import uploadRoutes from "./routes/upload.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" }, contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(requestLogger);

app.use("/api/", rateLimit({
  windowMs: 60_000, max: 100,
  standardHeaders: true, legacyHeaders: false,
  message: { error: "طلبات كثيرة جداً، حاول بعد دقيقة" },
}));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/upload", uploadRoutes);

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// Serve uploaded files locally (fallback when S3 is not configured)
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Serve static frontend
const distPath = path.join(__dirname, "../dist");
app.use(express.static(distPath, { maxAge: "1y", immutable: true }));
app.get("*", (_req, res) => {
  res.sendFile(path.join(distPath, "index.html"), (err) => {
    if (err) res.status(404).json({ error: "Not found" });
  });
});

const PORT = parseInt(process.env.PORT || "3001", 10);

async function start() {
  console.log("Starting Quiz Maker Pro...");
  await runMigrations();
  await plansRepo.seed();
  await getRedis(); // attempt Redis connection (non-blocking if unavailable)
  app.listen(PORT, () => console.log(`Listening on port ${PORT}`));
}

start().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
