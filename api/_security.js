import crypto from 'node:crypto';

// Vercel Serverless Function — cuentas de clientes, login admin y reportes.
// Base de datos: Upstash Redis / Vercel KV (variables KV_REST_API_URL y KV_REST_API_TOKEN).
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ADMIN_EMAILS = (
  process.env.ADMIN_EMAILS ||
  'dansaaf26@gmail.com,saavedrajesusandrey@gmail.com,sfjoyeriaofficial@gmail.com,jessicajuliethsaavedra@hotmail.com'
)
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
const ADMIN_KEY_VALUE = process.env.ADMIN_KEY || 'sfjoyeria1234';

const rateMemory = new Map();

function sameOrigin(req) {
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

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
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

async function limited(req, bucket, max, windowSec) {
  const now = Date.now();
  const key = `${bucket}:${getClientIp(req)}`;

  if (KV_URL && KV_TOKEN) {
    try {
      const redisKey = `sf:rl:${bucket}:${getClientIp(req)}`;
      const count = await kv(['INCR', redisKey]);
      if (Number(count) === 1) {
        await kv(['EXPIRE', redisKey, String(windowSec)]);
      }
      return Number(count) > max;
    } catch (_) {
      // Si falla Redis/KV, cae al límite en memoria sin romper el login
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

const isEmail = (e) =>
  typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length < 120;
const clip = (v, n) => String(v ?? '').slice(0, n);
const adminKeyOk = (req) =>
  !!ADMIN_KEY_VALUE && safeEqual(req.headers['x-admin-key'], ADMIN_KEY_VALUE);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'origin' });
  if (Number(req.headers['content-length'] || 0) > 20000) {
    return res.status(413).json({ error: 'size' });
  }
  if (await limited(req, 'api', 90, 60)) {
    return res.status(429).json({ error: 'rate' });
  }
  if (req.headers['x-admin-key'] && (await limited(req, 'adminkey', 30, 900))) {
    return res.status(429).json({ error: 'rate' });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  } catch (_) {
    return res.status(400).json({ error: 'json' });
  }

  const { action } = body;

  try {
    // Login de administrador: correo permitido + clave
    if (action === 'admin-login') {
      if (await limited(req, 'admin', 6, 900)) {
        return res.status(429).json({ ok: false, error: 'rate' });
      }
      const email = clip(body.email, 120).toLowerCase();
      const ok = ADMIN_EMAILS.includes(email) && adminKeyOk(req);
      return res.status(ok ? 200 : 401).json({ ok });
    }

    // Google real: verifica el token con Google
    if (action === 'google') {
      if (!process.env.GOOGLE_CLIENT_ID) {
        return res.status(501).json({ error: 'GOOGLE_CLIENT_ID no configurado' });
      }
      const r = await fetch(
        'https://oauth2.googleapis.com/tokeninfo?id_token=' +
          encodeURIComponent(body.credential || '')
      );
      const t = await r.json();
      if (!r.ok || t.aud !== process.env.GOOGLE_CLIENT_ID || t.email_verified !== 'true') {
        return res.status(401).json({ error: 'token' });
      }
      const email = t.email.toLowerCase();
      return res.status(200).json({
        email,
        name: t.name || email.split('@')[0],
        isAdmin: ADMIN_EMAILS.includes(email)
      });
    }

    if (!KV_URL || !KV_TOKEN) {
      return res.status(501).json({ error: 'Base de datos no configurada' });
    }

    if (action === 'check') {
      const email = clip(body.email, 120).toLowerCase();
      return res.status(200).json({
        banned: (await kv(['SISMEMBER', 'sf:banned', email])) === 1
      });
    }

    if (action === 'ban' || action === 'unban' || action === 'delete') {
      if (!adminKeyOk(req)) return res.status(401).json({ error: 'auth' });
      const email = clip(body.email, 120).toLowerCase();
      if (!isEmail(email) || ADMIN_EMAILS.includes(email)) {
        return res.status(400).json({ error: 'email' });
      }
      if (action === 'ban') await kv(['SADD', 'sf:banned', email]);
      if (action === 'unban') await kv(['SREM', 'sf:banned', email]);
      if (action === 'delete') await kv(['HDEL', 'sf:accounts', email]);
      return res.status(200).json({ ok: true });
    }

    if (action === 'upsert') {
      const a = body.account || {};
      if (!isEmail(a.email)) return res.status(400).json({ error: 'email' });
      const email = a.email.toLowerCase();
      if ((await kv(['SISMEMBER', 'sf:banned', email])) === 1) {
        return res.status(403).json({ banned: true });
      }
      const prevRaw = await kv(['HGET', 'sf:accounts', email]);
      const prev = prevRaw ? JSON.parse(prevRaw) : null;
      const favorites = Array.from(
        new Set([
          ...(prev?.favorites || []),
          ...(Array.isArray(a.favorites) ? a.favorites : [])
        ])
      )
        .slice(0, 100)
        .map((f) => clip(f, 120));
      const record = {
        email,
        name: clip(a.name, 80) || email.split('@')[0],
        provider: clip(a.provider, 20),
        role: ADMIN_EMAILS.includes(email) ? 'admin' : 'cliente',
        createdAt: prev?.createdAt || new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        logins: (prev?.logins || 0) + (a.logins && prev && a.lastLogin === prev.lastLogin ? 0 : 1),
        favorites
      };
      await kv(['HSET', 'sf:accounts', email, JSON.stringify(record)]);
      return res.status(200).json({ ok: true, favorites });
    }

    if (action === 'list') {
      if (!adminKeyOk(req)) return res.status(401).json({ error: 'auth' });
      const flat = await kv(['HGETALL', 'sf:accounts']);
      const accounts = [];
      const banned = (await kv(['SMEMBERS', 'sf:banned'])) || [];
      for (let i = 1; i < (flat || []).length; i += 2) accounts.push(JSON.parse(flat[i]));
      accounts.forEach((x) => {
        x.banned = banned.includes(x.email);
      });
      return res.status(200).json({ accounts });
    }

    if (action === 'report') {
      const r = body.report || {};
      const item = {
        type: 'usuario',
        message: clip(r.message, 400),
        extra: clip(r.extra, 200),
        at: new Date().toISOString(),
        user: clip(r.user, 120),
        ua: clip(r.ua, 120)
      };
      await kv(['LPUSH', 'sf:reports', JSON.stringify(item)]);
      await kv(['LTRIM', 'sf:reports', 0, 199]);
      return res.status(200).json({ ok: true });
    }

    if (action === 'reports') {
      if (!adminKeyOk(req)) return res.status(401).json({ error: 'auth' });
      const rows = await kv(['LRANGE', 'sf:reports', 0, 99]);
      return res.status(200).json({ reports: (rows || []).map((r) => JSON.parse(r)) });
    }

    return res.status(400).json({ error: 'action' });
  } catch (err) {
    console.error('[accounts] error en handler:', err);
    return res.status(500).json({ error: 'server' });
  }
}