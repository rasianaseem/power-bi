// Day 3: visualise and share. Self-study modules and the end-of-day quiz.
const YEAR = ['sales_2026.csv', 'stores.csv', 'products.csv'];

const visuals = {
  id: 'd3-visuals', mins: 40, title: 'Choosing the right visual',
  summary: 'Match each business question to the visual that answers it fastest.',
  steps: [
    { kind: 'read', t: 'Question first', title: 'Start from the question, not the chart',
      lead: 'Every visual should answer one question. Name the question, then pick the visual that makes the answer obvious.',
      blocks: [
        { table: [['The question is about…', 'Use', 'Avoid'], ['Comparing amounts across items', 'Bar or column chart, sorted', 'Pie with many slices, 3D'], ['Change over time', 'Line chart (or column for few periods)', 'Bar chart with dates on the side'], ['Parts of a whole', '100% stacked bar, or a donut with 2–4 parts', 'Pie with 8 slices'], ['One key number', 'Card, KPI visual', 'A chart with a single bar'], ['Exact values to look up', 'Table or matrix', 'A crowded chart'], ['Relationship between two measures', 'Scatter chart', 'Two separate charts'], ['Where things are', 'Map, only if location matters', 'A map just because data has cities']] },
        { q: { q: 'Meera asks: "How did sales change month by month?" Which visual?', opts: ['Line chart', 'Pie chart', 'Card'], ans: 0 } },
        { q: { q: 'Why is a bar chart usually better than a pie for comparing cities?', opts: ['Bars are more colourful', 'People compare lengths more accurately than angles', 'Pies cannot show money'], ans: 1 } },
        { h: 'Three habits', ul: ['**Sort bars** by value, biggest first, unless the order means something (like months).', '**Start the value axis at zero** for bars and columns, or differences look bigger than they are.', '**Fewer is better**: five clear visuals beat fifteen busy ones.'] },
        { q: { q: 'A column chart\'s axis starts at ₹2,000,000 instead of 0. What is the risk?', opts: ['None', 'Small differences look huge', 'The chart will not render'], ans: 1 } }
      ] },
    { kind: 'sort', t: 'Playground', title: 'Practice: match the question to a visual',
      lead: 'Choose the best visual for each question about Sweet Crumb\'s year.',
      groups: ['Bar chart', 'Line chart', 'Card', 'Matrix'], notesTitle: 'Use it for', notes: ['Comparing items', 'Trends over time', 'One headline number', 'Exact values by two groupings'],
      items: [
        { q: 'Which product earned the most this year?', ans: 0 },
        { q: 'Did sales grow through the year?', ans: 1 },
        { q: 'What were total sales for 2026?', ans: 2 },
        { q: 'Sales for each city and each category, with exact numbers', ans: 3 },
        { q: 'Which store sold the most cakes?', ans: 0 },
        { q: 'How did Jaipur\'s monthly sales move compared with Chennai\'s?', ans: 1 },
        { q: 'How many units did we sell in total?', ans: 2 },
        { q: 'Monthly sales per store, to copy into a finance sheet', ans: 3 }
      ] },
    { kind: 'task', t: 'Try it', title: 'Build the core visuals', mins: 20,
      lead: 'Use your Day 2 practice file with the Date table and measures. Start a new report page called "Overview".',
      files: YEAR,
      todo: [
        '**Card**: [Total Sales].',
        '**Line chart**: Date[Month] on X-axis, [Total Sales] on Y-axis.',
        '**Bar chart**: Products[Product] and [Total Sales]. Sort by Total Sales, descending.',
        '**Clustered column chart**: Stores[City] and [Total Sales].',
        '**Matrix**: Stores[City] on rows, Products[Category] on columns, [Total Sales] as values.'],
      check: { q: 'Which month had the highest sales? Enter that month\'s Total Sales.', ans: 949530, tol: 0, hint: 'Hover over the highest point of the line chart, or sort a table by Total Sales.', unit: '₹' } },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: choosing visuals',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Best visual for a single KPI like total sales?', opts: ['Card', 'Line chart', 'Map'], ans: 0 },
        { q: 'Best visual for a trend over 12 months?', opts: ['Pie chart', 'Line chart', 'Table'], ans: 1 },
        { q: 'Best visual to compare 6 products?', opts: ['Sorted bar chart', 'Pie chart', 'Gauge'], ans: 0 },
        { q: 'Bars and columns should usually start at…', opts: ['zero', 'the smallest value', 'any value'], ans: 0 },
        { q: 'Two measures, looking for a relationship (e.g. price vs quantity)?', opts: ['Scatter chart', 'Donut chart', 'Card'], ans: 0 }
      ] }
  ]
};

