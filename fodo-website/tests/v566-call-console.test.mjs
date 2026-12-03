// v56.6 Call console: one-click Phone Link call, call timer, Call log, next lead, recordings saved on the caller's own computer.
// Run: node --no-warnings tests/v566-call-console.test.mjs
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
  const req = new Request(SITE + "/api/" + h + "/" + p, { method: body !== undefined ? "POST" : "GET", headers: Object.assign({ origin: SITE, "cf-connecting-ip": "9.9.9.9" }, body !== undefined ? { "content-type": "application/json" } : {}, jars[who] ? { cookie: jars[who] } : {}), body: body === undefined ? undefined : JSON.stringify(body) });
  const r = await (h === "admin" ? adminApi : account)({ request: req, env, params: { path: p.split("?")[0].split("/").map(decodeURIComponent) }, waitUntil: () => {} });
  const sc = r.headers.get("set-cookie"); if (sc && h === "account") jars[who] = sc.split(";")[0];
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, j, t, h: r.headers };
};
globalThis.fetch = async () => { throw new Error("no network in this test"); };
await call("test-login", { email: "anmol@fodo.co.in" }, "o");
await call("test-login", { email: "viewer@fodo.co.in" }, "v");
await call("test-login", { email: "random@gmail.com" }, "x");
X("CREATE TABLE IF NOT EXISTS acct_admins (email TEXT PRIMARY KEY, role TEXT, added_by TEXT, added_at TEXT)");
X("INSERT INTO acct_admins (email, role) VALUES ('viewer@fodo.co.in','viewer')");
const LP = (p, b, who) => call("admin/li/" + p, b, who || "o");
const ipv = (await LP("import-preview", { text: "Business,Contact person,Phone,City\nAsha Dental,Dr Asha,98110 00001,Delhi\nBlue Cafe,Ravi,+91 98110 00002,Gurgaon\nNo Phone Co,Meera,,Noida\nDone Co,Sita,98110 00004,Delhi" })).j;
await LP("import", { rows: ipv.rows, tag: "Console test" });
let r = (await LP("calls")).j; const L = {}; r.leads.forEach((x) => { L[x.name] = x; });
const A = L["Asha Dental"], B = L["Blue Cafe"], D = L["Done Co"];
X("UPDATE li_businesses SET status='dnc' WHERE id=?", D.id);

/* timed calls */
r = await LP("call/" + A.id, { outcome: "Connected", duration: -5 }); ok(r.status === 400 && /length/i.test(r.j.reason), "a negative call length is refused");
r = await LP("call/" + A.id, { outcome: "Connected", duration: 5 * 3600 }); ok(r.status === 400, "a call longer than 4 hours is refused");
const started = new Date(Date.now() - 300000).toISOString();
r = (await LP("call/" + A.id, { outcome: "Interested", note: "Wants SEO", duration: 272, started_at: started, dialed: "98110 00001" })).j;
ok(r.ok && Number.isInteger(r.call_id) && r.calls[0].duration === 272 && r.calls[0].dialed === "+919811000001" && r.calls[0].started_at === started, "a timed call saves its length, start time and the number dialled, and returns its id");
ok(r.talk === 272 && !r.calls[0].rec_file, "the lead's total talk time is returned and there is no recording yet");
const cid = r.call_id;
r = (await LP("call/" + A.id, { outcome: "No answer" })).j; ok(r.ok && !r.calls[0].duration && r.talk === 272, "a call logged by hand needs no length");

/* recording link: only the file name, size and length; no audio reaches the server */
r = await LP("call-rec/" + cid, { file: "../../etc/passwd.webm", mime: "audio/webm", bytes: 100, secs: 10 }); ok(r.status === 400, "a file name with a folder path is refused");
r = await LP("call-rec/" + cid, { file: "call.exe", mime: "audio/webm", bytes: 100, secs: 10 }); ok(r.status === 400, "a file that is not an audio recording is refused");
r = await LP("call-rec/" + cid, { file: "call.webm", mime: "video/webm", bytes: 100, secs: 10 }); ok(r.status === 400, "a non-audio type is refused");
r = await LP("call-rec/" + cid, { file: "call.webm", mime: "audio/webm", bytes: 0, secs: 10 }); ok(r.status === 400, "an empty recording is refused");
r = await LP("call-rec/99999", { file: "call.webm", mime: "audio/webm", bytes: 10, secs: 1 }); ok(r.status === 404, "an unknown call is refused");
const fname = "FODO-call_2026-12-03_15-04-05_Asha-Dental_919811000001.webm";
r = (await LP("call-rec/" + cid, { file: fname, mime: "audio/webm;codecs=opus", bytes: 812345, secs: 270, data: "QUJD" })).j;
ok(r.ok && r.saved && r.file === fname, "the recording's file name is linked to the call");
const row = q1("SELECT rec_file, rec_bytes, rec_mime, rec_secs FROM li_calls WHERE id=?", cid);
ok(row.rec_file === fname && row.rec_bytes === 812345 && row.rec_mime === "audio/webm" && row.rec_secs === 270, "the call keeps the file name, size, type and length");
ok(![...KV.keys()].some((k) => /callrec/.test(k)) && !JSON.stringify(q1("SELECT * FROM li_calls WHERE id=?", cid)).includes("QUJD"), "no audio is stored on the server, in KV or in the database");
r = (await LP("call-history/" + A.id)).j; ok(r.calls.find((c) => c.id === cid).rec_file === fname && r.calls.find((c) => c.id === cid).rec_secs === 270, "call history shows the linked recording");

