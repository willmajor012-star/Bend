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
  // Mobility moves (these animate between two positions) and strength holds
  shrug: { front: 1, chair: 1, shrug: 0, armL: [104, 134, -1], armR: [136, 134, 1], to: { shrug: 11, armL: [104, 126, -1], armR: [136, 126, 1] } },
  neckhalf: { front: 1, chair: 1, tilt: -26, armL: [104, 134, -1], armR: [136, 134, 1], to: { tilt: 26 } },
  neckpress: { front: 1, chair: 1, armL: [104, 134, -1], armR: [160, 72, 134, 56] },
  necklev: { front: 1, chair: 1, tilt: 30, armL: [104, 134, -1], armR: [160, 60, 138, 46] },
  jaw: { front: 1, chair: 1, armL: [92, 98, 107, 62], armR: [148, 98, 133, 62] },
  wraparms: { front: 1, chair: 1, armR: [116, 94, 128, 70], armL: [124, 98, 112, 72] },
  prayer: { front: 1, chair: 1, armL: [92, 100, 118, 96], armR: [148, 100, 122, 96] },
  towel: { front: 1, hipAt: [120, 100], feet: 1, legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armR: [142, 22, 124, 40], armL: [92, 72, 114, 78], behind: 1 },
  wallangel: { front: 1, prop: 'panel', hipAt: [120, 100], feet: 1, legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [80, 60, 78, 34], armR: [160, 60, 162, 34], to: { armL: [90, 28, 104, 4], armR: [150, 28, 136, 4] } },
  doorway: { front: 1, prop: 'door', hipAt: [120, 100], feet: 1, legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [78, 54, 74, 28], armR: [162, 54, 166, 28] },
  armcircle: { front: 1, hipAt: [120, 100], feet: 1, legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [79, 62, 54, 72], armR: [161, 62, 186, 72], to: { armL: [79, 40, 54, 28], armR: [161, 40, 186, 28] } },
  hipcircle: { front: 1, hipAt: [110, 102], feet: 1, legL: [98, 174, 1], legR: [142, 174, -1], armL: [78, 74, 98, 96], armR: [144, 74, 124, 96], to: { hipAt: [130, 102], armL: [96, 74, 116, 96], armR: [162, 74, 142, 96] } },
  sidelunge: { front: 1, hipAt: [120, 104], feet: 1, legL: [76, 174, 1], legR: [164, 174, -1], armL: [94, 78, 118, 74], armR: [146, 78, 122, 74], to: { hipAt: [94, 126], armL: [68, 100, 92, 96], armR: [120, 100, 96, 96] } },
  crosslean: { front: 1, hipAt: [116, 100], lean: 16, feet: 1, legL: [118, 138, 130, 174], legR: [120, 138, 106, 174], armL: [111, 20, 126, -4], armR: [156, 76, 134, 94] },
  sidestraddle: { front: 1, hipAt: [120, 158], lean: 30, legL: [80, 164, 42, 171], legR: [160, 164, 198, 171], armL: [136, 84, 166, 80], armR: [170, 142, 178, 164] },
  ninety: { front: 1, hipAt: [116, 156], armL: [94, 140, 96, 172], armR: [146, 138, 148, 160], legL: [80, 160, 50, 171], legR: [160, 166, 124, 174] },
  frog: { front: 1, mat: 1, hipAt: [120, 112], armL: [88, 54, 92, 28], armR: [152, 54, 148, 28], legL: [80, 118, 80, 158], legR: [160, 118, 160, 158] },
  liebutterfly: { front: 1, mat: 1, hipAt: [120, 108], armL: [90, 80, 72, 100], armR: [150, 80, 168, 100], legL: [80, 126, 113, 152], legR: [160, 126, 127, 152] },
  openbook: { front: 1, mat: 1, hipAt: [110, 112], armR: [152, 60, 180, 58], armL: [124, 54, 152, 50], legL: [146, 118, 140, 156], legR: [152, 104, 152, 144], over: 1, to: { armL: [70, 58, 44, 62] } },
  sway: { flat: 1, front: 1, mat: 1, hipAt: [120, 112], armL: [80, 60, 53, 62], armR: [160, 60, 187, 62], legL: [84, 108, 68, 145], legR: [94, 118, 84, 155], to: { legL: [146, 118, 156, 155], legR: [156, 108, 172, 145] } },
  thread: { hip: [86, 132], a: 36, curve: -4, head: 12, arm2: [180, 172, 1], arm: [112, 170, 88, 176], leg: [86, 171, 47, 174], foot: 180 },
  wristrock: { hip: [80, 132], a: -10, head: 5, arm: [132, 175, 1], leg: [84, 171, 45, 174], foot: 180, to: { hip: [94, 133], arm: [132, 175, -1] } },
  birddog: { hip: [92, 132], a: -8, head: 5, arm2: [146, 175, 1], arm: [140, 172, 1], leg2: [92, 171, 53, 174], foot2: 180, leg: [92, 171, 53, 174], foot: 180, to: { arm: [197, 116, 1], leg: [52, 129, 13, 126] } },
  deadbug: { hip: [118, 165], a: 180, arm2: [66, 111, 1], arm: [66, 111, 1], leg2: [118, 126, 156, 122], foot2: -60, leg: [118, 126, 156, 122], foot: -60, to: { arm: [14, 150, 1], leg: [157, 158, 196, 152] } },
  cobra: { hip: [98, 166], a: -44, curve: -8, head: -80, arm: [150, 174, -1], leg: [19, 172, 1], foot: 180 },
  swimmer: { hip: [104, 164], a: -10, curve: -4, head: -12, arm: [208, 142, 1], leg: [26, 154, 1], foot: 185 },
  plank: { hip: [104, 140], a: -21, head: -12, arm: [153, 175, 1], leg: [28, 168, 1], foot: 80 },
  revtable: { hip: [122, 134], a: 183, head: -165, arm: [68, 174, 1], leg: [160, 174, -1], foot: 0 },
  rolldown: { hip: [112, 98], a: -90, curve: 0, head: -86, arm: [120, 98, 1], leg: [116, 174, -1], to: { hip: [106, 98], a: 58, curve: 9, head: 82, arm: [142, 172, 1] } },
  backbend: { hip: [120, 97], a: -108, curve: -7, head: -122, arm: [82, 76, 108, 90], leg: [116, 174, -1] },
  rockback: { hip: [98, 132], a: -6, head: 8, arm: [152, 175, 1], leg: [96, 171, 57, 174], foot: 180, to: { hip: [68, 146], a: 4, head: 12, arm: [152, 175, 1] } },
  highlunge: { hip: [108, 138], a: -96, curve: -4, head: -102, arm: [104, 32, 1], leg2: [84, 170, 45, 174], foot2: 180, leg: [150, 174, -1] },
  pigeon: { hip: [96, 160], a: -62, curve: -3, head: -72, arm: [140, 170, 1], leg2: [18, 172, 1], foot2: 180, leg: [135, 168, 108, 174], foot: 180 },
  happybaby: { hip: [120, 162], a: 177, head: 180, arm: [98, 116, -1], leg: [87, 140, 100, 104], foot: 195 },
  couch: { prop: 'wall:34', hip: [86, 134], a: -90, arm: [126, 130, 1], leg2: [66, 170, 52, 132], foot2: -90, leg: [130, 174, -1] },
  legswing: { prop: 'wall:176', hip: [116, 97], a: -90, arm2: [170, 68, 1], arm: [112, 98, 1], leg2: [116, 174, -1], leg: [76, 162, 1], to: { leg: [168, 152, -1] } },
  bridgelift: { hip: [118, 164], a: 180, head: 180, arm: [119, 174, -1], leg: [152, 174, -1], foot: 0, to: { hip: [112, 142], a: 151, head: 178 } },
  wallsit: { prop: 'wall:88', hip: [112, 134], a: -90, arm: [146, 126, 1], leg: [152, 134, 152, 174] },
  hinge: { hip: [116, 97], a: -89, head: -89, arm: [94, 74, 116, 92], leg: [118, 174, -1], to: { hip: [100, 99], a: -22, head: -18, arm: [112, 64, 108, 90] } },
  pyramid: { hip: [112, 104], a: 16, curve: 4, head: 26, arm: [150, 156, 1], leg2: [82, 174, -1], leg: [148, 174, -1] },
  heelraise: { prop: 'wall:172', hip: [120, 97], a: -90, arm: [166, 66, 1], leg: [120, 174, -1], foot: 0, to: { hip: [122, 85], arm: [166, 60, 1], leg: [118, 163, -1], foot: 55 } },
  soleus: { prop: 'wall:196', hip: [130, 112], a: -72, arm: [191, 62, 1], leg: [102, 174, -1], leg2: [156, 174, -1], foot: 0 },
  kneewall: { prop: 'wall:190', hip: [108, 104], a: -80, arm: [185, 66, 1], leg2: [84, 174, -1], leg: [146, 174, -1], foot: 0, to: { hip: [126, 110], arm: [185, 66, 1] } },
  footroll: { prop: 'chairball:148', hip: [98, 132], a: -90, arm: [128, 126, 1], leg2: [134, 134, 128, 174], leg: [138, 130, 142, 162], foot: 5, to: { leg: [138, 130, 158, 162] } },
  toes: { prop: 'chair', hip: [98, 132], a: -86, head: -70, arm: [130, 126, 1], leg: [138, 134, 138, 174], foot: 0, to: { foot: -38 } },
  leglower: { hip: [118, 165], a: 180, arm: [121, 174, -1], leg2: [197, 171, -1], leg: [128, 87, -1], foot: 210, to: { leg: [189, 133, -1], foot: -60 } },
  chairham: { prop: 'chair', hip: [98, 132], a: -58, curve: 3, head: -48, arm: [146, 128, 1], leg2: [138, 134, 138, 174], leg: [170, 164, -1], foot: -60 },
  camel: { hip: [104, 132], a: -112, curve: -7, head: -128, arm: [66, 106, 88, 124], leg: [104, 171, 65, 174], foot: 180 },
  march: { prop: 'chair', hip: [98, 132], a: -90, arm: [118, 134, 1], leg2: [138, 134, 138, 174], leg: [138, 134, 138, 174], to: { leg: [132, 111, 136, 151] } },
  // Second batch: deeper mobility, strength and the stretches that were missing
  cossack: { front: 1, hipAt: [120, 108], feet: 1, legL: [66, 174, 1], legR: [174, 174, -1], armL: [94, 82, 118, 78], armR: [146, 82, 122, 78], to: { hipAt: [82, 142], armL: [56, 116, 80, 112], armR: [108, 116, 84, 112] } },
  lungeopen: { hip: [104, 136], a: -28, head: -24, arm2: [152, 174, 1], arm: [160, 172, 1], leg2: [26, 168, 1], foot2: 80, leg: [146, 174, -1], foot: 0, to: { a: -34, head: -50, arm: [122, 58, 1] } },
  hipswitch: { flat: 1, front: 1, hipAt: [120, 154], armL: [92, 138, 84, 170], armR: [148, 138, 156, 170], legL: [82, 146, 72, 175], legR: [158, 146, 168, 175], to: { legL: [86, 166, 124, 174], legR: [158, 164, 196, 173] } },
  squatreach: { front: 1, hipAt: [120, 142], feet: 1, legL: [80, 134, 86, 173], legR: [160, 134, 154, 173], armL: [92, 116, 98, 142], armR: [146, 122, 124, 114], to: { armR: [150, 64, 158, 38] } },
  dogwave: { hip: [114, 98], a: 33, head: 48, arm: [186, 173, 1], leg: [54, 172, -1], foot: 40, to: { hip: [128, 140], a: -21, head: -12, arm: [180, 175, 1], leg: [52, 168, 1], foot: 80 } },
  pedal: { hip: [114, 98], a: 33, head: 48, arm: [197, 171, 1], leg2: [82, 172, -1], foot2: 20, leg: [84, 168, -1], foot: 60, to: { leg2: [84, 168, -1], foot2: 60, leg: [82, 172, -1], foot: 20 } },
  lungerock: { hip: [116, 138], a: -80, head: -80, arm: [152, 134, 1], leg2: [90, 171, 51, 174], foot2: 180, leg: [156, 174, -1], foot: 0, to: { hip: [84, 138], a: -46, head: -36, arm: [142, 150, 1], leg2: [88, 173, 49, 174], leg: [160, 170, -1], foot: -60 } },
  squatfold: { hip: [92, 146], a: -52, head: -44, arm: [136, 170, 1], leg: [118, 174, -1], foot: 0, to: { hip: [104, 98], a: 68, head: 82, arm: [130, 172, 1] } },
  walkout: { hip: [82, 98], a: 62, curve: 5, head: 76, arm: [112, 172, 1], leg: [86, 174, -1], foot: 0, to: { hip: [140, 140], a: -21, curve: 0, head: -12, arm: [190, 175, 1], leg: [64, 168, 1], foot: 80 } },
  childcobra: { hip: [86, 150], a: 14, curve: 10, head: 22, arm: [190, 174, 1], leg: [120, 169, 82, 174], foot: 180, to: { hip: [128, 164], a: -46, curve: -8, head: -78, arm: [178, 174, -1], leg: [90, 172, 51, 174] } },
  frogrock: { front: 1, mat: 1, hipAt: [120, 108], armL: [88, 54, 92, 28], armR: [152, 54, 148, 28], legL: [80, 122, 80, 162], legR: [160, 122, 160, 162], to: { hipAt: [120, 126], armL: [92, 60, 92, 30], armR: [148, 60, 148, 30] } },
  kneenose: { hip: [92, 132], a: -6, curve: 14, head: 40, arm: [144, 175, 1], leg2: [92, 171, 53, 174], foot2: 180, leg: [128, 146, 98, 164], foot: 180, to: { curve: -3, head: -6, leg: [53, 124, 14, 120], foot: 170 } },
  swayside: { front: 1, hipAt: [120, 100], lean: -16, feet: 1, legL: [102, 139, 98, 174], legR: [138, 139, 142, 174], armL: [88, 22, 80, -4], armR: [120, 22, 90, -4], to: { lean: 16, armL: [120, 22, 150, -4], armR: [152, 22, 160, -4] } },
  elbowopen: { hip: [86, 132], a: -8, head: 0, arm2: [138, 175, 1], arm: [126, 150, 150, 136], leg: [86, 171, 47, 174], foot: 180, to: { head: -30, arm: [140, 98, 152, 116] } },
  legcircle: { front: 1, mat: 1, hipAt: [120, 108], armL: [80, 72, 66, 96], armR: [160, 72, 174, 96], legL: [110, 146, 108, 182], legR: [132, 142, 136, 170], to: { legR: [160, 126, 192, 144] } },
  hugreach: { hip: [122, 165], a: 180, arm: [106, 134, -1], leg2: [201, 171, -1], leg: [101, 131, 139, 124], foot: -50, to: { arm: [18, 168, 1], leg: [160, 150, 200, 160] } },
  heeltoe: { prop: 'wall:172', hip: [120, 97], a: -90, arm: [166, 66, 1], leg: [120, 174, -1], foot: -28, to: { hip: [122, 85], arm: [166, 60, 1], leg: [118, 163, -1], foot: 55 } },
  wristcircle: { front: 1, chair: 1, armL: [84, 104, 68, 84], armR: [156, 104, 172, 84], to: { armL: [84, 104, 98, 82], armR: [156, 104, 142, 82] } },
  kneelean: { hip: [104, 134], a: -90, head: -90, arm: [154, 84, 1], leg: [104, 171, 65, 174], foot: 180, to: { hip: [86, 138], a: -114, head: -112, arm: [118, 82, 1] } },
  sideplank: { hip: [104, 144], a: -24, head: -20, arm2: [152, 175, 1], arm: [150, 70, 1], leg: [30, 170, 1], foot: 60 },
  sidelegs: { hip: [116, 162], a: 180, head: 186, arm2: [18, 172, 1], arm: [92, 172, -1], leg2: [195, 172, -1], leg: [194, 162, -1], foot: 0, to: { leg: [180, 116, -1], foot: -30 } },
  clam: { hip: [112, 162], a: 180, head: 186, arm2: [14, 172, 1], arm: [88, 172, -1], leg2: [148, 172, 112, 178], foot2: 180, leg: [146, 160, 110, 174], foot: 180, to: { leg: [128, 126, 112, 160] } },
  chairstand: { prop: 'chair', hip: [98, 132], a: -66, head: -62, arm: [154, 98, 1], leg: [138, 134, 138, 174], foot: 0, to: { hip: [134, 97], a: -90, head: -90, arm: [180, 62, 1], leg: [139, 135, 138, 174] } },
  splitsquat: { hip: [112, 106], a: -90, arm: [94, 84, 116, 100], leg2: [70, 170, -1], foot2: 60, leg: [150, 174, -1], foot: 0, to: { hip: [112, 134], arm: [94, 112, 116, 128], leg2: [66, 170, -1] } },
  onebridge: { hip: [118, 164], a: 180, head: 180, arm: [119, 174, -1], leg2: [152, 174, -1], foot2: 0, leg: [152, 144, 190, 130], foot: -60, to: { hip: [112, 142], a: 151, head: 178, leg: [148, 126, 186, 112] } },
  boat: { hip: [104, 164], a: -118, head: -106, arm: [128, 124, 1], leg: [172, 124, -1], foot: -60 },
  heelslide: { hip: [118, 165], a: 180, arm: [121, 174, -1], leg2: [156, 174, -1], foot2: 0, leg: [156, 174, -1], foot: -20, to: { leg: [196, 172, -1], foot: -60 } },
  lowplank: { hip: [104, 150], a: -12, head: -4, arm: [154, 171, 182, 174], leg: [28, 168, 1], foot: 80 },
  wallpush: { prop: 'wall:196', hip: [128, 104], a: -72, arm: [191, 66, 1], leg: [108, 174, -1], foot: 0, to: { hip: [142, 108], a: -62, arm: [191, 72, 1] } },
  kneepush: { hip: [92, 144], a: -28, head: -20, arm: [142, 175, 1], leg: [58, 168, 30, 146], foot: 200, to: { hip: [92, 156], a: -8, head: -4, arm: [142, 175, -1] } },
  onecalf: { prop: 'wall:172', hip: [120, 97], a: -90, arm: [166, 66, 1], leg2: [120, 174, -1], foot2: 0, leg: [122, 136, 88, 148], foot: 120, to: { hip: [122, 85], arm: [166, 60, 1], leg2: [118, 163, -1], foot2: 55, leg: [124, 124, 90, 136] } },
  oneleg2: { hip: [116, 97], a: -90, arm: [98, 74, 118, 92], leg2: [116, 174, -1], foot2: 0, leg: [153, 88, 150, 126], foot: 15 },
  pulls: { hip: [104, 164], a: -10, curve: -4, head: -12, arm: [181, 148, 208, 142], leg: [26, 168, 1], foot: 185, to: { arm: [134, 142, 158, 134] } },
  lizard: { hip: [104, 142], a: -12, curve: 4, head: 6, arm: [156, 170, 182, 174], leg2: [30, 168, 1], foot2: 80, leg: [144, 174, -1], foot: 0 },
  toesit: { hip: [84, 148], a: -90, arm: [118, 154, 1], leg: [122, 168, 84, 170], foot: 80 },
  shinsit: { hip: [84, 156], a: -90, arm: [118, 160, 1], leg: [122, 171, 84, 174], foot: 180 },
  floorturn: { hip: [84, 162], a: -90, head: -100, arm: [122, 124, 1], leg2: [162, 171, -1], foot2: -75, leg: [112, 134, 126, 172], foot: 0 },
  swanfold: { hip: [92, 160], a: 6, curve: 8, head: 16, arm: [196, 174, 1], leg2: [14, 172, 1], foot2: 180, leg: [131, 168, 104, 174], foot: 180 },
  ragfold: { hip: [106, 98], a: 66, curve: 7, head: 84, arm: [146, 142, 124, 152], leg: [112, 174, -1], foot: 0 },
  triangle: { front: 1, hipAt: [112, 104], lean: 62, feet: 1, legL: [66, 174, 1], legR: [166, 174, -1], armL: [148, 40, 148, 13], armR: [164, 120, 162, 146] },
  legout: { front: 1, mat: 1, hipAt: [108, 108], armL: [68, 72, 54, 96], armR: [148, 76, 162, 98], legL: [98, 146, 96, 182], legR: [150, 114, 186, 102], arr: 'M150 160 q30 -6 38 -34' },
  legcross: { front: 1, mat: 1, hipAt: [124, 106], armL: [84, 58, 57, 62], armR: [164, 58, 191, 62], legL: [118, 145, 118, 182], legR: [92, 122, 56, 134] },
  frontquad: { hip: [110, 166], a: -4, head: -6, arm2: [188, 172, 1], arm: [138, 146, 113, 143], leg2: [31, 172, 1], foot2: 180, leg: [72, 171, 107, 151], foot: 40 },
  bow: { hip: [112, 164], a: -38, curve: -8, head: -58, arm: [126, 122, 102, 116], leg: [74, 154, 92, 120], foot: 200 },
  palmsback: { hip: [120, 97], a: -92, head: -94, arm: [92, 66, 104, 84], leg: [122, 174, -1], foot: 0 },
  chinchest: { prop: 'chair', hip: [98, 132], a: -88, curve: 3, head: -38, arm: [134, 124, 1], leg: [138, 134, 138, 174] },
  kneehang: { prop: 'chair', hip: [98, 132], a: -8, curve: 10, head: 40, arm: [146, 172, 1], leg: [138, 134, 138, 174] },
  standlunge: { hip: [112, 108], a: -93, arm: [94, 86, 116, 102], leg2: [62, 168, -1], foot2: 40, leg: [148, 174, -1], foot: 0, arr: 'M106 132 l22 4' },
  sitside: { front: 1, lean: 22, armL: [136, 60, 168, 52], armR: [166, 144, 176, 172] },
  // Third batch. kit: c = roller or ball, b = cushion, box, step or seat
  necknod: { hip: [116, 165], a: 180, head: 164, arm: [119, 174, -1], leg: [160, 174, -1], foot: 0, to: { head: 186 } },
  headpress: { front: 1, chair: 1, armL: [82, 62, 108, 54], armR: [158, 62, 132, 54], behind: 1 },
  browpress: { prop: 'chair', hip: [98, 132], a: -88, head: -84, arm: [140, 78, 118, 52], arm2: [134, 124, 1], leg: [138, 134, 138, 174] },
  scalene: { front: 1, chair: 1, tilt: -24, armL: [100, 108, 124, 90], armR: [144, 104, 120, 92] },
  strappass: { hip: [116, 97], a: -90, arm: [160, 74, 1], leg: [118, 174, -1], foot: 0, to: { arm: [128, -8, 1] } },
  wallchest: { prop: 'wall:60', hip: [126, 97], a: -90, head: -84, arm: [97, 52, 72, 56], arm2: [138, 72, 128, 96], leg2: [118, 174, -1], leg: [140, 174, -1], foot: 0 },
  benchlat: { kit: [['b', 142, 132, 70, 48]], hip: [84, 134], a: 2, curve: -5, head: 8, arm: [162, 128, 176, 102], leg: [84, 171, 45, 174], foot: 180 },
  dolphin: { hip: [116, 102], a: 48, head: 62, arm: [156, 168, 183, 174], leg: [82, 173, -1], foot: 20 },
  shouldertap: { hip: [104, 140], a: -21, head: -12, arm2: [153, 175, 1], arm: [156, 148, 153, 174], leg: [28, 168, 1], foot: 80, to: { arm: [166, 146, 150, 126] } },
  scapglide: { hip: [84, 132], a: -8, curve: -4, head: 6, arm: [137, 175, 1], leg: [84, 171, 45, 174], foot: 180, to: { curve: 11, head: 14 } },
  shoulderroll: { front: 1, hipAt: [120, 100], feet: 1, shrug: 0, legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [96, 76, 98, 102], armR: [144, 76, 142, 102], to: { shrug: 10, armL: [90, 66, 98, 92], armR: [150, 66, 142, 92] } },
  hugs: { front: 1, hipAt: [120, 100], feet: 1, legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [79, 58, 52, 54], armR: [161, 58, 188, 54], to: { armL: [100, 72, 128, 66], armR: [140, 78, 112, 72] } },
  fingerfan: { front: 1, chair: 1, armL: [88, 106, 78, 82], armR: [152, 106, 162, 82], to: { armL: [84, 104, 64, 86], armR: [156, 104, 176, 86] } },
  forearmback: { prop: 'chair', hip: [98, 132], a: -90, arm2: [146, 106, 1], arm: [150, 96, 1], leg: [138, 134, 138, 174] },
  kneelwrist: { hip: [74, 140], a: -20, head: -8, arm: [132, 175, 1], leg: [92, 171, 53, 174], foot: 180 },
  dips: { prop: 'chair', hip: [146, 134], a: -94, head: -90, arm: [112, 104, 122, 146], leg: [200, 174, -1], foot: -50, to: { hip: [148, 156], a: -98, arm: [106, 116, 122, 146] } },
  standtwist: { front: 1, hipAt: [120, 100], feet: 1, legL: [102, 139, 100, 174], legR: [138, 139, 140, 174], armL: [78, 58, 54, 66], armR: [136, 74, 108, 72], to: { armL: [104, 74, 132, 72], armR: [162, 58, 186, 66] } },
  rollerup: { kit: [['c', 88, 168, 12]], hip: [134, 160], a: 192, head: 172, arm: [66, 122, 58, 146], leg: [172, 174, -1], foot: 0 },
  rollback: { kit: [['c', 92, 168, 12]], hip: [128, 146], a: 182, head: 172, arm: [62, 118, 54, 142], leg: [166, 174, -1], foot: 0, to: { hip: [146, 146] } },
  rollup: { hip: [104, 164], a: 180, head: 180, arm: [2, 162, 1], leg: [183, 170, -1], foot: -70, to: { a: 316, head: 334, arm: [172, 156, 1] } },
  gate: { front: 1, hipAt: [110, 134], lean: 26, legL: [104, 172, 100, 176], legR: [148, 156, 186, 173], armL: [120, 36, 150, 24], armR: [164, 112, 172, 138] },
  banana: { front: 1, mat: 1, hipAt: [110, 106], lean: 16, legL: [116, 145, 134, 179], legR: [130, 143, 148, 176], armL: [112, 26, 138, 10], armR: [154, 40, 160, 14] },
  cushchild: { kit: [['b', 96, 158, 86, 22]], hip: [80, 144], a: 2, curve: 7, head: 8, arm: [186, 170, 1], leg: [112, 169, 74, 174], foot: 180 },
  cushbridge: { kit: [['b', 92, 158, 36, 22]], hip: [112, 144], a: 158, head: 180, arm: [116, 174, -1], leg: [152, 174, -1], foot: 0 },
  calveschair: { kit: [['b', 158, 130, 54, 50]], hip: [130, 165], a: 180, arm: [100, 172, 84, 172], leg: [152, 124, 192, 122], foot: -60 },
  halflift: { hip: [106, 98], a: 64, curve: 6, head: 80, arm: [128, 164, 1], leg: [112, 174, -1], foot: 0, to: { hip: [102, 98], a: 6, curve: -2, head: 2, arm: [128, 150, 1] } },
  crosslift: { hip: [106, 166], a: -4, head: -2, arm2: [210, 172, 1], arm: [210, 172, 1], leg2: [28, 172, 1], foot2: 185, leg: [28, 172, 1], foot: 185, to: { a: -9, head: -12, arm: [206, 134, 1], leg: [32, 142, 1] } },
  locust: { hip: [110, 164], a: -20, curve: -5, head: -22, arm: [106, 138, 1], leg: [36, 142, 1], foot: 190 },
  sitpelvic: { prop: 'chair', hip: [98, 132], a: -84, curve: 7, head: -78, arm: [134, 124, 1], leg: [138, 134, 138, 174], to: { a: -86, curve: -7, head: -90 } },
  curlup: { hip: [122, 165], a: 180, head: 180, arm: [126, 160, -1], leg: [166, 174, -1], foot: 0, to: { a: 200, head: 222, arm: [134, 138, -1] } },
  bicycle: { hip: [118, 165], a: 196, head: 214, arm: [64, 122, 50, 142], leg2: [100, 130, 138, 122], foot2: -50, leg: [156, 150, 194, 142], foot: -40, to: { leg2: [156, 150, 194, 142], foot2: -40, leg: [100, 130, 138, 122], foot: -50 } },
  toetap: { hip: [118, 165], a: 180, arm: [121, 174, -1], leg2: [118, 126, 156, 122], foot2: -60, leg: [118, 126, 156, 122], foot: -60, to: { leg: [148, 139, 164, 174], foot: 0 } },
  bearhold: { hip: [84, 126], a: -4, head: 4, arm: [137, 175, 1], leg: [90, 164, 50, 168], foot: 80 },
  climber: { hip: [104, 140], a: -21, head: -12, arm: [153, 175, 1], leg2: [28, 168, 1], foot2: 80, leg: [66, 154, 28, 168], foot: 80, to: { leg: [134, 160, 98, 172], foot: 180 } },
  kneesideplank: { hip: [100, 146], a: -28, head: -22, arm2: [147, 175, 1], arm: [142, 68, 1], leg: [66, 170, 28, 174], foot: 180 },
  longhollow: { hip: [118, 165], a: 188, head: 204, arm: [14, 134, 1], leg: [195, 146, -1], foot: -30 },
  standcross: { hip: [116, 97], a: -90, head: -88, arm: [134, 20, 126, -6], arm2: [98, 74, 118, 92], leg2: [116, 174, -1], foot2: 0, leg: [119, 136, 120, 174], foot: 0, to: { a: -80, head: -68, arm: [150, 64, 138, 40], leg: [149, 78, 142, 116] } },
  hipcircles: { front: 1, hipAt: [120, 100], feet: 1, legL: [108, 139, 108, 174], legR: [140, 126, 132, 162], armL: [86, 76, 106, 96], armR: [154, 76, 134, 96], to: { legR: [164, 114, 170, 152] } },
  donkey: { hip: [88, 132], a: -8, head: 0, arm: [142, 175, 1], leg2: [88, 171, 49, 174], foot2: 180, leg: [88, 171, 49, 174], foot: 180, to: { leg: [50, 122, 44, 83], foot: 190 } },
  widesquat: { front: 1, hipAt: [120, 130], feet: 1, legL: [80, 134, 78, 174], legR: [160, 134, 162, 174], armL: [94, 106, 118, 98], armR: [146, 106, 122, 98] },
  backlunge: { hip: [122, 97], a: -90, arm: [104, 75, 124, 92], leg2: [118, 174, -1], foot2: 0, leg: [122, 174, -1], foot: 0, to: { hip: [108, 132], arm: [90, 110, 110, 127], leg2: [62, 170, -1], foot2: 50 } },
  slowsquat: { hip: [118, 97], a: -90, head: -90, arm: [160, 72, 1], leg: [120, 174, -1], foot: 0, to: { hip: [88, 136], a: -52, head: -46, arm: [174, 84, 1] } },
  sidestep: { front: 1, hipAt: [110, 106], feet: 1, legL: [96, 174, 1], legR: [124, 174, -1], armL: [82, 82, 106, 86], armR: [138, 82, 114, 86], to: { hipAt: [128, 110], legR: [170, 174, -1], armL: [100, 86, 124, 90], armR: [156, 86, 132, 90] } },
  onelegdead: { hip: [116, 97], a: -89, head: -89, arm: [136, 98, 1], leg2: [116, 174, -1], foot2: 0, leg: [104, 172, -1], foot: 0, to: { hip: [112, 98], a: -4, head: -6, arm: [166, 146, 1], leg: [36, 84, 1], foot: 100 } },
  longbridge: { hip: [102, 164], a: 180, head: 180, arm: [104, 174, -1], leg: [172, 172, -1], foot: -60, to: { hip: [100, 142], a: 152, head: 178 } },
  squeeze: { kit: [['c', 160, 128, 11]], hip: [116, 165], a: 180, arm: [119, 174, -1], leg2: [160, 174, -1], foot2: 0, leg: [158, 174, -1], foot: 0 },
  halffrog: { front: 1, mat: 1, hipAt: [116, 106], armL: [84, 50, 106, 34], armR: [156, 50, 134, 34], legL: [106, 145, 104, 182], legR: [160, 108, 156, 147] },
  wallfour: { prop: 'wall:190', hip: [128, 165], a: 180, arm: [131, 174, -1], leg2: [146, 129, 185, 128], foot2: -90, leg: [158, 142, 138, 116], foot: 200 },
  shinchair: { kit: [['b', 128, 122, 82, 58]], hip: [110, 104], a: -58, head: -50, arm: [156, 116, 1], leg2: [88, 174, -1], foot2: 0, leg: [148, 112, 178, 116], foot: 20 },
  shinstack: { front: 1, hipAt: [120, 154], legL: [80, 164, 118, 163], legR: [160, 174, 120, 176], armL: [92, 134, 88, 160], armR: [148, 134, 152, 168] },
  butterfold: { hip: [84, 160], a: -26, curve: 10, head: -6, arm: [140, 168, 1], leg: [121, 167, 128, 174], foot: 10 },
  twistlunge: { hip: [108, 138], a: -56, head: -72, arm2: [146, 128, 134, 104], arm: [152, 128, 142, 102], leg2: [84, 170, 45, 174], foot2: 180, leg: [152, 174, -1], foot: 0 },
  heellunge: { hip: [106, 138], a: -88, head: -84, arm2: [146, 128, 1], arm: [82, 104, 76, 126], leg2: [80, 168, 72, 132], foot2: 190, leg: [150, 174, -1], foot: 0 },
  splits: { kit: [['b', 92, 162, 36, 18]], hip: [108, 152], a: -90, arm2: [136, 142, 146, 166], arm: [92, 124, 82, 148], leg2: [28, 172, 1], foot2: 180, leg: [186, 172, -1], foot: -70 },
  widewall: { front: 1, mat: 1, hipAt: [120, 96], armL: [80, 66, 70, 92], armR: [160, 66, 170, 92], legL: [82, 124, 50, 150], legR: [158, 124, 190, 150] },
  elephant: { hip: [106, 98], a: 64, curve: 5, head: 82, arm: [134, 166, 1], leg2: [101, 136, 96, 174], foot2: 0, leg: [136, 120, 118, 172], foot: 0, to: { leg2: [128, 126, 104, 172], leg: [113, 136, 120, 174] } },
  toesup: { hip: [94, 104], a: -28, head: -20, arm: [130, 124, 1], leg2: [86, 174, -1], foot2: 0, leg: [156, 170, -1], foot: -70 },
  heelchair: { kit: [['b', 162, 126, 48, 54]], hip: [96, 97], a: -66, head: -58, arm: [142, 96, 1], leg2: [92, 174, -1], foot2: 0, leg: [170, 119, -1], foot: -70 },
  kneeext: { hip: [118, 165], a: 180, arm: [106, 122, -1], leg2: [160, 174, -1], foot2: 0, leg: [122, 126, 160, 130], foot: -40, to: { leg: [122, 126, 134, 88], foot: 215 } },
  quadroll: { kit: [['c', 84, 168, 12]], hip: [112, 150], a: -8, head: 0, arm: [160, 170, 186, 174], leg: [36, 158, 1], foot: 180, to: { hip: [130, 150], arm: [166, 170, 186, 174], leg: [54, 158, 1] } },
  calfroll: { kit: [['c', 152, 168, 12]], hip: [80, 158], a: -104, head: -92, arm: [46, 172, -1], leg: [158, 150, -1], foot: -70, to: { hip: [94, 158], arm: [50, 172, -1], leg: [172, 150, -1] } },
  gluteball: { kit: [['c', 100, 172, 9]], hip: [104, 152], a: -112, head: -100, arm: [56, 172, -1], leg2: [156, 174, -1], foot2: 0, leg: [146, 146, 134, 122], foot: 0, to: { hip: [112, 152], leg: [152, 146, 140, 122] } },
  wallball: { prop: 'wall:70', kit: [['c', 90, 60, 9]], hip: [110, 100], a: -92, arm: [128, 74, 114, 60], leg: [134, 174, -1], foot: 0, to: { hip: [110, 112] } },
  stepdrop: { prop: 'wall:176', kit: [['b', 112, 152, 56, 28]], hip: [118, 72], a: -90, arm: [170, 44, 1], leg: [114, 148, -1], foot: 28 },
  towelpull: { prop: 'chair', kit: [['b', 142, 178, 44, 5]], hip: [98, 132], a: -88, head: -72, arm: [130, 126, 1], leg: [138, 134, 142, 172], foot: 0, to: { foot: 24 } },
  seatheel: { prop: 'chair', hip: [98, 132], a: -90, arm: [134, 124, 1], leg: [138, 134, 138, 174], foot: 0, to: { leg: [138, 126, 138, 164], foot: 60 } },
  walltoes: { prop: 'wall:82', hip: [106, 99], a: -90, arm: [104, 98, 1], leg: [130, 172, -1], foot: 0, to: { foot: -42 } },
  squatankle: { hip: [90, 146], a: -62, head: -56, arm: [148, 122, 1], leg: [116, 174, -1], foot: 0, to: { hip: [98, 146], arm: [156, 122, 1] } },
  reachfold: { hip: [116, 97], a: -92, head: -96, arm: [126, -8, 1], leg: [116, 174, -1], foot: 0, to: { hip: [106, 98], a: 64, head: 80, arm: [134, 168, 1] } },
  dogknee: { hip: [114, 100], a: 31, head: 46, arm: [192, 173, 1], leg2: [78, 172, -1], foot2: 20, leg: [83, 76, 52, 52], foot: 205, to: { hip: [126, 134], a: -16, head: 8, arm: [182, 175, 1], leg2: [54, 170, 1], foot2: 70, leg: [158, 152, 124, 166], foot: 180 } },
  crossover: { front: 1, mat: 1, hipAt: [120, 100], armL: [79, 58, 52, 60], armR: [161, 58, 188, 60], legL: [106, 139, 104, 178], legR: [134, 139, 136, 178], to: { legR: [92, 122, 58, 134] } },
  crabreach: { hip: [118, 162], a: 214, head: 236, arm2: [54, 174, 1], arm: [96, 128, 1], leg: [160, 174, -1], foot: 0, to: { hip: [122, 130], a: 184, head: 184, arm: [34, 88, 1] } },
  propped: { kit: [['b', 38, 150, 70, 30]], hip: [130, 163], a: 202, head: 196, arm: [108, 170, -1], leg: [168, 160, 152, 176], foot: 0 },
  quietsit: { front: 1, armL: [92, 134, 88, 160], armR: [148, 134, 152, 160] },
  wideopen: { front: 1, hipAt: [128, 118], feet: 1, legL: [66, 174, 1], legR: [168, 126, 170, 174], armL: [87, 74, 60, 74], armR: [169, 74, 196, 74] },
  highhold: { hip: [112, 122], a: -92, head: -94, arm: [122, 18, 1], leg2: [40, 158, 1], foot2: 70, leg: [152, 174, -1], foot: 0 },
  tree: { front: 1, hipAt: [120, 100], feet: 1, legL: [114, 139, 114, 174], legR: [156, 122, 126, 142], armL: [98, 24, 117, 4], armR: [142, 24, 123, 4] },
  chairhold: { hip: [92, 126], a: -58, head: -56, arm: [160, 42, 1], leg: [116, 174, -1], foot: 0 },
  sideangle: { front: 1, hipAt: [118, 126], lean: 54, feet: 1, legL: [48, 174, 1], legR: [160, 134, 162, 174], armL: [174, 58, 200, 44], armR: [178, 126, 164, 126] },
  handsbehind: { hip: [104, 162], a: -98, head: -112, arm: [62, 172, -1], leg: [142, 146, 160, 174], foot: 0 },
  saddle: { hip: [100, 158], a: -128, head: -138, arm: [46, 172, -1], leg: [138, 169, 100, 175], foot: 180 },
  // Resistance band and light weights
  bandpull: { front: 1, hipAt: [120, 100], feet: 1, band: 'hands', legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [92, 72, 108, 60], armR: [148, 72, 132, 60], to: { armL: [79, 58, 52, 56], armR: [161, 58, 188, 56] } },
  bandrow: { hip: [72, 163], a: -88, band: 'foot', arm: [122, 134, 1], leg: [150, 170, -1], foot: -75, to: { a: -94, arm: [58, 138, 84, 142] } },
  bandpulldown: { front: 1, hipAt: [120, 100], feet: 1, band: 'hands', legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [92, 26, 84, 0], armR: [148, 26, 156, 0], to: { armL: [82, 66, 62, 48], armR: [158, 66, 178, 48] } },
  bandwalk: { front: 1, hipAt: [110, 106], feet: 1, band: 'knees', legL: [96, 174, 1], legR: [124, 174, -1], armL: [82, 82, 106, 86], armR: [138, 82, 114, 86], to: { hipAt: [128, 110], legR: [170, 174, -1], armL: [100, 86, 124, 90], armR: [156, 86, 132, 90] } },
  bandpress: { hip: [118, 165], a: 180, band: 'foot', arm: [108, 136, -1], leg2: [160, 174, -1], foot2: 0, leg: [104, 128, 142, 118], foot: -80, to: { leg: [154, 148, 190, 130], foot: -60 } },
  bandpoint: { hip: [72, 163], a: -92, band: 'foot', arm: [108, 144, 1], leg: [150, 170, -1], foot: -95, to: { foot: -30 } },
  wsquat: { hip: [118, 97], a: -90, head: -90, load: 1, arm: [136, 66, 1], leg: [120, 174, -1], foot: 0, to: { hip: [92, 138], a: -62, head: -62, arm: [138, 102, 1] } },
  whinge: { hip: [118, 97], a: -89, head: -89, load: 1, arm: [130, 98, 1], leg: [120, 174, -1], foot: 0, to: { hip: [100, 99], a: -14, head: -14, arm: [142, 138, 1] } },
  wpress: { front: 1, hipAt: [120, 100], feet: 1, load: 1, legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [88, 70, 88, 44], armR: [152, 70, 152, 44], to: { armL: [98, 24, 104, -2], armR: [142, 24, 136, -2] } },
  wrow: { hip: [100, 100], a: -20, head: -20, load: 1, arm: [150, 136, 1], leg: [116, 174, -1], foot: 0, to: { arm: [122, 72, 138, 94] } },
  wcurl: { front: 1, hipAt: [120, 100], feet: 1, load: 1, legL: [106, 139, 104, 174], legR: [134, 139, 136, 174], armL: [96, 76, 92, 102], armR: [144, 76, 148, 102], to: { armL: [96, 76, 90, 50], armR: [144, 76, 150, 50] } },
};

