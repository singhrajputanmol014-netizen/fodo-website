# FODO v56: public site audit fixes

2 December 2026. Follows the audit "FODO Website Audit · December 2026".

## What changed

### Home page
- **One message.** The hero pill said "Taking our first 10 partner brands" a few lines above 11 brand logos. It now reads "Now taking our first retainer partners", and the Founding Programme block explains the difference: the team has built for these brands; FODO as an agency is taking its first retainer partners.
- **Brands open their work.** The moving logo strip is unchanged. Each logo is now a button: a click opens that brand's details in a dialog (`<dialog id="brand-work">`, `js/brand-work.js`). Six brands (Flyscan, Expocity Travels, Agricul, Gausuch Farms, GPC Group, Asia Dawn Bio Care) show a screenshot of their live site, what the site is, and a "Visit live site" link. The other five (ABRAKH, Khushi Studio, Jeevan Shakti Herbs, Plann4U, Ante Air Logistics) show logo and name only until a screenshot and link are confirmed. No result numbers anywhere.
- **Illustrations.** Nine abstract images made for FODO in Google Flow (one per service pillar + one for "What are you afraid of?"), in `assets/visuals/` as 560 px and 960 px WebP, lazy-loaded with width, height and alt text. The visible Gemini mark is not on them (Google made it optional in August 2026; the invisible SynthID stays in the pixels).
- **Shorter.** Removed from the home page: the 30-service marquee and Delhi NCR block (one "All 30 services" button instead), the "Numbers should mean something" block of placeholder numbers, and the three concept-study cards. The founders block shows the three faces.
- **Founding slots.** "10 / 10 open" only says nobody has joined. The count (`[data-founding-count]`) is hidden while `foundingSlotsTaken` is 0 and appears by itself once Admin ▸ Website settings records the first partner. Until then the founding page says "Applications open".

### Service pages (30)
Two columns on wide screens: the article, and a sticky side column with the pillar illustration, "You get", "We track", Start a project, Book a Free Growth Audit. The second hero button is now the audit (it repeated "Start a conversation" before).

### Contact
- Plain `/contact/` is a short form: name, phone / WhatsApp, optional email, message, consent. It posts to `/api/leads` as `mode: "contact"`. The 5-step form stays for `?mode=audit` and `?mode=call`.
- The hero heading and lead are in the HTML (they were empty until the script ran).
- The developer note under the form is gone.

### Speed
| Page (Lighthouse mobile, local) | Before | After |
|---|---|---|
| Home performance | 83 | 92 |
| Home total blocking time | 350 ms | 110 ms |
| Contact performance | 87 | 94 |
| Contact layout shift (CLS) | 0.178 | 0 |
| Service page (SEO) performance | 94 | 97 |

- One variable Inter Tight file (45 KB) replaces five static files (about 110 KB when all load); two font preloads instead of three.
- The chatbot (about 270 KB) no longer downloads by itself after 6 seconds. The "Ask FODO" button is there at once; the bot loads on hover, focus, touch or click, or straight away when a chat is already open in the tab.
- Fonts cached for a year, illustrations / screenshots / logos for 30 days (`_headers`).
- Home page weight is about 47 KB higher than before because of the illustrations (lazy-loaded, below the first screen).

### Small defects
- Services filter said "All (20)"; it now counts the real number (30).
- `_headers`: the report-only CSP line was 2,188 characters, over Cloudflare's 2,000 limit, so Cloudflare dropped it. Hosts already covered by a wildcard in the same directive and the two localhost sources are left out; the line is under 2,000 and applies again.
- CTAs built with `data-route` had `href="#"` in the HTML; they now carry the real link (work without JavaScript).
- "Reviews" is out of the header while the reviews page has no reviews (the page and footer link stay).
- Cookie notice: a small card in the bottom-left corner on desktop instead of a bar across the hero.
- `theme-glass.css?v=…c` stamp typo, static footer `founders/` link (now `team/`), team page title, brand logo width / height.

