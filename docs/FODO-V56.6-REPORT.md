# FODO v56.6: Call console (3 December 2026)

Admin ▸ Lead Intelligence ▸ Calling tracker now calls a lead in one click, times the call, records it on the caller's own computer and keeps a full Call log.

## What the caller sees
- **Call** on every lead row (and in Details, Call log "Call again", and the header "Call next lead"). One click opens the Call console and dials at once through a `tel:` link. On Windows the link opens Phone Link, which places the call on the caller's own phone and SIM. FODO never places, pays for or connects a call itself.
- **Timer**: starts on Call, End call stops it and fills the call length (editable as m:ss). Saved per call as `duration` (seconds, 0 to 4 h), with `started_at` and the number `dialed`.
- **Outcome**: 8 buttons (keys 1 to 8). Each outcome suggests the next follow-up (No answer +1 day, Callback +1, Interested +2, Proposal sent +3, Connected +7) until the caller picks a date. Quick notes chips, follow-up chips (Tomorrow / 3 days / Next week / None), the last 3 calls with their notes, Call #N.
- **Save & next lead**: saves and opens the next lead to call: due follow-ups first, then leads never called that have a phone (never do-not-contact, converted or not interested). Leads already shown in this run are skipped.
- **Shortcuts**: R record, E end call, Ctrl + Enter save. Closing with a running call or recording asks first.

## Recording (stays on the computer)
- The Record button works only after the caller ticks "I have told the other person that this call is being recorded".
- Chrome / Edge asks what to share: choose **Entire screen** and turn on **Also share system audio**. The browser mixes that sound (the other person, through Phone Link) with the microphone into one `audio/webm;codecs=opus` file at 32 kbps (about 14 MB an hour). Only sound is recorded, never the screen. If system audio was not shared, the console says only the caller's voice is recorded.
- The file is written into a **folder the caller chooses on this computer** (File System Access API; the folder is remembered in this browser in IndexedDB `fodo-calls`). Browsers without folder access (Firefox, Safari) save it to Downloads. File name: `FODO-call_<date>_<time>_<lead>_<number>.webm`.
- **No audio is uploaded.** The server keeps only the file name, size, type and length on the call (`rec_file`, `rec_bytes`, `rec_mime`, `rec_secs`) so the Call log can find it. **Play** opens the file from the chosen folder on this computer; on another computer the file is not there and the console says so. Deleting a call entry leaves the file on the computer alone.

## Call log
New tab next to All leads / Due follow-ups. KPIs: Calls, Reached (% of calls that were Connected, Interested, Proposal sent or Won), Talk time, Average call (timed calls only), Recordings. Filters: Today / 7 days / 30 days / All time, outcome, called by, With recording, search (lead, contact, number, notes). Each row: when, by, lead (with how many calls in all), number, length, outcome + follow-up, notes, Play, Call again. Export calls CSV adds Length and Recording file.

## Setup for the caller
1. Pair the phone in Phone Link (Windows Start ▸ Phone Link, Bluetooth on, finish the Calls prompts).
2. Windows Settings ▸ Apps ▸ Default apps ▸ search TEL ▸ Phone Link, so Call opens Phone Link directly.
3. First Call in Chrome asks to open Phone Link: tick Always allow.
4. Talk through the PC (headset or speakers) for recording, and choose a recording folder once.
5. Tell every customer the call is recorded before pressing Record.

## Server
- `functions/_lib/leadintel.js`: `callLog` takes `duration`, `started_at`, `dialed` and returns `call_id`; `callHistory` adds `talk`; `callRecPut` (file name / size / type / length only, audio types `webm|ogg|mp4`, no folder paths); `callLogList`; `callNext`; export adds `duration`, `rec_file`. New `li_calls` columns (additive): `duration, started_at, dialed, rec_file, rec_bytes, rec_mime, rec_secs`, index `li_calls_out(outcome, at)`.
- Routes (owner / full-control admin, as the rest of Lead Intelligence): GET `/api/admin/li/call-log`, GET `/api/admin/li/call-next?skip=`, POST `/api/admin/li/call-rec/<callId>`.
- `SCHEMA_VERSION` 56.6.

## Tests
`tests/v566-call-console.test.mjs`: 46 checks (length validation, call id, recording link validation, no audio stored, Call log stats and filters, next lead order, access, front-end wiring, CSP, no long dash). `tests/v5548-calling-tracker.test.mjs` now accepts any schema version from 55.48 on (the version was bumped on purpose). v5549 17/17, v511 25/25, v51-csp 20/20, v508-csp, v56-site 60/60, `scripts/check.mjs` clean. Browser check at 1440 px and 390 px: Call dials `tel:+91...`, timer runs, End call fills the length, Save lands in the Call log with Play, no page errors, no horizontal scroll.
