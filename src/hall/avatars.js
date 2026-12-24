// 玩家頭像：97 個（十二款遊戲），圖片都是 240×240。多數來自遊戲裡代表玩家的頭像，由 tools/hall_av.py 裁成同一種大小；
// 13道線索（cl-）、眾說紛雲（my-）這兩組由 tools/hall_faces.py 產生，直接從人物圖裁切，遊戲裡沒有另外的原圖。
// 頭像存在房主的房間狀態裡（player.av），主介面和每一款遊戲都用 MK_AV 查同一份，所以進了遊戲還是同一個人。
(function () {
  "use strict";
  function seq(p, n) { var r = []; for (var i = 0; i < n; i++) r.push(p + "-" + i); return r; }
  var GROUPS = [
    ["abraca", "出包魔法師", seq("ab", 7)],
    ["cheaty", "詐賭巫師", seq("cm", 8)],
    ["masq", "化妝舞會", seq("mq", 8)],
    ["modernart", "現代藝術", seq("ma", 8)],
    ["quacks", "古堡庸醫", ["qk-badger", "qk-cat", "qk-fox", "qk-hare", "qk-hedgehog", "qk-owl"]],
    ["splendor", "璀璨寶石", seq("sp", 8).concat(seq("sm", 4))],
    ["azul", "花磚物語", seq("az", 8)],
    ["evolution", "演化論", seq("ev", 8)],
    ["island", "禁制之島", seq("is", 8)],
    ["brew", "魔女的佳釀", seq("br", 8)],
    ["clues13", "13道線索", seq("cl", 8)],
    ["mystery", "眾說紛雲", seq("my", 8)],
  ];
  var ALL = GROUPS.reduce(function (a, g) { return a.concat(g[2]); }, []), KEY = "mk_av";
  function ok(a) { return ALL.indexOf(a) >= 0; }
  function url(a) { return "hall/av/" + a + ".webp?v=@@HALL_V@@"; }
  function label(a) { var g = GROUPS.filter(function (x) { return x[2].indexOf(a) >= 0; })[0]; return g ? g[1] + "的頭像 " + (g[2].indexOf(a) + 1) : "頭像"; }
  function rnd(list) { return list[Math.floor(Math.random() * list.length)]; }
  // 沒被選走的隨機挑一個；全部被選走不會發生（最多八個人）
  function free(taken, pool) { var l = (pool || ALL).filter(function (a) { return taken.indexOf(a) < 0; }); return rnd(l.length ? l : ALL); }
  // 想要的還在就給他；被選走了，先從同一款遊戲的頭像裡換一個
  function pick(want, taken) {
    if (ok(want) && taken.indexOf(want) < 0) return want;
    var g = GROUPS.filter(function (x) { return x[2].indexOf(want) >= 0; })[0];
    return free(taken, g && g[2].some(function (a) { return taken.indexOf(a) < 0; }) ? g[2] : null);
  }
  var memo = "";
  function mine(a) {
    if (a) { memo = a; try { localStorage.setItem(KEY, a); } catch (e) {} return a; }
    if (!memo) try { memo = localStorage.getItem(KEY) || ""; } catch (e) {}
    return ok(memo) ? memo : mine(rnd(ALL));
  }
  function S() { return window.MK_UI && window.MK_UI.S(); }
  // 房間裡某個人的頭像代號：真人是自己選的；電腦玩家（bot1、bot2…）是機器人
  function of(id) {
    var s = S(), b = /^bot(\d+)$/.exec(id || ""), p;
    if (b) return "bot-" + (Number(b[1]) + 7) % 8;
    p = s && (s.players || []).filter(function (x) { return x.id === id; })[0];
    return p && ok(p.av) ? p.av : "";
  }
  window.MK_AV = {
    groups: GROUPS, all: ALL, ok: ok, url: url, label: label, pick: pick, free: free, mine: mine, of: of,
    // 給有自己頭像的遊戲用：真人是自己選的頭像（剛好是這款遊戲的，就用遊戲裡的原圖），電腦玩家照原本的分配，只是避開已經有人用的。
    // ids：這一局的人；list：遊戲自己的頭像；start：電腦玩家從第幾張開始找；prefix：頭像代號對到第幾張，例如 { sp: 0, sm: 8 }
    // 回傳 { 玩家: 遊戲自己的頭像，或 "@代號"（別款遊戲的頭像） }
    cast: function (ids, list, start, prefix) {
      var used = {}, out = {};
      ids.forEach(function (id) {
        var a = /^bot\d+$/.test(id) ? "" : of(id), m = /^([a-z]{2})-(.+)$/.exec(a), k = m && prefix[m[1]] !== undefined ? (Array.isArray(prefix[m[1]]) ? prefix[m[1]].indexOf(m[2]) : prefix[m[1]] + Number(m[2])) : -1;
        if (k >= 0 && list[k] !== undefined) { used[k] = 1; out[id] = list[k]; } else if (a) out[id] = "@" + a;
      });
      ids.forEach(function (id, n) {
        if (out[id]) return;
        for (var i = start(id, n) % list.length, c = 0; used[i] && c < list.length; c++) i = (i + 1) % list.length;
        used[i] = 1; out[id] = list[i];
      });
      return out;
    },
    pic: function (f, own) { return f && f.charAt(0) === "@" ? url(f.slice(1)) : own(f); }, // cast 的結果換成圖片網址
    src: function (id) { var a = of(id); return a ? url(a) : ""; },
    img: function (id, cls) { var a = of(id); return a ? '<img class="mk-av ' + (cls || "") + '" src="' + url(a) + '" alt="" draggable="false">' : ""; },
  };
})();
