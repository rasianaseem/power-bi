// Day 1: get and clean data. Self-study modules and the end-of-day quiz.
// The Intro module and the Day 1 project live in sessions.js.

const tour = {
  id: 'd1-tour', mins: 40, title: 'Power BI tour and Get data',
  summary: 'Install Power BI Desktop, find your way around its views, and load your first file.',
  steps: [
    { kind: 'read', t: 'Meet Power BI', title: 'Power BI is three tools that work together',
      lead: 'You build in one place, share in another, and people read your reports wherever they are.',
      blocks: [
        { h: 'The three parts', ul: [
          '**Power BI Desktop**: a free Windows app. You connect to data, clean it, model it and build reports here. Most of this workshop happens in Desktop.',
          '**Power BI Service** (app.powerbi.com): the website where reports are published, shared, refreshed on a schedule and viewed in a browser.',
          '**Power BI Mobile**: phone and tablet apps for reading reports on the go.'] },
        { p: 'A typical flow: build a report in Desktop, save it as a **.pbix** file, publish it to the Service, and share it with your team.' },
        { q: { q: 'Where do you get the full set of tools to clean data, build a model and design a report?', opts: ['Power BI Desktop', 'Power BI Service', 'Power BI Mobile'], ans: 0,
          why: 'The Service can do a lot in the browser too, but Desktop has everything and needs no work account.' } },
        { h: 'The views in Desktop', p: 'The icons on the left edge of Desktop switch between views. Power Query opens in its own window.',
          table: [['Where', 'What you do there'], ['Report view', 'Build pages of visuals on a canvas'], ['Table view', 'See the rows and columns of each loaded table'], ['Model view', 'See tables as boxes and connect them with relationships'], ['Power Query Editor (Home › Transform data)', 'Clean and shape data before it loads']] },
        { q: { q: 'You want to connect a Sales table to a Products table. Which view do you open?', opts: ['Report view', 'Table view', 'Model view'], ans: 2,
          why: 'Relationships live in Model view. You can drag one column onto another to link them.' } }
      ] },
    { kind: 'read', t: 'Get data', title: 'Getting data in',
      lead: 'Power BI can connect to hundreds of sources. The steps are always the same: pick a connector, preview, then load or transform.',
      blocks: [
        { h: 'Connectors', p: 'Home › **Get data** lists connectors: Excel workbook, Text/CSV, SQL Server, SharePoint folder, Web, and many more. In this workshop you will mostly use **Text/CSV**.' },
        { h: 'Load or Transform data?', p: ['After you pick a file, the Navigator or preview window shows the first rows. You get two main buttons:', '**Load** puts the data straight into the model. **Transform Data** opens Power Query first so you can check and clean it.'],
          tip: 'Pick Transform Data whenever you have not seen the file before. Cleaning before loading saves trouble later.' },
        { q: { q: 'A CSV file has a title line above its column headers. In the preview, what should you click?', opts: ['Load', 'Transform Data'], ans: 1,
          why: 'The title line needs removing and the real headers need promoting. Both happen in Power Query.' } },
        { h: 'Import or DirectQuery', ul: [
          '**Import** copies the data into your .pbix file. Reports are fast, and you refresh to get new data. This is the default and what we use.',
          '**DirectQuery** leaves the data in the source and asks it each time someone uses a visual. Always current, but slower and with some limits.'] },
        { q: { q: 'Which mode keeps a copy of the data inside your .pbix file?', opts: ['Import', 'DirectQuery'], ans: 0,
          why: 'Import stores the data in the file. That is why a refresh is needed to see new rows.' } }
      ] },
    { kind: 'task', t: 'Try it', title: 'Install Desktop and load your first file', mins: 15,
      lead: 'Get set up and load the clean bakery file. If you are on a Mac, use app.powerbi.com with a work or school account, or ask your trainer.',
      files: ['bakery_sales_clean.csv'],
      todo: [
        'Install **Power BI Desktop** from the Microsoft Store (search "Power BI Desktop"), then open it.',
        'Home › **Get data** › **Text/CSV**, and choose `bakery_sales_clean.csv`.',
        'In the preview, check the columns look right, then click **Load**.',
        'Open **Table view** (the grid icon on the left) and look through the rows.',
        'Save the file as `Day1-practice.pbix`.'],
      check: { q: 'How many rows does the table have? Table view shows the count at the bottom left.', ans: 27, tol: 0, hint: 'Three cities × three categories × three days.', unit: '' },
      tips: ['If the Microsoft Store is blocked, download the installer from the Power BI website.', 'If Get data shows a long list, type CSV in its search box.'] },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: Power BI tour',
      lead: 'Five quick questions. You need four right to finish the module.',
      qs: [
        { q: 'What is a .pbix file?', opts: ['A Power BI Desktop report file', 'A CSV export', 'A Power Query script'], ans: 0, why: 'Desktop saves your data, model and report pages together in one .pbix file.' },
        { q: 'Where do people usually view and share published reports?', opts: ['Power BI Desktop', 'Power BI Service', 'Excel'], ans: 1, why: 'You publish to the Service, then share from there.' },
        { q: 'Which button lets you clean data before it loads?', opts: ['Load', 'Transform Data', 'Refresh'], ans: 1 },
        { q: 'With Import mode, how do you see new rows added to the source?', opts: ['They appear automatically every second', 'Refresh the data', 'Rebuild the report'], ans: 1, why: 'Import keeps a copy, so you refresh to update it.' },
        { q: 'Which view shows the rows and columns of a loaded table?', opts: ['Report view', 'Table view', 'Model view'], ans: 1 }
      ] }
  ]
};

