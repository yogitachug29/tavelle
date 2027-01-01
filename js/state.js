import { todayStr } from './utils/dates.js';
import { SAVING_QUOTES } from './config.js';

export const DEFAULT_SETTINGS = {
  id: 'app-settings',
  userName: 'Friend',
  userPhoto: '',
  userGender: 'female',
  userDob: '',
  theme: 'coquette',
  customSoft: '#F1DEDF',
  customAccent: '#865765',
  dailyReminderEnabled: false,
  dailyReminderTime: '21:00',
  habitReminderEnabled: false,
  habitReminderTime: '09:00',
  eventReminderEnabled: true,
  affirmationApiUrl: '',
  dailyAffirmation: { date: '', text: '' },
  seenAffirmations: [],
  savedAffirmations: [],
  savingsGoal: {
    title: 'My Dream Goal',
    currency: '₹',
    targetAmount: 10000,
    targetDate: '',
    motivation: SAVING_QUOTES[0]
  },
  savingsLogs: []
};

export const state = {
  route: 'home',
  entries: [],
  habits: [],
  habitLogs: {},
  memories: [],
  events: [],
  goals: [],
  todos: [],
  monthlyRecaps: {},
  yearlyRecaps: {},
  settings: structuredClone(DEFAULT_SETTINGS),
  journalMode: 'quick',
  editingEntryId: null,
  journalSearch: '',
  draftPhotos: [],
  draftAudio: null,
  habitSelectedDate: todayStr(),
  habitCalendarMonth: new Date().getMonth(),
  habitCalendarYear: new Date().getFullYear(),
  habitScheduleMode: 'daily',
  memoryFilterTag: 'all',
  calMonth: new Date().getMonth(),
  calYear: new Date().getFullYear(),
  calSelectedDate: todayStr(),
  recapMonth: new Date().getMonth(),
  recapYear: new Date().getFullYear(),
  yearRecapYear: new Date().getFullYear(),
  goalFilterCategory: 'All',
  isRecording: false,
  lastReminderFired: ''
};