import test from 'node:test';
import assert from 'node:assert/strict';
import { asteroidLayout } from '../src/asteroids/layout.js';

test('ship and defense line leave room for the answer dock across screen sizes', () => {
  for (const [width,height] of [[360,640],[390,844],[1118,901],[1536,686],[844,390]]) {
    const { shipY, defenseY } = asteroidLayout(width,height);
    assert.ok(defenseY > 145, 'keep an open flight area below the controls');
    assert.ok(shipY > defenseY);
    const dockTop = height - (height < 560 ? 121 : width <= 720 ? 160 : 170);
    assert.ok(shipY + 40 <= dockTop, 'ship must stay above the input panel');
  }
});
