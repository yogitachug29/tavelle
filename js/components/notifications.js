import { BRAND, DIARY_REMINDER_THOUGHTS } from '../config.js';
import { state } from '../state.js';
import { todayStr } from '../utils/dates.js';

let reminderTimer = null;

export function getDiaryReminderThought() {
  const day = new Date().getDate();
  return DIARY_REMINDER_THOUGHTS[day % DIARY_REMINDER_THOUGHTS.length];
}

export function showReminderBanner(title, body) {
  const banner = document.getElementById('reminder-banner');
  if (!banner) return;
  document.getElementById('reminder-banner-title').textContent = title;
  document.getElementById('reminder-banner-body').textContent = body;
  banner.classList.remove('hidden');
}

export async function requestNotificationPermission() {
  if (!('Notification' in window)) return { status: 'unsupported', openedPrompt: false };
  if (Notification.permission === 'denied') {
    showReminderBanner(
      'Notifications blocked by browser',
      'Click the address-bar site icon → Notifications → Reset/Allow, then reload. In-app reminders still work.'
    );
    return { status: 'denied', openedPrompt: false };
  }
  const status = await Notification.requestPermission();
  return { status, openedPrompt: true };
}

export function sendTestNotification() {
  const title = `${BRAND.name} · Diary Check-In`;
  const thought = getDiaryReminderThought();
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body: thought });
  }
  showReminderBanner(title, thought);
}

export function startReminderLoop(onOpenQuickJournal) {
  const dismissBtn = document.getElementById('reminder-dismiss-btn');
  const logBtn = document.getElementById('reminder-log-btn');
  if (dismissBtn) dismissBtn.onclick = () => document.getElementById('reminder-banner')?.classList.add('hidden');
  if (logBtn) logBtn.onclick = () => {
    document.getElementById('reminder-banner')?.classList.add('hidden');
    onOpenQuickJournal();
  };

  if (reminderTimer) clearInterval(reminderTimer);
  reminderTimer = setInterval(() => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const stamp = `${todayStr()}_${hhmm}`;
    if (state.lastReminderFired === stamp) return;
    if (state.settings.dailyReminderEnabled && state.settings.dailyReminderTime === hhmm) {
      state.lastReminderFired = stamp;
      sendTestNotification();
    }
  }, 30000);
}