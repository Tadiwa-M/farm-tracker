import { h } from '../dom.js';

const links = [
  ['#/dashboard', 'Profit'], ['#/batches', 'Broiler batches'],
  ['#/pay', 'Workers & pay'], ['#/entries', 'Recent entries'],
];

// Links between the owner pages.
export const ownerNav = () => h('nav', { class: 'nav' }, links.map(([href, label]) => h('a', { href }, label)));
export const backHome = () => h('p', {}, h('a', { href: '#/' }, '← Back'));
