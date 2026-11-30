/* Advent Quiz Calendar: a 24-second film of the site semui01.github.io/advent-calendar.
   One script, two formats: film.html (16:9, 1920x1080, 60 fps) and film-vertical.html, which sets
   window.FILM_FORMAT = 'vertical' (9:16, 1080x1920, 30 fps, phone layout: text at least 30 px, nothing
   in the top 11.5% or bottom 20% where app buttons and captions sit).
   Everything drawn here is rebuilt from the site's own source (css/styles.css, index.html, js/*.js):
   colours, gradients, the gift, the hills, the garland, the 24-door layout, foils, icons and copy.
   No puzzle content or answer is shown. */
(() => {
'use strict';
const {clamp, lerp, prog, bell, E, hash, rgba, mix, glow, add, sim, cam, rrect, flash, rng} = M;

/* 1. Palette and type: the site's custom properties. */
const C = {
  night0:'#06142a', night1:'#0b2340', night2:'#123257', snow:'#f4f8ff',
  red:'#b5152f', redInk:'#a3122a', redDeep:'#6e0a1c',
  gold:'#e8bf5a', goldHi:'#fbe7a6', goldLo:'#a8741d', green:'#1f7a52',
  paper:'#fbf5e8', paper2:'#f4ead3', ink:'#2a1a12', inkSoft:'#6b5446', pen:'#1d3a8a',
  introSub:'#d6e3f5', boardSub:'#ffe9e4', cardDate:'#ffdfe4', score:'#ffe08a',
};
Object.assign(T, {DISP:'"Fraunces", Georgia, serif', BODY:'"Nunito", system-ui, sans-serif', MONO:'"Nunito", system-ui, sans-serif', fg:C.snow, muted:C.introSub, faint:'#7f93b5'});
const HAND = '"Caveat", cursive', DISP = T.DISP, BODY = T.BODY;
const V = window.FILM_FORMAT === 'vertical';
const W = V ? 1080 : 1920, H = V ? 1920 : 1080;

/* 2. Master timing table (seconds). */
const TM = {
  land:.55, wiggle:[1.75, 2.3], s1Out:2.6,
  untie:2.75, lid:3.2, burst:3.35, emerge:[3.7, 4.85], introFade:[3.7, 4.5],
  lights:[4.3, 5.0], year:4.55, t1:4.7, t2:4.85, sub:5.1,
  tilt:[6.6, 7.5], pops:[7.05, 9.25], s3a:V ? 7.5 : 7.2, s3b:V ? 7.65 : 7.38, today:9.3, s3Out:10.05,
  expand:[10.25, 10.85], s4a:10.95, s4b:11.1, coin:[11.15, 11.35], scratch:[11.35, 12.65], clear:12.7, s4Out:13.45,
  relayout:[13.55, 14.05], s5a:13.85, s5b:14.0, write:[14.15, 15.0], lockIn:15.05, flip:15.75, unlock:16.1, ask:16.3,
  press:17.15, star:[17.2, 17.75], bump:17.75, s5Out:18.05,
  close:[18.25, 18.6], swing:[18.6, 19.5], pan:[18.75, 19.45], shake:[19.6, 20.05], peek:19.55, peekOut:20.85,
  flash:21.2, fin:21.25, end1:21.4, end2:21.55, url:21.9, DUR:24,
};
const DUR = TM.DUR;
const film = Film.create({W, H, FPS:V ? 30 : 60, DUR, bg:C.night0, fadeIn:0, vignette:.38, grain:.07});
film.blur = [[TM.untie, TM.lid + 1.0, 10], [TM.emerge[0], TM.emerge[1], 8], [TM.tilt[0], TM.tilt[1], 10], [TM.expand[0], TM.expand[1], 8],
  [TM.star[0], TM.star[1], 8], [TM.close[0], TM.close[1], 10], [TM.pan[0], TM.pan[1], 10], [TM.shake[0], TM.shake[1], 6]];

/* 3. Helpers and precomputed artwork. */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const rrs = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const ell = (cx, cy, rx, ry, deg) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, deg * Math.PI / 180, 0, Math.PI * 2); return p; };
// CSS linear-gradient(<deg>, stops) over a box
function cssGrad(g, x, y, w, h, deg, stops) {
  const a = deg * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = (Math.abs(w * dx) + Math.abs(h * dy)) / 2, cx = x + w / 2, cy = y + h / 2;
  const gr = g.createLinearGradient(cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L);
  stops.forEach((s, i) => Array.isArray(s) ? gr.addColorStop(s[1], s[0]) : gr.addColorStop(i / (stops.length - 1), s));
  return gr;
}
function starPath(ctx, r, points, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) { const rr = i % 2 ? r * inner : r, a = i / (points * 2) * Math.PI * 2 - Math.PI / 2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath();
}

