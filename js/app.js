// App controller: auth flow, live state, rendering and event wiring.
import { t, getLang, setLang, applyLang, QUICK_IDEAS } from './i18n.js';
import * as store from './store.js';
import {
  predictionsList, feedTicker, leaderboard, myBetsList,
} from './views.js';
import { adminPanel, bindAdmin, readDraft } from './admin.js';
import { fileToAvatar, safeAvatar } from './avatar.js';
import { potentialReturn, multiplier } from './payout.js';
import {
  confetti, flyCoins, countTo, toast, play, buzz, toggleSound, isSoundOn,
} from './fx.js';

const $ = (sel) => document.querySelector(sel);
const COUNTDOWN_TICK_MS = 1000;

// ---------- state (replaced, never mutated) ----------
let state = {
  authUser: null,
  profile: null,
  predictions: [],
  myBets: [],
  feed: [],
  board: [],
  config: { phase: 'open' },
  isAdmin: false,
  tab: 'bets',
};
let unsubs = [];
let betDraft = null; // { pid, side, amount }
let profileDraftPhoto = '';

const setState = (patch) => {
  state = { ...state, ...patch };
};
const predictionsById = () => Object.fromEntries(state.predictions.map((p) => [p.id, p]));
const canBet = () => state.config.phase === 'open';

const showScreen = (id) => {
  ['screen-login', 'screen-main'].forEach((s) => { $(`#${s}`).hidden = s !== id; });
  document.body.classList.toggle('in-game', id === 'screen-main');
};
const openOverlay = (id) => { $(`#${id}`).hidden = false; };
const closeOverlay = (id) => { $(`#${id}`).hidden = true; };

const errorText = (err) => (err?.code?.startsWith?.('err') ? t(err.code) : t('errGeneric'));
const fail = (err) => {
  console.error('[attbets]', err);
  play('error');
  buzz([30, 40, 30]);
  toast(errorText(err), 'err');
};

// ---------- rendering ----------
function renderWallet() {
  if (!state.profile) return;
  countTo($('#wallet-amount'), state.profile.coins);
  $('#me-avatar').src = safeAvatar(state.profile.photo, state.profile.name);
}

function renderBets() {
  $('#tab-bets').innerHTML = predictionsList(state.predictions, { myBets: state.myBets, canBet: canBet() });
}

function renderTicker() {
  $('#ticker').innerHTML = feedTicker(state.feed, predictionsById());
  $('#ticker').hidden = state.feed.length === 0;
}

function renderBoard() {
  $('#tab-board').innerHTML = leaderboard(state.board, state.authUser?.uid);
}

function renderMine() {
  $('#tab-mine').innerHTML = myBetsList(state.myBets, predictionsById());
}

function renderAdmin() {
  $('#tab-btn-admin').hidden = !state.isAdmin;
  if (state.isAdmin && state.tab === 'admin') {
    $('#tab-admin').innerHTML = adminPanel(state.config, state.predictions, readDraft($('#tab-admin')));
  }
}

function renderStatus() {
  const { phase } = state.config;
  const label = { open: t('statusOpen'), locked: t('statusLocked'), done: t('statusDone') }[phase] ?? t('statusOpen');
  $('#status').className = `status status-${phase}`;
  $('#status-label').textContent = phase === 'open' ? `🟢 ${label}` : label;
  $('#btn-new').hidden = !canBet();
  renderCountdown();
}

function renderCountdown() {
  const el = $('#countdown');
  const callAt = state.config.callAt?.toMillis?.();
  if (!callAt || state.config.phase !== 'open') {
    el.hidden = true;
    return;
  }
  const left = Math.max(0, callAt - Date.now());
  el.hidden = false;
  if (left === 0) {
    el.innerHTML = `<b class="cd-now">${t('callSoon')}</b>`;
    return;
  }
  const h = Math.floor(left / 3.6e6);
  const m = Math.floor((left % 3.6e6) / 6e4);
  const s = Math.floor((left % 6e4) / 1000);
  const box = (v, u) => `<span class="cd-box"><b>${String(v).padStart(2, '0')}</b><small>${u}</small></span>`;
  el.innerHTML = `<span class="cd-label">${t('callIn')}</span><div class="cd-boxes" dir="ltr">${h > 0 ? box(h, 'h') : ''}${box(m, 'm')}${box(s, 's')}</div>`;
}

