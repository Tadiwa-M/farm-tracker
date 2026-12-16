# Farm tracker

A phone-first web app for the farm: sales, costs, broiler batches and workers' pay, all in USD.
The farm worker records entries; owners see profit and what each worker is owed.

## What's in here

```
supabase/schema.sql   tables, reports (views) and access rules; run once
web/                  the app: static files, no build step
  index.html, styles.css
  js/config.js        your Supabase URL and anon key go here
  js/supabase.js      database client
  js/auth.js          sign in with name + PIN, owner vs worker
  js/data.js          every database call in one place
  js/dom.js           small helpers for building screens and forms
  js/router.js        #/page routing, keeps workers off owner pages
  js/app.js           wires routes to screens
  js/views/           one file per screen
```

## Who sees what

| | Worker | Owner |
|---|---|---|
| Add sale, cost, deaths | yes | yes |
| See own entries | yes | all entries |
| Edit or delete entries | no | yes |
| Profit, batches, pay | no | yes |

The database enforces this (row level security), not just the screens.

## Setup (about 20 minutes)

1. **Supabase project:** done. Project "farm-tracker" in the YML organization, London region, free plan.
2. **Schema:** done. `supabase/schema.sql` is loaded, with three products: Green mealies (dozen), Tomatoes (crate), Broilers (bird). Supabase's security check reports no issues.
3. **Close sign-ups:** Authentication → Sign In / Providers → turn off "Allow new users to sign up".
   Strangers couldn't see anything anyway (no profile), but there's no reason to let them in.
4. **Create the people:** Authentication → Users → Add user, with "Auto confirm" ticked.
   Email is either a real address or `<name>@farm.local` (then they sign in with just the name), password is a 6-digit PIN. For example `mom@farm.local`, `worker@farm.local`, `swae@farm.local`.
5. **Give each person a role** in the SQL Editor:
   ```sql
   insert into profiles (id, display_name, role)
   select id, 'Mom', 'owner' from auth.users where email = 'mom@farm.local';
   insert into profiles (id, display_name, role)
   select id, 'Swae', 'owner' from auth.users where email = 'swae@farm.local';
   insert into profiles (id, display_name, role)
   select id, 'Worker', 'worker' from auth.users where email = 'worker@farm.local';
   ```
6. **Point the app at the project:** done. `web/js/config.js` holds the project URL and publishable key.
7. **Host the `web` folder:** the `gh-pages` branch of this repo holds it. Turn on GitHub Pages under
   Settings → Pages → Deploy from a branch → `gh-pages`, `/ (root)`. Pages on a private repo needs GitHub Pro.
   After changing anything in `web/`, publish it with:
   `git subtree split --prefix web -b gh-pages && git push origin gh-pages --force`
   To try it locally first: `cd web && python3 -m http.server 8000`, then open http://localhost:8000.
8. **On the worker's phone:** open the link, sign in, then browser menu → "Add to Home screen".

First things for the owner to enter: the three workers and their monthly pay (Workers & pay), and the current broiler batch (Broiler batches). Set default prices in the `products` table if you want the sale form to fill them in.

## How the numbers work

- **Profit by product** = sales minus costs tagged to that product (or to one of its broiler batches).
- **Net profit for the month** = all sales minus product costs, shared farm costs and wages paid.
  Shared costs are not split across products, because any split would be a guess.
- **Broilers** are best judged per batch: chick and feed costs come weeks before the birds sell,
  so a single month can look like a loss. The batch screen shows profit, mortality and cost per bird sold.
- **Pay owed** = monthly pay minus salary and advances recorded for the current month.

## Things to know

- Supabase pauses free projects after about a week with no activity. Daily entries keep it awake; if it pauses, restore it from the Supabase dashboard.
- The free plan's own backups can't be downloaded. Use "Download all … (CSV)" on Recent entries now and then.
- Changing the product list, categories or roles is a change to `schema.sql` (products are rows; cost categories are a check constraint).

## Tested so far

- `schema.sql` loaded and exercised on PostgreSQL 16 with a stand-in for Supabase auth: worker and owner access, the broiler-batch rule, and every report view.
- The JavaScript passes syntax and import checks, but has not yet been run in a browser against a live Supabase project.
