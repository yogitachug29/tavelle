export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return String(dateStr);
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function getProfileMeta(dob) {
  if (!dob) return { age: null, daysToBirthday: null };
  const [y, m, d] = String(dob).split('-').map(Number);
  if (!y || !m || !d) return { age: null, daysToBirthday: null };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let age = today.getFullYear() - y;
  const hadBirthday = (today.getMonth() + 1 > m) || (today.getMonth() + 1 === m && today.getDate() >= d);
  if (!hadBirthday) age -= 1;
  let nextBday = new Date(today.getFullYear(), m - 1, d);
  if (nextBday < today) nextBday = new Date(today.getFullYear() + 1, m - 1, d);
  const daysToBirthday = Math.ceil((nextBday - today) / 86400000);
  return { age, daysToBirthday };
}