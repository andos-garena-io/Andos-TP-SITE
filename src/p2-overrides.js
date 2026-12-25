/* ANDOS Phase-2 workspace overrides — Round1 (P10* +P11+P2+P3+P4+P5+P6+P8+P9+P15) + Round2 (P7+P12+P13*+P16+P17+P18+E3*+E4*).
   * = bundle string-patch ke saath milkar kaam karta hai. LIVE PAR NAHI — sirf workspace preview. */
(function () {
"use strict";
var W = window;
W.__p2 = { t0: Date.now(), log: [] };
function p2log(m) { try { W.__p2.log.push((Date.now() - W.__p2.t0) + ":" + m); } catch (e) {} }
function cur() { try { return String(typeof currentPage !== "undefined" ? currentPage : ""); } catch (e) { return ""; } }

/* ================= P17: storage safety ================= */
try {
  var proto = Object.getPrototypeOf(localStorage);
  var _set = proto.setItem, _get = proto.getItem;
  proto.setItem = function (k, v) { try { return _set.call(this, k, v); } catch (e) { p2log("quota:" + k); return false; } };
  proto.getItem = function (k) { try { return _get.call(this, k); } catch (e) { return null; } };
} catch (e) {}
W.safeGet = function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
W.safeSet = function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };

/* ================= P11: support-bot fallback ================= */
W.scAutoReply = function (msg) {
  var a = String(msg || "").toLowerCase();
  if (!a.trim()) return "Kuch likho to sahi — order ID, ya 'refund', 'topup', 'login' jaisa shabd bhejo, main turant jawab dunga.";
  var R = [
    [/refund|return|paise wapas/, "Refund ke liye: Orders page par apna order kholo, wahan support/refund option milega. UTR ya payment screenshot ready rakho — support 24x7 hai."],
    [/order|deliver|payment|utr|transaction/, "Order/payment sawal ke liye apna Order ID (jaise #VSMXXXXXX) bhejo, main status check me madad karunga."],
    [/diamond|topup|top-up|recharge|free ?fire|bgmi/, "Top-up: Categories > game > plan chuno. Payment ke baad items 5-30 min me credit hote hain. Der ho to Order ID bhejo."],
    [/login|password|otp|account/, "Login issue? 'Continue as Guest' se turant andar aa sakte ho, ya Google login dobara try karo."],
    [/fraud|scam|fake|hack/, "Suraksha: ANDOS kabhi OTP/password nahi maangta. Kisi ne paise maange hon to turant Support par report karo."],
    [/refer/, "Refer & Earn: Account page par apna referral code share karo — har safal referral par reward milta hai."],
    [/member|weekly|monthly/, "Membership plans Categories me milenge — Weekly/Monthly par aksar extra discount chalta hai."],
    [/namaste|^hi$|hello|^hey|hey |^yo/, "Namaste! Main ANDOS assistant hoon. Order, refund, top-up ya account — kya madad chahiye?"],
    [/thank|shukriya|dhanyavad/, "Khush raho! Aur kuch chahiye to bas likh do."],
    [/human|agent|support|ticket|call/, "Human support ke liye Support page par ticket banao — team jald jawab degi. Sath me Order ID zaroor likho."]
  ];
  for (var i = 0; i < R.length; i++) { if (R[i][0].test(a)) return R[i][1]; }
  return "Samajh gaya. Behtar madad ke liye apna Order ID ya service ka naam bhejo — ya Support page par ticket banao.";
};

/* ================= P9: section scroll-top + save/restore ================= */
W.__p2Saved = {};
W.__p2LastWasBack = false;
W.__p2ScrollTop = function (smooth) {
  try {
    var p = cur();
    var sec = p && document.querySelector('.page-section[data-sec="' + p + '"]');
    var m = document.querySelector("main.andos-main");
    var el = null;
    if (sec && sec.scrollHeight > sec.clientHeight + 2) el = sec;
    else if (m && m.scrollHeight > m.clientHeight + 2) el = m;
    if (el) { try { el.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" }); } catch (_) { el.scrollTop = 0; } }
    else { try { window.scrollTo(0, 0); } catch (_) {} }
  } catch (e) { try { window.scrollTo(0, 0); } catch (_) {} }
};
function __p2SaveScroll() {
  try {
    var p = cur(); if (!p) return;
    var sec = document.querySelector('.page-section[data-sec="' + p + '"]');
    var m = document.querySelector("main.andos-main");
    W.__p2Saved[p] = (sec && sec.scrollTop) || (m && m.scrollTop) || window.scrollY || 0;
  } catch (e) {}
}
try {
  __andosRestoreScroll = function () {
    try {
      var back = W.__p2LastWasBack; W.__p2LastWasBack = false;
      try { if (typeof W.__andosApplyStatus === "function") W.__andosApplyStatus(); } catch (_) {}
      /* F1 (deepfix): app ke render() ka save (__andosRS) bhi restore karo — P2 ne app ke
         __andosRestoreScroll ko shadow kar diya tha, isliye har snapshot-render par scroll 0 ho jata tha. */
      try {
        var rs = W.__andosRS; W.__andosRS = null;
        if (rs && String(cur() || "") === String(rs.p) && (rs.y > 0 || rs.sc)) {
          var navFresh = false;
          try { navFresh = (Date.now() - (W.__andosNavTapT || 0)) < 1200; } catch (_) {}
          /* navFresh = nav ke turant baad RS skip (tab-tap = top par shuru). LEKIN agar
             user nav ke BAAD scroll kar chuka hai (__p2LastAct > __andosNavTapT) to uska
             position sacred hai — skip mat karo (warna swap-clamp 0 par stuck = snap-to-top). */
          var userScrolledAfterNav = false;
          try { userScrolledAfterNav = (W.__p2LastAct || 0) > (W.__andosNavTapT || 0); } catch (_) {}
          if (!navFresh || userScrolledAfterNav) {
            var rsy = rs.y || 0, rssc = !!rs.sc, rsp = String(rs.p);
            var applyRS = function () {
              try {
                var sec = document.querySelector('.page-section[data-sec="' + rsp + '"]');
                var m = document.querySelector("main.andos-main");
                var host = null, live = 0;
                if (sec && sec.scrollHeight > sec.clientHeight + 2) { host = sec; live = sec.scrollTop; }
                else if (m && m.scrollHeight > m.clientHeight + 2) { host = m; live = m.scrollTop; }
                if (!host) return;                       /* layout ready nahi — retry neeche guarded hai */
                if (live > 2 && live !== rsy) return;    /* user ne capture ke baad scroll kar liya — uska position hi sahi hai (SNAP-BACK GUARD) */
                W.__p2SelfScroll = true;
                host.scrollTop = rsy;
                setTimeout(function () { try { W.__p2SelfScroll = false; } catch (_) {} }, 80);
                var n = document.querySelector("nav.glass-nav");
                if (n && rssc) n.classList.add("is-scrolled");
                if (typeof W.syncHomeHeroNav === "function") { try { W.syncHomeHeroNav(rsy); } catch (_) {} }
              } catch (_) {}
            };
            /* single immediate pass + guarded layout retries — NO unguarded 250ms re-apply
               (woh user ke fresh scroll ko stale y par wapas kheenchta tha = snap-back) */
            applyRS(); requestAnimationFrame(applyRS); setTimeout(applyRS, 120); setTimeout(applyRS, 350);
            return;
          }
        }
      } catch (_) {}
      if (!back) return;
      var p = cur(), y = W.__p2Saved[p] || 0;
      if (!(y > 0)) return;
      var apply = function () {
        try {
          var sec = document.querySelector('.page-section[data-sec="' + p + '"]');
          var m = document.querySelector("main.andos-main");
          var host = null, live = 0;
          if (sec && sec.scrollHeight > sec.clientHeight + 2) { host = sec; live = sec.scrollTop; }
          else if (m && m.scrollHeight > m.clientHeight + 2) { host = m; live = m.scrollTop; }
          if (!host) return;
          if (live > 2 && live !== y) return;           /* user already owns the position — no snap-back */
          W.__p2SelfScroll = true;
          host.scrollTop = y;
          setTimeout(function () { try { W.__p2SelfScroll = false; } catch (_) {} }, 80);
          var n = document.querySelector("nav.glass-nav");
          if (n && y > 10) n.classList.add("is-scrolled");
          if (typeof W.syncHomeHeroNav === "function") { try { W.syncHomeHeroNav(y); } catch (_) {} }
          if (typeof W.__andosApplyStatus === "function") { try { W.__andosApplyStatus(); } catch (_) {} }
        } catch (_) {}
      };
      apply(); requestAnimationFrame(apply); setTimeout(apply, 120); setTimeout(apply, 350);
    } catch (_) {}
  };
} catch (e) { p2log("restore-wrap-fail"); }

/* ================= P10: scroll ownership (user gesture = sacred) =================
   __p2LastAct  = last user MOVEMENT (touchmove/wheel/scroll) — isse andos6 ka render()
                  background-timer re-render ko gesture ke beech me chalne se rokta hai.
   __p2LastTouch = last touchstart (spec: touch tracking; nav-tap ko block nahi karta).
   __p2SelfScroll = restore ke apne scrollTop writes — user-activity me count NAHI hote.
   Restore side: live-guard (upar) kabhi user ka fresh position overwrite nahi karta. */
try {
  W.__p2LastAct = 0;
  W.__p2LastTouch = 0;
  W.__p2SelfScroll = false;
  var __p2MarkAct = function () { try { if (!W.__p2SelfScroll) W.__p2LastAct = Date.now(); } catch (_) {} };
  document.addEventListener("touchstart", function () { try { W.__p2LastTouch = Date.now(); } catch (_) {} }, { capture: true, passive: true });
  document.addEventListener("touchmove", __p2MarkAct, { capture: true, passive: true });
  document.addEventListener("wheel", __p2MarkAct, { capture: true, passive: true });
  document.addEventListener("scroll", __p2MarkAct, { capture: true, passive: true });
} catch (_) {}

/* ================= P6: single identity ================= */
try { if (typeof NAV_ROOT_TABS !== "undefined" && NAV_ROOT_TABS.indexOf("account") === -1) NAV_ROOT_TABS.push("account"); } catch (e) {}
/* P6: notif card (bundle version currentPage==="profile" + missing .page-enter ki wajah se dead) */
function __p2EnsureNotifCard() {
  try {
    if (document.getElementById("notifToggleCard")) return;
    var sec = document.querySelector('.page-section[data-sec="account"]');
    if (!sec) return;
    var c = "1"; try { c = localStorage.getItem("andos_notif_on") || "1"; } catch (_) {}
    var f = document.createElement("div");
    f.id = "notifToggleCard";
    f.style.cssText = "margin:14px 16px 0;padding:14px;border-radius:16px;background:#fff;border:1px solid rgba(0,0,0,.08);display:flex;align-items:center;gap:10px;box-shadow:0 8px 20px -12px rgba(15,23,42,.2);";
    f.innerHTML = '<span style="width:36px;height:36px;border-radius:12px;background:#eef2ff;color:#4338ca;display:flex;align-items:center;justify-content:center;font-size:14px;"><i class="fa-solid fa-bell"></i></span>' +
      '<div style="flex:1;min-width:0;"><b style="font-size:12px;font-weight:900;color:#111827;display:block;">Notifications</b><span style="font-size:9px;color:#6b7280;font-weight:700;">Flash deals & alerts push \u2014 on/off</span></div>' +
      '<label style="position:relative;width:46px;height:26px;flex:0 0 auto;display:inline-block;"><input id="notifOnChk" type="checkbox" style="opacity:0;width:100%;height:100%;margin:0;cursor:pointer;"' + (c === "1" ? " checked" : "") + '><span id="notifTrack" style="position:absolute;top:0;left:0;right:0;bottom:0;border-radius:999px;background:' + (c === "1" ? "#22c55e" : "#cbd5e1") + ';transition:.2s;"></span><span id="notifKnob" style="position:absolute;top:3px;left:' + (c === "1" ? "23px" : "3px") + ';width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 2px 6px rgba(0,0,0,.25);"></span></label>';
    if (sec.firstChild) sec.insertBefore(f, sec.firstChild); else sec.appendChild(f);
    f.querySelector("#notifOnChk").addEventListener("change", function () {
      var k = this.checked ? "1" : "0";
      try { localStorage.setItem("andos_notif_on", k); } catch (P) {}
      f.querySelector("#notifKnob").style.left = this.checked ? "23px" : "3px";
      f.querySelector("#notifTrack").style.background = this.checked ? "#22c55e" : "#cbd5e1";
      try { showToast(this.checked ? "\u{1F514} Notifications ON" : "\u{1F515} Notifications OFF", "success"); } catch (P) {}
    });
    p2log("notif-card-injected");
  } catch (_) {}
}

/* ================= P2: neutralise dead slider binder (CSS lock alag file me) ================= */
try { W.__andosBindSlider = function () {}; } catch (e) {}

/* ================= P4: versioned section invalidation ================= */
var P2_SEC_KEYS = {
  orders: ["andos_orders"],
  wallet: ["andos_wallet", "andos_transactions", "andos_loyalty"],
  account: ["andos_user", "andos_guest_profile", "andos_user_profile", "andos_notifications", "andos_notifs"]
};
function __p2FNV(s) {
  var h = 0x811c9dc5;
  s = String(s == null ? "~" : s);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ("0000000" + h.toString(16)).slice(-8);
}
function __p2Sig(sec) {
  try {
    return (P2_SEC_KEYS[sec] || []).map(function (k) {
      var v = null;
      try { v = localStorage.getItem(k); } catch (_) { v = null; }
      return k + "=" + __p2FNV(k + "\n" + (v == null ? "~" : v));
    }).join("|");
  } catch (e) { return "err"; }
}
try {
  var __fillOrig = __fillMainSection;
  __fillMainSection = function (e) {
    try {
      var sec = document.querySelector('.page-section[data-sec="' + e + '"]');
      if (sec && sec.getAttribute("data-filled") === "1" && P2_SEC_KEYS[e]) {
        if (sec.dataset.p2v && sec.dataset.p2v !== __p2Sig(e)) { sec.removeAttribute("data-filled"); p2log("invalidate:" + e); }
      }
    } catch (_) {}
    var r = __fillOrig(e);
    try {
      var s2 = document.querySelector('.page-section[data-sec="' + e + '"]');
      if (s2 && P2_SEC_KEYS[e]) s2.dataset.p2v = __p2Sig(e);
      if (e === "account") __p2EnsureNotifCard();
    } catch (_) {}
    return r;
  };
} catch (e) { p2log("fill-wrap-fail"); }

/* ================= P5: trailing render replay + F2 coalesce ================= */
try {
  var __renderOrig = render, __p2Armed = false, __p2Pending = false;
  render = function () {
    try {
      /* F2 (deepfix): 1s coalesce — Firestore burst (orders+requests+users lagbhag ek saath aaye to)
         ek hi rebuild me simte. Tab-switch render hamesha immediate (navigation me der nahi). */
      if (!W.__andosTabSwitch) {
        var __now = Date.now();
        if (W.__p2LastRenderT && (__now - W.__p2LastRenderT) < 1000) {
          __p2Pending = true; p2log("render-coalesce");
          if (!__p2Armed) {
            __p2Armed = true;
            var __wait = 1000 - (__now - W.__p2LastRenderT); if (__wait < 80) __wait = 80;
            setTimeout(function () {
              try {
                __p2Armed = false;
                if (__p2Pending && !W.__andosRenderQueued) {
                  __p2Pending = false; p2log("render-coalesced");
                  __renderOrig(); W.__p2LastRenderT = Date.now();
                  try { __p3MediaVideos(cur()); } catch (_) {}
                } else if (__p2Pending) { try { render(); } catch (_) {} }
              } catch (_) { __p2Armed = false; }
            }, __wait);
          }
          return;
        }
      }
    } catch (_) {}
    try {
      if (W.__andosRenderQueued && !W.__andonTabSwitch) {
        __p2Pending = true; p2log("render-drop");
        if (!__p2Armed) {
          __p2Armed = true;
          var arm = function () {
            try {
              if (!W.__andosRenderQueued) {
                __p2Armed = false;
                if (__p2Pending) { __p2Pending = false; p2log("render-replay"); __renderOrig(); W.__p2LastRenderT = Date.now(); try { __p3MediaVideos(cur()); } catch (_) {} }
              } else requestAnimationFrame(arm);
            } catch (_) { __p2Armed = false; }
          };
          requestAnimationFrame(arm);
        }
        return;
      }
    } catch (_) {}
    var __p3rr = __renderOrig();
    try { W.__p2LastRenderT = Date.now(); } catch (_) {}
    try { __p3MediaVideos(cur()); } catch (_) {}
    return __p3rr;
  };
} catch (e) { p2log("render-wrap-fail"); }

/* ================= P8 history bridge + P15 hash router ================= */
W.__p2Seq = 0; W.__p2Popping = false; W.__p2LastSeq = 0;
var P2_HASH = { home: "home", categories: "categories", orders: "orders", wallet: "wallet", account: "account", profile: "account", support: "support", search: "search", freefire: "plans:freefire", bgmi: "plans:bgmi" };
function __p2RouteHash() {
  try {
    var h = String(location.hash || "").replace(/^#\/?/, "").split("?")[0];
    var t = P2_HASH[h];
    if (!t) return false;
    if (t.indexOf("plans:") === 0) { navigate("plans", { service: t.slice(6) }); return true; }
    navigate(t); return true;
  } catch (e) { return false; }
}
W.__p2HistPush = function () {
  try {
    var p = cur() || "home", svc = null, cat = null;
    try { svc = (typeof selectedService !== "undefined") ? selectedService : null; } catch (_) {}
    try { cat = (typeof selectedCategory !== "undefined") ? selectedCategory : null; } catch (_) {}
    W.__p2Seq++; W.__p2LastSeq = W.__p2Seq;
    history.pushState({ p2: W.__p2Seq, page: p, service: svc, category: cat }, "", "#" + p);
  } catch (e) {}
};
W.addEventListener("popstate", function (ev) {
  try {
    var st = (ev && ev.state) || {};
    var seq = (typeof st.p2 === "number") ? st.p2 : 0;
    W.__p2Popping = true; setTimeout(function () { W.__p2Popping = false; }, 400);
    if (st.page && seq >= W.__p2LastSeq && seq > 0) { W.__p2LastSeq = seq; navigate(st.page, { _back: true, service: st.service, category: st.category }); }
    else { W.__p2LastSeq = seq; goBack(); }
  } catch (e) { try { goBack(); } catch (_) {} }
});
W.addEventListener("hashchange", function () {
  try {
    if (W.__p2Popping) return;
    var h = String(location.hash || "").replace(/^#\/?/, "").split("?")[0];
    var p = cur();
    if (!h || h === p || (h === "profile" && p === "account")) return;
    __p2RouteHash();
  } catch (e) {}
});
var __p2BootHash = false, __p2BootTarget = null;
function __p2BootHashRun() {
  if (__p2BootHash) return; __p2BootHash = true;
  try {
    var h = String(location.hash || "").replace(/^#\/?/, "").split("?")[0];
    if (h.length > 1 && P2_HASH[h]) { __p2BootTarget = h; __p2RouteHash(); }
  } catch (_) {}
  /* boot/splash override se deep-link bachao: user-touch na ho to 3 retry */
  try { document.addEventListener("pointerdown", function () { __p2BootTarget = null; }, { capture: true, passive: true }); } catch (_) {}
  var n = 0;
  var retry = function () {
    try {
      if (!__p2BootTarget) return;
      var want = P2_HASH[__p2BootTarget];
      var wantPage = want.indexOf("plans:") === 0 ? "plans" : want;
      if (cur() !== wantPage && cur() === "home") { __p2RouteHash(); p2log("hash-retry:" + __p2BootTarget); }
      else { __p2BootTarget = null; return; }
    } catch (_) {}
    if (++n < 3) setTimeout(retry, 2200);
  };
  setTimeout(retry, 2200);
}
try { document.addEventListener("andos:auth:resolved", function () { setTimeout(__p2BootHashRun, 500); }); } catch (_) {}
function __p2Authed() {
  try { if (typeof user !== "undefined" && user && (user.loggedIn || user.uid)) return true; } catch (_) {}
  return false;
}
var __p2FbN = 0;
var __p2Fallback = function () {
  try {
    if (__p2BootHash) return;
    if (__p2Authed() && cur() === "home") { __p2BootHashRun(); return; }
  } catch (_) {}
  if (__p2Authed() && ++__p2FbN < 4) setTimeout(__p2Fallback, 5000);
};
setTimeout(__p2Fallback, 7000);

/* ================= P7: overlay pages ================= */
W.__p2OverlayOpen = null;
function __p2OverlayClose() { try { var o = document.getElementById("p2Overlay"); if (o) o.remove(); } catch (_) {} W.__p2OverlayOpen = null; }
W.__p2OverlayClose = __p2OverlayClose;
function __p2Esc(s) {
  try { if (typeof escapeHtml === "function") return escapeHtml(String(s == null ? "" : s)); } catch (_) {}
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function __p3BuildTag() {
  try { if (W.__ANDOS_BUILD_ID) return String(W.__ANDOS_BUILD_ID); } catch (_) {}
  try { var m = document.querySelector('meta[name="andos-build"]'); if (m && m.content) return String(m.content); } catch (_) {}
  return "dev";
}
function __p2Overlay(kind) {
  try {
    __p2OverlayClose(); W.__p2OverlayOpen = kind;
    var title = "", body = "";
    if (kind === "about") {
      title = "About ANDOS";
      body = '<p><b>ANDOS</b> — gaming top-up & digital services panel.</p>' +
        '<p class="p2-muted">Build ' + __p2Esc(__p3BuildTag()) + '</p>' +
        '<h4>Is update me</h4><p><span class="p2-badge">Back-button sync</span><span class="p2-badge">Fresh orders</span><span class="p2-badge">Support bot</span></p>' +
        '<button class="p2-btn" id="p2GoSupport">Support se baat karo</button>';
    } else if (kind === "favorites") {
      title = "My Favorites";
      var favs = [];
      try { favs = JSON.parse(localStorage.getItem("andos_favorites") || "[]") || []; } catch (_) { favs = []; }
      if (!favs.length) body = '<p class="p2-muted">Abhi koi favorite nahi hai. Services par dil (♥) dabakar yahan jodo.</p><button class="p2-btn" id="p2GoCat">Services dekho</button>';
      else body = favs.slice(0, 50).map(function (f) {
        var nm = (f && (f.title || f.name || f.id)) || "Saved item";
        return '<div class="p2-row"><div><b>' + __p2Esc(nm) + '</b></div></div>';
      }).join("");
    } else if (kind === "refer") {
      title = "Refer & Earn";
      var code = "";
      try { code = localStorage.getItem("andos_referrer_code") || ""; } catch (_) {}
      if (!code) { try { var u = JSON.parse(localStorage.getItem("andos_user") || "null"); code = (u && (u.publicId || u.username)) || ""; } catch (_) {} }
      if (!code) code = "ANDOS-HQ";
      body = '<p>Doston ko invite karo, har safal referral par reward pao.</p><div class="p2-code">' + __p2Esc(code) + '</div>' +
        '<button class="p2-btn" id="p2CopyRef">Code copy karo</button>' +
        '<button class="p2-btn light" id="p2ShareRef">WhatsApp par bhejo</button>';
    } else {
      title = "ANDOS Trust";
      body = '<p><span class="p2-badge">Secure payments</span><span class="p2-badge">Instant delivery</span><span class="p2-badge">24x7 support</span></p>' +
        '<p class="p2-muted">Trust video jald aa raha hai. Tab tak ratings aur support yahan hai.</p>' +
        '<button class="p2-btn" id="p2GoSupport2">Support kholo</button>';
    }
    var d = document.createElement("div");
    d.id = "p2Overlay"; d.className = "p2-overlay";
    d.innerHTML = '<div class="p2-sheet" role="dialog" aria-label="' + __p2Esc(title) + '"><div class="p2-head"><b>' + __p2Esc(title) + '</b><button id="p2X" aria-label="Band karo">✕</button></div><div class="p2-body">' + body + '</div></div>';
    document.body.appendChild(d);
    d.addEventListener("click", function (ev) { if (ev.target === d || (ev.target && ev.target.id === "p2X")) __p2OverlayClose(); });
    var q = function (id) { return document.getElementById(id); };
    if (q("p2GoSupport")) q("p2GoSupport").onclick = function () { __p2OverlayClose(); navigate("support"); };
    if (q("p2GoSupport2")) q("p2GoSupport2").onclick = function () { __p2OverlayClose(); navigate("support"); };
    if (q("p2GoCat")) q("p2GoCat").onclick = function () { __p2OverlayClose(); navigate("categories"); };
    if (q("p2CopyRef")) q("p2CopyRef").onclick = function () {
      var c = code;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c).then(function () { try { showToast("Referral code copy ho gaya", "success"); } catch (_) {} });
        else throw 0;
      } catch (_) { try { showToast("Code: " + c, "info"); } catch (__) {} }
    };
    if (q("p2ShareRef")) q("p2ShareRef").onclick = function () {
      try { window.open("https://wa.me/?text=" + encodeURIComponent("ANDOS par aao! Mera referral code: " + code + " — https://andostosites.vercel.app"), "_blank"); } catch (_) {}
    };
  } catch (e) { p2log("overlay-fail:" + kind); }
}
W.__p2Overlay = __p2Overlay;
try { W.openTrustVideo = function () { __p2Overlay("trustvideo"); }; } catch (_) {}

/* ================= navigate wrapper: P3 + P7 + P8-push + P9-save ================= */
try {
  var __navOrig = navigate;
  navigate = function (e, t) {
    t = t || {};
    var prev = cur();
    if (!t._back && ["about", "favorites", "refer", "trustvideo"].indexOf(e) !== -1) { __p2Overlay(e); return; }
    if (e === "category" && t.category && !t._back && prev !== "categories") {
      __p2SaveScroll();
      __navOrig("categories", {});
      try {
        navStack.push({ page: prev, category: (typeof selectedCategory !== "undefined" ? selectedCategory : null), service: (typeof selectedService !== "undefined" ? selectedService : null) });
        if (navStack.length > 16) navStack.shift();
      } catch (_) {}
      try { window.openExploreCat(t.category); } catch (_) {}
      W.__p2LastWasBack = false; W.__p2HistPush();
      try { W.__p3TabSync(prev, false); } catch (_) {}
      return;
    }
    if (!t._back) __p2SaveScroll(); else W.__p2LastWasBack = true;
    var r = __navOrig(e, t);
    /* P11 (tab-switch reset): forward nav par incoming section hamesha top par —
       display:none se bacha stale scrollTop (kabhi 329, kabhi 0 = racy state) khatam.
       Stale render-snapshot bhi drop warna delayed applyRS purani position wapas laayega. */
    if (!t._back) {
      try {
        var __np = cur();
        var __ns = __np && document.querySelector('.page-section[data-sec="' + __np + '"]');
        if (__ns && __ns.scrollTop > 0) { __ns.scrollTop = 0; }
        else if (!__ns) {
          var __nm = document.querySelector('main.andos-main');
          if (__nm && __nm.scrollHeight > __nm.clientHeight + 2 && __nm.scrollTop > 0) { __nm.scrollTop = 0; }
        }
        if (W.__andosRS && String(W.__andosRS.p || "") === String(__np || "")) { W.__andosRS = null; }
      } catch (_) {}
    }
    try { W.__p3TabSync(prev, !!t._back); } catch (_) {}
    if (!t._back) { try { W.__p2HistPush(); } catch (_) {} }
    try { if (cur() === "account") __p2EnsureNotifCard(); } catch (_) {}
    return r;
  };
} catch (e) { p2log("nav-wrap-fail"); }

/* ---- P3 defence-in-depth: direct openExploreCat calls ---- */
try {
  if (typeof window.openExploreCat === "function") {
    var __oxOrig = window.openExploreCat;
    window.openExploreCat = function (cat) {
      try { if (cur() !== "categories") { navigate("category", { category: cat }); return true; } } catch (_) {}
      return __oxOrig(cat);
    };
  }
} catch (_) {}

/* ---- goBack: close P7 overlay first ---- */
try {
  var __gbOrig = goBack;
  goBack = function (x) {
    try { if (W.__p2OverlayOpen) { __p2OverlayClose(); return; } } catch (_) {}
    return __gbOrig(x);
  };
} catch (_) {}

/* ================= P12: search clear + focus race ================= */
try {
  if (typeof openSearchPage === "function") {
    var __osOrig = openSearchPage;
    openSearchPage = function () {
      __osOrig();
      var n = 0;
      var f = function () {
        try {
          var el = document.getElementById("globalSearchInput");
          if (el) {
            try { el.focus({ preventScroll: true }); } catch (_) { try { el.focus(); } catch (__) {} }
            var L = (el.value || "").length;
            try { el.setSelectionRange(L, L); } catch (_) {}
            if (document.activeElement === el) return;
          }
        } catch (_) {}
        if (++n < 10) setTimeout(f, 80);
      };
      requestAnimationFrame(function () { requestAnimationFrame(f); });
    };
  }
} catch (_) {}
try {
  W.clearSearch = function () {
    try {
      var el = document.getElementById("globalSearchInput") || document.getElementById("serviceSearch");
      try { searchQuery = ""; } catch (_) {}
      try { _searchSelection = { start: 0, end: 0 }; } catch (_) {}
      if (el) {
        el.value = "";
        try { el.dispatchEvent(new Event("input", { bubbles: true })); } catch (_) {}
        try { el.focus(); } catch (_) {}
      }
      try { if (typeof refreshSearchPageDOM === "function") refreshSearchPageDOM(); } catch (_) {}
      try { if (typeof updateServicesList === "function") updateServicesList(); } catch (_) {}
    } catch (_) {}
  };
} catch (_) {}



/* ================= P3: tab-switch scroll restore + media/vfx lifecycle ================= */
var P3_MAINS = ["home", "categories", "orders", "wallet", "account"];
function __p3RestoreTab(p) {
  try {
    var y = W.__p2Saved[p] || 0;
    if (!(y > 0)) return;
    var apply = function () {
      try {
        var sec = document.querySelector('.page-section[data-sec="' + p + '"]');
        var m = document.querySelector("main.andos-main");
        if (sec && sec.scrollHeight > sec.clientHeight + 2) sec.scrollTop = y;
        else if (m && m.scrollHeight > m.clientHeight + 2) m.scrollTop = y;
        var n = document.querySelector("nav.glass-nav");
        if (n && y > 10) n.classList.add("is-scrolled");
      } catch (_) {}
      try { if (typeof W.__andosApplyStatus === "function") W.__andosApplyStatus(); } catch (_) {}
    };
    apply(); requestAnimationFrame(apply); setTimeout(apply, 250);
  } catch (_) {}
}
function __p3MediaVideos(now) {
  try {
    var vids = document.querySelectorAll("#pageSlider .page-section video");
    for (var i = 0; i < vids.length; i++) {
      try {
        var v = vids[i];
        var sec = v.closest ? v.closest(".page-section") : null;
        if (sec && sec.getAttribute("data-sec") === now) {
          if (v.paused && (v.autoplay || v.classList.contains("v-a") || v.classList.contains("v-on"))) {
            try { var pr = v.play(); if (pr && typeof pr.catch === "function") pr.catch(function () {}); } catch (_) {}
          }
        } else { try { v.pause(); } catch (_) {} }
      } catch (_) {}
    }
  } catch (_) {}
}
function __p3MediaSync(now) {
  try { __p3MediaVideos(now); } catch (_) {}
  try { if (typeof restartHomeCarouselAutoplay === "function") restartHomeCarouselAutoplay(); } catch (_) {}
  try { if (typeof restartPromoBannerAutoplay === "function") restartPromoBannerAutoplay(); } catch (_) {}
}
function __p3VfxSync(now) {
  try {
    var list = document.querySelectorAll(".mmvfx-canvas"), want = false;
    for (var i = 0; i < list.length; i++) {
      var sec = list[i].closest ? list[i].closest(".page-section") : null;
      if (!sec || sec.getAttribute("data-sec") === now) { want = true; break; }
    }
    if (want) { if (typeof W.__p3ResumeVfx === "function") W.__p3ResumeVfx(); }
    else if (typeof W.__p3StopVfx === "function") W.__p3StopVfx();
  } catch (_) {}
}
W.__p3TabSync = function (prev, isBack) {
  try {
    var now = cur();
    __p3MediaSync(now);
    __p3VfxSync(now);
    /* spec (tab-switch reset): forward nav = hamesha clean top-par reset.
       P3 restore SIRF back-nav par — pehle forward par bhi stale __p2Saved lagata
       tha (tour-scroll wapas aa jata tha = glitch). */
    if (P3_MAINS.indexOf(now) !== -1 && isBack) __p3RestoreTab(now);
  } catch (_) {}
};

p2log("boot-ok");
})();
/* VIDFIX: slow net par home video sirf first frame; tez net par autoplay (user order).
   + faststart mp4 rewrite (moov front) taaki first frame jaldi aaye.
   Splash video ko kabhi nahi chhedta (LOCK) — sirf lv_0_ home video. */
(function () {
  if (window.__andosVidFix) return;
  window.__andosVidFix = true;
  var SRC_MATCH = "lv_0_";
  var OLD_MP4 = "lv_0_20261110151827.mp4";
  var FAST_MP4 = "lv_0_20261110151827-fast.mp4";
  var __io = null;
  function isSlow() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (c) {
        if (c.saveData) return true;
        var et = c.effectiveType || "";
        if (et === "slow-2g" || et === "2g" || et === "3g") return true;
      }
    } catch (_) {}
    return false;
  }
  function curSrc(v) {
    try { return v.getAttribute("src") || v.currentSrc || v.src || ""; }
    catch (_) { return ""; }
  }
  function useFast(v) {
    try {
      var s = curSrc(v);
      if (s.indexOf(OLD_MP4) !== -1 && s.indexOf("-fast.mp4") === -1) {
        v.setAttribute("src", s.replace(OLD_MP4, FAST_MP4));
      }
    } catch (_) {}
  }
  function isHidden(v) {
    try { var r = v.getBoundingClientRect(); return (r.width < 2 && r.height < 2); }
    catch (_) { return false; }
  }
  function liteMode(v, why) {
    try {
      if (!v || v.__vidLite) return;
      v.__vidLite = true;
      try { v.removeAttribute("autoplay"); } catch (_) {}
      try { v.pause(); } catch (_) {}
      try {
        var src = curSrc(v);
        v.preload = "metadata";
        try { v.setAttribute("preload", "metadata"); } catch (_) {}
        if (src) { v.src = src; v.load(); }
      } catch (_) {}
      try { v.style.cursor = "pointer"; } catch (_) {}
      try {
        if (!v.__vidTap) {
          v.__vidTap = true;
          v.addEventListener("click", function () {
            try {
              v.__vidLite = false;
              v.preload = "auto";
              try { v.setAttribute("preload", "auto"); } catch (_) {}
              var s2 = curSrc(v);
              if (s2) { v.src = s2; v.load(); }
              var pr = v.play();
              if (pr && pr.catch) pr.catch(function () {});
              try { v.setAttribute("data-vidfix", "tap-play"); } catch (_) {}
            } catch (_) {}
          });
        }
      } catch (_) {}
      try { v.setAttribute("data-vidfix", why || "slow"); } catch (_) {}
    } catch (_) {}
  }
  function fastMode(v) {
    try {
      if (!v || !v.__vidLite) return;
      v.__vidLite = false;
      v.preload = "auto";
      try { v.setAttribute("preload", "auto"); } catch (_) {}
      var s2 = curSrc(v);
      if (s2) { v.src = s2; v.load(); }
      try { v.setAttribute("autoplay", ""); } catch (_) {}
      var pr = v.play();
      if (pr && pr.catch) pr.catch(function () {});
      try { v.setAttribute("data-vidfix", "fast"); } catch (_) {}
    } catch (_) {}
  }
  function watchVisible(v) {
    try {
      if (!("IntersectionObserver" in window)) return;
      if (!__io) {
        __io = new IntersectionObserver(function (es) {
          for (var i = 0; i < es.length; i++) {
            (function (en) {
              try {
                var t = en.target;
                if (en.isIntersecting && !isHidden(t)) {
                  try { __io.unobserve(t); } catch (_) {}
                  if (isSlow()) { if (!t.__vidLite) liteMode(t, "slow-vis"); }
                  else fastMode(t);
                }
              } catch (_) {}
            })(es[i]);
          }
        }, { threshold: 0.05 });
      }
      try { __io.observe(v); } catch (_) {}
    } catch (_) {}
  }
  function check(v) {
    try {
      if (!v || v.__vidChecked) return;
      var src = curSrc(v);
      if (src.indexOf(SRC_MATCH) === -1) return;
      if (v.closest) { try { if (v.closest("#appSplashOverlay")) return; } catch (_) {} }
      v.__vidChecked = true;
      useFast(v);
      if (isHidden(v)) { liteMode(v, "hidden"); watchVisible(v); return; }
      if (isSlow()) { liteMode(v, "slow-conn"); return; }
      setTimeout(function () {
        try {
          if (v.__vidLite) return;
          if (isSlow()) { liteMode(v, "slow-late"); return; }
          var buf = 0;
          try { if (v.buffered && v.buffered.length) buf = v.buffered.end(v.buffered.length - 1); } catch (_) {}
          if (!v.paused && v.readyState < 2 && buf < 0.5) liteMode(v, "stalled");
        } catch (_) {}
      }, 6000);
    } catch (_) {}
  }
  function scan() {
    try {
      var vs = document.querySelectorAll("video");
      for (var i = 0; i < vs.length; i++) check(vs[i]);
    } catch (_) {}
  }
  try {
    var c0 = navigator.connection;
    if (c0 && c0.addEventListener) {
      c0.addEventListener("change", function () {
        try {
          if (isSlow()) return;
          var vs = document.querySelectorAll("video");
          for (var i = 0; i < vs.length; i++) fastMode(vs[i]);
        } catch (_) {}
      });
    }
  } catch (_) {}
  try {
    var mo = new MutationObserver(function () { scan(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  } catch (_) {}
  try {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan);
    else scan();
  } catch (_) {}
})();

/* __p2ImgGuard v2 — CLEAN REPLACEMENT (P18 logo-fallback + SVG-tile art hataya):
   Broken content image -> max 1 cache-bust retry (p2r=1) -> phir bhi fail ya
   sweep me complete && naturalWidth===0 -> img display:none !important; agar uska
   immediate parent sirf-media wrapper ho (koi visible text/button/input nahi) to
   parent bhi collapse -> content neeche flow, zero blank box, zero fallback art.
   EXEMPT: avatars/essential icons (data-live-avatar, data-bnav-dp, .avatar slots) —
   unka apna initials/generated-avatar handling rehta hai (header/nav kabhi nahi tootta).
   Template ki designed chains (data-fallback-src / data-fallbacks / inline onerror)
   ko guard chhutta hai — chain khud swap/hide karti hai; sweep unhe bhi final-fail
   par collapse karta hai agar abhi bhi visible + dead hain.
   render()/Idiomorph patch ke baad: collapsed img naye src par load ho jaye to
   un-collapse (valid loading image kabhi hidden nahi rehti).
   Namespace: __p2* only (src/OWNERSHIP.md). */
(function () {
  if (window.__p2ImgGuardV2) return; window.__p2ImgGuardV2 = 1;
  var EXEMPT = [
    'img[data-live-avatar]', 'img[data-bnav-dp]', 'img.avatar', '.avatar img',
    '.bnav-ava img', '.andos-avatar-btn img', '.andos-dp-metal img',
    '.sb-ava img', '.pf-ava img', '.ig-ava-wrap img',
    '.profile-neon-avatar-inner img'
  ].join(',');
  function isExempt(img) { try { return img.matches(EXEMPT); } catch (_) { return false; } }
  function isData(u) { return !u || u.indexOf('data:') === 0; }
  function ownChain(img) {
    try { return !!(img.dataset.fallbackSrc || img.dataset.fallbacks || img.getAttribute('onerror')); }
    catch (_) { return false; }
  }
  function mediaOnly(el) {
    try {
      if (!el || el === document.body || el === document.documentElement) return false;
      var tag = el.tagName;
      if (tag === 'A' || tag === 'BUTTON' || tag === 'LABEL') return false;
      if (el.querySelector('button,input,select,textarea,label,a,iframe,canvas')) return false;
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) { if (n.nodeValue && n.nodeValue.trim()) return false; }
      var kids = el.children, MEDIA = { IMG: 1, VIDEO: 1, PICTURE: 1, SVG: 1, SOURCE: 1, BR: 1 };
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        if (MEDIA[k.tagName]) continue;
        if (getComputedStyle(k).display !== 'none') return false;
      }
      return !!el.querySelector('img,video,picture,svg');
    } catch (_) { return false; }
  }
  function collapse(img) {
    try {
      if (img.dataset.p2Ig === 'gone') return;
      img.dataset.p2Ig = 'gone';
      img.style.setProperty('display', 'none', 'important');
      var p = img.parentElement;
      if (p && !p.dataset.p2IgGone && mediaOnly(p)) {
        p.dataset.p2IgGone = '1';
        p.style.setProperty('display', 'none', 'important');
      }
    } catch (_) {}
  }
  function retryOrCollapse(img) {
    try {
      var s = img.currentSrc || img.src || '';
      if (!isData(s)) {
        img.dataset.p2Ig = 'retried';
        var sep = s.indexOf('?') >= 0 ? '&' : '?';
        setTimeout(function () {
          try {
            if (img.dataset.p2Ig === 'gone' || img.naturalWidth > 0) return;
            img.src = s + sep + 'p2r=1';
          } catch (_) {}
        }, 1200);
        return;
      }
    } catch (_) {}
    collapse(img);
  }
  function onErr(e) {
    try {
      var t = e && e.target;
      if (!t || t.tagName !== 'IMG') return;
      if (isExempt(t)) return;
      if (ownChain(t)) return;
      if (t.dataset.p2Ig === 'retried') { collapse(t); return; }
      if (t.dataset.p2Ig === 'gone') return;
      retryOrCollapse(t);
    } catch (_) {}
  }
  function onLoad(e) {
    try {
      var t = e && e.target;
      if (!t || t.tagName !== 'IMG' || t.dataset.p2Ig !== 'gone') return;
      if (!(t.naturalWidth > 0)) return;
      t.dataset.p2Ig = '';
      t.style.removeProperty('display');
      var p = t.parentElement;
      if (p && p.dataset.p2IgGone) { p.dataset.p2IgGone = ''; p.style.removeProperty('display'); }
    } catch (_) {}
  }
  function sweep() {
    try {
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length; i++) {
        var im = imgs[i];
        if (isExempt(im) || im.dataset.p2Ig === 'gone') continue;
        if (!im.complete || im.naturalWidth > 0 || isData(im.src)) continue;
        if (im.hidden || getComputedStyle(im).display === 'none') continue;
        if (im.dataset.p2Ig !== 'retried') retryOrCollapse(im);
        else collapse(im);
      }
    } catch (_) {}
  }
  try {
    document.addEventListener('error', onErr, true);
    document.addEventListener('load', onLoad, true);
    setTimeout(sweep, 2500);
    setTimeout(sweep, 12000);
  } catch (_) {}
})();

