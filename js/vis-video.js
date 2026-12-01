/* FODO (v56.1): an illustration that also exists as a short muted video loop (assets/video/<name>-800.webm / .mp4).
   The <img> is always in the page (poster, phone version, no-JS version). On wide screens with motion allowed and no Save-Data,
   the clip is attached when the figure comes into view and plays muted; it pauses off screen. Nothing is downloaded otherwise. */
(function () {
  var figs = document.querySelectorAll(".vis-video[data-video]"); if (!figs.length) return;
  var c = navigator.connection || {};
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(min-width: 1024px)").matches || c.saveData || /2g/.test(c.effectiveType || "")) return;
  function attach(fig) {
    if (fig.dataset.done) return; fig.dataset.done = "1";
    var img = fig.querySelector("img"), base = fig.getAttribute("data-video"), v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto"; v.poster = img.currentSrc || img.src; v.className = "vis"; v.width = 1152; v.height = 864; v.setAttribute("aria-label", img.alt);
    [["webm", "video/webm"], ["mp4", "video/mp4"]].forEach(function (p) { var s = document.createElement("source"); s.src = base + "." + p[0]; s.type = p[1]; v.appendChild(s); });
    v.addEventListener("canplay", function () { fig.classList.add("playing"); v.play().catch(function () {}); }, { once: true });
    v.addEventListener("error", function () { v.remove(); fig.classList.remove("playing"); }, true);
    fig.appendChild(v);
  }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target.querySelector("video"); if (e.isIntersecting) { attach(e.target); v = e.target.querySelector("video"); if (v && v.paused && e.target.classList.contains("playing")) v.play().catch(function () {}); } else if (v && !v.paused) v.pause(); }); }, { rootMargin: "200px 0px" });
  figs.forEach(function (f) { io.observe(f); });
})();
