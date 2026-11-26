// Firestore security-rules tests. Run: npm run test:rules (starts the emulator).
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment, assertSucceeds, assertFails,
} from '@firebase/rules-unit-testing';
import {
  doc, collection, setDoc, getDoc, updateDoc, runTransaction, serverTimestamp, writeBatch, increment,
} from 'firebase/firestore';

let env;
const ctx = (uid) => env.authenticatedContext(uid).firestore();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-att-bets',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const profile = (db, uid, coins = 100) => setDoc(doc(db, 'users', uid), {
  name: `user-${uid}`, photo: '', coins, lastBetId: '', createdAt: serverTimestamp(),
});

const prediction = (db, uid, pid = 'p1') => setDoc(doc(db, 'predictions', pid), {
  text: 'Layoffs announced', authorUid: uid, authorName: `user-${uid}`, authorPhoto: '',
  yesPool: 0, noPool: 0, status: 'open', lastBetId: '', createdAt: serverTimestamp(),
});

// Mirrors js/store.js placeBet (which imports the SDK from a CDN).
const bet = (db, uid, pid, side, amount) => {
  const betRef = doc(collection(db, 'bets'));
  return runTransaction(db, async (tx) => {
    const u = (await tx.get(doc(db, 'users', uid))).data();
    const p = (await tx.get(doc(db, 'predictions', pid))).data();
    tx.set(betRef, {
      uid, name: u.name, photo: u.photo, predictionId: pid, side, amount, createdAt: serverTimestamp(),
    });
    tx.update(doc(db, 'users', uid), { coins: u.coins - amount, lastBetId: betRef.id });
    tx.update(doc(db, 'predictions', pid), {
      yesPool: p.yesPool + (side === 'yes' ? amount : 0),
      noPool: p.noPool + (side === 'no' ? amount : 0),
      lastBetId: betRef.id,
    });
  });
};

const setup = async () => {
  const dana = ctx('dana');
  await profile(dana, 'dana');
  await prediction(dana, 'dana');
  return dana;
};

const makeAdmin = async (uid) => {
  const db = ctx(uid);
  const b = writeBatch(db);
  b.set(doc(db, 'admins', uid), { since: serverTimestamp() });
  b.set(doc(db, 'config', 'adminLock'), { uid });
  await b.commit();
  return db;
};

test('new profile must start with exactly 100 coins', async () => {
  await assertFails(profile(ctx('greedy'), 'greedy', 1000));
  await assertSucceeds(profile(ctx('fair'), 'fair'));
});

test('a bet debits the wallet and credits the pool atomically', async () => {
  const dana = await setup();
  await assertSucceeds(bet(dana, 'dana', 'p1', 'yes', 30));
  const u = (await getDoc(doc(dana, 'users', 'dana'))).data();
  const p = (await getDoc(doc(dana, 'predictions', 'p1'))).data();
  if (u.coins !== 70 || p.yesPool !== 30 || p.noPool !== 0) throw new Error('balances wrong');
});

test("another user can bet on someone else's prediction", async () => {
  await setup();
  const avi = ctx('avi');
  await profile(avi, 'avi');
  await assertSucceeds(bet(avi, 'avi', 'p1', 'no', 100));
});

test('cannot bet more coins than you have', async () => {
  const dana = await setup();
  await assertFails(bet(dana, 'dana', 'p1', 'yes', 101));
});

test('cannot mint coins by editing your own wallet', async () => {
  const dana = await setup();
  await assertFails(updateDoc(doc(dana, 'users', 'dana'), { coins: 500 }));
});

test('cannot inflate a pool without a matching bet', async () => {
  const dana = await setup();
  await assertFails(updateDoc(doc(dana, 'predictions', 'p1'), { yesPool: 999 }));
});

test("cannot edit someone else's profile", async () => {
  await setup();
  await assertFails(updateDoc(doc(ctx('avi'), 'users', 'dana'), { name: 'hacked' }));
});

test('first admin claim works once, second claim fails', async () => {
  await assertSucceeds(makeAdmin('boss'));
  await assertFails(makeAdmin('sneaky'));
});

test('only the admin can edit a prediction text', async () => {
  const dana = await setup();
  const boss = await makeAdmin('boss');
  await assertFails(updateDoc(doc(dana, 'predictions', 'p1'), { text: 'sneaky rewrite' }));
  await assertSucceeds(updateDoc(doc(boss, 'predictions', 'p1'), { text: 'Merger announced' }));
});

test('locked market rejects bets and predictions; only admin locks and pays out', async () => {
  const dana = await setup();
  const boss = await makeAdmin('boss');

  await assertFails(setDoc(doc(dana, 'config', 'game'), { phase: 'locked' }));
  await assertSucceeds(setDoc(doc(boss, 'config', 'game'), { phase: 'locked' }));
  await assertFails(bet(dana, 'dana', 'p1', 'yes', 10));
  await assertFails(prediction(dana, 'dana', 'p2'));

  await assertFails(updateDoc(doc(dana, 'users', 'dana'), { coins: increment(50) }));
  await assertSucceeds(updateDoc(doc(boss, 'users', 'dana'), { coins: increment(50) }));
  await assertSucceeds(updateDoc(doc(boss, 'predictions', 'p1'), { status: 'yes' }));
});
