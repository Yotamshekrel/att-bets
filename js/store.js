// All Firestore / Auth access lives here. UI code never touches the SDK directly.
import {
  onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, query, where,
  orderBy, limit, runTransaction, writeBatch, serverTimestamp, increment, Timestamp,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { auth, db, googleProvider } from './firebase.js';
import { computePayouts, totalsByUser } from './payout.js';

export const STARTING_COINS = 100;
const BATCH_LIMIT = 450;
const FEED_SIZE = 15;
const BOARD_SIZE = 100;

const userRef = (uid) => doc(db, 'users', uid);
const predRef = (pid) => doc(db, 'predictions', pid);
const withId = (snap) => ({ id: snap.id, ...snap.data() });

/** Errors thrown with a code the UI can translate. */
export class GameError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// ---------- auth ----------
export const watchAuth = (cb) => onAuthStateChanged(auth, cb);
export async function signInGoogle() {
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    // Some mobile / in-app browsers block popups: fall back to a full-page redirect.
    if (err?.code === 'auth/popup-blocked') return signInWithRedirect(auth, googleProvider);
    throw err;
  }
}
export const signOutUser = () => signOut(auth);

// ---------- profile ----------
export async function getProfile(uid) {
  const snap = await getDoc(userRef(uid));
  return snap.exists() ? withId(snap) : null;
}

export function createProfile(uid, { name, photo }) {
  return setDoc(userRef(uid), {
    name, photo, coins: STARTING_COINS, lastBetId: '', createdAt: serverTimestamp(),
  });
}

export const updateProfile = (uid, { name, photo }) => updateDoc(userRef(uid), { name, photo });

// ---------- live listeners (each returns an unsubscribe fn) ----------
const listen = (ref, cb, onError) =>
  onSnapshot(ref, cb, (err) => {
    console.error('[attbets] listener failed', err);
    onError?.(err);
  });

export const watchProfile = (uid, cb, onError) =>
  listen(userRef(uid), (s) => cb(s.exists() ? withId(s) : null), onError);

export const watchPredictions = (cb, onError) =>
  listen(query(collection(db, 'predictions'), orderBy('createdAt', 'desc')),
    (s) => cb(s.docs.map(withId)), onError);

export const watchMyBets = (uid, cb, onError) =>
  listen(query(collection(db, 'bets'), where('uid', '==', uid)),
    (s) => cb(s.docs.map(withId)), onError);

export const watchFeed = (cb, onError) =>
  listen(query(collection(db, 'bets'), orderBy('createdAt', 'desc'), limit(FEED_SIZE)),
    (s) => cb(s.docs.map(withId)), onError);

export const watchLeaderboard = (cb, onError) =>
  listen(query(collection(db, 'users'), orderBy('coins', 'desc'), limit(BOARD_SIZE)),
    (s) => cb(s.docs.map(withId)), onError);

export const watchConfig = (cb, onError) =>
  listen(doc(db, 'config', 'game'), (s) => cb(s.exists() ? s.data() : { phase: 'open' }), onError);

export const watchIsAdmin = (uid, cb) =>
  listen(doc(db, 'admins', uid), (s) => cb(s.exists()), () => cb(false));

// ---------- game actions ----------
export function createPrediction(profile, text) {
  return setDoc(doc(collection(db, 'predictions')), {
    text,
    authorUid: profile.id,
    authorName: profile.name,
    authorPhoto: profile.photo,
    yesPool: 0,
    noPool: 0,
    status: 'open',
    lastBetId: '',
    createdAt: serverTimestamp(),
  });
}

/**
 * Atomic bet: create bet, debit user, credit pool. firestore.rules verifies all three agree.
 */
export async function placeBet(uid, predictionId, side, amount) {
  const betRef = doc(collection(db, 'bets'));
  await runTransaction(db, async (tx) => {
    const [userSnap, predSnap] = await Promise.all([tx.get(userRef(uid)), tx.get(predRef(predictionId))]);
    if (!userSnap.exists() || !predSnap.exists()) throw new GameError('errGeneric');
    const user = userSnap.data();
    const pred = predSnap.data();
    if (pred.status !== 'open') throw new GameError('errClosed');
    if (!Number.isInteger(amount) || amount < 1 || amount > user.coins) throw new GameError('errNoCoins');

    tx.set(betRef, {
      uid, name: user.name, photo: user.photo, predictionId, side, amount, createdAt: serverTimestamp(),
    });
    tx.update(userRef(uid), { coins: user.coins - amount, lastBetId: betRef.id });
    tx.update(predRef(predictionId), {
      yesPool: pred.yesPool + (side === 'yes' ? amount : 0),
      noPool: pred.noPool + (side === 'no' ? amount : 0),
      lastBetId: betRef.id,
    });
  });
  return betRef.id;
}

// ---------- admin ----------
export function claimAdmin(uid) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'admins', uid), { since: serverTimestamp() });
  batch.set(doc(db, 'config', 'adminLock'), { uid });
  return batch.commit();
}

export async function adminSeatTaken() {
  const snap = await getDoc(doc(db, 'config', 'adminLock'));
  return snap.exists();
}

export function saveConfig({ phase, callAt }) {
  return setDoc(doc(db, 'config', 'game'), {
    phase,
    callAt: callAt ? Timestamp.fromDate(callAt) : null,
  }, { merge: true });
}

const chunk = (items, size) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** Resolve a prediction as 'yes' | 'no' | 'void' and pay everyone out. */
export async function resolvePrediction(predictionId, outcome) {
  const predSnap = await getDoc(predRef(predictionId));
  if (!predSnap.exists() || predSnap.data().status !== 'open') throw new GameError('errClosed');

  const betsSnap = await getDocs(query(collection(db, 'bets'), where('predictionId', '==', predictionId)));
  const bets = betsSnap.docs.map(withId);
  const payouts = computePayouts(bets, outcome);
  const totals = Object.entries(totalsByUser(payouts)).filter(([, coins]) => coins > 0);

  const writes = [
    ...payouts.map((p) => ({ ref: doc(db, 'bets', p.id), data: { payout: p.payout } })),
    ...totals.map(([uid, coins]) => ({ ref: userRef(uid), data: { coins: increment(coins) } })),
  ];
  // Status flips last so a half-finished settlement can be detected and is never "closed" silently.
  for (const group of chunk(writes, BATCH_LIMIT)) {
    const batch = writeBatch(db);
    group.forEach((w) => batch.update(w.ref, w.data));
    await batch.commit();
  }
  await updateDoc(predRef(predictionId), { status: outcome });
}

export const updatePredictionText = (predictionId, text) => updateDoc(predRef(predictionId), { text });

export async function deletePrediction(prediction) {
  if (prediction.status === 'open' && prediction.yesPool + prediction.noPool > 0) {
    await resolvePrediction(prediction.id, 'void');
  }
  await deleteDoc(predRef(prediction.id));
}
