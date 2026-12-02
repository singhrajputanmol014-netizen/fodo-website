// v56 public site: audit fixes. Static checks on the built pages and the files behind them, plus a browser check of the brand dialog and the short contact form.
// Run: node --no-warnings tests/v56-site.test.mjs   (run python3 scripts/build_pages.py first)
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), R = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log("PASS " + m); } else { fail++; console.log("FAIL " + m); } };
const home = R("index.html"), svc = R("services/seo/index.html"), contact = R("contact/index.html"), founding = R("founding-programme/index.html"), css = R("css/studio.css"), hdr = R("_headers"), mainjs = R("js/main.js"), forms = R("js/forms.js"), tail = R("js/boot-tail.js");

/* small defects */
ok(!/All \(20\)/.test(R("js/pages.js")) && /All \(\$\{D\.services\.length\}\)/.test(R("js/pages.js")), "services filter counts the real number of services");
ok(!/honeypot field/.test(contact) && !/needs a backend/.test(contact), "contact page carries no developer note");
ok(!/theme-glass\.css\?v=\d+c"/.test(home), "theme-glass.css version stamp has no stray letter");
ok(hdr.split("\n").every((l) => l.length < 2000), "every _headers line fits Cloudflare's 2,000 characters (the report-only CSP was dropped before)");
ok(/^\/\*\n  Content-Security-Policy-Report-Only: default-src 'self'/.test(hdr) && /report-uri \/api\/csp-report/.test(hdr.split("\n")[1]), "report-only CSP is still the first site-wide header and still reports");
ok(/\/assets\/fonts\/\*\n  Cache-Control: public, max-age=31536000, immutable/.test(hdr), "fonts are cached for a year");
ok(!/data-route="[a-z]+" href="#"/.test(home) && /data-route="audit" href="\.\/contact\/\?mode=audit"/.test(home), "CTAs carry their real link in the HTML (work without JavaScript)");
ok(/data-route="contact" href="\.\.\/\.\.\/contact\/"/.test(svc), "…also on a page two levels deep");
ok(!/>Reviews<\/a><a href="\$\{routes\.services\}"/.test(mainjs) && /routes\.reviews/.test(mainjs), "Reviews is out of the header (the page and its footer link stay)");
ok(!/reviews\//.test((home.match(/<noscript><nav[\s\S]*?<\/noscript>/) || [""])[0]), "…and out of the no-JavaScript header");
ok(/href="\.\/team\/">Meet our team</.test(home) && !/href="\.\/founders\/"/.test(home), "static footer links the team page");
ok(/id="form-h"[^>]*>Let's build something that grows\.<\/h1>/.test(contact) && /id="form-lead">Tell us what you need/.test(contact), "contact hero text is in the HTML (was empty until the script ran: layout shift, and an empty h1 without JavaScript)");
ok(/<title>Meet the FODO Team: Founders and Leadership \| FODO<\/title>/.test(R("team/index.html")), "team page has a full title");

/* speed */
ok((css.match(/@font-face\{font-family:"Inter Tight"/g) || []).length === 1 && /inter-tight-latin-wght-normal\.woff2/.test(css) && fs.statSync(path.join(ROOT, "assets/fonts/inter-tight-latin-wght-normal.woff2")).size < 60000, "one variable Inter Tight file replaces five static ones");
ok((home.match(/rel="preload"[^>]*as="font"/g) || []).length === 2 && /inter-tight-latin-wght-normal\.woff2" as="font"/.test(home), "two font preloads (serif + the variable sans)");
ok(/if\(chat\)addEventListener\("load"/.test(tail) && !/6000/.test(tail), "chatbot no longer loads by itself after 6 s");
ok(/#discovery\{min-height:/.test(css), "contact form box holds its height while the form loads (layout shift)");
ok([...home.matchAll(/<img[^>]*assets\/brands\/[^>]*>/g)].every((m) => /width="\d+" height="\d+"/.test(m[0])), "brand logos carry width and height");

/* one message on the home page */
ok(!/first 10 partner brands/.test(home) && /Now taking our first retainer partners/.test(home), "hero pill no longer says 'first 10 partner brands' next to 11 brand logos");
ok(!/Numbers should mean something/.test(home) && !/Selected work/.test(home) && !/id="services-strip"/.test(home), "home page is shorter: no placeholder numbers, no concept-study block, no 30-service marquee");
ok(/id="slots-open"/.test(home) && /data-founding-count hidden/.test(home) && /data-founding-open/.test(founding) && /data-founding-count hidden/.test(founding), "founding slot count is hidden until a partner has joined (main.js shows it then)");
ok(/querySelectorAll\("\[data-founding-count\]"\)\.forEach\(x=>\{x\.hidden=!\(C\.foundingSlotsTaken>0\)\}\)/.test(mainjs), "…main.js toggles it from the live numbers");

/* visuals */
const vis = ["paid-media", "seo", "content", "social", "brand", "automation", "web-cro", "tech-commerce", "standout"];
ok(vis.every((v) => [560, 960].every((w) => fs.existsSync(path.join(ROOT, `assets/visuals/${v}-${w}.webp`)))), "nine illustrations, two sizes each");
ok((home.match(/class="vis"/g) || []).length === 8 && [...home.matchAll(/<img class="vis"[^>]*>/g)].every((m) => /width="1152" height="864"/.test(m[0]) && /alt="Illustration: /.test(m[0]) && /loading="lazy"/.test(m[0])), "home: six pillar cards + two section images, each with size, alt and lazy loading");
/* v56.1: more Flow illustrations + one muted video loop */
ok(["ecommerce", "healthcare", "local-business", "personal-brands", "real-estate", "saas", "startups", "growth-lab", "founding", "pro", "growth-system"].every((v) => [560, 960].every((w) => fs.existsSync(path.join(ROOT, `assets/visuals/${v}-${w}.webp`)))), "eleven more illustrations, two sizes each");
ok(["industries/saas", "industries/healthcare", "growth-lab", "founding-programme", "become-a-pro"].every((p) => /<figure class="vis-banner reveal"><span class="vis-wrap vis-video" data-video="[^"]+"><img class="vis"[^>]*loading="lazy"/.test(R(p + "/index.html"))), "industry, Growth Lab, founding and Pro pages carry a banner illustration");
ok(/<figure class="af-fig reveal vis-video" data-video="assets\/video\/standout-hd\.mp4\?h=[0-9a-f]{8}"><img class="vis"/.test(home) && !/<video/.test(home) && /js\/boot-tail\.js/.test(home) && /vis-video\.js/.test(R("js/boot-tail.js")), "home: the standout figure is an image in the HTML; the loop is attached by script only (boot-tail loads js/vis-video.js where needed)");
/* v56.2: every illustration has its own Flow loop */
const LOOPS = ["paid-media", "seo", "content", "social", "brand", "automation", "web-cro", "tech-commerce", "ecommerce", "healthcare", "local-business", "personal-brands", "real-estate", "saas", "startups", "growth-lab", "founding", "pro", "growth-system"];
ok(LOOPS.concat("standout").every((k) => { const f = path.join(ROOT, `assets/video/${k}-hd.mp4`); return fs.existsSync(f) && fs.statSync(f).size > 900000 && fs.statSync(f).size < 7000000; }) && !/assets\/video\/[a-z-]+-(560|800)\.mp4|\.webm"/.test(home + svc), "v56.3: 20 HD loops (960x720, 0.9 to 7 MB each); pages never reference the old low-bitrate 560 / 800 files");
ok((home.match(/class="vis-wrap vis-video" data-video="assets\/video\/[a-z-]+-hd\.mp4\?h=[0-9a-f]{8}"/g) || []).length === 7 && /<figure class="vis-banner reveal"><span class="vis-wrap vis-video" data-video="assets\/video\/growth-system-hd\.mp4\?h=[0-9a-f]{8}"/.test(home), "home: the six pillar cards and the Growth System banner (7 wrappers) carry their HD loop");
ok(/<figure class="svx-fig vis-video" data-video="\.\.\/\.\.\/assets\/video\/seo-hd\.mp4\?h=[0-9a-f]{8}">/.test(svc) && ["industries/saas", "growth-lab", "founding-programme", "become-a-pro"].every((p) => /class="vis-wrap vis-video" data-video="[./]*assets\/video\/[a-z-]+-hd\.mp4\?h=[0-9a-f]{8}"/.test(R(p + "/index.html"))), "service, industry, Growth Lab, founding and Pro pages carry their loop");
ok(!/\.webm["?]/.test(home), "pages reference mp4 only (no webm source)");
ok(fs.readFileSync(path.join(ROOT, "assets/video/standout-hd.mp4")).subarray(4, 8).toString() === "ftyp", "the standout loop is a real mp4");
ok(/addEventListener\("change",load\)/.test(R("js/boot-tail.js")), "v56.5: the loop loader also starts when a small or minimised window becomes wide");
{ /* v56.4: the Growth System light only climbs: a 7 s forward loop with a crossfade, never played in reverse (ping-pong clips are 16 s) */
  const b = fs.readFileSync(path.join(ROOT, "assets/video/growth-system-hd.mp4")), i = b.indexOf("mvhd"), ver = b[i + 4], ts = ver ? b.readUInt32BE(i + 24) : b.readUInt32BE(i + 16), du = ver ? Number(b.readBigUInt64BE(i + 28)) : b.readUInt32BE(i + 20);
  ok(i > 0 && Math.abs(du / ts - 7) < 0.3, "growth-system loop runs forward only (7 s, not a 16 s ping-pong)"); }
ok(/prefers-reduced-motion: reduce/.test(R("js/vis-video.js")) && /min-width: 1024px/.test(R("js/vis-video.js")) && /saveData/.test(R("js/vis-video.js")) && /v\.muted = true/.test(R("js/vis-video.js")), "the loop plays only on wide screens, muted, never with reduced motion or Save-Data");
ok(/class="svx"/.test(svc) && /class="svx-side"/.test(svc) && /assets\/visuals\/seo-560\.webp/.test(svc) && /At a glance/.test(svc), "service page: article + side column with the pillar illustration");
ok(!fs.existsSync(path.join(ROOT, "assets/og")) && /og:image" content="https:\/\/www\.fodo\.co\.in\/assets\/og-fodo\.jpg"/.test(home) && /og-fodo\.jpg/.test(svc), "share image is the one FODO image everywhere (per-page cards were rejected)");

/* brands: logo click opens details */
const brands = ["abrakh", "agricul", "gpcgroup", "expocity", "flyscan", "asiadawn", "gausuch", "khushi", "jeevanshakti", "plann4u", "anteair"];
ok(brands.every((b) => new RegExp(`class="bb-btn" data-brand="${b}" aria-haspopup="dialog"`).test(home) && new RegExp(`id="bw-${b}" hidden`).test(home)), "every brand logo is a button with its own details block");
ok(/<dialog class="bw" id="brand-work"/.test(home) && /js\/brand-work\.js\?v=\d+" defer/.test(home) && !/Real work\. Live right now/.test(home) && !/rw-grid/.test(home), "details open in one dialog; the separate 'Real work' section is gone");
ok(["flyscan", "expocity", "agricul", "gausuch", "gpcgroup", "asiadawn"].every((b) => [640, 1200].every((w) => fs.existsSync(path.join(ROOT, `assets/work/${b}-${w}.webp`))) && new RegExp(`id="bw-${b}" hidden><a class="rw-shot" href="https://[^"]+" target="_blank" rel="noopener"`).test(home)), "six brands show a screenshot of their live site and link to it");
ok(["abrakh", "khushi", "jeevanshakti", "plann4u", "anteair"].every((b) => { const m = home.match(new RegExp(`id="bw-${b}" hidden>[\\s\\S]*?</div></div>`)); return m && !/href=/.test(m[0]); }), "the other five show name and logo only: no link, no claim");
ok(!/\d+\s*%|\d+x\b|ROAS|leads generated/i.test((home.match(/<dialog class="bw"[\s\S]*?<\/dialog>/) || [""])[0]), "no result numbers anywhere in the brand details");
ok((home.match(/bb-dup[^"]*"><button type="button" class="bb-btn" tabindex="-1"/g) || []).length === 11, "the marquee's duplicate logos are skipped by the keyboard");
ok(!/onclick=|<script>(?!\s*$)/.test((home.match(/<section class="bb"[\s\S]*?<\/section>/) || [""])[0]), "no inline handlers in the brand band (CSP)");

/* contact: short form by default */
ok(/:"contact", quick=mode==="contact"/.test(forms) && /name="message"/.test(forms) && /\?mode=audit/.test(forms) && /"Send message"/.test(forms), "plain /contact/ is a short message form; the 5-step audit form is one link away");

/* browser */
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
const posts = [];
const srv = http.createServer((q, s) => { let u = decodeURIComponent(q.url.split("?")[0]);
  if (u.startsWith("/api/")) { let b = ""; q.on("data", (c) => (b += c)); q.on("end", () => { if (q.method === "POST" && u === "/api/leads") posts.push(JSON.parse(b || "{}")); s.writeHead(200, { "content-type": "application/json" }); s.end(JSON.stringify(u === "/api/site-config" ? { ok: true, config: { foundingSlotsTotal: 10, foundingSlotsTaken: 0 } } : { ok: true })); }); return; }
  if (u.endsWith("/")) u += "index.html"; const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); });
await new Promise((r) => srv.listen(0, r)); const BASE = "http://localhost:" + srv.address().port;
let chromium; try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch (e) { console.log("SKIP browser checks (playwright not installed)"); }
if (chromium) { const b = await chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) { const c = await b.newContext({ viewport: { width: w, height: h } }); await c.addInitScript(() => { try { localStorage.setItem("fodo-consent", "{\"a\":0}"); sessionStorage.setItem("fodo-intro", "1"); } catch (e) {} });
    const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(String(e))); const loaded = []; p.on("request", (q) => loaded.push(q.url()));
    await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(1500);
    const r1 = await p.evaluate(() => { const d = document.getElementById("brand-work"); document.querySelector('.bb-btn[data-brand="gausuch"]').click(); const a = d.open && [...d.querySelectorAll(".bw-item:not([hidden])")].map((x) => x.id).join(); d.close(); document.querySelector('.bb-dup .bb-btn[data-brand="anteair"]').click(); const b2 = d.open && [...d.querySelectorAll(".bw-item:not([hidden])")].map((x) => x.id).join(); return [a, b2]; });
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    ok(r1[0] === "bw-gausuch" && r1[1] === "bw-anteair" && await p.evaluate(() => !document.getElementById("brand-work").open), `[${w}px] a logo click opens that brand only; the marquee copy works too; Esc closes`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) === 0 && !errs.length, `[${w}px] home: no sideways scroll, no script errors`);
    ok(await p.evaluate(() => document.querySelector("[data-founding-count]").hidden), `[${w}px] no '10 of 10 slots open' while nobody has joined`);
    await p.locator(".af-fig.vis-video").scrollIntoViewIfNeeded(); await p.waitForTimeout(2500);
    ok(await p.evaluate((wide) => { const f = document.querySelector(".af-fig.vis-video"), v = f.querySelector("video"); return wide ? !!v && f.classList.contains("playing") && v.muted && !v.paused : !document.querySelector(".vis-video video"); }, w === 1440), `[${w}px] ${w === 1440 ? "the standout loop plays muted on desktop" : "no video element is created on a phone"}`);
    await p.waitForTimeout(7000); ok(!loaded.some((u) => /\/js\/bot[^/]*\.js/.test(u) && !/bot-ph/.test(u)) && await p.evaluate(() => !!document.querySelector(".bot-fab")), `[${w}px] 8 s on the page: the Ask FODO button is there, the chatbot files are not downloaded`);
    await p.goto(BASE + "/contact/", { waitUntil: "load" }); await p.waitForSelector("#disc.quick");
    ok(await p.evaluate(() => document.querySelectorAll("#disc .step").length === 1 && !!document.querySelector('#disc [name="message"]') && document.documentElement.scrollWidth - innerWidth === 0), `[${w}px] contact: one-step form, fits the screen`);
    if (w === 1440) { await p.fill("#nm", "Test Person"); await p.fill("#ph", "9876543210"); await p.fill("#msg", "Need more enquiries"); await p.check('#disc [name="consent"]'); posts.length = 0; await p.click("#disc [data-submit]"); await p.waitForTimeout(1200);
      ok(posts.length === 1 && posts[0].mode === "contact" && posts[0].name === "Test Person" && posts[0].message === "Need more enquiries", "the short form posts name, phone and message to /api/leads as mode contact"); }
    await p.goto(BASE + "/contact/?mode=audit", { waitUntil: "load" }); await p.waitForSelector("#disc"); ok(await p.evaluate(() => document.querySelectorAll("#disc .step").length === 5 && !document.getElementById("disc").classList.contains("quick")), `[${w}px] ?mode=audit still shows the 5-step form`);
    await c.close(); }
  await b.close(); }
srv.close(); console.log(`\nv56 site: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
