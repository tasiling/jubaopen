// node test/finale_flow.test.js — 自有結算和共用勝利過場只能擇一
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const script = read("src/flow.js");

function fixture(mode, kind, view) {
  let s = { mode, gid: "g1", status: "playing", me: "a", winnerId: "a",
    players: [{id:"a",name:"小琪"}, {id:"b",name:"阿福"}],
    party: { kind, step: "play", final: {winners:["小琪"],rank:[{name:"小琪",score:15},{name:"阿福",score:10}]} },
  };
  const nodes = {}, timers = [];
  const document = {
    title: "娛樂聚寶盆", hidden: false, styleSheets: [],
    documentElement: { classList:{toggle(){},add(){},remove(){}} }, addEventListener(){},
    createElement: () => ({className:"",innerHTML:"",querySelectorAll:()=>[]}),
    getElementById: id => nodes[id] || null, querySelector: () => null,
    head: {appendChild(){}}, body:{appendChild(e){nodes[e.id]=e;}},
  };
  const w = { MK_VIEWS: view ? {[kind]:view} : {}, MK_UI:{
    inRoom: () => true, S: () => s, GI: () => "<svg></svg>", state: () => ({vol:0}),
  }};
  vm.runInNewContext(script, {window:w,MK_VIEWS:w.MK_VIEWS,document,navigator:{},requestAnimationFrame:f=>f(),
    setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length;},clearTimeout(){},setInterval(){},Date});
  function end() { const prev=s;s={...s,status:"ended",party:{...s.party,step:"over"}};w.MK_FLOW.state(prev); }
  return {end,nodes,timers,flow:w.MK_FLOW};
}

// 全頁遊戲在結束時仍接手畫面，不播共用勝利大幕，包含手機和電腦使用同一政策。
for (const mode of ["splendor","letter","quacks","clues13","brew","cheaty","abraca","fengsheng"]) {
  const f = fixture(mode, mode, {full: () => true});
  f.end();
  assert.equal(f.flow.info().fin,false,mode);
  assert.equal(f.nodes.mkFin,undefined,mode);
  f.flow.finale(); // 除錯入口也不能重複蓋專屬結果
  assert.equal(f.nodes.mkFin,undefined,mode);
}
for (const mode of ["mystery","mytrade"]) {
  const f = fixture(mode,mode,{ownFinale:true,full:()=>false}); // 結算在共用外框內，仍是自己的結果頁
  f.end();
  assert.equal(f.nodes.mkFin,undefined,mode);
  assert.match(read("src/mystery/view.js"),new RegExp("V\\."+mode+" = \\{\\s*ownFinale: true"));
}
const aliased=fixture("mystery","mytrade",{ownFinale:true});
aliased.end();assert.equal(aliased.nodes.mkFin,undefined,"使用 party.kind 對應實際畫面，而非房間模式");
for (const {mode,view} of [{mode:"uno"},{mode:"evolution",view:{full:()=>false}}]) {
  const f=fixture(mode,mode,view);
  f.end();
  assert.equal(f.flow.info().fin,true,mode);
  assert.match(f.nodes.mkFin.innerHTML,/遊戲結束/);
  assert.match(f.nodes.mkFin.innerHTML,/小琪/);
  // 「遊戲結束」→ 頭像輪流亮燈 → 露出結算頁（這時已經可以操作）→ 彩帶撒完後清掉
  const run=ms=>{const t=f.timers.find(x=>x.ms===ms);assert.ok(t,mode+" 少了 "+ms+" 毫秒的下一步");t.f();};
  run(2300);assert.match(f.nodes.mkFin.className,/p2/);
  run(900);assert.match(f.nodes.mkFin.className,/p3 win/);assert.equal(f.flow.info().fin,false,mode);
  run(4400);assert.equal(f.nodes.mkFin.className,"");assert.equal(f.nodes.mkFin.innerHTML,"");
}
console.log("8 款全頁遊戲、2 款內嵌專屬結果頁及一般遊戲的備援過場：通過");
