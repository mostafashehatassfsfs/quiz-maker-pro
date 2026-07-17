import jwt from "jsonwebtoken";
import crypto from "crypto";

let jwtSecret: string | null = null;

export function getJwtSecret(): string {
  if (jwtSecret) return jwtSecret;
  jwtSecret = process.env.JWT_SECRET || crypto.randomBytes(64).toString("hex");
  return jwtSecret;
}

export function signToken(payload: Record<string, any>, expiresIn = "30d"): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyToken<T = any>(token: string): T | null {
  try {
    return jwt.verify(token, getJwtSecret()) as T;
  } catch {
    return null;
  }
}