/* Call log */
await LP("call/" + B.id, { outcome: "Callback requested", duration: 45, note: "Busy" });
r = (await LP("call-log")).j;
ok(r.ok && r.total === 3 && r.calls[0].name && r.calls.every((c) => c.name && c.business_id), "Call log lists every call with its lead's name");
ok(r.stats.calls === 3 && r.stats.leads === 2 && r.stats.talk === 317 && r.stats.recs === 1 && r.stats.reached === 2 && r.stats.rate === 67, "Call log totals: calls, leads, talk time, recordings, reached rate");
ok(r.stats.avg === 159, "average call counts only timed calls");
ok(r.calls.find((c) => c.business_id === A.id).lead_calls === 2 && r.calls[0].dial, "each row shows how many times the lead was called and the number to call back");
r = (await LP("call-log?rec=1")).j; ok(r.total === 1 && r.calls[0].rec_file === fname, "With recording filter");
r = (await LP("call-log?outcome=Callback%20requested")).j; ok(r.total === 1 && r.calls[0].business_id === B.id, "outcome filter");
r = (await LP("call-log?q=busy")).j; ok(r.total === 1, "search covers notes");
r = (await LP("call-log?q=asha")).j; ok(r.total === 2, "search covers the lead name");
r = (await LP("call-log?range=today")).j; ok(r.total === 3, "Today range");
X("UPDATE li_calls SET at=? WHERE id=?", new Date(Date.now() - 40 * 86400000).toISOString(), cid);
ok((await LP("call-log?range=30d")).j.total === 2 && (await LP("call-log?range=all")).j.total === 3, "older calls leave the 30 day view and stay in All time");
r = (await LP("call-log?by=anmol%40fodo.co.in&range=all")).j; ok(r.total === 3 && r.by.includes("anmol@fodo.co.in"), "Called by filter and list");

/* next lead */
r = (await LP("call/" + B.id, { outcome: "Callback requested", follow_up: LI.istToday() })).j;
r = (await LP("call-next")).j; ok(r.ok && r.lead && r.lead.id === B.id && r.why === "Follow-up due" && r.lead.dial, "Call next lead starts with a due follow-up");
const F = (await LP("call-add", { business: "Fresh Co", phone: "9811000077" })).j.id;
r = (await LP("call-next?skip=" + B.id)).j; ok(r.lead && r.lead.id === F && r.why === "Not called yet", "then a lead never called, never one without a phone or marked do-not-contact");
r = (await LP("call-next?skip=" + B.id + "," + (r.lead && r.lead.id))).j; ok(r.ok && r.lead === null, "no lead left: it says so");

/* delete and access */
r = (await LP("call-delete/" + cid, {})).j; ok(r.ok && !q1("SELECT id FROM li_calls WHERE id=?", cid), "a call with a linked recording can be deleted (the file on the computer is left alone)");
r = (await LP("calls-export")).j; ok(r.rows.every((c) => "duration" in c && "rec_file" in c), "export carries the call length and the recording file");
ok((await LP("call-log", undefined, "v")).status === 403 && (await LP("call-log", undefined, "x")).status === 403 && (await LP("call-next", undefined, "x")).status === 403 && (await LP("call-rec/1", { file: "a.webm", mime: "audio/webm", bytes: 1 }, "v")).status === 403, "viewers and outsiders cannot open the Call log or link recordings");

