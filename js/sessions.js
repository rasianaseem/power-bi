// Workshop content: one session (mission) per day.
// All data is made up for practice and is the same in every learner's copy.
import { D1 } from './content/day1.js';
import { D2 } from './content/day2.js';
import { D3 } from './content/day3.js';

/* ---------- Shared bakery data ---------- */
export const CITIES = ['Chennai', 'Pune', 'Jaipur'];
export const DAYS = ['Mon', 'Tue', 'Wed'];
const AMT = {
  Chennai: { Bread: [800, 810, 790], Cakes: [1250, 1240, 1230], Drinks: [600, 620, 610] },
  Pune:    { Bread: [700, 720, 710], Cakes: [900, 990, 1080],  Drinks: [720, 700, 730] },
  Jaipur:  { Bread: [540, 560, 550], Cakes: [620, 780, 960],   Drinks: [430, 440, 450] }
};
const PRICE = { Bread: 40, Cakes: 95, Drinks: 30 };
export const BAKERY = [];
for (const c in AMT) for (const k in AMT[c]) AMT[c][k].forEach((a, d) =>
  BAKERY.push({ Day: DAYS[d], City: c, Category: k, Amount: a, Qty: Math.round(a / PRICE[k]) }));
export const CAKES = Object.fromEntries(CITIES.map(c => [c, AMT[c].Cakes]));

export const MEASURES = {
  'Total Sales': 'SUM(Sales[Amount])',
  'Total Units': 'SUM(Sales[Qty])',
  'Orders': 'COUNTROWS(Sales)',
  'Cake Sales': 'CALCULATE([Total Sales], Sales[Category] = "Cakes")'
};

/* ---------- Day 1: the messy export for the Power Query simulator ---------- */
// Monday and Tuesday arrive in one messy export. Wednesday arrives clean in a second file.
const mess = { Chennai: ['Chennai', 'CHENNAI ', 'Chenai'], Pune: ['Pune', ' pune', 'Pune'], Jaipur: ['Jaipur', 'jaipur ', 'Jaipur'] };
const money = n => '₹' + n.toLocaleString('en-IN');
const monTue = BAKERY.filter(r => r.Day !== 'Wed');
const rawRows = [['Sweet Crumb Bakery: sales export', '', '', '', ''], ['Day', 'City', 'Category', 'Amount', 'Qty']];
monTue.forEach((r, i) => {
  rawRows.push([r.Day, mess[r.City][i % 3], i % 4 === 1 ? r.Category.toLowerCase() : r.Category, money(r.Amount), String(r.Qty)]);
  if (i === 5 || i === 12) rawRows.push(['', '', '', '', '']);
  if (i === 3 || i === 10) rawRows.push(rawRows[rawRows.length - 1].slice());
});
export const PQ_RAW = { headers: ['Column1', 'Column2', 'Column3', 'Column4', 'Column5'], rows: rawRows };
export const PQ_WED = BAKERY.filter(r => r.Day === 'Wed').map(r => [r.Day, r.City, r.Category, r.Amount, r.Qty]);

export const PQ_STEPS = {
  top:    { label: 'Remove top rows (1)', m: 'Table.Skip(Source, 1)' },
  hdr:    { label: 'Use first row as headers', m: 'Table.PromoteHeaders(...)' },
  blank:  { label: 'Remove blank rows', m: 'Table.SelectRows(..., each not all blank)' },
  trim:   { label: 'Trim and capitalise City and Category', m: 'Text.Trim, Text.Proper' },
  typo:   { label: 'Replace "Chenai" with "Chennai" in City', m: 'Table.ReplaceValue(...)' },
  cur:    { label: 'Remove ₹ and commas from Amount', m: 'Table.ReplaceValue(..., "₹", "")' },
  type:   { label: 'Change type: Amount and Qty to whole number', m: 'Table.TransformColumnTypes(...)' },
  dup:    { label: 'Remove duplicates', m: 'Table.Distinct(...)' },
  append: { label: 'Append the Wednesday file', m: 'Table.Combine({Sales, Wednesday})' }
};

