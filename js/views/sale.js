import { h, mount, field, form, money, today, message } from '../dom.js';
import { products, openBatches, addSale } from '../data.js';
import { backHome } from './nav.js';
import { isOwner } from '../auth.js';

export async function saleView() {
  const [items, batches] = await Promise.all([products(), openBatches()]);
  const byId = new Map(items.map((p) => [String(p.id), p]));

  const batchField = field('Batch', 'batch_id', {
    type: 'select', options: batches.map((b) => ({ value: b.id, label: b.name })),
  });
  const total = h('p', { class: 'total' });

  const el = form([
    field('Date', 'sold_on', { type: 'date', value: today(), required: true }),
    field('Product', 'product_id', {
      type: 'select', required: true,
      options: items.map((p) => ({ value: p.id, label: `${p.name} (per ${p.unit})` })),
    }),
    batchField,
    field('How many', 'quantity', { type: 'number', min: '0.01', step: 'any', inputmode: 'decimal', required: true }),
    field('Price each (USD)', 'unit_price', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', required: true }),
    total,
    field('Buyer (optional)', 'buyer'),
    field('Note (optional)', 'note', { type: 'textarea' }),
  ], {
    submitLabel: 'Save sale',
    successText: 'Sale saved.',
    onSubmit: (v) => addSale({
      sold_on: v.sold_on,
      product_id: Number(v.product_id),
      batch_id: byId.get(v.product_id).is_livestock ? Number(v.batch_id) : null,
      quantity: Number(v.quantity),
      unit_price: Number(v.unit_price),
      buyer: v.buyer || null,
      note: v.note || null,
    }),
  });

  const product = el.elements.product_id;
  const sync = () => {
    const p = byId.get(product.value);
    batchField.hidden = !p?.is_livestock;
    el.elements.batch_id.required = Boolean(p?.is_livestock);
    if (p?.default_price != null) el.elements.unit_price.value = p.default_price;
  };
  const showTotal = () => {
    const sum = Number(el.elements.quantity.value) * Number(el.elements.unit_price.value);
    total.textContent = sum ? `Total: ${money(sum)}` : '';
  };
  product.addEventListener('change', sync);
  el.addEventListener('input', showTotal);
  el.addEventListener('saved', () => { el.elements.sold_on.value = today(); sync(); showTotal(); });
  sync();

  const noBatch = items.some((p) => p.is_livestock) && !batches.length
    ? message(isOwner()
      ? 'No broiler batch is open yet. Add one under Birds before saving a broiler sale.'
      : 'No broiler batch is open yet, so broiler sales can’t be saved. Ask the owner to add one.', 'err')
    : null;
  mount(backHome(), h('h1', {}, 'Add a sale'), noBatch, el);
}
