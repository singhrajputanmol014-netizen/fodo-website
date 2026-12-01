# FODO v55.49: staying inside the free Cloudflare D1 allowance

2 December 2026.

## The problem
The free D1 plan gives the whole site 5,000,000 rows read and 100,000 rows written per day (reset 00:00 UTC, 5:30 am India time). With 5,000+ leads:
- Every open, filter or page click of Leads & clients read about 15,000 rows: two counts over every lead plus a sort of every lead to show 100.
- The Lead dashboard read about 80,000 rows per open (17 counts and group-bys).
- Importing a lead writes about 25 rows (the lead, its 15 index entries, contacts, person, history). 5,000 leads is about 125,000 writes, more than a full day. When writes run out, every page that saves anything fails, including login.

## What changed
1. **Counts are kept.** The "To contact / Sent" counts and the list total are kept for 2 minutes, the dashboard numbers and Client database cards for 5 minutes (`cached()` in `leadintel.js`, stored in `li_kv`). Any change made through Lead Intelligence (status, import, send, call, research) drops them at once. A text search is always counted fresh.
2. **Pages read one page.** Score and Newest sorts now follow an index and stop after the rows shown (`ORDER BY score DESC` on `li_biz_score`, `created_at DESC` on `li_biz_arch_new`, `+status` in the filter). Order on screen is the same: highest score first, unscored last. Leads with the same score now keep import order instead of ID order.
3. **Sent leads** asks for the contacted statuses by name, so the status index finds only those leads.
4. **Import guard.** Each import adds the rows D1 says it wrote to a per-day counter. An import chunk that would pass 70,000 (env `LI_WRITE_CAP`) is refused before writing, with a plain message; everything imported so far stays. Client databases shows "Imports today: X of 70,000". The other 30,000 are left for the rest of the site.

## Rough effect (5,000 leads)
| Action | Rows read before | After |
|---|---|---|
| Open Leads & clients | ~15,000 | ~10,000 first time, ~150 for the next 2 minutes |
| Next page / change sort | ~15,000 | ~100 to 300 |
| Open Sent leads (100 contacted) | ~15,000 | ~5,300 first time, ~300 after |
| Lead dashboard | ~80,000 | ~80,000 first time, ~10 for 5 minutes |

These are estimates from the query plans, not Cloudflare's meter.

## What it cannot do
- It cannot make a 5,000 lead import fit in one day on the free plan. That needs two days, or the Workers Paid plan (the owner's decision).
- Deep pages still read every row before them (page 40 reads 4,000 rows).

## Tests
`tests/v5549-d1-budget.test.mjs` 17 checks. `tests/v5532-leads-pages.test.mjs` got one line that clears the kept counts, because that test writes rows straight into the table (behaviour changed on purpose: counts are kept for 2 minutes). Re-run: v55 lead intel 101, v55.30 to v55.36, v55.48.
