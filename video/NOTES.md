# Advent Quiz Calendar: the film

A 24-second, 1920×1080, 60 fps motion-graphics video of the site
https://semui01.github.io/advent-calendar/, made from this repository's own source.
It is a deterministic canvas film (`film.html`) rendered frame by frame in headless Chromium,
with a score synthesised in numpy (`score.py`) from the film's own cue times.

The live URL was not reachable from the build machine (network policy), so the site was served
locally from this repository (the same files GitHub Pages serves) and screenshotted with Playwright.

## Rebuild

```bash
cd video
./build.sh /tmp/frames advent-quiz-calendar.mp4        # ~5–10 min; writes the MP4, a poster and check sheets
DRAFT=1 ./build.sh /tmp/draft draft.mp4                # ~1.5 min preview with every check
node tools/stills.mjs --every 0.5 --sheet sheet.jpg     # contact sheet
```

Open `film.html` in a browser for a live preview (space = play/pause, ←/→ = step a frame).
Needs Node 18+, Playwright with Chromium, ffmpeg and Python 3 with numpy. Fonts are vendored in `fonts/`.

## Storyboard as built

| # | Time (s) | Visual | On-screen text | Transition out | Sound |
|---|---|---|---|---|---|
| 1 | 0–3.2 | Snowy night (the site's sky, stars, moon, hills, cottage, falling snow). The red gift drops into place, its tag swings, it wiggles. The ribbon slides off, the bow pops away and the tag falls. | "Special delivery!" · "From the North Pole." · tag "To: you / love, the elves" | The lid flies off, light rays and confetti burst from the box | Sleigh bells, a soft landing thump, wiggle taps, the site's untie whoosh |
| 2 | 3.2–6.6 | The crimson board rises out of the box. Garland lights switch on and the title reveals. | "Christmas 2026" · "Advent Quiz Calendar" · "A puzzle behind every door." | The camera tilts down to the doors | The site's Jingle Bells phrase on its bell sound, confetti crackle, light ticks, a bell chord on the title |
| 3 | 6.6–10.2 | The 24 foil doors pop into the site's real mixed-size layout in date order, accelerating. A date counter runs 1 → 24 December. Door 1 gets its "Today" glow. | "24 doors, one a day." · counter "n December" · flag "Today" | The scratch card grows out of door 1 (as the site's dialog does) | One mallet note per door, rising; the site's ding on "Today" |
| 4 | 10.2–13.5 | Card "Door 1 · Tuesday 1 December". A gold coin scratches the foil in strokes and flecks fly. The foil clears to a big "?" with confetti. | "Scratch the foil." | The card re-lays itself out | Scratch noise per stroke; the site's chime on the reveal |
| 5 | 13.5–18.2 | A guess is handwritten, then a locked panel appears. The moon sets, the sun rises and the date turns to "Wed 2 Dec". The lock opens, "Did you get it?" appears, "Got it" is pressed and a star flies to the score (0 → 1). | "Guess today, answer tomorrow." · "I know this one!" · "Did you get it?" · "Got it" · "Not this time" | The card shrinks back into door 1, whose foil swings open to show "Solved" | Pen scratching, page-turn swish, the site's ding on unlock, chime and a rising bell run for the star |
| 6 | 18.2–21.2 | The camera pans to door 24, which shakes on its lock. | "No peeking!" | A gold bloom from door 24 | The site's bonk, a riser |
| 7 | 21.2–24 | End card: the whole calendar ready for tomorrow, door 1 glowing "Today". Holds 1.7 s once complete. | "Door 1 opens 1 December." · semui01.github.io/advent-calendar | — | A boom, then "jingle all the way" on bells and a C-major arpeggio on the link |

## Every on-screen fact, and where it comes from

