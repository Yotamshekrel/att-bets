import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computePayouts, totalsByUser, potentialReturn, multiplier, yesPercent,
} from '../js/payout.js';

const bets = [
  { id: 'b1', uid: 'dana', side: 'yes', amount: 30 },
  { id: 'b2', uid: 'avi', side: 'yes', amount: 10 },
  { id: 'b3', uid: 'noa', side: 'no', amount: 20 },
];

test('winners split the losing pool proportionally to stake', () => {
  assert.deepEqual(computePayouts(bets, 'yes'), [
    { id: 'b1', uid: 'dana', payout: 45 },
    { id: 'b2', uid: 'avi', payout: 15 },
    { id: 'b3', uid: 'noa', payout: 0 },
  ]);
});

test('payouts never exceed the total pool', () => {
  const result = computePayouts([
    { id: 'a', uid: 'x', side: 'no', amount: 7 },
    { id: 'b', uid: 'y', side: 'no', amount: 5 },
    { id: 'c', uid: 'z', side: 'yes', amount: 11 },
  ], 'no');
  const paid = result.reduce((s, p) => s + p.payout, 0);
  assert.ok(paid <= 23);
  assert.equal(result[2].payout, 0);
});

test('void refunds every stake', () => {
  assert.deepEqual(computePayouts(bets, 'void').map((p) => p.payout), [30, 10, 20]);
});

test('refunds everyone when nobody bet on the winning side', () => {
  const onlyYes = bets.filter((b) => b.side === 'yes');
  assert.deepEqual(computePayouts(onlyYes, 'no').map((p) => p.payout), [30, 10]);
});

test('throws on an unknown outcome', () => {
  assert.throws(() => computePayouts(bets, 'maybe'), /Unknown outcome/);
});

test('totalsByUser sums multiple bets per user', () => {
  const totals = totalsByUser([
    { id: '1', uid: 'dana', payout: 10 },
    { id: '2', uid: 'dana', payout: 5 },
    { id: '3', uid: 'avi', payout: 0 },
  ]);
  assert.deepEqual(totals, { dana: 15, avi: 0 });
});

test('potentialReturn includes the new stake in its own pool', () => {
  assert.equal(potentialReturn(10, 'no', 40, 10), 30);
  assert.equal(potentialReturn(0, 'yes', 5, 5), 0);
  assert.equal(potentialReturn(10, 'yes', 0, 0), 10);
});

test('multiplier reflects pool imbalance', () => {
  assert.equal(multiplier('yes', 30, 10), 1.3);
  assert.equal(multiplier('no', 30, 10), 4);
  assert.equal(multiplier('yes', 0, 0), 1);
  assert.equal(multiplier('yes', 0, 20), null);
});

test('yesPercent handles empty and filled pools', () => {
  assert.equal(yesPercent(0, 0), 50);
  assert.equal(yesPercent(30, 10), 75);
});
