// 量畫面上的行距與上下間距（test/spacing.py 使用）：同段行距、上下兩行、文字和框、框和框、超出寬度
() => {
  const out = [], lines = [];
  const vis = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false; if (e.tagName === "DETAILS" && !e.open && !el.closest("summary")) return false; } return true; };
  const sel = (e) => { const p = []; for (let k = 0; e && k < 3 && e.id !== "app" && e.tagName !== "BODY"; k++, e = e.parentElement) p.unshift(e.tagName.toLowerCase() + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).filter(c => !/^(on|me|sel|ok|off|g-\w+|c\d|t[PLW]|f\d|n\d|rd|bk|hs|turn|dead|out)$/.test(c)).slice(0, 2).join(".") : "")); return p.join(">"); };
  const FACE = ".uno-card,.pc,.mj,.nm-card,.lb-card,.hg-card,.ll-card,.mf-card,.ck-card,.cl-card,.qm,.qk-pot,.it,.bn,svg,.bingo-cell,.ab-stone,.die,.bw-card,.bw-strip,.mq-face,.mq-back,canvas,.isx-t,.isx-c,.ev-card,.fs-card,.fs-back";
  const roots = [document.getElementById("app") || document.body];
  const ov = document.querySelector(".overlay:not(#banner)") || document.querySelector(".bw-drawer");
  const w = document.createTreeWalker(ov || roots[0], NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement; if (!el || el.closest("svg,script,style,.marquee,.logo,.brand-mini") || !vis(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 6) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const rows = [];
    for (const q of r.getClientRects()) { if (q.width < 2) continue; const c = (q.top + q.bottom) / 2; const last = rows[rows.length - 1]; if (last && Math.abs(last.c - c) < 3) { last.l = Math.min(last.l, q.left); last.r = Math.max(last.r, q.right); } else rows.push({ c, l: q.left, r: q.right }); }
    rows.forEach((q, i) => lines.push({ el, t: n.nodeValue.trim().slice(0, 16), top: q.c - fs / 2, bot: q.c + fs / 2, l: q.l, r: q.r, fs, i, n }));
  }
  const face = (e) => !!e.closest(FACE);
  for (const a of lines) {
    let best = null;
    for (const b of lines) {
      if (b === a || b.top < a.top + 2) continue;
      if (Math.min(a.r, b.r) - Math.max(a.l, b.l) < 4) continue;
      const g = b.top - a.bot; if (g < -a.fs * 0.6) continue;
      if (!best || g < best.g) best = { g, b };
    }
    if (!best) continue;
    const fs = Math.min(a.fs, best.b.fs), fc = face(a.el) || face(best.b.el);
    const need = fc ? 2 : a.n === best.b.n ? fs * 0.58 : Math.max(7, fs * 0.5);
    if (best.g < need - 0.3) out.push({ k: (fc ? "牌面 " : "") + (a.n === best.b.n ? "同段 " + sel(a.el) : sel(a.el) + "  ↓  " + sel(best.b.el)), g: Math.round(best.g * 10) / 10, fs, t: a.t + " / " + best.b.t });
  }
  // 文字貼著框邊
  for (const a of lines) {
    let e = a.el, box = null;
    for (let k = 0; e && k < 5; k++, e = e.parentElement) { const s = getComputedStyle(e); if ((s.backgroundColor !== "rgba(0, 0, 0, 0)" || s.backgroundImage !== "none" || parseFloat(s.borderTopWidth) > 0) && s.display !== "inline") { box = e; break; } }
    if (!box || box.id === "app" || box === document.body) continue;
    const r = box.getBoundingClientRect(), up = a.top - r.top, dn = r.bottom - a.bot, fc = face(a.el);
    if (up < -0.5 || dn < -0.5) out.push({ k: "超出框 " + sel(a.el) + " ⊂ " + sel(box), g: Math.round(Math.min(up, dn) * 10) / 10, fs: a.fs, t: a.t });
    else if (!fc && Math.min(up, dn) < 4.2) out.push({ k: "貼邊 " + sel(a.el) + " ⊂ " + sel(box), g: Math.round(Math.min(up, dn) * 10) / 10, fs: a.fs, t: a.t });
  }
  // 文字和上下的框（按鈕、卡片、倒數條）、框和框
  const boxes = [];
  for (const e of (ov || roots[0]).querySelectorAll("*")) {
    if (e.closest("svg,.marquee,.logo,.brand-mini") || /^(INPUT)$/.test(e.tagName) && e.type === "range") continue;
    const s = getComputedStyle(e); if (s.display === "inline" || s.position === "absolute" || s.position === "fixed") continue;
    if (!((s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent") || s.backgroundImage !== "none" || (parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0))) continue;
    const r = e.getBoundingClientRect(); if (r.height < 5 || r.width < 14 || !vis(e)) continue;
    if (e.parentElement.closest(FACE)) continue;
    boxes.push({ el: e, top: r.top, bot: r.bottom, l: r.left, r: r.right, f: !!e.matches(FACE) });
  }
  const ox = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l);
  for (const a of lines) {
    if (face(a.el)) continue;
    let up = null, dn = null;
    for (const b of boxes) {
      if (b.el.contains(a.el) || ox(a, b) < 8) continue;
      const d = b.top - a.bot, u = a.top - b.bot;
      if (d > -3 && (!dn || d < dn.g)) dn = { g: d, b }; if (u > -3 && (!up || u < up.g)) up = { g: u, b };
    }
    if (dn && dn.g < 7.6) out.push({ k: "字→框 " + sel(a.el) + "  ↓  " + sel(dn.b.el), g: Math.round(dn.g * 10) / 10, fs: a.fs, t: a.t });
    if (up && up.g < 7.6) out.push({ k: "框→字 " + sel(up.b.el) + "  ↓  " + sel(a.el), g: Math.round(up.g * 10) / 10, fs: a.fs, t: a.t });
  }
  for (const a of boxes) {
    let dn = null;
    for (const b of boxes) { if (a === b || a.el.contains(b.el) || b.el.contains(a.el) || ox(a, b) < 8) continue; const d = b.top - a.bot; if (d > -3 && (!dn || d < dn.g)) dn = { g: d, b }; }
    if (dn && dn.g < (a.f && dn.b.f ? 3.5 : 7.6)) out.push({ k: "框→框 " + sel(a.el) + "  ↓  " + sel(dn.b.el), g: Math.round(dn.g * 10) / 10, fs: 0, t: "" });
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push({ k: "超出寬度", g: document.documentElement.scrollWidth - innerWidth, fs: 0, t: "" });
  return out;
}
