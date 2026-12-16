import { h, mount, field, form, money, table, thisMonth, today } from '../dom.js';
import { payDue, workers, addPay, addWorker } from '../data.js';
import { ownerNav } from './nav.js';

export async function payView() {
  const [due, people] = await Promise.all([payDue(), workers()]);

  const payForm = form([
    field('Worker', 'worker_id', { type: 'select', options: people.map((w) => ({ value: w.id, label: w.name })) }),
    field('For month', 'month', { type: 'month', value: thisMonth().slice(0, 7), required: true }),
    field('Type', 'kind', { type: 'select', options: [{ value: 'salary', label: 'Salary' }, { value: 'advance', label: 'Advance' }] }),
    field('Amount paid (USD)', 'amount', { type: 'number', min: '0.01', step: '0.01', inputmode: 'decimal', required: true }),
    field('Date paid', 'paid_on', { type: 'date', value: today(), required: true }),
    field('Note (optional)', 'note'),
  ], {
    submitLabel: 'Record payment',
    successText: 'Payment recorded.',
    onSubmit: async (v) => {
      await addPay({ worker_id: Number(v.worker_id), pay_month: `${v.month}-01`, kind: v.kind,
        amount: Number(v.amount), paid_on: v.paid_on, note: v.note || null });
      setTimeout(payView, 1200);
    },
  });

  const workerForm = form([
    field('Name', 'name', { required: true }),
    field('Monthly pay (USD)', 'monthly_pay', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', required: true }),
  ], {
    submitLabel: 'Add worker',
    successText: 'Worker added.',
    onSubmit: async (v) => {
      await addWorker({ name: v.name.trim(), monthly_pay: Number(v.monthly_pay) });
      setTimeout(payView, 1200);
    },
  });

  mount(ownerNav(), h('h1', {}, 'Workers & pay'),
    h('div', { class: 'card' },
      h('strong', {}, 'Still owed this month'),
      table([['Worker'], ['Monthly', true], ['Paid', true], ['Owed', true]],
        due.map((w) => [w.name, money(w.monthly_pay), money(w.paid_this_month), money(w.due)]))),
    people.length ? [h('h2', {}, 'Record a payment'), payForm] : null,
    h('h2', {}, 'Add a worker'), workerForm);
}
