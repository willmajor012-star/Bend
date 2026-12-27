// Draws every stretch from a small set of joint positions, so all poses share one body.
// Side views face right on a 240x200 canvas with the floor at y=180.
const U = 40, L = 40, UA = 28, FA = 27, TORSO = 52, rad = d => d * Math.PI / 180;
const at = (p, a, r) => [p[0] + r * Math.cos(rad(a)), p[1] + r * Math.sin(rad(a))];
// Find the elbow or knee. t = [x,y,bend] solves it; t = [jx,jy,x,y] states it.
function limb(o, t, l1, l2) {
  if (t.length === 4) return [o, [t[0], t[1]], [t[2], t[3]]];
  let dx = t[0] - o[0], dy = t[1] - o[1], d = Math.hypot(dx, dy) || 1, r = Math.min(d, l1 + l2 - .1);
  const e = [o[0] + dx / d * r, o[1] + dy / d * r], c = (l1 * l1 + r * r - l2 * l2) / (2 * l1 * r);
  const a = Math.atan2(dy, dx) + (t[2] || 1) * Math.acos(Math.max(-1, Math.min(1, c)));
  return [o, [o[0] + l1 * Math.cos(a), o[1] + l1 * Math.sin(a)], e];
}
const P = a => a.map(v => v.map(n => n.toFixed(1)).join()).join(' ');
const line = (pts, w, c) => `<polyline points="${P(pts)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const C = { skin: '#e9a27c', skin2: '#cf835f', top: '#ff6f4e', leg: '#28417a', leg2: '#1b2d59', hair: '#3a1f33' };
const LINE = 'var(--prop)';

const POSES = {
  quad: { prop: 'wall:176', hip: [116, 100], a: -89, arm2: [170, 70, 1], arm: [96, 104, 1], leg2: [117, 174, -1], leg: [94, 108, -1], foot: 215 },
  calf: { prop: 'wall:204', hip: [128, 106], a: -62, arm: [199, 62, 1], leg: [84, 174, -1], leg2: [160, 174, -1], foot: 0 },
  chest: { hip: [120, 96], a: -98, head: -106, arm: [84, 92, 1], leg: [122, 174, -1], arr: 'M78 84 q-10 -8 -8 -22' },
  lunge: { hip: [108, 138], a: -93, arm: [146, 128, 1], leg2: [84, 170, 45, 174], foot2: 180, leg: [150, 174, -1], arr: 'M100 156 l22 6' },
  halfkneel: { hip: [98, 136], a: -52, head: -45, arm: [146, 146, 1], leg2: [94, 173, 55, 174], foot2: 180, leg: [168, 172, -1], foot: -75 },
  child: { hip: [80, 150], a: 14, curve: 12, head: 22, arm: [186, 174, 1], leg: [114, 169, 76, 174], foot: 180 },
  puppy: { hip: [88, 132], a: 26, curve: -5, head: 24, arm: [190, 172, 1], leg: [88, 171, 49, 174], foot: 180 },
  catcow: { hip: [84, 132], a: -10, curve: 20, head: 48, arm: [137, 175, 1], leg: [84, 171, 45, 174], foot: 180,
    to: { hip: [84, 132], a: -10, curve: -13, head: -42, arm: [137, 175, 1], leg: [84, 171, 45, 174], foot: 180 } },
  dog: { hip: [114, 98], a: 33, head: 48, arm: [197, 171, 1], leg: [82, 172, -1], foot: 20 },
  sphinx: { hip: [98, 166], a: -30, curve: -7, head: -70, arm: [148, 172, 176, 174], leg: [19, 172, 1], foot: 180 },
  seatfold: { hip: [72, 163], a: -42, curve: 10, head: -22, arm: [142, 158, 1], leg: [150, 170, -1], foot: -75 },
  oneleg: { hip: [72, 163], a: -48, curve: 7, head: -30, arm: [138, 158, 1], leg2: [150, 170, -1], foot2: -75, leg: [107, 168, 84, 173], foot: 20 },
  fig4: { hip: [120, 165], a: 180, arm: [118, 142, -1], leg2: [126, 126, 165, 122], foot2: -60, leg: [152, 143, 122, 134], foot: 215 },
  kneeshug: { hip: [122, 165], a: 180, arm: [106, 134, -1], leg: [101, 131, 139, 124], foot: -50 },
  onehug: { hip: [122, 165], a: 180, arm: [106, 134, -1], leg2: [201, 171, -1], leg: [101, 131, 139, 124], foot: -50 },
  strap: { hip: [118, 165], a: 180, arm: [96, 128, -1], leg2: [197, 171, -1], leg: [130, 87, -1], foot: 200, strap: [[96, 128], [118, 84]] },
  bridge: { hip: [112, 142], a: 151, head: 178, arm: [119, 174, -1], leg: [152, 174, -1], foot: 0, arr: 'M112 122 v-20' },
  walllegs: { prop: 'wall:172', hip: [156, 165], a: 180, arm: [158, 174, -1], leg: [162, 86, 1], foot: 185 },
  rest: { hip: [116, 165], a: 180, arm: [119, 174, -1], leg: [195, 171, -1] },
  chair4: { prop: 'chair', hip: [98, 132], a: -66, curve: 3, head: -55, arm: [134, 116, 1], leg2: [138, 134, 138, 174], leg: [132, 146, 144, 124], foot: 10 },
  butterfly: { front: 1, hipAt: [120, 158], armL: [92, 142, 113, 170], armR: [148, 142, 127, 170], legL: [80, 168, 114, 174], legR: [160, 168, 126, 174] },
  straddle: { front: 1, hipAt: [120, 158], armL: [104, 144, 104, 174], armR: [136, 144, 136, 174], legL: [80, 164, 42, 171], legR: [160, 164, 198, 171] },
  squat: { front: 1, hipAt: [120, 142], armL: [94, 122, 118, 112], armR: [146, 122, 122, 112], legL: [80, 134, 86, 173], legR: [160, 134, 154, 173], feet: 1 },
  floortwist: { front: 1, mat: 1, hipAt: [116, 112], armL: [76, 60, 49, 62], armR: [156, 60, 183, 62], legL: [150, 116, 160, 153], legR: [160, 108, 176, 143] },
  // Chair, standing and lying poses that keep hips and toes in easy positions
  neck: { front: 1, chair: 1, tilt: 24, armL: [104, 134, -1], armR: [136, 134, 1], arr: 'M150 46 q8 10 5 22' },
  neckturn: { front: 1, chair: 1, armL: [104, 134, -1], armR: [136, 134, 1], arr: 'M92 46 q28 -26 56 0' },
  cross: { front: 1, chair: 1, armR: [106, 85, 80, 78], armL: [92, 102, 113, 81] },
  triceps: { front: 1, chair: 1, armR: [139, 52, 125, 74], armL: [98, 54, 132, 51], behind: 1 },
  blades: { front: 1, chair: 1, armL: [80, 98, 72, 73], armR: [160, 98, 168, 73] },
  sidereach: { front: 1, chair: 1, lean: 20, armL: [122, 34, 156, 26], armR: [156, 134, 1] },
  twist: { front: 1, chair: 1, armL: [92, 100, 126, 86], armR: [148, 100, 114, 86], arr: 'M88 48 q32 -28 64 0' },
  standreach: { front: 1, hipAt: [120, 100], lean: 14, feet: 1, legL: [102, 139, 100, 174], legR: [138, 139, 140, 174], armL: [111, 20, 124, -4], armR: [158, 74, 138, 94] },
  openarms: { front: 1, mat: 1, hipAt: [120, 104], legL: [106, 142, 104, 176], legR: [134, 142, 136, 176], armL: [79, 58, 74, 32], armR: [161, 58, 166, 32] },
  chinback: { prop: 'chair', hip: [98, 132], a: -90, head: -80, arm: [134, 124, 1], leg: [138, 134, 138, 174], arr: 'M146 38 h-18', to: { hip: [98, 132], a: -90, head: -93, arm: [134, 124, 1], leg: [138, 134, 138, 174] } },
  chairround: { prop: 'chair', hip: [98, 132], a: -80, curve: 14, head: -44, arm: [136, 125, 1], leg: [138, 134, 138, 174],
    to: { hip: [98, 132], a: -90, curve: -10, head: -108, arm: [136, 125, 1], leg: [138, 134, 138, 174] } },
  leanback: { prop: 'chair', hip: [98, 132], a: -99, curve: -6, head: -112, arm: [104, 56, 80, 50], leg: [138, 134, 138, 174] },
  wrist: { prop: 'chair', hip: [98, 132], a: -90, arm2: [152, 84, 1], arm: [148, 90, 1], leg: [138, 134, 138, 174] },
  ankle: { prop: 'chair', hip: [98, 132], a: -90, arm: [128, 126, 1], leg2: [138, 134, 138, 174], leg: [138, 136, 173, 154], foot: -50, arr: 'M192 132 q16 14 0 28' },
  wallclimb: { prop: 'wall:164', hip: [126, 96], a: -90, arm: [160, 9, -1], leg: [126, 174, -1], arr: 'M182 60 v-26' },
  wallhinge: { prop: 'wall:196', hip: [104, 96], a: -38, head: -30, arm: [191, 50, 1], leg: [104, 174, -1] },
  flatten: { hip: [116, 165], a: 180, arm: [119, 174, -1], leg: [160, 174, -1], foot: 0, arr: 'M98 132 v16' },
  longreach: { hip: [122, 165], a: 180, arm: [18, 170, 1], leg: [166, 174, -1], foot: 0 },
  belly: { hip: [116, 165], a: 180, arm: [98, 151, -1], leg: [160, 174, -1], foot: 0 },
};

function drawSide(p) {
  const H = p.hip, S = at(H, p.a, TORSO), ha = p.head ?? p.a;
  const n = at(p.curve ? [(H[0] + S[0]) / 2, (H[1] + S[1]) / 2] : [(H[0] + S[0]) / 2, (H[1] + S[1]) / 2], p.a - 90, (p.curve || 0) * (Math.cos(rad(p.a)) < -.5 ? -1 : 1));
  const neck = at(S, ha, 10), hd = at(S, ha, 24), bun = at(at(hd, ha - 90, 11), ha, 6);
  const leg = (t, f, c) => { if (!t) return ''; const k = limb(H, t, U, L), s = Math.atan2(k[2][1] - k[1][1], k[2][0] - k[1][0]) * 180 / Math.PI;
    return line([k[2], at(k[2], f ?? s - 90, 11)], 9, c === C.leg ? C.skin : C.skin2) + line(k.slice(0, 2), 18, c) + line(k.slice(1), 13, c); };
  const arm = (t, c) => t ? line(limb(S, t, UA, FA), 10, c) : '';
  const o2 = p.arm2 || p.arm, both = !p.arm2, l2 = p.leg2;
  const off = both ? `<g transform="translate(5 -1)">${arm(o2, C.skin2)}</g>` : arm(o2, C.skin2);
  return off + leg(l2, p.foot2, C.leg2)
    + `<path d="M${P([H])} Q${P([at(n, p.a - 90, 0)])} ${P([S])}" fill="none" stroke="${C.top}" stroke-width="25" stroke-linecap="round"/>`
    + leg(p.leg, p.foot, C.leg) + line([H, H], 25, C.leg)
    + line([S, neck], 10, C.skin2) + `<circle cx="${bun[0]}" cy="${bun[1]}" r="6.5" fill="${C.hair}"/><circle cx="${hd[0]}" cy="${hd[1]}" r="13" fill="${C.skin}"/>`
    + `<path d="M${P([at(hd, ha + 25, 13)])} A13 13 0 0 0 ${P([at(hd, ha - 170, 13)])} Q${P([at(hd, ha - 70, 3)])} ${P([at(hd, ha + 25, 13)])}" fill="${C.hair}"/>`
    + arm(p.arm, C.skin) + (p.strap ? line(p.strap, 3, 'var(--strap)') : '');
}
function drawFront(p) {
  const H = p.hipAt || (p.chair ? [120, 132] : [120, 158]), up = -90 + (p.lean || 0), S = at(H, up, TORSO);
  const s1 = at(S, up - 90, 15), s2 = at(S, up + 90, 15), h1 = [H[0] - 8, H[1]], h2 = [H[0] + 8, H[1]];
  const ha = up + (p.tilt || 0), hd = at(at(S, up, 8), ha, 17);
  const lL = p.legL || (p.chair ? [104, 142, 103, 174] : [82, 167, 130, 173]), lR = p.legR || (p.chair ? [136, 142, 137, 174] : [158, 167, 110, 173]);
  const leg = (h, t, c) => { const k = limb(h, t, U, L), d = p.feet || p.chair ? (t[2] < 120 || t.length < 4 && t[0] < 120 ? 165 : 15) : t.length === 4 ? Math.atan2(k[2][1] - k[1][1], k[2][0] - k[1][0]) * 180 / Math.PI : 90;
    return line([k[2], at(k[2], d, 8)], 9, C.skin) + line(k.slice(0, 2), 18, c) + line(k.slice(1), 13, c); };
  const arm = (s, t, b) => line(limb(s, t, UA, FA), 10, b ? C.skin2 : C.skin);
  const arms = arm(s1, p.armL, p.behind) + arm(s2, p.armR, p.behind), legs = leg(h1, lL, C.leg2) + leg(h2, lR, C.leg);
  const head = line([S, at(S, up, 12)], 10, C.skin2) + `<circle cx="${at(hd, ha, 15)[0]}" cy="${at(hd, ha, 15)[1]}" r="7" fill="${C.hair}"/><circle cx="${hd[0]}" cy="${hd[1]}" r="13" fill="${C.skin}"/><path d="M${P([at(hd, ha - 82, 13)])} A13 13 0 0 1 ${P([at(hd, ha + 82, 13)])} Q${P([at(hd, ha, 3)])} ${P([at(hd, ha - 82, 13)])}" fill="${C.hair}"/>`;
  const body = `<polygon points="${P([s1, s2, h2, h1])}" fill="${C.top}" stroke="${C.top}" stroke-width="13" stroke-linejoin="round"/>`;
  return (p.behind ? arms : '') + body + (p.sit || !p.feet ? line([h1, h2], 17, C.leg) : '') + legs + head + (p.behind ? '' : arms);
}
function scene(p) {
  let b = '';
  if (p.mat) b += `<rect x="28" y="14" width="184" height="172" rx="14" fill="var(--mat)"/>`;
  else b += `<ellipse cx="120" cy="184" rx="108" ry="8" fill="var(--mat)"/>`;
  const [k, v] = (p.prop || '').split(':');
  if (k === 'wall') b += `<rect x="${v}" y="16" width="9" height="166" rx="3" fill="${LINE}"/>`;
  if (p.chair) b += `<rect x="88" y="78" width="64" height="70" rx="10" fill="${LINE}"/><path d="M90 146V182M150 146V182" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/>`;
  if (k === 'chair') b += `<path d="M74 78V182M74 149H126V182" fill="none" stroke="${LINE}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
  return b;
}
const arrow = p => p.arr ? `<path d="${p.arr}" fill="none" stroke="var(--strap)" stroke-width="4" stroke-linecap="round" marker-end="url(#ah)"/>` : '';
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : typeof a === 'number' ? a + (b - a) * t : a;
function inner(id, t = 0) {
  let p = POSES[id]; if (p.to && t) p = { ...p, ...Object.fromEntries(Object.entries(p.to).map(([k, v]) => [k, mix(p[k], v, t)])) };
  return scene(p) + (p.front ? drawFront(p) : drawSide(p)) + arrow(p);
}
function figure(id, flip, cls = '') {
  return `<svg class="fig ${cls}" viewBox="${cls === 'crop' && POSES[id].a === 180 && !POSES[id].prop ? '0 70 240 125' : '0 0 240 200'}" aria-hidden="true"${flip ? ' style="transform:scaleX(-1)"' : ''}><g data-fig="${id}">${inner(id)}</g></svg>`;
}
