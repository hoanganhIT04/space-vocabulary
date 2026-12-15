import test from 'node:test';
import assert from 'node:assert/strict';
import { explorerLayout } from '../src/minigames/explorerLayout.js';

test('explorer targets stay separated and inside the island at phone and desktop sizes', () => {
  for (const [width, height] of [[360,640], [390,844], [1118,901], [1536,686], [844,390]]) {
    const layout = explorerLayout(width, height);
    assert.equal(layout.objects.length, 7);
    assert.ok(layout.bottom < height);
    for (const [index, point] of layout.objects.entries()) {
      assert.ok(point.x - 31 >= layout.left && point.x + 31 <= layout.right);
      assert.ok(point.y - 31 >= layout.top && point.y + 31 <= layout.bottom);
      for (const other of layout.objects.slice(index + 1)) assert.ok(Math.hypot(point.x - other.x, point.y - other.y) > 68);
      assert.ok(Math.hypot(point.x - layout.player.x, point.y - layout.player.y) > 42, 'spawning must not answer a quest');
    }
  }
});
