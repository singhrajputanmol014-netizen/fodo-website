# FODO v56.10 report (3 December 2026): calling console fixes

Rohit reported three problems in Admin ▸ Lead Intelligence ▸ Calling tracker: Phone Link sometimes did not open, calls went through but were not recorded, and the timer said "On call" even when no call was connected.

## Cause found on the PC
Phone Link was paired and working. Its call window shows "Call on mobile device" with a **Transfer to PC** button: while the call stays on the phone, its sound never reaches the computer, so the browser can only record the caller's microphone.

## What changed (`js/admin.js`, `css/admin.css`)
- **Timer:** `Call now` only dials ("Dialling…"). The timer starts when the caller presses the new **Picked up · start timer** button (key P) or starts a recording. End call stops it as before.
- **Auto recording:** if the consent box is ticked, Picked up also starts the recording.
- **Steps in the console:** 1 Call now, 2 Transfer to PC in the Phone Link call window, 3 Picked up.
- **Phone Link did not open:** `ctDial()` now resolves true when another app takes focus within 4 s of the `tel:` link. If nothing opened, the console shows the one-time fix (Default apps ▸ TEL ▸ Phone Link, Chrome "Always allow", protocol handlers) with Open Default apps and Try again buttons; the number is already on the clipboard.
- **PC sound shared once per tab:** the Entire screen + system audio share (`CT_SYS`) is kept while the admin tab is open and reused for every next call, so the Chrome picker appears only once. The console shows "PC sound for recording: Shared / Not shared yet" with Share now / Stop sharing.
- **Silent recordings fixed:** the AudioContext is created and resumed inside the click; before, it was created after the share picker, when Chrome may start it suspended and record silence.
- Clearer microphone permission message.

Nothing about storage changed: recordings are still written only to the folder on the caller's computer.

## Tests
`tests/v566-call-console.test.mjs` 52 passed (6 new checks), `v567-own-data` 36, `v5548-calling-tracker` 37, `scripts/check.mjs` OK. `/js/*` is no-cache, so no page rebuild is needed.
