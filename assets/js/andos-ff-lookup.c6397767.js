(function () {
  var API = "https://andos-ff.andos-support.workers.dev";
  var REGIONS = ["IND", "SG", "BD", "PK", "ID", "TH", "VN", "BR", "ME", "US", "NA"];
  window.__ffRegion = "IND";
  var PH =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="#0f172a" width="100" height="100"/><text x="50" y="54" text-anchor="middle" fill="#64748b" font-size="11" font-family="sans-serif">NO PIC</text></svg>'
    );

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/"/g, "&quot;");
  }

  function isFreeFireVerify() {
    var lab = document.querySelector(".verify-terminal-label");
    if (lab && /player uid/i.test(lab.textContent || "")) return true;
    var el = document.getElementById("verifyBarInputEl");
    if (el && String(el.getAttribute("maxlength") || "") === "12") return true;
    var page = "";
    try {
      page = document.documentElement.getAttribute("data-andos-page") || "";
    } catch (e) {}
    return false;
  }

  function readUid() {
    var el = document.getElementById("verifyBarInputEl");
    if (el && el.value) return String(el.value).replace(/\D/g, "").trim();
    try {
      if (typeof updateVerifyBarInput === "function") {
        /* keep in sync if the app stores a copy */
      }
    } catch (e) {}
    return "";
  }

  function cardFrom(p) {
    if (!p || !p.ok) return null;
    var last = p.lastLoginAt || {};
    var created = p.createdAt || {};
    var lastUnix = !last.invalid && !last.future ? last.unix : null;
    var createdUnix = !created.invalid && !created.future ? created.unix : null;
    return {
      name: p.name,
      uid: p.uid,
      region: p.region,
      level: p.level,
      xp: p.exp,
      likes: p.likes,
      gender: p.gender,
      clan: (p.guild && p.guild.name) || null,
      clanId: (p.guild && p.guild.id) || null,
      clanLevel: (p.guild && p.guild.level) || null,
      members: (p.guild && p.guild.members) || null,
      maxM: (p.guild && p.guild.capacity) || null,
      leader: (p.leader && p.leader.name) || null,
      leaderUid: (p.leader && p.leader.uid) || null,
      created: createdUnix,
      last: lastUnix,
      lastMeta: last,
      createdMeta: created,
      credit: p.creditScore,
      avatarUrl: (p.avatar && p.avatar.url) || null,
      bannerUrl: (p.banner && p.banner.url) || null,
      bannerKind: "item-icon",
      outfitIds: p.outfitIds || [],
      weapons: p.weapons || [],
      skills: p.skills || [],
      pet: p.pet,
      bio: p.bio,
      brRank: p.rank && p.rank.br,
      csRank: p.rank && p.rank.cs,
      meta: p.meta,
      _andosFf: true,
    };
  }

  function errMsg(j) {
    var c = (j && j.error) || "upstream";
    if (c === "not_found") return "Player not found";
    if (c === "timeout") return "Lookup timed out — try again";
    if (c === "invalid_uid") return "Invalid UID";
    if (c === "rate") return "Too many lookups — wait a minute";
    return "Player lookup failed";
  }

  function setBtnLoading(on) {
    var b = document.querySelector(".plans-verify-btn");
    var term = document.getElementById("plansVerifyTerminal");
    if (b) {
      if (on) b.classList.add("is-loading");
      else b.classList.remove("is-loading");
    }
    if (term) {
      if (on) term.classList.add("pv-loading");
      else term.classList.remove("pv-loading");
    }
  }

  function showErr(msg) {
    var box = document.querySelector(".plans-verify-badge-error");
    if (!box) {
      var field = document.querySelector(".pv-field");
      if (field && field.parentNode) {
        box = document.createElement("span");
        box.className = "plans-verify-badge-error";
        field.parentNode.appendChild(box);
      }
    }
    if (box) {
      box.hidden = false;
      box.textContent = msg;
    }
    if (typeof showToast === "function") showToast(msg, "error");
  }

  window.fetchFFProfile = function (uid) {
    var region = window.__ffRegion || "IND";
    var ac = new AbortController();
    var to = setTimeout(function () {
      ac.abort();
    }, 18000);
    return fetch(
      API + "/player?uid=" + encodeURIComponent(String(uid)) + "&region=IND",
      { mode: "cors", credentials: "omit", signal: ac.signal }
    )
      .then(function (r) {
        return r.json();
      })
      .then(function (j) {
        clearTimeout(to);
        window.__ffLastJson = j;
        if (!j || !j.ok) {
          window.__ffLastError = j || { error: "upstream" };
          return null;
        }
        window.__ffLastError = null;
        return cardFrom(j);
      })
      .catch(function (e) {
        clearTimeout(to);
        window.__ffLastError = { error: e && e.name === "AbortError" ? "timeout" : "upstream" };
        return null;
      });
  };

  function runFfLookup() {
    var t = readUid();
    if (!t) {
      showErr("Please enter your player UID to continue");
      return;
    }
    if (!/^\d{6,12}$/.test(t)) {
      showErr("Invalid player UID. Please check and try again.");
      return;
    }
    setBtnLoading(true);
    if (typeof showToast === "function") showToast("Looking up profile…", "info");
    var done = false;
    function finish(o) {
      if (done) return;
      done = true;
      setBtnLoading(false);
      if (!o) {
        window.__showFFCard = false;
        window.__ffProfile = null;
        showErr(errMsg(window.__ffLastError || {}));
        return;
      }
      try {
        if (window.updateVerifyBarInput) window.updateVerifyBarInput(t);
      } catch (e) {}
      window.__ffProfile = o;
      window.__showFFCard = true;
      try {
        if (window.plansUnlocked) plansUnlocked.freefire = true;
      } catch (e) {}
      window.verificationData = {
        serviceId: "freefire",
        value: t,
        response: { title: "Profile found", primary: "UID " + t },
        prefillField: "orderMobile",
        at: Date.now(),
      };
      if (typeof showToast === "function") showToast("Profile found — " + (o.name || t), "success");
      try {
        if (typeof render === "function") render();
      } catch (e) {}
      setTimeout(enhanceCard, 50);
    }
    Promise.race([
      window.fetchFFProfile(t),
      new Promise(function (res) {
        setTimeout(function () {
          if (!window.__ffLastError) window.__ffLastError = { error: "timeout" };
          res(null);
        }, 20000);
      }),
    ])
      .then(finish)
      .catch(function () {
        finish(null);
      });
  }

  var origSubmit = window.submitInlineVerify;
  window.submitInlineVerify = function () {
    if (isFreeFireVerify()) {
      runFfLookup();
      return;
    }
    if (origSubmit) return origSubmit.apply(this, arguments);
  };

  document.addEventListener(
    "click",
    function (e) {
      var b = e.target && e.target.closest && e.target.closest(".plans-verify-btn");
      if (!b || !isFreeFireVerify()) return;
      e.preventDefault();
      e.stopPropagation();
      runFfLookup();
    },
    true
  );

  window.ffxGuild = function () {
    var e = document.getElementById("ffGuildModal");
    if (e) {
      e.remove();
      return;
    }
    var t = window.__ffProfile || {};
    var leader = t.leader ? String(t.leader) : "";
    var leaderUid = t.leaderUid ? String(t.leaderUid) : "";
    var leaderLine = leader ? leader : "Not available";
    var a = document.createElement("div");
    a.id = "ffGuildModal";
    a.style.cssText =
      "position:fixed;inset:0;z-index:9000;background:rgba(15,23,42,.45);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;";
    a.onclick = function () {
      a.remove();
    };
    var guildArt = window.FF_GUILD_B64 || "";
    a.innerHTML =
      '<div style="position:relative;width:100%;max-width:520px;padding-top:63.7%;border-radius:18px;overflow:hidden;box-shadow:0 30px 80px -30px rgba(0,0,0,.55);background:#fff;">' +
      (guildArt
        ? '<img src="' +
          guildArt +
          '" alt="Guild Details" draggable="false" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;">'
        : "") +
      '<span style="position:absolute;left:14%;top:37.5%;max-width:24%;font-weight:900;color:#1e293b;font-size:clamp(11px,3.6vw,18px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
      esc(leaderLine) +
      "</span>" +
      '<span style="position:absolute;left:62%;top:45%;font-weight:800;color:#1e293b;font-size:clamp(9px,2.8vw,14px);">' +
      esc(t.clanId || "") +
      "</span>" +
      '<span style="position:absolute;left:6%;top:78.5%;font-weight:900;color:#1e293b;font-size:clamp(12px,3.8vw,19px);">' +
      esc(t.clanLevel || "") +
      "</span>" +
      '<span style="position:absolute;left:61%;top:78.5%;font-weight:900;color:#1e293b;font-size:clamp(12px,3.8vw,19px);">' +
      esc(t.members || "") +
      (t.maxM ? " / " + t.maxM : "") +
      "</span>" +
      '<span style="position:absolute;left:14%;top:48%;max-width:70%;font-size:10px;font-weight:700;color:#334155;">Leader UID: ' +
      esc(leaderUid || "Not available") +
      "</span></div>";
    document.body.appendChild(a);
  };

  function enhanceCard() {
    try {
      var p = window.__ffProfile;
      if (!p || !p._andosFf) return;
      var wrap = document.querySelector('[style*="animation:ffpPop"]');
      if (!wrap) return;
      var url = p.avatarUrl || PH;
      var av =
        '<span style="position:absolute;left:4%;top:4%;width:32%;height:55%;border-radius:14px;overflow:hidden;border:1px solid #cbd5e1;background:#0f172a;display:flex;align-items:center;justify-content:center;">' +
        '<img src="' +
        esc(url) +
        '" alt="" draggable="false" style="max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:block;" data-andos-ff-ava="1"></span>';
      var slot = wrap.querySelector('span[style*="left:4%"][style*="top:4%"]');
      if (slot) slot.outerHTML = av;
      else {
        var host = wrap.querySelector("div[style*='padding-top']");
        if (host) host.insertAdjacentHTML("beforeend", av);
      }
      var img = wrap.querySelector("img[data-andos-ff-ava]");
      if (img) {
        img.addEventListener("error", function () {
          if (img.dataset.ph) return;
          img.dataset.ph = "1";
          img.src = PH;
        });
      }
      if (document.getElementById("andosFfMeta")) return;
      var br = p.brRank || {};
      var cs = p.csRank || {};
      var lastNote = "";
      if (p.lastMeta && p.lastMeta.future) lastNote = " · last-login flagged (future)";
      else if (p.lastMeta && p.lastMeta.invalid) lastNote = " · last-login unavailable";
      var meta = document.createElement("div");
      meta.id = "andosFfMeta";
      meta.style.cssText =
        "margin:10px 0 0;padding:10px 12px;border-radius:12px;border:1px solid #e6e8f0;background:#fff;font-size:11px;font-weight:700;color:#334155;line-height:1.45;";
      meta.innerHTML =
        "Profile found · not ownership proof" +
        " · BR " +
        esc(br.code != null ? br.code : "—") +
        " (" +
        esc(br.points != null ? br.points : "—") +
        " pts)" +
        " · CS " +
        esc(cs.code != null ? cs.code : "—") +
        " (" +
        esc(cs.points != null ? cs.points : "—") +
        " pts)" +
        (p.bannerUrl
          ? ' · <img alt="" src="' +
            esc(p.bannerUrl) +
            '" style="height:18px;width:18px;object-fit:contain;vertical-align:middle;">'
          : "") +
        lastNote;
      wrap.appendChild(meta);
    } catch (e) {}
  }

  function injectRegion() {
    try {
      window.__ffRegion = "IND";
      return;
      if (!isFreeFireVerify()) return;
      if (document.getElementById("ffRegionSel")) return;
      var field = document.querySelector(".pv-field");
      if (!field || !field.parentNode) return;
      var lab = document.createElement("label");
      lab.setAttribute("for", "ffRegionSel");
      lab.style.cssText =
        "display:block;margin:8px 0 4px;font-size:10px;font-weight:800;color:#64748b;letter-spacing:.04em;";
      lab.textContent = "Region";
      var sel = document.createElement("select");
      sel.id = "ffRegionSel";
      sel.style.cssText =
        "width:100%;border:1px solid #e0e7ff;border-radius:12px;padding:8px 10px;font-size:12px;font-weight:800;color:#0f172a;background:#fff;";
      REGIONS.forEach(function (r) {
        var o = document.createElement("option");
        o.value = r;
        o.textContent = r;
        if (r === (window.__ffRegion || "IND")) o.selected = true;
        sel.appendChild(o);
      });
      sel.onchange = function () {
        window.__ffRegion = sel.value || "IND";
      };
      field.parentNode.insertBefore(lab, field.nextSibling);
      field.parentNode.insertBefore(sel, lab.nextSibling);
    } catch (e) {}
  }

  var origRender = window.render;
  if (typeof origRender === "function") {
    window.render = function () {
      var r = origRender.apply(this, arguments);
      setTimeout(function () {
        injectRegion();
        enhanceCard();
      }, 30);
      return r;
    };
  }
  document.addEventListener("DOMContentLoaded", function () {
    setTimeout(injectRegion, 200);
  });
  setInterval(injectRegion, 1500);
})();
