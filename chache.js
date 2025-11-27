import IORedis from "ioredis";

const redis = new IORedis(process.env.REDIS_URL);

export async function get(key) {
  const v = await redis.get(key);
  if (!v) return null;
  try { return JSON.parse(v); } catch { return null; }
}

export async function set(key, value, ttlSeconds = 600) {
  const s = JSON.stringify(value);
  if (ttlSeconds > 0) await redis.set(key, s, "EX", ttlSeconds);
  else await redis.set(key, s);
}

export async function del(key) {
  await redis.del(key);
}
