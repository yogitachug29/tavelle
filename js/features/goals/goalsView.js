import { GOAL_CATEGORIES } from '../../config.js';
import { state } from '../../state.js';
import { formatDisplayDate } from '../../utils/dates.js';
import { escapeHtml } from '../../utils/helpers.js';
import { idbDelete, idbPut } from '../../database/db.js';
import { confirmDialog, openGoalModal } from '../../components/modals.js';

export function renderGoals() {
  const items = state.goals.filter((g) => state.goalFilterCategory === 'All' || g.category === state.goalFilterCategory);
  return `
    <div class="stack-lg">
      <div class="row-between">
        <div><h2 class="heading-serif" style="font-size:30px;">Goals</h2><p class="hand-note">Quiet milestones.</p></div>
        <button type="button" id="g-new" class="btn btn-accent">+ New Goal</button>
      </div>
      <div class="row-gap">
        ${['All', ...GOAL_CATEGORIES].map((c) => `<button type="button" data-gcat="${c}" class="btn btn-sm ${state.goalFilterCategory === c ? 'btn-accent' : ''}">${c}</button>`).join('')}
      </div>
      <div class="grid-2">
        ${items.map((g) => `<div class="paper-card stack-sm"><div class="row-between"><span class="pill pill-warm">${escapeHtml(g.category || 'Goal')}</span><button type="button" data-gtog="${g.id}" class="btn btn-sm ${g.completed ? 'btn-accent' : ''}">${g.completed ? 'Done ✓' : 'Mark Done'}</button></div><strong>${escapeHtml(g.title)}</strong>${g.description ? `<p class="muted" style="font-size:13px;">${escapeHtml(g.description)}</p>` : ''}<div class="progress-track"><div class="progress-fill" style="width:${g.progress || 0}%"></div></div><div class="row-between muted" style="font-size:12px;"><span>${g.targetDate ? formatDisplayDate(g.targetDate) : 'Open'}</span><div class="row-gap"><button type="button" data-gedit="${g.id}" class="btn btn-sm">Edit</button><button type="button" data-gdel="${g.id}" class="btn btn-danger btn-sm">Delete</button></div></div></div>`).join('') || '<p class="muted">No goals yet.</p>'}
      </div>
    </div>
  `;
}

export function bindGoals(ctx) {
  document.getElementById('g-new')?.addEventListener('click', () => openGoalModal(null, ctx.rerender));
  document.querySelectorAll('[data-gcat]').forEach((b) => { b.onclick = () => { state.goalFilterCategory = b.dataset.gcat; ctx.rerender(); }; });
  document.querySelectorAll('[data-gedit]').forEach((b) => { b.onclick = () => openGoalModal(b.dataset.gedit, ctx.rerender); });
  document.querySelectorAll('[data-gtog]').forEach((b) => {
    b.onclick = async () => {
      const g = state.goals.find((x) => x.id === b.dataset.gtog);
      if (!g) return;
      g.completed = !g.completed; if (g.completed) g.progress = 100;
      await idbPut('goals', g); ctx.rerender();
    };
  });
  document.querySelectorAll('[data-gdel]').forEach((b) => {
    b.onclick = () => confirmDialog('Delete Goal?', 'Remove this goal?', async () => {
      await idbDelete('goals', b.dataset.gdel);
      state.goals = state.goals.filter((x) => x.id !== b.dataset.gdel);
      ctx.rerender();
    });
  });
}