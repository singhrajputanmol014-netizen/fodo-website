# FODO v55.48: Calling tracker in Admin

1 December 2026. Brings the standalone "FODO Calling Tracker" HTML tool into FODO Admin as a real page on the shared database.

## Where
Admin > Lead Intelligence > **Calling tracker** (`/admin/#li-calls`). Owners and Full-control admins only, like the rest of Lead Intelligence.

## What it does
- Works on the same leads as Leads & clients (`li_businesses`), 50 per page, newest first. Default filter: Has phone.
- Stats: Total leads, Calls today (India time), Follow-ups due, Won leads.
- Views: All leads, Due follow-ups (today and overdue, oldest first).
- Filters: search (name, contact, phone, city, email, ID), last outcome (or Not called yet), Has phone / Needs phone.
- **Use my SIM**: shows the number (+91 added to 10-digit Indian mobiles), Dial number (`tel:` link, opens the phone dialler or Windows Phone Link), Copy number, Open Phone Link. FODO never places the call.
- **Log call**: date and time, outcome (Connected, No answer, Callback requested, Interested, Proposal sent, Won, Not interested, Wrong number), notes, next follow-up. An empty date closes the pending follow-up.
- **Details**: lead facts, full call history with who logged each call, delete a wrong entry, close a follow-up, Edit lead (opens the lead page).
- **Add lead**: saved through the same importer as client sheets (tag "Calling tracker"), so a phone, email or website that already exists is not added twice.
- **Import Excel / CSV**: the existing Lead Intelligence importer, opened in place.
- **Export calls CSV**: every logged call (max 5,000) with its lead.
- WhatsApp and Email buttons only open a chat or a draft. The person sends the message.

## Lead status
A logged call also moves the lead's Lead Intelligence status: Connected > Called, Callback requested > Follow-up required, Interested > Interested, Proposal sent > Proposal sent, Won > Converted, Not interested > Not interested. No answer and Wrong number leave it alone. Do-not-contact and Converted leads keep their status. Each change is written to `li_outreach` with channel `call`, so a called lead moves from Leads & clients to Sent leads.

## Data (additive)
- New table `li_calls (id, business_id, at, outcome, note, follow_up, by_email, created_at)`, indexes on `(business_id, at)` and `(at)`.
- New columns on `li_businesses`: `call_status`, `call_follow`, `call_last`, `calls`; indexes `li_biz_follow`, `li_biz_callst`, `li_biz_arch_new`.
- `SCHEMA_VERSION` 55.41 > 55.48.

## D1 read budget
The list reads 50 rows from an index. Due, Won and Calls today are index counts. The full lead count is kept in `li_kv` for 2 minutes per filter, so opening the page does not scan every lead each time.

## API (`/api/admin/li/...`)
GET `calls?view=&q=&outcome=&phone=&list=&page=`, `call-history/<id>`, `calls-export` · POST `call/<id>`, `call-follow/<id>`, `call-delete/<callId>`, `call-add`.

## Tests
`tests/v5548-calling-tracker.test.mjs`: 37 checks (number formatting, filters, validation, stats, status mapping, delete and follow-up, Add lead and duplicates, export, access control, page wiring). Also re-run: v55 lead intel 101, v55.30 to v55.36 suites, v511 25, v51-csp 20, `scripts/check.mjs`. Visual check on the local runtime at 1440 px and 390 px, no side scroll.

## Not included
- The old tool's browser-only data is not moved. Import the old leads with Import Excel / CSV; old call notes would need to be re-entered.
- No automatic dialling, no call recording, no SMS.
