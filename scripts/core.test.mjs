import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathSet } from '../.test-dist/utils/mathGenerator.js';
import { generateMemoryTiles, MEMORY_DIFFICULTY_SPECS } from '../.test-dist/utils/memoryGenerator.js';
import {
  formatCountdownNL,
  formatDaysLabel,
  getNextTriggerDate,
  isAlarmLockedForEdits,
} from '../.test-dist/utils/alarmTime.js';
import {
  comparePhotoSignatures,
  computePhotoSignatureFromBase64,
} from '../.test-dist/utils/photoMatcher.js';
import { BUILT_IN_SOUNDS, synthesizeWavBase64 } from '../.test-dist/utils/soundSynthesizer.js';
import { createDefaultAlarm } from '../.test-dist/utils/defaults.js';

function evalDisplayExpr(expr) {
  const jsExpr = expr
    .replace(/×/g, '*')
    .replace(/−/g, '-')
    .replace(/(\d+)²/g, '($1*$1)');
  return Function(`"use strict"; return (${jsExpr});`)();
}

test('Math generator produces accurate answers across all difficulties including Hell Mode & 99 count', () => {
  const diffs = ['easy', 'normal', 'hard', 'very_hard', 'hell'];
  for (const diff of diffs) {
    const problems = generateMathSet(diff, 15);
    assert.equal(problems.length, 15);
    for (const p of problems) {
      assert.equal(evalDisplayExpr(p.expression), p.answer, `Mismatch for ${p.expression}`);
    }
  }
  const maxSet = generateMathSet('easy', 150);
  assert.equal(maxSet.length, 99);
});

test('Memory tile generator produces unique in-bounds indices', () => {
  for (const spec of Object.values(MEMORY_DIFFICULTY_SPECS)) {
    const tiles = generateMemoryTiles(spec.gridSize, spec.tilesToMemorize);
    assert.equal(tiles.length, spec.tilesToMemorize);
    assert.equal(new Set(tiles).size, spec.tilesToMemorize);
    for (const t of tiles) {
      assert.ok(t >= 0 && t < spec.gridSize * spec.gridSize);
    }
  }
});

test('Alarm scheduling & Prevent Last-Minute Edits lock window work accurately', () => {
  const now = new Date(2026, 11, 18, 6, 40, 0); // Friday 06:40
  const alarm = createDefaultAlarm({
    hour: 7,
    minute: 0,
    days: [1, 2, 3, 4, 5],
    enabled: true,
    lock: { preventLastMinuteEdits: true, lockWindowMinutes: 30 },
  });

  const next = getNextTriggerDate(alarm, now);
  assert.ok(next);
  assert.equal(next.getHours(), 7);
  assert.equal(next.getMinutes(), 0);
  assert.equal(formatCountdownNL(next, now), 'In 20m');
  assert.equal(formatDaysLabel(alarm.days), 'Weekdays');

  const locked = isAlarmLockedForEdits(alarm, false, 30, now);
  assert.equal(locked.locked, true);
  assert.equal(locked.minutesUntilAlarm, 20);

  const farNow = new Date(2026, 11, 18, 5, 0, 0); // 2 hours before
  const unlocked = isAlarmLockedForEdits(alarm, false, 30, farNow);
  assert.equal(unlocked.locked, false);
});

test('Photo signature matcher scores identical images as 1.0 and distinct images lower', () => {
  const imgA = Buffer.from('A'.repeat(2000) + '1234567890'.repeat(100)).toString('base64');
  const imgB = Buffer.from(
    Array.from({ length: 3000 }, (_, i) => (i * 37) % 256)
  ).toString('base64');

  const sigA = computePhotoSignatureFromBase64(imgA);
  const sigB = computePhotoSignatureFromBase64(imgB);

  assert.ok(comparePhotoSignatures(sigA, sigA) > 0.999);
  assert.ok(comparePhotoSignatures(sigA, sigB) < 0.9);
});

test('Sound synthesizer generates valid RIFF/WAVE base64 audio for all 20 built-in sounds', () => {
  assert.equal(BUILT_IN_SOUNDS.length, 20);
  for (const s of BUILT_IN_SOUNDS) {
    const b64 = synthesizeWavBase64(s.id);
    const header = Buffer.from(b64.slice(0, 16), 'base64').toString('ascii');
    assert.ok(header.startsWith('RIFF'), `Missing RIFF header for ${s.id}`);
    assert.ok(header.includes('WAVE'), `Missing WAVE header for ${s.id}`);
  }
});
