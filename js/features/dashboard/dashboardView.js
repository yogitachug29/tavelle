import { MOODS, QUOTES, STEP_RANGES } from '../../config.js';
import { state } from '../../state.js';
import { formatDisplayDate, getProfileMeta, todayStr } from '../../utils/dates.js';
import { escapeHtml, uid } from '../../utils/helpers.js';
import { idbDelete, idbPut } from '../../database/db.js';
import { renderAvatar, showToast } from '../../components/shared.js';
import { openEventModal, openLightbox } from '../../components/modals.js';
import { getDailyHabitStats, getHabitLog, isHabitScheduledOn } from '../habits/habitStats.js';

function getSavingsCountdown(targetDateStr, today) {
  if (!targetDateStr) return '';
  const [ty, tm, td] = String(targetDateStr).split('-').map(Number);
  const [y, m, d] = String(today).split('-').map(Number);
  if (!ty || !tm || !td || !y || !m || !d) return '';
  const diffDays = Math.ceil((new Date(ty, tm - 1, td) - new Date(y, m - 1, d)) / 86400000);
  const label = diffDays > 0 ? `${diffDays}d left` : diffDays === 0 ? 'Due today' : 'Target passed';
  return `${label} · ${formatDisplayDate(targetDateStr)}`;
}

export function renderDashboard(ctx) {
  const today = todayStr();
  const now = new Date();
  const quote = QUOTES[now.getDate() % QUOTES.length];
  const todayEntry = state.entries.find((e) => e.date === today);
  const habitStats = getDailyHabitStats(today);
  const meta = getProfileMeta(state.settings.userDob);

  const g = state.settings.savingsGoal || {};
  const currency = g.currency || '$';
  const target = Math.max(0, Number(g.targetAmount) || 600);
  const logs = Array.isArray(state.settings.savingsLogs) ? state.settings.savingsLogs : [];
  const saved = logs.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  const countdownText = getSavingsCountdown(g.targetDate, today);

  const scheduledToday = state.habits.filter((h) => isHabitScheduledOn(h, today));
  const dailyAff = state.settings.dailyAffirmation?.text;
  const todos = Array.isArray(state.todos) ? state.todos : [];
  const doneTodos = todos.filter((t) => t.done).length;
  const todayPhoto = state.memories.find((m) => m.date === today);

  const hiddenMoods = Array.isArray(state.settings.hiddenMoods) ? state.settings.hiddenMoods : [];
  const visibleMoods = MOODS.filter((m) => !hiddenMoods.includes(m.id));
  const customMoods = Array.isArray(state.settings.customMoods) ? state.settings.customMoods : [];

  const homeCards = state.settings.homeCards || {};
  const isVisible = (key) => homeCards[key]?.hidden !== true;
  const cardTitle = (key, fallback) => homeCards[key]?.title?.trim() || fallback;
  const cardEmoji = (key) => homeCards[key]?.emoji?.trim() || '';

  return `
    <div class="stack-md tavelle-home-stack">
      <!-- Botanical Hero + Affirmation Card -->
      <section class="paper-card hero-card home-hero-card">
        <div class="home-hero-top">
          <div class="row-gap" style="gap:14px;align-items:center;">
            ${renderAvatar(64)}
            <div class="hero-copy">
              <p class="home-date-label">${escapeHtml(formatDisplayDate(today))}${meta.daysToBirthday === 0 ? ' · <span class="btn-emoji">🎂</span> Birthday!' : ''}</p>
              <h2 class="heading-serif hero-greeting">Hello, ${escapeHtml(state.settings.userName || 'Friend')} <span class="sparkle-accent">✧</span></h2>
            </div>
          </div>
          <div class="home-botanical-deco" aria-hidden="true">✿</div>
        </div>

        ${isVisible('affirmation') ? `
          <div class="home-affirmation-block">
            <div class="home-card-heading">
              <span class="card-icon-accent btn-emoji">${cardEmoji('affirmation') || '✦'}</span>
              <h3 class="heading-serif">${escapeHtml(cardTitle('affirmation', 'Affirmation for the Day'))}</h3>
            </div>
            <p class="hand-note home-affirmation-quote">“${escapeHtml(dailyAff || quote)}”</p>
          </div>
        ` : ''}

        <div class="home-hero-footer">
          <button type="button" id="dash-customize-home" class="home-text-action"><span class="btn-emoji">⚙</span> Customize Home</button>
          <button type="button" id="dash-quick-journal" class="btn btn-sm btn-accent"><span class="btn-emoji">✍️</span> Quick Entry</button>
        </div>
      </section>

      <!-- To-Do Card -->
      ${isVisible('tasks') ? `
        <section class="paper-card stack-sm">
          <div class="row-between">
            <div class="home-card-heading">
              <span class="card-icon-accent btn-emoji">${cardEmoji('tasks') || '☑️'}</span>
              <h3 class="heading-serif">${escapeHtml(cardTitle('tasks', 'To-Do'))}</h3>
            </div>
            <button type="button" id="dash-go-todo" class="home-text-action">Open To-Do →</button>
          </div>
          <div class="home-inline-form">
            <input id="dash-todo-input" type="text" class="input" placeholder="Add a task" maxlength="120" />
            <button type="button" id="dash-todo-add" class="btn btn-accent">Add</button>
          </div>
          <p class="muted" style="font-size:13px;">${doneTodos} of ${todos.length} complete</p>
          <div class="home-checklist">
            ${todos.slice(0, 6).map((t) => `
              <label class="home-check-row ${t.done ? 'is-done' : ''}">
                <input type="checkbox" data-dash-todo-tog="${escapeHtml(t.id)}" ${t.done ? 'checked' : ''} />
                <span>${escapeHtml(t.title)}</span>
              </label>
            `).join('') || '<p class="muted" style="font-size:13px;">No tasks yet.</p>'}
          </div>
        </section>
      ` : ''}

      <!-- Today's Mood Card -->
      ${isVisible('mood') ? `
        <section class="paper-card stack-sm">
          <div class="row-between">
            <div class="home-card-heading">
              <span class="card-icon-accent btn-emoji">${cardEmoji('mood') || '☀'}</span>
              <h3 class="heading-serif">${escapeHtml(cardTitle('mood', "Today's Mood"))}</h3>
            </div>
            <button type="button" id="dash-edit-moods" class="home-text-action"><span class="btn-emoji">⚙</span> Edit moods</button>
          </div>
          <div class="mood-pill-grid">
            ${visibleMoods.map((m) => `
              <button type="button" data-mood="${escapeHtml(m.id)}" aria-pressed="${todayEntry?.mood === m.id}" class="mood-pill ${todayEntry?.mood === m.id ? 'active' : ''}" style="--mood-bg:${m.bg};">
                <span class="btn-emoji">${m.emoji}</span>
                <span>${escapeHtml(m.label)}</span>
              </button>
            `).join('')}
            ${customMoods.map((cm) => `
              <button type="button" data-mood="custom:${escapeHtml(cm.id)}" aria-pressed="${todayEntry?.mood === `custom:${cm.id}`}" class="mood-pill ${todayEntry?.mood === `custom:${cm.id}` ? 'active' : ''}" style="--mood-bg:var(--accent-soft);">
                <span class="btn-emoji">${escapeHtml(cm.emoji || '🌸')}</span>
                <span>${escapeHtml(cm.name)}</span>
              </button>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <!-- Step Tracker Card -->
      ${isVisible('steps') ? `
        <section class="paper-card stack-sm">
          <div class="home-card-heading">
            <span class="card-icon-accent btn-emoji">${cardEmoji('steps') || '👣'}</span>
            <h3 class="heading-serif">${escapeHtml(cardTitle('steps', 'Step Tracker'))}</h3>
          </div>
          <p class="muted" style="font-size:13px;">Choose the range that matches today’s step count.</p>
          <div class="step-range-grid">
            ${(STEP_RANGES || []).map((r) => {
              const mid = Number.isFinite(r.max) ? Math.round((r.min + r.max) / 2) : (r.min || 10000);
              const active = todayEntry?.steps != null && todayEntry?.steps !== '' &&
                Number(todayEntry.steps) >= (r.min || 0) &&
                (!Number.isFinite(r.max) || Number(todayEntry.steps) <= r.max);
              return `
                <button type="button" data-steps="${mid}" aria-pressed="${Boolean(active)}" class="step-pill ${active ? 'active' : ''}">
                  ${escapeHtml(r.id)}
                </button>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}

      <!-- Habit Tracker Card -->
      ${isVisible('habits') ? `
        <section class="paper-card stack-sm">
          <div class="row-between">
            <div class="home-card-heading">
              <span class="card-icon-accent btn-emoji">${cardEmoji('habits') || '📊'}</span>
              <h3 class="heading-serif">${escapeHtml(cardTitle('habits', 'Habit Tracker'))}</h3>
            </div>
            <button type="button" id="dash-go-habits" class="home-text-action">All →</button>
          </div>
          <p class="muted" style="font-size:13px;">${habitStats.done} of ${habitStats.total} completed today</p>
          <div class="progress-track"><div class="progress-fill" style="width:${habitStats.pct}%"></div></div>
          <div class="home-checklist">
            ${scheduledToday.map((h) => {
              const done = getHabitLog(h.id, today);
              return `
                <label class="home-check-row ${done ? 'is-done' : ''}">
                  <input type="checkbox" data-dash-htoggle="${escapeHtml(h.id)}" ${done ? 'checked' : ''} />
                  <span><span class="habit-emoji">${h.emoji}</span> ${escapeHtml(h.name)}</span>
                </label>
              `;
            }).join('') || '<p class="muted" style="font-size:13px;">No habits scheduled today.</p>'}
          </div>
        </section>
      ` : ''}

      <!-- Quick Entry for the Day Card -->
      ${isVisible('entry') ? `
        <section class="paper-card stack-sm">
          <div class="home-card-heading">
            <span class="card-icon-accent btn-emoji">${cardEmoji('entry') || '📝'}</span>
            <h3 class="heading-serif">${escapeHtml(cardTitle('entry', 'Quick Entry for the Day'))}</h3>
          </div>
          <p class="muted" style="font-size:13px;">Take a moment to pause. How did today feel?</p>
          <textarea id="dash-entry-text" rows="3" class="textarea" placeholder="One thing I want to remember...">${escapeHtml(todayEntry?.happened || '')}</textarea>
          <div class="row-between">
            <button type="button" id="dash-entry-save" class="btn btn-accent">+ Save entry</button>
            ${todayEntry?.happened ? '<button type="button" id="dash-go-journal" class="home-text-action">Open Journal →</button>' : ''}
          </div>
        </section>
      ` : ''}

      <!-- Savings Card -->
      ${isVisible('savings') ? `
        <section class="paper-card stack-sm">
          <div class="row-between">
            <div class="home-card-heading">
              <span class="card-icon-accent btn-emoji">${cardEmoji('savings') || '👛'}</span>
              <h3 class="heading-serif">${escapeHtml(cardTitle('savings', 'Savings'))}</h3>
            </div>
            <button type="button" id="dash-go-savings" class="home-text-action">Open Savings →</button>
          </div>
          <div class="row-between">
            <span class="muted" style="font-size:13px;">${escapeHtml(g.title || 'A little getaway')}</span>
            ${countdownText ? `<span class="pill pill-warm">${escapeHtml(countdownText)}</span>` : ''}
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <p style="font-size:14px;">
            <strong style="color:var(--accent);">${escapeHtml(currency)}${saved.toLocaleString()}</strong>
            <span class="muted"> of ${escapeHtml(currency)}${target.toLocaleString()} saved</span>
          </p>
          <label class="muted" style="font-size:12px;font-weight:700;">Deposit amount (${escapeHtml(currency)})</label>
          <div class="home-inline-form">
            <input id="dash-deposit-amt" type="number" min="0.01" step="0.01" class="input" placeholder="0.00" />
            <button type="button" id="dash-deposit-add" class="btn btn-accent">+ Add deposit</button>
          </div>
        </section>
      ` : ''}

      <!-- Photo of the Day Card -->
      ${isVisible('photo') ? `
        <section class="paper-card stack-sm">
          <div class="home-card-heading">
            <span class="card-icon-accent btn-emoji">${cardEmoji('photo') || '🖼️'}</span>
            <h3 class="heading-serif">${escapeHtml(cardTitle('photo', 'Photo of the Day'))}</h3>
          </div>
          ${todayPhoto ? `
            <div class="polaroid" data-mem="${escapeHtml(todayPhoto.id)}" style="max-width:260px;">
              <img src="${todayPhoto.dataUrl}" alt="${escapeHtml(todayPhoto.caption || 'Today’s photo')}" />
              <div class="polaroid-caption">${escapeHtml(todayPhoto.caption || 'Today’s little moment')}</div>
            </div>
          ` : '<p class="muted" style="font-size:13px;">Save one photo that tells a little of today’s story.</p>'}
          <div class="row-gap">
            <label class="btn" style="cursor:pointer;">
              + ${todayPhoto ? 'Replace photo' : 'Add photo'}
              <input id="dash-photo-input" type="file" accept="image/*" class="hidden" />
            </label>
            ${todayPhoto ? `<button type="button" id="dash-photo-remove" class="btn btn-sm">Remove photo</button>` : ''}
          </div>
        </section>
      ` : ''}

      <!-- Upcoming Dates (shown only when scheduled for today or tomorrow) -->
      ${isVisible('dates') ? (() => {
        const nextDate = new Date(now);
        nextDate.setDate(nextDate.getDate() + 1);
        const tomorrow = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`;
        const nearEvents = state.events.filter((e) => e.date === today || e.date === tomorrow);
        if (!nearEvents.length) return '';
        return `
          <section class="paper-card stack-sm">
            <div class="row-between">
              <h3 class="heading-serif">Important Dates</h3>
              <button type="button" id="dash-add-event" class="btn btn-sm">+ Add</button>
            </div>
            ${nearEvents.map((ev) => `
              <div class="event-row">
                <span class="pill pill-warm">${ev.date === today ? 'Today' : 'Tomorrow'}</span>
                <strong>${escapeHtml(ev.title)}</strong>
              </div>
            `).join('')}
          </section>
        `;
      })() : ''}
    </div>
  `;
}

async function upsertTodayEntry(patch) {
  const today = todayStr();
  let entry = state.entries.find((e) => e.date === today);
  if (!entry) {
    entry = {
      id: uid('ent'),
      date: today,
      type: 'quick',
      mood: 'happy',
      happened: '',
      bestMoment: '',
      people: '',
      places: '',
      grateful: '',
      learned: '',
      notes: '',
      photos: [],
      audio: null
    };
    state.entries.unshift(entry);
  }
  Object.assign(entry, patch);
  await idbPut('entries', entry);
}

function openCustomizeHomeModal(ctx) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  const g = state.settings.savingsGoal || {};
  const affText = state.settings.dailyAffirmation?.text || '';
  const sections = [
    ['affirmation', 'Affirmation for the Day'],
    ['tasks', 'To-Do'],
    ['mood', "Today's Mood"],
    ['steps', 'Step Tracker'],
    ['habits', 'Habit Tracker'],
    ['entry', 'Quick Entry for the Day'],
    ['savings', 'Savings'],
    ['photo', 'Photo of the Day'],
    ['dates', 'Important Dates']
  ];

  root.innerHTML = `
    <div class="modal-backdrop" id="home-custom-backdrop">
      <div class="paper-card modal-card stack-md">
        <div class="row-between">
          <h3 class="heading-serif">Customize Home</h3>
          <button type="button" id="hc-close" class="icon-btn">×</button>
        </div>
        <div class="stack-sm">
          ${sections.map(([key, label]) => {
            const cfg = state.settings.homeCards?.[key] || {};
            return `
              <div class="paper-card" style="padding:12px;">
                <label class="row-between" style="cursor:pointer;margin-bottom:8px;">
                  <strong>Show ${label}</strong>
                  <input type="checkbox" data-hc-vis="${key}" ${cfg.hidden ? '' : 'checked'} />
                </label>
                <div class="grid-2" style="gap:8px;">
                  <input class="input" data-hc-title="${key}" value="${escapeHtml(cfg.title || '')}" placeholder="${label}" />
                  <input class="input" data-hc-emoji="${key}" value="${escapeHtml(cfg.emoji || '')}" placeholder="Emoji" maxlength="8" />
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="stack-sm">
          <label class="muted" style="font-size:12px;font-weight:700;">Custom Affirmation</label>
          <textarea id="hc-aff" rows="2" class="textarea" placeholder="Leave blank for daily rotation">${escapeHtml(affText)}</textarea>
        </div>
        <div class="grid-2">
          <div class="stack-sm">
            <label class="muted" style="font-size:12px;font-weight:700;">Savings Goal Title</label>
            <input id="hc-sav-title" class="input" value="${escapeHtml(g.title || '')}" />
          </div>
          <div class="stack-sm">
            <label class="muted" style="font-size:12px;font-weight:700;">Target Date</label>
            <input id="hc-sav-date" type="date" class="input" value="${escapeHtml(g.targetDate || '')}" />
          </div>
        </div>
        <button type="button" id="hc-save" class="btn btn-accent">Save Home Layout</button>
      </div>
    </div>
  `;

  const close = () => { root.innerHTML = ''; };
  document.getElementById('home-custom-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'home-custom-backdrop') close();
  });
  document.getElementById('hc-close')?.addEventListener('click', close);
  document.getElementById('hc-save')?.addEventListener('click', async () => {
    const nextCards = {};
    for (const [key] of sections) {
      const vis = Boolean(document.querySelector(`[data-hc-vis="${key}"]`)?.checked);
      const title = (document.querySelector(`[data-hc-title="${key}"]`)?.value || '').trim();
      const emoji = (document.querySelector(`[data-hc-emoji="${key}"]`)?.value || '').trim();
      nextCards[key] = { hidden: !vis, title, emoji };
    }
    state.settings.homeCards = nextCards;
    const customAff = (document.getElementById('hc-aff')?.value || '').trim();
    if (customAff) {
      state.settings.dailyAffirmation = { date: todayStr(), text: customAff };
    }
    state.settings.savingsGoal = {
      ...g,
      title: (document.getElementById('hc-sav-title')?.value || '').trim() || g.title || 'My Dream Goal',
      targetDate: document.getElementById('hc-sav-date')?.value || ''
    };
    await idbPut('settings', state.settings);
    showToast('Home layout saved.', '✨');
    close();
    ctx.rerender();
  });
}

function openEditMoodsModal(ctx) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  const hidden = new Set(Array.isArray(state.settings.hiddenMoods) ? state.settings.hiddenMoods : []);
  const customMoods = Array.isArray(state.settings.customMoods) ? [...state.settings.customMoods] : [];

  root.innerHTML = `
    <div class="modal-backdrop" id="mood-edit-backdrop">
      <div class="paper-card modal-card stack-md">
        <div class="row-between">
          <h3 class="heading-serif">Edit Moods</h3>
          <button type="button" id="me-close" class="icon-btn">×</button>
        </div>
        <div class="stack-sm">
          ${MOODS.map((m) => `
            <label class="row-between paper-card" style="padding:10px 12px;cursor:pointer;">
              <span>${m.emoji} ${m.label}</span>
              <input type="checkbox" data-me-mood="${m.id}" ${hidden.has(m.id) ? '' : 'checked'} />
            </label>
          `).join('')}
        </div>
        <div class="home-inline-form">
          <input id="me-new-emoji" class="input" style="max-width:72px;" placeholder="🌸" maxlength="6" />
          <input id="me-new-name" class="input" placeholder="Custom mood name" maxlength="24" />
          <button type="button" id="me-add-custom" class="btn btn-soft">Add</button>
        </div>
        <button type="button" id="me-save" class="btn btn-accent">Save Moods</button>
      </div>
    </div>
  `;

  const close = () => { root.innerHTML = ''; };
  document.getElementById('mood-edit-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'mood-edit-backdrop') close();
  });
  document.getElementById('me-close')?.addEventListener('click', close);
  document.getElementById('me-add-custom')?.addEventListener('click', () => {
    const name = (document.getElementById('me-new-name')?.value || '').trim();
    const emoji = (document.getElementById('me-new-emoji')?.value || '').trim() || '🌸';
    if (!name) return showToast('Enter a mood name.', '⚠️');
    customMoods.push({ id: uid('mood'), name, emoji });
    state.settings.customMoods = customMoods;
    close();
    openEditMoodsModal(ctx);
  });
  document.getElementById('me-save')?.addEventListener('click', async () => {
    const nextHidden = [];
    MOODS.forEach((m) => {
      const checked = Boolean(document.querySelector(`[data-me-mood="${m.id}"]`)?.checked);
      if (!checked) nextHidden.push(m.id);
    });
    state.settings.hiddenMoods = nextHidden;
    state.settings.customMoods = customMoods;
    await idbPut('settings', state.settings);
    showToast('Moods updated.', '💗');
    close();
    ctx.rerender();
  });
}

export function bindDashboard(ctx) {
  document.getElementById('dash-customize-home')?.addEventListener('click', () => openCustomizeHomeModal(ctx));
  document.getElementById('dash-edit-moods')?.addEventListener('click', () => openEditMoodsModal(ctx));

  document.getElementById('dash-quick-journal')?.addEventListener('click', () => {
    state.editingEntryId = null;
    state.journalMode = 'quick';
    ctx.navigate('journal');
  });
  document.getElementById('dash-go-todo')?.addEventListener('click', () => ctx.navigate('todo'));
  document.getElementById('dash-go-habits')?.addEventListener('click', () => ctx.navigate('habits'));
  document.getElementById('dash-go-savings')?.addEventListener('click', () => ctx.navigate('savings'));
  document.getElementById('dash-go-journal')?.addEventListener('click', () => ctx.navigate('journal'));
  document.getElementById('dash-add-event')?.addEventListener('click', () => openEventModal(todayStr(), ctx.rerender));

  // Inline To-Do add & toggle
  document.getElementById('dash-todo-add')?.addEventListener('click', async () => {
    const input = document.getElementById('dash-todo-input');
    const title = (input?.value || '').trim();
    if (!title) return showToast('Enter a task.', '⚠️');
    const item = { id: uid('todo'), title, done: false, createdAt: todayStr() };
    state.todos = [item, ...(state.todos || [])];
    await idbPut('goals', { ...item, category: 'To-Do', completed: false, isTodo: true });
    showToast('Task added.', '☑️');
    ctx.rerender();
  });

  document.querySelectorAll('[data-dash-todo-tog]').forEach((cb) => {
    cb.onchange = async () => {
      const item = (state.todos || []).find((t) => t.id === cb.dataset.dashTodoTog);
      if (!item) return;
      item.done = cb.checked;
      await idbPut('goals', { ...item, category: 'To-Do', completed: item.done, isTodo: true });
      ctx.rerender();
    };
  });

  // Mood
  document.querySelectorAll('[data-mood]').forEach((btn) => {
    btn.onclick = async () => {
      const current = state.entries.find((e) => e.date === todayStr())?.mood;
      await upsertTodayEntry({ mood: current === btn.dataset.mood ? '' : btn.dataset.mood });
      showToast('Mood saved.', '✨');
      ctx.rerender();
    };
  });

  // Steps
  document.querySelectorAll('[data-steps]').forEach((btn) => {
    btn.onclick = async () => {
      const steps = Number(btn.dataset.steps) || 0;
      await upsertTodayEntry({ steps });
      showToast('Steps logged.', '👟');
      ctx.rerender();
    };
  });

  // Habits
  document.querySelectorAll('[data-dash-htoggle]').forEach((cb) => {
    cb.onchange = async () => {
      const id = cb.dataset.dashHtoggle;
      const today = todayStr();
      const logs = { ...(state.habitLogs[id] || {}) };
      if (cb.checked) logs[today] = true;
      else delete logs[today];
      state.habitLogs[id] = logs;
      await idbPut('habitLogs', { id, dates: logs });
      ctx.rerender();
    };
  });

  // Quick Entry inline save
  document.getElementById('dash-entry-save')?.addEventListener('click', async () => {
    const text = (document.getElementById('dash-entry-text')?.value || '').trim();
    if (!text) return showToast('Write a quick note first.', '⚠️');
    await upsertTodayEntry({ happened: text });
    showToast('Entry saved to your journal.', '📖');
    ctx.rerender();
  });

  // Savings deposit
  document.getElementById('dash-deposit-add')?.addEventListener('click', async () => {
    const input = document.getElementById('dash-deposit-amt');
    const amount = Number(input?.value);
    if (!Number.isFinite(amount) || amount <= 0) return showToast('Enter a deposit amount.', '⚠️');
    state.settings.savingsLogs = Array.isArray(state.settings.savingsLogs) ? state.settings.savingsLogs : [];
    state.settings.savingsLogs.unshift({ id: uid('sav'), amount, date: todayStr(), note: 'Quick deposit' });
    await idbPut('settings', state.settings);
    showToast('Deposit added.', '🐷');
    ctx.rerender();
  });

  // Photo of the Day upload & remove
  document.getElementById('dash-photo-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const mem = {
        id: uid('mem'),
        date: todayStr(),
        tag: 'Memory',
        caption: "Today's little moment",
        description: '',
        dataUrl: String(reader.result || '')
      };
      await idbPut('memories', mem);
      state.memories.unshift(mem);
      showToast('Photo of the day saved.', '📸');
      ctx.rerender();
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('dash-photo-remove')?.addEventListener('click', async () => {
    const todayPhoto = state.memories.find((m) => m.date === todayStr());
    if (!todayPhoto) return;
    await idbDelete('memories', todayPhoto.id);
    state.memories = state.memories.filter((m) => m.id !== todayPhoto.id);
    showToast("Today's photo removed.", '🗑️');
    ctx.rerender();
  });

  document.querySelectorAll('[data-mem]').forEach((el) => {
    el.onclick = () => openLightbox(el.dataset.mem, ctx.rerender);
  });
}