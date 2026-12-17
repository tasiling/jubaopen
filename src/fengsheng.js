// 娛樂聚寶盆：風聲（身分對戰，可以加電腦）
// 牌組組成和流程參考公開的遊戲規則；角色、技能、神秘人任務都是這裡自己設計的。
// 每人一個祕密身分：潛伏戰線（紅）、軍情處（藍）或神秘人。輪流傳出一張情報，傳到誰面前誰就決定要不要收。
// 同陣營有人收到 3 張自己顏色的情報就獲勝；收到 3 張假情報（黑）的人死亡；神秘人完成自己角色的任務，或收集夠多的真情報就獲勝。
// 牌的顏色 c：R 紅、B 藍、K 假情報；雙色牌是兩個字母（RB 紅藍、RK 紅黑、BK 藍黑），收下時兩種顏色各算一張
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, fail = E.fail;
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }
  var BOT_NAMES = ["🤖阿財", "🤖小福", "🤖旺旺", "🤖招財", "🤖進寶", "🤖如意"];
  function isBot(id) { return String(id).indexOf("bot") === 0; }
  // 遊戲中途離開的人：輪到他時由電腦代打，免得整局卡住
  function gone(room, id) { if (isBot(id)) return false; var p = room.player(id); return !p || !!p.left; }

  var FS = { ready: 60, pick: 60, hand: 3, draw: 2 };
  // 節奏（秒）：真人有多久可以想。有人手上有牌能插手時，要等他按「出牌」或「不插手」（最多等 cut／counter 秒）；沒有人能識破，也留 read 秒讓大家看清楚
  // mask：沒有人能插手時，偶爾也等久一點，免得大家從快慢猜出誰有牌。電腦自己想多久，是另一個設定（engine.js 的 THINK，用 room.think 取）
  var FS_PACE = {
    slow: { n: "慢慢來", play: 90, pass: 30, cut: 20, counter: 20, rumor: 30, rescue: 20, look: 30, read: [4.5, 6.5], mask: [8, 12], floor: 4 },
    fast: { n: "快一點", play: 75, pass: 15, cut: 8, counter: 8, rumor: 20, rescue: 10, look: 25, read: [2.6, 3.6], mask: [5, 7], floor: 2.4 },
  };
  function rnd(a) { return Math.round((a[0] + Math.random() * (a[1] - a[0])) * 1000); }
  var FS_ID = { R: "潛伏戰線", B: "軍情處", G: "神秘人" };
  var FS_COL = { R: "紅色", B: "藍色", K: "假情報", RB: "紅藍雙色", RK: "紅黑雙色", BK: "藍黑雙色" };
  var FS_CS = ["R", "B", "K", "RB", "RK", "BK"];
  function has(c, x) { return c.indexOf(x) >= 0; }
  function isTrue(c) { return c !== "K"; } // 有紅色或藍色就算真情報
  var FS_METHOD = { mi: "密電", zhi: "直達", wen: "文本" };
  // 功能牌：n 名稱、m 傳遞方式、cnt 紅／藍／黑／紅藍／紅黑／藍黑 張數、d 說明
  var FS_FUNC = {
    lock: { s: "這回合情報傳到他面前，他一定要收", n: "鎖定", m: "zhi", cnt: [3, 3, 4, 0, 1, 1], d: "你的出牌階段：指定一位玩家，這回合你傳出的情報到他面前時，他一定要接收。" },
    skip: { s: "正要決定的人直接跳過，不能收", n: "調虎離山", m: "wen", cnt: [2, 2, 2, 1, 0, 0], d: "情報傳遞中：讓正要決定的玩家這次直接跳過（不能用在被鎖定的人或傳出的人身上）。" },
    grab: { s: "把這份情報搶走，收到自己面前", n: "截獲", m: "mi", cnt: [1, 1, 4, 0, 1, 1], d: "別人的回合，情報傳遞中：把這份情報搶過來，直接收到你面前。" },
    back: { s: "情報改往反方向傳", n: "退回", m: "wen", cnt: [2, 2, 2, 2, 0, 0], d: "情報傳到你面前時：讓密電或文本改往反方向傳（被鎖定時不能用）。" },
    peek: { s: "先偷看內容，再決定要不要收", n: "破譯", m: "mi", cnt: [2, 2, 2, 1, 0, 0], d: "情報傳到你面前時：先偷看內容，再決定要不要收。" },
    burn: { s: "燒掉一張假情報", n: "燒毀", m: "zhi", cnt: [2, 2, 2, 0, 0, 0], d: "任何時候：燒掉任一位玩家面前的一張假情報（紅黑、藍黑雙色也可以燒）。" },
    deny: { s: "讓剛剛那張牌失效", n: "識破", m: "zhi", cnt: [4, 4, 4, 0, 1, 1], d: "讓剛剛打出的一張功能牌失效（也可以識破別人的識破）。" },
    probe: { s: "他要照牌上寫的摸牌或棄牌，看得出身分線索", n: "試探", m: "mi", cnt: [6, 6, 6, 0, 0, 0], d: "你的出牌階段：對一位玩家使用。每張試探都寫著三個陣營各要做什麼（摸 1 張或棄 1 張），他照自己的身分做。大家都看得到他摸還是棄，但只有你知道牌上寫什麼，可以推理他的身分。" },
    rumor: { s: "翻開幾張牌，每人挑一張收下", n: "真偽莫辨", m: "wen", cnt: [1, 1, 1, 0, 0, 0], d: "你的出牌階段：翻開和存活人數一樣多的牌，從你開始每人挑一張，直接收到面前當情報。" },
    aid: { s: "摸 1 張，自己每有 1 張假情報再多摸 1 張", n: "增援", m: "wen", cnt: [1, 1, 1, 1, 0, 0], d: "你的出牌階段：摸 1 張牌；自己面前每有 1 張假情報，就再多摸 1 張。" },
    file: { s: "全場真情報越多，摸越多張", n: "機密文件", m: "wen", cnt: [1, 1, 1, 1, 0, 0], d: "你的出牌階段：摸 1 張牌；全場面前的真情報有 3 張以上改摸 2 張，有 6 張以上改摸 3 張。" },
    swap: { s: "用這張牌換掉傳遞中的情報", n: "掉包", m: "mi", cnt: [1, 1, 2, 0, 1, 1], d: "別人的回合，情報傳遞中：用這張牌換掉傳遞中的情報。換上去的牌大家都看得到；原本那份翻開後丟掉。" },
  };
  // 膽量：絕招的代價。每次輪到自己 +1，收到假情報也 +1（越危險越有本錢反擊），一回合最多用一次絕招
  var FS_NERVE = { start: 1, turn: 1, fake: 1, max: 4 };
  // 原創角色：s／d 是常備技，u 是絕招（n 名稱、c 要花的膽量、w 什麼時候能用、p 要選什麼）
  // w：turn 自己的出牌階段、mine 情報在自己面前、flow 情報在別人面前、pass 情報傳遞中
  // r：別人的回合也能用的時機（情報剛被收下的那一刻）：taken 別人剛收下真情報、fake 自己剛收下假情報
  // 共通限制：技能移動的情報不能讓任何人湊滿 3 張同色，勝利和死亡一定要靠傳情報決定
  var FS_CHARS = {
    nightingale: { n: "夜鶯", g: "女", s: "聽風", d: "抽牌階段多抽 1 張牌。", u: { n: "安可", c: 2, w: "turn", p: [], d: "這回合可以傳出兩份情報：第一份有人收下後，再傳一份。" } },
    pianist: { n: "琴師", g: "男", s: "辨音", d: "每回合一次，密電傳到你面前時，可以隨機棄 1 張手牌，先偷看內容。", u: { n: "變調", c: 2, w: "mine", p: ["card"], d: "用一張手牌換掉面前的情報，再把它往下傳（被鎖定也可以用）。換下來的那張收進手牌。" } },
    blackcat: { n: "黑貓", g: "女", s: "夜襲", d: "每回合一次，可以把一張黑色手牌當【截獲】使用。", u: { n: "順手牽羊", c: 3, w: "turn", r: "taken", p: ["intel"], d: "從情報比你多的玩家面前，拿一張紅色或藍色情報到自己面前。別人剛收下情報的時候，也可以把那一張拿走。" } },
    captain: { n: "船長", g: "男", s: "逆流", d: "每回合一次，可以把任何一張手牌當【退回】使用。", u: { n: "改航", c: 2, w: "flow", p: ["target"], d: "摸 1 張牌，再把傳遞中的情報直接移到任一位玩家面前（可以是你自己，不能是傳出的人），由他決定收不收。" } },
    gardener: { n: "花匠", g: "女", s: "修剪", d: "每回合一次，可以把一張紅色或藍色手牌當【調虎離山】使用。", u: { n: "連根拔起", c: 2, w: "turn", r: "taken", p: ["intel"], d: "燒掉任一位玩家面前的一張紅色或藍色情報。別人剛收下情報的時候，也可以馬上燒掉那一張。" } },
    tailor: { n: "老裁縫", g: "男", s: "縫補", d: "出牌階段限一次：棄 2 張手牌，燒掉任一位玩家面前的一張假情報。", u: { n: "改標籤", c: 3, w: "turn", r: "fake", p: ["target"], d: "把自己面前的一張假情報，移到另一位玩家面前。剛收下假情報的時候也可以用，就算是第三張也來得及。" } },
    postman: { n: "郵差", g: "男", s: "快遞", d: "你傳出的密電或文本，可以改成直達，傳給任何一位玩家。", u: { n: "掛號信", c: 1, w: "turn", p: [], d: "這回合你傳出的情報不能被截獲、調虎離山、退回、掉包，也不會被別人的絕招改變。" } },
    driver: { n: "車夫", g: "男", s: "繞路", d: "你傳出密電或文本時，可以選擇往下家或上家的方向傳。", u: { n: "拒載", c: 2, w: "turn", p: ["target"], d: "摸 1 張牌，再選一位玩家：這回合他不能接收情報，情報會直接跳過他。" } },
    shopkeeper: { n: "掌櫃", g: "男", s: "記帳", d: "你接收紅色或藍色情報後，摸 1 張牌。", u: { n: "盤點", c: 3, w: "turn", p: ["target"], d: "看一位玩家的全部手牌，再挑一張拿走。" } },
    reporter: { n: "記者", g: "女", s: "追問", d: "你的【試探】生效後，你摸 1 張牌。", u: { n: "頭條", c: 2, w: "turn", p: ["target", "fac"], d: "公開猜一位玩家的身分。猜中：他的身分公開、棄 2 張牌，你摸 2 張；猜錯：你棄 1 張。" } },
    doctor: { n: "醫生", g: "女", s: "巡房", d: "抽牌階段，只要有人面前有 2 張以上假情報，你就多抽 1 張。", u: { n: "急救", c: 3, w: "turn", p: ["intel"], d: "燒掉任一位玩家面前的一張假情報。有人收到第三張、就要死亡時也能用，會跳出來問你（也能救自己）。" } },
    dancer: { n: "舞女", g: "女", s: "謝禮", d: "別人收下你傳出的情報時，你摸 1 張牌。", u: { n: "迷魂", c: 1, w: "flow", p: [], d: "讓正要決定的玩家一定要接收這份情報。" } },
    butler: { n: "管家", g: "男", s: "守口", d: "別人對你用【試探】時，不管牌上寫什麼，你都是摸 1 張牌；被【鎖定】時也摸 1 張牌。", u: { n: "送客", c: 1, w: "mine", p: [], d: "摸 1 張牌，再把面前的情報直接退給傳出的人，他一定要收（被鎖定也可以用）。" } },
    student: { n: "學生", g: "男", s: "傳單", d: "你傳出的文本情報被任何人接收時，你摸 1 張牌。", u: { n: "遊行", c: 2, w: "turn", p: [], d: "其他玩家各隨機棄 1 張手牌，你摸 1 張牌。" } },
    decoder: { n: "譯電員", g: "女", s: "拆封", d: "【破譯】可以當【識破】使用，【識破】也可以當【破譯】使用。", u: { n: "破解", c: 2, w: "pass", p: [], d: "翻開傳遞中的密電或直達，讓大家都看到內容，然後你摸 1 張牌。" } },
    priest: { n: "神父", g: "男", s: "告解", d: "出牌階段限一次：隨機拿走一位玩家的 1 張手牌，他的手牌要比你多。", u: { n: "懺悔", c: 2, w: "turn", p: ["target"], d: "偷看一位玩家的真實身分，只有你知道，然後你摸 1 張牌。" } },
    chief: { n: "特務長", g: "男", s: "部署", d: "每回合一次，可以把任何一張手牌當【鎖定】使用；你的【鎖定】生效後，摸 1 張牌。", u: { n: "栽贓", c: 3, w: "turn", r: "taken", p: ["cardK", "target"], d: "把一張黑色手牌直接放到另一位玩家面前當假情報，然後摸 1 張牌。別人剛收下真情報的時候，也可以馬上栽贓給他。" } },
    actress: { n: "女伶", g: "女", s: "入戲", d: "你收到假情報後，摸 1 張牌。", u: { n: "卸妝", c: 3, w: "turn", r: "fake", p: [], d: "燒掉自己面前的一張假情報。剛收下假情報的時候也可以用，就算是第三張也來得及。" } },
  };
  // 神秘人的任務跟著角色走：need 依人數（3～7 人）的門檻，d 裡的 {x} 會換成那個數字；own 是第二個數字 {y}
  // 大家都看得到角色，所以猜得到「他如果是神秘人，會想做什麼」；做到哪裡只有自己知道
  var FS_MISSIONS = {
    nightingale: { n: "滿座", need: [5, 5, 5, 5, 5], d: "你傳出的情報，被別人收下 {x} 份就獲勝。" },
    pianist: { n: "絕對音感", need: [5, 3, 3, 3, 3], d: "收下別人傳出的密電 {x} 份就獲勝。" },
    blackcat: { n: "滿載而歸", need: [4, 4, 4, 4, 4], d: "用【截獲】或順手牽羊，把 {x} 張情報弄到自己面前就獲勝。" },
    captain: { n: "改寫航線", need: [2, 3, 4, 4, 4], own: [2, 1, 1, 1, 1], d: "有 {x} 個不同的人，收下被你退回或改航過的情報就獲勝（傳出的人自己收下也算）。", d2: "有 {x} 個不同的人，都收下被你退回或改航過的情報 {y} 份以上就獲勝（傳出的人自己收下也算）。" },
    gardener: { n: "一片整齊", need: [5, 4, 4, 4, 3], d: "從你的第 {x} 個回合開始，回合結束時，沒有任何人面前有 2 張同色的真情報就獲勝。" },
    tailor: { n: "天衣無縫", need: [3, 3, 3, 4, 4], own: [3, 2, 2, 1, 1], d: "替 {x} 個不同的人燒掉或移走面前的假情報就獲勝（可以包括自己）。", d2: "替 {x} 個不同的人，各燒掉或移走面前的假情報 {y} 張以上就獲勝（可以包括自己）。" },
    postman: { n: "使命必達", need: [4, 3, 4, 3, 3], d: "你傳出的直達，由收件人親自收下 {x} 份就獲勝。" },
    driver: { n: "繞遠路", need: [2, 2, 2, 2, 2], d: "你傳出的情報沒有人收，又回到你面前 {x} 次就獲勝。" },
    shopkeeper: { n: "囤貨", need: [15, 11, 10, 9, 8], d: "你的回合結束時，手牌有 {x} 張以上就獲勝。" },
    reporter: { n: "獨家", need: [2, 3, 2, 3, 3], own: [7, 0, 5, 0, 0], d: "用頭條猜中 {x} 個人的身分就獲勝。", d2: "用頭條猜中 {x} 個人的身分，而且面前有 {y} 張以上真情報，就獲勝。" },
    doctor: { n: "無人傷亡", need: [10, 5, 5, 4, 4], d: "面前有 {x} 張以上真情報，而且還沒有人死亡，就獲勝。" },
    dancer: { n: "裙下之臣", need: [2, 2, 2, 3, 4], own: [3, 2, 2, 1, 1], d: "有 {x} 個不同的人收過你傳出的情報就獲勝。", d2: "有 {x} 個不同的人，都收過你傳出的情報 {y} 份以上就獲勝。" },
    butler: { n: "置身事外", need: [6, 6, 5, 5, 4], d: "從你的第 {x} 個回合開始，回合結束時面前的情報不到 2 張就獲勝。" },
    student: { n: "傳遍全城", need: [5, 4, 4, 3, 3], d: "你傳出的文本，被別人收下 {x} 份就獲勝。" },
    decoder: { n: "全部解開", need: [7, 6, 6, 5, 5], d: "看過別人傳出的密電或直達的內容 {x} 份就獲勝（收下才看到的不算）。" },
    priest: { n: "守密人", need: [2, 3, 2, 2, 2], own: [5, 0, 5, 5, 4], d: "用懺悔看過 {x} 個人的身分就獲勝。", d2: "用懺悔看過 {x} 個人的身分，而且面前有 {y} 張以上真情報，就獲勝。" },
    chief: { n: "幕後黑手", need: [9, 8, 6, 5, 5], d: "讓別人收到 {x} 張假情報就獲勝（你傳出的和栽贓的都算）。" },
    actress: { n: "入戲太深", need: [7, 5, 5, 4, 3], d: "連續 {x} 次自己的回合結束時，面前都有 2 張以上假情報就獲勝。" },
  };
  var FS_TRUE = [10, 7, 6, 6, 6]; // 神秘人共同的備用勝法：面前有這麼多張真情報（依人數 3～7），而且沒有假情報
  function idx(n) { return Math.max(0, Math.min(4, n - 3)); }
  function fsTrue(n) { return FS_TRUE[idx(n)]; }
  function fsNeed(ch, n) { return FS_MISSIONS[ch].need[idx(n)]; }
  function fsOwn(ch, n) { var o = FS_MISSIONS[ch].own; return o ? o[idx(n)] : 0; }
  function fsMission(ch, n) { var m = FS_MISSIONS[ch], y = fsOwn(ch, n); return { n: m.n, d: (m.d2 && y > (ch === "reporter" || ch === "priest" ? 0 : 1) ? m.d2 : m.d).replace("{x}", fsNeed(ch, n)).replace("{y}", y) }; }
  function fsMissions(n) { var o = {}; Object.keys(FS_MISSIONS).forEach(function (c) { o[c] = fsMission(c, n); }); return o; }
  var FS_SPLIT = { 3: [1, 1, 1], 4: [1, 1, 2], 5: [2, 2, 1], 6: [2, 2, 2], 7: [3, 3, 1] };
  // 試探牌上的指示（依序是 紅、藍、神秘人；d 摸 1、x 棄 1）
  var FS_PROBE = ["dxx", "xdx", "xxd", "xdd", "dxd", "ddx"];
  // 2 紅對 2 藍（沒有神秘人）時用的試探：紅藍一定一摸一棄，才看得出身分
  var FS_PROBE_T = ["dxx", "xdx", "dxd", "xdd", "dxx", "xdx"];
  // 4 個位子時可以選「2 紅對 2 藍」
  function fsSplitOf(n, mode) { return n === 4 && mode === "teams" ? [2, 2, 0] : FS_SPLIT[n]; }
  // ── 電腦玩家 ──
  // 難度：noise 判斷的誤差、tau 選擇的隨機程度、miss 沒注意到的機率、read 讀不讀大家的行為、bluff 唬人的程度、team 會不會幫隊友、forget 會不會忘記試探結果、dark 多想讓對手收假情報
  var FS_LV = {
    easy: { n: "新手", noise: 0.5, tau: 0.3, miss: 0.35, read: 0, rep: 1.3, bluff: 0.35, team: false, forget: true, dark: 0.85 },
    hard: { n: "高手", noise: 0.06, tau: 0.1, miss: 0, read: 1, rep: 1, bluff: 1, team: true, forget: false, dark: 1.3 },
  };
  // 個性：r 敢不敢收看不到的情報、b 唬人、p 愛不愛試探、u 放絕招和出手的積極度、g 記仇、a 重視隊友
  var FS_PLAIN = { r: 0, b: 0.2, p: 0.5, u: 0, g: 0, a: 1 };
  var FS_TEMPER = {
    careful: { n: "謹慎", d: "看不到內容的情報很少收，絕招會留到關鍵時刻才用。", r: -0.16, b: 0.1, p: 0.4, u: -0.6, g: 0, a: 1 },
    rash: { n: "衝動", d: "動作快、敢收來路不明的情報，膽量一夠就放絕招。", r: 0.3, b: 0.15, p: 0.5, u: 1, g: 0, a: 0.8 },
    bluffer: { n: "愛唬人", d: "常常故意用讓人猜錯的方式傳情報。", r: 0.04, b: 0.75, p: 0.4, u: 0.2, g: 0, a: 1 },
    grudge: { n: "記仇", d: "誰害過他、鎖定過他，他就會對付誰；過幾回合會慢慢消氣，確定是隊友就不計較。", r: 0, b: 0.2, p: 0.4, u: 0.2, g: 0.3, a: 0.9 },
    loyal: { n: "講義氣", d: "很看重隊友，會幫他覺得是隊友的人擋牌、送情報。", r: 0, b: 0.15, p: 0.6, u: 0, g: 0, a: 1.6 },
    nosy: { n: "愛打聽", d: "特別愛試探和破譯，想知道每個人是誰。", r: 0.04, b: 0.2, p: 1, u: 0.2, g: 0, a: 1 },
  };
  // 每個電腦的個性固定，玩久了會認得他們的脾氣
  var FS_WHO = { "🤖阿財": "careful", "🤖小福": "rash", "🤖旺旺": "bluffer", "🤖招財": "grudge", "🤖進寶": "loyal", "🤖如意": "nosy" };
  // 各種傳法傳出什麼顏色的大概比例：T 紅藍方［自己的顏色、對方的顏色、假情報］、G 神秘人［紅藍各、假情報］
  var FS_SENDS = { mi: { T: [0.46, 0.12, 0.42], G: [0.26, 0.48] }, wen: { T: [0.68, 0.14, 0.18], G: [0.3, 0.4] }, zhi: { T: [0.5, 0.16, 0.34], G: [0.3, 0.4] } };
  // 名聲：大家本來會怎麼想某種傳法。越符合大家猜測的傳法扣分，反過來的加分，電腦才不會有固定習慣
  var FS_REP = { zhi: { T: [-0.4, -0.15, 0.5], G: [-0.3, 0.35] }, lock: { T: [0.25, 0.1, -0.1], G: [0.2, -0.1] }, mi: { T: [-0.05, 0, 0.05], G: [0, 0] }, wen: { T: [-0.1, 0, 0.1], G: [0, 0] } };
  function fsDeck(teams) {
    var d = [], n = 0;
    Object.keys(FS_FUNC).forEach(function (f) {
      var F = FS_FUNC[f];
      FS_CS.forEach(function (c, ci) {
        for (var i = 0; i < (F.cnt[ci] || 0); i++) {
          var card = { id: "k" + (n++), f: f, c: c, m: F.m };
          if (f === "probe") card.pe = (teams ? FS_PROBE_T : FS_PROBE)[i % FS_PROBE.length];
          d.push(card);
        }
      });
    });
    return shuffle(d);
  }

  Room.modes.fengsheng = {
    name: "風聲", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms, humans = shuffle(room.players.map(function (p) { return p.id; }));
      if (humans.length > 7) fail("風聲最多 7 個人");
      var bots = Math.min(Math.max(0, Number(room.settings.bots) || 0), 7 - humans.length);
      if (humans.length + bots < 3) fail("風聲至少要 3 個位子，請加電腦玩家");
      ms.order = humans.slice(); ms.lv = room.settings.fsBotLv === "hard" ? "hard" : "easy"; ms.pace = room.settings.fsPace === "fast" ? "fast" : "slow"; ms.temper = {}; ms.botNames = {}; ms.names = {};
      var bn = shuffle(BOT_NAMES.slice());
      for (var i = 1; i <= bots; i++) { var id = "bot" + i; ms.botNames[id] = bn[i - 1]; ms.temper[id] = FS_WHO[bn[i - 1]]; ms.order.splice(Math.floor(Math.random() * (ms.order.length + 1)), 0, id); }
      ms.order.forEach(function (p) { ms.names[p] = isBot(p) ? ms.botNames[p] : (room.player(p) || {}).name; });
      var n = ms.order.length, sp = fsSplitOf(n, room.settings.fsSplit), ids = [];
      ms.split = sp; ms.teams = !sp[2];
      ["R", "B", "G"].forEach(function (f, k) { for (var j = 0; j < sp[k]; j++) ids.push(f); });
      ids = shuffle(ids);
      ms.id = {}; ms.mission = {}; ms.alive = {}; ms.hand = {}; ms.intel = {}; ms.char = {}; ms.opts = {}; ms.used = {}; ms.uses = {}; ms.secret = {}; ms.nerve = {}; ms.open = {}; ms.turns = {};
      ms.st = {}; // 每個人做過的事（神秘人的任務用）
      var chars = shuffle(Object.keys(FS_CHARS));
      ms.order.forEach(function (p, k) {
        ms.id[p] = ids[k]; ms.alive[p] = true; ms.hand[p] = []; ms.intel[p] = []; ms.used[p] = {}; ms.uses[p] = {}; ms.secret[p] = []; ms.nerve[p] = FS_NERVE.start; ms.turns[p] = 0;
        ms.opts[p] = [chars.pop(), chars.pop()];
      });
      ms.deck = fsDeck(ms.teams); ms.dis = [];
      ms.order.forEach(function (p) { this.draw(room, p, FS.hand); }, this);
      ms.turnNo = 0; ms.turn = ms.order[0];
      ms.step = "pick";
      bannerOf(room, "風聲", "每人一個祕密身分，傳情報、收情報：收到 3 張自己顏色的情報就獲勝！");
      this.say(room, "風聲開始！每人從 2 個角色裡挑 1 個");
      // 先停在標題畫面，等真人都按「準備好了」（或時間到）才開始挑角色
      ms.ready = {}; ms.go = false; this.tryGo(room);
      if (!ms.go) room.setTimer(FS.ready * 1000, "p_ready");
    },
    tryGo: function (room, force) {
      var ms = room.ms;
      if (ms.step !== "pick" || ms.go !== false) return;
      if (!force && !ms.order.every(function (p) { return isBot(p) || ms.ready[p] || gone(room, p); })) return;
      ms.go = true;
      ms.order.forEach(function (p) { if ((isBot(p) || gone(room, p)) && !ms.char[p]) room.later(room.think("pick"), "fs_pick", p); });
      room.setTimer(FS.pick * 1000, "p_pick");
    },
    // 有人在開局時離開：不用等他準備，角色也由電腦代挑
    left: function (room, pid) {
      var ms = room.ms;
      if (!ms || ms.step !== "pick") return;
      if (ms.go === false) this.tryGo(room);
      else if (pid in ms.alive && !ms.char[pid]) room.later(room.think("pick"), "fs_pick", pid);
    },
    say: function (room, text, ex) {
      var ms = room.ms, seq = ((ms.last && ms.last.seq) || 0) + 1;
      ms.last = { text: text, seq: seq }; room.addLog(text);
      ms.feed = ms.feed || [];
      var e = { seq: seq, text: text };
      if (ex) { if (ex.by) e.by = ex.by; if (ex.to) e.to = ex.to; if (ex.kind) e.kind = ex.kind; if (ex.card) e.card = { f: ex.card.f, c: ex.card.c, m: ex.card.m }; if (ex.m) e.m = ex.m; if (ex.c) e.c = ex.c; }
      ms.feed.push(e);
      if (ms.feed.length > 12) ms.feed.shift();
    },
    nm: function (ms, p) { return ms.names[p] || "?"; },
    allPicked: function (ms) { return ms.order.every(function (p) { return ms.char[p]; }); },
    living: function (ms) { return ms.order.filter(function (p) { return ms.alive[p]; }); },
    next: function (ms, p, dir) {
      var n = ms.order.length, i = ms.order.indexOf(p);
      for (var k = 1; k <= n; k++) { var q = ms.order[(((i + k * (dir || 1)) % n) + n) % n]; if (ms.alive[q]) return q; }
      return p;
    },
    draw: function (room, p, n) {
      var ms = room.ms;
      for (var i = 0; i < n; i++) {
        if (!ms.deck.length) { if (!ms.dis.length) return; ms.deck = shuffle(ms.dis); ms.dis = []; }
        ms.hand[p].push(ms.deck.pop());
      }
    },
    cardIdx: function (ms, p, id) { var h = ms.hand[p]; for (var i = 0; i < h.length; i++) if (h[i].id === String(id)) return i; return -1; },
    takeCard: function (ms, p, id) { var i = this.cardIdx(ms, p, id); if (i < 0) fail("沒有這張牌"); return ms.hand[p].splice(i, 1)[0]; },
    nerve: function (ms, p) { return (ms.nerve && ms.nerve[p]) || 0; },
    addNerve: function (ms, p, n) { ms.nerve = ms.nerve || {}; ms.nerve[p] = Math.max(0, Math.min(FS_NERVE.max, this.nerve(ms, p) + n)); },
    isOpen: function (ms, p) { return !ms.alive[p] || !!(ms.open && ms.open[p]); },
    known: function (F, p) { return F.m === "wen" || !!F.open || !!F.seen[p]; },
    // 情報放到某人面前（不管怎麼來的）：假情報給膽量，女伶摸牌
    gain: function (room, p, card) {
      var ms = room.ms;
      ms.intel[p].push(card);
      if (!has(card.c, "K")) return;
      this.addNerve(ms, p, FS_NERVE.fake);
      if (ms.char[p] === "actress") { this.draw(room, p, 1); this.say(room, this.nm(ms, p) + "（女伶・入戲）收到假情報，摸 1 張牌", { by: p, kind: "skill" }); }
    },
    // 下一個可以收情報的人（被車夫拒載的人跳過）
    nextOpen: function (ms, p, dir) {
      var q = this.next(ms, p, dir);
      return q === ms.ban && this.living(ms).length > 2 ? this.next(ms, q, dir) : q;
    },
    discardRandom: function (ms, p, n) { var k = 0; while (k < n && ms.hand[p].length) { ms.dis.push(ms.hand[p].splice(Math.floor(Math.random() * ms.hand[p].length), 1)[0]); k++; } return k; },
    count: function (ms, p, c) { return ms.intel[p].filter(function (x) { return has(x.c, c); }).length; },
    trueN: function (ms, p) { return ms.intel[p].filter(function (x) { return isTrue(x.c); }).length; }, // 真情報幾張（雙色算 1 張）
    // 多收這張牌，會不會有一種顏色湊滿 3 張（技能不能這樣移動情報）
    fills: function (ms, p, c) { var self = this; return c.split("").some(function (x) { return self.count(ms, p, x) >= 2; }); },
    // 自己面前最想丟掉的假情報：先丟純黑的，雙色牌留著自己要的顏色
    worstFake: function (ms, p) {
      var my = ms.id[p], L = ms.intel[p].filter(function (x) { return has(x.c, "K"); });
      return L.sort(function (a, b) { function v(x) { return x.c === "K" ? 0 : has(x.c, my) || my === "G" ? 2 : 1; } return v(a) - v(b); })[0];
    },
    add1: function (o, k) { o[k] = (o[k] || 0) + 1; },
    nWho: function (o, y) { return Object.keys(o).filter(function (q) { return o[q] >= y; }).length; }, // 有幾個人達到 y 次
    stOf: function (ms, p) { ms.st = ms.st || {}; return ms.st[p] = ms.st[p] || { sent: 0, to: {}, mi: 0, steal: 0, move: {}, mend: {}, zhi: 0, loop: 0, scoop: 0, wen: 0, seen: 0, fake: 0, edge: 0 }; },
    // 這張牌可不可以當作某種功能牌使用（含角色技能）
    asOk: function (ms, p, card, f) {
      if (card.f === f) return "card";
      var ch = ms.char[p], t = ms.turnNo;
      if (f === "grab" && ch === "blackcat" && has(card.c, "K") && ms.used[p].blackcat !== t) return "blackcat";
      if (f === "back" && ch === "captain" && ms.used[p].captain !== t) return "captain";
      if (f === "skip" && ch === "gardener" && isTrue(card.c) && ms.used[p].gardener !== t) return "gardener";
      if (ch === "decoder" && ((f === "deny" && card.f === "peek") || (f === "peek" && card.f === "deny"))) return "decoder";
      if (f === "lock" && ch === "chief" && ms.used[p].chief !== t) return "chief";
      return null;
    },
    startTurn: function (room, p) {
      var ms = room.ms;
      room.clearTimer();
      ms.turnNo++; room.qIdx = ms.turnNo;
      ms.turn = p; ms.step = "play"; ms.lockT = null; ms.flow = null; ms.pend = null; ms.probeShow = null; ms.ban = null; ms.seal = false; ms.encore = false; ms.look = null;
      ms.turns = ms.turns || {}; ms.turns[p] = (ms.turns[p] || 0) + 1;
      this.addNerve(ms, p, FS_NERVE.turn); this.coolDown(ms, p);
      var self = this, ex = 0, exT = "";
      if (ms.char[p] === "nightingale") { ex = 1; exT = "（夜鶯・聽風：多摸 1 張）"; }
      if (ms.char[p] === "doctor" && this.living(ms).some(function (q) { return self.count(ms, q, "K") >= 2; })) { ex = 1; exT = "（醫生・巡房：多摸 1 張）"; }
      this.draw(room, p, FS.draw + ex);
      this.say(room, "輪到 " + this.nm(ms, p) + exT + "：先出功能牌，再傳出一張情報", { by: p, kind: "turn" });
      this.timerFor(room, p, "play", "p_play");
    },
    paceOf: function (room) { return this.people(room).length ? FS_PACE[room.ms.pace] || FS_PACE.slow : FS_PACE.fast; }, // 只剩電腦在玩就快一點
    people: function (room) { var ms = room.ms; return ms.order.filter(function (q) { return !isBot(q) && !gone(room, q) && ms.alive[q]; }); },
    // 有沒有真人現在可以插手（截獲、調虎離山、絕招），而且還沒按「不插手」。燒毀隨時能用，不算
    canCut: function (room) {
      var ms = room.ms, F = ms.flow, self = this;
      return !!F && this.people(room).some(function (q) {
        if (q === F.at || self.letGo(F, q)) return false;
        var H = ms.hand[q], U = ms.char[q] ? self.ultInfo(ms, q) : null;
        return (!F.seal && q !== ms.turn && H.some(function (x) { return (q !== ms.ban && self.asOk(ms, q, x, "grab")) || self.asOk(ms, q, x, "swap"); })) || (!F.seal && F.m !== "zhi" && !self.forced(ms) && H.some(function (x) { return self.asOk(ms, q, x, "skip"); })) || !!(U && U.ok);
      });
    },
    // 「不插手」只算這一位；「整份不管」算到這份情報結束
    letGo: function (F, q) { var x = F.let && F.let[q]; return x === "all" || (x != null && x === F.hops); },
    // 有沒有真人可以識破剛剛那張牌，而且還沒按「不識破」
    canDeny: function (room) {
      var ms = room.ms, P = ms.pend, self = this, last = P.denies.length ? P.denies[P.denies.length - 1].by : P.by;
      return this.people(room).some(function (q) { return q !== last && !(P.no && P.no[q]) && ms.hand[q].some(function (x) { return self.asOk(ms, q, x, "deny"); }); });
    },
    timerFor: function (room, p, what, kind) {
      var ms = room.ms, W = this.paceOf(room), auto = isBot(p) || gone(room, p), think = "fsPass", t;
      if (kind === "p_play") { think = ms.thought === ms.turnNo ? "fsNext" : "fsPlay"; ms.thought = ms.turnNo; } // 同一回合接著出的，不用每張都從頭想
      t = auto ? Math.round(room.think(think) * (1 - 0.2 * this.tpOf(ms, p).u)) : W[what] * 1000;
      ms.waiting = false;
      if (kind === "p_pass") {
        var F = ms.flow, ppl = this.people(room).filter(function (q) { return q !== p; }).length;
        F.t0 = room.now(); F.hold = null;
        F.wait = Math.max(ppl && !F.let && Math.random() < 0.25 ? rnd(W.mask) : 0, auto ? t : W.floor * 1000); // 沒有人能插手時，至少停多久
        if (auto) { ms.waiting = !!ppl && this.canCut(room); t = ms.waiting ? Math.max(W.cut * 1000, t) : F.wait; } // waiting：在等真人決定要不要插手，不是電腦在想
      }
      room.setTimer(t, auto ? kind + "_bot" : kind);
    },
    // 情報在真人面前：他決定了，但別人可能還在想要不要插手，等大家確認完才算數
    decide: function (room, pid, a) {
      var ms = room.ms, F = ms.flow;
      if (F.hold) { F.hold = a; return; } // 還在等的時候可以改
      F.hold = a;
      this.holdOn(room);
    },
    holdOn: function (room) {
      var ms = room.ms, W = this.paceOf(room), F = ms.flow, left = (this.canCut(room) ? W.cut * 1000 : F.wait || 0) - (room.now() - (F.t0 || 0));
      if (left > 250) return room.setTimer(left, "p_hold");
      return this.holdEnd(room);
    },
    holdEnd: function (room) {
      var ms = room.ms, F = ms.flow, a = F.hold, at = F.at;
      if (this.botsTurn(room)) return;
      F.hold = null;
      return a === "accept" ? this.accept(room, at) : this.moveOn(room, false);
    },
    // 電腦還沒決定要不要插手的話，現在決定。回傳 true 表示有電腦出手了
    botsTurn: function (room) {
      var ms = room.ms, F = ms.flow, hops = F.hops, seq = ms.last && ms.last.seq;
      if (F.botDone === hops) return false;
      F.botDone = hops; this.botsInterrupt(room);
      // 迷魂、破解用完，情報還在同一個人面前：絕招已經重新計時，也算有人出手，讓大家看清楚再往下走
      return ms.step !== "pass" || ms.flow !== F || F.hops !== hops || (ms.last && ms.last.seq) !== seq;
    },
    // 開識破的時間窗：有真人能識破就等他按，沒有的話停一下讓大家看清楚
    openDeny: function (room) {
      var ms = room.ms, W = this.paceOf(room), ppl = this.people(room).length, slow = Math.min(9000, room.think("fsDeny")) + 900, win; // slow：電腦想得慢，就多等一下
      ms.pend.no = null;
      win = !ppl ? Math.max(3000, slow) : this.canDeny(room) ? W.counter * 1000 : Math.max(slow, rnd(ppl > 1 && Math.random() < 0.25 ? W.mask : W.read));
      this.askDeny(room, win);
      room.setTimer(win, "p_counter");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (ms.step === "over") fail("遊戲結束了");
      if (!(pid in ms.alive)) fail("你不在這局遊戲裡");
      if (a === "ready") { if (ms.step === "pick" && ms.go === false) { ms.ready[pid] = 1; this.tryGo(room); } return; }
      if (a === "pickChar") {
        if (ms.step !== "pick") fail("現在不是挑角色");
        if (ms.opts[pid].indexOf(String(d.c)) < 0) fail("沒有這個角色");
        ms.char[pid] = String(d.c);
        if (this.allPicked(ms)) { this.say(room, "角色：" + ms.order.map(function (p) { return self.nm(ms, p) + "＝" + FS_CHARS[ms.char[p]].n; }).join("、")); return this.startTurn(room, ms.order[0]); }
        return;
      }
      if (!ms.alive[pid]) fail("你已經出局了");
      if (a === "deny") return this.playDeny(room, pid, d);
      if (a === "nodeny") { // 不識破：能識破的人都說不用，就不用再等
        if (ms.step !== "counter") return;
        var Pn = ms.pend; Pn.no = Pn.no || {}; if (Pn.no[pid]) return;
        Pn.no[pid] = 1;
        if (!this.canDeny(room)) { var nl = Math.max(1000, (Pn.t1 || 0) - room.now() + 600); if (!room.timerEndsAt || room.timerEndsAt - room.now() > nl) room.setTimer(nl, "p_counter"); }
        return;
      }
      if (ms.step === "counter") fail("等識破的時間結束");
      if (a === "burn") { if (ms.step !== "play" && ms.step !== "pass") fail("現在不能燒毀"); return this.useFunc(room, pid, "burn", d); }
      if (a === "ult") return this.ult(room, pid, d);
      if (ms.step === "react") { if (a === "noreact") { if (ms.react.who.indexOf(pid) >= 0) { ms.react.no[pid] = 1; this.reactNext(room); } return; } fail("等大家決定要不要用絕招"); }
      if (a === "noreact") return;
      if (ms.step === "look") { if (ms.look.by !== pid) fail("等掌櫃挑完"); if (a === "lookTake") return this.lookTake(room, pid, d); fail("先挑一張牌"); }
      if (a === "rescue") return this.rescue(room, pid, d.yes === true || d.yes === 1 || d.yes === "1");
      if (a === "rumorPick") return this.rumorPick(room, pid, d);
      if (ms.step === "play") {
        if (ms.turn !== pid) fail("還沒輪到你");
        if (a === "probe" || a === "lock" || a === "rumor" || a === "aid" || a === "file") return this.useFunc(room, pid, a, d);
        if (a === "tailor") return this.skillTailor(room, pid, d);
        if (a === "priest") return this.skillPriest(room, pid, d);
        if (a === "send") return this.send(room, pid, d);
      }
      if (ms.step === "pass") {
        var F = ms.flow;
        if (a === "letgo") {
          if (F.at === pid) fail("情報在你面前，要決定收不收"); if (this.letGo(F, pid) && !d.all) return;
          var was = this.canCut(room);
          F.let = F.let || {}; F.let[pid] = d.all ? "all" : F.hops;
          if (!was || this.canCut(room)) return;
          if (F.hold) return this.holdOn(room);
          if (isBot(F.at) || gone(room, F.at)) ms.waiting = false, room.setTimer(Math.max(1500, (F.wait || 0) - (room.now() - (F.t0 || 0))), "p_pass_bot");
          return;
        }
        if (a === "accept") { if (F.at !== pid) fail("情報不在你面前"); return this.decide(room, pid, "accept"); }
        if (a === "decline") {
          if (F.at !== pid) fail("情報不在你面前");
          if (this.forced(ms)) fail("你一定要接收這份情報");
          return this.decide(room, pid, "decline");
        }
        if (a === "listen") {
          if (F.at !== pid || F.m !== "mi" || this.known(F, pid) || ms.char[pid] !== "pianist" || ms.used[pid].pianist === ms.turnNo) fail("不能用辨音");
          if (!ms.hand[pid].length) fail("沒有手牌可以棄");
          this.discardRandom(ms, pid, 1);
          ms.used[pid].pianist = ms.turnNo; F.seen[pid] = 1; this.saw(ms, pid);
          this.say(room, this.nm(ms, pid) + "（琴師・辨音）棄 1 張牌，偷聽了這份密電", { by: pid, kind: "skill" });
          return;
        }
        if (a === "grab" || a === "skip" || a === "back" || a === "peek" || a === "swap") return this.useFunc(room, pid, a, d);
      }
      fail("現在不能這樣做");
    },
    // 打出功能牌（先開識破的時間窗）
    useFunc: function (room, pid, f, d) {
      var ms = room.ms, card = ms.hand[pid][this.cardIdx(ms, pid, d.card)];
      if (!card) fail("沒有這張牌");
      var how = this.asOk(ms, pid, card, f);
      if (!how) fail("這張牌不能當【" + FS_FUNC[f].n + "】用");
      var F = ms.flow, tgt = d.target != null ? String(d.target) : null;
      if (f === "probe" || f === "lock") {
        if (!tgt || tgt === pid || !ms.alive[tgt]) fail("選一位其他玩家");
        if (f === "lock" && ms.lockT) fail("這回合已經鎖定過了");
        if (f === "lock" && tgt === ms.ban) fail("他這回合不能接收情報，不能鎖定");
      }
      if (f === "burn") {
        if (!tgt || !ms.alive[tgt]) fail("選一位玩家");
        var bi = ms.intel[tgt].filter(function (x) { return x.id === String(d.intel); })[0];
        if (!bi || !has(bi.c, "K")) fail("只能燒掉假情報");
      }
      if (f === "grab") {
        if (pid === ms.turn) fail("自己的回合不能截獲");
        if (F.at === pid) fail("情報已經在你面前了");
        if (F.seal) fail("這是掛號信，不能截獲");
        if (ms.ban === pid) fail("你這回合不能接收情報");
      }
      if (f === "swap") {
        if (pid === ms.turn) fail("自己的回合不能掉包");
        if (F.seal) fail("這是掛號信，不能掉包");
      }
      if (f === "skip") {
        if (F.at === F.from || F.at === ms.lockT) fail("不能讓傳出的人或被鎖定的人跳過");
        if (F.m === "zhi") fail("直達情報不能用調虎離山");
        if (F.seal) fail("這是掛號信，不能用調虎離山");
      }
      if (f === "back") {
        if (F.at !== pid) fail("情報要在你面前才能退回");
        if (F.m === "zhi") fail("直達情報不能退回");
        if (F.seal) fail("這是掛號信，不能退回");
        if (ms.lockT === pid) fail("被鎖定時不能退回");
        if (F.from === pid) fail("不能退回自己的情報");
      }
      if (f === "peek") { if (F.at !== pid) fail("情報要在你面前才能破譯"); if (this.known(F, pid)) fail("這份情報你已經看得到內容了"); }
      if (f === "rumor" && ms.deck.length + ms.dis.length < this.living(ms).length) fail("牌不夠了");
      ms.hand[pid].splice(ms.hand[pid].indexOf(card), 1); ms.dis.push(card);
      if (how !== "card") ms.used[pid][how] = ms.turnNo;
      var label = FS_FUNC[f].n + (how !== "card" ? "（" + FS_CHARS[ms.char[pid]].n + "・" + FS_CHARS[ms.char[pid]].s + "）" : "");
      this.say(room, this.nm(ms, pid) + " 打出【" + label + "】" + (tgt && f !== "burn" ? "，目標：" + this.nm(ms, tgt) : f === "burn" ? "，要燒掉 " + this.nm(ms, tgt) + " 的假情報" : ""), { by: pid, to: tgt, card: { f: f, c: card.c, m: card.m }, kind: "func" });
      ms.pend = { f: f, by: pid, t: tgt, card: card, intel: d.intel ? String(d.intel) : null, denies: [], back: ms.step };
      ms.step = "counter";
      this.openDeny(room);
    },
    playDeny: function (room, pid, d) {
      var ms = room.ms;
      if (ms.step !== "counter") fail("現在沒有可以識破的牌");
      var P = ms.pend, last = P.denies.length ? P.denies[P.denies.length - 1].by : P.by;
      if (last === pid) fail("不能識破自己的牌");
      var card = ms.hand[pid][this.cardIdx(ms, pid, d.card)];
      if (!card) fail("沒有這張牌");
      var how = this.asOk(ms, pid, card, "deny");
      if (!how) fail("這張牌不能當【識破】用");
      ms.hand[pid].splice(ms.hand[pid].indexOf(card), 1); ms.dis.push(card);
      P.denies.push({ by: pid });
      this.say(room, this.nm(ms, pid) + " 打出【識破】" + (how !== "card" ? "（譯電員・拆封）" : "") + "！" + (P.denies.length % 2 ? "【" + FS_FUNC[P.f].n + "】失效" : "上一張識破失效"), { by: pid, card: { f: "deny", c: card.c, m: card.m }, kind: "func" });
      this.openDeny(room);
    },
    resolvePend: function (room) {
      var ms = room.ms, P = ms.pend, self = this;
      ms.pend = null; ms.step = P.back;
      if (P.denies.length % 2) return this.resume(room);
      var by = P.by, t = P.t, F = ms.flow;
      if (P.f === "probe") {
        var pe = P.card.pe, want = pe.charAt({ R: 0, B: 1, G: 2 }[ms.id[t]]), res;
        if (ms.char[t] === "butler") { this.draw(room, t, 1); res = "draw"; }
        else if (want === "x") { if (ms.hand[t].length) { ms.dis.push(ms.hand[t].splice(Math.floor(Math.random() * ms.hand[t].length), 1)[0]); } res = "discard"; }
        else { this.draw(room, t, 1); res = "draw"; }
        ms.secret[by].push({ t: t, pe: pe, res: res, fg: !ms.secret[by].some(function (x) { return x.t === t && x.pe; }) && Math.random() < 0.35 ? 1 : 0, b: ms.char[t] === "butler" ? 1 : 0 });
        if (ms.secret[by].filter(function (x) { return x.t === t && x.pe; }).length > 1) ms.secret[by].forEach(function (x) { if (x.t === t) x.fg = 0; }); // 試探同一個人第二次，之前的結果也會想起來
        this.say(room, this.nm(ms, t) + " 被試探，" + (res === "draw" ? "摸了 1 張牌" : "棄了 1 張牌"), { by: t, kind: "probe" });
        if (ms.char[by] === "reporter") { this.draw(room, by, 1); this.say(room, this.nm(ms, by) + "（記者・追問）試探生效，摸 1 張牌", { by: by, kind: "skill" }); }
        ms.probeShow = { by: by, t: t, pe: pe, res: res, seq: ms.last.seq };
      } else if (P.f === "lock") {
        ms.lockT = t; this.hurtBy(ms, t, by);
        if (ms.char[t] === "butler") { this.draw(room, t, 1); this.say(room, this.nm(ms, t) + "（管家・守口）被鎖定，摸 1 張牌", { by: t, kind: "skill" }); }
        if (ms.char[by] === "chief") { this.draw(room, by, 1); this.say(room, this.nm(ms, by) + "（特務長・部署）鎖定生效，摸 1 張牌", { by: by, kind: "skill" }); }
      }
      else if (P.f === "burn") {
        var arr = ms.intel[t], bi = -1;
        arr.forEach(function (x, k) { if (x.id === P.intel) bi = k; });
        if (bi >= 0) { var bx = arr.splice(bi, 1)[0]; ms.dis.push(bx); this.add1(this.stOf(ms, by).mend, t); this.say(room, this.nm(ms, t) + " 的一張" + FS_COL[bx.c] + (bx.c === "K" ? "" : "情報") + "被燒掉了"); }
      } else if (P.f === "aid" || P.f === "file") {
        var n0 = P.f === "aid" ? 1 + this.count(ms, by, "K") : this.fileN(ms);
        this.draw(room, by, n0); this.say(room, this.nm(ms, by) + "（" + FS_FUNC[P.f].n + "）摸了 " + n0 + " 張牌", { by: by, kind: "draw" });
      } else if (P.f === "rumor") return this.startRumor(room, by);
      else if (P.f === "swap") {
        if (!F || ms.step !== "pass") return this.resume(room);
        var di = ms.dis.findIndex(function (x) { return x.id === P.card.id; }), old = F.card; if (di >= 0) ms.dis.splice(di, 1);
        ms.dis.push(old); F.card = P.card; F.swap = by; F.open = true; F.seen = {}; F.peeked = null; F.burnTry = null; F.botDone = null;
        Object.keys(F.let || {}).forEach(function (q) { if (F.let[q] !== "all") delete F.let[q]; }); // 內容變了，重新問大家要不要插手
        this.say(room, this.nm(ms, by) + " 把情報掉包了：原本是" + FS_COL[old.c] + "（" + FS_FUNC[old.f].n + "），換成" + FS_COL[P.card.c] + "（" + FS_FUNC[P.card.f].n + "）", { by: by, c: P.card.c, kind: "swap" });
        this.timerFor(room, F.at, "pass", "p_pass"); this.arrived(room); return;
      }
      else if (P.f === "grab") {
        if (!F || ms.step !== "pass") return this.resume(room);
        this.say(room, this.nm(ms, by) + " 截獲了這份情報！"); this.stOf(ms, by).steal++;
        return this.accept(room, by);
      } else if (P.f === "skip") {
        if (!F || ms.step !== "pass") return this.resume(room);
        this.say(room, this.nm(ms, F.at) + " 被調虎離山，跳過");
        return this.moveOn(room, true);
      } else if (P.f === "back") {
        if (!F || ms.step !== "pass") return this.resume(room);
        F.dir = -F.dir; (F.mv = F.mv || {})[by] = 1;
        this.say(room, "情報退回，改往反方向傳");
        return this.moveOn(room, true);
      } else if (P.f === "peek") { if (F) { F.seen[by] = 1; this.saw(ms, by); } }
      return this.resume(room);
    },
    // 回到原本的步驟並重新開計時器
    resume: function (room) {
      var ms = room.ms;
      if (ms.step === "over") return;
      if (this.checkEnd(room)) return;
      if (ms.step === "play") return this.timerFor(room, ms.turn, "play", "p_play");
      if (ms.step === "pass") return this.timerFor(room, ms.flow.at, "pass", "p_pass");
    },
    fileN: function (ms) { var self = this, t = this.living(ms).reduce(function (a, q) { return a + self.trueN(ms, q); }, 0); return t >= 6 ? 3 : t >= 3 ? 2 : 1; },
    // 看過一份密電或直達的內容（同一份只算一次）
    saw: function (ms, p) { var F = ms.flow; if (!F || F.m === "wen" || F.from === p || (F.cnt && F.cnt[p])) return; (F.cnt = F.cnt || {})[p] = 1; this.stOf(ms, p).seen++; },
    skillTailor: function (room, pid, d) {
      var ms = room.ms;
      if (ms.char[pid] !== "tailor" || ms.used[pid].tailor === ms.turnNo) fail("不能用縫補");
      var ids = String(d.cards || "").split(",").filter(Boolean), t = String(d.target);
      if (ids.length !== 2 || ids[0] === ids[1]) fail("要棄 2 張手牌");
      var bi = ms.alive[t] ? ms.intel[t].findIndex(function (x) { return x.id === String(d.intel) && has(x.c, "K"); }) : -1;
      if (bi < 0) fail("選一張假情報");
      var self = this;
      ids.forEach(function (id) { ms.dis.push(self.takeCard(ms, pid, id)); });
      ms.dis.push(ms.intel[t].splice(bi, 1)[0]);
      ms.used[pid].tailor = ms.turnNo; this.add1(this.stOf(ms, pid).mend, t);
      this.say(room, this.nm(ms, pid) + "（老裁縫・縫補）棄 2 張牌，燒掉 " + this.nm(ms, t) + " 的一張假情報", { by: pid, to: t, kind: "skill" });
    },
    skillPriest: function (room, pid, d) {
      var ms = room.ms, t = String(d.target);
      if (ms.char[pid] !== "priest" || ms.used[pid].priest === ms.turnNo) fail("不能用告解");
      if (t === pid || !ms.alive[t]) fail("選一位其他玩家");
      if (ms.hand[t].length <= ms.hand[pid].length) fail("他的手牌沒有比你多");
      ms.hand[pid].push(ms.hand[t].splice(Math.floor(Math.random() * ms.hand[t].length), 1)[0]);
      ms.used[pid].priest = ms.turnNo;
      this.say(room, this.nm(ms, pid) + "（神父・告解）從 " + this.nm(ms, t) + " 手上拿走一張牌", { by: pid, to: t, kind: "skill" });
    },
    // 絕招現在能不能用：ok、why（不能用的原因）、targets（可以選的人）、intel（可以選的情報）
    ultInfo: function (ms, p) {
      var C = FS_CHARS[ms.char[p]], u = C && C.u, F = ms.flow, self = this, r = { ok: false, why: "" };
      function no(t) { r.why = t; return r; }
      if (!u || !ms.alive[p]) return no("");
      if (this.nerve(ms, p) < u.c) return no("膽量不夠，還差 " + (u.c - this.nerve(ms, p)));
      if (ms.used[p].ult === ms.turnNo) return no("這回合已經用過");
      if (u.w === "turn" && u.r && ms.step === "react") return this.reactInfo(ms, p, r, no);
      if (u.w === "turn" && !(ms.step === "play" && ms.turn === p)) return no("膽量夠了，輪到你出牌時可以用" + (u.r === "taken" ? "，別人剛收下真情報時也可以" : u.r === "fake" ? "，剛收下假情報時也可以" : ""));
      if (u.w === "mine" && !(ms.step === "pass" && F.at === p && F.from !== p)) return no("膽量夠了，別人的情報傳到你面前時可以用");
      if (u.w === "flow" && !(ms.step === "pass" && F.at !== p)) return no("膽量夠了，情報在別人面前時可以用");
      if (u.w === "pass" && ms.step !== "pass") return no("膽量夠了，情報傳遞中可以用");
      var ch = ms.char[p], H = ms.hand[p], live = this.living(ms), others = live.filter(function (q) { return q !== p; });
      if (F && F.seal && F.from !== p && (ch === "pianist" || ch === "captain" || ch === "butler" || ch === "dancer")) return no("這是掛號信，不能改變");
      if (ch === "nightingale" && H.length < 2) return no("手牌要有 2 張以上");
      if (ch === "pianist" && !H.length) return no("沒有手牌可以換");
      if (ch === "dancer" && this.forced(ms)) return no("他本來就一定要收");
      if (ch === "decoder" && (F.m === "wen" || F.open)) return no("這份情報大家已經看得到了");
      if (ch === "driver") { if (live.length < 3) return no("只剩兩個人，不能用"); r.targets = others.filter(function (q) { return q !== ms.lockT; }); }
      if (ch === "captain") r.targets = live.filter(function (q) { return q !== F.from && q !== F.at && q !== ms.ban; });
      if (ch === "shopkeeper") r.targets = others.filter(function (q) { return ms.hand[q].length; });
      if (ch === "reporter" || ch === "priest") r.targets = others.filter(function (q) { return !self.isOpen(ms, q); });
      if (ch === "tailor" || ch === "actress") { if (!this.count(ms, p, "K")) return no("你面前沒有假情報"); }
      if (ch === "chief") { if (!H.some(function (x) { return has(x.c, "K"); })) return no("沒有黑色手牌"); r.targets = others.filter(function (q) { return H.some(function (x) { return has(x.c, "K") && !self.fills(ms, q, x.c); }); }); }
      if (ch === "tailor") { var wf = this.worstFake(ms, p); r.targets = others.filter(function (q) { return !self.fills(ms, q, wf.c); }); }
      if (ch === "doctor") {
        r.intel = [];
        live.forEach(function (q) { ms.intel[q].forEach(function (x) { if (has(x.c, "K")) r.intel.push({ p: q, id: x.id, c: x.c, f: x.f }); }); });
        if (!r.intel.length) return no("現在沒有人有假情報");
      }
      if (ch === "blackcat" || ch === "gardener") {
        r.intel = [];
        live.forEach(function (q) {
          if (ch === "blackcat" && (q === p || ms.intel[q].length <= ms.intel[p].length)) return;
          ms.intel[q].forEach(function (x) { if (isTrue(x.c) && !(ch === "blackcat" && self.fills(ms, p, x.c))) r.intel.push({ p: q, id: x.id, c: x.c, f: x.f }); });
        });
        if (!r.intel.length) return no("現在沒有可以選的情報");
      }
      if (r.targets && !r.targets.length) return no("現在沒有可以選的玩家");
      r.ok = true;
      return r;
    },
    // 情報剛被收下的那一刻：誰可以馬上用絕招（fix 是不用再選的東西）
    reactInfo: function (ms, p, r, no) {
      var R = ms.react, ch = ms.char[p], u = FS_CHARS[ch].u, self = this;
      if (!R || (R.no && R.no[p]) || !ms.alive[p]) return no("這次不用");
      if (u.r === "fake") {
        if (R.by !== p || !has(R.c, "K") || !this.count(ms, p, "K")) return no("自己剛收下假情報時可以用");
        if (ch === "tailor") { var wf = this.worstFake(ms, p); r.targets = this.living(ms).filter(function (q) { return q !== p && !self.fills(ms, q, wf.c); }); if (!r.targets.length) return no("現在沒有可以選的玩家"); }
      } else {
        if (R.by === p || !isTrue(R.c) || !ms.alive[R.by]) return no("別人剛收下真情報時可以用");
        if (ch === "chief") {
          if (!ms.hand[p].some(function (x) { return has(x.c, "K") && !self.fills(ms, R.by, x.c); })) return no("沒有可以用的黑色手牌");
          r.targets = [R.by]; r.fix = { target: R.by };
        } else {
          var it = ms.intel[R.by].filter(function (x) { return x.id === R.id; })[0];
          if (!it || (ch === "blackcat" && (ms.intel[R.by].length <= ms.intel[p].length || this.fills(ms, p, it.c)))) return no("這張不能拿");
          r.intel = [{ p: R.by, id: it.id, c: it.c, f: it.f }]; r.fix = { intel: it.id };
        }
      }
      r.ok = true;
      return r;
    },
    // 有人能馬上用絕招，就停一下讓他決定；都不用了才接著檢查死亡、換下一位
    openReact: function (room, by, card, rest) {
      var ms = room.ms, self = this, W = this.paceOf(room), think = room.think("fsReact"), real;
      ms.step = "react"; ms.react = { by: by, id: card.id, c: card.c, no: {}, rest: rest, who: [] };
      if (has(card.c, "K")) (ms.saved = ms.saved || {})[by] = 1;
      ms.react.who = this.living(ms).filter(function (p) { return self.ultInfo(ms, p).ok; });
      if (!ms.react.who.length) return this.reactEnd(room);
      real = ms.react.who.filter(function (p) { return !isBot(p) && !gone(room, p); });
      ms.reactSeq = (ms.reactSeq || 0) + 1;
      if (real.length < ms.react.who.length) room.later(Math.min(think, real.length ? W.cut * 1000 - 900 : 9000), "fs_react", ms.reactSeq);
      room.setTimer(real.length ? W.cut * 1000 : Math.min(think, 9000) + 900, real.length ? "p_react" : "p_react_bot");
    },
    reactNext: function (room) {
      var ms = room.ms, self = this, R = ms.react;
      R.who = R.who.filter(function (p) { return self.ultInfo(ms, p).ok; });
      if (!R.who.length) return this.reactEnd(room);
    },
    reactEnd: function (room) {
      var ms = room.ms, rest = ms.react.rest;
      ms.react = null; ms.step = "after"; room.clearTimer();
      return this.afterIntel(room, rest);
    },
    ult: function (room, pid, d) {
      var ms = room.ms, ch = ms.char[pid], u = (FS_CHARS[ch] || {}).u, I = this.ultInfo(ms, pid), F = ms.flow, self = this;
      if (!I.ok) fail(I.why || "現在不能用絕招");
      var t = d.target != null ? String(d.target) : null, card = null, it = null;
      if (I.targets && I.targets.indexOf(t) < 0) fail("選一位可以選的玩家");
      if (I.intel) { it = I.intel.filter(function (x) { return x.id === String(d.intel); })[0]; if (!it) fail("選一張情報"); }
      if (u.p.indexOf("card") >= 0 || u.p.indexOf("cardK") >= 0) {
        card = ms.hand[pid][this.cardIdx(ms, pid, d.card)];
        if (!card || (u.p.indexOf("cardK") >= 0 && !has(card.c, "K"))) fail("選一張可以用的手牌");
        if (ch === "chief" && this.fills(ms, t, card.c)) fail("這張會讓他有一種顏色湊滿 3 張，換一張或換一個人");
      }
      var fac = String(d.fac || "");
      if (ch === "reporter" && (!FS_ID[fac] || (ms.teams && fac === "G"))) fail("選一個身分");
      this.addNerve(ms, pid, -u.c); ms.used[pid].ult = ms.turnNo;
      var who = this.nm(ms, pid) + "（" + FS_CHARS[ch].n + "・絕招「" + u.n + "」）", tell = function (text, to) { self.say(room, who + text, { by: pid, to: to || null, kind: "ult" }); if (to && u.w === "turn") self.hurtBy(ms, to, pid); ms.ultShow = { by: pid, t: to || null, ch: ch, text: text, seq: ms.last.seq }; };
      function takeIntel(q, id) { var arr = ms.intel[q], i = arr.findIndex(function (x) { return x.id === id; }); return arr.splice(i, 1)[0]; }
      function myFake() { return self.worstFake(ms, pid).id; }
      var st0 = this.stOf(ms, pid);
      switch (ch) {
        case "nightingale": ms.encore = true; tell("這回合要傳兩份情報"); break;
        case "postman": ms.seal = true; tell("這回合的情報是掛號信，不能被攔截或改變"); break;
        case "driver": ms.ban = t; this.draw(room, pid, 1); tell("摸 1 張牌，這回合不讓 " + this.nm(ms, t) + " 接收情報", t); break;
        case "student":
          this.living(ms).forEach(function (q) { if (q !== pid) self.discardRandom(ms, q, 1); });
          this.draw(room, pid, 1); tell("其他玩家各棄 1 張手牌，自己摸 1 張牌"); break;
        case "doctor": this.add1(st0.mend, it.p); ms.dis.push(takeIntel(it.p, it.id)); tell("燒掉 " + this.nm(ms, it.p) + " 面前的一張假情報", it.p); break;
        case "gardener": ms.dis.push(takeIntel(it.p, it.id)); tell("燒掉 " + this.nm(ms, it.p) + " 面前的一張" + FS_COL[it.c] + "情報", it.p); break;
        case "blackcat": { st0.steal++; var st = takeIntel(it.p, it.id); tell("把 " + this.nm(ms, it.p) + " 面前的一張" + FS_COL[it.c] + "情報拿到自己面前", it.p); this.gain(room, pid, st); break; }
        case "tailor": { this.add1(st0.mend, pid); var mv = takeIntel(pid, myFake()); tell("把一張" + FS_COL[mv.c] + (mv.c === "K" ? "" : "情報") + "移到 " + this.nm(ms, t) + " 面前", t); this.gain(room, t, mv); break; }
        case "chief": st0.fake++; ms.hand[pid].splice(ms.hand[pid].indexOf(card), 1); this.draw(room, pid, 1); tell("把一張" + FS_COL[card.c] + (card.c === "K" ? "" : "情報") + "放到 " + this.nm(ms, t) + " 面前，再摸 1 張牌", t); this.gain(room, t, card); break;
        case "actress": this.add1(st0.mend, pid); ms.dis.push(takeIntel(pid, myFake())); tell("燒掉自己面前的一張假情報"); break;
        case "priest": ms.secret[pid].push({ t: t, know: ms.id[t] }); this.draw(room, pid, 1); tell("偷看了 " + this.nm(ms, t) + " 的身分，摸 1 張牌", t); break;
        case "reporter":
          if (ms.id[t] === fac) { st0.scoop++; ms.open = ms.open || {}; ms.open[t] = 1; tell("猜 " + this.nm(ms, t) + " 是" + FS_ID[fac] + "，猜中了！他的身分公開，棄 2 張牌", t); this.discardRandom(ms, t, 2); this.draw(room, pid, 2); bannerOf(room, "頭條！", this.nm(ms, t) + " 是" + FS_ID[fac]); }
          else { tell("猜 " + this.nm(ms, t) + " 是" + FS_ID[fac] + "，猜錯了，自己棄 1 張牌", t); this.discardRandom(ms, pid, 1); }
          break;
        case "shopkeeper":
          tell("打開 " + this.nm(ms, t) + " 的手牌，準備挑一張拿走", t);
          ms.look = { by: pid, t: t }; ms.step = "look";
          return this.timerFor(room, pid, "look", "p_look");
        case "decoder": this.saw(ms, pid); F.open = true; this.draw(room, pid, 1); tell("翻開了這份情報：" + FS_COL[F.card.c] + "（" + FS_FUNC[F.card.f].n + "），摸 1 張牌"); break;
        case "dancer": F.must = F.at; tell(this.nm(ms, F.at) + " 一定要接收這份情報", F.at); break;
        case "captain": (F.mv = F.mv || {})[pid] = 1; F.at = t; F.hops++; F.must = null; this.draw(room, pid, 1); tell("摸 1 張牌，把情報移到 " + this.nm(ms, t) + " 面前", t); this.timerFor(room, t, "pass", "p_pass"); this.arrived(room); return;
        case "butler": F.at = F.from; F.hops++; F.must = null; this.draw(room, pid, 1); tell("摸 1 張牌，把情報退還給 " + this.nm(ms, F.from) + "，他一定要收", F.from); this.timerFor(room, F.from, "pass", "p_pass"); this.arrived(room); return;
        case "pianist": {
          var old = F.card;
          ms.hand[pid].splice(ms.hand[pid].indexOf(card), 1); ms.hand[pid].push(old);
          F.card = card; F.swap = pid; F.open = false; F.seen = {}; F.seen[pid] = 1;
          tell("換掉了面前的情報，再往下傳" + (F.m === "wen" ? "（現在是" + FS_COL[card.c] + "・" + FS_FUNC[card.f].n + "）" : ""));
          return this.moveOn(room, true);
        }
      }
      if (this.checkEnd(room)) return;
      if (ms.step === "react") return this.reactNext(room);
      if (ms.step === "pass" && ms.flow) this.timerFor(room, ms.flow.at, "pass", "p_pass");
    },
    // 掌櫃盤點：看過手牌後挑一張
    lookTake: function (room, pid, d) {
      var ms = room.ms, L = ms.look, t = L.t, i = this.cardIdx(ms, t, d.card);
      if (i < 0) fail("沒有這張牌");
      ms.hand[pid].push(ms.hand[t].splice(i, 1)[0]);
      ms.look = null; ms.step = "play";
      this.say(room, this.nm(ms, pid) + "（掌櫃・盤點）從 " + this.nm(ms, t) + " 手上拿走一張牌", { by: pid, to: t, kind: "ult" });
      return this.resume(room);
    },
    forced: function (ms) { var F = ms.flow; return F.at === F.from || F.at === ms.lockT || F.must === F.at; },
    send: function (room, pid, d) {
      var ms = room.ms, card = this.takeCard(ms, pid, d.card), m = card.m, dir = 1, tgt = null;
      try {
        if (d.zhi && card.m !== "zhi") { if (ms.char[pid] !== "postman") fail("只有郵差能改成直達"); m = "zhi"; }
        if (m === "zhi") { tgt = String(d.target); if (!ms.alive[tgt] || tgt === pid) fail("直達要選一位其他玩家"); if (tgt === ms.ban) fail("他這回合不能接收情報"); }
        if (d.dir === -1 || d.dir === "-1") { if (ms.char[pid] !== "driver") fail("只有車夫能選方向"); dir = -1; }
      } catch (e) { ms.hand[pid].push(card); throw e; }
      ms.flow = { card: card, from: pid, m: m, dir: dir, at: m === "zhi" ? tgt : this.nextOpen(ms, pid, dir), to: tgt, seen: {}, hops: 0, must: null, seal: !!ms.seal };
      ms.flow.seen[pid] = 1;
      ms.step = "pass";
      this.say(room, this.nm(ms, pid) + " 用" + FS_METHOD[m] + "傳出一份情報" + (m === "wen" ? "（" + FS_COL[card.c] + "・" + FS_FUNC[card.f].n + "）" : "") + (m !== card.m ? "（郵差・快遞改成直達）" : dir < 0 ? "（車夫・繞路往上家）" : "") + "，傳到 " + this.nm(ms, ms.flow.at), { by: pid, to: ms.flow.at, m: m, card: m === "wen" ? card : null, kind: "send" });
      this.timerFor(room, ms.flow.at, "pass", "p_pass");
      this.arrived(room);
    },
    // 情報往下一個人（skipped：被跳過或退回，不算拒收）
    moveOn: function (room, skipped) {
      var ms = room.ms, F = ms.flow;
      if (!skipped) { if (F.m === "wen" || F.open) this.seeTake(ms, F.at, F.card.c, false); else this.obsOf(ms, F.at).d++; } // 大家都看得到他不收
      F.hops++; F.must = null;
      if (F.m === "zhi") { F.at = F.from; }
      else {
        F.at = this.nextOpen(ms, F.at, F.dir);
        if (F.hops > ms.order.length * 3) F.at = F.from;
      }
      if (F.at === F.from && !skipped && !F.swap) this.stOf(ms, F.from).loop++;
      if (F.at === F.from && !skipped) this.say(room, "情報回到 " + this.nm(ms, F.from) + " 面前，他一定要接收");
      else this.say(room, "情報傳到 " + this.nm(ms, F.at));
      this.timerFor(room, F.at, "pass", "p_pass");
      this.arrived(room);
    },
    accept: function (room, pid) {
      var ms = room.ms, F = ms.flow, card = F.card, self = this, own = F.at !== pid || !this.forced(ms);
      if (own) { if (F.m === "wen" || F.open) this.seeTake(ms, pid, card.c, true); else if (F.at === pid) this.obsOf(ms, pid).a++; }
      if (!F.swap) this.seeSend(ms, F.from, F.m, card.c);
      var src = F.swap || F.from; // 內容是誰決定的（被換過就算換的人）
      if (has(card.c, "K") && src !== pid) { this.hurtBy(ms, pid, src); this.stOf(ms, src).fake++; }
      if (F.from !== pid) {
        if (F.m === "mi") this.stOf(ms, pid).mi++;
        if (!F.swap) { var sf = this.stOf(ms, F.from); sf.sent++; this.add1(sf.to, pid); if (F.m === "wen") sf.wen++; if (F.m === "zhi" && F.to === pid) sf.zhi++; }
      }
      Object.keys(F.mv || {}).forEach(function (q) { if (q !== pid) self.add1(self.stOf(ms, q).move, pid); });
      ms.flow = null; ms.step = "after"; ms.saved = null; ms.take = { by: pid, from: F.from, card: { f: card.f, c: card.c, m: card.m }, n: ms.turnNo };
      room.clearTimer();
      this.say(room, this.nm(ms, pid) + " 接收了情報：" + FS_COL[card.c] + "（" + FS_FUNC[card.f].n + "）", { by: pid, c: card.c, card: card, kind: "accept" });
      this.gain(room, pid, card);
      if (F.from !== pid && ms.char[F.from] === "dancer" && ms.alive[F.from]) { this.draw(room, F.from, 1); this.say(room, this.nm(ms, F.from) + "（舞女・謝禮）情報被收下，摸 1 張牌", { by: F.from, kind: "skill" }); }
      if (ms.char[pid] === "shopkeeper" && isTrue(card.c)) { this.draw(room, pid, 1); this.say(room, this.nm(ms, pid) + "（掌櫃・記帳）收到" + FS_COL[card.c] + "情報，摸 1 張牌", { by: pid, kind: "skill" }); }
      if (F.m === "wen" && ms.char[F.from] === "student" && ms.alive[F.from]) { this.draw(room, F.from, 1); this.say(room, this.nm(ms, F.from) + "（學生・傳單）文本被接收，摸 1 張牌", { by: F.from, kind: "skill" }); }
      ms.afterTurn = true;
      if (this.checkEnd(room)) return; // 先看有沒有人獲勝，再看有沒有人死亡
      return this.openReact(room, pid, card, [pid]);
    },
    // 收情報之後：檢查死亡（醫生可以救）、勝利，然後換下一位
    afterIntel: function (room, who) {
      var ms = room.ms, self = this;
      if (this.checkEnd(room)) return; // 同時湊滿三張自己的顏色和三張假情報：算獲勝
      var dying = who.filter(function (p) { return ms.alive[p] && self.count(ms, p, "K") >= 3; });
      if (dying.length) {
        var p = dying[0];
        if ((ms.char[p] === "actress" || ms.char[p] === "tailor") && !(ms.saved && ms.saved[p])) return this.openReact(room, p, { id: "", c: "K" }, who); // 自己救自己
        var doc = ms.order.filter(function (q) { return ms.alive[q] && ms.char[q] === "doctor" && self.nerve(ms, q) >= FS_CHARS.doctor.u.c && !(ms.noSave && ms.noSave[p] === ms.turnNo); })[0];
        if (doc) {
          ms.step = "rescue"; ms.rescue = { p: p, doc: doc, rest: who };
          if (isBot(doc) || gone(room, doc)) { ms.rescue.bot = true; room.setTimer(room.think("fsPass"), "p_rescue_bot"); }
          else room.setTimer(this.paceOf(room).rescue * 1000, "p_rescue");
          return;
        }
        this.kill(room, p);
        if (this.checkEnd(room)) return;
        return this.afterIntel(room, who);
      }
      if (this.checkEnd(room)) return;
      if (ms.rumorBack) { ms.rumorBack = null; if (!ms.alive[ms.turn]) return this.endTurn(room); ms.step = "play"; return this.resume(room); }
      return this.endTurn(room);
    },
    rescue: function (room, pid, yes) {
      var ms = room.ms, R = ms.rescue;
      if (ms.step !== "rescue" || R.doc !== pid) fail("現在不能急救");
      ms.step = "after"; ms.rescue = null;
      if (yes) {
        this.addNerve(ms, pid, -FS_CHARS.doctor.u.c);
        var arr = ms.intel[R.p], bi = -1;
        var wk = this.worstFake(ms, R.p); arr.forEach(function (x, k) { if (wk && x.id === wk.id) bi = k; });
        if (bi >= 0) ms.dis.push(arr.splice(bi, 1)[0]);
        this.say(room, this.nm(ms, pid) + "（醫生・絕招「急救」）燒掉 " + this.nm(ms, R.p) + " 的一張假情報，把他救了回來", { by: pid, to: R.p, kind: "ult" });
      } else { ms.noSave = ms.noSave || {}; ms.noSave[R.p] = ms.turnNo; this.kill(room, R.p); }
      if (this.checkEnd(room)) return;
      return this.afterIntel(room, R.rest);
    },
    kill: function (room, p) {
      var ms = room.ms;
      ms.alive[p] = false;
      this.say(room, this.nm(ms, p) + " 收到 3 張假情報，死亡了。身分是" + FS_ID[ms.id[p]], { by: p, kind: "death" });
      bannerOf(room, this.nm(ms, p) + " 死亡", "身分是" + FS_ID[ms.id[p]]);
      ms.dis = ms.dis.concat(ms.hand[p]);
      ms.hand[p] = [];
      ms.dis = ms.dis.concat(ms.intel[p]); ms.intel[p] = [];
    },
    // 神秘人的任務（跟著角色走）完成了沒有
    misDone: function (ms, p) {
      var ch = ms.char[p], n = ms.order.length, self = this;
      if (ms.id[p] !== "G" || !ch) return false;
      var x = fsNeed(ch, n), y = fsOwn(ch, n), S = this.stOf(ms, p), mine = ms.endCheck === p; // mine：他自己的回合剛結束
      switch (ch) {
        case "nightingale": return S.sent >= x;
        case "pianist": return S.mi >= x;
        case "blackcat": return S.steal >= x;
        case "captain": return this.nWho(S.move, y) >= x;
        case "gardener": return mine && ((ms.turns && ms.turns[p]) || 0) >= x && this.living(ms).every(function (q) { return self.count(ms, q, "R") < 2 && self.count(ms, q, "B") < 2; });
        case "tailor": return this.nWho(S.mend, y) >= x;
        case "postman": return S.zhi >= x;
        case "driver": return S.loop >= x;
        case "shopkeeper": return mine && ms.hand[p].length >= x;
        case "reporter": return S.scoop >= x && this.trueN(ms, p) >= y;
        case "doctor": return this.trueN(ms, p) >= x && ms.order.every(function (q) { return ms.alive[q]; });
        case "dancer": return this.nWho(S.to, y) >= x;
        case "butler": return mine && ((ms.turns && ms.turns[p]) || 0) >= x && ms.intel[p].length < 2;
        case "student": return S.wen >= x;
        case "decoder": return S.seen >= x;
        case "priest": return this.knownN(ms, p) >= x && this.trueN(ms, p) >= y;
        case "chief": return S.fake >= x;
        case "actress": return mine && S.edge >= x;
      }
      return false;
    },
    sixDone: function (ms, p) { return this.trueN(ms, p) >= fsTrue(ms.order.length) && !this.count(ms, p, "K"); },
    knownN: function (ms, p) { var d = {}; (ms.secret[p] || []).forEach(function (x) { if (x.know) d[x.t] = 1; }); return Object.keys(d).length; },
    // 勝利判定
    checkEnd: function (room) {
      var ms = room.ms, self = this, live = this.living(ms);
      var dead = ms.order.filter(function (p) { return !ms.alive[p]; });
      var win = null, why = "";
      ["R", "B"].forEach(function (f) {
        if (win) return;
        var c = f === "R" ? "R" : "B";
        var hit = ms.order.filter(function (p) { return ms.alive[p] && ms.id[p] === f && self.count(ms, p, c) >= 3; })[0];
        if (hit) { win = ms.order.filter(function (p) { return ms.id[p] === f; }); why = self.nm(ms, hit) + " 收齊 3 張" + FS_COL[c] + "情報，" + FS_ID[f] + "獲勝！"; }
      });
      if (!win) {
        var G = live.filter(function (p) { return ms.id[p] === "G" && (self.sixDone(ms, p) || self.misDone(ms, p)); });
        if (G.length) { // 同時完成的神秘人一起獲勝
          win = G; why = G.map(function (p) { return self.nm(ms, p) + " 是神秘人，" + (self.misDone(ms, p) ? "完成任務「" + FS_MISSIONS[ms.char[p]].n + "」：" + fsMission(ms.char[p], ms.order.length).d.replace(/就獲勝/, "") : "收集到 " + fsTrue(ms.order.length) + " 張真情報，而且沒有假情報！"); }).join("　");
        }
      }
      // 2 紅對 2 藍：對方整隊都死了，活著的這隊獲勝
      if (!win && ms.teams) {
        ["R", "B"].forEach(function (f) {
          if (win) return;
          var o = f === "R" ? "B" : "R";
          if (ms.order.every(function (q) { return ms.id[q] !== o || !ms.alive[q]; }) && live.some(function (q) { return ms.id[q] === f; })) { win = ms.order.filter(function (q) { return ms.id[q] === f; }); why = FS_ID[o] + "全部陣亡，" + FS_ID[f] + "獲勝！"; }
        });
      }
      if (!win && live.length <= 1) { win = live; why = live.length ? "只剩 " + this.nm(ms, live[0]) + " 活著" : "大家都死了"; }
      if (!win) return false;
      this.finish(room, win, why);
      return true;
    },
    finish: function (room, win, why) {
      var ms = room.ms, self = this;
      ms.step = "over"; ms.winners = win;
      this.say(room, why);
      ms.order.forEach(function (p) { if (!isBot(p) && room.player(p)) room.scores[p] = win.indexOf(p) >= 0 ? 1 : 0; });
      ms.final = {
        winners: win.map(function (p) { return self.nm(ms, p); }), unit: "", big: win.length ? win.map(function (p) { return self.nm(ms, p); }).join("、") : "沒有人", small: why,
        rank: ms.order.map(function (p) { return { name: self.nm(ms, p) + "（" + FS_ID[ms.id[p]] + (ms.id[p] === "G" && ms.char[p] ? "・" + FS_MISSIONS[ms.char[p]].n : "") + "）", score: win.indexOf(p) >= 0 ? "獲勝" : ms.alive[p] ? "" : "死亡" }; }),
      };
      room.clearTimer(); room.status = "ended";
      room.winnerId = win.filter(function (p) { return !isBot(p); })[0] || null;
    },
    endTurn: function (room) {
      var ms = room.ms, p = ms.turn;
      // 夜鶯安可：還有手牌就再傳一份
      if (ms.encore && ms.alive[p]) {
        ms.encore = false;
        if (ms.hand[p].length) {
          ms.step = "play"; ms.lockT = null; ms.flow = null;
          this.say(room, this.nm(ms, p) + "（夜鶯・安可）再傳出一份情報", { by: p, kind: "turn" });
          return this.timerFor(room, p, "play", "p_play");
        }
      }
      var S = this.stOf(ms, p); S.edge = this.count(ms, p, "K") >= 2 ? S.edge + 1 : 0; // 女伶的任務：連續幾次回合結束時都在危險邊緣
      ms.endCheck = p;
      if (ms.alive[p] && this.checkEnd(room)) return;
      ms.endCheck = null;
      return this.startTurn(room, this.next(ms, p, 1));
    },
    // 真偽莫辨：翻開存活人數張牌，從出牌的人開始每人挑一張收到面前
    startRumor: function (room, by) {
      var ms = room.ms, live = this.living(ms), cards = [];
      for (var i = 0; i < live.length; i++) { if (!ms.deck.length) { ms.deck = shuffle(ms.dis); ms.dis = []; } cards.push(ms.deck.pop()); }
      var order = [by], q = by;
      while (order.length < live.length) { q = this.next(ms, q, 1); order.push(q); }
      ms.rumor = { cards: cards, order: order, k: 0, got: [] };
      ms.step = "rumor"; ms.saved = null;
      this.say(room, "真偽莫辨：翻開 " + cards.length + " 張牌，從 " + this.nm(ms, by) + " 開始每人挑一張");
      this.timerFor(room, order[0], "rumor", "p_rumor");
    },
    rumorPick: function (room, pid, d) {
      var ms = room.ms, R = ms.rumor;
      if (ms.step !== "rumor" || R.order[R.k] !== pid) fail("還沒輪到你挑");
      var i = R.cards.findIndex(function (x) { return x.id === String(d.card); });
      if (i < 0) fail("沒有這張牌");
      var c = R.cards.splice(i, 1)[0];
      R.got.push(pid);
      this.say(room, this.nm(ms, pid) + " 挑了一張" + FS_COL[c.c]);
      this.gain(room, pid, c);
      R.k++;
      if (R.k < R.order.length) return this.timerFor(room, R.order[R.k], "rumor", "p_rumor");
      ms.rumor = null; ms.step = "after"; ms.rumorBack = true;
      return this.afterIntel(room, R.got);
    },
    // 輪到自己卻沒有牌可以傳：輸掉（死亡效果不會觸發）
    loseNoCard: function (room, p) {
      var ms = room.ms;
      ms.alive[p] = false;
      ms.dis = ms.dis.concat(ms.intel[p]); ms.intel[p] = [];
      this.say(room, this.nm(ms, p) + " 沒有牌可以傳出情報，輸了");
      if (this.checkEnd(room)) return;
      return this.endTurn(room);
    },
    // ── 電腦 ──
    // 電腦只用看得到的資訊：公開的身分、自己的試探紀錄、每個人面前的情報，還有大家傳過、收過、拒收過什麼
    lvOf: function (ms, b) { return FS_LV[(ms.botLv && ms.botLv[b]) || ms.lv] || FS_LV.hard; },
    tpOf: function (ms, b) { return FS_TEMPER[ms.temper && ms.temper[b]] || FS_PLAIN; },
    noise: function (ms, b) { return (Math.random() + Math.random() - 1) * this.lvOf(ms, b).noise; },
    // ── 公開紀錄：大家都看得到的行為 ──
    obsOf: function (ms, q) {
      ms.obs = ms.obs || {};
      return ms.obs[q] = ms.obs[q] || { s: { mi: { R: 0, B: 0, K: 0 }, zhi: { R: 0, B: 0, K: 0 }, wen: { R: 0, B: 0, K: 0 } }, a: 0, d: 0, L: { R: 0, B: 0, G: 0 } };
    },
    // 某種傳法傳出某種顏色的可能性，依傳的人是哪個陣營（雙色牌大約佔一成半，看兩種顏色的平均）
    sendOdds: function (f, m, c) {
      var t = FS_SENDS[m];
      function one(x) { return f === "G" ? t.G[x === "K" ? 1 : 0] : x === "K" ? t.T[2] : x === f ? t.T[0] : t.T[1]; }
      return c.length > 1 ? 0.14 * (one(c.charAt(0)) + one(c.charAt(1))) / 2 : 0.86 * one(c);
    },
    seeSend: function (ms, q, m, c) { var o = this.obsOf(ms, q), self = this; c.split("").forEach(function (x) { o.s[m][x] += 1 / c.length; }); ["R", "B", "G"].forEach(function (f) { o.L[f] += 0.8 * Math.log(self.sendOdds(f, m, c)); }); },
    // 看得到內容時收下或拒收，會洩漏他想要什麼顏色
    seeTake: function (ms, q, c, yes) {
      var o = this.obsOf(ms, q);
      ["R", "B", "G"].forEach(function (f) {
        function one(x) { return x === "K" ? (f === "G" ? 0.15 : 0.05) : f === "G" ? 0.45 : x === f ? 0.88 : 0.3; }
        var p = c.length === 1 ? one(c) : has(c, "K") ? 0.04 + 0.5 * one(c.charAt(0)) : Math.max(one("R"), one("B"));
        o.L[f] += 0.8 * Math.log(yes ? p : 1 - p);
      });
    },
    // 記仇：誰讓我收到假情報、鎖定我、對我放絕招
    hurtBy: function (ms, b, q) { if (!q || q === b) return; ms.grudge = ms.grudge || {}; var g = ms.grudge[b] = ms.grudge[b] || {}; g[q] = Math.min(3, (g[q] || 0) + 1); },
    // ── 猜身分 ──
    // 只計算、不改變局面的時候，同樣的推測只算一次
    frozen: function (fn) { var old = this.memo; this.memo = {}; try { return fn(); } finally { this.memo = old; } },
    botGuess: function (ms, b, q) {
      var m = this.memo, k = b + "|" + q;
      return m ? m[k] || (m[k] = this.guess0(ms, b, q)) : this.guess0(ms, b, q);
    },
    guess0: function (ms, b, q) {
      var out = { R: 0, B: 0, G: 0 }, self = this, F3 = ["R", "B", "G"], lv = this.lvOf(ms, b);
      if (q === b || this.isOpen(ms, q)) { out[ms.id[q]] = 1; return out; }
      var left = { R: 0, B: 0, G: 0 }, sp = ms.split || FS_SPLIT[ms.order.length];
      F3.forEach(function (f, k) { left[f] = sp[k]; });
      ms.order.forEach(function (o) { if (o === b || self.isOpen(ms, o)) left[ms.id[o]]--; });
      ["R", "B"].forEach(function (f) { left[f] *= 1 + (lv.read ? 0.25 : 0.9) * self.count(ms, q, f); });
      if (lv.read && ms.obs && ms.obs[q]) { var L = ms.obs[q].L, top = Math.max(L.R, L.B, L.G); F3.forEach(function (f) { left[f] *= Math.exp(lv.read * Math.max(-4, L[f] - top)); }); }
      (ms.secret[b] || []).forEach(function (x) {
        if (x.t !== q || (x.fg && lv.forget)) return;
        if (x.know) { F3.forEach(function (f) { if (f !== x.know) left[f] = 0; }); return; }
        if (x.b) return; // 管家騙得過試探
        F3.forEach(function (f, k) { if ((x.pe.charAt(k) === "d") !== (x.res === "draw")) left[f] = 0; });
      });
      var sum = left.R + left.B + left.G;
      if (sum <= 0) return { R: 1 / 3, B: 1 / 3, G: 1 / 3 };
      F3.forEach(function (f) { out[f] = Math.max(0, left[f]) / sum; });
      return out;
    },
    // 這個人是對手的可能性（神秘人沒有隊友）；記仇的人會把得罪過自己的人看得更像對手
    foe: function (ms, b, q) {
      if (q === b) return 0;
      var v = ms.id[b] === "G" ? 1 : 1 - this.botGuess(ms, b, q)[ms.id[b]], gr = this.grudgeOf(ms, b, q);
      return Math.min(1, v + gr * 0.6);
    },
    // 有多氣這個人：越像隊友越不計較，有七成把握是隊友就完全不計較
    grudgeOf: function (ms, b, q) {
      var n = (ms.grudge && ms.grudge[b] && ms.grudge[b][q]) || 0, my = ms.id[b], g = n && this.tpOf(ms, b).g;
      if (!g) return 0;
      return n * g * (my === "G" ? 1 : Math.max(0, 1 - Math.max(0, this.botGuess(ms, b, q)[my] - 0.3) / 0.4));
    },
    coolDown: function (ms, b) { var g = ms.grudge && ms.grudge[b]; if (g) Object.keys(g).forEach(function (q) { g[q] *= 0.6; if (g[q] < 0.25) delete g[q]; }); },
    // 快要湊齊 3 張的對手
    threat: function (ms, b) {
      var self = this, best = null;
      this.living(ms).forEach(function (q) {
        if (q === b) return;
        var g = self.botGuess(ms, b, q);
        ["R", "B"].forEach(function (c) {
          if (c === ms.id[b] || self.count(ms, q, c) < 2) return;
          if (g[c] >= 0.34 && (!best || g[c] > best.v)) best = { q: q, c: c, v: g[c] };
        });
      });
      return best;
    },
    // 想讓誰收假情報：從最好的開始排
    prey: function (ms, b, list) {
      var self = this;
      return list.map(function (q) { return { q: q, v: self.valOf(ms, b, q, "K") + self.foe(ms, b, q) * 0.3 + self.noise(ms, b) + Math.random() * 0.05 }; }).sort(function (x, y) { return y.v - x.v; }).map(function (x) { return x.q; });
    },
    // ── 神秘人的任務：再前進一步值多少（最後一步等於贏） ──
    misLeft: function (ms, b) {
      var ch = ms.char[b], n = ms.order.length, S = this.stOf(ms, b), y = fsOwn(ch, n);
      var cur = { nightingale: S.sent, pianist: S.mi, blackcat: S.steal, captain: this.nWho(S.move, y), tailor: this.nWho(S.mend, y), postman: S.zhi, driver: S.loop, reporter: S.scoop, student: S.wen, decoder: S.seen, priest: this.knownN(ms, b), chief: S.fake, actress: S.edge, dancer: this.nWho(S.to, y) }[ch];
      return cur == null ? 99 : fsNeed(ch, n) - cur;
    },
    misStep: function (ms, b) { var l = this.misLeft(ms, b); return l > 90 ? 0 : l <= 1 ? 3 : 0.45 + 0.5 / l; },
    isMis: function (ms, b, ch) { return ms.id[b] === "G" && ms.char[b] === ch; },
    // 這份情報最後由 q 收下，對 b 的任務有沒有幫助
    misFlow: function (ms, b, F, q, c) {
      var v = ms.id[b] === "G" ? this.misOf(ms, b, F, q, c) : 0, self = this;
      // 高手會防：很像神秘人、任務又快完成的人，不要幫他（角色和做過的事大家都看得到）
      if (this.lvOf(ms, b).read) this.suspects(ms, b).forEach(function (x) { v -= x.g * 0.7 * self.misOf(ms, x.q, F, q, c); });
      return v;
    },
    suspects: function (ms, b) {
      var self = this, m = this.memo, k = "s" + b;
      if (m && m[k]) return m[k];
      var L = this.living(ms).filter(function (q) { return q !== b && ms.char[q] && self.misLeft(ms, q) <= 2; }).map(function (q) { return { q: q, g: self.botGuess(ms, b, q).G }; }).filter(function (x) { return x.g >= 0.45; });
      if (m) m[k] = L;
      return L;
    },
    misOf: function (ms, b, F, q, c) {
      var own = F.from === b && !F.swap, ch = ms.char[b], ok = false;
      if (ch === "nightingale") ok = own && q !== b;
      if (ch === "pianist") ok = q === b && F.m === "mi" && F.from !== b;
      if (ch === "captain") ok = !!(F.mv && F.mv[b]) && q !== b && (this.stOf(ms, b).move[q] || 0) < fsOwn(ch, ms.order.length);
      if (ch === "postman") ok = own && F.m === "zhi" && q === F.to;
      if (ch === "driver") ok = own && q === b;
      if (ch === "student") ok = own && F.m === "wen" && q !== b;
      if (ch === "dancer") ok = own && q !== b && (this.stOf(ms, b).to[q] || 0) < fsOwn(ch, ms.order.length);
      if (ch === "chief") ok = (F.swap || F.from) === b && q !== b && has(c, "K");
      return ok ? this.misStep(ms, b) : 0;
    },
    // ── 一張情報落在誰面前，對電腦有多好（正數是好事，3 分左右等於贏，-5 等於出局） ──
    selfVal: function (ms, b, c) {
      var my = ms.id[b], self = this;
      if (c.length > 1) { // 雙色：兩種顏色都算；能贏就不怕假情報
        var v1 = this.selfVal(ms, b, c.charAt(0)), v2 = this.selfVal(ms, b, c.charAt(1));
        return v1 >= 3 || v2 >= 3 ? 3 : my === "G" && c === "RB" ? Math.max(v1, v2) : v1 + v2;
      }
      var k = this.count(ms, b, "K"), n = ms.intel[b].length, t = this.trueN(ms, b), ch = my === "G" ? ms.char[b] : null, x = ch ? fsNeed(ch, ms.order.length) : 0;
      if (c === "K") {
        if (ch === "actress" && k < 2) return 1.1; // 任務要留著 2 張假情報
        var fix = (ms.char[b] === "actress" || ms.char[b] === "tailor") && this.nerve(ms, b) + 1 >= FS_CHARS[ms.char[b]].u.c; // 收下的那一刻還能處理掉
        if (k >= 2) return fix ? -0.8 : ms.hand[b].some(function (h) { return h.f === "burn"; }) ? -2 : -5;
        return (k ? (fix ? -0.8 : -1.6) : -0.4) - (ch === "butler" ? 0.5 : 0);
      }
      if (c === my) { var m = this.count(ms, b, c); return m >= 2 ? 3 : m ? 0.95 : 0.6; }
      if (my !== "G") return 0.04; // 拿走對手的顏色，也算一點防守
      if (t + 1 >= fsTrue(ms.order.length) && !k) return 3;
      if (ch === "doctor") return t + 1 >= x && ms.order.every(function (q) { return ms.alive[q]; }) ? 3 : 0.7;
      if (ch === "reporter" || ch === "priest") { var yn = fsOwn(ch, ms.order.length); if (t < yn) return t + 1 >= yn && this.misLeft(ms, b) <= 0 ? 3 : 0.7; }
      if (ch === "butler") return n ? -1.2 : -0.5;
      if (ch === "gardener" && self.count(ms, b, c)) return -0.3;
      return 0.1 + (k ? 0.04 : 0.1) * t;
    },
    valOf: function (ms, b, q, c) {
      if (q === b) return this.selfVal(ms, b, c);
      if (c.length > 1) return this.valOf(ms, b, q, c.charAt(0)) + this.valOf(ms, b, q, c.charAt(1));
      var my = ms.id[b], g = this.botGuess(ms, b, q), k = this.count(ms, q, "K"), tp = this.tpOf(ms, b);
      function gain(n) { return n >= 2 ? 3 : n ? 0.85 : 0.5; }
      if (c === "K") {
        var hurt = (k >= 2 ? (ms.teams ? 1.6 : 0.9) : k ? 0.55 : 0.32) * this.lvOf(ms, b).dark * (ms.order.length === 3 ? 0.65 : 1), gr = this.grudgeOf(ms, b, q) * 1.2;
        if (my !== "G") return (1 - g[my]) * hurt - g[my] * hurt * 1.6 * tp.a + gr;
        if (ms.char[b] === "doctor" && k >= 2) return -0.6; // 有人死亡，任務就做不成
        return gr + 0.1 + (k >= 2 ? 0.3 : 0);
      }
      var n = this.count(ms, q, c);
      if (c === my) return g[my] * gain(n) * tp.a - (1 - g[my]) * 0.12;
      return -g[c] * (n >= 2 ? 3 : n ? 0.8 : 0.4) - g.G * (this.trueN(ms, q) + 2 >= fsTrue(ms.order.length) && !k ? 0.8 : 0.06) - (this.isMis(ms, b, "gardener") && n ? 0.35 : 0);
    },
    // 傳遞中的情報是什麼顏色的機率
    odds: function (ms, b, F) {
      var p = {};
      if (this.known(F, b)) { p[F.card.c] = 1; return p; }
      if (F.swap) return { R: 0.2, B: 0.2, K: 0.6 };
      var self = this, g = this.botGuess(ms, b, F.from), lv = this.lvOf(ms, b), o = ms.obs && ms.obs[F.from], t = 0;
      FS_CS.forEach(function (c) {
        p[c] = 0; ["R", "B", "G"].forEach(function (f) { p[c] += g[f] * self.sendOdds(f, F.m, c); });
        // 高手會記得這個人以前用同一種傳法傳過什麼
        if (lv.read && o) p[c] = p[c] * 3 + (c.length === 1 ? o.s[F.m][c] * 0.86 : 0);
        t += p[c];
      });
      FS_CS.forEach(function (c) { p[c] /= t; });
      return p;
    },
    pFake: function (p) { return (p.K || 0) + (p.RK || 0) + (p.BK || 0); },
    // 別人會不會收：看得到就看顏色，看不到就看他平常敢不敢收
    pTake: function (ms, b, q, F, c, vis, last) {
      if (q === (F.lock || ms.lockT) || F.must === q) return 1;
      if (q === b) return this.selfVal(ms, b, c) + this.misFlow(ms, b, F, b, c) > 0.15 ? 0.9 : 0.05;
      var g = this.botGuess(ms, b, q), self = this;
      if (vis) {
        var one = function (x) { return x === "K" ? 0.04 + g.G * 0.1 : g[x] * (self.count(ms, q, x) >= 2 ? 0.98 : 0.88) + (1 - g[x]) * 0.22; };
        return c.length === 1 ? one(c) : has(c, "K") ? (this.count(ms, q, c.charAt(0)) >= 2 ? one(c.charAt(0)) : 0.4 * one(c.charAt(0))) : Math.max(one("R"), one("B"));
      }
      var base = F.m === "zhi" ? 0.15 : 0.22, o = this.lvOf(ms, b).read && ms.obs && ms.obs[q], v = o ? (o.a + base * 5) / (o.a + o.d + 5) : base;
      // 傳的人只差一張：大家會想收下來擋
      if (F.m !== "zhi" && (this.count(ms, F.from, "R") >= 2 || this.count(ms, F.from, "B") >= 2)) v += last ? 0.35 : 0.15;
      return this.count(ms, q, "K") >= 2 ? v * 0.25 : v;
    },
    // 從 start 開始傳下去，最後落在誰面前的期望值
    flowEV: function (ms, b, F, start, c) {
      var ev = 0, rem = 1, q = start, vis = F.m === "wen" || !!F.open, n = 0;
      while (q !== F.from && n++ < 9) {
        var nx = F.m === "zhi" ? F.from : this.nextOpen(ms, q, F.dir), p = this.pTake(ms, b, q, F, c, vis, nx === F.from);
        ev += rem * p * (this.valOf(ms, b, q, c) + this.misFlow(ms, b, F, q, c)); rem *= 1 - p; q = nx;
        if (rem < 0.01) return ev;
      }
      return ev + rem * (this.valOf(ms, b, F.from, c) + this.misFlow(ms, b, F, F.from, c));
    },
    mix: function (p, fn) { return Object.keys(p).reduce(function (t, c) { return t + (p[c] ? p[c] * fn(c) : 0); }, 0); },
    // 同一份情報，換個條件再算一次
    alt: function (F, o) { var r = { from: F.from, m: F.m, dir: F.dir, must: F.must, open: F.open, to: F.to, swap: F.swap, mv: F.mv }; Object.keys(o).forEach(function (k) { r[k] = o[k]; }); return r; },
    mvBy: function (F, b) { var m = {}; Object.keys(F.mv || {}).forEach(function (q) { m[q] = 1; }); m[b] = 1; return m; },
    // 分數高的比較常選，但不是每次都一樣
    softPick: function (list, tau) {
      var top = Math.max.apply(null, list.map(function (x) { return x.v; })), w = list.map(function (x) { return Math.exp((x.v - top) / tau); }), s = w.reduce(function (a, x) { return a + x; }, 0), r = Math.random() * s;
      for (var i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
      return list[list.length - 1];
    },
    // 情報到了某人面前：過一下子讓電腦看要不要出手（截獲、調虎離山、絕招）
    arrived: function (room) {
      var ms = room.ms;
      ms.flowSeq = (ms.flowSeq || 0) + 1;
      // 有真人能插手時，電腦等真人先決定（在時間到之前才看）
      if (!this.canCut(room) && ms.order.some(function (b) { return (isBot(b) || gone(room, b)) && ms.alive[b]; })) room.later(Math.min(9000, room.think("fsReact")), "fs_bots", ms.flowSeq);
    },
    later: function (room, kind, seq) {
      var ms = room.ms;
      if (kind === "fs_pick" && ms.step === "pick" && !ms.char[seq]) return this.act(room, seq, "pickChar", { c: ms.opts[seq][Math.floor(Math.random() * 2)] });
      if (kind === "fs_bots" && ms.step === "pass" && ms.flowSeq === seq) this.botsTurn(room);
      if (kind === "fs_react" && ms.step === "react" && ms.reactSeq === seq) this.botsReact(room);
      if (kind === "fs_deny" && ms.step === "counter" && ms.denySeq === seq) this.botsDeny(room);
    },
    botsInterrupt: function (room) {
      var self = this, go = room.ms.flow && room.ms.step === "pass" && this.frozen(function () { return self.interrupt0(room); });
      if (go) go();
    },
    interrupt0: function (room) { // 回傳要做的動作，沒有就不出手
      var ms = room.ms, F = ms.flow, self = this;
      var bots = shuffle(ms.order.filter(function (b) { return (isBot(b) || gone(room, b)) && ms.alive[b] && F.at !== b; }));
      for (var i = 0; i < bots.length; i++) {
        var b = bots[i], lv = this.lvOf(ms, b), tp = this.tpOf(ms, b);
        if (Math.random() < lv.miss) continue; // 新手有時沒注意到
        var H = ms.hand[b], p = this.odds(ms, b, F), now = this.mix(p, function (c) { return self.flowEV(ms, b, F, F.at, c); }), U = this.ultInfo(ms, b), ch = ms.char[b], acts = [], need = 0.45 - tp.u * 0.15;
        if (U.ok && ch === "dancer") acts.push({ v: this.mix(p, function (c) { return self.valOf(ms, b, F.at, c) + self.misFlow(ms, b, F, F.at, c); }) - now - need, go: function () { self.ult(room, b, {}); } });
        var Fm = this.alt(F, { mv: this.mvBy(F, b), must: null });
        if (U.ok && ch === "captain") U.targets.forEach(function (t) { acts.push({ v: self.mix(p, function (c) { return t === b ? Math.max(self.selfVal(ms, b, c) + self.misFlow(ms, b, Fm, b, c), 0) : self.flowEV(ms, b, Fm, t, c); }) - now - need, go: function () { self.ult(room, b, { target: t }); } }); });
        if (U.ok && ch === "decoder" && !this.known(F, b) && F.from !== b && (this.isMis(ms, b, "decoder") || Math.random() < 0.3 + tp.u * 0.2)) acts.push({ v: 0.05, go: function () { self.ult(room, b, {}); } });
        if (!F.seal) {
          if (b !== ms.turn && b !== ms.ban) {
            var g = H.filter(function (x) { return self.asOk(ms, b, x, "grab"); })[0];
            if (g) acts.push({ v: this.mix(p, function (c) { return self.selfVal(ms, b, c) + self.misFlow(ms, b, F, b, c); }) - now - need + tp.r * 0.5 + (this.isMis(ms, b, "blackcat") ? this.misStep(ms, b) + 0.2 : 0), go: function () { self.useFunc(room, b, "grab", { card: g.id }); } });
          }
          if (b !== ms.turn) H.filter(function (x) { return self.asOk(ms, b, x, "swap"); }).forEach(function (x) { // 掉包：換成對自己有利的
            acts.push({ v: self.flowEV(ms, b, self.alt(F, { swap: b, open: true }), F.at, x.c) - now - need - 0.1, go: function () { self.useFunc(room, b, "swap", { card: x.id }); } });
          });
          if (F.m !== "zhi" && !this.forced(ms)) {
            var s = H.filter(function (x) { return self.asOk(ms, b, x, "skip"); })[0];
            if (s) acts.push({ v: this.mix(p, function (c) { return self.flowEV(ms, b, F, self.nextOpen(ms, F.at, F.dir), c); }) - now - need, go: function () { self.useFunc(room, b, "skip", { card: s.id }); } });
          }
        }
        acts.forEach(function (x) { x.v += self.noise(ms, b); });
        acts.sort(function (x, y) { return y.v - x.v; });
        if (acts.length && acts[0].v > 0) return acts[0].go;
      }
      return null;
    },
    // 情報剛被收下：要不要馬上用絕招
    botsReact: function (room) {
      var ms = room.ms, self = this, R0 = ms.react;
      if (!R0) return;
      shuffle(R0.who.filter(function (b) { return isBot(b) || gone(room, b); })).forEach(function (b) {
        if (ms.step !== "react" || ms.react !== R0) return;
        var U = self.ultInfo(ms, b), ch = ms.char[b], tp = self.tpOf(ms, b), q = R0.by, need = 0.45 - tp.u * 0.15 + self.noise(ms, b), K = self.count(ms, b, "K"), last = K >= 3;
        R0.no[b] = 1;
        if (!U.ok || (!last && Math.random() < self.lvOf(ms, b).miss)) return;
        delete R0.no[b];
        if (ch === "actress" || ch === "tailor") {
          var bad = last || (K >= 1 && self.selfVal(ms, b, "K") < 0 && (K >= 2 || self.nerve(ms, b) >= 4)) || (self.isMis(ms, b, "tailor") && K); if (self.isMis(ms, b, "actress")) bad = last;
          if (bad) return self.ult(room, b, ch === "tailor" ? { target: self.prey(ms, b, U.targets)[0] } : {});
        } else if (ch === "gardener") {
          var twin = self.isMis(ms, b, ch) && R0.c.split("").some(function (c) { return c !== "K" && self.count(ms, q, c) >= 2; });
          if (twin || -self.valOf(ms, b, q, R0.c) * 0.8 > need) return self.ult(room, b, U.fix);
        } else if (ch === "blackcat") {
          if (self.selfVal(ms, b, R0.c) - self.valOf(ms, b, q, R0.c) * 0.5 + (self.isMis(ms, b, ch) ? self.misStep(ms, b) : 0) > need + 0.35) return self.ult(room, b, U.fix);
        } else if (ch === "chief") {
          var kc = ms.hand[b].filter(function (x) { return has(x.c, "K") && !self.fills(ms, q, x.c); }).map(function (x) { return { x: x, v: self.valOf(ms, b, q, x.c) + (self.isMis(ms, b, ch) ? self.misStep(ms, b) : 0) }; }).sort(function (x, y) { return y.v - x.v; })[0];
          if (kc && kc.v > need * 0.6) return self.ult(room, b, { card: kc.x.id, target: q });
        }
        R0.no[b] = 1;
      });
      if (ms.step === "react" && ms.react === R0) this.reactNext(room);
    },
    // 這張還沒生效的牌，生效後對電腦是好是壞
    pendVal: function (ms, b) {
      var P = ms.pend, F = ms.flow, t = P.t, self = this, my = ms.id[b], ally = t && t !== b && my !== "G" ? 1 - this.foe(ms, b, t) : 0;
      if (P.f === "probe") return t === b ? (ms.char[b] === "butler" ? 0.3 : -0.5) : P.by === b ? 0.35 : 0;
      if (P.f === "lock") return t === b ? -0.6 : P.by === b ? 0.6 : ally > (this.tpOf(ms, b).a > 1.3 ? 0.45 : 0.6) ? -0.5 * ally * this.tpOf(ms, b).a : 0;
      if (P.f === "burn") { var k = this.count(ms, t, "K"); return t === b ? (k >= 2 ? 2 : 0.6) : -this.valOf(ms, b, t, "K") * (k >= 2 ? 0.8 : 0.4); }
      if (P.f === "rumor" || P.f === "aid" || P.f === "file") return P.by === b ? 0.3 : 0;
      if (!F || (P.f !== "grab" && P.f !== "skip" && P.f !== "back" && P.f !== "swap")) return P.by === b ? 0.2 : 0;
      var p = this.odds(ms, b, F), now = this.mix(p, function (c) { return self.flowEV(ms, b, F, F.at, c); });
      if (P.f === "grab") return this.mix(p, function (c) { return self.valOf(ms, b, P.by, c); }) - now;
      if (P.f === "skip") return this.mix(p, function (c) { return self.flowEV(ms, b, F, self.nextOpen(ms, F.at, F.dir), c); }) - now;
      if (P.f === "swap") return this.flowEV(ms, b, this.alt(F, { swap: P.by, open: true }), F.at, P.card.c) - now;
      var R = this.alt(F, { dir: -F.dir, must: null });
      return this.mix(p, function (c) { return self.flowEV(ms, b, R, self.nextOpen(ms, F.at, -F.dir), c); }) - now;
    },
    askDeny: function (room, win) {
      var ms = room.ms, d = Math.min(win - 900, room.think("fsDeny")); // 電腦要在時間到之前決定
      ms.denySeq = (ms.denySeq || 0) + 1; ms.pend.t1 = room.now() + d;
      if (ms.order.some(function (b) { return isBot(b) && ms.alive[b]; })) room.later(d, "fs_deny", ms.denySeq);
    },
    botsDeny: function (room) {
      var ms = room.ms, P = ms.pend, self = this;
      if (!P || ms.step !== "counter") return;
      var last = P.denies.length ? P.denies[P.denies.length - 1].by : P.by, on = P.denies.length % 2 === 0, best = null;
      this.frozen(function () { shuffle(ms.order.slice()).forEach(function (b) {
        if (!isBot(b) || !ms.alive[b] || b === last) return;
        var lv = self.lvOf(ms, b), tp = self.tpOf(ms, b), c = ms.hand[b].filter(function (x) { return self.asOk(ms, b, x, "deny"); })[0];
        if (!c || Math.random() < lv.miss) return;
        var pal = lv.team || tp.a > 1.3; // 新手只擋針對自己的牌，講義氣的例外
        if (!pal && !(P.t === b && !P.denies.length)) return;
        var v = self.pendVal(ms, b), gain = (on ? -v : v) - 0.4 + (tp.a > 1.3 && P.t !== b && P.by !== b ? 0.25 : 0) + self.noise(ms, b);
        if (gain > 0 && (!best || gain > best.v)) best = { b: b, c: c, v: gain };
      }); });
      if (best) this.playDeny(room, best.b, { card: best.c.id });
    },
    // 出牌階段的絕招：有用的時候才放，回傳 true 表示已經行動
    botUltPlay: function (room, p) {
      var ms = room.ms, self = this, U = this.ultInfo(ms, p), ch = ms.char[p], H = ms.hand[p], K = this.count(ms, p, "K"), T = this.threat(ms, p), my = ms.id[p], mk = my === "G" ? ch : null, tp = this.tpOf(ms, p); // mk：神秘人的任務
      if (!U.ok || ms.botHold === ms.turnNo) return false;
      // 新手常常忘記放；謹慎的人會先留著，除非有人快贏了
      if (Math.random() < this.lvOf(ms, p).miss || (tp.u < 0 && !T && K < 2 && this.nerve(ms, p) < 4 && Math.random() < 0.5)) { ms.botHold = ms.turnNo; return false; }
      function go(d) { self.ult(room, p, d || {}); if (ms.step === "play" && ms.turn === p) self.timerFor(room, p, "play", "p_play"); return true; }
      if (ch === "nightingale") { var nice = this.sendPlans(ms, p).filter(function (x) { return x.v > 0.25; }).map(function (x) { return x.card; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).length; return (nice >= 2 || (mk && H.length >= 3)) && go(); }
      if (ch === "postman") return H.length >= 1 && Math.random() < 0.75 && go();
      if (ch === "driver") { var bt = T && U.targets.indexOf(T.q) >= 0 ? T.q : U.targets.slice().sort(function (x, y) { return self.foe(ms, p, y) - self.foe(ms, p, x); })[0]; return (T || Math.random() < 0.6) && go({ target: bt }); }
      if (ch === "student") return this.living(ms).filter(function (q) { return q !== p && ms.hand[q].length; }).length >= 2 && go();
      if (ch === "gardener" || ch === "blackcat") {
        var L = U.intel, hit = T && L.filter(function (x) { return x.p === T.q && has(x.c, T.c); })[0];
        if (!hit && mk === "gardener") hit = L.filter(function (x) { return x.c.split("").some(function (c) { return c !== "K" && self.count(ms, x.p, c) >= 2; }); })[0];
        if (!hit && ch === "blackcat") hit = L.filter(function (x) { return mk || (self.selfVal(ms, p, x.c) > 0.5 && self.foe(ms, p, x.p) > 0.5); }).sort(function (x, y) { return self.selfVal(ms, p, y.c) - self.selfVal(ms, p, x.c); })[0];
        return hit ? go({ intel: hit.id }) : false;
      }
      if (ch === "doctor") {
        var sick = U.intel.filter(function (x) { var kn = self.count(ms, x.p, "K"); return (x.p === p && self.selfVal(ms, p, "K") < 0 && (kn >= 2 || self.nerve(ms, p) >= 3)) || (x.p !== p && my !== "G" && kn >= 2 && self.foe(ms, p, x.p) < 0.4); })[0];
        return sick ? go({ intel: sick.id }) : false;
      }
      var badK = K >= 1 && this.selfVal(ms, p, "K") < 0 && mk !== "actress";
      if (mk === "tailor" && K && !this.stOf(ms, p).mend[p]) badK = true;
      if (ch === "tailor") return badK && go({ target: this.prey(ms, p, U.targets)[0] });
      if (ch === "actress") return badK && go();
      if (ch === "chief") {
        var best = null;
        U.targets.forEach(function (q) { H.forEach(function (x) { if (!has(x.c, "K") || self.fills(ms, q, x.c)) return; var v = self.valOf(ms, p, q, x.c) + self.noise(ms, p) * 0.5; if (!best || v > best.v) best = { v: v, x: x, q: q }; }); });
        return best && (mk || best.v > 0.12) ? go({ card: best.x.id, target: best.q }) : false;
      }
      if (ch === "shopkeeper") return go({ target: U.targets.slice().sort(function (x, y) { return ms.hand[y].length + self.foe(ms, p, y) * 2 - ms.hand[x].length - self.foe(ms, p, x) * 2; })[0] });
      if (ch === "priest") { var pt = U.targets.slice().sort(function (x, y) { var gx = self.botGuess(ms, p, x), gy = self.botGuess(ms, p, y); return Math.max(gx.R, gx.B, gx.G) - Math.max(gy.R, gy.B, gy.G); })[0], gp = this.botGuess(ms, p, pt); return Math.max(gp.R, gp.B, gp.G) < 0.95 && go({ target: pt }); }
      if (ch === "reporter") {
        var bs = null;
        U.targets.forEach(function (q) { var g = self.botGuess(ms, p, q); ["R", "B", "G"].forEach(function (f) { if (ms.teams && f === "G") return; if (!bs || g[f] > bs.v) bs = { q: q, f: f, v: g[f] }; }); });
        return bs && bs.v >= (mk ? 0.5 : 0.62) - tp.u * 0.08 && (my === "G" || bs.f !== my || Math.random() < 0.3) ? go({ target: bs.q, fac: bs.f }) : false;
      }
      return false;
    },
    // 這回合可以怎麼傳：每張牌、每種傳法、每個對象各算一個分數
    repOf: function (ms, p, m, c, lock) {
      if (c.length > 1) return (this.repOf(ms, p, m, c.charAt(0), lock) + this.repOf(ms, p, m, c.charAt(1), lock)) / 2;
      var my = ms.id[p], t = FS_REP[m === "zhi" && lock ? "lock" : m], base = my === "G" ? t.G[c === "K" ? 1 : 0] : t.T[c === "K" ? 2 : c === my ? 0 : 1], o = ms.obs && ms.obs[p];
      if (!o || m === "wen") return base;
      // 這局自己用過的傳法：同樣的組合連用就扣分
      var n = o.s[m].R + o.s[m].B + o.s[m].K, same = c === "K" ? o.s[m].K : n - o.s[m].K;
      return base + (n ? 0.3 * (0.5 - same / n) * Math.min(1, n / 2) : 0);
    },
    sendPlans: function (ms, p) {
      var self = this, bl = this.lvOf(ms, p).rep, H = ms.hand[p], ch = ms.char[p], out = [], open = this.living(ms).filter(function (q) { return q !== p && q !== ms.ban; });
      var keep = { deny: 0.14, grab: 0.1, burn: this.count(ms, p, "K") ? 0.2 : 0.06, lock: 0.06, skip: 0.06, back: 0.06, swap: 0.12, aid: 0.08, file: 0.08 };
      function add(x, m, dir, t, lock) {
        var F = { from: p, m: m, dir: dir, must: null, to: t || null, lock: lock ? lock.t : null }, st = t || self.nextOpen(ms, p, dir), v = self.flowEV(ms, p, F, st, x.c) - (keep[x.f] || 0) - (lock ? 0.28 : 0) + bl * self.repOf(ms, p, m, x.c, t && (lock ? lock.t : ms.lockT) === t);
        out.push({ v: v, card: x, m: m, dir: dir, t: t || null, lock: lock || null, trick: (m === "zhi" && x.c !== "K") || (m === "mi" && x.c === "K"), wrong: self.wrongSend(ms, p, lock ? lock.t : t && ms.lockT !== t ? t : ms.lockT || st, x.c, m, !!(lock || ms.lockT)) });
      }
      this.frozen(function () { H.forEach(function (x) {
        var lks = ms.lockT ? [] : H.filter(function (y) { return y !== x && self.asOk(ms, p, y, "lock"); }).sort(function (a, b) { return (b.f === "lock") - (a.f === "lock"); }), lk = lks[0];
        function each(m, dir, t) { add(x, m, dir, t, null); if (lk) (t ? [t] : open).forEach(function (q) { add(x, m, dir, t, { card: lk, t: q }); }); }
        if (x.m !== "zhi") { each(x.m, 1, null); if (ch === "driver") each(x.m, -1, null); }
        if (x.m === "zhi" || ch === "postman") open.forEach(function (q) { each("zhi", 1, q); });
      }); });
      return out;
    },
    // 已經知道對方是誰，就不會做反：把假情報塞給隊友、把敵人要的顏色送給敵人
    wrongSend: function (ms, p, q, c, m, sure) {
      var my = ms.id[p], e = my === "R" ? "B" : "R", g, self = this;
      if (!q || q === p) return false;
      g = this.botGuess(ms, p, q);
      if (my === "G") return ["R", "B"].some(function (f) { return has(c, f) && g[f] >= 0.8 && self.count(ms, q, f) >= 2; });
      if (g[my] >= 0.75 && has(c, "K") && (m !== "wen" || sure) && !(has(c, my) && this.count(ms, q, my) >= 2)) return true;
      return g[e] >= 0.75 && has(c, e) && !(has(c, "K") && this.count(ms, q, "K") >= 2 && this.count(ms, q, e) < 2);
    },
    choosePlan: function (ms, p) {
      var lv = this.lvOf(ms, p), tp = this.tpOf(ms, p), self = this, L = this.sendPlans(ms, p);
      if (!L.length) return null;
      var sane = L.filter(function (x) { return !x.wrong; }); if (sane.length) L = sane;
      L.forEach(function (x) { x.v += self.noise(ms, p); });
      var top = Math.max.apply(null, L.map(function (x) { return x.v; }));
      // 唬人：故意用大家以為相反的傳法，只要不會虧太多
      if (Math.random() < tp.b * (tp.b > 0.5 ? 1 : lv.bluff)) { var tr = L.filter(function (x) { return x.trick && x.v > top - 0.45 && x.v > -0.6; }); if (tr.length) { var t = this.softPick(tr, 0.15); t.bluff = true; return t; } }
      return this.softPick(L, lv.tau);
    },
    botPlay: function (room, p) {
      var ms = room.ms, self = this, my = ms.id[p], mk = my === "G" ? ms.char[p] : null, lv = this.lvOf(ms, p), tp = this.tpOf(ms, p), K = this.count(ms, p, "K");
      function fakeOf(q) { return self.worstFake(ms, q); }
      var others = this.living(ms).filter(function (q) { return q !== p; }), again = function () { self.timerFor(room, p, "play", "p_play"); };
      if (this.botUltPlay(room, p)) return;
      var H = ms.hand[p], badK = K >= 1 && this.selfVal(ms, p, "K") < 0 && mk !== "actress";
      // 老裁縫的任務：誰的假情報都想處理掉
      var dirty = mk === "tailor" && this.living(ms).filter(function (q) { return self.count(ms, q, "K") && (self.stOf(ms, p).mend[q] || 0) < fsOwn(mk, ms.order.length); }).sort(function (a, b) { return (b === p) - (a === p); })[0];
      if (dirty && ms.used[p].tailor !== ms.turnNo && H.length >= 3) return this.skillTailor(room, p, { cards: H.filter(function (x) { return x.f !== "burn"; }).concat(H).slice(0, 2).map(function (x) { return x.id; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).concat(H.map(function (x) { return x.id; })).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 2).join(","), target: dirty, intel: fakeOf(dirty).id }), again();
      // 摸牌的功能牌：手上還有別的牌可以傳就用
      var dr = H.filter(function (x) { return (x.f === "aid" && (K || mk === "shopkeeper" || Math.random() < 0.6)) || (x.f === "file" && (self.fileN(ms) > 1 || mk === "shopkeeper" || Math.random() < 0.5)); })[0];
      if (dr && H.length > 1 && ms.botDrew !== ms.turnNo && Math.random() >= lv.miss) { ms.botDrew = ms.turnNo; return this.useFunc(room, p, dr.f, { card: dr.id }); }
      // 燒掉自己的假情報；高手也會救快死的隊友
      if (badK && ms.char[p] === "tailor" && ms.used[p].tailor !== ms.turnNo && H.length >= 4) return this.skillTailor(room, p, { cards: H.slice(0, 2).map(function (x) { return x.id; }).join(","), target: p, intel: fakeOf(p).id }), again();
      var bc = H.filter(function (x) { return x.f === "burn"; })[0];
      if (bc && H.length > 1 && dirty) return this.useFunc(room, p, "burn", { card: bc.id, target: dirty, intel: fakeOf(dirty).id });
      if (bc && H.length > 1 && badK && Math.random() >= lv.miss) return this.useFunc(room, p, "burn", { card: bc.id, target: p, intel: fakeOf(p).id });
      if (bc && H.length > 1 && (lv.team || tp.a > 1.3) && my !== "G") { var pal = others.filter(function (q) { return self.count(ms, q, "K") >= (tp.a > 1.3 ? 1 : 2) && self.foe(ms, p, q) < (tp.a > 1.3 ? 0.45 : 0.35); })[0]; if (pal) return this.useFunc(room, p, "burn", { card: bc.id, target: pal, intel: fakeOf(pal).id }); }
      if (ms.char[p] === "priest" && ms.used[p].priest !== ms.turnNo) {
        var rich = others.filter(function (q) { return ms.hand[q].length > H.length; }).sort(function (x, y) { return self.foe(ms, p, y) - self.foe(ms, p, x); })[0];
        if (rich) return this.skillPriest(room, p, { target: rich }), again();
      }
      if (ms.botProbed !== ms.turnNo && H.length > 1 && mk !== "shopkeeper") {
        ms.botProbed = ms.turnNo;
        var pc = H.filter(function (x) { return x.f === "probe"; })[0];
        var unk = others.filter(function (q) { var g = self.botGuess(ms, p, q); return ms.char[q] !== "butler" && Math.max(g.R, g.B, g.G) < 0.93; });
        if (pc && unk.length && Math.random() < (ms.char[p] === "reporter" ? 0.9 : tp.p)) return this.useFunc(room, p, "probe", { card: pc.id, target: unk[Math.floor(Math.random() * unk.length)] });
      }
      if (!ms.hand[p].length) return this.loseNoCard(room, p);
      var plan = this.choosePlan(ms, p);
      if (plan.lock) return this.useFunc(room, p, "lock", { card: plan.lock.card.id, target: plan.lock.t });
      return this.send(room, p, { card: plan.card.id, target: plan.t, dir: plan.dir, zhi: plan.m === "zhi" && plan.card.m !== "zhi" ? 1 : 0 });
    },
    botPass: function (room, p) {
      var ms = room.ms, F = ms.flow, self = this, H = ms.hand[p], k = this.count(ms, p, "K"), ch = ms.char[p], lv = this.lvOf(ms, p), tp = this.tpOf(ms, p), forced = this.forced(ms), known = this.known(F, p), U = this.ultInfo(ms, p);
      // 先想辦法看內容
      if (!known && F.from !== p) {
        if (ch === "pianist" && F.m === "mi" && ms.used[p].pianist !== ms.turnNo && H.length >= 2 && !forced) { this.act(room, p, "listen", {}); return this.botPass(room, p); }
        var pk = H.filter(function (x) { return self.asOk(ms, p, x, "peek"); })[0];
        if (pk && !(F.peeked && F.peeked[p]) && Math.random() < (this.isMis(ms, p, "decoder") ? 2 : 0) + (k >= 1 || forced ? 0.85 : 0.5) + tp.p * 0.2 - 0.1 - lv.miss) { F.peeked = F.peeked || {}; F.peeked[p] = 1; return this.useFunc(room, p, "peek", { card: pk.id }); }
        if (U.ok && ch === "decoder" && !forced) return this.ult(room, p, {});
      }
      return this.frozen(function () { return self.pass0(room, p); })();
    },
    pass0: function (room, p) { // 回傳要做的動作
      var ms = room.ms, F = ms.flow, self = this, H = ms.hand[p], ch = ms.char[p], lv = this.lvOf(ms, p), tp = this.tpOf(ms, p), forced = this.forced(ms), known = this.known(F, p), U = this.ultInfo(ms, p);
      function take1() { return self.accept(room, p); }
      function safe() { return self.acceptSafe(room, p, pr); }
      var pr = this.odds(ms, p, F), take = this.mix(pr, function (c) { return self.selfVal(ms, p, c) + self.misFlow(ms, p, F, p, c); });
      if (F.at === F.from && F.from === p) return safe;
      // 不收的話會怎樣（一定要收的時候，不收就不是選項）
      var pass = forced ? take : this.mix(pr, function (c) { return self.flowEV(ms, p, F, F.m === "zhi" ? F.from : self.nextOpen(ms, p, F.dir), c); }), best = Math.max(take, pass), acts = [];
      if (U.ok && ch === "butler") acts.push({ v: this.mix(pr, function (c) { return self.valOf(ms, p, F.from, c); }) + 0.15, go: function () { self.ult(room, p, {}); } });
      if (U.ok && ch === "pianist") H.forEach(function (x) { acts.push({ v: (F.m === "zhi" ? self.valOf(ms, p, F.from, x.c) : self.flowEV(ms, p, F, self.nextOpen(ms, p, F.dir), x.c)) - 0.15, go: function () { self.ult(room, p, { card: x.id }); } }); });
      if (!F.seal && F.m !== "zhi" && F.from !== p && ms.lockT !== p) {
        var bk = H.filter(function (x) { return self.asOk(ms, p, x, "back"); }).sort(function (x, y) { return (y.f === "back") - (x.f === "back"); })[0], Rv = this.alt(F, { dir: -F.dir, must: null });
        if (bk && this.isMis(ms, p, "captain")) Rv.mv = this.mvBy(F, p);
        if (bk) acts.push({ v: this.mix(pr, function (c) { return self.flowEV(ms, p, Rv, self.nextOpen(ms, p, -F.dir), c); }) - 0.35, go: function () { self.useFunc(room, p, "back", { card: bk.id }); } });
      }
      if (!F.seal && ms.turn !== p) H.filter(function (x) { return self.asOk(ms, p, x, "swap"); }).forEach(function (x) { // 掉包成自己想要的，再收下；或換成別的往下傳
        var G = self.alt(F, { swap: p, open: true }), a1 = self.selfVal(ms, p, x.c) + self.misFlow(ms, p, G, p, x.c), a2 = forced ? -9 : self.flowEV(ms, p, G, F.m === "zhi" ? F.from : self.nextOpen(ms, p, F.dir), x.c);
        acts.push({ v: Math.max(a1, a2) - 0.2, go: function () { self.useFunc(room, p, "swap", { card: x.id }); } });
      });
      acts.forEach(function (x) { x.v += self.noise(ms, p); });
      acts.sort(function (x, y) { return y.v - x.v; });
      if (acts.length && acts[0].v > best + 0.15 && Math.random() >= lv.miss) return acts[0].go;
      if (forced) return safe;
      // 看不到內容時，大膽的人比較敢收；看得到就照分數
      var v = take - pass + (known ? 0 : tp.r) + this.noise(ms, p);
      return v > 0 && take > -3 ? take1 : function () { return self.moveOn(room, false); };
    },
    // 一定要收、又可能收到第三張假情報：先燒掉自己的一張假情報
    acceptSafe: function (room, p, pr) {
      var ms = room.ms, F = ms.flow, self = this;
      if (this.count(ms, p, "K") >= 2 && this.pFake(pr) > 0 && !(F.burnTry && F.burnTry[p])) {
        var bc = ms.hand[p].filter(function (x) { return self.asOk(ms, p, x, "burn"); })[0], mf = this.worstFake(ms, p);
        if (bc && mf) { F.burnTry = F.burnTry || {}; F.burnTry[p] = 1; return this.useFunc(room, p, "burn", { card: bc.id, target: p, intel: mf.id }); }
      }
      return this.accept(room, p);
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (kind === "p_ready") return this.tryGo(room, true);
      if (kind === "p_pick" && ms.step === "pick") { ms.order.forEach(function (p) { if (!ms.char[p]) ms.char[p] = ms.opts[p][0]; }); return this.startTurn(room, ms.order[0]); }
      if (kind === "p_counter" && ms.step === "counter") return this.resolvePend(room);
      if ((kind === "p_react" || kind === "p_react_bot") && ms.step === "react") { this.botsReact(room); return ms.step === "react" ? this.reactEnd(room) : undefined; }
      if ((kind === "p_play" || kind === "p_play_bot") && ms.step === "play") {
        if (kind === "p_play_bot" || isBot(ms.turn)) return this.botPlay(room, ms.turn);
        var okT = this.living(ms).filter(function (q) { return q !== ms.turn && q !== ms.ban; });
        var H = ms.hand[ms.turn];
        if (!H.length) return this.loseNoCard(room, ms.turn);
        var others = this.living(ms).filter(function (q) { return q !== ms.turn; });
        this.say(room, this.nm(ms, ms.turn) + " 時間到，隨機傳出一張");
        return this.send(room, ms.turn, { card: H[0].id, target: okT[0] || others[0] });
      }
      if ((kind === "p_pass" || kind === "p_pass_bot") && ms.step === "pass") {
        var at = ms.flow.at;
        if (this.botsTurn(room)) return;
        if (kind === "p_pass_bot" || isBot(at)) return this.botPass(room, at);
        if (this.forced(ms)) return this.accept(room, at);
        return this.moveOn(room, false);
      }
      if (kind === "p_hold" && ms.step === "pass" && ms.flow.hold) return this.holdEnd(room);
      if ((kind === "p_rumor" || kind === "p_rumor_bot") && ms.step === "rumor") {
        var R = ms.rumor, who = R.order[R.k], my = ms.id[who];
        if (kind === "p_rumor_bot") {
          var rest = R.order.slice(R.k + 1), pr = R.cards.slice().sort(function (x, y) { function v(c) { return self.selfVal(ms, who, c) - Math.max.apply(null, [0].concat(rest.map(function (q) { return self.valOf(ms, who, q, c); }))) * 0.3 - Math.min.apply(null, [0].concat(rest.map(function (q) { return self.valOf(ms, who, q, c); }))) * 0.3; } return v(y.c) - v(x.c); });
          return this.rumorPick(room, who, { card: pr[0].id });
        }
        var pickc = R.cards.filter(function (x) { return has(x.c, my) && !has(x.c, "K"); })[0] || R.cards.filter(function (x) { return !has(x.c, "K"); })[0] || R.cards.filter(function (x) { return isTrue(x.c); })[0] || R.cards[0];
        return this.rumorPick(room, who, { card: pickc.id });
      }
      if ((kind === "p_look" || kind === "p_look_bot") && ms.step === "look") {
        var LH = ms.hand[ms.look.t], lw = ms.look.by, lid = ms.id[lw];
        if (!LH.length) { ms.look = null; ms.step = "play"; return this.resume(room); }
        var lp = kind === "p_look_bot" ? LH.filter(function (x) { return has(x.c, lid); })[0] || LH.filter(function (x) { return x.c === "K"; })[0] || LH[0] : LH[Math.floor(Math.random() * LH.length)];
        return this.lookTake(room, lw, { card: lp.id });
      }
      if ((kind === "p_rescue" || kind === "p_rescue_bot") && ms.step === "rescue") {
        var Rs = ms.rescue, yes = kind === "p_rescue_bot" ? (Rs.p === Rs.doc || (ms.id[Rs.doc] !== "G" && this.foe(ms, Rs.doc, Rs.p) < 0.55)) : false;
        return this.rescue(room, Rs.doc, yes);
      }
    },
    // 任務做到哪裡（只給自己看）
    progOf: function (ms, p) {
      var ch = ms.char[p], n = ms.order.length, self = this;
      if (!ch) return "";
      var x = fsNeed(ch, n), y = fsOwn(ch, n), S = this.stOf(ms, p), t = this.trueN(ms, p), k = this.count(ms, p, "K"), turn = (ms.turns && ms.turns[p]) || 0;
      function of(a, w) { return w + " " + a + "/" + x; }
      var T = {
        nightingale: function () { return of(S.sent, "被收下"); }, pianist: function () { return of(S.mi, "收下密電"); }, blackcat: function () { return of(S.steal, "弄到手"); }, captain: function () { return of(self.nWho(S.move, y), y > 1 ? "收過 " + y + " 份的人" : "收過的人"); },
        gardener: function () { var bad = self.living(ms).filter(function (q) { return self.count(ms, q, "R") >= 2 || self.count(ms, q, "B") >= 2; }).length; return "第 " + turn + "/" + x + " 次輪到你，" + (bad ? "有 " + bad + " 個人有 2 張同色" : "現在很整齊"); },
        tailor: function () { return of(self.nWho(S.mend, y), y > 1 ? "處理過 " + y + " 張的人" : "處理過的人"); }, postman: function () { return of(S.zhi, "親自收下"); }, driver: function () { return of(S.loop, "繞回來"); }, shopkeeper: function () { return of(ms.hand[p].length, "手牌"); },
        reporter: function () { return of(S.scoop, "猜中") + (y ? "，真情報 " + t + "/" + y : ""); }, doctor: function () { return ms.order.every(function (q) { return ms.alive[q]; }) ? of(t, "真情報") : "已經有人死亡，改成收集 " + fsTrue(n) + " 張真情報（" + t + "/" + fsTrue(n) + "）"; },
        dancer: function () { return of(self.nWho(S.to, y), y > 1 ? "收過 " + y + " 份的人" : "收過的人"); }, butler: function () { return "第 " + turn + "/" + x + " 次輪到你，面前 " + ms.intel[p].length + " 張"; },
        student: function () { return of(S.wen, "文本被收下"); }, decoder: function () { return of(S.seen, "看過"); }, priest: function () { return of(self.knownN(ms, p), "看過身分") + (y ? "，真情報 " + t + "/" + y : ""); }, chief: function () { return of(S.fake, "假情報"); },
        actress: function () { return of(S.edge, "連續") + " 次，現在假情報 " + k + " 張"; },
      };
      return T[ch]() + (ch !== "doctor" && !(y && (ch === "reporter" || ch === "priest")) && t >= 3 && !k ? "，真情報 " + t + "/" + fsTrue(n) : "");
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, F = ms.flow;
      var pub = {};
      ms.order.forEach(function (p) {
        pub[p] = {
          name: self.nm(ms, p), bot: isBot(p), tp: isBot(p) && FS_TEMPER[ms.temper && ms.temper[p]] ? { n: FS_TEMPER[ms.temper[p]].n, d: FS_TEMPER[ms.temper[p]].d } : null, alive: ms.alive[p], char: ms.char[p] || null, hand: ms.hand[p].length, intel: ms.intel[p],
          nerve: self.nerve(ms, p), open: !!(ms.open && ms.open[p]), id: self.isOpen(ms, p) || ms.step === "over" || p === pid ? ms.id[p] : null,
        };
      });
      var v = {
        kind: "fengsheng", step: ms.step, order: ms.order, turn: ms.turn, players: pub, names: ms.names, bots: ms.botNames, lockT: ms.lockT,
        funcs: FS_FUNC, chars: FS_CHARS, idName: FS_ID, colName: FS_COL, methodName: FS_METHOD, deckN: ms.deck.length,
        last: ms.last, final: ms.final || null, win: ms.step === "over" ? ms.winners || [] : null, progress: ms.turnNo ? "第 " + ms.turnNo + " 回合" : "挑角色", ready: ms.step === "pick" && ms.go === false ? ms.order.filter(function (p) { return isBot(p) || ms.ready[p]; }) : null, feed: (ms.feed || []).slice(-8), turnNo: ms.turnNo,
        missions: fsMissions(ms.order.length), true6: fsTrue(ms.order.length),
        split: ms.split || FS_SPLIT[ms.order.length], teams: !!ms.teams, botLv: ms.order.some(isBot) ? self.lvOf(ms).n : null, ban: ms.ban || null, nerveMax: FS_NERVE.max,
      };
      if (pid in ms.alive) {
        v.me = { id: ms.id[pid], hand: ms.hand[pid], char: ms.char[pid] || null, opts: ms.step === "pick" && !ms.char[pid] ? ms.opts[pid] : null, alive: ms.alive[pid], secret: ms.secret[pid], used: ms.used[pid], uses: ms.uses[pid], turnNo: ms.turnNo, nerve: this.nerve(ms, pid), turns: (ms.turns && ms.turns[pid]) || 0, ult: ms.char[pid] ? this.ultInfo(ms, pid) : null };
        if (ms.id[pid] === "G" && ms.char[pid]) { v.me.missionInfo = fsMission(ms.char[pid], ms.order.length); v.me.prog = this.progOf(ms, pid); }
      }
      if (F) v.flow = { from: F.from, m: F.m, at: F.at, dir: F.dir, must: F.must || null, forced: this.forced(ms), card: this.known(F, pid) ? F.card : null, open: !!F.open, seal: !!F.seal, let: this.letGo(F, pid), held: !!F.hold, hold: F.at === pid ? F.hold || null : null };
      if (ms.react) v.react = { by: ms.react.by, c: ms.react.c, who: ms.react.who, me: ms.react.who.indexOf(pid) >= 0 && !ms.react.no[pid] };
      if (ms.look) { v.look = { by: ms.look.by, t: ms.look.t }; if (ms.look.by === pid) v.look.hand = ms.hand[ms.look.t]; }
      if (ms.ultShow && ms.last.seq - ms.ultShow.seq <= 2) v.ultShow = ms.ultShow;
      if (ms.pend) v.pend = { f: ms.pend.f, by: ms.pend.by, t: ms.pend.t, denies: ms.pend.denies.length, lastBy: ms.pend.denies.length ? ms.pend.denies[ms.pend.denies.length - 1].by : ms.pend.by, card: { f: ms.pend.card.f, c: ms.pend.card.c, m: ms.pend.card.m }, as: ms.pend.f, no: !!(ms.pend.no && ms.pend.no[pid]) };
      if (ms.take && ms.step === "play" && ms.turnNo - ms.take.n <= 1) v.take = ms.take;
      if (ms.rumor) v.rumor = { cards: ms.rumor.cards, who: ms.rumor.order[ms.rumor.k] };
      if (ms.rescue) v.rescue = { p: ms.rescue.p, doc: ms.rescue.doc };
      if (ms.probeShow) v.probeShow = { by: ms.probeShow.by, t: ms.probeShow.t, res: ms.probeShow.res, fresh: ms.last.seq - ms.probeShow.seq <= 2, pe: ms.probeShow.by === pid ? ms.probeShow.pe : null };
      return v;
    },
  };
  var FS_API = { FS: FS, FS_PACE: FS_PACE, FS_FUNC: FS_FUNC, FS_CHARS: FS_CHARS, FS_MISSIONS: FS_MISSIONS, FS_NERVE: FS_NERVE, FS_LV: FS_LV, FS_TEMPER: FS_TEMPER, FS_SENDS: FS_SENDS, fsNeed: fsNeed, fsOwn: fsOwn, fsTrue: fsTrue, fsMission: fsMission, FS_CS: FS_CS, FS_PROBE: FS_PROBE, FS_PROBE_T: FS_PROBE_T, fsDeck: fsDeck, fsSplitOf: fsSplitOf };
  if (typeof module !== "undefined") module.exports = FS_API;
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail } : require("./engine.js"));
