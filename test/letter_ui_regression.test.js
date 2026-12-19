// node test/letter_ui_regression.test.js
// 驗證手牌渲染、圖片失敗後的備援，以及共用輪到你提示的狀態切換。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { Room } = require("../src/engine.js");
require("../src/party.js");

const events = {}, nodes = {}, timers = new Map();
let state, css, nextTimer = 0, now = 100000;
const document = {
  title: "娛樂聚寶盆", hidden: false,
  documentElement: { classList: { toggle() {} } },
  addEventListener(type, f) { (events[type] ||= []).push(f); },
  getElementById: id => nodes[id] || null,
  createElement: () => ({ className: "", offsetWidth: 0 }),
  querySelector: () => null,
  head: { appendChild(el) { css = el.textContent; } },
  body: { appendChild(el) { nodes[el.id] = el; } },
};
const window = { addEventListener() {}, MK_UI: {
  S: () => state, inRoom: () => true, esc: String, volPct: () => 70, now: () => now,
  N: id => state.players.find(p => p.id === id)?.name || "", state: () => ({ vol: 0 }), render() {},
}};
const ctx = vm.createContext({ window, document, navigator: {},
  innerWidth: 390, innerHeight: 664, Image: function () {}, Date: {now: () => now},
  setInterval() {}, requestAnimationFrame: f => f(),
  setTimeout: (f, ms) => { timers.set(++nextTimer, { f, ms }); return nextTimer; },
  clearTimeout: t => timers.delete(t),
});
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
for (const f of ["src/letter/view.js", "src/flow.js"]) vm.runInContext(read(f), ctx);
const letter = window.MK_VIEWS.letter, flow = window.MK_FLOW;
const room = new Room("8518", {mode:"letter", now: () => now, schedule: () => ({}), cancel: () => {}});
room.settings.llSet = "premium";
for (const n of ["我", "阿福", "小琪"]) room.addPlayer(n);
room.start(room.players[0].id);
state = room.view(room.ms.turn);
state.me = room.ms.turn;
state.party.hand = [4, 1];
const card = (html, n) => html.match(new RegExp('<button[^>]+id="lth-' + n + '"[\\s\\S]*?<\\/button>'))?.[0];
for (const [w,h] of [[390,664],[844,390],[1280,720]]) {
  ctx.innerWidth = w; ctx.innerHeight = h;
  const html = letter.view(state.party);
  assert.match(card(html,0), /hc-body[\s\S]*?<span class="hn">[\s\S]*?<span class="ar"><img[^>]*maid\.webp/);
  assert.match(card(html,1), /hc-body[\s\S]*?<span class="ar"><img[^>]*guard\.webp/);
}
const art = card(letter.view(state.party),0).match(/<img[^>]*src="([^"]+)"[^>]*data-lt-portrait="([^"]+)"/);
const failed = { tagName: "IMG", src: art[1], getAttribute(k) { return k === "src" ? this.src : k === "data-lt-portrait" ? art[2] : null; } };
let stopped = false;
events.error[0]({target:failed,stopImmediatePropagation(){stopped=true;}});
assert.equal(stopped,true);
assert.match(failed.src,/maid-s\.webp/);
assert.match(card(letter.view(state.party),0), /maid-s\.webp/);
assert.match(card(letter.view(state.party),1), /guard\.webp/);
const names = ["guard","priest","baron","maid","prince","king","countess","princess","jester","guard2","cardinal","baroness","sycophant","count","constable","dowager","bishop","assassin"];
for (const n of names) for (const s of ["","-s"]) assert.ok(fs.statSync(path.join(root,"src/letter/img",n+s+".webp")).size>0, n+s);
const styles = read("src/letter/letter.css");
assert.match(styles,/\.lt-hc \.hc-body\s*\{[^}]*display: flex[^}]*height: 100%/);
assert.match(styles,/\.lt-hc \.ar img\s*\{[^}]*height: 100%[^}]*object-fit: contain/);
assert.doesNotMatch(styles,/\.lt-hc \.ar\s*\{[^}]*mask-image/);
state.status = "playing"; state.mode = "letter"; state.party.step = "play"; state.party.turn = state.me;
flow.rendered();
assert.equal(nodes.mkTurn.className,"on");
assert.match(css,/#mkTurn\{[^}]*var\(--mk-turn-offset,0px\)[^}]*visibility:hidden;opacity:0/);
assert.match(css,/#mkTurn\.on\{visibility:visible;opacity:1/);
assert.match(read("src/endgame.css"),/body\.eg-active #mkTurn\s*\{\s*--mk-turn-offset: 38px;/);
const hide = timers.get(nodes.mkTurn._t); assert.equal(hide.ms,1900);
hide.f(); assert.equal(nodes.mkTurn.className,"");
state.party.turn = "other"; flow.rendered();
state.party.turn = state.me; now+=3000; flow.rendered(); assert.equal(nodes.mkTurn.className,"on");
state.mode = "mystery"; state.party = {}; flow.rendered(); assert.equal(nodes.mkTurn.className,"");
console.log("手牌顯示 3 種尺寸、18 張角色的原圖與備援、輪到你提示與離開回合：通過");
