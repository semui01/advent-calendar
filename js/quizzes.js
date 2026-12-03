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
  // Off, so nobody can peek ahead. Set to true to test any day by adding
  // ?preview=2026-12-05 to the address (remember to switch it off again).
  allowPreview: false,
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

  5: {
    title: 'Who?',
    question: 'If India = 1, Victor = 5, X-Ray = 10, Lima = 50, Charlie = 100 and Delta = 500, who = 1000?',
    answer: 'Mike',
    explanation:
      'They are Roman numerals spelled in the NATO phonetic alphabet: I, V, X, L, C, D… and M (Mike) is 1000.',
  },

  6: {
    title: 'Where next?',
    question: 'What follows Vienna, Brussels, Prague, Copenhagen, Tallinn, Helsinki, Athens, ?',
    answer: 'Budapest',
    explanation:
      'They are the capitals of Austria, Belgium, Czechia, Denmark, Estonia, Finland and Greece: one country for each letter A to G. Next comes H for Hungary.',
  },

  7: {
    title: 'Concealed animal',
    question:
      'Here is a list of animals. But which other animal is hiding? RACCOON, PARROT, LEMMING, KOOKABURRA, AARDVARK, LINNET, OTTER',
    answer: 'Cormorant',
    explanation:
      'Read the doubled letters in order: raCCOOn, paRRot, leMMing, kOOkabuRRa, AArdvark, liNNet, oTTer gives C-O-R-M-O-R-A-N-T.',
  },

  8: {
    title: 'Letter sequence',
    question: 'What is the next entry in each of the following sequences?',
    parts: ['M, V, E, M, J, S, U, ?', 'E, Z, D, V, F, S, S, A, N, Z, ?'],
    partAnswers: ['N', 'E'],
    answer: 'N (Neptune) and E (Elf)',
    explanation:
      '(a) is the planets from the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune. (b) is counting in German: eins, zwei, drei, vier, fünf, sechs, sieben, acht, neun, zehn, elf.',
  },

  9: {
    title: 'Sums',
    question: 'Black × (Pink + Blue + Brown + Green + Yellow + Red) = ?',
    answer: '147',
    explanation:
      'They are snooker balls: 7 × (6 + 5 + 4 + 3 + 2 + 1) = 7 × 21 = 147, the maximum break.',
  },

  10: {
    title: 'Missing and not missing',
    question: 'Eric, Graham, John, Michael, Terry. Which name is both missing and not missing?',
    answer: 'Terry',
    explanation:
      'They are the Monty Python team: Eric Idle, Graham Chapman, John Cleese, Michael Palin… and two Terrys, Terry Jones and Terry Gilliam. One Terry is listed, the other is missing.',
  },

  11: {
    title: 'Missing word',
    question: 'What word is missing: AAGKN, ABBIRT, EEEORY, EGGIRT, EGILPT, LOW, OOR',
    answer: 'HOOP (Pooh)',
    explanation:
      'Each is a Winnie-the-Pooh character with its letters in alphabetical order: Kanga, Rabbit, Eeyore, Tigger, Piglet, Owl, Roo. Missing is Pooh himself: HOOP.',
  },

  12: {
    title: 'Friends in other countries',
    question:
      'Gary has friends in countries all around the world including Argentina, Denmark, Russia, Sudan and the United States. Which country is Gary in?',
    answer: 'Hungary',
    explanation:
      'Each friend is hiding in their country: argenTINA, denMARK, RUSSia, suDAN, uniTED States. Gary is in HunGARY.',
  },

  13: {
    title: 'Musical plant?',
    question:
      'Musically, what kind of plant is usually seen in two forms? Single: most often for C and S. Double: most often for B and O.',
    answer: 'A reed',
    explanation:
      'Single-reed instruments include the Clarinet and Saxophone; double-reed instruments include the Bassoon and Oboe.',
  },

  14: {
    title: 'How many people?',
    question:
      'If 1 person can be considered LONELY, but 2 people are a NETWORK, how many do you need for them to become THREATENING?',
    answer: '10',
    explanation: 'Each word hides a number: lONEly, neTWOrk, threaTENing.',
  },

  15: {
    title: 'Fill in the blanks',
    question: 'Fill in the blanks: ? was a rolling stone, ? beach, ? California, ? in the jar, ? and ?',
    answer: 'Papa, Echo, Hotel, Whiskey, Romeo and Juliet',
    explanation: 'They are song titles that start with words from the NATO phonetic alphabet:',
    details: [
      'Papa Was a Rollin’ Stone (The Temptations)',
      'Echo Beach (Martha and the Muffins)',
      'Hotel California (Eagles)',
      'Whiskey in the Jar (Thin Lizzy)',
      'Romeo and Juliet (Dire Straits)',
    ],
  },

  16: {
    title: 'Game scores',
    question: 'If Monopoly scores 15 and Cluedo scores 9, which board game scores 14?',
    answer: 'Scrabble',
    explanation:
      'Add up the Scrabble tile values of each name. M3 O1 N1 O1 P3 O1 L1 Y4 = 15, C3 L1 U1 E1 D2 O1 = 9, and S1 C3 R1 A1 B3 B3 L1 E1 = 14.',
  },

  17: {
    title: 'Odd one out',
    question: 'Which is the odd one out: Romeo, Two Zero, Brown, Force, Liverpool',
    answer: 'Liverpool',
    explanation:
      'Each pairs with a NATO alphabet word: Alfa Romeo, Bravo Two Zero, Charlie Brown, Delta Force… and Liverpool Echo. Liverpool is the only one where the NATO word comes after it.',
  },

  18: {
    title: 'Literature',
    question: 'Whose works include:',
    parts: ['OT, ACC, TOCS, ATOTC', 'ASIS, TSOF, THOTB, TVOF', 'S, VB, DAF, AHOD'],
    partAnswers: ['Charles Dickens', 'Arthur Conan Doyle', 'Evelyn Waugh'],
    answer: 'Dickens, Conan Doyle and Waugh',
    details: [
      'Oliver Twist, A Christmas Carol, The Old Curiosity Shop, A Tale of Two Cities',
      'A Study in Scarlet, The Sign of Four, The Hound of the Baskervilles, The Valley of Fear',
      'Scoop, Vile Bodies, Decline and Fall, A Handful of Dust',
    ],
  },

  19: {
    title: 'One way or another',
    question:
      'Solve these one-dimensional anagrams: Salty Sherry, Rain on Hall, Alpine Yam, A Lazy Mink, I Insult Solomon',
    answer: 'The members of One Direction',
    details: [
      'Salty Sherry = Harry Styles',
      'Rain on Hall = Niall Horan',
      'Alpine Yam = Liam Payne',
      'A Lazy Mink = Zayn Malik',
      'I Insult Solomon = Louis Tomlinson',
    ],
  },

  20: {
    title: 'Who? Part two',
    question: 'If Hart = 1, Ought = 2, Twee = 3, Bake = 4 and 6, then what number is Coy?',
    answer: '7',
    explanation:
      'They are hidden in the actors who played Doctor Who: William HARTnell (1), Patrick TrOUGHTon (2), Jon PerTWEE (3), Tom and Colin BAKEr (4 and 6)… and Sylvester McCOY was the 7th Doctor.',
  },

  21: {
    title: 'Rooms',
    question: 'If Study ↔ Kitchen, then Conservatory ↔ ?',
    answer: 'Lounge',
    explanation:
      'On the Cluedo board, secret passages link opposite corners: the Study to the Kitchen, and the Conservatory to the Lounge.',
  },

  22: {
    title: 'Odd one out, part two',
    question: 'Which of the following words is the odd one out? CHAT, COMMENT, DIRE, ELF, FORT, MANGER, PAIN, POUR',
    answer: 'ELF',
    explanation:
      'All the others are also French words: chat (cat), comment (how), dire (to say), fort (strong), manger (to eat), pain (bread), pour (for). Elf isn’t French, though it is German for eleven.',
  },

  23: {
    title: 'A question to put you to sleep',
    question: 'Find a whole number which, when spelled out, has its letters in alphabetical order.',
    answer: 'Forty',
    explanation: 'F, O, R, T, Y are in alphabetical order. And forty winks will put you to sleep!',
  },

  24: {
    title: 'A round of drinks',
    question: 'What could follow Mojito, Eggnog, Riesling, Lemonade, Ouzo, ?',
    answer: 'Anything starting with T, such as Tequila or Tea',
    explanation: 'The first letters spell M-E-R-L-O-T, which is one more drink for Christmas Eve. Cheers!',
  },

  /* ---- To add or change a door, copy any entry above, keep the comma
          between entries, and remember: text is shown exactly as written. ---- */
};
