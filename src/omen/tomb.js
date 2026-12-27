// 異變探險的主題包：古墓（中式古墓、懸疑風格）
// 這裡只放資料：場所、角色、卡片、故事線、零件在這個主題裡的名稱。規則在 src/omen.js 和 src/omen/parts.js。
// 劇情文字（事件內文、角色介紹、私人目標、劇本的說明和結局）在 tomb.text.js，用代號對應。
// 不用屍體、蟲、老鼠這類畫面嚇人；重點放在機關、謎題和隊友之間的猜疑。
//
// 板塊：n 名稱、z 可以出現在哪幾層、d 門的方向（還沒旋轉時）、sym 第一次翻開時抽什麼（e 事件、i 工具、o 陪葬品）、
//       th 翻開時哪一條故事線 +1、enter 進入時的效果、end 回合結束停在這裡的效果、once 第一個在這裡結束回合的人得到的效果、
//       out 離開要多花的移動力、link 和哪一塊板塊直接相連、tag 劇本挑板塊用的標籤
// 效果：{ gain/lose: 屬性, n } { dmg: "phys"|"ment", n } { draw: "event"|"item"|"omen" } { check: { stat, vs: [[門檻, 效果…], …] } }
//       { choice: [{ t: 文字代號, do: [效果…] }] } { stop: 1 } { move: 板塊代號 } { mod: { stat, dice, uses } } { thread: 故事線, n } { loseItem: 1 }
(function (OM) {
  "use strict";
  var ck = function (stat, a, b, c) { var vs = []; a.forEach(function (x) { vs.push(x); }); return { check: { stat: stat, vs: vs } }; };
  var P1 = [{ dmg: "phys", n: 1 }], M1 = [{ dmg: "ment", n: 1 }], NO = [];

  OM.pack("tomb", {
    name: "古墓", tagline: "盜洞已經打通。進去之前，沒有人知道這座墓為什麼從來沒被動過。",
    seats: [3, 6], statMax: 8, limit: 25,
    stats: { m: "力量", s: "速度", k: "學識", w: "膽識" },
    sides: { H: "探險隊", T: "背叛者", E: "古墓", S: "各懷目的的人" },
    cards: { e: "事件", i: "工具", o: "陪葬品" },
    zones: { up: "祭殿層", mid: "墓道層", down: "地宮層" },
    trigger: { tn: 5, max: 9 }, // 每拿到一件陪葬品就擲「陪葬品總數」顆骰子，5 以上發生轉折；第 9 件必定發生
    threads: { curse: "墓主的詛咒", guard: "守陵的機關", greed: "同行的貪念", secret: "被掩蓋的真相", collapse: "封死的墓" },

    // 產生劇本時用：每條故事線主要考哪兩項屬性、零件優先放在哪一類板塊、環境傷害是哪一種
    gen: {
      stat: { curse: ["w", "k"], guard: ["s", "m"], greed: ["m", "s"], secret: ["k", "w"], collapse: ["m", "s"] },
      where: { curse: { tag: "altar" }, guard: { tag: "guard" }, greed: { z: "down" }, secret: { tag: "text" }, collapse: { far: true } },
      harm: { curse: "ment", guard: "phys", greed: "phys", secret: "ment", collapse: "phys" },
      // 每條故事線用哪十個劇本原型（原型在 tools/omen_gen.js 的 ARCH）
      plan: {
      curse: ["rite", "ritemon", "fetch", "slay", "mole", "plague", "duel", "lastlight", "ffarelic", "flee"],
      guard: ["rite", "ritemon", "slay", "flee", "purge", "plague", "cipher", "smash", "moleseal", "fetch"],
      greed: ["fetch", "mole", "mole2", "plague", "race", "race3", "relic", "haul", "thief", "ffarelic"],
      secret: ["rite", "mole2", "race", "relic", "hold", "cipher", "ciphercoop", "thief", "duel", "moleseal"],
      collapse: ["rite", "fetch", "flee", "purge", "mole", "plague", "hold", "cipher", "ciphercoop", "smash"],
    },
      // 個別劇本指定零件名稱（自動挑的名稱和劇情對不上時）
      skinFix: {
      "tomb-14": { h0: "task.open" }, "tomb-18": { h1: "task.smash" }, "tomb-12": { h1: "task.shut" }, "tomb-24": { h1: "task.count" },
      "tomb-10": { e1: "time.wake" }, "tomb-17": { t1: "time.torch" }, "tomb-20": { t1: "time.cave" }, "tomb-43": { e1: "time.flood" },
      "tomb-03": { t1: "time.torch" }, "tomb-14": { e1: "time.cave" }, "tomb-21": { t1: "time.dawn" }, "tomb-29": { h2: "time.dawn" }, "tomb-34": { t0: "time.torch" }, "tomb-36": { t1: "time.dawn" }, "tomb-37": { e1: "time.torch" }, "tomb-38": { h2: "time.dawn" }, "tomb-06": { h1: "time.fade" }, "tomb-16": { h1: "time.reopen" }, "tomb-42": { h0: "tok.plank", t1: "time.flood" }, "tomb-43": { h0: "tok.powder" },
      "tomb-46": { t3: "mon.shade", h1: "time.ebb" }, "tomb-48": { t1: "mon.hired" }, "tomb-44": { e0: "mon.flood", e1: "time.air" }, "tomb-49": { e2: "mon.flood", e1: "time.air" }, "tomb-50": { t0: "mon.boulder" },
      "tomb-35": { t0: "mon.keeper" }, "tomb-28": { e0: "mon.keeper", e1: "time.dawn" }, "tomb-15": { e0: "mon.bronze", e1: "time.torch" }, "tomb-13": { t0: "mon.clay" }, "tomb-04": { t0: "mon.beast" }, "tomb-02": { t0: "mon.clay" }, "tomb-08": { e0: "mon.shade" },
    },
    },

    spawn: "entry",
    start: [
      { k: "entry", z: "mid", x: 0, y: 0 }, { k: "ante", z: "mid", x: 0, y: -1 }, { k: "fork", z: "mid", x: 0, y: -2 },
      { k: "upland", z: "up", x: 0, y: 0 }, { k: "downland", z: "down", x: 0, y: 0 },
    ],
    links: [["fork", "upland"], ["fork", "downland"]],

    tiles: {
      entry: { n: "盜洞入口", z: ["mid"], d: "N" },
      ante: { n: "前室", z: ["mid"], d: "NESW" },
      fork: { n: "甬道岔口", z: ["mid"], d: "NESW" },
      upland: { n: "祭殿石階", z: ["up"], d: "NESW" },
      downland: { n: "地宮階底", z: ["down"], d: "NESW" },
      // 墓道層
      mural: { n: "壁畫長廊", z: ["mid"], d: "NS", sym: "e", th: "secret" },
      eear: { n: "東耳室", z: ["mid"], d: "S", sym: "i" },
      wear: { n: "西耳室", z: ["mid"], d: "S", sym: "i" },
      pit: { n: "陪葬坑", z: ["mid"], d: "NES", sym: "o", th: "greed" },
      army: { n: "兵俑坑", z: ["mid"], d: "NESW", sym: "o", th: "guard", tag: ["guard"] },
      cart: { n: "車馬坑", z: ["mid"], d: "NEW", sym: "e" },
      trap: { n: "機關廊", z: ["mid"], d: "NS", sym: "e", th: "guard", tag: ["guard"], enter: [ck("s", [[3, NO], [0, P1]])] },
      gate: { n: "石門", z: ["mid"], d: "NS", enter: [ck("m", [[3, NO], [0, [{ stop: 1 }]]])] },
      sand: { n: "積沙墓道", z: ["mid"], d: "NES", sym: "e", th: "collapse", out: 1 },
      lamp: { n: "燈室", z: ["mid"], d: "NSW", sym: "i", once: [{ gain: "w" }] },
      drain: { n: "排水暗渠", z: ["mid", "down"], d: "EW", sym: "e", th: "collapse" },
      stele: { n: "碑廊", z: ["mid"], d: "NEW", sym: "o", th: "secret", tag: ["text"] },
      store: { n: "庫房", z: ["mid"], d: "NE", sym: "i" },
      well: { n: "天井", z: ["mid", "up"], d: "NESW", sym: "e" },
      sink: { n: "塌陷坑", z: ["mid"], d: "NS", th: "collapse", enter: [ck("s", [[3, NO], [0, [{ dmg: "phys", n: 1 }, { move: "downland" }, { stop: 1 }]]])] },
      // 祭殿層
      hall: { n: "享殿", z: ["up"], d: "NESW", sym: "o", th: "curse", tag: ["altar"] },
      path: { n: "神道", z: ["up"], d: "NS", sym: "e" },
      tower: { n: "闕樓", z: ["up"], d: "N", sym: "i", once: [{ gain: "k" }] },
      altar: { n: "祭臺", z: ["up"], d: "NEW", sym: "o", th: "curse", tag: ["altar"] },
      pav: { n: "碑亭", z: ["up"], d: "NS", sym: "e", th: "secret", tag: ["text"] },
      grove: { n: "柏林", z: ["up"], d: "NESW", sym: "e" },
      gap: { n: "陵垣缺口", z: ["up"], d: "NE", sym: "i" },
      wing: { n: "配殿", z: ["up"], d: "NSW", sym: "i" },
      // 地宮層
      main: { n: "主墓室", z: ["down"], d: "NESW", sym: "o", th: "curse", tag: ["chamber"] },
      coffin: { n: "棺槨室", z: ["down"], d: "N", sym: "o", th: "curse", tag: ["chamber"] },
      mercury: { n: "水銀池", z: ["down"], d: "NES", sym: "e", th: "collapse", end: [ck("w", [[3, NO], [0, M1]])] },
      slips: { n: "簡牘室", z: ["down"], d: "NW", sym: "i", once: [{ gain: "k" }], tag: ["text"] },
      dome: { n: "星圖穹頂", z: ["down"], d: "NESW", sym: "e", th: "secret" },
      mirror: { n: "銅鏡廳", z: ["down"], d: "EW", sym: "e", th: "curse" },
      vessel: { n: "祭器室", z: ["down"], d: "NSE", sym: "o", th: "guard" },
      jade: { n: "玉衣室", z: ["down"], d: "N", sym: "o", th: "greed" },
      river: { n: "暗河", z: ["down"], d: "EW", sym: "e", th: "collapse", enter: [ck("m", [[3, NO], [0, P1]])] },
      timber: { n: "黃腸題湊", z: ["down"], d: "NESW", sym: "i" },
      block: { n: "封門石", z: ["down"], d: "NS", th: "guard", tag: ["guard"], enter: [ck("m", [[4, NO], [0, [{ stop: 1 }]]])] },
      tunnel: { n: "密道", z: ["down"], d: "NS", sym: "i", link: "ante" },
      rear: { n: "后室", z: ["down"], d: "NW", sym: "i", th: "greed" },
      vault: { n: "藏寶庫", z: ["down"], d: "NE", sym: "o", th: "greed" },
    },

    // 角色：四項屬性加起來 15～16；sec 是私人目標（開局隨機拿到一個，只有自己看得到），cond 是結束時的達成條件
    //   cond：alive 活著、won 自己這一方獲勝、omens 至少持有幾件陪葬品、noOmen 一件陪葬品都沒拿、seen 去過這些板塊、stat [屬性, 至少多少]、items 至少幾件工具
    chars: {
      shen: { n: "沈硯", job: "考古系講師", st: { m: 2, s: 3, k: 6, w: 4 }, sec: [{ id: "shen1", cond: { alive: true, seen: ["main", "stele"] } }, { id: "shen2", cond: { alive: true, seen: ["slips", "mural"] } }] },
      man: { n: "阿蠻", job: "力工", st: { m: 6, s: 3, k: 2, w: 4 }, sec: [{ id: "man1", cond: { alive: true, omens: 2 } }, { id: "man2", cond: { alive: true, won: true } }] },
      lu: { n: "白鷺", job: "攀岩好手", st: { m: 3, s: 6, k: 3, w: 3 }, sec: [{ id: "lu1", cond: { alive: true, noOmen: true } }, { id: "lu2", cond: { stat: ["s", 7] } }] },
      qian: { n: "錢四", job: "古董掮客", st: { m: 3, s: 4, k: 4, w: 4 }, sec: [{ id: "qian1", cond: { alive: true, omens: 1 } }, { id: "qian2", cond: { alive: true, noOmen: true } }] },
      nie: { n: "聶小滿", job: "機關匠的徒弟", st: { m: 2, s: 5, k: 5, w: 3 }, sec: [{ id: "nie1", cond: { seen: ["trap", "block", "army"] } }, { id: "nie2", cond: { alive: true, won: true } }] },
      tang: { n: "唐鶴", job: "退役工兵", st: { m: 5, s: 4, k: 3, w: 4 }, sec: [{ id: "tang1", cond: { alive: true, items: 3 } }, { id: "tang2", cond: { alive: true, won: true } }] },
      lin: { n: "林見秋", job: "古文字研究生", st: { m: 2, s: 4, k: 5, w: 5 }, sec: [{ id: "lin1", cond: { alive: true, seen: ["stele", "pav"] } }, { id: "lin2", cond: { alive: true, omens: 1, seen: ["vault"] } }] },
      han: { n: "韓十一", job: "山裡的嚮導", st: { m: 4, s: 5, k: 2, w: 5 }, sec: [{ id: "han1", cond: { alive: true, noOmen: true } }, { id: "han2", cond: { won: true } }] },
    },

    // 工具：pas 是帶著就有的加成（check 某項檢定多擲幾顆、atk 攻擊多擲、arm 戰鬥受傷減少、spd 移動力）；
    //       use 是主動使用的效果，once 用完就棄置；auto、when 是電腦玩家什麼時候會用
    items: {
      spade: { n: "探鏟", pas: { check: { m: 1 } } },
      crowbar: { n: "撬棍", pas: { atk: 1 } },
      rope: { n: "繩索", pas: { check: { s: 1 } } },
      compass: { n: "羅盤", pas: { spd: 1 } },
      rubbing: { n: "拓印工具", pas: { check: { k: 1 } } },
      mask: { n: "濾毒面巾", pas: { check: { w: 1 } } },
      vest: { n: "護甲背心", pas: { arm: 1 } },
      dagger: { n: "短刀", pas: { atk: 1 } },
      torch: { n: "強光手電", use: [{ mod: { stat: "any", dice: 1, uses: 1 } }], auto: true },
      incense: { n: "安神香", use: [{ gain: "w" }], once: true, auto: true, when: ["w", 3] },
      salve: { n: "傷藥", use: [{ gain: "m" }], once: true, auto: true, when: ["m", 3] },
      splint: { n: "護踝", use: [{ gain: "s" }], once: true, auto: true, when: ["s", 3] },
      notes: { n: "考察筆記", use: [{ gain: "k" }], once: true, auto: true, when: ["k", 3] },
      liquor: { n: "烈酒", use: [{ gain: "m" }, { gain: "w" }, { lose: "k" }], once: true, auto: true, when: ["m", 2] },
    },
    // 陪葬品：拿到就累積異象（決定什麼時候轉折），th 是它推進的故事線
    omens: {
      beast: { n: "鎮墓獸首", th: ["guard"], pas: { check: { m: 1 } } },
      tally: { n: "虎符", th: ["guard"], pas: { atk: 1 } },
      cicada: { n: "玉蟬", th: ["curse"], pas: { check: { w: 1 } } },
      glass: { n: "透光銅鏡", th: ["curse"], pas: { check: { k: 1 } } },
      bell: { n: "青銅鈴", th: ["curse"], pas: { arm: 1 } },
      slip: { n: "殘簡", th: ["secret"], pas: { check: { k: 1 } } },
      signet: { n: "墓主私印", th: ["secret"], pas: { check: { w: 1 } } },
      shell: { n: "卜甲", th: ["secret"], pas: { check: { s: 1 } } },
      everlamp: { n: "長明燈", th: ["collapse"], pas: { spd: 1 } },
      waterox: { n: "鎮水石牛", th: ["collapse"], pas: { check: { m: 1 } } },
      disk: { n: "玉璧", th: ["greed"], pas: { check: { w: 1 } } },
      goldknife: { n: "金錯刀", th: ["greed"], pas: { atk: 1 } },
    },
    events: {
      whisper: { n: "耳邊的低語", th: "curse", fx: [ck("w", [[4, [{ gain: "w" }]], [2, NO], [0, M1]])] },
      shadow: { n: "壁上的人影", th: "curse", fx: [ck("k", [[4, [{ gain: "k" }]], [0, M1]])] },
      cold: { n: "忽然變冷", th: "curse", fx: [ck("w", [[3, NO], [0, [{ lose: "s" }]]])] },
      dream: { n: "站著做了一場夢", th: "curse", fx: [{ choice: [{ t: "ev.dream.a", do: [ck("w", [[4, [{ gain: "k" }]], [0, [{ dmg: "ment", n: 2 }]]])] }, { t: "ev.dream.b", do: P1 }] }] },
      chime: { n: "沒有人敲的編鐘", th: "curse", fx: [ck("k", [[4, [{ gain: "w" }]], [0, NO]])] },
      arrows: { n: "暗弩", th: "guard", fx: [ck("s", [[4, NO], [2, P1], [0, [{ dmg: "phys", n: 2 }]]])] },
      floor: { n: "翻板", th: "guard", fx: [ck("s", [[3, NO], [0, P1]])] },
      statue: { n: "會轉的石俑", th: "guard", fx: [ck("m", [[4, [{ gain: "m" }]], [0, P1]])] },
      lock: { n: "連環鎖", th: "guard", fx: [ck("k", [[4, [{ draw: "item" }]], [0, NO]])] },
      eyes: { n: "銅人的眼睛", th: "guard", fx: [ck("w", [[3, [{ mod: { stat: "any", dice: 1, uses: 1 } }]], [0, M1]])] },
      gold: { n: "散落的金葉子", th: "greed", fx: [{ choice: [{ t: "ev.gold.a", do: [{ draw: "item" }, { thread: "greed", n: 1 }] }, { t: "ev.gold.b", do: [{ gain: "w" }] }] }] },
      note: { n: "塞進手裡的字條", th: "greed", fx: [{ choice: [{ t: "ev.note.a", do: [{ thread: "greed", n: 2 }, { mod: { stat: "any", dice: 1, uses: 2 } }] }, { t: "ev.note.b", do: [{ gain: "w" }] }] }] },
      missing: { n: "少了一件工具", th: "greed", fx: [{ loseItem: 1 }, ck("k", [[4, [{ draw: "item" }]], [0, NO]])] },
      stash: { n: "前人藏的包袱", th: "greed", fx: [{ draw: "item" }, ck("w", [[3, NO], [0, M1]])] },
      epitaph: { n: "墓誌殘文", th: "secret", fx: [ck("k", [[5, [{ gain: "k" }, { thread: "secret", n: 1 }]], [3, [{ thread: "secret", n: 1 }]], [0, NO]])] },
      camp: { n: "上一支隊伍的營地", th: "secret", fx: [{ draw: "item" }, { thread: "secret", n: 1 }] },
      route: { n: "刻在牆上的路線", th: "secret", fx: [ck("k", [[3, [{ gain: "s" }]], [0, NO]])] },
      erased: { n: "被鑿掉的名字", th: "secret", fx: [ck("k", [[4, [{ gain: "w" }]], [0, M1]])] },
      diary: { n: "泡爛的日記", th: "secret", fx: [{ choice: [{ t: "ev.diary.a", do: [ck("w", [[3, [{ gain: "k" }]], [0, M1]])] }, { t: "ev.diary.b", do: NO }] }] },
      dust: { n: "落塵", th: "collapse", fx: [ck("s", [[3, NO], [0, P1]])] },
      crack: { n: "頭頂的裂縫", th: "collapse", fx: [ck("m", [[4, [{ gain: "m" }]], [0, P1]])] },
      seep: { n: "腳下滲水", th: "collapse", fx: [ck("s", [[4, [{ gain: "s" }]], [2, NO], [0, [{ lose: "s" }]]])] },
      thin: { n: "空氣變稀", th: "collapse", fx: [ck("w", [[4, NO], [0, M1]])] },
      blocked: { n: "回頭路被堵", th: "collapse", fx: [ck("m", [[3, NO], [0, [{ dmg: "phys", n: 1 }]]])] },
      rest: { n: "難得的喘息", fx: [{ choice: [{ t: "ev.rest.a", do: [{ gain: "m" }] }, { t: "ev.rest.b", do: [{ gain: "w" }] }] }] },
      echo: { n: "回音", fx: [ck("k", [[3, [{ draw: "item" }]], [0, NO]])] },
    },

    // 規則零件在這個主題裡的名稱。劇本用代號指定；th 是它適合哪些故事線（產生器挑名稱時用）
    skins: {
      "tok.jade": { n: "玉璧碎片", th: ["curse", "secret"] }, "tok.key": { n: "銅鑰", th: ["guard", "collapse"] }, "tok.oil": { n: "燈油", th: ["collapse", "curse"] },
      "tok.charm": { n: "鎮墓符", th: ["curse", "guard"] }, "tok.rubbing": { n: "拓片", th: ["secret"] }, "tok.pearl": { n: "夜明珠", th: ["greed"] },
      "tok.powder": { n: "火藥包", th: ["collapse", "guard"] }, "tok.ingot": { n: "金餅", th: ["greed"] }, "tok.plank": { n: "支撐木", th: ["collapse"] },
      "relic.seal": { n: "墓主金印", th: ["greed", "secret", "curse"] }, "relic.casket": { n: "漆木匣", th: ["greed", "secret"] }, "relic.sword": { n: "鎮墓劍", th: ["curse", "guard"] },
      "task.rite": { n: "鎮魂儀式", th: ["curse"] }, "task.dig": { n: "挖掘通道", th: ["collapse"] }, "task.shut": { n: "封閉墓門", th: ["curse", "guard"] },
      "task.copy": { n: "抄錄墓誌", th: ["secret"] }, "task.smash": { n: "砸毀機關樞紐", th: ["guard"] }, "task.prop": { n: "加固支撐", th: ["collapse"] },
      "task.pack": { n: "搬運裝箱", th: ["greed"] }, "task.open": { n: "撬開封門石", th: [] }, "task.cure": { n: "解咒儀式", th: [] }, "task.count": { n: "清點陪葬品", th: [] },
      "dark.wake": { n: "喚醒儀式", th: ["curse"] }, "dark.burn": { n: "焚毀帛書", th: ["secret"] }, "dark.blast": { n: "埋設炸藥", th: ["collapse", "guard"] }, "dark.loot": { n: "搬空藏寶庫", th: ["greed"] },
      "mon.clay": { n: "陶俑", th: ["guard", "curse"] }, "mon.beast": { n: "鎮墓石獸", th: ["guard", "curse"] }, "mon.bronze": { n: "機關銅人", th: ["guard"] },
      "mon.flood": { n: "湧進來的地下水", th: ["collapse"] }, "mon.boulder": { n: "滾動的封門石", th: ["collapse"] },
      "mon.keeper": { n: "守陵人", th: ["secret", "greed"] }, "mon.shade": { n: "壁畫裡走出來的人影", th: ["curse", "secret"] }, "mon.hired": { n: "買家派來的打手", th: ["greed"] },
      "time.torch": { n: "火把燃盡", th: ["curse", "guard", "greed", "secret"] }, "time.flood": { n: "地下水倒灌", th: ["collapse"] }, "time.cave": { n: "墓道坍塌", th: ["collapse", "guard"] },
      "time.air": { n: "空氣耗盡", th: ["collapse", "curse"] }, "time.dawn": { n: "天亮", th: ["greed", "secret"] }, "time.wake": { n: "墓主甦醒", th: ["curse"] },
      "time.fade": { n: "詛咒退去", th: [] }, "time.reopen": { n: "石門重新打開", th: [] }, "time.ebb": { n: "水退去", th: [] },
      "haz.mercury": { n: "水銀蒸氣", th: ["collapse", "guard"] }, "haz.rock": { n: "落石", th: ["collapse"] }, "haz.chill": { n: "陰寒", th: ["curse"] }, "haz.dark": { n: "一片漆黑", th: ["secret", "greed"] },
      "hold.door": { n: "頂住墓門", th: ["collapse", "guard"] }, "hold.altar": { n: "守住祭臺", th: ["curse"] }, "hold.lamp": { n: "護住長明燈", th: ["curse", "secret"] },
      "roam.gate": { n: "輪流開啟的石門", th: [] },
      "seal.star": { n: "星圖機關", th: ["secret", "curse"] }, "seal.lock": { n: "九宮鎖", th: ["guard", "secret"] }, "seal.sluice": { n: "水閘", th: ["collapse"] },
      "esc.hole": { n: "盜洞", th: ["collapse", "greed", "curse", "guard", "secret"] },
      "hid.buyer": { n: "買家的內應", th: ["greed"] }, "hid.heir": { n: "守陵人的後代", th: ["secret", "guard"] }, "hid.vessel": { n: "被墓主選中的人", th: ["curse"] }, "hid.saboteur": { n: "要把墓炸掉的人", th: ["collapse"] },
      "inf.curse": { n: "詛咒", th: ["curse"] }, "inf.mercury": { n: "水銀中毒的幻覺", th: ["collapse"] }, "inf.oath": { n: "守陵的誓約", th: ["guard", "secret"] }, "inf.gold": { n: "見者有份", th: ["greed"] },
    },
  });

  if (typeof module !== "undefined") module.exports = OM;
})(typeof MK_OMEN !== "undefined" ? MK_OMEN : require("../omen.js"));
