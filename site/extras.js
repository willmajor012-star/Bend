'use strict';
/* Sessions built to order, flexibility checks, feelings, milestones, background sound, reminders and backup. Loaded before app.js. */

/* ---------- A session from time and body areas ---------- */
const mixer = { min: 12, areas: [], pos: 'any', level: 3, strong: true, r: null };
const PLACES = { any: ['Anywhere', null], bed: ['Lying down', ['Lying']], chair: ['Chair only', ['Chair']], up: ['No floor', ['Chair', 'Standing']] };
function buildMix() {
  const place = PLACES[mixer.pos][1], shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const ok = s => !out(s) && (S.sore[s.id] || 0) < 2 && s.level <= mixer.level && (!place || place.includes(s.pos)) && (mixer.strong || s.type !== 'strength') && s.id !== 'rest' && !gear(s);
  const pool = shuffle(STRETCHES.filter(ok)), bal = balance(), targets = mixer.areas.length ? shuffle(mixer.areas) : shuffle(Object.keys(AREAS)).sort((a, b) => bal[a] - bal[b]);
  const goal = mixer.min * 60, each = mixer.min < 8 ? 25 : mixer.min < 15 ? 32 : 42, end = mixer.min >= 15 && (!place || place.includes('Lying')) && !S.skip.includes('rest') ? ['rest:60'] : [];
  const cost = l => secsOf({ items: [...l, ...end] }); let l = [], quiet = 0;
  for (let i = 0; quiet < targets.length && cost(l) < goal - 20; i++) {
    const t = targets[i % targets.length], free = pool.filter(s => !l.some(x => x.startsWith(s.id + ':')));
    const s = free.find(x => x.area[0] === t && cost([...l, `${x.id}:${each}`]) <= goal + 15) || free.find(x => x.area.includes(t) && cost([...l, `${x.id}:${each}`]) <= goal + 15);
    if (s) { l.push(`${s.id}:${each}`); quiet = 0; } else quiet++;
  }
  // Stretch or trim the holds so the total lands close to the time asked for.
  for (let k = 0; k < 4 && l.length; k++) { const c = cost(l), fixed = cost(l.map(x => x.split(':')[0] + ':0')), f = (goal - fixed) / Math.max(1, c - fixed); l = l.map(x => { const [id, s] = x.split(':'); return `${id}:${Math.round(Math.min(90, Math.max(15, s * f)))}`; }); }
  const where = ['Standing', 'Chair', 'Kneeling', 'Floor', 'Lying'], rank = x => { const s = byId[x.split(':')[0]]; return where.indexOf(s.pos) * 2 + (s.type === 'mobility' ? 0 : 1); };
  l.sort((a, b) => rank(a) - rank(b));
  // With few movements to choose from, go round a second time.
  if (cost(l) < goal - 45) for (const x of [...l]) if (cost([...l, x]) <= goal + 15) l.push(x);
  mixer.r = { id: '', name: `${mixer.min} minutes${mixer.areas.length ? ': ' + mixer.areas.map(a => AREAS[a].toLowerCase()).join(', ') : ', whole body'}`, note: 'Built for today', tone: 'sun', items: [...l, ...(l.length ? end : [])] };
}
function mixView() {
  if (!mixer.r) buildMix(); const r = mixer.r, sel = (k, o) => `<select id="mix-${k}" data-mix="${k}">${o.map(([v, n]) => `<option value="${v}" ${String(mixer[k]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  return head('Build me a session') + `<label for="mix-min">How long have you got? <b id="minout">${mixer.min} minutes</b></label><input type="range" id="mix-min" data-mix="min" min="3" max="40" value="${mixer.min}">
    <p style="margin-top:14px">Which areas? Leave them all off for the whole body.</p><div class="wrap">${Object.entries(AREAS).map(([k, n]) => `<button class="chip" data-act="mixarea" data-id="${k}" aria-pressed="${mixer.areas.includes(k)}">${n}</button>`).join('')}</div>
    <div class="two"><div><label for="mix-pos">Where</label>${sel('pos', Object.entries(PLACES).map(([k, v]) => [k, v[0]]))}</div><div><label for="mix-level">Up to</label>${sel('level', Object.entries(LEVELS))}</div></div>
    <label class="sw">Include strength moves<input type="checkbox" id="mix-strong" data-mix="strong" ${mixer.strong ? 'checked' : ''}></label>
    <p class="soft" style="margin-top:12px">Uses only <a href="#gear">the equipment you have</a>.</p>
    ${r.items.length ? `<h2>${mins(r)}, ${parts(r).length} movements</h2>${secsOf(r) < mixer.min * 60 - 90 ? '<p class="soft">That is as much as fits these choices. Add an area or a position for more.</p>' : ''}<p><button class="btn" data-act="mixgo">Play it all</button><button class="btn alt" data-act="mixnew">Give me a different one</button><button class="btn alt" data-act="mixsave">Save it to my routines</button></p>${parts(r).map(p => row(p.s, amount(p.s, p.secs))).join('')}` : '<p class="soft" style="margin-top:16px">Nothing fits all of those choices. Try another area or position.</p>'}`;
}

/* ---------- Flexibility checks ---------- */
const CHECKS = [
  { id: 'neck', pic: 'neckturn', name: 'Look over your shoulder', two: 1, how: 'Sit tall and turn your head slowly. Where does your chin point?', opts: ['A little to the side', 'Halfway to the shoulder', 'Nearly over the shoulder', 'Right over the shoulder'] },
  { id: 'back', pic: 'towel', name: 'Hands behind your back', two: 1, how: 'Reach one hand over your shoulder and the other up your back. How close do they get? The side is the arm on top.', opts: ['More than a hand apart', 'Less than a hand apart', 'Fingertips almost touch', 'Fingers touch or overlap'] },
  { id: 'side', pic: 'standreach', name: 'Side slide', two: 1, how: 'Stand tall and slide one hand down the outside of your leg. Where do your fingertips stop?', opts: ['Middle of the thigh', 'Just above the knee', 'Level with the knee', 'Below the knee'] },
  { id: 'reach', pic: 'oneleg', name: 'Seated reach', how: 'Sit with your legs out and knees soft. Lean from your hips without forcing it. Where do your fingertips rest?', opts: ['Knees', 'Middle of the shin', 'Ankles', 'Toes', 'Past the toes'] },
  { id: 'hips', pic: 'butterfly', name: 'Knees to the floor', how: 'Sit with the soles of your feet together. How many fists fit under one knee?', opts: ['Three or more', 'Two', 'One', 'Less than one'] },
  { id: 'ankle', pic: 'kneewall', name: 'Knee to wall', two: 1, how: 'Keep your heel down and touch your knee to a wall. How far from the wall can your toes be?', opts: ['Toes at the wall', 'Two fingers away', 'Four fingers away', 'A full hand or more'] },
];
const checkKeys = c => c.two ? [c.id + 'L', c.id + 'R'] : [c.id];
let chk = {};
const checkDue = () => { const l = S.checks.at(-1); return l ? l.d <= dayKey(shift(new Date(), -28)) : S.log.length > 0; };
function checkView() {
  return head('Flexibility check') + `<p class="soft">Warm up for a few minutes first. Go only as far as is comfortable, and skip any that don't suit you. Same time of day is best.</p>` + CHECKS.map(c => `<div class="move"><h2>${c.name}</h2><div class="stage tone leaf" style="padding:4px">${figure(c.pic, 0, 'small')}</div><p>${c.how}</p>${checkKeys(c).map(k => `${c.two ? `<p><b>${k.endsWith('L') ? 'Left' : 'Right'}</b></p>` : ''}<div class="wrap">${c.opts.map((o, i) => `<button class="chip" data-act="chk" data-id="${k}" data-i="${i}" aria-pressed="${chk[k] === i}">${o}</button>`).join('')}</div>`).join('')}</div>`).join('') + '<p style="margin-top:18px"><button class="btn" data-act="chksave">Save my check</button></p>';
}
function checkSummary() {
  if (!S.checks.length) return `<p class="soft">Six quick measurements, once a month, to see what is changing.</p><a class="btn alt" href="#check">Do my first check</a>`;
  const last = {}, first = {}; S.checks.forEach(c => { for (const k in c.v) { first[k] ??= c.v[k]; last[k] = c.v[k]; } });
  return CHECKS.flatMap(c => checkKeys(c).filter(k => k in last).map(k => { const d = last[k] - first[k], n = c.opts.length; return `<div class="chkrow"><div><b>${c.name}${c.two ? k.endsWith('L') ? ', left' : ', right' : ''}</b><span>${c.opts[last[k]] ?? ''}</span></div><i class="dots" aria-hidden="true">${c.opts.map((_, i) => `<u class="${i <= last[k] ? 'on' : ''}"></u>`).join('')}</i><em>${S.checks.length < 2 ? '' : d > 0 ? `Up ${d}` : d < 0 ? `Down ${-d}` : 'Same'}</em></div>`; })).join('') + `<p class="soft">${S.checks.length > 1 ? `Compared with your first check. ${S.checks.length} so far.` : 'Next month you will see what has changed.'}</p><a class="btn alt" href="#check">${checkDue() ? 'Your monthly check is due' : 'Check again'}</a>`;
}

/* ---------- How it felt ---------- */
const FEELS = { looser: 'Looser', same: 'About the same', sore: 'Sore' };
const feelBox = () => `<div id="feel"><p style="text-align:center"><b>How do you feel now?</b></p><div class="suit">${Object.entries(FEELS).map(([k, n]) => `<button data-act="feel" data-id="${k}" aria-pressed="${S.log.at(-1)?.f === k}">${n}</button>`).join('')}</div>${S.log.at(-1)?.f === 'sore' ? `<p style="text-align:center">Did one of these cause it?</p><div class="wrap">${[...new Set(G.steps.map(x => x.s))].map(s => `<button class="chip" data-act="hurt" data-id="${s.id}" aria-pressed="${G.hurt.includes(s.id)}">${s.name}</button>`).join('')}</div>${G.hurt.filter(id => S.sore[id] >= 2 && !S.skip.includes(id)).map(id => `<p style="text-align:center">${byId[id].name} has been sore ${S.sore[id]} times. <button class="lnk" data-act="leave" data-id="stretch-${id}">Choose something else</button></p>`).join('')}<p class="hint">If it is sharp or lasts more than a day or two, leave it out and ask a physio.</p>` : ''}</div>`;
const soreOnes = () => Object.keys(S.sore).filter(id => byId[id] && S.sore[id] >= 2 && !S.skip.includes(id));

/* ---------- Milestones ---------- */
const totalSecs = () => S.log.reduce((t, l) => t + l.s, 0);
const MILES = [
  ['s1', 'First session', () => S.log.length >= 1], ['s10', '10 sessions', () => S.log.length >= 10], ['s25', '25 sessions', () => S.log.length >= 25], ['s50', '50 sessions', () => S.log.length >= 50], ['s100', '100 sessions', () => S.log.length >= 100],
  ['w1', 'Weekly goal met', () => weekCount() >= S.goal], ['d3', '3 days in a row', () => streak() >= 3], ['d7', '7 days in a row', () => streak() >= 7], ['d30', '30 days in a row', () => streak() >= 30],
  ['h1', 'One hour in all', () => totalSecs() >= 3600], ['h5', 'Five hours in all', () => totalSecs() >= 18000], ['h20', 'Twenty hours in all', () => totalSecs() >= 72000],
  ['all', 'Every area in two weeks', () => Object.values(balance()).every(v => v >= 30)], ['plan', 'Finished a plan', () => S.plansDone > 0], ['chk', 'First flexibility check', () => S.checks.length > 0], ['own', 'Made a routine', () => S.mine.length > 0],
];
function newMiles() { const n = MILES.filter(([id, , f]) => !S.got.includes(id) && f()); if (n.length) { S.got.push(...n.map(x => x[0])); save(); } return n.map(x => x[1]); }
const milesView = () => `<div class="miles">${MILES.map(([id, n]) => `<div class="${S.got.includes(id) ? 'on' : ''}"><i></i>${n}</div>`).join('')}</div>`;

/* ---------- Background sound, made on the phone ---------- */
const SOUNDS = { off: 'None', waves: 'Slow waves', rain: 'Soft rain', hum: 'Warm hum' };
let amb = null;
function ambStart(kind = S.amb) {
  ambStop(); if (!ctx || kind === 'off' || !SOUNDS[kind]) return;
  const out = ctx.createGain(), nodes = [], osc = (f, to, depth) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = depth; o.connect(g).connect(to); o.start(); nodes.push(o); };
  out.gain.value = 0; out.connect(ctx.destination);
  if (kind === 'hum') [[110, .09], [165, .05], [220.7, .035], [110.6, .07]].forEach(([f, v], i) => { const g = ctx.createGain(); g.gain.value = 1; g.connect(out); osc(f, g, v); osc(.05 + i * .017, g.gain, .4); });
  else {
    const n = ctx.sampleRate * 6, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), src = ctx.createBufferSource(), lo = ctx.createBiquadFilter(), g = ctx.createGain(); let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = kind === 'waves' ? last * 3.5 : w * .5; }
    for (let i = 0; i < 4000; i++) d[i] = d[i] * (i / 4000) + d[n - 4000 + i] * (1 - i / 4000); // hides the join
    src.buffer = b; src.loop = true; src.loopEnd = (n - 4000) / ctx.sampleRate; lo.type = kind === 'waves' ? 'lowpass' : 'bandpass'; lo.frequency.value = kind === 'waves' ? 520 : 2600; lo.Q.value = .4;
    g.gain.value = kind === 'waves' ? .32 : .1; src.connect(lo).connect(g).connect(out); src.start(); nodes.push(src);
    if (kind === 'waves') osc(.09, g.gain, .22); else osc(.13, g.gain, .02);
  }
  amb = { out, nodes }; ambLevel(true);
}
function ambLevel(on) { if (amb) amb.out.gain.setTargetAtTime(on && S.sound ? 1 : 0, ctx.currentTime, .5); }
function ambStop() { if (!amb) return; const a = amb; amb = null; a.out.gain.setTargetAtTime(0, ctx.currentTime, .3); setTimeout(() => { a.nodes.forEach(n => { try { n.stop(); } catch { } }); a.out.disconnect(); }, 1500); }

