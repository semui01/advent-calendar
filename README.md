# Advent Quiz Calendar

A festive quiz advent calendar for the web. It opens as a wrapped present: untie the ribbon and lift the lid to reveal the calendar. Behind each of the 24 doors is a foil scratch card with that day's puzzle.

- **One door a day.** Door 1 opens on 1 December. A door can only be scratched on or after its own date. Tapping a future door just gives a "no peeking!" message.
- **Scratch to reveal.** Rub off the gold foil with a finger or mouse. There's also a "Reveal it" button for keyboard and screen-reader users.
- **Answers arrive the next day.** Write your guess on the card. The next day the answer is revealed, and you can mark whether you got it to collect a star.
- **Catch up any time.** Doors from earlier days stay open.
- Progress, guesses and stars are saved in each visitor's own browser. Nothing is sent anywhere.

It's plain HTML, CSS and JavaScript with no build step and no dependencies, apart from three Google Fonts.

## Adding puzzles

All the content lives in **`js/quizzes.js`**. Each door is keyed by its day number:

```js
5: {
  title: 'Short name for the door',
  question: 'The question text',
  answer: 'The answer',
  explanation: 'Optional: why that is the answer.',
},
```

Multi-part puzzles use `parts` (shown as (a), (b), (c)…), an optional `followUp` line, and `partAnswers`. Door 4 is an example. You can also add `details`, a list of extra lines shown under the answer (see door 2).

You can add puzzles at any time before their day. Visitors never see a door early, and their saved progress is kept when the file changes. If a door's date arrives before its puzzle has been added, visitors see "the elves are still wrapping this one" and can scratch it once you add it.

Text is shown exactly as written, with no HTML or Markdown, so characters like `*` are safe to use.

## Testing a date

While `allowPreview` is `true` in `js/quizzes.js`, add `?preview=YYYY-MM-DD` to the address to see the calendar as it will look on that day:

```
index.html?preview=2026-12-04
```

A small bar at the bottom lets you step a day back or forward, reset the preview progress, or exit. Preview mode saves progress separately, so testing never touches the real calendar.

Before sharing the link with the family, set `allowPreview: false` so nobody can use it to peek ahead.

## Publishing with GitHub Pages

1. On GitHub, open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, pick the branch with these files and the `/ (root)` folder, and save.
3. After a minute or so the calendar is live at `https://<your-user>.github.io/advent-calendar/`.

Editing `js/quizzes.js` on GitHub (the pencil icon) and committing will update the live site within a few minutes.

## Running it locally

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server
```

## Changing the dates

In `js/quizzes.js`, change `startDate` (when door 1 opens) and `totalDays`. The mixed-size door layout is tuned for 24 doors. Any other number uses a simple shuffled grid.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page structure, icons and the snowy scenery |
| `css/styles.css` | All styling and animation |
| `js/quizzes.js` | **Puzzle content and settings: the file to edit** |
| `js/app.js` | Calendar logic: dates, doors, cards, answers, saved progress |
| `js/scratch.js` | The scratch-off foil |
| `js/fx.js` | Falling snow, confetti, sparkles and the synthesised bell sounds |

A note on peeking: answers sit in `js/quizzes.js` as plain text, so someone who opens the page source could read them. For a family quiz that's usually fine. If not, add each answer only once its puzzle's day has passed.
