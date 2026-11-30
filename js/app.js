/* Advent Quiz Calendar · app logic */
(function () {
  'use strict';

  const CFG = Object.assign(
    { title: 'Advent Quiz Calendar', startDate: '2026-12-01', totalDays: 24, locale: 'en-GB', allowPreview: true },
    window.ADVENT_CONFIG || {}
  );
  const QUIZZES = window.ADVENT_QUIZZES || {};
  const { Snow, FX, Sound, reduceMotion } = window.AdventFX;
  const ScratchCard = window.ScratchCard;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (name, cls) => `<svg class="ico${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const LETTERS = 'abcdefghijklmnop';
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not supported */ } };

  /* ------------------------------------------------------------ Dates */
  const [SY, SM, SD] = String(CFG.startDate).split('-').map(Number);
  const N = Math.max(1, Math.min(31, CFG.totalDays | 0));
  const START = Date.UTC(SY, SM - 1, SD);
  const dayOf = (d) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - START) / 864e5) + 1;
  const dateOf = (n) => new Date(SY, SM - 1, SD + n - 1);
  const fmt = (d, o) => d.toLocaleDateString(CFG.locale, o);
  const longDate = (d) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' });
  const shortDate = (d) => fmt(d, { weekday: 'short', day: 'numeric', month: 'short' });
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Preview mode lets the organiser test any day without touching real progress.
  let previewFromUrl = false;
  function readPreview() {
    if (!CFG.allowPreview) return null;
    let s = window.ADVENT_PREVIEW_DATE || null;
    try {
      const p = new URLSearchParams(location.search).get('preview');
      if (p) { s = p; previewFromUrl = true; }
    } catch (e) { /* no URL access */ }
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  let preview = readPreview();
  function now() {
    const real = new Date();
    if (!preview) return real;
    return new Date(preview.getFullYear(), preview.getMonth(), preview.getDate(), real.getHours(), real.getMinutes(), real.getSeconds());
  }
  const today = () => dayOf(now());
  const nextMidnight = () => { const d = now(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); };
  function untilText() {
    const ms = nextMidnight() - now();
    const h = Math.floor(ms / 36e5), m = Math.floor((ms % 36e5) / 6e4);
    return h ? `${h} h ${m} min` : m ? `${m} min` : 'under a minute';
  }

  /* ------------------------------------------------------------ Saved progress */
  const SOUND_KEY = 'advent-quiz:sound';
  const keyFor = () => `advent-quiz:${CFG.startDate}${preview ? ':preview' : ''}`;
  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function loadState() {
    const s = Object.assign({ unwrapped: false, days: {} }, readJSON(keyFor()) || {});
    if (!s.days || typeof s.days !== 'object') s.days = {};
    if (preview) s.unwrapped = s.unwrapped || !!(readJSON(`advent-quiz:${CFG.startDate}`) || {}).unwrapped;
    return s;
  }
  let state = loadState();
  const save = () => writeJSON(keyFor(), state);
  const ds = (n) => state.days[n] || {};
  const setDs = (n, patch) => { state.days[n] = Object.assign({}, state.days[n], patch); save(); };

  /* ------------------------------------------------------------ Puzzles */
  const quiz = (n) => {
    const q = QUIZZES[n];
    return q && (q.question || (Array.isArray(q.parts) && q.parts.length)) ? q : null;
  };
  const hasAnswer = (q) => !!(q && (q.answer || (q.partAnswers && q.partAnswers.length)));
  const isOpen = (n) => !!(ds(n).opened && quiz(n));
  const solvedCount = () => Object.keys(state.days).filter((k) => +k >= 1 && +k <= N && state.days[k].result === 'got').length;

  // Door arrangement: a shuffled, mixed-size layout like a printed calendar.
  // With 24 doors it fills 3, 4 or 6 columns with no gaps.
  const LAYOUT_24 = [
    [1, 'big'], [17], [8, 'wide'], [12], [4, 'tall'], [22], [19], [15, 'tall'], [3], [24, 'big'], [11], [6],
    [21, 'tall'], [20], [10, 'tall'], [14], [2], [18, 'wide'], [7], [23], [9], [16], [5], [13],
  ];
  function buildLayout() {
    if (N === 24) return LAYOUT_24;
    const arr = Array.from({ length: N }, (_, i) => [i + 1]);
    let s = 20261201;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
  const LAYOUT = buildLayout();
  const SIZE = {}; LAYOUT.forEach(([n, size]) => { SIZE[n] = size; });
  const FOILS = ['gold', 'silver', 'green', 'gold', 'copper', 'silver', 'gold', 'green', 'copper'];
  const foilOf = (n) => (SIZE[n] === 'big' ? 'gold' : FOILS[(n * 4 + 1) % FOILS.length]);
  const ICONS = ['star', 'snowflake', 'tree', 'bell', 'bauble', 'gift', 'holly', 'candle'];

  /* ------------------------------------------------------------ Elements */
  const el = {
    intro: $('#intro'), gift: $('#gift'), hint: $('#introHint'), hintText: $('#introHintText'),
    app: $('#app'), board: $('#board'), grid: $('#grid'), status: $('#status'), garland: $('#garland'),
    year: $('#boardYear'), title: $('#boardTitle'),
    modal: $('#modal'), wrap: $('#cardWrap'), card: $('#card'), toast: $('#toast'),
    score: $('#score'), scoreNum: $('#scoreNum'), sound: $('#soundBtn'), help: $('#helpBtn'),
    rewrap: $('#rewrap'), preview: $('#previewBar'), stars: $('#stars'),
  };

  /* ------------------------------------------------------------ The grid */
  function doorHTML([n, size]) {
    const t = today();
    const st = n < t ? 'past' : n === t ? 'today' : 'future';
    const q = quiz(n), d = ds(n), open = isOpen(n);
    let chip = '', chipCls = '', chipIcon = '';
    if (open) {
      if (st === 'today') { chip = 'Answer tomorrow'; chipCls = 'wait'; chipIcon = 'clock'; }
      else if (d.result === 'got') { chip = 'Solved'; chipCls = 'solved'; chipIcon = 'star'; }
      else if (!hasAnswer(q)) { chip = 'Answer soon'; chipCls = 'wait'; chipIcon = 'clock'; }
      else if (d.answerSeen) { chip = 'Answer seen'; chipCls = 'seen'; chipIcon = 'check'; }
      else { chip = 'Answer ready'; chipCls = 'ready'; chipIcon = 'bulb'; }
    }
    let flag = '';
    if (st === 'today') flag = '<span class="door-flag" aria-hidden="true">Today</span>';
    else if (st === 'past' && q && !open) flag = '<span class="door-flag door-flag--soft" aria-hidden="true">Catch up</span>';

    let label;
    if (st === 'future') label = `Door ${n}, opens on ${longDate(dateOf(n))}`;
    else if (open) label = `Door ${n}: ${q.title}. ${chip}`;
    else label = `Door ${n}, ${st === 'today' ? 'today, ready to scratch' : 'ready to catch up'}`;

    const inside = open
      ? `<span class="door-inside" aria-hidden="true"><span class="door-paper">
          <span class="in-top"><span class="in-num">${n}</span>${d.result === 'got' ? icon('star', 'in-star') : ''}</span>
          <span class="in-title">${esc(q.title)}</span>
          <span class="in-chip in-chip--${chipCls}">${icon(chipIcon)}<span>${chip}</span></span>
        </span></span>`
      : '';
    return `<li class="cell${size ? ' cell--' + size : ''} is-${st}${open ? ' is-open' : ''}">
      <button class="door foil-${foilOf(n)}" type="button" data-day="${n}" aria-label="${esc(label)}">
        ${inside}
        <span class="door-foil" aria-hidden="true">
          <span class="door-num">${n}</span>
          ${icon(ICONS[n % ICONS.length], 'door-icon')}
          ${st === 'future' ? icon('lock', 'door-lock') : ''}
        </span>
        ${flag}
      </button>
    </li>`;
  }
  const renderGrid = () => { el.grid.innerHTML = LAYOUT.map(doorHTML).join(''); };

  /* ------------------------------------------------------------ Status tickets */
  function ticket({ ic, title, text, btn, day, cls }) {
    return `<div class="ticket${cls ? ' ' + cls : ''}">
      <span class="ticket-icon">${icon(ic)}</span>
      <div class="ticket-body">
        <p class="ticket-title">${title}</p>
        <p class="ticket-text">${text}</p>
        ${btn ? `<button class="btn ${cls === 'ticket--answer' ? 'btn--green' : 'btn--red'} ticket-btn" type="button" data-open="${day}">${btn}</button>` : ''}
      </div>
    </div>`;
  }

  function yesterdayTicket(y) {
    const q = quiz(y), d = ds(y);
    if (!q) return '';
    if (!hasAnswer(q)) {
      return ticket({ ic: 'bulb', cls: 'ticket--answer', title: `Door ${y}’s answer is on its way`, text: 'It’s still travelling from the North Pole. Check back soon!' });
    }
    if (d.answerSeen) {
      return ticket({
        ic: 'bulb', cls: 'ticket--answer', title: `Door ${y}: ${esc(q.title)}`,
        text: `The answer was <strong>${esc(q.answer || q.partAnswers.join(', '))}</strong>.${d.result === 'got' ? ' You got it!' : ''}`,
        btn: 'See the card', day: y,
      });
    }
    return ticket({
      ic: 'bulb', cls: 'ticket--answer', title: `Door ${y}’s answer is in`,
      text: `“${esc(q.title)}”. ${isOpen(y) ? 'Did you crack it?' : 'You haven’t scratched this one yet.'}`,
      btn: isOpen(y) ? 'Reveal the answer' : `Open door ${y}`, day: y,
    });
  }

  function renderStatus() {
    const t = today();
    let html = '';
    if (t < 1) {
      const sleeps = 1 - t;
      html = ticket({
        ic: 'gift', cls: 'ticket--gold',
        title: `Door 1 opens on ${longDate(dateOf(1))}`,
        text: sleeps === 1 ? `Just one more sleep! A new door unlocks every day until ${longDate(dateOf(N))}.`
          : `${sleeps} sleeps to go. A new door unlocks every day until ${longDate(dateOf(N))}.`,
      });
    } else if (t <= N) {
      const q = quiz(t);
      if (!q) {
        html += ticket({ ic: 'gift', title: `Today: door ${t}`, text: 'The elves are still wrapping today’s puzzle. Check back a little later!' });
      } else if (!isOpen(t)) {
        html += ticket({ ic: 'gift', title: `Today: door ${t}`, text: `It’s ${longDate(now())}, and a fresh door is waiting to be scratched.`, btn: `Scratch door ${t}`, day: t });
      } else {
        html += ticket({ ic: 'clock', title: `Today: ${esc(q.title)}`, text: `The answer unlocks at midnight, in <strong data-countdown>${untilText()}</strong>.`, btn: 'Back to the puzzle', day: t });
      }
      html += t > 1
        ? yesterdayTicket(t - 1) || ticket({ ic: 'bulb', cls: 'ticket--answer', title: 'Answers arrive the next day', text: 'Each puzzle’s answer appears the morning after its door opens.' })
        : ticket({ ic: 'bulb', cls: 'ticket--answer', title: 'Answers arrive the next day', text: 'Have a guess today, then come back tomorrow to see if you were right.' });
    } else {
      const withAnswers = LAYOUT.filter(([n]) => hasAnswer(quiz(n))).length;
      const xmas = dateOf(N + 1);
      const isXmas = xmas.getMonth() === 11 && xmas.getDate() === 25 && t === N + 1;
      html += ticket({
        ic: 'star', cls: 'ticket--gold',
        title: isXmas ? 'Merry Christmas!' : `That’s a wrap for ${SY}!`,
        text: `All ${N} doors are open. You solved <strong>${solvedCount()} of ${withAnswers}</strong> puzzles.`,
      });
      html += yesterdayTicket(N) || '';
    }
    el.status.innerHTML = html;
  }

  function renderScore(bump) {
    const s = solvedCount();
    el.scoreNum.textContent = s;
    el.score.setAttribute('aria-label', `${s} puzzle${s === 1 ? '' : 's'} solved`);
    el.score.title = `${s} puzzle${s === 1 ? '' : 's'} solved`;
    if (bump) { el.score.classList.remove('bump'); void el.score.offsetWidth; el.score.classList.add('bump'); }
  }

  function renderAll() {
    renderGrid(); renderStatus(); renderScore(); renderPreviewBar();
    el.year.textContent = `Christmas ${SY}`;
    el.title.textContent = CFG.title;
    document.title = CFG.title;
  }
  function updateCountdowns() { document.querySelectorAll('[data-countdown]').forEach((e) => { e.textContent = untilText(); }); }

  /* ------------------------------------------------------------ Garland & sky */
  function drawGarland() {
    const W = el.board.clientWidth;
    if (!W) return;
    const H = 86, top = 16;
    let s = 4242;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // snow resting on the top edge, with a few drips over the front
    let snow = `M0 ${top + 2}`;
    for (let x = 0; x < W;) {
      const w = 26 + rnd() * 46, hgt = 5 + rnd() * 8, x2 = Math.min(W, x + w);
      snow += ` Q${(x + x2) / 2} ${top - hgt * 2 + 2} ${x2} ${top + 2}`;
      x = x2;
    }
    snow += ` L${W} ${top + 6}`;
    for (let x = W; x > 0;) {
      const w = 18 + rnd() * 40, x2 = Math.max(0, x - w);
      const drip = rnd() < 0.35 ? 6 + rnd() * 9 : 1 + rnd() * 3;
      snow += ` Q${(x + x2) / 2} ${top + 6 + drip * 2} ${x2} ${top + 6}`;
      x = x2;
    }
    snow += ' Z';

    const colors = ['#ff4d5e', '#ffd166', '#5ee08f', '#6cb6ff', '#ffffff', '#ff8fd0'];
    const swags = Math.max(2, Math.round(W / 210));
    const seg = W / swags, y0 = top + 12, sag = 17;
    let wire = `M0 ${y0}`;
    let bulbs = '';
    let k = 0;
    for (let i = 0; i < swags; i++) {
      const x0 = i * seg, x1 = x0 + seg, cx = x0 + seg / 2, cy = y0 + sag * 2;
      wire += ` Q${cx} ${cy} ${x1} ${y0}`;
      const per = 4;
      for (let j = 0; j < per; j++) {
        const tt = (j + 0.5) / per;
        const bx = (1 - tt) * (1 - tt) * x0 + 2 * (1 - tt) * tt * cx + tt * tt * x1;
        const by = (1 - tt) * (1 - tt) * y0 + 2 * (1 - tt) * tt * cy + tt * tt * y0;
        const ang = (tt - 0.5) * -26 + (rnd() - 0.5) * 14;
        const c = k % colors.length, delay = -(rnd() * 2.4).toFixed(2), dur = (1.8 + rnd() * 1.6).toFixed(2);
        bulbs += `<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${ang.toFixed(1)})">
          <circle class="glow" cy="13" r="15" fill="url(#bg${c})" style="animation-delay:${delay}s;animation-duration:${dur}s"/>
          <rect x="-2.8" y="-1" width="5.6" height="5.5" rx="1.3" fill="#2f4a3a"/>
          <path d="M0 3.6C5.6 5.6 6.6 12.6 0 20 -6.6 12.6 -5.6 5.6 0 3.6Z" fill="${colors[c]}"/>
          <path class="shine" d="M0 3.6C5.6 5.6 6.6 12.6 0 20 -6.6 12.6 -5.6 5.6 0 3.6Z" fill="#fff" opacity=".5" style="animation-delay:${delay}s;animation-duration:${dur}s"/>
          <ellipse cx="-1.8" cy="9.5" rx="1.2" ry="3" fill="#fff" opacity=".7"/>
        </g>`;
        k++;
      }
    }
    const defs = colors.map((c, i) => `<radialGradient id="bg${i}"><stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');
    el.garland.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el.garland.innerHTML = `<defs>${defs}<linearGradient id="snowcap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cfdff0"/></linearGradient></defs>
      <path d="${snow}" fill="url(#snowcap)"/>
      <path d="${wire}" fill="none" stroke="#1d3326" stroke-width="2.2" stroke-linecap="round"/>
      ${bulbs}`;
  }

  function paintStars() {
    let s = 777;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let dots = '';
    for (let i = 0; i < 140; i++) {
      const r = rnd() < 0.08 ? 1.5 : 0.5 + rnd() * 0.8;
      dots += `<circle cx="${(rnd() * 900).toFixed(1)}" cy="${(rnd() * 640).toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" fill-opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="640">${dots}</svg>`;
    el.stars.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  /* ------------------------------------------------------------ Toast */
  let toastTimer = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 3400);
  }

  /* ------------------------------------------------------------ The card dialog */
  let cur = null;          // { n, help, scratch }
  let lastFocus = null;
  const justOpened = new Set();

  function teardownScratch() {
    if (cur && cur.scratch) { cur.scratch.destroy(); cur.scratch = null; }
    Sound.scratchStop();
  }

  function cardHead(n, prevOK, nextOK) {
    return `<header class="card-head">
      <button class="nav-btn" type="button" data-nav="-1" aria-label="Previous door"${prevOK ? '' : ' disabled'}>${icon('left')}</button>
      <div class="card-heading"><p class="card-door" id="cardDoor">Door ${n}</p><p class="card-date">${longDate(dateOf(n))}</p></div>
      <button class="nav-btn" type="button" data-nav="1" aria-label="Next door"${nextOK ? '' : ' disabled'}>${icon('right')}</button>
    </header>`;
  }

  function quizHTML(q, hidden) {
    const parts = Array.isArray(q.parts) && q.parts.length
      ? `<ol class="quiz-parts">${q.parts.map((p, i) => `<li><span class="pl">(${LETTERS[i]})</span><span>${esc(p)}</span></li>`).join('')}</ol>`
      : '';
    return `<div class="quiz"${hidden ? ' aria-hidden="true"' : ''}>
      <h2 class="quiz-title">${esc(q.title)}</h2>
      ${q.question ? `<p class="quiz-q">${esc(q.question)}</p>` : ''}
      ${parts}
      ${q.followUp ? `<p class="quiz-follow">${esc(q.followUp)}</p>` : ''}
    </div>`;
  }

  function answerHTML(q, d) {
    const pa = q.partAnswers && q.partAnswers.length
      ? `<ol class="answer-parts">${q.partAnswers.map((a, i) => `<li><span class="pl">(${LETTERS[i]})</span><span>${esc(a)}</span></li>`).join('')}</ol>`
      : '';
    return `<section class="answer" aria-labelledby="answerLabel">
      <p class="answer-label" id="answerLabel">${icon('bulb')}The answer</p>
      ${pa}
      ${q.answer ? `<p class="answer-main">${esc(q.answer)}</p>` : ''}
      ${q.explanation ? `<p class="answer-why">${esc(q.explanation)}</p>` : ''}
      ${q.details && q.details.length ? `<ul class="answer-details">${q.details.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="mark">
        <p class="mark-q">Did you get it?</p>
        <div class="mark-btns">
          <button type="button" class="mark-btn${d.result === 'got' ? ' is-on' : ''}" data-mark="got" aria-pressed="${d.result === 'got'}">${icon('star')}Got it</button>
          <button type="button" class="mark-btn mark-btn--plain${d.result === 'missed' ? ' is-on' : ''}" data-mark="missed" aria-pressed="${d.result === 'missed'}">Not this time</button>
        </div>
      </div>
    </section>`;
  }

  function afterHTML(n, st) {
    const q = quiz(n), d = ds(n);
    const note = `<div class="note-wrap">
      <label class="note-label" for="note">Your answer</label>
      <textarea id="note" class="note" rows="2" maxlength="600" placeholder="Write your guess here…">${esc(d.note || '')}</textarea>
      <p class="note-meta" id="noteMeta">Only you can see this. It’s saved on this device.</p>
    </div>`;
    if (st === 'today') {
      return note + `<div class="wait">${icon('lock')}<div>
        <p class="wait-title">The answer appears tomorrow</p>
        <p class="wait-text">${esc(longDate(dateOf(n + 1)))}, in <b data-countdown>${untilText()}</b></p>
      </div></div>`;
    }
    if (!hasAnswer(q)) {
      return note + `<div class="wait">${icon('gift')}<div>
        <p class="wait-title">The answer is on its way</p>
        <p class="wait-text">It’s still travelling from the North Pole. Check back soon!</p>
      </div></div>`;
    }
    return note + (d.answerSeen
      ? answerHTML(q, d)
      : `<button type="button" class="reveal-btn" id="revealAnswer">${icon('bulb')}<span>Reveal the answer</span></button>`);
  }

  function renderCard(n, dir) {
    teardownScratch();
    const t = today();
    const st = n < t ? 'past' : 'today';
    const q = quiz(n), d = ds(n);
    cur = { n };
    const head = cardHead(n, n > 1, n < Math.min(t, N));
    let body;
    if (!q) {
      body = `<div class="empty">${icon('gift')}
        <h2 class="quiz-title">The elves are still wrapping this one</h2>
        <p>Door ${n}’s puzzle hasn’t been delivered yet. Pop back a little later!</p>
      </div>`;
    } else {
      body = `<div class="scratch-zone" id="zone">${quizHTML(q, !d.opened)}</div>
        ${d.opened ? '' : `<div class="scratch-hint" id="scratchHint">
          <span>${st === 'past' ? 'Missed this one? Scratch off the foil to catch up.' : 'Scratch off the foil with your finger or mouse.'}</span>
          <button type="button" class="link-btn" id="revealNow">Reveal it</button>
        </div>`}
        <div class="after" id="after"${d.opened ? '' : ' hidden'}>${afterHTML(n, st)}</div>`;
    }
    el.card.className = `card foil-${foilOf(n)}`;
    el.card.innerHTML = `${head}<div class="card-body${dir ? (dir > 0 ? ' slide-r' : ' slide-l') : ''}">${body}</div>`;
    if (q && !d.opened) startScratch(n, st);
  }

  function startScratch(n, st) {
    const zone = $('#zone', el.card);
    let flecks = 0;
    cur.scratch = new ScratchCard(zone, {
      foil: foilOf(n), day: n,
      label: st === 'past' ? 'Scratch to catch up' : 'Scratch here',
      onScratch(speed, x, y, colors) {
        Sound.scratch(speed);
        if (!reduceMotion && (flecks++ % 2 === 0)) FX.fleck(x, y, colors);
      },
      onEnd() { Sound.scratchStop(); },
      onComplete() { revealed(n); },
    });
  }

  function revealed(n) {
    Sound.scratchStop();
    setDs(n, { opened: Date.now() });
    justOpened.add(n);
    const zone = $('#zone', el.card);
    const quizEl = $('.quiz', zone);
    if (quizEl) quizEl.removeAttribute('aria-hidden');
    const hint = $('#scratchHint', el.card);
    if (hint) hint.remove();
    const after = $('#after', el.card);
    if (after) { after.hidden = false; after.classList.add('pop-in'); }
    const r = zone.getBoundingClientRect();
    FX.confetti(r.left + r.width / 2, r.top + r.height * 0.45, { count: 90, power: 8.5 });
    FX.sparkle(r.left + r.width / 2, r.top + r.height / 2, 18, 6);
    Sound.chime(); buzz(25);
    renderGrid(); renderStatus();
  }

  function revealAnswer() {
    const n = cur.n, q = quiz(n);
    setDs(n, { answerSeen: true });
    const btn = $('#revealAnswer', el.card);
    if (!btn) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = answerHTML(q, ds(n));
    const ans = tmp.firstElementChild;
    ans.classList.add('pop-in');
    btn.replaceWith(ans);
    const r = ans.getBoundingClientRect();
    FX.sparkle(r.left + r.width / 2, r.top + 40, 22, 7);
    Sound.ding();
    const main = $('.answer-main', ans) || ans;
    main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true });
    ans.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    renderGrid(); renderStatus();
  }

  function mark(result, btn) {
    const n = cur.n;
    const next = ds(n).result === result ? null : result;
    setDs(n, { result: next });
    el.card.querySelectorAll('[data-mark]').forEach((b) => {
      const on = b.dataset.mark === next;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on);
    });
    if (next === 'got') {
      const r = btn.getBoundingClientRect();
      FX.confetti(r.left + r.width / 2, r.top, { count: 70, power: 7.5, colors: ['#f6c453', '#fbe7a6', '#ffffff', '#e9b93b'] });
      Sound.chime(); buzz(20);
      renderScore(true);
    } else renderScore(false);
    renderGrid(); renderStatus();
  }

  function go(delta) {
    const n = cur.n + delta, max = Math.min(today(), N);
    if (n < 1 || n > max) return;
    renderCard(n, delta);
    const focusBtn = el.card.querySelector(`[data-nav="${delta}"]:not(:disabled)`) || el.card.querySelector('[data-nav]:not(:disabled)');
    if (focusBtn) focusBtn.focus({ preventScroll: true });
  }

  function showModal(origin) {
    lastFocus = document.activeElement;
    el.modal.hidden = false;
    document.documentElement.classList.add('modal-open');
    animateIn(origin);
  }

  function animateIn(origin) {
    if (!el.wrap.animate) return;
    const backdrop = $('.modal-backdrop', el.modal);
    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
    const cr = el.wrap.getBoundingClientRect();
    if (origin && !reduceMotion) {
      const r = origin.getBoundingClientRect();
      const s = Math.max(0.15, Math.min(1, r.width / cr.width));
      const dx = r.left + r.width / 2 - (cr.left + cr.width / 2);
      const dy = r.top + r.height / 2 - (cr.top + cr.height / 2);
      el.wrap.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.3 }, { transform: 'none', opacity: 1 }],
        { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.08)' }
      );
    } else {
      el.wrap.animate([{ transform: 'translateY(18px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    }
  }

  function openCard(n, origin) {
    Sound.unlock();
    const wasHidden = el.modal.hidden;
    renderCard(n);
    if (wasHidden) showModal(origin);
    const nav = el.card.querySelector('#revealNow') || $('.card-close', el.wrap);
    if (nav) nav.focus({ preventScroll: true });
  }

  function openHelp() {
    teardownScratch();
    cur = { n: 0, help: true };
    el.card.className = 'card foil-gold';
    el.card.innerHTML = `<header class="card-head" style="grid-template-columns:minmax(0,1fr)">
        <div class="card-heading"><p class="card-door" id="cardDoor">How it works</p><p class="card-date">${N} doors, one puzzle a day</p></div>
      </header>
      <div class="card-body">
        <ol class="how">
          <li>${icon('gift')}<div><strong>One door a day</strong>Door 1 opens on ${longDate(dateOf(1))} and a new one unlocks each morning until ${longDate(dateOf(N))}. Future doors stay locked, so no peeking!</div></li>
          <li>${icon('sparkle')}<div><strong>Scratch the foil</strong>Rub it off with your finger or mouse to reveal the day’s puzzle.</div></li>
          <li>${icon('candle')}<div><strong>Write down your guess</strong>Your answer is saved on this device, ready for tomorrow.</div></li>
          <li>${icon('bulb')}<div><strong>Answers arrive the next day</strong>Reveal yesterday’s answer, then say whether you got it to collect a star.</div></li>
          <li>${icon('bell')}<div><strong>Missed a day?</strong>Earlier doors stay open, so you can always catch up.</div></li>
        </ol>
        <button class="btn btn--red btn--block" type="button" data-close>Let’s go</button>
      </div>`;
    if (el.modal.hidden) showModal(el.help);
    $('[data-close]', el.card).focus({ preventScroll: true });
  }

  function closeCard() {
    if (el.modal.hidden) return;
    teardownScratch();
    const n = cur && cur.n;
    const opened = [...justOpened];
    justOpened.clear();
    const door = n ? el.grid.querySelector(`[data-day="${n}"]`) : null;
    const finish = () => {
      el.modal.hidden = true;
      document.documentElement.classList.remove('modal-open');
      el.card.innerHTML = '';
      cur = null;
      playOpened(opened);
      const back = door || lastFocus;
      if (back && back.focus) back.focus({ preventScroll: true });
    };
    if (reduceMotion || !el.wrap.animate) return finish();
    const cr = el.wrap.getBoundingClientRect();
    let to = { transform: 'translateY(16px) scale(.96)', opacity: 0 };
    if (door) {
      const r = door.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        const s = Math.max(0.15, r.width / cr.width);
        to = { transform: `translate(${r.left + r.width / 2 - (cr.left + cr.width / 2)}px, ${r.top + r.height / 2 - (cr.top + cr.height / 2)}px) scale(${s})`, opacity: 0 };
      }
    }
    $('.modal-backdrop', el.modal).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    const a = el.wrap.animate([{ transform: 'none', opacity: 1 }, to], { duration: 340, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    let done = false;
    const once = () => { if (done) return; done = true; a.cancel(); $('.modal-backdrop', el.modal).getAnimations().forEach((x) => x.cancel()); finish(); };
    a.onfinish = once;
    setTimeout(once, 500);
  }

  function playOpened(list) {
    if (!list.length) return;
    list.forEach((n, i) => {
      const btn = el.grid.querySelector(`[data-day="${n}"]`);
      if (!btn) return;
      setTimeout(() => {
        btn.classList.add('just-opened');
        const r = btn.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) FX.sparkle(r.left + r.width / 2, r.top + r.height / 2, 14, 5);
        setTimeout(() => btn.classList.remove('just-opened'), 1100);
      }, 120 + i * 160);
    });
  }

  function lockedDoor(btn, n) {
    btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
    Sound.bonk(); buzz([10, 40, 10]);
    const days = n - today();
    toast(`No peeking! Door ${n} opens on ${longDate(dateOf(n))}${days === 1 ? ', which is tomorrow' : ''}.`);
  }

  /* ------------------------------------------------------------ The present */
  let giftStep = 0;
  function setHint(text) {
    el.hintText.textContent = text;
    el.hint.classList.remove('swap'); void el.hint.offsetWidth; el.hint.classList.add('swap');
  }
  function showIntro(focusGift) {
    giftStep = 0;
    el.gift.className = 'gift';
    el.gift.disabled = false;
    el.gift.setAttribute('aria-label', 'Untie the ribbon');
    el.hintText.textContent = 'Tap the bow to untie the ribbon';
    el.intro.classList.remove('leaving');
    el.intro.hidden = false;
    el.app.hidden = true;
    el.score.hidden = true; el.help.hidden = true;
    if (focusGift) setTimeout(() => el.gift.focus({ preventScroll: true }), 50);
  }
  function giftCenter(part) {
    const r = (part ? $(part, el.gift) : el.gift).getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }
  el.gift.addEventListener('click', () => {
    Sound.unlock();
    if (giftStep === 0) {
      giftStep = 1;
      el.gift.classList.add('untied');
      el.gift.setAttribute('aria-label', 'Lift the lid');
      Sound.whoosh(); buzz(15);
      const [x, y] = giftCenter('.gift-bow');
      FX.sparkle(x, y, 16, 6);
      setHint('Now lift the lid!');
    } else if (giftStep === 1) {
      giftStep = 2;
      el.gift.classList.add('opened');
      el.gift.disabled = true;
      Sound.jingle(); buzz(30);
      const [x] = giftCenter();
      const top = $('.gift-body', el.gift).getBoundingClientRect().top;
      setTimeout(() => {
        FX.confetti(x, top, { count: 160, power: 13, spread: Math.PI * 0.7 });
        FX.sparkle(x, top, 26, 9);
      }, 220);
      el.hint.style.visibility = 'hidden';
      setTimeout(() => showApp(true), 1150);
    }
  });

  function showApp(animated) {
    state.unwrapped = true; save();
    el.app.hidden = false;
    el.score.hidden = false; el.help.hidden = false;
    renderAll();
    drawGarland();
    if (animated && !reduceMotion) {
      el.app.classList.add('emerge');
      el.intro.classList.add('leaving');
      setTimeout(() => {
        el.intro.hidden = true; el.intro.classList.remove('leaving');
        el.hint.style.visibility = '';
        el.app.classList.remove('emerge');
        const t = today();
        if (t >= 1 && t <= N && quiz(t) && !isOpen(t)) toast(`Door ${t} is ready. Find the glowing door!`);
      }, 1150);
    } else {
      el.intro.hidden = true;
      el.hint.style.visibility = '';
    }
  }

  /* ------------------------------------------------------------ Preview bar */
  function renderPreviewBar() {
    document.body.classList.toggle('has-preview', !!preview);
    if (!preview) { el.preview.hidden = true; el.preview.innerHTML = ''; return; }
    el.preview.hidden = false;
    el.preview.innerHTML = `<span class="pv-label">${icon('clock')}<span class="pv-word">Preview:</span> <strong>${esc(shortDate(preview))}</strong></span>
      <button type="button" data-pv="-1" aria-label="Previous day">${icon('left')}</button>
      <button type="button" data-pv="1" aria-label="Next day">${icon('right')}</button>
      <button type="button" data-pv="reset" title="Clear progress saved in preview mode">Reset</button>
      <button type="button" class="pv-exit" data-pv="exit" title="Back to today’s real date">Exit</button>`;
  }
  el.preview.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pv]');
    if (!b) return;
    const a = b.dataset.pv;
    closeCard();
    if (a === 'exit') {
      preview = null;
      try { const u = new URL(location.href); u.searchParams.delete('preview'); history.replaceState(null, '', u); } catch (err) { /* ignore */ }
      state = loadState();
      if (!state.unwrapped) { state.unwrapped = true; save(); }
      lastDay = today();
      renderAll(); drawGarland();
      toast('Back to the real date.');
      return;
    }
    if (a === 'reset') {
      state = { unwrapped: true, days: {} }; save();
      renderAll();
      toast('Preview progress cleared.');
      return;
    }
    preview = new Date(preview.getFullYear(), preview.getMonth(), preview.getDate() + Number(a));
    if (previewFromUrl) {
      try { const u = new URL(location.href); u.searchParams.set('preview', ymd(preview)); history.replaceState(null, '', u); } catch (err) { /* ignore */ }
    }
    lastDay = today();
    renderAll();
  });

  /* ------------------------------------------------------------ Events */
  el.grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.door');
    if (!btn) return;
    const n = +btn.dataset.day;
    if (n > today()) { lockedDoor(btn, n); return; }
    openCard(n, btn);
  });
  el.status.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    const n = +b.dataset.open;
    openCard(n, el.grid.querySelector(`[data-day="${n}"]`) || b);
  });
  el.modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closeCard(); return; }
    const nav = e.target.closest('[data-nav]');
    if (nav) { if (!nav.disabled) go(+nav.dataset.nav); return; }
    if (e.target.closest('#revealNow')) { if (cur && cur.scratch) cur.scratch.revealAll(); return; }
    if (e.target.closest('#revealAnswer')) { revealAnswer(); return; }
    const mk = e.target.closest('[data-mark]');
    if (mk) mark(mk.dataset.mark, mk);
  });
  let noteTimer = 0;
  el.card.addEventListener('input', (e) => {
    if (e.target.id !== 'note' || !cur) return;
    setDs(cur.n, { note: e.target.value });
    const meta = $('#noteMeta', el.card);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { if (meta) { meta.textContent = 'Saved'; meta.classList.add('saved'); } }, 350);
  });
  document.addEventListener('keydown', (e) => {
    if (el.modal.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeCard(); return; }
    const typing = e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName);
    if (!typing && cur && !cur.help && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { go(e.key === 'ArrowLeft' ? -1 : 1); return; }
    if (e.key === 'Tab') {
      const f = [...el.wrap.querySelectorAll('button:not(:disabled), textarea, [href], [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  function updateSoundBtn() {
    const on = Sound.enabled;
    el.sound.innerHTML = icon(on ? 'sound-on' : 'sound-off');
    el.sound.setAttribute('aria-pressed', String(on));
    el.sound.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
    el.sound.title = on ? 'Sound on' : 'Sound off';
  }
  el.sound.addEventListener('click', () => {
    Sound.setEnabled(!Sound.enabled);
    writeJSON(SOUND_KEY, Sound.enabled);
    if (Sound.enabled) Sound.ding();
    updateSoundBtn();
  });
  el.help.addEventListener('click', openHelp);
  el.rewrap.addEventListener('click', () => {
    state.unwrapped = false; save();
    window.scrollTo({ top: 0 });
    showIntro(true);
  });

  /* ------------------------------------------------------------ Clock */
  let lastDay = today();
  function tick() {
    const t = today();
    if (t !== lastDay) {
      const prev = lastDay;
      lastDay = t;
      renderAll();
      if (cur && !cur.help && !el.modal.hidden && !(cur.scratch && cur.scratch.started)) renderCard(cur.n);
      if (t > prev && t >= 1 && t <= N && !el.app.hidden) toast(`Door ${t} has just unlocked!`);
    }
    updateCountdowns();
  }

  /* ------------------------------------------------------------ Start */
  Snow($('#snow'));
  FX.init($('#fx'));
  paintStars();
  Sound.setEnabled(readJSON(SOUND_KEY) !== false);
  updateSoundBtn();
  renderAll();
  if (state.unwrapped) showApp(false); else showIntro();

  if (window.ResizeObserver) new ResizeObserver(() => drawGarland()).observe(el.board);
  else window.addEventListener('resize', drawGarland);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawGarland);
  setInterval(tick, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
})();