const pqBasics = {
  id: 'd1-pq', mins: 45, title: 'Power Query basics',
  summary: 'How Power Query records cleaning steps, and how to profile data to spot problems before fixing them.',
  steps: [
    { kind: 'read', t: 'How it works', title: 'Power Query records every change as a step',
      lead: 'Power Query is the cleaning tool inside Power BI (and Excel). It never changes your source file. It writes down what you did and repeats it on every refresh.',
      blocks: [
        { h: 'Applied Steps', p: ['Each click in Power Query, such as removing a column or changing a type, adds a step to the **Applied Steps** list on the right. Behind each step is a line of a language called **M**.', 'When the source file changes next week, a refresh runs the same steps again on the new data. You clean once, and it stays clean.'] },
        { q: { q: 'Your source file gets new rows next week. What happens to your cleaning steps?', opts: ['You must redo them by hand', 'They run again on refresh', 'They are deleted'], ans: 1,
          why: 'Steps are a recipe. Refresh runs the recipe on whatever data the source has now.' } },
        { h: 'The Editor layout', ul: ['**Ribbon** at the top: Home, Transform, Add Column, View.', '**Queries pane** on the left: one query per table.', '**Formula bar**: the M code of the selected step. Turn it on under View › Formula Bar.', '**Data preview** in the middle.', '**Query Settings** on the right: the query name and Applied Steps.'] },
        { h: 'Working with steps', ul: ['Click a step to see the data as it was at that point.', 'The × next to a step deletes it. Steps after it may then break.', 'Right-click a step to rename it, so others understand your query.', 'Order matters: each step works on the result of the one before.'] },
        { q: { q: 'You delete the step that promoted headers. A later step that renames the "City" column now shows an error. Why?', opts: ['Power Query has a bug', 'Without that step, there is no column called City', 'Deleting steps always breaks queries'], ans: 1,
          why: 'Each step uses the result of the step before. Without promoted headers, the columns are still called Column1, Column2 and so on.' } }
      ] },
    { kind: 'read', t: 'Profile first', title: 'Look before you fix: data profiling',
      lead: 'Three options on the View tab show what is wrong with a column at a glance.',
      blocks: [
        { table: [['Option', 'What it shows'], ['Column quality', 'The share of Valid, Error and Empty values in each column'], ['Column distribution', 'How many distinct and unique values each column has, with a small chart'], ['Column profile', 'Full statistics and a value chart for the selected column']] },
        { tip: 'Profiling looks at the first 1,000 rows by default. Click "Column profiling based on top 1000 rows" in the status bar and switch to the entire data set.', tipTitle: 'Watch out' },
        { q: { q: 'Column quality says City is 100% valid, but Column distribution shows 9 distinct values for 3 cities. What does that suggest?', opts: ['Nothing is wrong', 'The same city is written in different ways', 'There are blank rows'], ans: 1, col: true,
          why: 'Valid only means "not an error and not empty". "Pune", " pune" and "PUNE" are all valid but different.' } },
        { h: 'Common problems to look for', ul: ['A title row above the headers', 'Headers that are still a data row', 'Blank rows', 'Extra spaces and mixed capitals in text', 'Typos in names', 'Numbers stored as text, such as "₹1,250"', 'Repeated rows'] },
        { q: { q: 'Which problem gives a wrong total without any error showing?', opts: ['Numbers stored as text', 'Duplicate rows', 'A title row'], ans: 1,
          why: 'Duplicates add the same sale twice. Nothing breaks, so nobody notices.' } }
      ] },
    { kind: 'profile', t: 'Playground', title: 'Practice: profile the messy export',
      lead: 'This is the raw Monday and Tuesday export from Sweet Crumb. Read the column quality and the preview, and find the problems.',
      poll: { id: 'd1m3-type', q: 'Which column will cause an error first if you change its type to Whole Number right away?', opts: ['Qty', 'Amount', 'Day'], ans: 1, why: 'Amount holds text like "₹1,250". The ₹ and the comma are not digits.' },
      check: { q: 'How many duplicate rows does the export have?', ans: 2, tol: 0, hint: 'Look for two rows next to each other that are exactly the same.', unit: '' } },
    { kind: 'task', t: 'Try it', title: 'Profile the raw file in Power Query', mins: 15,
      lead: 'Open the messy export in Power Query and turn on the profiling tools. You will clean it in the next module.',
      files: ['bakery_sales_mon_tue_raw.csv'],
      todo: [
        'In your Day 1 file: Home › **Get data** › **Text/CSV** › `bakery_sales_mon_tue_raw.csv` › **Transform Data**.',
        'Look at the Applied Steps Power Query added by itself (Source, maybe Promoted Headers and Changed Type). Click each one to see what it did.',
        'View tab: tick **Column quality**, **Column distribution** and **Column profile**.',
        'Switch profiling to **entire data set** in the status bar.',
        'Write down every problem you can see. You should find at least five kinds.',
        'Click **Close & Apply** later. For now, keep the editor open for the next module.'],
      tips: ['If Power Query promoted the title line as headers, that is normal. You will fix it in the next module.', 'If you cannot see Applied Steps, click View › Query Settings.'] },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: Power Query basics',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'Does Power Query change your original source file?', opts: ['Yes, it saves over it', 'No, it only changes the copy it loads'], ans: 1 },
        { q: 'Where do you see the list of changes made to a query?', opts: ['Applied Steps', 'Formula bar', 'Queries pane'], ans: 0 },
        { q: 'What language is behind each step?', opts: ['DAX', 'M', 'SQL'], ans: 1, why: 'Power Query uses M. DAX is for measures, which you meet on Day 2.' },
        { q: 'By default, profiling is based on…', opts: ['the whole table', 'the first 1,000 rows', 'a random sample'], ans: 1 },
        { q: 'Column quality shows 3% Error in Amount. What does that mean?', opts: ['3% of rows are blank', '3% of values could not be converted or calculated', 'The column is 3% duplicates'], ans: 1 }
      ] }
  ]
};

