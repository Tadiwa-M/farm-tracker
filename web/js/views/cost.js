import { h, mount, field, form, today } from '../dom.js';
import { products, openBatches, addCost } from '../data.js';
import { backHome } from './nav.js';

const CATEGORIES = ['feed', 'chicks', 'vaccines', 'seed', 'fertiliser', 'chemicals', 'transport', 'fuel', 'equipment', 'other'];
const label = (s) => s[0].toUpperCase() + s.slice(1);

export async function costView() {
  const [items, batches] = await Promise.all([products(), openBatches()]);
  // "What is it for" encodes the target as 'shared', 'p:<product id>' or 'b:<batch id>'.
  const targets = [
    { value: 'shared', label: 'The whole farm (shared)' },
    ...items.filter((p) => !p.is_livestock).map((p) => ({ value: `p:${p.id}`, label: p.name })),
    ...batches.map((b) => ({ value: `b:${b.id}`, label: `Broilers: ${b.name}` })),
  ];

  const el = form([
    field('Date', 'spent_on', { type: 'date', value: today(), required: true }),
    field('What was bought', 'category', { type: 'select', options: CATEGORIES.map((c) => ({ value: c, label: label(c) })) }),
    field('Amount (USD)', 'amount', { type: 'number', min: '0.01', step: '0.01', inputmode: 'decimal', required: true }),
    field('What is it for', 'target', { type: 'select', options: targets }),
    field('Note (optional)', 'note', { type: 'textarea' }),
  ], {
    submitLabel: 'Save cost',
    successText: 'Cost saved.',
    onSubmit: (v) => {
      const [kind, id] = v.target.split(':');
      return addCost({
        spent_on: v.spent_on,
        category: v.category,
        amount: Number(v.amount),
        product_id: kind === 'p' ? Number(id) : null,
        batch_id: kind === 'b' ? Number(id) : null,
        note: v.note || null,
      });
    },
  });
  el.addEventListener('saved', () => { el.elements.spent_on.value = today(); });

  mount(backHome(), h('h1', {}, 'Add a cost'),
    h('p', { class: 'hint' }, 'Wages are recorded under Workers & pay, not here.'), el);
}