/* ================= P-INPUT: typed text + focus survive render() =================
   Har render() se pehle id-wale input/textarea ki values + focused element stash;
   render ke baad wapas restore + refocus. Beech-rebuild me typing kabhi nahi mitegi. */
(function () {
  try {
    if (W.__p2InputGuard) return; W.__p2InputGuard = 1;
    var R = W.render;
    if (typeof R !== "function") return;
    W.render = function () {
      var stash = null;
      try {
        var ae = document.activeElement;
        stash = { id: (ae && ae.id) || null, sel: null, vals: {} };
        try {
          if (ae && typeof ae.selectionStart === "number") stash.sel = [ae.selectionStart, ae.selectionEnd];
        } catch (_) {}
        var els = document.querySelectorAll("input[id], textarea[id]");
        for (var k = 0; k < els.length && k < 60; k++) {
          try { stash.vals[els[k].id] = els[k].value; } catch (_) {}
        }
      } catch (_) {}
      var r;
      try { r = R.apply(this, arguments); }
      finally {
        try {
          if (stash) {
            for (var id in stash.vals) {
              try {
                var el = document.getElementById(id);
                if (el && "value" in el && el.value !== stash.vals[id]) el.value = stash.vals[id];
              } catch (_) {}
            }
            if (stash.id) {
              try {
                var f = document.getElementById(stash.id);
                if (f && f.focus) {
                  try { f.focus({ preventScroll: true }); } catch (_) { try { f.focus(); } catch (__) {} }
                  if (stash.sel) { try { f.setSelectionRange(stash.sel[0], stash.sel[1]); } catch (_) {} }
                }
              } catch (_) {}
            }
          }
        } catch (_) {}
      }
      return r;
    };
  } catch (_) {}


})();

