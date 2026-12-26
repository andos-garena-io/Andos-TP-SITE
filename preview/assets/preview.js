/* ANDOS Preview Lab — isolated interactive logic (no production dependency) */
(function () {
  "use strict";

  // Tabs
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".pv-tab"));
  var panels = Array.prototype.slice.call(document.querySelectorAll(".pv-tabpanel"));
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) { t.classList.remove("is-active"); t.setAttribute("aria-selected", "false"); });
      panels.forEach(function (p) { p.classList.remove("is-active"); });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      var panel = document.getElementById(tab.getAttribute("data-tab"));
      if (panel) panel.classList.add("is-active");
    });
  });

  // Form (preview-only, no network)
  var form = document.getElementById("pv-form");
  var msg = document.getElementById("pv-form-msg");
  if (form && msg) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (document.getElementById("pv-name").value || "").trim();
      var plan = document.getElementById("pv-plan").value;
      if (!name) {
        msg.textContent = "Please enter a display name (preview only — nothing is sent).";
        return;
      }
      msg.textContent = "Preview OK: " + name + " · " + plan + " (nothing sent to production).";
    });
  }

  // Toast
  var toastBtn = document.getElementById("pv-toast-btn");
  var toast = document.getElementById("pv-toast");
  var toastTimer = null;
  if (toastBtn && toast) {
    toastBtn.addEventListener("click", function () {
      toast.classList.add("is-visible");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove("is-visible"); }, 2600);
    });
  }

  // Viewport readout
  var vp = document.getElementById("pv-viewport");
  var bp = document.getElementById("pv-bp");
  function updateViewport() {
    var w = window.innerWidth;
    if (vp) vp.textContent = w + "px";
    if (bp) {
      bp.textContent = w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
    }
  }
  window.addEventListener("resize", updateViewport, { passive: true });
  updateViewport();

  // This preview is deployed as a separate origin. Do not register a service
  // worker here. A future same-origin proxy requires an explicit production
  // service-worker bypass and must not be enabled without approval.
})();
