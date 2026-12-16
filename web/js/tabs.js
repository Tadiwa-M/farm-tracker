// Bottom tab bar, plus swiping left or right on the page to move between tabs.
import { h, icon } from './dom.js';
import { isOwner } from './auth.js';

const OWNER_TABS = [
  ['/', 'Home', 'home'], ['/sale', 'Sell', 'sale'], ['/dashboard', 'Profit', 'chart'],
  ['/batches', 'Birds', 'egg'], ['/pay', 'Pay', 'people'],
];
const WORKER_TABS = [
  ['/', 'Home', 'home'], ['/sale', 'Sell', 'sale'], ['/cost', 'Cost', 'cost'], ['/deaths', 'Deaths', 'deaths'],
];

const bar = () => document.getElementById('tabs');
const tabs = () => (isOwner() ? OWNER_TABS : WORKER_TABS);
const currentPath = () => location.hash.slice(1) || '/';

export function showTabs(signedIn) {
  const el = bar();
  document.body.classList.toggle('has-tabs', signedIn);
  if (!signedIn) return el.replaceChildren();
  const path = currentPath();
  el.replaceChildren(...tabs().map(([href, label, name]) =>
    h('a', { href: `#${href}`, 'aria-current': href === path ? 'page' : null }, icon(name), h('span', {}, label))));
}

// Sets which way the next page slides in, then changes tab.
function go(step) {
  const list = tabs();
  const i = list.findIndex(([href]) => href === currentPath());
  const next = list[(i < 0 ? 0 : i) + step];
  if (!next) return;
  document.body.dataset.dir = step > 0 ? 'left' : 'right';
  location.hash = `#${next[0]}`;
}

export function enableSwipe(area) {
  let x0 = null; let y0 = 0; let t0 = 0;
  area.addEventListener('touchstart', (e) => {
    const skip = e.target.closest('input, select, textarea, button, .hscroll, table');
    if (!document.body.classList.contains('has-tabs') || skip || e.touches.length > 1) { x0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive: true });
  area.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - t0 < 600) go(dx < 0 ? 1 : -1);
  }, { passive: true });
}
