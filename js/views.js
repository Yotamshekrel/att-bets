// Pure HTML builders. Every user-provided string goes through esc().
import { t, getLang } from './i18n.js';
import { safeAvatar } from './avatar.js';
import { multiplier, yesPercent } from './payout.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export const coinIcon = (cls = 'coin-ico') => `<svg class="${cls}" aria-hidden="true"><use href="#coin"/></svg>`;

const avatarImg = (photo, name, cls = 'av') =>
  `<img class="${cls}" src="${esc(safeAvatar(photo, name))}" alt="" referrerpolicy="no-referrer" loading="lazy">`;

export function timeAgo(ts) {
  if (!ts?.toMillis) return '';
  const secs = Math.round((ts.toMillis() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(getLang(), { numeric: 'auto', style: 'short' });
  const abs = Math.abs(secs);
  if (abs < 60) return rtf.format(secs, 'second');
  if (abs < 3600) return rtf.format(Math.round(secs / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(secs / 3600), 'hour');
  return rtf.format(Math.round(secs / 86400), 'day');
}

const STATUS_BADGE = {
  yes: () => `<span class="badge badge-yes">${t('happened')}</span>`,
  no: () => `<span class="badge badge-no">${t('notHappened')}</span>`,
  void: () => `<span class="badge badge-void">${t('voided')}</span>`,
};

const multLabel = (side, p) => {
  if (p.status !== 'open') return '';
  const m = multiplier(side, p.yesPool, p.noPool);
  return m === null ? `🎯 ${t('firstTakesAll')}` : `x${m}`;
};

/** Sum of my stake per side for one prediction. */
export const myStake = (myBets, pid) => myBets
  .filter((b) => b.predictionId === pid)
  .reduce((acc, b) => ({ ...acc, [b.side]: acc[b.side] + b.amount }), { yes: 0, no: 0 });

export function predictionCard(p, { myBets, canBet, hot }) {
  const pct = yesPercent(p.yesPool, p.noPool);
  const pot = p.yesPool + p.noPool;
  const stake = myStake(myBets, p.id);
  const open = p.status === 'open';
  const stakeLine = stake.yes + stake.no > 0
    ? `<div class="my-stake">${coinIcon()} ${[
      stake.yes ? `${stake.yes} ${t('yesShort')}` : '',
      stake.no ? `${stake.no} ${t('noShort')}` : '',
    ].filter(Boolean).join(' · ')}</div>`
    : '';
  const actions = open && canBet
    ? `<div class="pred-actions">
        <button class="btn3d btn-yes" data-bet="yes" data-pid="${esc(p.id)}">👍 ${t('yes')}</button>
        <button class="btn3d btn-no" data-bet="no" data-pid="${esc(p.id)}">👎 ${t('no')}</button>
      </div>`
    : '';
  const resolvedCls = open ? '' : ` resolved resolved-${esc(p.status)}`;

  return `<article class="pred${resolvedCls}${hot ? ' hot' : ''}" data-id="${esc(p.id)}">
    <header class="pred-head">
      ${avatarImg(p.authorPhoto, p.authorName)}
      <div class="pred-meta"><b>${esc(p.authorName)}</b><span>${esc(timeAgo(p.createdAt))}</span></div>
      ${hot ? '<span class="badge badge-hot">🔥 HOT</span>' : ''}
      ${STATUS_BADGE[p.status]?.() ?? ''}
    </header>
    <p class="pred-text">${esc(p.text)}</p>
    <div class="meter" role="img" aria-label="YES ${pct}% NO ${100 - pct}%">
      <div class="meter-yes" style="width:${pct}%"></div>
      <div class="meter-no" style="width:${100 - pct}%"></div>
    </div>
    <div class="meter-labels">
      <span class="lbl-yes">${t('yesShort')} ${pct}% <em>${multLabel('yes', p)}</em></span>
      <span class="lbl-pot">${coinIcon()} ${pot}</span>
      <span class="lbl-no"><em>${multLabel('no', p)}</em> ${100 - pct}% ${t('noShort')}</span>
    </div>
    ${stakeLine}
    ${actions}
  </article>`;
}

export function predictionsList(predictions, ctx) {
  if (predictions.length === 0) return `<div class="empty">🦗<p>${t('empty')}</p></div>`;
  const hottest = predictions
    .filter((p) => p.status === 'open')
    .reduce((best, p) => (p.yesPool + p.noPool > (best?.yesPool ?? 0) + (best?.noPool ?? 0) ? p : best), null);
  const open = predictions.filter((p) => p.status === 'open');
  const closed = predictions.filter((p) => p.status !== 'open');
  return [...open, ...closed]
    .map((p) => predictionCard(p, { ...ctx, hot: hottest?.id === p.id && hottest.yesPool + hottest.noPool > 0 }))
    .join('');
}

export function feedTicker(feed, predictionsById) {
  if (feed.length === 0) return '';
  const items = feed.map((b) => {
    const pred = predictionsById[b.predictionId];
    const side = b.side === 'yes' ? `<b class="t-yes">${t('yesShort')}</b>` : `<b class="t-no">${t('noShort')}</b>`;
    const line = t('feedBet', { name: '§N', amount: '§A', side: '§S' })
      .replace('§N', `<b>${esc(b.name)}</b>`)
      .replace('§A', `${b.amount}${coinIcon()}`)
      .replace('§S', side);
    return `<span class="tick">${avatarImg(b.photo, b.name, 'av av-xs')} ${line}${pred ? ` · <i>${esc(pred.text.slice(0, 40))}</i>` : ''}</span>`;
  }).join('');
  // Content duplicated so the marquee loops seamlessly.
  return `<span class="live-dot">${t('live')}</span><div class="ticker-track"><div class="ticker-inner">${items}${items}</div></div>`;
}

export function leaderboard(users, meUid) {
  const podium = users.slice(0, 3);
  const rest = users.slice(3);
  const medal = ['🥇', '🥈', '🥉'];
  const order = [1, 0, 2].filter((i) => podium[i]);
  return `<div class="podium">${order.map((i) => {
    const u = podium[i];
    return `<div class="podium-spot p${i + 1}${u.id === meUid ? ' me' : ''}">
      <span class="medal">${medal[i]}</span>
      ${avatarImg(u.photo, u.name, 'av av-lg')}
      <b>${esc(u.name)}</b>
      <span class="podium-coins">${coinIcon()} ${u.coins}</span>
      <div class="podium-block">${i + 1}</div>
    </div>`;
  }).join('')}</div>
  <ol class="board" start="4">${rest.map((u, i) => `<li class="${u.id === meUid ? 'me' : ''}">
      <span class="rank">${i + 4}</span>${avatarImg(u.photo, u.name)}<b>${esc(u.name)}</b>
      <span class="coins">${coinIcon()} ${u.coins}</span></li>`).join('')}</ol>`;
}

export function myBetsList(myBets, predictionsById) {
  if (myBets.length === 0) return `<div class="empty">🐣<p>${t('emptyMine')}</p></div>`;
  const sorted = [...myBets].sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  return `<ul class="mine">${sorted.map((b) => {
    const pred = predictionsById[b.predictionId];
    const settled = typeof b.payout === 'number';
    let result = `<span class="res res-pending">⏳ ${t('pending')}</span>`;
    if (settled && b.payout > b.amount) result = `<span class="res res-win">+${b.payout - b.amount} ${t('youWon')} 🎉</span>`;
    else if (settled && b.payout === b.amount) result = `<span class="res res-void">↩️ ${b.amount}</span>`;
    else if (settled) result = `<span class="res res-lose">-${b.amount} ${t('youLost')} 💀</span>`;
    return `<li>
      <span class="side side-${esc(b.side)}">${b.side === 'yes' ? t('yesShort') : t('noShort')}</span>
      <div class="mine-body"><p>${esc(pred?.text ?? '…')}</p><small>${coinIcon()} ${b.amount} · ${esc(timeAgo(b.createdAt))}</small></div>
      ${result}
    </li>`;
  }).join('')}</ul>`;
}
