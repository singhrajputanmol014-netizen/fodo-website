// v56.7 every admin email has its own data: leads, calls, outreach, Client Emails, Bulk pitch, Email campaigns.
// anmol@fodo.co.in (the main owner) may view everyone's; nobody else sees or changes another email's rows.
// Run: node --no-warnings tests/v567-own-data.test.mjs
// Every outside service is mocked (no real network).
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { onRequest as account } from "../functions/api/account/[[path]].js";
import { onRequest as adminApi } from "../functions/api/admin/[[path]].js";


import * as LI from "../functions/_lib/leadintel.js";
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
const env = { XRAY_DB: d1(), CHAT_KV, ACCOUNTS_ENABLED: "1", XRAY_TEST_MODE: "1", RESEND_API_KEY: "re_test_x", AI: { run: async () => ({ response: "OK" }) } };
const q1 = (sql, ...a) => env.XRAY_DB.db.prepare(sql).get(...a), X = (sql, ...a) => env.XRAY_DB.db.prepare(sql).run(...a);
const call = async (path, body, who, o = {}) => {
  const h = path.indexOf("admin/") === 0 ? "admin" : "account", p = h === "admin" ? path.slice(6) : path;
  const req = new Request(SITE + "/api/" + h + "/" + p, { method: body !== undefined ? "POST" : "GET", headers: Object.assign({ origin: SITE, "cf-connecting-ip": "9.9.9.9" }, body !== undefined ? { "content-type": "application/json" } : {}, jars[who] ? { cookie: jars[who] } : {}, o.view != null ? { "x-fodo-view": o.view } : {}), body: body === undefined ? undefined : JSON.stringify(body) });
  const r = await (h === "admin" ? adminApi : account)({ request: req, env, params: { path: p.split("?")[0].split("/").map(decodeURIComponent) }, waitUntil: () => {} });
  const sc = r.headers.get("set-cookie"); if (sc && h === "account") jars[who] = sc.split(";")[0];
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, j, t, h: r.headers };
};
const mails = [];
globalThis.fetch = async (u, o = {}) => { u = String(u); if (/api\.resend\.com\/emails/.test(u)) { mails.push(JSON.parse(o.body)); return Response.json({ id: "re_" + mails.length }); } if (/cloudflare-dns\.com/.test(u)) return Response.json({ Answer: [{ type: 15, data: "10 mx.x." }] }); return new Response("{}", { status: 404 }); };
await call("test-login", { email: "anmol@fodo.co.in" }, "a");
await call("test-login", { email: "rohit@fodo.co.in" }, "r");
await call("test-login", { email: "singhrajputanmol014@gmail.com" }, "g");
await call("test-login", { email: "viewer@fodo.co.in" }, "v");
X("CREATE TABLE IF NOT EXISTS acct_admins (email TEXT PRIMARY KEY, role TEXT, added_by TEXT, added_at TEXT)");
X("INSERT INTO acct_admins (email, role) VALUES ('rohit@fodo.co.in','admin'),('viewer@fodo.co.in','viewer')");
const L = (p, b, who, view) => call("admin/li/" + p, b, who, view != null ? { view } : {});
const imp = async (who, text, tag) => { const pv = (await L("import-preview", { text }, who)).j; return (await L("import", { rows: pv.rows, tag }, who)).j; };

