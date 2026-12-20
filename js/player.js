// Renders one session (mission) for a learner, step by step.
import { createEngine, fmt } from './engine.js';
import { BAKERY, MEASURES, CITIES, DAYS, CAKES, PQ_RAW, PQ_WED, PQ_STEPS } from './sessions.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eng = createEngine(BAKERY, MEASURES);

export const blankProgress = () => ({ step: 0, done: {}, votes: {}, checks: {}, pq: {}, fix: {}, chart: {}, titles: {}, whatif: 0, note: null, wrong: [], at: 0 });

/* ================= Power Query simulator ================= */
const ERR = { err: true };
const isBlank = v => v === '' || v == null;
export function applyPQ(list) {
  let t = { headers: PQ_RAW.headers.slice(), rows: PQ_RAW.rows.map(r => r.slice()) };
  const problems = [];
  const col = name => { const i = t.headers.indexOf(name); if (i < 0) throw Error(`Column "${name}" wasn't found. The columns are still called ${t.headers.slice(0, 2).join(', ')}…`); return i; };
  const proper = s => String(s).trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  list.forEach((k, si) => {
    try {
      const T = t.rows;
      switch (k) {
        case 'top': t.rows = T.slice(1); break;
        case 'hdr': t.headers = T[0].map(v => String(v ?? '')); t.rows = T.slice(1); break;
        case 'blank': t.rows = T.filter(r => !r.every(isBlank)); break;
        case 'trim': { const a = col('City'), b = col('Category'); t.rows = T.map(r => { r = r.slice(); [a, b].forEach(i => { if (typeof r[i] === 'string' && r[i] !== '') r[i] = proper(r[i]); }); return r; }); break; }
        case 'typo': { const a = col('City'); t.rows = T.map(r => { r = r.slice(); if (typeof r[a] === 'string' && r[a].trim().toLowerCase() === 'chenai') r[a] = 'Chennai'; return r; }); break; }
        case 'cur': { const a = col('Amount'); t.rows = T.map(r => { r = r.slice(); if (typeof r[a] === 'string') r[a] = r[a].replace(/[₹,]/g, ''); return r; }); break; }
        case 'type': { const a = col('Amount'), b = col('Qty'); t.rows = T.map(r => { r = r.slice(); [a, b].forEach(i => { const v = r[i]; if (v === ERR || typeof v === 'number' || isBlank(v)) { if (isBlank(v)) r[i] = null; return; } r[i] = /^\s*\d+\s*$/.test(v) ? +v : ERR; }); return r; }); break; }
        case 'dup': { const seen = new Set(); t.rows = T.filter(r => { const key = JSON.stringify(r.map(v => v === ERR ? '#ERR' : v)); if (seen.has(key)) return false; seen.add(key); return true; }); break; }
        case 'append': {
          const want = ['Day', 'City', 'Category', 'Amount', 'Qty'];
          if (want.some((h, i) => t.headers[i] !== h)) problems.push({ si, msg: 'Wednesday\'s file has the columns Day, City, Category, Amount, Qty. Yours don\'t match yet, so the rows land in the wrong places.' });
          t.rows = T.concat(PQ_WED.map(r => r.slice()));
          break;
        }
      }
    } catch (e) { problems.push({ si, msg: e.message, stop: true }); }
  });
  return { t, problems };
}
export function pqChecks(t) {
  const H = t.headers, R = t.rows, i = n => H.indexOf(n);
  const hdrOk = ['Day', 'City', 'Category', 'Amount', 'Qty'].every((h, k) => H[k] === h);
  const keys = R.map(r => JSON.stringify(r));
  return [
    ['Column names are Day, City, Category, Amount, Qty', hdrOk],
    ['No blank rows', !R.some(r => r.every(isBlank))],
    ['City is only Chennai, Pune or Jaipur', hdrOk && R.every(r => CITIES.includes(r[i('City')]))],
    ['Category is only Bread, Cakes or Drinks', hdrOk && R.every(r => ['Bread', 'Cakes', 'Drinks'].includes(r[i('Category')]))],
    ['Amount and Qty are numbers, with no errors', hdrOk && R.every(r => typeof r[i('Amount')] === 'number' && typeof r[i('Qty')] === 'number')],
    ['No duplicate rows', new Set(keys).size === keys.length],
    ['All three days are in: 27 rows', R.length === 27 && hdrOk && DAYS.every(d => R.some(r => r[0] === d))]
  ];
}
const cell = v => v === ERR ? '<td class="errc">Error</td>' : v == null || v === '' ? '<td class="nullc">null</td>' : `<td>${esc(typeof v === 'string' ? v.replace(/ /g, '·') : v)}</td>`;
function tableHTML(t, max = 14) {
  return `<div class="scroll"><table class="pq"><thead><tr><th>#</th>${t.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.slice(0, max).map((r, k) => `<tr><td class="small">${k + 1}</td>${r.map(cell).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="small">${t.rows.length} rows${t.rows.length > max ? `, first ${max} shown` : ''}. Spaces show as · so you can spot them.</p>`;
}

/* ================= Small charts for the Day 3 chooser ================= */
function drawChart(kind) {
  const tot = Object.fromEntries(CITIES.map(c => [c, CAKES[c].reduce((a, b) => a + b, 0)]));
  if (kind === 'bars') { const mx = Math.max(...Object.values(tot)); return `<div class="hbars">${CITIES.map(c => `<div><span>${c}</span><i style="width:${tot[c] / mx * 100}%"></i><b>₹${fmt(tot[c])}</b></div>`).join('')}</div>`; }
  if (kind === 'matrix') return `<div class="scroll"><table><thead><tr><th>City</th>${DAYS.map(d => `<th>${d}</th>`).join('')}<th>Total</th></tr></thead><tbody>${CITIES.map(c => `<tr><td>${c}</td>${CAKES[c].map(v => `<td>${fmt(v)}</td>`).join('')}<td><b>${fmt(tot[c])}</b></td></tr>`).join('')}</tbody></table></div>`;
  if (kind === 'share') {
    const cats = ['Bread', 'Cakes', 'Drinks'], v = cats.map(k => BAKERY.filter(r => r.City === 'Chennai' && r.Category === k).reduce((a, r) => a + r.Amount, 0)), s = v.reduce((a, b) => a + b, 0);
    return `<div class="stack100">${cats.map((k, j) => `<i class="c${j}" style="width:${v[j] / s * 100}%">${k} ${(v[j] / s * 100).toFixed(0)}%</i>`).join('')}</div><p class="small">Chennai, share of sales by category</p>`;
  }
  if (kind === 'trend') {
    const W = 420, H = 190, P = 34, mn = 500, mx = 1300, x = i => P + i * (W - 2 * P) / 2, y = v => H - P - (v - mn) / (mx - mn) * (H - 2 * P);
    return `<svg viewBox="0 0 ${W} ${H}" class="trend" role="img" aria-label="Cake sales by day for each city">${DAYS.map((d, i) => `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${d}</text>`).join('')}
      ${CITIES.map((c, k) => `<polyline class="l${k}" points="${CAKES[c].map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/><text class="t${k}" x="${x(2) + 6}" y="${y(CAKES[c][2]) + 4}">${c}</text>`).join('')}</svg>`;
  }
  return '';
}

/* ================= The player ================= */
export function mountPlayer(host, session, o) {
  // o: { progress, save(p), vote(pollId, choice), otherVote(pollId) -> Promise, onStep(i) }
  const P = Object.assign(blankProgress(), o.progress || {});
  const steps = session.steps;
  let cur = Math.min(P.step || 0, steps.length - 1);
  const save = () => { P.at = Date.now(); o.save(JSON.parse(JSON.stringify(P))); };
  const done = i => !!P.done[i];
  const markDone = i => { if (!P.done[i]) { P.done[i] = 1; save(); paintRail(); } };
  const logWrong = (k, v, c) => { P.wrong.push({ k, v: String(v).slice(0, 80), c: c || 0, t: Date.now() }); if (P.wrong.length > 80) P.wrong.shift(); };

  host.innerHTML = `<div class="layout"><aside><button class="btn ghost back" id="pl-home">← Home</button><div class="rail" id="pl-rail"></div><div class="gauge" id="pl-gauge"></div></aside><div id="pl-step"></div></div>`;
  host.querySelector('#pl-home').addEventListener('click', () => { location.hash = '#home'; });
  const $ = s => host.querySelector(s), $$ = s => [...host.querySelectorAll(s)];

  function paintRail() {
    $('#pl-rail').innerHTML = steps.map((s, i) => `<button data-i="${i}" class="${i === cur ? 'on' : ''} ${done(i) ? 'done' : ''}" aria-current="${i === cur ? 'step' : 'false'}"><i>${done(i) ? '✓' : i + 1}</i>${esc(s.t)}</button>`).join('');
    $$('#pl-rail button').forEach(b => b.addEventListener('click', () => goto(+b.dataset.i)));
    const n = steps.filter((s, i) => done(i)).length;
    $('#pl-gauge').innerHTML = `${n} of ${steps.length} steps done<div><span style="width:${n / steps.length * 100}%"></span></div>`;
  }
  function goto(i) { cur = Math.max(0, Math.min(steps.length - 1, i)); P.step = cur; save(); paintRail(); render(); window.scrollTo(0, 0); o.onStep && o.onStep(cur); }

  /* ----- shared pieces ----- */
  const pollBox = (p, title = 'Predict') => {
    const v = P.votes[p.id], has = p.ans != null;
    return `<div class="box" id="poll-${p.id}"><h3>${title}</h3><p>${esc(p.q)}</p><div class="opts">${p.opts.map((x, j) => {
      let c = v === j ? 'sel' : ''; if (has && v != null) c = j === p.ans ? 'right' : v === j ? 'wrong' : '';
      return `<button data-j="${j}" class="${c}">${esc(x)}</button>`; }).join('')}</div>
      <p class="fb ${has && v != null ? (v === p.ans ? 'ok' : 'no') : 'ok'}">${v == null ? '' : has ? (v === p.ans ? 'Right. ' : 'Not quite. ') + esc(p.why || '') : 'Saved.'}</p></div>`;
  };
  const bindPoll = (p, after) => $$(`#poll-${p.id} button`).forEach(b => b.addEventListener('click', () => {
    const j = +b.dataset.j; P.votes[p.id] = j; if (p.ans != null && j !== p.ans) logWrong('poll:' + p.id, p.opts[j]);
    save(); o.vote(p.id, j); const box = $('#poll-' + p.id); box.outerHTML = pollBox(p, box.querySelector('h3').textContent); bindPoll(p, after); after && after(j);
  }));
  const confHTML = (id, sel) => `<div class="conf" id="${id}"><span>How sure are you?</span>${['Guessing', 'Fairly sure', 'Certain'].map((c, j) => `<button data-c="${j + 1}" class="${sel === j + 1 ? 'sel' : ''}">${c}</button>`).join('')}</div>`;
  const bindConf = (id, set) => $$(`#${id} button`).forEach(b => b.addEventListener('click', () => { set(+b.dataset.c); $$(`#${id} button`).forEach(x => x.classList.toggle('sel', x === b)); }));

  const checkHTML = (s, i) => {
    const c = P.checks[i] || {};
    return `<div class="box em"><h3>Prove it in Power BI Desktop</h3><p>${esc(s.check.q)}</p>
      <div class="row"><input class="num" id="ck-val" inputmode="decimal" aria-label="Your answer" value="${c.ok ? esc(c.val) : ''}"><span>${s.check.unit === '%' ? '%' : ''}</span></div>
      ${confHTML('ck-conf', c.conf)}
      <div class="row" style="margin-top:10px"><button class="btn" id="ck-go">Check</button><span class="small">${c.tries ? 'Attempts: ' + c.tries : ''}</span></div>
      <p class="fb ${c.ok ? 'ok' : ''}" id="ck-fb" role="status">${c.ok ? 'Correct.' : ''}</p></div>`;
  };
  const bindCheck = (s, i, onOk) => {
    const c = P.checks[i] ||= { tries: 0 }; let conf = c.conf || 0;
    bindConf('ck-conf', v => conf = v);
    $('#ck-go').addEventListener('click', () => {
      const raw = $('#ck-val').value.replace(/[,₹%\s]/g, ''), v = parseFloat(raw), fb = $('#ck-fb');
      if (!conf) { fb.className = 'fb no'; fb.textContent = 'Pick how sure you are first.'; return; }
      if (Number.isNaN(v)) { fb.className = 'fb no'; fb.textContent = 'Type a number from your Power BI report.'; return; }
      c.tries++; c.conf = conf; c.val = raw;
      if (Math.abs(v - s.check.ans) <= s.check.tol) { c.ok = 1; fb.className = 'fb ok'; fb.textContent = 'Correct.'; onOk ? onOk() : markDone(i); }
      else { c.ok = 0; logWrong('check:' + session.id + ':' + i, raw, conf); fb.className = 'fb no'; fb.textContent = (conf === 3 ? 'Not quite, even though you were certain. Worth a second look. ' : 'Not quite. ') + s.check.hint; }
      save();
    });
  };
  const playHTML = (id, start, extra = '') => `<div class="play"><h3>DAX playground</h3><span class="small">Runs on the bakery data. You can use ${Object.keys(MEASURES).map(m => '[' + m + ']').join(', ')}. Ctrl+Enter runs.</span>
    <textarea class="dax" id="${id}-code" spellcheck="false" aria-label="DAX measure">${esc(start)}</textarea>
    <div class="row"><button class="btn em" id="${id}-run">Run</button><label class="small" for="${id}-by">Rows</label><select id="${id}-by"><option>City</option><option>Category</option><option>Day</option></select>${extra}</div>
    <div class="err" id="${id}-err" role="status"></div><div class="scroll" id="${id}-out"></div></div>`;
  const bindPlay = (id, onRun) => {
    const code = $(`#${id}-code`), by = $(`#${id}-by`), out = $(`#${id}-out`), err = $(`#${id}-err`);
    const run = () => {
      err.textContent = '';
      try {
        const r = eng.run(code.value, by.value);
        out.innerHTML = `<table><thead><tr><th>${esc(by.value)}</th><th>Total Sales</th><th>${esc(r.name)}</th></tr></thead><tbody>` +
          r.keys.map((k, j) => `<tr><td>${esc(k)}</td><td>${fmt(eng.measure('Total Sales', { [by.value]: k }))}</td><td><b>${fmt(r.vals[j], r.pct)}</b></td></tr>`).join('') +
          `<tr class="tot"><td>Total</td><td>${fmt(eng.measure('Total Sales'))}</td><td>${fmt(r.tot, r.pct)}</td></tr></tbody></table>`;
        onRun && onRun(r, by.value);
      } catch (e) { err.textContent = e.message; out.innerHTML = ''; }
    };
    $(`#${id}-run`).addEventListener('click', run); by.addEventListener('change', run);
    code.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    run(); return { code, run };
  };

  /* ----- step renderers ----- */
  const R = {
    brief(s, i) {
      const prev = s.preview === 'raw' ? tableHTML(PQ_RAW, 10) :
        `<div class="scroll"><table class="stack"><thead><tr><th>Day</th><th>City</th><th>Category</th><th>Amount (₹)</th><th>Qty</th></tr></thead><tbody>${BAKERY.filter(r => r.Day === 'Mon').map(r => `<tr><td>${r.Day}</td><td>${r.City}</td><td>${r.Category}</td><td>${r.Amount}</td><td>${r.Qty}</td></tr>`).join('')}</tbody></table></div><p class="small">Monday rows shown. 27 rows in all, Monday to Wednesday.</p>`;
      return { html: `<div class="brief"><h3>Message from ${esc(s.from)}</h3><p>"${esc(s.message)}"</p></div>
        <div class="two"><div><h2>The data</h2>${prev}<p class="small">Download the same files from the platform to use in Power BI Desktop. Sample data made up for this workshop.</p></div>
        <div>${pollBox(s.poll, 'Your gut call')}<div class="box"><h3>How this session works</h3><ol><li>Learn one idea and try it right here.</li><li>Prove it: build it in Power BI Desktop and enter a number from your report.</li><li>Fix something that's broken.</li><li>Make a decision and back it up.</li></ol></div></div></div>`,
        bind() { bindPoll(s.poll, () => markDone(i)); } };
    },
    profile(s, i) {
      const T = PQ_RAW, n = T.rows.length;
      const stats = T.headers.map((h, k) => { const vals = T.rows.map(r => r[k]); return { h, empty: vals.filter(isBlank).length, distinct: new Set(vals).size }; });
      return { html: `<div class="two"><div><h2>Column quality</h2><div class="scroll"><table><thead><tr><th>Column</th><th>Empty</th><th>Distinct values</th></tr></thead><tbody>${stats.map(x => `<tr><td>${x.h}</td><td>${Math.round(x.empty / n * 100)}%</td><td>${x.distinct}</td></tr>`).join('')}</tbody></table></div>
        <p>Things to look for: a title row on top, headers that are still data, blank rows, extra spaces, mixed capitals, a typo in a city, money stored as text, and repeated rows.</p>
        ${pollBox(s.poll)}${checkHTML(s, i)}</div><div><h2>Raw export</h2>${tableHTML(T, 24)}</div></div>`,
        bind() { bindPoll(s.poll); bindCheck(s, i); } };
    },
    pq(s, i) {
      const list = P.pq[i] ||= (s.preset ? s.preset.slice() : []);
      return { html: `<div class="two"><div>
          ${s.fix ? '' : `<h2>Available steps</h2><div class="pqadd">${Object.entries(PQ_STEPS).map(([k, v]) => `<button data-k="${k}" ${list.includes(k) ? 'disabled' : ''}>+ ${esc(v.label)}</button>`).join('')}</div>`}
          <h2>Applied steps</h2><ol class="applied" id="pq-list"></ol>
          <div class="row"><button class="btn ghost" id="pq-reset">Reset</button>${s.fix ? '<button class="btn ghost" id="pq-hint">Show a hint</button>' : ''}</div>
          ${s.fix ? `<p class="small" id="pq-hintT" hidden>${esc(s.hint)}</p>` : ''}
          <div class="box"><h3>Checks</h3><ul class="checks" id="pq-checks"></ul></div>
          ${s.poll ? pollBox(s.poll) : ''}${s.check ? checkHTML(s, i) : ''}
        </div><div><h2>Preview</h2><div id="pq-prob"></div><div id="pq-prev"></div></div></div>`,
        bind() {
          const paint = () => {
            const { t, problems } = applyPQ(list), ch = pqChecks(t), all = ch.every(c => c[1]);
            $('#pq-list').innerHTML = list.map((k, j) => `<li class="${problems.some(p => p.si === j) ? 'bad' : ''}"><span>${esc(PQ_STEPS[k].label)}</span><span class="mv"><button data-a="up" data-j="${j}" aria-label="Move up" ${j === 0 ? 'disabled' : ''}>↑</button><button data-a="dn" data-j="${j}" aria-label="Move down" ${j === list.length - 1 ? 'disabled' : ''}>↓</button>${s.fix ? '' : `<button data-a="x" data-j="${j}" aria-label="Remove step">×</button>`}</span></li>`).join('') || '<li class="small">No steps yet. Add one from the list.</li>';
            $('#pq-prob').innerHTML = problems.map(p => `<p class="warn">Step ${p.si + 1}: ${esc(p.msg)}</p>`).join('');
            $('#pq-prev').innerHTML = tableHTML(t, 14);
            $('#pq-checks').innerHTML = ch.map(([l, ok]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(l)}</li>`).join('');
            $$('#pq-list button').forEach(b => b.addEventListener('click', () => {
              const j = +b.dataset.j;
              if (b.dataset.a === 'x') list.splice(j, 1);
              else { const k = b.dataset.a === 'up' ? j - 1 : j + 1; [list[j], list[k]] = [list[k], list[j]]; }
              P.pq[i] = list; save(); paint(); syncAdd();
            }));
            if (all && (s.fix || !s.check || P.checks[i]?.ok)) markDone(i);
            P.pqOk = P.pqOk || {}; if (all) { P.pqOk[i] = 1; }
          };
          const syncAdd = () => $$('.pqadd button').forEach(b => b.disabled = list.includes(b.dataset.k));
          $$('.pqadd button').forEach(b => b.addEventListener('click', () => { list.push(b.dataset.k); P.pq[i] = list; save(); syncAdd(); paint(); }));
          $('#pq-reset').addEventListener('click', () => { list.splice(0, list.length, ...(s.preset || [])); P.pq[i] = list; save(); syncAdd(); paint(); });
          $('#pq-hint')?.addEventListener('click', () => { $('#pq-hintT').hidden = false; P.fix[i] = { ...(P.fix[i] || {}), hint: 1 }; save(); });
          if (s.poll) bindPoll(s.poll);
          if (s.check) bindCheck(s, i, () => { if (P.pqOk?.[i]) markDone(i); else { const fb = $('#ck-fb'); fb.textContent = 'Correct. Now get every check on this page green to finish the step.'; } });
          paint();
        } };
    },
    learn(s, i) {
      return { html: `<div class="two"><div><pre>${esc(s.code)}</pre>${pollBox(s.poll)}${checkHTML(s, i)}</div>${playHTML('pl', s.play)}</div>`,
        bind() { bindPoll(s.poll); bindCheck(s, i); bindPlay('pl'); } };
    },
    fix(s, i) {
      const f = P.fix[i] ||= {};
      return { html: `<div class="two"><div><div class="box"><h3>What it should show</h3><p>Cake growth, Monday to Wednesday, by city:</p>
        <table><thead><tr><th>City</th><th>Expected</th><th>Yours</th></tr></thead><tbody>${CITIES.map(c => `<tr><td>${c}</td><td>${fmt(s.target[c])}</td><td id="fx-${c}">…</td></tr>`).join('')}</tbody></table>
        <p class="fb" id="fxfb" role="status"></p><button class="btn ghost" id="fxHint">Show a hint</button><p id="fxHintT" class="small" ${f.hint ? '' : 'hidden'}>${esc(s.hint)}</p></div>${s.poll ? pollBox(s.poll) : ''}</div>
        ${playHTML('fx', f.code || s.broken, '<button class="btn ghost" id="fx-reset">Reset</button>')}</div>`,
        bind() {
          let first = true;
          const test = r => {
            if (!r) return; f.code = $('#fx-code').value;
            let ok = true;
            if ($('#fx-by').value === 'City') r.keys.forEach((k, j) => { const c = $('#fx-' + k); if (c) { c.textContent = fmt(r.vals[j]); const g = r.vals[j] === s.target[k]; c.className = g ? 'okc' : 'badc'; ok = ok && g; } });
            else return;
            const fb = $('#fxfb');
            if (ok) { f.ok = 1; markDone(i); } else if (!first) f.tries = (f.tries || 0) + 1;
            fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.textContent = ok ? 'Fixed. Step complete.' : 'Not yet. Compare your numbers with the expected ones.';
            first = false; save();
          };
          const p = bindPlay('fx', test);
          $('#fx-reset').addEventListener('click', () => { p.code.value = s.broken; p.run(); });
          $('#fxHint').addEventListener('click', () => { $('#fxHintT').hidden = false; f.hint = 1; save(); });
          if (s.poll) bindPoll(s.poll);
        } };
    },
    chart(s, i) {
      return { html: `<div class="two"><div>${s.items.map((it, k) => { const v = P.chart[k];
          return `<div class="box" id="ch-${k}"><h3>Question ${k + 1}</h3><p>${esc(it.q)}</p><div class="opts">${it.opts.map((x, j) => `<button data-k="${k}" data-j="${j}" class="${v == null ? '' : j === it.ans ? 'right' : v === j ? 'wrong' : ''}">${esc(x)}</button>`).join('')}</div>
          ${v != null ? `<p class="fb ${v === it.ans ? 'ok' : 'no'}">${v === it.ans ? 'Right. ' : 'Better: ' + esc(it.opts[it.ans]) + '. '}${esc(it.why)}</p><div class="chartbox">${drawChart(it.draw)}</div>` : ''}</div>`; }).join('')}</div>
        <div>${pollBox(s.poll)}</div></div>`,
        bind() {
          $$('[data-k][data-j]').forEach(b => b.addEventListener('click', () => {
            const k = +b.dataset.k, j = +b.dataset.j; P.chart[k] = j; if (j !== s.items[k].ans) logWrong('chart:' + k, s.items[k].opts[j]);
            if (s.items.every((x, n) => P.chart[n] != null)) markDone(i); save(); render();
          }));
          bindPoll(s.poll);
        } };
    },
    titles(s, i) {
      return { html: `<div class="two"><div>${s.items.map((it, k) => { const v = P.titles[k];
          return `<div class="box"><h3>${esc(it.chart)}</h3><p class="small">Pick the better title.</p><div class="opts col">${it.opts.map((x, j) => `<button data-k="${k}" data-j="${j}" class="${v == null ? '' : j === it.ans ? 'right' : v === j ? 'wrong' : ''}">${esc(x)}</button>`).join('')}</div>${v != null ? `<p class="fb ${v === it.ans ? 'ok' : 'no'}">${v === it.ans ? 'Right: it tells Meera what to notice.' : 'The other one states the finding, so Meera gets the point at a glance.'}</p>` : ''}</div>`; }).join('')}</div>
        <div>${pollBox(s.poll)}<div class="box"><h3>Try it in Desktop</h3><p>Rename every visual on your Day 2 page with an action title. Keep each under ten words and include a number.</p></div></div></div>`,
        bind() {
          $$('[data-k][data-j]').forEach(b => b.addEventListener('click', () => {
            const k = +b.dataset.k, j = +b.dataset.j; P.titles[k] = j; if (j !== s.items[k].ans) logWrong('title:' + k, s.items[k].opts[j]);
            if (s.items.every((x, n) => P.titles[n] != null)) markDone(i); save(); render();
          }));
          bindPoll(s.poll);
        } };
    },
    whatif(s, i) {
      const pc = P.whatif || 0;
      return { html: `<div class="two"><div><pre>${esc(s.code)}</pre>${pollBox(s.poll)}${checkHTML(s, i)}</div>
        <div class="play"><h3>Price change</h3><div class="row"><input type="range" id="wi" min="-10" max="15" step="1" value="${pc}" aria-label="Price change percent"><b id="wiv"></b></div><div id="wio"></div></div></div>`,
        bind() {
          const paint = () => {
            const p = +$('#wi').value / 100; $('#wiv').textContent = (p >= 0 ? '+' : '') + Math.round(p * 100) + '%';
            const rows = CITIES.map(c => { const base = CAKES[c].reduce((a, b) => a + b, 0); return [c, base, base * (1 + p) * (1 - 0.4 * p)]; });
            $('#wio').innerHTML = `<table><thead><tr><th>City</th><th>Cake Sales</th><th>Projected</th><th>Change</th></tr></thead><tbody>${rows.map(([c, b, n]) => `<tr><td>${c}</td><td>${fmt(b)}</td><td><b>${fmt(Math.round(n * 10) / 10)}</b></td><td>${n >= b ? '+' : ''}${fmt(Math.round(n - b))}</td></tr>`).join('')}</tbody></table><p class="small">Volume drops 0.4% for each 1% price rise, as assumed above.</p>`;
          };
          $('#wi').addEventListener('input', paint); $('#wi').addEventListener('change', () => { P.whatif = +$('#wi').value; save(); });
          paint(); bindPoll(s.poll); bindCheck(s, i);
        } };
    },
    decide(s, i) {
      const n = P.note || {};
      return { html: `<div class="two"><div><div class="box em"><h3>Your decision</h3>
        <label for="dn-c"><b>${esc(s.choiceLabel)}</b></label><div class="row"><select id="dn-c"><option value="">Choose…</option>${s.choices.map(c => `<option ${n.choice === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        <p style="margin:14px 0 4px"><b>${esc(s.evidenceLabel)}</b></p><div class="opts" id="dn-ev">${s.evidence.map(e => `<button data-e="${esc(e)}" class="${(n.ev || []).includes(e) ? 'sel' : ''}">${esc(e)}</button>`).join('')}</div>
        <label for="dn-why"><b>${esc(s.whyLabel)}</b></label><textarea class="note" id="dn-why" maxlength="800">${esc(n.why || '')}</textarea>
        <label for="dn-risk"><b>${esc(s.riskLabel)}</b></label><textarea class="note short" id="dn-risk" maxlength="400">${esc(n.risk || '')}</textarea>
        ${s.link ? `<label for="dn-link"><b>Link to your published report or screenshot (optional)</b></label><input class="num wide" id="dn-link" type="url" placeholder="https://" value="${esc(n.link || '')}">` : ''}
        ${confHTML('dn-conf', n.conf)}
        <div class="row" style="margin-top:12px"><button class="btn em" id="dn-go">${P.note ? 'Update' : 'Submit'}</button></div><p class="fb ${P.note ? 'ok' : ''}" id="dn-fb" role="status">${P.note ? 'Submitted. It may be shown, without your name, in the live session.' : ''}</p></div></div>
        <div id="dn-side"></div></div>`,
        bind() {
          const ev = (n.ev || []).slice(); let conf = n.conf || 0;
          $$('#dn-ev button').forEach(b => b.addEventListener('click', () => { const e = b.dataset.e, k = ev.indexOf(e); k < 0 ? ev.push(e) : ev.splice(k, 1); b.classList.toggle('sel'); }));
          bindConf('dn-conf', v => conf = v);
          const side = async () => {
            if (!s.compareGut) { $('#dn-side').innerHTML = ''; return; }
            const g = session.id.startsWith('day2') ? P.votes[s.compareGut] : await o.otherVote(s.compareGut);
            const facts = CITIES.map(c => ({ c, cake: eng.measure('Cake Sales', { City: c }), share: eng.measure('Cake Sales', { City: c }) / eng.measure('Total Sales', { City: c }), grow: CAKES[c][2] - CAKES[c][0] }));
            const pick = P.note?.choice;
            $('#dn-side').innerHTML = `<div class="box"><h3>Your gut call vs the data</h3><p>${g != null ? `Before seeing the data you picked <b>${esc(CITIES[g])}</b>.` : 'You skipped the gut call on Day 2.'} ${pick ? `Your decision: <b>${esc(pick)}</b>. ${g != null ? (CITIES[g] === pick ? 'The data backed up your instinct.' : 'The data changed your mind, which is what it is for.') : ''}` : ''}</p>
              <div class="vs">${facts.map(f => `<div><span class="small">${f.c}</span><b>₹${fmt(f.cake)}</b><span class="small">cake sales · ${(f.share * 100).toFixed(1)}% of city · ${f.grow >= 0 ? '+' : ''}${f.grow} growth</span></div>`).join('')}</div></div>`;
          };
          $('#dn-go').addEventListener('click', () => {
            const choice = $('#dn-c').value, why = $('#dn-why').value.trim(), risk = $('#dn-risk').value.trim(), link = $('#dn-link')?.value.trim() || '', fb = $('#dn-fb');
            const miss = [!choice && s.choiceLabel.toLowerCase(), !ev.length && 'at least one item under "' + s.evidenceLabel + '"', why.length < 40 && 'a reason of a sentence or two', !conf && 'how sure you are'].filter(Boolean);
            if (link && !/^https:\/\//.test(link)) miss.push('a link that starts with https://');
            if (miss.length) { fb.className = 'fb no'; fb.textContent = 'Add ' + miss.join(', ') + '.'; return; }
            P.note = { choice, ev: ev.slice(), why, risk, link, conf, at: Date.now() }; markDone(i); save();
            fb.className = 'fb ok'; fb.textContent = 'Submitted. It may be shown, without your name, in the live session.'; $('#dn-go').textContent = 'Update'; side();
          });
          side();
        } };
    }
  };

  function render() {
    const s = steps[cur], r = R[s.kind](s, cur);
    $('#pl-step').innerHTML = `<p class="kicker">Day ${session.day} · Step ${cur + 1} of ${steps.length}</p><h1>${esc(s.title)}</h1><p class="lead">${esc(s.lead)}</p>${r.html}
      <div class="nav"><button class="btn ghost" id="bk" ${cur === 0 ? 'disabled' : ''}>← Back</button><button class="btn em" id="nx">${cur === steps.length - 1 ? 'Back to home' : 'Next step →'}</button></div>`;
    r.bind();
    $('#bk').addEventListener('click', () => goto(cur - 1));
    $('#nx').addEventListener('click', () => cur === steps.length - 1 ? (location.hash = '#home') : goto(cur + 1));
  }
  paintRail(); render();
  return { goto, current: () => cur, progress: () => P, rerenderIfPoll(pollId) { const s = steps[cur]; if (s.poll && s.poll.id === pollId) render(); } };
}

export function progressSummary(session, p) {
  if (!p) return { n: 0, of: session.steps.length };
  return { n: Object.keys(p.done || {}).length, of: session.steps.length };
}
