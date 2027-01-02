export const BRAND = {
  name: 'Tavelle',
  tagline: 'Your life, your story.',
  subline: 'A little space for all your chapters.',
  legacyNames: ['Tavelle', 'Dayorao', 'YEARBOOK'],
  logoPath: './assets/logo.png'
};

export const PUSH_SERVER_URL = 'https://tavelle-server.onrender.com';
export const VAPID_PUBLIC_KEY = 'BF-x77fQJo5FVK5L5AuKE5_6fhRNZSd9uBrmTSSJElEnxMZTBjovdvbtBzMp5RozI_RZZwfG77MB3U5p42eA_iY';

export const DB_CONFIG = {
  name: 'DayoraoScrapbookDB',
  version: 1,
  stores: ['entries', 'habits', 'habitLogs', 'memories', 'events', 'goals', 'monthlyRecaps', 'yearlyRecaps', 'settings']
};

export const PRIMARY_NAV = [
  { id: 'home', label: 'Home', icon: '🏡' },
  { id: 'journal', label: 'Journal', icon: '📖' },
  { id: 'habits', label: 'Habits', icon: '🌿' },
  { id: 'memories', label: 'Memories', icon: '📸' },
  { id: 'calendar', label: 'Calendar', icon: '📅' },
  { id: 'more', label: 'More', icon: '⋯' }
];

export const MORE_NAV = [
  { id: 'todo', label: 'To-Do', icon: '☑️' },
  { id: 'savings', label: 'Savings', icon: '🐷' },
  { id: 'monthly', label: 'Monthly Recap', icon: '🗓️' },
  { id: 'yearly', label: 'Yearly Recap', icon: '✨' },
  { id: 'goals', label: 'Goals', icon: '🎯' },
  { id: 'settings', label: 'Settings', icon: '⚙️' }
];

export const THEMES = [
  { id: 'coquette', name: 'Rose & Mauve', swatch: '#B99AA7', soft: '#F1DEDF' },
  { id: 'vanilla', name: 'Warm Cream', swatch: '#9C8675', soft: '#EFE7DC' },
  { id: 'sage', name: 'Sage Linen', swatch: '#6F917A', soft: '#DCE5D8' },
  { id: 'lavender', name: 'Lavender Mist', swatch: '#9684B0', soft: '#E6E1EF' },
  { id: 'slate', name: 'Soft Cocoa Mist', swatch: '#6C8296', soft: '#DCE4EC' }
];

export const MOODS = [
  { id: 'happy', emoji: '🥰', label: 'Happy', bg: '#F1DEDF' },
  { id: 'calm', emoji: '🌿', label: 'Calm', bg: '#DCE5D8' },
  { id: 'excited', emoji: '✨', label: 'Excited', bg: '#EFE7DC' },
  { id: 'tired', emoji: '😴', label: 'Tired', bg: '#E6E1EF' },
  { id: 'sad', emoji: '🌧️', label: 'Low', bg: '#DCE4EC' },
  { id: 'stressed', emoji: '🫠', label: 'Overwhelmed', bg: '#F8D7DA' }
];

export const STEP_RANGES = [
  { id: '0-2k',   label: '0 – 2,000 Steps',     min: 0,     max: 1999,     color: '#F1DEDF' },
  { id: '2-4k',   label: '2,001 – 4,000 Steps', min: 2000,  max: 3999,     color: '#EBD3C5' },
  { id: '4-6k',   label: '4,001 – 6,000 Steps', min: 4000,  max: 5999,     color: '#DCE5D8' },
  { id: '6-8k',   label: '6,001 – 8,000 Steps', min: 6000,  max: 7999,     color: '#C7DCE3' },
  { id: '8-10k',  label: '8,001 – 9,999 Steps', min: 8000,  max: 9999,     color: '#E6E1EF' },
  { id: '10k+',   label: '10,000+ Steps',       min: 10000, max: Infinity, color: '#B99AA7' }
];

export const DAY_RATINGS = [
  { value: 1, label: '1★ Star',   color: '#E8C5C5' },
  { value: 2, label: '2★ Stars',  color: '#EED6B8' },
  { value: 3, label: '3★ Stars',  color: '#E9E2C8' },
  { value: 4, label: '4★ Stars',  color: '#CFE0CE' },
  { value: 5, label: '5★ Stars',  color: '#B99AA7' }
];

export const DIARY_REMINDER_THOUGHTS = [
  'Two quiet minutes today builds a whole year of memories.',
  'Little chapters matter. Jot down one thing that made you smile today.',
  'Consistency beats perfection—even one sentence keeps your story alive.',
  'Pause, breathe, and save a piece of today before it fades.',
  'Your future self will love reading about today. Open Tavelle for a minute.',
  'What was the softest moment of your day? Write it down.',
  'Check in with yourself—your thoughts deserve a safe little page.'
];

export function getStepRange(steps) {
  if (steps === null || steps === undefined || steps === '') return null;
  const n = Number(steps);
  if (!Number.isFinite(n) || n < 0) return null;
  return STEP_RANGES.find((r) => n >= r.min && n <= r.max) || STEP_RANGES[STEP_RANGES.length - 1];
}

export function getDayRatingMeta(rating) {
  const n = Number(rating);
  return DAY_RATINGS.find((r) => r.value === n) || null;
}

export const QUOTES = [
  'Collect moments, not things. Every small day is part of your story.',
  'You do not have to be perfect to have a beautiful year.',
  'Romanticize the ordinary—quiet mornings, warm tea, and tiny wins.',
  'A journal is a gentle letter to your future self.'
];

export const AFFIRMATIONS = [
  'I am allowed to move at a gentle, steady pace.',
  'Small consistent steps build a life I love.',
  'My rest is part of my progress.',
  'I trust myself to figure things out one chapter at a time.',
  'What I nurture today becomes my calm tomorrow.',
  'I can hold both ambition and softness at the same time.',
  'Finishing one small task today is enough.'
];

export const SAVING_QUOTES = [
  'Little drops make a mighty ocean.',
  'Future you is going to be so proud.',
  'Skip one impulse buy, step closer to your dream.',
  'Every rupee saved is a vote for your bigger chapter.'
];

export const HABIT_SUGGESTIONS = [
  { name: 'Evening Walk', emoji: '🚶‍♀️', color: 'sage' },
  { name: '5-Min Stretch', emoji: '🧘‍♀️', color: 'lavender' },
  { name: '1 Gratitude Line', emoji: '💌', color: 'pinky' },
  { name: 'No Screens Before Bed', emoji: '🌙', color: 'beige' }
];

export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const DAY_LETTERS = ['S','M','T','W','T','F','S'];
export const PHOTO_TAGS = ['Outing', 'Friends', 'Family', 'Food', 'Travel', 'College', 'Memory'];
export const GOAL_CATEGORIES = ['Yearly', 'Monthly', 'Personal', 'Career & Learning', 'Health & Fitness', 'Travel'];