import { MONTHS } from '../../config.js';
import { state } from '../../state.js';

export function isHabitScheduledOn(habit, dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  return (habit.schedule || [0,1,2,3,4,5,6]).includes(dow);
}

export function getHabitLog(habitId, dateStr) {
  return Boolean(state.habitLogs[habitId]?.[dateStr]);
}

export function getHabitStreak(habitId) {
  let streak = 0;
  const dt = new Date();
  for (let i = 0; i < 365; i += 1) {
    const ds = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    if (getHabitLog(habitId, ds)) streak += 1;
    else if (i > 0) break;
    dt.setDate(dt.getDate() - 1);
  }
  return streak;
}

export function getDailyHabitStats(dateStr) {
  const scheduled = state.habits.filter((h) => isHabitScheduledOn(h, dateStr));
  const done = scheduled.filter((h) => getHabitLog(h.id, dateStr)).length;
  return { total: scheduled.length, done, pct: scheduled.length ? Math.round((done / scheduled.length) * 100) : 0 };
}

export function getMonthlyHabitReport(year, month) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  let totalScheduled = 0, totalCompleted = 0, bestMonthStreak = 0, run = 0;
  for (let d = 1; d <= daysInMonth; d += 1) {
    const ds = `${prefix}-${String(d).padStart(2, '0')}`;
    const st = getDailyHabitStats(ds);
    totalScheduled += st.total;
    totalCompleted += st.done;
    if (st.total > 0 && st.done === st.total) { run += 1; bestMonthStreak = Math.max(bestMonthStreak, run); }
    else run = 0;
  }
  const overallPct = totalScheduled ? Math.round((totalCompleted / totalScheduled) * 100) : 0;
  const perHabit = state.habits.map((h) => {
    let sched = 0, done = 0;
    for (let d = 1; d <= daysInMonth; d += 1) {
      const ds = `${prefix}-${String(d).padStart(2, '0')}`;
      if (isHabitScheduledOn(h, ds)) { sched += 1; if (getHabitLog(h.id, ds)) done += 1; }
    }
    const pct = sched ? Math.round((done / sched) * 100) : 0;
    return { ...h, sched, done, pct, badge: pct >= 80 ? 'Rock Solid' : pct >= 50 ? 'Steady' : 'Needs Love' };
  });
  const motivationMsg = overallPct >= 80
    ? `Strong rhythm in ${MONTHS[month]}—adding one gentle new habit keeps your momentum alive.`
    : `Steady progress in ${MONTHS[month]}—pick one small new habit to try next.`;
  return { totalScheduled, totalCompleted, overallPct, bestMonthStreak, perHabit, motivationMsg };
}