import { escapeHtml } from '../utils/helpers.js';
import { state } from '../state.js';

export function showToast(message, icon = '✨') {
  const stack = document.getElementById('toast-container');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon} ${escapeHtml(message)}`;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

export function applyTheme(themeId) {
  document.body.setAttribute('data-theme', themeId || 'coquette');
}

export function renderAvatar(size = 48, { preferBrand = false } = {}) {
  if (!preferBrand && state.settings.userPhoto) {
    return `<img src="${state.settings.userPhoto}" alt="Profile" style="width:${size}px;height:${size}px;border-radius:16px;object-fit:contain;background:#fff;border:2px solid #fff;" />`;
  }
  return `<div class="brand-mark" style="width:${size}px;height:${size}px;"><img src="./assets/tavelle.png?v=7" alt="Tavelle" /></div>`;
}