// Every database call the screens make, in one place.
import { db, run } from './supabase.js';

// Reference lists
export const products = () =>
  run(db.from('products').select('id, name, unit, default_price, is_livestock').eq('active', true).order('id'));
export const openBatches = () =>
  run(db.from('batches').select('id, name, placed_on').is('closed_on', null).order('placed_on', { ascending: false }));
export const workers = () => run(db.from('workers').select('*').eq('active', true).order('name'));

// Entries
export const addSale = (row) => run(db.from('sales').insert(row));
export const addCost = (row) => run(db.from('costs').insert(row));
export const addDeaths = (row) => run(db.from('deaths').insert(row));
export const addPay = (row) => run(db.from('pay_entries').insert(row));
export const addBatch = (row) => run(db.from('batches').insert(row));
export const addWorker = (row) => run(db.from('workers').insert(row));
export const closeBatch = (id, date) => run(db.from('batches').update({ closed_on: date }).eq('id', id));

export const recent = (table, dateColumn, limit = 30) =>
  run(db.from(table).select('*').order(dateColumn, { ascending: false }).order('id', { ascending: false }).limit(limit));
export const remove = (table, id) => run(db.from(table).delete().eq('id', id));

// Every row of a table, fetched 1,000 at a time (Supabase's default page size).
export async function allRows(table, dateColumn) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const page = await run(db.from(table).select('*').order(dateColumn).order('id').range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

// Reports (owner only; the database returns nothing to workers)
export const productMonth = (month) => run(db.from('v_product_month').select('*').eq('month', month).order('product'));
export const monthSummary = (month) => run(db.from('v_month_summary').select('*').eq('month', month).maybeSingle());
export const batchSummary = () => run(db.from('v_batch_summary').select('*').order('placed_on', { ascending: false }));
export const payDue = () => run(db.from('v_pay_due').select('*').order('name'));
