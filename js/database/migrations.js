import { idbGetAll, idbPut } from './db.js';
import { DEFAULT_SETTINGS, state } from '../state.js';
import { uid } from '../utils/helpers.js';

export async function loadAndMigrateState() {
  const [entries, habits, habitLogRows, memories, events, goals, monthlyRows, yearlyRows, settingsRows] = await Promise.all([
    idbGetAll('entries'),
    idbGetAll('habits'),
    idbGetAll('habitLogs'),
    idbGetAll('memories'),
    idbGetAll('events'),
    idbGetAll('goals'),
    idbGetAll('monthlyRecaps'),
    idbGetAll('yearlyRecaps'),
    idbGetAll('settings')
  ]);

  state.entries = entries.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  state.habits = habits;
  state.habitLogs = {};
  habitLogRows.forEach((row) => {
    if (!row?.id) return;
    state.habitLogs[row.id] = row.dates && typeof row.dates === 'object' ? row.dates : {};
  });
  state.memories = memories.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  state.events = events.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  state.goals = goals.filter((g) => !g?.isTodo);
  state.todos = goals
    .filter((g) => g?.isTodo)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  state.monthlyRecaps = {};
  monthlyRows.forEach((row) => { if (row?.id) state.monthlyRecaps[row.id] = row; });

  state.yearlyRecaps = {};
  yearlyRows.forEach((row) => { if (row?.id) state.yearlyRecaps[row.id] = row; });

  if (settingsRows.length > 0 && settingsRows[0] && typeof settingsRows[0] === 'object') {
    const saved = settingsRows[0];
    state.settings = {
      ...structuredClone(DEFAULT_SETTINGS),
      ...saved,
      dailyAffirmation: { ...DEFAULT_SETTINGS.dailyAffirmation, ...(saved.dailyAffirmation || {}) },
      seenAffirmations: Array.isArray(saved.seenAffirmations) ? saved.seenAffirmations : [],
      savedAffirmations: Array.isArray(saved.savedAffirmations) ? saved.savedAffirmations : [],
      savingsGoal: { ...DEFAULT_SETTINGS.savingsGoal, ...(saved.savingsGoal || {}) },
      savingsLogs: Array.isArray(saved.savingsLogs) ? saved.savingsLogs : []
    };

    // One-time cleanup for legacy Dayora avatar stored in IndexedDB settings
    const cleanedFlag = 'tavelle_dayora_photo_cleared_v1';
    if (!localStorage.getItem(cleanedFlag) && typeof state.settings.userPhoto === 'string' && state.settings.userPhoto.startsWith('data:image')) {
      state.settings.userPhoto = '';
      await idbPut('settings', { ...state.settings, id: saved.id || 'default' });
      localStorage.setItem(cleanedFlag, '1');
    }
  }

  const alreadySeeded =
    localStorage.getItem('tavelle_seeded') ||
    localStorage.getItem('dayorao_initialized') ||
    localStorage.getItem('yearbook_initialized');

  if (state.habits.length === 0 && state.entries.length === 0 && !alreadySeeded) {
    localStorage.setItem('tavelle_seeded', '1');
    const starters = [
      { id: uid('hab'), name: 'Drink Water', emoji: '💧', color: 'sage', schedule: [0,1,2,3,4,5,6] },
      { id: uid('hab'), name: 'Reading', emoji: '📚', color: 'lavender', schedule: [0,1,2,3,4,5,6] },
      { id: uid('hab'), name: 'Exercise', emoji: '🏃‍♀️', color: 'peach', schedule: [1,2,3,4,5] },
      { id: uid('hab'), name: 'Skincare', emoji: '✨', color: 'pinky', schedule: [0,1,2,3,4,5,6] },
      { id: uid('hab'), name: 'Journaling', emoji: '📖', color: 'beige', schedule: [0,1,2,3,4,5,6] }
    ];
    for (const h of starters) {
      await idbPut('habits', h);
      state.habits.push(h);
    }
  }
}