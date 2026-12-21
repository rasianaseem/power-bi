// Day 2: model and calculate. Self-study modules and the end-of-day quiz.
// Desktop tasks use the full-year files: sales_2026.csv, stores.csv, products.csv.
const YEAR = ['sales_2026.csv', 'stores.csv', 'products.csv'];

const model = {
  id: 'd2-model', mins: 50, title: 'Star schema and relationships',
  summary: 'Split data into fact and dimension tables, connect them with relationships, and understand how filters flow.',
  steps: [
    { kind: 'read', t: 'Facts and dimensions', title: 'Good models have two kinds of table',
      lead: 'A model is the set of tables in your report and how they connect. Getting it right makes every measure simpler.',
      blocks: [
        { table: [['Kind', 'What it holds', 'Sweet Crumb example'], ['Fact table', 'Events that happened, with numbers to add up. Many rows, often growing every day.', 'Sales: Date, StoreID, ProductID, Qty, Amount'], ['Dimension table', 'Descriptions you filter and group by. Fewer rows, changes slowly.', 'Stores (City, Region, Manager), Products (Product, Category, Price), Date']] },
        { p: 'Put the fact table in the middle and the dimensions around it, and the diagram looks like a star. That is why it is called a **star schema**. Power BI is designed to work best with it.' },
        { q: { q: 'A Products table with product name, category and price is a…', opts: ['Fact table', 'Dimension table'], ans: 1 } },
        { q: { q: 'Why not keep everything in one wide table?', opts: ['Power BI cannot load wide tables', 'Descriptions repeat on every row, and the model gets harder to filter and extend', 'Wide tables are always slower to load'], ans: 1, col: true,
          why: 'One wide table works for small files, but repeating City, Region and Manager on every sale wastes space and makes adding new data awkward.' } }
      ] },
    { kind: 'read', t: 'Relationships', title: 'Relationships carry filters between tables',
      lead: 'A relationship links a column in one table to a matching column in another, such as Stores[StoreID] and Sales[StoreID].',
      blocks: [
        { h: 'Cardinality', ul: ['**One-to-many (1:\\*)**: each StoreID appears once in Stores and many times in Sales. This is the normal case between a dimension and a fact.', '**One-to-one (1:1)**: rare. Often means the two tables should be one.', '**Many-to-many (\\*:\\*)**: avoid while learning. It usually means a table is missing.'] },
        { h: 'Filter direction', p: ['The arrow on the relationship line shows which way filters flow. With **Single** direction, filters flow from the one side (Stores) to the many side (Sales). Pick "Pune" in a City slicer, and Sales shows only Pune rows.', 'Bi-directional filtering exists but can give confusing results. Leave it as Single unless you have a clear reason.'] },
        { q: { q: 'In a 1:* relationship between Stores and Sales, filters flow…', opts: ['from Sales to Stores', 'from Stores to Sales', 'in no direction'], ans: 1 } },
        { h: 'Active and inactive', p: 'Two tables can have only one active relationship between them, shown as a solid line. Extra ones are inactive and shown dashed. You can switch them on inside a measure with USERELATIONSHIP, which is beyond this workshop.' },
        { q: { q: 'You filter a chart by Products[Category] but the Sales numbers do not change. What is the most likely cause?', opts: ['No relationship between Products and Sales', 'The chart type', 'Too many rows'], ans: 0 } }
      ] },
    { kind: 'sort', t: 'Playground', title: 'Practice: fact or dimension?',
      lead: 'Sort each table into fact or dimension.',
      groups: ['Fact table', 'Dimension table'], notesTitle: 'Rule of thumb', notes: ['Things that happened, with numbers', 'Things that describe, for filtering'],
      items: [
        { q: 'Sales: one row per product sold per day', ans: 0 },
        { q: 'Stores: City, Region, Manager', ans: 1 },
        { q: 'Daily stock counts per product', ans: 0 },
        { q: 'Calendar: Date, Month, Quarter, Year', ans: 1 },
        { q: 'Website visits log', ans: 0 },
        { q: 'Customers: name, segment, city', ans: 1 },
        { q: 'Employees: name, role, store', ans: 1 },
        { q: 'Delivery trips with distance and fuel cost', ans: 0 }
      ] },
    { kind: 'task', t: 'Try it', title: 'Build the Sweet Crumb star schema', mins: 20,
      lead: 'Start a new file with a full year of sales: 6,570 rows across 3 stores and 6 products.',
      files: YEAR,
      todo: [
        'New Power BI file. Get data › Text/CSV › load `sales_2026.csv`, `stores.csv` and `products.csv`. Check Date is a date and Qty and Amount are whole numbers.',
        'Open **Model view**. Power BI may have created relationships by itself. Check there is a 1:* line from Stores[StoreID] to Sales[StoreID] and from Products[ProductID] to Sales[ProductID].',
        'If a line is missing, drag Stores[StoreID] onto Sales[StoreID] (and the same for ProductID).',
        'Double-click a relationship line and check: cardinality **Many to one**, cross filter direction **Single**.',
        'Report view: add a **Matrix** with Stores[City] on Rows, Products[Category] on Columns and Sales[Amount] in Values.',
        'Save as `Day2-practice.pbix`.'],
      check: { q: 'In your matrix, what is Chennai\'s total for Cakes?', ans: 1775070, tol: 0, hint: 'If every cell shows the same number, a relationship is missing. If the number is far too small, Amount may be set to Count instead of Sum.', unit: '₹' } },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: star schema',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Which table usually has the most rows?', opts: ['The fact table', 'A dimension table'], ans: 0 },
        { q: 'In a 1:* relationship, which side is the dimension?', opts: ['The one (1) side', 'The many (*) side'], ans: 0 },
        { q: 'A dashed relationship line means…', opts: ['It is broken', 'It is inactive', 'It is bi-directional'], ans: 1 },
        { q: 'Recommended default filter direction?', opts: ['Single', 'Both'], ans: 0 },
        { q: 'What shape does a fact table with dimensions around it make?', opts: ['A snowflake', 'A star', 'A chain'], ans: 1, why: 'A snowflake is when dimensions are split again into more tables.' }
      ] }
  ]
};

