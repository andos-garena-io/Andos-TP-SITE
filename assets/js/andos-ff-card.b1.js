/* ANDOS Free Fire HTML card — mounts into plans slot. Does not replace andos6 bundle. IND only. */
(function () {
  "use strict";
  var API = "https://andos-ff.andos-support.workers.dev";
  var ASSET = "/assets/ff-card/";
  var RANK = {
    "br-316": ASSET + "br-316.png",
    "br-321": ASSET + "br-321.png",
    "cs-316": ASSET + "cs-316.png",
    "cs-320": ASSET + "cs-320.png",
    "cs-321": ASSET + "cs-321.png",
    "cs-323": ASSET + "cs-323.png"
  };
  var DEFAULT_AV = ASSET + "default-avatar.svg";
  var STAR = ASSET + "star.png";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function dash(v) {
    return v == null || v === "" ? "—" : String(v);
  }
  function num(v) {
    if (v == null || v === "") return null;
    var n = typeof v === "number" ? v : Number(String(v).replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  function fmtNum(v) {
    var n = num(v);
    if (n == null) return "—";
    try { return n.toLocaleString("en-IN"); } catch (e) { return String(n); }
  }
  function toDate(v) {
    if (v == null || v === "") return null;
    if (typeof v === "object" && v.unix && !v.invalid) return new Date(Number(v.unix) * 1000);
    if (typeof v === "number") return new Date(v > 1e12 ? v : v * 1000);
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  function fmtJoined(v) {
    var d = toDate(v);
    if (!d) return "—";
    try {
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
    } catch (e) { return "—"; }
  }
  function fmtLast(v) {
    var d = toDate(v);
    if (!d) return "—";
    try {
      var date = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
      var time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
      return date + " · " + time;
    } catch (e) { return "—"; }
  }
  function codeOf(rank) {
    if (rank == null) return null;
    if (typeof rank === "number") return num(rank);
    if (typeof rank === "object") return num(rank.code != null ? rank.code : rank.rank);
    return num(rank);
  }
  function ptsOf(rank) {
    if (!rank || typeof rank !== "object") return null;
    return num(rank.points != null ? rank.points : rank.rankingPoints);
  }
  function csVisuals(code, points) {
    var c = num(code);
    if (c == null) return { stars: 0, number: null };
    if (c === 323) return { stars: 1, number: null };
    if (c >= 324) return { stars: 0, number: points != null ? String(points) : null };
    if (c >= 316 && c <= 320) return { stars: 2, number: null };
    if (c >= 321 && c <= 322) return { stars: 0, number: points != null ? String(points) : null };
    return { stars: 0, number: null };
  }
  function starsHtml(n) {
    n = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
    if (!n) return '<div class="layer ff-csStars" data-field="csStars" hidden></div>';
    var stride = 20.117, size = 19.531;
    var firstX = (100 - (n * size + Math.max(0, n - 1) * (stride - size))) / 2;
    var inner = "";
    for (var i = 0; i < n; i++) {
      inner += '<img src="' + STAR + '" alt="" aria-hidden="true" style="left:' + (firstX + i * stride) + '%">';
    }
    return '<div class="layer ff-csStars" data-field="csStars"><div class="stars-inner">' + inner + "</div></div>";
  }
  function avatarOf(p) {
    var u = (p && (p.avatarUrl || (p.avatar && p.avatar.url))) || "";
    if (u && /^https?:\/\//i.test(u)) return u;
    try {
      var ls = localStorage.getItem("andos_profile_avatar") || "";
      if (ls && (/^https?:\/\//i.test(ls) || /^data:image\//i.test(ls))) return ls;
    } catch (e) {}
    return DEFAULT_AV;
  }
  function isPrime8(p) {
    var v = p && (p.primeLevel != null ? p.primeLevel : p.prime);
    var n = num(v);
    return n === 8;
  }

  window.fetchFFProfile = function (uid) {
    return new Promise(function (done) {
      uid = String(uid == null ? "" : uid).replace(/\D/g, "");
      if (!/^\d{6,16}$/.test(uid)) { done(null); return; }
      var ac = new AbortController();
      var to = setTimeout(function () { ac.abort(); }, 18000);
      fetch(API + "/player?uid=" + encodeURIComponent(uid) + "&region=IND", {
        mode: "cors", credentials: "omit", signal: ac.signal
      }).then(function (r) { return r.json(); }).then(function (j) {
        clearTimeout(to);
        if (!j || !j.ok || !j.name) { done(null); return; }
        var last = j.lastLoginAt || {};
        var created = j.createdAt || {};
        done({
          name: j.name,
          uid: j.uid,
          nickname: j.name,
          region: "IND",
          level: j.level,
          xp: j.exp,
          exp: j.exp,
          likes: j.likes,
          gender: j.gender,
          clan: j.guild && j.guild.name || null,
          guildName: j.guild && j.guild.name || null,
          clanId: j.guild && j.guild.id || null,
          clanLevel: j.guild && j.guild.level || null,
          members: j.guild && j.guild.members || null,
          maxM: j.guild && j.guild.capacity || null,
          leader: j.leader && j.leader.name || null,
          leaderUid: j.leader && j.leader.uid || null,
          created: !created.invalid && !created.future ? created.unix : null,
          last: !last.invalid && !last.future ? last.unix : null,
          createdAt: created,
          lastLoginAt: last,
          credit: j.creditScore,
          avatarUrl: j.avatar && j.avatar.url || null,
          avatar: j.avatar,
          brRank: j.rank && j.rank.br || null,
          csRank: j.rank && j.rank.cs || null,
          rank: j.rank,
          primeLevel: j.primeLevel != null ? j.primeLevel : null,
          _andosFf: true
        });
      }).catch(function () {
        clearTimeout(to);
        done(null);
      });
    });
  };

  window.renderFFVerifiedPanel = function (p, uid) {
    p = p || {};
    uid = uid || p.uid || "";
    var br = codeOf(p.brRank) != null ? codeOf(p.brRank) : codeOf(p.rank && p.rank.br);
    if (br == null) br = codeOf(p.rank);
    var cs = codeOf(p.csRank) != null ? codeOf(p.csRank) : codeOf(p.rank && p.rank.cs);
    var csPts = ptsOf(p.csRank) != null ? ptsOf(p.csRank) : ptsOf(p.rank && p.rank.cs);
    var vis = csVisuals(cs, csPts);
    var brSrc = br != null && RANK["br-" + br] ? RANK["br-" + br] : ASSET + "ff-brRankIcon.png";
    var csSrc = cs != null && RANK["cs-" + cs] ? RANK["cs-" + cs] : ASSET + "ff-csRankIcon.png";
    var xp = p.xp != null ? p.xp : p.exp;
    var av = esc(avatarOf(p));
    var prime = isPrime8(p) ? " prime8" : "";
    var gr = br != null ? ("#" + br) : "—";
    var starNum = vis.number
      ? '<div class="layer text ff-csStarNum is-on" data-field="csStarNum">' + esc(vis.number) + "</div>"
      : '<div class="layer text ff-csStarNum" data-field="csStarNum"></div>';
    return (
      '<div class="andos-ff-host" id="andosFfHtmlCard">' +
        '<main class="profile-card' + prime + '" aria-label="Free Fire player profile">' +
          '<img class="layer ff-bg" alt="" src="' + ASSET + 'ff-bg.jpg">' +
          '<img class="layer ff-avatar image" data-field="avatar" alt="" src="' + av + '" onerror="this.onerror=null;this.src=\'' + DEFAULT_AV + '\'">' +
          '<img class="layer ff-avatarFrame image" alt="" src="' + ASSET + 'ff-avatarFrame.png">' +
          '<div class="layer text ff-name" data-field="name">' + esc(dash(p.name || p.nickname)) + "</div>" +
          '<div class="layer text ff-uid" data-field="uid">' + esc(dash(uid)) + "</div>" +
          '<div class="layer text ff-genderRank" data-field="genderRank">' + esc(gr) + "</div>" +
          '<div class="layer text ff-rank" data-field="rank">BR<br>RANKED</div>' +
          '<img class="layer ff-rpLabel image" alt="" src="' + ASSET + 'ff-rpLabel.svg">' +
          '<div class="layer text ff-rp" data-field="rp">' + esc(fmtNum(xp)) + "</div>" +
          '<div class="layer text ff-cs" data-field="cs">CS<br>RANKED</div>' +
          '<div class="layer text ff-joined" data-field="joined">' + esc(fmtJoined(p.createdAt || p.created)) + "</div>" +
          '<div class="layer text ff-lastSeen" data-field="lastSeen">' + esc(fmtLast(p.lastLoginAt || p.last)) + "</div>" +
          '<div class="layer text ff-level" data-field="level">' + esc(fmtNum(p.level)) + "</div>" +
          '<div class="layer text ff-likes" data-field="likes">' + esc(fmtNum(p.likes)) + "</div>" +
          '<div class="layer text ff-guild" data-field="guild">' + esc(dash(p.guildName || p.clan)) + "</div>" +
          '<img class="layer ff-cta image" alt="Enter new User ID" src="' + ASSET + 'ff-cta.png" role="button" tabindex="0">' +
          '<img class="layer ff-brRankIcon image" alt="" src="' + esc(brSrc) + '">' +
          '<img class="layer ff-csRankIcon image" alt="" src="' + esc(csSrc) + '">' +
          starsHtml(vis.stars) +
          starNum +
        "</main>" +
      "</div>"
    );
  };

  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest(".andos-ff-host .ff-cta") : null;
    if (!t) return;
    e.preventDefault();
    try { if (typeof window.resetFFVerify === "function") window.resetFFVerify(); } catch (err) {}
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var t = e.target && e.target.closest ? e.target.closest(".andos-ff-host .ff-cta") : null;
    if (!t) return;
    e.preventDefault();
    try { if (typeof window.resetFFVerify === "function") window.resetFFVerify(); } catch (err) {}
  });

  function pinWrap() {
    var wrap = document.getElementById("plansVerifyTerminalWrap");
    if (!wrap) return;
    if (wrap.querySelector(".andos-ff-host")) {
      wrap.classList.add("andos-ff-wrap");
    } else {
      wrap.classList.remove("andos-ff-wrap");
    }
  }
  var _render = window.render;
  if (typeof _render === "function") {
    window.render = function () {
      var out = _render.apply(this, arguments);
      setTimeout(pinWrap, 0);
      return out;
    };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", pinWrap);
  } else {
    setTimeout(pinWrap, 0);
  }
  setInterval(pinWrap, 800);

})();
