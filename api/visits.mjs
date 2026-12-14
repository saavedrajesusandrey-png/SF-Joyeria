import { limited } from './_security.mjs';

// Vercel Serverless Function — contador global de visitas.
// Base de datos: Upstash Redis / Vercel KV (KV_REST_API_URL y KV_REST_API_TOKEN).
// Si no hay KV configurado responde sin "visits" y el frontend usa su respaldo local.
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method' });
  }
  // Máximo 20 registros por IP por hora: evita inflar el contador con bots.
  if (await limited(req, 'visits', 20, 3600)) {
    return res.status(429).json({ error: 'rate' });
  }
  if (!KV_URL || !KV_TOKEN) return res.status(200).json({ ok: true });
  try {
    const r = await fetch(KV_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${KV_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(['INCR', 'sf:visits'])
    });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return res.status(200).json({ visits: Number(j.result) });
  } catch (_) {
    // Sin KV cae al respaldo local del frontend en vez de romper la página.
    return res.status(200).json({ ok: true });
  }
}
