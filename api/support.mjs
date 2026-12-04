import { sameOrigin, limited } from './_security.mjs';
// Vercel Serverless Function — asistente de soporte con IA (Claude).
// Requiere la variable de entorno ANTHROPIC_API_KEY (opcional: SUPPORT_MODEL).
const SYSTEM = `Eres la asistente de soporte de SF Joyería, una joyería colombiana de manillas tejidas a mano, neopreno, piezas religiosas y cadenas en oro laminado de 18k.
Reglas:
- Responde en español, cálido y breve (máximo 4 frases).
- Pedidos: se hacen por WhatsApp (+57 350 709 8325) desde el botón de cada pieza; precios y disponibilidad los confirma un asesor. No inventes precios, plazos ni políticas.
- Cuenta: el cliente entra desde el botón "Cuenta" escribiendo su correo; sus favoritas se guardan.
- Si el cliente reporta un error o algo que no funciona, pide un detalle útil (qué hacía, qué dispositivo) y termina tu respuesta con la etiqueta exacta [REPORTE] para que se registre.
- Usa el contexto técnico (errores recientes del navegador) solo para orientar; no lo recites.
- Si no sabes algo, deriva a WhatsApp.`;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(501).json({ error: 'sin ANTHROPIC_API_KEY' });

  if (!sameOrigin(req)) return res.status(403).json({ error: 'origin' });
  if (Number(req.headers['content-length'] || 0) > 12000) return res.status(413).json({ error: 'size' });
  if (await limited(req, 'support', 20, 600)) return res.status(429).json({ error: 'rate' }); // protege tu saldo de IA
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch (_) { return res.status(400).json({ error: 'json' }); }
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-10)
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 800) }));
  if (!messages.length || messages[0].role !== 'user') return res.status(400).json({ error: 'messages' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.SUPPORT_MODEL || 'claude-haiku-5-5',
        max_tokens: 400,
        system: SYSTEM + '\n\nContexto técnico: ' + JSON.stringify(body.context || {}).slice(0, 600),
        messages
      })
    });
    if (!r.ok) return res.status(502).json({ error: 'upstream' });
    const data = await r.json();
    let text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    const report = text.includes('[REPORTE]');
    text = text.replace('[REPORTE]', '').trim();
    return res.status(200).json({ reply: text, report });
  } catch (_) {
    return res.status(502).json({ error: 'upstream' });
  }
}