/* ================= P16 (self-contained top-level IIFE — scope-isolated) ================= */
(function () {
"use strict";
var W = window;
function __p16Cur() { try { return String(typeof currentPage !== "undefined" ? currentPage : ""); } catch (e) { return ""; } }
function __p16Log(m) { try { if (W.__p2 && W.__p2.log) W.__p2.log.push((Date.now() - (W.__p2.t0 || Date.now())) + ":" + m); } catch (e) {} }
/* ================= P16: unified GPU page transitions + FF pure-black top =================
   Wraps the public navigate() contract (outermost), so tabs/cards/goBack/hash-router all
   share one transition system. The P3+P7+P8+P9 wrapper above stays untouched and runs
   inside. Animations use transform/opacity only (GPU). Outgoing page is snapshotted into
   a fixed overlay that fades/slides away underneath the incoming page's enter motion.
   Future custom Free Fire entry animation: attach at W.__andonFFEnterHook(mainEl, snapEl)
   and/or the .andon-trans-ff class on main — intentionally an empty hook for now. */
try {
  var __p16Busy = false, __p16Snap = null, __p16Timers = [];
  function __p16ReducedNow() { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }
  W.__andonFFEnterHook = null;
  function __p16Main() { return document.querySelector("main.andos-main") || document.querySelector("main"); }
  function __p16Sig() {
    var svc = "";
    try { svc = String(typeof selectedService !== "undefined" ? selectedService : ""); } catch (e) {}
    return __p16Cur() + "|" + svc + "|" + (__p16IsFF() ? "F" : "-");
  }
  function __p16Metas(color) {
    var ms = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < ms.length; i++) { if (ms[i].getAttribute("content") !== color) ms[i].setAttribute("content", color); }
  }
  function __p16IsFF() {
    try { return __p16Cur() === "plans" && !!document.getElementById("ffPsBanner"); } catch (e) { return false; }
  } /* cur() is authoritative: slider keeps a stale hidden banner in DOM after close;
       rect checks proved unreliable mid-morph-render */
  function __p16ReconcileFF() {
    var on = __p16IsFF(), h = document.documentElement;
    if (on) { if (!h.classList.contains("andos-ff-page")) h.classList.add("andos-ff-page"); __p16Metas("#000000"); }
    else if (h.classList.contains("andos-ff-page")) h.classList.remove("andos-ff-page");
  }
  /* Status engine wrap: after every engine pass (same task, before paint) force FF meta.
     Engine lives in andos4 and loads before p2, so it exists at init; retry loop is a
     defensive fallback only. A light interval also re-asserts while FF is active. */
  function __p16WrapStatus() {
    try {
      var orig = null;
      try { orig = __andonApplyStatus; } catch (e) { orig = W.__andonApplyStatus; }
      if (typeof orig !== "function" || orig.__p16Wrapped) return typeof orig === "function";
      var wrapped = function () { var r = orig.apply(this, arguments); try { __p16ReconcileFF(); } catch (e) {} return r; };
      wrapped.__p16Wrapped = true;
      try { __andonApplyStatus = wrapped; } catch (e) { W.__andonApplyStatus = wrapped; }
      return true;
    } catch (e) { return false; }
  }
  if (!__p16WrapStatus()) {
    var __p16Watermark = 0;
    var __p16Int = setInterval(function () { if (__p16WrapStatus() || ++__p16Watermark > 25) clearInterval(__p16Int); }, 200);
  }
  setInterval(function () { try { __p16ReconcileFF(); } catch (e) {} }, 150);
  /* MutationObserver backstop: engine may hold __andonApplyStatus as a lexical binding
     (unwrappable); observer corrections run as microtasks, before the next paint. */
  function __p16AssertFFMeta() { try { if (__p16IsFF() || document.documentElement.classList.contains("andos-ff-page")) __p16Metas("#000000"); } catch (e) {} }
  try {
    var __p16MetaObs = new MutationObserver(__p16AssertFFMeta);
    __p16MetaObs.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["content"] });
  } catch (e) {}

  /* Reconcile after async renders / slider visibility swaps (rAF-coalesced). */
  var __p16RecPend = false;
  function __p16SchedRec() { if (__p16RecPend) return; __p16RecPend = true; requestAnimationFrame(function () { __p16RecPend = false; __p16ReconcileFF(); }); }
  try { new MutationObserver(__p16SchedRec).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); } catch (e) {}
  function __p16Snapshot() {
    var m = __p16Main(); if (!m) return null;
    try {
      var clone = m.cloneNode(true);
      (function copyState(a, b) {
        try { if (a.scrollTop) b.scrollTop = a.scrollTop; } catch (e) {}
        try { if ((a.tagName === "INPUT" || a.tagName === "TEXTAREA") && b.value !== a.value) b.value = a.value; } catch (e) {}
        var ac = a.children, bc = b.children;
        for (var i = 0; i < ac.length && i < bc.length; i++) copyState(ac[i], bc[i]);
      })(m, clone);
      var kill = clone.querySelectorAll("[id],video,canvas,iframe");
      for (var k = 0; k < kill.length; k++) {
        var n = kill[k];
        if (n.tagName === "IFRAME") n.remove();
        else if (n.tagName === "VIDEO") { n.removeAttribute("id"); n.removeAttribute("autoplay"); try { n.pause(); } catch (e) {} }
        else n.removeAttribute("id");
      }
      var wrap = document.createElement("div");
      wrap.className = "andon-trans-snap"; wrap.setAttribute("aria-hidden", "true");
      var r = m.getBoundingClientRect();
      wrap.style.top = Math.max(0, r.top) + "px"; wrap.style.left = Math.max(0, r.left) + "px";
      wrap.style.width = r.width + "px"; wrap.style.height = r.height + "px";
      wrap.appendChild(clone);
      document.body.appendChild(wrap);
      void wrap.offsetWidth;
      wrap.classList.add("andon-trans-out");
      return wrap;
    } catch (e) { return null; }
  }
  function __p16Cleanup() {
    for (var i = 0; i < __p16Timers.length; i++) clearTimeout(__p16Timers[i]);
    __p16Timers = [];
    if (__p16Snap) { try { __p16Snap.remove(); } catch (e) {} __p16Snap = null; }
    var m = __p16Main();
    if (m) { m.classList.remove("andon-trans-in"); m.classList.remove("andon-trans-ff"); }
    __p16Busy = false;
  }
  function __p16Start(snap, opts) {
    __p16Busy = true; __p16Snap = snap;
    var ff = __p16IsFF() || !!(opts && String(opts.service || "").toLowerCase() === "freefire");
    var m = __p16Main();
    if (m) {
      m.classList.remove("andon-trans-in"); m.classList.remove("andon-trans-ff");
      void m.offsetWidth;
      m.classList.add("andon-trans-in");
      if (ff) m.classList.add("andon-trans-ff");
      try { if (ff && typeof W.__andonFFEnterHook === "function") W.__andonFFEnterHook(m, snap); } catch (e) {}
    }
    if (snap) snap.addEventListener("animationend", function (ev) { if (ev.target === snap) __p16Cleanup(); });
    __p16Timers.push(setTimeout(__p16Cleanup, 800)); /* safety net */
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden && __p16Busy) __p16Cleanup(); });

  var __p16NavOrig = navigate;
  navigate = function (e, t) {
    t = t || {};
    var prevSig = __p16Sig();
    var targetFF = String(e) === "plans" && String(t.service || "").toLowerCase() === "freefire";
    if (__p16Busy) __p16Cleanup(); /* rapid tap: finish previous transition instantly */
    var snap = (__p16ReducedNow() || W.__andonTabFast) ? null : __p16Snapshot();
    if (targetFF) { document.documentElement.classList.add("andos-ff-page"); __p16Metas("#000000"); }
    else document.documentElement.classList.remove("andos-ff-page");
    var r = __p16NavOrig(e, t);
    /* settle status color synchronously (before first paint of new page),
       plus delayed re-applies: async renders land after navigate returns */
    var __p16Settle = function () { try { var __apply = null; try { __apply = __andonApplyStatus; } catch (err) { __apply = W.__andonApplyStatus; } if (typeof __apply === "function") __apply(); } catch (err) {} __p16ReconcileFF(); };
    __p16Settle(); setTimeout(__p16Settle, 130); setTimeout(__p16Settle, 450);
    if (!__p16ReducedNow()) {
      if (snap && __p16Sig() !== prevSig) __p16Start(snap, t);
      else if (snap) { snap.remove(); snap = null; } /* diverted/no-op nav (overlay, debounce) */
    }
    return r;
  };
  __p16ReconcileFF();
  setTimeout(__p16ReconcileFF, 800);
  __p16Log("P16 transitions+FF-black installed");
} catch (e) { try { __p16Log("P16 FAIL " + e.message); } catch (_) {} }
})();

