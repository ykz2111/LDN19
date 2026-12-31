import test from 'node:test';
import assert from 'node:assert/strict';
import { HOMES, MEMORIES, SAMPLE, Tuesday, clock, readPlan, timetable, validTimes } from '../src/tuesdayPlan.js';

test('accepts ordered 24-hour times and rejects missing or malformed plans', () => {
  assert.equal(validTimes(SAMPLE), true);
  assert.equal(validTimes(null), false);
  assert.equal(validTimes({ ...SAMPLE, start: '01:59' }), false);
  assert.equal(validTimes({ ...SAMPLE, lunch: SAMPLE.start }), false);
  assert.equal(validTimes({ ...SAMPLE, study: '24:00' }), false);
});

test('loads only known editable fields and falls back safely for corrupt plans', () => {
  const plan = readPlan(JSON.stringify({ ...SAMPLE, mate: '  Alex  ', note: '  tea after class  ', extra: 'ignored' }));
  assert.equal(plan.mate, 'Alex');
  assert.equal(plan.note, 'tea after class');
  assert.equal(Object.hasOwn(plan, 'extra'), false);
  assert.equal(readPlan('{broken'), SAMPLE);
  assert.equal(readPlan(JSON.stringify({ ...SAMPLE, home: 'unknown hall' })), SAMPLE);
});

test('builds the selected sequence with a room-specific saved seat', () => {
  const plan = { ...SAMPLE, home: 'scape-bronze-studio', room: 'B2', start: '11:15', lunch: '13:00', study: '14:30', finish: '17:00' };
  const rows = timetable(plan);
  assert.deepEqual(rows.map(row => row.id), ['wake', 'seminar', 'lunch', 'study', 'home']);
  assert.equal(rows[0].title, HOMES[plan.home]);
  assert.equal(rows[1].title, plan.module);
  assert.equal(rows[1].zone, 'Seminar B2');
  assert.equal(rows[1].at, 675);
  assert.equal(rows[1].seat.x, 8);
  assert.equal(rows[1].seat.s, 15.25);
  assert.equal(rows[2].at, 780);
  assert.equal(rows[3].at, 870);
  assert.equal(rows[4].at, 1020);
  assert.equal(Object.hasOwn(MEMORIES, plan.memory), true);
});

test('seating advances the day at the scheduled time and records the group message once', () => {
  const day = new Tuesday(SAMPLE);
  assert.equal(day.minute, 500);
  assert.equal(day.messages[0].at, '08:20');
  const wrongRoom = { activeId: 'westminster', currentZone: 'M35', x: 0, s: 0 };
  assert.equal(day.sit(wrongRoom), false);
  const seminar = day.next;
  const room = { activeId: seminar.room, currentZone: seminar.zone, x: seminar.seat.x, s: seminar.seat.s };
  assert.equal(day.sit(room), true);
  assert.equal(day.minute, 600);
  assert.equal(day.messages.at(-1).at, '10:00');
  assert.equal(day.seated, true);
  assert.equal(day.finishSession(), true);
  assert.equal(day.next.id, 'lunch');
  assert.equal(day.minute, 750);
  assert.equal(day.messages.at(-1).body, 'café on 2? I’ll grab us a table');
  assert.equal(day.finishSession(), false);
});

test('keeps weather and evening as illustrative clock cues and stops at completion', () => {
  const day = new Tuesday(SAMPLE);
  assert.equal(day.weather, 'Overcast');
  assert.equal(day.evening, false);
  day.advance(6, true);
  assert.equal(clock(day.minute), '08:23');
  day.minute = 16 * 60;
  assert.equal(day.evening, false);
  day.minute = 16 * 60 + 15;
  assert.equal(day.evening, true);
  assert.equal(day.weather, 'Rain');
  day.index = day.rows.length;
  const before = day.minute;
  day.advance(60, false);
  assert.equal(day.minute, before);
  assert.equal(day.complete, true);
});
