import test from 'node:test';
import assert from 'node:assert/strict';
import { buildExplorerZones, explorerResult, nearbyQuestItem } from '../src/minigames/ExplorerGame.js';
import { VOCABULARY_DATA } from '../src/data/vocabularyData.js';
const vocab = { allWords: VOCABULARY_DATA, storage: { getMissedWordIds: () => [] } };

test('both exploration zones always contain three findable targets and four decoys', () => {
  for (let attempt = 0; attempt < 30; attempt++) {
    const zones = buildExplorerZones(vocab);
    assert.equal(zones.length, 2);
    for (const zone of zones) {
      assert.equal(zone.quests.length, 3);
      assert.equal(zone.objects.length, 7);
      const ids = new Set(zone.objects.map((object) => object.word.id));
      assert.equal(ids.size, 7);
      assert.ok(zone.quests.every((quest) => ids.has(quest.word.id)));
    }
  }
});

test('exploration reports its own room session and awards the crystal only once', () => {
  const result = explorerResult({ session: { id: 8 }, score: 6 * 150 + 200,
    correctCount: 6, incorrectCount: 2, bonusCrystalCollected: true,
    startedAt: performance.now(), learnedWords: new Map(), missedWords: new Map() });
  assert.equal(result.sessionId, 8);
  assert.equal(result.score, 1100);
  assert.equal(result.accuracy, 75);
  assert.equal(result.level, undefined);
});

test('spawning on or walking past a decoy never counts as a wrong answer', () => {
  const bread = { word: { id: 'bread' }, zoneId: 1, container: { x: 100, y: 100 } };
  const river = { word: { id: 'river' }, zoneId: 1, container: { x: 300, y: 300 } };
  const quest = { word: river.word };
  assert.equal(nearbyQuestItem([bread, river], quest, { x: 100, y: 100 }, false), null);
  assert.equal(nearbyQuestItem([bread, river], quest, { x: 280, y: 300 }, false), river);
  river.zoneId = 2;
  assert.equal(nearbyQuestItem([river], quest, { x: 300, y: 300 }, false), null);
  assert.equal(nearbyQuestItem([river], quest, { x: 300, y: 300 }, true), river);
  river.collected = true;
  assert.equal(nearbyQuestItem([river], quest, { x: 300, y: 300 }, true), null);
});
