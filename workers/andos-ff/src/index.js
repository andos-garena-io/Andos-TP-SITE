/* ANDOS Free Fire UID lookup. Upstream keys = env only. */
const ALLOW = new Set([
  'https://andostosites.vercel.app',
  'https://andostosites-andos1.vercel.app',
  'https://andostosites-git-main-andos1.vercel.app',
]);
const ICON_CDN = 'https://cdn.jsdelivr.net/gh/ShahGCreator/icon@main/PNG/';
const CACHE_TTL_S = 90;
const RATE_MAX = 40;
const RATE_WINDOW_S = 60;
const FF_LAUNCH_UNIX = 1483228800;

function corsHeaders(origin) {
  const allowOrigin = ALLOW.has(origin) ? origin : 'https://andostosites.vercel.app';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(obj, status, cors, extra) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      ...cors,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': extra && extra.cache ? extra.cache : 'no-store',
    },
  });
}

function str(v) {
  if (v == null || v === '') return null;
  return String(v);
}

function numOrNull(v) {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function uidOk(uid) {
  return typeof uid === 'string' && /^[0-9]{6,16}$/.test(uid);
}

function regionOk(region) {
  return typeof region === 'string' && /^[A-Za-z]{2,5}$/.test(region);
}

function iconUrl(id) {
  if (id == null || id === '') return null;
  const s = String(id).trim();
  if (!/^[0-9]{3,16}$/.test(s)) return null;
  return ICON_CDN + s + '.png';
}

function parseTs(v, nowUnix) {
  if (v == null || v === '') {
    return { unix: null, iso: null, invalid: true, future: false };
  }
  let unix = null;
  if (typeof v === 'string' && /T/.test(v)) {
    const ms = Date.parse(v);
    if (!Number.isFinite(ms)) return { unix: null, iso: null, invalid: true, future: false };
    unix = Math.floor(ms / 1000);
  } else {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return { unix: null, iso: null, invalid: true, future: false };
    unix = n > 1e12 ? Math.floor(n / 1000) : Math.floor(n);
  }
  if (unix < FF_LAUNCH_UNIX || unix > nowUnix + 365 * 86400 * 20) {
    return { unix: unix, iso: null, invalid: true, future: unix > nowUnix + 86400 };
  }
  const iso = new Date(unix * 1000).toISOString();
  const future = unix > nowUnix + 86400;
  return { unix: unix, iso: iso, invalid: false, future: future };
}

function genderMap(v) {
  const s = String(v || '');
  if (/FEMALE/i.test(s)) return 'Female';
  if (/MALE/i.test(s)) return 'Male';
  return null;
}

function ids(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map(function (x) { return numOrNull(x); }).filter(function (x) { return x != null; });
}

function mapDetailed(raw, wantUid, source, nowUnix) {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw.basicInfo || raw.basic_info || null;
  if (!b || typeof b !== 'object') return null;
  const got = str(b.accountId || b.account_id);
  if (!got || got !== wantUid) return null;
  const name = str(b.nickname);
  if (!name) return null;
  const clan = raw.clanBasicInfo || raw.clan_basic_info || {};
  const cap = raw.captainBasicInfo || raw.captain_basic_info || {};
  const pet = raw.petInfo || raw.pet_info || {};
  const social = raw.socialInfo || raw.social_info || {};
  const credit = raw.creditScoreInfo || raw.credit_score_info || {};
  const profile = raw.profileInfo || raw.profile_info || {};
  const headPic = b.headPic != null ? b.headPic : b.head_pic;
  const bannerId = b.bannerId != null ? b.bannerId : b.banner_id;
  const leaderUid = str(cap.accountId || cap.account_id || clan.captainId || clan.captain_id);
  const leaderName = str(cap.nickname);
  return {
    ok: true,
    uid: got,
    region: str(b.region),
    name: name,
    level: numOrNull(b.level),
    exp: numOrNull(b.exp),
    likes: numOrNull(b.liked),
    gender: genderMap(social.gender),
    rank: {
      br: { code: numOrNull(b.rank), points: numOrNull(b.rankingPoints || b.ranking_points), name: null },
      cs: { code: numOrNull(b.csRank || b.cs_rank), points: numOrNull(b.csRankingPoints || b.cs_ranking_points), name: null },
    },
    createdAt: parseTs(b.createAt || b.create_at, nowUnix),
    lastLoginAt: parseTs(b.lastLoginAt || b.last_login_at, nowUnix),
    avatar: {
      headPic: numOrNull(headPic),
      url: iconUrl(headPic),
      avatarId: numOrNull(profile.avatarId || profile.avatar_id),
    },
    banner: {
      id: numOrNull(bannerId),
      url: iconUrl(bannerId),
      kind: 'item-icon',
    },
    guild: (clan && (clan.clanId || clan.clan_id || clan.clanName || clan.clan_name)) ? {
      id: str(clan.clanId || clan.clan_id),
      name: str(clan.clanName || clan.clan_name),
      level: numOrNull(clan.clanLevel || clan.clan_level),
      members: numOrNull(clan.memberNum || clan.member_num || clan.current_members),
      capacity: numOrNull(clan.capacity || clan.max_members),
      captainId: str(clan.captainId || clan.captain_id),
    } : null,
    leader: (leaderUid || leaderName) ? {
      uid: leaderUid,
      name: leaderName,
      level: numOrNull(cap.level),
      region: str(cap.region),
    } : null,
    pet: (pet && (pet.id || pet.name || pet.level)) ? {
      id: numOrNull(pet.id),
      name: str(pet.name),
      level: numOrNull(pet.level),
      exp: numOrNull(pet.exp),
      skinId: numOrNull(pet.skinId || pet.skin_id),
    } : null,
    bio: str(social.signature),
    creditScore: numOrNull(credit.creditScore || credit.credit_score || credit.score),
    outfitIds: ids(profile.clothes),
    weapons: ids(b.weaponSkinShows || b.weapon_skin_shows),
    skills: ids(profile.equipedSkills || profile.equippedSkills),
    meta: {
      source: source,
      fetchedAt: new Date(nowUnix * 1000).toISOString(),
      cache: 'miss',
      fallbacksTried: [],
      mixed: false,
    },
  };
}

function mapTopup(raw, wantUid, nowUnix) {
  if (!raw || typeof raw !== 'object') return null;
  const p = (raw.data && raw.data.player) || raw.player || (raw.ok && raw.data) || null;
  if (!p || typeof p !== 'object') return null;
  const got = str(p.uid || p.accountId);
  if (!got || got !== wantUid) return null;
  const name = str(p.nickname || p.name);
  if (!name) return null;
  const head = p.avatarId != null ? p.avatarId : p.headPic;
  const bannerId = p.bannerId;
  return {
    ok: true,
    uid: got,
    region: p.region ? String(p.region).toUpperCase() : null,
    name: name,
    level: numOrNull(p.level),
    exp: null,
    likes: numOrNull(p.likes),
    gender: null,
    rank: {
      br: { code: numOrNull(p.rank), points: numOrNull(p.rankingPoints), name: null },
      cs: { code: numOrNull(p.csRank), points: numOrNull(p.csRankingPoints), name: null },
    },
    createdAt: parseTs(p.accountCreatedAt || p.createdAt, nowUnix),
    lastLoginAt: parseTs(p.lastLoginAt, nowUnix),
    avatar: {
      headPic: numOrNull(head),
      url: iconUrl(head),
      avatarId: null,
    },
    banner: {
      id: numOrNull(bannerId),
      url: iconUrl(bannerId),
      kind: 'item-icon',
    },
    guild: (p.guildName) ? {
      id: null,
      name: str(p.guildName),
      level: numOrNull(p.guildLevel),
      members: null,
      capacity: null,
      captainId: null,
    } : null,
    leader: null,
    pet: (p.petName || p.petLevel) ? {
      id: null,
      name: str(p.petName),
      level: numOrNull(p.petLevel),
      exp: null,
      skinId: null,
    } : null,
    bio: null,
    creditScore: null,
    outfitIds: [],
    weapons: [],
    skills: [],
    meta: {
      source: 'topuplobby',
      fetchedAt: new Date(nowUnix * 1000).toISOString(),
      cache: 'miss',
      fallbacksTried: [],
      mixed: false,
    },
  };
}

async function fetchJson(url, timeoutMs) {
  const ac = new AbortController();
  const t = setTimeout(function () { ac.abort(); }, timeoutMs);
  try {
    const r = await fetch(url, {
      method: 'GET',
      signal: ac.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'ANDOS-FF-Lookup/1' },
    });
    const text = await r.text();
    let body = null;
    try { body = JSON.parse(text); } catch (e) { body = null; }
    return { http: r.status, body: body, raw: text, timeout: false };
  } catch (e) {
    const aborted = e && (e.name === 'AbortError' || String(e).indexOf('Abort') >= 0);
    return { http: 0, body: null, raw: '', timeout: !!aborted };
  } finally {
    clearTimeout(t);
  }
}