function renderTabs() {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === state.tab));
  ['bets', 'board', 'mine', 'admin'].forEach((name) => { $(`#tab-${name}`).hidden = name !== state.tab; });
  $('#btn-new').classList.toggle('fab-hidden', state.tab !== 'bets');
  renderAdmin();
}

function renderAll() {
  applyLang();
  $('#lang-toggle').textContent = getLang() === 'he' ? 'EN' : 'עב';
  renderWallet();
  renderStatus();
  renderBets();
  renderTicker();
  renderBoard();
  renderMine();
  renderTabs();
  renderIdeas();
  if (betDraft) renderBetSheet();
}

// ---------- live data ----------
function stopListeners() {
  unsubs.forEach((u) => u());
  unsubs = [];
}

function detectWins(prevBets, nextBets) {
  const prevSettled = new Set(prevBets.filter((b) => typeof b.payout === 'number').map((b) => b.id));
  const won = nextBets.filter((b) => typeof b.payout === 'number' && !prevSettled.has(b.id) && b.payout > b.amount);
  if (won.length > 0 && prevBets.length > 0) {
    const total = won.reduce((s, b) => s + b.payout - b.amount, 0);
    play('win');
    confetti(220);
    toast(`🎉 +${total} ${t('youWon')}!`);
  }
}

function startListeners(uid) {
  stopListeners();
  unsubs = [
    store.watchProfile(uid, (profile) => { setState({ profile }); renderWallet(); renderBetSheetIfOpen(); }, fail),
    store.watchPredictions((predictions) => {
      setState({ predictions });
      renderBets(); renderMine(); renderAdmin(); renderBetSheetIfOpen();
    }, fail),
    store.watchMyBets(uid, (myBets) => {
      detectWins(state.myBets, myBets);
      setState({ myBets });
      renderBets(); renderMine();
    }, fail),
    store.watchFeed((feed) => { setState({ feed }); renderTicker(); }),
    store.watchLeaderboard((board) => { setState({ board }); renderBoard(); }),
    store.watchConfig((config) => { setState({ config }); renderStatus(); renderBets(); renderAdmin(); }),
    store.watchIsAdmin(uid, (isAdmin) => { setState({ isAdmin }); renderAdmin(); }),
  ];
}

// ---------- profile ----------
function openProfile({ onboarding }) {
  const p = state.profile;
  const g = state.authUser;
  const firstName = (g?.displayName ?? '').split(' ')[0];
  profileDraftPhoto = p?.photo ?? g?.photoURL ?? '';
  $('#profile-name').value = p?.name ?? firstName;
  $('#profile-preview').src = safeAvatar(profileDraftPhoto, $('#profile-name').value);
  $('#profile-title').textContent = onboarding ? t('onboardTitle') : t('editProfile');
  $('#profile-submit').textContent = onboarding ? t('letsGo') : t('save');
  $('#profile-extra').hidden = onboarding;
  $('#profile-err').hidden = true;
  $('#btn-sound').textContent = `${isSoundOn() ? '🔊' : '🔇'} ${t('soundOn')}`;
  $('#modal-profile').dataset.mode = onboarding ? 'onboard' : 'edit';
  openOverlay('modal-profile');
  maybeShowClaim();
}

async function maybeShowClaim() {
  const wantsAdmin = new URLSearchParams(location.search).has('admin');
  $('#btn-claim').hidden = true;
  if (!wantsAdmin || state.isAdmin) return;
  try {
    $('#btn-claim').hidden = await store.adminSeatTaken();
  } catch (err) {
    console.error('[attbets] admin check failed', err);
  }
}

async function submitProfile(e) {
  e.preventDefault();
  const name = $('#profile-name').value.trim();
  if (name.length < 2 || name.length > 24) {
    $('#profile-err').textContent = t('errName');
    $('#profile-err').hidden = false;
    return;
  }
  const onboarding = $('#modal-profile').dataset.mode === 'onboard';
  const uid = state.authUser.uid;
  try {
    if (onboarding) {
      await store.createProfile(uid, { name, photo: profileDraftPhoto });
      closeOverlay('modal-profile');
      await enterGame(uid);
      play('win');
      confetti(180);
      flyCoins($('#profile-submit'), $('#wallet'), 10);
    } else {
      await store.updateProfile(uid, { name, photo: profileDraftPhoto });
      closeOverlay('modal-profile');
      toast(t('toastSaved'));
    }
  } catch (err) {
    fail(err);
  }
}