const colMeasure = {
  id: 'd2-colmeasure', mins: 35, title: 'Calculated columns vs measures',
  summary: 'When to add a calculated column, when to write a measure, and why explicit measures beat dragging fields.',
  steps: [
    { kind: 'read', t: 'Two kinds of DAX', title: 'Columns are stored, measures are calculated on demand',
      lead: 'DAX (Data Analysis Expressions) is the formula language for models. You use it in two places.',
      blocks: [
        { table: [['', 'Calculated column', 'Measure'], ['Calculated', 'Row by row, at refresh', 'When a visual asks, for the filters in each cell'], ['Stored in the model', 'Yes, takes memory', 'No'], ['Use it for', 'Labels and groups: slicers, axes, rows', 'Numbers: totals, averages, ratios'], ['Example', '`Day Type = IF(WEEKDAY(Sales[Date], 2) > 5, "Weekend", "Weekday")`', '`Total Sales = SUM(Sales[Amount])`']] },
        { q: { q: 'You need a "Weekend or Weekday" label to use in a slicer. What do you create?', opts: ['A measure', 'A calculated column'], ans: 1, why: 'Slicers need a value stored on each row.' } },
        { q: { q: 'You need "average sale per day" that changes when someone picks a city. What do you create?', opts: ['A measure', 'A calculated column'], ans: 0, why: 'It must react to filters, and measures are calculated for whatever is filtered.' } },
        { h: 'Implicit and explicit measures', p: ['Drag Amount into a visual and Power BI sums it for you. That is an **implicit** measure.', 'Writing `Total Sales = SUM(Sales[Amount])` yourself makes an **explicit** measure. You can reuse it in other measures, format it once, and everyone uses the same definition.'],
          tip: 'Create a measure with Home › New measure, or right-click a table › New measure. Put measures in the fact table, or in a separate "Measures" table.' },
        { q: { q: 'Why prefer explicit measures?', opts: ['They are the only way to sum', 'They can be reused in other measures and keep one definition', 'They load faster from CSV'], ans: 1 } }
      ] },
    { kind: 'sort', t: 'Playground', title: 'Practice: column or measure?',
      lead: 'Decide which you would create for each need.',
      groups: ['Calculated column', 'Measure'], notesTitle: 'Ask yourself', notes: ['Do I need it on rows, axes or slicers?', 'Is it a number that should react to filters?'],
      items: [
        { q: 'Total sales', ans: 1 },
        { q: 'A price band label on each product: "Under ₹100" or "₹100+"', ans: 0 },
        { q: 'Profit margin %', ans: 1 },
        { q: 'Month name from each sale\'s date, for the chart axis', ans: 0 },
        { q: 'Average amount per sale', ans: 1 },
        { q: 'Weekend or weekday flag on each sale', ans: 0 },
        { q: 'Number of distinct products sold', ans: 1 }
      ] },
    { kind: 'task', t: 'Try it', title: 'Add a column and your first measures', mins: 15,
      lead: 'Use your Day 2 practice file from the last module.',
      files: YEAR,
      todo: [
        'Table view › select Sales › **New column**: `Day Type = IF(WEEKDAY(Sales[Date], 2) > 5, "Weekend", "Weekday")`',
        'Select Sales › **New measure**: `Total Sales = SUM(Sales[Amount])`. Format it as a whole number with a thousands separator.',
        'New measure: `Total Qty = SUM(Sales[Qty])`',
        'Report view: a table with Sales[Day Type] and [Total Sales].'],
      check: { q: 'What is Total Sales for Weekend?', ans: 3422350, tol: 0, hint: 'WEEKDAY(date, 2) numbers Monday as 1, so Saturday is 6 and Sunday is 7. "> 5" picks those two.', unit: '₹' } },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: columns vs measures',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Which is calculated at refresh and stored?', opts: ['Calculated column', 'Measure'], ans: 0 },
        { q: 'Which can go in a slicer?', opts: ['Calculated column', 'Measure'], ans: 0 },
        { q: 'Dragging a numeric field into a visual creates…', opts: ['an explicit measure', 'an implicit measure', 'a calculated column'], ans: 1 },
        { q: 'Which is a measure?', opts: ['`Total Sales = SUM(Sales[Amount])`', '`Year = YEAR(Sales[Date])`'], ans: 0 },
        { q: 'A ratio like margin % should be…', opts: ['a measure', 'a calculated column, then summed'], ans: 0, why: 'Summing percentages row by row gives nonsense. Divide the totals in a measure.' }
      ] }
  ]
};

