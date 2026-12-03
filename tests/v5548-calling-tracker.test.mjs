// v55.48 Calling tracker: call leads from your own SIM, log calls, follow-ups.
// Run: node --no-warnings tests/v5548-calling-tracker.test.mjs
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

const ipv = (await LP("import-preview", { text: "Business,Contact person,Phone,City,Email\nAsha Dental,Dr Asha,98110 00001,Delhi,asha@ashadental.in\nBlue Cafe,Ravi,+91 98110 00002,Gurgaon,\nNo Phone Co,Meera,,Noida,meera@nophone.in\nLand Line,Sam,011-41234567,Delhi," })).j;
await LP("import", { rows: ipv.rows, tag: "Call test" });
ok(LI.dialNumber("98110 00001") === "+919811000001" && LI.dialNumber("+44 20 7946 0958") === "+442079460958" && LI.dialNumber("09811000001") === "+919811000001" && LI.dialNumber("123") === "", "10-digit Indian mobiles get +91, other numbers keep their own code, junk is refused");
let r = (await LP("calls")).j;
ok(r.ok && r.total === 4 && r.stats.leads === 4 && r.stats.today === 0 && r.stats.due === 0 && r.stats.won === 0 && r.outcomes.length === 8, "calling list shows every lead with zeroed stats and the 8 outcomes");
const A = r.leads.find((x) => x.name === "Asha Dental"), Bc = r.leads.find((x) => x.name === "Blue Cafe"), NP = r.leads.find((x) => x.name === "No Phone Co");
ok(A.dial === "+919811000001" && A.wa === "919811000001" && !NP.dial, "each lead carries a dialable number and a WhatsApp number when it has a phone");
r = (await LP("calls?phone=has")).j; ok(r.total === 3 && !r.leads.some((x) => x.name === "No Phone Co"), "Has phone filter");
r = (await LP("calls?phone=none")).j; ok(r.total === 1 && r.leads[0].name === "No Phone Co", "Needs phone filter");
r = (await LP("calls?q=98110%2000002")).j; ok(r.total === 1 && r.leads[0].name === "Blue Cafe", "search by phone number");
r = (await LP("calls?q=dr%20asha")).j; ok(r.total === 1 && r.leads[0].name === "Asha Dental", "search by contact name");

r = await LP("call/" + A.id, { outcome: "Maybe" }); ok(r.status === 400 && /outcome/i.test(r.j.reason), "an unknown outcome is refused");
r = await LP("call/" + A.id, { outcome: "Connected", follow_up: "next week" }); ok(r.status === 400, "a bad follow-up date is refused");
r = await LP("call/" + A.id, { outcome: "Connected", at: new Date(Date.now() + 86400000 * 3).toISOString() }); ok(r.status === 400, "a call in the future is refused");
r = await LP("call/LI-NOPE", { outcome: "Connected" }); ok(r.status === 404, "unknown lead");
const yest = LI.istToday(Date.now() - 86400000), tomo = LI.istToday(Date.now() + 86400000), today = LI.istToday();
r = (await LP("call/" + A.id, { outcome: "Callback requested", note: "Call after <b>5 pm</b>", follow_up: yest })).j;
ok(r.ok && r.calls.length === 1 && r.lead.call_status === "Callback requested" && r.lead.call_follow === yest && r.lead.calls === 1 && !/</.test(r.calls[0].note) && r.calls[0].by_email === "anmol@fodo.co.in", "a call is saved with outcome, cleaned note, follow-up and who logged it");
ok(q1("SELECT status FROM li_businesses WHERE id=?", A.id).status === "follow_up" && q1("SELECT channel, to_status FROM li_outreach WHERE business_id=? ORDER BY id DESC", A.id).channel === "call", "the lead moves to Follow-up required and the outreach history records the call");
r = (await LP("calls")).j; ok(r.stats.today === 1 && r.stats.due === 1 && r.leads.find((x) => x.id === A.id).due === true, "Calls today and Follow-ups due count it");
r = (await LP("calls?view=due")).j; ok(r.total === 1 && r.leads[0].id === A.id, "Due follow-ups view lists the overdue callback");
await LP("call/" + Bc.id, { outcome: "No answer", follow_up: tomo });
ok(q1("SELECT status FROM li_businesses WHERE id=?", Bc.id).status === "not_contacted", "No answer leaves the lead's status alone");
r = (await LP("calls?view=due")).j; ok(r.total === 1, "a follow-up dated tomorrow is not due yet");
r = (await LP("calls?outcome=No%20answer")).j; ok(r.total === 1 && r.leads[0].id === Bc.id, "filter by last outcome");
r = (await LP("calls?outcome=none")).j; ok(r.total === 2, "Not called yet filter");
r = (await LP("call/" + A.id, { outcome: "Won", note: "Signed", follow_up: "" })).j;
ok(r.lead.call_status === "Won" && !r.lead.call_follow && r.lead.calls === 2 && r.calls[0].outcome === "Won", "a later call replaces the outcome and an empty date closes the follow-up");
r = (await LP("calls")).j; ok(r.stats.won === 1 && r.stats.due === 0 && r.stats.today === 3 && q1("SELECT status FROM li_businesses WHERE id=?", A.id).status === "converted", "Won leads counted and the lead is Converted");
const wonCall = (await LP("call-history/" + A.id)).j.calls[0];
r = (await LP("call-delete/" + wonCall.id, {})).j; ok(r.ok && r.calls.length === 1 && r.lead.call_status === "Callback requested" && r.lead.call_follow === yest && r.lead.calls === 1, "deleting a call entry puts the lead back on its previous call");
r = (await LP("call-follow/" + A.id, { follow_up: "" })).j; ok(r.ok && !r.lead.call_follow, "a follow-up can be closed without logging a call");
r = (await LP("call-follow/" + A.id, { follow_up: today })).j; ok((await LP("calls?view=due")).j.total === 1, "a follow-up dated today is due");

