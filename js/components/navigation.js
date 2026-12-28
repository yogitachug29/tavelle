import { MORE_NAV, PRIMARY_NAV } from '../config.js';
import { state } from '../state.js';

export function setMoreSheetOpen(open) {
  document.getElementById('more-sheet')?.classList.toggle('open', open);
  document.getElementById('more-sheet-overlay')?.classList.toggle('hidden', !open);
}

export function renderNavigation(onNavigate) {
  const desktop = document.getElementById('desktop-nav');
  const more = document.getElementById('more-nav');
  const bottom = document.getElementById('mobile-bottom-nav');

  const fullList = [...PRIMARY_NAV.filter((i) => i.id !== 'more'), ...MORE_NAV];
  if (desktop) {
    desktop.innerHTML = fullList.map((item) => `
      <button type="button" data-route="${item.id}" class="nav-item ${state.route === item.id ? 'active' : ''}">
        <span>${item.icon}</span><span>${item.label}</span>
      </button>
    `).join('');
  }

  if (more) {
    more.innerHTML = MORE_NAV.map((item) => `
      <button type="button" data-route="${item.id}" class="nav-item ${state.route === item.id ? 'active' : ''}">
        <span>${item.icon}</span><span>${item.label}</span>
      </button>
    `).join('');
  }

  if (bottom) {
    bottom.innerHTML = PRIMARY_NAV.map((item) => {
      const isMoreActive = item.id === 'more' && MORE_NAV.some((m) => m.id === state.route);
      const isActive = state.route === item.id || isMoreActive;
      return `
        <button type="button" data-route="${item.id}" class="bottom-nav-btn ${isActive ? 'active' : ''}">
          <span>${item.icon}</span><span>${item.label}</span>
        </button>
      `;
    }).join('');
  }

  document.querySelectorAll('[data-route]').forEach((btn) => {
    btn.onclick = () => {
      const target = btn.dataset.route;
      if (target === 'more') return setMoreSheetOpen(true);
      setMoreSheetOpen(false);
      onNavigate(target);
    };
  });
}