// ---------- predictions ----------
function renderIdeas() {
  $('#ideas').innerHTML = QUICK_IDEAS[getLang()]
    .map((idea) => `<button type="button" class="chip idea">${idea}</button>`).join('');
}

async function submitPrediction(e) {
  e.preventDefault();
  const text = $('#pred-text').value.trim();
  if (text.length < 3 || text.length > 140) {
    $('#pred-err').textContent = t('errText');
    $('#pred-err').hidden = false;
    return;
  }
  try {
    await store.createPrediction(state.profile, text);
    closeOverlay('modal-pred');
    $('#pred-text').value = '';
    $('#pred-count').textContent = '0';
    play('coin');
    toast(t('toastPred'));
  } catch (err) {
    fail(err);
  }
}

// ---------- bet sheet ----------
function openBet(pid, side) {
  if (!canBet()) return toast(t('errClosed'), 'err');
  const coins = state.profile?.coins ?? 0;
  if (coins < 1) return fail({ code: 'errNoCoins' });
  betDraft = { pid, side, amount: Math.min(10, coins) };
  play('tap');
  renderBetSheet();
  openOverlay('sheet-bet');
  return undefined;
}

function renderBetSheet() {
  const pred = predictionsById()[betDraft.pid];
  if (!pred || pred.status !== 'open') {
    closeBet();
    return;
  }
  const coins = state.profile?.coins ?? 0;
  const amount = Math.max(1, Math.min(betDraft.amount, coins));
  betDraft = { ...betDraft, amount };
  const range = $('#bet-range');
  range.max = String(Math.max(1, coins));
  range.value = String(amount);
  range.style.setProperty('--fill', `${coins ? (amount / coins) * 100 : 0}%`);
  $('#bet-q').textContent = pred.text;
  $('#bet-amount').textContent = String(amount);
  document.querySelectorAll('.side-btn').forEach((b) => b.classList.toggle('on', b.dataset.side === betDraft.side));
  const mult = (s) => multiplier(s, pred.yesPool, pred.noPool);
  $('#bet-mult-yes').textContent = mult('yes') === null ? '🎯' : `x${mult('yes')}`;
  $('#bet-mult-no').textContent = mult('no') === null ? '🎯' : `x${mult('no')}`;
  $('#bet-potential').textContent = String(potentialReturn(amount, betDraft.side, pred.yesPool, pred.noPool));
  $('#sheet-bet').dataset.side = betDraft.side;
}

const renderBetSheetIfOpen = () => { if (betDraft) renderBetSheet(); };

function closeBet() {
  betDraft = null;
  closeOverlay('sheet-bet');
}

async function confirmBet() {
  if (!betDraft) return;
  const btn = $('#bet-confirm');
  btn.disabled = true;
  const { pid, side, amount } = betDraft;
  const wentAllIn = amount === state.profile.coins;
  try {
    await store.placeBet(state.authUser.uid, pid, side, amount);
    flyCoins($('#wallet'), document.querySelector(`.pred[data-id="${pid}"]`) ?? btn, Math.min(12, 3 + Math.round(amount / 10)));
    play('coin');
    buzz(25);
    if (wentAllIn) confetti(120);
    toast(t('toastBet'));
    closeBet();
  } catch (err) {
    fail(err);
  } finally {
    btn.disabled = false;
  }
}

// ---------- auth flow ----------
async function enterGame(uid) {
  showScreen('screen-main');
  startListeners(uid);
  renderAll();
}

async function onAuth(user) {
  setState({ authUser: user });
  if (!user) {
    stopListeners();
    setState({ profile: null, myBets: [], isAdmin: false });
    showScreen('screen-login');
    applyLang();
    return;
  }
  try {
    const profile = await store.getProfile(user.uid);
    if (profile) {
      setState({ profile });
      await enterGame(user.uid);
    } else {
      showScreen('screen-login');
      openProfile({ onboarding: true });
    }
  } catch (err) {
    fail(err);
  }
}

