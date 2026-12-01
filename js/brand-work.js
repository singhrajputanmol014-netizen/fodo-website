/* FODO home page (v56): a click on a logo in "Brands we have worked with" opens that brand's details in a dialog.
   The details are already in the page (hidden .bw-item blocks inside <dialog id="brand-work">); this file only shows the right one.
   No inline handlers (CSP). Works with keyboard: Enter / Space on a logo, Esc or the close button to leave, focus returns to the logo. */
(function () {
  var dlg = document.getElementById("brand-work"); if (!dlg) return;
  var last = null;
  function open(id, from) {
    var item = document.getElementById("bw-" + id); if (!item) return;
    dlg.querySelectorAll(".bw-item").forEach(function (x) { x.hidden = x !== item; });
    var name = item.querySelector(".bw-name"); if (name) dlg.setAttribute("aria-label", name.textContent);
    last = from || null;
    if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  function close() { if (typeof dlg.close === "function" && dlg.open) dlg.close(); else dlg.removeAttribute("open"); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".bb-btn[data-brand]");
    if (b) { open(b.getAttribute("data-brand"), b); return; }
    if (e.target.closest && e.target.closest("[data-bw-close]")) { close(); return; }
    if (e.target === dlg) close();   /* a click on the dimmed area around the card */
  });
  dlg.addEventListener("close", function () { if (last && last.focus) { try { last.focus({ preventScroll: true }); } catch (e) {} } last = null; });
})();
