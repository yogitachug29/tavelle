import { THEMES } from '../../config.js';
import { state } from '../../state.js';
import { getProfileMeta, todayStr } from '../../utils/dates.js';
import { escapeHtml } from '../../utils/helpers.js';
import { idbPut } from '../../database/db.js';
import { clearAllUserData, exportJSONBackup, exportZIPBackup, restoreFromJSONText } from '../../database/backup.js';
import { confirmDialog } from '../../components/modals.js';
import { requestNotificationPermission, sendTestNotification } from '../../components/notifications.js';
import { applyTheme, renderAvatar, showToast } from '../../components/shared.js';
import { openImageCropper } from '../../components/imageCropper.js';

export function renderSettings() {
  const s = state.settings;
  const meta = getProfileMeta(s.userDob);
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  const maxDob = todayStr();

  return `
    <div class="stack-lg" style="max-width:760px;">
      <div><h2 class="heading-serif" style="font-size:30px;">Settings</h2><p class="hand-note">Tavelle · Your life, your story.</p></div>

      <section class="paper-card stack-md">
        <h3 class="heading-serif">Profile</h3>
        <div class="row-gap" style="gap:16px;">
          <div class="stack-sm" style="align-items:center;">
            ${renderAvatar(76)}
            <label class="btn btn-sm">Photo<input id="p-photo" type="file" accept="image/*" class="hidden" /></label>
          </div>
          <div class="stack-sm" style="flex:1;min-width:220px;">
            <input id="p-name" class="input" value="${escapeHtml(s.userName)}" placeholder="Your name" />
            <div class="grid-2">
              <div class="stack-sm" style="gap:4px;">
                <label for="p-gender" class="muted" style="font-size:12px;font-weight:700;">Gender</label>
                <select id="p-gender" class="select">
                  <option value="female" ${s.userGender === 'female' ? 'selected' : ''}>Female</option>
                  <option value="male" ${s.userGender === 'male' ? 'selected' : ''}>Male</option>
                </select>
              </div>
              <div class="stack-sm" style="gap:4px;">
                <label for="p-dob" class="muted" style="font-size:12px;font-weight:700;">Date of Birth (DOB)</label>
                <input id="p-dob" type="date" class="input dob-input" value="${escapeHtml(s.userDob || '')}" max="${escapeHtml(maxDob)}" />
                <span class="muted" style="font-size:11px;">
                  ${s.userDob ? 'Saved for birthday & age.' : 'Add DOB for birthday badge & age.'}
                </span>
              </div>
            </div>
          </div>
        </div>
        ${meta.age !== null ? `<p class="pill pill-warm">🎂 ${meta.age} yrs · ${meta.daysToBirthday} days to birthday</p>` : ''}
        <div>
          <p class="muted" style="font-size:12px;margin-bottom:8px;">Theme</p>
          <div class="row-gap">
            ${THEMES.map((t) => `<button type="button" data-theme-pick="${t.id}" class="btn btn-sm ${s.theme === t.id ? 'btn-accent' : ''}"><span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${t.swatch};margin-right:6px;"></span>${t.name}</button>`).join('')}
            <button type="button" data-theme-pick="custom" class="btn btn-sm ${s.theme === 'custom' ? 'btn-accent' : ''}"><span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${escapeHtml(s.customAccent || '#865765')};margin-right:6px;"></span>Custom</button>
          </div>
          ${s.theme === 'custom' ? `
            <div class="row-gap" style="margin-top:10px;gap:16px;">
              <label class="row-gap" style="font-size:12px;font-weight:700;">
                <span>Soft Tint</span>
                <input id="p-custom-soft" type="color" value="${escapeHtml(s.customSoft || '#F1DEDF')}" />
              </label>
              <label class="row-gap" style="font-size:12px;font-weight:700;">
                <span>Accent</span>
                <input id="p-custom-accent" type="color" value="${escapeHtml(s.customAccent || '#865765')}" />
              </label>
            </div>
          ` : ''}
        </div>
        <button type="button" id="p-save" class="btn btn-accent">Save Profile</button>
      </section>

      <section class="paper-card stack-sm">
        <div class="row-between"><h3 class="heading-serif">Reminders & AI Affirmations</h3><span class="pill">Permission: ${perm}</span></div>
        <label class="row-between" style="cursor:pointer;"><span>Daily check-in reminder</span><span class="row-gap"><input id="r-time" type="time" class="input" style="width:auto;" value="${escapeHtml(s.dailyReminderTime || '21:00')}" /><input id="r-en" type="checkbox" ${s.dailyReminderEnabled ? 'checked' : ''} /></span></label>
        <input id="r-api" class="input" value="${escapeHtml(s.affirmationApiUrl || '')}" placeholder="Optional HTTPS AI affirmation endpoint (proxy URL)" />
        <div class="row-gap">
          <button type="button" id="r-perm" class="btn btn-sm">${perm === 'denied' ? 'How to Unblock' : 'Request Permission'}</button>
          <button type="button" id="r-test" class="btn btn-soft btn-sm">Test Notification</button>
          <button type="button" id="r-save" class="btn btn-accent btn-sm">Save Reminders</button>
        </div>
        <p class="muted" style="font-size:12px;">Local browser reminders work while open; no guaranteed background push server is included.</p>
      </section>

      <section class="paper-card stack-sm">
        <h3 class="heading-serif">Backup & Privacy</h3>
        <p class="muted" style="font-size:12px;">Stored locally in IndexedDB (unencrypted browser storage; keep regular backups).</p>
        <div class="row-gap">
          <button type="button" id="b-json" class="btn btn-sm">Export JSON</button>
          <button type="button" id="b-zip" class="btn btn-soft btn-sm">Export ZIP</button>
          <label class="btn btn-sm">Import JSON<input id="b-import" type="file" accept=".json" class="hidden" /></label>
          <button type="button" id="b-clear" class="btn btn-danger btn-sm">Clear All Data</button>
        </div>
      </section>
    </div>
  `;
}

export function bindSettings(ctx) {
  document.getElementById('p-photo')?.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const cropped = await openImageCropper(f, { aspect: 1, maxSize: 512, title: 'Crop Profile Photo' });
    e.target.value = '';
    if (!cropped) return;
    state.settings.userPhoto = cropped;
    await idbPut('settings', state.settings);
    showToast('Profile photo updated.', '📸');
    ctx.rerender();
  });
  document.querySelectorAll('[data-theme-pick]').forEach((b) => {
    b.onclick = async () => {
      state.settings.theme = b.dataset.themePick;
      applyTheme(state.settings.theme);
      await idbPut('settings', state.settings);
      ctx.rerender();
    };
  });
  document.getElementById('p-custom-soft')?.addEventListener('input', async (e) => {
    state.settings.customSoft = e.target.value;
    applyTheme('custom');
    await idbPut('settings', state.settings);
  });
  document.getElementById('p-custom-accent')?.addEventListener('input', async (e) => {
    state.settings.customAccent = e.target.value;
    applyTheme('custom');
    await idbPut('settings', state.settings);
  });
  document.getElementById('p-save')?.addEventListener('click', async () => {
    state.settings.userName = document.getElementById('p-name').value.trim() || 'Friend';
    state.settings.userGender = document.getElementById('p-gender').value;
    state.settings.userDob = document.getElementById('p-dob').value || '';
    await idbPut('settings', state.settings);
    showToast('Profile saved.', '🪪'); ctx.rerender();
  });
  document.getElementById('r-perm')?.addEventListener('click', async () => {
    const res = await requestNotificationPermission();
    showToast(res.status === 'denied' ? 'Blocked in browser—see banner for reset steps.' : `Permission: ${res.status}`, '🔔');
    ctx.rerender();
  });
  document.getElementById('r-test')?.addEventListener('click', sendTestNotification);
  document.getElementById('r-save')?.addEventListener('click', async () => {
    state.settings.dailyReminderEnabled = Boolean(document.getElementById('r-en').checked);
    state.settings.dailyReminderTime = document.getElementById('r-time').value || '21:00';
    state.settings.affirmationApiUrl = document.getElementById('r-api').value.trim();
    await idbPut('settings', state.settings);
    showToast('Reminders & affirmation source saved.', '🔔');
  });
  document.getElementById('b-json')?.addEventListener('click', () => { exportJSONBackup(); showToast('JSON backup exported.', '💾'); });
  document.getElementById('b-zip')?.addEventListener('click', async () => { await exportZIPBackup(); showToast('ZIP backup exported.', '📦'); });
  document.getElementById('b-import')?.addEventListener('change', async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { await restoreFromJSONText(await f.text()); showToast('Backup restored.', '🎉'); ctx.rerender(); }
    catch (err) { showToast(err.message || 'Restore failed.', '⚠️'); }
  });
  document.getElementById('b-clear')?.addEventListener('click', () => confirmDialog('Clear All Data?', 'Delete all local Tavelle records?', async () => {
    await clearAllUserData(); showToast('Local data cleared.', '🧹'); ctx.rerender();
  }));
}