/* each email imports its own leads; the same phone number in two emails' lists is two separate leads */
const ia = await imp("a", "Business,Contact person,Phone,City,Email\nAnmol Dental,Dr A,98110 10001,Delhi,a1@anmoldental.in\nAnmol Cafe,Ravi,98110 10002,Delhi,", "Anmol list");
const ir = await imp("r", "Business,Contact person,Phone,City,Email\nRohit Gym,Vikas,98110 20001,Delhi,r1@rohitgym.in\nSame Shop,Sunil,98110 10002,Delhi,", "Rohit list");
const ig = await imp("g", "Business,Contact person,Phone,City\nGmail Salon,Neha,98110 30001,Noida", "Gmail list");
ok(ia.added.length === 2 && ir.added.length === 2 && ig.added.length === 1, "every email imports its own leads; a phone already in another email's list is added again, not matched (" + ir.added.length + ")");
const A1 = ia.added[0].id, A2 = ia.added[1].id, R1 = ir.added[0].id, G1 = ig.added[0].id;
ok(q1("SELECT owner_email FROM li_businesses WHERE id=?", A1).owner_email === "anmol@fodo.co.in" && q1("SELECT owner_email FROM li_businesses WHERE id=?", R1).owner_email === "rohit@fodo.co.in" && q1("SELECT owner_email FROM li_businesses WHERE id=?", G1).owner_email === "singhrajputanmol014@gmail.com", "each lead is stamped with the email that added it");
X("INSERT INTO li_businesses (id,name,phone,phone_key,status,archived,created_at,updated_at) VALUES ('LI-OLD1','Old Lead','9811040001','9811040001','not_contacted',0,'2026-01-01','2026-01-01')");

/* lists */
const ids = (j) => (j.leads || []).map((x) => x.id).sort().join(",");
const lr = (await L("leads", undefined, "r")).j, lg = (await L("leads", undefined, "g")).j, la = (await L("leads", undefined, "a")).j;
ok(lr.ok && lr.leads.length === 2 && lr.leads.every((x) => ir.added.some((y) => y.id === x.id)), "Rohit sees only his own 2 leads");
ok(lg.leads.length === 1 && lg.leads[0].id === G1, "the second owner email (gmail) sees only its own lead: it is not the main owner");
ok(la.leads.length === 6 && la.leads.some((x) => x.id === R1) && la.leads.some((x) => x.id === G1) && la.leads.some((x) => x.id === "LI-OLD1"), "the main owner sees every email's leads by default (all emails), including old leads with no owner");
ok(ids((await L("leads", undefined, "a", "rohit@fodo.co.in")).j) === [R1, ir.added[1].id].sort().join(","), "the main owner can view one email's data (Rohit's)");
const mine = (await L("leads", undefined, "a", "mine")).j; ok(mine.leads.length === 3 && mine.leads.every((x) => [A1, A2, "LI-OLD1"].indexOf(x.id) > -1), "Only mine: the main owner's own leads, old unowned leads count as his");
ok(ids((await L("leads", undefined, "r", "anmol@fodo.co.in")).j) === ids(lr) && ids((await L("leads", undefined, "r", "")).j) === ids(lr), "the view header is ignored for everyone except the main owner");

/* one lead: read and write */
const nf = async (p, b) => (await L(p, b, "r")).status;
ok(await nf("lead/" + A1) === 404 && await nf("call-history/" + A1) === 404, "Rohit cannot open the main owner's lead or its call history");
ok(await nf("call/" + A1, { outcome: "Connected" }) === 404 && await nf("lead/" + A1, { status: "dnc" }) === 404 && await nf("call-follow/" + A1, { follow_up: "" }) === 404, "Rohit cannot log a call, change status or follow-up on it");
ok(await nf("drafts/" + A1, { channel: "whatsapp" }) === 404 && await nf("sent/" + A1, { channel: "whatsapp" }) === 404 && await nf("replied/" + A1, { channel: "whatsapp" }) === 404 && await nf("email-send/" + A1, { test: true, subject: "x", blocks: {} }) === 404 && await nf("research/" + A1, {}) === 404, "nor draft, log a message, mark a reply, email or research it");
await L("bulk", { ids: [A1, A2], action: "archive" }, "r"); ok(q1("SELECT archived FROM li_businesses WHERE id=?", A1).archived === 0 && (await L("bulk", { ids: [A1], action: "delete" }, "r")).j.changed === 0 && q1("SELECT id FROM li_businesses WHERE id=?", A1), "bulk archive / delete skips leads that are not his");
ok((await L("lead/" + R1, undefined, "a")).j.ok && (await L("call/" + R1, { outcome: "Interested", duration: 30 }, "a")).j.ok, "the main owner can open and work on any email's lead");

