// Pure parimutuel math for YES/NO prediction pools. No DOM, no Firebase — unit tested.

export const OUTCOMES = Object.freeze(['yes', 'no', 'void']);

const sumSide = (bets, side) =>
  bets.filter((b) => b.side === side).reduce((total, b) => total + b.amount, 0);

/**
 * Payout for every bet on one prediction once its outcome is known.
 * Winners get their stake back plus a share of the losing pool proportional to stake.
 * 'void', or nobody on the winning side, refunds everyone.
 * @returns {{id: string, uid: string, payout: number}[]}
 */
export function computePayouts(bets, outcome) {
  if (!OUTCOMES.includes(outcome)) {
    throw new Error(`Unknown outcome: ${outcome}`);
  }
  const refund = (b) => ({ id: b.id, uid: b.uid, payout: b.amount });
  if (outcome === 'void') return bets.map(refund);

  const losingSide = outcome === 'yes' ? 'no' : 'yes';
  const winPool = sumSide(bets, outcome);
  const losePool = sumSide(bets, losingSide);
  if (winPool === 0) return bets.map(refund);

  return bets.map((b) => ({
    id: b.id,
    uid: b.uid,
    payout: b.side === outcome ? b.amount + Math.floor((b.amount * losePool) / winPool) : 0,
  }));
}

/** Total coins each user receives, e.g. { uidA: 45, uidB: 0 }. */
export function totalsByUser(payouts) {
  return payouts.reduce(
    (acc, p) => ({ ...acc, [p.uid]: (acc[p.uid] || 0) + p.payout }),
    {},
  );
}

/** What `amount` on `side` would return if that side wins right now (includes the stake). */
export function potentialReturn(amount, side, yesPool, noPool) {
  if (!amount || amount <= 0) return 0;
  const same = (side === 'yes' ? yesPool : noPool) + amount;
  const other = side === 'yes' ? noPool : yesPool;
  return amount + Math.floor((amount * other) / same);
}

/** Display multiplier for a side, e.g. 2.4 means each coin returns ~2.4 coins. */
export function multiplier(side, yesPool, noPool) {
  const same = side === 'yes' ? yesPool : noPool;
  const other = side === 'yes' ? noPool : yesPool;
  if (same === 0) return other === 0 ? 1 : null; // null = "be the first and take it all"
  return Math.round((1 + other / same) * 10) / 10;
}

/** Share of the pool on YES, 0..100. Empty pool shows 50/50. */
export function yesPercent(yesPool, noPool) {
  const total = yesPool + noPool;
  return total === 0 ? 50 : Math.round((yesPool / total) * 100);
}