const cleaning = {
  id: 'd1-clean', mins: 50, title: 'Cleaning transformations',
  summary: 'The everyday Power Query transformations for rows, text, types and columns, practised in the browser and in Desktop.',
  steps: [
    { kind: 'read', t: 'Rows', title: 'Fix the rows: remove what does not belong',
      lead: 'Most row problems are fixed from the Home tab.',
      blocks: [
        { table: [['Transformation', 'Where', 'Use it for'], ['Remove Top Rows', 'Home › Remove Rows', 'Title lines above the headers'], ['Use First Row as Headers', 'Home', 'When the real headers are sitting in the first data row'], ['Remove Blank Rows', 'Home › Remove Rows', 'Empty rows between blocks of data'], ['Remove Duplicates', 'Home › Remove Rows', 'Rows that appear twice'], ['Filter', 'The arrow on a column header', 'Keeping only the rows you need']] },
        { tip: 'Remove Duplicates checks only the columns you have selected. Select all columns (Ctrl+A) to remove rows that are exactly the same.', tipTitle: 'Careful' },
        { q: { q: 'You select only the City column and click Remove Duplicates. What happens?', opts: ['Rows that are exact copies are removed', 'Only one row is kept for each city', 'Nothing changes'], ans: 1, col: true,
          why: 'It treats City alone as the thing that must be unique, so you lose most of your data. Select all columns first.' } }
      ] },
    { kind: 'read', t: 'Text and types', title: 'Fix the values: text and data types',
      lead: 'Text needs tidying before Power BI can group it, and numbers must be real numbers before they can be added up.',
      blocks: [
        { h: 'Text tools (Transform › Format and Replace Values)', ul: ['**Trim** removes spaces at the start and end.', '**Clean** removes hidden characters such as line breaks.', '**Capitalize Each Word** turns "pune" and "PUNE" into "Pune".', '**Replace Values** swaps one piece of text for another, such as "Chenai" for "Chennai", or "₹" for nothing.', '**Split Column** breaks "Pune-West" into two columns at the dash.'] },
        { q: { q: 'What does Trim remove from " pune  "?', opts: ['Every space, including ones between words', 'Spaces at the start and end only', 'Capital letters'], ans: 1 } },
        { h: 'Data types', p: ['The small icon left of each column name shows its type: **ABC** for text, **123** for whole number, **1.2** for decimal, a calendar for date.', 'Change a type with Transform › Data Type, or by clicking that icon. A value that cannot be converted becomes **Error**.'],
          tip: 'Set types after you have cleaned the text. Changing "₹1,250" to a number fails until the ₹ and comma are gone.' },
        { q: { q: 'Why does changing "₹1,250" to Whole Number give an Error?', opts: ['The number is too big', 'It still contains characters that are not digits', 'Whole Number cannot hold money'], ans: 1 } },
        { q: { q: 'Power Query added a "Changed Type" step by itself, and it turned your Amount column into errors. What is the best fix?', opts: ['Delete the column', 'Delete or move that step, clean the text first, then change the type', 'Replace errors with 0'], ans: 1, col: true,
          why: 'Replacing errors with 0 hides real sales. Fix the cause, then convert.' } }
      ] },
    { kind: 'read', t: 'Columns', title: 'Fix the columns: remove, rename and add',
      lead: 'Keep what you need, name it clearly, and add columns that make analysis easier.',
      blocks: [
        { ul: ['**Remove Columns** or **Remove Other Columns** (keep only the selected ones).', '**Rename**: double-click a header. Use names people understand, such as "Amount" not "amt_1".', '**Conditional Column** (Add Column tab): fill a value based on rules, such as "Big" when Amount is over 1,000, without writing code.', '**Column From Examples**: type what you want in a few rows and Power Query works out the rule.', '**Custom Column**: write an M formula when nothing else fits.'] },
        { q: { q: 'You want a "Size" column that says "Big" when Amount is over 1,000 and "Small" otherwise, without writing code. Which tool?', opts: ['Custom Column', 'Conditional Column', 'Split Column'], ans: 1 } },
        { q: { q: 'Should you remove the Day column because today\'s question is only about cities?', opts: ['Yes, remove everything not needed today', 'No, keep columns you are likely to need, such as dates'], ans: 1,
          why: 'Remove columns that are truly useless. Days and dates are almost always needed later for trends.' } }
      ] },
    { kind: 'pq', t: 'Playground', title: 'Practice: build the cleaning steps',
      lead: 'Add steps from the list until every check is green. The order matters, just like in Power Query. Try a wrong order on purpose to see what breaks.',
      poll: { id: 'd1m4-order', q: 'Which must come first?', opts: ['Change type of Amount', 'Remove ₹ and commas from Amount'], ans: 1, why: 'Conversion fails while the text still has non-digit characters.' } },
    { kind: 'task', t: 'Try it', title: 'Clean the raw file in Desktop', mins: 20,
      lead: 'Repeat what you did in the playground, in real Power Query. Use the raw query from the last module.',
      files: ['bakery_sales_mon_tue_raw.csv'],
      todo: [
        'Remove the title line and make sure the headers are Day, City, Category, Amount, Qty.',
        'Remove blank rows.',
        'City and Category: Trim, then Capitalize Each Word.',
        'Replace "Chenai" with "Chennai" in City.',
        'Amount: replace "₹" with nothing, then "," with nothing.',
        'Change Amount and Qty to Whole Number. Check there are no errors.',
        'Select all columns and Remove Duplicates.',
        'Rename the query **Sales** and click **Close & Apply**.'],
      check: { q: 'Put Amount on a Card visual. What is the total of Amount for Monday and Tuesday?', ans: 13420, tol: 0, hint: 'If your total is higher, you probably still have the duplicate rows. If the card shows a count, change it to Sum.', unit: '₹' },
      tips: ['If a step fails, click the steps above it one at a time to see where the data went wrong.', 'If Power Query added "Changed Type" before your cleaning, delete it and add your own type change at the end.'] },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: cleaning transformations',
      lead: 'Six questions. You need five right.', pass: 5,
      qs: [
        { q: 'Which transformation turns the first data row into column names?', opts: ['Remove Top Rows', 'Use First Row as Headers', 'Transpose'], ans: 1 },
        { q: 'Which tool fixes "CHENNAI " and "chennai" into "Chennai"?', opts: ['Trim then Capitalize Each Word', 'Remove Duplicates', 'Split Column'], ans: 0 },
        { q: 'You want to remove rows that are exactly the same. What do you select before Remove Duplicates?', opts: ['Only the first column', 'All columns', 'Nothing'], ans: 1 },
        { q: 'Which type icon means text?', opts: ['123', 'ABC', '1.2'], ans: 1 },
        { q: 'Where is Conditional Column?', opts: ['Home tab', 'Add Column tab', 'View tab'], ans: 1 },
        { q: 'Amount shows Error after a type change. What should you check first?', opts: ['Whether the text still has symbols like ₹ or commas', 'Whether the file is too big', 'Whether the column has a long name'], ans: 0 }
      ] }
  ]
};

