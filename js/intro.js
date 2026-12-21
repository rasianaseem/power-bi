// Data and logic for the Intro mission's Power BI workflow playground.
// Same bakery numbers as the rest of the workshop, split into a Sales table and a Products table.
import { BAKERY, CITIES } from './sessions.js';

export const PRODUCTS = [
  { ProductID: 'P1', Product: 'Bread', Price: 40 },
  { ProductID: 'P2', Product: 'Cakes', Price: 95 },
  { ProductID: 'P3', Product: 'Drinks', Price: 30 }
];
const PID = Object.fromEntries(PRODUCTS.map(p => [p.Product, p.ProductID]));

// The raw Sales.xlsx: city names typed by hand, money stored as text, two blank rows.
const messCity = (c, i) => i % 3 === 1 ? c.toLowerCase() + ' ' : i % 3 === 2 ? c.toUpperCase() : c;
export const SALES_RAW = [];
BAKERY.forEach((r, i) => {
  SALES_RAW.push([r.Day, messCity(r.City, i), PID[r.Category], '₹' + r.Amount.toLocaleString('en-IN')]);
  if (i === 6 || i === 17) SALES_RAW.push(['', '', '', '']);
});
export const SALES_COLS = ['Day', 'City', 'ProductID', 'Amount'];

export const SOURCES = [
  { id: 'sales', name: 'Sales.xlsx', about: 'Every sale by day, city and product', need: true },
  { id: 'products', name: 'Products.csv', about: 'Product names and prices', need: true },
  { id: 'rota', name: 'Staff_rota.pdf', about: 'Who works which shift', need: false },
  { id: 'photos', name: 'Instagram photos', about: 'Pictures of the cakes', need: false }
];

// Power Query operations, grouped like the ribbon. Each click adds one Applied Step, in order.
export const TRANSFORMS = {
  blank:  { group: 'Home', col: 'Table', label: 'Remove Rows › Remove Blank Rows', m: 'Table.SelectRows(#"Prev", each not List.IsEmpty(List.RemoveMatchingItems(Record.FieldValues(_), {"", null})))' },
  noday:  { group: 'Home', col: 'Day', label: 'Remove Columns', m: 'Table.RemoveColumns(#"Prev", {"Day"})' },
  trim:   { group: 'Transform', col: 'City', label: 'Format › Trim', m: 'Table.TransformColumns(#"Prev", {{"City", Text.Trim}})' },
  cap:    { group: 'Transform', col: 'City', label: 'Format › Capitalize Each Word', m: 'Table.TransformColumns(#"Prev", {{"City", Text.Proper}})' },
  rupee:  { group: 'Transform', col: 'Amount', label: 'Replace Values: "₹" with nothing', m: 'Table.ReplaceValue(#"Prev", "₹", "", Replacer.ReplaceText, {"Amount"})' },
  comma:  { group: 'Transform', col: 'Amount', label: 'Replace Values: "," with nothing', m: 'Table.ReplaceValue(#"Prev", ",", "", Replacer.ReplaceText, {"Amount"})' },
  type:   { group: 'Transform', col: 'Amount', label: 'Data Type › Whole Number', m: 'Table.TransformColumnTypes(#"Prev", {{"Amount", Int64.Type}})' }
};
export const ERRV = { err: true };
// Older saved progress used three combined steps.
const OLD = { city: ['trim', 'cap'], amount: ['rupee', 'comma', 'type'] };

// Apply the chosen steps in the order they were added. Returns { cols, rows }.
export function shapeSales(steps = []) {
  let cols = SALES_COLS.slice(), rows = SALES_RAW.map(r => r.slice());
  const list = steps.flatMap(k => OLD[k] || [k]);
  for (const k of list) {
    const ci = n => cols.indexOf(n), map = (n, f) => { const i = ci(n); if (i < 0) return; rows = rows.map(r => { r = r.slice(); r[i] = f(r[i]); return r; }); };
    const txt = f => v => typeof v === 'string' ? f(v) : v;
    if (k === 'blank') rows = rows.filter(r => !r.every(v => v === '' || v == null));
    if (k === 'noday' && ci('Day') >= 0) { const i = ci('Day'); cols = cols.filter((c, j) => j !== i); rows = rows.map(r => r.filter((v, j) => j !== i)); }
    if (k === 'trim') map('City', txt(v => v.trim()));
    if (k === 'cap') map('City', txt(v => v.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())));
    if (k === 'rupee') map('Amount', txt(v => v.replace(/₹/g, '')));
    if (k === 'comma') map('Amount', txt(v => v.replace(/,/g, '')));
    if (k === 'type') map('Amount', v => v === '' || v == null ? null : typeof v === 'number' || v === ERRV ? v : /^\s*\d+\s*$/.test(v) ? +v : ERRV);
  }
  return { cols, rows, list };
}
export function shapeChecks(t) {
  const ci = t.cols.indexOf('City'), ai = t.cols.indexOf('Amount'), R = t.rows.filter(r => !r.every(v => v === '' || v == null));
  const city = R.map(r => r[ci]), amt = R.map(r => r[ai]);
  return [
    ['No blank rows', R.length === t.rows.length],
    ['City has no extra spaces', city.every(v => typeof v === 'string' && v === v.trim())],
    ['City is spelled one way: Chennai, Pune, Jaipur', city.every(v => CITIES.includes(v))],
    ['Amount has no ₹ signs or commas', amt.every(v => v !== ERRV && (typeof v !== 'string' || !/[₹,]/.test(v)))],
    ['Amount is a whole number, with no errors', amt.every(v => typeof v === 'number')],
    ['Every column you might need is kept', t.cols.length === 4]
  ];
}

// A tiny report engine: one visual over the cleaned Sales table and Products.
// vis: { type: 'bar'|'table'|'card', axis: 'City'|'Day'|'Product'|'', val: 'sum'|'count', filt: ''|'Bread'|'Cakes'|'Drinks' }
export function runVisual(t, rel, vis) {
  const ix = n => t.cols.indexOf(n), pOf = id => (PRODUCTS.find(p => p.ProductID === id) || {}).Product;
  let rows = t.rows.map(r => ({ Day: r[ix('Day')], City: r[ix('City')], Product: pOf(r[ix('ProductID')]), Amount: r[ix('Amount')] }));
  // Without a relationship, a filter or axis from Products can't reach Sales.
  if (vis.filt && rel) rows = rows.filter(r => r.Product === vis.filt);
  const agg = rs => vis.val === 'count' ? rs.length : rs.reduce((a, r) => a + (typeof r.Amount === 'number' ? r.Amount : 0), 0);
  if (vis.type === 'card' || !vis.axis) return { total: agg(rows), keys: [], vals: [] };
  let keys;
  if (vis.axis === 'Product') keys = PRODUCTS.map(p => p.Product);
  else keys = [...new Set(rows.map(r => r[vis.axis]))];
  const vals = keys.map(k => vis.axis === 'Product' && !rel ? agg(rows) : agg(rows.filter(r => r[vis.axis] === k)));
  return { total: agg(rows), keys, vals };
}
export const CAKE_TARGET = { Chennai: 3720, Pune: 2970, Jaipur: 2360 };
