// In-app confirm / text prompt dialogs. Native confirm()/prompt() are blocked or auto-dismissed
// in many in-app browsers (WhatsApp, Instagram, iOS webviews), so admin actions must not rely on them.
import { t } from './i18n.js';

const $ = (sel) => document.querySelector(sel);

function openDialog({ message, value = null, maxLength = 140, confirmLabel, danger = false }) {
  const overlay = $('#modal-ask');
  const form = $('#form-ask');
  const input = $('#ask-input');
  const ok = $('#ask-ok');
  const wantsText = value !== null;

  $('#ask-msg').textContent = message;
  input.hidden = !wantsText;
  input.value = wantsText ? value : '';
  input.maxLength = maxLength;
  ok.textContent = confirmLabel ?? t('confirm');
  ok.classList.toggle('btn-no', danger);
  overlay.hidden = false;
  (wantsText ? input : ok).focus();

  return new Promise((resolve) => {
    const finish = (result) => {
      overlay.hidden = true;
      form.removeEventListener('submit', onSubmit);
      $('#ask-cancel').removeEventListener('click', onCancel);
      overlay.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };
    const onSubmit = (e) => {
      e.preventDefault();
      finish(wantsText ? input.value : true);
    };
    const onCancel = () => finish(wantsText ? null : false);
    const onBackdrop = (e) => { if (e.target === overlay) onCancel(); };
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };

    form.addEventListener('submit', onSubmit);
    $('#ask-cancel').addEventListener('click', onCancel);
    overlay.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
  });
}

/** Resolves true on confirm, false on cancel. */
export const askConfirm = (message, { confirmLabel, danger = false } = {}) =>
  openDialog({ message, confirmLabel, danger });

/** Resolves the entered string, or null on cancel. */
export const askText = (message, initial, { maxLength = 140 } = {}) =>
  openDialog({ message, value: initial, maxLength, confirmLabel: t('save') });
