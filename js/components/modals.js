import { DAY_LETTERS, GOAL_CATEGORIES, PHOTO_TAGS } from '../config.js';
import { state } from '../state.js';
import { todayStr, formatDisplayDate } from '../utils/dates.js';
import { escapeHtml, uid } from '../utils/helpers.js';
import { idbDelete, idbPut } from '../database/db.js';
import { showToast } from './shared.js';
import { openImageCropper } from './imageCropper.js';

let modalListenersBound = false;

function openModal(html) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="modal-backdrop" id="active-modal-backdrop"><div class="paper-card modal-card">${html}</div></div>`;
  const backdrop = document.getElementById('active-modal-backdrop');
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

export function confirmDialog(title, message, onConfirm) {
  openModal(`
    <h3 class="heading-serif">${escapeHtml(title)}</h3>
    <p class="muted" style="margin:8px 0 18px;">${escapeHtml(message)}</p>
    <div class="row-gap">
      <button type="button" id="dlg-ok" class="btn btn-danger">Confirm</button>
      <button type="button" id="dlg-cancel" class="btn">Cancel</button>
    </div>
  `);
  document.getElementById('dlg-cancel').onclick = closeModal;
  document.getElementById('dlg-ok').onclick = async () => {
    closeModal();
    await onConfirm();
  };
}

export function openMemoryModal(onSaved) {
  openModal(`
    <div class="row-between" style="margin-bottom:12px;">
      <h3 class="heading-serif">Add Memory</h3>
      <button type="button" id="m-close" class="icon-btn">×</button>
    </div>
    <div class="stack-sm">
      <input id="m-files" type="file" accept="image/*" multiple class="input" />
      <input id="m-caption" type="text" placeholder="Short title / caption" class="input" />
      <div class="grid-2">
        <input id="m-date" type="date" value="${todayStr()}" class="input" />
        <select id="m-tag" class="select">${PHOTO_TAGS.map((t) => `<option value="${t}">${t}</option>`).join('')}</select>
      </div>
      <textarea id="m-desc" rows="3" placeholder="Describe this memory..." class="textarea"></textarea>
      <button type="button" id="m-save" class="btn btn-accent">Crop & Save to Tavelle</button>
    </div>
  `);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('m-save').onclick = async () => {
    const files = Array.from(document.getElementById('m-files').files || []);
    if (!files.length) return showToast('Choose at least one photo.', '⚠️');
    const caption = document.getElementById('m-caption').value.trim();
    const date = document.getElementById('m-date').value || todayStr();
    const tag = document.getElementById('m-tag').value;
    const description = document.getElementById('m-desc').value.trim();

    closeModal();

    let saved = 0;
    for (const file of files) {
      const cropped = await openImageCropper(file, {
        aspect: 1,
        maxSize: 1080,
        title: files.length > 1 ? `Crop Memory (${saved + 1}/${files.length})` : 'Crop Memory'
      });
      if (!cropped) continue;
      const mem = {
        id: uid('mem'),
        date,
        tag,
        caption: caption || file.name.replace(/\.[^.]+$/, ''),
        description,
        dataUrl: cropped
      };
      await idbPut('memories', mem);
      state.memories.unshift(mem);
      saved++;
    }

    if (saved > 0) {
      showToast(`${saved} photo(s) saved.`, '📸');
      onSaved();
    } else {
      showToast('No photos were saved.', 'ℹ️');
    }
  };
}

export function openLightbox(memoryId, onChanged) {
  const p = state.memories.find((m) => m.id === memoryId);
  if (!p) return;
  openModal(`
    <div class="row-between" style="margin-bottom:10px;">
      <strong>${escapeHtml(formatDisplayDate(p.date))}</strong>
      <button type="button" id="lb-close" class="icon-btn">×</button>
    </div>
    <img src="${p.dataUrl}" alt="${escapeHtml(p.caption)}" style="width:100%;max-height:46vh;object-fit:contain;background:#FAF6F0;border-radius:12px;" />
    <div class="stack-sm" style="margin-top:12px;">
      <input id="lb-cap" class="input" value="${escapeHtml(p.caption || '')}" />
      <div class="grid-2">
        <select id="lb-tag" class="select">${PHOTO_TAGS.map((t) => `<option value="${t}" ${p.tag === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <button type="button" id="lb-save" class="btn btn-accent">Save Story</button>
      </div>
      <textarea id="lb-desc" rows="2" class="textarea">${escapeHtml(p.description || '')}</textarea>
      <button type="button" id="lb-del" class="btn btn-danger btn-sm">Delete Photo</button>
    </div>
  `);
  document.getElementById('lb-close').onclick = closeModal;
  document.getElementById('lb-save').onclick = async () => {
    p.caption = document.getElementById('lb-cap').value.trim();
    p.tag = document.getElementById('lb-tag').value;
    p.description = document.getElementById('lb-desc').value.trim();
    await idbPut('memories', p);
    closeModal();
    showToast('Story updated.', '✨');
    onChanged();
  };
  document.getElementById('lb-del').onclick = () => {
    confirmDialog('Delete Photo?', 'Remove this memory permanently?', async () => {
      await idbDelete('memories', p.id);
      state.memories = state.memories.filter((x) => x.id !== p.id);
      closeModal();
      onChanged();
    });
  };
}

