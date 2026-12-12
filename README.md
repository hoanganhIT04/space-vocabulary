# Lingo Orbit

A bright Vietnamese English-learning website built with JavaScript, Vite, and the existing Phaser mini games.

## Learning website

- `#/learn`: learning paths for General English, TOEIC, and IELTS; each has three sample units and twelve lesson nodes.
- `#/lesson/:id`: interactive vocabulary questions, typed answers, immediate feedback, results, XP, and sequential lesson unlocking.
- `#/review`: saved words, mistakes, next-day review, and self-assessed flashcard sessions. A mistake requires two later correct reviews to leave the practice list.
- `#/dictionary`: English/Vietnamese search (including Vietnamese without accents), track/topic/level filters, pronunciation, examples, bookmarks, and pagination.
- `#/games`: the existing asteroid, scrambling, matching, exploration, and listening games. Asteroids, scrambling, and listening support the selected word bank; matching and exploration retain their original illustrated vocabulary.
- `#/profile`: editable display name, independent course progress, seven-day activity, streak, achievements, daily goals, and game audio preferences.

The layout includes desktop side navigation and a mobile bottom navigation bar. The learning dashboard pairs the current unit with a monthly attendance calendar and study streak. Shared dropdowns support keyboard navigation and render their option menus as part of the same control. Phaser loads only when a game is opened, and its loop and music stop when returning to the website.

Interface icons use Font Awesome Free 6.7.2 by Fonticons, Inc. ([CC BY 4.0](https://fontawesome.com/license/free)). Vocabulary illustrations inside the original visual matching/exploration games remain learning content.

### Mock data and future backend

This version works without a backend or sign-in. The original 128 general words are combined with 12 sample TOEIC words and 12 sample IELTS words. Exam tracks are vocabulary practice prototypes, not full exam courses or score assessments.

- `src/platform/data.js` centralizes course and example vocabulary content. Replace this data source with backend course/vocabulary responses later.
- `src/platform/store.js` centralizes profile, bookmarks, answers, XP, and course progress. Progress persists in localStorage under `lingo_orbit_v1`; this is the boundary for future account persistence.
- The existing `space_vocabulary_save_v1` game records are preserved. The game adapter in `src/platform/pages/games.js` forwards new word attempts and completed-game activity to the learning website.
- `src/platform/pages/` contains one module per page; `src/platform/main.js` handles routing, navigation, and the goal picker.

Progress is specific to this browser until backend account synchronization is added. Changing the learning track keeps each track's completed lessons.

## Features

- Type vocabulary answers to destroy asteroids, build combos, and defeat bosses.
- Practice Vietnamese-to-English, English-to-Vietnamese, and missing-letter challenges.
- Choose any of five independent mini-game rooms: asteroid shooting, word scrambling, pair matching, object exploration, and listening.
- Each room has instructions, replay, and its own high scores. There are no campaign unlocks.
- Study 128 vocabulary entries across eight topics and levels A1-B2.
- Review missed words and save progress locally in your browser.
- Handle accidental Vietnamese Telex input when typing English answers.

## Run locally

Install Node.js and npm, then run:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173 in your browser.

## Production build

```sh
npm run build
npm run preview
```

The production build is generated in `dist/`.

## Project structure

- `src/platform/`: learning website, shared UI, sample courses, and local progress.
- `src/scenes/`: arcade game scenes.
- `src/minigames/`: independent room controllers, vocabulary activities, scenes, and room records.
- `src/managers/`: vocabulary, scoring, audio, storage, and gameplay systems.
- `src/data/vocabularyData.js`: vocabulary dataset.
- `src/ui/` and `src/styles/`: interface and styles.
- `src/utils/telexGuard.js`: English input handling for Vietnamese Telex keyboards.

Progress is stored in the browser's localStorage.

A word is mastered after correct reviews on three different local calendar days since
the last mistake. Repeating answers on one day counts as practice. A wrong answer
returns the word to review. Older saves keep answer totals and campaign progress;
words without review dates start in the learning state.

Arcade results show correct answers, incorrect answers, and missed asteroids separately.
Overall accuracy is correct answers divided by all three counts combined; a session
with no answers starts at 0%.