// The site's icon sprite (index.html), 24-unit boxes.
const mkIcon = parts => parts.map(([kind, d, lw]) => ({kind, p: typeof d === 'string' ? new Path2D(d) : d, lw}));
const STAR = 'M12 2.4l2.95 6.07 6.6.83-4.86 4.57 1.25 6.55L12 17.2l-5.94 3.22 1.25-6.55-4.86-4.57 6.6-.83z';
const ICONS = {
  star: mkIcon([['f', STAR]]),
  snowflake: mkIcon([['s', 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7', 1.9], ['s', 'M9.3 3.6 12 5.8l2.7-2.2M9.3 20.4 12 18.2l2.7 2.2M3.6 10.7l3.3-.9-.6-3.4M20.4 13.3l-3.3.9.6 3.4M3.6 13.3l3.3.9-.6 3.4M20.4 10.7l-3.3-.9.6-3.4', 1.9]]),
  tree: mkIcon([['f', 'M12 1.8 16.6 8H14l4.6 6.2h-3l4 5.3H4.4l4-5.3h-3L10 8H7.4z'], ['f', rrs(10.6, 19, 2.8, 3.4, .6)]]),
  bell: mkIcon([['f', 'M12 2.5c.9 0 1.6.7 1.6 1.6v.5a6.1 6.1 0 0 1 4.5 5.9V14l1.9 3.2H4l1.9-3.2v-3.5a6.1 6.1 0 0 1 4.5-5.9v-.5c0-.9.7-1.6 1.6-1.6z'], ['f', circ(12, 19.6, 2.1)]]),
  bauble: mkIcon([['f', circ(12, 14.2, 7.6)], ['f', rrs(9.4, 4.6, 5.2, 3, 1)], ['s', 'M12 4.6V3a1.5 1.5 0 1 1 1.6 1.5', 1.3]]),
  gift: mkIcon([['f', 'M3 8.6h7.9v4.1H3zM13.1 8.6H21v4.1h-7.9zM4.4 13.9h6.5V21H4.4zM13.1 13.9h6.5V21h-6.5z'], ['f', 'M12 8.3c-2-4.3-5.8-4.5-5.3-1.9.4 1.8 5.3 1.9 5.3 1.9zm0 0c2-4.3 5.8-4.5 5.3-1.9-.4 1.8-5.3 1.9-5.3 1.9z']]),
  holly: mkIcon([['f', ell(7.2, 9.4, 6.2, 3, -28)], ['f', ell(16.8, 9.4, 6.2, 3, 28)], ['f', circ(10.2, 14.6, 2.3)], ['f', circ(13.8, 14.6, 2.3)], ['f', circ(12, 17.9, 2.3)]]),
  candle: mkIcon([['f', rrs(8.4, 10, 7.2, 12, 1.3)], ['f', 'M12 2.3c2.2 2.7 2.6 4.2 1.8 5.6-.9 1.3-2.7 1.3-3.6 0-.8-1.4 0-3.1 1.8-5.6z']]),
  lock: mkIcon([['f', rrs(4.8, 10.4, 14.4, 10.8, 2.6)], ['s', 'M8 10.4V8a4 4 0 0 1 8 0v2.4', 2.3]]),
  left: mkIcon([['s', 'M14.5 5.5 8 12l6.5 6.5', 2.6]]),
  right: mkIcon([['s', 'M9.5 5.5 16 12l-6.5 6.5', 2.6]]),
  close: mkIcon([['s', 'M6.5 6.5l11 11M17.5 6.5l-11 11', 2.6]]),
};
const DOOR_ICONS = ['star', 'snowflake', 'tree', 'bell', 'bauble', 'gift', 'holly', 'candle'];
function icon(g, name, x, y, size, col, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(size / 24, size / 24); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const pt of ICONS[name]) { if (pt.kind === 'f') g.fill(pt.p); else { g.lineWidth = pt.lw; g.stroke(pt.p); } }
  g.restore();
}
const LOCK_BODY = new Path2D(rrs(4.8, 10.4, 14.4, 10.8, 2.6)), SHACKLE = new Path2D('M8 10.4V8a4 4 0 0 1 8 0v2.4');
function lockIcon(g, x, y, size, col, open) {
  g.save(); g.translate(x, y); g.scale(size / 24, size / 24); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round';
  g.fill(LOCK_BODY);
  g.translate(8, 10.4); g.translate(0, -3.4 * open); g.rotate(-.5 * Math.max(0, open - .3) / .7); g.translate(-8, -10.4);
  g.lineWidth = 2.3; g.stroke(SHACKLE); g.restore();
}

/* Night sky, stars, moon and the snowy hills (index.html + styles.css), drawn once. */
const BG = mk(W, H);
(() => {
  const g = BG.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, C.night0); gr.addColorStop(.55, C.night1); gr.addColorStop(1, C.night2);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const ellGrad = (px, py, rx, ry, col, a, stop) => { g.save(); g.translate(px, py); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, rgba(col, a)); r.addColorStop(stop, rgba(col, 0)); g.fillStyle = r; g.fillRect(-1.2, -1.2, 2.4, 2.4); g.restore(); };
  ellGrad(.78 * W, -.08 * H, .7 * W, .5 * H, '#6ea0dc', .32, .62);
  ellGrad(.08 * W, 1.05 * H, .9 * W, .6 * H, '#3c6eaa', .28, .6);
  // stars: paintStars() from app.js, same seed and tile, repeated
  let s = 777; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const st = []; for (let i = 0; i < 140; i++) { const r = rnd() < .08 ? 1.5 : .5 + rnd() * .8; st.push([rnd() * 900, rnd() * 640, r, .35 + rnd() * .6]); }
  g.fillStyle = '#fff';
  for (let ox = 0; ox < W; ox += 900) for (let oy = 0; oy < H; oy += 640) for (const [x, y, r, a] of st) { g.globalAlpha = a * .85; g.beginPath(); g.arc(ox + x, oy + y, r * 1.25, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  // moon
  const [mx, my, mr] = V ? [170, 150, 46] : [1708, 115, 39];
  glow(g, mx, my, 190, '#a0beff', .16, .5); glow(g, mx, my, 92, '#fff6d6', .35, .55);
  const mg = g.createRadialGradient(mx - .28 * mr, my - .32 * mr, 0, mx - .28 * mr, my - .32 * mr, mr * 1.55); mg.addColorStop(0, '#fffef6'); mg.addColorStop(.55, '#f4ecd2'); mg.addColorStop(1, '#d8cdaa');
  g.fillStyle = mg; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
  // hills: viewBox 1440x300 sliced into the bottom of the frame
  g.save(); g.translate(V ? -420 : 0, H - 400); g.scale(4 / 3, 4 / 3);
  const PINE = new Path2D('M20 0 31 20h-5.5l10 20h-7L40 64H0l11.5-24h-7l10-20H9z'), TRUNK = new Path2D('M17 63h6v13h-6z');
  const pines = (col, list) => { g.fillStyle = col; for (const [x, y, w] of list) { g.save(); g.translate(x, y); g.scale(w / 40, w / 40); g.fill(PINE); g.fill(TRUNK); g.restore(); } };
  const hill = (d, y0, c0, c1) => { const lg = g.createLinearGradient(0, y0, 0, 300); lg.addColorStop(0, c0); lg.addColorStop(1, c1); g.fillStyle = lg; g.fill(new Path2D(d)); };
  hill('M0 168C160 120 300 150 440 128 600 104 760 150 900 126 1060 100 1240 140 1440 116V300H0Z', 100, '#2f5580', '#1a3556');
  pines('#17304f', [[120, 112, 20], [148, 120, 16], [380, 104, 22], [560, 98, 18], [584, 106, 14], [830, 110, 20], [1010, 94, 20], [1180, 104, 18], [1330, 96, 22]]);
  hill('M0 222C200 176 380 206 560 190 760 172 900 214 1100 196 1250 182 1360 200 1440 192V300H0Z', 172, '#b5cbe3', '#7d9bbd');
  // cottage with a lit window
  g.save(); g.translate(846, 150);
  const wg = g.createRadialGradient(26, 22, 0, 26, 22, 34); wg.addColorStop(0, 'rgba(255,210,122,.85)'); wg.addColorStop(1, 'rgba(255,210,122,0)'); g.fillStyle = wg; g.fillRect(-8, -12, 68, 68);
  g.fillStyle = '#3b2b33'; g.fillRect(6, 14, 42, 28);
  g.fillStyle = '#5a3a3f'; g.fill(new Path2D('M0 16 27 -6 54 16Z'));
  g.fillStyle = '#f4f8fd'; g.fill(new Path2D('M-3 17 27 -8 57 17 52 18 27 -2 2 18Z'));
  g.fillStyle = '#3b2b33'; g.fillRect(36, -6, 7, 12); g.fillStyle = '#f4f8fd'; g.beginPath(); g.roundRect(35, -8, 9, 3, 1.5); g.fill();
  g.fillStyle = '#ffd27a'; g.fillRect(14, 22, 10, 9); g.fillStyle = '#2a1e24'; g.fillRect(31, 22, 10, 20);
  g.restore();
  pines('#203d5c', [[40, 150, 30], [250, 168, 24], [520, 148, 28], [610, 160, 22], [760, 150, 26], [940, 158, 24], [1060, 146, 30], [1290, 150, 26]]);
  hill('M0 262C240 228 420 252 640 240 860 228 1040 262 1240 246 1340 238 1400 244 1440 240V300H0Z', 228, '#f2f7fd', '#c4d4e7');
  pines('#0f2a40', [[-10, 150, 56], [60, 186, 40], [180, 196, 34], [470, 200, 32], [690, 196, 34], [980, 200, 34], [1210, 184, 42], [1300, 150, 56], [1380, 180, 44]]);
  g.restore();
})();

/* Falling snow (fx.js Snow), as a pure function of time. */
const FLAKES = Array.from({length: 200}, (_, i) => { const r = rng(500 + i), z = r(); return {x0: r() * W, y0: r() * (H + 12), r: (.7 + z * z * 2.8) * 1.3, vy: (.28 + z * .95) * 60, sw: .4 + r() * .9, ph: r() * 6.283, a: .35 + z * .55}; });
function drawSnow(ctx, t, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.fillStyle = '#fff';
  for (const f of FLAKES) {
    const y = ((f.y0 + f.vy * t) % (H + 12)) - 6, x = f.x0 - 23 * Math.cos(.9 * f.sw * t + f.ph);
    ctx.globalAlpha = f.a * alpha; ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill();
    if (f.r > 2.9) { ctx.globalAlpha = f.a * .18 * alpha; ctx.beginPath(); ctx.arc(x, y, f.r * 2.2, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}

/* Confetti and sparkles (fx.js), simulated once per burst. Velocities are the site's per-frame
   values scaled from a 1440 px viewport to this 1920 px frame. */
const CONFETTI = ['#e23a4f', '#f6c453', '#fbe7a6', '#2fa36b', '#ffffff', '#9cc3ef', '#c8102e'];
const GOLDS = ['#f6c453', '#fbe7a6', '#ffffff', '#e9b93b'];
function burst({n, power, spread = Math.PI * .85, seed, colors = CONFETTI, K = 4 / 3}) {
  return {colors, s: sim({n, dur: 4.2, hz: 120, seed,
    init: (i, r) => { const a = -Math.PI / 2 + (r() - .5) * spread, v = power * (.45 + r() * .75) * K, q = r();
      return {x: (r() - .5) * 20, y: (r() - .5) * 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: (6 + r() * 5) * K, h: (4 + r() * 4) * K, rot: r() * 6.28, vr: (r() - .5) * .3, tilt: r() * 6.28, vt: .06 + r() * .14, c: Math.floor(r() * colors.length), shape: q < .16 ? 2 : q < .36 ? 1 : 0, life: (150 + r() * 80) / 60}; },
    step: (p, t, dt) => { const k = dt * 60; p.vy += .2 * k * 4 / 3; p.vx *= Math.pow(.985, k); p.vy *= Math.pow(.988, k); p.tilt += p.vt * k; p.rot += p.vr * k; p.x += (p.vx + Math.sin(p.tilt) * .7) * k; p.y += p.vy * k; }})};
}
function drawBurst(ctx, B, t, t0, x0, y0) {
  const u = t - t0; if (u <= 0 || u > 4.1) return;
  for (let i = 0; i < B.s.n; i++) {
    const p = B.s.at(i, u); if (u > p.life) continue;
    const fade = Math.min(1, (p.life - u) / .5), y = y0 + p.y; if (y > H + 60) continue;
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(x0 + p.x, y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.tilt)); ctx.fillStyle = B.colors[p.c];
    if (p.shape === 2) { starPath(ctx, p.w * .7, 5, .45); ctx.fill(); } else if (p.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, p.h * .6, 0, 7); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
}
// sparkle(): 4-point stars thrown out and slowing (velocity × 0.93 per frame), additive
function sparkle(ctx, t, t0, x, y, n, spread, seed, cols = ['#fff6d5', '#ffe08a', '#ffffff']) {
  const u = t - t0; if (u <= 0 || u > 1.3) return;
  M.add(ctx, () => { for (let i = 0; i < n; i++) {
    const a = hash(seed, i) * 6.283, v = (.6 + .4 * hash(seed + 1, i)) * spread * 1.4, life = (35 + 35 * hash(seed + 2, i)) / 60, f = u * 60;
    if (u > life) continue; const k = 1 - u / life, d = v * (1 - Math.pow(.93, f)) / .07;
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + .5 * .03 * f * f * .3); ctx.rotate(u * 2.4 + i);
    ctx.fillStyle = cols[i % cols.length]; starPath(ctx, (4 + 5 * hash(seed + 3, i)) * 1.5 * (.4 + k * .6), 4, .22); ctx.fill(); ctx.restore();
  } });
}
const BURST_LID = burst({n: 160, power: 13, spread: Math.PI * .7, seed: 3, K: V ? 1.95 : 4 / 3});
const BURST_REVEAL = burst({n: 90, power: 8.5, seed: 5});
const BURST_GOT = burst({n: 70, power: 7.5, seed: 9, colors: GOLDS});

/* The gift (styles.css .gift), drawn in the site's own units (gw = 270) and scaled. */
const GW = 270, GK = V ? 1.8 : 330 / 270, GX = W / 2, GY = V ? 1300 : 700, GS = GW * GK;   // GS: the gift's width on screen
const DOTS = (() => { const c = mk(24, 24), g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(6, 6, 2.4, 0, 7); g.arc(18, 18, 2.4, 0, 7); g.fill(); return c; })();
const BOW = {tail1: new Path2D('M94 82C86 96 74 110 60 126L73 122 77 130C88 114 98 98 104 84Z'), tail2: new Path2D('M106 82C114 96 126 110 140 126L127 122 123 130C112 114 102 98 96 84Z'),
  loopL: new Path2D('M100 78C78 44 30 18 21 46 15 66 52 88 100 78Z'), shadeL: new Path2D('M100 78C80 56 44 38 37 52 33 63 62 79 100 78Z'),
  loopR: new Path2D('M100 78C122 44 170 18 179 46 185 66 148 88 100 78Z'), shadeR: new Path2D('M100 78C120 56 156 38 163 52 167 63 138 79 100 78Z')};
const RAYS = (() => {
  const R = 500, c = mk(2 * R, 2 * R), g = c.getContext('2d'); g.translate(R, R);
  g.fillStyle = 'rgba(255,230,150,.5)';
  for (let k = 0; k < 18; k++) { const a0 = (k * 20 - 90) * Math.PI / 180, a1 = a0 + 7 * Math.PI / 180; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath(); g.fill(); }
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, R); rg.addColorStop(0, 'rgba(255,244,200,.95)'); rg.addColorStop(.25, 'rgba(255,226,140,.5)'); rg.addColorStop(.7, 'rgba(255,226,140,0)');
  g.fillStyle = rg; g.fillRect(-R, -R, 2 * R, 2 * R);
  g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(0, 0, 0, 0, 0, R); m.addColorStop(0, '#000'); m.addColorStop(.3, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m; g.fillRect(-R, -R, 2 * R, 2 * R); return c;
})();
// piecewise keyframes [[at, value], ...] with an easing per segment
function kf(p, keys, ease = E.inOutSine) {
  if (p <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i], q = ease((p - a) / (b - a)); return Array.isArray(va) ? va.map((v, j) => lerp(v, vb[j], q)) : lerp(va, vb, q); }
  return keys[keys.length - 1][1];
}
function drawGift(ctx, t) {
  const fade = 1 - E.inOutCubic(prog(t, ...TM.introFade)); if (fade <= 0) return;
  ctx.save(); ctx.globalAlpha *= fade; ctx.translate(GX, GY); ctx.scale(GK, GK);
  // drop in and settle
  const u = t - TM.land, fallY = u < 0 ? -560 * E.inQuad(1 - t / TM.land) : 0, sq = u > 0 ? .09 * Math.exp(-u * 7) * Math.cos(u * 22) : -.03;
  ctx.translate(0, fallY);
  // shadow on the ground
  ctx.save(); ctx.globalAlpha *= u < 0 ? .3 + .7 * (t / TM.land) : 1; const sg = ctx.createRadialGradient(0, .03 * GW, 0, 0, .03 * GW, .56 * GW); sg.addColorStop(0, 'rgba(0,10,30,.55)'); sg.addColorStop(1, 'rgba(0,10,30,0)');
  ctx.save(); ctx.scale(1, .16 / 1.12); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, .03 * GW * 1.12 / .16, .56 * GW, 0, 7); ctx.restore(); ctx.restore();
  ctx.save(); ctx.translate(0, .03 * GW); ctx.scale(1, .143); const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, .56 * GW); sh.addColorStop(0, 'rgba(0,10,30,.55)'); sh.addColorStop(1, 'rgba(0,10,30,0)'); ctx.fillStyle = sh; ctx.fillRect(-.6 * GW, -.6 * GW, 1.2 * GW, 1.2 * GW); ctx.restore();
  ctx.scale(1 + sq * .6, 1 - sq);
  // the wiggle (styles.css @keyframes wiggle)
  const wp = prog(t, ...TM.wiggle), wig = kf(wp, [[0, [0, 0]], [.18, [-3, -2]], [.36, [3, -4]], [.55, [-2, 0]], [.73, [1, 0]], [1, [0, 0]]]);
  const opened = t >= TM.lid;
  // rays and glow behind the lid once it lifts
  if (opened) {
    const rp = E.outCubic(prog(t, TM.lid + .15, TM.lid + 2.35)), spin = (t - TM.lid) / 18 * Math.PI * 2;
    if (rp > 0) { ctx.save(); ctx.translate(0, -.62 * GW); ctx.rotate(spin); const R = 1.6 * GW * (.2 + .8 * rp); ctx.globalAlpha *= rp; M.add(ctx, () => ctx.drawImage(RAYS, -R, -R, 2 * R, 2 * R)); ctx.restore(); }
    const gp = prog(t, TM.lid + .1, TM.lid + .8);
    if (gp > 0) { ctx.save(); ctx.translate(0, -.72 * GW); ctx.scale(1, .24 / .84 * (1 + .6 * E.outCubic(gp))); M.add(ctx, () => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, .42 * GW); g.addColorStop(0, rgba('#fff6d5', gp)); g.addColorStop(.5, rgba('#ffdc82', .6 * gp)); g.addColorStop(1, rgba('#ffdc82', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .42 * GW, 0, 7); ctx.fill(); }); ctx.restore(); }
  }
  // body (sinks away after the lid is off)
  const sk = E.inQuad(prog(t, TM.lid + .6, TM.lid + 1.6));
  ctx.save(); ctx.globalAlpha *= 1 - sk; ctx.translate(0, .14 * .7 * GW * sk); ctx.scale(1 - .06 * sk, 1 - .06 * sk);
  ctx.save(); if (!opened) { ctx.rotate(wig[0] * Math.PI / 180 * .9); ctx.translate(0, wig[1]); }
  const bw = .92 * GW, bh = .7 * GW, bx = -bw / 2, by = -bh;
  ctx.save(); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, [6, 6, 10, 10]); ctx.clip();
  let lg = ctx.createLinearGradient(0, by, 0, 0); lg.addColorStop(0, '#d3203c'); lg.addColorStop(1, '#9d1027'); ctx.fillStyle = lg; ctx.fillRect(bx, by, bw, bh);
  lg = ctx.createLinearGradient(bx, 0, bx + bw, 0); lg.addColorStop(.55, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.2)'); ctx.fillStyle = lg; ctx.fillRect(bx, by, bw, bh);
  ctx.save(); ctx.translate(bx, by); ctx.fillStyle = ctx.createPattern(DOTS, 'repeat'); ctx.fillRect(0, 0, bw, bh); ctx.restore();
  lg = ctx.createLinearGradient(0, by, 0, by + 16); lg.addColorStop(0, 'rgba(0,0,0,.4)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = lg; ctx.fillRect(bx, by, bw, 16);
  ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(bx, -4, bw, 4);
  // ribbon slides off once untied
  const rib = E.inQuad(prog(t, TM.untie + .25, TM.untie + .8)), rw = .17 * bw;
  ctx.translate(0, rib * 1.04 * bh); ribbon(ctx, -rw / 2, by, rw, bh);
  ctx.restore(); ctx.restore();
  ctx.restore();
  // lid (lifts and flies off, styles.css @keyframes lidOff)
  ctx.save();
  if (!opened) { ctx.rotate(wig[0] * Math.PI / 180); ctx.translate(0, wig[1] * 1.2); }
  const lw = GW, lh = .2 * GW, lx = -GW / 2, ly = -.86 * GW;
  if (opened) {
    const lp = prog(t, TM.lid, TM.lid + 1.1);
    const v = kf(lp, [[0, [0, 0, 0, 1]], [.25, [0, -.7 * lh, -8, 1]], [1, [-.6 * W / GK, -.9 * H / GK, -70, .2]]], E.outQuad);
    const ox = lx + .3 * lw, oy = ly + lh; ctx.translate(ox + v[0], oy + v[1]); ctx.rotate(v[2] * Math.PI / 180); ctx.translate(-ox, -oy); ctx.globalAlpha *= v[3] * (1 - prog(lp, .7, 1));
  }
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10 * GK; ctx.shadowOffsetY = 5 * GK; ctx.fillStyle = '#b0122c'; ctx.beginPath(); ctx.roundRect(lx + 3, ly + 3, lw - 6, lh - 3, 7); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(lx, ly, lw, lh, 7); ctx.clip();
  lg = ctx.createLinearGradient(lx, 0, lx + lw, 0); lg.addColorStop(0, '#c71a35'); lg.addColorStop(.4, '#e02a46'); lg.addColorStop(1, '#b0122c'); ctx.fillStyle = lg; ctx.fillRect(lx, ly, lw, lh);
  lg = ctx.createLinearGradient(0, ly, 0, ly + lh); lg.addColorStop(0, 'rgba(255,255,255,.16)'); lg.addColorStop(1, 'rgba(0,0,0,.14)'); ctx.fillStyle = lg; ctx.fillRect(lx, ly, lw, lh);
  ctx.save(); ctx.translate(lx + 6, ly); ctx.fillStyle = ctx.createPattern(DOTS, 'repeat'); ctx.fillRect(-6, 0, lw, lh); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(lx, ly, lw, 2);
  ctx.translate(0, rib * 1.04 * lh); ribbon(ctx, -.17 * lw / 2, ly, .17 * lw, lh);
  ctx.restore(); ctx.restore();
  // bow (pops off when untied, styles.css @keyframes bowOff)
  const bp = prog(t, TM.untie, TM.untie + 1);
  if (bp < 1) {
    ctx.save(); const bwid = .88 * GW, bhei = .572 * GW, bxl = -GW / 2 + .06 * GW, byt = -(.621 + .572) * GW;
    if (!opened && bp === 0) { ctx.rotate(wig[0] * Math.PI / 180); ctx.translate(0, wig[1] * 1.3); }
    const ox = bxl + .5 * bwid, oy = byt + .6 * bhei;
    const v = kf(bp, [[0, [0, 0, 0, 1, 1]], [.25, [0, -.1 * bhei, -5, 1.12, 1]], [1, [.7 * bwid, 2.1 * bhei, 95, .55, 0]]], x => x < .5 ? E.outQuad(x) : E.inQuad(x));
    ctx.translate(ox + v[0], oy + v[1]); ctx.rotate(v[2] * Math.PI / 180); ctx.scale(v[3], v[3]); ctx.translate(-ox, -oy); ctx.globalAlpha *= v[4];
    ctx.translate(bxl, byt); ctx.scale(bwid / 200, bhei / 130);
    const gold = ctx.createLinearGradient(20, 10, 180, 130); gold.addColorStop(0, '#fbe7a6'); gold.addColorStop(.45, '#e4b649'); gold.addColorStop(1, '#a8741d');
    const shade = ctx.createLinearGradient(0, 30, 0, 80); shade.addColorStop(0, '#a8741d'); shade.addColorStop(1, '#7a4f0e');
    ctx.fillStyle = gold; ctx.fill(BOW.tail1); ctx.fill(BOW.tail2);
    const lp2 = E.outQuad(prog(t, TM.untie, TM.untie + .5));
    for (const [loop, shd, dir] of [[BOW.loopL, BOW.shadeL, -1], [BOW.loopR, BOW.shadeR, 1]]) {
      ctx.save(); ctx.translate(100, 78); ctx.rotate(dir * 24 * lp2 * Math.PI / 180); ctx.scale(1 + .08 * lp2, 1 - .2 * lp2); ctx.translate(-100, -78);
      ctx.fillStyle = gold; ctx.fill(loop); ctx.globalAlpha *= .75; ctx.fillStyle = shade; ctx.fill(shd); ctx.restore();
    }
    ctx.fillStyle = gold; ctx.beginPath(); ctx.roundRect(85, 64, 30, 26, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,248,220,.6)'; ctx.beginPath(); ctx.roundRect(90, 68, 12, 6, 3); ctx.fill();
    ctx.restore();
  }
  // gift tag ("To: you / love, the elves"), swinging, then falling when untied
  const tp = prog(t, TM.untie, TM.untie + .9);
  if (tp < 1) {
    ctx.save(); ctx.translate(-GW / 2 + .79 * GW, .22 * GW - 1.2 * GW);
    if (!opened && tp === 0) { ctx.rotate(wig[0] * Math.PI / 180); }
    const fall = E.inQuad(tp); ctx.translate(40 * fall, .7 * H / GK * fall); ctx.rotate((7 * (1 - Math.cos(2 * Math.PI * t / 3.4)) / 2 + 160 * fall) * Math.PI / 180); ctx.globalAlpha *= V ? 1 - prog(fall, 0, .4) : 1 - fall;
    ctx.save(); ctx.rotate(58 * Math.PI / 180); ctx.fillStyle = '#f1e3c2'; ctx.fillRect(-6, -1, .17 * GW, 2); ctx.restore();
    ctx.translate(.04 * GW, .13 * GW); ctx.rotate(14 * Math.PI / 180);
    const TAG2 = V ? 19.5 : 18;
    T.setFont(ctx, `700 23px ${HAND}`); const w1 = ctx.measureText('To: you').width; T.setFont(ctx, `500 ${TAG2}px ${HAND}`); const w2 = ctx.measureText('love, the elves').width;
    const cw = Math.max(w1, w2) + 36, ch = 50;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 4 * GK; ctx.shadowOffsetY = 3 * GK;
    ctx.beginPath(); ctx.moveTo(14, -ch / 2); ctx.lineTo(cw, -ch / 2); ctx.lineTo(cw, ch / 2); ctx.lineTo(14, ch / 2); ctx.lineTo(0, 0); ctx.closePath();
    const tg = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2); tg.addColorStop(0, '#f1dfb8'); tg.addColorStop(1, '#e2c693'); ctx.fillStyle = tg; ctx.fill(); ctx.restore();
    ctx.fillStyle = '#c9a874'; ctx.beginPath(); ctx.arc(11, 0, 5.5, 0, 7); ctx.fill(); ctx.fillStyle = '#3b2510'; ctx.beginPath(); ctx.arc(11, 0, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a1d12'; ctx.textBaseline = 'alphabetic';
    T.setFont(ctx, `700 23px ${HAND}`); ctx.fillText('To: you', 24, -3); T.setFont(ctx, `500 ${TAG2}px ${HAND}`); ctx.fillText('love, the elves', 24, 17);
    T.rec(ctx, 'To: you · love, the elves', 24, 17, Math.max(w1, w2), TAG2, 1);
    ctx.restore();
  }
  ctx.restore();
}
function ribbon(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#a8741d'); g.addColorStop(.3, '#f6dc8f'); g.addColorStop(.55, '#e4b649'); g.addColorStop(.7, '#fbe7a6'); g.addColorStop(1, '#b3801f');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(90,50,0,.25)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
}

