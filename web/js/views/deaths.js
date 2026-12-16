import { h, mount, field, form, today, message } from '../dom.js';
import { openBatches, addDeaths } from '../data.js';
import { backHome } from './nav.js';

export async function deathsView() {
  const batches = await openBatches();
  if (!batches.length) {
    return mount(backHome(), h('h1', {}, 'Record deaths'), message('No broiler batch is open yet.', 'err'));
  }
  const el = form([
    field('Batch', 'batch_id', { type: 'select', options: batches.map((b) => ({ value: b.id, label: b.name })) }),
    field('Date', 'recorded_on', { type: 'date', value: today(), required: true }),
    field('Number of birds', 'count', { type: 'number', min: '1', step: '1', inputmode: 'numeric', required: true }),
    field('Note (optional)', 'note', { type: 'textarea', placeholder: 'Cause, if known' }),
  ], {
    submitLabel: 'Save',
    successText: 'Deaths recorded.',
    onSubmit: (v) => addDeaths({
      batch_id: Number(v.batch_id), recorded_on: v.recorded_on, count: Number(v.count), note: v.note || null,
    }),
  });
  el.addEventListener('saved', () => { el.elements.recorded_on.value = today(); });
  mount(backHome(), h('h1', {}, 'Record deaths'), el);
}
