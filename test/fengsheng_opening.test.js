// 確認正式房主的開場政策與風聲本身的準備區串接，沒有第二次準備。
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const { Room } = require("../src/engine.js");
require("../src/fengsheng.js");
const host = { window: { MK_CONFIG: { firebaseUrl: "https://test.example" } } };
vm.createContext(host);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../src/host.js"), "utf8"), host);
assert.equal(host.mkIntroMs("fengsheng"), 0);
assert.equal(host.mkIntroMs("letter"), 8000);
assert.equal(host.mkIntroMs("guess"), 15000);
host.window.MK_CONFIG = { firebaseUrl: "http://localhost", intro: true };
assert.equal(host.mkIntroMs("fengsheng"), 0);
assert.equal(host.mkIntroMs("letter"), 8000);

function makeRoom(n, bots = 0) {
  const room = new Room("1234", { mode: "fengsheng", introMs: host.mkIntroMs, now: () => 100000, schedule: () => ({}), cancel: () => {} });
  room.settings.bots = bots;
  for (let i = 0; i < n; i++) room.addPlayer("玩家" + i, "p" + i);
  return room;
}
function startAndCheck(room) {
  const id = room.hostId;
  const previousBanner = room.banner;
  room.start(id, []);
  const state = room.view(id);
  assert.equal(state.status, "playing");
  assert.equal(state.party.step, "pick");
  assert.ok(Array.isArray(state.party.ready));
  assert.equal(room.timerKind, "p_ready");
  assert.equal(room.timerEndsAt, 160000);
  assert.equal(room.banner, previousBanner, "不額外跳共用標題遮罩");
  return state;
}
const multi = makeRoom(3);
startAndCheck(multi);
multi.act("p0", "ready", {});
multi.act("p1", "ready", {});
assert.equal(multi.ms.go, false);
multi.act("p2", "ready", {});
assert.equal(multi.ms.go, true);
assert.equal(multi.timerKind, "p_pick");
assert.equal(multi.view("p0").party.ready, null);
assert.equal(multi.view("p0").party.me.opts.length, 2);
for (const id of multi.ms.order) multi.act(id, "pickChar", { c: multi.ms.opts[id][0] });
assert.equal(multi.ms.step, "play");

const solo = makeRoom(1, 2);
const state = startAndCheck(solo);
assert.equal(state.party.ready.length, 2, "電腦預設已準備");
solo.act("p0", "ready", {});
assert.equal(solo.ms.go, true);
assert.equal(solo.timerKind, "p_pick");
const timeout = makeRoom(3);
startAndCheck(timeout);
Room.modes.fengsheng.timer(timeout, "p_ready");
assert.equal(timeout.ms.go, true, "時間到仍可自動進入選角色");
console.log("風聲單一開場、多人/單人、準備與倒數流程 OK");
