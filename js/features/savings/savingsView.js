import { SAVING_QUOTES } from '../../config.js';
import { state } from '../../state.js';
import { formatDisplayDate, todayStr } from '../../utils/dates.js';
import { escapeHtml, uid } from '../../utils/helpers.js';
import { idbPut } from '../../database/db.js';
import { confirmDialog } from '../../components/modals.js';
import { showToast } from '../../components/shared.js';

export function renderSavings() {
  const g = state.settings.savingsGoal || {};
  const logs = Array.isArray(state.settings.savingsLogs) ? state.settings.savingsLogs : [];
  const saved = logs.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const target = Math.max(0, Number(g.targetAmount) || 0);
  const remaining = Math.max(0, target - saved);
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  let daysLeft = null;
  if (g.targetDate) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const [ty, tm, td] = g.targetDate.split('-').map(Number);
    daysLeft = Math.max(0, Math.ceil((new Date(ty, tm - 1, td) - today) / 86400000));
  }
  const daily = daysLeft && remaining > 0 ? Math.ceil(remaining / daysLeft) : remaining;
  const currency = escapeHtml(g.currency || '₹');

  return `
    <div class="stack-lg">
      <div><h2 class="heading-serif" style="font-size:30px;">Savings</h2><p class="hand-note">${escapeHtml(g.motivation || SAVING_QUOTES[0])}</p></div>
      <section class="paper-card hero-card stack-sm">
        <div class="row-between"><strong>${escapeHtml(g.title || 'My Dream Goal')}</strong><span class="pill pill-warm">${daysLeft !== null ? `${daysLeft} days left` : 'No deadline'}</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <p class="muted" style="font-size:13px;">Saved ${currency}${saved.toLocaleString()} / ${currency}${target.toLocaleString()} (${pct}%) · Suggest ${currency}${daily.toLocaleString()}/day</p>
      </section>
      <div class="grid-2">
        <section class="paper-card stack-sm">
          <h3 class="heading-serif">Log Saving</h3>
          <input id="s-amt" type="number" min="1" class="input" placeholder="Amount" />
          <input id="s-date" type="date" value="${todayStr()}" class="input" />
          <input id="s-note" class="input" placeholder="Note (optional)" />
          <button type="button" id="s-add" class="btn btn-accent">Add Deposit</button>
        </section>
        <section class="paper-card stack-sm">
          <h3 class="heading-serif">Goal Setup</h3>
          <input id="s-title" class="input" value="${escapeHtml(g.title || '')}" />
          <div class="grid-2">
            <input id="s-curr" class="input" value="${currency}" maxlength="3" />
            <input id="s-target" type="number" min="0" class="input" value="${target}" />
          </div>
          <input id="s-tdate" type="date" value="${escapeHtml(g.targetDate || '')}" class="input" />
          <div class="row-gap">
            <input id="s-mot" class="input" style="flex:1;" value="${escapeHtml(g.motivation || '')}" />
            <button type="button" id="s-shuf" class="btn btn-sm">🎲</button>
          </div>
          <button type="button" id="s-save-goal" class="btn btn-soft">Save Goal</button>
        </section>
      </div>
      <section class="paper-card stack-sm">
        ${logs.map((x) => `<div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--border-soft);"><div><strong>+${currency}${Number(x.amount).toLocaleString()}</strong> <span class="muted">${escapeHtml(formatDisplayDate(x.date))} ${x.note ? '· ' + escapeHtml(x.note) : ''}</span></div><button type="button" data-sdel="${x.id}" class="btn btn-danger btn-sm">Delete</button></div>`).join('') || '<p class="muted">No savings logged yet.</p>'}
      </section>
    </div>
  `;
}

export function bindSavings(ctx) {
  document.getElementById('s-shuf')?.addEventListener('click', () => {
    document.getElementById('s-mot').value = SAVING_QUOTES[Math.floor(Math.random() * SAVING_QUOTES.length)];
  });
  document.getElementById('s-add')?.addEventListener('click', async () => {
    const amount = Number(document.getElementById('s-amt').value);
    if (!amount || amount <= 0) return showToast('Enter a valid amount.', '⚠️');
    state.settings.savingsLogs = Array.isArray(state.settings.savingsLogs) ? state.settings.savingsLogs : [];
    state.settings.savingsLogs.unshift({ id: uid('sav'), amount, date: document.getElementById('s-date').value || todayStr(), note: document.getElementById('s-note').value.trim() });
    await idbPut('settings', state.settings);
    showToast('Saving logged.', '🐷');
    ctx.rerender();
  });
  document.getElementById('s-save-goal')?.addEventListener('click', async () => {
    const targetAmount = Math.max(0, Number(document.getElementById('s-target').value) || 0);
    state.settings.savingsGoal = {
      title: document.getElementById('s-title').value.trim() || 'My Dream Goal',
      currency: document.getElementById('s-curr').value.trim() || '₹',
      targetAmount,
      targetDate: document.getElementById('s-tdate').value || '',
      motivation: document.getElementById('s-mot').value.trim() || SAVING_QUOTES[0]
    };
    await idbPut('settings', state.settings);
    showToast('Goal saved.', '🎯');
    ctx.rerender();
  });
  document.querySelectorAll('[data-sdel]').forEach((b) => {
    b.onclick = () => confirmDialog('Delete Deposit?', 'Remove this entry?', async () => {
      state.settings.savingsLogs = (state.settings.savingsLogs || []).filter((x) => x.id !== b.dataset.sdel);
      await idbPut('settings', state.settings);
      ctx.rerender();
    });
  });
}