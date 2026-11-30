/* Advent Quiz Calendar · a scratch-off foil that covers an element */
(function () {
  'use strict';

  const FOILS = {
    gold: {
      stops: ['#a8741d', '#f4d78a', '#c99a3c', '#fbe8ad', '#b3801f', '#e7c46b'],
      ink: '#5b3206', hi: 'rgba(255,246,214,.95)', pattern: 'rgba(110,64,0,.2)',
      line: 'rgba(90,50,0,.38)', flecks: ['#f4d78a', '#c99a3c', '#fbe8ad', '#b3801f'],
    },
    silver: {
      stops: ['#7f8a97', '#e9eef3', '#a6b1bd', '#fbfcfd', '#8c97a4', '#d3d9e0'],
      ink: '#26364a', hi: 'rgba(255,255,255,.95)', pattern: 'rgba(30,45,65,.16)',
      line: 'rgba(30,45,65,.34)', flecks: ['#e9eef3', '#a6b1bd', '#fbfcfd', '#8c97a4'],
    },
    green: {
      stops: ['#0b3f2d', '#2e9a6f', '#12603f', '#5fc99c', '#0e4c35', '#2a8a63'],
      ink: '#fdf0c4', hi: 'rgba(0,30,15,.55)', pattern: 'rgba(230,255,240,.16)',
      line: 'rgba(240,225,170,.45)', flecks: ['#2e9a6f', '#5fc99c', '#12603f', '#f4d78a'],
    },
    copper: {
      stops: ['#7d3420', '#eea482', '#ad5638', '#f8c9ae', '#8c3d27', '#d68a66'],
      ink: '#47160a', hi: 'rgba(255,235,220,.9)', pattern: 'rgba(80,20,5,.18)',
      line: 'rgba(80,20,5,.36)', flecks: ['#eea482', '#ad5638', '#f8c9ae', '#d68a66'],
    },
  };

  class ScratchCard {
    constructor(zone, opts) {
      this.zone = zone;
      this.o = Object.assign({ foil: 'gold', day: 1, threshold: 0.5, label: 'Scratch here' }, opts);
      this.f = FOILS[this.o.foil] || FOILS.gold;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cell = 10;
      this.carry = 0;
      this.started = false;
      this.done = false;
      this.down = false;

      const c = (this.canvas = document.createElement('canvas'));
      c.className = 'scratch-canvas';
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', 'Gold foil covering the puzzle. Scratch it off, or use the Reveal button.');
      zone.appendChild(c);
      this.ctx = c.getContext('2d');

      this._down = (e) => this.onDown(e);
      this._move = (e) => this.onMove(e);
      this._up = (e) => this.onUp(e);
      c.addEventListener('pointerdown', this._down);
      c.addEventListener('pointermove', this._move);
      c.addEventListener('pointerup', this._up);
      c.addEventListener('pointercancel', this._up);
      c.addEventListener('lostpointercapture', this._up);

      if (window.ResizeObserver) {
        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(zone);
      }
      this.resize();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => { if (!this.started && !this.done) this.paint(); });
      }
    }

    resize() {
      if (this.done) return;
      const w = this.zone.clientWidth, h = this.zone.clientHeight;
      if (!w || !h || (w === this.w && h === this.h)) return;
      let old = null;
      if (this.started && this.w) {
        old = document.createElement('canvas');
        old.width = this.canvas.width; old.height = this.canvas.height;
        old.getContext('2d').drawImage(this.canvas, 0, 0);
        this.carry = this.progress();
      }
      this.w = w; this.h = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.cols = Math.ceil(w / this.cell);
      this.rows = Math.ceil(h / this.cell);
      this.hits = new Uint8Array(this.cols * this.rows);
      this.count = 0;
      this.r = Math.max(17, Math.min(30, w * 0.07));
      this.paint();
      if (old) {
        const ctx = this.ctx;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(old, 0, 0, this.canvas.width, this.canvas.height);
        ctx.restore();
      }
    }

    paint() {
      const { ctx, w, h, f } = this;
      if (!w) return;
      const d = this.dpr;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);

      // Metallic base
      const g = ctx.createLinearGradient(0, 0, w, h);
      f.stops.forEach((c, i) => g.addColorStop(i / (f.stops.length - 1), c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      // Soft sheen bands
      const s = ctx.createLinearGradient(0, h, w, 0);
      [[0, 0], [0.28, 0.0], [0.36, 0.28], [0.44, 0], [0.62, 0], [0.7, 0.18], [0.78, 0], [1, 0]]
        .forEach(([o, a]) => s.addColorStop(o, `rgba(255,255,255,${a})`));
      ctx.fillStyle = s; ctx.fillRect(0, 0, w, h);

      // Printed pattern: little stars and dots on a staggered grid
      let seed = 97 + this.o.day * 131;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      ctx.fillStyle = f.pattern;
      const step = 30;
      for (let y = 14, row = 0; y < h + step; y += step, row++) {
        for (let x = (row % 2 ? step / 2 : 0) + 10; x < w + step; x += step) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * Math.PI);
          if (rnd() < 0.55) this.star(ctx, 4.2, 4, 0.3); else { ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, 7); ctx.fill(); }
          ctx.restore();
        }
      }

      // Grain
      const grains = Math.min(9000, Math.floor((w * h) / 26));
      for (let i = 0; i < grains; i++) {
        ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.1)';
        ctx.fillRect(rnd() * w, rnd() * h, 1, 1);
      }

      // Dashed "cut here" frame
      ctx.save();
      ctx.setLineDash([7, 6]); ctx.lineWidth = 1.5; ctx.strokeStyle = f.line;
      this.roundRect(ctx, 9, 9, w - 18, h - 18, 10); ctx.stroke();
      ctx.restore();

      // Centre: big embossed day number and the label
      const cx = w / 2, cy = h / 2;
      const size = Math.max(40, Math.min(120, h * 0.42, w * 0.34));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `900 ${size}px Fraunces, Georgia, serif`;
      const ny = cy - size * 0.18;
      ctx.fillStyle = f.hi; ctx.fillText(String(this.o.day), cx + 1.5, ny + 2);
      ctx.fillStyle = f.ink; ctx.fillText(String(this.o.day), cx, ny);

      const ly = ny + size * 0.62;
      ctx.font = '800 15px Nunito, system-ui, sans-serif';
      const label = this.o.label;
      const lw = ctx.measureText(label).width + 56;
      ctx.fillStyle = 'rgba(0,0,0,.14)';
      this.roundRect(ctx, cx - lw / 2, ly - 15, lw, 30, 15); ctx.fill();
      ctx.fillStyle = f.ink; ctx.fillText(label, cx, ly + 1);
      // little sparkles either side of the label
      [[-1, 0], [1, 0]].forEach(([dir]) => {
        ctx.save(); ctx.translate(cx + dir * (lw / 2 - 16), ly); ctx.fillStyle = f.ink;
        this.star(ctx, 6, 4, 0.25); ctx.restore();
      });
    }

    star(ctx, r, points, inner) {
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const rr = i % 2 ? r * inner : r, a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    pt(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * this.w, y: ((e.clientY - r.top) / r.height) * this.h };
    }

    onDown(e) {
      if (this.done || (e.button != null && e.button > 0)) return;
      e.preventDefault();
      try { this.canvas.setPointerCapture(e.pointerId); } catch (_) { /* older browsers */ }
      this.down = true; this.pid = e.pointerId;
      const p = this.pt(e);
      this.last = p; this.lastT = performance.now();
      if (!this.started) { this.started = true; if (this.o.onStart) this.o.onStart(); }
      this.scratch(p, p);
    }

    onMove(e) {
      if (!this.down || e.pointerId !== this.pid || this.done) return;
      e.preventDefault();
      const list = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      let dist = 0;
      for (const ev of list.length ? list : [e]) {
        const p = this.pt(ev);
        dist += Math.hypot(p.x - this.last.x, p.y - this.last.y);
        this.scratch(this.last, p);
        this.last = p;
      }
      const now = performance.now();
      const speed = (dist / Math.max(8, now - this.lastT)) * 16;
      this.lastT = now;
      if (this.o.onScratch) this.o.onScratch(speed, e.clientX, e.clientY, this.f.flecks);
      this.check();
    }

    onUp(e) {
      if (!this.down || (e.pointerId != null && e.pointerId !== this.pid)) return;
      this.down = false;
      if (this.o.onEnd) this.o.onEnd();
      this.check();
    }

    scratch(a, b) {
      const ctx = this.ctx, r = this.r;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = r * 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.01, b.y); ctx.stroke();
      // ragged edges, like a real coin scratch
      for (let i = 0; i < 4; i++) {
        const ang = Math.random() * Math.PI * 2, dd = r * (0.9 + Math.random() * 0.3);
        ctx.beginPath(); ctx.arc(b.x + Math.cos(ang) * dd, b.y + Math.sin(ang) * dd, 1 + Math.random() * 3.2, 0, 7); ctx.fill();
      }
      ctx.restore();
      this.mark(a, b);
    }

    // Track the cleared area on a coarse grid instead of reading pixels back.
    mark(a, b) {
      const r = this.r * 0.92, cs = this.cell, cols = this.cols, rows = this.rows;
      const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - r) / cs));
      const x1 = Math.min(cols - 1, Math.floor((Math.max(a.x, b.x) + r) / cs));
      const y0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - r) / cs));
      const y1 = Math.min(rows - 1, Math.floor((Math.max(a.y, b.y) + r) / cs));
      const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
      for (let cy = y0; cy <= y1; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          const i = cy * cols + cx;
          if (this.hits[i]) continue;
          const px = (cx + 0.5) * cs, py = (cy + 0.5) * cs;
          let t = len2 ? ((px - a.x) * dx + (py - a.y) * dy) / len2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = a.x + t * dx - px, ey = a.y + t * dy - py;
          if (ex * ex + ey * ey <= r * r) { this.hits[i] = 1; this.count++; }
        }
      }
    }

    progress() {
      const total = this.cols * this.rows || 1;
      return this.carry + (1 - this.carry) * (this.count / total);
    }

    check() {
      if (!this.done && this.progress() >= this.o.threshold) this.revealAll();
    }

    revealAll() {
      if (this.done) return;
      this.done = true; this.down = false;
      this.canvas.classList.add('is-clearing');
      setTimeout(() => this.canvas.remove(), 800);
      if (this.ro) this.ro.disconnect();
      if (this.o.onComplete) this.o.onComplete();
    }

    destroy() {
      this.done = true;
      if (this.ro) this.ro.disconnect();
      this.canvas.remove();
    }
  }

  ScratchCard.FOILS = FOILS;
  window.ScratchCard = ScratchCard;
})();