/* ================= P17: rapid bottom-tab fast path =================
   Bottom-nav switch (home/categories/orders/wallet/profile) par:
   - P16 snapshot + transition SKIP (turant swap; bottom-nav par heavy/fake
     transition nahi) — flag __andonTabFast P16 navigate read karta hai.
   - render ka 1s coalesce + queue-drop bypass (__andonTabSwitch): tab
     turant dikhta hai, data refresh baad me (render asal me chalta hai —
     section visibility render() hi karta hai, stub-verified).
   - morph identical-skip helper.js me hai (HTML same ho to Idiomorph walk skip). */
(function () {
  var W = window;
  try {
    var TABS = { home: 1, categories: 1, orders: 1, wallet: 1, profile: 1 };
    if (typeof navigate === "function") {
      var __p17NavOrig = navigate;
      navigate = function (e, t) {
        var pg = String(e || "");
        if (!TABS[pg] || (t && t.service)) return __p17NavOrig(e, t);
        W.__andonTabFast = pg;
        W.__andonTabSwitch = true;
        try { return __p17NavOrig(e, t); }
        finally { W.__andonTabFast = null; W.__andonTabSwitch = false; }
      };
    }
  } catch (e) {}
})();

/* ================= P18 (v3): compositor-transition auto-hide bottom nav =================
   Design notes (2026-12-22 rebuild rounds):
   - State <html> par data-andos-nav-hidden attribute me rehta hai. render()
     #app ko morph karke nav ke classes strip kar deta tha (live-proven),
     lekin <html> kabhi morph target nahi hota — ye design morph-proof hai.
   - Motion browser compositor thread par CSS transition (transform only,
     300ms cubic-bezier) se chalti hai. JS per-frame style writes nahi karta,
     isliye FF canvas/rail jank ke dauraan bhi animation silky rehta hai.
   - JS sirf scroll direction confirm hone par attribute flip karta hai:
     down >=24px hide, up >=10px show, top<=16px hamesha visible.
   - MAIN tabs par nav hamesha visible. Reduced-motion par CSS transition
     none ho jata hai (instant flip). backdrop-filter constant rehta hai. */
