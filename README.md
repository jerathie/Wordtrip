# Wordtrip

Vocabulary practice for English learners (from A2), framed as a trip with a travel buddy. Sister app of Grammar Gym. Hosted on Cloudflare Workers.

- `app/` – the app's source: `template.html` (styles), `data.js` + `data2.js` (Base Camp words), `app.js` (the app)
- `public/index.html` – the built app students use (`node build.js` builds it from `app/`)
- `public/manifest.webmanifest`, `public/sw.js`, `public/icons/` – install as an app, works offline
- `src/worker.js` – anonymous statistics API (`/api/classes`, `/api/step`, `/api/feedback`, `/api/stats`)
- `migrations/` – D1 database schema (`wordtrip-stats`)
- `wrangler.jsonc` – Cloudflare config: class list (`CLASSES`, keep it the same as in Grammar Gym) and the Grammar Gym address

## First setup (once)

1. `npx.cmd wrangler d1 create wordtrip-stats` – copy the `database_id` it prints into `wrangler.jsonc`.
2. `npx.cmd wrangler d1 migrations apply wordtrip-stats --remote`
3. `npx.cmd wrangler secret put STATS_KEY` – the password for the teacher page (can be the same as Grammar Gym's).
4. `npx.cmd wrangler deploy`

## Change and deploy

1. Edit the files in `app/`.
2. Build: `node build.js`
3. Deploy: `npx.cmd wrangler deploy` (Windows) / `npx wrangler deploy`.

## Links between the apps

Wordtrip links to Grammar Gym (`GRAMMAR_GYM` in `wrangler.jsonc`) and passes the student's class as `?cls=…`, so they don't have to choose it again. Grammar Gym does the same the other way round.

## Data protection

Progress stays in the student's browser. The server keeps daily totals per class, stop and game type, plus optional feedback text – no names, device IDs or typed answers. A class appears separately on the teacher page only after 5 steps.
