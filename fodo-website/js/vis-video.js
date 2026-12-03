/* FODO (v56.1, v56.2): illustrations that also exist as short muted Flow video loops (assets/video/<name>-<size>.mp4).
   The <img> is always in the page (it is the clip's first frame, the phone version and the no-JS version). On every screen (phones too since v56.9) with
   motion allowed and no Save-Data, the clip is attached when the element comes into view and plays muted; it pauses off screen.
   Nothing is downloaded otherwise. A clip that fails to load is removed and the image stays. */
(function () {
  var els = document.querySelectorAll(".vis-video[data-video]"); if (!els.length) return;
  var c = navigator.connection || {};
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || c.saveData || /2g/.test(c.effectiveType || "")) return;   /* v56.9 phones play the loops too */
  function attach(el) {
    if (el.dataset.done) return; el.dataset.done = "1";
    var img = el.querySelector("img"), v = document.createElement("video");
    v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("autoplay", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.setAttribute("disablepictureinpicture", ""); v.preload = "auto"; v.className = "vis"; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
    if (img) v.poster = img.currentSrc || img.src;
    /* v56.9 iPhone Safari does not fire canplay before play(), so play right away and show the clip once frames really move */
    v.addEventListener("playing", function () { el.classList.add("playing"); }, { once: true });
    v.addEventListener("canplay", function () { v.play().catch(function () {}); }, { once: true });
    v.addEventListener("error", function () { v.remove(); el.classList.remove("playing"); });
    v.src = el.getAttribute("data-video");
    el.appendChild(v); v.play().catch(function () {});
  }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var el = e.target, v = el.querySelector("video");
    if (e.isIntersecting) { attach(el); v = el.querySelector("video"); if (v && v.paused && el.classList.contains("playing")) v.play().catch(function () {}); }
    else if (v && !v.paused) v.pause(); }); }, { rootMargin: "200px 0px" });
  els.forEach(function (el) { io.observe(el); });
})();
