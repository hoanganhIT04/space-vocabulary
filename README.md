# Lingo Orbit

A bright Vietnamese English-learning website built with JavaScript, Vite, and the existing Phaser mini games.

## Learning website

- `#/learn`: learning paths for General English, TOEIC, and IELTS; General English has eight beginner units and 32 lesson nodes; TOEIC and IELTS retain their vocabulary paths and have a separate practice bank.
- `#/lesson/:id`: interactive vocabulary questions, typed answers, immediate feedback, results, XP, and sequential lesson unlocking.
- `#/review`: saved words, mistakes, next-day review, and self-assessed flashcard sessions. A mistake requires two later correct reviews to leave the practice list.
- `#/dictionary`: English/Vietnamese search (including Vietnamese without accents), track/topic/level filters, pronunciation, examples, bookmarks, and pagination.
- `#/games`: the existing asteroid, scrambling, matching, exploration, and listening games. Asteroids, scrambling, and listening support the selected word bank; matching and exploration retain their original illustrated vocabulary.
- `#/profile`: editable display name, independent course progress, seven-day activity, streak, achievements, daily goals, and game audio preferences.

The layout includes desktop side navigation and a mobile bottom navigation bar. The learning dashboard pairs the current unit with a monthly attendance calendar and study streak. Shared dropdowns support keyboard navigation and render their option menus as part of the same control. Phaser loads only when a game is opened, and its loop and music stop when returning to the website.

Interface icons use Font Awesome Free 6.7.2 by Fonticons, Inc. ([CC BY 4.0](https://fontawesome.com/license/free)). Vocabulary illustrations inside the original visual matching/exploration games remain learning content.

### Learning content and future backend

This version works without a backend or sign-in. The original vocabulary and saved progress are retained. Downloadable source packs add English–Vietnamese dictionary lookup, CEFR vocabulary, topic words, sentence pairs, open curricula, and community TOEIC/IELTS practice. Practice results report correct answers rather than predicted exam scores.

- `src/platform/data.js` centralizes the core courses and loads the normalized vocabulary pack. `src/platform/curriculum.js` contains the authored beginner micro-lessons; the static library is generated in `public/content/`.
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

Install Node.js 20.19+ (or a current LTS version) and npm, then run:

```sh
npm ci
npm run dev
```

`npm ci` automatically downloads all five pinned [data v1.0.0 packs](https://github.com/hoanganhIT04/space-vocabulary/releases/tag/data-v1.0.0), verifies SHA256, and extracts the learning library and media. The initial download is about **1.95 GB**; allow roughly **5 GB of free disk space** for packages, extracted data, and dependencies (more for a production build). No Python, GitHub account, or access token is needed for this setup. Wait for `[data] All 5 packs ready` before starting the game.

Later installs and launches reuse the installed files without contacting GitHub. If a file is missing, setup repairs its pack from the verified ZIP cache in `data/packages/`. Interrupted downloads resume automatically; rerun `npm ci` or `npm run data:setup` after a network failure. `npm run dev` and `npm run build` also check the data before starting. `npm start` is an alias for the development server.

Open http://127.0.0.1:5173 in your browser.

To reinstall all packs from cache, use `npm run data:setup -- --repair`. For code-only CI jobs, `npm ci --ignore-scripts` skips setup; run `npm run data:setup` before serving or building with the full library. An explicit `LINGO_SKIP_DATA=1` environment variable skips the data hooks when working on code only.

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


## Downloadable learning library

See [data/README.md](data/README.md) for the source registry, pinned snapshots, licenses, import reports, and Release packaging.

```sh
npm run data:fetch
npm run data:fetch:video
npm run data:import
npm run data:validate
```

- `#/practice`: TOEIC/IELTS reading and listening drills, retrying mistakes, and writing/speaking prompts with saved drafts.
- `#/resources`: archived VOA lessons with local media, ESOL workbook chapters and Wikibooks material.
- `#/sources`: source credits and original license notices.
- `#/dictionary`: lazy-loaded full dictionary with per-shard definitions, Tatoeba examples and WordNet related words.

Raw downloads, generated packs, media and build output are ignored by Git. Attach the ZIPs created by `npm run data:pack` to a GitHub Release, or regenerate the library from source. Build with `npm run build` after installing/importing packs to include those static resources in `dist/`.

Prebuilt data packs: [Learning data v1.0.0](https://github.com/hoanganhIT04/space-vocabulary/releases/tag/data-v1.0.0). `npm ci` installs all five ZIPs automatically using the pinned URLs, sizes, file counts, and SHA256 checksums in `data/releases/data-v1.0.0.json`. See `data/README.md` for manual installation or rebuilding from source.
