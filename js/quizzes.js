/* ==========================================================================
   ADVENT QUIZ CONTENT  ·  the only file you need to edit
   --------------------------------------------------------------------------
   • Each puzzle is keyed by its door number (1–24).
   • A door only unlocks on its own date, and its answer only appears the
     following day. So you can add puzzles here any time before their day.
     Visitors never see anything early, and their progress is kept when you
     update this file.
   • If a door's day arrives before you have added its puzzle, visitors see a
     friendly "the elves are still wrapping this one" note, and can scratch
     the door as soon as you add it.

   Fields for each puzzle
     title        short name, shown on the opened door          (required)
     question     the question text                 ┐ at least one
     parts        a list of sub-questions (a), (b)… ┘ of these two
     followUp     a final line shown after the parts            (optional)
     answer       the headline answer, revealed the next day
     partAnswers  answers to each part, in the same order       (optional)
     details      extra lines shown as a list under the answer  (optional)
     explanation  a sentence or two explaining the answer       (optional)

   Text is shown exactly as written: no HTML or Markdown needed.
   ========================================================================== */

window.ADVENT_CONFIG = {
  title: 'Advent Quiz Calendar',
  startDate: '2026-12-01', // door 1 opens on this date (YYYY-MM-DD)
  totalDays: 24,
  locale: 'en-GB',
  // While true, you can test any day by adding ?preview=2026-12-05 to the
  // address. Switch it to false once you're happy, so nobody can peek ahead.
  allowPreview: true,
};

window.ADVENT_QUIZZES = {
  1: {
    title: 'The early bird',
    question: 'What can be African, Emperor, Little or Macaroni?',
    answer: 'A penguin',
    explanation:
      'African, Emperor, Little and Macaroni are all species of penguin. The Little penguin is the smallest of them all, and the Macaroni is named after the flamboyant 18th-century “macaroni” dandies, thanks to its showy yellow crest.',
  },

  2: {
    title: 'Replace the stars',
    question: 'What is missing: Picture Menace, Khan Clones, ★ ★, Home Hope, Frontier Back.',
    answer: 'Spock Sith',
    explanation:
      'Take away the “Star” from Star Trek and Star Wars, then pair the last words of the films with the same number:',
    details: [
      'I · The Motion Picture + The Phantom Menace',
      'II · The Wrath of Khan + Attack of the Clones',
      'III · The Search for Spock + Revenge of the Sith',
      'IV · The Voyage Home + A New Hope',
      'V · The Final Frontier + The Empire Strikes Back',
    ],
  },

  3: {
    title: 'Calendar foods',
    question:
      'If we eat Fish on St David’s Day, Crab on US Independence Day and Goat on Christmas Day, what do we eat on Halloween?',
    answer: 'Scorpion',
    explanation:
      'Each date falls under a star sign: St David’s Day (1 March) is Pisces, the fish; 4 July is Cancer, the crab; 25 December is Capricorn, the goat; and Halloween (31 October) is Scorpio, the scorpion.',
  },

  4: {
    title: 'Don’t be hasty',
    parts: [
      'What is a 100th of a dollar called?',
      'Which county is known as the garden of England?',
      'What is the period of fasting that precedes Easter called?',
      'What has types including Bell, Frame and Oxygen?',
    ],
    followUp: 'What links these answers, and which author created these creatures?',
    partAnswers: ['Cent', 'Kent', 'Lent', 'Tent'],
    answer: 'They all end in “ent”: Ents, created by J. R. R. Tolkien',
    explanation:
      'Ents are the ancient tree-herders of Middle-earth in The Lord of the Rings, and “Don’t be hasty” is the favourite saying of their leader, Treebeard.',
  },

  /* ---- Copy this template for the next door, fill it in, and remove the
          comment marks. Remember the comma between entries. ----

  5: {
    title: '',
    question: '',
    answer: '',
    explanation: '',
  },

  */
};