/* calls */
const ca = (await L("call/" + A1, { outcome: "Connected", duration: 100, note: "anmol call" }, "a")).j, cr = (await L("call/" + R1, { outcome: "No answer", note: "rohit call" }, "r")).j;
await L("call-rec/" + ca.call_id, { file: "FODO-call_a.webm", mime: "audio/webm", bytes: 10, secs: 5 }, "a");
ok((await L("call-rec/" + ca.call_id, { file: "x.webm", mime: "audio/webm", bytes: 10, secs: 1 }, "r")).status === 404 && (await L("call-delete/" + ca.call_id, {}, "r")).status === 404 && q1("SELECT rec_file FROM li_calls WHERE id=?", ca.call_id).rec_file === "FODO-call_a.webm", "Rohit cannot relink or delete the main owner's call");
const clr = (await L("call-log?range=all", undefined, "r")).j, cla = (await L("call-log?range=all", undefined, "a")).j;
ok(clr.calls.length === 2 && clr.calls.every((c) => c.business_id === R1) && !clr.calls.some((c) => c.note === "anmol call") && clr.stats.calls === 2 && clr.stats.recs === 0, "Call log: Rohit sees only calls on his own leads (the main owner's call on his lead included, none on the main owner's leads)");
ok(cla.calls.length === 3 && cla.stats.recs === 1, "Call log: the main owner sees every call");
ok((await L("calls", undefined, "r")).j.leads.length === 2 && (await L("calls", undefined, "r")).j.stats.today === 2 && (await L("calls-export", undefined, "r")).j.rows.every((x) => x.id === R1 || ir.added.some((y) => y.id === x.id)), "Calling tracker list, counts and CSV export: only his");
await L("call/" + A2, { outcome: "Callback requested", follow_up: LI.istToday() }, "a");
const nx = (await L("call-next", undefined, "r")).j; ok(nx.lead && ir.added.some((y) => y.id === nx.lead.id), "Call next lead picks only from his own list, never the main owner's due follow-up");
ok((await L("call-next", undefined, "a", "mine")).j.lead.id === A2, "the main owner's next lead comes from his own list");

/* dashboards, lists of lists, logs */
const sr = (await L("stats", undefined, "r")).j; ok(sr.totals.discovered === 2, "dashboard numbers count only his leads");
const sa = (await L("stats", undefined, "a")).j; ok(sa.totals.discovered === 6, "the main owner's dashboard counts everyone (all emails)");
ok((await L("imports", undefined, "r")).j.lists.map((x) => x.list).join() === "Rohit list" && (await L("imports", undefined, "g")).j.lists.map((x) => x.list).join() === "Gmail list", "Client databases: each email sees only its own lists");
ok(!(await L("activity", undefined, "r")).j.items.some((x) => x.business_id === A1 || /Anmol list/.test(x.detail)), "activity log: nothing from other emails");
ok((await L("export", undefined, "r")).j.rows.length === 2 && (await L("sent-list", undefined, "r")).j.items.every((x) => ir.added.some((y) => y.id === x.id)), "export and Sent & replies: only his");
await L("jobs/save", { filters: { industry: "Gyms", city: "Delhi" }, name: "Anmol search" }, "a"); const jobId = q1("SELECT id FROM li_jobs WHERE name='Anmol search'").id;
ok(!(await L("jobs", undefined, "r")).j.jobs.length && (await L("jobs/" + jobId + "/delete", {}, "r")).j.ok && q1("SELECT id FROM li_jobs WHERE id=?", jobId), "saved searches: Rohit neither sees nor deletes the main owner's");

/* Client Emails */
const OR = (p, b, who, view) => call("admin/outreach" + (p ? "/" + p : ""), b, who, view != null ? { view } : {});
const rc = (await OR("clients", { name: "Rohit Client", email: "rc@client.in" }, "r")).j.client;
ok(rc && !(await OR("", undefined, "r")).j.clients.some((c) => c.id === "cl_shagun") && (await OR("", undefined, "r")).j.clients.length === 1, "Client Emails: Rohit sees only the client he added");
ok((await OR("", undefined, "a")).j.clients.some((c) => c.id === rc.id) && !(await OR("", undefined, "g")).j.clients.some((c) => c.id === rc.id), "the main owner sees it; the gmail owner email does not");
ok((await OR("clients", { id: "cl_shagun", name: "Hacked", email: "h@x.in" }, "r")).status === 404 && (await OR("send", { client_id: "cl_shagun", type: "proposal", test: true }, "r")).status === 404, "Rohit cannot edit or email the main owner's client");
const ts = (await OR("send", { client_id: rc.id, type: "custom", test: true, vars: {} }, "r"));
const anSend = q1("SELECT id FROM cm_sends WHERE owner_email='rohit@fodo.co.in' LIMIT 1");
ok(!(await OR("", undefined, "g")).j.sends.some((s) => anSend && s.id === anSend.id), "send log: other emails' sends are hidden");

