import { MONTHS } from '../../config.js';
import { state } from '../../state.js';
import { escapeHtml } from '../../utils/helpers.js';
import { idbPut } from '../../database/db.js';
import { renderMonthlyProgressionTracker, showToast } from '../../components/shared.js';
import { getMonthlyHabitReport } from '../habits/habitStats.js';

function linesHtml(raw, bullet) {
  const lines = String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return '<p class="hand-note">Add one per line above</p>';
  return lines.map((l) => `<div class="hand-note">${bullet} ${escapeHtml(l)}</div>`).join('');
}

export function renderMonthlyRecap() {
  const y = state.recapYear, m = state.recapMonth;
  const key = `${y}-${String(m + 1).padStart(2, '0')}`;
  const r = state.monthlyRecaps[key] || { id: key, booksRead: '', moviesWatched: '', bestMemories: '', reflection: '' };
  const photos = state.memories.filter((p) => String(p.date || '').startsWith(key));
  const rep = getMonthlyHabitReport(y, m);

  return `
    <div class="stack-lg">
      <div class="row-between no-print">
        <div><h2 class="heading-serif" style="font-size:30px;">Monthly Recap</h2><p class="hand-note">A little space for all your chapters.</p></div>
        <div class="row-gap">
          <select id="mr-month" class="select" style="width:auto;">${MONTHS.map((mn, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${mn}</option>`).join('')}</select>
          <button type="button" id="mr-print" class="btn btn-accent">📄 Print / Save A4</button>
        </div>
      </div>

      <section class="paper-card stack-sm no-print">
        <div class="grid-2">
          <textarea id="mr-books" rows="3" class="textarea" placeholder="Books read (1 per line)">${escapeHtml(r.booksRead || '')}</textarea>
          <textarea id="mr-movies" rows="3" class="textarea" placeholder="Movies watched (1 per line)">${escapeHtml(r.moviesWatched || '')}</textarea>
          <textarea id="mr-best" rows="3" class="textarea" placeholder="Favorite memories (1 per line)">${escapeHtml(r.bestMemories || '')}</textarea>
          <textarea id="mr-ref" rows="3" class="textarea" placeholder="Reflection">${escapeHtml(r.reflection || '')}</textarea>
        </div>
        <button type="button" id="mr-save" class="btn btn-soft">Save Scrapbook Notes</button>
      </section>

      <div id="a4-print-area" class="a4-sheet">
        <div>
          <div style="text-align:center;margin-bottom:16px;">
            <span class="pill pill-warm">Tavelle · Habits ${rep.overallPct}%</span>
            <h1 class="hand-note" style="font-size:48px;color:var(--ink);">${MONTHS[m].toLowerCase()} recap</h1>
          </div>
          <div class="scrap-grid">
            <div class="stack-md">
              <div class="scrap-dotted-box"><strong class="hand-note" style="font-size:22px;">..books read:</strong>${linesHtml(r.booksRead, '★')}</div>
              ${photos[0] ? `<div class="scrap-photo-tape"><img src="${photos[0].dataUrl}" style="width:100%;max-height:140px;object-fit:contain;" /></div><p class="hand-note">${escapeHtml(photos[0].description || photos[0].caption || '')}</p>` : ''}
              <div class="scrap-dotted-box"><strong class="hand-note" style="font-size:22px;">....favorite memories:</strong>${linesHtml(r.bestMemories, '♥')}</div>
              <div class="scrap-dotted-box"><strong class="hand-note" style="font-size:22px;">...movies watched:</strong>${linesHtml(r.moviesWatched, '★')}</div>
            </div>
            <div class="stack-md">
              ${photos.slice(1, 4).map((p) => `<div class="stack-sm"><div class="scrap-photo-tape"><img src="${p.dataUrl}" style="width:100%;max-height:145px;object-fit:contain;" /></div><p class="hand-note">${escapeHtml(p.description || p.caption || '')}</p></div>`).join('')}
              <div class="scrap-dotted-box"><strong class="hand-note" style="font-size:20px;">✿ note to self</strong><p class="hand-note" style="white-space:pre-line;">${escapeHtml(r.reflection || 'Every little moment counts.')}</p></div>
            </div>
          </div>

          <div class="grid-2" style="margin-top:16px;">
            <div class="scrap-dotted-box">
              <strong class="hand-note" style="font-size:22px;">step tracker · ${MONTHS[m].toLowerCase()}</strong>
              ${renderMonthlyProgressionTracker(y, m, 'steps')}
            </div>
            <div class="scrap-dotted-box">
              <strong class="hand-note" style="font-size:22px;">rate your day · ${MONTHS[m].toLowerCase()}</strong>
              ${renderMonthlyProgressionTracker(y, m, 'rating')}
            </div>
          </div>
        </div>
        <div class="row-between muted" style="font-size:11px;margin-top:16px;"><span>Tavelle · Your life, your story.</span><span>${y}</span></div>
      </div>
    </div>
  `;
}

export function bindMonthlyRecap(ctx) {
  document.getElementById('mr-month')?.addEventListener('change', (e) => { state.recapMonth = Number(e.target.value); ctx.rerender(); });
  document.getElementById('mr-print')?.addEventListener('click', () => window.print());
  document.getElementById('mr-save')?.addEventListener('click', async () => {
    const key = `${state.recapYear}-${String(state.recapMonth + 1).padStart(2, '0')}`;
    const prev = state.monthlyRecaps[key] || { id: key };
    const rec = { ...prev, id: key, booksRead: document.getElementById('mr-books').value, moviesWatched: document.getElementById('mr-movies').value, bestMemories: document.getElementById('mr-best').value, reflection: document.getElementById('mr-ref').value };
    state.monthlyRecaps[key] = rec;
    await idbPut('monthlyRecaps', rec);
    showToast('Monthly recap saved.', '🗓️');
    ctx.rerender();
  });
}