r = await LP("call-add", {}); ok(r.status === 400, "Add lead needs a name");
r = await LP("call-add", { business: "Bad Num", phone: "12" }); ok(r.status === 400, "Add lead refuses a junk phone number");
r = (await LP("call-add", { business: "Chai Point", person: "Neha", phone: "9811000009", city: "Delhi", service: "SEO", notes: "Met at expo" })).j;
ok(r.ok && r.added && /^LI-/.test(r.id) && q1("SELECT source_ref, owner_name FROM li_businesses WHERE id=?", r.id).source_ref === "Calling tracker", "Add lead saves a real lead in Lead Intelligence");
const dup = (await LP("call-add", { business: "Chai Point 2", phone: "+91 98110 00009" })).j; ok(dup.ok && !dup.added && dup.id === r.id, "the same phone number is not added twice");
r = (await LP("calls?q=" + r.id)).j; ok(r.total === 1 && r.leads[0].name === "Chai Point", "the new lead is found by its ID");
r = (await LP("calls-export")).j; ok(r.ok && r.rows.length === 2 && r.rows[0].name && r.rows[0].outcome, "export lists every logged call with its lead");

ok((await LP("calls", undefined, "v")).status === 403 && (await LP("calls", undefined, "x")).status === 403 && (await LP("call/" + A.id, { outcome: "Won" }, "v")).status === 403, "viewers and outsiders cannot open or write the calling tracker");
ok((await LP("calls", undefined, "adm")).j.ok === true, "a Full-control admin can use it");
X("UPDATE li_businesses SET archived=1 WHERE id=?", Bc.id); KV.clear(); X("DELETE FROM li_kv");
r = (await LP("calls")).j; ok(!r.leads.some((x) => x.id === Bc.id), "archived leads leave the calling list");

const AJ = fs.readFileSync("js/admin.js", "utf8"), AC = fs.readFileSync("css/admin.css", "utf8"), SJ = fs.readFileSync("functions/_lib/schema.js", "utf8");
ok(/\["li-calls", "Calling tracker"/.test(AJ) && /"li-calls": liCalls/.test(AJ) && /\["li-calls", "Calling tracker"\], \["li-imports"/.test(AJ), "Calling tracker is in the admin menu, the router and the Lead Intelligence tabs");
ok(/href="tel:' \+ esc\(x\.dial\)/.test(AJ) && /ms-settings:mobile-devices-addphone-direct/.test(AJ) && /Copy number/.test(AJ), "Use my SIM offers Dial number, Copy number and Open Phone Link");
const CT = AJ.slice(AJ.indexOf("v55.48 Calling tracker"), AJ.indexOf("function liGate"));
ok(!/onclick=|onsubmit=|<script/.test(CT) && !/—/.test(CT) && !/\bworker/i.test(CT), "no inline handlers, long dashes or banned words in the page code");
ok(/\.ad-ct-kpis/.test(AC) && (+((SJ.match(/SCHEMA_VERSION = "([\d.]+)"/) || [])[1] || 0) >= 55.48), "styles shipped and the schema version was bumped for the new table");

console.log("\nv55.48 calling tracker: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
