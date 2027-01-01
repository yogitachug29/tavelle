import { escapeHtml } from '../utils/helpers.js';
import { state } from '../state.js';
import { STEP_RANGES, DAY_RATINGS, getStepRange, getDayRatingMeta } from '../config.js';

export function showToast(message, icon = '✨') {
  const stack = document.getElementById('toast-container');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon} ${escapeHtml(message)}`;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

export function applyTheme(themeId) {
  const id = themeId || 'coquette';
  document.body.setAttribute('data-theme', id);
  if (id === 'custom') {
    document.body.style.setProperty('--custom-accent', state.settings?.customAccent || '#865765');
    document.body.style.setProperty('--custom-soft', state.settings?.customSoft || '#F1DEDF');
  } else {
    document.body.style.removeProperty('--custom-accent');
    document.body.style.removeProperty('--custom-soft');
  }
}

export function renderAvatar(size = 48, { preferBrand = false } = {}) {
  if (!preferBrand && state.settings.userPhoto) {
    return `<img src="${state.settings.userPhoto}" alt="Profile" style="width:${size}px;height:${size}px;border-radius:16px;object-fit:cover;background:#fff;border:2px solid #fff;" />`;
  }
  return `<div class="brand-mark" style="width:${size}px;height:${size}px;"><img src="./assets/tavelle.png?v=8" alt="Tavelle" /></div>`;
}

export function renderYearlyPixelSheet(year, mode = 'steps') {
  const byDate = new Map(state.entries.map((e) => [e.date, e]));
  const legend = mode === 'steps' ? STEP_RANGES : DAY_RATINGS;
  const monthLetters = ['J','F','M','A','M','J','J','A','S','O','N','D'];
  const monthDays = Array.from({ length: 12 }, (_, m) => new Date(year, m + 1, 0).getDate());

  const headerCells = [
    '<div class="yr-corner"></div>',
    ...monthLetters.map((lbl) => `<div class="yr-col-hdr">${lbl}</div>`)
  ].join('');

  const dayRows = [];
  for (let d = 1; d <= 31; d++) {
    const cells = [`<div class="yr-day-num">${d}</div>`];
    for (let m = 0; m < 12; m++) {
      if (d > monthDays[m]) {
        cells.push('<div class="yr-cell yr-cell-disabled"></div>');
        continue;
      }
      const dateStr = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const entry = byDate.get(dateStr);
      const meta = mode === 'steps'
        ? getStepRange(entry?.steps)
        : (entry?.dayRating ? getDayRatingMeta(entry.dayRating) : null);
      const bg = meta ? meta.color : '#FFFFFF';
      const title = mode === 'steps'
        ? `${dateStr}: ${entry?.steps != null && entry.steps !== '' ? `${Number(entry.steps).toLocaleString()} steps (${meta.label})` : 'No entry'}`
        : `${dateStr}: ${entry?.dayRating ? `${entry.dayRating}★` : 'No rating'}`;
      cells.push(`<div class="yr-cell" style="background:${bg};" title="${escapeHtml(title)}"></div>`);
    }
    dayRows.push(`<div class="yr-grid-row">${cells.join('')}</div>`);
  }

  return `
    <div class="yr-tracker-layout">
      <div class="yr-grid-wrap">
        <div class="yr-grid-row yr-grid-head">${headerCells}</div>
        ${dayRows.join('')}
      </div>
      <aside class="yr-key-panel">
        <div class="yr-key-title">Key</div>
        <div class="yr-key-list">
          ${legend.map((item) => `
            <div class="yr-key-item">
              <span class="yr-key-swatch" style="background:${item.color};"></span>
              <span>${escapeHtml(item.label)}</span>
            </div>
          `).join('')}
        </div>
      </aside>
    </div>
  `;
}

export function renderMonthlyProgressionTracker(year, monthIndex, mode = 'steps') {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const byDate = new Map(state.entries.map((e) => [e.date, e]));
  const maxScale = mode === 'steps' ? 10000 : 5;
  const ticks = mode === 'steps' ? ['0', '2k', '4k', '6k', '8k', '10k'] : ['0', '1★', '2★', '3★', '4★', '5★'];

  const rows = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const entry = byDate.get(dateStr);

    let rawVal = null;
    let barColor = 'var(--accent)';
    let labelText = '';

    if (mode === 'steps') {
      if (entry?.steps !== null && entry?.steps !== undefined && entry?.steps !== '') {
        rawVal = Math.max(0, Number(entry.steps) || 0);
        const range = getStepRange(rawVal);
        barColor = range ? range.color : 'var(--accent)';
        labelText = rawVal.toLocaleString();
      }
    } else if (entry?.dayRating) {
      rawVal = Math.max(0, Math.min(5, Number(entry.dayRating) || 0));
      const meta = getDayRatingMeta(rawVal);
      barColor = meta ? meta.color : 'var(--accent)';
      labelText = `${rawVal}★`;
    }

    const pct = rawVal !== null ? Math.min(100, Math.round((rawVal / maxScale) * 100)) : 0;

    rows.push(`
      <div class="prog-row">
        <span class="prog-day">${d}</span>
        <div class="prog-track">
          ${rawVal !== null ? `<div class="prog-bar" style="width:${Math.max(pct, 4)}%;background:${barColor};"></div>` : ''}
        </div>
        <span class="prog-val">${escapeHtml(labelText)}</span>
      </div>
    `);
  }

  return `
    <div class="prog-tracker">
      <div class="prog-scale">
        <span></span>
        <div class="prog-ticks">${ticks.map((t) => `<span>${t}</span>`).join('')}</div>
        <span></span>
      </div>
      <div class="prog-rows">${rows.join('')}</div>
    </div>
  `;
}