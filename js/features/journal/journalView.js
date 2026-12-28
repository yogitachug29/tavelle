import { MOODS } from '../../config.js';
import { state } from '../../state.js';
import { formatDisplayDate, todayStr } from '../../utils/dates.js';
import { escapeHtml, fileToDataURL, uid } from '../../utils/helpers.js';
import { idbDelete, idbPut } from '../../database/db.js';
import { confirmDialog } from '../../components/modals.js';
import { showToast } from '../../components/shared.js';
import { openImageCropper } from '../../components/imageCropper.js';

let recorder = null;
let chunks = [];

export function renderJournal() {
  const editing = state.editingEntryId ? state.entries.find((e) => e.id === state.editingEntryId) : null;
  const d = editing || { date: todayStr(), mood: 'happy', happened: '', bestMoment: '', people: '', places: '', grateful: '', learned: '', notes: '' };
  const q = state.journalSearch.trim().toLowerCase();
  const entries = state.entries.filter((e) => !q || [e.happened, e.bestMoment, e.people, e.places, e.grateful, e.learned, e.notes, e.date].some((v) => String(v || '').toLowerCase().includes(q)));

  return `
    <div class="stack-lg">
      <div class="row-between">
        <div><h2 class="heading-serif" style="font-size:30px;">Journal</h2><p class="hand-note">Your life, your story.</p></div>
        <div class="row-gap">
          <button type="button" id="j-mode-quick" class="btn btn-sm ${state.journalMode === 'quick' ? 'btn-accent' : ''}">Quick</button>
          <button type="button" id="j-mode-full" class="btn btn-sm ${state.journalMode === 'full' ? 'btn-accent' : ''}">Full Page</button>
        </div>
      </div>

      <section class="paper-card stack-sm">
        <div class="grid-2">
          <input id="j-date" type="date" value="${d.date}" class="input" />
          <div class="row-gap">
            ${MOODS.map((m) => `<button type="button" data-jmood="${m.id}" class="btn btn-sm ${d.mood === m.id ? 'btn-accent' : ''}">${m.emoji}</button>`).join('')}
          </div>
        </div>
        <textarea id="j-happened" rows="3" class="textarea lined-textarea" placeholder="What happened today?">${escapeHtml(d.happened)}</textarea>
        ${state.journalMode === 'full' ? `
          <div class="grid-2">
            <input id="j-best" class="input" value="${escapeHtml(d.bestMoment)}" placeholder="Best moment" />
            <input id="j-people" class="input" value="${escapeHtml(d.people)}" placeholder="People" />
            <input id="j-places" class="input" value="${escapeHtml(d.places)}" placeholder="Places" />
            <input id="j-grateful" class="input" value="${escapeHtml(d.grateful)}" placeholder="Grateful for" />
            <input id="j-learned" class="input" value="${escapeHtml(d.learned)}" placeholder="Learned" />
            <input id="j-notes" class="input" value="${escapeHtml(d.notes)}" placeholder="Personal notes" />
          </div>
        ` : `<input id="j-best" type="hidden" value="${escapeHtml(d.bestMoment)}" /><input id="j-people" type="hidden" value="${escapeHtml(d.people)}" /><input id="j-places" type="hidden" value="${escapeHtml(d.places)}" /><input id="j-grateful" type="hidden" value="${escapeHtml(d.grateful)}" /><input id="j-learned" type="hidden" value="${escapeHtml(d.learned)}" /><input id="j-notes" type="hidden" value="${escapeHtml(d.notes)}" />`}
        <div class="row-gap">
          <label class="btn btn-soft btn-sm">+ Photos<input id="j-photos" type="file" accept="image/*" multiple class="hidden" /></label>
          <button type="button" id="j-voice" class="btn btn-sm">${state.isRecording ? '⏹ Stop Voice' : '🎙️ Voice Note'}</button>
          ${state.draftAudio ? `<audio controls src="${state.draftAudio}" style="height:34px;"></audio>` : ''}
        </div>
        <div class="row-gap">
          <button type="button" id="j-save" class="btn btn-accent">Save Entry</button>
          ${state.editingEntryId ? '<button type="button" id="j-cancel" class="btn">Cancel Edit</button>' : ''}
        </div>
      </section>

      <input id="j-search" class="input" value="${escapeHtml(state.journalSearch)}" placeholder="Search journal entries..." />
      <div class="stack-sm">
        ${entries.map((e) => `
          <article class="paper-card row-between">
            <div style="flex:1;min-width:220px;">
              <strong>${escapeHtml(formatDisplayDate(e.date))}</strong>
              <p style="margin-top:4px;white-space:pre-line;">${escapeHtml(e.happened || e.bestMoment || 'Mood entry')}</p>
              ${e.audio ? `<audio controls src="${e.audio}" style="height:32px;margin-top:8px;"></audio>` : ''}
            </div>
            <div class="row-gap">
              <button type="button" data-edit="${e.id}" class="btn btn-sm">Edit</button>
              <button type="button" data-del="${e.id}" class="btn btn-danger btn-sm">Delete</button>
            </div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

export function bindJournal(ctx) {
  let activeMood = (state.editingEntryId ? state.entries.find((e) => e.id === state.editingEntryId)?.mood : null) || 'happy';
  document.getElementById('j-mode-quick')?.addEventListener('click', () => { state.journalMode = 'quick'; ctx.rerender(); });
  document.getElementById('j-mode-full')?.addEventListener('click', () => { state.journalMode = 'full'; ctx.rerender(); });
  document.getElementById('j-search')?.addEventListener('input', (e) => { state.journalSearch = e.target.value; ctx.rerender(); });
  document.querySelectorAll('[data-jmood]').forEach((b) => {
    b.onclick = () => {
      activeMood = b.dataset.jmood;
      document.querySelectorAll('[data-jmood]').forEach((x) => x.classList.remove('btn-accent'));
      b.classList.add('btn-accent');
    };
  });
  document.getElementById('j-photos')?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    let added = 0;
    for (const f of files) {
      const cropped = await openImageCropper(f, { aspect: 1, maxSize: 1080, title: 'Crop Photo' });
      if (cropped) {
        state.draftPhotos.push(cropped);
        added++;
      }
    }
    e.target.value = '';
    if (added > 0) showToast(`${state.draftPhotos.length} photo(s) attached.`, '📸');
  });
  document.getElementById('j-voice')?.addEventListener('click', async () => {
    if (!state.isRecording) {
      if (!navigator.mediaDevices?.getUserMedia) return showToast('Voice recording unavailable.', '⚠️');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => chunks.push(ev.data);
      recorder.onstop = async () => {
        state.draftAudio = await fileToDataURL(new Blob(chunks, { type: 'audio/webm' }));
        stream.getTracks().forEach((t) => t.stop());
        ctx.rerender();
      };
      recorder.start(); state.isRecording = true; ctx.rerender();
    } else {
      recorder?.stop(); state.isRecording = false;
    }
  });
  document.getElementById('j-cancel')?.addEventListener('click', () => { state.editingEntryId = null; state.draftPhotos = []; state.draftAudio = null; ctx.rerender(); });
  document.getElementById('j-save')?.addEventListener('click', async () => {
    const entry = {
      id: state.editingEntryId || uid('ent'),
      date: document.getElementById('j-date').value || todayStr(),
      type: state.journalMode,
      mood: activeMood,
      happened: document.getElementById('j-happened').value.trim(),
      bestMoment: document.getElementById('j-best').value.trim(),
      people: document.getElementById('j-people').value.trim(),
      places: document.getElementById('j-places').value.trim(),
      grateful: document.getElementById('j-grateful').value.trim(),
      learned: document.getElementById('j-learned').value.trim(),
      notes: document.getElementById('j-notes').value.trim(),
      photos: [...state.draftPhotos],
      audio: state.draftAudio
    };
    await idbPut('entries', entry);
    const idx = state.entries.findIndex((x) => x.id === entry.id);
    if (idx >= 0) state.entries[idx] = entry; else state.entries.unshift(entry);
    state.entries.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    state.editingEntryId = null; state.draftPhotos = []; state.draftAudio = null;
    showToast('Entry saved.', '📖');
    ctx.rerender();
  });
  document.querySelectorAll('[data-edit]').forEach((b) => {
    b.onclick = () => {
      const e = state.entries.find((x) => x.id === b.dataset.edit);
      if (!e) return;
      state.editingEntryId = e.id; state.journalMode = e.type || 'full'; state.draftPhotos = [...(e.photos || [])]; state.draftAudio = e.audio || null;
      ctx.rerender();
    };
  });
  document.querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = () => confirmDialog('Delete Entry?', 'Remove this journal entry?', async () => {
      await idbDelete('entries', b.dataset.del);
      state.entries = state.entries.filter((x) => x.id !== b.dataset.del);
      ctx.rerender();
    });
  });
}