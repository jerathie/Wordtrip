# Wordtrip

Vocabulary app for English lessons (year 7 and up). Students travel along a line of stations; each station is a set of words or phrases.

- `app/content/*.js` – all words and phrases, one card per line (format explained in `city-guides.js`)
- `app/sets.js` – turns the lists into cards · `app/app.js` – the app · `app/style.css` – the look · `app/template.html` – the frame
- `node tests/check-content.js` checks all cards, `node build.js` builds `public/index.html`. Run both after every change and commit the result.
- `src/worker.js` – anonymous totals, class lists, teacher page (password: Cloudflare secret `STATS_KEY`)
- `migrations/` – database tables. New tables must exist before a new version goes live.

No accounts, no names, no device IDs, no typed answers. Nothing is loaded from other servers.

Font: Cabin (SIL Open Font License, `public/fonts/OFL.txt`). QR codes: qrcode-generator by Kazuhiko Arase (MIT).
