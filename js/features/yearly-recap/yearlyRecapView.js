import { state } from '../../state.js';
import { escapeHtml } from '../../utils/helpers.js';
import { idbPut } from '../../database/db.js';
import { renderYearlyPixelSheet, showToast } from '../../components/shared.js';

export function renderYearlyRecap() {
  const y = Number(state.yearRecapYear) || new Date().getFullYear();
  const yr = state.yearlyRecaps[String(y)] || { id: String(y), achievements: '', futureLetter: '' };
  return `
    <div class="stack-lg">
      <div class="row-between">
        <div><h2 class="heading-serif" style="font-size:30px;">Yearly Recap</h2><p class="hand-note">Your life, your story.</p></div>
        <input id="yr-year" type="number" class="input" style="width:110px;" value="${y}" />
      </div>
      <section class="paper-card hero-card" style="text-align:center;"><p class="muted">Tavelle Yearbook</p><h3 class="hand-note" style="font-size:56px;color:var(--ink);">${y}</h3></section>
      <section class="paper-card stack-sm">
        <textarea id="yr-ach" rows="3" class="textarea" placeholder="Achievements this year...">${escapeHtml(yr.achievements || '')}</textarea>
        <textarea id="yr-letter" rows="5" class="textarea lined-textarea" placeholder="A letter to your future self...">${escapeHtml(yr.futureLetter || '')}</textarea>
        <button type="button" id="yr-save" class="btn btn-accent">Save ${y} Recap</button>
      </section>

      <section class="paper-card stack-md">
        <h3 class="hand-note" style="font-size:34px;color:var(--ink);text-align:center;">Step Tracker</h3>
        ${renderYearlyPixelSheet(y, 'steps')}
      </section>

      <section class="paper-card stack-md">
        <h3 class="hand-note" style="font-size:34px;color:var(--ink);text-align:center;">Rate Your Day</h3>
        ${renderYearlyPixelSheet(y, 'rating')}
      </section>
    </div>
  `;
}

export function bindYearlyRecap(ctx) {
  document.getElementById('yr-year')?.addEventListener('change', (e) => { state.yearRecapYear = Number(e.target.value) || new Date().getFullYear(); ctx.rerender(); });
  document.getElementById('yr-save')?.addEventListener('click', async () => {
    const y = String(state.yearRecapYear);
    const rec = { id: y, achievements: document.getElementById('yr-ach').value, futureLetter: document.getElementById('yr-letter').value };
    state.yearlyRecaps[y] = rec;
    await idbPut('yearlyRecaps', rec);
    showToast('Yearly recap saved.', '✨');
  });
}