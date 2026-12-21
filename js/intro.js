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

export const TRANSFORMS = {
  blank:  { label: 'Remove blank rows', m: 'Table.SelectRows(Source, each not all blank)' },
  city:   { label: 'Clean up City: trim spaces, capitalise each word', m: 'Text.Trim, Text.Proper' },
  amount: { label: 'Change Amount to a number (drop ₹ and commas)', m: 'Table.TransformColumnTypes(...)' },
  noday:  { label: 'Remove the Day column', m: 'Table.RemoveColumns(..., {"Day"})' }
};

const proper = s => s.trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
// Apply the chosen transform steps. Returns { cols, rows }.
export function shapeSales(steps = []) {
  let cols = SALES_COLS.slice(), rows = SALES_RAW.map(r => r.slice());
  if (steps.includes('blank')) rows = rows.filter(r => !r.every(v => v === ''));
  if (steps.includes('city')) rows = rows.map(r => (r[1] ? [r[0], proper(r[1]), r[2], r[3]] : r));
  if (steps.includes('amount')) rows = rows.map(r => [r[0], r[1], r[2], r[3] === '' ? null : +String(r[3]).replace(/[₹,]/g, '')]);
  if (steps.includes('noday')) { cols = cols.slice(1); rows = rows.map(r => r.slice(1)); }
  return { cols, rows };
}
export function shapeChecks(t) {
  const ci = t.cols.indexOf('City'), ai = t.cols.indexOf('Amount');
  return [
    ['No blank rows', !t.rows.some(r => r.every(v => v === '' || v == null))],
    ['City has exactly 3 values: Chennai, Pune, Jaipur', new Set(t.rows.map(r => r[ci])).size === 3 && t.rows.every(r => CITIES.includes(r[ci]))],
    ['Amount is a number, so Power BI can add it up', t.rows.every(r => typeof r[ai] === 'number')],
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