const interact = {
  id: 'd3-interact', mins: 45, title: 'Slicers, interactions and drill-down',
  summary: 'Let readers explore: slicers, the filter pane, how visuals filter each other, and drilling through a hierarchy.',
  steps: [
    { kind: 'read', t: 'Slicers and filters', title: 'Slicers and the filter pane',
      lead: 'Slicers are filters readers can see and click on the page. The filter pane holds filters at three levels.',
      blocks: [
        { ul: ['**Slicer styles**: vertical list, tiles, dropdown, and "Between" for dates and numbers.', '**Sync slicers** (View › Sync slicers) keeps one slicer\'s choice across several pages.', '**Filter pane levels**: on this visual, on this page, on all pages.', 'Use slicers for choices readers make often; use the filter pane for fixed rules such as "exclude test stores".'] },
        { q: { q: 'You want a Year filter that applies to every page, without a slicer on each page. Where?', opts: ['Filters on this visual', 'Filters on all pages', 'A calculated column'], ans: 1 } },
        { q: { q: 'A City slicer on page 1 should also apply on page 2. What do you use?', opts: ['Sync slicers', 'Copy the data', 'Bookmarks'], ans: 0 } }
      ] },
    { kind: 'read', t: 'Interactions', title: 'Visuals filter each other',
      lead: 'Click a bar in one visual and the others on the page react. You control how.',
      blocks: [
        { ul: ['**Cross-filter**: other visuals show only the selected item\'s data.', '**Cross-highlight**: other visuals keep their totals but highlight the selected part.', '**None**: a visual ignores the click.'], p: 'Select a visual, then Format › **Edit interactions**. Small icons appear on every other visual: click filter, highlight or none.' },
        { q: { q: 'Your headline card for total sales changes whenever someone clicks a bar, and readers get confused. What do you do?', opts: ['Delete the card', 'Edit interactions and set the card to None for that chart', 'Move the card to another page'], ans: 1 } },
        { h: 'Drill-down', p: ['Put a hierarchy on an axis, such as Year › Quarter › Month, or Category › Product. Arrow icons appear above the visual.', '**Drill down** goes one level deeper for the item you click. **Expand all** shows the next level for everything.'] },
        { q: { q: 'A column chart has Category then Product on the X-axis. You click the down arrow, then the Cakes column. What do you see?', opts: ['All products', 'Only the cake products', 'Only categories'], ans: 1 } }
      ] },
    { kind: 'task', t: 'Try it', title: 'Make the report interactive', mins: 20,
      lead: 'Add interactivity to your Overview page.',
      files: YEAR,
      todo: [
        'Add a **slicer** on Products[Category] as tiles, and a **slicer** on Date[Date] set to "Between".',
        'Click Pune in the city column chart and watch the other visuals. Click it again to clear.',
        'Select the city chart › Format › **Edit interactions** › set the [Total Sales] card to **None**.',
        'In the product bar chart, put Products[Category] above Products[Product] on the Y-axis. Try drill down on Cakes.',
        'Add a second page, then View › **Sync slicers** to show the Category slicer on both pages.'],
      check: { q: 'Set the Category slicer to Drinks only. What is Pune\'s Total Sales?', ans: 1309380, tol: 0, hint: 'Clear any selection in other visuals, and the date slicer should cover the whole year.', unit: '₹' } },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: interactivity',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Which slicer style suits a date range?', opts: ['Between', 'Tiles', 'Dropdown'], ans: 0 },
        { q: 'Where do you set how one visual affects another?', opts: ['Edit interactions', 'Model view', 'Power Query'], ans: 0 },
        { q: 'Cross-highlight shows…', opts: ['only the selected data', 'the full data with the selected part highlighted'], ans: 1 },
        { q: 'Which filter level applies to every page?', opts: ['Visual', 'Page', 'All pages'], ans: 2 },
        { q: 'Year › Quarter › Month on an axis lets readers…', opts: ['drill down', 'publish', 'refresh'], ans: 0 }
      ] }
  ]
};