export function openHabitModal(habitId, onSaved, preset = null) {
  const existing = habitId ? state.habits.find((h) => h.id === habitId) : null;
  const name = existing?.name ?? preset?.name ?? '';
  const emoji = existing?.emoji ?? preset?.emoji ?? '🌸';
  const color = existing?.color ?? preset?.color ?? 'pinky';
  let schedule = existing?.schedule ? [...existing.schedule] : [0,1,2,3,4,5,6];

  openModal(`
    <div class="row-between" style="margin-bottom:12px;">
      <h3 class="heading-serif">${existing ? 'Edit Habit' : 'New Habit'}</h3>
      <button type="button" id="h-close" class="icon-btn">×</button>
    </div>
    <div class="stack-sm">
      <input id="h-name" class="input" value="${escapeHtml(name)}" placeholder="Habit name" />
      <div class="grid-2">
        <input id="h-emoji" class="input" value="${escapeHtml(emoji)}" maxlength="4" />
        <select id="h-color" class="select">
          ${['pinky','lavender','peach','sage','beige'].map((c) => `<option value="${c}" ${color === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="grid-calendar" id="h-days">
        ${DAY_LETTERS.map((l, idx) => `<button type="button" data-dow="${idx}" class="btn btn-sm ${schedule.includes(idx) ? 'btn-accent' : ''}">${l}</button>`).join('')}
      </div>
      <button type="button" id="h-save" class="btn btn-accent">Save Habit</button>
    </div>
  `);
  document.getElementById('h-close').onclick = closeModal;
  document.querySelectorAll('#h-days button').forEach((btn) => {
    btn.onclick = () => btn.classList.toggle('btn-accent');
  });
  document.getElementById('h-save').onclick = async () => {
    const hName = document.getElementById('h-name').value.trim();
    if (!hName) return showToast('Enter a habit name.', '⚠️');
    const selectedDays = Array.from(document.querySelectorAll('#h-days button.btn-accent')).map((b) => Number(b.dataset.dow));
    const rec = {
      id: existing?.id || uid('hab'),
      name: hName,
      emoji: document.getElementById('h-emoji').value.trim() || '🌸',
      color: document.getElementById('h-color').value,
      schedule: selectedDays.length ? selectedDays : [0,1,2,3,4,5,6]
    };
    await idbPut('habits', rec);
    const idx = state.habits.findIndex((x) => x.id === rec.id);
    if (idx >= 0) state.habits[idx] = rec; else state.habits.push(rec);
    closeModal();
    showToast('Habit saved.', '🌿');
    onSaved();
  };
}

export function openEventModal(defaultDate, onSaved) {
  openModal(`
    <div class="row-between" style="margin-bottom:12px;">
      <h3 class="heading-serif">Add Event or Birthday</h3>
      <button type="button" id="e-close" class="icon-btn">×</button>
    </div>
    <div class="stack-sm">
      <input id="e-title" class="input" placeholder="Event title" />
      <div class="grid-2">
        <input id="e-date" type="date" value="${defaultDate || todayStr()}" class="input" />
        <select id="e-type" class="select">
          <option value="birthday">🎂 Birthday</option>
          <option value="celebration">🎉 Celebration</option>
          <option value="important">✨ Important Date</option>
          <option value="personal">📌 Personal</option>
        </select>
      </div>
      <textarea id="e-notes" rows="2" class="textarea" placeholder="Notes..."></textarea>
      <button type="button" id="e-save" class="btn btn-accent">Save Event</button>
    </div>
  `);
  document.getElementById('e-close').onclick = closeModal;
  document.getElementById('e-save').onclick = async () => {
    const title = document.getElementById('e-title').value.trim();
    if (!title) return showToast('Enter an event title.', '⚠️');
    const ev = { id: uid('evt'), title, date: document.getElementById('e-date').value || todayStr(), type: document.getElementById('e-type').value, notes: document.getElementById('e-notes').value.trim() };
    await idbPut('events', ev);
    state.events.push(ev);
    state.events.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    closeModal();
    showToast('Event added.', '🎉');
    onSaved();
  };
}

export function openGoalModal(goalId, onSaved) {
  const existing = goalId ? state.goals.find((g) => g.id === goalId) : null;
  openModal(`
    <div class="row-between" style="margin-bottom:12px;">
      <h3 class="heading-serif">${existing ? 'Edit Goal' : 'New Goal'}</h3>
      <button type="button" id="g-close" class="icon-btn">×</button>
    </div>
    <div class="stack-sm">
      <input id="g-title" class="input" value="${escapeHtml(existing?.title || '')}" placeholder="Goal title" />
      <div class="grid-2">
        <select id="g-cat" class="select">${GOAL_CATEGORIES.map((c) => `<option value="${c}" ${existing?.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
        <input id="g-date" type="date" value="${existing?.targetDate || ''}" class="input" />
      </div>
      <textarea id="g-desc" rows="2" class="textarea" placeholder="Description...">${escapeHtml(existing?.description || '')}</textarea>
      <input id="g-prog" type="range" min="0" max="100" value="${existing?.progress ?? 0}" />
      <button type="button" id="g-save" class="btn btn-accent">Save Goal</button>
    </div>
  `);
  document.getElementById('g-close').onclick = closeModal;
  document.getElementById('g-save').onclick = async () => {
    const title = document.getElementById('g-title').value.trim();
    if (!title) return showToast('Enter a goal title.', '⚠️');
    const progress = Number(document.getElementById('g-prog').value || 0);
    const goal = {
      id: existing?.id || uid('gol'),
      title,
      category: document.getElementById('g-cat').value,
      targetDate: document.getElementById('g-date').value,
      description: document.getElementById('g-desc').value.trim(),
      progress,
      completed: progress >= 100
    };
    await idbPut('goals', goal);
    const idx = state.goals.findIndex((x) => x.id === goal.id);
    if (idx >= 0) state.goals[idx] = goal; else state.goals.push(goal);
    closeModal();
    showToast('Goal saved.', '🎯');
    onSaved();
  };
}

export function bindGlobalModalEscape() {
  if (modalListenersBound) return;
  modalListenersBound = true;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}