(function () {
  var W = window;
  var MAIN = { home: 1, categories: 1, orders: 1, wallet: 1, profile: 1, account: 1 };
  var HIDE_DY = 24, SHOW_DY = 10, TOP_ZONE = 16, SEED_DEEP = 80;
  var ticking = false, hidden = false, lastPage = null;
  var lastY = -1, downAcc = 0, upAcc = 0;
  var pageScroller = null, scrollerPage = null;
  function curPage() {
    try { if (typeof cur === "function") { var c = cur(); if (c) return String(c); } } catch (_) {}
    try { return document.documentElement.getAttribute("data-andos-page") || ""; } catch (_) { return ""; }
  }
  function applyState() {
    try {
      if (hidden) document.documentElement.setAttribute("data-andos-nav-hidden", "1");
      else document.documentElement.removeAttribute("data-andos-nav-hidden");
    } catch (_) {}
  }
  function setHidden(v) {
    if (v !== hidden) { hidden = v; applyState(); }
  }
  function resetTrackers() {
    lastY = -1; downAcc = 0; upAcc = 0;
    pageScroller = null; scrollerPage = null;
  }
  function resolveScroller(page) {
    try {
      var sec = page && document.querySelector('.page-section[data-sec="' + page + '"]');
      if (sec && sec.scrollHeight > sec.clientHeight + 2) return sec;
    } catch (_) {}
    try {
      var m = document.querySelector("main.andos-main");
      if (m && m.scrollHeight > m.clientHeight + 2) return m;
    } catch (_) {}
    return null;
  }
  function readY(page) {
    if (scrollerPage !== page) { scrollerPage = page; pageScroller = null; }
    if (!pageScroller) pageScroller = resolveScroller(page);
    try { if (pageScroller) return pageScroller.scrollTop || 0; } catch (_) {}
    try { return W.scrollY || document.documentElement.scrollTop || 0; } catch (_) { return 0; }
  }
  function onFrame() {
    ticking = false;
    var page = curPage();
    if (page !== lastPage) { lastPage = page; resetTrackers(); setHidden(false); }
    if (MAIN[page]) { setHidden(false); return; }
    var y = readY(page);
    if (y <= TOP_ZONE) { downAcc = 0; upAcc = 0; lastY = y; setHidden(false); return; }
    if (lastY < 0) {
      lastY = y;
      /* Pehli observation hi deep scroll par (instant jump/restore) — seed
         frame par neeche ghusa hua maano, warna nav bina hide hue rehta. */
      if (y > SEED_DEEP) setHidden(true);
      return;
    }
    var dy = y - lastY;
    if (dy > 1 || dy < -1) {
      lastY = y;
      if (dy > 0) {
        downAcc += dy; upAcc = 0;
        if (downAcc >= HIDE_DY) setHidden(true);
      } else {
        upAcc += -dy; downAcc = 0;
        if (upAcc >= SHOW_DY) setHidden(false);
      }
    }
  }
  function onScroll() {
    if (!ticking) { ticking = true; W.requestAnimationFrame(onFrame); }
  }
  try {
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    new MutationObserver(function () {
      var p = curPage();
      if (p !== lastPage) { lastPage = p; resetTrackers(); setHidden(false); }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-andos-page"] });
    lastPage = curPage();
    applyState();
  } catch (_) {}
})();

/* FF wave dock v2 (P20): landmark-compact dock. Measures real DOM (dev vs wave rects +
   safe-area probe) -> --ffWaveDockTop; rAF-throttled scroll progress -> --ffHeroP
   (progressive hero blur/darken + header fade); IO strip on wave toggles
   .ff-wave-docked (bare back arrow in, blue-only tile). No DOM injection, morph-safe. */
(function () {
  var S = { obs: null, wave: null, main: null, delta: 0, safe: 0, dockScroll: 0, dockTop: 0, rootH: 0, rafS: 0, rafT: 0, p: -1 };
  var MAIN_CLS = String.fromCharCode(97, 110, 100, 111, 115, 45, 109, 97, 105, 110);
  function safePx() {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px)';
    document.documentElement.appendChild(d);
    var v = parseFloat(getComputedStyle(d).paddingTop) || 0;
    d.parentNode.removeChild(d);
    return v;
  }
  function setDocked(on) {
    var h = document.documentElement;
    if (on) h.classList.add('ff-wave-docked'); else h.classList.remove('ff-wave-docked');
  }
  function applyTop() {
    var t = Math.round(S.delta + S.safe);
    S.dockTop = t;
    if (t > 0) document.documentElement.style.setProperty('--ffWaveDockTop', t + 'px');
  }
  function measureDelta() {
    var dev = document.querySelector('.ff-ps-dev');
    if (!dev || !S.wave) return false;
    var d = Math.round(S.wave.getBoundingClientRect().top - dev.getBoundingClientRect().top);
    if (d >= 42 && d <= 90) { S.delta = d; return true; }
    return false;
  }
  function onScroll() {
    if (S.rafS) return;
    S.rafS = requestAnimationFrame(function () {
      S.rafS = 0;
      if (!S.main) return;
      var st = S.main.scrollTop;
      if (st < S.dockScroll && measureDelta()) {
        var ot = S.dockTop;
        applyTop();
        if (S.dockTop !== ot) observe();
      }
      var p = 0;
      if (S.dockScroll > 0) p = st / S.dockScroll;
      if (p < 0) p = 0; else if (p > 1) p = 1;
      p = Math.round(p * 1000) / 1000;
      if (p !== S.p) {
        S.p = p;
        document.documentElement.style.setProperty('--ffHeroP', String(p));
      }
    });
  }
  function observe() {
    if (S.obs) { S.obs.disconnect(); S.obs = null; }
    if (!S.wave || !S.main || S.dockTop <= 0) return;
    if (!('IntersectionObserver' in window)) return;
    var rh = S.main.clientHeight || window.innerHeight || 0;
    var bottom = Math.max(0, rh - S.dockTop - 1);
    S.obs = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) setDocked(!!entries[i].isIntersecting);
    }, { root: S.main, threshold: 0, rootMargin: '-' + S.dockTop + 'px 0px -' + bottom + 'px 0px' });
    S.obs.observe(S.wave);
    S.rootH = rh;
  }
  function teardown() {
    if (S.obs) { S.obs.disconnect(); S.obs = null; }
    if (S.main) S.main.removeEventListener('scroll', onScroll);
    S.wave = null; S.main = null; S.delta = 0; S.dockScroll = 0; S.dockTop = 0; S.rootH = 0; S.p = -1;
    setDocked(false);
    var st = document.documentElement.style;
    st.removeProperty('--ffWaveDockTop');
    st.removeProperty('--ffHeroP');
  }
  function setup() {
    var wave = document.querySelector('.ff-ps-wave-bottom');
    if (!wave) { if (S.wave) teardown(); return; }
    var main = wave.closest('main.' + MAIN_CLS) || wave.closest('main');
    if (!main) return;
    if (S.wave === wave && S.main === main) {
      if (main.scrollTop < S.dockScroll && measureDelta()) {
        var ot = S.dockTop;
        applyTop();
        if (S.dockTop !== ot) observe();
      }
      var rh = main.clientHeight || 0;
      if (rh && rh !== S.rootH && S.dockTop > 0) observe();
      return;
    }
    teardown();
    S.wave = wave; S.main = main;
    S.safe = safePx();
    if (!measureDelta()) S.delta = 55;
    var dev = document.querySelector('.ff-ps-dev');
    var devTop0 = dev ? Math.round(dev.getBoundingClientRect().top + main.scrollTop) : 0;
    S.dockScroll = Math.max(0, devTop0 - Math.round(S.safe));
    applyTop();
    main.addEventListener('scroll', onScroll, { passive: true });
    observe();
    onScroll();
  }
  function tick() { setup(); }
  var mo = null;
  function boot() {
    setup();
    if ('MutationObserver' in window && !mo) {
      mo = new MutationObserver(function () {
        if (S.rafT) return;
        S.rafT = requestAnimationFrame(function () { S.rafT = 0; tick(); });
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    }
    window.addEventListener('resize', function () { setTimeout(function(){ tick(); }, 80); });
    window.addEventListener('orientationchange', function () { setTimeout(function(){ tick(); }, 150); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
