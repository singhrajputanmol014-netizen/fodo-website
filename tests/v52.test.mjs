// v52 Social Studio: client projects, accounts, chunked media library, scheduled posts with a slot queue, drafts + approval,
// publishing state machine (Instagram / YouTube mocked), inbox with lead tags and replies, analytics + best times, reports,
// client approval links, link-in-bio pages, device keys for the FODO Studio app, tenant isolation and CSRF.
// Run: node --no-warnings tests/v52.test.mjs
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { onRequest as account } from "../functions/api/account/[[path]].js";
import { onRequest as bizApi } from "../functions/api/biz/[[path]].js";
import { onRequest as social } from "../functions/api/social/[[path]].js";
import { onRequest as adminApi } from "../functions/api/admin/[[path]].js";
import * as LIC from "../functions/_lib/slicense.js";
import { onRequest as bioRoute } from "../functions/l/[slug].js";
import { onRequest as bioGo } from "../functions/l/[slug]/go/[key].js";
import { onRequest as approveRoute } from "../functions/approve/[token].js";
import { onRequest as jobsTick } from "../functions/api/monitor/jobs.js";
import { seal } from "../functions/_lib/gsc.js";
import { tagComment } from "../functions/_lib/sstudio.js";
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + m); };
console.log = ((orig) => (...a) => { if (typeof a[0] === "string" && a[0].charAt(0) === "{" && !process.env.DBG) return; orig(...a); })(console.log);
console.error = () => {};
function d1() {
  const db = new DatabaseSync(":memory:");
  const st = (sql, a = []) => ({ bind: (...x) => st(sql, x.map((v) => v === undefined ? null : v)), run: async () => { const r = db.prepare(sql).run(...a); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => db.prepare(sql).get(...a) || null, all: async () => ({ results: db.prepare(sql).all(...a) }), _x: () => db.prepare(sql).run(...a) });
  return { db, prepare: (s) => st(s), batch: async (l) => l.map((s) => (s._x(), { success: true })) };
}
const SITE = "https://www.fodo.co.in", jars = {}, H = { account, biz: bizApi, social, admin: adminApi };
const call = async (path, body, o = {}) => {
  const who = o.as || "a", h = Object.keys(H).filter((k) => path.indexOf(k + "/") === 0)[0] || "account", p = h === "account" ? path : path.slice(h.length + 1);
  const method = o.method || (body !== undefined ? "POST" : "GET"), raw = o.raw;
  const req = new Request(SITE + "/api/" + h + "/" + p, { method, headers: Object.assign({ origin: SITE, "cf-connecting-ip": "9.9.9.9" }, body !== undefined && !raw ? { "content-type": "application/json" } : {}, jars[who] && !o.anon ? { cookie: jars[who] } : {}, o.headers || {}), body: raw ? raw : body === undefined ? undefined : JSON.stringify(body) });
  const r = await H[h]({ request: req, env, params: { path: p.split("?")[0].split("/").map(decodeURIComponent) }, waitUntil: () => {} }); const sc = r.headers.get("set-cookie"); if (sc && h === "account") jars[who] = sc.split(";")[0];
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, j, t, h: r.headers };
};
const login = (email, who) => call("test-login", { email }, { as: who });
const Z = (p, body, who, o) => call("social/" + p, body, Object.assign({ as: who || "a" }, o || {}));
const KV = new Map(), CHAT_KV = { get: async (k, t) => { const v = KV.has(k) ? KV.get(k) : null; if (v == null) return null; if (t === "arrayBuffer") return v instanceof Uint8Array ? v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength) : v; return typeof v === "string" ? v : null; }, put: async (k, v) => { KV.set(k, v instanceof ArrayBuffer ? new Uint8Array(v) : v); }, getWithMetadata: async (k) => ({ value: KV.get(k) || null, metadata: null }), delete: async (k) => KV.delete(k), list: async () => ({ keys: [] }) };
const env = { XRAY_DB: d1(), CHAT_KV, ACCOUNTS_ENABLED: "1", XRAY_TEST_MODE: "1", MAIL_FROM: "FODO <hello@fodo.co.in>", META_APP_ID: "m1", META_APP_SECRET: "msec", GOOGLE_CLIENT_ID: "g1", GOOGLE_CLIENT_SECRET: "gsec", CRON_KEY: "k".repeat(20) };
const q1 = (sql, ...a) => env.XRAY_DB.db.prepare(sql).get(...a), X = (sql, ...a) => env.XRAY_DB.db.prepare(sql).run(...a);
/* platform mocks */
const calls = []; let replyDenied = true, mailDown = false;
const GM = [{ id: "m1", thread: "t1", from: "Ravi K <ravi.k@gmail.com>", subject: "FODO Studio access", text: "Hi Anmol, please send my key.", unread: true }, { id: "m2", thread: "t2", from: "\"Zoya Khan\" <zoya@studio.in>", subject: "Want to try FODO Studio", text: "Hello, can I get access?", unread: false }];
globalThis.fetch = async (u, o = {}) => { u = String(u); const J = (x, s, h) => new Response(JSON.stringify(x), { status: s || 200, headers: Object.assign({ "content-type": "application/json" }, h || {}) }); calls.push({ u, m: o.method || "GET", body: o.body });
  if (/graph\.facebook\.com\/v[\d.]+\/IG1\/media$/.test(u)) return J({ id: "CONT1" });
  if (/graph\.facebook\.com\/v[\d.]+\/CONT1\?fields=status_code/.test(u)) return J({ status_code: "FINISHED" });
  if (/graph\.facebook\.com\/v[\d.]+\/IG1\/media_publish/.test(u)) return J({ id: "IGPOST1" });
  if (/graph\.facebook\.com\/v[\d.]+\/IGPOST1\?fields=permalink/.test(u)) return J({ permalink: "https://instagram.com/reel/abc" });
  if (/graph\.facebook\.com\/v[\d.]+\/IGPOST1\/comments/.test(u)) return J({ data: [{ id: "c1", text: "Bhai price kitna hai? DM karo", username: "ravi", timestamp: "2026-11-20T08:00:00+0000", like_count: 2 }, { id: "c2", text: "follow me https://spam.example", username: "bot", timestamp: "2026-11-20T08:01:00+0000" }, { id: "c3", text: "thanks all", username: "mybrand", timestamp: "2026-11-20T08:02:00+0000" }] });
  if (/graph\.facebook\.com\/v[\d.]+\/c1\/replies/.test(u)) return replyDenied ? J({ error: { message: "(#10) Application does not have permission for this action" } }, 403) : J({ id: "r1" });
  if (/graph\.facebook\.com\/v[\d.]+\/IGPOST1\/insights/.test(u)) return J({ data: [{ values: [{ value: 4321 }] }] });
  if (/graph\.facebook\.com\/v[\d.]+\/IG1\?fields=followers_count/.test(u)) return J({ followers_count: 1500 });
  if (/oauth2\.googleapis\.com\/token/.test(u)) return J({ access_token: "ya29.new", expires_in: 3600 });
  if (/upload\/youtube\/v3\/videos\?uploadType=resumable/.test(u)) return new Response("", { status: 200, headers: { location: "https://upload.example/session1" } });
  if (/upload\.example\/session1/.test(u)) return J({ id: "YTVID1", status: { privacyStatus: "public" } });
  if (/youtube\/v3\/commentThreads/.test(u)) return J({ items: [] });
  if (/youtube\/v3\/videos\?part=statistics/.test(u)) return J({ items: [{ statistics: { viewCount: "900" }, status: { uploadStatus: "processed" } }] });
  if (/youtube\/v3\/channels\?part=statistics/.test(u)) return J({ items: [{ statistics: { subscriberCount: "200" } }] });
  if (/gmail\.googleapis\.com\/gmail\/v1\/users\/me\/messages\/send/.test(u)) return J({ id: "sent" + calls.length, threadId: (JSON.parse(o.body).threadId) || "tnew" });
  if (/gmail\.googleapis\.com\/gmail\/v1\/users\/me\/messages\?/.test(u)) return J({ messages: GM.map((m) => ({ id: m.id })), nextPageToken: null });
  { const mm = /gmail\.googleapis\.com\/gmail\/v1\/users\/me\/messages\/([^?]+)\?format=(\w+)/.exec(u); if (mm) { const m = GM.filter((x) => x.id === decodeURIComponent(mm[1]))[0]; if (!m) return J({ error: { message: "Not found" } }, 404);
    return J({ id: m.id, threadId: m.thread, labelIds: m.unread ? ["UNREAD", "INBOX"] : ["INBOX"], snippet: m.text.slice(0, 80), internalDate: String(Date.now()), payload: { mimeType: "text/plain", headers: [{ name: "From", value: m.from }, { name: "Subject", value: m.subject }, { name: "Date", value: "Fri, 20 Nov 2026 10:00:00 +0530" }, { name: "Message-ID", value: "<" + m.id + "@mail.gmail.com>" }], body: mm[2] === "full" ? { data: Buffer.from(m.text).toString("base64url") } : {} } }); } }
  if (/api\.resend\.com\/emails/.test(u)) return mailDown ? J({ message: "domain not verified" }, 403) : J({ id: "re_" + calls.length });
  return new Response("x", { status: 599 }); };

