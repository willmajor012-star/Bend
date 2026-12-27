// Every 15 minutes: remind anyone whose time has come and who has not stretched today.
import { getStore } from '@netlify/blobs';
import { send } from '../lib/send.mjs';

export function localNow(tz, at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(at).map(x => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`;
  return { day, week: new Date(day + 'T12:00Z').getUTCDay(), mins: +p.hour * 60 + +p.minute };
}
export function due(r, at) {
  const n = localNow(r.tz, at), [h, m] = r.time.split(':').map(Number), late = n.mins - (h * 60 + m);
  return late >= 0 && late < 60 && r.days.includes(n.week) && r.done !== n.day && r.sent !== n.day ? n.day : '';
}
export default async () => {
  const store = getStore({ name: 'reminders', consistency: 'strong' }), { blobs } = await store.list();
  await Promise.all(blobs.map(async ({ key }) => {
    const r = await store.get(key, { type: 'json' }), day = r && due(r); if (!day) return;
    const res = await send(r.sub, 'Time to stretch', r.body || 'A few minutes is enough.');
    if (res === 'gone') await store.delete(key); else if (res === 'sent') await store.setJSON(key, { ...r, sent: day });
  }));
};
export const config = { schedule: '*/15 * * * *' };
