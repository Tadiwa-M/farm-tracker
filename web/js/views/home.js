import { h, mount } from '../dom.js';
import { currentProfile, isOwner } from '../auth.js';

const tile = (href, title, sub) => h('a', { class: 'tile', href }, title, h('small', {}, sub));

export function homeView() {
  const entryTiles = [
    tile('#/sale', 'Add a sale', 'Mealies, tomatoes or broilers'),
    tile('#/cost', 'Add a cost', 'Feed, seed, transport and more'),
    tile('#/deaths', 'Record deaths', 'Birds lost from a batch'),
  ];
  const ownerTiles = isOwner() ? [
    tile('#/dashboard', 'Profit', 'This month by product'),
    tile('#/batches', 'Broiler batches', 'Birds left and profit per batch'),
    tile('#/pay', 'Workers & pay', 'What each worker is owed'),
    tile('#/entries', 'Recent entries', 'Check, fix or export'),
  ] : [];
  mount(
    h('h1', {}, `Hello, ${currentProfile().display_name}`),
    h('div', { class: 'tiles' }, entryTiles),
    ownerTiles.length ? h('h2', {}, 'Reports') : null,
    h('div', { class: 'tiles' }, ownerTiles),
  );
}