/* Email campaigns (owners only) */
X("INSERT INTO camp_campaigns (id,name,subject,body,status,total,created_by,created_at,updated_at,owner_email) VALUES ('cpA','A camp','s','b','draft',0,'anmol@fodo.co.in','2026','2026','anmol@fodo.co.in'),('cpG','G camp','s','b','draft',0,'x','2026','2026','singhrajputanmol014@gmail.com')");
const CP = (p, b, who) => call("admin/campaigns" + (p ? "/" + p : ""), b, who);
ok((await CP("", undefined, "g")).j.items.map((c) => c.id).join() === "cpG" && (await CP("cpA", undefined, "g")).status === 404, "Email campaigns: the gmail owner email sees and opens only its own");
ok((await CP("", undefined, "a")).j.items.length === 2, "the main owner sees both");

/* who can choose whose data */
const da = (await call("admin/data-owners", undefined, "a")).j, dr = (await call("admin/data-owners", undefined, "r")).j;
ok(da.sup && da.emails.indexOf("rohit@fodo.co.in") > -1 && da.emails.indexOf("singhrajputanmol014@gmail.com") > -1 && dr.sup === false && dr.emails.join() === "rohit@fodo.co.in", "only the main owner gets the list of emails to switch between");

/* background jobs run each email's own auto email over its own leads */
const S = LI.scopeFor("rohit@fodo.co.in", "anmol@fodo.co.in"); ok(S.view === "rohit@fodo.co.in" && !S.sup && LI.scopeFor("anmol@fodo.co.in", "").view === null && LI.scopeFor("anmol@fodo.co.in", "evil' OR 1=1 --").view === null, "scope: the view header only works for the main owner and must be a real email");

/* static checks */
const SJ = fs.readFileSync("functions/_lib/schema.js", "utf8"), LJ = fs.readFileSync("functions/_lib/leadintel.js", "utf8"), OJ = fs.readFileSync("functions/_lib/outreach.js", "utf8"), CJ = fs.readFileSync("functions/_lib/campaigns.js", "utf8"), AJ = fs.readFileSync("js/admin.js", "utf8"), RJ = fs.readFileSync("functions/api/admin/[[path]].js", "utf8");
ok(/SCHEMA_VERSION = "56\.7"/.test(SJ) && /UPDATE li_businesses SET owner_email='anmol@fodo\.co\.in' WHERE owner_email IS NULL/.test(LJ) && /UPDATE cm_clients SET owner_email='anmol@fodo\.co\.in'/.test(OJ) && /UPDATE cm_pitch SET owner_email='anmol@fodo\.co\.in'/.test(OJ) && /UPDATE camp_campaigns SET owner_email='anmol@fodo\.co\.in'/.test(CJ), "migration: additive owner columns, everything from before belongs to anmol@fodo.co.in, schema version bumped");
ok(/\["li", "outreach", "pitch", "campaigns"\]\.indexOf\(p0\) > -1\) env = LI\.withScope\(env, scope\)/.test(RJ), "the admin router scopes Lead Intelligence, Client Emails, Bulk pitch and Email campaigns");
ok(/"x-fodo-view"/.test(AJ) && /id="li-view"/.test(AJ) && /Showing only your own data/.test(AJ) && /"recdir:" \+ \(\(ME && ME\.email\)/.test(AJ), "admin page: view switch for the main owner, own-data note for others, recording folder kept per email");

console.log(`\nv56.7 own data: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
