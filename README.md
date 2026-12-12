# Space Vocabulary

Learn English vocabulary through a space adventure game, built with Phaser 3, JavaScript, and Vite.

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
