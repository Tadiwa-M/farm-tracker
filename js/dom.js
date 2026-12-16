// Tiny DOM helper: h('p', { class: 'hint' }, 'text', child). Text is always set
// as text, never parsed as HTML, so what people type can't inject markup.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  return el;
}

export function mount(...nodes) {
  document.getElementById('app').replaceChildren(...nodes);
}

export const money = (n) => {
  const v = Number(n ?? 0);
  return (v < 0 ? '-$' : '$') + Math.abs(v).toFixed(2);
};

export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
export const thisMonth = () => today().slice(0, 7) + '-01';

export function message(text, kind = 'ok') {
  return h('div', { class: `msg ${kind}`, role: kind === 'err' ? 'alert' : 'status' }, text);
}

// Labelled form field. type 'select' takes options [{ value, label }].
export function field(label, name, { type = 'text', options = [], ...attrs } = {}) {
  const id = `f-${name}`;
  const input = type === 'select'
    ? h('select', { id, name, ...attrs }, options.map((o) => h('option', { value: o.value }, o.label)))
    : type === 'textarea'
      ? h('textarea', { id, name, rows: 2, ...attrs })
      : h('input', { id, name, type, ...attrs });
  return h('div', {}, h('label', { for: id }, label), input);
}

// Wraps a form so submit shows "Saving…", reports errors, and resets on success.
export function form(fields, { submitLabel, onSubmit, successText }) {
  const status = h('div');
  const button = h('button', { class: 'primary', type: 'submit' }, submitLabel);
  const el = h('form', { class: 'card' }, fields, button, status);
  el.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    button.textContent = 'Saving…';
    try {
      await onSubmit(Object.fromEntries(new FormData(el)), el);
      status.replaceChildren(message(successText));
      el.reset();
      el.dispatchEvent(new Event('saved'));
    } catch (err) {
      status.replaceChildren(message(err.message, 'err'));
    } finally {
      button.disabled = false;
      button.textContent = submitLabel;
    }
  });
  return el;
}

export function table(headers, rows) {
  return h('table', {},
    h('thead', {}, h('tr', {}, headers.map(([label, num]) => h('th', { class: num ? 'num' : null }, label)))),
    h('tbody', {}, rows.map((cells) => h('tr', {}, cells.map((cell, i) => {
      const num = headers[i][1];
      const neg = num && typeof cell === 'string' && cell.startsWith('-');
      return h('td', { class: [num && 'num', neg && 'neg'].filter(Boolean).join(' ') || null }, cell);
    })))));
}

export const blankOption = (label) => ({ value: '', label });

// Line icons (24px grid, stroke style). Each is one SVG path.
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  sale: 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  cost: 'M5 2v20l2.3-1.5L9.7 22 12 20.5 14.3 22l2.4-1.5L19 22V2l-2.3 1.5L14.3 2 12 3.5 9.7 2 7.3 3.5zM15 8H9M15 12H9M13 16H9',
  deaths: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  egg: 'M12 22c4.4 0 8-3.6 8-8 0-5-3.6-12-8-12S4 9 4 14c0 4.4 3.6 8 8 8z',
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  chevron: 'm9 18 6-6-6-6',
  back: 'm15 18-6-6 6-6',
  leaf: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.4 5.1-6',
  plus: 'M12 5v14M5 12h14',
};

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) {
    svg.setAttribute(k, v);
  }
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}