/* The calendar board (styles.css .board), in world units: 1040 wide, doors in the site's exact
   24-door layout (app.js LAYOUT_24, 6 columns, CSS grid dense packing). */
const BW = 1040, GY0 = 440, GAP = 14, CELL = (960 - 5 * GAP) / 6, BH = GY0 + 960 + 44;
const LAYOUT_24 = [[1, 'big'], [17], [8, 'wide'], [12], [4, 'tall'], [22], [19], [15, 'tall'], [3], [24, 'big'], [11], [6],
  [21, 'tall'], [20], [10, 'tall'], [14], [2], [18, 'wide'], [7], [23], [9], [16], [5], [13]];
const FOILS = ['gold', 'silver', 'green', 'gold', 'copper', 'silver', 'gold', 'green', 'copper'];
const FOIL = {
  gold: {stops: ['#a8741d', '#f4d78a', '#c99a3c', '#fbe8ad', '#b3801f', '#e7c46b'], ink: '#5b3206', hi: 'rgba(255,246,214,.85)', pattern: 'rgba(110,64,0,.2)', line: 'rgba(90,50,0,.38)', flecks: ['#f4d78a', '#c99a3c', '#fbe8ad', '#b3801f']},
  silver: {stops: ['#7f8a97', '#e9eef3', '#a6b1bd', '#fbfcfd', '#8c97a4', '#d3d9e0'], ink: '#26364a', hi: 'rgba(255,255,255,.9)'},
  green: {stops: ['#0b3f2d', '#2e9a6f', '#12603f', '#5fc99c', '#0e4c35', '#2a8a63'], ink: '#fdf0c4', hi: 'rgba(0,30,15,.55)'},
  copper: {stops: ['#7d3420', '#eea482', '#ad5638', '#f8c9ae', '#8c3d27', '#d68a66'], ink: '#47160a', hi: 'rgba(255,235,220,.85)'},
};
const FOIL_POS = [0, .24, .46, .63, .84, 1];
const DOORS = (() => {
  const occ = [], at = (r, c) => occ[r] && occ[r][c], out = [];
  for (const [n, size] of LAYOUT_24) {
    const cs = size === 'big' || size === 'wide' ? 2 : 1, rs = size === 'big' || size === 'tall' ? 2 : 1;
    let placed = false;
    for (let r = 0; !placed; r++) for (let c = 0; c + cs <= 6 && !placed; c++) {
      let free = true; for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) if (at(r + i, c + j)) free = false;
      if (!free) continue;
      for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) { (occ[r + i] = occ[r + i] || [])[c + j] = n; }
      const x = 40 + c * (CELL + GAP), y = GY0 + r * (CELL + GAP), w = cs * CELL + (cs - 1) * GAP, h = rs * CELL + (rs - 1) * GAP;
      out.push({n, size, x, y, w, h, cx: x + w / 2, cy: y + h / 2, foil: size === 'big' ? 'gold' : FOILS[(n * 4 + 1) % FOILS.length]}); placed = true;
    }
  }
  return out;
})();
const DOOR = Object.fromEntries(DOORS.map(d => [d.n, d]));
// Door pops: one per day, 1 → 24, accelerating
const POPT = Object.fromEntries(DOORS.map(d => [d.n, TM.pops[0] + (TM.pops[1] - TM.pops[0]) * Math.pow((d.n - 1) / 23, .75)]));