const combine = {
  id: 'd1-combine', mins: 40, title: 'Append and merge',
  summary: 'Stack files with Append, look up extra columns with Merge, and pick the right join kind.',
  steps: [
    { kind: 'read', t: 'Append', title: 'Append stacks tables on top of each other',
      lead: 'Use Append when you have the same kind of data split across files, such as one file per day, month or shop.',
      blocks: [
        { p: ['Home › **Append Queries** adds the rows of a second table below the first. **Append Queries as New** keeps both originals and makes a third table.', 'Power Query matches columns **by name**. Columns with the same name line up; any other column is added and filled with null where it is missing.'] },
        { q: { q: 'Monday\'s file has a column "Amount" and Wednesday\'s has "amount". What happens when you append them?', opts: ['They line up as one column', 'You get two columns, each half full of nulls', 'The append fails with an error'], ans: 1, col: true,
          why: 'Names must match exactly, including capitals. Rename one of them before appending.' } },
        { tip: 'When a new file arrives every week, put them all in one folder and use Get data › **Folder** › Combine. Every new file in the folder is appended on refresh.' }
      ] },
    { kind: 'read', t: 'Merge', title: 'Merge adds columns from another table',
      lead: 'Merge works like VLOOKUP or XLOOKUP in Excel: find the matching row in another table and bring back its columns.',
      blocks: [
        { ol: ['Home › **Merge Queries**.', 'Pick the second table.', 'Click the matching column in each table, such as City in both.', 'Choose a **join kind** and click OK.', 'A new column appears showing "Table". Click the expand icon in its header and tick the columns you want.'] },
        { h: 'Join kinds', table: [['Join kind', 'Keeps'], ['Left outer (default)', 'All rows from the first table, plus matches from the second'], ['Inner', 'Only rows that match in both'], ['Full outer', 'All rows from both tables'], ['Left anti', 'Rows from the first table with no match in the second'], ['Right anti', 'Rows from the second table with no match in the first']] },
        { q: { q: 'You want to find sales rows whose city is missing from the stores list. Which join kind?', opts: ['Inner', 'Left anti', 'Full outer'], ans: 1 } },
        { q: { q: 'After merging, the new column just says "Table" in every row. What now?', opts: ['Delete it, the merge failed', 'Click the expand icon in its header and pick columns', 'Change its type to Text'], ans: 1 } }
      ] },
    { kind: 'sort', t: 'Playground', title: 'Practice: pick the join kind',
      lead: 'For each task, choose the join kind you would use in Merge Queries.',
      groups: ['Left outer', 'Inner', 'Full outer', 'Left anti'],
      notesTitle: 'Join kinds', notes: ['All of the first table, matches from the second', 'Only rows found in both', 'Everything from both', 'First-table rows with no match'],
      items: [
        { q: 'Add each store\'s manager to every sales row, keeping all sales.', ans: 0 },
        { q: 'List sales rows whose product is missing from the product list.', ans: 3 },
        { q: 'Keep only customers who appear in both the 2025 and 2026 lists.', ans: 1 },
        { q: 'Combine two staff lists so nobody from either list is lost.', ans: 2 },
        { q: 'Bring the price from Products into each sales row.', ans: 0 },
        { q: 'Find shops in the shop list that made no sales at all (Shops as the first table).', ans: 3 }
      ] },
    { kind: 'task', t: 'Try it', title: 'Append Wednesday and merge in the stores', mins: 15,
      lead: 'Finish the Sweet Crumb sales table: add Wednesday\'s rows, then bring in each store\'s region and manager.',
      files: ['bakery_sales_wed.csv', 'bakery_stores.csv'],
      todo: [
        'Load `bakery_sales_wed.csv` with **Transform Data**. Check its types match your Sales query (Amount and Qty as Whole Number).',
        'Select the Sales query. Home › **Append Queries** › Wednesday. You should now have 27 rows.',
        'Load `bakery_stores.csv`.',
        'Select Sales. Home › **Merge Queries** › Stores, match on **City**, join kind **Left outer**.',
        'Expand the new column and tick **Region** and **Manager** only. Untick "Use original column name as prefix".',
        'Close & Apply. Build a table visual with Region and Amount.'],
      check: { q: 'What is the total Amount for the West region?', ans: 7250, tol: 0, hint: 'West is Pune. If it is lower, Wednesday\'s rows may be missing; if blank, check the City spelling matches in both tables.', unit: '₹' },
      tips: ['If the merge finds no matches, check that City has no extra spaces in either table.', 'In Model view you may see the Stores query as its own table. That is fine.'] },
    { kind: 'quiz', t: 'Quiz', title: 'Quiz: append and merge',
      lead: 'Five questions. You need four right.',
      qs: [
        { q: 'You have twelve monthly files with the same columns. Which operation combines them?', opts: ['Merge', 'Append'], ans: 1 },
        { q: 'You need each sale\'s product price from a Products table. Which operation?', opts: ['Merge', 'Append'], ans: 0 },
        { q: 'Which join kind is the default in Merge Queries?', opts: ['Inner', 'Left outer', 'Full outer'], ans: 1 },
        { q: 'How does Append match columns?', opts: ['By position', 'By name', 'By type'], ans: 1 },
        { q: 'Which join keeps only rows that match in both tables?', opts: ['Inner', 'Left anti', 'Left outer'], ans: 0 }
      ] }
  ]
};