const coreDax = {
  id: 'd2-dax', mins: 40, title: 'Core DAX aggregations',
  summary: 'SUM, AVERAGE, COUNTROWS, DISTINCTCOUNT and DIVIDE, tried in the playground and in Desktop.',
  steps: [
    { kind: 'read', t: 'The basics', title: 'Aggregations turn many rows into one number',
      lead: 'Every measure follows the same pattern: a name, an equals sign, and a formula.',
      blocks: [
        { code: 'Measure Name = FUNCTION( Table[Column] )' },
        { table: [['Function', 'Gives you', 'Example'], ['SUM', 'Total of a column', '`SUM(Sales[Amount])`'], ['AVERAGE', 'Average of a column', '`AVERAGE(Sales[Amount])`'], ['MIN / MAX', 'Smallest or largest value', '`MAX(Sales[Amount])`'], ['COUNTROWS', 'Number of rows in a table', '`COUNTROWS(Sales)`'], ['DISTINCTCOUNT', 'Number of different values', '`DISTINCTCOUNT(Sales[ProductID])`'], ['DIVIDE', 'Safe division: blank instead of an error when dividing by zero', '`DIVIDE([Total Sales], [Total Qty])`']] },
        { q: { q: 'Which counts how many different products were sold?', opts: ['COUNTROWS(Sales)', 'DISTINCTCOUNT(Sales[ProductID])', 'SUM(Sales[ProductID])'], ans: 1 } },
        { q: { q: 'Why use DIVIDE instead of the / sign?', opts: ['It is faster', 'It returns blank instead of an error when the bottom number is zero', 'The / sign does not exist in DAX'], ans: 1 } },
        { h: 'Measures can use other measures', code: 'Total Sales = SUM(Sales[Amount])\nTotal Qty   = SUM(Sales[Qty])\nAvg Price   = DIVIDE([Total Sales], [Total Qty])',
          tip: 'Write measure names in square brackets with no table name: [Total Sales]. Write columns with their table: Sales[Amount]. Anyone reading can tell them apart.' }
      ] },
    { kind: 'learn', t: 'Playground', title: 'Practice: write aggregations',
      lead: 'The playground runs DAX on the 27-row bakery table. Change the formula, press Run, and switch the rows between City, Category and Day.',
      code: 'Avg Sale   = AVERAGE(Sales[Amount])\nRows       = COUNTROWS(Sales)\nBiggest    = MAX(Sales[Amount])\nCategories = DISTINCTCOUNT(Sales[Category])',
      play: 'Avg Sale = AVERAGE(Sales[Amount])',
      poll: { id: 'd2m3-avg', q: 'Pune\'s Avg Sale is about ₹806 and its row count is 9. What is Pune\'s Total Sales?', opts: ['About ₹806', 'About ₹7,250', 'About ₹9'], ans: 1, why: 'Average × count = total: 805.6 × 9 ≈ 7,250.' },
      check: { q: 'Load bakery_sales_clean.csv in Desktop (or use your Day 1 file). Create Avg Sale = AVERAGE(Sales[Amount]). What is Pune\'s Avg Sale? One decimal place.', ans: 805.6, tol: 0.1, hint: 'Pune has 9 rows totalling ₹7,250. Make sure you used AVERAGE on Amount, not Qty.', unit: '₹' } },
    { kind: 'task', t: 'Try it', title: 'Build a set of core measures', mins: 15,
      lead: 'Back to the full-year file.',
      files: YEAR,
      code: 'Total Qty      = SUM(Sales[Qty])\nAvg Price      = DIVIDE([Total Sales], [Total Qty])\nSales Rows     = COUNTROWS(Sales)\nProducts Sold  = DISTINCTCOUNT(Sales[ProductID])',
      todo: [
        'Create the four measures shown below (Total Sales you already have).',
        'Format Avg Price as a decimal with 2 places.',
        'Make **Card** visuals for Total Sales, Total Qty and Avg Price.',
        'Make a table with Products[Product], [Total Qty] and [Avg Price]. Do the prices match products.csv?'],
      check: { q: 'What is Total Qty for the whole year?', ans: 148852, tol: 0, hint: 'Use SUM on Qty, not COUNT. Make sure no slicer or filter is applied.', unit: '' } },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: core DAX',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Which counts rows in a table?', opts: ['COUNTROWS', 'SUM', 'DISTINCTCOUNT'], ans: 0 },
        { q: 'How do you refer to a measure inside another measure?', opts: ['[Total Sales]', 'Sales[Total Sales]()', 'MEASURE(Total Sales)'], ans: 0 },
        { q: 'DIVIDE([A], 0) returns…', opts: ['An error', 'Blank (or an alternate value you give)', 'Zero always'], ans: 1 },
        { q: 'Avg Price = Total Sales ÷ Total Qty. Total Sales is ₹9,575,300 and Total Qty is 148,852. Avg Price to the nearest rupee? (number)', ans: 64, tol: 0.5, unit: '₹', why: '9,575,300 ÷ 148,852 ≈ 64.3.' },
        { q: 'Which function gives the largest value in a column?', opts: ['MAX', 'TOP', 'HIGH'], ans: 0 }
      ] }
  ]
};

