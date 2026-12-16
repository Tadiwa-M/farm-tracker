import { h, mount, icon } from '../dom.js';
import { currentProfile, isOwner } from '../auth.js';

const card = (href, title, sub, name, tone) =>
  h('a', { class: `action ${tone}`, href }, h('span', { class: 'badge' }, icon(name)), h('strong', {}, title), h('small', {}, sub));

const row = (href, title, sub, name, tone) =>
  h('a', { class: 'tile', href }, h('span', { class: `badge ${tone}` }, icon(name)),
    h('span', { class: 'text' }, title, h('small', {}, sub)), icon('chevron'));

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

export function homeView() {
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const reports = isOwner() ? [
    h('h2', {}, 'Reports'),
    h('div', { class: 'list' },
      row('#/dashboard', 'Profit', 'This month by product', 'chart', 'green'),
      row('#/batches', 'Broiler batches', 'Birds left and profit per batch', 'egg', 'amber'),
      row('#/pay', 'Workers & pay', 'What each worker is owed', 'people', 'sky'),
      row('#/entries', 'Recent entries', 'Check, fix or export', 'list', 'violet')),
  ] : [];
  mount(
    h('section', { class: 'hero' }, h('p', { class: 'eyebrow' }, date),
      h('h1', {}, `${greeting()}, ${currentProfile().display_name}`)),
    h('h2', {}, 'Record'),
    h('div', { class: 'hscroll' },
      card('#/sale', 'Sale', 'Mealies, tomatoes, broilers', 'sale', 'green'),
      card('#/cost', 'Cost', 'Feed, seed, transport', 'cost', 'amber'),
      card('#/deaths', 'Deaths', 'Birds lost from a batch', 'deaths', 'rose')),
    reports,
  );
}
