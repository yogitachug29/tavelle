import { BRAND, DIARY_REMINDER_THOUGHTS, PUSH_SERVER_URL, VAPID_PUBLIC_KEY } from '../config.js';
import { state } from '../state.js';
import { todayStr } from '../utils/dates.js';

let reminderTimer = null;

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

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

export async function subscribeToBackgroundReminders({
  apiBaseUrl = PUSH_SERVER_URL,
  vapidPublicKey = VAPID_PUBLIC_KEY,
  time,
  timezone
}) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Background push is not supported on this browser.');
  }
  const permission = await requestNotificationPermission();
  if (permission.status !== 'granted') {
    throw new Error('Notification permission was not granted.');
  }

  const reg = await navigator.serviceWorker.ready;
  let subscription = await reg.pushManager.getSubscription();
  if (!subscription) {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
    });
  }

  const res = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/api/reminders/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subscription,
      time,
      timezone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata'
    })
  });
  if (!res.ok) throw new Error('Could not save reminder on server.');
  return subscription;
}

export async function sendTestNotification() {
  const title = `${BRAND.name} · Diary Check-In`;
  const thought = getDiaryReminderThought();

  if ('Notification' in window && Notification.permission === 'granted') {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, {
        body: thought,
        icon: './assets/tavelle.png?v=9',
        badge: './assets/tavelle.png?v=9',
        tag: 'tavelle-test-notification'
      });
    } else {
      new Notification(title, { body: thought });
    }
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
      const hasPush = Boolean((state.settings.pushServerUrl || PUSH_SERVER_URL) && (state.settings.vapidPublicKey || VAPID_PUBLIC_KEY));
      if (!hasPush) {
        sendTestNotification();
      }
    }
  }, 30000);
}