const calc = {
  id: 'd2-calc', mins: 50, title: 'CALCULATE and filter context',
  summary: 'How each cell of a visual gets its own filters, and how CALCULATE changes them.',
  steps: [
    { kind: 'read', t: 'Filter context', title: 'Every cell is calculated with its own filters',
      lead: 'This is the single most important idea in DAX.',
      blocks: [
        { p: ['Put [Total Sales] in a matrix with City on rows. The Pune cell is calculated as if only Pune rows existed. The total row has no City filter, so it uses every row.', 'The filters a cell gets, from rows, columns, slicers, the filter pane and other visuals, are called its **filter context**.'] },
        { q: { q: 'A slicer is set to Cakes. In a table of Total Sales by City, what does the Pune row show?', opts: ['All of Pune\'s sales', 'Pune\'s cake sales', 'All cake sales'], ans: 1, why: 'The cell has two filters: City = Pune from the row and Category = Cakes from the slicer.' } },
        { q: { q: 'Why does the total row of a table not always equal what you expect from adding the rows?', opts: ['It is a bug', 'The total cell is calculated with its own filter context, not by adding the rows', 'Totals are rounded'], ans: 1, col: true,
          why: 'For sums the two match. For averages, distinct counts and ratios, the total is calculated afresh over all rows.' } }
      ] },
    { kind: 'read', t: 'CALCULATE', title: 'CALCULATE changes the filters, then calculates',
      lead: 'CALCULATE takes an expression and one or more filters.',
      blocks: [
        { code: 'Cake Sales =\nCALCULATE(\n    [Total Sales],\n    Products[Category] = "Cakes"\n)' },
        { ul: ['A filter like `Products[Category] = "Cakes"` **replaces** any existing filter on that column. In a row for Bread, Cake Sales still shows cakes.', 'Filters on other columns are kept. In the Pune row, Cake Sales shows Pune\'s cakes.', '`ALL(Table)` or `ALL(Table[Column])` **removes** filters, which is how you get a grand total to compare against.'] },
        { q: { q: 'Cake Sales sits in a matrix with Category on rows. What does the Drinks row show?', opts: ['Drinks sales', 'Cake sales', 'Blank'], ans: 1 } },
        { h: 'Share of total', code: '% of All Stores =\nDIVIDE(\n    [Total Sales],\n    CALCULATE([Total Sales], ALL(Stores))\n)' },
        { p: 'The bottom half removes every Stores filter, so each city is divided by the sales of all stores.' },
        { q: { q: 'In % of All Stores, why ALL(Stores) and not ALL(Sales)?', opts: ['ALL(Sales) would also remove product and date filters, not just the store filter', 'ALL(Sales) is not valid DAX', 'There is no difference'], ans: 0, col: true,
          why: 'You only want to ignore the store. A Category slicer should still apply to both halves.' } }
      ] },
    { kind: 'learn', t: 'Playground', title: 'Practice: CALCULATE in the playground',
      lead: 'Write a measure for drinks only. Switch the rows to Category to see the filter replace the row\'s own Category.',
      code: 'Drinks Sales =\nCALCULATE([Total Sales], Sales[Category] = "Drinks")\n\nShare of City =\nDIVIDE([Total Sales], CALCULATE([Total Sales], ALL(Sales[City])))',
      play: 'Drinks Sales = CALCULATE([Total Sales], Sales[Category] = "Drinks")',
      poll: { id: 'd2m4-share', q: 'Share of City by City: what does the total row show?', opts: ['100%', '0%', 'Blank'], ans: 0, why: 'At the total, the top and bottom are both all sales.' },
      check: { q: 'In the playground or in Desktop with the bakery file, what are Jaipur\'s Drinks Sales?', ans: 1320, tol: 0, hint: 'Jaipur drinks were 430, 440 and 450.', unit: '₹' } },
    { kind: 'task', t: 'Try it', title: 'CALCULATE on the full year', mins: 15,
      lead: 'Add filtered and share measures to your Day 2 practice file.',
      files: YEAR,
      code: 'Cake Sales =\nCALCULATE([Total Sales], Products[Category] = "Cakes")\n\n% of All Stores =\nDIVIDE([Total Sales], CALCULATE([Total Sales], ALL(Stores)))',
      todo: [
        'Create both measures shown below. Format % of All Stores as a percentage with 1 decimal.',
        'Table visual: Stores[City], [Total Sales], [Cake Sales], [% of All Stores].',
        'Add a slicer on Products[Category]. Pick Drinks and watch how each column changes.',
        'Clear the slicer before you answer.'],
      check: { q: 'With no slicer selected, what is Jaipur\'s % of All Stores? One decimal place.', ans: 25.1, tol: 0.1, hint: 'Jaipur\'s ₹2,401,300 divided by all stores\' ₹9,575,300.', unit: '%' } },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: CALCULATE',
      lead: 'Six questions. You need five right.', pass: 5,
      qs: [
        { q: 'Filter context comes from…', opts: ['Only slicers', 'Rows, columns, slicers, filters and other visuals', 'Only the formula'], ans: 1 },
        { q: 'A boolean filter in CALCULATE on a column…', opts: ['adds to the existing filter on that column', 'replaces the existing filter on that column'], ans: 1 },
        { q: 'Which removes filters?', opts: ['ALL', 'FILTER', 'SUM'], ans: 0 },
        { q: 'Cake Sales in the Pune row shows…', opts: ['Pune\'s cake sales', 'All cake sales', 'Pune\'s total sales'], ans: 0 },
        { q: 'Chennai\'s full-year sales are ₹3,765,190 of ₹9,575,300. Its % of All Stores, one decimal? (number)', ans: 39.3, tol: 0.1, unit: '%' },
        { q: 'With a Category slicer on Drinks, % of All Stores for Pune divides Pune\'s drinks by…', opts: ['All stores\' drinks', 'All stores\' sales of everything', 'Pune\'s total sales'], ans: 0, why: 'ALL(Stores) removes only the store filter. The Category filter stays.' }
      ] }
  ]
};

