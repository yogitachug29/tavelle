import { state } from './state.js';
import { loadAndMigrateState } from './database/migrations.js';
import { renderNavigation, setMoreSheetOpen } from './components/navigation.js';
import { bindGlobalModalEscape } from './components/modals.js';
import { startReminderLoop } from './components/notifications.js';
import { applyTheme, showToast } from './components/shared.js';
import { bindDashboard, renderDashboard } from './features/dashboard/dashboardView.js';
import { bindJournal, renderJournal } from './features/journal/journalView.js';
import { bindHabits, renderHabits } from './features/habits/habitsView.js';
import { bindSavings, renderSavings } from './features/savings/savingsView.js';
import { bindMemories, renderMemories } from './features/memories/memoriesView.js';
import { bindCalendar, renderCalendar } from './features/calendar/calendarView.js';
import { bindMonthlyRecap, renderMonthlyRecap } from './features/monthly-recap/monthlyRecapView.js';
import { bindYearlyRecap, renderYearlyRecap } from './features/yearly-recap/yearlyRecapView.js';
import { bindGoals, renderGoals } from './features/goals/goalsView.js';
import { bindSettings, renderSettings } from './features/settings/settingsView.js';
import { bindTodo, renderTodo } from './features/todo/todoView.js';
import { getDailyAffirmationUnique } from './features/todo/affirmationsService.js';

const ROUTES = {
  home: { render: renderDashboard, bind: bindDashboard },
  journal: { render: renderJournal, bind: bindJournal },
  habits: { render: renderHabits, bind: bindHabits },
  todo: { render: renderTodo, bind: bindTodo },
  savings: { render: renderSavings, bind: bindSavings },
  memories: { render: renderMemories, bind: bindMemories },
  calendar: { render: renderCalendar, bind: bindCalendar },
  monthly: { render: renderMonthlyRecap, bind: bindMonthlyRecap },
  yearly: { render: renderYearlyRecap, bind: bindYearlyRecap },
  goals: { render: renderGoals, bind: bindGoals },
  settings: { render: renderSettings, bind: bindSettings }
};

const ctx = {
  navigate(route) {
    if (!ROUTES[route]) return;
    state.route = route;
    renderNavigation(ctx.navigate);
    ctx.rerender();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  rerender() {
    const view = document.getElementById('app-view');
    const mod = ROUTES[state.route] || ROUTES.home;
    view.classList.remove('view-enter');
    void view.offsetWidth;
    view.classList.add('view-enter');
    view.innerHTML = mod.render(ctx);
    mod.bind(ctx);
  }
};

function updateOnlineBadge() {
  const online = navigator.onLine;
  const dot = document.getElementById('sidebar-online-dot');
  const text = document.getElementById('sidebar-online-text');
  const badge = document.getElementById('mobile-offline-badge');
  if (dot) dot.style.background = online ? '#47A76A' : '#D49A3A';
  if (text) text.textContent = online ? 'Local IndexedDB' : 'Offline · Saved';
  if (badge) badge.classList.toggle('hidden', online);
}

window.addEventListener('error', (event) => {
  const banner = document.getElementById('fatal-error-banner');
  if (!banner) return;
  banner.classList.remove('hidden');
  banner.textContent = `Tavelle Error: ${event.message || 'Unexpected error'}`;
});

window.addEventListener('DOMContentLoaded', async () => {
  bindGlobalModalEscape();
  document.getElementById('more-sheet-overlay')?.addEventListener('click', () => setMoreSheetOpen(false));
  document.getElementById('more-sheet-close')?.addEventListener('click', () => setMoreSheetOpen(false));
  document.getElementById('mobile-settings-btn')?.addEventListener('click', () => ctx.navigate('settings'));
  const openQuick = () => { state.editingEntryId = null; state.journalMode = 'quick'; ctx.navigate('journal'); };
  document.getElementById('sidebar-quick-add')?.addEventListener('click', openQuick);
  document.getElementById('fab-quick-add')?.addEventListener('click', openQuick);

  window.addEventListener('online', updateOnlineBadge);
  window.addEventListener('offline', updateOnlineBadge);
  updateOnlineBadge();

  try {
    await loadAndMigrateState();
  } catch {
    showToast('Could not open local storage; using defaults.', '⚠️');
  }

  applyTheme(state.settings.theme);
  renderNavigation(ctx.navigate);
  ctx.rerender();
  startReminderLoop(openQuick);

  try {
    const prev = state.settings.dailyAffirmation?.text;
    const next = await getDailyAffirmationUnique(false);
    if (next && next !== prev) ctx.rerender();
  } catch {
    // Keep fallback quote silently
  }

  if ('serviceWorker' in navigator) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.update();
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            worker.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });
    }).catch(() => {});
  }
});