| On screen | Source in this repo |
|---|---|
| "Special delivery!", "From the North Pole." (shortened from "Something has arrived for you from the North Pole.") | `index.html` intro |
| Gift tag "To: you / love, the elves" | `index.html` `.tag-card` |
| "Christmas 2026", "Advent Quiz Calendar", "A puzzle behind every door." | `index.html` board header, `js/quizzes.js` `title` |
| 24 doors, one a day, 1–24 December | `js/quizzes.js` `startDate: '2026-12-01'`, `totalDays: 24`; `js/app.js` (a door unlocks on its own date) |
| Door layout, sizes, foils (gold/silver/green/copper), icons and padlocks on future doors | `js/app.js` `LAYOUT_24`, `foilOf`, `ICONS`, `doorHTML`; `css/styles.css` `.foil-*`, `.is-future` |
| "Today" flag and glow on door 1 | `js/app.js` `door-flag`; `css/styles.css` `.is-today` |
| "Door 1 · Tuesday 1 December" | `js/app.js` `cardHead` (en-GB long date; 1 Dec 2026 is a Tuesday) |
| Gold foil with "Scratch here", coin cursor, flecks, auto-clear | `js/scratch.js` `paint()`, `css/styles.css` `.scratch-canvas` cursor |
| Answers arrive the next day; "Tue 1 Dec" → "Wed 2 Dec" | `README.md`, `js/app.js` `afterHTML` and `shortDate` |
| "Did you get it?", "Got it", "Not this time", the star score | `js/app.js` `answerHTML`, `renderScore` |
| "Solved" chip on an opened door | `js/app.js` `doorHTML` chips |
| "No peeking!" with a shake | `js/app.js` `lockedDoor` toast; `css/styles.css` `@keyframes shake` |
| semui01.github.io/advent-calendar | the published site |

Colours, gradients, the hills, pines, cottage, garland (same random seed), holly, star field (same seed)
and snow physics are ported from `css/styles.css`, `index.html` and `js/app.js` / `js/fx.js`. Fonts are
the site's own: Fraunces, Nunito and Caveat (SIL Open Font License, via Google Fonts).

## Choices and simplifications

- **No spoilers.** The scratched card shows a big "?" instead of door 1's puzzle, door 1's opened
  tile hides its title, and no answer appears anywhere. (Chosen by the user.)
- The guess "I know this one!" is illustrative, not a real answer.
- On the site, the next day shows "Reveal the answer", then the answer, then "Did you get it?". The film
  skips the answer step. Its moon-to-sun date panel stands in for the site's "The answer appears tomorrow"
  box.
- The gift drops into place at the start; on the site it is already sitting there.
- The two status tickets under the board title are left out. The star score pill is drawn above the dimmed
  backdrop so the star has somewhere to fly.
- Door 1 is used for the walkthrough. The end card shows the calendar fresh, as it will look on
  1 December, after a bloom transition.

## Score

Synthesised in `score.py` (numpy only). Key of C major; bed C → F → Am7 → Fmaj7 → Dm9 → G → C.
- The bell is the site's own five-partial bell (`js/fx.js`).
- The lid plays the site's "Jingle Bells" phrase (traditional, public domain), and the end card plays
  "jingle all the way".
- Door pops are pentatonic mallets that rise with the date.
- Also from the site: its whoosh, chime, ding and bonk.
- Sleigh bells play a loose eighth-note pulse in the outdoor scenes.

## Final check results (tools/check.py, full build)

- Video: 1920×1080, 60 fps, 24.000 s, H.264 CRF 15 + AAC 256k, 33.8 MB (`advent-quiz-calendar.mp4`).
  Render: 1440 frames, 4 motion-blur sub-frames (up to 10 in fast moves), 185 s on 4 cores.
- Picture: median luma 0.28; no grey washes flagged.
- Audio: −16.0 LUFS integrated, −2.9 dBTP true peak, LRA 5.5 LU. 9% of energy below 60 Hz and 19% below
  120 Hz, within the limits for laptop and TV speakers.
- Sync: all 24 door-pop sounds have a median offset of +0.0 ms from their frames (spread −2…+52 ms).
- Text: 27 elements and 54 words (2.3 words/s). Every element is sharp long enough to read, with no
  overlaps and nothing smaller than 15 px. The end card is complete 1.7 s before the last frame.
- Not verified: nobody has listened to the mix. It was checked by measurement only.