const time = {
  id: 'd2-time', mins: 45, title: 'Dates and time intelligence',
  summary: 'Build a date table and use it for year-to-date, previous month and month-on-month growth.',
  steps: [
    { kind: 'read', t: 'Date table', title: 'Time calculations need a proper date table',
      lead: 'A date table has one row for every day, with no gaps, plus columns to group by.',
      blocks: [
        { code: 'Date =\nADDCOLUMNS(\n    CALENDAR(DATE(2026, 1, 1), DATE(2026, 12, 31)),\n    "Year", YEAR([Date]),\n    "Month No", MONTH([Date]),\n    "Month", FORMAT([Date], "MMM"),\n    "Quarter", "Q" & QUARTER([Date])\n)' },
        { ol: ['Modeling › **New table** and paste the formula.', 'Table tools › **Mark as date table**, and pick the Date column.', 'In Model view, relate Date[Date] to Sales[Date] (one-to-many).', 'Select the Month column › **Sort by column** › Month No. Otherwise months sort alphabetically: Apr, Aug, Dec…'] },
        { q: { q: 'Why must the date table have every day, even days with no sales?', opts: ['To make the file bigger', 'Time functions step through dates and need a continuous range', 'Power BI requires 365 rows'], ans: 1 } },
        { q: { q: 'Your month axis shows Apr, Aug, Dec, Feb… How do you fix it?', opts: ['Rename the months', 'Sort the Month column by Month No', 'Use a pie chart'], ans: 1 } }
      ] },
    { kind: 'read', t: 'Time functions', title: 'Year to date, previous period and growth',
      lead: 'With a marked date table, DAX has ready-made time functions.',
      blocks: [
        { table: [['Measure', 'Formula'], ['Year to date', '`Sales YTD = TOTALYTD([Total Sales], \'Date\'[Date])`'], ['Previous month', '`Sales PM = CALCULATE([Total Sales], DATEADD(\'Date\'[Date], -1, MONTH))`'], ['Month-on-month %', '`MoM % = DIVIDE([Total Sales] - [Sales PM], [Sales PM])`'], ['Same period last year', '`Sales LY = CALCULATE([Total Sales], SAMEPERIODLASTYEAR(\'Date\'[Date]))`']] },
        { q: { q: 'In a table by month, what does Sales YTD show in the March row?', opts: ['March only', 'January to March added up', 'The whole year'], ans: 1 } },
        { q: { q: 'MoM % for January 2026 is blank. Why?', opts: ['A bug', 'There is no December 2025 data, so Sales PM is blank and DIVIDE returns blank', 'January has no sales'], ans: 1, col: true } },
        { tip: 'Always use the Date table\'s columns on axes and slicers, not Sales[Date]. Time functions rely on filters coming from the date table.' }
      ] },
    { kind: 'task', t: 'Try it', title: 'Add a date table and time measures', mins: 20,
      lead: 'Finish your Day 2 practice model.',
      files: YEAR,
      todo: [
        'Create the Date table from the first section, mark it as a date table, and relate Date[Date] to Sales[Date].',
        'Sort Date[Month] by Date[Month No].',
        'Create Sales YTD, Sales PM and MoM % from the second section. Format MoM % as a percentage.',
        'Table visual: Date[Month], [Total Sales], [Sales YTD], [Sales PM], [MoM %].',
        'Line chart: Date[Month] on the X-axis, [Total Sales] on the Y-axis.'],
      check: { q: 'What is Sales YTD in the June row?', ans: 4461290, tol: 0, hint: 'It should be January to June added up. If it equals June alone, the date table may not be marked or related.', unit: '₹' } },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: time intelligence',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Which function builds a table of dates between two dates?', opts: ['CALENDAR', 'DATEADD', 'TOTALYTD'], ans: 0 },
        { q: 'Which gives the same months a year earlier?', opts: ['SAMEPERIODLASTYEAR', 'PREVIOUSDAY', 'ALL'], ans: 0 },
        { q: 'November sales were ₹893,080 and December ₹949,530. December MoM %, one decimal? (number)', ans: 6.3, tol: 0.1, unit: '%', why: '(949,530 − 893,080) ÷ 893,080 ≈ 6.3%.' },
        { q: 'What must you do after creating the date table?', opts: ['Mark it as a date table and relate it to Sales', 'Hide the Sales table', 'Nothing'], ans: 0 },
        { q: 'Which column should go on a monthly chart axis?', opts: ['Date[Month] from the date table', 'Sales[Date]'], ans: 0 }
      ] }
  ]
};

