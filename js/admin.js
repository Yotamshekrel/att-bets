// Admin control room: call time, betting phase, resolving predictions.
import { t } from './i18n.js';
import { esc, coinIcon } from './views.js';
import {
  saveConfig, resolvePrediction, deletePrediction, updatePredictionText,
} from './store.js';
import { toast, play } from './fx.js';
import { askConfirm, askText } from './dialog.js';

const MIN_TEXT = 3;
const MAX_TEXT = 140;

const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (ts) => {
  if (!ts?.toDate) return '';
  const d = ts.toDate();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Unsaved form values, so a live-data refresh doesn't wipe what the admin is typing. */
export function readDraft(root) {
  const call = root.querySelector('#adm-call');
  if (!call) return null;
  return { call: call.value, phase: root.querySelector('[data-phase].on')?.dataset.phase };
}

export function adminPanel(config, predictions, draft = null) {
  const phase = draft?.phase ?? config.phase;
  const callValue = draft?.call ?? toLocalInput(config.callAt);
  const phases = ['open', 'locked', 'done'];
  const phaseKey = { open: 'phaseOpen', locked: 'phaseLocked', done: 'phaseDone' };
  const open = predictions.filter((p) => p.status === 'open');
  const closed = predictions.filter((p) => p.status !== 'open');
  const row = (p) => `<li class="adm-row" data-pid="${esc(p.id)}">
      <p>${esc(p.text)} <small>${coinIcon()} ${p.yesPool}/${p.noPool}</small></p>
      ${p.status === 'open' ? `<div class="adm-btns">
        <button class="chip" data-edit>✏️ ${t('adminEdit')}</button>
        <button class="chip chip-yes" data-resolve="yes">${t('happened')}</button>
        <button class="chip chip-no" data-resolve="no">${t('notHappened')}</button>
        <button class="chip" data-resolve="void">↩️ ${t('adminVoid')}</button>
        <button class="chip chip-danger" data-delete>🗑 ${t('adminDelete')}</button>
      </div>` : `<div class="adm-btns"><span class="badge badge-${esc(p.status)}">${esc(p.status.toUpperCase())}</span>
        <button class="chip" data-edit>✏️</button>
        <button class="chip chip-danger" data-delete>🗑</button></div>`}
    </li>`;

  return `<section class="card adm">
    <h2>👑 ${t('adminTitle')}</h2>
    <label class="field"><span>${t('adminCall')}</span>
      <input type="datetime-local" id="adm-call" value="${esc(callValue)}"></label>
    <div class="field"><span>${t('adminPhase')}</span>
      <div class="seg" id="adm-phase">${phases.map((ph) =>
        `<button class="seg-btn${phase === ph ? ' on' : ''}" data-phase="${ph}">${t(phaseKey[ph])}</button>`).join('')}
      </div></div>
    <button class="btn3d btn-primary" id="adm-save">${t('save')}</button>
  </section>
  <section class="card adm">
    <h2>⚖️ ${t('adminResolve')}</h2>
    <ul class="adm-list">${open.map(row).join('')}${closed.map(row).join('')}</ul>
  </section>`;
}

/** Wire admin panel events. `getState` returns the latest app state. */
export function bindAdmin(root, getState) {
  root.addEventListener('click', async (e) => {
    const phaseBtn = e.target.closest('[data-phase]');
    if (phaseBtn) {
      root.querySelectorAll('[data-phase]').forEach((b) => b.classList.toggle('on', b === phaseBtn));
      return;
    }

    if (e.target.closest('#adm-save')) {
      const phase = root.querySelector('[data-phase].on')?.dataset.phase ?? 'open';
      const raw = root.querySelector('#adm-call').value;
      await run(() => saveConfig({ phase, callAt: raw ? new Date(raw) : null }), t('toastSaved'));
      return;
    }

    const rowEl = e.target.closest('.adm-row');
    if (!rowEl) return;
    const pred = getState().predictions.find((p) => p.id === rowEl.dataset.pid);
    if (!pred) return;

    if (e.target.closest('[data-edit]')) {
      const next = await askText(t('adminEditPrompt'), pred.text, { maxLength: MAX_TEXT });
      if (next === null) return;
      const text = next.trim();
      if (text.length < MIN_TEXT || text.length > MAX_TEXT) {
        toast(t('errText'), 'err');
        return;
      }
      if (text !== pred.text) await run(() => updatePredictionText(pred.id, text), t('toastSaved'));
      return;
    }

    const resolveBtn = e.target.closest('[data-resolve]');
    if (resolveBtn) {
      const outcome = resolveBtn.dataset.resolve;
      const label = { yes: t('happened'), no: t('notHappened'), void: t('voided') }[outcome];
      if (!(await askConfirm(t('confirmResolve', { text: pred.text, outcome: label })))) return;
      await run(() => resolvePrediction(pred.id, outcome), t('resolved'));
      return;
    }

    if (e.target.closest('[data-delete]')) {
      if (!(await askConfirm(t('confirmDelete'), { danger: true }))) return;
      await run(() => deletePrediction(pred), t('toastSaved'));
    }
  });
}

async function run(action, okMessage) {
  try {
    await action();
    play('coin');
    toast(okMessage);
  } catch (err) {
    console.error('[attbets] admin action failed', err);
    play('error');
    toast(err.code && err.code.startsWith('err') ? t(err.code) : t('errGeneric'), 'err');
  }
}
