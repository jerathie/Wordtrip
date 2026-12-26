# Wordtrip

Vocabulary app for English lessons (year 7 and up). Students travel along a line of stations; each station is a set of words or phrases.

- `app/content/*.js` – all words and phrases, one card per line (format explained in `city-guides.js`)
- `app/sets.js` – turns the lists into cards · `app/app.js` – the app · `app/style.css` – the look · `app/template.html` – the frame
- `node tests/check-content.js` checks all cards, `node build.js` builds `public/index.html`. Run both after every change and commit the result.
- `app/studio.js` – list editor, own lists, hand-ins, backup file, teacher studio (`#teacher`)
- `node build.js preview` also writes `preview.html`, which plays the server in memory (`app/preview-mock.js`, password: test)
- `src/worker.js` – anonymous totals, class lists, hand-ins, teacher studio (password: Cloudflare secret `STATS_KEY`)
- `migrations/` – database tables. New tables must exist before a new version goes live.

No accounts, no names, no device IDs, no typed answers. Only lists that students hand in are stored: words and a short code, deleted when used or after 30 days. Nothing is loaded from other servers.

Font: Cabin (SIL Open Font License, `public/fonts/OFL.txt`). QR codes: qrcode-generator by Kazuhiko Arase (MIT).
