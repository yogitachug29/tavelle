import { AFFIRMATIONS } from '../../config.js';
import { state } from '../../state.js';
import { todayStr } from '../../utils/dates.js';
import { idbPut } from '../../database/db.js';

function normalizeQuote(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

async function fetchAIAffirmation(seenSet) {
  const endpoint = String(state.settings.affirmationApiUrl || '').trim();
  if (!endpoint || !navigator.onLine) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        seenCount: seenSet.size,
        prompt: 'Give one short, warm, original daily affirmation. No numbering or quotes.'
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = String(data?.affirmation || data?.text || '').trim();
    if (!text || seenSet.has(normalizeQuote(text))) return null;
    return text;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function getDailyAffirmationUnique(forceNew = false) {
  const today = todayStr();
  const current = state.settings.dailyAffirmation;
  if (!forceNew && current?.date === today && current?.text) {
    return current.text;
  }

  const seen = Array.isArray(state.settings.seenAffirmations) ? [...state.settings.seenAffirmations] : [];
  const seenSet = new Set(seen.map(normalizeQuote));

  let chosen = await fetchAIAffirmation(seenSet);
  if (!chosen) {
    const unseenLocal = AFFIRMATIONS.filter((q) => !seenSet.has(normalizeQuote(q)));
    if (unseenLocal.length > 0) {
      chosen = unseenLocal[Math.floor(Math.random() * unseenLocal.length)];
    } else {
      chosen = `Chapter ${today}: I choose calm focus and one honest step forward.`;
    }
  }

  seen.push(chosen);
  state.settings.seenAffirmations = seen;
  state.settings.dailyAffirmation = { date: today, text: chosen };
  await idbPut('settings', state.settings);
  return chosen;
}