import { MOODS, QUOTES } from '../../config.js';
import { state } from '../../state.js';
import { formatDisplayDate, getProfileMeta, todayStr } from '../../utils/dates.js';
import { escapeHtml, uid } from '../../utils/helpers.js';
import { idbPut } from '../../database/db.js';
import { renderAvatar, showToast } from '../../components/shared.js';
import { openEventModal, openLightbox } from '../../components/modals.js';
import { getDailyHabitStats, getHabitLog, isHabitScheduledOn } from '../habits/habitStats.js';

export function renderDashboard(ctx) {
  const today = todayStr();
  const now = new Date();
  const quote = QUOTES[now.getDate() % QUOTES.length];
  const todayEntry = state.entries.find((e) => e.date === today);
  const habitStats = getDailyHabitStats(today);
  const meta = getProfileMeta(state.settings.userDob);
  const g = state.settings.savingsGoal;
  const saved = (state.settings.savingsLogs || []).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const pct = g.targetAmount > 0 ? Math.min(100, Math.round((saved / g.targetAmount) * 100)) : 0;
  const scheduledToday = state.habits.filter((h) => isHabitScheduledOn(h, today));
  const dailyAff = state.settings.dailyAffirmation?.text;

  return `
    <div class="stack-lg">
      <section class="paper-card hero-card">
        <div class="washi-tape"></div>
        <div class="row-between hero-row">
          <div class="row-gap hero-identity" style="gap:14px;">
            ${renderAvatar(60, { preferBrand: true })}
            <div class="hero-copy">
              <p class="muted" style="font-size:12px;font-weight:700;">${escapeHtml(formatDisplayDate(today))}${meta.daysToBirthday === 0 ? ' · 🎂 Birthday!' : ''}</p>
              <h2 class="heading-serif hero-greeting">Hello, ${escapeHtml(state.settings.userName)}</h2>
              <p class="hand-note">"${escapeHtml(dailyAff || quote)}"</p>
            </div>
          </div>
          <div class="row-gap hero-actions">
            <button type="button" id="dash-quick-journal" class="btn btn-accent">✍️ Quick Entry</button>
            <button type="button" id="dash-go-todo" class="btn">☑️ To-Do</button>
          </div>
        </div>
      </section>

      <section class="grid-3">
        <div class="paper-card stack-sm">
          <h3 class="heading-serif">Today's Mood</h3>
          <div class="grid-3" style="gap:8px;">
            ${MOODS.map((m) => `<button type="button" data-mood="${m.id}" class="btn btn-sm ${todayEntry?.mood === m.id ? 'btn-accent' : ''}">${m.emoji} ${m.label}</button>`).join('')}
          </div>
        </div>
        <div class="paper-card stack-sm">
          <div class="row-between"><h3 class="heading-serif">Habits Today (${habitStats.pct}%)</h3><button type="button" id="dash-go-habits" class="btn btn-sm">All</button></div>
          <div class="progress-track"><div class="progress-fill" style="width:${habitStats.pct}%"></div></div>
          <div class="stack-sm">
            ${scheduledToday.map((h) => {
              const done = getHabitLog(h.id, today);
              return `<button type="button" data-dash-htoggle="${h.id}" class="btn btn-sm ${done ? 'btn-accent' : ''}" style="justify-content:flex-start;">${done ? '✓' : '○'} ${h.emoji} ${escapeHtml(h.name)}</button>`;
            }).join('') || '<p class="muted">No habits scheduled today.</p>'}
          </div>
        </div>
        <div class="paper-card stack-sm">
          <h3 class="heading-serif">Savings Goal</h3>
          <strong>${escapeHtml(g.title)} (${pct}%)</strong>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <p class="muted" style="font-size:12px;">${escapeHtml(g.currency)}${saved.toLocaleString()} / ${escapeHtml(g.currency)}${Number(g.targetAmount || 0).toLocaleString()}</p>
          <button type="button" id="dash-go-savings" class="btn btn-soft btn-sm">Open Savings</button>
        </div>
      </section>

      <section class="grid-2">
        <div class="paper-card stack-md">
          <div class="row-between"><h3 class="heading-serif">Recent Memories</h3><button type="button" id="dash-go-memories" class="btn btn-sm">Gallery</button></div>
          <div class="grid-2">
            ${state.memories.slice(0, 4).map((p) => `<div class="polaroid" data-mem="${p.id}"><img src="${p.dataUrl}" alt="${escapeHtml(p.caption)}" /><div class="polaroid-caption">${escapeHtml(p.caption || 'Memory')}</div></div>`).join('') || '<p class="muted">No memories yet.</p>'}
          </div>
        </div>
        <div class="paper-card stack-md">
          <div class="row-between"><h3 class="heading-serif">Upcoming Dates</h3><button type="button" id="dash-add-event" class="btn btn-sm">+ Add</button></div>
          ${state.events.filter((e) => e.date >= today).slice(0, 5).map((ev) => `<div class="paper-card" style="padding:12px;"><strong>${escapeHtml(ev.title)}</strong><div class="muted" style="font-size:12px;">${escapeHtml(formatDisplayDate(ev.date))}</div></div>`).join('') || '<p class="muted">No upcoming dates.</p>'}
        </div>
      </section>
    </div>
  `;
}

export function bindDashboard(ctx) {
  document.getElementById('dash-quick-journal')?.addEventListener('click', () => { state.editingEntryId = null; state.journalMode = 'quick'; ctx.navigate('journal'); });
  document.getElementById('dash-go-todo')?.addEventListener('click', () => ctx.navigate('todo'));
  document.getElementById('dash-go-habits')?.addEventListener('click', () => ctx.navigate('habits'));
  document.getElementById('dash-go-savings')?.addEventListener('click', () => ctx.navigate('savings'));
  document.getElementById('dash-go-memories')?.addEventListener('click', () => ctx.navigate('memories'));
  document.getElementById('dash-add-event')?.addEventListener('click', () => openEventModal(todayStr(), ctx.rerender));

  document.querySelectorAll('[data-mood]').forEach((btn) => {
    btn.onclick = async () => {
      const today = todayStr();
      let entry = state.entries.find((e) => e.date === today);
      if (entry) entry.mood = btn.dataset.mood;
      else {
        entry = { id: uid('ent'), date: today, type: 'quick', mood: btn.dataset.mood, happened: '', bestMoment: '', people: '', places: '', grateful: '', learned: '', notes: '', photos: [], audio: null };
        state.entries.unshift(entry);
      }
      await idbPut('entries', entry);
      showToast('Mood saved.', '✨');
      ctx.rerender();
    };
  });

  document.querySelectorAll('[data-dash-htoggle]').forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.dashHtoggle;
      const today = todayStr();
      const logs = { ...(state.habitLogs[id] || {}) };
      if (logs[today]) delete logs[today];
      else logs[today] = true;
      state.habitLogs[id] = logs;
      await idbPut('habitLogs', { id, dates: logs });
      showToast(logs[today] ? 'Habit checked in.' : 'Habit unchecked.', '🌿');
      ctx.rerender();
    };
  });

  document.querySelectorAll('[data-mem]').forEach((el) => { el.onclick = () => openLightbox(el.dataset.mem, ctx.rerender); });
}