## v56.1 (same day): more Flow visuals + one video loop
- 11 more illustrations in the same style (`assets/visuals/`): one banner at the top of each of the 7 industry pages (`IND_VIS`), Growth Lab, Founding Programme, Become a FODO Pro, and the Growth System section on the home page (`BANNER()`, `.vis-banner`, 4:3 source shown 2:1). Visible marks removed as before (these also carried a small round "AI" badge on two images; patched from neighbouring texture).
- One 8 s Flow video (Omni 1.2 Flash, 720p, one take, 24 credits) from the "standout" image: cropped to 4:3 so the mark is outside the frame, played forward then backward as a 16 s loop (`assets/video/standout-800.mp4` 486 KB, `.webm` 415 KB). `VIDEO_VIS()` keeps the `<img>` in the HTML; `js/vis-video.js` attaches the clip only on screens 1024 px and wider, with motion allowed and no Save-Data, when the figure comes into view; muted, paused off screen. Phones never download it.
- `_headers`: `/assets/video/*` cached 30 days. Tests: `tests/v56-site.test.mjs` now 54 checks (loop plays on desktop, no video element on a phone).

## Decided against / left as is
- **Per-page share images**: drawn, shown to the owner, rejected. Every page keeps `assets/og-fodo.jpg`.
- **Site-wide `X-Frame-Options`**: `tests/v35` forbids one because it would clash with the stricter headers on the Brain and admin paths. Not added.
- **Footer heading level** (h2 then h4): on phones the footer headings become accordion buttons, so `aria-level` is not allowed there. Left as before; Lighthouse accessibility stays 98.
- **3D background on phones**: already 3,600 points at about 30 fps with a capped pixel ratio. Not changed.
- **Chat button on phones** can still sit over a hero chip at some scroll positions (it is a fixed button).

## Files
`scripts/build_pages.py` (ROUTES, VIS, REAL_WORK, `_bw_item`, BRAND_BAND, HOME_SECTIONS, `home_rest`, FOUNDING_INNER, `svc_page`, contact, founding, `_csp_short`, `_headers`), `js/brand-work.js` (new), `js/forms.js`, `js/boot-tail.js`, `js/main.js`, `js/pages.js`, `css/studio.css` (v56 block, one `@font-face`), `assets/visuals/*` (18), `assets/work/*` (12), `assets/fonts/inter-tight-latin-wght-normal.woff2`, every generated page.

## Tests
- New: `tests/v56-site.test.mjs`, 47 checks (static + Chromium at 1440 px and 390 px: logo click, Esc, no sideways scroll, slot count hidden, chatbot not downloaded after 8 s, short form posts, audit form still 5 steps).
- Changed on purpose: `tests/v35.test.mjs` line 153 expected Save-Data / 2G visitors to be the only ones who load the bot on tap; now that is everyone.
- Passed: v56-site 47, v5 pages 668, v9 SEO 137, v35 34, v462 47, v508-csp 15, v51-csp 20, v34-site 17, v511 25, `scripts/check.mjs`.

## Only the owner can provide
GA4 ID and Meta Pixel ID (Admin ▸ Website settings), approved client reviews, written permission for result numbers, live link + screenshot approval for the five brands without details, real logo files for Plann4U and Ante Air Logistics, Google Business Profile / Clutch / GoodFirms listings, a "starts from" price, and Cloudflare ▸ Caching ▸ Browser Cache TTL set to "Respect existing headers".


## v56.2 (2 December 2026): a video loop for every illustration