function foilFace(g, x, y, w, h, f, r) {
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip();
  g.fillStyle = cssGrad(g, x, y, w, h, 135, FOIL[f].stops.map((c, i) => [c, FOIL_POS[i]])); g.fillRect(x, y, w, h);
  // ::before sparkle print (28 px tile, opacity .55)
  g.globalAlpha = .55; const SP = new Path2D('M7 3l.9 2.6L10.5 7l-2.6.9L7 10.5l-.9-2.6L3.5 7l2.6-.9z');
  for (let yy = y; yy < y + h; yy += 28) for (let xx = x; xx < x + w; xx += 28) { g.save(); g.translate(xx, yy); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(SP); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(21, 21, 1.3, 0, 7); g.fill(); g.restore(); }
  g.globalAlpha = 1; g.restore();
}
const DS = 2, DM = 24;   // door bitmap scale and shadow margin (world units)
function doorBitmap(d, state) {
  const c = mk((d.w + 2 * DM) * DS, (d.h + 2 * DM) * DS), g = c.getContext('2d'); g.scale(DS, DS); g.translate(DM, DM);
  const face = mk(d.w * DS, d.h * DS), f = face.getContext('2d'); f.scale(DS, DS);
  const cq = Math.min(d.w, d.h) / 100, fo = FOIL[d.foil], r = 14;
  if (state === 'open') {
    foilFace(f, 0, 0, d.w, d.h, d.foil, r);
    const p = 5.5 * cq, pr = Math.max(6, 7 * cq);
    f.save(); f.beginPath(); f.roundRect(p, p, d.w - 2 * p, d.h - 2 * p, pr); f.clip(); f.fillStyle = C.paper; f.fillRect(0, 0, d.w, d.h);
    f.fillStyle = 'rgba(120,70,20,.08)'; for (let yy = p; yy < d.h; yy += 9) for (let xx = p; xx < d.w; xx += 9) f.fillRect(xx, yy, 1.4, 1.4);
    const ig = f.createLinearGradient(0, p, 0, p + 10); ig.addColorStop(0, 'rgba(80,40,0,.22)'); ig.addColorStop(1, 'rgba(80,40,0,0)'); f.fillStyle = ig; f.fillRect(0, p, d.w, 10); f.restore();
    const ix = p + 8 * cq, iy = p + 7 * cq;
    f.font = `800 ${26 * cq}px ${DISP}`; f.fillStyle = C.redInk; f.textBaseline = 'top'; f.letterSpacing = `${-.03 * 26 * cq}px`; f.fillText(String(d.n), ix, iy);
    f.save(); f.translate(d.w - p - 8 * cq - 22 * cq, iy); f.shadowColor = 'rgba(120,70,0,.4)'; f.shadowOffsetY = 1; icon(f, 'star', 0, 0, 22 * cq, '#e2a923'); f.restore();
    // chip: "Solved"
    f.font = `800 ${11 * cq}px ${BODY}`; f.letterSpacing = '0px'; const tw = f.measureText('Solved').width, chH = 11 * cq * 1.9, chW = tw + 11 * cq * 2.6, chX = ix, chY = d.h - p - 7 * cq - chH;
    f.fillStyle = '#f2c94c'; f.beginPath(); f.roundRect(chX, chY, chW, chH, chH / 2); f.fill();
    icon(f, 'star', chX + 4 * cq, chY + (chH - 13 * cq) / 2, 13 * cq, '#4a2a05'); f.fillStyle = '#4a2a05'; f.textBaseline = 'middle'; f.fillText('Solved', chX + 19 * cq, chY + chH / 2 + .5);
  } else {
    foilFace(f, 0, 0, d.w, d.h, d.foil, r);
    f.save(); f.beginPath(); f.roundRect(0, 0, d.w, d.h, r); f.clip();
    f.fillStyle = 'rgba(255,255,255,.55)'; f.fillRect(0, 0, d.w, 1.5); f.fillStyle = 'rgba(0,0,0,.22)'; f.fillRect(0, d.h - 2, d.w, 2);
    f.strokeStyle = 'rgba(0,0,0,.14)'; f.lineWidth = 2; f.beginPath(); f.roundRect(0, 0, d.w, d.h, r); f.stroke(); f.restore();
    // embossed number, centred on its ink
    const size = (d.size === 'big' ? 42 : 44) * cq; f.font = `800 ${size}px ${DISP}`; f.letterSpacing = `${-.04 * size}px`; f.textAlign = 'center'; f.textBaseline = 'alphabetic';
    const m = f.measureText(String(d.n)), by = d.h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    f.fillStyle = fo.hi; f.fillText(String(d.n), d.w / 2, by + 1.5 * cq / 1.5); f.fillStyle = 'rgba(0,0,0,.15)'; f.fillText(String(d.n), d.w / 2, by - 1);
    f.fillStyle = fo.ink; f.fillText(String(d.n), d.w / 2, by);
    icon(f, DOOR_ICONS[d.n % 8], d.w - 7 * cq - 17 * cq, d.h - 7 * cq - 17 * cq, 17 * cq, fo.ink, .45);
    if (state === 'future') icon(f, 'lock', 8 * cq, 8 * cq, 15 * cq, fo.ink, .55);
  }
  g.save(); g.shadowColor = 'rgba(30,0,8,.45)'; g.shadowBlur = 12 * DS; g.shadowOffsetY = 5 * DS; if (state === 'future') g.filter = 'saturate(.78) brightness(.87)';
  g.drawImage(face, 0, 0, d.w, d.h); g.restore();
  return c;
}
// Bitmaps with text are built on first draw, after the fonts have loaded.
let DOORBMP = null, FOILCV = null;
function ensureCaches() {
  if (DOORBMP) return;
  DOORBMP = Object.fromEntries(DOORS.map(d => [d.n, {future: d.n === 1 ? null : doorBitmap(d, 'future'), today: d.n === 1 ? doorBitmap(d, 'today') : null, open: d.n === 1 ? doorBitmap(d, 'open') : null}]));
  FOILCV = makeFoil();
}