/* ---------- Reminders and backup ---------- */
const NET = 'unfurl.net', PUSH_KEY = 'BAW_YKkQlEYaG8C7or1NyBtTOzXEvkHi_qAKZwpBVnJrb9NnU4CHuY51q1gN-2VtX1YIETZapuKbxIuGTwjsLo0';
let N = { code: '', at: '', dirty: false, push: false, synced: '', hide: false };
try { N = Object.assign(N, JSON.parse(localStorage.getItem(NET) || '{}')); } catch { }
const keepN = () => { try { localStorage.setItem(NET, JSON.stringify(N)); } catch { } };
const api = async (path, body, keepalive) => { const r = await fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive }); if (!r.ok) throw Object.assign(Error('net'), { status: r.status }); return r.json(); };
const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const b64 = u => { let s = ''; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s); };
async function pushSave() {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!sub) { N.push = false; keepN(); return false; }
  const pl = plan(); await api('push', { action: 'save', sub, time: S.remind, days: S.days, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, done: S.log.at(-1)?.d || '', body: pl ? `${pl.r.name} is ready, ${mins(pl.r)}. Session ${pl.n + 1} of ${pl.p.days.length}.` : 'A few minutes is enough. Your session is ready.' });
  N.push = true; N.synced = dayKey(); keepN(); return true;
}
const pushSync = () => { if (N.push) pushSave().catch(() => { N.synced = ''; keepN(); }); };
let pt; const pushSoon = () => { clearTimeout(pt); pt = setTimeout(pushSync, 1200); };
async function pushOn() {
  if (!canPush()) return toast('This browser can\'t show reminders. Open Unfurl in Chrome.');
  if (await Notification.requestPermission() !== 'granted') return toast('Notifications are blocked. Allow them for Unfurl in your phone settings.');
  try { const reg = await navigator.serviceWorker.ready; if (!await reg.pushManager.getSubscription()) await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(PUSH_KEY) }); await pushSave(); render(1); toast('Reminders are on.'); } catch { toast('That didn\'t work. Check your signal and try again.'); }
}
async function pushOff() { try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) { await api('push', { action: 'off', sub }); await sub.unsubscribe(); } N.push = false; keepN(); render(1); toast('Reminders are off.'); } catch { toast('That didn\'t work. Check your signal and try again.'); } }
async function pushTest() { try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(), r = await api('push', { action: 'test', sub }); toast(r.ok ? 'Sent. It should appear in a few seconds.' : 'It could not be sent. Turn reminders off and on again.'); } catch { toast('That didn\'t work. Check your signal and try again.'); } }

