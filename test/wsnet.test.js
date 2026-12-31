// 伺服器版的連線（src/wsnet.js）在慢速網路下的行為：用假的時鐘和假的 WebSocket 跑，不用真的等
//   bun test/wsnet.test.js
const fs = require("fs"), vm = require("vm"), path = require("path");
let fails = 0;
function check(c, label) { console.log((c ? "✔ " : "✘ ") + label); if (!c) fails++; }
function world() {
  let now = 1e6, seq = 0; const timers = [], socks = [], toasts = [], links = [];
  class WS {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; socks.push(this); }
    send(x) { this.sent.push(x); }
    close() { this.readyState = 3; }
  }
  const ctx = {
    console, Promise, JSON, Math, Object, Array, String, Number, Error, Uint8Array,
    Date: { now: () => now }, crypto: { getRandomValues: (b) => b.fill(7) },
    setTimeout: (f, ms) => { const id = ++seq; timers.push({ id, at: now + (ms || 0), f }); return id; }, clearTimeout: (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
    setInterval: () => 0, WebSocket: WS, location: { href: "https://x.test/" }, localStorage: { getItem: () => "k".repeat(48), setItem() {} },
    FB: function () {}, window: { MK_UI: { toast: (t) => toasts.push(t) } },
  };
  ctx.FB.prototype = {}; ctx.MK_UI = ctx.window.MK_UI;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../src/wsnet.js"), "utf8") + "\nthis.MKNet = MKNet;", ctx);
  const net = new ctx.MKNet({}); net.onLink = (on, t) => links.push([on, t]);
  return {
    net, socks, toasts, links, now: () => now,
    run(ms) { const end = now + ms; for (;;) { const t = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) break; timers.splice(timers.indexOf(t), 1); now = t.at; t.f(); } now = end; },
    // 連上並完成身分確認；rtt：量到的來回毫秒數
    up(rtt) { net.enter("123456", { name: "全零", av: "" }).catch(() => {}); const ws = socks[socks.length - 1]; ws.readyState = 1; ws.onopen(); ws.onmessage({ data: JSON.stringify({ t: "hi", pid: "p1", now }) }); net.lags = [rtt, rtt, rtt]; net.lag = rtt; now += 50; return ws; },
    hi(ws) { ws.readyState = 1; ws.onopen(); ws.onmessage({ data: JSON.stringify({ t: "hi", pid: "p1", now }) }); },
  };
}

// 一、網路慢（來回三秒）：例行報到的回應三秒才到，不能當成斷線
{
  const W = world(), ws = W.up(3000);
  W.net.tick(); check(ws.sent.includes("p"), "每十秒的報到有送出訊號");
  W.run(3000); ws.onmessage({ data: "q" }); W.run(7000);
  check(W.socks.length === 1 && W.net.ws === ws, "來回三秒的網路：回應晚到也不重連（以前兩秒半沒回應就重連，慢的地方會一直連不穩）");
}
// 二、連線真的斷了：等不到回應就重連，例行報到最多等九秒
{
  const W = world(), ws = W.up(120);
  W.net.tick(); W.run(5900); check(W.socks.length === 1, "例行報到：六秒內不急著重連");
  W.run(200); check(W.socks.length === 2 && W.net.ws !== ws, "例行報到：六秒沒回應就重連");
  check(W.net.slack === 2000, "因為等不到而重連過，下一次多等兩秒");
}
// 三、鎖屏回來：網路快的時候兩秒半沒回應就重連；網路慢就照來回時間的三倍等
{
  const W = world(); W.up(120);
  W.net.check(); W.run(2400); check(W.socks.length === 1, "回到畫面：兩秒半之內先等回應"); W.run(200); check(W.socks.length === 2, "回到畫面：兩秒半沒回應就重連");
  const V = world(), ws = V.up(2000);
  V.net.check(); V.run(5900); check(V.socks.length === 1, "來回兩秒的網路，回到畫面時等六秒"); ws.onmessage({ data: "q" }); V.run(3000); check(V.socks.length === 1, "期間有回應就不重連");
  check(W.net.patience(false) <= 9000 && V.net.patience(true) <= 9000, "最多等九秒（下一次報到之前一定有結果）");
}
// 四、連不上時，每次多等一點再放棄重來
{
  const W = world(); W.net.enter("123456", { name: "全零", av: "" }).catch(() => {});
  W.run(9900); check(W.socks.length === 1, "第一次連線等十秒"); W.run(200 + 700); check(W.socks.length === 2, "十秒沒完成就重來");
  W.run(14000); check(W.socks.length === 2, "第二次等十五秒");
}
// 五、斷線時按的動作：八秒內連回來就補送；超過八秒不補送，並且告訴玩家
{
  const W = world(), ws = W.up(120);
  ws.readyState = 3; ws.onclose({ code: 1006 });
  W.net.post("rooms/123456/actions", { t: "act", a: "play" }); W.run(3000);
  let ws2 = W.socks[W.socks.length - 1]; W.hi(ws2);
  check(ws2.sent.some((x) => /"a":"play"/.test(x)) && !W.toasts.length, "斷線三秒內按的動作，連回來後補送");
  ws2.readyState = 3; ws2.onclose({ code: 1006 });
  W.net.post("rooms/123456/actions", { t: "act", a: "pass" }); W.run(9000);
  // 這段時間裡每次重連都沒成功
  let ws3 = W.socks[W.socks.length - 1]; W.hi(ws3);
  check(!ws3.sent.some((x) => /"a":"pass"/.test(x)), "超過八秒的動作不補送（畫面可能已經換了）");
  check(W.toasts.length === 1 && /沒有送出/.test(W.toasts[0]), "並且提醒玩家再按一次：" + W.toasts[0]);
}
console.log(fails ? "失敗 " + fails + " 項" : "全部通過");
process.exit(fails ? 1 : 0);