// Where each held stretch begins, so the figure can show the way in. Anything not named here stays as in the finished pose.
const HANG = [116, 74, 120, 100], HIPS = [98, 74, 118, 92];
const REST = {
  chairF: { armL: [104, 134, -1], armR: [136, 134, 1], tilt: 0, lean: 0 },
  standF: { hipAt: [120, 100], lean: 0, armL: [95, 76, 93, 102], armR: [145, 76, 147, 102] },
  sitF: { lean: 0, armL: [92, 134, 88, 160], armR: [148, 134, 152, 160] },
  matF: { hipAt: [120, 106], lean: 0, legL: [106, 145, 104, 181], legR: [134, 145, 136, 181], armL: [88, 78, 82, 104], armR: [152, 78, 158, 104] },
  chairS: { hip: [98, 132], a: -90, head: -90, curve: 0, arm: [134, 124, 1], leg: [138, 134, 138, 174], foot: 0 },
  lieS: { hip: [118, 165], a: 180, head: 180, curve: 0, arm: [121, 174, -1], leg: [160, 174, -1], foot: 0 },
  up: { hip: [118, 97], a: -90, head: -90, curve: 0, arm: HANG, leg: [118, 174, -1], foot: 0 },
};
const LEGS = { legL: [82, 167, 130, 173], legR: [158, 167, 110, 173] };
const START = {
  squat: { ...REST.standF }, triangle: { ...REST.standF, hipAt: [116, 104] }, wideopen: { ...REST.standF, hipAt: [118, 106] }, sideangle: { ...REST.standF, hipAt: [105, 112] }, widesquat: { ...REST.standF, hipAt: [120, 102] },
  tree: { ...REST.standF, legR: [134, 139, 136, 174] },
  butterfly: { legL: [90, 146, 114, 174], legR: [150, 146, 126, 174] }, straddle: { legL: [92, 165, 64, 174], legR: [148, 165, 176, 174] }, ninety: { ...REST.sitF, ...LEGS }, shinstack: { ...REST.sitF, ...LEGS },
  gate: { hipAt: [112, 132], lean: 0, armL: [84, 104, 88, 130], armR: [144, 104, 150, 130] }, quietsit: { shrug: 5 },
  frog: { hipAt: [120, 100], legL: [104, 136, 102, 174], legR: [136, 136, 138, 174] }, halffrog: { legR: [134, 145, 136, 181] }, widewall: { legL: [112, 135, 110, 172], legR: [128, 135, 130, 172] },
  bridge: { hip: [118, 164], a: 180, head: 180 }, walllegs: { leg: [138, 129, 166, 116], foot: 190 }, rest: { curve: 4 }, belly: { curve: -7 }, flatten: { curve: -7 }, longreach: { arm: [121, 174, -1] },
  revtable: { hip: [118, 162], a: 212, head: 232 }, rollerup: { head: 202 }, cushbridge: { curve: 4 }, calveschair: { curve: 4 }, propped: { curve: 4 }, squeeze: { curve: 4 }, longhollow: { a: 180, head: 180, arm: [121, 174, -1], leg: [197, 171, -1] },
  wallfour: { leg: [150, 131, 186, 134], foot: -90 },
  quad: { hip: [117, 97], a: -90, leg: [117, 174, -1], foot: 0, arm: HANG }, calf: { hip: [136, 100], a: -82 }, chest: { ...REST.up, hip: [120, 96], leg: [122, 174, -1] },
  lunge: { hip: [94, 132], a: -90 }, halfkneel: { hip: [96, 133], a: -90, head: -90, leg: [138, 174, -1], foot: 0, arm: [128, 126, 1] },
  child: { hip: [112, 131], a: -8, curve: 0, head: 0 }, cushchild: { curve: 11 }, puppy: { a: -8, curve: 0, head: 0, arm: [141, 175, 1] }, dog: { hip: [112, 134], a: -6, head: 0, leg: [114, 171, 82, 172] },
  sphinx: { a: -7, curve: 0, head: -8 }, cobra: { a: -8, curve: 0, head: -8 }, seatfold: { a: -90, curve: 0, head: -90, arm: [104, 152, 1] }, oneleg: { a: -90, curve: 0, head: -90, arm: [104, 152, 1] },
  wallclimb: { arm: [160, 62, -1] }, wallhinge: { hip: [108, 97], a: -86, head: -86, arm: [152, 58, 1] }, thread: { a: -8, curve: 0, head: 0, arm: [139, 175, 1], arm2: [139, 175, 1] },
  swimmer: { a: 0, curve: 0, head: 0, arm: [208, 170, 1], leg: [26, 172, 1], foot: 180 }, plank: { hip: [106, 146], a: -26, leg: [70, 171, 28, 168] }, backbend: { a: -90, head: -90, curve: 0, arm: [100, 74, 116, 92] },
  highlunge: { hip: [98, 133], a: -90, head: -90, curve: 0, arm: [98, 108, 104, 134] }, pigeon: { a: -86, curve: 0, head: -88, arm: [122, 152, 1] }, couch: { hip: [100, 136], a: -72, head: -66 }, wallsit: { hip: [112, 104] },
  pyramid: { hip: [114, 98], a: -88, curve: 0, head: -88, arm: [112, 74, 118, 100] }, soleus: { hip: [136, 103], a: -84 }, camel: { a: -90, curve: 0, head: -90, arm: [92, 106, 100, 132] },
  sideplank: { hip: [108, 164], a: -40, head: -34, arm: [134, 146, 112, 160] }, kneesideplank: { hip: [96, 164], a: -42, head: -36, arm: [122, 144, 100, 158] }, boat: { a: -92, head: -90, leg: [142, 174, -1], foot: 0, arm: [130, 138, 1] },
  lowplank: { hip: [110, 160], a: -17, leg: [72, 172, 28, 170] }, oneleg2: { leg: [118, 174, -1], foot: 0 }, lizard: { hip: [104, 138], a: -30, curve: 0, head: -26, arm: [152, 174, 1] },
  toesit: { hip: [119, 131], arm: [142, 134, 1] }, shinsit: { hip: [119, 133], arm: [142, 136, 1] }, floorturn: { head: -90, arm: [110, 150, 1], leg: [160, 171, -1], foot: -75 }, swanfold: { a: -62, curve: 0, head: -68, arm: [138, 172, 1] },
  ragfold: { hip: [114, 97], a: -88, curve: 0, head: -88, arm: [112, 73, 118, 99] }, frontquad: { leg: [31, 172, 1], foot: 180, arm: [138, 168, 112, 172] }, bow: { a: -6, curve: 0, head: -6, leg: [32, 172, 1], foot: 180, arm: [138, 154, 114, 160] },
  palmsback: { ...REST.up, hip: [120, 97], leg: [122, 174, -1] }, standlunge: { hip: [100, 104], arm: [82, 82, 104, 98] }, wallchest: { hip: [118, 97], head: -96 }, benchlat: { hip: [90, 131], a: -13, curve: 0, head: -8 },
  dolphin: { hip: [108, 136], a: 14, head: 20, leg: [112, 171, 82, 173] }, kneelwrist: { hip: [90, 133], a: -7 }, locust: { a: -1, curve: 0, head: 0, arm: [134, 168, 106, 172], leg: [36, 172, 1], foot: 180 }, bearhold: { hip: [84, 132], leg: [84, 171, 50, 170] },
  shinchair: { a: -88, head: -88, arm: [134, 104, 1] }, butterfold: { a: -86, curve: 0, head: -86, arm: [124, 162, 1] }, twistlunge: { a: -88, head: -88, arm: [128, 104, 124, 82], arm2: [128, 104, 124, 82] }, heellunge: { leg2: [84, 170, 45, 174], foot2: 180, arm: [142, 130, 1] },
  splits: { hip: [108, 138], leg2: [78, 168, 40, 174], leg: [170, 172, -1] }, toesup: { hip: [104, 98], a: -87, head: -87, arm: [102, 74, 108, 100], leg: [138, 174, -1], foot: 0 }, heelchair: { a: -90, head: -90, arm: [78, 72, 98, 90] }, stepdrop: { hip: [118, 62], leg: [114, 138, -1], foot: 52 },
  highhold: { hip: [102, 107], a: -90, head: -90, arm: [84, 84, 106, 102] }, chairhold: { hip: [114, 97], a: -90, head: -90, arm: [112, 73, 118, 99] }, handsbehind: { a: -88, head: -90, hip: [98, 162] }, saddle: { a: -92, head: -92, arm: [112, 148, 1] },
};
function startOf(id, p) {
  const s = START[id] || (p.front ? p.chair ? REST.chairF : p.mat ? REST.matF : p.feet ? REST.standF : REST.sitF : p.prop === 'chair' ? REST.chairS : REST.lieS), r = { ...p, ...s };
  if (!p.front) { if (p.leg2 && !s.leg2 && s.leg && s === REST[Object.keys(REST).find(k => REST[k] === s)]) { r.leg2 = s.leg; r.foot2 = s.foot; } if (p.arm2 && !s.arm2 && s.arm && !START[id]) r.arm2 = s.arm; }
  // Standing with both feet planted: straighten the legs
  if (p.feet) for (const k of ['legL', 'legR']) if (!s[k]) { const o = origins(r)[k], t = limb(o, p[k], U, L)[2]; r[k] = [(o[0] + t[0]) / 2, (o[1] + t[1]) / 2, ...t]; }
  return r;
}
function frontBase(p) {
  const H = p.hipAt || (p.chair ? [120, 132] : [120, 158]), up = -90 + (p.lean || 0), S = at(H, up, TORSO), Sh = at(S, up, p.shrug || 0);
  return { H, up, S, armL: at(Sh, up - 90, 15), armR: at(Sh, up + 90, 15), legL: [H[0] - 8, H[1]], legR: [H[0] + 8, H[1]] };
}
function origins(p) { if (p.front) return frontBase(p); const S = at(p.hip, p.a, TORSO); return { arm: S, arm2: S, leg: p.hip, leg2: p.hip }; }
const frontLegs = p => p.chair ? { legL: [104, 142, 103, 174], legR: [136, 142, 137, 174] } : LEGS;
// Blends two poses. Hands and feet that stay put are held still; everything else swings from its joint, so limbs keep their length.
function blend(p, q, t) {
  if (p.front) { p = { ...frontLegs(p), ...p }; q = { ...frontLegs(q), ...q }; }
  const turn = (a, b) => a + (((b - a) % 360 + 540) % 360 - 180) * t, num = (a, b) => a + (b - a) * t, pt = (a, b) => [num(a[0], b[0]), num(a[1], b[1])];
  const r = { ...q }; for (const k of ['lean', 'tilt', 'shrug', 'curve']) if (p[k] || q[k]) r[k] = num(p[k] || 0, q[k] || 0);
  if (p.front) { const a = frontBase(p).H, b = frontBase(q).H; if (a[0] !== b[0] || a[1] !== b[1]) r.hipAt = pt(a, b); } else { r.hip = pt(p.hip, q.hip); r.a = turn(p.a, q.a); r.head = turn(p.head ?? p.a, q.head ?? q.a); }
  const A = origins(p), B = origins(q), O = origins(r), deg = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (const k of p.front ? ['armL', 'armR', 'legL', 'legR'] : ['arm', 'arm2', 'leg', 'leg2']) {
    if (!q[k]) continue; const l = k.startsWith('arm') ? [UA, FA] : [U, L], a = limb(A[k], p[k] || q[k], ...l), b = limb(B[k], q[k], ...l);
    if (k === 'leg' || k === 'leg2') { const f = k === 'leg' ? 'foot' : 'foot2', d = (x, v) => v ?? deg(x[1], x[2]) - 90; if (p[f] !== undefined || q[f] !== undefined) r[f] = turn(d(a, p[f]), d(b, q[f])); }
    if (q.flat || len(a[2], b[2]) < 6) { r[k] = [...pt(a[1], b[1]), ...pt(a[2], b[2])]; continue; }
    const j = at(O[k], turn(deg(a[0], a[1]), deg(b[0], b[1])), num(len(a[0], a[1]), len(b[0], b[1])));
    r[k] = [...j, ...at(j, turn(deg(a[1], a[2]), deg(b[1], b[2])), num(len(a[1], a[2]), len(b[1], b[2])))];
  }
  return r;
}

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
    + arm(p.arm, C.skin) + held(p, limb(S, p.arm, UA, FA)[2], null, p.leg && limb(H, p.leg, U, L)[2]);
}
function held(p, h1, h2, foot) {
  const to = (a, b) => line([a, b], 3.5, 'var(--strap)'), w = h => `<rect x="${(h[0] - 11).toFixed(1)}" y="${(h[1] - 5).toFixed(1)}" width="22" height="10" rx="4" fill="var(--strap)"/>`;
  return (p.strap || p.band === 'foot' ? to(h1, foot) : '') + (p.band === 'hands' ? to(h1, h2) : '') + (p.load ? w(h1) + (h2 ? w(h2) : '') : '');
}
function drawFront(p) {
  const H = p.hipAt || (p.chair ? [120, 132] : [120, 158]), up = -90 + (p.lean || 0), S = at(H, up, TORSO), Sh = at(S, up, p.shrug || 0);
  const s1 = at(Sh, up - 90, 15), s2 = at(Sh, up + 90, 15), h1 = [H[0] - 8, H[1]], h2 = [H[0] + 8, H[1]];
  const ha = up + (p.tilt || 0), hd = at(at(S, up, 8), ha, 17);
  const lL = p.legL || (p.chair ? [104, 142, 103, 174] : [82, 167, 130, 173]), lR = p.legR || (p.chair ? [136, 142, 137, 174] : [158, 167, 110, 173]);
  const leg = (h, t, c) => { const k = limb(h, t, U, L), d = p.feet || p.chair ? (t[2] < 120 || t.length < 4 && t[0] < 120 ? 165 : 15) : t.length === 4 ? Math.atan2(k[2][1] - k[1][1], k[2][0] - k[1][0]) * 180 / Math.PI : 90;
    return line([k[2], at(k[2], d, 8)], 9, C.skin) + line(k.slice(0, 2), 18, c) + line(k.slice(1), 13, c); };
  const arm = (s, t, b) => line(limb(s, t, UA, FA), 10, b ? C.skin2 : C.skin);
  const arms = arm(s1, p.armL, p.behind) + arm(s2, p.armR, p.behind), legs = leg(h1, lL, C.leg2) + leg(h2, lR, C.leg);
  const head = line([S, at(S, up, 12)], 10, C.skin2) + `<circle cx="${at(hd, ha, 15)[0]}" cy="${at(hd, ha, 15)[1]}" r="7" fill="${C.hair}"/><circle cx="${hd[0]}" cy="${hd[1]}" r="13" fill="${C.skin}"/><path d="M${P([at(hd, ha - 82, 13)])} A13 13 0 0 1 ${P([at(hd, ha + 82, 13)])} Q${P([at(hd, ha, 3)])} ${P([at(hd, ha - 82, 13)])}" fill="${C.hair}"/>`;
  const body = `<polygon points="${P([s1, s2, h2, h1])}" fill="${C.top}" stroke="${C.top}" stroke-width="13" stroke-linejoin="round"/>`;
  return (p.behind ? arms : '') + body + (p.sit || !p.feet ? line([h1, h2], 17, C.leg) : '') + legs + head + (p.behind ? '' : arms) + (p.band === 'knees' ? line([limb(h1, lL, U, L)[1], limb(h2, lR, U, L)[1]], 5, 'var(--strap)') : '') + held(p, limb(s1, p.armL, UA, FA)[2], limb(s2, p.armR, UA, FA)[2]);
}
function scene(p) {
  let b = '';
  if (p.mat) b += `<rect x="28" y="14" width="184" height="172" rx="14" fill="var(--mat)"/>`;
  else b += `<ellipse cx="120" cy="184" rx="108" ry="8" fill="var(--mat)"/>`;
  for (const [t, x, y, w, h] of p.kit || []) b += t === 'c' ? `<circle cx="${x}" cy="${y}" r="${w}" fill="var(--strap)"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(8, h / 2)}" fill="${LINE}"/>`;
  const [k, v] = (p.prop || '').split(':');
  if (k === 'wall') b += `<rect x="${v}" y="16" width="9" height="166" rx="3" fill="${LINE}"/>`;
  if (p.chair) b += `<rect x="88" y="78" width="64" height="70" rx="10" fill="${LINE}"/><path d="M90 146V182M150 146V182" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/>`;
  if (k === 'door') b += `<path d="M66 182V-4H174V182" fill="none" stroke="${LINE}" stroke-width="9" stroke-linejoin="round"/>`;
  if (k === 'panel') b += `<rect x="48" y="-6" width="144" height="188" rx="8" fill="${LINE}" opacity=".35"/>`;
  if (k === 'chairball') b += `<circle cx="${v}" cy="173" r="8" fill="var(--strap)"/>`;
  if (k.startsWith('chair')) b += `<path d="M74 78V182M74 149H126V182" fill="none" stroke="${LINE}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
  return b;
}
const arrow = p => p.arr ? `<path d="${p.arr}" fill="none" stroke="var(--strap)" stroke-width="4" stroke-linecap="round" marker-end="url(#ah)"/>` : '';
// t runs from 0 to 1: between the two ends of a move, or from the way in to the finished stretch. Without t, the still picture.
const starts = {};
function inner(id, t) {
  let p = POSES[id]; const still = t === undefined;
  if (!still) { if (p.to) p = t ? blend(p, starts[id] ??= { ...p, ...p.to }, t) : p; else if (t < 1) p = blend(starts[id] ??= startOf(id, p), p, t); }
  return scene(p) + (p.front ? drawFront(p) : drawSide(p)) + (still || p.to || t > .8 ? arrow(p) : '');
}
function figure(id, flip, cls = '') {
  return `<svg class="fig ${cls}" viewBox="${cls === 'crop' && POSES[id].a === 180 && !POSES[id].prop ? '0 70 240 125' : '0 0 240 200'}" aria-hidden="true"${flip ? ' style="transform:scaleX(-1)"' : ''}><g data-fig="${id}">${inner(id)}</g></svg>`;
}
