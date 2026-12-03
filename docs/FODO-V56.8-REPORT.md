# FODO v56.8: co-founder details and client logos removed from the site (3 December 2026)

The owner asked to remove every detail of Rohit Saini from the website, and every client reference (logos and work of the brands FODO has worked with: Agricul, GPC Group, Expocity Travels, Flyscan, Asia Dawn Bio Care, Gausuch Farms, ABRAKH, Khushi Studio, Jeevan Shakti Herbs, Plann4U, Ante Air Logistics).

## Rohit Saini: removed from
- Home: founders section (photo, name, "Rohit brings the systems side" paragraph), organisation JSON-LD (founder, sales contact point, Person node).
- About: title / description ("About FODO: Anmol Singh & Ravi Singh"), Person JSON-LD.
- Team: card, page description, AboutPage JSON-LD.
- Contact: the co-founder card (email, phone, WhatsApp, LinkedIn).
- `scripts/seo_config.py` (COFOUNDER_* constants, `cofounder_person()`), `scripts/seo_chunk.py`, `js/config.js` (`coFounder*` fields), `js/bot-kb.js` ("Who runs FODO?" answer now names Anmol Singh and Ravi Singh).
- Server text: Studio key email ("by Anmol Singh"), Instagram / Facebook DM bot prompt ("Anmol (founder) and the FODO team"), comments.

## Client logos and work: removed
- The "Brands we have worked with" band, the logo dialog with screenshots, and the "built for the brands above" line on the home page; `js/brand-work.js` is no longer loaded.
- Generator code removed (`REAL_WORK`, `_BW_OTHER`, `BRANDS`, `BRAND_BAND`); the site search index no longer lists any client.
- The old files (`assets/brands/*`, `assets/work/*`, `assets/founders/rohit.jpg`, `js/brand-work.js`) answer **404** through `functions/[[path]].js` + `_routes.json`, even while the files are still in the repository. Delete them from the repo when convenient.

## Not changed
- Admin access of rohit@fodo.co.in (a database row, not page content) and test fixtures that use that address as a sample admin.
- `CLAUDE.md` (internal handover, never served).

## Tests
- `tests/v56-site.test.mjs`: brand-band checks replaced by: no client logos / dialog / names on the home, about, team, contact, work pages or the search index; no Rohit details on those pages, in the config or the chatbot; the old files are private (404). 56 passed.
- `tests/v52.test.mjs`: key email says "by Anmol Singh" and no longer names Rohit. 203 passed.
- Also green: v5526 55, v508 52, v5-pages 668, v9-seo 137, v12-brand 11, `scripts/check.mjs` clean.
- `design-smoke` fails on the contact form "Next" button, unchanged since v56 made plain /contact/ a short form (not related to this change).
