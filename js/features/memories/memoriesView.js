import { PHOTO_TAGS } from '../../config.js';
import { state } from '../../state.js';
import { escapeHtml } from '../../utils/helpers.js';
import { openLightbox, openMemoryModal } from '../../components/modals.js';

export function renderMemories() {
  const items = state.memories.filter((m) => state.memoryFilterTag === 'all' || (m.tag || 'Memory') === state.memoryFilterTag);
  return `
    <div class="stack-lg">
      <div class="row-between">
        <div><h2 class="heading-serif" style="font-size:30px;">Memories</h2><p class="hand-note">Uncropped snapshots & stories.</p></div>
        <button type="button" id="mem-upload" class="btn btn-accent">+ Upload Photos</button>
      </div>
      <div class="row-gap">
        ${['all', ...PHOTO_TAGS].map((t) => `<button type="button" data-mtag="${t}" class="btn btn-sm ${state.memoryFilterTag === t ? 'btn-accent' : ''}">${t === 'all' ? 'All' : t}</button>`).join('')}
      </div>
      <div class="grid-4">
        ${items.map((p) => `<div class="polaroid" data-mopen="${p.id}"><img src="${p.dataUrl}" alt="${escapeHtml(p.caption)}" /><div class="polaroid-caption">${escapeHtml(p.caption || 'Memory')}</div>${p.description ? `<p class="muted" style="font-size:11px;text-align:center;">${escapeHtml(p.description)}</p>` : ''}</div>`).join('') || '<p class="muted">No photos in this archive yet.</p>'}
      </div>
    </div>
  `;
}

export function bindMemories(ctx) {
  document.getElementById('mem-upload')?.addEventListener('click', () => openMemoryModal(ctx.rerender));
  document.querySelectorAll('[data-mtag]').forEach((b) => { b.onclick = () => { state.memoryFilterTag = b.dataset.mtag; ctx.rerender(); }; });
  document.querySelectorAll('[data-mopen]').forEach((el) => { el.onclick = () => openLightbox(el.dataset.mopen, ctx.rerender); });
}