const design = {
  id: 'd3-design', mins: 40, title: 'Design and storytelling',
  summary: 'Lay out a page so the answer is seen first, write titles that state the finding, and make reports accessible.',
  steps: [
    { kind: 'read', t: 'Layout', title: 'Put the answer where eyes land first',
      lead: 'People scan a page from the top left, across, then down. Design for that.',
      blocks: [
        { ul: ['**Top left**: the headline numbers (cards) that answer the main question.', '**Middle**: the charts that explain why.', '**Bottom or another page**: detail tables for people who want to check.', 'Line visuals up on a grid with even gaps. White space is not wasted space.'] },
        { h: 'Colour with purpose', ul: ['Use one strong colour to highlight what matters, and grey for the rest.', 'Keep the same colour for the same thing on every page (Pune is always one colour).', 'Use a theme (View › Themes) so fonts and colours stay consistent.'] },
        { q: { q: 'You want readers to notice Jaipur\'s growth in a line chart of three cities. Best colour choice?', opts: ['Three bright colours', 'Jaipur in a strong colour, the others in grey', 'All the same colour'], ans: 1 } }
      ] },
    { kind: 'read', t: 'Titles and accessibility', title: 'Titles that say something, for everyone',
      lead: 'The default title, like "Sum of Amount by City", says what the chart is. An action title says what it means.',
      blocks: [
        { table: [['Default title', 'Action title'], ['Total Sales by Month', 'Sales peaked in December, 28% above January'], ['Sum of Amount by City', 'Chennai sells the most, but Jaipur is growing fastest'], ['Cake Sales', 'Cakes are 41% of all sales']] },
        { q: { q: 'Which is an action title?', opts: ['Sales by Product', 'Chocolate cake earns more than any other product'], ans: 1 } },
        { h: 'Accessible reports', ul: ['Add **alt text** to visuals (Format › General › Alt text) for screen readers.', 'Do not use colour alone to carry meaning; add labels or markers.', 'Check contrast: dark text on light backgrounds, no light grey on white.', 'Set a sensible **tab order** (View › Selection) so keyboard users move through visuals logically.'] },
        { q: { q: 'Red and green are the only way your chart shows good and bad months. What is the problem?', opts: ['None', 'Readers with colour blindness may not tell them apart', 'Red is not allowed in Power BI'], ans: 1 } }
      ] },
    { kind: 'titles', t: 'Playground', title: 'Practice: pick the better title',
      lead: 'For each chart of Sweet Crumb\'s year, choose the title that tells the reader what to notice.',
      desktop: 'Rename every visual on your Overview page with an action title. Keep each under ten words and include a number.',
      items: [
        { chart: 'Line chart of monthly sales', opts: ['Total Sales by Month', 'Sales peaked in December, 28% above January'], ans: 1 },
        { chart: 'Bar chart of sales by product', opts: ['Chocolate cake earns the most: ₹25 lakh', 'Sum of Amount by Product'], ans: 0 },
        { chart: 'Column chart of sales by city', opts: ['City Comparison', 'Chennai leads with 39% of all sales'], ans: 1 }
      ],
      poll: { id: 'd3m3-title', q: 'What should an action title include?', opts: ['The chart type', 'The finding, ideally with a number', 'The data source'], ans: 1 } },
    { kind: 'task', t: 'Try it', title: 'Redesign your Overview page', mins: 15,
      lead: 'Turn your working page into one Meera would understand in ten seconds.',
      todo: [
        'Move the cards to the top left. Line visuals up with equal gaps.',
        'Apply a theme (View › Themes).',
        'Give every visual an action title with a number.',
        'Highlight one thing per chart with a strong colour; set the rest to grey.',
        'Add alt text to each visual.',
        'Ask a classmate: "What is the main message?" If they cannot say it in one sentence, simplify.'] },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: design',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Where should the most important number go?', opts: ['Top left', 'Bottom right', 'Hidden in a tooltip'], ans: 0 },
        { q: 'A good action title…', opts: ['names the fields used', 'states the finding', 'is as long as possible'], ans: 1 },
        { q: 'Alt text helps…', opts: ['people using screen readers', 'the report load faster', 'refresh the data'], ans: 0 },
        { q: 'To make one city stand out, colour it strongly and the others…', opts: ['grey', 'in rainbow colours', 'invisible'], ans: 0 },
        { q: 'Consistent fonts and colours across pages are easiest with…', opts: ['a theme', 'copying each visual', 'bookmarks'], ans: 0 }
      ] }
  ]
};