/* ---------- Sessions ---------- */
const BASE = [
  {
    id: 'day0-intro', day: 1, kind: 'module', mins: 45, title: 'From data to decisions',
    summary: 'What data analytics is for, the steps every analysis follows, and a Power BI playground where you run the whole workflow once.',
    steps: [
      { kind: 'concept', t: 'Why analytics', title: 'Data is only useful when it changes a decision',
        lead: 'Every business collects data. Data analytics turns it into a decision someone can act on. It climbs four steps.',
        ladder: [
          { k: 'Data', v: 'Pune, P2, Wed, ₹1,080', note: 'A raw fact. One row in a file.' },
          { k: 'Information', v: 'Pune sold ₹2,970 of cakes this week', note: 'Facts added up and labelled.' },
          { k: 'Insight', v: 'Jaipur\'s cake sales grew 55% in three days, faster than any other city', note: 'A pattern that matters to someone.' },
          { k: 'Decision', v: 'Put the new cake oven where demand is growing', note: 'An action someone can take.' }
        ],
        points: ['Data: a raw fact', 'Information: facts added up', 'Insight: a pattern that matters', 'Decision: an action someone takes'],
        poll: { id: 'd0-insight', q: 'Which of these is an insight?', opts: ['Jaipur sold ₹960 of cakes on Wednesday', 'Jaipur\'s cake sales rose 55% in three days, faster than any city', 'The sales file has 27 rows'], ans: 1,
          why: 'The first is information and the last is a fact about the file. Only the middle one shows a pattern someone could act on.' } },
      { kind: 'sort', t: 'Four questions', title: 'Analytics answers four kinds of question',
        lead: 'Each question needs a different kind of analysis. Sort Meera\'s questions into the four kinds.',
        groups: ['What happened?', 'Why did it happen?', 'What will happen?', 'What should we do?'],
        notesTitle: 'The four kinds', notes: ['Descriptive: totals, counts, trends', 'Diagnostic: drill down to find causes', 'Predictive: forecasts from past patterns', 'Prescriptive: a recommended action'],
        items: [
          { q: 'How much did we sell last week?', ans: 0 },
          { q: 'Why didn\'t Chennai\'s total match the bank?', ans: 1 },
          { q: 'How many cakes will Jaipur sell next week?', ans: 2 },
          { q: 'Which city should get the new cake oven?', ans: 3 },
          { q: 'Which product sold the most in Pune?', ans: 0 },
          { q: 'Why did Pune\'s cake sales jump on Wednesday?', ans: 1 }
        ],
        points: ['What happened? (descriptive)', 'Why did it happen? (diagnostic)', 'What will happen? (predictive)', 'What should we do? (prescriptive)'],
        poll: { id: 'd0-stop', q: 'Where do most business reports stop?', opts: ['What happened?', 'Why did it happen?', 'What will happen?', 'What should we do?'], ans: 0,
          why: 'Most dashboards only describe the past. An analyst adds value by going on to why, and to what to do about it.' } },
      { kind: 'order', t: 'The workflow', title: 'Every analysis follows the same seven steps',
        lead: 'Whatever the tool, an analysis moves through the same stages. Put them in order, then see where each one happens in Power BI.',
        stages: [
          { k: 'Ask a clear question', pbi: 'You and the client, before Power BI opens' },
          { k: 'Get the data', pbi: 'Home › Get data' },
          { k: 'Clean and shape it', pbi: 'Power Query Editor (Transform data)' },
          { k: 'Model: connect the tables', pbi: 'Model view, relationships' },
          { k: 'Calculate: write measures', pbi: 'DAX measures' },
          { k: 'Visualise', pbi: 'Report view, visuals' },
          { k: 'Decide and share', pbi: 'Publish to the Power BI Service' }
        ],
        start: [5, 2, 0, 6, 3, 1, 4],
        okText: 'Right. This is the path you will follow in the playground next, and across the three days.',
        hint: 'You can\'t clean data you haven\'t got, and you can\'t chart a total you haven\'t calculated.',
        side: { h: 'Across the workshop', ul: ['**Day 1:** get and clean data', '**Day 2:** model and calculate', '**Day 3:** visualise, decide and share'] },
        points: ['1 Ask › 2 Get › 3 Clean › 4 Model › 5 Calculate › 6 Visualise › 7 Decide and share', 'Day 1 of this workshop: steps 2 and 3', 'Day 2: steps 4 and 5', 'Day 3: steps 6 and 7'],
        poll: { id: 'd0-time', q: 'Which stage usually takes the most time in real projects?', opts: ['Visualise', 'Clean and shape', 'Calculate'], ans: 1,
          why: 'Analysts often say most of their time goes on getting and cleaning data. That is why Day 1 is all about it.' } },
      { kind: 'flow', t: 'Playground', title: 'Run the whole workflow once in the Power BI playground',
        lead: 'Meera has a question. Go from her question to an answer, one Power BI stage at a time. Each stage unlocks the next.',
        points: ['Ask: which city sells the most cakes?', 'Get data: Sales.xlsx and Products.csv', 'Transform: blank rows, city names, Amount as text', 'Model: link ProductID', 'Report: bar chart of Amount by City, filtered to Cakes', 'Answer: Chennai, but Jaipur is growing fastest'],
        poll: { id: 'd0-rel', q: 'You filter a chart to Cakes, but the numbers don\'t change. What is the most likely cause?', opts: ['The wrong chart type', 'Products isn\'t connected to Sales in the model', 'The data wasn\'t cleaned'], ans: 1,
          why: 'A filter on one table only reaches another table through a relationship. No relationship, no filtering.' } },
      { kind: 'decide', t: 'Your question', title: 'Bring a question of your own',
        lead: 'Analytics starts with a clear question. Write one from your own work that data could answer. You can come back to it on Day 3.',
        choiceLabel: 'Area of work', choices: ['Sales', 'Marketing', 'Operations', 'Finance', 'People and HR', 'Something else'],
        evidenceLabel: 'Data you would need', evidence: ['Excel or CSV files', 'A database', 'An app or website', 'Surveys or forms', 'Not sure yet'],
        whyLabel: 'Your question, written so data can answer it', riskLabel: 'Which workflow stage do you expect to be hardest, and why?' }
    ]
  },
  {
    id: 'day1-clean', day: 1, kind: 'project', mins: 50, title: 'Can we trust this data?',
    summary: 'Clean a messy sales export in Power Query and decide if the numbers are fit for a report.',
    steps: [
      { kind: 'brief', t: 'The brief', title: 'Can we trust this data?',
        lead: 'Before anyone makes a decision from a report, someone has to check the data. Today that is you.',
        from: 'Meera, owner of Sweet Crumb Bakery',
        message: 'My shop managers send their sales in a spreadsheet every week, and I build a report from it. Last month my totals didn\'t match the bank. Can you check this week\'s export, clean it, and tell me if I can trust it?',
        preview: 'raw',
        poll: { id: 'd1-gut', q: 'Gut call: how much of this export can go straight into a report as it is?', opts: ['All of it', 'Most of it', 'None of it, as it stands'], ans: 2,
          why: 'Every Amount is text like "₹1,250", so Power BI cannot add any of it up until it is cleaned.' } },
      { kind: 'profile', t: 'Spot the problems', title: 'Profile the data before you fix it',
        lead: 'Power Query\'s column quality and column profile show empty values, errors and odd values at a glance. Look first, then fix.',
        poll: { id: 'd1-silent', q: 'Which problem gives a wrong total without any error message?', opts: ['Blank rows', 'Amounts stored as text', 'Duplicate rows'], ans: 2,
          why: 'Duplicates add the same sale twice. Nothing breaks, so nobody notices. That is likely why Meera\'s totals didn\'t match the bank.' },
        check: { q: 'Count the problem rows in the preview: how many duplicate rows does the export have?', ans: 2, tol: 0, hint: 'Look for two rows in a row that are exactly the same.', unit: '' } },
      { kind: 'pq', t: 'Clean it', title: 'Build the cleaning steps',
        lead: 'Each step you add appears in Applied Steps, just like in Power Query. Add steps in a sensible order until every check is green.',
        poll: { id: 'd1-order', q: 'Why must "Use first row as headers" come before steps that name a column, like City?', opts: ['It runs faster', 'Before it, the columns are called Column1, Column2…', 'Power Query sorts steps itself'], ans: 1 },
        check: { q: 'Now do the same in Power BI Desktop with the two files from the platform. How many rows does your final table have?', ans: 27, tol: 0, hint: 'Monday and Tuesday give 18 rows once blanks and duplicates are gone, and Wednesday adds 9.', unit: '' } },
      { kind: 'pq', t: 'Fix it', title: 'A colleague\'s query is broken. Fix it.',
        lead: 'These steps are all needed, but the order is wrong and Amount is full of errors. Move steps up or down until the checks pass.',
        preset: ['top', 'hdr', 'type', 'blank', 'trim', 'typo', 'cur', 'dup', 'append'], fix: true,
        hint: 'Changing Amount to a number fails while it still contains "₹" and commas. Remove those first, then change the type.' },
      { kind: 'decide', t: 'Decide', title: 'Tell Meera if she can trust it',
        lead: 'A data quality note says what you found, what you fixed, and what still needs checking. Keep it short and specific.',
        choiceLabel: 'Verdict', choices: ['Ready for the report', 'Ready, with caveats', 'Not ready'],
        evidenceLabel: 'Problems you fixed', evidence: ['Title row', 'Blank rows', 'Inconsistent city names', 'Typo in city', 'Amounts as text', 'Duplicate rows', 'Missing Wednesday'],
        whyLabel: 'What you found and why it matters', riskLabel: 'What should Meera ask her shop managers to change?' }
    ]
  },
  {
    id: 'day2-dax', day: 2, kind: 'project', mins: 50, title: 'Which city gets the new cake oven?',
    summary: 'Write DAX measures, repair a broken one, and recommend where to put a ₹4 lakh oven.',
    steps: [
      { kind: 'brief', t: 'The brief', title: 'Which city gets the new cake oven?',
        lead: 'Sweet Crumb can afford one ₹4 lakh cake oven this year. By the end of this session you will recommend a city and back it with numbers.',
        from: 'Meera, owner of Sweet Crumb Bakery',
        message: 'Cakes are our best margin, and I can buy one more cake oven this year. I don\'t want it sitting idle. Tell me which city, and show me why. I\'ll decide on Friday.',
        preview: 'clean',
        poll: { id: 'd2-gut', q: 'Gut call, before any data: which city should get the oven?', opts: CITIES } },
      { kind: 'learn', t: 'Measures', title: 'A measure answers a question in every cell',
        lead: 'A measure is calculated fresh for whatever each cell of a visual looks at. Put City on the rows and the same formula gives each city its own answer.',
        code: 'Total Sales = SUM(Sales[Amount])\nTotal Units = SUM(Sales[Qty])\nOrders      = COUNTROWS(Sales)',
        play: 'Total Sales = SUM(Sales[Amount])',
        poll: { id: 'd2-col', q: 'You need a "Big day" or "Small day" label on every row, to use in a slicer. What do you create?', opts: ['A measure', 'A calculated column', 'A new table'], ans: 1,
          why: 'Slicers filter by values stored on each row. Measures are not stored.' },
        check: { q: 'In Power BI Desktop, build a table of Total Sales by City. What is Jaipur\'s Total Sales?', ans: 5330, tol: 0, hint: 'Add up every Jaipur row: bread, cakes and drinks for all three days. Check you used SUM, not COUNT.', unit: '₹' } },
      { kind: 'learn', t: 'CALCULATE', title: 'CALCULATE changes the filters before it calculates',
        lead: 'CALCULATE keeps the filters a cell already has, then adds or replaces the ones you give it.',
        code: 'Cake Sales =\nCALCULATE(\n    [Total Sales],\n    Sales[Category] = "Cakes"\n)',
        play: 'Cake Sales = CALCULATE([Total Sales], Sales[Category] = "Cakes")',
        poll: { id: 'd2-replace', q: 'Cake Sales sits in a matrix with Category on the rows. What does the Bread row show?', opts: ['Bread sales', 'Cake sales', 'Blank'], ans: 1,
          why: 'A CALCULATE filter on Category replaces the row\'s own Category filter. Switch the playground rows to Category to see it.' },
        check: { q: 'Create Cake Sales in Desktop. What is Pune\'s Cake Sales?', ans: 2970, tol: 0, hint: 'The filter must be on Sales[Category] and the text must match exactly: "Cakes".', unit: '₹' } },
      { kind: 'fix', t: 'Fix it', title: 'A colleague\'s growth measure is wrong. Fix it.',
        lead: 'This measure should show cake growth from Monday to Wednesday, but two cities show the wrong number.',
        broken: 'Cake Growth =\nCALCULATE([Total Sales], Sales[Day] = "Wed")\n  - CALCULATE([Total Sales], Sales[Day] = "Mon")',
        target: { Chennai: -20, Pune: 180, Jaipur: 340 },
        hint: 'It compares the days correctly but adds up every category. Use [Cake Sales] instead of [Total Sales], or add a Category filter to each CALCULATE.' },
      { kind: 'learn', t: 'Share of total', title: 'ALL removes filters, so you can compare',
        lead: 'Chennai sells the most of everything, so big numbers can mislead. A share shows how much of each city\'s business is cakes.',
        code: 'Cake Share in City =\nDIVIDE(\n    [Cake Sales],\n    CALCULATE([Total Sales], ALL(Sales[Category]))\n)',
        play: 'Cake Share in City = DIVIDE([Cake Sales], CALCULATE([Total Sales], ALL(Sales[Category])))',
        poll: { id: 'd2-all', q: 'Why ALL(Sales[Category]) and not ALL(Sales)?', opts: ['It is faster', 'It keeps the city filter', 'ALL(Sales) is not valid DAX'], ans: 1 },
        check: { q: 'What is Chennai\'s Cake Share in City? Give a percentage to one decimal place.', ans: 46.8, tol: 0.15, hint: 'Divide Chennai\'s cake sales by all of Chennai\'s sales, not by every city\'s sales.', unit: '%' } },
      { kind: 'decide', t: 'Decide', title: 'Make the call',
        lead: 'There is no single right answer. A good recommendation names the city, the measures behind it, and what would change your mind.',
        choiceLabel: 'Recommended city', choices: CITIES, compareGut: 'd2-gut',
        evidenceLabel: 'Evidence you used', evidence: ['Total Sales', 'Cake Sales', 'Cake Growth', 'Cake Share in City'],
        whyLabel: 'Why, in two or three sentences', riskLabel: 'What would change your mind?' }
    ]
  },
  {
    id: 'day3-story', day: 3, kind: 'project', mins: 70, title: 'Show Meera the answer',
    summary: 'Choose the right visuals, write titles that state the finding, test a price change, and present your recommendation.',
    steps: [
      { kind: 'brief', t: 'The brief', title: 'Show Meera the answer on one page',
        lead: 'Meera has ten minutes on Friday. Your dashboard has to answer her question at a glance, then let her check the detail.',
        from: 'Meera, owner of Sweet Crumb Bakery',
        message: 'I don\'t want twenty charts. Show me where the oven should go, why, and what happens if I raise cake prices a little to pay for it.',
        preview: 'clean',
        poll: { id: 'd3-gut', q: 'What should sit top-left on the page?', opts: ['The company logo', 'The number that answers her question', 'A table of all sales'], ans: 1,
          why: 'People read a page from the top-left. Put the answer there and the detail below it.' } },
      { kind: 'chart', t: 'Pick the visual', title: 'Each question has a best visual',
        lead: 'Choose a visual for each of Meera\'s questions. The chart draws from the bakery data so you can see why one works better.',
        items: [
          { q: 'How did each city\'s cake sales change from Monday to Wednesday?', opts: ['Line chart', 'Pie chart', 'Card'], ans: 0, draw: 'trend', why: 'Change over time reads best as a line.' },
          { q: 'Which city sells the most cakes?', opts: ['Pie chart', 'Bar chart', 'Table'], ans: 1, draw: 'bars', why: 'Comparing amounts across items reads best as bars of a shared length scale.' },
          { q: 'What part of Chennai\'s sales comes from each category?', opts: ['100% stacked bar', 'Line chart', 'Scatter chart'], ans: 0, draw: 'share', why: 'Parts of a whole read well as one 100% bar.' },
          { q: 'What were the exact cake sales for each city and day?', opts: ['Matrix', 'Donut chart', 'Gauge'], ans: 0, draw: 'matrix', why: 'Exact values to look up belong in a matrix.' }
        ],
        poll: { id: 'd3-pie', q: 'Why avoid a pie chart for comparing three cities\' cake sales?', opts: ['Pies are not in Power BI', 'Angles are harder to compare than lengths', 'Pies cannot show money'], ans: 1 } },
      { kind: 'titles', t: 'Action titles', title: 'Titles should state the finding',
        lead: 'A default title like "Cake Sales by City" says what the chart is. An action title says what it means, so Meera gets the point without studying the chart.',
        items: [
          { chart: 'Bar chart of cake sales by city', opts: ['Cake Sales by City', 'Chennai sells the most cakes, ₹3,720 over three days'], ans: 1 },
          { chart: 'Line chart of cake sales Mon to Wed', opts: ['Jaipur\'s cake sales grew 55% in three days', 'Sum of Amount by Day and City'], ans: 0 },
          { chart: 'Card showing cake share of sales', opts: ['Cake Share in City', 'Cakes are 44% of Jaipur\'s sales and rising'], ans: 1 }
        ],
        poll: { id: 'd3-title', q: 'Which title is better for a line chart of Jaipur\'s cake sales?', opts: ['Cake Sales Trend', 'Jaipur cake sales up 55% since Monday'], ans: 1 } },
      { kind: 'whatif', t: 'What if?', title: 'Test a price change before Meera makes it',
        lead: 'A what-if parameter adds a slider to your report. Here: if cakes cost more, people buy a little less. Assume each 1% price rise loses 0.4% of cake volume.',
        code: 'Price Change = GENERATESERIES(-0.10, 0.15, 0.01)\n\nProjected Cake Sales =\n[Cake Sales]\n  * (1 + [Price Change Value])\n  * (1 - 0.4 * [Price Change Value])',
        poll: { id: 'd3-whatif', q: 'If the price goes up 10%, does cake revenue go up by 10%?', opts: ['Yes, exactly 10%', 'Less than 10%, because some people buy fewer', 'It goes down'], ans: 1 },
        check: { q: 'In Desktop, create the Price Change parameter and the Projected Cake Sales measure. At +5%, what is Jaipur\'s projected cake sales? One decimal place.', ans: 2428.4, tol: 0.6, hint: 'Jaipur cake sales are ₹2,360. Multiply by 1.05, then by (1 − 0.4 × 0.05) = 0.98.', unit: '₹' } },
      { kind: 'decide', t: 'Present', title: 'Your final recommendation',
        lead: 'Bring it together for the showcase: your city, the evidence, the price idea, and a link to your dashboard. You will present it in three minutes.',
        choiceLabel: 'Recommended city', choices: CITIES, compareGut: 'd2-gut',
        evidenceLabel: 'What your dashboard shows', evidence: ['KPI cards', 'Cake trend line', 'City comparison bars', 'Category share', 'Price what-if slider', 'Drillthrough to detail'],
        whyLabel: 'Your recommendation, as you will say it to Meera', riskLabel: 'Price change you suggest, and its projected effect',
        link: true }
    ]
  }
];

const base = id => BASE.find(s => s.id === id);
const numbered = (day, list) => list.map((m, k) => Object.assign(m, { day, n: k + 1, kind: m.kind || 'module' }));
export const SESSIONS = [
  ...numbered(1, [base('day0-intro'), ...D1.modules]), base('day1-clean'), Object.assign(D1.quiz, { day: 1, kind: 'quiz' }),
  ...numbered(2, D2.modules), base('day2-dax'), Object.assign(D2.quiz, { day: 2, kind: 'quiz' }),
  ...numbered(3, D3.modules), base('day3-story'), Object.assign(D3.quiz, { day: 3, kind: 'quiz' })
];
export const DAY_META = {
  1: { title: 'Get and clean data', live: 'Live session: 90 minutes' },
  2: { title: 'Model and calculate', live: 'Live session: 90 minutes' },
  3: { title: 'Visualise and share', live: 'Live session and showcase: 90 minutes' }
};
export const sessionById = id => SESSIONS.find(s => s.id === id);
export const kindName = s => s.kind === 'project' ? 'Project' : s.kind === 'quiz' ? 'Day quiz' : 'Module ' + s.n;
export const dayName = s => s ? `Day ${s.day} · ${kindName(s)}` : 'Day ?';
