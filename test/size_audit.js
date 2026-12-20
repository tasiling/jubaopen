// 量畫面上太小的字和按鈕（test/spacing.py 用 AUDIT=size_audit.js 執行）：字小於 13px、能按的東西矮於 44px 或窄於 40px
() => {
  const out = [], W = innerWidth, H = innerHeight;
  const vis = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false; } return true; };
  const sel = (e) => { const p = []; for (let k = 0; e && k < 3 && e.id !== "app" && e.tagName !== "BODY"; k++, e = e.parentElement) p.unshift(e.tagName.toLowerCase() + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).filter(c => !/^(on|me|sel|ok|off|g-\w+|c\d|t[PLW]|f\d|n\d|rd|bk|hs|turn|dead|out|red|face|can|mine)$/.test(c)).slice(0, 2).join(".") : "")); return p.join(">"); };
  const root = document.querySelector(".overlay:not(#banner)") || document.getElementById("app") || document.body;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const seen = new Set();
  while ((n = w.nextNode())) {
    const t = n.nodeValue.trim(); if (!t) continue;
    const el = n.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > H * 3) continue;
    if (!vis(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12.99) out.push({ k: "字 " + sel(el), g: fs, t: t.slice(0, 14), fs: fs });
  }
  for (const b of root.querySelectorAll("button, [data-a], a[href], input, select")) {
    if (b.disabled && !b.textContent.trim()) continue;
    const r = b.getBoundingClientRect(); if (!r.width || !r.height || !vis(b)) continue;
    if (b.closest(".pc, .uno-card, .mj, .bingo-cell, .fi-tile, .tile, svg")) continue; // 牌和地圖格本身另外看
    const h = Math.round(r.height), wd = Math.round(r.width);
    if (h < 44 || wd < 40) out.push({ k: "鈕 " + sel(b), g: Math.min(h, wd), t: (b.textContent.trim() || b.getAttribute("aria-label") || "").slice(0, 12) + " " + wd + "×" + h, fs: parseFloat(getComputedStyle(b).fontSize) });
  }
  if (document.documentElement.scrollWidth > W + 1) out.push({ k: "橫向捲動", g: 0, t: document.documentElement.scrollWidth + ">" + W, fs: 0 });
  return out;
}
