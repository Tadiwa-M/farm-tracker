import { h, mount, money, table } from '../dom.js';
import { recent, remove, products, allRows } from '../data.js';
import { ownerNav } from './nav.js';

const SOURCES = {
  sales: { title: 'Sales', date: 'sold_on', amount: (r) => r.quantity * r.unit_price },
  costs: { title: 'Costs', date: 'spent_on', amount: (r) => -r.amount },
  deaths: { title: 'Deaths', date: 'recorded_on', amount: null },
};

// Download rows as a CSV file the owner can keep as a backup or open in a spreadsheet.
function downloadCsv(name, rows) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const cell = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
  const link = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: `${name}.csv` });
  link.click();
  URL.revokeObjectURL(link.href);
}

export async function entriesView() {
  const names = new Map((await products()).map((p) => [p.id, p.name]));
  const sections = await Promise.all(Object.entries(SOURCES).map(async ([key, src]) => {
    const rows = await recent(key, src.date);
    const describe = (r) => key === 'sales' ? `${Number(r.quantity)} × ${names.get(r.product_id)}`
      : key === 'costs' ? r.category : `${r.count} birds`;
    const del = (r) => h('button', {
      class: 'danger', 'aria-label': 'Delete entry',
      onclick: async () => {
        if (!confirm('Delete this entry? This cannot be undone.')) return;
        await remove(key, r.id);
        entriesView();
      },
    }, 'Delete');
    return [
      h('h2', {}, src.title),
      h('div', { class: 'card' },
        rows.length
          ? table([['Date'], ['What'], ['USD', true], ['']],
              rows.map((r) => [r[src.date], describe(r), src.amount ? money(src.amount(r)) : '', del(r)]))
          : h('p', { class: 'hint' }, 'None yet.'),
        h('button', { class: 'secondary', onclick: async () => downloadCsv(key, await allRows(key, src.date)) },
          `Download all ${src.title.toLowerCase()} (CSV)`)),
    ];
  }));
  mount(ownerNav(), h('h1', {}, 'Recent entries'),
    h('p', { class: 'hint' }, 'The last 30 of each. Download a copy now and then as a backup.'), sections);
}
