import { h, mount, money, table, thisMonth } from '../dom.js';
import { productMonth, monthSummary } from '../data.js';
import { ownerNav } from './nav.js';

export async function dashboardView() {
  const picker = h('input', { type: 'month', value: thisMonth().slice(0, 7), 'aria-label': 'Month' });
  const body = h('div');

  const load = async () => {
    const month = `${picker.value}-01`;
    const [rows, sum] = await Promise.all([productMonth(month), monthSummary(month)]);
    if (!sum) return body.replaceChildren(h('p', { class: 'hint' }, 'Nothing recorded for this month yet.'));
    const net = Number(sum.net_profit);
    body.replaceChildren(
      h('div', { class: `stat${net < 0 ? ' neg' : ''}` },
        h('div', { class: 'label' }, 'Net profit this month'), h('div', { class: 'value' }, money(net))),
      h('div', { class: 'card' },
        table([['This month'], ['USD', true]], [
          ['Sales', money(sum.revenue)],
          ['Costs tied to a product', money(-sum.direct_costs)],
          ['Shared farm costs', money(-sum.shared_costs)],
          ['Wages paid', money(-sum.wages)],
          [h('strong', {}, 'Net profit'), money(sum.net_profit)],
        ])),
      h('h2', {}, 'By product'),
      h('div', { class: 'card' },
        table([['Product'], ['Sold', true], ['Sales', true], ['Costs', true], ['Profit', true]],
          rows.map((r) => [r.product, `${Number(r.units_sold)} ${r.unit}`, money(r.revenue), money(r.direct_costs), money(r.gross_profit)]))),
      h('p', { class: 'hint' },
        'Broiler costs land in the month they were paid, often before the birds sell. ',
        'For a fair picture of broilers, look at profit per batch.'),
    );
  };
  picker.addEventListener('change', load);
  mount(ownerNav(), h('h1', {}, 'Profit'), h('div', { class: 'card' }, picker), body);
  await load();
}