export const D1 = {
  modules: [tour, pqBasics, cleaning, combine],
  quiz: {
    id: 'd1-quiz', mins: 15, title: 'Day 1 quiz: get and clean data',
    summary: 'Ten questions across the whole of Day 1.',
    steps: [{ kind: 'quiz', t: 'Day 1 quiz', title: 'Day 1 quiz', lead: 'Ten questions from every Day 1 module. You need seven right. You can retry as often as you like.',
      qs: [
        { q: 'Which of these is an insight, not just information?', opts: ['Pune sold ₹2,970 of cakes', 'Jaipur\'s cake sales grew fastest of all cities', 'The file has 27 rows'], ans: 1 },
        { q: 'Which question is prescriptive?', opts: ['How much did we sell?', 'Why did sales drop?', 'Which city should get the oven?'], ans: 2 },
        { q: 'Which workflow stage comes straight after getting the data?', opts: ['Visualise', 'Clean and shape', 'Publish'], ans: 1 },
        { q: 'Which Desktop view is for relationships?', opts: ['Report view', 'Model view', 'Table view'], ans: 1 },
        { q: 'Power Query cleaning steps are re-run when…', opts: ['you refresh', 'you open Report view', 'you add a visual'], ans: 0 },
        { q: 'City shows 9 distinct values for 3 real cities. The likely fix is…', opts: ['Remove Duplicates', 'Trim and Capitalize Each Word', 'Change type to Text'], ans: 1 },
        { q: 'Which problem silently inflates totals?', opts: ['Duplicate rows', 'A title row', 'Amount as text'], ans: 0 },
        { q: 'Amount is "₹1,250". In which order do you fix it?', opts: ['Change type, then remove ₹ and commas', 'Remove ₹ and commas, then change type'], ans: 1 },
        { q: 'To add each store\'s manager to the sales rows, you use…', opts: ['Append', 'Merge with Left outer', 'Merge with Left anti'], ans: 1 },
        { q: 'After cleaning, the Mon–Tue bakery file totals ₹13,420. Adding Wednesday\'s ₹7,110 gives what total? (number)', ans: 20530, tol: 0, unit: '₹', why: '13,420 + 7,110 = 20,530.' }
      ] }]
  }
};
