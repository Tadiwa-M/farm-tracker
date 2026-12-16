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