const advanced = {
  id: 'd3-advanced', mins: 40, title: 'What-if, tooltips and drillthrough',
  summary: 'Let readers test scenarios with a what-if parameter, and go deeper with tooltip and drillthrough pages.',
  steps: [
    { kind: 'read', t: 'What-if', title: 'What-if parameters: a slider for scenarios',
      lead: 'A what-if parameter lets readers ask "what happens if…?" with a slider.',
      blocks: [
        { ol: ['Modeling › **New parameter** › Numeric range.', 'Name it "Price Change", min −0.10, max 0.15, increment 0.01, default 0.', 'Power BI creates a table, a slider, and a measure `[Price Change Value]` that returns the selected number.', 'Use it in a measure:'] },
        { code: 'Projected Sales = [Total Sales] * (1 + [Price Change Value])' },
        { q: { q: 'The slider is set to 0.05. Total Sales is ₹1,000. What does Projected Sales show?', opts: ['₹1,000', '₹1,050', '₹1,005'], ans: 1 } },
        { tip: 'A real price rise usually loses some customers. Day 3\'s project adds that to the formula. Always say what you assumed.' }
      ] },
    { kind: 'read', t: 'Going deeper', title: 'Tooltips, drillthrough and bookmarks',
      lead: 'Keep the main page simple, and put detail one click or hover away.',
      blocks: [
        { table: [['Feature', 'What it does', 'How'], ['Report page tooltip', 'Hovering a data point shows a small page of extra visuals', 'New page › Page information › Allow use as tooltip; set the visual\'s tooltip to that page'], ['Drillthrough', 'Right-click a data point › Drill through to a detail page filtered to it', 'On the detail page, add the field to the Drillthrough well; a Back button appears'], ['Bookmarks', 'Save a view (filters, visible visuals) to jump back to', 'View › Bookmarks › Add; link a button to it']] },
        { q: { q: 'You want readers to right-click Pune and open a page showing only Pune\'s details. Which feature?', opts: ['Drillthrough', 'Bookmark', 'Tooltip'], ans: 0 } },
        { q: { q: 'You want a mini chart of monthly sales to appear when someone hovers over a city. Which feature?', opts: ['Drillthrough', 'Report page tooltip', 'Sync slicers'], ans: 1 } }
      ] },
    { kind: 'task', t: 'Try it', title: 'Add a scenario slider and a detail page', mins: 20,
      lead: 'Make your report answer "what if?" and "tell me more".',
      files: YEAR,
      code: 'Projected Sales = [Total Sales] * (1 + [Price Change Value])',
      todo: [
        'Create the **Price Change** parameter: −0.10 to 0.15, increment 0.01. Keep the slider it adds.',
        'Create the Projected Sales measure below and show it on a card next to Total Sales.',
        'Add a page called "Store detail". Put Stores[City] in its **Drillthrough** well and add a few visuals.',
        'On the Overview page, right-click Jaipur in the city chart › Drill through › Store detail. Use the Back button to return.'],
      check: { q: 'Set the slider to 0.10 (10%) with no other filters. What is Projected Sales?', ans: 10532830, tol: 1, hint: '₹9,575,300 × 1.10.', unit: '₹' } },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: what-if and drillthrough',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'A what-if parameter creates…', opts: ['a table, a slider and a value measure', 'a new data source', 'a relationship'], ans: 0 },
        { q: 'Drillthrough opens…', opts: ['a detail page filtered to what you right-clicked', 'Power Query', 'a new report file'], ans: 0 },
        { q: 'Which shows extra visuals on hover?', opts: ['Report page tooltip', 'Bookmark', 'Slicer'], ans: 0 },
        { q: 'Total Sales is ₹2,401,300. With the slider at −0.05, Projected Sales? (number)', ans: 2281235, tol: 1, unit: '₹', why: '2,401,300 × 0.95 = 2,281,235.' },
        { q: 'Bookmarks save…', opts: ['a view of the page, such as filters and visible visuals', 'a copy of the data', 'your password'], ans: 0 }
      ] }
  ]
};

