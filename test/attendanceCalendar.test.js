import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarDays } from '../src/platform/calendar.js';

test('attendance calendar starts on Monday and retains leap day', () => {
  const february = calendarDays({}, 2024, 1, new Date(2024, 1, 15));
  assert.equal(february.filter(Boolean).length, 29);
  assert.deepEqual(february.slice(0, 3), [null, null, null]);
  assert.equal(february.at(-1).key, '2024-02-29');
});

test('attendance distinguishes study days, missed days, today, and future days', () => {
  const calendar = calendarDays({ '2026-12-11': 8, '2026-12-12': 0 }, 2026, 11, new Date(2026, 11, 12));
  const byDay = day => calendar.find(item => item?.day === day);
  assert.equal(byDay(11).done, true);
  assert.equal(byDay(11).count, 8);
  assert.equal(byDay(12).isToday, true);
  assert.equal(byDay(12).done, false);
  assert.equal(byDay(12).future, false);
  assert.equal(byDay(13).future, true);
  assert.equal(byDay(13).done, false);
});

test('six-row months and year boundaries keep every date in the selected month', () => {
  const november = calendarDays({}, 2026, 10, new Date(2026, 11, 12));
  assert.equal(november.length, 36);
  assert.equal(november.filter(Boolean).length, 30);
  const january = calendarDays({}, 2027, 0, new Date(2026, 11, 12));
  assert.ok(january.filter(Boolean).every(day => day.future && day.key.startsWith('2027-01-')));
});
