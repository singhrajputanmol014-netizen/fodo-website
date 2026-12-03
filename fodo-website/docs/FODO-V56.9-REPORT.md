# FODO v56.9 report (3 December 2026): illustration loops play on phones

## What changed
- `js/boot-tail.js`: the loader for `js/vis-video.js` no longer waits for a 1024 px wide screen. It loads on every page that has a `.vis-video[data-video]` element, phones included.
- `js/vis-video.js`: the `min-width: 1024px` gate is gone. Reduced motion, Save-Data and 2G connections still keep the still image (nothing is downloaded for them).
- Phone playback (iPhone Safari, Android Chrome): the video is created with `muted`, `defaultMuted`, `autoplay`, `playsinline`, `webkit-playsinline` and `disablepictureinpicture`, and `play()` is called right after it is attached (iOS does not fire `canplay` before a play request). The clip fades in only on the `playing` event, so a phone that refuses autoplay keeps showing the image, never a blank box.
- Clips still load only when the figure comes into view (IntersectionObserver, 200 px margin) and pause off screen, so a phone downloads only the clips a visitor actually scrolls to.

## Tests
- `tests/v56-site.test.mjs`: the static check now asserts there is no width gate and that `playsinline` + `v.play()` are present; the browser check expects the standout loop to play muted at both 1440 px and 390 px. 56 passed, 0 failed.
- `node scripts/check.mjs`: OK. `tests/v508-csp.test.js`: passes.

## Deploy note
`/js/*` is served `no-cache`, so only the two JS files need to reach the live site; no page rebuild is required.
