import { h, mount, field, form, money, table, today } from '../dom.js';
import { batchSummary, products, addBatch, closeBatch } from '../data.js';
import { ownerNav } from './nav.js';

export async function batchesView() {
  const [rows, items] = await Promise.all([batchSummary(), products()]);
  const livestock = items.find((p) => p.is_livestock);

  const closeButton = (b) => b.closed_on ? `Closed ${b.closed_on}` : h('button', {
    class: 'secondary',
    onclick: async () => {
      if (!confirm(`Close ${b.name}? Its birds will no longer show in the forms.`)) return;
      await closeBatch(b.id, today());
      batchesView();
    },
  }, 'Close');

  const cards = rows.map((b) => h('div', { class: 'card' },
    h('div', { class: 'row' }, h('strong', {}, b.name), h('span', { class: 'hint' }, `Placed ${b.placed_on}`)),
    table([['', false], ['', true]], [
      ['Chicks placed', b.chicks_placed],
      ['Died', `${b.dead} (${b.mortality_pct}%)`],
      ['Sold', Number(b.sold)],
      ['Still alive', Number(b.alive)],
      ['Sales', money(b.revenue)],
      ['Costs', money(-b.costs)],
      [h('strong', {}, 'Profit'), money(b.profit)],
      ['Cost per bird sold', b.cost_per_bird_sold == null ? '–' : money(b.cost_per_bird_sold)],
    ]),
    h('p', {}, closeButton(b)),
  ));

  const newBatch = form([
    field('Name', 'name', { required: true, placeholder: 'e.g. Batch Jan 2027' }),
    field('Date chicks arrived', 'placed_on', { type: 'date', value: today(), required: true }),
    field('Chicks placed', 'chicks_placed', { type: 'number', min: '1', step: '1', inputmode: 'numeric', required: true }),
  ], {
    submitLabel: 'Add batch',
    successText: 'Batch added. Record the chick cost under Add a cost.',
    onSubmit: async (v) => {
      await addBatch({ product_id: livestock.id, name: v.name.trim(), placed_on: v.placed_on, chicks_placed: Number(v.chicks_placed) });
      setTimeout(batchesView, 1200);
    },
  });

  mount(ownerNav(), h('h1', {}, 'Broiler batches'),
    rows.length ? cards : h('p', { class: 'hint' }, 'No batches yet.'),
    h('h2', {}, 'Start a new batch'), newBatch);
}
