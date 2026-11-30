/* Advent Quiz Calendar · effects: falling snow, confetti & sparkles, sounds */
(function () {
  'use strict';

  const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  /* ------------------------------------------------------------------ Snow */
  function Snow(canvas) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, flakes = [], last = 0, wind = 0, windTarget = 0;

    function make(anyY) {
      const z = Math.random(); // 0 = far, 1 = near
      return {
        x: Math.random() * W,
        y: anyY ? Math.random() * H : -8,
        r: 0.7 + z * z * 2.8,
        vy: 0.28 + z * 0.95,
        sway: rand(0.4, 1.3),
        ph: Math.random() * TAU,
        a: 0.35 + z * 0.55,
      };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(200, Math.max(45, (W * H) / 8000)));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = n;
      if (reduceMotion) draw(0, 0);
    }

    function draw(t, dt) {
      ctx.clearRect(0, 0, W, H);
      if (!reduceMotion) {
        if (Math.random() < 0.004) windTarget = rand(-0.35, 0.35);
        wind += (windTarget - wind) * 0.01;
      }
      for (const f of flakes) {
        if (!reduceMotion) {
          f.y += f.vy * dt;
          f.x += (Math.sin(t * 0.0009 * f.sway + f.ph) * 0.35 * f.sway + wind * f.r * 0.5) * dt;
          if (f.y > H + 6) Object.assign(f, make(false));
          if (f.x > W + 6) f.x = -6; else if (f.x < -6) f.x = W + 6;
        }
        ctx.globalAlpha = f.a;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill();
        if (f.r > 2.2) {
          ctx.globalAlpha = f.a * 0.18;
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 2.2, 0, TAU); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(t) {
      const dt = last ? Math.min(3, (t - last) / 16.67) : 1;
      last = t;
      draw(t, dt);
      requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener('resize', resize);
    if (!reduceMotion) requestAnimationFrame(loop);
  }

  /* -------------------------------------------- Confetti, sparkles, flecks */
  const FX = (function () {
    let canvas, ctx, W = 0, H = 0, parts = [], raf = 0, last = 0;
    const CONFETTI = ['#e23a4f', '#f6c453', '#fbe7a6', '#2fa36b', '#ffffff', '#9cc3ef', '#c8102e'];

    function init(c) {
      canvas = c; if (!canvas || !canvas.getContext) return;
      ctx = canvas.getContext('2d');
      resize(); window.addEventListener('resize', resize);
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function add(p) {
      if (!ctx) return;
      parts.push(p);
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    }

    function star(c, r, points, inner) {
      c.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const rr = i % 2 ? r * inner : r;
        const a = (i / (points * 2)) * TAU - Math.PI / 2;
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath(); c.fill();
    }

    function tick(t) {
      const dt = last ? Math.min(2.5, (t - last) / 16.67) : 1;
      last = t;
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= dt;
        if (p.life <= 0 || p.y > H + 80) { parts.splice(i, 1); continue; }
        const fade = Math.min(1, p.life / 30);
        ctx.save();
        if (p.type === 'confetti') {
          p.vy += 0.2 * dt; p.vx *= Math.pow(0.985, dt); p.vy *= Math.pow(0.988, dt);
          p.tilt += p.vt * dt; p.rot += p.vr * dt;
          p.x += (p.vx + Math.sin(p.tilt) * 0.7) * dt; p.y += p.vy * dt;
          ctx.globalAlpha = fade;
          ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.tilt));
          ctx.fillStyle = p.color;
          if (p.shape === 'star') star(ctx, p.w * 0.7, 5, 0.45);
          else if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, p.h * 0.6, 0, TAU); ctx.fill(); }
          else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else if (p.type === 'spark') {
          p.vx *= Math.pow(0.93, dt); p.vy = p.vy * Math.pow(0.93, dt) + 0.03 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.rot += 0.04 * dt;
          const k = p.life / p.max;
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(1, k * 1.6);
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          star(ctx, p.size * (0.4 + k * 0.6), 4, 0.22);
        } else if (p.type === 'fleck') {
          p.vy += 0.25 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          ctx.globalAlpha = fade;
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(-p.s, -p.s * 0.4); ctx.lineTo(p.s * 0.7, -p.s * 0.8);
          ctx.lineTo(p.s, p.s * 0.5); ctx.lineTo(-p.s * 0.4, p.s * 0.7);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      if (parts.length) raf = requestAnimationFrame(tick);
      else { raf = 0; ctx.clearRect(0, 0, W, H); }
    }

    function confetti(x, y, o) {
      o = o || {};
      if (reduceMotion) return sparkle(x, y, 10);
      const n = o.count || 110, power = o.power || 9;
      const angle = o.angle == null ? -Math.PI / 2 : o.angle;
      const spread = o.spread == null ? Math.PI * 0.85 : o.spread;
      for (let i = 0; i < n; i++) {
        const a = angle + (Math.random() - 0.5) * spread;
        const v = power * rand(0.45, 1.2);
        const r = Math.random();
        add({
          type: 'confetti', x: x + rand(-10, 10), y: y + rand(-6, 6),
          vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          w: rand(6, 11), h: rand(4, 8), rot: Math.random() * TAU, vr: rand(-0.15, 0.15),
          tilt: Math.random() * TAU, vt: rand(0.06, 0.2),
          color: pick(o.colors || CONFETTI), shape: r < 0.16 ? 'star' : r < 0.36 ? 'circle' : 'rect',
          life: rand(150, 230),
        });
      }
    }

    function sparkle(x, y, n, spread, colors) {
      n = n || 16; spread = spread || 5;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = rand(0.6, 1) * spread;
        const max = rand(35, 70);
        add({
          type: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          size: rand(4, 9), rot: Math.random() * TAU, color: pick(colors || ['#fff6d5', '#ffe08a', '#ffffff']),
          life: max, max,
        });
      }
    }

    function fleck(x, y, colors) {
      add({
        type: 'fleck', x, y, vx: rand(-1.6, 1.6), vy: rand(-2.5, -0.5), s: rand(1.4, 3.2),
        rot: Math.random() * TAU, vr: rand(-0.3, 0.3), color: pick(colors || ['#f4d78a']), life: rand(40, 70),
      });
    }

    return { init, confetti, sparkle, fleck };
  })();

  /* ---------------------------------------------------------------- Sound */
  const Sound = (function () {
    let ctx = null, master = null, enabled = true;
    let noise = null, scratchGain = null, scratchFilter = null, idle = 0;

    function ensure() {
      if (!enabled) return null;
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
          master = ctx.createGain(); master.gain.value = 0.55;
          const comp = ctx.createDynamicsCompressor();
          master.connect(comp); comp.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') ctx.resume();
      } catch (e) { return null; }
      return ctx;
    }

    const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

    // A small struck bell: a few inharmonic partials with fast attack and long decay.
    function bell(freq, when, dur, vol) {
      const c = ensure(); if (!c) return;
      const t = c.currentTime + (when || 0);
      dur = dur || 1.6; vol = vol || 0.15;
      [[1, 1], [2.01, 0.42], [3.0, 0.2], [4.17, 0.12], [5.43, 0.07]].forEach(([m, a]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = freq * m;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol * a, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (1 + m * 0.4));
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + dur + 0.1);
      });
    }

    function noiseBuffer(c) {
      if (noise) return noise;
      noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return noise;
    }

    function whoosh() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      const src = c.createBufferSource(); src.buffer = noiseBuffer(c);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.45);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t); src.stop(t + 0.6);
      bell(midi(88), 0.18, 0.9, 0.05);
    }

    function chime() { [79, 83, 86, 91].forEach((m, i) => bell(midi(m), i * 0.085, 1.9, 0.12)); }
    function ding() { bell(midi(88), 0, 1.2, 0.1); bell(midi(95), 0.07, 1.2, 0.06); }

    // Jingle Bells (traditional, public domain): "jingle bells, jingle bells, jingle all the way"
    function jingle() {
      const E = 76, G = 79, C = 72, D = 74, q = 0.19;
      [[E, 0], [E, 1], [E, 2], [E, 4], [E, 5], [E, 6], [E, 8], [G, 9], [C, 10], [D, 11.5], [E, 12]]
        .forEach(([m, b]) => bell(midi(m), b * q, 1.5, 0.12));
    }

    function bonk() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.16);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25);
    }

    function scratch(speed) {
      const c = ensure(); if (!c) return;
      if (!scratchGain) {
        const src = c.createBufferSource(); src.buffer = noiseBuffer(c); src.loop = true;
        scratchFilter = c.createBiquadFilter(); scratchFilter.type = 'bandpass';
        scratchFilter.frequency.value = 3000; scratchFilter.Q.value = 0.8;
        scratchGain = c.createGain(); scratchGain.gain.value = 0;
        src.connect(scratchFilter); scratchFilter.connect(scratchGain); scratchGain.connect(master);
        src.start();
      }
      const now = c.currentTime;
      scratchGain.gain.setTargetAtTime(Math.min(0.2, 0.035 + speed * 0.006), now, 0.02);
      scratchFilter.frequency.setTargetAtTime(2200 + Math.min(3500, speed * 120), now, 0.04);
      clearTimeout(idle); idle = setTimeout(scratchStop, 80);
    }
    function scratchStop() {
      if (scratchGain && ctx) scratchGain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    }

    function setEnabled(v) {
      enabled = !!v;
      if (!enabled) scratchStop();
      if (ctx) master.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.02);
    }

    return {
      unlock: ensure, chime, ding, jingle, whoosh, bonk, scratch, scratchStop, setEnabled,
      get enabled() { return enabled; },
    };
  })();

  window.AdventFX = { Snow, FX, Sound, reduceMotion };
})();
