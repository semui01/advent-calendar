"""Score for the Advent Quiz Calendar film.

usage: python3 score.py frames/cues.json soundtrack.wav
Every time comes from cues.json (exported by film.cues), so each sound lands on its frame.
The palette follows the site's own Web Audio sounds (js/fx.js): a struck bell made of five
inharmonic partials, the "Jingle Bells" phrase (traditional, public domain) it plays when the lid
lifts, its chime, ding, whoosh and bonk, and band-passed noise for the scratch-off foil.
Key: C major. Bed: C → F → Am7 → Fmaj7 → Dm9 → G → C.
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sound import SR, Score, boom, curve, fft_filter, highpass, hz, mallet, noise, riser, tick, tt, whoosh  # noqa: E402

cues = json.load(open(sys.argv[1]))
dur = cues['dur']
phone = os.environ.get('VENUE') == 'phone' or cues.get('H', 1080) > cues.get('W', 1920)
sc = Score(dur, seed=24, profile='phone' if phone else 'speakers')
rng = np.random.default_rng(24)


def midi(m):
    return 440 * 2 ** ((m - 69) / 12)


def sbell(f, d=1.6):
    """The site's bell (fx.js bell()): partials 1, 2.01, 3, 4.17, 5.43, each decaying faster."""
    t = tt(d + .1)
    out = np.zeros(len(t))
    for m, a in [(1, 1), (2.01, .42), (3.0, .2), (4.17, .12), (5.43, .07)]:
        out += a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * 6.9 * (1 + m * .4) / d)
    return out * np.minimum(1, t / .006)


def sleigh(d=.25, bright=1.0):
    """A shake of sleigh bells: a cluster of tiny high bells plus a hiss."""
    t = tt(d)
    out = np.zeros(len(t))
    for _ in range(7):
        f = rng.uniform(2600, 7200) * bright
        t0 = rng.uniform(0, .03)
        k = (t >= t0)
        out += k * np.sin(2 * np.pi * f * (t - t0)) * np.exp(-np.maximum(0, t - t0) / rng.uniform(.03, .08)) * rng.uniform(.4, 1)
    h = highpass(noise(d), 5000) * np.exp(-t / .04)
    return out / 4 + .35 * h / (np.abs(h).max() + 1e-9)


def bandnoise(d, fc, q=.6):
    y = fft_filter(noise(d), lambda f: np.exp(-(np.log(f / fc) / q) ** 2))
    return y / (np.abs(y).max() + 1e-9)


def scratch(d, fc=2600):
    """One coin stroke over foil: grainy band-passed noise that swells with the stroke's speed."""
    t = tt(d)
    u = t / d
    speed = np.sin(np.pi * u) ** .8
    grain = .55 + .45 * np.abs(np.sin(2 * np.pi * 55 * t + 3 * np.sin(2 * np.pi * 7 * t)))
    return bandnoise(d, fc, .7) * speed * grain


def bonk():
    """fx.js bonk(): a triangle dropping 330 → 140 Hz in 0.16 s."""
    d = .25
    t = tt(d)
    f = 140 + (330 - 140) * np.exp(-t / .07)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tri = 2 / np.pi * np.arcsin(np.sin(ph))
    return tri * np.minimum(1, t / .01) * np.exp(-t / .06)


def crackle(d=.7, n=40):
    """Confetti: many tiny ticks thinning out."""
    out = np.zeros(int(d * SR))
    for _ in range(n):
        t0 = d * rng.random() ** 1.8
        tk = tick(rng.uniform(3000, 7000), .01, .0012) * rng.uniform(.2, 1) * (1 - t0 / d)
        i = int(t0 * SR)
        out[i:i + len(tk)] += tk[:len(out) - i]
    return out


