export const BRAND = {
  name: 'Tavelle',
  tagline: 'Your life, your story.',
  subline: 'A little space for all your chapters.',
  legacyNames: ['Tavelle', 'Dayorao', 'YEARBOOK'],
  logoPath: './assets/logo.png'
};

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