/* front end wiring */
const AJ = fs.readFileSync("js/admin.js", "utf8"), AC = fs.readFileSync("css/admin.css", "utf8"), SJ = fs.readFileSync("functions/_lib/schema.js", "utf8"), LJ = fs.readFileSync("functions/_lib/leadintel.js", "utf8");
const CC = AJ.slice(AJ.indexOf("v56.6 Call console"), AJ.indexOf("var CT_OUT = [];"));
ok(/data-call="/.test(AJ) && /ctConsole\(byId\[b\.dataset\.call\], \{ dial: true \}\)/.test(AJ), "each lead row has a Call button that opens the console and dials at once");
ok(/a\.href = "tel:" \+ num/.test(CC) && /a\.click\(\)/.test(CC), "Call opens the tel: link so Phone Link places the call");
ok(/getDisplayMedia/.test(CC) && /systemAudio: "include"/.test(CC) && /getUserMedia/.test(CC) && /createMediaStreamDestination/.test(CC) && /MediaRecorder/.test(CC), "recording mixes the PC's call audio with the microphone");
ok(/id="cc-consent"/.test(CC) && /if \(!\$w\("#cc-consent"\)\.checked\)/.test(CC), "recording starts only after the caller confirms the other person was told");
ok(/showDirectoryPicker/.test(CC) && /createWritable/.test(CC) && /indexedDB/.test(CC) && /a\.download = name/.test(CC), "recordings are written into a folder on this computer (or Downloads), the folder is remembered");
ok(!/call-rec\/" \+ encodeURIComponent\(r\.call_id\), \{ part/.test(CC) && !/readAsDataURL/.test(CC) && /\{ file: name, bytes: blob\.size, mime: blob\.type, secs: rec\.secs \}/.test(CC), "the browser sends only the file name, size and length, never the audio");
ok(/getFileHandle\(c\.rec_file\)/.test(CC) && /createObjectURL\(f\)/.test(CC), "Play opens the recording from the folder on this computer");
ok(/data-cv="log"/.test(AJ) && /if \(CQ\.view === "log"\) return liCallLog\(\);/.test(AJ) && /li\/call-log\?/.test(CC), "Call log tab");
ok(/li\/call-next/.test(CC) && /id="cc-next"/.test(CC) && /id="ct-nextlead"/.test(AJ), "Save & next lead and Call next lead");
ok(/CT_FU = \{ "No answer": 1, "Callback requested": 1, Interested: 2, "Proposal sent": 3, Connected: 7 \}/.test(CC) && /\^\[1-8\]\$/.test(CC), "outcome keys 1 to 8 and suggested follow-up dates");
ok(!/onclick="|onsubmit="/.test(CC) && !/<script/i.test(CC), "no inline handlers (CSP)");
ok(!/—/.test(CC), "no long dash in the console text");
ok(/\.ad-cc-timer/.test(AC) && /\.ad-cl-kpis/.test(AC) && /#cc-rec\.on/.test(AC), "console and Call log styles");
ok((+((SJ.match(/SCHEMA_VERSION = "([\d.]+)"/) || [])[1] || 0) >= 56.6) && /ADD COLUMN rec_file TEXT/.test(LJ) && /ADD COLUMN duration INTEGER/.test(LJ) && !/callrec\//.test(LJ), "schema version bumped, additive columns, no server audio storage");
ok(/TEL and choose Phone Link/.test(AJ) && /Always allow/.test(AJ), "Phone Link setup explains the default TEL app and Chrome's Always allow");

/* v56.10 calling fixes */
ok(/id="cc-conn"/.test(CC) && /var pickedUp = function/.test(CC) && !/ctDial\(x\.dial\); try/.test(CC) && /stEl\.textContent = "Dialling…"/.test(CC), "v56.10 the timer starts only when the caller presses Picked up, not when the number is dialled");
ok(/if \(\$w\("#cc-consent"\)\.checked && !\(rec && rec\.on\)\) startRec\(\)/.test(CC), "v56.10 Picked up starts the recording when the consent box is ticked");
ok(/window\.addEventListener\("blur", yes\)/.test(CC) && /Phone Link did not open from the browser/.test(CC) && /ms-settings:defaultapps/.test(CC), "v56.10 the console notices when Phone Link did not open and shows the one-time fix");
ok(/Transfer to PC/.test(CC), "v56.10 the console tells the caller to press Transfer to PC so the other side can be recorded");
ok(/var CT_SYS = null/.test(CC) && /if \(ctSysLive\(\)\) return Promise\.resolve\(CT_SYS\)/.test(CC) && /id="cc-sysbtn"/.test(CC), "v56.10 the PC-sound share is asked once per tab and reused for the next calls");
ok(/ctx = new AC\(\); try \{ ctx\.resume\(\); \} catch/.test(CC) && CC.indexOf("ctx = new AC()") < CC.indexOf("return ctSysGet()"), "v56.10 the audio mixer is made inside the click so the recording is never silent");
console.log(`\nv56.6 call console: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