# ---------------------------------------------------------------- bed
lid, tilt, expand, relay, unlock, flash = cues['lid'], cues['tilt'][0], cues['expand'][0], cues['write'][0] - .6, cues['unlock'], cues['flash']
bright = curve([(0, 500), (lid, 900), (lid + .8, 2400), (tilt, 1800), (expand, 1300), (relay, 1200), (unlock, 1800), (flash - .1, 2600), (flash, 3200), (dur, 1800)])
sc.chord(['C3', 'G3', 'C4', 'E4'], .05, lid + .3, bright, gain=.045)
sc.chord(['F2', 'F3', 'A3', 'C4', 'G4'], lid, tilt + .3, bright, gain=.05)
sc.chord(['A2', 'E3', 'G3', 'C4', 'E4'], tilt, expand + .3, bright, gain=.045)
sc.chord(['F3', 'A3', 'C4', 'E4'], expand, relay + .3, bright, gain=.042)
sc.chord(['D3', 'F3', 'A3', 'C4', 'E4'], relay, unlock + .2, bright, gain=.04)
sc.chord(['G2', 'D3', 'G3', 'B3', 'D4'], unlock, flash + .2, bright, gain=.042)
sc.chord(['C3', 'G3', 'C4', 'E4', 'G4', 'C5'], flash, dur + .2, bright, gain=.05, att=.05)

# ---------------------------------------------------------------- sleigh bells on a loose 8th-note pulse
for a, b, g in [(cues['land'] - .05, lid, .05), (tilt + .2, expand, .035), (cues['fin'] + .3, dur - .8, .04)]:
    k = 0
    tq = a
    while tq < b:
        acc = 1.0 if k % 2 == 0 else .55
        sc.add(sleigh(.22), tq + rng.uniform(-.006, .006), g * acc, rng.uniform(-.3, .3), rev=.25)
        tq += .25
        k += 1

# ---------------------------------------------------------------- 1 · the present
sc.add(boom(1.0, 90, 55, .18, .5), cues['land'], .16, rev=.2)                    # the gift lands in the snow
w0, w1 = cues['wiggle']
for k, q in enumerate([.18, .36, .55, .73]):                                      # the wiggle
    sc.add(tick(900 + 200 * (k % 2), .03, .008), w0 + q * (w1 - w0), .1 * (1 - .15 * k), -.3 + .2 * k, rev=.2)
u = cues['untie']
sc.add(whoosh(.55, 300, 2600, q=.5, peak=.25), u, .22, rev=.2)                    # fx.js whoosh(): untie the ribbon
sc.add(sbell(midi(88), .9), u + .18, .06, .3, rev=.5)
q = .19                                                                           # fx.js jingle(): the lid lifts
for m, beat in [(76, 0), (76, 1), (76, 2), (76, 4), (76, 5), (76, 6), (76, 8), (79, 9), (72, 10), (74, 11.5), (76, 12)]:
    sc.add(sbell(midi(m), 1.5), lid + beat * q, .13, -.25 + .5 * beat / 12, rev=.45)
sc.add(crackle(.8, 60), cues['burst'], .09, 0, rev=.3)                            # confetti
e0, e1 = cues['emerge']
sc.add(whoosh(e1 - e0, 220, 1400, q=.6, peak=.6), e0, .14, rev=.4)               # the board rises
for i, tl in enumerate(cues['lights']):                                           # garland lights switch on
    sc.add(tick(5200 + 140 * (i % 6), .012, .0016), tl, .035, -.6 + 1.2 * i / len(cues['lights']))
for k, nt in enumerate(['C6', 'E6', 'G6']):                                       # the title
    sc.add(sbell(hz(nt), 2.2), cues['title'] + .06 * k, .055, -.2 + .2 * k, rev=.6)

# ---------------------------------------------------------------- 2 · twenty-four doors
t0, t1 = cues['tilt']
sc.add(whoosh(t1 - t0, 1600, 500, q=.6, peak=.4), t0, .12, rev=.3)
scale = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6']
for tp, day, x in zip(cues['pops'], cues['popDays'], cues['popX']):
    pan = max(-.8, min(.8, -.6 + 1.2 * (x - .4) / .5))   # the 9:16 frame is narrower
    deg = (day - 1) // 2
    milestone = day in (1, 24)
    sc.add(mallet(hz(scale[deg]), .6, .16), tp, .16 if milestone else .1, pan, rev=.4)
    sc.add(tick(4600, .008, .0015), tp, .035, pan)
sc.add(sbell(midi(88), 1.2), cues['today'], .07, -.3, rev=.5)                     # fx.js ding(): today's door
sc.add(sbell(midi(95), 1.2), cues['today'] + .07, .04, -.3, rev=.5)

