import { DAY_LETTERS, MONTHS } from '../../config.js';
import { state } from '../../state.js';
import { formatDisplayDate, todayStr } from '../../utils/dates.js';
import { escapeHtml } from '../../utils/helpers.js';
import { idbDelete } from '../../database/db.js';
import { confirmDialog, openEventModal } from '../../components/modals.js';

export function renderCalendar() {
  const y = state.calYear, m = state.calMonth;
  const days = new Date(y, m + 1, 0).getDate();
  const first = new Date(y, m, 1).getDay();
  const cells = Array(first).fill('<div></div>');
  for (let d = 1; d <= days; d += 1) {
    const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const hasEv = state.events.some((e) => e.date === ds);
    cells.push(`<button type="button" data-cday="${ds}" class="btn btn-sm ${ds === state.calSelectedDate ? 'btn-accent' : ''}">${d}${hasEv ? ' 🎉' : ''}</button>`);
  }
  const dayEvents = state.events.filter((e) => e.date === state.calSelectedDate);

  return `
    <div class="stack-lg">
      <div class="row-between">
        <div><h2 class="heading-serif" style="font-size:30px;">Calendar</h2><p class="hand-note">Birthdays & special dates.</p></div>
        <button type="button" id="cal-add" class="btn btn-accent">+ Add Event</button>
      </div>
      <div class="paper-card stack-sm">
        <div class="row-between">
          <button type="button" id="cal-prev" class="btn btn-sm">‹</button>
          <strong>${MONTHS[m]} ${y}</strong>
          <button type="button" id="cal-next" class="btn btn-sm">›</button>
        </div>
        <div class="grid-calendar" style="text-align:center;font-size:11px;">${DAY_LETTERS.map((l) => `<div>${l}</div>`).join('')}</div>
        <div class="grid-calendar">${cells.join('')}</div>
      </div>
      <div class="paper-card stack-sm">
        <h3 class="heading-serif">${escapeHtml(formatDisplayDate(state.calSelectedDate))}</h3>
        ${dayEvents.map((ev) => `<div class="row-between"><div><strong>${escapeHtml(ev.title)}</strong>${ev.notes ? `<div class="muted">${escapeHtml(ev.notes)}</div>` : ''}</div><button type="button" data-edel="${ev.id}" class="btn btn-danger btn-sm">Delete</button></div>`).join('') || '<p class="muted">No events on this date.</p>'}
      </div>
    </div>
  `;
}

export function bindCalendar(ctx) {
  document.getElementById('cal-add')?.addEventListener('click', () => openEventModal(state.calSelectedDate || todayStr(), ctx.rerender));
  document.getElementById('cal-prev')?.addEventListener('click', () => { state.calMonth -= 1; if (state.calMonth < 0) { state.calMonth = 11; state.calYear -= 1; } ctx.rerender(); });
  document.getElementById('cal-next')?.addEventListener('click', () => { state.calMonth += 1; if (state.calMonth > 11) { state.calMonth = 0; state.calYear += 1; } ctx.rerender(); });
  document.querySelectorAll('[data-cday]').forEach((b) => { b.onclick = () => { state.calSelectedDate = b.dataset.cday; ctx.rerender(); }; });
  document.querySelectorAll('[data-edel]').forEach((b) => {
    b.onclick = () => confirmDialog('Delete Event?', 'Remove this calendar event?', async () => {
      await idbDelete('events', b.dataset.edel);
      state.events = state.events.filter((x) => x.id !== b.dataset.edel);
      ctx.rerender();
    });
  });
}