// Board background with garland, holly and empty door slots, drawn once at 1.5×.
const BS = 1.5, MG = 130;
let GARLAND = null;
const BOARD = (() => {
  const c = mk((BW + 2 * MG) * BS, (BH + 2 * MG) * BS), g = c.getContext('2d'); g.scale(BS, BS); g.translate(MG, MG);
  g.save(); g.shadowColor = 'rgba(0,4,16,.55)'; g.shadowBlur = 70 * BS; g.shadowOffsetY = 30 * BS; g.fillStyle = '#730b1e'; g.beginPath(); g.roundRect(0, 0, BW, BH, 28); g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(0, 0, BW, BH, 28); g.clip();
  g.save(); g.translate(BW / 2, 0); g.scale(1.2 * BW, .7 * BH); const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, '#cd1d3a'); rg.addColorStop(.45, '#a01229'); rg.addColorStop(1, '#730b1e'); g.fillStyle = rg; g.fillRect(-1, -.01, 2, 2.2); g.restore();
  // snowflake print (72 px tile)
  const t1 = new Path2D('M18 10v16M11 14l14 8M11 22l14-8'), t2 = new Path2D('M54 46v16M47 50l14 8M47 58l14-8');
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1.4; g.lineCap = 'round'; g.fillStyle = 'rgba(255,255,255,.06)';
  for (let y = 0; y < BH; y += 72) for (let x = 0; x < BW; x += 72) { g.save(); g.translate(x, y); g.stroke(t1); g.stroke(t2); g.beginPath(); g.arc(54, 18, 1.6, 0, 7); g.arc(18, 54, 1.6, 0, 7); g.fill(); g.restore(); }
  g.restore();
  g.strokeStyle = 'rgba(255,220,150,.2)'; g.lineWidth = 1; g.beginPath(); g.roundRect(-.5, -.5, BW + 1, BH + 1, 28.5); g.stroke();
  // ::before inner frame
  g.strokeStyle = 'rgba(110,8,26,.45)'; g.lineWidth = 4; g.beginPath(); g.roundRect(13, 13, BW - 26, BH - 26, 17); g.stroke();
  g.strokeStyle = 'rgba(240,200,110,.22)'; g.lineWidth = 1; g.beginPath(); g.roundRect(15.5, 15.5, BW - 31, BH - 31, 15); g.stroke();
  g.strokeStyle = 'rgba(240,200,110,.55)'; g.lineWidth = 2; g.beginPath(); g.roundRect(10, 10, BW - 20, BH - 20, 21); g.stroke();
  // empty door slots
  for (const d of DOORS) { g.fillStyle = 'rgba(70,0,14,.32)'; g.beginPath(); g.roundRect(d.x, d.y, d.w, d.h, 14); g.fill(); g.strokeStyle = 'rgba(255,220,150,.13)'; g.lineWidth = 1.5; g.stroke(); }
  // garland (app.js drawGarland, same seed), its svg sits 16 px above the board
  let s = 4242; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, top = 16, oy = -16;
  let snow = `M0 ${top + 2 + oy}`;
  for (let x = 0; x < BW;) { const w = 26 + rnd() * 46, hg = 5 + rnd() * 8, x2 = Math.min(BW, x + w); snow += ` Q${(x + x2) / 2} ${top - hg * 2 + 2 + oy} ${x2} ${top + 2 + oy}`; x = x2; }
  snow += ` L${BW} ${top + 6 + oy}`;
  for (let x = BW; x > 0;) { const w = 18 + rnd() * 40, x2 = Math.max(0, x - w), drip = rnd() < .35 ? 6 + rnd() * 9 : 1 + rnd() * 3; snow += ` Q${(x + x2) / 2} ${top + 6 + drip * 2 + oy} ${x2} ${top + 6 + oy}`; x = x2; }
  const colors = ['#ff4d5e', '#ffd166', '#5ee08f', '#6cb6ff', '#ffffff', '#ff8fd0'], swags = Math.max(2, Math.round(BW / 210)), seg = BW / swags, y0 = top + 12 + oy, sag = 17;
  let wire = `M0 ${y0}`; const bulbs = []; let k = 0;
  for (let i = 0; i < swags; i++) {
    const x0 = i * seg, x1 = x0 + seg, cx = x0 + seg / 2, cy = y0 + sag * 2; wire += ` Q${cx} ${cy} ${x1} ${y0}`;
    for (let j = 0; j < 4; j++) { const tt = (j + .5) / 4, bx = (1 - tt) * (1 - tt) * x0 + 2 * (1 - tt) * tt * cx + tt * tt * x1, by = (1 - tt) * (1 - tt) * y0 + 2 * (1 - tt) * tt * cy + tt * tt * y0;
      const ang = (tt - .5) * -26 + (rnd() - .5) * 14, delay = rnd() * 2.4, dur = 1.8 + rnd() * 1.6; bulbs.push({x: bx, y: by, ang, c: colors[k % colors.length], delay, dur, k}); k++; }
  }
  const sg = g.createLinearGradient(0, oy, 0, oy + 40); sg.addColorStop(0, '#fff'); sg.addColorStop(1, '#cfdff0'); g.fillStyle = sg; g.fill(new Path2D(snow));
  g.strokeStyle = '#1d3326'; g.lineWidth = 2.2; g.lineCap = 'round'; g.stroke(new Path2D(wire));
  GARLAND = bulbs;
  return c;
})();
const BULB = new Path2D('M0 3.6C5.6 5.6 6.6 12.6 0 20 -6.6 12.6 -5.6 5.6 0 3.6Z');
// Holly sprigs (index.html #hollySprig), drawn once
const HOLLY = (() => {
  const c = mk(130 * 3, 120 * 3), g = c.getContext('2d'); g.scale(3, 3);
  const LEAF = new Path2D('M0 22C6 14 12 10 18 6Q22 13 30 12Q31 5 36 2Q42 10 50 9Q52 3 56 0Q62 9 70 9Q73 4 78 2Q82 11 88 13Q94 12 100 22Q94 32 88 31Q82 33 78 42Q73 40 70 35Q62 35 56 44Q52 41 50 35Q42 34 36 42Q31 39 30 32Q22 31 18 38C12 34 6 30 0 22Z'), VEIN = new Path2D('M3 22Q50 19 94 22');
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 4 * 3; g.shadowOffsetY = 4 * 3;
  for (const [rot, sc] of [[-158, .78], [-18, .82], [78, .62]]) {
    g.save(); g.translate(64, 60); g.rotate(rot * Math.PI / 180); g.translate(0, -22); g.scale(sc, sc);
    const lg = g.createLinearGradient(0, 0, 100, 44); lg.addColorStop(0, '#3a9a5c'); lg.addColorStop(1, '#0d4a2a'); g.fillStyle = lg; g.fill(LEAF);
    g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(159,224,179,.45)'; g.lineWidth = 1.6; g.stroke(VEIN); g.shadowColor = 'rgba(0,0,0,.3)'; g.restore();
  }
  for (const [x, y, r] of [[60, 56, 9.5], [75, 63, 8.5], [58, 72, 8.5]]) { const bg = g.createRadialGradient(x - .15 * r * 2, y - .18 * r * 2, 0, x - .15 * r * 2, y - .18 * r * 2, r * 1.5); bg.addColorStop(0, '#ff8a8a'); bg.addColorStop(.45, '#d8142f'); bg.addColorStop(1, '#6e0614'); g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  return c;
})();

/* 4. Board drawing (world units; the caller sets the camera). */
function drawBoard(ctx, t, o) {
  ctx.drawImage(BOARD, -MG, -MG, BOARD.width / BS, BOARD.height / BS);
  // garland bulbs: switch on in turn, then twinkle (styles.css @keyframes twinkle)
  for (const b of GARLAND) {
    const on = o.lights ? prog(t, TM.lights[0] + b.k * (TM.lights[1] - TM.lights[0]) / GARLAND.length, TM.lights[0] + b.k * (TM.lights[1] - TM.lights[0]) / GARLAND.length + .12) : 1;
    const tw = .18 + .82 * (.5 - .5 * Math.cos(Math.PI * (((t + b.delay) / b.dur) % 2))), gl = on * tw;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ang * Math.PI / 180); ctx.scale(1.25, 1.25);
    if (gl > .01) M.add(ctx, () => glow(ctx, 0, 13, 17, b.c, .85 * gl, .5));
    ctx.fillStyle = '#2f4a3a'; ctx.beginPath(); ctx.roundRect(-2.8, -1, 5.6, 5.5, 1.3); ctx.fill();
    ctx.fillStyle = M.mix(b.c, '#3a2a30', .55 * (1 - on)); ctx.fill(BULB);
    ctx.save(); ctx.globalAlpha *= .5 * gl; ctx.fillStyle = '#fff'; ctx.fill(BULB); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-1.8, 9.5, 1.2, 3, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  // holly at both top corners
  ctx.drawImage(HOLLY, -22, -30, 128, 118);
  ctx.save(); ctx.translate(BW + 22, -30); ctx.scale(-1, 1); ctx.drawImage(HOLLY, 0, 0, 128, 118); ctx.restore();
  ctx.save(); ctx.globalAlpha *= o.headA ?? 1; drawHeader(ctx, t, o.head); ctx.restore();
  // doors
  for (const d of DOORS) drawDoor(ctx, t, d, o);
  // "Today" flag and glow on door 1
  if (o.today != null && o.door1 === 'today') {
    const d = DOOR[1], a = o.today;
    if (a > 0) {
      ctx.save(); ctx.globalAlpha *= a * (1 - .65 * (.5 - .5 * Math.cos(2 * Math.PI * (t - TM.today) / 2.2)));
      ctx.shadowColor = 'rgba(255,214,120,.6)'; ctx.shadowBlur = 26 * ctx.getTransform().a; ctx.strokeStyle = 'rgba(255,236,170,.95)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(d.x - 6.5, d.y - 6.5, d.w + 13, d.h + 13, 20); ctx.stroke(); ctx.restore();
      if (o.flag) {
        const FF = V ? 50 : 24;
        ctx.save(); ctx.globalAlpha *= a; T.setFont(ctx, `900 ${FF}px ${BODY}`); const tw = ctx.measureText('Today').width, fw = tw + (V ? 70 : 34), fh = V ? 80 : 38, fy = d.y - (V ? 30 : 14);
        ctx.shadowColor = 'rgba(40,0,10,.35)'; ctx.shadowBlur = 8 * ctx.getTransform().a; ctx.shadowOffsetY = 3 * ctx.getTransform().a;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(d.cx - fw / 2, fy, fw, fh, fh / 2); ctx.fill(); ctx.shadowColor = 'transparent';
        T.label(ctx, 'Today', d.cx, fy + (V ? 58 : 27), `900 ${FF}px ${BODY}`, C.redInk, 1, 'center'); ctx.restore();
      }
    }
  }
}
function drawHeader(ctx, t, mode) {
  const m = ctx.getTransform(), sy = y => m.d * y + m.f, t0 = k => mode === 'static' ? -10 : k;
  if (sy(GY0) < -20 || mode === 'none') return;   // scrolled out of the frame
  if (sy(110) > -10) T.line(ctx, [{s: 'Christmas 2026', f: `700 50px ${HAND}`, c: C.goldHi}], BW / 2, 110, t, {t0: t0(TM.year), align: 'center', st: .05});
  const tg = ctx.createLinearGradient(0, 132, 0, 335); tg.addColorStop(.1, '#fff6d0'); tg.addColorStop(.52, '#f3cf6e'); tg.addColorStop(1, '#d39a35');
  ctx.save(); ctx.shadowColor = 'rgba(60,0,12,.55)'; ctx.shadowOffsetY = 4 * m.d; ctx.shadowBlur = 0;
  const tf = `900 116px ${DISP}`;
  if (sy(218) > -10) T.line(ctx, [{s: 'Advent Quiz', f: tf, c: tg, ls: '-2.9px'}], BW / 2, 218, t, {t0: t0(TM.t1), align: 'center', st: .08, rise: 40, blur: 16});
  if (sy(322) > -10) T.line(ctx, [{s: 'Calendar', f: tf, c: tg, ls: '-2.9px'}], BW / 2, 322, t, {t0: t0(TM.t2), align: 'center', st: .08, rise: 40, blur: 16});
  ctx.restore();
  if (sy(396) > -10) T.line(ctx, [{s: 'A puzzle behind every door.', f: `700 ${V ? 50 : 30}px ${BODY}`, c: C.boardSub}], BW / 2, 396, t, {t0: t0(TM.sub), align: 'center', st: .035, rise: 16});
}
function drawDoor(ctx, t, d, o) {
  let a = 1, sc = 1, ring = 0;
  if (o.pops) { const pt = POPT[d.n], q = prog(t, pt, pt + .42); if (q <= 0) return; sc = .3 + .7 * E.outBack(q); a = prog(t, pt, pt + .1); ring = prog(t, pt, pt + .5); }
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(d.cx, d.cy);
  if (o.shake === d.n) { const sp = prog(t, ...TM.shake), v = kf(sp, [[0, [0, 0]], [.2, [-9, -2]], [.4, [7.5, 2]], [.6, [-6, 0]], [.8, [3, 0]], [1, [0, 0]]]); ctx.translate(v[0], 0); ctx.rotate(v[1] * Math.PI / 180); }
  ctx.scale(sc, sc);
  const B = DOORBMP[d.n], bw = d.w + 2 * DM, bh = d.h + 2 * DM;
  if (d.n === 1) {
    const st = o.door1;
    if (st === 'open' || st === 'swing') ctx.drawImage(B.open, -bw / 2, -bh / 2, bw, bh);
    if (st === 'today') { ctx.drawImage(B.today, -bw / 2, -bh / 2, bw, bh); shimmer(ctx, t, d); }
    if (st === 'swing') swingFoil(ctx, t, d, B.today);
  } else ctx.drawImage(B.future, -bw / 2, -bh / 2, bw, bh);
  ctx.restore();
  if (ring > 0 && ring < 1) {
    ctx.save(); ctx.globalAlpha *= (1 - ring) * .9; ctx.strokeStyle = C.goldHi; ctx.lineWidth = 2.5; const e = 4 + 14 * E.outCubic(ring);
    ctx.beginPath(); ctx.roundRect(d.x - e, d.y - e, d.w + 2 * e, d.h + 2 * e, 14 + e); ctx.stroke(); ctx.restore();
    M.add(ctx, () => glow(ctx, d.cx, d.cy, Math.max(d.w, d.h) * .8, '#ffd27a', .35 * (1 - ring), .4));
  }
}
// today's shimmer (styles.css @keyframes shimmer)
function shimmer(ctx, t, d) {
  const c = ((t % 3.2) / 3.2), p = c < .35 ? 0 : c > .75 ? 1 : E.inOutSine((c - .35) / .4); if (p <= 0 || p >= 1) return;
  ctx.save(); ctx.beginPath(); ctx.roundRect(-d.w / 2, -d.h / 2, d.w, d.h, 14); ctx.clip();
  const bx = lerp(-1.25, 1.25, p) * d.w; ctx.translate(bx, 0); ctx.rotate(15 * Math.PI / 180);
  const g = ctx.createLinearGradient(-d.w * .18, 0, d.w * .18, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(-d.w * .18, -d.h * 1.2, d.w * .36, d.h * 2.4); ctx.restore();
}
// the foil swings open on its left hinge (styles.css @keyframes swingOpen), drawn in vertical strips for perspective
function swingFoil(ctx, t, d, img) {
  const sp = prog(t, ...TM.swing); if (sp >= 1) return;
  const ang = 118 * E.inOutCubic(sp) * Math.PI / 180; if (ang >= Math.PI / 2) return;
  const op = 1 - prog(sp, .7, 1), N = 18, bw = d.w + 2 * DM, bh = d.h + 2 * DM, x0 = -d.w / 2, persp = 700;
  ctx.save(); ctx.globalAlpha *= op;
  for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, X = u => u * d.w * Math.cos(ang), Z = u => u * d.w * Math.sin(ang), k = u => persp / (persp - Z(u));
    const sx0 = x0 + X(u0) * k(u0), sx1 = x0 + X(u1) * k(u1), km = k((u0 + u1) / 2);
    ctx.save(); ctx.beginPath(); ctx.rect(sx0, -bh / 2 * km, sx1 - sx0 + .6, bh * km); ctx.clip();
    ctx.translate(sx0, 0); ctx.scale((sx1 - sx0) / (d.w / N), km);
    ctx.drawImage(img, DM * DS + u0 * d.w * DS, 0, d.w / N * DS, bh * DS, 0, -bh / 2, d.w / N, bh);
    ctx.restore();
  }
  ctx.restore();
}

/* Camera over the board: world point (fx,fy) at screen (ax,ay), scale s. */
const D1 = DOOR[1], D24 = DOOR[24];
const K0 = V ? {fx: 520, fy: 724.5, ax: 540, ay: 960, s: .98} : {fx: 520, fy: 470, ax: 960, ay: 540, s: 1};
// vertical: the whole board sits under the headline band (top at y 600)
const K1 = V ? {fx: 520, fy: 500, ax: 540, ay: 960, s: .72} : {fx: 520, fy: 952, ax: 1270, ay: 560, s: .9};
const K1b = V ? {fx: 520, fy: 500, ax: 540, ay: 960, s: .73} : {fx: 520, fy: 952, ax: 1270, ay: 562, s: .92};
// vertical: push in on door 24 with the board's title out of the frame
const K3 = V ? {fx: 520, fy: D24.cy, ax: 540, ay: 558, s: 1.15} : {fx: D24.cx, fy: D24.cy, ax: 1510, ay: 560, s: 1.1};
const K3b = V ? {fx: 520, fy: D24.cy, ax: 540, ay: 556, s: 1.17} : {fx: D24.cx, fy: D24.cy, ax: 1510, ay: 560, s: 1.14};
const camAt = cam.path([{t: 0, ...K0}, {t: TM.tilt[0], ...K0}, {t: TM.tilt[1], ...K1}, {t: TM.expand[0], ...K1}, {t: TM.close[0], ...K1b}, {t: TM.pan[0], ...K1b}, {t: TM.pan[1], ...K3}, {t: TM.flash, ...K3b}], W, H);
const CAM_END = V ? {fx: 520, fy: 484.8, ax: 540, ay: 960, s: .66} : {fx: 520, fy: BH / 2, ax: 1270, ay: 552, s: .7};
const doorScreen = (c, d) => { const p = cam.point(c, d.cx, d.cy); return {x: p.x, y: p.y, w: d.w * c.s, h: d.h * c.s}; };

/* The scratch card (styles.css .card), screen space. */
const CARD = V ? {x: 60, y: 610, w: 960, h: 790} : {x: 800, y: 150, w: 880, h: 780}, HEAD = 120, ZX = CARD.x + 34, ZY = CARD.y + HEAD + 30, ZW = CARD.w - 68;
const CC = {x: CARD.x + CARD.w / 2, y: CARD.y + CARD.h / 2};
const SHELL = (() => {
  const m = 60, c = mk(CARD.w + 2 * m, CARD.h + 2 * m), g = c.getContext('2d'); g.translate(m, m);
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = C.paper; g.beginPath(); g.roundRect(0, 0, CARD.w, CARD.h, 26); g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(0, 0, CARD.w, CARD.h, 26); g.clip();
  const hg = g.createLinearGradient(0, 0, 0, HEAD); hg.addColorStop(0, '#c81a36'); hg.addColorStop(1, '#9a1028'); g.fillStyle = hg; g.fillRect(0, 0, CARD.w, HEAD);
  const SP = new Path2D('M10 4l.8 2.4 2.4.8-2.4.8L10 10.4l-.8-2.4-2.4-.8 2.4-.8z');
  for (let y = 0; y < HEAD; y += 40) for (let x = 0; x < CARD.w; x += 40) { g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(SP); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(30, 28, 1.4, 0, 7); g.fill(); g.restore(); }
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2.5; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(0, HEAD - 1); g.lineTo(CARD.w, HEAD - 1); g.stroke(); g.setLineDash([]);
  g.restore();
  // ticket notches
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, HEAD, 15, 0, 7); g.arc(CARD.w, HEAD, 15, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
  // nav buttons (both disabled on door 1, the first and only open door)
  for (const [x, name] of [[56, 'left'], [CARD.w - 56, 'right']]) { g.globalAlpha = .25; g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(x, HEAD / 2, 30, 0, 7); g.fill(); icon(g, name, x - 16, HEAD / 2 - 16, 32, '#fff'); g.globalAlpha = 1; }
  // close button
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = C.paper; g.beginPath(); g.arc(CARD.w - 14, 8, 31, 0, 7); g.fill(); g.restore();
  g.fillStyle = C.red; g.beginPath(); g.arc(CARD.w - 14, 8, 27, 0, 7); g.fill(); icon(g, 'close', CARD.w - 14 - 14, 8 - 14, 28, '#fff');
  c.m = m; return c;
})();
// zone backdrop (paper with a dotted print)
function zoneBg(ctx, x, y, w, h) {
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, C.paper2); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(120,70,20,.09)'; for (let yy = y + 6; yy < y + h; yy += 13) for (let xx = x + 6; xx < x + w; xx += 13) ctx.fillRect(xx, yy, 1.6, 1.6);
  ctx.strokeStyle = 'rgba(120,70,20,.16)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.stroke(); ctx.restore();
}
// the gold foil (scratch.js paint()), at film size
const ZH0 = 600, FR = 52;
function makeFoil() {
  const w = ZW, h = ZH0, c = mk(w, h), g = c.getContext('2d'), f = FOIL.gold;
  g.beginPath(); g.roundRect(0, 0, w, h, 18); g.clip();
  const gr = g.createLinearGradient(0, 0, w, h); f.stops.forEach((s, i) => gr.addColorStop(i / 5, s)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const s = g.createLinearGradient(0, h, w, 0); [[0, 0], [.28, 0], [.36, .28], [.44, 0], [.62, 0], [.7, .18], [.78, 0], [1, 0]].forEach(([o, a]) => s.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = s; g.fillRect(0, 0, w, h);
  let seed = 97 + 131; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = f.pattern;
  for (let y = 20, row = 0; y < h + 44; y += 44, row++) for (let x = (row % 2 ? 22 : 0) + 14; x < w + 44; x += 44) { g.save(); g.translate(x, y); g.rotate(rnd() * Math.PI); if (rnd() < .55) { starPath(g, 6.2, 4, .3); g.fill(); } else { g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fill(); } g.restore(); }
  for (let i = 0; i < 16000; i++) { g.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.1)'; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  g.save(); g.setLineDash([10, 9]); g.lineWidth = 2.2; g.strokeStyle = f.line; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 14); g.stroke(); g.restore();
  const size = 230, cx = w / 2, ny = h / 2 - size * .18;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${size}px ${DISP}`;
  g.fillStyle = f.hi; g.fillText('1', cx + 3, ny + 4); g.fillStyle = f.ink; g.fillText('1', cx, ny);
  const ly = ny + size * .62; g.font = `800 30px ${BODY}`; const lw = g.measureText('Scratch here').width + 104;
  g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.roundRect(cx - lw / 2, ly - 29, lw, 58, 29); g.fill(); g.fillStyle = f.ink; g.fillText('Scratch here', cx, ly + 2);
  for (const dir of [-1, 1]) { g.save(); g.translate(cx + dir * (lw / 2 - 28), ly); g.fillStyle = f.ink; starPath(g, 11, 4, .25); g.fill(); g.restore(); }
  return c;
}
// the coin's scratch path (zone-local), sampled densely
const SPATH = (() => {
  const pts = [[60, 80], [748, 140], [70, 222], [752, 290], [64, 368], [748, 436], [72, 508], [740, 548]].map(([x, y]) => [x * ZW / 812, y]);
  const seg = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({a, b, l, L0: L}); L += l; }
  const samples = []; for (let s = 0; s <= L; s += 4) { const sg = seg.find(q => s <= q.L0 + q.l) || seg[seg.length - 1], u = (s - sg.L0) / sg.l; samples.push([lerp(sg.a[0], sg.b[0], u), lerp(sg.a[1], sg.b[1], u) + 9 * Math.sin(s / 37)]); }
  const rag = []; const r = rng(77); for (let i = 0; i < samples.length; i += 3) for (let k = 0; k < 3; k++) { const ang = r() * 6.283, dd = FR * (.9 + r() * .3); rag.push([i, samples[i][0] + Math.cos(ang) * dd, samples[i][1] + Math.sin(ang) * dd, 1.5 + r() * 4]); }
  return {seg, L, samples, rag};
})();
// coin progress along the path: each stroke eases in and out, its time in proportion to its length
const SCR_SEGS = (() => { const tot = TM.scratch[1] - TM.scratch[0]; let t0 = TM.scratch[0]; return SPATH.seg.map(s => { const d = tot * s.l / SPATH.L, o = [t0, t0 + d]; t0 += d; return o; }); })();
function coinS(t) {
  if (t <= TM.scratch[0]) return 0; if (t >= TM.scratch[1]) return SPATH.L;
  const i = SCR_SEGS.findIndex(([a, b]) => t <= b), [a, b] = SCR_SEGS[i], sg = SPATH.seg[i]; return sg.L0 + sg.l * E.inOutSine(prog(t, a, b));
}
const sampleAt = s => SPATH.samples[Math.min(SPATH.samples.length - 1, Math.round(s / 4))];
const SCR = mk(ZW, ZH0), SCX = SCR.getContext('2d');
const COIN_STAR = new Path2D('M17 10.5l1.9 4 4.3.5-3.2 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.2-3 4.3-.5z');
function coin(ctx, x, y, a, rot) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(2.1, 2.1); ctx.translate(-17, -17);
  ctx.shadowColor = 'rgba(40,20,0,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.arc(17, 17, 14, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#a8741d'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = '#fbe8ad'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(17, 17, 10, 0, 7); ctx.stroke();
  ctx.fillStyle = '#a8741d'; ctx.fill(COIN_STAR); ctx.restore();
}
function coinPos(t) {
  const P0 = SPATH.samples[0], Pend = SPATH.samples[SPATH.samples.length - 1];
  if (t < TM.scratch[0]) { const q = E.outCubic(prog(t, TM.coin[0] - .25, TM.scratch[0])); return {x: lerp(ZW + 60, P0[0], q), y: lerp(ZH0 + 90, P0[1], q), a: prog(t, TM.coin[0] - .25, TM.coin[0] + .05)}; }
  if (t <= TM.scratch[1]) { const p = sampleAt(coinS(t)); return {x: p[0], y: p[1], a: 1}; }
  const q = E.inCubic(prog(t, TM.scratch[1], TM.scratch[1] + .4)); return {x: lerp(Pend[0], ZW + 120, q), y: lerp(Pend[1], ZH0 + 160, q), a: 1 - q};
}
// foil flecks thrown off the coin
const FLECKS = (() => { const out = []; for (let te = TM.scratch[0]; te < TM.scratch[1]; te += .022) { const p = sampleAt(coinS(te)), i = out.length; out.push({te, x: p[0], y: p[1], vx: (hash(i, 1) - .5) * 3.2 * 80, vy: -(.5 + 2 * hash(i, 2)) * 80, s: (1.4 + 1.8 * hash(i, 3)) * 1.8, rot: hash(i, 4) * 6, vr: (hash(i, 5) - .5) * 18, life: .7 + .45 * hash(i, 6), c: FOIL.gold.flecks[i % 4]}); } return out; })();

/* Card layout over time (screen space, card at scale 1). */
function layout(t) {
  const r = E.inOutCubic(prog(t, ...TM.relayout)), zh = lerp(ZH0, 280, r);
  const noteY = ZY + zh + 34, noteH = 112, panelY = noteY + noteH + 26, panelH = 140;
  return {zh, r, noteY, noteH, panelY, panelH};
}
const GOT = (() => { const L = layout(TM.relayout[1] + 1), by = L.panelY + L.panelH / 2; return {x: ZX + ZW - 30 - 232 - 16 - 176, y: by - 32, w: 176, h: 64, cx: ZX + ZW - 30 - 232 - 16 - 88, cy: by}; })();
const PILL = V ? {x: 880, y: 236, w: 150, h: 66} : {x: 1706, y: 34, w: 150, h: 66};
const CDATE = V ? 34 : 28, CBTN = V ? 32 : 26;   // card text sizes

function drawCardContents(ctx, t) {
  const L = layout(t), zh = L.zh;
  // header text
  const ha = ctx.__textA ?? 1;
  if (ha > 0) {
    T.label(ctx, 'Door 1', CC.x, CARD.y + 72, `800 62px ${DISP}`, C.goldHi, ha, 'center', '-1.2px');
    T.label(ctx, 'Tuesday 1 December', CC.x, CARD.y + 106, `700 ${CDATE}px ${BODY}`, C.cardDate, ha, 'center');
  }
  // zone and the hidden "?"
  zoneBg(ctx, ZX, ZY, ZW, zh);
  const qa = prog(t, TM.clear, TM.clear + .35), qs = zh * .62;
  ctx.save(); ctx.beginPath(); ctx.roundRect(ZX, ZY, ZW, zh, 18); ctx.clip();
  if (t < TM.clear) { ctx.font = `italic 900 ${qs}px ${DISP}`; ctx.fillStyle = C.redInk; ctx.textAlign = 'center'; ctx.fillText('?', CC.x, ZY + zh / 2 + qs * .36); }
  else T.label(ctx, '?', CC.x, ZY + zh / 2 + qs * .36, `italic 900 ${qs}px ${DISP}`, C.redInk, ha, 'center');
  if (qa > 0 && qa < 1) sparkle(ctx, t, TM.clear, CC.x, ZY + zh / 2, 20, 7, 41);
  ctx.restore();
  // the foil, scratched by the coin, then cleared
  if (t < TM.clear + .75) {
    const s = coinS(t), n = Math.round(s / 4);
    SCX.globalCompositeOperation = 'source-over'; SCX.clearRect(0, 0, ZW, ZH0); SCX.drawImage(FOILCV, 0, 0);
    if (s > 0) {
      SCX.globalCompositeOperation = 'destination-out'; SCX.lineCap = 'round'; SCX.lineJoin = 'round'; SCX.lineWidth = FR * 2; SCX.beginPath();
      for (let i = 0; i <= n && i < SPATH.samples.length; i++) { const p = SPATH.samples[i]; i ? SCX.lineTo(p[0], p[1]) : SCX.moveTo(p[0], p[1]); }
      SCX.stroke(); for (const [i, x, y, r] of SPATH.rag) { if (i > n) break; SCX.beginPath(); SCX.arc(x, y, r, 0, 7); SCX.fill(); }
    }
    const cp = prog(t, TM.clear, TM.clear + .7);
    ctx.save(); ctx.globalAlpha *= 1 - cp; ctx.translate(CC.x, ZY + ZH0 / 2); ctx.scale(1 + .04 * cp, 1 + .04 * cp); ctx.drawImage(SCR, -ZW / 2, -ZH0 / 2); ctx.restore();
  }
  // flecks and the coin
  for (const f of FLECKS) { const u = t - f.te; if (u < 0 || u > f.life) continue; ctx.save(); ctx.globalAlpha *= Math.min(1, (f.life - u) / .4); ctx.translate(ZX + f.x + f.vx * u, ZY + f.y + f.vy * u + 450 * u * u); ctx.rotate(f.rot + f.vr * u); ctx.fillStyle = f.c; ctx.beginPath(); ctx.moveTo(-f.s, -f.s * .4); ctx.lineTo(f.s * .7, -f.s * .8); ctx.lineTo(f.s, f.s * .5); ctx.lineTo(-f.s * .4, f.s * .7); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if (t > TM.coin[0] - .25 && t < TM.scratch[1] + .45) { const c = coinPos(t); coin(ctx, ZX + c.x + 22, ZY + c.y + 18, c.a, -.35 + .15 * Math.sin(t * 9)); }
  // after the reveal: your guess, the wait for tomorrow, then "Did you get it?"
  if (L.r > 0) {
    const na = E.outCubic(prog(t, TM.relayout[0] + .2, TM.relayout[1] + .1));
    ctx.save(); ctx.globalAlpha *= na; ctx.translate(0, 18 * (1 - na));
    // the lined note
    ctx.save(); ctx.beginPath(); ctx.roundRect(ZX, L.noteY, ZW, L.noteH, 16); ctx.fillStyle = '#fffdf7'; ctx.fill(); ctx.clip();
    ctx.fillStyle = 'rgba(29,58,138,.16)'; for (let y = L.noteY + 50; y < L.noteY + L.noteH; y += 50) ctx.fillRect(ZX, y, ZW, 1.6);
    ctx.restore(); ctx.strokeStyle = 'rgba(120,70,20,.25)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(ZX, L.noteY, ZW, L.noteH, 16); ctx.stroke();
    // handwriting
    const wp = prog(t, ...TM.write), hx = ZX + 26, hy = L.noteY + 42, hf = `600 52px ${HAND}`;
    if (wp > 0) {
      T.setFont(ctx, hf); const tw = ctx.measureText('I know this one!').width;
      if (wp < 1) { ctx.save(); ctx.beginPath(); ctx.rect(hx - 10, L.noteY, (tw + 20) * wp, L.noteH); ctx.clip(); ctx.fillStyle = C.pen; ctx.textBaseline = 'alphabetic'; ctx.fillText('I know this one!', hx, hy); ctx.restore();
        pen(ctx, hx + tw * wp, hy - 10 + 6 * Math.sin(wp * 40)); }
      else T.label(ctx, 'I know this one!', hx, hy, hf, C.pen, ha);
    }
    ctx.restore();
    // panel A: locked until tomorrow
    const pa = E.outBack(prog(t, TM.lockIn, TM.lockIn + .45)), pOut = prog(t, TM.ask - .22, TM.ask);
    if (pa > 0 && pOut < 1) {
      ctx.save(); ctx.globalAlpha *= clamp(prog(t, TM.lockIn, TM.lockIn + .15)) * (1 - pOut); ctx.translate(0, 16 * (1 - pa) - 10 * pOut);
      ctx.fillStyle = '#f0e2c2'; ctx.beginPath(); ctx.roundRect(ZX, L.panelY, ZW, L.panelH, 20); ctx.fill();
      const ux = prog(t, TM.unlock, TM.unlock + .3), icx = ZX + 40 + 42, icy = L.panelY + L.panelH / 2;
      ctx.fillStyle = M.mix('#fff6df', '#1f7a52', ux); ctx.beginPath(); ctx.arc(icx, icy, 42, 0, 7); ctx.fill();
      lockIcon(ctx, icx - 25, icy - 26, 50, M.mix('#a8741d', '#ffffff', ux), E.outBack(ux));
      // tonight → tomorrow: the moon sets, the sun rises, the date turns over
      const fp = prog(t, TM.flip, TM.flip + .5), sx = ZX + 190, sy = icy;
      ctx.save(); ctx.beginPath(); ctx.rect(sx - 40, L.panelY + 8, 80, L.panelH - 16); ctx.clip();
      moon(ctx, sx, sy + 70 * E.inCubic(fp), 26); sun(ctx, sx, sy + 100 * (1 - E.outCubic(prog(fp, .25, 1))), 15, t); ctx.restore();
      const fq = prog(M.frameT(t), TM.flip, TM.flip + .5), flipS = Math.abs(Math.cos(Math.PI * fp));
      ctx.save(); ctx.translate(sx + 60, sy + 16); ctx.scale(1, Math.max(.02, flipS));
      T.label(ctx, fq < .5 ? 'Tue 1 Dec' : 'Wed 2 Dec', 0, 0, `800 46px ${DISP}`, C.ink, ha, 'left', '-.5px', 'number'); ctx.restore();
      ctx.restore();
      if (ux > 0) sparkle(ctx, t, TM.unlock, icx, icy, 12, 5, 61);
    }
    // panel B: did you get it?
    const pb = E.outCubic(prog(t, TM.ask, TM.ask + .4));
    if (pb > 0) {
      ctx.save(); ctx.globalAlpha *= pb; ctx.translate(0, 16 * (1 - pb));
      ctx.save(); ctx.shadowColor = 'rgba(120,70,20,.14)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(ZX, L.panelY, ZW, L.panelH, 20); ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(120,70,20,.14)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(ZX, L.panelY, ZW, L.panelH, 20); ctx.stroke();
      const by = L.panelY + L.panelH / 2;
      T.label(ctx, 'Did you get it?', ZX + 34, by + 13, `700 38px ${DISP}`, C.ink, ha);
      // "Not this time"
      const nx = ZX + ZW - 30 - 232;
      ctx.fillStyle = '#faf7f1'; ctx.strokeStyle = '#d6cfc3'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(nx, by - 32, 232, 64, 32); ctx.fill(); ctx.stroke();
      T.label(ctx, 'Not this time', nx + 116, by + (V ? 12 : 10), `900 ${CBTN}px ${BODY}`, '#5b5650', ha, 'center');
      // "Got it": pressed, then on
      const pr = prog(t, TM.press - .08, TM.press + .25), on = t >= TM.press, sq = 1 - .06 * bell(t, TM.press - .08, TM.press + .14);
      ctx.save(); ctx.translate(GOT.cx, GOT.cy); ctx.scale(sq, sq);
      ctx.fillStyle = on ? (() => { const g = ctx.createLinearGradient(-88, -32, 88, 32); g.addColorStop(0, '#e9b93b'); g.addColorStop(1, '#fbe08a'); return g; })() : '#fff8e3';
      ctx.strokeStyle = on ? '#b8861c' : '#d8b55a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-88, -32, 176, 64, 32); ctx.fill(); ctx.stroke();
      icon(ctx, 'star', -58, -15, 30, on ? '#7a4a00' : '#d9a21b');
      T.label(ctx, 'Got it', 18, V ? 12 : 10, `900 ${CBTN}px ${BODY}`, '#5b3206', ha, 'center');
      ctx.restore();
      if (pr > 0) sparkle(ctx, t, TM.press, GOT.cx - 43, GOT.cy, 16, 6, 83);
      ctx.restore();
    }
  }
}
function pen(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.62);
  ctx.fillStyle = '#c9a874'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, -22); ctx.lineTo(-7, -22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.pen; ctx.beginPath(); ctx.arc(0, -1, 2, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d2f66'; ctx.beginPath(); ctx.roundRect(-8, -112, 16, 92, 6); ctx.fill();
  ctx.fillStyle = C.gold; ctx.fillRect(-8, -32, 16, 6); ctx.restore();
}
function moon(ctx, x, y, r) { ctx.save(); ctx.fillStyle = '#5c4a8a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#f0e2c2'; ctx.beginPath(); ctx.arc(x + r * .45, y - r * .3, r * .88, 0, 7); ctx.fill(); ctx.restore(); }
function sun(ctx, x, y, r, t) { ctx.save(); ctx.translate(x, y); ctx.rotate(t * .8); ctx.strokeStyle = '#e39b1b'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let k = 0; k < 8; k++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(r + 5, 0); ctx.lineTo(r + 12, 0); ctx.stroke(); } ctx.fillStyle = '#f2b32a'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore(); }

/* Headlines (left column). */
// 16:9: left column at x 140, 118 px. 9:16: centred in the top band (baselines 420 and 526), 96 px.
const HPX = V ? 96 : 118, HGAP = V ? 106 : 128, HX = V ? W / 2 : 140, HAL = V ? 'center' : 'left';
const HL = (s, it) => ({s, f: `${it ? 'italic ' : ''}800 ${HPX}px ${DISP}`, c: it ? C.goldHi : C.snow, ls: '-1.5px', ...(it ? {glow: [C.gold, .35, 26]} : {})});
function headline(ctx, t, l1, l2, t1, t2, out, y = 470, l3 = null) {
  if (V) y = 420;
  T.line(ctx, [HL(l1, false)], HX, y, t, {t0: t1, st: .07, rise: 40, blur: 16, out: [out, .3], align: HAL});
  T.line(ctx, [HL(l2, true)], HX, y + HGAP, t, {t0: t2, st: .07, rise: 40, blur: 16, out: [out + .05, .3], align: HAL});
  if (l3) T.line(ctx, [HL(l3, true)], HX, y + 2 * HGAP, t, {t0: t2 + .12, st: .07, rise: 40, blur: 16, out: [out + .1, .3], align: HAL});
}
// 9:16 "No peeking!": the site's own toast, low in the frame (app.js lockedDoor, styles.css .toast)
function toast(ctx, t) {
  const p = prog(t, TM.peek, TM.peek + .35), out = prog(t, TM.peekOut, TM.peekOut + .25); if (p <= 0 || out >= 1) return;
  ctx.save(); ctx.globalAlpha *= prog(p, 0, .5) * (1 - out); ctx.translate(0, 36 * (1 - E.outBack(p)) + 12 * out);
  T.setFont(ctx, `900 62px ${BODY}`); const tw = ctx.measureText('No peeking!').width, w = tw + 110, h = 118, x = W / 2 - w / 2, y = 1335;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.fillStyle = '#fdf6e6'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.fill(); ctx.restore();
  T.label(ctx, 'No peeking!', W / 2, y + 81, `900 62px ${BODY}`, C.ink, 1, 'center');
  ctx.restore();
}

/* 5. Scenes. */
// Background: night, hills, snow (the end card draws its own)
film.scene(0, TM.flash, (ctx, t) => { ensureCaches(); ctx.drawImage(BG, 0, 0); drawSnow(ctx, t); });

// S1–S2: the present, then the board rises out of it
film.scene(0, TM.tilt[1], (ctx, t) => {
  // board (from the emergence on)
  if (t >= TM.emerge[0]) {
    const ep = prog(t, ...TM.emerge), e = E.outCubic(ep), c = camAt(t), A = cam.point(c, BW / 2, BH / 2);
    ctx.save(); ctx.globalAlpha *= prog(ep, 0, .12);
    const sx = lerp(GX, A.x, e), sy = lerp(GY - 170 / 330 * GS, A.y, e), sc = lerp(.16, 1, e);
    ctx.translate(sx, sy); ctx.scale(sc, sc); ctx.translate(-A.x, -A.y);
    cam.apply(ctx, c); drawBoard(ctx, t, {head: 'reveal', lights: true, pops: true, door1: 'today'}); ctx.restore();
  }
  // the gift (in front, like the site's intro layer)
  drawGift(ctx, t);
  if (t < TM.s1Out + .4) {
    T.line(ctx, [{s: 'Special delivery!', f: `italic 800 104px ${DISP}`, c: C.goldHi, ls: '-2px', glow: [C.gold, .25, 24]}], W / 2, V ? 430 : 190, t, {t0: .4, st: .07, align: 'center', rise: 36, blur: 14, out: [TM.s1Out, .3]});
    T.line(ctx, [{s: 'From the North Pole.', f: `600 ${V ? 42 : 36}px ${BODY}`, c: C.introSub}], W / 2, V ? 508 : 252, t, {t0: .66, st: .04, align: 'center', rise: 18, out: [TM.s1Out + .03, .28]});
  }
  sparkle(ctx, t, TM.untie, GX, GY - .95 * GS, 16, 6, 11);
  sparkle(ctx, t, TM.burst, GX, GY - .7 * GS, 26, 9, 13);
  drawBurst(ctx, BURST_LID, t, TM.burst, GX, GY - .7 * GS);
});

// S3–S6: the board under the camera, the card over it
film.scene(TM.tilt[1], TM.flash, (ctx, t) => {
  const c = camAt(t);
  const door1 = t < TM.close[1] ? 'today' : 'swing';
  ctx.save(); cam.apply(ctx, c);
  const headV = (1 - prog(t, TM.expand[0], TM.expand[0] + .28) + prog(t, TM.close[1] - .02, TM.close[1] + .15)) * (1 - prog(t, TM.pan[0], TM.pan[0] + .3));
  drawBoard(ctx, t, {head: 'reveal', headA: V ? clamp(headV) : 1, pops: true, door1, today: prog(t, TM.today, TM.today + .4) * (1 - prog(t, TM.expand[0], TM.expand[0] + .2)), flag: true, shake: 24});
  ctx.restore();
  if (door1 === 'swing') { const p = cam.point(c, D1.cx, D1.cy); sparkle(ctx, t, TM.swing[0] + .1, p.x, p.y, 14, 5, 71); }
  // left text
  if (t < TM.s3Out + .45) {
    headline(ctx, t, '24 doors,', 'one a day.', TM.s3a, TM.s3b, TM.s3Out, 430);
    const tq = M.frameT(t); let n = 0; for (const d of DOORS) if (tq >= POPT[d.n]) n = Math.max(n, d.n);
    const ca = prog(t, TM.pops[0] - .05, TM.pops[0] + .15) * (1 - prog(t, TM.s3Out + .05, TM.s3Out + .3));
    if (n > 0 && ca > 0) { ctx.save(); ctx.globalAlpha *= ca; if (V) T.tabular(ctx, `${n} December`, W / 2, 292, `800 48px ${BODY}`, C.boardSub, 29, 'center'); else T.tabular(ctx, `${n} December`, 144, 700, `800 50px ${BODY}`, C.boardSub, 30); ctx.restore(); }
  }
  // the card: grows out of door 1, later shrinks back into it (app.js animateIn / closeCard)
  if (t >= TM.expand[0] && t < TM.close[1]) {
    const bd = Math.min(prog(t, TM.expand[0], TM.expand[0] + .28), 1 - prog(t, TM.close[0], TM.close[0] + .3));
    ctx.fillStyle = `rgba(3,10,22,${.76 * bd})`; ctx.fillRect(0, 0, W, H);
    const ds = doorScreen(c, D1), s0 = Math.max(.15, ds.w / CARD.w);
    let s = 1, cx = CC.x, cy = CC.y, a = 1;
    if (t < TM.expand[1]) { const q = prog(t, ...TM.expand), e = E.outCubic(q) + .04 * Math.sin(Math.PI * E.outCubic(q)); s = lerp(s0, 1, e); cx = lerp(ds.x, CC.x, e); cy = lerp(ds.y, CC.y, e); a = lerp(.3, 1, prog(q, 0, .5)); }
    if (t > TM.close[0]) { const q = E.inCubic(prog(t, ...TM.close)); s = lerp(1, s0, q); cx = lerp(CC.x, ds.x, q); cy = lerp(CC.y, ds.y, q); a = 1 - q; }
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-CC.x, -CC.y);
    ctx.drawImage(SHELL, CARD.x - SHELL.m, CARD.y - SHELL.m);
    ctx.__textA = V ? prog(s, .94, 1) : prog(s, .72, .95); drawCardContents(ctx, t); ctx.__textA = null;
    ctx.restore();
  }
  // headlines over the dimmed board
  if (t > TM.s4a - .1 && t < TM.s4Out + .45) headline(ctx, t, 'Scratch', 'the foil.', TM.s4a, TM.s4b, TM.s4Out);
  if (t > TM.s5a - .1 && t < TM.s5Out + .45) { if (V) headline(ctx, t, 'Guess today,', 'answer tomorrow.', TM.s5a, TM.s5b, TM.s5Out); else headline(ctx, t, 'Guess today,', 'answer', TM.s5a, TM.s5b, TM.s5Out, 400, 'tomorrow.'); }
  if (t > TM.peek - .1) { if (V) toast(ctx, t); else headline(ctx, t, 'No', 'peeking!', TM.peek, TM.peek + .12, TM.peekOut); }
  // confetti and the star that flies to the score
  drawBurst(ctx, BURST_REVEAL, t, TM.clear, CC.x, ZY + 280);
  drawBurst(ctx, BURST_GOT, t, TM.press, GOT.cx, GOT.cy - 20);
  scorePill(ctx, t);
  const sp = prog(t, ...TM.star);
  if (sp > 0 && sp < 1) {
    const e = E.inOutCubic(sp), x0 = GOT.cx - 43, y0 = GOT.cy, x1 = PILL.x + 38, y1 = PILL.y + PILL.h / 2, cx = lerp(x0, x1, .35), cy = Math.min(y0, y1) - 160;
    const pt = u => ({x: (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, y: (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1});
    M.add(ctx, () => { for (let k = 1; k <= 6; k++) { const q = pt(Math.max(0, e - k * .04)); glow(ctx, q.x, q.y, 34 - k * 3, '#ffd166', .3 * (1 - k / 7)); } });
    const p = pt(e), sz = lerp(46, 30, e); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(sp * 6.28); M.add(ctx, () => glow(ctx, 0, 0, 60, '#ffd166', .55)); icon(ctx, 'star', -sz / 2, -sz / 2, sz, '#f2c94c'); ctx.restore();
  }
});
function scorePill(ctx, t) {
  const a = prog(t, TM.expand[0], TM.expand[0] + .3) * (1 - prog(t, TM.close[0] + .1, TM.close[1] + .1)); if (a <= 0) return;
  const b = 1 + .25 * Math.sin(Math.PI * prog(t, TM.bump, TM.bump + .35)) * (t > TM.bump ? 1 : 0);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(PILL.x + PILL.w / 2, PILL.y + PILL.h / 2); ctx.scale(b, b); ctx.translate(-PILL.w / 2, -PILL.h / 2);
  ctx.fillStyle = 'rgba(6,18,38,.72)'; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(0, 0, PILL.w, PILL.h, PILL.h / 2); ctx.fill(); ctx.stroke();
  icon(ctx, 'star', 22, PILL.h / 2 - 16, 32, C.score);
  T.tabular(ctx, M.frameT(t) >= TM.bump ? '1' : '0', 92, PILL.h / 2 + 13, `800 36px ${BODY}`, C.score, 24, 'center');
  ctx.restore();
  if (t > TM.bump) sparkle(ctx, t, TM.bump, PILL.x + 38, PILL.y + PILL.h / 2, 12, 5, 91);
}

// S7: the end card: the calendar ready for 1 December
film.scene(TM.flash - .12, DUR, (ctx, t) => {
  ensureCaches(); ctx.globalAlpha = E.inOutCubic(prog(t, TM.flash - .12, TM.flash));
  ctx.drawImage(BG, 0, 0); drawSnow(ctx, t);
  const push = 1 + .02 * E.outCubic(prog(t, TM.fin, DUR)); ctx.translate(W / 2, H / 2); ctx.scale(push, push); ctx.translate(-W / 2, -H / 2);
  ctx.save(); cam.apply(ctx, CAM_END); drawBoard(ctx, t, {head: 'static', door1: 'today', today: 1, flag: true}); ctx.restore();
  const ey = V ? 370 : 452;
  T.line(ctx, [HL('Door 1 opens', false)], HX, ey, t, {t0: TM.end1, st: .07, rise: 40, blur: 16, align: HAL});
  T.line(ctx, [{...HL('1 ', true), f: `800 ${HPX}px ${DISP}`}, HL('December.', true)], HX, ey + HGAP, t, {t0: TM.end2, st: .07, rise: 40, blur: 16, align: HAL});
  const uq = E.outCubic(prog(t, TM.url, TM.url + .4));
  if (uq > 0) {
    ctx.save(); ctx.globalAlpha *= uq; ctx.translate(0, 14 * (1 - uq));
    const LP = V ? 36 : 34; T.setFont(ctx, `800 ${LP}px ${BODY}`); const tw = ctx.measureText('semui01.github.io/advent-calendar').width, pw = tw + 100, px = V ? W / 2 - pw / 2 : 140, py = V ? 518 : 654;
    ctx.fillStyle = 'rgba(6,18,38,.55)'; ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(px, py, pw, 74, 37); ctx.fill(); ctx.stroke();
    icon(ctx, 'gift', px + 26, py + 18, 38, C.goldHi);
    T.label(ctx, 'semui01.github.io/advent-calendar', px + 78, py + 49, `800 ${LP}px ${BODY}`, C.snow);
    ctx.restore();
  }
});

/* 6. Overlays: the bloom into the end card. */
film.overlay((ctx, t) => {
  const p = cam.point(camAt(TM.flash), D24.cx, D24.cy);
  flash(ctx, t, TM.flash, p.x, p.y, {color: '#f2d36b', r: V ? 620 : 760});
});

/* 7. Cues for the score. */
const popList = DOORS.slice().sort((a, b) => a.n - b.n);
film.cues = {
  land: TM.land, wiggle: TM.wiggle, untie: TM.untie, lid: TM.lid, burst: TM.burst, emerge: TM.emerge,
  lights: GARLAND.map(b => TM.lights[0] + b.k * (TM.lights[1] - TM.lights[0]) / GARLAND.length),
  title: TM.t1, tilt: TM.tilt,
  pops: popList.map(d => POPT[d.n]), popDays: popList.map(d => d.n), popX: popList.map(d => cam.point(K1, d.cx, d.cy).x / W),
  today: TM.today, expand: TM.expand, coin: TM.coin[0], strokes: SCR_SEGS, clear: TM.clear,
  write: TM.write, lockIn: TM.lockIn, flip: TM.flip, unlock: TM.unlock, ask: TM.ask, press: TM.press, star: TM.star, bump: TM.bump,
  close: TM.close, swing: TM.swing, pan: TM.pan, shake: TM.shake[0], flash: TM.flash, fin: TM.fin, end: [TM.end1, TM.end2], url: TM.url,
  transitions: [[TM.untie, TM.lid + .6], [TM.emerge[0], TM.emerge[1]], [TM.tilt[0], TM.tilt[1]], [TM.expand[0], TM.expand[1]], [TM.clear - .1, TM.clear + .7], [TM.relayout[0], TM.relayout[1]], [TM.close[0], TM.swing[1]], [TM.flash - .2, TM.flash + .4]],
  sync: ['pops'],
};

film.start([`800 40px ${DISP}`, `italic 800 40px ${DISP}`, `900 40px ${DISP}`, `700 40px ${DISP}`, `italic 900 40px ${DISP}`, `600 20px ${BODY}`, `700 20px ${BODY}`, `800 20px ${BODY}`, `900 20px ${BODY}`, `700 30px ${HAND}`, `600 30px ${HAND}`, `500 30px ${HAND}`]);
})();
