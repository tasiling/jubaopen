// One presentation queue per room/game. No client acknowledgement gates the host.
var MK_END_UI = (function () {
  let key, seen = 0, timer, busy = false, latest, finish, current;
  const TABLE = /^(mj|big2|sevens|fishing|chinese|holdem|blackjack|tenhalf|dice|liarbar)/;
  const byId = id => document.getElementById(id);
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    el.textContent = text || "";
    el.className = cls || "";
    return el;
  }
  function clear() {
    clearTimeout(timer);
    busy = false;
    finish = current = key = latest = null;
    seen = 0;
    byId("egBanner")?.remove();
    byId("egBar")?.remove();
    document.body.classList.remove("eg-active");
    byId("app").inert = false;
  }
  function bar(state) {
    const e = state?.endGameState;
    const warn = e?.phase === "THREAT_WARNING";
    const last = e?.phase === "FINAL_ROUND";
    // 麻將和撲克牌不放這條：標題列已經寫第幾局，牌桌要用整個畫面，「聽牌中」也會和真的聽牌搞混
    if (TABLE.test(state?.mode || "") || (!warn && !last)) {
      byId("egBar")?.remove();
      document.body.classList.remove("eg-active");
      return;
    }
    const strip = node("aside");
    strip.id = "egBar";
    strip.setAttribute("role", "status");
    strip.append(node("strong", warn ? "聽牌中：" + e.message : e.title));
    const ids = warn ? e.threats : e.track ? [...e.pending, ...e.completedFinalTurnPlayerIds] : [];
    for (const id of ids) {
      const detail = warn ? e.scores[id] + e.unit : e.pending.includes(id) ? "待行動" : "已完賽";
      const label = node("span", e.names[id] + " " + detail, warn ? "eg-glow" : e.pending.includes(id) ? "eg-next" : "");
      label.title = label.textContent;
      strip.append(label);
    }
    const old = byId("egBar");
    if (old?.innerHTML === strip.innerHTML) return;
    if (old) old.replaceWith(strip);
    else document.body.insertBefore(strip, byId("app"));
    document.body.classList.add("eg-active");
  }
  function release() {
    busy = false;
    byId("egBanner")?.remove();
    if (finish) {
      const apply = finish;
      finish = null;
      byId("app").inert = false;
      apply(latest);
    } else bar(latest);
  }
  function show() {
    const e = latest.endGameState;
    if (latest.status === "ended" && window.MK_VIEWS?.[latest.party?.kind]?.ownBanner?.(latest)) return release(); // 遊戲自己播過收尾了
    if (e.phase === "FINISHED" && !e.pending.length && !current.track) {
      // Sudden death: no fictitious extra turn.
      const id = e.triggeredByPlayerId;
      announce("本局結束", id && e.unit ? e.names[id] + " · " + e.scores[id] + e.unit : "即將公布結果");
    } else {
      announce(current.title, e.pending.length && e.track ?
        "待行動 · " + e.pending.map(id => e.names[id]).join("、") :
        e.phase === "FINISHED" ? "全員已完賽" : TABLE.test(latest.mode || "") ? "打完就公布結果" : "請完成本輪剩餘行動");
    }
  }
  function announce(title, text) {
    const banner = node("div");
    banner.id = "egBanner";
    banner.setAttribute("role", "status");
    banner.append(node("b", title), node("span", text));
    document.body.append(banner);
    timer = setTimeout(release, 1750);
  }
  // Wait for actual finite effects (including queued awards), with a bounded fallback.
  function afterEffects(next, minimum) {
    const start = performance.now();
    function check() {
      const elapsed = performance.now() - start;
      const active = document.querySelector(".sx-ann") || byId("banner")?.getClientRects().length ||
        (document.getAnimations?.() || []).some(a => {
          const t = a.effect?.getComputedTiming();
          return a.playState === "running" && t && Number.isFinite(t.endTime) &&
            t.endTime <= 4500 && !a.effect.target?.closest?.("#egBar,#mkTurn,#mkGlow");
        });
      if (elapsed < 4800 && (elapsed < minimum || active)) timer = setTimeout(check, 60);
      else next();
    }
    timer = setTimeout(check, 80);
  }
  function receive(prev, v, apply) {
    const e = v.endGameState;
    if (!e || !["playing", "ended"].includes(v.status)) { clear(); return apply(v); }
    const k = v.code + "/" + v.gid;
    const version = e.bannerEvent?.bannerVersion || 0;
    if (key !== k) {
      clear();
      key = k;
      // First snapshot after joining or reloading is a baseline, not an event.
      if (!prev || prev.gid !== v.gid || prev.code !== v.code) seen = version;
    }
    if ((latest && e.revision < latest.endGameState.revision) || version < seen || (latest?.status === "ended" && v.status !== "ended")) return;
    if (!busy) clearTimeout(timer);
    latest = v;
    const terminal = v.status === "ended" && prev?.status === "playing" && prev.gid === v.gid;
    const fresh = version > seen;
    seen = version;
    if (terminal) {
      if (finish) return;
      finish = apply;
      // A final move may have been combined with the result in a single network write.
      const stage = window.MK_VIEWS?.[v.party?.kind || v.mode]?.settlement;
      if (stage) apply(stage(v, prev));
      byId("app").inert = true;
    } else apply(v);
    if (busy) {
      // A fast bot may finish before the first banner has closed.
      if (terminal) {
        clearTimeout(timer);
        if (byId("egBanner")) {
          byId("egBanner").remove();
          afterEffects(release, 550);
        } else afterEffects(show, 550);
      }
      return;
    }
    if (fresh || terminal) {
      busy = true;
      current = e;
      bar(null);
      afterEffects(fresh ? show : release, terminal ? 550 : 240);
    } else if (e.phase === "THREAT_WARNING" && prev?.endGameState?.message !== e.message) {
      bar(null);
      afterEffects(() => bar(latest), 120);
    } else bar(v);
  }
  return { receive, clear };
})();
