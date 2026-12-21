# Data to decisions with Power BI: workshop platform

A learning platform for the 3-day Power BI workshop.

- **Learning is free and open.** Every learner who signs up can work through all three days at their own pace. Their progress is saved to their account.
- **Live sessions are added by an admin.** An admin creates a live session (a title, a learning day and a time) and adds learners to it. It appears on those learners' home page straight away. While the admin presents, added learners see a "Live now" banner and the polls on their screen, and their votes show on the presenter screen as they come in.

Each day is a mission for one client, Sweet Crumb Bakery:

| Day | Session | What learners do |
| --- | --- | --- |
| 1 | Can we trust this data? | Profile a messy export, clean it in a Power Query simulator, fix a broken query, write a data quality note |
| 2 | Which city gets the new cake oven? | Write DAX measures in a playground, prove answers in Power BI Desktop, fix a broken measure, recommend a city |
| 3 | Show Meera the answer | Pick the right visuals, write action titles, test a price change with a what-if, submit the final recommendation |

It is a plain static site: HTML, CSS and JavaScript modules, with no build step. Data is stored in [Supabase](https://supabase.com): accounts, learning progress, live sessions, who is added to them, and live poll votes.

## Try it without any setup

Open `index.html` through any local web server, for example `python3 -m http.server`, then visit http://localhost:8000. With no Supabase keys in `js/config.js`, the app runs in **demo mode**: everything is saved in your browser only, and the first account you create becomes the admin.

## Set up for real learners

### 1. Create the database (about 10 minutes)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste all of `supabase/schema.sql` and click **Run**.
3. In **Authentication > URL Configuration**, set **Site URL** to your site's address, for example `https://rasianaseem.github.io/power-bi/`.
4. Optional: in **Authentication > Providers > Email**, turn off **Confirm email** if you don't want learners to confirm their address before signing in.
5. In **Project settings > API**, copy the **Project URL** and the **anon public** key into `js/config.js`.

The anon key is designed to be public. The row-level security rules in `schema.sql` decide who can read and change what.

### 2. Deploy on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Each push to `main` deploys the site using `.github/workflows/pages.yml`.

GitHub Pages is free for public repositories. A private repository needs a paid GitHub plan. Netlify or Vercel can host a private repository for free instead: point them at this folder, with no build command.

### 3. Make yourself admin

Sign up in the app, then run this in the Supabase SQL Editor with your email:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Sign out and back in. You'll see **Admin**. From there you can make other trainers admins too.

## Running a workshop day

1. Share the site link. Learners create accounts and can start learning straight away.
2. In **Admin**, create a live session: give it a title, pick the learning day and set the time.
3. Tick the learners who should join, or click **Add everyone**. They see it on their home page immediately.
4. At session time, click **Present**. Move through the steps, open each poll, then reveal the answer. Learners click **Join** on their home page.
5. Click **End live session** when you finish. Learners carry on with the learning on their own.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | App shell |
| `css/app.css` | All styles |
| `js/config.js` | Supabase URL and key, workshop title |
| `js/app.js` | Sign-up, sign-in, home, admin and presenter screens |
| `js/player.js` | The learner's step-by-step session player |
| `js/sessions.js` | All learning content and data: edit this to change the missions |
| `js/intro.js` | Data and logic for the Intro mission's Power BI workflow playground |
| `js/engine.js` | The DAX playground interpreter |
| `js/store.js` | Data layer: Supabase or demo mode |
| `supabase/schema.sql` | Database tables and security rules |

## How the learning is organised

Each day has five self-study modules, a project (the Sweet Crumb mission) and a day quiz, about 4.75 hours of self-study plus a 90-minute live session. Module content lives in `js/content/day1.js`, `day2.js` and `day3.js`. Step kinds for modules: `read` (lesson sections with inline checks), `quiz` (scored, pass mark), `task` (Power BI Desktop steps with downloadable files from `data/` and an optional number check), plus the playgrounds. Practice files are in `data/`: the small bakery files for Day 1 and a full year (`sales_2026.csv`, `stores.csv`, `products.csv`) for Days 2 and 3.

## Adding a new learning day

Add an object to `SESSIONS` in `js/sessions.js`. Step kinds available: `brief`, `profile`, `pq`, `learn`, `fix`, `chart`, `titles`, `whatif`, `decide`, and for the Intro mission `concept`, `sort`, `order` and `flow` (the workflow playground). Give a mission a `label` (like `'Intro'`) to show that instead of "Day N". Copy an existing step and change its text. The id is free text: no database change is needed. It appears for every learner, and in the admin's list of days for new live sessions.
