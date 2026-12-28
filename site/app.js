'use strict';
const $ = s => document.querySelector(s), app = $('#app'), player = $('#player');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KEY = 'unfurl.v1', fresh = () => ({ name: '', log: [], favs: [], mine: [], skip: [], why: {}, alts: {}, plan: null, wait: false, tap: false, checks: [], sore: {}, got: [], plansDone: 0, amb: 'off', days: [0, 1, 2, 3, 4, 5, 6], goal: 4, sound: true, voice: false, buzz: true, scale: 1, gap: 6, remind: '20:00', gear: null });
let S = fresh();
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('This browser is not letting me save.'); } backupSoon(); }
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }

const byId = Object.fromEntries(STRETCHES.map(s => [s.id, s]));
const I = { sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', body: '<circle cx="12" cy="5" r="2.2"/><path d="M4 10l8 1 8-1M12 11v4l-4 6M12 15l4 6"/>', leaf: '<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8"/>', heart: '<path d="M12 20S4 15 4 9.5a4 4 0 018-1 4 4 0 018 1C20 15 12 20 12 20z"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M8 5l11 7-11 7z"/>', prev: '<path d="M18 6l-8 6 8 6zM6 6v12"/>', sound: '<path d="M5 9v6h4l5 4V5L9 9zM17.5 9a4 4 0 010 6"/>', next: '<path d="M6 6l8 6-8 6zM18 6v12"/>' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const all = () => [...ROUTINES, ...S.mine];
const find = id => all().find(r => r.id === id);
// Alternatives work the same area. If she can't do a stretch, leave out others that ask the same of the body.
const asks = id => (ASKS[id] || '').split(' ').filter(Boolean);
// Equipment not everyone has to hand: never chosen for her, only offered further down the list
const has = k => (S.gear || HOUSEHOLD).includes(k);
const gear = s => s.gear.some(k => !has(k));
// Once she has said what she owns, movements that need anything else are swapped, like ones she has marked
const lacks = s => !!S.gear && gear(s);
const out = s => S.skip.includes(s.id) || lacks(s);
function options(s, used = [], strict = S.why[s.id] === 'cant') {
  const mine = asks(s.id), same = x => asks(x.id).some(a => mine.includes(a));
  const score = x => (x.area[0] === s.area[0] ? 3 : 0) + x.area.filter(a => s.area.includes(a)).length + (x.pos === s.pos ? 1 : 0) - (same(x) ? 1 : 0) - (gear(x) ? 3 : 0);
  return STRETCHES.filter(x => x.id !== s.id && !out(x) && !used.includes(x.id) && x.area.some(a => s.area.includes(a)) && !(strict && same(x))).sort((a, b) => score(b) - score(a));
}
function standIn(s, used) { const c = byId[S.alts[s.id]]; return c && !out(c) && !used.includes(c.id) ? c : options(s, used)[0]; }
function parts(r) {
  const l = r.items.map(i => { const [id, s] = i.split(':'); return { s: byId[id], secs: +s }; }).filter(x => x.s), used = l.map(x => x.s.id);
  return l.map(x => { if (!out(x.s)) return x; const s = standIn(x.s, used); if (s) used.push(s.id); return s && { s, secs: x.secs, was: x.s }; }).filter(Boolean);
}
// Holds are measured in seconds, moves in whole repetitions.
function size(s, raw) { const t = Math.max(5, Math.round(raw * S.scale)); if (!s.tempo) return { secs: t, reps: 0 }; const reps = Math.max(2, Math.round(t / s.tempo)); return { reps, secs: reps * s.tempo }; }
const amount = (s, raw) => { const z = size(s, raw); return (z.reps ? z.reps + ' reps' : z.secs + ' seconds') + (s.sides ? ' each side' : ''); };
const secsOf = r => parts(r).reduce((t, p) => t + (size(p.s, p.secs).secs + S.gap) * (p.s.sides ? 2 : 1), 0);
const plan = () => { const p = S.plan && PLANS.find(x => x.id === S.plan.id), r = p && find(p.days[S.plan.n]); return r ? { p, r, n: S.plan.n } : null; };
const needs = r => { const l = [...new Set(parts(r).map(p => p.s.prop).filter(Boolean).map(x => x.toLowerCase()))]; return l.length ? ` You need: ${l.join(', ')}.` : ''; };
const mins = r => Math.max(1, Math.round(secsOf(r) / 60)) + ' min';
const days = () => new Set(S.log.map(l => l.d));
function streak() { const k = days(); let d = new Date(), n = 0; if (!k.has(dayKey(d))) d = shift(d, -1); while (k.has(dayKey(d))) { n++; d = shift(d, -1); } return n; }
const monday = () => { const d = new Date(); return shift(d, -((d.getDay() + 6) % 7)); };
const weekCount = () => { const k = days(), m = monday(); return [0, 1, 2, 3, 4, 5, 6].filter(i => k.has(dayKey(shift(m, i)))).length; };

function weekStrip() {
  const k = days(), m = monday(), t = dayKey();
  return `<div class="week" role="img" aria-label="${weekCount()} days stretched this week">` + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((n, i) => { const d = dayKey(shift(m, i)); return `<div class="${k.has(d) ? 'on' : ''} ${d === t ? 'now' : ''}"><i></i>${n}</div>`; }).join('') + '</div>';
}
const FOCUS = { neck: 'screen-neck', shoulders: 'stiff-shoulders', arms: 'hands-wrists', back: 'low-back', core: 'quiet-core', hips: 'hip-room', glutes: 'deep-glutes', thighs: 'inner-thigh', hams: 'hamstring-help', feet: 'happy-feet' };
// Seconds given to each area over the last two weeks
function balance() { const from = dayKey(shift(new Date(), -13)), b = Object.fromEntries(Object.keys(AREAS).map(k => [k, 0])); S.log.forEach(l => { if (l.d >= from) for (const k in l.a || {}) if (k in b) b[k] += l.a[k]; }); return b; }
function least() { const b = Object.entries(balance()); return b.some(x => x[1]) ? b.sort((x, y) => x[1] - y[1])[0][0] : null; }
// Days stretched in the last 28, against the weekly goal
function rhythm() { const k = days(); let n = 0; for (let i = 0; i < 28; i++) if (k.has(dayKey(shift(new Date(), -i)))) n++; return Math.min(100, Math.round(n / (S.goal * 4) * 100)); }
const cover = (r, c) => figure(parts(r)[Math.min(2, parts(r).length - 1)]?.s.id || 'rest', 0, c);
const tile = r => `<a class="tile tone ${r.tone}" href="#routine-${r.id}" style="text-decoration:none">${cover(r)}<b>${esc(r.name)}</b><span>${mins(r)}</span></a>`;
const row = (s, extra = '') => `<a class="row" href="#stretch-${s.id}" style="text-decoration:none;color:inherit">${figure(s.id)}<div><b>${s.name}</b><span>${extra ||  s.area.map(a => AREAS[a]).join(', ')}</span></div></a>`;
const head = (title, right = '') => `<div class="top"><button class="icon" data-act="back" aria-label="Back">${ic('back')}</button><span>${right}</span></div>${title ? `<h1>${title}</h1>` : ''}`;
// Joins the routines made for that time of day, so the suggestion changes daily
const MORNING_EVENING = { morning: ['whole-ten', 'move-well', 'stand-taller', 'upper-back'], evening: ['low-back', 'neck-to-tail', 'inner-thigh', 'deep-glutes'] };
let from = '', filter = 'all', area = 'all', query = '', rq = '', kind = '', level = '', pos = '', kit = '', month = 0, draft = null, installEvt = null;

const V = {
  today() {
    const h = new Date().getHours(), when = h < 11 && h >= 4 ? 'morning' : h >= 19 || h < 4 ? 'evening' : 'day';
    const n = Math.floor(Date.now() / 864e5), pool = ROUTINES.filter(r => !r.gentle && (when === 'day' ? !r.when && r.group !== 'Sport and exercise' && r.group !== 'Everyday life' && secsOf(r) < 900 : r.when === when || MORNING_EVENING[when].includes(r.id)));
    const pl = plan(), pick = pl ? pl.r : pool[n % pool.length], low = least();
    const hi = when === 'morning' ? 'Good morning' : when === 'evening' ? 'Good evening' : 'Hello', w = weekCount(), left = S.goal - w;
    const soft = ROUTINES.filter(r => r.gentle && r.when === when), easy = soft[n % soft.length], favs = all().filter(r => S.favs.includes(r.id) && r !== pick), more = (favs.length ? favs : ROUTINES.filter(r => ['whole-ten', 'low-back', 'move-well', 'stand-taller', 'hips-easy', 'long-legs'].includes(r.id) && r !== pick)).slice(0, 4);
    return `<div class="top"><span class="soft">${left > 0 ? `${left} more ${left === 1 ? 'day' : 'days'} to reach this week's goal` : 'Weekly goal reached'}</span><a class="icon" href="#options" aria-label="Options" style="color:inherit">${ic('gear')}</a></div>
      <h1>${hi}${S.name ? ', ' + esc(S.name) : ''}</h1>${weekStrip()}
      <button class="hero tone ${pick.tone}" data-act="play" data-id="${pick.id}">${cover(pick, 'crop')}<b>${esc(pick.name)}</b><span>${pl ? `${pl.p.name}, session ${pl.n + 1} of ${pl.p.days.length}` : esc(pick.note)}. ${mins(pick)}.</span><span class="go">Start</span></button>
      ${S.gear ? '' : '<a class="row" href="#gear" style="text-decoration:none;color:inherit"><div><b>What equipment have you got?</b><span>So every session only uses things you own</span></div></a>'}
      <a class="row" href="#mix" style="text-decoration:none;color:inherit"><div><b>Build me a session</b><span>Pick your minutes and body areas</span></div></a>
      ${soreOnes().slice(0, 1).map(id => `<a class="row" href="#stretch-${id}" style="text-decoration:none;color:inherit">${figure(id)}<div><b>${byId[id].name} keeps feeling sore</b><span>Choose something else for it</span></div></a>`).join('')}
      ${checkDue() ? `<a class="row" href="#check" style="text-decoration:none;color:inherit"><div><b>${S.checks.length ? 'Monthly flexibility check' : 'Measure your starting point'}</b><span>Six quick measurements, about 5 minutes</span></div></a>` : ''}
      ${S.log.length && !N.hide && !(N.push && N.code) ? `<div class="row"><a href="#options-online" style="flex:1;text-decoration:none;color:inherit"><b>Turn on ${[!N.push && 'reminders', !N.code && 'backup'].filter(Boolean).join(' and ')}</b><span>Takes a minute, in Options</span></a><button class="icon" data-act="hidesetup" aria-label="Hide this">${ic('x')}</button></div>` : ''}
      <a class="row" href="#routine-${easy.id}" style="text-decoration:none;color:inherit">${cover(easy)}<div><b>Stiff or tired today?</b><span>Try ${easy.name}, ${mins(easy)}, gentle</span></div></a>
      ${low ? `<a class="row" href="#routine-${FOCUS[low]}" style="text-decoration:none;color:inherit">${cover(find(FOCUS[low]))}<div><b>Least stretched: ${AREAS[low].toLowerCase()}</b><span>Try ${find(FOCUS[low]).name}, ${mins(find(FOCUS[low]))}</span></div></a>` : ''}
      ${pl ? '' : '<a class="row" href="#plans" style="text-decoration:none;color:inherit"><div><b>Follow a plan</b><span>One routine a session, with the choosing done for you</span></div></a>'}
      <a class="row" href="#moves" style="text-decoration:none;color:inherit"><div><b>My movements</b><span>${S.skip.length ? `${S.skip.length} swapped for something else` : 'Mark anything you can\'t do or don\'t like'}</span></div></a>
      ${installEvt ? '<p style="margin-top:16px"><button class="btn alt" data-act="install">Put Unfurl on my home screen</button></p>' : ''}
      <h2>${favs.length ? 'Your favourites' : 'Or try'}</h2><div class="grid">${more.map(tile).join('')}</div>`;
  },
  mix: () => mixView(),
  check: () => checkView(),
  routines() {
    return `<h1>Routines</h1><input type="search" id="rq" placeholder="Search, for example hips or desk" aria-label="Search routines" value="${esc(rq)}"><div class="chips">${[['all', 'All'], ['short', 'About 5 min'], ['mid', '10 min'], ['long', '15 min or more'], ['gentle', 'Gentle'], ['favs', 'Favourites'], ['mine', 'Made by me']].map(([k, n]) => `<button class="chip" data-act="filter" data-id="${k}" aria-pressed="${k === filter}">${n}</button>`).join('')}</div>
      <p><a class="btn alt" href="#mix">Build me a session</a><a class="btn alt" href="#plans">Plans over several days</a><a class="btn alt" href="#build-new">Build my own routine</a></p><div id="rlist">${listRoutines()}</div>`;
  },
  plans() {
    return head('Plans') + `<p class="soft">A plan moves on when you finish a session, so a missed day never puts you behind.</p>` + PLANS.map(p => `<a class="plan tone ${p.tone}" href="#plan-${p.id}">${cover(find(p.days[0]))}<div><b>${p.name}</b><span>${p.note}${S.plan?.id === p.id ? `. ${S.plan.n} done` : ''}</span></div></a>`).join('');
  },
  plan(id) {
    const p = PLANS.find(x => x.id === id); if (!p) return V.plans(); const on = S.plan?.id === id, n = on ? S.plan.n : 0;
    return head(p.name) + `<p class="soft">${p.note}.</p><p style="margin:14px 0">${on ? `<button class="btn" data-act="play" data-id="${p.days[n]}">Start session ${n + 1}</button><button class="btn alt" data-act="planoff">Stop this plan</button>` : `<button class="btn" data-act="planon" data-id="${id}">Follow this plan</button>${S.plan ? '<span class="soft">This replaces the plan you are on.</span>' : ''}`}</p>`
      + p.days.map((d, i) => { const r = find(d); return `<a class="row" href="#routine-${d}" style="text-decoration:none;color:inherit;${i < n ? 'opacity:.5' : ''}">${cover(r)}<div><b>${i + 1}. ${r.name}</b><span>${i < n ? 'Done' : mins(r)}</span></div></a>`; }).join('');
  },
  stretches() {
    return `<h1>Stretches</h1><p style="margin-bottom:14px"><a class="btn alt" href="#moves">Choose what suits me</a></p><input type="search" id="q" placeholder="Search by name or body part" aria-label="Search stretches" value="${esc(query)}"><div class="chips">${[['all', 'All'], ...Object.entries(AREAS)].map(([k, n]) => `<button class="chip" data-act="area" data-id="${k}" aria-pressed="${k === area}">${n}</button>`).join('')}</div><div class="three">${pickSel('kind', 'Type', TYPES)}${pickSel('level', 'Level', LEVELS)}${pickSel('pos', 'Position', Object.fromEntries(['Lying', 'Floor', 'Kneeling', 'Chair', 'Standing'].map(x => [x, x])))}${pickSel('kit', 'Equipment', { none: 'None needed', mine: 'What I have', ...Object.fromEntries(Object.entries(GEAR).map(([k, v]) => [k, v[0].split(/,| or /)[0]])) })}</div><div id="list">${listStretches()}</div>`;
  },
  progress() {
    const today = new Date(), now = new Date(today.getFullYear(), today.getMonth() + month, 1), k = days(), pad = (now.getDay() + 6) % 7, len = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const total = Math.round(S.log.reduce((t, l) => t + l.s, 0) / 60), st = streak(), rh = rhythm(), b = Object.entries(balance()), top = Math.max(1, ...b.map(x => x[1]));
    return `<h1>Progress</h1><div class="nums"><div><b>${st}</b>${st === 1 ? 'day' : 'days'} in a row</div><div><b>${weekCount()}/${S.goal}</b>this week</div><div><b>${total}</b>minutes in all</div></div>
      <h2>Rhythm: ${rh}%</h2><div class="meter" role="img" aria-label="${rh} percent"><u style="width:${rh}%"></u></div><p class="soft">How closely the last four weeks match your goal of ${S.goal} days a week. One missed day barely moves it.</p>
      <h2>Flexibility</h2>${checkSummary()}
      ${(f => f.length ? `<p style="margin-top:16px">You felt looser after <b>${f.filter(l => l.f === 'looser').length} of ${f.length}</b> sessions you rated.</p>` : '')(S.log.filter(l => l.f))}
      <h2>Body balance, last two weeks</h2>${b.map(([a, v]) => `<a class="bal" href="#routine-${FOCUS[a]}"><span>${AREAS[a]}</span><i><u style="width:${v / top * 100}%"></u></i><em>${v ? (v < 60 ? '<1' : Math.round(v / 60)) + ' min' : 'None'}</em></a>`).join('')}<p class="soft">Tap an area for a routine that works on it.</p>
      <div class="top" style="margin-top:22px"><button class="icon" data-act="month" data-i="-1" aria-label="Previous month">${ic('back')}</button><h2 style="margin:0">${now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><button class="icon" data-act="month" data-i="1" aria-label="Next month" style="transform:scaleX(-1)" ${month < 0 ? '' : 'disabled'}>${ic('back')}</button></div><div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<small>${d}</small>`).join('')}${'<b></b>'.repeat(pad)}${Array.from({ length: len }, (_, i) => { const d = dayKey(new Date(now.getFullYear(), now.getMonth(), i + 1)); return `<span class="${k.has(d) ? 'on' : ''} ${d === dayKey() ? 'now' : ''}">${i + 1}</span>`; }).join('')}</div>
      <h2>Milestones</h2>${milesView()}
      <h2>Recent sessions</h2>${S.log.length ? S.log.slice(-20).reverse().map(l => `<div class="row"><div><b>${esc(l.n)}</b><span>${new Date(l.d + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}${FEELS[l.f] ? '. ' + FEELS[l.f] : ''}</span></div>${Math.max(1, Math.round(l.s / 60))} min</div>`).join('') : '<p class="soft">Your first session will show up here.</p>'}`;
  },
  routine(id) {
    const r = find(id); if (!r) return V.routines();
    const mine = S.mine.includes(r), fav = S.favs.includes(id);
    return head('', `<button class="icon fav" data-act="fav" data-id="${id}" aria-pressed="${fav}" aria-label="Favourite">${ic('heart')}</button>`)
      + `<div class="stage tone ${r.tone}">${cover(r, 'crop')}</div><h1 style="margin-top:16px">${esc(r.name)}</h1><p class="soft">${esc(r.note)}. ${mins(r)}, ${parts(r).length} stretches.${needs(r)}</p>${S.gear || !parts(r).some(p => gear(p.s)) ? '' : '<p style="margin-top:8px"><a href="#gear">Tell Unfurl what you have</a> and it will swap what you can\'t do.</p>'}
      <p style="margin:14px 0"><button class="btn" data-act="play" data-id="${id}">Play the whole routine</button></p>${flows()}
      ${parts(r).map(p => row(p.s, `${amount(p.s, p.secs)}${p.was ? `. In place of ${p.was.name}` : ''}`)).join('')}
      <p style="margin-top:20px"><a class="btn alt" href="#build-${id}">${mine ? 'Edit this routine' : 'Make my own version'}</a>${mine ? `<button class="btn alt" data-act="del" data-id="${id}">Delete this routine</button>` : ''}</p>`;
  },
  stretch(id) {
    const s = byId[id]; if (!s) return V.stretches();
    return head('') + `<div class="stage tone leaf">${figure(id, 0, 'crop')}</div><h1 style="margin-top:16px">${s.name}</h1><p class="soft">${TYPES[s.type]}, ${LEVELS[s.level].toLowerCase()}. ${s.pos}. ${s.area.map(a => AREAS[a]).join(', ')}.${s.prop ? ` You need: ${s.prop.toLowerCase()}.` : ''}</p>${lacks(s) ? '<p>Your routines swap this one, because of <a href="#gear">the equipment you have</a>.</p>' : ''}
      <ol>${s.do.map(d => `<li>${d}</li>`).join('')}</ol><p><b>How much:</b> ${amount(s, s.secs)}.</p><p><b>Where you feel it:</b> ${s.feel}.</p><p><b>Make it easier:</b> ${s.easy}</p><p style="margin-top:18px"><button class="btn" data-act="one" data-id="${id}">Do just this one</button>${from && find(from) ? `<button class="btn alt" data-act="play" data-id="${from}">Play all of ${esc(find(from).name)}</button>` : ''}<a class="btn alt" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent('how to ' + s.name + ' ' + TYPES[s.type] + ' exercise')}">Find a video on YouTube</a></p><h2>Does it suit you?</h2>${S.sore[id] ? `<p>You marked this as sore ${S.sore[id] === 1 ? 'once' : S.sore[id] + ' times'}.</p>` : ''}${suit(id)}`;
  },
  moves() {
    return head('My movements') + `<p class="soft">Mark anything you can't do or don't like. Every routine will use the alternative you choose.</p>`
      + Object.entries(AREAS).map(([k, n]) => `<h2>${n}</h2>` + STRETCHES.filter(s => s.area[0] === k).map(s => `<div class="move"><a class="row" href="#stretch-${s.id}" style="text-decoration:none;color:inherit">${figure(s.id)}<div><b>${s.name}</b><span>${s.pos}</span></div></a>${suit(s.id)}</div>`).join('')).join('');
  },
  build(id) {
    if (!draft || draft.src !== id) { const r = find(id), mine = S.mine.includes(r); draft = { src: id, id: mine ? id : '', name: r ? (mine ? r.name : r.name + ', my way') : '', items: r ? [...r.items] : [] }; }
    return head(draft.id ? 'Edit routine' : 'Build a routine') + `<label for="bn">Name</label><input type="text" id="bn" maxlength="40" value="${esc(draft.name)}" placeholder="For example, Sunday slow">
      <p class="soft">${draft.items.length ? `About ${mins(draft)}. Times and reps are for each side.` : 'Add a few stretches to begin.'}</p>
      ${draft.items.map((it, i) => { const [sid, sec] = it.split(':'), s = byId[sid]; return `<div class="row edit">${figure(sid)}<div><b>${s.name}</b>${s.sides ? '<span>Both sides</span>' : ''}</div><div><span class="step"><button data-act="less" data-i="${i}" aria-label="Less time">−</button><output>${s.tempo ? '×' + Math.round(sec / s.tempo) : sec + 's'}</output><button data-act="plus" data-i="${i}" aria-label="More time">+</button></span><span class="step"><button class="icon" data-act="mup" data-i="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>${ic('up')}</button><button class="icon" data-act="mdown" data-i="${i}" aria-label="Move down" ${i < draft.items.length - 1 ? '' : 'disabled'}>${ic('down')}</button><button class="icon" data-act="drop" data-i="${i}" aria-label="Remove ${s.name}">${ic('x')}</button></span></div></div>`; }).join('')}
      <p style="margin:18px 0"><label for="addsel">Add a stretch</label><select id="addsel"><option value="">Choose one</option>${Object.entries(AREAS).map(([k, n]) => `<optgroup label="${n}">${STRETCHES.filter(s => s.area[0] === k && !out(s)).map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</optgroup>`).join('')}</select></p>
      <button class="btn" data-act="savedraft">Save routine</button>`;
  },
  gear() {
    return head('Your equipment') + `<p class="soft">Tick what you have to hand. Unfurl swaps anything that needs something else. Most movements need nothing at all.</p>`
      + Object.entries(GEAR).map(([k, [n, ]]) => `<label class="sw">${n}<input type="checkbox" data-gear="${k}" ${has(k) ? 'checked' : ''}></label>`).join('')
      + `<p class="soft" id="gearn" style="margin:16px 0">${gearCount()}</p><button class="btn" data-act="gearok">${S.gear ? 'Done' : 'That\'s what I have'}</button>`;
  },
  options() {
    const sel = (id, opts) => `<select id="${id}" data-set="${id}">${opts.map(([v, n]) => `<option value="${v}" ${String(S[id]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    return head('Options') + `<label for="name">What should Unfurl call you?</label><input type="text" id="name" data-set="name" maxlength="30" value="${esc(S.name)}">
      <p><a class="btn alt" href="#gear">Equipment you have</a></p>
      <label for="goal">Weekly goal</label>${sel('goal', [2, 3, 4, 5, 6, 7].map(n => [n, n + ' days']))}
      <label for="scale">Length of each hold</label>${sel('scale', [[.75, 'Shorter'], [1, 'Standard'], [1.5, 'Longer']])}
      <label for="gap">Time to change position</label>${sel('gap', [[4, '4 seconds'], [6, '6 seconds'], [10, '10 seconds'], [15, '15 seconds']])}
      ${[['sound', 'Sound'], ['voice', 'Spoken instructions'], ['buzz', 'Vibrate at each change'], ['wait', 'Wait for my tap before each stretch'], ['tap', 'Let me count reps myself']].map(([k, n]) => `<label class="sw">${n}<input type="checkbox" id="${k}" data-set="${k}" ${S[k] ? 'checked' : ''}></label>`).join('')}
      <p style="margin-top:16px"><label for="amb">Background sound during sessions</label>${sel('amb', Object.entries(SOUNDS))}</p>
      <div id="online">${netView()}</div>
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
// Says that a routine runs by itself, or what is stopping it
const flows = () => S.wait || S.tap ? `<p class="soft">You have asked it to wait for ${S.wait && S.tap ? 'your tap before each stretch and to let you count reps' : S.wait ? 'your tap before each stretch' : 'you to count reps'}.</p><p><button class="btn alt" data-act="nonstop">Run by itself instead</button></p>` : '<p class="soft">Runs by itself from one stretch to the next. Pause whenever you like.</p>';
const gearCount = () => `${STRETCHES.filter(s => !gear(s)).length} of ${STRETCHES.length} movements work with what you have.`;
function listStretches() {
  const q = query.trim().toLowerCase(), l = STRETCHES.filter(s => (area === 'all' || s.area.includes(area)) && (!kind || s.type === kind) && (!level || s.level === +level) && (!pos || s.pos === pos) && (!kit || (kit === 'none' ? !s.gear.length : kit === 'mine' ? !gear(s) : s.gear.includes(kit))) && (!q || [s.name, s.feel, s.pos, TYPES[s.type], ...s.area.map(a => AREAS[a])].join(' ').toLowerCase().includes(q)));
  return l.map(s => row(s)).join('') || '<p class="soft">No match. Try a body part, such as hips.</p>';
}
const pickSel = (id, any, o) => `<select id="${id}" data-pick="${id}" aria-label="${any}"><option value="">${any}</option>${Object.entries(o).map(([k, n]) => `<option value="${k}" ${String({ kind, level, pos, kit }[id]) === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
function listRoutines() {
  const f = { all: () => true, short: r => secsOf(r) < 420, mid: r => secsOf(r) >= 420 && secsOf(r) < 810, long: r => secsOf(r) >= 810, gentle: r => r.gentle, favs: r => S.favs.includes(r.id), mine: r => S.mine.includes(r) }, q = rq.trim().toLowerCase();
  const l = all().filter(r => !(r.kit && S.gear && !has(r.kit))).filter(f[filter]).filter(r => !q || [r.name, r.note, r.group, ...parts(r).flatMap(p => [p.s.name, ...(q.length > 3 ? p.s.area.slice(0, 1).map(a => AREAS[a]) : [])])].join(' ').toLowerCase().includes(q));
  if (q) l.sort((a, b) => [a, b].map(r => (r.name + r.note + r.group).toLowerCase().includes(q) ? 0 : 1).reduce((x, y) => x - y));
  if (!l.length) return `<p class="soft">${filter === 'favs' ? 'Tap the heart on any routine to keep it here.' : filter === 'mine' ? 'Nothing here yet. Build your own above.' : 'No match. Try a body part or an activity.'}</p>`;
  if (q) return `<div class="grid">${l.map(tile).join('')}</div>`;
  return ['Made by me', ...new Set(ROUTINES.map(r => r.group))].map(g => { const x = l.filter(r => (r.group || 'Made by me') === g); return x.length ? `<h2>${g}</h2><div class="grid">${x.map(tile).join('')}</div>` : ''; }).join('');
}
const TABS = [['today', 'Today', 'sun'], ['routines', 'Routines', 'list'], ['stretches', 'Stretches', 'body'], ['progress', 'Progress', 'leaf']];
function render(keep) {
  const m = location.hash.slice(1).match(/^(\w+)(?:-(.+))?$/) || [], name = V[m[1]] ? m[1] : 'today';
  if (name !== 'build') draft = null;
  if (name === 'routine') from = m[2]; else if (name !== 'stretch') from = '';
  app.innerHTML = V[name](m[2]);
  const cur = { routine: 'routines', build: 'routines', plans: 'routines', plan: 'routines', stretch: 'stretches', moves: 'stretches', options: 'today', gear: 'today', mix: 'routines', check: 'progress' }[name] || name;
  $('#nav').innerHTML = TABS.map(([k, n, i]) => `<a href="#${k}" ${k === cur ? 'aria-current="page"' : ''}>${ic(i)}${n}</a>`).join('');
  if (!keep) { scrollTo(0, 0); if (m[2] === 'online') $('#online').scrollIntoView(); }
}

/* ---------- Player ---------- */
let G = null, ctx = null, lock = null;
function chime(f, len = .5, vol = .22) {
  if (!S.sound || !ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
const buzz = p => { if (S.buzz) try { navigator.vibrate?.(p); } catch { } };
function say(t, count) { if (!S.voice || !S.sound || count && window.speechSynthesis?.speaking || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = .92; speechSynthesis.speak(u); }
let awake = false, asking = false;
async function wake(on) {
  awake = on; if (asking) return;
  if (!on) { const l = lock; lock = null; l?.release().catch(() => { }); return; }
  if (lock) return; asking = true;
  try { const l = await navigator.wakeLock?.request('screen'); if (l) { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } } catch { }
  asking = false; if (!awake) wake(false);
}
const still = matchMedia('(prefers-reduced-motion:reduce)');
const steps = (s, raw) => (s.sides ? [1, 2] : [0]).map(side => ({ s, side, raw, ...size(s, raw) }));
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const myCount = p => p.reps && S.tap;
function start(r) {
  const list = parts(r).flatMap(p => steps(p.s, p.secs));
  if (!list.length) return toast('Add a stretch first.');
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch { }
  const again = !!G; if (again) stop();
  G = { r, steps: list, i: 0, done: 0, areas: {}, paused: false, hurt: [] };
  ambStart(); if (!again) history.pushState({ play: 1 }, '');
  $('#toast').classList.remove('on'); player.hidden = false; document.body.style.overflow = 'hidden'; wake(true); begin(); G.timer = setInterval(loop, 60);
}
// Every step starts with a moment to get into position.
function begin(quiet) { G.phase = 'ready'; G.left = S.gap; G.t = 0; G.count = 0; G.tick = -1; G.half = false; G.last = performance.now(); draw(); if (!quiet) announce(); }
function hold() { const p = G.steps[G.i]; G.phase = 'hold'; G.t = 0; G.left = p.secs; G.last = performance.now(); chime(660); buzz(80); draw(); }
function announce() { const p = G.steps[G.i]; say(p.side === 2 ? 'Now the second side.' : `${p.s.name}. ${p.s.do.join(' ')}`); }
function draw() {
  const p = G.steps[G.i], nx = G.steps[G.i + 1], wait = G.phase === 'ready' && S.wait, play = G.paused || wait;
  player.className = G.r.tone + (G.paused ? ' paused' : '');
  player.innerHTML = `<div class="pl"><div class="top"><button class="icon" data-act="quit" aria-label="End session">${ic('x')}</button><span class="togo"></span><button class="icon" data-act="mute" aria-label="Chimes" aria-pressed="${S.sound}" style="${S.sound ? '' : 'opacity:.4'}">${ic('sound')}</button></div>
    <div class="bar">${G.steps.map((_, i) => `<i><u style="width:${i < G.i ? 100 : 0}%"></u></i>`).join('')}</div>
    <div class="pic">${figure(p.s.id, p.side === 2)}</div><h1>${p.s.name}</h1><p class="cue"></p>
    ${myCount(p) ? '<button class="big" data-act="rep" aria-label="Count one rep"></button>' : '<div class="big" role="timer"></div>'}<p class="unit"></p>
    <div class="ctl"><button class="icon" data-act="prev" aria-label="Previous">${ic('prev')}</button><button class="icon main" data-act="pause" aria-label="${play ? 'Start' : 'Pause'}">${ic(play ? 'play' : 'pause')}</button><button class="icon" data-act="skip" aria-label="Next">${ic('next')}</button></div>
    <div class="tools"><button data-act="how">How to</button><button data-act="redo">Restart</button><button data-act="more">${p.reps ? '+2 reps' : '+10 sec'}</button><button data-act="swap">Swap</button></div>
    <p class="next">${nx ? 'Next: ' + (nx.s === p.s ? 'second side' : nx.s.name) : 'Last one'}</p><button class="again" data-act="again">Start the whole routine again</button></div>`;
  paint();
}
function paint() {
  const p = G.steps[G.i], ready = G.phase === 'ready', big = $('#player .big'); if (!big) return;
  let n, unit, cue, frac = 0;
  if (ready) {
    n = S.wait ? '' : Math.ceil(G.left); unit = S.wait ? 'Tap play when you are ready' : 'Get ready';
    cue = p.side === 2 ? 'Swap to the second side' : p.s.do[0];
  } else if (p.reps) {
    const c = myCount(p) ? G.count : Math.min(p.reps, Math.floor(G.t / p.s.tempo) + 1);
    n = c; unit = myCount(p) ? `of ${p.reps} reps. Tap the number after each one` : `of ${p.reps} reps`;
    cue = p.s.beat[G.t % p.s.tempo < p.s.tempo / 2 ? 0 : 1]; frac = myCount(p) ? c / p.reps : G.t / p.secs;
  } else {
    n = Math.ceil(G.left); unit = 'seconds'; frac = G.t / p.secs;
    cue = p.s.do[Math.min(p.s.do.length - 1, Math.floor(G.t / Math.max(7, p.secs / p.s.do.length)))];
  }
  if (p.side && !(ready && p.side === 2)) unit += p.side === 1 ? ', first side' : ', second side';
  const set = (e, t) => { if (e.textContent !== String(t)) e.textContent = t; };
  set(big, n); set($('#player .unit'), unit); set($('#player .cue'), cue);
  big.style.opacity = ready ? .45 : 1;
  const rest = G.steps.slice(G.i + 1).reduce((t, x) => t + x.secs + (S.wait ? 0 : S.gap), 0) + (ready ? p.secs + (S.wait ? 0 : G.left) : Math.max(0, p.secs - G.t));
  set($('#player .togo'), `${G.i + 1} of ${G.steps.length}, ${clock(rest)} left`);
  document.querySelectorAll('.bar u')[G.i].style.width = Math.min(1, frac) * 100 + '%';
}
const ease = x => (1 - Math.cos(Math.min(1, Math.max(0, x)) * Math.PI)) / 2, sigh = t => 1 - .05 * (1 - Math.cos(t / 7 * 2 * Math.PI)) / 2;
// Moves go back and forth in time with the reps. Held stretches show the way in, stay there breathing, and on the stretch pages come out and start again.
function showIn(t) { const c = t % 11; return c < 1 ? 0 : c < 3.5 ? ease((c - 1) / 2.5) : c < 9 ? sigh(c - 3.5) : (1 - ease((c - 9) / 2)) * sigh(5.5); }
function animate(g, t, s, now) {
  if (still.matches || !s) return; const id = g.dataset.fig;
  if (POSES[id].to || s.tempo) return void (g.innerHTML = inner(id, (1 - Math.cos(t / (s.tempo || 6) * 2 * Math.PI)) / 2));
  g.innerHTML = inner(id, !now ? showIn(t) : now === 'hold' ? sigh(t) : S.wait ? showIn(t) : ease(t / Math.max(1, S.gap - .5)));
}
function loop() {
  const n = performance.now(), dt = (n - G.last) / 1000; G.last = n; if (G.paused) return;
  const p = G.steps[G.i], ready = G.phase === 'ready', g = $('#player [data-fig]');
  G.t += dt; if (g) animate(g, G.t, p.s, G.phase);
  if (ready) { if (S.wait) return; G.left -= dt; return G.left > 0 ? paint() : hold(); }
  G.left -= dt; if (G.t < p.secs * 3) G.done += dt; p.s.area.forEach(a => G.areas[a] = (G.areas[a] || 0) + dt / p.s.area.length);
  if (myCount(p)) return paint();
  const c = p.reps ? Math.floor(G.t / p.s.tempo) + 1 : Math.ceil(G.left);
  if (c !== G.tick) { G.tick = c; if (p.reps) { if (c <= p.reps) { if (c > 1) chime(500, .15, .14); say(String(c), true); } } else if (c <= 3 && c > 0) chime(440, .15); }
  if (!p.reps && !G.half && p.secs >= 40 && G.t > p.secs / 2) { G.half = true; chime(587, .4, .1); }
  if (G.left > 0) paint(); else ended();
}
function ended() { chime(523, .8); buzz([60, 60, 60]); go(1); }
function go(d) {
  if (d > 0 && G.i === G.steps.length - 1) return finish();
  if (d < 0 && G.phase === 'hold' && G.t > 3) d = 0;
  G.i = Math.max(0, G.i + d); G.paused = false; ambLevel(true); wake(true); begin();
}
function pause(v) {
  G.paused = v; G.last = performance.now(); if (v) window.speechSynthesis?.cancel(); wake(!v); if (!v) ctx?.resume(); ambLevel(!v); player.classList.toggle('paused', v);
  const b = $('#player .main'); if (b) { b.innerHTML = ic(v ? 'play' : 'pause'); b.setAttribute('aria-label', v ? 'Start' : 'Pause'); }
}
function record() {
  if (!G || G.logged || G.done < 20) return false; G.logged = true;
  S.log.push({ d: dayKey(), n: G.r.name, s: Math.round(G.done), a: Object.fromEntries(Object.entries(G.areas).map(([k, v]) => [k, Math.round(v)])) }); save(); return true;
}
function stop() { clearInterval(G.timer); ambStop(); wake(false); window.speechSynthesis?.cancel(); }
function finish() {
  stop(); G.over = true; const logged = record(), st = streak(); let extra = '';
  const pl = plan(); if (logged && pl && pl.r.id === G.r.id && G.done < G.steps.reduce((t, x) => t + x.secs, 0) / 2) extra = ` You skipped over half, so ${pl.p.name} stays on this session.`;
  else if (logged && pl && pl.r.id === G.r.id) { S.plan.n++; extra = S.plan.n >= pl.p.days.length ? ` That completes ${pl.p.name}.` : ` Session ${S.plan.n} of ${pl.p.days.length} done in ${pl.p.name}.`; if (S.plan.n >= pl.p.days.length) { S.plan = null; S.plansDone++; } save(); }
  const won = logged ? newMiles() : []; if (won.length) extra += ` New milestone${won.length > 1 ? 's' : ''}: ${won.join(', ')}.`;
  if (logged) { pushSync(); backup(); }
  chime(523, 1); setTimeout(() => chime(784, 1.2), 200); player.className = G.r.tone;
  player.innerHTML = `<div class="pl" style="justify-content:center"><div class="pic" style="flex:0 1 auto">${figure('standreach')}</div><h1>${logged ? 'Nicely done' : 'All finished'}</h1><p style="text-align:center;font-size:19px;margin-bottom:26px">${logged ? `${Math.max(1, Math.round(G.done / 60))} min of movement. ${st > 1 ? st + ' days in a row.' : 'Today is on the calendar.'}${extra}` : 'You skipped most of that one, so it was not counted.'}</p>${logged ? feelBox() : ''}<button class="btn" style="background:#17301f;color:#fff" data-act="quit">Done</button>${logged && navigator.share ? '<button class="btn alt dark" data-act="share">Tell someone</button>' : ''}</div>`;
}
function close() { if (!G) return; if (!G.over) { stop(); if (record()) { newMiles(); pushSync(); backup(); toast('Saved what you did.'); } } const after = G.after; G = null; player.hidden = true; player.innerHTML = ''; document.body.style.overflow = ''; render(); if (after) setTimeout(() => location.hash = after); if (fresher) refresh(); }
// The phone's Back button first closes a sheet, then pauses, then ends the session.
addEventListener('popstate', () => {
  if (!G) return; if (G.quit || G.over || G.paused && !G.sheet) return close();
  history.pushState({ play: 1 }, ''); if (G.sheet) A.keep(); else { pause(true); toast('Paused. Go back again to end the session.'); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.over && !G.paused) pause(true); });
// Moving pictures on the stretch pages. The clock restarts with each page.
let since = 0; addEventListener('hashchange', () => since = performance.now() / 1000);
setInterval(() => { if (!G && !document.hidden) { const g = $('.stage [data-fig]'); if (g) animate(g, performance.now() / 1000 - since, byId[g.dataset.fig]); } }, 60);

// Takes in saved data from a backup, keeping only what makes sense.
function load(d) {
  if (!d || !Array.isArray(d.log) || !Array.isArray(d.mine) || !Array.isArray(d.favs)) return false;
  const base = fresh(), ok = r => /^my\d+$/.test(r.id) && Array.isArray(r.items) && r.items.every(i => /^\w+:\d+$/.test(i) && byId[i.split(':')[0]]);
      for (const k of Object.keys(base)) if (typeof d[k] === typeof base[k]) base[k] = d[k];
      base.mine = d.mine.filter(ok).map(r => ({ id: r.id, name: String(r.name), note: 'Made by me', tone: ['leaf', 'sun', 'sky', 'coral', 'plum'].includes(r.tone) ? r.tone : 'leaf', items: r.items })); base.log = d.log.filter(l => /^\d{4}-\d\d-\d\d$/.test(l.d) && l.s >= 0).map(l => ({ d: l.d, n: String(l.n), s: +l.s, a: Object.fromEntries(Object.entries(l.a || {}).filter(([k, v]) => AREAS[k] && v >= 0).map(([k, v]) => [k, +v])) })); base.favs = d.favs.map(String); { const p = d.plan && PLANS.find(x => x.id === d.plan.id); base.plan = p && p.days[d.plan.n] ? { id: p.id, n: +d.plan.n } : null; } base.skip = base.skip.map(String).filter(x => byId[x]); base.why = Object.fromEntries(Object.entries(d.why || {}).filter(([k, v]) => byId[k] && ['cant', 'dislike'].includes(v))); base.alts = Object.fromEntries(Object.entries(d.alts || {}).filter(([k, v]) => byId[k] && byId[v])); 
  const day = /^\d{4}-\d\d-\d\d$/, num = (o, ok) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => ok(k) && Number.isInteger(v) && v >= 0));
  const keys = CHECKS.flatMap(checkKeys); base.checks = base.checks.filter(c => day.test(c?.d)).map(c => ({ d: c.d, v: num(c.v, k => keys.includes(k)) })); base.sore = num(d.sore, k => byId[k]); base.gear = Array.isArray(d.gear) ? Object.keys(GEAR).filter(k => d.gear.includes(k)) : null; base.got = base.got.filter(x => MILES.some(m => m[0] === x));
  base.days = base.days.filter(x => Number.isInteger(x) && x >= 0 && x < 7); if (!base.days.length) base.days = fresh().days; if (!SOUNDS[base.amb]) base.amb = 'off'; if (!/^\d\d:\d\d$/.test(base.remind)) base.remind = '20:00';
  base.log.forEach((l, i) => { const f = d.log.filter(x => day.test(x.d) && x.s >= 0)[i]?.f; if (FEELS[f]) l.f = f; });
  S = base; save(); return true;
}
/* ---------- Taps and typing ---------- */
const A = {
  ...MORE,
  back: () => history.length > 1 ? history.back() : location.hash = 'today',
  play: id => start(find(id)), one: id => start({ name: byId[id].name, tone: 'leaf', items: [`${id}:${byId[id].secs}`] }),
  planon: id => { S.plan = { id, n: 0 }; save(); render(); toast('Your next session is on the Today screen.'); }, planoff: () => { S.plan = null; save(); render(); },
  month: (_, i) => { month = Math.min(0, month + +i); render(1); },
  redo: () => { G.paused = false; ambLevel(true); wake(true); begin(true); }, again: () => start(G.r),
  more: () => { const p = G.steps[G.i], x = p.reps ? 2 * p.s.tempo : 10; if (p.reps) p.reps += 2; p.secs += x; if (G.phase === 'hold') G.left += x; paint(); },
  rep: () => { const p = G.steps[G.i]; if (G.phase !== 'hold' || G.paused) return; G.count++; buzz(30); say(String(G.count), true); paint(); if (G.count >= p.reps) ended(); },
  how: () => { const s = G.steps[G.i].s; pause(true); G.sheet = true; player.innerHTML = `<div class="pl"><h1 style="margin-top:20px">${s.name}</h1><div class="pic" style="flex:0 1 auto">${figure(s.id)}</div><ol>${s.do.map(d => `<li>${d}</li>`).join('')}</ol><p><b>Where you feel it:</b> ${s.feel}.</p><p style="margin-bottom:20px"><b>Make it easier:</b> ${s.easy}</p><button class="btn" style="background:#17301f;color:#fff" data-act="keep">Carry on</button></div>`; },
  suit: (id, w) => {
    S.skip = S.skip.filter(x => x !== id); delete S.why[id]; delete S.sore[id];
    if (w === 'ok') delete S.alts[id]; else { S.skip.push(id); S.why[id] = w; if (!options(byId[id]).some(x => x.id === S.alts[id])) delete S.alts[id]; }
    save(); render(1);
  },
  alt: (id, from) => { S.alts[from] = id; save(); render(1); },
  swap: () => {
    const o = G.steps[G.i], l = options(o.s, G.steps.map(x => x.s.id)).slice(0, 4); if (!l.length) return toast('No similar stretch left to swap in.');
    pause(true); G.sheet = true;
    player.innerHTML = `<div class="pl"><h1 style="margin-top:20px">Instead of ${o.s.name}</h1><p style="text-align:center;margin-bottom:14px">Tap one to switch to it.</p>${pickRow(l, 'pick', o.s.id)}<label class="sw" style="border:0;margin:10px 0">Do this every time<input type="checkbox" id="always"></label><button class="btn alt dark" data-act="keep">Keep ${o.s.name}</button></div>`;
  },
  keep: () => { G.sheet = G.paused = false; ctx?.resume(); ambLevel(true); G.last = performance.now(); wake(true); draw(); },
  pick: (id, from) => {
    if ($('#always').checked) { if (!S.skip.includes(from)) S.skip.push(from); S.why[from] ??= 'dislike'; S.alts[from] = id; save(); }
    const o = G.steps[G.i], s = byId[id], a = G.i - (o.side === 2 ? 1 : 0);
    G.steps.splice(a, o.side ? 2 : 1, ...steps(s, o.raw)); G.i = a; G.sheet = G.paused = false; ambLevel(true); wake(true); begin();
  },
  share: () => navigator.share({ text: `I just did my stretches: ${G.r.name}, ${Math.max(1, Math.round(G.done / 60))} min.` }).catch(() => { }),
  quit: () => { G.quit = true; history.back(); }, pause: () => G.phase === 'ready' && S.wait && !G.paused ? hold() : pause(!G.paused), skip: () => go(1), prev: () => go(-1),
  mute: () => { S.sound = !S.sound; save(); ambLevel(!G.paused); if (!S.sound) window.speechSynthesis?.cancel(); player.querySelector('[data-act=mute]').style.opacity = S.sound ? 1 : .4; },
  fav: id => { S.favs = S.favs.includes(id) ? S.favs.filter(x => x !== id) : [...S.favs, id]; save(); render(1); },
  filter: id => { filter = id; render(1); }, area: id => { area = id; render(1); },
  del: id => { const i = S.mine.findIndex(r => r.id === id), r = S.mine[i], b = document.querySelector('[data-act=del]'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete ' + r.name; return; } S.mine.splice(i, 1); S.favs = S.favs.filter(x => x !== id); save(); location.replace('#routines'); toast('Deleted.'); },
  savedraft: () => {
    if (!draft.items.length) return toast('Add at least one stretch.');
    const r = { id: draft.id || 'my' + Date.now(), name: draft.name.trim() || 'My routine', note: 'Made by me', tone: 'leaf', items: draft.items }, i = S.mine.findIndex(x => x.id === r.id);
    i < 0 ? S.mine.push(r) : S.mine[i] = r; save(); draft = null; location.replace('#routine-' + r.id); toast('Saved.');
  },
  nonstop: () => { S.wait = S.tap = false; save(); render(1); toast('Routines now run by themselves.'); },
  gearok: () => { S.gear ??= [...HOUSEHOLD]; mixer.r = null; save(); toast('Saved. Your routines are adjusted.'); A.back(); },
  install: async () => { const e = installEvt; installEvt = null; await e.prompt(); render(1); },
};
const editItem = (i, f) => { f(draft.items, +i); render(1); };
const time = d => (a, i) => { const [id, s] = a[i].split(':'); a[i] = `${id}:${((u, v) => Math.min(300, Math.max(byId[id].tempo ? 2 * u : 10, v)))(byId[id].tempo || 5, byId[id].tempo ? (Math.round(s / byId[id].tempo) + d) * byId[id].tempo : +s + d * 5)}`; };
const swap = d => (a, i) => { [a[i], a[i + d]] = [a[i + d], a[i]]; };
A.less = (_, i) => editItem(i, time(-1)); A.plus = (_, i) => editItem(i, time(1)); A.mup = (_, i) => editItem(i, swap(-1)); A.mdown = (_, i) => editItem(i, swap(1)); A.drop = (_, i) => editItem(i, (a, n) => a.splice(n, 1));
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) A[b.dataset.act](b.dataset.id, b.dataset.i); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { query = t.value; $('#list').innerHTML = listStretches(); }
  if (t.id === 'rq') { rq = t.value; $('#rlist').innerHTML = listRoutines(); }
  if (t.dataset.pick) { if (t.id === 'kind') kind = t.value; if (t.id === 'level') level = t.value; if (t.id === 'pos') pos = t.value; if (t.id === 'kit') kit = t.value; $('#list').innerHTML = listStretches(); }
  if (t.dataset.gear) { const l = [...document.querySelectorAll('[data-gear]')].filter(x => x.checked).map(x => x.dataset.gear); S.gear = l; mixer.r = null; save(); $('#gearn').textContent = gearCount(); }
  if (t.id === 'bn') draft.name = t.value;
  if (t.id === 'addsel' && t.value) { draft.items.push(`${t.value}:${byId[t.value].secs}`); render(1); $('#addsel').focus(); }
  if (t.dataset.set) { const k = t.dataset.set; if (k === 'remind' && !t.value) return; S[k] = t.type === 'checkbox' ? t.checked : typeof S[k] === 'number' ? +t.value : t.value; save(); if (k === 'remind') { if ($('#gcal')) $('#gcal').href = gcal(); pushSoon(); } if (k === 'amb') { try { ctx ??= new AudioContext(); ctx.resume(); ambStart(); setTimeout(() => { if (!G) ambStop(); }, 6000); } catch { } } }
  if (t.dataset.mix) { const k = t.dataset.mix; mixer[k] = t.type === 'checkbox' ? t.checked : k === 'pos' ? t.value : +t.value; if (k === 'min') $('#minout').textContent = mixer.min + ' minutes'; else { mixer.r = null; render(1); } }
});
document.addEventListener('change', e => { if (e.target.id === 'mix-min') { mixer.r = null; render(1); } });
addEventListener('hashchange', () => { if (G) return; if (fresher) refresh(); render(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!G && !location.hash.slice(1).startsWith('build')) render(1); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !G && /^#?(today|progress)?$/.test(location.hash)) render(1); });
render();
if (N.push && N.synced !== dayKey()) pushSync(); if (N.dirty) backup();
navigator.storage?.persist?.().catch(() => { });
// A new version loads itself, but never in the middle of a session or while she is typing.
let fresher = false;
const refresh = () => { if (G || /^#(build|check|mix|options|gear)/.test(location.hash)) fresher = true; else location.reload(); };
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) refresh(); });
  navigator.serviceWorker.register('sw.js').then(reg => document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); })).catch(() => { });
}
