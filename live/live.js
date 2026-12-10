// 무대 화면 공용: 픽셀 캐릭터 + ntfy 중계(없으면 이 브라우저 로컬) + 승인 서명
// KYPSN Night(night.js)을 교회 강의용으로 줄인 판
(function () {
  const CFG = window.LIVE_CONFIG || {};
  const Q = new URLSearchParams(location.search);
  // 시험용: 주소 뒤 ?topic=이름 으로 다른 방을 쓸 수 있다
  const TOPIC_Q = Q.get("topic");
  if (TOPIC_Q && /^[A-Za-z0-9_-]{8,64}$/.test(TOPIC_Q)) CFG.ntfyTopic = TOPIC_Q;
  if (Q.has("local")) CFG.ntfyTopic = "";   // 시험용: 이 브라우저 안에서만
  CFG.joinLink = CFG.joinUrl + (TOPIC_Q ? "?topic=" + encodeURIComponent(TOPIC_Q) : "");
  // 시뮬레이션용: 이 PC 안의 가짜 중계 서버만 허용
  const BASE_Q = Q.get("ntfybase");
  const NTFY_BASE = BASE_Q && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE_Q) ? BASE_Q : "https://ntfy.sh";
  if (BASE_Q) CFG.joinLink += (CFG.joinLink.indexOf("?") < 0 ? "?" : "&") + "ntfybase=" + encodeURIComponent(BASE_Q);
  const LIVE = !!CFG.ntfyTopic;
  const NTFY_URL = NTFY_BASE + "/" + (CFG.ntfyTopic || "");
  const LS_KEY = "cy-live-entries:" + (CFG.ntfyTopic || "local");

  // ── 결정적 난수 ─────────────────────────────────────────
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

  // ── 픽셀 캐릭터 (16×20) ────────────────────────────────
  const BODY = [
    "................", "................", "................",
    "....SSSSSSSS....", "....SSSSSSSS....", "....SSESSESS....", "....SSSSSSSS....",
    ".....SSMMSS.....", "......SSSS......",
    "....CCCCCCCC....", "...CCCCCCCCCC...", "...SCCCCCCCCS...", "...SCCCCCCCCS...", "....CCCCCCCC....",
    "....PPPPPPPP....", "....PPP..PPP....", "....PPP..PPP....", "....BBB..BBB....",
    "................", "................"
  ];
  const WALK = [
    null,
    { 15: "....PPP...PP....", 16: "...PPP....PP....", 17: "...BBB....BB...." },
    { 15: "....PP...PPP....", 16: "....PP....PPP...", 17: "....BB....BBB..." }
  ];
  const HAIR = {
    short: { 1: ".....HHHHHH.....", 2: "....HHHHHHHH....", 3: "....HHHHHHHH....", 4: "....HSSSSSSH...." },
    side:  { 1: "......HHHHH.....", 2: "....HHHHHHHH....", 3: "....HHHHHHHH....", 4: "....HHSSSSSS...." },
    long:  { 1: ".....HHHHHH.....", 2: "....HHHHHHHH....", 3: "...HHHHHHHHHH...", 4: "...HHSSSSSSHH...", 5: "...HSSESSESSH...", 6: "...HSSSSSSSSH...", 7: "...HHSSMMSSHH...", 8: "...HH.SSSS.HH..." },
    bun:   { 0: ".......HH.......", 1: ".....HHHHHH.....", 2: "....HHHHHHHH....", 3: "...HHHHHHHHHH...", 4: "...HHSSSSSSHH...", 5: "...H........H...", 6: "...H........H..." },
    cap:   { 1: ".....KKKKKK.....", 2: "....KKKKKKKK....", 3: "....KKKKKKKKKK..", 4: "....HSSSSSSH...." },
    bob:   { 1: ".....HHHHHH.....", 2: "....HHHHHHHH....", 3: "...HHHHHHHHHH...", 4: "...HHSSSSSSHH...", 5: "...HSSESSESSH...", 6: "...HSSSSSSSSH...", 7: "...HH......HH...", 8: "....H......H...." },
    curly: { 1: "....H.HHHH.H....", 2: "...HHHHHHHHHH...", 3: "...HHHHHHHHHH...", 4: "....HSSSSSSH...." }
  };
  const SKIN = ["#F6D3B3", "#EDBE98", "#D9A27A", "#F1C9A6", "#C88F68"];
  const HAIRC = ["#2A1C12", "#3B2618", "#151515", "#6B4226", "#8A5A2B", "#2E2A4F"];
  // 중학생: 밝은 후드티 / 고등학생: 교복 느낌(남색·회색·자주)
  const SHIRT_M = ["#3FA796", "#E07B39", "#7E57C2", "#4F7CB8", "#C25B4E", "#5C8A3A", "#D8A63A", "#E0507A"];
  const SHIRT_H = ["#26335C", "#4A5068", "#6B2E3E", "#2F4A3A", "#3A3F58", "#5A4632"];
  const PANTS = ["#2B3242", "#38476A", "#4A3F35", "#24324F"];
  const CAPC = ["#1B2A5E", "#B8912A", "#C25B4E", "#3FA796"];

  function spec(key, grade) {
    const r = rng(hash(String(key || "live")));
    const pick = a => a[Math.floor(r() * a.length)];
    const sp = { hair: pick(Object.keys(HAIR)), skin: pick(SKIN), hairC: pick(HAIRC), shirt: pick(SHIRT_M), pants: pick(PANTS), cap: pick(CAPC), glasses: r() < 0.3 };
    if (grade === "고") sp.shirt = SHIRT_H[hash(String(key) + "#h") % SHIRT_H.length];
    sp.blush = ["long", "bun", "bob"].includes(sp.hair);
    sp.collar = grade === "고";
    return sp;
  }
  function grid(sp, frame) {
    const g = BODY.map(s => s.split(""));
    const w = WALK[frame || 0];
    if (w) Object.keys(w).forEach(k => { g[k] = w[k].split(""); });
    if (sp.blush) {
      const L = [".....SS..SS.....", "....SS...SS.....", ".....SS...SS...."][frame || 0];
      g[14] = "....PPPPPPPP....".split(""); g[15] = "...PPPPPPPPPP...".split(""); g[16] = L.split(""); g[17] = L.replace(/S/g, "B").split("");
    }
    const h = HAIR[sp.hair];
    Object.keys(h).forEach(k => { h[k].split("").forEach((ch, i) => { if (ch !== ".") g[k][i] = ch; else if (+k <= 2) g[k][i] = "."; }); });
    if (sp.blush && sp.hair !== "cap") { g[1][11] = "R"; g[2][11] = "R"; g[2][12] = "R"; }
    if (sp.glasses) { const row = g[5]; [5, 6, 7, 8, 9, 10].forEach(i => { if (row[i] === "S") row[i] = "G"; }); }
    return g;
  }
  // ctx 위 (ox, oy) 왼쪽 위 기준으로 s배 크기로 그린다
  function paint(ctx, key, ox, oy, s, frame, grade) {
    const sp = spec(key, grade), g = grid(sp, frame);
    s = s || 1;
    const col = { S: sp.skin, H: sp.hairC, E: "#1B1B22", M: "#B5524A", C: sp.shirt, P: sp.pants, B: "#1E1E24", K: sp.cap, G: "#1B1B22", R: "#E0507A" };
    g.forEach((row, y) => row.forEach((ch, x) => { if (ch !== "." && col[ch]) { ctx.fillStyle = col[ch]; ctx.fillRect(ox + x * s, oy + y * s, s, s); } }));
    if (sp.blush) { ctx.fillStyle = "#EE9A92"; ctx.fillRect(ox + 5 * s, oy + 6 * s, s, s); ctx.fillRect(ox + 10 * s, oy + 6 * s, s, s); }
    if (sp.collar) { ctx.fillStyle = "#F4F6FA"; ctx.fillRect(ox + 6 * s, oy + 9 * s, s, s); ctx.fillRect(ox + 9 * s, oy + 9 * s, s, s); }
  }
  function draw(canvas, key, scale, frame, grade) {
    const s = scale || 6;
    canvas.width = 16 * s; canvas.height = 20 * s;
    const ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    paint(ctx, key, 0, 0, s, frame, grade);
    return canvas;
  }

  // ── 별명 거르기: 욕설·비속어면 화면에 "친구"로 ───────────
  const BAD = /(시발|씨발|씨빨|시빨|ㅅㅂ|ㅆㅂ|병신|븅신|ㅂㅅ|좆|존나|졸라|개새|새끼|섀끼|미친|ㅁㅊ|지랄|ㅈㄹ|닥쳐|꺼져|엿먹|느금|니애미|애미|애비|섹스|야동|자위|fuck|shit|bitch|sex|porn|dick)/i;
  function isBad(s) { return BAD.test(String(s || "").replace(/[\s._\-*!~0-9]/g, "")); }
  function nick(name) { name = String(name || "").trim(); return !name || isBad(name) ? "친구" : name; }

  // ── 저장소 ─────────────────────────────────────────────
  function localAll() { try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch (e) { return []; } }
  function localAdd(e) { const a = localAll(); a.push(e); try { localStorage.setItem(LS_KEY, JSON.stringify(a)); } catch (x) {} }

  async function submit(entry) {
    entry.ts = entry.ts || new Date().toISOString();
    if (!LIVE) { localAdd(entry); return true; }
    const bytes = new TextEncoder().encode(JSON.stringify(entry)); let bin = ""; bytes.forEach(b => bin += String.fromCharCode(b));
    const body = "CY1:" + btoa(bin);
    // 붐빌 때(429)·끊길 때를 대비해 4번까지 다시 보낸다
    let last;
    for (let i = 0; i < 4; i++) {
      if (i) await new Promise(r => setTimeout(r, 800 * Math.pow(2, i - 1) + Math.random() * 400));
      const ac = typeof AbortController !== "undefined" ? new AbortController() : null; const to = ac ? setTimeout(() => ac.abort(), 8000) : 0;
      try { const r = await fetch(NTFY_URL, { method: "POST", body, signal: ac ? ac.signal : undefined }); clearTimeout(to); if (r.ok) return true; last = new Error("ntfy " + r.status); if (r.status < 500 && r.status !== 429) break; }
      catch (x) { clearTimeout(to); last = x; }
    }
    throw last || new Error("ntfy");
  }

  function fromNtfy(m) {
    if (!m || m.event !== "message" || typeof m.message !== "string" || m.message.indexOf("CY1:") !== 0) return null;
    try { const e = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m.message.slice(4)), c => c.charCodeAt(0)))); e._id = m.id; return e; }
    catch (x) { return null; }
  }

  // 새 항목이 생길 때마다 onAll(전체 목록)을 부른다
  function listen(onAll, pollMs) {
    if (!LIVE) { const go = () => onAll(localAll()); go(); setInterval(go, pollMs || 4000); window.addEventListener("storage", e => { if (e.key === LS_KEY) go(); }); return; }
    const seen = new Map(); let lastId = "all", es = null;
    const add = m => { const e = fromNtfy(m); if (e && !seen.has(e._id)) { seen.set(e._id, e); lastId = e._id; return true; } return false; };
    const emit = () => onAll([...seen.values()]);
    async function poll() {
      const txt = await (await fetch(NTFY_URL + "/json?poll=1&since=" + lastId)).text();
      let ch = false; txt.split("\n").forEach(l => { if (l.trim()) { try { if (add(JSON.parse(l))) ch = true; } catch (x) {} } });
      return ch;
    }
    let pollT = null, errs = 0;
    const tick = () => poll().then(ch => { if (ch) emit(); window.__liveNet = "ok"; }).catch(() => { window.__liveNet = "err"; });
    function pollMode() { if (es) { es.close(); es = null; } if (!pollT) pollT = setInterval(tick, pollMs || 4000); window.__liveMode = "poll"; }
    function stream() {
      if (es) es.close();
      es = new EventSource(NTFY_URL + "/sse?since=" + lastId);
      window.__liveMode = "sse";
      es.onopen = () => { errs = 0; tick(); };
      es.onmessage = ev => { try { if (add(JSON.parse(ev.data))) emit(); } catch (x) {} };
      // 실시간 연결이 계속 끊기면(행사장 네트워크가 막는 경우) 4초 간격 확인으로 바꾼다
      es.onerror = () => { errs++; if (es && (es.readyState === 2 || errs >= 3)) pollMode(); };
    }
    if (Q.has("poll")) { poll().then(emit).catch(() => emit()); pollMode(); return; }
    poll().then(emit).catch(() => emit()).finally(stream);
    setInterval(() => { if (!pollT) tick(); }, 20000);   // 안전망: 20초마다 빠진 것 채우기
  }

  // ── 사람 번호 ─────────────────────────────────────────
  let memId = null;
  function myId() {
    let id = memId; try { id = id || localStorage.getItem("cy-live-cid"); } catch (e) {}
    if (!id) { id = "p" + Math.random().toString(36).slice(2, 10); try { localStorage.setItem("cy-live-cid", id); } catch (e) {} }
    memId = id; return id;
  }

  // ── 승인 서명: 진행자 열쇠(주소의 ?key=)를 아는 기기만 승인할 수 있다 ──
  const KEY_LS = "cy-live-hostkey";
  function hostKey() {
    const k = Q.get("key");
    if (k) { try { localStorage.setItem(KEY_LS, k); } catch (e) {} const p = new URLSearchParams(location.search); p.delete("key"); const q = p.toString(); history.replaceState(null, "", location.pathname + (q ? "?" + q : "")); return k; }
    try { return localStorage.getItem(KEY_LS) || ""; } catch (e) { return ""; }
  }
  async function sign(key, msg) {
    if (!key || !(window.crypto && crypto.subtle)) return "";
    const enc = new TextEncoder();
    const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
    return [...sig.slice(0, 16)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  const modMsg = m => [m.target, m.act, m.ts].join("|");

  // 승인 상태: 같은 기기 로컬 기록 + 서명이 맞는 원격 기록, 항목마다 가장 늦은 것
  const MOD_LS = "cy-live-mod:" + (CFG.ntfyTopic || "local");
  function localMods() { try { return JSON.parse(localStorage.getItem(MOD_LS) || "[]"); } catch (e) { return []; } }
  function addLocalMod(m) { const a = localMods(); a.push(m); try { localStorage.setItem(MOD_LS, JSON.stringify(a.slice(-2000))); } catch (e) {} }
  const verified = new Map();   // _id → true/false
  async function modState(entries, key) {
    const list = localMods().slice();
    for (const e of entries) {
      if (e.kind !== "mod") continue;
      if (!verified.has(e._id || e.ts + e.target)) verified.set(e._id || e.ts + e.target, !!key && e.h === await sign(key, modMsg(e)));
      if (verified.get(e._id || e.ts + e.target)) list.push(e);
    }
    const st = {};
    list.sort((a, b) => String(a.ts).localeCompare(String(b.ts))).forEach(m => { st[m.target] = m.act; });
    return st;   // target → "ok" | "hide" | "done" | "wait"
  }
  async function moderate(key, target, act) {
    const m = { kind: "mod", target, act, ts: new Date().toISOString() };
    addLocalMod(m);
    if (LIVE && key) { m.h = await sign(key, modMsg(m)); await submit(m); }
    return m;
  }

  // 글 열쇠: 같은 글을 기기마다 같은 이름으로 부른다
  const itemKey = e => e.cid + "|" + e.ts;

  window.CLive = { draw, paint, spec, hash, rng, nick, isBad, submit, listen, myId, hostKey, sign, modState, moderate, itemKey, MOD_LS, LS_KEY, LIVE, CFG };
})();
