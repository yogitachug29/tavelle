import { BRAND, DB_CONFIG } from '../config.js';
import { state } from '../state.js';
import { todayStr } from '../utils/dates.js';
import { validateBackupPayload } from '../utils/validation.js';
import { idbClearStore, idbPut } from './db.js';
import { loadAndMigrateState } from './migrations.js';

export function buildBackupPayload() {
  return {
    exportedAt: new Date().toISOString(),
    app: BRAND.name,
    legacyApp: 'Dayorao',
    entries: state.entries,
    habits: state.habits,
    habitLogs: state.habitLogs,
    memories: state.memories,
    events: state.events,
    goals: state.goals,
    monthlyRecaps: state.monthlyRecaps,
    yearlyRecaps: state.yearlyRecaps,
    settings: state.settings
  };
}

export function exportJSONBackup() {
  const blob = new Blob([JSON.stringify(buildBackupPayload(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Tavelle_backup_${todayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportZIPBackup() {
  if (typeof JSZip === 'undefined') {
    exportJSONBackup();
    return false;
  }
  const zip = new JSZip();
  zip.file('tavelle_data.json', JSON.stringify(buildBackupPayload(), null, 2));
  const folder = zip.folder('photos');
  state.memories.forEach((m, idx) => {
    if (m.dataUrl && m.dataUrl.includes(',')) {
      folder.file(`memory_${idx + 1}.png`, m.dataUrl.split(',')[1], { base64: true });
    }
  });
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Tavelle_backup_${todayStr()}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export async function restoreFromJSONText(rawText) {
  const data = JSON.parse(rawText);
  const check = validateBackupPayload(data);
  if (!check.valid) throw new Error(check.reason);

  for (const store of DB_CONFIG.stores) await idbClearStore(store);
  for (const e of (data.entries || [])) await idbPut('entries', e);
  for (const h of (data.habits || [])) await idbPut('habits', h);
  for (const [hid, dates] of Object.entries(data.habitLogs || {})) {
    await idbPut('habitLogs', { id: hid, dates: dates || {} });
  }
  for (const m of (data.memories || [])) await idbPut('memories', m);
  for (const ev of (data.events || [])) await idbPut('events', ev);
  for (const g of (data.goals || [])) await idbPut('goals', g);
  for (const mr of Object.values(data.monthlyRecaps || {})) await idbPut('monthlyRecaps', mr);
  for (const yr of Object.values(data.yearlyRecaps || {})) await idbPut('yearlyRecaps', yr);
  if (data.settings) await idbPut('settings', { ...data.settings, id: 'app-settings' });
  await loadAndMigrateState();
}

export async function clearAllUserData() {
  for (const store of DB_CONFIG.stores) await idbClearStore(store);
  localStorage.removeItem('tavelle_seeded');
  state.entries = []; state.habits = []; state.habitLogs = {}; state.memories = [];
  state.events = []; state.goals = []; state.monthlyRecaps = {}; state.yearlyRecaps = {};
}