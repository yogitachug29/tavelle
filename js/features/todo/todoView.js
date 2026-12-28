import { state } from '../../state.js';
import { todayStr } from '../../utils/dates.js';
import { escapeHtml, uid } from '../../utils/helpers.js';
import { idbDelete, idbPut } from '../../database/db.js';
import { showToast } from '../../components/shared.js';
import { getDailyAffirmationUnique } from './affirmationsService.js';

function normalizeSavedList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) =>
    typeof item === 'string'
      ? { id: `legacy_${idx}`, text: item, savedAt: '' }
      : item
  );
}

export function renderTodo() {
  const dailyQuote = state.settings.dailyAffirmation?.text || 'Loading today’s affirmation...';
  const saved = normalizeSavedList(state.settings.savedAffirmations);
  const isSaved = saved.some((s) => s.text === dailyQuote);
  const todos = Array.isArray(state.todos) ? state.todos : [];

  return `
    <div class="stack-lg">
      <div class="row-between">
        <div><h2 class="heading-serif" style="font-size:30px;">To-Do & Affirmations</h2><p class="hand-note">A little space for all your chapters.</p></div>
        <button type="button" id="aff-fresh" class="btn btn-sm">Next Unseen</button>
      </div>

      <section class="paper-card hero-card stack-sm">
        <span class="pill pill-warm">Daily Affirmation</span>
        <p class="hand-note" style="font-size:26px;color:var(--ink);">"${escapeHtml(dailyQuote)}"</p>
        <div class="row-gap">
          <button type="button" id="aff-save" class="btn ${isSaved ? 'btn-soft' : 'btn-accent'} btn-sm">${isSaved ? 'Saved in Collection ✓' : 'Save to Collection'}</button>
        </div>
        ${saved.length ? `
          <div class="stack-sm" style="margin-top:8px;">
            <strong style="font-size:12px;">My Collection (${saved.length})</strong>
            ${saved.map((q) => `
              <div class="row-between paper-card" style="padding:10px 12px;">
                <span style="font-size:13px;">${escapeHtml(q.text)}</span>
                <button type="button" data-aff-rm="${escapeHtml(q.id)}" class="btn btn-sm">Remove</button>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </section>

      <section class="paper-card stack-sm">
        <div class="row-gap">
          <input id="todo-input" class="input" style="flex:1;" placeholder="Add a to-do item..." />
          <button type="button" id="todo-add" class="btn btn-accent">Add</button>
        </div>
        ${todos.map((t) => `
          <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--border-soft);">
            <button type="button" data-todo-tog="${t.id}" class="btn btn-sm ${t.done ? 'btn-accent' : ''}">${t.done ? '✓' : '○'} ${escapeHtml(t.title)}</button>
            <button type="button" data-todo-del="${t.id}" class="btn btn-danger btn-sm">Delete</button>
          </div>
        `).join('') || '<p class="muted">No to-dos yet.</p>'}
      </section>
    </div>
  `;
}

export function bindTodo(ctx) {
  document.getElementById('aff-fresh')?.addEventListener('click', async () => {
    await getDailyAffirmationUnique(true);
    showToast('Fresh unseen affirmation loaded.', '✨');
    ctx.rerender();
  });

  document.getElementById('aff-save')?.addEventListener('click', async () => {
    const dailyQuote = state.settings.dailyAffirmation?.text;
    if (!dailyQuote) return;
    const list = normalizeSavedList(state.settings.savedAffirmations);
    const exists = list.some((item) => item.text === dailyQuote);
    state.settings.savedAffirmations = exists
      ? list.filter((item) => item.text !== dailyQuote)
      : [{ id: uid('aff'), text: dailyQuote, savedAt: todayStr() }, ...list];
    await idbPut('settings', state.settings);
    showToast(exists ? 'Removed from collection.' : 'Saved to collection.', '💜');
    ctx.rerender();
  });

  document.querySelectorAll('[data-aff-rm]').forEach((btn) => {
    btn.onclick = async () => {
      const list = normalizeSavedList(state.settings.savedAffirmations);
      state.settings.savedAffirmations = list.filter((item) => item.id !== btn.dataset.affRm);
      await idbPut('settings', state.settings);
      ctx.rerender();
    };
  });

  document.getElementById('todo-add')?.addEventListener('click', async () => {
    const title = document.getElementById('todo-input').value.trim();
    if (!title) return showToast('Enter a task first.', '⚠️');
    const item = { id: uid('todo'), title, done: false, createdAt: todayStr() };
    state.todos = [item, ...(state.todos || [])];
    await idbPut('goals', { ...item, category: 'To-Do', completed: false, isTodo: true });
    ctx.rerender();
  });

  document.querySelectorAll('[data-todo-tog]').forEach((btn) => {
    btn.onclick = async () => {
      const item = (state.todos || []).find((t) => t.id === btn.dataset.todoTog);
      if (!item) return;
      item.done = !item.done;
      await idbPut('goals', { ...item, category: 'To-Do', completed: item.done, isTodo: true });
      ctx.rerender();
    };
  });

  document.querySelectorAll('[data-todo-del]').forEach((btn) => {
    btn.onclick = async () => {
      state.todos = (state.todos || []).filter((t) => t.id !== btn.dataset.todoDel);
      await idbDelete('goals', btn.dataset.todoDel);
      ctx.rerender();
    };
  });
}