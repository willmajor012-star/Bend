// Keeps one scrambled copy per backup code. The code never comes here, so the contents can't be read.
import { getStore } from '@netlify/blobs';
export default async req => {
  let b; try { b = await req.json(); } catch { return new Response('Bad request', { status: 400 }); }
  if (!b || !/^[a-f0-9]{64}$/.test(b.id)) return new Response('Bad request', { status: 400 });
  const store = getStore({ name: 'backups', consistency: 'strong' });
  if (b.action === 'get') { const data = await store.get(b.id); return data ? Response.json({ data }) : new Response('Not found', { status: 404 }); }
  if (b.action === 'delete') { await store.delete(b.id); return Response.json({ ok: true }); }
  if (b.action !== 'put' || typeof b.data !== 'string' || b.data.length > 1e6 || !/^[\w+/=]+\.[\w+/=]+$/.test(b.data)) return new Response('Bad request', { status: 400 });
  await store.set(b.id, b.data); return Response.json({ ok: true });
};
export const config = { path: '/api/backup', method: 'POST', rateLimit: { windowSize: 60, windowLimit: 20, aggregateBy: ['ip', 'domain'] } };
