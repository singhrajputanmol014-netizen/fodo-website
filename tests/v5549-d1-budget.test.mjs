// v55.49 fewer D1 rows read and written: cached counts, index-ordered pages, import write guard.
// Run: node --no-warnings tests/v5549-d1-budget.test.mjs
// Every outside service is mocked (no real network).
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { onRequest as account } from "../functions/api/account/[[path]].js";
import { onRequest as adminApi } from "../functions/api/admin/[[path]].js";


import * as LI from "../functions/_lib/leadintel.js";
import { onRequest as fileRoute } from "../functions/f/[token].js";
import { logConvo } from "../functions/_lib/botlog.js";
import { onRequestPost as chatPost, SYSTEM_PROMPT, turnHints, inventedPrice } from "../functions/api/chat.js";
import { _setLeadStore } from "../functions/_lib/metadm.js";
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + m); };
console.log = ((orig) => (...a) => { if (typeof a[0] === "string" && a[0].charAt(0) === "{" && !process.env.DBG) return; orig(...a); })(console.log);
console.error = () => {};
function d1() {
  const db = new DatabaseSync(":memory:");
  const st = (sql, a = []) => ({ bind: (...x) => st(sql, x.map((v) => v === undefined ? null : v)), run: async () => { const r = db.prepare(sql).run(...a); return { success: true, meta: { changes: Number(r.changes) } }; }, first: async () => db.prepare(sql).get(...a) || null, all: async () => ({ results: db.prepare(sql).all(...a) }), _x: () => db.prepare(sql).run(...a) });
  return { db, prepare: (s) => st(s), batch: async (l) => l.map((s) => (s._x(), { success: true })) };
}
const SITE = "https://www.fodo.co.in", jars = {};
const KV = new Map(), KVM = new Map(), CHAT_KV = { get: async (k) => (KV.has(k) ? KV.get(k) : null), put: async (k, v, o) => { KV.set(k, v); KVM.set(k, (o && o.metadata) || null); }, getWithMetadata: async (k) => ({ value: KV.has(k) ? KV.get(k) : null, metadata: KVM.get(k) || null }), delete: async (k) => { KV.delete(k); KVM.delete(k); } };
const env = { XRAY_DB: d1(), CHAT_KV, ACCOUNTS_ENABLED: "1", XRAY_TEST_MODE: "1", RESEND_API_KEY: "re_test_x", AI: { run: async (m, o) => ({ response: aiReply(o) }) } };
const q1 = (sql, ...a) => env.XRAY_DB.db.prepare(sql).get(...a), X = (sql, ...a) => env.XRAY_DB.db.prepare(sql).run(...a);
const call = async (path, body, who, o = {}) => {
  const h = path.indexOf("admin/") === 0 ? "admin" : "account", p = h === "admin" ? path.slice(6) : path;
  const req = new Request(SITE + "/api/" + h + "/" + p, { method: body !== undefined ? "POST" : "GET", headers: Object.assign({ origin: SITE, "cf-connecting-ip": "9.9.9.9" }, body !== undefined ? { "content-type": "application/json" } : {}, jars[who] ? { cookie: jars[who] } : {}), body: body === undefined ? undefined : JSON.stringify(body) });
  const r = await (h === "admin" ? adminApi : account)({ request: req, env, params: { path: p.split("?")[0].split("/").map(decodeURIComponent) }, waitUntil: () => {} });
  const sc = r.headers.get("set-cookie"); if (sc && h === "account") jars[who] = sc.split(";")[0];
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, j, t, h: r.headers };
};
/* ---- fixtures for mocked outside services (test data only, never shown on the site) ---- */
const mails = []; let placesCalls = 0, placesDown = false, serperOn = true, calls = [];
const SMILE = `<html><head><title>Smile Dental Clinic Dwarka | Dentist</title><meta name="viewport" content="width=device-width"></head><body><h1>Smile Dental</h1>
<a href="/contact-us">Contact</a> <a href="/about">About us</a> <a href="/team">Our team</a> <a href="/missing-page">Old offer</a>
<a href="https://www.instagram.com/smiledentaldwarka/">Instagram</a> <a href="https://wa.me/919800000001">WhatsApp us</a>
<p>Call <a href="tel:+91 98000 00001">+91 98000 00001</a></p><p>© 2019 Smile Dental</p></body></html>`;
const SMILE_CONTACT = `<html><body><form><input type="email"><textarea></textarea></form><a href="mailto:info@smiledental.in">info@smiledental.in</a> write to sales@smiledental.in <img src="logo@2x.png"></body></html>`;
const SMILE_ABOUT = `<html><body><p>Dr. Priya Sharma, Founder and chief dentist, started the clinic.</p><p>Founder: Dr. Priya Sharma</p><script type="application/ld+json">{"@type":"Dentist","name":"Smile Dental","founder":{"@type":"Person","name":"Priya Sharma"}}</script></body></html>`;
const SMILE_TEAM = `<html><body><p>Our Team</p><a href="https://www.linkedin.com/in/rahul-verma-xyz">Rahul Verma</a></body></html>`;
const PLACES = { places: [
  { id: "P1", displayName: { text: "Smile Dental Clinic" }, formattedAddress: "Sector 12, Dwarka, New Delhi", location: { latitude: 28.59, longitude: 77.04 }, types: ["dentist"], primaryTypeDisplayName: { text: "Dentist" }, businessStatus: "OPERATIONAL", googleMapsUri: "https://maps.google.com/?cid=1", rating: 4.6, userRatingCount: 212, nationalPhoneNumber: "098000 00001", internationalPhoneNumber: "+91 98000 00001", websiteUri: "https://smiledental.in/" },
  { id: "P2", displayName: { text: "Bright Teeth Care" }, formattedAddress: "Sector 6, Dwarka, New Delhi", location: { latitude: 28.58, longitude: 77.05 }, types: ["dentist"], primaryTypeDisplayName: { text: "Dentist" }, businessStatus: "OPERATIONAL", googleMapsUri: "https://maps.google.com/?cid=2", rating: 4.1, userRatingCount: 18, nationalPhoneNumber: "011 4000 0002", internationalPhoneNumber: "+91 11 4000 0002" },
  { id: "P3", displayName: { text: "Closed Dental" }, formattedAddress: "Sector 7, Dwarka", location: { latitude: 28.5, longitude: 77.0 }, businessStatus: "CLOSED_PERMANENTLY", googleMapsUri: "https://maps.google.com/?cid=3", rating: 3, userRatingCount: 4 },
] };
globalThis.fetch = async (u, o = {}) => { u = String(u); calls.push(u);
  if (/api\.resend\.com\/emails/.test(u)) { const b = JSON.parse(o.body); mails.push(b); return Response.json({ id: "re_" + mails.length }); }
  if (/places\.googleapis\.com/.test(u)) { placesCalls++; if (placesDown) return new Response("{}", { status: 403 }); return Response.json(PLACES); }
  if (/google\.serper\.dev/.test(u)) return Response.json({ organic: [{ title: "Amit Kumar - Founder - Bright Teeth Care | LinkedIn", link: "https://in.linkedin.com/in/amit-kumar-bt", snippet: "Founder at Bright Teeth Care, Dwarka" }, { title: "Neha Gupta - CEO - Some Other Company | LinkedIn", link: "https://in.linkedin.com/in/neha", snippet: "CEO at Other Co" }] });
  if (/cloudflare-dns\.com/.test(u)) return Response.json({ Answer: [{ type: 15, data: "10 mx.smiledental.in." }] });
  if (/linkedin\.com/.test(u)) throw new Error("LinkedIn must never be fetched");
  const m = u.match(/^https:\/\/smiledental\.in(\/[^?#]*)?/);
  if (m) { const p = m[1] || "/"; const H = { "/": SMILE, "/contact-us": SMILE_CONTACT, "/about": SMILE_ABOUT, "/team": SMILE_TEAM }[p];
    if (o.method === "HEAD") return new Response(null, { status: H ? 200 : 404 });
    return H ? new Response(H, { status: 200, headers: { "content-type": "text/html" } }) : new Response("nope", { status: 404, headers: { "content-type": "text/html" } }); }
  return new Response("{}", { status: 404 }); };
function aiReply(o) { const u = o.messages[1].content; if (/Say OK/.test(u)) return "OK"; if (/Observed problems/.test(u)) return "Summary based on the checks. Hypothesis: they may benefit from SEO."; return "Subject: A quick idea\n\nHi Priya, draft text. Anmol, FODO"; }
await call("test-login", { email: "anmol@fodo.co.in" }, "o");
await call("test-login", { email: "rohit@fodo.co.in" }, "adm");
await call("test-login", { email: "viewer@fodo.co.in" }, "v");
await call("test-login", { email: "random@gmail.com" }, "x");
X("CREATE TABLE IF NOT EXISTS acct_admins (email TEXT PRIMARY KEY, role TEXT, added_by TEXT, added_at TEXT)");
X("INSERT INTO acct_admins (email, role) VALUES ('rohit@fodo.co.in','admin'),('viewer@fodo.co.in','viewer')");
const LP = (p, b, who) => call("admin/li/" + p, b, who || "o");

const db = env.XRAY_DB.db; let csvT = "Business,Contact person,Phone,City,Email\n";
for (let i = 0; i < 600; i++) csvT += `Biz ${i},Person ${i},98${String(10000000 + i)},Delhi,owner${i}@biz${i}.in\n`;
const ip = (await LP("import-preview", { text: csvT })).j;
let r = (await LP("import", { rows: ip.rows.slice(0, 400), tag: "Budget" })).j; ok(r.ok && r.added.length === 400, "first chunk imported");
const w1 = await LI.writesToday(env); ok(w1 > 400, "the import counted the rows it wrote today (" + w1 + ")");
X("UPDATE li_businesses SET score = abs(random()) % 100 WHERE rowid % 3 = 0"); X("UPDATE li_businesses SET status='email_sent' WHERE rowid % 40 = 0"); X("DELETE FROM li_kv WHERE k LIKE 'li:c:%'");
const SQL = []; const op = env.XRAY_DB.prepare; env.XRAY_DB.prepare = (s) => { SQL.push(s); return op(s); };
const plan = (s) => db.prepare("EXPLAIN QUERY PLAN " + s).all(...Array((s.match(/\?\d+/g) || []).reduce((m, x) => Math.max(m, +x.slice(1)), 0)).fill("x")).map((x) => x.detail).join(" | ");
const pageSql = () => SQL.filter((s) => /^SELECT id,name,industry/.test(s)).pop(), counts = () => SQL.filter((s) => /SELECT COUNT\(\*\)[^]*FROM li_businesses/.test(s)).length;
SQL.length = 0; const a1 = (await LP("leads?limit=100&stage=open")).j, c1 = counts();
ok(a1.total === 390 && a1.stages.open === 390 && a1.stages.contacted === 10 && c1 === 2, "first open of Leads & clients counts once");
ok(/li_biz_score/.test(plan(pageSql())) && !/TEMP B-TREE/.test(plan(pageSql())), "the page reads leads in score order straight from the index, no sort of every lead");
ok(a1.leads.every((x, i) => i === 0 || (a1.leads[i - 1].score == null ? -1 : a1.leads[i - 1].score) >= (x.score == null ? -1 : x.score)) && a1.leads[0].score != null, "highest score first, unscored leads last, as before");
SQL.length = 0; const a2 = (await LP("leads?limit=100&stage=open")).j;
ok(counts() === 0 && a2.total === 390 && JSON.stringify(a2.leads.map((x) => x.id)) === JSON.stringify(a1.leads.map((x) => x.id)), "opening it again within 2 minutes runs no count and shows the same page");
const p2 = (await LP("leads?limit=100&stage=open&page=2")).j; ok(p2.leads.length === 100 && !p2.leads.some((x) => a1.leads.some((y) => y.id === x.id)), "page 2 has the next 100, none repeated");
SQL.length = 0; await LP("leads?limit=100&stage=open&sort=newest"); ok(/li_biz_arch_new/.test(plan(pageSql())) && !/TEMP B-TREE/.test(plan(pageSql())), "Newest also reads from an index");
SQL.length = 0; const ct = (await LP("leads?limit=100&stage=contacted&sort=updated")).j; ok(ct.total === 10 && ct.leads.length === 10 && /archived=\? AND status=\?/.test(plan(pageSql())), "Sent leads looks up only the contacted leads");
SQL.length = 0; const se = (await LP("leads?limit=100&stage=open&q=biz%2012")).j; ok(se.total > 0 && counts() >= 1, "a search is always counted fresh");
await LP("lead/" + a1.leads[0].id, { status: "replied" }); SQL.length = 0; const a3 = (await LP("leads?limit=100&stage=open")).j;
ok(a3.total === 389 && a3.stages.contacted === 11 && counts() === 2, "changing a lead drops the kept counts at once");
SQL.length = 0; const s1 = (await LP("stats")).j, n1 = SQL.length; SQL.length = 0; const s2 = (await LP("stats")).j;
ok(s1.ok && s1.totals.discovered === 400 && SQL.length < n1 / 3 && s2.totals.discovered === 400, "dashboard numbers are kept for 5 minutes (" + n1 + " statements, then " + SQL.length + ")");
SQL.length = 0; const i1 = (await LP("imports")).j; ok(i1.ok && i1.lists[0].total === 400 && i1.writes.used === w1 && i1.writes.cap === 70000, "Client databases shows today's import writes against the safe cap");
env.LI_WRITE_CAP = String(w1 + 500); r = await LP("import", { rows: ip.rows.slice(400, 600), tag: "Budget" });
ok(r.status === 429 && /5:30 am India time/.test(r.j.reason) && q1("SELECT COUNT(*) n FROM li_businesses").n === 400, "an import that would pass today's cap is refused before writing anything, with a plain reason");
env.LI_WRITE_CAP = "70000"; r = (await LP("import", { rows: ip.rows.slice(400, 600), tag: "Budget" })).j; ok(r.ok && r.added.length === 200 && (await LI.writesToday(env)) > w1, "under the cap the rest imports and is counted");
ok((await LP("imports")).j.lists[0].total === 600, "a new import refreshes the database cards at once");
const AJ = fs.readFileSync("js/admin.js", "utf8"); ok(/safe database row writes used/.test(AJ), "the page shows the import meter");

console.log("\nv55.49 D1 budget: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
