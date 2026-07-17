import { createClient, RedisClientType } from "redis";

let client: RedisClientType | null = null;
let enabled = false;

export async function getRedis(): Promise<RedisClientType | null> {
  if (!process.env.REDIS_URL) return null;
  if (client) return client;

  client = createClient({ url: process.env.REDIS_URL });

  client.on("error", (err) => {
    console.warn("Redis error:", err.message);
  });

  client.on("connect", () => {
    console.log("Redis connected");
    enabled = true;
  });

  client.on("end", () => {
    enabled = false;
  });

  try {
    await client.connect();
  } catch (err: any) {
    console.warn("Redis unavailable (caching disabled):", err.message);
    client = null;
    return null;
  }

  return client;
}

export async function cacheGet<T>(key: string, ttl = 300): Promise<T | null> {
  if (!enabled) return null;
  try {
    const raw = await client!.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, data: any, ttl = 300): Promise<void> {
  if (!enabled) return;
  try {
    await client!.setEx(key, ttl, JSON.stringify(data));
  } catch { /* ignore */ }
}

export async function cacheDel(pattern: string): Promise<void> {
  if (!enabled) return;
  try {
    const keys = await client!.keys(pattern);
    if (keys.length) await client!.del(keys);
  } catch { /* ignore */ }
}

// High-level: cache-aside helper
export async function withCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl = 300
): Promise<T> {
  const cached = await cacheGet<T>(key);
  if (cached !== null) return cached;

  const data = await fetcher();
  await cacheSet(key, data, ttl);
  return data;
}
