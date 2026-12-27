// Turns reminders on, off or sends a test. Stores only what a reminder needs.
import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { send } from '../lib/send.mjs';

const HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];
const text = (v, n) => String(v ?? '').slice(0, n);
function validSub(s) {
  try { const u = new URL(s.endpoint); return u.protocol === 'https:' && s.endpoint.length < 1000 && HOSTS.some(h => h.test(u.hostname)) && /^[\w-]{80,100}=*$/.test(s.keys.p256dh) && /^[\w-]{16,40}=*$/.test(s.keys.auth); } catch { return false; }
}
function validZone(tz) { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return !!tz; } catch { return false; } }

export default async req => {
  let b; try { b = await req.json(); } catch { return new Response('Bad request', { status: 400 }); }
  if (!b || !validSub(b.sub)) return new Response('Bad subscription', { status: 400 });
  const store = getStore({ name: 'reminders', consistency: 'strong' }), key = createHash('sha256').update(b.sub.endpoint).digest('hex');
  if (b.action === 'off') { await store.delete(key); return Response.json({ ok: true }); }
  if (b.action === 'test') return Response.json({ ok: await send(b.sub, 'Reminders are working', 'This is what one will look like.') === 'sent' });
  if (b.action !== 'save' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) || !validZone(b.tz) || !Array.isArray(b.days)) return new Response('Bad request', { status: 400 });
  const old = await store.get(key, { type: 'json' });
  await store.setJSON(key, {
    sub: { endpoint: b.sub.endpoint, keys: { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } }, time: b.time, tz: b.tz,
    days: b.days.filter(d => Number.isInteger(d) && d >= 0 && d < 7).slice(0, 7), done: /^\d{4}-\d\d-\d\d$/.test(b.done) ? b.done : '', body: text(b.body, 140), sent: old?.sent || '',
  });
  return Response.json({ ok: true });
};
export const config = { path: '/api/push', method: 'POST', rateLimit: { windowSize: 60, windowLimit: 20, aggregateBy: ['ip', 'domain'] } };