// The code makes both the name of the copy and the key that locks it. Only the name and the locked copy leave the phone.
const tidy = c => c.toUpperCase().replace(/[^A-Z2-9]/g, '');
async function lockFor(code) {
  const dig = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t + tidy(code))));
  return { id: [...await dig('name:')].map(x => x.toString(16).padStart(2, '0')).join(''), key: await crypto.subtle.importKey('raw', await dig('lock:'), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(20)); return [...r].map((x, i) => A[x % 32] + (i % 4 === 3 && i < 19 ? '-' : '')).join(''); };
let bt, busy = false;
async function backup() {
  if (!N.code || busy) return; clearTimeout(bt); busy = true; N.dirty = false;
  try { const { id, key } = await lockFor(N.code), iv = crypto.getRandomValues(new Uint8Array(12)), box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(S))), body = { action: 'put', id, data: b64(iv) + '.' + b64(box) };
    await api('backup', body, body.data.length < 50000); N.at = new Date().toISOString(); } catch { N.dirty = true; } finally { busy = false; keepN(); }
  const e = $('#bkat'); if (e) e.textContent = backupAge();
}
function backupSoon() { if (!N.code) return; N.dirty = true; keepN(); clearTimeout(bt); bt = setTimeout(backup, 15000); }
const backupAge = () => N.at && !N.dirty ? `Last backed up ${new Date(N.at).toLocaleString(undefined, { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Waiting to back up.';
async function backupOn() { N.code = newCode(); await backup(); render(1); toast(N.at ? 'Backup is on. Keep your code somewhere safe.' : 'Backup is on. It will finish when you have signal.'); }
async function backupOff() { try { await api('backup', { action: 'delete', id: (await lockFor(N.code)).id }); N.code = N.at = ''; N.dirty = false; keepN(); render(1); toast('Backup is off and the online copy is deleted.'); } catch { toast('That didn\'t work. Check your signal and try again.'); } }
async function backupGet(code) {
  if (tidy(code).length !== 20) return toast('The code has 20 letters and numbers.');
  try { const { id, key } = await lockFor(code), { data } = await api('backup', { action: 'get', id }), [iv, box] = data.split('.').map(bytes);
    if (!load(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, box))))) throw 0;
    clearTimeout(bt); N.code = tidy(code).match(/.{4}/g).join('-'); N.at = new Date().toISOString(); N.dirty = false; keepN(); render(); toast('Everything is back.');
  } catch (e) { toast(e?.status === 404 ? 'No backup matches that code.' : 'That didn\'t work. Check the code and your signal.'); }
}
function netView() {
  return `<h2>Reminders</h2><label for="remind">Time</label><input type="time" id="remind" data-set="remind" value="${esc(S.remind)}"><div class="wrap" role="group" aria-label="Days">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n, i) => { const d = (i + 1) % 7; return `<button class="chip" data-act="day" data-i="${d}" aria-pressed="${S.days.includes(d)}">${n}</button>`; }).join('')}</div>
    <p class="soft">Comes within 15 minutes of the time you set, and not at all if you have already stretched that day.</p>
    ${N.push ? '<button class="btn alt" data-act="pushtest">Send me a test</button><button class="btn alt" data-act="pushoff">Turn reminders off</button>' : canPush() ? '<button class="btn" data-act="pushon">Turn reminders on</button>' : `<p class="soft">This browser can't show reminders from Unfurl, so use your calendar instead.</p><a class="btn alt" id="gcal" target="_blank" rel="noopener" href="${gcal()}">Add to Google Calendar</a>`}
    <h2>Backup</h2>${N.code ? `<p>Your backup code. Write it down or keep it with your passwords:</p><p class="code">${N.code}</p><p class="soft" id="bkat">${backupAge()}</p><button class="btn alt" data-act="copycode">Copy the code</button><button class="btn alt" data-act="bkoff">Turn backup off</button>` : '<p class="soft">Keeps a locked copy online after every session. Only your code can open it, so nobody else can read it, and it can\'t be recovered without the code.</p><button class="btn" data-act="bkon">Turn backup on</button>'}
    <p style="margin-top:20px"><label for="getcode">New phone? Enter your backup code</label><input type="text" id="getcode" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></p><button class="btn alt" data-act="bkget">Bring everything back</button>`;
}
// Extra buttons, added to the app's own list
const MORE = {
  mixarea: id => { mixer.areas = mixer.areas.includes(id) ? mixer.areas.filter(x => x !== id) : [...mixer.areas, id]; mixer.r = null; render(1); }, mixnew: () => { buildMix(); render(1); }, mixgo: () => start(mixer.r),
  mixsave: () => { const id = 'my' + Date.now(); S.mine.push({ ...mixer.r, id, note: 'Made by me', name: mixer.r.name.slice(0, 40) }); save(); location.hash = 'routine-' + id; toast('Saved.'); },
  chk: (id, i) => { if (chk[id] === +i) delete chk[id]; else chk[id] = +i; render(1); },
  chksave: () => { if (!Object.keys(chk).length) return toast('Pick at least one answer first.'); if (S.checks.at(-1)?.d === dayKey()) S.checks.pop(); S.checks.push({ d: dayKey(), v: chk }); chk = {}; save(); const n = newMiles(); location.replace('#progress'); toast(n.length ? 'Saved. New milestone: ' + n.join(', ') + '.' : 'Saved.'); },
  feel: id => { const l = S.log.at(-1); l.f = id; if (id !== 'sore') { G.hurt.forEach(x => S.sore[x]--); G.hurt = []; } save(); $('#feel').outerHTML = feelBox(); },
  hurt: id => { const on = G.hurt.includes(id); S.sore[id] = Math.max(0, (S.sore[id] || 0) + (on ? -1 : 1)); G.hurt = on ? G.hurt.filter(x => x !== id) : [...G.hurt, id]; save(); $('#feel').outerHTML = feelBox(); },
  leave: id => { G.after = id; history.back(); },
  day: (_, i) => { const d = +i; S.days = S.days.includes(d) ? S.days.filter(x => x !== d) : [...S.days, d]; if (!S.days.length) { S.days = [d]; toast('Keep at least one day, or turn reminders off.'); } save(); render(1); pushSoon(); },
  pushon: pushOn, pushoff: pushOff, pushtest: pushTest, bkon: backupOn, bkoff: backupOff, bkget: () => backupGet($('#getcode').value), hidesetup: () => { N.hide = true; keepN(); render(1); },
  copycode: async () => { try { await navigator.clipboard.writeText(N.code); toast('Copied.'); } catch { toast('Press and hold the code to copy it.'); } },
};
document.addEventListener('visibilitychange', () => { if (document.hidden && N.dirty) backup(); });
addEventListener('online', () => { if (N.dirty) backup(); if (N.push && !N.synced) pushSync(); });
