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
// La clave admin NUNCA vive en el repo: solo su hash SHA-256. Si defines
// ADMIN_KEY en Vercel se usa ese valor; si no, la clave que coincide con este
// hash (entregada fuera del repositorio, nunca en texto plano aquí).
const ADMIN_KEY_SHA256 = '175719a83bb13b0e9ac710dbbc17a290b5b3946c359d4b7ae78910d253d3749f';
// Clave antigua publicada por error en el repo: queda "quemada" y se ignora
// aunque siga configurada en el entorno, para que nadie pueda usarla.
const LEAKED_ADMIN_KEY = 'sfjoyeria1234';
const envAdminKey = process.env.ADMIN_KEY || '';
const ADMIN_KEY_VALUE = envAdminKey && envAdminKey !== LEAKED_ADMIN_KEY ? envAdminKey : '';
// Si no defines ADMIN_SESSION_SECRET, usamos el token de KV (secreto y único por proyecto).
const ADMIN_SECRET =
  process.env.ADMIN_SESSION_SECRET || process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ADMIN_KEY_VALUE || ADMIN_KEY_SHA256;
const ADMIN_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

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
const isoOrNow = (v) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};
function sha256hex(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function adminKeyOk(req) {
  const given = req.headers['x-admin-key'];
  if (typeof given !== 'string' || !given) return false;
  if (ADMIN_KEY_VALUE) return safeEqual(given, ADMIN_KEY_VALUE);
  // Sin ADMIN_KEY en el entorno: se compara el hash de la clave ingresada
  // (timing-safe) contra el hash del repo. La clave en claro jamás se guarda.
  return safeEqual(sha256hex(given), ADMIN_KEY_SHA256);
}

function signAdminToken(email) {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + ADMIN_SESSION_MS })
  ).toString('base64url');
  const signature = crypto.createHmac('sha256', ADMIN_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyAdminToken(token) {
  if (typeof token !== 'string') return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = crypto.createHmac('sha256', ADMIN_SECRET).update(payload).digest('base64url');
  if (!safeEqual(signature, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!isEmail(data.email) || !ADMIN_EMAILS.includes(data.email.toLowerCase())) return null;
    if (!data.exp || Number(data.exp) < Date.now()) return null;
    return { email: data.email.toLowerCase(), exp: Number(data.exp) };
  } catch (_) {
    return null;
  }
}

function adminAuth(req) {
  const token = req.headers['x-admin-token'];
  if (token) {
    const data = verifyAdminToken(token);
    if (data) return { ok: true, email: data.email, via: 'token', exp: data.exp };
  }
  if (adminKeyOk(req)) return { ok: true, email: null, via: 'key', exp: null };
  return { ok: false };
}

function adminResponse(email) {
  const token = signAdminToken(email);
  return {
    token,
    email,
    expiresAt: Date.now() + ADMIN_SESSION_MS
  };
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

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
      return res
        .status(ok ? 200 : 401)
        .json(ok ? { ok: true, ...adminResponse(email) } : { ok: false });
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
      const isAdmin = ADMIN_EMAILS.includes(email);
      return res.status(200).json({
        email,
        name: t.name || email.split('@')[0],
        isAdmin,
        ...(isAdmin ? adminResponse(email) : {})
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
      if (!adminAuth(req).ok) return res.status(401).json({ error: 'auth' });
      const email = clip(body.email, 120).toLowerCase();
      if (!isEmail(email) || ADMIN_EMAILS.includes(email)) {
        return res.status(400).json({ error: 'email' });
      }
      if (action === 'ban') await kv(['SADD', 'sf:banned', email]);
      if (action === 'unban') await kv(['SREM', 'sf:banned', email]);
      if (action === 'delete') {
        await kv(['HDEL', 'sf:accounts', email]);
        await kv(['SREM', 'sf:banned', email]);
      }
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
      const prev = prevRaw ? parseJson(prevRaw) : null;
      const favorites = Array.from(
        new Set([
          ...(prev?.favorites || []),
          ...(Array.isArray(a.favorites) ? a.favorites : [])
        ])
      )
        .slice(0, 100)
        .map((f) => clip(f, 120));
      // El carrito se guarda como estado completo (no se une) para respetar
      // las piezas que el cliente quitó desde su último cambio.
      const cart = Array.isArray(a.cart)
        ? a.cart
            .filter((it) => it && typeof it.slug === 'string' && Number(it.qty) > 0)
            .slice(0, 60)
            .map((it) => ({
              slug: clip(it.slug, 120),
              qty: Math.min(99, Math.max(1, Math.floor(Number(it.qty) || 1)))
            }))
        : Array.isArray(prev?.cart)
          ? prev.cart
          : [];
      const sameLogin = !!prev && !!a.lastLogin && a.lastLogin === prev.lastLogin;
      const record = {
        email,
        name: clip(a.name, 80) || email.split('@')[0],
        provider: clip(a.provider, 20),
        role: ADMIN_EMAILS.includes(email) ? 'admin' : 'cliente',
        createdAt: prev?.createdAt || new Date().toISOString(),
        lastLogin: sameLogin ? prev.lastLogin : a.lastLogin || new Date().toISOString(),
        logins: (prev?.logins || 0) + (sameLogin ? 0 : 1),
        favorites,
        cart
      };
      await kv(['HSET', 'sf:accounts', email, JSON.stringify(record)]);
      return res.status(200).json({ ok: true, favorites, cart, account: record });
    }

    if (action === 'list') {
      if (!adminAuth(req).ok) return res.status(401).json({ error: 'auth' });
      const flat = await kv(['HGETALL', 'sf:accounts']);
      const accounts = [];
      const banned = (await kv(['SMEMBERS', 'sf:banned'])) || [];
      for (let i = 1; i < (flat || []).length; i += 2) {
        const parsed = parseJson(flat[i]);
        if (parsed && parsed.email) accounts.push(parsed);
      }
      accounts.forEach((x) => {
        x.banned = banned.includes(x.email);
      });
      return res.status(200).json({ accounts, total: accounts.length });
    }

    // Sube una sola vez los clientes que solo existían en el dispositivo de un admin.
    // El marcador vive en la base compartida para que ningún equipo los vuelva a subir.
    if (action === 'import') {
      if (!adminAuth(req).ok) return res.status(401).json({ error: 'auth' });
      const already = await kv(['GET', 'sf:accounts-imported']);
      if (already) return res.status(200).json({ ok: true, added: 0, done: true });
      const rows = Array.isArray(body.accounts) ? body.accounts.slice(0, 500) : [];
      let added = 0;
      for (const a of rows) {
        if (!isEmail(a.email)) continue;
        const email = a.email.toLowerCase();
        if (ADMIN_EMAILS.includes(email)) continue;
        const record = {
          email,
          name: clip(a.name, 80) || email.split('@')[0],
          provider: clip(a.provider, 20) || 'Cuenta',
          role: 'cliente',
          createdAt: isoOrNow(a.createdAt),
          lastLogin: isoOrNow(a.lastLogin),
          logins: Math.min(9999, Math.max(1, Number(a.logins) || 1)),
          favorites: Array.isArray(a.favorites)
            ? a.favorites.slice(0, 100).map((f) => clip(f, 120))
            : [],
          cart: Array.isArray(a.cart)
            ? a.cart
                .filter((it) => it && typeof it.slug === 'string' && Number(it.qty) > 0)
                .slice(0, 60)
                .map((it) => ({
                  slug: clip(it.slug, 120),
                  qty: Math.min(99, Math.max(1, Math.floor(Number(it.qty) || 1)))
                }))
            : []
        };
        // HSETNX no pisa una cuenta que ya existe en la base compartida.
        const created = await kv(['HSETNX', 'sf:accounts', email, JSON.stringify(record)]);
        if (Number(created) === 1) added += 1;
      }
      await kv(['SET', 'sf:accounts-imported', new Date().toISOString()]);
      return res.status(200).json({ ok: true, added });
    }

    if (action === 'report') {
      if (await limited(req, 'report', 5, 60)) return res.status(429).json({ error: 'rate' });
      const r = body.report || {};
      const type = r.type === 'error-js' ? 'error-js' : 'usuario';
      const when = new Date(r.at);
      const at = Number.isNaN(when.getTime()) ? new Date().toISOString() : when.toISOString();
      const item = {
        id: clip(r.id, 80) || crypto.randomUUID(),
        type,
        message: clip(r.message, 400),
        extra: clip(r.extra, 200),
        at,
        page: clip(r.page, 120),
        user: clip(r.user, 120),
        ua: clip(r.ua, 120)
      };
      if (!item.message) return res.status(400).json({ error: 'message' });
      await kv(['LPUSH', 'sf:reports', JSON.stringify(item)]);
      await kv(['LTRIM', 'sf:reports', 0, 199]);
      return res.status(200).json({ ok: true, id: item.id });
    }

    if (action === 'reports') {
      if (!adminAuth(req).ok) return res.status(401).json({ error: 'auth' });
      const rows = await kv(['LRANGE', 'sf:reports', 0, 199]);
      const reports = (rows || [])
        .map((r) => parseJson(r))
        .filter(Boolean);
      return res.status(200).json({ reports });
    }

    if (action === 'clear-reports') {
      if (!adminAuth(req).ok) return res.status(401).json({ error: 'auth' });
      await kv(['DEL', 'sf:reports']);
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'action' });
  } catch (err) {
    console.error('[accounts] error en handler:', err);
    return res.status(500).json({ error: 'server' });
  }
}
