'use strict';
const $ = s => document.querySelector(s), app = $('#app'), player = $('#player');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KEY = 'unfurl.v1', fresh = () => ({ name: '', log: [], favs: [], mine: [], skip: [], why: {}, alts: {}, goal: 4, sound: true, voice: false, buzz: true, scale: 1, gap: 6, remind: '20:00' });
let S = fresh();
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('This browser is not letting me save.'); } }
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }

const byId = Object.fromEntries(STRETCHES.map(s => [s.id, s]));
const I = { sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', body: '<circle cx="12" cy="5" r="2.2"/><path d="M4 10l8 1 8-1M12 11v4l-4 6M12 15l4 6"/>', leaf: '<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8"/>', heart: '<path d="M12 20S4 15 4 9.5a4 4 0 018-1 4 4 0 018 1C20 15 12 20 12 20z"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M8 5l11 7-11 7z"/>', prev: '<path d="M18 6l-8 6 8 6zM6 6v12"/>', next: '<path d="M6 6l8 6-8 6zM18 6v12"/>' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const all = () => [...ROUTINES, ...S.mine];
const find = id => all().find(r => r.id === id);
// Alternatives work the same area. If she can't do a stretch, leave out others that ask the same of the body.
const asks = id => (ASKS[id] || '').split(' ').filter(Boolean);
function options(s, used = [], strict = S.why[s.id] === 'cant') {
  const mine = asks(s.id), same = x => asks(x.id).some(a => mine.includes(a));
  const score = x => (x.area[0] === s.area[0] ? 3 : 0) + x.area.filter(a => s.area.includes(a)).length + (x.pos === s.pos ? 1 : 0) - (same(x) ? 1 : 0);
  return STRETCHES.filter(x => x.id !== s.id && !S.skip.includes(x.id) && !used.includes(x.id) && x.area.some(a => s.area.includes(a)) && !(strict && same(x))).sort((a, b) => score(b) - score(a));
}
function standIn(s, used) { const c = byId[S.alts[s.id]]; return c && !S.skip.includes(c.id) && !used.includes(c.id) ? c : options(s, used)[0]; }
function parts(r) {
  const l = r.items.map(i => { const [id, s] = i.split(':'); return { s: byId[id], secs: +s }; }).filter(x => x.s), used = l.map(x => x.s.id);
  return l.map(x => { if (!S.skip.includes(x.s.id)) return x; const s = standIn(x.s, used); if (s) used.push(s.id); return s && { s, secs: x.secs, was: x.s }; }).filter(Boolean);
}
const secsOf = r => parts(r).reduce((t, p) => t + (Math.round(p.secs * S.scale) + S.gap) * (p.s.sides ? 2 : 1), 0);
const mins = r => Math.max(1, Math.round(secsOf(r) / 60)) + ' min';
const days = () => new Set(S.log.map(l => l.d));
function streak() { const k = days(); let d = new Date(), n = 0; if (!k.has(dayKey(d))) d = shift(d, -1); while (k.has(dayKey(d))) { n++; d = shift(d, -1); } return n; }
const monday = () => { const d = new Date(); return shift(d, -((d.getDay() + 6) % 7)); };
const weekCount = () => { const k = days(), m = monday(); return [0, 1, 2, 3, 4, 5, 6].filter(i => k.has(dayKey(shift(m, i)))).length; };

function weekStrip() {
  const k = days(), m = monday(), t = dayKey();
  return `<div class="week" role="img" aria-label="${weekCount()} days stretched this week">` + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((n, i) => { const d = dayKey(shift(m, i)); return `<div class="${k.has(d) ? 'on' : ''} ${d === t ? 'now' : ''}"><i></i>${n}</div>`; }).join('') + '</div>';
}
const cover = (r, c) => figure(parts(r)[Math.min(2, parts(r).length - 1)]?.s.id || 'rest', 0, c);
const tile = r => `<a class="tile tone ${r.tone}" href="#routine-${r.id}" style="text-decoration:none">${cover(r)}<b>${esc(r.name)}</b><span>${mins(r)}</span></a>`;
const row = (s, extra = '') => `<a class="row" href="#stretch-${s.id}" style="text-decoration:none;color:inherit">${figure(s.id)}<div><b>${s.name}</b><span>${extra ||  s.area.map(a => AREAS[a]).join(', ')}</span></div></a>`;
const head = (title, right = '') => `<div class="top"><button class="icon" data-act="back" aria-label="Back">${ic('back')}</button><span>${right}</span></div>${title ? `<h1>${title}</h1>` : ''}`;
let filter = 'all', area = 'all', query = '', draft = null, installEvt = null;

const V = {
  today() {
    const h = new Date().getHours(), when = h < 11 && h >= 4 ? 'morning' : h >= 19 || h < 4 ? 'evening' : 'day';
    const pool = ROUTINES.filter(r => r.when === when && !r.gentle), n = Math.floor(Date.now() / 864e5), pick = pool[n % pool.length];
    const hi = when === 'morning' ? 'Good morning' : when === 'evening' ? 'Good evening' : 'Hello', w = weekCount(), left = S.goal - w;
    const soft = ROUTINES.filter(r => r.gentle && r.when === when), easy = soft[n % soft.length], favs = all().filter(r => S.favs.includes(r.id) && r !== pick), more = (favs.length ? favs : ROUTINES.filter(r => r !== pick && !r.gentle)).slice(0, 4);
    return `<div class="top"><span class="soft">${left > 0 ? `${left} more ${left === 1 ? 'day' : 'days'} to reach this week's goal` : 'Weekly goal reached'}</span><a class="icon" href="#options" aria-label="Options" style="color:inherit">${ic('gear')}</a></div>
      <h1>${hi}${S.name ? ', ' + esc(S.name) : ''}</h1>${weekStrip()}
      <button class="hero tone ${pick.tone}" data-act="play" data-id="${pick.id}">${cover(pick, 'crop')}<b>${pick.name}</b><span>${pick.note}. ${mins(pick)}.</span><span class="go">Start</span></button>
      <a class="row" href="#routine-${easy.id}" style="text-decoration:none;color:inherit">${cover(easy)}<div><b>Stiff or tired today?</b><span>Try ${easy.name}, ${mins(easy)}, gentle</span></div></a>
      <a class="row" href="#moves" style="text-decoration:none;color:inherit"><div><b>My movements</b><span>${S.skip.length ? `${S.skip.length} swapped for something else` : 'Mark anything you can\'t do or don\'t like'}</span></div></a>
      ${installEvt ? '<p style="margin-top:16px"><button class="btn alt" data-act="install">Put Unfurl on my home screen</button></p>' : ''}
      <h2>${favs.length ? 'Your favourites' : 'Or try'}</h2><div class="grid">${more.map(tile).join('')}</div>`;
  },
  routines() {
    const f = { all: () => true, short: r => secsOf(r) < 420, mid: r => secsOf(r) >= 420 && secsOf(r) < 900, long: r => secsOf(r) >= 900, gentle: r => r.gentle, favs: r => S.favs.includes(r.id), mine: r => S.mine.includes(r) };
    const list = all().filter(f[filter]);
    return `<h1>Routines</h1><div class="chips">${[['all', 'All'], ['short', '5 min'], ['mid', '10 min'], ['long', '20 min'], ['gentle', 'Gentle'], ['favs', 'Favourites'], ['mine', 'Made by me']].map(([k, n]) => `<button class="chip" data-act="filter" data-id="${k}" aria-pressed="${k === filter}">${n}</button>`).join('')}</div>
      <div class="grid">${list.map(tile).join('')}</div>${list.length ? '' : `<p class="soft">${filter === 'favs' ? 'Tap the heart on any routine to keep it here.' : 'Nothing here yet. Build your own below.'}</p>`}
      <p style="margin-top:20px"><a class="btn alt" href="#build-new">Build my own routine</a></p>`;
  },
  stretches() {
    return `<h1>Stretches</h1><p style="margin-bottom:14px"><a class="btn alt" href="#moves">Choose what suits me</a></p><input type="search" id="q" placeholder="Search by name or body part" aria-label="Search stretches" value="${esc(query)}"><div class="chips">${[['all', 'All'], ...Object.entries(AREAS)].map(([k, n]) => `<button class="chip" data-act="area" data-id="${k}" aria-pressed="${k === area}">${n}</button>`).join('')}</div><div id="list">${listStretches()}</div>`;
  },
  progress() {
    const now = new Date(), first = new Date(now.getFullYear(), now.getMonth(), 1), k = days(), pad = (first.getDay() + 6) % 7, len = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const total = Math.round(S.log.reduce((t, l) => t + l.s, 0) / 60), st = streak();
    return `<h1>Progress</h1><div class="nums"><div><b>${st}</b>${st === 1 ? 'day' : 'days'} in a row</div><div><b>${weekCount()}/${S.goal}</b>this week</div><div><b>${total}</b>minutes in all</div></div>
      <h2>${now.toLocaleDateString(undefined, { month: 'long' })}</h2><div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<small>${d}</small>`).join('')}${'<b></b>'.repeat(pad)}${Array.from({ length: len }, (_, i) => { const d = dayKey(new Date(now.getFullYear(), now.getMonth(), i + 1)); return `<span class="${k.has(d) ? 'on' : ''} ${d === dayKey() ? 'now' : ''}">${i + 1}</span>`; }).join('')}</div>
      <h2>Recent sessions</h2>${S.log.length ? S.log.slice(-8).reverse().map(l => `<div class="row"><div><b>${esc(l.n)}</b><span>${new Date(l.d + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>${Math.max(1, Math.round(l.s / 60))} min</div>`).join('') : '<p class="soft">Your first session will show up here.</p>'}`;
  },
  routine(id) {
    const r = find(id); if (!r) return V.routines();
    const mine = S.mine.includes(r), fav = S.favs.includes(id);
    return head('', `<button class="icon fav" data-act="fav" data-id="${id}" aria-pressed="${fav}" aria-label="Favourite">${ic('heart')}</button>`)
      + `<div class="stage tone ${r.tone}">${cover(r, 'crop')}</div><h1 style="margin-top:16px">${esc(r.name)}</h1><p class="soft">${esc(r.note)}. ${mins(r)}, ${parts(r).length} stretches.</p>
      <p style="margin:14px 0"><button class="btn" data-act="play" data-id="${id}">Start</button></p>
      ${parts(r).map(p => row(p.s, `${Math.round(p.secs * S.scale)} seconds${p.s.sides ? ' each side' : ''}${p.was ? `. In place of ${p.was.name}` : ''}`)).join('')}
      <p style="margin-top:20px"><a class="btn alt" href="#build-${id}">${mine ? 'Edit this routine' : 'Make my own version'}</a>${mine ? `<button class="btn alt" data-act="del" data-id="${id}">Delete this routine</button>` : ''}</p>`;
  },
  stretch(id) {
    const s = byId[id]; if (!s) return V.stretches();
    return head('') + `<div class="stage tone leaf">${figure(id, 0, 'crop')}</div><h1 style="margin-top:16px">${s.name}</h1><p class="soft">${s.pos}. ${s.area.map(a => AREAS[a]).join(', ')}.${s.prop ? ` You need: ${s.prop.toLowerCase()}.` : ''}</p>
      <ol>${s.do.map(d => `<li>${d}</li>`).join('')}</ol><p><b>Where you feel it:</b> ${s.feel}.</p><p><b>Make it easier:</b> ${s.easy}</p><p style="margin-top:18px"><button class="btn" data-act="one" data-id="${id}">Do this one now</button></p><h2>Does it suit you?</h2>${suit(id)}`;
  },
  moves() {
    return head('My movements') + `<p class="soft">Mark anything you can't do or don't like. Every routine will use the alternative you choose.</p>`
      + Object.entries(AREAS).map(([k, n]) => `<h2>${n}</h2>` + STRETCHES.filter(s => s.area[0] === k).map(s => `<div class="move"><a class="row" href="#stretch-${s.id}" style="text-decoration:none;color:inherit">${figure(s.id)}<div><b>${s.name}</b><span>${s.pos}</span></div></a>${suit(s.id)}</div>`).join('')).join('');
  },
  build(id) {
    if (!draft || draft.src !== id) { const r = find(id), mine = S.mine.includes(r); draft = { src: id, id: mine ? id : '', name: r ? (mine ? r.name : r.name + ', my way') : '', items: r ? [...r.items] : [] }; }
    return head(draft.id ? 'Edit routine' : 'Build a routine') + `<label for="bn">Name</label><input type="text" id="bn" maxlength="40" value="${esc(draft.name)}" placeholder="For example, Sunday slow">
      <p class="soft">${draft.items.length ? `About ${mins(draft)}. Seconds are for each side.` : 'Add a few stretches to begin.'}</p>
      ${draft.items.map((it, i) => { const [sid, sec] = it.split(':'), s = byId[sid]; return `<div class="row edit">${figure(sid)}<div><b>${s.name}</b>${s.sides ? '<span>Both sides</span>' : ''}</div><div><span class="step"><button data-act="less" data-i="${i}" aria-label="Less time">−</button><output>${sec}s</output><button data-act="plus" data-i="${i}" aria-label="More time">+</button></span><span class="step"><button class="icon" data-act="mup" data-i="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>${ic('up')}</button><button class="icon" data-act="mdown" data-i="${i}" aria-label="Move down" ${i < draft.items.length - 1 ? '' : 'disabled'}>${ic('down')}</button><button class="icon" data-act="drop" data-i="${i}" aria-label="Remove ${s.name}">${ic('x')}</button></span></div></div>`; }).join('')}
      <p style="margin:18px 0"><label for="addsel">Add a stretch</label><select id="addsel"><option value="">Choose one</option>${Object.entries(AREAS).map(([k, n]) => `<optgroup label="${n}">${STRETCHES.filter(s => s.area[0] === k && !S.skip.includes(s.id)).map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</optgroup>`).join('')}</select></p>
      <button class="btn" data-act="savedraft">Save routine</button>`;
  },
  options() {
    const sel = (id, opts) => `<select id="${id}" data-set="${id}">${opts.map(([v, n]) => `<option value="${v}" ${String(S[id]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    return head('Options') + `<label for="name">What should Unfurl call you?</label><input type="text" id="name" data-set="name" maxlength="30" value="${esc(S.name)}">
      <label for="goal">Weekly goal</label>${sel('goal', [2, 3, 4, 5, 6, 7].map(n => [n, n + ' days']))}
      <label for="scale">Length of each hold</label>${sel('scale', [[.75, 'Shorter'], [1, 'Standard'], [1.5, 'Longer']])}
      <label for="gap">Time to change position</label>${sel('gap', [[4, '4 seconds'], [6, '6 seconds'], [10, '10 seconds'], [15, '15 seconds']])}
      ${[['sound', 'Chimes'], ['voice', 'Spoken instructions'], ['buzz', 'Vibrate at each change']].map(([k, n]) => `<label class="sw">${n}<input type="checkbox" id="${k}" data-set="${k}" ${S[k] ? 'checked' : ''}></label>`).join('')}
      <h2>Daily reminder</h2><p class="soft">This adds a repeating event to your Google Calendar, which then sends the reminder.</p><label for="remind">Time</label><input type="time" id="remind" data-set="remind" value="${esc(S.remind)}"><a class="btn alt" id="gcal" target="_blank" rel="noopener" href="${gcal()}">Add to Google Calendar</a>
      <h2>Move to another phone</h2><p class="soft">Everything is saved only on this phone. Copy this code and paste it into Unfurl on the new one.</p><button class="btn alt" data-act="copy">Copy my backup code</button><p style="margin-top:12px"><label for="restore">Paste a backup code</label><textarea id="restore" rows="2"></textarea></p><button class="btn alt" data-act="restore">Restore from code</button>
      <h2>Stretch kindly</h2><p>Move slowly, never bounce, and stop at mild tension. If something hurts, tingles or feels wrong, come out of it. If you are pregnant, injured or have ever had surgery, check with a doctor or physio first.</p>`;
  },
};
const pickRow = (list, act, id, cur) => `<div class="alts">${list.map(x => `<button data-act="${act}" data-id="${x.id}" data-i="${id}" aria-pressed="${x.id === cur}">${figure(x.id)}<b>${x.name}</b><span>${x.pos}</span></button>`).join('')}</div>`;
function suit(id) {
  const out = S.skip.includes(id), w = out ? S.why[id] || 'dislike' : 'ok', s = byId[id];
  let h = `<div class="suit" role="group" aria-label="${esc(s.name)}">${[['ok', 'Fine'], ['dislike', "Don't like"], ['cant', "Can't do"]].map(([k, n]) => `<button data-act="suit" data-id="${id}" data-i="${k}" aria-pressed="${k === w}">${n}</button>`).join('')}</div>`;
  if (out) { const l = options(s).slice(0, 4), c = standIn(s, []); if (c && !l.includes(c)) l[l.length < 4 ? l.length : 3] = c;
    h += l.length ? `<p class="soft">Use this instead:</p>${pickRow(l, 'alt', id, c?.id)}` : '<p class="soft">Nothing similar is left, so routines will skip it.</p>'; }
  return h;
}
function gcal() {
  const [h, m] = (S.remind || '20:00').split(':').map(Number), a = new Date(); a.setHours(h, m, 0, 0); const b = new Date(+a + 6e5);
  const f = d => dayKey(d).replace(/-/g, '') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Time to stretch')}&dates=${f(a)}/${f(b)}&recur=${encodeURIComponent('RRULE:FREQ=DAILY')}`;
}
function listStretches() {
  const q = query.trim().toLowerCase(), l = STRETCHES.filter(s => (area === 'all' || s.area.includes(area)) && (!q || [s.name, s.feel, s.pos, ...s.area].join(' ').toLowerCase().includes(q)));
  return l.map(s => row(s)).join('') || '<p class="soft">No match. Try a body part, such as hips.</p>';
}
const TABS = [['today', 'Today', 'sun'], ['routines', 'Routines', 'list'], ['stretches', 'Stretches', 'body'], ['progress', 'Progress', 'leaf']];
function render(keep) {
  const m = location.hash.slice(1).match(/^(\w+)(?:-(.+))?$/) || [], name = V[m[1]] ? m[1] : 'today';
  if (name !== 'build') draft = null;
  app.innerHTML = V[name](m[2]);
  const cur = { routine: 'routines', build: 'routines', stretch: 'stretches', moves: 'stretches', options: 'today' }[name] || name;
  $('#nav').innerHTML = TABS.map(([k, n, i]) => `<a href="#${k}" ${k === cur ? 'aria-current="page"' : ''}>${ic(i)}${n}</a>`).join('');
  if (!keep) scrollTo(0, 0);
}

/* ---------- Player ---------- */
let G = null, ctx = null, lock = null;
function chime(f, len = .5) {
  if (!S.sound || !ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
const buzz = p => { if (S.buzz) try { navigator.vibrate?.(p); } catch { } };
function say(t) { if (!S.voice || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = .92; speechSynthesis.speak(u); }
async function wake(on) { try { if (on && !lock) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => lock = null); } else if (!on && lock) { await lock.release(); lock = null; } } catch { lock = null; } }
function start(r) {
  const steps = parts(r).flatMap(p => (p.s.sides ? [1, 2] : [0]).map(side => ({ s: p.s, side, secs: Math.max(5, Math.round(p.secs * S.scale)) })));
  if (!steps.length) return toast('Add a stretch first.');
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch { }
  G = { r, steps, i: 0, phase: 'ready', left: S.gap, done: 0, paused: false, last: performance.now(), tick: -1 };
  $('#toast').classList.remove('on'); history.pushState({ play: 1 }, ''); player.hidden = false; document.body.style.overflow = 'hidden'; wake(true); draw(); announce(); G.timer = setInterval(loop, 100);
}
const sideName = n => n === 1 ? 'first side' : n === 2 ? 'second side' : '';
function announce() { const p = G.steps[G.i]; say(p.side === 2 ? 'Now the second side.' : `${p.s.name}. ${p.s.do.join(' ')}`); }
function draw() {
  const p = G.steps[G.i], ready = G.phase === 'ready', nx = G.steps[G.i + 1];
  player.className = G.r.tone;
  player.innerHTML = `<div class="pl"><div class="top"><button class="icon" data-act="quit" aria-label="End session">${ic('x')}</button><span>${G.i + 1} of ${G.steps.length}</span><button class="icon" data-act="mute" aria-label="Chimes on or off" aria-pressed="${S.sound}" style="${S.sound ? '' : 'opacity:.4'}"><svg viewBox="0 0 24 24"><path d="M5 9v6h4l5 4V5L9 9zM17.5 9a4 4 0 010 6"/></svg></button></div>
    <div class="bar">${G.steps.map((_, i) => `<i><u style="width:${i < G.i ? 100 : 0}%"></u></i>`).join('')}</div>
    <div class="pic">${figure(p.s.id, p.side === 2, 'breathe')}</div><h1>${p.s.name}</h1><p class="cue"></p><div class="big" role="timer"></div>
    <div class="ctl"><button class="icon" data-act="prev" aria-label="Previous">${ic('prev')}</button><button class="icon main" data-act="pause" aria-label="${G.paused ? 'Resume' : 'Pause'}">${ic(G.paused ? 'play' : 'pause')}</button><button class="icon" data-act="skip" aria-label="Next">${ic('next')}</button></div>
    <p class="next">${nx ? 'Next: ' + (nx.s === p.s ? 'second side' : nx.s.name) : 'Last one'}</p><button class="swap" data-act="swap">Swap this stretch</button></div>`;
  paint();
}
function paint() {
  const p = G.steps[G.i], ready = G.phase === 'ready', t = p.secs - G.left;
  $('.big').textContent = Math.ceil(G.left);
  const c = ready ? (p.side === 2 ? 'Swap to the second side' : p.side ? 'Get into position, first side' : 'Get into position') : p.s.do[Math.min(p.s.do.length - 1, Math.floor(t / Math.max(7, p.secs / p.s.do.length)))];
  const e = $('.cue'); if (e.textContent !== c) e.textContent = c;
  $('.big').style.opacity = ready ? .45 : 1;
  document.querySelectorAll('.bar u')[G.i].style.width = ready ? 0 : t / p.secs * 100 + '%';
}
function loop() {
  const n = performance.now(), dt = (n - G.last) / 1000; G.last = n; if (G.paused) return;
  G.left -= dt; if (G.phase === 'hold') G.done += dt;
  const p = G.steps[G.i], c = Math.ceil(G.left);
  if (p.s.move && !matchMedia('(prefers-reduced-motion:reduce)').matches) { const g = player.querySelector('[data-fig]'); if (g) g.innerHTML = inner(p.s.id, (1 - Math.cos(n / 1000 * Math.PI / 4)) / 2); }
  if (c !== G.tick) { G.tick = c; if (G.phase === 'hold' && c <= 3 && c > 0) chime(440, .15); }
  if (G.left > 0) return paint();
  if (G.phase === 'ready') { G.phase = 'hold'; G.left = p.secs; chime(660); buzz(80); paint(); } else { chime(523, .8); buzz([60, 60, 60]); go(1); }
}
function go(d) {
  if (d > 0 && G.i === G.steps.length - 1) return finish();
  if (d < 0 && G.phase === 'hold' && G.steps[G.i].secs - G.left > 3) d = 0;
  G.i = Math.max(0, G.i + d); G.phase = 'ready'; G.left = S.gap; G.tick = -1; G.last = performance.now(); draw(); announce();
}
function pause(v) { G.paused = v; G.last = performance.now(); if (v) window.speechSynthesis?.cancel(); wake(!v); const b = player.querySelector('.main'); if (b) { b.innerHTML = ic(v ? 'play' : 'pause'); b.setAttribute('aria-label', v ? 'Resume' : 'Pause'); } }
function record() { if (!G || G.logged || G.done < 20) return false; G.logged = true; S.log.push({ d: dayKey(), n: G.r.name, s: Math.round(G.done) }); save(); return true; }
function stop() { clearInterval(G.timer); wake(false); window.speechSynthesis?.cancel(); }
function finish() {
  stop(); G.over = true; const logged = record(), st = streak();
  chime(523, 1); setTimeout(() => chime(784, 1.2), 200);
  player.innerHTML = `<div class="pl" style="justify-content:center"><div class="pic" style="flex:0 1 auto">${figure('standreach')}</div><h1>${logged ? 'Nicely done' : 'All finished'}</h1><p style="text-align:center;font-size:19px;margin-bottom:26px">${logged ? `${Math.max(1, Math.round(G.done / 60))} min of stretching. ${st > 1 ? st + ' days in a row.' : 'Today is on the calendar.'}` : 'You skipped most of that one, so it was not counted.'}</p><button class="btn" style="background:#17301f;color:#fff" data-act="quit">Done</button>${logged && navigator.share ? '<button class="btn alt" style="color:#17301f;box-shadow:inset 0 0 0 2px #17301f55" data-act="share">Tell someone</button>' : ''}</div>`;
}
function close() { if (!G) return; if (!G.over) { stop(); if (record()) toast('Saved what you did.'); } G = null; player.hidden = true; player.innerHTML = ''; document.body.style.overflow = ''; render(); }
addEventListener('popstate', () => { if (G) close(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.over && !G.paused) pause(true); });

/* ---------- Taps and typing ---------- */
const A = {
  back: () => history.length > 1 ? history.back() : location.hash = 'today',
  play: id => start(find(id)), one: id => start({ name: byId[id].name, tone: 'leaf', items: [`${id}:${byId[id].secs}`] }),
  suit: (id, w) => {
    S.skip = S.skip.filter(x => x !== id); delete S.why[id];
    if (w === 'ok') delete S.alts[id]; else { S.skip.push(id); S.why[id] = w; if (!options(byId[id]).some(x => x.id === S.alts[id])) delete S.alts[id]; }
    save(); render(1);
  },
  alt: (id, from) => { S.alts[from] = id; save(); render(1); },
  swap: () => {
    const o = G.steps[G.i], l = options(o.s, G.steps.map(x => x.s.id)).slice(0, 4); if (!l.length) return toast('No similar stretch left to swap in.');
    pause(true);
    player.innerHTML = `<div class="pl"><h1 style="margin-top:20px">Instead of ${o.s.name}</h1><p style="text-align:center;margin-bottom:14px">Tap one to switch to it.</p>${pickRow(l, 'pick', o.s.id)}<label class="sw" style="border:0;margin:10px 0">Do this every time<input type="checkbox" id="always"></label><button class="btn alt" style="color:#17301f;box-shadow:inset 0 0 0 2px #17301f55" data-act="keep">Keep ${o.s.name}</button></div>`;
  },
  keep: () => { G.paused = false; G.last = performance.now(); wake(true); draw(); },
  pick: (id, from) => {
    if ($('#always').checked) { if (!S.skip.includes(from)) S.skip.push(from); S.why[from] ??= 'dislike'; S.alts[from] = id; save(); }
    const o = G.steps[G.i], s = byId[id], a = G.i - (o.side === 2 ? 1 : 0);
    G.steps.splice(a, o.side ? 2 : 1, ...(s.sides ? [1, 2] : [0]).map(side => ({ s, side, secs: o.secs })));
    G.i = a; G.phase = 'ready'; G.left = S.gap; G.tick = -1; A.keep(); announce();
  },
  share: () => navigator.share({ text: `I just did my stretches: ${G.r.name}, ${Math.max(1, Math.round(G.done / 60))} min.` }).catch(() => { }),
  quit: () => history.back(), pause: () => pause(!G.paused), skip: () => go(1), prev: () => go(-1),
  mute: () => { S.sound = !S.sound; save(); player.querySelector('[data-act=mute]').style.opacity = S.sound ? 1 : .4; },
  fav: id => { S.favs = S.favs.includes(id) ? S.favs.filter(x => x !== id) : [...S.favs, id]; save(); render(1); },
  filter: id => { filter = id; render(1); }, area: id => { area = id; render(1); },
  del: id => { const i = S.mine.findIndex(r => r.id === id), r = S.mine[i], b = document.querySelector('[data-act=del]'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete ' + r.name; return; } S.mine.splice(i, 1); S.favs = S.favs.filter(x => x !== id); save(); location.replace('#routines'); toast('Deleted.'); },
  savedraft: () => {
    if (!draft.items.length) return toast('Add at least one stretch.');
    const r = { id: draft.id || 'my' + Date.now(), name: draft.name.trim() || 'My routine', note: 'Made by me', tone: 'leaf', items: draft.items }, i = S.mine.findIndex(x => x.id === r.id);
    i < 0 ? S.mine.push(r) : S.mine[i] = r; save(); draft = null; location.replace('#routine-' + r.id); toast('Saved.');
  },
  install: async () => { const e = installEvt; installEvt = null; await e.prompt(); render(1); },
  copy: async () => { const t = JSON.stringify(S); try { await navigator.clipboard.writeText(t); toast('Copied. Paste it somewhere safe.'); } catch { $('#restore').value = t; $('#restore').select(); toast('Copy the code from the box below.'); } },
  restore: () => { try { const d = JSON.parse($('#restore').value); if (!Array.isArray(d.log) || !Array.isArray(d.mine) || !Array.isArray(d.favs)) throw 0; const base = fresh(), ok = r => /^my\d+$/.test(r.id) && Array.isArray(r.items) && r.items.every(i => /^\w+:\d+$/.test(i) && byId[i.split(':')[0]]);
      for (const k of Object.keys(base)) if (typeof d[k] === typeof base[k]) base[k] = d[k];
      base.mine = d.mine.filter(ok).map(r => ({ id: r.id, name: String(r.name), note: 'Made by me', tone: 'leaf', items: r.items })); base.log = d.log.filter(l => /^\d{4}-\d\d-\d\d$/.test(l.d) && l.s >= 0).map(l => ({ d: l.d, n: String(l.n), s: +l.s })); base.favs = d.favs.map(String); base.skip = base.skip.map(String).filter(x => byId[x]); base.why = Object.fromEntries(Object.entries(d.why || {}).filter(([k, v]) => byId[k] && ['cant', 'dislike'].includes(v))); base.alts = Object.fromEntries(Object.entries(d.alts || {}).filter(([k, v]) => byId[k] && byId[v])); S = base; save(); render(); toast('Restored.'); } catch { toast('That does not look like an Unfurl code.'); } },
};
const editItem = (i, f) => { f(draft.items, +i); render(1); };
const time = d => (a, i) => { const [id, s] = a[i].split(':'); a[i] = `${id}:${Math.min(300, Math.max(10, +s + d))}`; };
const swap = d => (a, i) => { [a[i], a[i + d]] = [a[i + d], a[i]]; };
A.less = (_, i) => editItem(i, time(-5)); A.plus = (_, i) => editItem(i, time(5)); A.mup = (_, i) => editItem(i, swap(-1)); A.mdown = (_, i) => editItem(i, swap(1)); A.drop = (_, i) => editItem(i, (a, n) => a.splice(n, 1));
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) A[b.dataset.act](b.dataset.id, b.dataset.i); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { query = t.value; $('#list').innerHTML = listStretches(); }
  if (t.id === 'bn') draft.name = t.value;
  if (t.id === 'addsel' && t.value) { draft.items.push(`${t.value}:${byId[t.value].secs}`); render(1); $('#addsel').focus(); }
  if (t.dataset.set) { const k = t.dataset.set; S[k] = t.type === 'checkbox' ? t.checked : typeof S[k] === 'number' ? +t.value : t.value; save(); if (k === 'remind') $('#gcal').href = gcal(); }
});
addEventListener('hashchange', () => { if (!G) render(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!G && !location.hash.slice(1).startsWith('build')) render(1); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !G && /^#?(today|progress)?$/.test(location.hash)) render(1); });
render();
navigator.storage?.persist?.().catch(() => { });
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => { });
