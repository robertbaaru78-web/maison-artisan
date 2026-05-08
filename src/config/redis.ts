import Redis from "ioredis";
import { env } from "./env";

export const redis = env.REDIS_URL ? new Redis(env.REDIS_URL, { lazyConnect: true }) : null;

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  const value = await redis.get(key);
  return value ? (JSON.parse(value) as T) : null;
}

export async function cacheSet(key: string, value: unknown, seconds = 60): Promise<void> {
  if (!redis) return;
  await redis.set(key, JSON.stringify(value), "EX", seconds);
}

export async function cacheDel(pattern: string): Promise<void> {
  if (!redis) return;
  const keys = await redis.keys(pattern);
  if (keys.length) await redis.del(keys);
}