- 19 new Flow clips (Omni 1.2 Flash, 720p, 8 s, one take each, 456 credits on the as0477274 account), one per illustration key: paid-media, seo, content, social, brand, automation, web-cro, tech-commerce, ecommerce, healthcare, local-business, personal-brands, real-estate, saas, startups, growth-lab, founding, pro, growth-system.
- Each clip is cropped to 960x720 at x=110 (Flow's sparkle and "AI" marks sit at x >= 1088, so they are cut off), played forward then backward (16 s seamless loop) and encoded twice: `assets/video/<k>-800.mp4` (under 700 KB) and `<k>-560.mp4` (under 340 KB). In two clips (saas, social) the model had copied the sparkle into the scene; it was painted out frame by frame and checked by eye.
- `assets/visuals/<k>-960.webp` / `-560.webp` are now the clip's first frame, so nothing jumps when the video starts.
- `VV()` in build_pages.py: home pillar cards (560), home Growth System banner (800), service sidebars (560), industry / Growth Lab / founding / Pro banners (800), standout figure (800). The image stays in the HTML; `js/vis-video.js` (loaded by `js/boot-tail.js` only at 1024 px and wider) adds a muted inline loop when the figure scrolls into view and pauses it off screen. Phones, `prefers-reduced-motion` and data saver get the image only.
- Pages reference mp4 only; `assets/video/standout-800.webm` is no longer used (the file stays in the repo, harmless).
- Tests: `tests/v56-site.test.mjs` 58 checks; v5-pages 668, v9-seo 137, v508-csp, v35 34, `scripts/check.mjs` all pass. Playwright: 1440 px home 8/8 loops playing, phone 0 videos, no horizontal overflow.


## v56.3 (2 December 2026): HD video loops

- The v56.2 loops were encoded small (800 px under 700 KB, 560 px under 340 KB, about 0.3 Mbps), and the home cards stretched the 560 file to about 760 px, so they looked blurry. The Flow sources are 1280x720 at 1.5 to 3 Mbps.
- Now one file per key, `assets/video/<k>-hd.mp4`: the full 960x720 crop (x=110, Flow's corner marks cut off), forward + reverse, H.264 High, CRF 20, preset slow, tune film. 20 files, 1.5 to 4 MB each, about 45 MB in total. Only the clips in view load, and only on screens 1024 px and wider.
- `VV()` points every illustration to its `-hd.mp4`. Pages no longer reference the old `-560.mp4`, `-800.mp4` and `standout-800.webm` files (delete them from the repo when convenient).
- At full resolution, three more clips showed a grey four-point star that the model had copied into the scene: standout (frames ~150 to 175), tech-commerce (frames ~6 to 16), paid-media (small stars in the dark background, and one on the outer ring around frames 44 to 78). These were painted out per frame: an inpaint for stars on dark backgrounds, and a motion-matched patch from a clean frame for the star on the ring. All 20 clips were then checked frame by frame (24 frames each, plus zoomed crops).
- The standout poster now matches its clip's first frame. The paid-media and tech-commerce posters were refreshed from the cleaned frames.
- Tests: v56-site 58 checks (updated for the HD files), v5-pages 668, v9-seo 137, v35 34, v508-csp 15, scripts/check.mjs. Playwright at 1440 px: 8/8 loops playing; at 390 px: 0 videos.


## v56.4 (2 December 2026): Growth System light only climbs

- The owner asked that the light on the Growth System stairs only goes up and never comes back down. `growth-system-hd.mp4` is now forward only: source frames 24 to 167, and the last 24 frames crossfade into the first 24, so the loop restarts without a jump. 168 frames, 7 s, about 1.1 MB. Its poster (`growth-system-960/560.webp`) is the new first frame. Every other clip stays forward + reverse.
- `/assets/video/*` is served with a 30-day cache, so `VV()` now adds `?h=<first 8 chars of the sha1 of the file>` to every `data-video` URL. When a clip changes, its URL changes, and the other clips stay cached.
- Tests: v56-site 59 checks (new: growth-system is a 7 s forward loop; URLs carry the hash), v5-pages 668, check.mjs.


## v56.5 (2 December 2026): loops also start after the window gets wider

- `js/boot-tail.js` decided only once, at page load, whether to load `js/vis-video.js` (screens 1024 px and wider). A page opened in a small, half-screen or minimised window then never got its loops, even after it was maximised. The loader now also listens to the media query and loads the script when the window becomes wide.
- JS only (`/js/*` is no-cache), no page rebuild. Tests: v56-site 60 checks; Playwright: at 800 px 0 videos, after resizing to 1440 px 8/8 playing.
