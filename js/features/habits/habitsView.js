import { DAY_LETTERS, HABIT_SUGGESTIONS, MONTHS } from '../../config.js';
import { state } from '../../state.js';
import { formatDisplayDate } from '../../utils/dates.js';
import { escapeHtml } from '../../utils/helpers.js';
import { idbDelete, idbPut } from '../../database/db.js';
import { confirmDialog, openHabitModal } from '../../components/modals.js';
import { showToast } from '../../components/shared.js';
import { getDailyHabitStats, getHabitLog, getHabitStreak, getMonthlyHabitReport } from './habitStats.js';

export function renderHabits() {
  const ds = state.habitSelectedDate;
  const stats = getDailyHabitStats(ds);
  const y = state.habitCalendarYear, m = state.habitCalendarMonth;
  const rep = getMonthlyHabitReport(y, m);
  const days = new Date(y, m + 1, 0).getDate();
  const first = new Date(y, m, 1).getDay();
  const cells = Array(first).fill('<div></div>');
  for (let d = 1; d <= days; d += 1) {
    const cellDs = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const st = getDailyHabitStats(cellDs);
    cells.push(`<button type="button" data-hday="${cellDs}" class="btn btn-sm ${st.pct === 100 ? 'pill-sage' : ''} ${cellDs === ds ? 'btn-accent' : ''}">${d}</button>`);
  }

  return `
    <div class="stack-lg">
      <div class="row-between">
        <div><h2 class="heading-serif" style="font-size:30px;">Habits</h2><p class="hand-note">${escapeHtml(formatDisplayDate(ds))} · ${stats.pct}%</p></div>
        <button type="button" id="hab-new" class="btn btn-accent">+ New Habit</button>
      </div>
      <div class="grid-2">
        <div class="stack-sm">
          ${state.habits.map((h) => {
            const done = getHabitLog(h.id, ds);
            return `<div class="paper-card row-between" style="padding:14px;">
              <div class="row-gap">
                <button type="button" data-htoggle="${h.id}" class="btn btn-sm ${done ? 'btn-accent' : ''}">${done ? '✓' : '○'}</button>
                <span>${h.emoji} <strong>${escapeHtml(h.name)}</strong> <span class="muted">· 🔥 ${getHabitStreak(h.id)}d</span></span>
              </div>
              <div class="row-gap">
                <button type="button" data-hedit="${h.id}" class="btn btn-sm">Edit</button>
                <button type="button" data-hdel="${h.id}" class="btn btn-danger btn-sm">Delete</button>
              </div>
            </div>`;
          }).join('')}
        </div>
        <div class="paper-card stack-sm">
          <div class="row-between">
            <button type="button" id="h-prev" class="btn btn-sm">‹</button>
            <strong>${MONTHS[m]} ${y}</strong>
            <button type="button" id="h-next" class="btn btn-sm">›</button>
          </div>
          <div class="grid-calendar" style="text-align:center;font-size:11px;">${DAY_LETTERS.map((l) => `<div>${l}</div>`).join('')}</div>
          <div class="grid-calendar">${cells.join('')}</div>
        </div>
      </div>

      <section class="paper-card stack-md">
        <div class="row-between">
          <h3 class="heading-serif">Month-End Habit Report · ${MONTHS[m]} ${y}</h3>
          <button type="button" id="h-copy-rep" class="btn btn-sm">Copy Report</button>
        </div>
        <div class="grid-stats">
          <div class="paper-card" style="padding:12px;"><strong>${rep.overallPct}%</strong><div class="muted">Consistency</div></div>
          <div class="paper-card" style="padding:12px;"><strong>${rep.totalCompleted}/${rep.totalScheduled}</strong><div class="muted">Check-ins</div></div>
          <div class="paper-card" style="padding:12px;"><strong>${rep.bestMonthStreak}d</strong><div class="muted">Best streak</div></div>
          <div class="paper-card" style="padding:12px;"><strong>${state.habits.length}</strong><div class="muted">Habits</div></div>
        </div>
        <p style="font-size:13px;">${escapeHtml(rep.motivationMsg)}</p>
        <div class="row-gap">
          ${HABIT_SUGGESTIONS.map((s) => `<button type="button" data-hsug="${s.name}" data-hemo="${s.emoji}" data-hcol="${s.color}" class="btn btn-soft btn-sm">+ ${s.emoji} ${s.name}</button>`).join('')}
        </div>
      </section>
    </div>
  `;
}

export function bindHabits(ctx) {
  document.getElementById('hab-new')?.addEventListener('click', () => openHabitModal(null, ctx.rerender));
  document.getElementById('h-prev')?.addEventListener('click', () => { state.habitCalendarMonth -= 1; if (state.habitCalendarMonth < 0) { state.habitCalendarMonth = 11; state.habitCalendarYear -= 1; } ctx.rerender(); });
  document.getElementById('h-next')?.addEventListener('click', () => { state.habitCalendarMonth += 1; if (state.habitCalendarMonth > 11) { state.habitCalendarMonth = 0; state.habitCalendarYear += 1; } ctx.rerender(); });
  document.querySelectorAll('[data-hday]').forEach((b) => { b.onclick = () => { state.habitSelectedDate = b.dataset.hday; ctx.rerender(); }; });
  document.querySelectorAll('[data-htoggle]').forEach((b) => {
    b.onclick = async () => {
      const id = b.dataset.htoggle;
      const logs = { ...(state.habitLogs[id] || {}) };
      if (logs[state.habitSelectedDate]) delete logs[state.habitSelectedDate]; else logs[state.habitSelectedDate] = true;
      state.habitLogs[id] = logs;
      await idbPut('habitLogs', { id, dates: logs });
      ctx.rerender();
    };
  });
  document.querySelectorAll('[data-hedit]').forEach((b) => { b.onclick = () => openHabitModal(b.dataset.hedit, ctx.rerender); });
  document.querySelectorAll('[data-hdel]').forEach((b) => {
    b.onclick = () => confirmDialog('Delete Habit?', 'Remove this habit?', async () => {
      await idbDelete('habits', b.dataset.hdel);
      state.habits = state.habits.filter((x) => x.id !== b.dataset.hdel);
      ctx.rerender();
    });
  });
  document.querySelectorAll('[data-hsug]').forEach((b) => {
    b.onclick = () => openHabitModal(null, ctx.rerender, { name: b.dataset.hsug, emoji: b.dataset.hemo, color: b.dataset.hcol });
  });
  document.getElementById('h-copy-rep')?.addEventListener('click', () => {
    const rep = getMonthlyHabitReport(state.habitCalendarYear, state.habitCalendarMonth);
    const text = `Tavelle Habit Report (${MONTHS[state.habitCalendarMonth]} ${state.habitCalendarYear}): ${rep.overallPct}% (${rep.totalCompleted}/${rep.totalScheduled})`;
    navigator.clipboard?.writeText(text).then(() => showToast('Report copied.', '📋')).catch(() => showToast('Copy unavailable.', '⚠️'));
  });
}