export const D2 = {
  modules: [model, colMeasure, coreDax, calc, time],
  quiz: {
    id: 'd2-quiz', mins: 15, title: 'Day 2 quiz: model and calculate',
    summary: 'Ten questions across the whole of Day 2.',
    steps: [{ kind: 'quiz', t: 'Day 2 quiz', title: 'Day 2 quiz', lead: 'Ten questions from every Day 2 module. You need seven right.',
      qs: [
        { q: 'Sales with Qty and Amount is a…', opts: ['Fact table', 'Dimension table'], ans: 0 },
        { q: 'Filters flow from…', opts: ['the many side to the one side', 'the one side to the many side'], ans: 1 },
        { q: 'A label to use in a slicer should be a…', opts: ['Calculated column', 'Measure'], ans: 0 },
        { q: 'Which is safest for division?', opts: ['/', 'DIVIDE'], ans: 1 },
        { q: 'Which counts different values?', opts: ['COUNTROWS', 'DISTINCTCOUNT'], ans: 1 },
        { q: 'CALCULATE([Total Sales], Products[Category] = "Cakes") in the Bread row shows…', opts: ['Bread sales', 'Cake sales', 'Blank'], ans: 1 },
        { q: 'To compare a city with all stores, remove the store filter with…', opts: ['ALL(Stores)', 'SUM(Stores)', 'FILTER(Sales)'], ans: 0 },
        { q: 'Which measure adds up sales from 1 January to the current date in context?', opts: ['TOTALYTD', 'DATEADD', 'SAMEPERIODLASTYEAR'], ans: 0 },
        { q: 'Months sort Apr, Aug, Dec. The fix is…', opts: ['Sort by column: Month No', 'Rename months'], ans: 0 },
        { q: 'Pune\'s full-year Cake Sales are ₹1,349,850 of its ₹3,408,810 total. Cakes as % of Pune\'s sales, one decimal? (number)', ans: 39.6, tol: 0.1, unit: '%' }
      ] }]
  }
};