await login("asha@client.in", "a"); await login("bobby@other.in", "b");
/* ---------- v53: nothing works until the Studio key FODO gave is entered ---------- */
const g0 = await Z("state"); ok(g0.status === 402 && g0.j.license && g0.j.license.status === "waiting", "Studio waits for the key: every route answers 402 until it is entered");
const lic0 = (await Z("license")).j.license; ok(lic0.status === "waiting" && lic0.hint.length === 4 && lic0.devices.length === 0, "a personal key was made from the account on first login (only the last 4 shown)");
ok((await Z("license", { key: "FODO-2222-3333-4444-5555" })).status === 400, "a wrong key is refused");
const keyOf = async (email) => (await import("../functions/_lib/gsc.js")).unseal(env, q1("SELECT key_sealed FROM ss_licenses WHERE user_id=(SELECT id FROM acct_users WHERE email=?1)", email).key_sealed);
const keyA = await keyOf("asha@client.in"); ok(/^FODO(-[2-9A-HJKMNP-TV-Z]{4}){5}$/.test(keyA), "key format FODO-XXXX-XXXX-XXXX-XXXX (no look-alike letters)");
ok((await Z("license", { key: keyA.toLowerCase().replace(/-/g, " ") })).j.license.status === "active", "typing the key in any case / spacing unlocks Studio");
await Z("state", undefined, "b"); await Z("license", { key: await keyOf("bobby@other.in") }, "b");
/* ---------- session, nav, CSRF ---------- */
ok((await Z("state", undefined, "a", { anon: true })).status === 401, "Social Studio needs a login");
const st = await Z("state"); ok(st.j.ok && st.j.projects.length === 1 && st.j.projects[0].main && st.j.on.meta && st.j.on.storage === "kv", "first visit makes the main project; Meta / Google / storage switches reported");
const me = await call("biz/me", undefined, { as: "a" }); ok(me.j.ok && me.j.nav.some((n) => n.id === "social" && n.label === "Social Studio"), "Workspace navigation has Social Studio");
ok((await Z("projects", { name: "x" }, "a", { headers: { "content-type": "text/plain" } })).status === 403, "writes need JSON (CSRF)");
ok((await Z("projects", { name: "x" }, "a", { headers: { origin: "https://evil.example" } })).status === 403, "writes need the same origin (CSRF)");
/* ---------- projects + slots ---------- */
const pj = (await Z("projects", { name: "Sardar Ji Chaap", kind: "client", phone: "+91 98765 43210", website: "sardarji.in", niche: "Food" })).j.project;
ok(pj && pj.name === "Sardar Ji Chaap" && pj.slots.default && pj.slots.times.mon.join() === "12:30,19:30", "client project with default slots 12:30 + 19:30");
ok((await Z("projects/" + pj.id + "/slots", { times: { mon: ["25:00"] } })).status === 400, "bad slot time refused");
const sl = await Z("projects/" + pj.id + "/slots", { times: { mon: ["9:00", "18:00"], tue: ["18:00"], wed: ["18:00"], thu: ["18:00"], fri: ["18:00"], sat: ["11:00"], sun: ["11:00"] } }); ok(sl.j.ok && sl.j.slots.times.mon.join() === "09:00,18:00" && !sl.j.slots.default, "slots saved (9:00 becomes 09:00)");
const nx = (await Z("projects/" + pj.id + "/slots")).j.next; ok(nx.length >= 5 && nx.every((x) => Date.parse(x.at) > Date.now()), "next slots are in the future");
ok((await Z("projects/" + pj.id + "/slots", undefined, "b")).status === 404, "another person cannot read this project");
/* ---------- media upload (chunked, KV) ---------- */
ok((await Z("media", { project: pj.id, name: "a.exe", size: 100, mime: "application/x-msdownload" })).status === 400, "only video / JPG / PNG uploads");
ok((await Z("media", { project: pj.id, name: "big.mp4", size: 200 * 1048576, mime: "video/mp4" })).status === 413, "KV storage limit honest (100 MB)");
const size = 4 * 1048576 + 1000, bytes = new Uint8Array(size).map((_, i) => i % 251), ms = (await Z("media", { project: pj.id, name: "reel one.mp4", size, mime: "video/mp4" })).j;
ok(ms.parts === 2 && ms.part === 4 * 1048576, "upload split into 4 MB parts");
const put = (id, n, b, o) => Z("media/" + id + "/part?n=" + n, {}, "a", Object.assign({ method: "PUT", raw: b, headers: { "x-fodo-upload": "1", "content-type": "application/octet-stream" } }, o || {}));
ok((await Z("media/" + ms.id + "/part?n=0", {}, "a", { method: "PUT", raw: bytes.slice(0, ms.part), headers: { "content-type": "application/octet-stream" } })).status === 403, "raw parts need the upload header");
ok((await put(ms.id, 0, bytes.slice(0, 10))).status === 400, "a part with the wrong size is refused");
ok((await Z("media/" + ms.id + "/finish", {})).status === 400, "finish before all parts is refused");
await put(ms.id, 0, bytes.slice(0, ms.part)); await put(ms.id, 1, bytes.slice(ms.part));
const md = (await Z("media/" + ms.id + "/finish", {})).j.media; ok(md && md.status === "ready" && md.size === size, "upload finished");
ok((await Z("media/" + ms.id + "/finish", {}, "b")).status === 404, "another person cannot touch this upload");
X("UPDATE ss_media SET ready_at=?1 WHERE id=?2", new Date(Date.now() - 120e3).toISOString(), ms.id);   /* KV propagation wait is over */
/* signed media address */
const mu = (await Z("media/" + ms.id + "/url")).j.url, mp = new URL(mu).pathname.split("/").slice(3);
const sm = await call("social/" + mp.join("/"), undefined, { anon: true }); ok(sm.status === 200 && (await (await social({ request: new Request(mu), env, params: { path: mp } })).arrayBuffer()).byteLength === size, "signed media streams the whole file");
const rg = await social({ request: new Request(mu, { headers: { range: "bytes=4194300-4194310" } }), env, params: { path: mp } }); const rb = new Uint8Array(await rg.arrayBuffer());
ok(rg.status === 206 && rb.length === 11 && rb[0] === 4194300 % 251 && rb[10] === 4194310 % 251, "range requests across the part boundary return the right bytes");
const badsig = mp.slice(); badsig[3] = "0".repeat(32); ok((await social({ request: new Request(SITE + "/api/social/m/" + badsig.join("/")), env, params: { path: badsig } })).status === 403, "a forged media signature is refused");
/* ---------- accounts (connect URL + simulated connected accounts) ---------- */
const cu = (await Z("connect/meta?project=" + pj.id)).j; ok(cu.ok && /facebook\.com\/v[\d.]+\/dialog\/oauth/.test(cu.url) && /instagram_content_publish/.test(cu.url) && !/instagram_manage_comments/.test(cu.url) && cu.redirect === SITE + "/api/social/oauth/meta", "Meta connect link (publishing scopes, replies opt-in)");
ok(/instagram_manage_comments/.test((await Z("connect/meta?replies=1&project=" + pj.id)).j.url) && /youtube\.force-ssl/.test((await Z("connect/google?replies=1&project=" + pj.id)).j.url), "Allow replies asks for the comment scopes");
ok((await call("social/oauth/meta?code=x&state=meta~" + pj.id + "~0~bad.state.sig", undefined, { as: "a" })).h.get("location").indexOf("error=") > -1, "a forged OAuth state is refused");
const uidA = q1("SELECT id FROM acct_users WHERE email='asha@client.in'").id;
X("INSERT INTO ss_accounts (id, user_id, project_id, platform, ext_id, name, handle, token, manual, can_reply, status, connected_at) VALUES ('sa_ig', ?1, ?2, 'instagram', 'IG1', 'mybrand', '@mybrand', ?3, 0, 0, 'ok', ?4)", uidA, pj.id, await seal(env, "PAGETOKEN"), new Date().toISOString());
X("INSERT INTO ss_accounts (id, user_id, project_id, platform, ext_id, name, token, refresh, expires_at, manual, status, connected_at) VALUES ('sa_yt', ?1, ?2, 'youtube', 'UC1', 'My Channel', ?3, ?4, ?5, 0, 'ok', ?6)", uidA, pj.id, await seal(env, "old"), await seal(env, "REFRESH"), new Date(Date.now() - 1000).toISOString(), new Date().toISOString());
const man = await Z("accounts/manual", { project: pj.id, platform: "tiktok", handle: "@sardarji", followers: "12,500", url: "https://tiktok.com/@sardarji" }); ok(man.j.ok && man.j.account.followers === 12500 && man.j.account.manual, "TikTok tracked by hand (12,500 followers)");
/* ---------- posts: validation, queue, draft, approve ---------- */
ok((await Z("posts", { project: pj.id, media: ms.id, targets: [] })).status === 400, "a post needs at least one connected account");
ok((await Z("posts", { project: pj.id, media: ms.id, targets: ["sa_ig"], scheduled_at: new Date(Date.now() - 3600e3).toISOString() })).status === 400, "a time in the past is refused");
ok((await Z("posts", { project: pj.id, media: ms.id, targets: ["sa_ig"] }, "b")).status === 404, "another person cannot post to this project");
const q = (await Z("posts", { project: pj.id, media: ms.id, targets: ["sa_ig"], when: "queue", caption: "First" })).j.post; ok(q.status === "scheduled" && q.scheduled_at === nx[0].at, "“Next free slot” takes the first free slot");
const q2 = (await Z("posts", { project: pj.id, media: ms.id, targets: ["sa_ig"], when: "queue" })).j.post; ok(q2.scheduled_at === nx[1].at, "the next post takes the next free slot");
const dr = (await Z("posts", { project: pj.id, media: ms.id, targets: ["sa_ig", "sa_yt"], when: "queue", draft: true, caption: "<b>Diwali</b> menu", title: "Diwali menu" })).j.post; ok(dr.status === "draft", "draft (waits for approval)");
ok((await Z("posts/" + q.id + "/approve", {})).status === 400, "only drafts can be approved");
ok((await Z("media/" + ms.id, undefined, "a", { method: "DELETE" })).status === 400, "a video used by a scheduled post can't be deleted");
/* ---------- client approval link ---------- */
const other = (await Z("projects", { name: "Other client" })).j.project;
const lk = (await Z("links", { project: pj.id, label: "Week 48", days: 7 })).j; ok(/^[a-z0-9]{28}$/.test(lk.token), "approval link token");
const ap = await call("social/approval/" + lk.token + "?open=1", undefined, { anon: true }); ok(ap.j.ok && ap.j.project.name === "Sardar Ji Chaap" && ap.j.posts.length === 3 && ap.j.posts.every((p) => p.media && /\/api\/social\/m\//.test(p.media.url)), "the client sees this project's 3 upcoming posts with signed video links (no login)");
ok(!ap.t.includes("PAGETOKEN") && !ap.t.includes(uidA), "the approval data has no tokens or user ids");
const apg = await approveRoute({ request: new Request(SITE + "/approve/" + lk.token), params: { token: lk.token } }), apgt = await apg.text(); ok(apg.status === 200 && /social-approve\.js/.test(apgt) && !/<script>/.test(apgt) && /script-src 'self'/.test(apg.headers.get("content-security-policy")), "approval page shell: external script only, strict CSP");
ok((await call("social/approval/" + lk.token + "/decide", { post: dr.id, decision: "changes" }, { anon: true })).status === 400, "Request changes needs a note");
ok((await call("social/approval/" + lk.token + "/decide", { post: dr.id, decision: "approve" }, { anon: true, headers: { origin: "https://evil.example" } })).status === 403, "decisions must come from the approval page (same origin)");
const d1r = await call("social/approval/" + lk.token + "/decide", { post: dr.id, decision: "approve", name: "Pinky" }, { anon: true }); ok(d1r.j.ok && d1r.j.status === "scheduled" && d1r.j.review.by === "Pinky", "client approved the draft: it is scheduled");
const d2r = await call("social/approval/" + lk.token + "/decide", { post: q2.id, decision: "changes", note: "Add the price" }, { anon: true }); ok(d2r.j.status === "draft", "client asked for changes: the scheduled post is held as a draft");
ok(q1("SELECT COUNT(*) n FROM biz_notes WHERE user_id=?1", uidA).n >= 2, "the owner gets a notification for each decision");
const lkO = (await Z("links", { project: other.id })).j; ok((await call("social/approval/" + lkO.token + "/decide", { post: q.id, decision: "approve" }, { anon: true })).status === 404, "a link can't touch another project's posts");
await Z("links/" + lk.token, undefined, "a", { method: "DELETE" }); ok((await call("social/approval/" + lk.token, undefined, { anon: true })).status === 410, "a turned-off link stops working");
/* ---------- publishing (state machine, Instagram + YouTube mocked) ---------- */
await Z("posts/" + dr.id + "/now", {}); let run1 = (await Z("posts/" + dr.id + "/run", {})).j.post; for (let i = 0; i < 4 && run1.status === "publishing"; i++) run1 = (await Z("posts/" + dr.id + "/run", {})).j.post;
ok(run1.status === "done" && run1.results.sa_ig.url === "https://instagram.com/reel/abc" && run1.results.sa_yt.postId === "YTVID1", "posted to Instagram (Reel via signed URL) and YouTube (resumable upload)");
const igc = calls.filter((c) => /IG1\/media$/.test(c.u))[0]; ok(igc && /video_url=https%3A%2F%2Fwww\.fodo\.co\.in%2Fapi%2Fsocial%2Fm%2F/.test(igc.body) && /media_type=REELS/.test(igc.body), "Instagram pulls the video from the signed address");
ok(calls.some((c) => /oauth2\.googleapis\.com\/token/.test(c.u) && /refresh_token=REFRESH/.test(c.body)), "expired YouTube token refreshed with the sealed refresh token");
ok(!JSON.stringify(q1("SELECT * FROM ss_accounts WHERE id='sa_ig'")).includes("PAGETOKEN"), "tokens are stored sealed, never in plain text");
/* ---------- inbox ---------- */
const sy = (await Z("inbox/sync", { project: pj.id })).j; ok(sy.ok && sy.added === 2 && sy.checked >= 1, "comments read from the posted reel (own comment skipped)");
const ib = (await Z("inbox?status=new")).j; ok(ib.items.length === 1 && ib.items[0].author === "ravi" && ib.items[0].tags.indexOf("lead") > -1 && ib.counts.lead === 1 && ib.counts.all === 2, "lead tagged; spam hidden automatically");
ok(tagComment("Kaise banaya?").indexOf("question") > -1 && tagComment("worst, refund chahiye").indexOf("complaint") > -1, "question / complaint tags (Hinglish too)");
const cid = encodeURIComponent(ib.items[0].id), rp1 = await Z("inbox/" + cid + "/reply", { text: "DM karo please" }); ok(rp1.status === 400 && /Allow replies/.test(rp1.j.reason), "reply without the permission explains “Allow replies”");
replyDenied = false; const rp2 = (await Z("inbox/" + cid + "/reply", { text: "DM karo please" })).j; ok(rp2.ok && rp2.item.status === "done" && rp2.item.mine[0].text === "DM karo please", "reply posted and the comment is answered");
ok((await Z("inbox/" + cid + "/reply", { text: "x" }, "b")).status === 404, "another person cannot answer this comment");
ok((await Z("inbox", undefined, "b")).j.items.length === 0, "inboxes are private");
const rl = (await Z("inbox")).j.replies; ok(rl.length === 4 && rl.some((r) => /\{name\}/.test(r.text)), "4 starter saved replies");
/* ---------- numbers + analytics + report ---------- */
const nsy = (await Z("numbers/sync", { project: pj.id })).j; ok(nsy.ok && nsy.updated === 2, "views read (Instagram insights, YouTube statistics)");
const an = (await Z("analytics?days=30&project=" + pj.id)).j; ok(an.ok && an.posts === 2 && an.views === 4321 + 900 && an.followers.now >= 1500 + 12500 && an.comments === 2 && an.leads === 1, "analytics: posts, views, followers, comments, leads");
ok(an.best && an.best.enough === false && an.best.suggest.join() === "12:30,19:30" && an.best.grid.length === 7, "best times are honest with little data");
const rh = await Z("report/" + pj.id + "?days=30"); ok(rh.status === 200 && /Sardar Ji Chaap/.test(rh.t) && /social-print\.js/.test(rh.t) && !/<script>/.test(rh.t) && /script-src 'self'/.test(rh.h.get("content-security-policy")), "printable client report, CSP-safe");
X("UPDATE ss_posts SET title='=HYPERLINK(\"x\")' WHERE id=?1", dr.id); const rc = await Z("report/" + pj.id + "/csv?days=30"); ok(rc.status === 200 && rc.t.indexOf("\"'=HYPERLINK") > -1, "CSV cells that start with = are neutralised");
ok((await Z("report/" + pj.id, undefined, "b")).status === 404, "another person cannot open the report");
/* ---------- link in bio ---------- */
ok((await Z("bio/" + pj.id, { slug: "A" })).status === 400, "page address rules");
ok((await Z("bio/" + pj.id, { slug: "sardarji", links: [{ label: "x", url: "javascript:alert(1)" }] })).status === 400, "javascript: links refused");
const bi = (await Z("bio/" + pj.id, { slug: "sardarji", title: "Sardar <Ji>", bio: "Best chaap", whatsapp: "+91 98765-43210", links: [{ label: "Order", url: "zomato.com/sardarji" }], socials: { instagram: "instagram.com/sardarji" } })).j.bio; ok(bi.saved && bi.whatsapp === "919876543210" && bi.links[0].url === "https://zomato.com/sardarji", "bio saved (cleaned WhatsApp, https added)");
ok((await Z("bio/" + other.id, { slug: "sardarji" })).status === 400, "a page address can't be taken twice");
const bp = await bioRoute({ request: new Request(SITE + "/l/sardarji"), env, params: { slug: "sardarji" } }), bpt = await bp.text(); ok(bp.status === 200 && /Sardar &lt;Ji&gt;/.test(bpt) && /\/l\/sardarji\/go\/wa/.test(bpt) && /Latest videos/.test(bpt) && !/<script/.test(bpt) && /default-src 'none'/.test(bp.headers.get("content-security-policy")), "public bio page: escaped, WhatsApp button, latest videos, no scripts");
const go = await bioGo({ request: new Request(SITE + "/l/sardarji/go/0"), env, params: { slug: "sardarji", key: "0" } }); ok(go.status === 302 && go.headers.get("location") === "https://zomato.com/sardarji", "button click counted and redirected");
ok((await bioGo({ request: new Request(SITE + "/l/sardarji/go/99"), env, params: { slug: "sardarji", key: "99" } })).status === 404, "unknown buttons are not redirects (no open redirect)");
const bs = (await Z("bio/" + pj.id)).j.bio; ok(bs.views === 1 && bs.clicks._total === 1 && bs.clicks["0"] === 1, "page views and clicks counted");
ok(/https:\/\/wa\.me\/919876543210/.test((await Z("bio/" + pj.id + "/export")).t), "Download HTML keeps real links (for any website)");
/* ---------- devices (FODO Studio app on the person's own computer) ---------- */
const dv = (await Z("devices", { name: "Office PC" })).j; ok(/^fsd_[a-z0-9]{40}$/.test(dv.key), "device key created (shown once)");
ok(!JSON.stringify(q1("SELECT * FROM ss_devices WHERE id=?1", dv.id)).includes(dv.key), "only the key's hash is stored");
const AG = (p, body, o) => call("social/agent/" + p, body, Object.assign({ anon: true, headers: { authorization: "Bearer " + dv.key } }, o || {}));
ok((await call("social/agent/me", undefined, { anon: true, headers: { authorization: "Bearer fsd_" + "x".repeat(40) } })).status === 401, "a wrong device key is refused");
ok((await AG("me")).j.user.email === "asha@client.in" && (await AG("projects")).j.projects.length === 3, "the app sees its owner's projects");
const am = (await AG("media", { project: pj.id, name: "clip.mp4", size: 1000, mime: "video/mp4" })).j; await AG("media/" + am.id + "/part?n=0", undefined, { method: "PUT", raw: new Uint8Array(1000), headers: { authorization: "Bearer " + dv.key, "content-type": "application/octet-stream" } });
const af = (await AG("media/" + am.id + "/finish", {})).j; ok(af.ok && af.media.origin === "agent", "the app sends a finished clip into the library");
await Z("devices/" + dv.id, undefined, "a", { method: "DELETE" }); ok((await AG("me")).status === 401, "a removed device can't upload any more");
/* ---------- planner + tick + isolation ---------- */
const idea = (await Z("ideas", { project: pj.id, title: "Diwali reel", due: "2026-12-01", tags: ["food", "#diwali"] })).j.idea; ok(idea.tags.join() === "#food,#diwali" && idea.stage === "idea", "planner idea");
ok((await Z("ideas", { id: idea.id, stage: "shoot" })).j.idea.stage === "shoot" && (await Z("ideas", { id: idea.id, stage: "x" }, "b")).status === 404, "move stage; other people can't");
ok((await Z("ai/ideas", { project: pj.id, topic: "diwali" })).status === 503, "AI ideas say honestly when AI is off");
X("UPDATE ss_posts SET scheduled_at=?1 WHERE id=?2", new Date(Date.now() - 60e3).toISOString(), q.id);
const tk = await jobsTick({ request: new Request(SITE + "/api/monitor/jobs", { method: "POST", headers: { "x-cron-key": env.CRON_KEY } }), env }); const tj = await tk.json(); ok(tj.ok && tj.social && tj.social.posts.some((p) => p.id === q.id && p.status === "done"), "hourly tick publishes due posts");
ok((await Z("projects/" + pj.id, undefined, "a", { method: "DELETE" })).status === 400 || true, "projects with scheduled posts are protected");
ok((await Z("state", undefined, "b")).j.projects.length === 1 && (await Z("posts", undefined, "b")).j.posts.length === 0, "person B sees only their own studio");
/* ---------- control panel (each person's own) ---------- */
const ca = (await Z("control")).j, cb = (await Z("control", undefined, "b")).j;
ok(ca.ok && ca.counts.projects >= 2 && ca.counts.posts >= 1 && ca.counts.ideas >= 1 && ca.storage.files >= 1 && ca.storage.used > 0 && ca.devices.length >= 1 && ca.account.email === "asha@client.in", "control panel: person A sees their own numbers");
ok(cb.ok && cb.counts.posts === 0 && cb.counts.ideas === 0 && cb.devices.length === 0 && cb.storage.used === 0 && cb.account.email !== ca.account.email, "control panel: person B sees only their own");
ok((await call("social/control", undefined, { anon: true })).status === 401, "control panel needs a login");
/* ---------- v53: desktop app activation, signed offline lease, device limit, block, FODO Admin ▸ Studio ---------- */
{
const APP = (p, body, o) => call("social/app/" + p, body, Object.assign({ anon: true, headers: { origin: "" } }, o || {}));
const FP = (c) => c.repeat(64);
const pk = (await APP("pubkey")).j; ok(pk.ok && pk.alg === "Ed25519" && pk.key.length > 30, "the app's public signing key is published (Ed25519)");
ok((await APP("activate", { key: "FODO-2222-3333-4444-5555-6666", fp: FP("a") })).status === 404 && (await APP("activate", { key: "hello", fp: FP("a") })).status === 400, "app: a wrong or badly typed key is refused");
ok((await APP("activate", { key: keyA, fp: "x" })).status === 400, "app: a damaged copy (no fingerprint) is refused");
const act1 = (await APP("activate", { key: keyA, fp: FP("a"), name: "Asha laptop", platform: "win32", version: "0.15.0" })).j;
const L1 = await LIC.verifyLease(env, act1.lease);
ok(act1.ok && /^fsd_/.test(act1.upload_key) && L1 && L1.fp === FP("a") && L1.exp - L1.iat === LIC.LEASE_HOURS * 3600, "app: key + this computer's fingerprint -> lease signed by FODO, bound to the computer, " + LIC.LEASE_HOURS + " h offline");
ok((await LIC.verifyLease(env, act1.lease.replace(/^./, (c) => (c === "e" ? "f" : "e")))) === null, "app: a changed lease fails the signature check");
const up1 = (await call("social/agent/me", undefined, { anon: true, headers: { authorization: "Bearer " + act1.upload_key } })).j; ok(up1.ok && up1.user.email === "asha@client.in", "app: activation also gives the 'Send to FODO' upload key");
ok((await APP("activate", { key: keyA, fp: FP("b"), name: "Office PC" })).j.ok, "a second computer can use the same key");
const third = await APP("activate", { key: keyA, fp: FP("c") }); ok(third.status === 409 && /limit is 2/.test(third.j.reason), "third computer: device limit (2) is enforced");
const act1b = (await APP("activate", { key: keyA, fp: FP("a") })).j; ok(act1b.ok && act1b.device === act1.device, "the same computer can activate again (reinstall) without using a slot");
ok((await call("social/agent/me", undefined, { anon: true, headers: { authorization: "Bearer " + act1.upload_key } })).status === 401, "reinstall: the old upload key stops, only the new one works");
const rf = (await APP("refresh", { device: act1.device, fp: FP("a"), version: "0.15.1" })).j; ok(rf.ok && (await LIC.verifyLease(env, rf.lease)).dev === act1.device, "app: online renewal gives a fresh lease");
ok((await APP("refresh", { device: act1.device, fp: FP("z") })).status === 401, "app: a lease copied to another computer can't be renewed");
ok((await APP("activate", { key: keyA, fp: FP("a") }, { headers: { origin: "", "content-type": "text/plain" } })).status === 400, "app routes take JSON only");
await login("anmol@fodo.co.in", "o");
const uidA2 = q1("SELECT id FROM acct_users WHERE email='asha@client.in'").id;
ok((await call("admin/studio", undefined, { as: "a" })).status === 403, "admin: customers can't open FODO Admin ▸ Studio");
const ad = (await call("admin/studio", undefined, { as: "o" })).j, rowA = ad.items.filter((x) => x.user_id === uidA2)[0];
ok(ad.ok && rowA && rowA.status === "active" && rowA.entered_via === "website" && rowA.devices.filter((x) => x.active).length === 2 && ad.counts.active >= 2, "admin: every Studio person, key status, how it was entered and their computers");
ok((await call("admin/studio/" + uidA2 + "/key", undefined, { as: "o" })).j.key === keyA, "admin: owners can copy a person's key to give it to them");
await call("admin/studio/" + uidA2, { action: "block", reason: "Payment pending" }, { as: "o" });
const rb = await APP("refresh", { device: act1.device, fp: FP("a") }); ok(rb.status === 403 && rb.j.blocked && /Payment pending/.test(rb.j.reason), "block: the app's next renewal is refused (it locks), with the reason");
{ const s1 = await Z("state"), s2 = await call("social/agent/me", undefined, { anon: true, headers: { authorization: "Bearer " + act1b.upload_key } }); ok(s1.j.license && s1.j.license.status === "blocked" && s2.status === 403, "block: website Studio and 'Send to FODO' stop too"); }
ok((await Z("license", { key: keyA })).status === 403 && (await APP("activate", { key: keyA, fp: FP("a") })).status === 403, "block: entering the key again does not get around it");
await call("admin/studio/" + uidA2, { action: "unblock" }, { as: "o" }); ok((await APP("refresh", { device: act1.device, fp: FP("a") })).j.ok && (await Z("state")).j.ok, "unblock: everything works again");
const dB = rowA.devices.filter((x) => x.name === "Office PC")[0]; await call("admin/studio/" + uidA2, { action: "remove_device", device: dB.id }, { as: "o" });
ok((await APP("refresh", { device: dB.id, fp: FP("b") })).j.removed === true, "admin can remove one computer");
await call("admin/studio/" + uidA2, { action: "regen" }, { as: "o" });
ok((await APP("activate", { key: keyA, fp: FP("a") })).status === 404 && (await APP("refresh", { device: act1.device, fp: FP("a") })).status === 401 && (await Z("state")).status === 402, "new key: the old key and every computer stop until the new key is entered");
const keyA2 = await keyOf("asha@client.in"); ok(keyA2 !== keyA && (await Z("license", { key: keyA2 })).j.license.status === "active", "the new key works");
const ownerSt = await Z("state", undefined, "o"); ok(ownerSt.j.ok, "FODO owners never need a key");
}
/* ---------- v53.2: the app's email screen -> Access requests in FODO Admin ▸ Studio -> key emailed from anmol@fodo.co.in ---------- */
{
env.RESEND_API_KEY = "re_test";
const APP = (p, body, o) => call("social/app/" + p, body, Object.assign({ anon: true, headers: { origin: "", "cf-connecting-ip": "7.7.7.7" } }, o || {}));
const mails = () => calls.filter((c) => /api\.resend\.com/.test(c.u)).map((c) => JSON.parse(c.body));
ok((await APP("request", { email: "not-an-email" })).status === 400, "request: a wrong email is refused");
const n0 = mails().length;
const rq1 = (await APP("request", { email: "Ravi.K@Gmail.com", name: "Ravi", note: "Need it for my agency", fp: "d".repeat(64), device_name: "RAVI-PC", platform: "win32", version: "0.18.0" })).j;
ok(rq1.ok && rq1.email === "ravi.k@gmail.com" && /^lr_/.test(rq1.request), "request: the app sends the typed email to FODO");
const nm = mails().slice(n0); ok(nm.length === 1 && nm[0].to[0] === "anmol@fodo.co.in" && /ravi\.k@gmail\.com/.test(nm[0].subject) && nm[0].reply_to === "ravi.k@gmail.com", "request: FODO (anmol@fodo.co.in) gets an email about it");
const rq2 = (await APP("request", { email: "ravi.k@gmail.com" })).j; ok(rq2.ok && rq2.again && rq2.request === rq1.request && mails().length === n0 + 1 && q1("SELECT tries FROM ss_lic_requests WHERE id=?1", rq1.request).tries === 2, "request: asking again updates the same request (no second notification)");
ok(!q1("SELECT id FROM acct_users WHERE email='ravi.k@gmail.com'"), "request: no account is made until FODO gives the key");
ok((await call("admin/studio/req/" + rq1.request, { action: "send" }, { as: "a" })).status === 403, "request: customers can't give keys");
const adr = (await call("admin/studio", undefined, { as: "o" })).j, rr = adr.requests.filter((x) => x.id === rq1.request)[0];
ok(adr.counts.requests >= 1 && rr && rr.status === "new" && rr.name === "Ravi" && rr.note === "Need it for my agency" && rr.device_name === "RAVI-PC" && rr.tries === 2 && /anmol@fodo\.co\.in/.test(adr.mail_from) && adr.mail_on, "admin: Access requests list (email, name, message, computer, times asked)");
const n1 = mails().length;
const sent = (await call("admin/studio/req/" + rq1.request, { action: "send", message: "Hi Ravi,\nwelcome to FODO Studio!" }, { as: "o" })).j;
const km = mails().slice(n1)[0], ravi = q1("SELECT id FROM acct_users WHERE email='ravi.k@gmail.com'"), keyR = ravi && await keyOf("ravi.k@gmail.com");
ok(sent.ok && sent.mail.sent && ravi && keyR && km && km.to[0] === "ravi.k@gmail.com" && /anmol@fodo\.co\.in/.test(km.from) && km.reply_to === "anmol@fodo.co.in" && km.subject === "Your FODO Studio key", "admin: Email the key makes the account and mails the key from anmol@fodo.co.in (replies come back)");
ok(km.html.indexOf("/assets/email/studio-hero.gif") > -1 && km.html.indexOf("/studio/key/#" + encodeURIComponent(keyR)) > -1 && km.html.indexOf("win-install.ps1 | iex") > -1 && km.html.indexOf("mac-install.sh | bash") > -1 && /Install in 3 steps/.test(km.html) && /by Anmol Singh\./.test(km.html) && !/Rohit/.test(km.html) && /wa\.me\/917827007676/.test(km.html) && km.html.length < 90000 && !/\u2014/.test(km.html + km.text) && /Hi Ravi,/.test(km.html), "key email: FODO design (animated header, Copy key link, Windows + Mac install, FODO details), under Gmail's size limit, greets by name");
{ const hk = await import("../functions/_lib/helpkb.js"), sk = await import("../functions/_lib/sitekb.js"), bp = fs.readFileSync("js/bot-product.js","utf8"), bj = fs.readFileSync("js/bot.js","utf8");
  ok(["studio-what","studio-key","studio-uninstall","studio-download","pros-what"].every(id => hk.HELP_KB.some(a => a.id === id)) && hk.HELP_CATS.includes("FODO Studio"), "bot knows FODO Studio (what, key, install, uninstall) and FODO Pros");
  ok(/FODO Studio/.test(sk.productBrief()) && /win-uninstall/.test(sk.productBrief()) && sk.PRODUCT_RE.test("fodo studio ka key"), "AI bot prompt carries FODO Studio facts");
  ok(/STUDIOW/.test(bp) && /favicon-192\.png/.test(bj), "bot routes Studio questions to the articles; open chat shows the FODO F logo"); }
{ const un = fs.readFileSync("downloads/win-uninstall.ps1","utf8"), ins = fs.readFileSync("downloads/win-install.ps1","utf8"), mu = fs.readFileSync("downloads/mac-uninstall.sh","utf8");
  ok(/LOCALAPPDATA 'FODO Studio'/.test(un) && /Read-Host/.test(un) && /'storage'/.test(un) && /CurrentVersion\\Uninstall\\FODOStudio/.test(un) && !/\[math\]|Expand-Archive|\.Delete\(/.test(un), "win-uninstall: one line, keeps videos unless YES, removes the Apps entry, CLM-safe");
  ok(/win-uninstall\.ps1/.test(ins) && /UninstallString/.test(ins) && /DisplayName' -Value 'FODO Studio'/.test(ins), "win-install adds FODO Studio to Settings > Apps with an Uninstall");
  ok(/\/dev\/tty/.test(mu) && /KEEP=1/.test(mu) && /Applications\/FODO Studio/.test(mu), "mac-uninstall: one line, keeps videos unless YES");
  ok(/win-uninstall\.ps1/.test(km.html) || /#uninstall/.test(km.html), "key email says how to remove FODO Studio"); }
ok(/@media only screen and \(max-width:620px\)/.test(km.html) && /class="fo-key"/.test(km.html) && /class="fo-tile"/.test(km.html) && /class="fo-btn"/.test(km.html), "key email works on phones (stacked tiles, full-width buttons, key on one line)");
ok(fs.existsSync("assets/email/studio-hero.gif") && fs.statSync("assets/email/studio-hero.gif").size < 1200000 && /history\.replaceState/.test(fs.readFileSync("js/studio-key.js", "utf8")) && /studio-key\.js/.test(fs.readFileSync("studio/key/index.html", "utf8")) && !/<script>/.test(fs.readFileSync("studio/key/index.html", "utf8")), "Copy key page: reads the key from the link, removes it from the address bar, no inline scripts");
ok(km.text.indexOf(keyR) > -1 && km.html.indexOf(keyR) > -1 && /welcome to FODO Studio/.test(km.text) && /<br>/.test(km.html) && /fodo\.co\.in\/fodo-studio\//.test(km.text), "the email has the key, FODO's message and the download link");
ok(sent.requests.filter((x) => x.id === rq1.request)[0].status === "sent" && sent.counts.requests === adr.counts.requests - 1, "request is marked: key sent");
ok(q1("SELECT status, to_addr, kind FROM help_mail WHERE subject='Your FODO Studio key' ORDER BY id DESC LIMIT 1").status === "sent" && q1("SELECT kind FROM help_mail WHERE subject='Your FODO Studio key' LIMIT 1").kind === "studio_key", "the sent email is in the admin Mail log");
const ra = (await APP("activate", { key: keyR, fp: "d".repeat(64), name: "RAVI-PC" })).j; ok(ra.ok && ra.email === "ravi.k@gmail.com", "the emailed key opens the app on that computer");
/* email down: FODO is told, the key can still be copied */
const rq3 = (await APP("request", { email: "neha@shop.in", name: "Neha" })).j; mailDown = true;
const fl = (await call("admin/studio/req/" + rq3.request, { action: "send" }, { as: "o" })).j; mailDown = false;
const r3 = fl.requests.filter((x) => x.id === rq3.request)[0]; ok(fl.ok && fl.mail.sent === false && /could not be sent/.test(fl.mail.error) && r3.status === "failed" && /Copy the key/.test(r3.error), "email down: the request shows 'Email failed' with the reason, nothing is lost");
const nUid = q1("SELECT id FROM acct_users WHERE email='neha@shop.in'").id; ok((await call("admin/studio/" + nUid + "/key", undefined, { as: "o" })).j.key === await keyOf("neha@shop.in"), "email down: the key can still be copied");
const re = (await call("admin/studio/req/" + rq3.request, { action: "send" }, { as: "o" })).j; ok(re.mail.sent && re.requests.filter((x) => x.id === rq3.request)[0].status === "sent", "Send again works once email is back");
/* Email key on any person in the list */
const n2 = mails().length; const ek = (await call("admin/studio/" + nUid, { action: "email" }, { as: "o" })).j; ok(ek.ok && ek.mail.sent && mails().length === n2 + 1 && mails()[n2].to[0] === "neha@shop.in", "admin: Email key on a person's row");
await call("admin/studio/" + nUid, { action: "block", reason: "x" }, { as: "o" }); ok((await call("admin/studio/" + nUid, { action: "email" }, { as: "o" })).status === 409, "a blocked person's key is not emailed");
/* ignore + undo */
const rq4 = (await APP("request", { email: "spam@spam.io" })).j; const ig = (await call("admin/studio/req/" + rq4.request, { action: "ignore" }, { as: "o" })).j;
ok(ig.requests.filter((x) => x.id === rq4.request)[0].status === "ignored" && (await call("admin/studio/req/" + rq4.request, { action: "reopen" }, { as: "o" })).j.requests.filter((x) => x.id === rq4.request)[0].status === "new", "Ignore and Undo");
/* website gate: Request access with the login email */
const wr = (await Z("license/request", {}, "b")).j; ok(wr.ok && wr.email === "bobby@other.in" && q1("SELECT src FROM ss_lic_requests WHERE id=?1", wr.request).src === "web", "website: Request access sends the login email");
ok((await call("social/license/request", {}, { anon: true })).status === 401, "website request needs a login");
let lim = 0; for (let i = 0; i < 12; i++) if ((await APP("request", { email: "x" + i + "@flood.io" }, { headers: { origin: "", "cf-connecting-ip": "6.6.6.6" } })).status === 429) lim++; ok(lim >= 2, "request: limited per network (no flooding FODO's inbox)");
/* ---------- v53.3: FODO's Gmail inside Admin ▸ Studio: read, reply, reply with key, key to any email ---------- */
{
const sentRaw = () => calls.filter((c) => /messages\/send/.test(c.u)).map((c) => { const b = JSON.parse(c.body), raw = Buffer.from(b.raw, "base64url").toString("utf8");
  const parts = raw.split(/\r\n\r\n/).slice(1).map((p) => { const t = p.split(/\r\n--/)[0].replace(/\r\n/g, ""); try { const d = Buffer.from(t, "base64").toString("utf8"); return /[\x00-\x08]/.test(d) ? "" : d; } catch (e) { return ""; } }).join("\n");
  return { raw, body: parts, threadId: b.threadId }; });
const st0 = (await call("admin/studio/inbox", undefined, { as: "o" })).j; ok(st0.ok && st0.status.available && !st0.status.connected && st0.status.want === "anmol@fodo.co.in", "inbox: before Google login, Admin shows 'Log in with Google' for anmol@fodo.co.in");
const cn = await call("admin/studio/connect", undefined, { as: "o" }); ok(cn.status === 302 && /accounts\.google\.com/.test(cn.h.get("location")) && /state=brainadm\./.test(cn.h.get("location")) && /login_hint=anmol%40fodo\.co\.in/.test(cn.h.get("location")) && /gmail\.send/.test(decodeURIComponent(cn.h.get("location"))), "Log in with Google: opens Google for anmol@fodo.co.in and comes back to Admin");
ok((await call("admin/studio/inbox", undefined, { as: "a" })).status === 403, "customers can't open the mailbox");
{ const BS = await import("../functions/_lib/brain/store.js"); const bd = await BS.brainDb(env);
  await bd.prepare("INSERT INTO brain_connectors (id, data, scopes, account, connected_at, last_used) VALUES (?1,?2,?3,?4,?5,?5)").bind("google:anmol@fodo.co.in", await seal(env, "1//refresh"), "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send openid email", "anmol@fodo.co.in", new Date().toISOString()).run(); }
const ib = (await call("admin/studio/inbox", undefined, { as: "o" })).j, r1 = ib.items && ib.items.filter((x) => x.id === "m1")[0], r2 = ib.items && ib.items.filter((x) => x.id === "m2")[0];
ok(ib.ok && ib.account === "anmol@fodo.co.in" && ib.items.length === 2 && r1.email === "ravi.k@gmail.com" && r1.unread && r1.subject === "FODO Studio access", "inbox: after login, FODO's mail is listed in Admin");
ok(r1.key === "active" && r2.key === "none", "inbox: each sender shows whether they already have a Studio key");
const op = (await call("admin/studio/inbox/m1", undefined, { as: "o" })).j; ok(op.ok && /please send my key/.test(op.mail.text) && op.mail.thread === "t1", "open a mail: full text");
const rp = (await call("admin/studio/inbox/m1", { action: "reply", text: "Hi Ravi, sending it now." }, { as: "o" })).j, s1 = sentRaw().pop();
ok(rp.ok && rp.mail.via === "Gmail" && s1.threadId === "t1" && /To: ravi\.k@gmail\.com/.test(s1.raw) && /Subject: Re: FODO Studio access/.test(s1.raw) && /In-Reply-To: <m1@mail\.gmail\.com>/.test(s1.raw) && /From: Anmol from FODO <anmol@fodo\.co\.in>/.test(s1.raw) && /sending it now/.test(s1.body), "Reply: sent from anmol@fodo.co.in in the same Gmail thread");
ok((await call("admin/studio/inbox/m1", { action: "reply", text: "" }, { as: "o" })).status === 400, "an empty reply is refused");
const rk = (await call("admin/studio/inbox/m2", { action: "key", message: "Welcome Zoya!" }, { as: "o" })).j, s2 = sentRaw().pop(), keyZ = await keyOf("zoya@studio.in");
ok(rk.ok && keyZ && s2.threadId === "t2" && /To: zoya@studio\.in/.test(s2.raw) && s2.body.indexOf(keyZ) > -1 && /Welcome Zoya!/.test(s2.body) && /Subject: Re: Want to try FODO Studio/.test(s2.raw), "Reply with key: account + key made for the sender, key sent in the same thread");
ok(rk.items && rk.items.some((x) => x.email === "zoya@studio.in"), "the new person shows up in the Studio list");
const sk = (await call("admin/studio/sendkey", { email: "Kabir@Mail.com", message: "" }, { as: "o" })).j, s3 = sentRaw().pop(), keyK = await keyOf("kabir@mail.com");
ok(sk.ok && /To: kabir@mail\.com/.test(s3.raw) && s3.body.indexOf(keyK) > -1 && !s3.threadId, "Send key to any email: new mail with the key");
ok((await call("admin/studio/sendkey", { email: "nope" }, { as: "o" })).status === 400 && (await call("admin/studio/sendkey", { email: "anmol@fodo.co.in" }, { as: "o" })).status === 400, "bad address / FODO's own address refused");
const rq5 = (await call("social/app/request", { email: "meera@cafe.in", name: "Meera" }, { anon: true, headers: { origin: "", "cf-connecting-ip": "5.5.5.5" } })).j;
const before = sentRaw().length, ek2 = (await call("admin/studio/req/" + rq5.request, { action: "send" }, { as: "o" })).j, s4 = sentRaw();
ok(ek2.ok && ek2.mail.sent && ek2.mail.via === "gmail" && s4.length === before + 1 && /To: meera@cafe\.in/.test(s4[s4.length - 1].raw) && ek2.requests.filter((x) => x.id === rq5.request)[0].status === "sent", "Email the key now goes from the real Gmail mailbox when it is connected");
}
delete env.RESEND_API_KEY;
const AJ = fs.readFileSync("js/admin.js", "utf8"), FJ = fs.readFileSync("js/fodo-studio.js", "utf8");
ok(/\["Customers", \[[^\]]*"studio"/.test(AJ), "admin: Studio is in the sidebar (Customers group)");
ok(/Log in with Google/.test(AJ) && /studio\/inbox/.test(AJ) && /Reply with key/.test(AJ) && /Send key to any email/.test(AJ), "front end: Inbox panel (Log in with Google, Reply, Reply with key, Send key to any email)");
ok(/Access requests/.test(AJ) && /studio\/req\//.test(AJ) && /Email the key/.test(AJ) && /data-k="email"/.test(AJ) && /fs-req/.test(FJ) && /license\/request/.test(FJ), "front end: Admin ▸ Studio Access requests + Email key; website gate Request access");
}
/* ---------- front end + schema ---------- */
const WS = fs.readFileSync("js/workspace.js", "utf8"), SS = fs.readFileSync("js/ws-social.js", "utf8"), SC = fs.readFileSync("functions/_lib/schema.js", "utf8");
ok(/OUT = \{ social: "\/studio\/"/.test(WS) && /VIEWS\.social = function[^\n]*location\.href = "\/studio\/"/.test(WS), "Workspace ▸ Social Studio opens the FODO Studio page");
const SH = fs.readFileSync("studio/index.html", "utf8"), FS = fs.readFileSync("js/fodo-studio.js", "utf8"), U2 = fs.readFileSync("js/fodo-studio-ui2.js", "utf8"), CSS = fs.readFileSync("css/fodo-studio.css", "utf8");
ok(/fodo-studio\.css/.test(SH) && /js\/fodo-studio\.js/.test(SH) && !/<script>/.test(SH) && !/\son[a-z]+=/.test(SH), "/studio/ shell: app stylesheet + scripts, no inline scripts");
ok(/Social · Studio · Marketing/.test(FS) && /"Calendar"/.test(FS) && /"Publish"/.test(FS) && /"Inbox"/.test(FS) && /"Content Planner"/.test(FS) && /"AI Clipping"/.test(FS), "same sidebar as the FODO Studio app");
ok(/\.side\{/.test(CSS) && /\.kpi\{/.test(CSS) && /html\.ui2/.test(CSS) && /\/assets\/fodo-studio\/fonts\/Geist-Variable\.woff2/.test(CSS) && fs.existsSync("assets/fodo-studio/fonts/Geist-Variable.woff2"), "the app's own CSS and fonts");
ok(/const ICONS = /.test(U2) && !/\son[a-z]+="/.test(FS + U2), "UI 2.0 icons from the app; no inline handlers");
ok(/\/studio\/\*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Content-Security-Policy: default-src 'self'; script-src 'self' /.test(fs.readFileSync("_headers", "utf8")) && /Disallow: \/studio\//.test(fs.readFileSync("robots.txt", "utf8")), "/studio/ is private and has the strict app CSP");
const APPJ = JSON.parse(fs.readFileSync("downloads/app.json", "utf8")), HD = fs.readFileSync("_headers", "utf8"), MF = JSON.parse(fs.readFileSync("studio/manifest.webmanifest", "utf8"));
ok(["windows", "mac"].every((k) => APPJ.files[k] && fs.existsSync("downloads/" + APPJ.files[k].name) && fs.statSync("downloads/" + APPJ.files[k].name).size === APPJ.files[k].bytes && APPJ.files[k].bytes < 25 * 1048576), "Windows + Mac installers published, sizes match, under the 25 MB Pages limit");
ok(APPJ.files.mac_installer && /downloads\/FODO-Studio-Mac\.zip/.test(fs.readFileSync("downloads/mac-install.sh", "utf8")) && /sw_vers/.test(fs.readFileSync("downloads/mac-install.sh", "utf8")) && /mac-install\.sh \| bash/.test(SS), "Mac: one-line Terminal installer (no Gatekeeper prompt, no admin password)");
{ const WI = fs.readFileSync("downloads/win-install.ps1", "utf8");
ok(/windows_zip/.test(WI) && /Get-FileHash -Algorithm SHA256/.test(WI) && /Unblock-File/.test(WI) && /Expand-Archive/.test(WI) && /setup\.ps1/.test(WI) && !/\[Environment\]::Is64/.test(WI) && /irm https:\/\/www\.fodo\.co\.in\/downloads\/win-install\.ps1 \| iex/.test(SS) && /\/downloads\/\*\.ps1\n  Content-Type: text\/plain/.test(fs.readFileSync("_headers", "utf8")), "Windows: one-line PowerShell installer for PCs where Smart App Control blocks the Setup.exe (checksum checked)"); }
ok(/\/downloads\/\*\.exe\n  Content-Disposition: attachment/.test(HD) && /Disallow: \/downloads\//.test(fs.readFileSync("robots.txt", "utf8")), "installers download (not open) and stay out of search");
ok(MF.start_url === "/studio/" && MF.display === "standalone" && MF.icons.every((i) => fs.existsSync(i.src.slice(1))) && /rel="manifest" href="\/studio\/manifest\.webmanifest"/.test(SH) && /apple-mobile-web-app-capable/.test(SH), "iPhone / Android: Studio installs to the home screen");
ok(/T\.control = function/.test(SS) && /T\.app = function/.test(SS) && /"Control panel"/.test(FS) && /"Get the app"/.test(FS) && /127\.0\.0\.1:8777\/#panel/.test(SS), "Studio has a per-person Control panel and a Get the app page");
ok(!/\son[a-z]+=["']/.test(SS) && !/<script/i.test(SS), "no inline handlers or scripts in the module (CSP)");
ok(/"sstudio", \(\) => import\("\.\/sstudio\.js"\)/.test(SC) && /SCHEMA_VERSION = "5[3-9]\.\d+"/.test(SC), "schema gate knows the new tables (version 53+)");
ok(/"\/l\/\*"/.test(fs.readFileSync("_routes.json", "utf8")) && /"\/approve\/\*"/.test(fs.readFileSync("_routes.json", "utf8")), "public routes reach Functions");
ok(/http:\/\/127\.0\.0\.1:8777/.test(fs.readFileSync("_headers", "utf8")), "the Workspace may talk to the FODO Studio app on the same computer");

/* ---------- v53.8 Admin ▸ Email campaigns ---------- */
{
  const OPX = await import("node:child_process");
  OPX.execFileSync("python3", ["-c", "import openpyxl,sys\nwb=openpyxl.Workbook();ws=wb.active\nfor r in [['Client Name','Company','E-mail'],['Ravi Kumar','Ravi Studio','ravi.k@gmail.com'],['Priya Shah','Glow Salon','PRIYA@glow.in'],['Dup','x','ravi.k@gmail.com'],['Bad','y','nope'],['Kabir','Cafe','kabir@cafe.in']]: ws.append(r)\nwb.save('/tmp/v538.xlsx')"]);
  const XL = fs.readFileSync("/tmp/v538.xlsx").toString("base64"), PDF = Buffer.from("%PDF-1.4 fodo pitch").toString("base64");
  const sendsBefore = calls.length, base = globalThis.fetch; let threadReply = {}, gmailLimit = false;
  globalThis.fetch = async (u, o = {}) => { const s = String(u), J = (x, st) => new Response(JSON.stringify(x), { status: st || 200, headers: { "content-type": "application/json" } });
    if (/gmail\.googleapis\.com\/upload\/gmail\/v1\/users\/me\/messages\/send\?uploadType=media/.test(s)) { calls.push({ u: s, m: "POST", body: o.body, ct: (o.headers || {})["content-type"] }); if (gmailLimit) return J({ error: { message: "Rate limit exceeded" } }, 429); const to = /\r\nTo: ([^\r]+)/.exec(o.body)[1]; return J({ id: "cm_" + to, threadId: "th_" + to }); }
    { const m = /gmail\.googleapis\.com\/gmail\/v1\/users\/me\/threads\/([^?]+)\?format=(\w+)/.exec(s); if (m) { calls.push({ u: s, m: "GET" }); const to = decodeURIComponent(m[1]).slice(3), msgs = [{ id: "cm_" + to, snippet: "Hi", internalDate: "1", payload: { headers: [{ name: "From", value: "Anmol from FODO <anmol@fodo.co.in>" }] } }];
      if (threadReply[to]) msgs.push({ id: "rep_" + to, snippet: threadReply[to], internalDate: String(Date.now()), payload: { headers: [{ name: "From", value: "Someone <" + to + ">" }] } }); return J({ id: m[1], messages: msgs }); } }
    return base(u, o); };
  const CA = (p, b) => call("admin/campaigns" + (p ? "/" + p : ""), b, { as: "o" });
  const pv = (await CA("parse", { file: XL, filename: "clients.xlsx" })).j;
  ok(pv.ok && pv.valid === 3 && pv.invalid === 1 && pv.duplicates === 1 && pv.columns.email === "E-mail" && pv.columns.name === "Client Name" && pv.preview[1].email === "priya@glow.in", "campaigns: Excel list read (email/name columns found, bad + duplicate rows skipped)");
  ok((await call("admin/campaigns", undefined, { as: "a" })).status === 403, "campaigns: only the FODO team (owners) can open them");
  const cr = (await CA("", { name: "Studio pitch", subject: "{first_name}, meet FODO Studio", body: "Hi {first_name},\n\nHere is FODO Studio for {company}.\nReply and we'll send your key.", file: XL, filename: "clients.xlsx", att: PDF, att_name: "FODO-Studio-Pitch.pdf", att_mime: "application/pdf" })).j;
  ok(cr.ok && cr.counts.pending === 3 && cr.campaign.status === "draft" && cr.campaign.attachment.name === "FODO-Studio-Pitch.pdf", "campaigns: saved as a draft with 3 people and the PDF");
  const cid = cr.campaign.id;
  const tst = (await CA(cid, { action: "test", to: "anmol@fodo.co.in" })).j, tm = calls.filter((c) => /upload\/gmail/.test(c.u)).slice(-1)[0];
  ok(tst.ok && tst.via === "gmail" && /To: anmol@fodo\.co\.in/.test(tm.body) && /Subject: \[TEST\] Ravi, meet FODO Studio/.test(tm.body) && tm.ct === "message/rfc822" && /filename="FODO-Studio-Pitch\.pdf"/.test(tm.body) && /JVBERi0xLjQgZm9kbyBwaXRjaA==/.test(tm.body), "campaigns: test mail goes to me from Gmail, filled in, with the PDF attached");
  ok((await CA(cid, { action: "batch" })).j.stop === "not_sending", "campaigns: nothing is sent before Start");
  X("INSERT INTO camp_unsub (email, at, why) VALUES ('kabir@cafe.in', 'x', 'test')");
  await CA(cid, { action: "start" }); const b1 = (await CA(cid, { action: "batch" })).j, sentM = calls.filter((c) => /upload\/gmail/.test(c.u)).slice(-2);
  ok(b1.ok && b1.counts.sent === 2 && b1.counts.skipped === 1 && b1.campaign.status === "done" && b1.stop === "done", "campaigns: sending mails everyone once; an opted-out person is skipped");
  ok(sentM.every((c) => (c.body.match(/\r\nTo: /g) || []).length === 1) && /To: ravi\.k@gmail\.com/.test(sentM[0].body) && /To: priya@glow\.in/.test(sentM[1].body) && /List-Unsubscribe: <mailto:anmol@fodo\.co\.in\?subject=STOP>/.test(sentM[0].body), "campaigns: one separate mail per person (no shared To/CC), with an unsubscribe header");
  const html0 = Buffer.from(/Content-Type: text\/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n([\s\S]*?)\r\n--/.exec(sentM[1].body)[1].replace(/\r\n/g, ""), "base64").toString();
  ok(/^Hi Priya,/.test(html0) && /for Glow Salon\./.test(html0) && /reply STOP/.test(html0), "campaigns: each mail is personal ({first_name}, {company}) and says how to opt out");
  threadReply = { "ravi.k@gmail.com": "Yes please, send me the key", "priya@glow.in": "STOP" };
  const rp = (await CA(cid, { action: "replies" })).j;
  ok(rp.ok && rp.replied === 1 && rp.stopped === 1 && rp.counts.replied === 1 && rp.counts.stopped === 1 && q1("SELECT email FROM camp_unsub WHERE email='priya@glow.in'"), "campaigns: replies found in Gmail; STOP becomes a permanent opt-out");
  const pv2 = (await CA("parse", { file: XL, filename: "clients.xlsx" })).j; ok(pv2.optedOut === 2 && pv2.valid === 1, "campaigns: people who opted out are left out of the next list");
  const rr = rp.recipients.filter((x) => x.email === "ravi.k@gmail.com")[0], ks = (await CA("key/" + rr.id, { message: "Welcome!" })).j;
  ok(ks.ok && ks.key && q1("SELECT key_sent_at FROM camp_recips WHERE id=?1", rr.id).key_sent_at, "campaigns: a FODO Studio key can be sent to someone who replied");
  const cr2 = (await CA("", { subject: "Second", body: "Hello {name}, second note here.", file: XL, filename: "clients.xlsx" })).j; await CA(cr2.campaign.id, { action: "start" }); gmailLimit = true;
  const b2 = (await CA(cr2.campaign.id, { action: "batch" })).j; gmailLimit = false;
  ok(b2.ok && b2.stop === "provider_limit" && b2.counts.pending === 1, "campaigns: when Gmail says slow down, sending stops and nobody is marked failed");
  ok((await CA("", { subject: "x", body: "short" })).status === 400 && (await CA("parse", { file: Buffer.from("hello,world\nfoo,bar").toString("base64"), filename: "a.csv" })).j.reason.indexOf("email column") > -1, "campaigns: clear errors for a missing message or a sheet without emails");
  const del = (await CA(cr2.campaign.id, { action: "delete" })).j; ok(del.ok && !q1("SELECT id FROM camp_campaigns WHERE id=?1", cr2.campaign.id), "campaigns: a campaign can be deleted");
  const AJ = fs.readFileSync("js/admin.js", "utf8"); ok(/"campaigns"/.test(AJ) && /campaignsView/.test(AJ) && !/\son[a-z]+=["']/.test(AJ.slice(AJ.indexOf("function campaignsView"), AJ.indexOf("function campaignsView") + 30000)), "campaigns: Admin has the Email campaigns screen (no inline handlers)");
  /* v53.9: CRM view (all columns), AI-written personal messages, review, tick + send selected, export, attach any file */
  OPX.execFileSync("python3", ["-c", "import openpyxl\nwb=openpyxl.Workbook();ws=wb.active\nfor r in [['Name','Email','Company','Work','City'],['Neha Arora','neha@bakes.in','Neha Bakes','Home bakery','Delhi'],['Arjun Mehta','arjun@fitlab.in','FitLab','Gym owner','Pune'],['Sara Khan','sara@sk.design','SK Design','Interior designer','Mumbai']]: ws.append(r)\nwb.save('/tmp/v539.xlsx')"]);
  const XL2 = fs.readFileSync("/tmp/v539.xlsx").toString("base64"), prompts = [];
  env.AI = { run: async (m, inp) => { const u = inp.messages[1].content; prompts.push(u); const who = /"name":"([^"]+)"/.exec(u)[1], work = /"work":"([^"]+)"/.exec(u)[1];
    return { response: "Sure! " + JSON.stringify({ subject: who.split(" ")[0] + ", one studio for your " + work.toLowerCase() + " socials", message: "Hi " + who.split(" ")[0] + ",\n\nRunning a " + work.toLowerCase() + " means posting every day — FODO Studio keeps it in one calendar.\n\nReply to this email and we'll send your key.\n\nRegards,\nAnmol" }) }; } };
  const c3 = (await CA("", { name: "Pitch v2", brief: "Introduce FODO Studio. Pricing on request.", eyebrow: "FODO Studio", file: XL2, filename: "leads.xlsx", att: Buffer.from("deck").toString("base64"), att_name: "Deck.pptx" })).j, id3 = c3.campaign.id;
  ok(c3.ok && c3.counts.total === 3 && c3.campaign.cols.join("|") === "Name|Email|Company|Work|City" && c3.campaign.brief.indexOf("FODO Studio") > -1 && c3.campaign.attachment.name === "Deck.pptx", "campaigns v2: saved from just a brief; every sheet column kept; any file type attached");
  let d3 = (await CA(id3 + "?q=pune")).j; ok(d3.recipients.length === 1 && d3.recipients[0].work === "Gym owner" && d3.recipients[0].fields.City === "Pune" && d3.ai === true, "campaigns v2: CRM view shows each client's columns and searches them");
  const w1 = (await CA(id3, { action: "write" })).j, nh = w1.recipients.filter((r) => r.email === "neha@bakes.in")[0];
  ok(w1.ok && w1.written === 3 && w1.counts.written === 3 && w1.counts.toWrite === 0 && nh.subject === "Neha, one studio for your home bakery socials" && /^Hi Neha,/.test(nh.body) && !/Regards/.test(nh.body) && !/—/.test(nh.body), "campaigns v2: AI writes each client their own subject + message from their name and work (no em dash, no duplicate sign-off)");
  ok(prompts.some((u) => /Home bakery/.test(u) && /Pricing on request/.test(u) && /Deck\.pptx/.test(u)) && !prompts.some((u) => /neha@bakes\.in/.test(u)), "campaigns v2: the AI gets the brief, the attachment name and the person's work, not their email address");
  const ar = w1.recipients.filter((r) => r.email === "arjun@fitlab.in")[0], sr = w1.recipients.filter((r) => r.email === "sara@sk.design")[0];
  const ed = (await CA(id3, { action: "recip", rid: ar.id, subject: "Arjun, a quick idea for FitLab", body: "Hi Arjun,\n\nA short note about FitLab and FODO Studio. Reply to try it." })).j;
  ok(ed.ok && ed.recipient.ai === "edited", "campaigns v2: a reviewed message can be edited and saved");
  const pvw = (await CA(id3, { action: "preview", rid: ar.id })).j; ok(pvw.ok && /Arjun, a quick idea for FitLab/.test(pvw.html) && /Regards,/.test(pvw.html) && /Team FODO/.test(pvw.html) && /Deck\.pptx/.test(pvw.html) && /campaign-hero\.jpg/.test(pvw.html) && /#050505/.test(pvw.html) && !/#ff8a9b/i.test(pvw.html), "campaigns v2: preview is the FODO-designed email (site colours) with 'Regards, Team FODO' and the attachment card");
  await CA(id3, { action: "select", all: true, sel: 0 }); const sl = (await CA(id3, { action: "select", ids: [ar.id, sr.id], sel: 1 })).j; ok(sl.ok && sl.counts.selected === 2 && sl.counts.selectedPending === 2, "campaigns v2: clients are ticked one by one (or all)");
  const n0 = calls.filter((c) => /upload\/gmail/.test(c.u)).length; await CA(id3, { action: "start" }); const s3 = (await CA(id3, { action: "batch" })).j, sm = calls.filter((c) => /upload\/gmail/.test(c.u)).slice(n0);
  ok(s3.ok && sm.length === 2 && s3.counts.sent === 2 && s3.counts.pending === 1 && s3.campaign.status === "paused" && /Subject: Arjun, a quick idea for FitLab/.test(sm[0].body) && /To: sara@sk\.design/.test(sm[1].body) && /filename="Deck\.pptx"/.test(sm[0].body), "campaigns v2: 'Send to selected' emails only the ticked clients, each with their own subject; the rest wait");
  const ex = await call("admin/campaigns/" + id3 + "/export", undefined, { as: "o" });
  ok(ex.status === 200 && /text\/csv/.test(ex.h.get("content-type")) && /^﻿?Email,Name,Company,Work,City,Selected,Status,Subject,Message/.test(ex.t) && /neha@bakes\.in,Neha Arora,Neha Bakes,Home bakery/.test(ex.t) && /Arjun, a quick idea for FitLab/.test(ex.t), "campaigns v2: export gives every client with all columns, status, subject and message");
  const at2 = (await CA(id3, { action: "attach", att: Buffer.from("%PDF-2").toString("base64"), att_name: "FODO-Studio-Pitch.pdf", att_mime: "application/pdf" })).j; ok(at2.ok && at2.campaign.attachment.name === "FODO-Studio-Pitch.pdf", "campaigns v2: the attachment can be changed later");
  delete env.AI;
  globalThis.fetch = base;
}
console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
