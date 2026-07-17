import { Request, Response, NextFunction } from "express";
import crypto from "crypto";

export interface LogEntry {
  id: string;
  method: string;
  path: string;
  status: number;
  ms: number;
  ip: string;
  user?: string;
  error?: string;
}

// Structured JSON logger (works with log aggregators: Datadog, Grafana, etc.)
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const id = crypto.randomUUID().slice(0, 8);
  const start = Date.now();

  // Attach request ID for tracing
  (req as any).requestId = id;

  res.on("finish", () => {
    const ms = Date.now() - start;
    const entry: LogEntry = {
      id,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      ms,
      ip: req.ip || req.socket.remoteAddress || "",
      user: (req as any).teacher?.id || (req as any).student?.id,
    };

    // Slow request warning
    if (ms > 500) {
      console.warn(`SLOW`, JSON.stringify(entry));
    }

    // Error log
    if (res.statusCode >= 500) {
      console.error(`ERROR`, JSON.stringify(entry));
    }
  });

  next();
}