const share = {
  id: 'd3-share', mins: 35, title: 'Publish and share',
  summary: 'Move a report from Desktop to the Power BI Service, keep it refreshed, and share it safely.',
  steps: [
    { kind: 'read', t: 'The Service', title: 'From Desktop to the Power BI Service',
      lead: 'Publishing puts your report online so others can use it in a browser or the mobile app.',
      blocks: [
        { ul: ['Home › **Publish**, sign in with a work or school account, and pick a **workspace**.', '**My workspace** is private to you. Shared workspaces are for teams.', 'The Service shows two items: the **semantic model** (your data and measures) and the **report** (your pages).', 'Sharing reports with others generally needs a Power BI Pro licence for everyone involved, or a workspace on Premium or Fabric capacity. Check what your organisation has.'] },
        { q: { q: 'What do you need to publish from Desktop?', opts: ['A personal Gmail account', 'A work or school Microsoft account', 'Nothing'], ans: 1 } },
        { h: 'Ways to share', table: [['Option', 'Good for'], ['Share a report link', 'A few named colleagues'], ['Workspace access', 'People who build and edit together'], ['App', 'Many readers getting a polished, read-only package'], ['Export to PDF or PowerPoint', 'Sending a snapshot to someone without access'], ['Publish to web', 'Public, open data only: anyone on the internet can see it']] },
        { q: { q: 'Should you use Publish to web for Sweet Crumb\'s sales report?', opts: ['Yes, it is the easiest', 'No, it makes the report public to anyone with the link'], ans: 1 } }
      ] },
    { kind: 'read', t: 'Refresh and security', title: 'Keep it fresh and keep it safe',
      lead: 'A published report is only useful if its data is current and the right people see the right rows.',
      blocks: [
        { ul: ['**Scheduled refresh**: in the semantic model\'s settings, set times for the Service to reload data.', 'Files on your own computer or a company server need an **on-premises data gateway**. Files on OneDrive or SharePoint, and cloud databases, usually do not.', '**Row-level security (RLS)**: Modeling › Manage roles. For example, a "Pune manager" role sees only Pune rows. Assign people to roles in the Service.'] },
        { q: { q: 'Your report reads a CSV on your laptop. Scheduled refresh fails in the Service. Likely cause?', opts: ['The report is too big', 'The Service cannot reach your laptop without a gateway', 'CSV is not supported'], ans: 1, col: true,
          why: 'Easiest fix: keep the file on OneDrive or SharePoint, and connect to it there.' } },
        { q: { q: 'Each store manager should see only their own store\'s sales in the same report. What do you use?', opts: ['Row-level security', 'Three copies of the report', 'A slicer'], ans: 0, why: 'A slicer can be changed by the reader. RLS cannot.' } }
      ] },
    { kind: 'order', t: 'Playground', title: 'Practice: the publishing workflow',
      lead: 'Put the steps of taking a report live in order.',
      stages: [
        { k: 'Build and check the report in Desktop', pbi: 'Power BI Desktop' },
        { k: 'Publish to a workspace', pbi: 'Home › Publish' },
        { k: 'Set up scheduled refresh', pbi: 'Semantic model settings in the Service' },
        { k: 'Set up row-level security roles, if needed', pbi: 'Manage roles in Desktop, assign in the Service' },
        { k: 'Share with readers as an app or link', pbi: 'Workspace › Create app, or Share' },
        { k: 'Collect feedback and improve', pbi: 'Talk to your readers' }
      ],
      start: [3, 0, 5, 1, 4, 2],
      okText: 'Right. Build, publish, keep it fresh and safe, share, then improve.',
      hint: 'You cannot refresh something that is not published, and you should secure it before you share it.' },
    { kind: 'task', t: 'Try it', title: 'Share your report', mins: 10,
      lead: 'Pick the path that matches your account.',
      todo: [
        'If you have a work or school account: Home › **Publish** › My workspace. Open it at app.powerbi.com.',
        'If not: File › **Export** › Export to PDF.',
        'Write down one person who should see this report, and which sharing option you would use for them.',
        'Write down how the data would be refreshed if this were a real report.'] },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: publish and share',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Which is private to you in the Service?', opts: ['My workspace', 'An app', 'Publish to web'], ans: 0 },
        { q: 'Best way to share a polished report with 200 readers?', opts: ['An app', 'Email the .pbix', 'Publish to web'], ans: 0 },
        { q: 'Data on a company server needs what for scheduled refresh?', opts: ['A gateway', 'A bookmark', 'A theme'], ans: 0 },
        { q: 'RLS controls…', opts: ['which rows each person can see', 'how often data refreshes', 'the report colours'], ans: 0 },
        { q: 'Publish to web makes a report…', opts: ['public', 'private', 'read-only for your company'], ans: 0 }
      ] }
  ]
};

