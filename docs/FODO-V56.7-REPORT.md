# FODO v56.7: every admin email has its own data (3 December 2026)

The owner asked that the data of the email that opens Admin is never visible to another email: clients, calls, Phone Link / recording data, anything. Decisions taken with the owner:

- Everything created before v56.7 belongs to **anmol@fodo.co.in**.
- **anmol@fodo.co.in** (the main owner) may see every email's data.
- The two owner emails are **separate**: singhrajputanmol014@gmail.com sees only its own data in these areas.

## What is separated
| Area | Tables | Owner |
|---|---|---|
| Lead Intelligence | `li_businesses.owner_email`; contacts, people, audits, opps, scores, sources, outreach, replies, calls belong through their lead; `li_jobs`, `li_runs`, `li_activity` carry `owner_email` | the email that searched, imported or added the lead |
| Calling tracker / Call log | `li_calls` through its lead | the lead's owner |
| Client Emails | `cm_clients.owner_email`, `cm_sends.owner_email` | the email that added the client / sent |
| Bulk pitch | `cm_pitch.owner_email` (sends inherit it) | the email that made the campaign |
| Email campaigns (owners only) | `camp_campaigns.owner_email` | the owner email that made it |
| Auto email | state `li:auto` (main owner) / `li:auto:<email>`; only that email's own leads | the email that started it |
| Call recordings | the folder is remembered in the browser per email (`recdir:<email>`); files never leave the computer | the signed-in email |

Shared on purpose (website-wide, not one admin's work): Users, orders, X-Rays, Help desk, website enquiries, FODO bot chats (Instagram / Facebook / website), the unsubscribe list, the company profile PDF and always-attached files, the Never-email word list, the hourly sending limit and the Gmail mailbox.

## How it works
- `functions/_lib/ownscope.js`: `scopeFor(email, view)`, `withScope(env, S)`, `ownerOf`, `vw` (list filter), `acc` (record filter), `ownIs` (a row with no owner counts as the main owner's).
- The admin router builds the scope from the signed-in session for `/api/admin/li/*`, `/outreach/*`, `/pitch/*`, `/campaigns/*` and passes it on `env.__scope`. The email comes from the session, never from the browser; the `x-fodo-view` header is read only for anmol@fodo.co.in and must be a valid email, `mine` or empty (all).
- Every list adds `vw`; every read or write of one record checks `acc` and answers **404** for another email's lead, call, client, campaign, saved search or send. Bulk actions skip leads that are not the person's.
- Duplicates (search, import, Add lead) are matched only inside the same email's leads, so the same business can be in two emails' lists.
- Cached counts (`li:c:*`, `li:calln:*`) are kept per view.
- Background jobs: a scheduled saved search runs as its owner; the auto-email job runs each email's auto email in turn over that email's own leads.
- New endpoint `GET /api/admin/data-owners`: the main owner gets the list of emails to switch between; everyone else gets only their own email.

## Admin page
- Lead Intelligence pages show **"Showing only your own data (email). Other team emails cannot see it."** for everyone except the main owner.
- The main owner gets **Showing data of: All emails / Only mine / <email>**; the choice is kept in this browser and also applies to Client Emails, Bulk pitch and Email campaigns.
- Calling tracker text no longer says the whole team shares one call history.

## Database
Additive only (`SCHEMA_VERSION` 56.7): `owner_email` columns + backfill to anmol@fodo.co.in, indexes `li_biz_own_score`, `li_biz_own_new`, `li_act_own`, `li_runs_own`, `cm_clients_own`, `cm_sends_own`, `cm_pitch_own`, `camp_campaigns_own`. Only two new indexes on `li_businesses`, because on D1 every index costs one more row write per lead (free plan: 100,000 writes a day). `cm_pitch` is also created by `outreach.js` so its column is added in the same migration pass (no extra set-up step).

## Tests
- New `tests/v567-own-data.test.mjs`: 36 checks (three emails importing, lists, one-lead reads and writes, bulk, calls, Call log, next lead, dashboard, client databases, activity, export, Sent & replies, saved searches, Client Emails, Email campaigns, data-owners, header spoofing, migration and wiring).
- Updated, because the product behaviour changed on purpose: `v542-client-emails` and `v546-bulk-pitch` (Rohit no longer sees or sends the main owner's seeded client / campaign; checks added that he cannot); `v566-call-console` and `v5548` accept any schema version from their release on.
- `v5528-import` was already failing since v55.49 (the daily write cap stopped its 16,000-row import and write counting added 2 statements per chunk); its big import now raises `LI_WRITE_CAP` (the cap has its own suite, v5549) and the statement budget is 17 per chunk.
- Green: v511 25, v52 203, v54-meta-dm 47, v542 54, v546 44, v55-lead-crm 23, v55-lead-intel 101, v5526 55, v5528 41, v5530 35, v5531 31, v5532 22, v5533 14, v5535 17, v5536 31, v5548 37, v5549 17, v566 46, v567 36, v56-site 60, v51-csp 20, `scripts/check.mjs` clean.
- Browser check (local runtime): Rohit's Calling tracker lists only his lead with the own-data note; anmol sees all three leads and, with "rohit@fodo.co.in" chosen, only Rohit's. No page errors.