// ---------- events ----------
function bindEvents() {
  $('#lang-toggle').addEventListener('click', () => {
    setLang(getLang() === 'he' ? 'en' : 'he');
    play('tap');
    renderAll();
  });

  $('#btn-login').addEventListener('click', async () => {
    try {
      await store.signInGoogle();
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
        console.error('[attbets] login failed', err);
        toast(t('errLogin'), 'err');
      }
    }
  });

  $('#tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    setState({ tab: btn.dataset.tab });
    play('tap');
    renderTabs();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#tab-bets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bet]');
    if (btn) openBet(btn.dataset.pid, btn.dataset.bet);
  });

  // Profile modal
  $('#btn-me').addEventListener('click', () => openProfile({ onboarding: false }));
  $('#form-profile').addEventListener('submit', submitProfile);
  $('#profile-name').addEventListener('input', () => {
    if (!profileDraftPhoto) $('#profile-preview').src = safeAvatar('', $('#profile-name').value);
  });
  $('#profile-file').addEventListener('change', async (e) => {
    try {
      profileDraftPhoto = await fileToAvatar(e.target.files[0]);
      $('#profile-preview').src = profileDraftPhoto;
    } catch (err) {
      fail(err);
    }
  });
  $('#profile-google').addEventListener('click', () => {
    profileDraftPhoto = state.authUser?.photoURL ?? '';
    $('#profile-preview').src = safeAvatar(profileDraftPhoto, $('#profile-name').value);
  });
  $('#btn-cancel-profile').addEventListener('click', () => closeOverlay('modal-profile'));
  $('#btn-signout').addEventListener('click', () => { closeOverlay('modal-profile'); store.signOutUser(); });
  $('#btn-sound').addEventListener('click', () => {
    const on = toggleSound();
    $('#btn-sound').textContent = `${on ? '🔊' : '🔇'} ${t('soundOn')}`;
  });
  $('#btn-claim').addEventListener('click', async () => {
    try {
      await store.claimAdmin(state.authUser.uid);
      $('#btn-claim').hidden = true;
      toast(t('adminClaimed'));
      confetti();
    } catch (err) {
      fail(err);
    }
  });

  // New prediction modal
  $('#btn-new').addEventListener('click', () => {
    $('#pred-err').hidden = true;
    openOverlay('modal-pred');
    setTimeout(() => $('#pred-text').focus(), 50);
  });
  $('#form-pred').addEventListener('submit', submitPrediction);
  $('#pred-text').addEventListener('input', (e) => { $('#pred-count').textContent = String(e.target.value.length); });
  $('#ideas').addEventListener('click', (e) => {
    const chip = e.target.closest('.idea');
    if (!chip) return;
    $('#pred-text').value = chip.textContent;
    $('#pred-count').textContent = String(chip.textContent.length);
    play('tap');
  });

  // Bet sheet
  document.querySelectorAll('.side-btn').forEach((b) => b.addEventListener('click', () => {
    betDraft = { ...betDraft, side: b.dataset.side };
    play('tap');
    renderBetSheet();
  }));
  $('#bet-range').addEventListener('input', (e) => {
    betDraft = { ...betDraft, amount: Number(e.target.value) };
    renderBetSheet();
  });
  $('#quick-amounts').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-amt]');
    if (!chip) return;
    const coins = state.profile?.coins ?? 0;
    betDraft = { ...betDraft, amount: chip.dataset.amt === 'all' ? coins : Number(chip.dataset.amt) };
    play('tap');
    if (chip.dataset.amt === 'all') buzz([20, 30, 20]);
    renderBetSheet();
  });
  $('#bet-confirm').addEventListener('click', confirmBet);

  // Close overlays: ✕ buttons, backdrop click, Escape
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => {
    const overlay = b.closest('.overlay');
    if (overlay.id === 'sheet-bet') closeBet(); else closeOverlay(overlay.id);
  }));
  document.querySelectorAll('.overlay').forEach((o) => o.addEventListener('click', (e) => {
    if (e.target !== o || o.dataset.mode === 'onboard') return;
    if (o.id === 'sheet-bet') closeBet(); else closeOverlay(o.id);
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (betDraft) closeBet();
    closeOverlay('modal-pred');
    if ($('#modal-profile').dataset.mode !== 'onboard') closeOverlay('modal-profile');
  });

  bindAdmin($('#tab-admin'), () => state);
  setInterval(renderCountdown, COUNTDOWN_TICK_MS);
}

applyLang();
$('#lang-toggle').textContent = getLang() === 'he' ? 'EN' : 'עב';
renderIdeas();
bindEvents();
store.watchAuth(onAuth);