# ---------------------------------------------------------------- 3 · scratch the foil
a, b = cues['expand']
sc.add(whoosh(b - a + .1, 400, 2400, q=.5, peak=.5), a - .05, .16, .2, rev=.25)
sc.add(tick(2600, .03, .006), cues['coin'], .12, .3, rev=.2)                      # the coin touches down
for i, (s0, s1) in enumerate(cues['strokes']):
    sc.add(scratch(s1 - s0 + .02, 2400 + 500 * (i % 3)), s0, .16, (.4 if i % 2 else -.4) * .6, rev=.12)
c = cues['clear']
for k, m in enumerate([79, 83, 86, 91]):                                          # fx.js chime(): revealed
    sc.add(sbell(midi(m), 1.9), c + k * .085, .12, -.2 + .15 * k, rev=.5)
sc.add(crackle(.6, 40), c, .07, 0, rev=.3)

# ---------------------------------------------------------------- 4 · guess today, answer tomorrow
w0, w1 = cues['write']
d = w1 - w0
pen = bandnoise(d, 4800, .5) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 6.5 * tt(d)))) * np.minimum(1, tt(d) / .05) * np.minimum(1, (d - tt(d)) / .08)
sc.add(pen, w0, .05, -.2, rev=.1)
sc.add(tick(1800, .04, .008), cues['lockIn'], .1, .1, rev=.3)
f = cues['flip']
sc.add(whoosh(.3, 900, 3500, q=.5, peak=.4), f, .08, .2, rev=.2)                   # the night turns over
sc.add(sbell(hz('A5'), 1.0), f + .2, .05, .3, rev=.5)
sc.add(sbell(hz('E6'), 1.2), f + .32, .05, .35, rev=.5)
sc.add(tick(3800, .02, .004), unlock, .12, rev=.2)                                 # the lock opens
sc.add(sbell(midi(88), 1.2), unlock + .02, .1, .1, rev=.5)
sc.add(sbell(midi(95), 1.2), unlock + .09, .06, .1, rev=.5)
sc.add(tick(2200, .03, .006), cues['ask'], .06, rev=.2)
p = cues['press']
sc.add(tick(1500, .04, .01), p, .14, .1, rev=.2)                                   # "Got it"
for k, m in enumerate([79, 83, 86, 91]):
    sc.add(sbell(midi(m), 1.9), p + .04 + k * .085, .1, .1 + .1 * k, rev=.5)
sc.add(crackle(.5, 30), p, .06, .2, rev=.3)
s0, s1 = cues['star']
for k, nt in enumerate(['C6', 'D6', 'E6', 'G6', 'A6', 'C7']):                    # the star flies to the score
    sc.add(sbell(hz(nt), .8), s0 + k * (s1 - s0) / 6, .035, .2 + .1 * k, rev=.5)
sc.add(sbell(hz('C7'), 1.4), cues['bump'], .08, .7, rev=.5)
sc.add(tick(3000, .02, .004), cues['bump'], .1, .7)

# ---------------------------------------------------------------- 5 · no peeking
a, b = cues['close']
sc.add(whoosh(b - a + .15, 2400, 500, q=.5, peak=.35), a, .15, .1, rev=.25)
sc.add(sbell(hz('G6'), 1.0), cues['swing'][0] + .1, .05, -.3, rev=.5)             # door 1 swings open
a, b = cues['pan']
sc.add(whoosh(b - a + .1, 500, 1800, q=.55, peak=.5), a, .14, .3, rev=.25)
sc.add(bonk(), cues['shake'], .3, .3, rev=.25)                                     # fx.js bonk(): locked

# ---------------------------------------------------------------- 6 · end card
sc.add(riser(.9), flash - .9, .2, rev=.3)
sc.add(boom(2.0, 80, 46, .6), flash, .4, rev=.4)
fin = cues['fin']
for m, beat in [(76, 0), (79, 1), (72, 2), (74, 3.5), (76, 4)]:                    # "jingle all the way"
    sc.add(sbell(midi(m), 1.8), fin + .15 + beat * .19, .12, -.3 + .15 * beat, rev=.55)
for k, m in enumerate([72, 76, 79, 84]):
    sc.add(sbell(midi(m), 2.4), cues['url'] + .04 * k, .06, -.2 + .15 * k, rev=.7)

sc.write(sys.argv[2])
