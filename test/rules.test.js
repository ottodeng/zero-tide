import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  difficulties,
  fieldSpeed,
  contact,
  inside,
  pattern,
  shrink,
  payment,
  pilots,
  chargeAfter,
  attackEnergy,
  canCast,
  MAX_ENERGY,
  returnPower,
  getPhase,
  inBeat,
  lockHits,
  healthAfter,
  beats,
  powers,
  rank,
} from '../src/rules.js';
import { replay } from '../src/replay.js';

test('the player has their own clock, the enemy field drops to 5%, cinematics hold the field', () => {
  assert.equal(fieldSpeed(0, false, false), 1);
  assert.equal(fieldSpeed(0.01, false, false), 0.05);
  assert.equal(fieldSpeed(0, false, true), 0.05);
  assert.equal(fieldSpeed(1, true, false), 0);
});
test('direct, grazing, near miss, receding and stationary projectiles', () => {
  assert.equal(contact(0, 5, 0, -2, 1), 2);
  assert.equal(contact(-5, 1, 1, 0, 1), 5);
  assert.equal(contact(-5, 1.00001, 1, 0, 1), Infinity);
  assert.equal(contact(-5, 0, -1, 0, 1), Infinity);
  assert.equal(contact(0, 1, 0, 0, 0.5), Infinity);
  assert.equal(contact(0.1, 0.2, 0, 0, 0.5), 0);
});
test('the same contact time is preserved by splitting a long frame', () => {
  const t = contact(-7, 5, 13, -8, 1.2);
  assert.ok(t > 0 && t < 1);
  for (let dt of [1 / 30, 1 / 60, 1 / 120])
    assert.ok(Math.abs(dt + contact(-7 + dt * 13, 5 - 8 * dt, 13, -8, 1.2) - t) < 1e-8);
});
test('warning lines have finite extent; a projectile fan is not an instant area hit', () => {
  const line = { kind: 'lane', from: { x: 1, z: 0 }, dir: { x: 0, z: -1 }, length: 13, radius: 1.5 };
  assert.equal(inside(line, 2.69, -7), true);
  for (let [x, z] of [
    [1.2, 1],
    [1, -14],
    [2.77, -4],
  ])
    assert.equal(inside(line, x, z), false);
  assert.equal(inside({ kind: 'self', aim: { x: 1, z: 1 }, radius: 4 }, 1, 4.9), true);
  assert.equal(inside({ kind: 'fan' }, 0, 0), false);
});
test('three silhouettes, three different cadence tables and one exclusive move each', () => {
  const team = Object.values(pilots);
  assert.deepEqual(
    team.map((p) => p.damage.length),
    [4, 3, 5],
  );
  assert.equal(new Set(team.map((p) => p.ultimate)).size, 3);
  for (const p of team) {
    assert.ok(p.times.every((t) => t > 0));
    assert.equal(p.times.length, p.damage.length);
    assert.ok(p.damage.slice(0, -1).every((n) => n > 0 && n < p.damage.at(-1)));
  }
});
test('only the selected character can spend the single full bar; no second ultimate', () => {
  for (const rules of Object.values(difficulties)) {
    assert.equal(rules.opening, 0);
    for (const pilot of Object.values(pilots)) {
      const state = { pilot, energy: rules.opening, spent: false };
      for (const id of [...Object.keys(powers), 'nova', 'unknown']) assert.equal(payment(state, id), null);
      state.energy = 99.99;
      assert.equal(canCast(state, pilot.ultimate), false);
      state.energy = chargeAfter(state.energy, state.spent, 6);
      assert.equal(state.energy, MAX_ENERGY);
      for (const id of Object.keys(powers)) assert.equal(canCast(state, id), pilot.ultimate === id);
      assert.equal(payment(state, 'nova'), null);
      Object.assign(state, payment(state, pilot.ultimate));
      assert.equal(state.energy, 0);
      assert.equal(state.spent, true);
      assert.equal(chargeAfter(0, true, 999), 0);
      assert.equal(payment({ ...state, energy: MAX_ENERGY }, pilot.ultimate), null);
    }
  }
});
test('it takes several strings to earn a full bar and the last hit matters', () => {
  for (const p of Object.values(pilots)) {
    const gains = p.times.map((t, i) => attackEnergy(p, i));
    const total = gains.reduce((x, y) => x + y, 0);
    assert.ok(total > 10 && total < 15);
    assert.ok(gains.at(-1) > gains[0]);
    assert.equal(chargeAfter(0, false, 0), 0);
  }
});
test('even the densest returned curtain has bounded damage', () => {
  assert.ok(returnPower(57) > returnPower(6));
  assert.ok(returnPower(0) > 0);
  assert.equal(returnPower(240), returnPower(57));
  assert.ok(returnPower(240) < 150);
});
test('the challenge is stricter and its third phase is locked until two counters', () => {
  const { rush, hard } = difficulties;
  assert.ok(hard.window < rush.window && hard.recharge > rush.recharge && hard.hp > rush.hp);
  assert.equal(hard.limit, 90);
  assert.equal(lockHits(2, false), 0);
  assert.equal(lockHits(1, true), 0);
  let locks = lockHits(2, true);
  assert.equal(locks, 2);
  assert.equal(healthAfter(400, 800, locks), 1);
  assert.equal(healthAfter(1, 99, --locks), 1);
  assert.equal(healthAfter(1, 99, --locks), 0);
});
test('phase thresholds match the marked divisions of the life bar', () => {
  assert.deepEqual(
    [100, 69, 68, 35, 34, 1].map((h) => getPhase(h, 100)),
    [0, 0, 1, 1, 2, 2],
  );
  assert.equal(shrink(1, 120, true), 22);
  assert.ok(shrink(2, 1, true) < shrink(2, 1, false));
  assert.ok(shrink(2, 180, true) >= 9);
});
test('each phase opens on a new pattern and both wings cover different lines', () => {
  assert.deepEqual(
    [0, 1, 2].map((n) => pattern(n, 0, 4, true)),
    ['fan', 'cage', 'spiral'],
  );
  assert.notEqual(pattern(1, 0, 0, true), pattern(1, 0, 1, true));
  assert.ok(new Set(Array.from({ length: 7 }, (_, k) => pattern(2, k, 4, true))).size >= 6);
});
test('the three timing windows are half-open and end before recovery', () => {
  for (const [k, p] of Object.entries(powers)) {
    assert.equal(inBeat(k, 0), false);
    assert.equal(inBeat(k, beats[k] - 0.001), true);
    assert.equal(inBeat(k, beats[k]), false);
    assert.ok(beats[k] + 0.06 < p.span);
  }
});
test('each hard replay uses primarily basic attacks and one ultimate command', () => {
  for (const kind of Object.keys(pilots)) {
    const play = replay[kind],
      values = [...play.values()];
    assert.equal(play.get(137), 'dash');
    let prior = -1;
    for (const [frame, cmd] of play) {
      assert.ok(frame > prior && Number.isInteger(frame) && frame < 60 * difficulties.hard.limit);
      assert.ok(['combo', 'dash', 'ultimate', 'swap'].includes(cmd));
      prior = frame;
    }
    assert.equal(values.filter((k) => k === 'ultimate').length, 1);
    assert.ok(values.filter((k) => k === 'combo').length > values.length * 0.65);
  }
  assert.deepEqual([3, 10, 24, 36, 63, 104].map(rank), ['C', 'B', 'A', 'S', 'SS', 'SSS']);
});