export const D3 = {
  modules: [visuals, interact, design, advanced, share],
  quiz: {
    id: 'd3-quiz', mins: 15, title: 'Day 3 quiz: visualise and share',
    summary: 'Ten questions across the whole of Day 3.',
    steps: [{ kind: 'quiz', t: 'Day 3 quiz', title: 'Day 3 quiz', lead: 'Ten questions from every Day 3 module. You need seven right.',
      qs: [
        { q: 'Best visual for monthly trend?', opts: ['Line chart', 'Pie chart'], ans: 0 },
        { q: 'Best visual for one headline number?', opts: ['Card', 'Matrix'], ans: 0 },
        { q: 'Slicers that keep their selection across pages use…', opts: ['Sync slicers', 'Bookmarks'], ans: 0 },
        { q: 'To stop a card reacting to clicks on a chart, use…', opts: ['Edit interactions', 'Power Query'], ans: 0 },
        { q: 'Which title is better?', opts: ['Sales by City', 'Chennai leads with 39% of sales'], ans: 1 },
        { q: 'Colour alone to show good and bad is a problem because…', opts: ['some readers cannot tell the colours apart', 'it is slow'], ans: 0 },
        { q: 'A what-if parameter gives readers…', opts: ['a slider to test scenarios', 'a new data source'], ans: 0 },
        { q: 'Right-click › go to a filtered detail page is…', opts: ['Drillthrough', 'Drill down'], ans: 0 },
        { q: 'Each manager sees only their store with…', opts: ['Row-level security', 'A slicer'], ans: 0 },
        { q: 'December sales ₹949,530 vs January ₹743,760. December is what % above January, to the nearest whole number? (number)', ans: 28, tol: 0.5, unit: '%' }
      ] }]
  }
};