async function rateOk(ip) {
  try {
    const key = new Request('https://rl.andos-ff.internal/' + encodeURIComponent(ip || 'na'));
    const cache = caches.default;
    const hit = await cache.match(key);
    let n = 1;
    if (hit) n = Number(await hit.text()) + 1;
    if (!Number.isFinite(n) || n < 1) n = 1;
    if (n > RATE_MAX) return false;
    await cache.put(key, new Response(String(n), { headers: { 'Cache-Control': 'max-age=' + RATE_WINDOW_S } }));
    return true;
  } catch (e) {
    return true;
  }
}

async function cacheGet(uid, region) {
  try {
    const key = new Request('https://ffcache.andos-ff.internal/v2/' + uid + '/IND');
    const hit = await caches.default.match(key);
    if (!hit) return null;
    return await hit.json();
  } catch (e) {
    return null;
  }
}

async function cachePut(uid, region, obj) {
  try {
    const key = new Request('https://ffcache.andos-ff.internal/v2/' + uid + '/IND');
    await caches.default.put(key, new Response(JSON.stringify(obj), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + CACHE_TTL_S },
    }));
  } catch (e) {}
}

const EMBED_JS = '(function () {\n  var API = "https://andos-ff.andos-support.workers.dev";\n  var REGIONS = ["IND", "SG", "BD", "PK", "ID", "TH", "VN", "BR", "ME", "US", "NA"];\n  window.__ffRegion = window.__ffRegion || "IND";\n  var PH =\n    "data:image/svg+xml;utf8," +\n    encodeURIComponent(\n      \'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="#0f172a" width="100" height="100"/><text x="50" y="54" text-anchor="middle" fill="#64748b" font-size="11" font-family="sans-serif">NO PIC</text></svg>\'\n    );\n\n  function esc(s) {\n    return String(s == null ? "" : s)\n      .replace(/&/g, "&amp;")\n      .replace(/</g, "&lt;")\n      .replace(/"/g, "&quot;");\n  }\n\n  function cardFrom(p) {\n    if (!p || !p.ok) return null;\n    var last = p.lastLoginAt || {};\n    var created = p.createdAt || {};\n    var lastUnix = !last.invalid && !last.future ? last.unix : null;\n    var createdUnix = !created.invalid && !created.future ? created.unix : null;\n    return {\n      name: p.name,\n      uid: p.uid,\n      region: p.region,\n      level: p.level,\n      xp: p.exp,\n      likes: p.likes,\n      gender: p.gender,\n      clan: (p.guild && p.guild.name) || null,\n      clanId: (p.guild && p.guild.id) || null,\n      clanLevel: (p.guild && p.guild.level) || null,\n      members: (p.guild && p.guild.members) || null,\n      maxM: (p.guild && p.guild.capacity) || null,\n      leader: (p.leader && p.leader.name) || null,\n      leaderUid: (p.leader && p.leader.uid) || null,\n      created: createdUnix,\n      last: lastUnix,\n      lastMeta: last,\n      createdMeta: created,\n      credit: p.creditScore,\n      avatarUrl: (p.avatar && p.avatar.url) || null,\n      bannerUrl: (p.banner && p.banner.url) || null,\n      bannerKind: "item-icon",\n      outfitIds: p.outfitIds || [],\n      weapons: p.weapons || [],\n      skills: p.skills || [],\n      pet: p.pet,\n      bio: p.bio,\n      brRank: p.rank && p.rank.br,\n      csRank: p.rank && p.rank.cs,\n      meta: p.meta,\n      _andosFf: true,\n    };\n  }\n\n  function errMsg(j) {\n    var c = (j && j.error) || "upstream";\n    if (c === "not_found") return "Player not found";\n    if (c === "timeout") return "Lookup timed out — try again";\n    if (c === "invalid_uid") return "Invalid UID";\n    if (c === "rate") return "Too many lookups — wait a minute";\n    return "Player lookup failed";\n  }\n\n  window.fetchFFProfile = function (uid) {\n    var region = window.__ffRegion || "IND";\n    var ac = new AbortController();\n    var to = setTimeout(function () {\n      ac.abort();\n    }, 14000);\n    return fetch(\n      API + "/player?uid=" + encodeURIComponent(String(uid)) + "&region=" + encodeURIComponent(region),\n      { mode: "cors", signal: ac.signal }\n    )\n      .then(function (r) {\n        return r.json();\n      })\n      .then(function (j) {\n        clearTimeout(to);\n        window.__ffLastJson = j;\n        if (!j || !j.ok) {\n          window.__ffLastError = j || { error: "upstream" };\n          return null;\n        }\n        window.__ffLastError = null;\n        return cardFrom(j);\n      })\n      .catch(function (e) {\n        clearTimeout(to);\n        window.__ffLastError = { error: e && e.name === "AbortError" ? "timeout" : "upstream" };\n        return null;\n      });\n  };\n\n  var origSubmit = window.submitInlineVerify;\n  window.submitInlineVerify = function () {\n    try {\n      if (typeof selectedService === "undefined" || selectedService !== "freefire") {\n        return origSubmit && origSubmit.apply(this, arguments);\n      }\n    } catch (e) {\n      return origSubmit && origSubmit.apply(this, arguments);\n    }\n    var cfg = window.SERVICE_VERIFY_CONFIG && SERVICE_VERIFY_CONFIG.freefire;\n    var t = String(window.verifyBarInput || "").trim();\n    if (!t) {\n      window.verifyBarError = "Please enter your player UID to continue";\n      if (typeof render === "function") render();\n      return;\n    }\n    if (cfg && cfg.validator && !cfg.validator(t)) {\n      window.verifyBarError = "Invalid player UID. Please check and try again.";\n      if (typeof render === "function") render();\n      return;\n    }\n    window.verifyBarError = "";\n    window.verifyBarLoading = true;\n    if (typeof render === "function") render();\n    var done = false;\n    function finish(o) {\n      if (done) return;\n      done = true;\n      window.verifyBarLoading = false;\n      if (!o) {\n        window.__showFFCard = false;\n        window.__ffProfile = null;\n        try {\n          if (window.plansUnlocked) plansUnlocked.freefire = false;\n        } catch (e) {}\n        window.verificationData = null;\n        var j = window.__ffLastError || {};\n        window.verifyBarError = errMsg(j);\n        if (typeof showToast === "function") showToast(window.verifyBarError, "error");\n        if (typeof render === "function") render();\n        return;\n      }\n      try {\n        if (window.plansUnlocked) plansUnlocked.freefire = true;\n      } catch (e) {}\n      try {\n        window.notifyAct && window.notifyAct("UID LOOKUP", "freefire " + t);\n      } catch (e) {}\n      window.verificationData = {\n        serviceId: "freefire",\n        value: t,\n        response: cfg && cfg.mockResponse ? cfg.mockResponse(t) : {},\n        prefillField: "orderMobile",\n        at: Date.now(),\n      };\n      window.__ffProfile = o;\n      window.__showFFCard = true;\n      if (typeof showToast === "function") showToast("Profile found", "success");\n      if (typeof render === "function") render();\n      setTimeout(enhanceCard, 40);\n    }\n    Promise.race([\n      window.fetchFFProfile(t),\n      new Promise(function (res) {\n        setTimeout(function () {\n          res(null);\n        }, 15000);\n      }),\n    ])\n      .then(finish)\n      .catch(function () {\n        finish(null);\n      });\n  };\n\n  window.ffxGuild = function () {\n    var e = document.getElementById("ffGuildModal");\n    if (e) {\n      e.remove();\n      return;\n    }\n    var t = window.__ffProfile || {};\n    var leader = t.leader ? String(t.leader) : "";\n    var leaderUid = t.leaderUid ? String(t.leaderUid) : "";\n    var leaderLine = leader ? leader : "Not available";\n    var a = document.createElement("div");\n    a.id = "ffGuildModal";\n    a.style.cssText =\n      "position:fixed;inset:0;z-index:9000;background:rgba(15,23,42,.45);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;";\n    a.onclick = function () {\n      a.remove();\n    };\n    var guildArt = window.FF_GUILD_B64 || "";\n    a.innerHTML =\n      \'<div style="position:relative;width:100%;max-width:520px;padding-top:63.7%;border-radius:18px;overflow:hidden;box-shadow:0 30px 80px -30px rgba(0,0,0,.55);background:#fff;">\' +\n      (guildArt\n        ? \'<img src="\' +\n          guildArt +\n          \'" alt="Guild Details" draggable="false" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;">\'\n        : "") +\n      \'<span style="position:absolute;left:14%;top:37.5%;max-width:24%;font-weight:900;color:#1e293b;font-size:clamp(11px,3.6vw,18px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">\' +\n      esc(leaderLine) +\n      "</span>" +\n      \'<span style="position:absolute;left:62%;top:45%;font-weight:800;color:#1e293b;font-size:clamp(9px,2.8vw,14px);">\' +\n      esc(t.clanId || "") +\n      "</span>" +\n      \'<span style="position:absolute;left:6%;top:78.5%;font-weight:900;color:#1e293b;font-size:clamp(12px,3.8vw,19px);">\' +\n      esc(t.clanLevel || "") +\n      "</span>" +\n      \'<span style="position:absolute;left:61%;top:78.5%;font-weight:900;color:#1e293b;font-size:clamp(12px,3.8vw,19px);">\' +\n      esc(t.members || "") +\n      (t.maxM ? " / " + t.maxM : "") +\n      "</span>" +\n      \'<span style="position:absolute;left:14%;top:48%;max-width:70%;font-size:10px;font-weight:700;color:#334155;">Leader UID: \' +\n      esc(leaderUid || "Not available") +\n      "</span></div>";\n    document.body.appendChild(a);\n  };\n\n  function enhanceCard() {\n    try {\n      var p = window.__ffProfile;\n      if (!p || !p._andosFf) return;\n      var wrap = document.querySelector(\'[style*="animation:ffpPop"]\');\n      if (!wrap) return;\n      var url = p.avatarUrl || PH;\n      var av =\n        \'<span style="position:absolute;left:4%;top:4%;width:32%;height:55%;border-radius:14px;overflow:hidden;border:1px solid #cbd5e1;background:#0f172a;display:flex;align-items:center;justify-content:center;">\' +\n        \'<img src="\' +\n        esc(url) +\n        \'" alt="" draggable="false" style="max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:block;" data-andos-ff-ava="1"></span>\';\n      var slot = wrap.querySelector(\'span[style*="left:4%"][style*="top:4%"]\');\n      if (slot) slot.outerHTML = av;\n      else {\n        var host = wrap.querySelector("div[style*=\'padding-top\']");\n        if (host) host.insertAdjacentHTML("beforeend", av);\n      }\n      var img = wrap.querySelector("img[data-andos-ff-ava]");\n      if (img) {\n        img.addEventListener("error", function () {\n          if (img.dataset.ph) return;\n          img.dataset.ph = "1";\n          img.src = PH;\n        });\n      }\n      if (document.getElementById("andosFfMeta")) return;\n      var br = p.brRank || {};\n      var cs = p.csRank || {};\n      var lastNote = "";\n      if (p.lastMeta && p.lastMeta.future) lastNote = " · last-login flagged (future)";\n      else if (p.lastMeta && p.lastMeta.invalid) lastNote = " · last-login unavailable";\n      var meta = document.createElement("div");\n      meta.id = "andosFfMeta";\n      meta.style.cssText =\n        "margin:10px 0 0;padding:10px 12px;border-radius:12px;border:1px solid #e6e8f0;background:#fff;font-size:11px;font-weight:700;color:#334155;line-height:1.45;";\n      meta.innerHTML =\n        "Profile found · not ownership proof" +\n        " · BR " +\n        esc(br.code != null ? br.code : "—") +\n        " (" +\n        esc(br.points != null ? br.points : "—") +\n        " pts)" +\n        " · CS " +\n        esc(cs.code != null ? cs.code : "—") +\n        " (" +\n        esc(cs.points != null ? cs.points : "—") +\n        " pts)" +\n        (p.bannerUrl\n          ? \' · <img alt="" src="\' +\n            esc(p.bannerUrl) +\n            \'" style="height:18px;width:18px;object-fit:contain;vertical-align:middle;">\'\n          : "") +\n        lastNote;\n      wrap.appendChild(meta);\n    } catch (e) {}\n  }\n\n  function injectRegion() {\n    try {\n      if (typeof selectedService === "undefined" || selectedService !== "freefire") return;\n      if (document.getElementById("ffRegionSel")) return;\n      var field = document.querySelector(".pv-field");\n      if (!field || !field.parentNode) return;\n      var lab = document.createElement("label");\n      lab.setAttribute("for", "ffRegionSel");\n      lab.style.cssText =\n        "display:block;margin:8px 0 4px;font-size:10px;font-weight:800;color:#64748b;letter-spacing:.04em;";\n      lab.textContent = "Region";\n      var sel = document.createElement("select");\n      sel.id = "ffRegionSel";\n      sel.style.cssText =\n        "width:100%;border:1px solid #e0e7ff;border-radius:12px;padding:8px 10px;font-size:12px;font-weight:800;color:#0f172a;background:#fff;";\n      REGIONS.forEach(function (r) {\n        var o = document.createElement("option");\n        o.value = r;\n        o.textContent = r;\n        if (r === (window.__ffRegion || "IND")) o.selected = true;\n        sel.appendChild(o);\n      });\n      sel.onchange = function () {\n        window.__ffRegion = sel.value || "IND";\n      };\n      field.parentNode.insertBefore(lab, field.nextSibling);\n      field.parentNode.insertBefore(sel, lab.nextSibling);\n    } catch (e) {}\n  }\n\n  var origRender = window.render;\n  if (typeof origRender === "function") {\n    window.render = function () {\n      var r = origRender.apply(this, arguments);\n      setTimeout(function () {\n        injectRegion();\n        enhanceCard();\n      }, 30);\n      return r;\n    };\n  }\n  document.addEventListener("DOMContentLoaded", function () {\n    setTimeout(injectRegion, 200);\n  });\n})();\n';

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = corsHeaders(origin);
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (path === '/embed.js' && req.method === 'GET') {
      return new Response(EMBED_JS, {
        status: 200,
        headers: {
          ...cors,
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    if (path === '/' || path === '/health') {
      return json({ ok: true, service: 'andos-ff' }, 200, cors);
    }

    if (path !== '/player') return json({ ok: false, error: 'not_found' }, 404, cors);
    if (req.method !== 'GET' && req.method !== 'POST') {
      return json({ ok: false, error: 'method' }, 405, cors);
    }
    if (origin && !ALLOW.has(origin) && req.method !== 'GET') {
      /* GET allowed for tests / same-tab; browser CORS still restricted via ACAO */
    }

    const ip = req.headers.get('CF-Connecting-IP') || req.headers.get('x-forwarded-for') || 'na';
    if (!(await rateOk(ip))) {
      return json({ ok: false, error: 'rate', message: 'Too many lookups' }, 429, cors);
    }

    let uid = url.searchParams.get('uid') || '';
    let region = url.searchParams.get('region') || 'IND';
    if (req.method === 'POST') {
      try {
        const b = await req.json();
        if (b && b.uid != null) uid = b.uid;
        if (b && b.region) region = b.region;
      } catch (e) {}
    }
    uid = String(uid == null ? '' : uid).trim();
    region = 'IND';
    if (!uidOk(uid)) {
      return json({ ok: false, error: 'invalid_uid', message: 'UID must be a 6–16 digit string' }, 400, cors);
    }

    const cached = await cacheGet(uid, region);
    if (cached && cached.ok) {
      cached.meta = Object.assign({}, cached.meta || {}, { cache: 'hit' });
      return json(cached, 200, cors, { cache: 'public, max-age=30' });
    }

    const nowUnix = Math.floor(Date.now() / 1000);
    const tried = [];
    const starKey = (env && env.STARGAMER_KEY) ? String(env.STARGAMER_KEY) : '';

    const sources = [
      {
        id: 'ob55',
        url: 'https://free-fire-info-ob55.vercel.app/player-info?uid=' + encodeURIComponent(uid) + '&region=IND',
        timeout: 6000,
        map: function (body) { return mapDetailed(body, uid, 'ob55', nowUnix); },
      },
      {
        id: 'stargamer',
        url: starKey
          ? ('https://stargamerff.qzz.io/accinfo?uid=' + encodeURIComponent(uid) + '&region=IND&key=' + encodeURIComponent(starKey))
          : '',
        timeout: 6000,
        map: function (body) { return mapDetailed(body, uid, 'stargamer', nowUnix); },
      },
      {
        id: 'topuplobby',
        url: 'https://topuplobby.com/api/player/' + encodeURIComponent(uid) + '?region=IND',
        timeout: 6000,
        map: function (body) { return mapTopup(body, uid, nowUnix); },
      },
    ];

    const results = await Promise.all(sources.map(async function (src) {
      if (!src.url) return { src: src, r: { http: 0, body: null, timeout: false, skipped: 'no_key' } };
      const r = await fetchJson(src.url, src.timeout);
      return { src: src, r: r };
    }));

    let lastKind = 'upstream';
    const candidates = [];
    for (let i = 0; i < results.length; i++) {
      const src = results[i].src;
      const r = results[i].r;
      if (r.skipped) { tried.push({ source: src.id, skipped: r.skipped }); continue; }
      const rec = { source: src.id, http: r.http, timeout: r.timeout };
      tried.push(rec);
      if (r.timeout) { lastKind = 'timeout'; continue; }
      if (!r.body) { lastKind = 'upstream'; continue; }
      if (r.http === 404 || (r.body && (r.body.error === 'UID not found in any region.' || /not found/i.test(String(r.body.error || ''))))) {
        lastKind = 'not_found';
        continue;
      }
      const mapped = src.map(r.body);
      if (!mapped) { lastKind = r.http >= 400 ? 'not_found' : 'upstream'; continue; }
      const reg = String(mapped.region || '').toUpperCase();
      if (reg && reg !== 'IND') { rec.rejected = 'not_ind'; continue; }
      mapped.region = 'IND';
      candidates.push(mapped);
    }

    function freshness(m) {
      const last = m && m.lastLoginAt && !m.lastLoginAt.invalid ? Number(m.lastLoginAt.unix) : 0;
      const likes = Number(m && m.likes) || 0;
      const level = Number(m && m.level) || 0;
      const rich = (m.guild ? 2 : 0) + (m.leader ? 1 : 0) + (m.exp ? 1 : 0);
      return last * 1000 + likes + level * 10 + rich;
    }
    candidates.sort(function (a, b) { return freshness(b) - freshness(a); });
    const mapped = candidates[0] || null;
    if (mapped) {
      mapped.meta = mapped.meta || {};
      mapped.meta.fallbacksTried = tried;
      mapped.meta.cache = 'miss';
      mapped.meta.compared = candidates.length;
      mapped.meta.indiaOnly = true;
      await cachePut(uid, 'IND', mapped);
      return json(mapped, 200, cors, { cache: 'public, max-age=30' });
    }

    return json({
      ok: false,
      error: lastKind === 'timeout' ? 'timeout' : lastKind,
      message: lastKind === 'not_found' ? 'Player not found' : (lastKind === 'timeout' ? 'Lookup timed out' : 'All sources failed'),
      meta: { source: null, fetchedAt: new Date(nowUnix * 1000).toISOString(), cache: 'miss', fallbacksTried: tried, mixed: false },
    }, lastKind === 'not_found' ? 404 : 502, cors);
  },
};
