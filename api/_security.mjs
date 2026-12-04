// Utilidades compartidas por las funciones de /api.
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const rateMemory = new Map();

export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  if (!host) return true;
  try {
    const u = new URL(origin);
    return u.host.toLowerCase() === host;
  } catch (_) {
    return false;
  }
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

async function kv(command) {
  const r = await fetch(KV_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

export async function limited(req, bucket, max, windowSec) {
  const now = Date.now();
  const ip = getClientIp(req);
  const key = `${bucket}:${ip}`;

  if (KV_URL && KV_TOKEN) {
    try {
      const redisKey = `sf:rl:${bucket}:${ip}`;
      const count = await kv(['INCR', redisKey]);
      if (Number(count) === 1) await kv(['EXPIRE', redisKey, String(windowSec)]);
      return Number(count) > max;
    } catch (_) {
      // Si falla Redis/KV, cae al límite en memoria sin romper la función
    }
  }

  const entry = rateMemory.get(key);
  if (!entry || now > entry.resetAt) {
    rateMemory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}
