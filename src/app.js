// 娛樂聚寶盆：遊戲畫面
(function () {
  var CFG = window.MK_CONFIG || {};
  var fb = new FB(CFG.firebaseUrl, CFG.apiKey);
  var CARD = {
    music: ["音樂卡", "指定一位對手，五選一接唱"],
    dodge: ["閃", "被音樂卡指定時抵銷"],
    peach: ["桃", "回一滴血，或救瀕死的人"],
    duel: ["兩軍對決", "輪流挑歌唱，先唱錯的扣血"],
    grab: ["搶歌", "先搶到的人唱，對錯定輸贏"],
    singer: ["歌手對決", "輪流唱同一位歌手的歌"]
  };
  var TARGETED = { music: 1, duel: 1, grab: 1, singer: 1 };
  var DIFF = { 1: "簡單", 2: "中等", 3: "困難" };
  // 玩法：名稱、說明、分組、最少人數、要不要曲庫、局數選項
  var MODES = {
    kill: { name: "音樂殺", group: "sing", min: 2, songs: true, desc: "卡牌對戰：出音樂卡指定對手唱歌，唱錯扣血。" },
    relay: { name: "接歌", group: "sing", min: 1, songs: true, counts: [5, 10, 15, 20], label: "題數", unit: " 題", desc: "大家一起聽一段原曲，片段停下後搶唱下一句，唱對得分。" },
    keyword: { name: "關鍵字接唱", group: "sing", min: 1, songs: false, counts: [5, 10, 15], label: "題數", unit: " 題", variant: "race", desc: "搶答版：畫面出現一個字，搶著唱出含有這個字的歌，系統聽到就過關。" },
    kwchain: { name: "關鍵字接唱", group: "sing", min: 2, songs: false, counts: [3, 5, 7], label: "輪數", unit: " 輪", variant: "chain", hidden: true, desc: "接力版：每輪一個字，大家輪流說歌名、唱出含這個字的歌詞；同一輪不能唱重複的歌，接不下去就出局，最後留下的人得分。" },
    cards: { name: "歌卡比大小", group: "listen", min: 2, songs: true, counts: [5, 8, 10], label: "題數", unit: " 題", desc: "每人五張歌卡，看題目（哪首最新、歌名最長、最適合分手時唱…）出一張最符合的，比數據或大家投票。" },
    emoji: { name: "Emoji 猜歌", group: "listen", min: 2, songs: true, counts: [1, 2, 3], label: "每人出題幾次", unit: " 次", desc: "出題的人只能用表情符號形容歌名，其他人打歌名猜；40 秒後猜不到的人可以改用四選一（分數減半）。" },
    quiz: { name: "音樂快問快答", group: "listen", min: 1, songs: true, counts: [10, 15, 20], label: "題數", unit: " 題", desc: "從曲庫自動出四選一的題目：誰唱的、哪一年、哪部劇的歌、聽片段猜歌手、這句歌詞出自哪首。越快答對分數越高。" },
    fill: { name: "歌詞填空", group: "listen", min: 1, songs: true, counts: [10, 15], label: "題數", unit: " 題", desc: "真正的歌詞挖掉幾個字，打出缺的字；越後面挖越多。只出華語和英文歌。" },
    bingo: { name: "音樂賓果", group: "listen", min: 1, songs: true, counts: [1, 2, 10], countLabels: { 1: "一條線", 2: "兩條線", 10: "全滿" }, label: "勝利條件", unit: "", desc: "每人一張 4×4 的歌名賓果卡，放歌時不顯示歌名，聽出來而且卡上有就點；點錯會鎖住一首歌的時間。" },
    big2: { name: "大老二", group: "poker", min: 1, max: 4, seats: [3, 4], songs: false, counts: [1, 3, 5], label: "局數", unit: " 局", desc: "台灣規則：3 最小、2 最大，花色黑桃＞紅心＞方塊＞梅花。牌型有單張、一對、順子、葫蘆、鐵支、同花順，鐵支和同花順可以壓單張和一對。拿到梅花 3 的人先出，先出完牌的人贏，其他人照剩下的張數付分。3 個位子時每人 17 張。" },
    sevens: { name: "牌七", group: "poker", min: 1, max: 4, seats: [2, 4], songs: false, counts: [1, 3, 5], label: "局數", unit: " 局", desc: "拿到黑桃 7 的人先出。輪到你時，有能接的牌就一定要出（7 開新的一排，或接在上下一張），沒有就蓋一張牌。出完後蓋牌的點數就是扣分，扣最少的人贏。" },
    fishing: { name: "撿紅點", group: "poker", min: 1, max: 4, seats: [2, 4], songs: false, counts: [1, 3, 5], label: "局數", unit: " 局", desc: "出一張手牌吃海底：A～9 湊成 10，10～K 要同點數。出完再翻一張牌堆，一樣能吃就吃。紅色牌有分（A 20、9～K 10、2～8 照點數），黑桃 A 30、梅花 A 40。分數和標準分比，高的賺。" },
    chinese: { name: "十三支", group: "poker", min: 1, max: 4, seats: [2, 4], songs: false, counts: [3, 5, 10], label: "局數", unit: " 局", desc: "13 張排成頭道 3 張、中道 5 張、尾道 5 張，要尾 ≥ 中 ≥ 頭。和每位對手逐道比大小，三道全贏是打槍（加倍），打槍所有人是全壘打。有自動排牌可以幫忙。" },
    holdem: { name: "德州撲克", group: "poker", min: 1, max: 8, seats: [2, 8], songs: false, counts: [10, 15, 25], label: "手數", unit: " 手", desc: "每人 1000 籌碼、盲注 10／20。兩張底牌加五張公牌湊最好的五張，翻牌前、翻牌、轉牌、河牌各一輪下注：棄牌、過牌、跟注、加注或全下。打完設定的手數，籌碼最多的人贏。" },
    blackjack: { name: "21 點", group: "poker", min: 1, max: 7, songs: false, counts: [5, 8, 12], label: "局數", unit: " 局", desc: "跟莊家比誰接近 21 點，超過就爆。A 算 1 或 11，J/Q/K 算 10，兩張 21 點是黑傑克贏 1.5 倍；前兩張可以加倍。莊家可以是電腦，或大家輪流當。" },
    mjtw: { name: "台灣麻將", group: "mahjong", min: 1, max: 4, seats: [4, 4], songs: false, counts: [1, 2, 4], countLabels: { 1: "一圈", 2: "兩圈", 4: "四圈" }, label: "圈數", unit: "", desc: "台灣十六張：湊成五組加一對就胡。可以吃（只能吃上家的牌）、碰、槓，摸到花牌要補花。胡牌照台數算：底 50、每台 20，莊家和連莊另外加台；流局莊家連莊。不夠 4 個人就加電腦補位。" },
    mjjp: { name: "日本麻將", group: "mahjong", min: 1, max: 4, seats: [3, 4], songs: false, counts: [1, 2], countLabels: { 1: "東風戰", 2: "半莊戰" }, label: "長度", unit: "", desc: "日本立直麻將：四組加一對，而且至少要有一個「役」才能胡（門清聽牌可以喊立直）。有寶牌、裏寶牌、一發，打過的牌不能榮和（振聽）。每人 25000 點，照翻數和符數算點。三個位子時是三麻：拿掉二到八萬、不能吃，每人 35000 點。" },
    tenhalf: { name: "10 點半", group: "poker", min: 1, max: 7, songs: false, counts: [5, 8, 12], label: "局數", unit: " 局", desc: "跟莊家比誰接近十點半，J/Q/K 算半點，超過就爆。第一張是暗牌。十點半贏 2 倍、五小（五張沒爆）3 倍、人五小 5 倍，平手算莊家贏。莊家可以是電腦，或大家輪流當。" },
    abraca: { name: "出包魔法師", group: "cards", min: 2, max: 5, songs: false, desc: "每人面前 5 顆咒語石，大家都看得到你的，只有你自己看不到。輪到你就喊一個咒語（1～8 號），有就施放成功，可以繼續喊同號或更大的號碼；喊錯了扣 1 點生命（喊錯古代巨龍要擲骰扣血）。打倒別人得 3 分、其他活著的人得 1 分；一口氣把石頭用完也得 3 分。先到 8 分的人贏。" },
    clues13: { name: "13道線索", group: "cards", min: 2, max: 6, songs: false, desc: "每人挑人物、地點、武器各一張交給下一位當案件，你看得到別人的案件，卻看不到自己的。用放大鏡問別人「你看到幾張紅色？」「幾個女性？」、偷看線人牌，推理出自己的三張，第一個指控正確的人贏。被問越多的人，下回合行動越多。" },
    cheaty: { name: "詐賭巫師", group: "cards", min: 3, max: 6, songs: false, desc: "五隻鬥士上擂台，先偷偷押注（押 1 隻拿 2 倍獎金、2 隻拿 1 倍、3 隻拿一半），再輪流把法術蓋在鬥士身上幫自己押的贏、讓別人押的輸。小心裁判：鬥士身上的魔力超過上限，法術會被驅散或鬥士直接出場。打 3 輪，錢最多的人贏。" },
    quacks: { name: "郎中闖江湖", group: "cards", min: 2, max: 4, songs: false, desc: "大家同時從自己的袋子一顆一顆抽材料放進鍋裡，越煮越遠拿越多金幣和分數；但白色櫻桃炸彈加起來超過 7 就爆鍋。回合結束用金幣買更好的材料放進袋子，紅寶石可以讓起點前進或裝滿藥瓶。9 回合後分數最高的人贏。" },
    phantom: { name: "幽靈筆跡", group: "cards", min: 2, max: 8, songs: false, desc: "幽靈心裡想著一個物品，靈媒交 2 張題目卡（例如「如果它是動物，會是什麼？」），幽靈選一題，答案一個字一個字寫出來，靈媒覺得懂了就喊停——寫太多對手也看得到！4 人以上分兩隊搶答，2～3 人是合作模式。8 回合內猜中物品就贏。" },
    masq: { name: "化妝舞會", group: "talk", min: 3, max: 8, songs: false, desc: "每人 6 金幣、一張面具。開場先看清楚大家的面具，然後蓋起來換來換去。輪到你可以交換（或假裝交換）面具、偷看自己，或宣告「我是國王」來用能力；有人喊「我才是！」就全部翻開，說謊的人罰 1 金幣。先到 13 金幣的人贏。" },
    brew: { name: "魔女的佳釀", group: "cards", min: 3, max: 5, songs: false, desc: "每組從 12 張角色裡挑 5 張。帶頭的人出一張說「我是女巫」，有同一張的人一定要出：喊「我才是女巫！」搶走角色，或說「就這樣吧」拿小好處。收集狼血、蛇毒、藥草汁買鍋子釀藥得分，桌上出現 4 張烏鴉牌時結算。" },
    muffin: { name: "吸爆鬆餅", group: "cards", min: 2, max: 6, songs: false, desc: "Muffin Time 網路版：每人 3 張，輪到你可以先蓋陷阱，再抽一張或出行動牌；別人出牌時可以用反制牌擋。手上剛好 10 張就是鬆餅時間，撐到你的下一回合就贏。" },
    nimmt: { name: "誰是牛頭王", group: "cards", min: 2, songs: false, counts: [1, 3, 66], countLabels: { 1: "打 1 局", 3: "打 3 局", 66: "到 66 頭牛" }, label: "局數", unit: "", desc: "大家同時出一張數字牌，照大小排進四列，放到第六張的人要把整列收走；比每列都小的牌要自己挑一列收。牛頭最少的人贏。" },
    roach: { name: "蟑螂撲克", group: "talk", min: 2, songs: false, desc: "把一張動物牌蓋著交給別人，說它是什麼。收到的人猜真假，或偷看後再傳給別人。同一種動物收到 4 張的人輸。" },
    letter: { name: "情書", group: "cards", min: 2, max: 4, songs: false, counts: [2, 3, 4], label: "要拿到幾個信物", unit: " 個", desc: "每人手上只有一張牌，輪到時抽一張再出一張：衛兵猜牌、神父偷看、男爵比大小、侍女保護、王子重抽、國王換牌。活到最後或手牌最大的人拿信物。2～4 人。" },
    liarbar: { name: "騙子酒吧", group: "talk", min: 2, songs: false, desc: "每輪一張桌牌（K、Q 或 A），蓋牌說「這些都是桌牌」，下一位可以喊騙子翻牌。說謊被抓或抓錯的人要對自己開槍，六發只有一發子彈，最後活下來的人贏。" },
    uno: { name: "UNO", group: "cards", min: 2, songs: false, counts: [1, 3, 5], label: "局數", unit: " 局", desc: "同顏色、同數字或同符號就能出，有禁止、迴轉、+2、萬用 +4（可以選要不要疊加）；剩一張要按「UNO!」，被抓到罰抽兩張。" },
    halli: { name: "德國心臟病", group: "cards", min: 2, songs: false, counts: [3, 5, 8], label: "遊戲時間", unit: " 分鐘", desc: "輪流翻水果牌，桌上同一種水果剛好 5 個就搶按鈴，最快的人收走桌上的牌；按錯要給大家一張。比的是看到牌之後的反應速度。" },
    dice: { name: "吹牛骰", group: "talk", min: 2, songs: false, counts: [3, 4, 5], label: "每人骰子數", unit: " 顆", desc: "每人幾顆骰子只看得到自己的，輪流喊「幾個幾」，不信就開！一點萬用，輸的人少一顆骰子。" },
    guess: { name: "猜歌", group: "listen", min: 1, songs: true, counts: [5, 10, 15, 20], label: "題數", unit: " 題", desc: "聽一小段原曲，從選項裡猜出是哪首歌，越快答對分數越高。" },
    timeline: { name: "年代排排站", group: "listen", min: 1, songs: true, counts: [5, 8, 10], label: "排滿幾首獲勝", unit: " 首", desc: "聽歌判斷年代，把歌排進自己的時間軸；排錯的話別人可以花代幣搶走。" },
    hum: { name: "哼唱猜歌", group: "listen", min: 2, songs: true, counts: [1, 2, 3], label: "每人哼幾次", unit: " 次", desc: "輪到的人只能用哼的（或用抽到的注音唱），其他人從選項裡猜是哪首歌，公布答案時會放原曲。" },
    draw: { name: "你畫我猜", group: "draw", min: 2, songs: "maybe", counts: [1, 2, 3], label: "每人畫幾次", unit: " 次", desc: "輪到的人在手機上畫，其他人即時看到筆畫，打字搶答。" },
    telephone: { name: "傳情畫意", group: "draw", min: 3, songs: "maybe", desc: "畫圖、猜字輪流傳下去，最後一起看題目怎麼變得面目全非。" },
    undercover: { name: "誰是臥底", group: "talk", min: 3, songs: false, counts: [3, 5, 7], label: "局數", unit: " 局", desc: "大家拿到同一個詞，只有臥底不一樣。輪流描述、投票把臥底找出來。" },
    fengsheng: { name: "風聲", group: "talk", min: 1, max: 7, seats: [3, 7], songs: false, desc: "每人一個祕密身分：潛伏戰線（紅）、軍情處（藍）或神秘人。輪流傳出情報，傳到誰面前誰決定收不收；用試探、鎖定、截獲、識破等功能牌互相算計。同陣營有人收到 3 張自己顏色的情報就獲勝，收到 3 張假情報的人死亡。每人挑一個有技能的角色，人不夠可以加電腦。" },
    evolution: { name: "演化論", group: "cards", min: 1, max: 6, seats: [2, 6], songs: false, desc: "經營自己的物種：打出特性（覓食、硬殼、攀爬、肉食…）、長大、繁衍，在水源區搶植物，肉食動物還能獵捕別人的物種。吃到的食物、族群數和特性數加起來，分數最高的人贏。人不夠可以加電腦。" },
    splendor: { name: "璀璨寶石", group: "cards", min: 1, max: 4, seats: [2, 4], songs: false, desc: "當個寶石商人：拿寶石、買發展卡（每張卡都是永久的寶石折扣），湊齊條件還會有貴族來拜訪。有人到 15 分時，那一輪打完分數最高的人贏。人不夠可以加電腦。" },
    azul: { name: "花磚物語", group: "cards", min: 1, max: 4, seats: [2, 4], songs: false, desc: "輪流從工坊拿同一種顏色的磁磚，排滿準備區的一行就貼到自己的牆上，和旁邊的磚連起來越長分數越多；拿太多掉到地板會扣分。人不夠可以加電腦。" },
    island: { name: "禁制之島", group: "cards", min: 1, max: 4, songs: false, coop: true, desc: "合作遊戲：島正在下沉！大家扮演不同專長的探險家，補強淹水的地、交換寶物卡，拿到四件寶物後全員回到降落場搭直升機離開。一個人也能操作好幾個角色。" },
    pandemic: { name: "瘟疫危機", group: "cards", min: 1, max: 4, songs: false, coop: true, desc: "合作遊戲：四種疾病在世界各地擴散。大家扮演醫生、科學家、調度員等專家，搭飛機到處治療、蓋研究站、收集同色城市卡研發解藥；爆發太多次或方塊用完就輸。一個人也能操作好幾個角色。" },
    justone: { name: "一字提示", group: "talk", min: 3, songs: false, counts: [7, 10, 13], label: "卡片張數", unit: " 張", desc: "大家同一隊，各寫一個詞當提示讓一個人猜；和別人重複的提示會被抵消。" }
  };
  var MODE_NAME = {}, MODE_DESC = {};
  Object.keys(MODES).forEach(function (k) { MODE_NAME[k] = MODES[k].name; MODE_DESC[k] = MODES[k].desc; });
  var GROUPS = [["sing", "開口唱", "🎤"], ["listen", "聽歌猜歌", "🎧"], ["draw", "畫畫", "🎨"], ["talk", "推理嘴砲", "🕵️"], ["cards", "卡牌桌遊", "🃏"], ["poker", "撲克牌", "🂡"], ["mahjong", "麻將", "🀄"]];
  function GI(m, cls) { return window.MK_ICON ? window.MK_ICON(m, cls) : ""; } // 自製立體圖示（icons.js）
  var GAME_COUNT = Object.keys(MODES).filter(function (m) { return !MODES[m].hidden; }).length;
  function modeUsesSongs(m, st) { var s = MODES[m].songs; return s === "maybe" ? !!(st && st.drawSource === "songs") : !!s; }
  function modeSeg(action, cur) {
    return GROUPS.map(function (g) {
      return '<div class="muted small-t">' + g[1] + '</div><div class="seg wrap">' + Object.keys(MODES).filter(function (m) { return MODES[m].group === g[0] && !MODES[m].hidden; }).map(function (m) {
        var on = cur === m || (m === "keyword" && cur === "kwchain");
        return '<button data-a="' + action + '" data-v="' + m + '" class="' + (on ? "on" : "") + '">' + MODES[m].name + "</button>";
      }).join("") + "</div>";
    }).join("");
  }
  var THEMES = [["hot", "熱門金曲"], ["ktv", "KTV 熱門點歌"], ["new", "新歌排行"], ["douyin", "抖音熱歌"], ["drama", "偶像劇・台劇"], ["cdrama", "陸劇・古裝・港劇"], ["movie", "電影主題曲"], ["kdrama", "韓劇 OST"], ["jdrama", "日劇"], ["anime", "動漫"], ["disney", "迪士尼・動畫電影"], ["kids", "兒歌"], ["folk", "校園民歌"]];
  var CATS = [["zh", "華語"], ["tw", "台語"], ["yue", "粵語"], ["en", "西洋"], ["kr", "韓語"], ["jp", "日語"], ["ot", "其他"]];
  var SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

  var S = null, meta = null, host = null, hostStarting = false, busy = false;
  var sel = null, discardSel = {}, bannerSeq = null, resultSeq = null, noticeSeq = 0, libCount = null, toastTimer = null;
  var rec = null, micTest = null, micFailed = false, listeners = [], beat = null;
  var audio = new Audio(), audioUnlocked = false, clipKey = null, clipTimers = [];
  audio.preload = "auto";
  var session = null;
  try { session = JSON.parse(localStorage.getItem("mk2_session") || "null"); } catch (e) {}

  function saveSession() { try { localStorage.setItem("mk2_session", JSON.stringify(session)); } catch (e) {} }
  function clearSession() { session = null; try { localStorage.removeItem("mk2_session"); } catch (e) {} }
  function lastName() { try { return localStorage.getItem("mk_name") || ""; } catch (e) { return ""; } }
  function rid(n) { var c = "abcdefghijkmnpqrstuvwxyz23456789", s = ""; for (var i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(m) {
    var t = document.getElementById("toast");
    t.innerHTML = emo(esc(m)); t.style.display = "block";
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.style.display = "none"; }, 2800);
  }
  function P(id) { if (!S || !S.players) return null; for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return null; }
  function N(id) { var p = P(id); if (p) return esc(p.name); var nm = S && S.party && S.party.names && S.party.names[id]; return nm ? esc(nm) : "?"; }
  function hearts(p) { var s = ""; for (var i = 0; i < p.maxHp; i++) s += GI(i < p.hp ? "e-heart" : "e-heartx", "e"); return s; }
  function myCount(type) { var n = 0; (S.hand || []).forEach(function (c) { if (c.type === type) n++; }); return n; }
  function scoreOf(id) { var r = (S.scores || []).filter(function (x) { return x.id === id; })[0]; return r ? r.score : 0; }
  function roomPath(x) { return "rooms/" + session.room + (x ? "/" + x : ""); }

  // 同一顆按鈕連點兩下：畫面還沒更新之前，一模一樣的動作只送一次（不然會多抽一顆、多跳一頁）
  var viewTick = 0, lastSent = { key: "", tick: -1, at: 0 };
  function send(o) {
    if (!session) return;
    if (o.t === "act") {
      var key = JSON.stringify(o);
      if (key === lastSent.key && viewTick === lastSent.tick && Date.now() - lastSent.at < 1200) return;
      lastSent = { key: key, tick: viewTick, at: Date.now() };
    }
    o.pid = session.pid;
    o.ts = FB.SV;
    fb.post(roomPath("actions"), o).catch(function (e) { toast("送出失敗：" + e.message); });
  }

  // ── 音訊：手機瀏覽器要先在點擊時解鎖一次 ──
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try { audio.src = SILENT; var p = audio.play(); if (p && p.then) p.then(function () { audio.pause(); }).catch(function () {}); } catch (e) {}
  }
  function stopClip() { clipTimers.forEach(clearTimeout); clipTimers = []; blocked = null; try { audio.pause(); } catch (e) {} }

  // ── 音量、聲音測試、被瀏覽器擋住時的補救 ──
  var IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var vol = 0.7, volOpen = false, blocked = null, toneUrl = null;
  try { var sv = parseFloat(localStorage.getItem("mk_vol")); if (sv >= 0 && sv <= 1) vol = sv; } catch (e) {}
  audio.volume = vol;
  audio.addEventListener("error", function () { localLoad = ""; if (audio.src && audio.src.indexOf("data:") !== 0 && audio.src.indexOf("blob:") !== 0) toast("原曲載入失敗，可能是網路不穩"); });
  function setVol(v) {
    vol = Math.max(0, Math.min(1, v));
    audio.volume = vol;
    try { localStorage.setItem("mk_vol", String(vol)); } catch (e) {}
    document.querySelectorAll("[data-vol-label]").forEach(function (el) { el.textContent = Math.round(vol * 100) + "%"; });
  }
  function volControl() {
    return '<div class="vol-row"><span>🔊</span><input type="range" id="volRange" min="0" max="100" step="5" value="' + Math.round(vol * 100) + '"><b data-vol-label>' + Math.round(vol * 100) + "%</b>" +
      '<button class="btn small" data-a="soundTest">測試聲音</button></div>' +
      (IS_IOS ? '<div class="muted small-t">iPhone／iPad 的瀏覽器不讓網頁調整音量，請用手機側邊的音量鍵。</div>' : "");
  }
  function testTone() {
    if (!toneUrl) {
      var rate = 16000, n = Math.floor(rate * 0.8), buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
      function w(o, str) { for (var i = 0; i < str.length; i++) dv.setUint8(o + i, str.charCodeAt(i)); }
      w(0, "RIFF"); dv.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
      dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, n * 2, true);
      for (var i = 0; i < n; i++) {
        var t = i / rate, f = t < 0.4 ? 523.25 : 659.25, env = Math.min(1, (0.4 - (t % 0.4)) * 20, (t % 0.4) * 40);
        dv.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * f * t) * 0.5 * env * 32767), true);
      }
      toneUrl = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
    }
    stopClip();
    clipKey = "local:test";
    audio.src = toneUrl;
    var p = audio.play();
    if (p && p.then) p.then(function () { toast("有聽到「叮咚」就代表聲音正常"); }).catch(function () { toast("瀏覽器不讓網頁出聲音，請看下方的檢查方法"); soundHelp = true; render(); });
  }
  var soundHelp = false;
  function soundHelpBox() {
    return '<div class="heard">聽不到聲音時，請檢查：<br>・手機的靜音開關和媒體音量。<br>・Chrome 網址列左邊的圖示 →「網站設定」→「音效」要允許。<br>・同一支手機在用 Discord 通話時，有些手機會把其他 App 的聲音壓得很小，可以把 Discord 的通話音量調低，或改用耳機。<br>・電腦版 Chrome 的分頁沒有被設成靜音（分頁上的喇叭圖示）。</div>';
  }
  function currentClip() {
    var pd = S && S.pending;
    if (S && S.party && S.party.kind === "timeline" && S.party.step === "place") return S.party.clip;
    if (S && S.party && S.party.kind === "cards" && S.party.step === "reveal") return S.party.clip;
    if (S && S.party && S.party.kind === "hum" && S.party.step === "reveal") return S.party.clip;
    var pa = partyAnsClip();
    if (pa) return pa;
    if (S && S.party && S.party.playClip) return S.party.playClip;
    if (pd && pd.relay && pd.step === "listen") return pd.relay.clip;
    if (pd && pd.guess && pd.step === "answer") return pd.guess.clip;
    if (pd && pd.sing && pd.step === "sing") return pd.sing.clip;
    // 公布答案時的原曲（猜歌、接歌、音樂殺）：還在播放時間內才播
    var ac = S && S.answerClip;
    if (ac && ac.at + (ac.to - ac.from) * 1000 > fb.now()) return ac;
    return null;
  }
  function partyAnsClip() {
    var P = S && S.party;
    if (!P) return null;
    return P.ansClip || (P.show && P.show.ansClip) || null;
  }
  // 「再聽一次原曲」按鈕：公布答案的畫面都有
  function ansReplayBtn(c) {
    return c ? '<p style="text-align:center"><button class="btn small" data-a="ansReplay">' + GI("again", "bi") + '再聽一次原曲</button></p>' : "";
  }
  function replayableClip() {
    var P = S && S.party;
    if (P && P.kind === "hum" && P.step === "reveal") return P.clip;
    if (P && P.kind === "cards" && P.step === "reveal") return P.clip;
    return partyAnsClip() || (S && S.answerClip) || null;
  }
  function syncClip() {
    var c = currentClip();
    var key = c ? c.url + "|" + c.at : null;
    if (key === clipKey) return;
    if (clipKey && clipKey.indexOf("local:") === 0 && (key === null || "local:" + key === clipKey)) return; // 自己按的重播、偷聽不要被打斷
    clipKey = key;
    stopClip();
    if (!c) return;
    var dur = (c.to - c.from) * 1000, startIn = c.at - fb.now();
    if (startIn + dur < 300) return;
    // Deezer 的歌存的是編號（dz:…），播放前才換成新的試聽連結
    var srcReady = mkResolveAudio(c.url).then(function (u) {
      if (clipKey !== key) throw 0;
      audio.src = u;
      try { audio.load(); } catch (e) {}
    });
    srcReady.catch(function (e) { if (e !== 0 && clipKey === key) toast("這首的原曲片段暫時放不出來"); });
    function go() {
      if (clipKey !== key) return;
      var late = Math.max(0, fb.now() - c.at) / 1000;
      try { audio.currentTime = c.from + late; } catch (e) {}
      var p = audio.play();
      if (p && p.catch) p.catch(function () { blocked = { c: c, key: key }; render(); });
      clipTimers.push(setTimeout(function () { try { audio.pause(); } catch (e) {} blocked = null; }, Math.max(0, dur - late * 1000)));
    }
    clipTimers.push(setTimeout(function () {
      srcReady.then(function () {
        if (clipKey !== key) return;
        if (audio.readyState >= 1) go(); else audio.addEventListener("loadedmetadata", go, { once: true });
      }, function () {});
    }, Math.max(0, startIn)));
  }

  // ── 連線 ──
  // 換了一局：清掉上一局留在畫面上的選取和記錄（很多是用「第幾張、第幾輪」當記號，新的一局會重複）
  var curGid = null, leaveAsk = "";
  function newGame(gid) {
    curGid = gid; leaveAsk = "";
    hgSeen = {}; hgRang = {}; lbHeardShot = 0; unoWild = null; bgSwapMode = false; diceSel = null; tlOpt = null;
    lbSelKey = ckKey = llKey = mfKey = mqKey = wbKey = c13Key = cmKey = qkKey = phKey = mjKey = b2Key = fsKey = cpKey = null;
    wbSel = []; cmBet = []; c13Sel = []; c13Mode = null; c13LogF = "all";
    if (window.MK_VIEWS) for (var xk in MK_VIEWS) if (MK_VIEWS[xk].reset) MK_VIEWS[xk].reset();
  }
  function attach() {
    listeners.forEach(function (l) { l.close(); });
    listeners = [];
    noticeSeq = fb.now() - 4000; // 進房前的舊訊息不要再跳出來
    listeners.push(fb.listen(roomPath("view/" + session.pid), function (d) {
      if (typeof d !== "string") return;
      var v = JSON.parse(d);
      if (v.notice && v.notice.seq > noticeSeq) { noticeSeq = v.notice.seq; toast(v.notice.msg); }
      if (v.rejected) { leaveRoom(true); return; }
      viewTick++;
      if ((v.gid || "") !== curGid) newGame(v.gid || "");
      S = v;
      if (S.status !== "playing") { sel = null; discardSel = {}; }
      if (sel && !(S.hand || []).some(function (c) { return c.id === sel; })) sel = null;
      if (S.stage !== "discard" || S.turnId !== S.me) discardSel = {};
      checkBanner(); checkResult(); syncRecording(); syncClip(); render();
    }));
    listeners.push(fb.listen(roomPath("meta"), function (m) {
      meta = m;
      if (!m) return;
      if (m.host === session.pid && !host && !hostStarting) becomeHost();
      if (m.host !== session.pid && host) { host.stop(); host = null; }
    }));
    clearInterval(beat);
    beat = setInterval(heartbeat, 8000);
  }
  function heartbeat() {
    if (!session) return;
    fb.patch(roomPath("players/" + session.pid), { seen: FB.SV }).catch(function () {});
    if (meta && !host && meta.hb && fb.now() - meta.hb > 20000) tryTakeover();
  }
  function becomeHost() {
    if (host || hostStarting) return;
    hostStarting = true;
    fb.get(roomPath("engine")).then(function (str) {
      if (!str) throw new Error("找不到房間狀態");
      host = new MKHost(fb, session.room, session.pid);
      return host.init(null, JSON.parse(str));
    }).catch(function (e) { toast("接手房主失敗：" + e.message); host = null; }).then(function () { hostStarting = false; });
  }
  function tryTakeover() {
    if (hostStarting) return;
    fb.get(roomPath("players")).then(function (ps) {
      var now = fb.now();
      var live = Object.keys(ps || {}).map(function (k) { return { id: k, joined: ps[k].joined || 0, seen: ps[k].seen || 0 }; })
        .filter(function (p) { return now - p.seen < 25000 && (!meta || p.id !== meta.host); })
        .sort(function (a, b) { return a.joined - b.joined; });
      if (!live.length || live[0].id !== session.pid) return;
      return fb.patch(roomPath("meta"), { host: session.pid, hb: FB.SV }).then(function () { becomeHost(); });
    }).catch(function () {});
  }

  function createRoom(name, mode, demo) {
    if (!CFG.firebaseUrl) return toast("還沒設定 Firebase（config.js）");
    busy = true; render();
    var pid = rid(10), code;
    function tryCode(n) {
      code = String(Math.floor(1000 + Math.random() * 9000));
      return fb.get("rooms/" + code + "/meta").then(function (m) {
        if (m && fb.now() - (m.hb || 0) < 6 * 3600 * 1000 && n < 10) return tryCode(n + 1);
      });
    }
    fb.syncClock(pid).then(function () { return tryCode(0); }).then(function () {
      return fb.put("rooms/" + code, { meta: { host: pid, hb: FB.SV, created: FB.SV }, players: (function () { var o = {}; o[pid] = { name: name, joined: FB.SV, seen: FB.SV }; return o; })() });
    }).then(function () {
      session = { room: code, pid: pid, name: name };
      saveSession();
      host = new MKHost(fb, code, pid);
      return host.init({ name: name, mode: mode, demo: demo });
    }).then(function () { attach(); }).catch(function (e) { toast("開房失敗：" + e.message); session = null; })
      .then(function () { busy = false; render(); });
  }

  function joinRoom(code, name, quiet) {
    if (!CFG.firebaseUrl) return toast("還沒設定 Firebase（config.js）");
    busy = true; render();
    // 中途離開過這間房：用原來的身分回到自己的座位
    var was = null;
    try { was = JSON.parse(localStorage.getItem("mk_left") || "null"); } catch (e) {}
    var reuse = session && session.room === code ? session.pid : was && was.room === code && Date.now() - was.at < 6 * 3600 * 1000 ? was.pid : null;
    var pid = reuse || rid(10);
    fb.syncClock(pid).then(function () { return fb.get("rooms/" + code + "/meta"); }).then(function (m) {
      if (!m) throw new Error("找不到這個房間，請確認房號");
      return fb.get("rooms/" + code + "/players/" + pid);
    }).then(function (old) {
      if (old) return fb.patch("rooms/" + code + "/players/" + pid, { seen: FB.SV, name: old.name || name });
      return fb.put("rooms/" + code + "/players/" + pid, { name: name, joined: FB.SV, seen: FB.SV });
    }).then(function () {
      session = { room: code, pid: pid, name: name };
      saveSession();
      attach();
      send({ t: "join", name: name });
    }).catch(function (e) {
      if (!quiet) toast(e.message);
      if (/找不到這個房間/.test(e.message)) clearSession();
    }).then(function () { busy = false; render(); });
  }

  function leaveRoom(rejected) {
    try {
      if (session && !rejected && S && S.status === "playing") localStorage.setItem("mk_left", JSON.stringify({ room: session.room, pid: session.pid, at: Date.now() }));
      else localStorage.removeItem("mk_left");
    } catch (e) {}
    if (session && !rejected && !host) send({ t: "leave" });
    listeners.forEach(function (l) { l.close(); });
    listeners = [];
    clearInterval(beat);
    if (host) { if (rejected) host.stop(); else host.handOver(); host = null; }
    stopClip();
    clearSession();
    leaveAsk = ""; curGid = null;
    S = null; meta = null; libCount = null; bannerSeq = null; resultSeq = null;
    render();
  }

  // ── 結果提示、橫幅 ──
  function pctText(v) { return v == null ? "未比對" : Math.round(v * 100) + "%"; }
  function checkResult() {
    var r = S.lastResult, seq = r ? r.seq : 0;
    if (resultSeq === null) { resultSeq = seq; return; }
    if (seq > resultSeq && r) {
      resultSeq = seq;
      var who = r.singerId === S.me ? "你" : N(r.singerId);
      var how = r.by === "auto" ? "（歌詞 " + (r.note ? r.note : pctText(r.lyric)) + "、旋律 " + pctText(r.melody) + "）" : r.by === "vote" ? "（投票決定）" : "";
      var what = S.mode === "relay" ? "接唱" : "唱〈" + r.title + "〉";
      toast(who + what + "：" + (r.verdict === "pass" ? "判定唱對" : "判定唱錯") + how);
    }
  }
  function checkBanner() {
    var b = S.banner, seq = b ? b.seq : 0;
    if (bannerSeq === null) { bannerSeq = seq; return; }
    // 結算畫面出來後，不要再讓剛剛的大字蓋在上面
    if (S.status === "ended") { bannerSeq = Math.max(bannerSeq, seq); document.getElementById("banner").style.display = "none"; return; }
    if (seq > bannerSeq && b) {
      bannerSeq = seq;
      var el = document.getElementById("banner");
      el.innerHTML = emo('<div class="big ' + S.phase + (String(b.text || "").length > 5 ? " long" : "") + '">' + esc(b.text) + '</div><div class="small">' + esc(b.sub || "") + "</div>");
      el.style.display = "flex";
      setTimeout(function () { el.style.display = "none"; }, 2600);
    }
  }

  // ── 錄音 ──
  function singKey() {
    var pd = S && S.pending;
    if (!pd || pd.step !== "sing" || !pd.sing || pd.sing.singerId !== S.me) return null;
    return pd.kind + "|" + (pd.sing.title || "") + "|" + S.timerEndsAt;
  }
  function syncRecording() {
    if (rec && rec.key !== singKey()) { if (rec.ctrl && !rec.sending) rec.ctrl.stop(); rec = null; }
    if (kwRec && !kwRec.sending && kwRec.key !== kwKey()) { if (kwRec.ctrl) kwRec.ctrl.stop(); kwRec = null; }
    if (kcRec && !kcRec.sending && kcRec.key !== kcKey()) { if (kcRec.ctrl) kcRec.ctrl.stop(); kcRec = null; }
  }
  function recStart() {
    var key = singKey();
    if (!key || rec) return;
    stopClip();
    rec = { key: key, text: "", sending: false };
    var sgNow = S.pending && S.pending.sing;
    rec.ctrl = MKAudio.start({
      lang: (sgNow && sgNow.lang) || "zh-TW",
      onLevel: function (rms) { var m = document.getElementById("recLevel"); if (m) m.style.width = Math.min(100, rms * 600) + "%"; },
      onText: function (t) { if (rec) rec.text = t; var el = document.getElementById("recText"); if (el) el.textContent = t; },
      onError: function (m) { toast(m); }
    });
    rec.ctrl.ready.catch(function () { micFailed = true; if (rec) { rec = null; render(); } });
    render();
  }
  function recStop() {
    if (!rec || rec.sending) return;
    rec.sending = true;
    render();
    var key = rec.key;
    rec.ctrl.stop().then(function (res) {
      if (singKey() !== key) return;
      send({ t: "act", a: "done", analysis: res });
    });
  }
  // 語音辨識不能用時，依情況告訴玩家怎麼辦
  function sttAdvice(why, msg) {
    var ua = navigator.userAgent || "", ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    msg = String(msg || "");
    // Safari 的錯誤訊息直接說出卡在哪一關
    if (ios && /speech recognition service permission check has failed/i.test(msg)) return "iPhone 不准 Safari 使用語音辨識（麥克風權限沒問題）。請到「設定 → 隱私權與安全性 → 語音辨識」把「Safari」打開；清單裡沒有 Safari 的話，到「設定 → 螢幕使用時間 → 內容與隱私權限制 → 語音辨識」改成「允許更改」。改好後把 Safari 從背景完全關掉再打開，重新測一次。";
    if (/microphone permission check has failed/i.test(msg)) return "瀏覽器不能使用麥克風：" + (ios ? "請到「設定 → App → Safari → 麥克風」選「允許」，或在網址列左邊的「大小」選單 → 網站設定 → 麥克風 → 允許。" : "請在網址列左邊的網站設定裡允許麥克風。");
    var inApp = /Line\/|FBAN|FBAV|Instagram|MicroMessenger|Messenger|Discord/i.test(ua), iosOther = ios && /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
    var good = ios ? "Safari" : "Chrome";
    var standalone = navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    if (ios && standalone && (why === "service-not-allowed" || why === "not-allowed")) return "你是從主畫面的圖示打開的，iPhone 的主畫面捷徑常常不能用語音辨識。請直接打開 Safari，在網址列輸入網址再試一次。";
    if (inApp) return "你是在 LINE、FB、IG 之類的 App 裡直接打開的，這種內建瀏覽器不能語音辨識。請按右上角的選單，選「用" + good + "開啟」。";
    if (iosOther) return "iPhone／iPad 上只有 Safari 能用語音辨識（Chrome、Edge 都不行），請把網址貼到 Safari 開。";
    if (why === "none") return ios ? "請改用 Safari 開這個網址。" : "這個瀏覽器沒有語音辨識（例如 Firefox），請改用 Chrome 開。";
    if (why === "service-not-allowed") return ios ? "iPhone 回報語音辨識服務不能用。最常見的原因是 Siri 和聽寫都關著（「設定 → Siri」或「設定 → 一般 → 鍵盤 → 啟用聽寫」至少要開一個）；另外也要確認「設定 → 螢幕使用時間 → 內容與隱私權限制 → 允許的 App」裡的「Siri 與聽寫」沒被關掉。都開著的話，按下面的「只測語音辨識」，幫我找出是哪裡卡住。" : "瀏覽器的語音辨識服務被關掉了，請改用 Chrome 試試。";
    if (why === "not-allowed") return "語音辨識的權限被拒絕了：請在瀏覽器的網站設定裡允許麥克風" + (ios ? "（iPhone：「設定 → Safari → 麥克風」選允許，「設定 → 隱私權與安全性 → 語音辨識」打開 Safari）" : "") + "，再重新整理。";
    if (why === "network") return "連不到語音辨識服務，請確認網路後再試一次。";
    if (why === "language-not-supported") return "這個瀏覽器不支援中文語音辨識，請改用 " + good + "。";
    if (why === "audio-capture") return "麥克風被別的 App 占用了（例如通話中），請關掉再試。";
    return "請改用 " + good + " 開這個網址再試一次。";
  }
  function sttDetail(why, msg, at, restarts) {
    return [why || "unknown", msg, at != null ? "第 " + Number(at).toFixed(1) + " 秒" : "", restarts ? "重新開始 " + restarts + " 次後" : "",
      navigator.standalone === true ? "主畫面捷徑" : "", (navigator.userAgent.match(/OS (\d+)_(\d+)/) || []).slice(1).join(".") ? "iOS " + (navigator.userAgent.match(/OS (\d+)_(\d+)/) || []).slice(1).join(".") : ""].filter(Boolean).join("・");
  }
  // 只測語音辨識：先用中文，不行再用手機的預設語言，找出是哪一步卡住
  var sttTest = null;
  function runSttTest() {
    if (sttTest && sttTest.running) return;
    sttTest = { running: true, step: "中文" }; render();
    var sayEl = function (t) { var el = document.getElementById("sttText"); if (el) el.textContent = t; };
    MKAudio.sttOnly("zh-TW", 5000, sayEl).then(function (a) {
      if (a.ok) { sttTest = { result: "單獨測語音辨識可以用" + (a.text ? "，聽到「" + a.text + "」" : "") + "。代表是「同時錄旋律和辨識」時才出問題，把這句話告訴我，我來改。", detail: "zh-TW：" + a.events.join(",") }; return render(); }
      var dev = navigator.language || "";
      if (!dev || /^zh/i.test(dev)) { sttTest = { result: "單獨測也不能用。" + (/permission check has failed/i.test(a.msg) ? sttAdvice(a.why, a.msg) : ""), detail: "zh-TW：" + sttDetail(a.why, a.msg, a.at) + "｜" + a.events.join(",") }; return render(); }
      sttTest = { running: true, step: dev }; render();
      return MKAudio.sttOnly(dev, 5000, sayEl).then(function (b) {
        sttTest = b.ok
          ? { result: "中文辨識不能用，但手機預設語言（" + dev + "）可以。請到「設定 → 一般 → 鍵盤 → 鍵盤 → 新增鍵盤」加「中文（台灣）」，再確認「設定 → 一般 → 鍵盤 → 聽寫語言」有勾「中文（台灣）」，然後重新整理再測。", detail: "zh-TW：" + sttDetail(a.why, a.msg, a.at) + "｜" + dev + "：" + b.events.join(",") }
          : { result: "中文和手機預設語言（" + dev + "）都不能用。", detail: "zh-TW：" + sttDetail(a.why, a.msg, a.at) + "｜" + dev + "：" + sttDetail(b.why, b.msg, b.at) + "｜" + b.events.join(",") };
        render();
      });
    });
  }
  function runMicTest() {
    if (micTest && micTest.running) return;
    if (!MKAudio.supported()) { micTest = { result: "這個瀏覽器不能錄音，遊戲中會改用投票判定。" }; return render(); }
    micTest = { running: true };
    render();
    var ctrl = MKAudio.start({
      onLevel: function (rms) { var m = document.getElementById("testLevel"); if (m) m.style.width = Math.min(100, rms * 600) + "%"; },
      onText: function (t) { var el = document.getElementById("testText"); if (el) el.textContent = t; },
      onError: function (m) { micTest = { result: m }; render(); }
    });
    setTimeout(function () {
      ctrl.stop().then(function (res) {
        var voiced = res.contour.filter(function (x) { return x != null; }).length;
        var sec = voiced / 20;
        micTest = { sttFail: !res.stt, detail: res.stt ? "" : sttDetail(res.sttWhy, res.sttMsg, res.sttAt, res.sttRestarts), result: "偵測到旋律 " + sec.toFixed(1) + " 秒" + (sec < 3 ? "（有點少：測試時大聲唱滿 5 秒，手機靠近嘴巴一點）" : "") + "；語音辨識：" + (res.stt ? "可以使用，聽到「" + (res.transcript || "（沒有聽到內容）") + "」" : "不能用。" + sttAdvice(res.sttWhy, res.sttMsg)) };
        render();
      });
    }, 6000);
  }

  // ── 畫面 ──
  // ── 畫面更新：只改有變的地方 ──
  // 整頁重畫會把正在打字的輸入框換掉，手機鍵盤會收起來、注音選字也會被打斷；
  // 改成逐一比對，輸入框、圖片、展開的紀錄都留在原地。
  function mkKey(n) { return n.nodeType === 1 ? n.id || n.getAttribute("data-mk") || null : null; }
  function mkMarkPath(root, el) {
    for (var d = 1, n = el && el.parentNode; n && n !== root; n = n.parentNode, d++) n.setAttribute("data-mk", "f" + d);
  }
  function morphNode(from, to) {
    if (from.nodeType !== 1) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
    var fa = from.attributes, ta = to.attributes, i, focused = from === document.activeElement, det = from.nodeName === "DETAILS";
    for (i = fa.length - 1; i >= 0; i--) {
      var rn = fa[i].name;
      if (det && rn === "open") continue;
      if (!to.hasAttribute(rn)) from.removeAttribute(rn);
    }
    for (i = 0; i < ta.length; i++) {
      var n = ta[i].name;
      if ((focused && n === "value") || (det && n === "open")) continue;
      if (from.getAttribute(n) !== ta[i].value) from.setAttribute(n, ta[i].value);
    }
    // 滑桿被拖過之後，value 屬性就不再決定位置，要直接設定（例如切換筆刷／橡皮擦時換成各自的粗細）
    if (from.nodeName === "INPUT" && from.type === "range" && !focused && String(from.value) !== to.getAttribute("value")) from.value = to.getAttribute("value");
    if (from.nodeName === "INPUT" || from.nodeName === "TEXTAREA" || from.nodeName === "SELECT" || from.id === "padHost") return;
    morphChildren(from, to);
  }
  function morphChildren(fp, tp) {
    var f = fp.firstChild, t = tp.firstChild;
    while (t) {
      var tn = t.nextSibling, k = mkKey(t), m = null;
      if (k) { for (var x = f; x; x = x.nextSibling) if (mkKey(x) === k && x.nodeName === t.nodeName) { m = x; break; } }
      else if (f && !mkKey(f) && f.nodeType === t.nodeType && f.nodeName === t.nodeName) m = f;
      if (m) {
        while (f && f !== m) { var d = f; f = f.nextSibling; fp.removeChild(d); }
        morphNode(m, t);
        f = m.nextSibling;
      } else fp.insertBefore(t, f);
      t = tn;
    }
    while (f) { var d2 = f; f = f.nextSibling; fp.removeChild(d2); }
  }
  // ── 把畫面上的 emoji 換成自製圖示 ──
  // 表情符號猜歌的提示（emoji-clue）和標了 ke 的地方保留原本的 emoji；撲克牌花色 ♠♥♦♣ 不換
  var EMO_MAP = {
    "🐦‍⬛": "raven", "🧙‍♀": "witch", "🔊": "speaker", "🎤": "mic", "🎙": "mic", "🎧": "headphones", "🎵": "note", "🎟": "ticket", "🔑": "key",
    "👑": "crown", "🙋": "raise", "✋": "palm", "✊": "fist", "✌": "victory", "☝": "fingerup", "👉": "point", "🫵": "point", "🤖": "robot", "▶": "play",
    "💰": "coin", "🪙": "coin", "🐮": "cow", "💌": "letter", "🧁": "cupcake", "💀": "skull", "🔫": "gun", "🃏": "joker", "🎲": "dice",
    "⚀": "d1", "⚁": "d2", "⚂": "d3", "⚃": "d4", "⚄": "d5", "⚅": "d6", "📞": "phone", "✅": "check", "❌": "cross", "❓": "question", "🔔": "bell",
    "🂠": "cardback", "🌈": "rainbow", "⚠": "warn", "🔒": "lock", "🛡": "shield", "🤫": "shush", "😈": "devil", "😀": "smile", "⏱": "timer",
    "👀": "eyes", "👁": "eye", "💤": "zzz", "⚡": "bolt", "🪤": "trap", "⚖": "scales", "📣": "megaphone", "🔴": "dotr", "⚪": "dotw", "🟢": "dotg",
    "📖": "book", "💡": "bulb", "📒": "notebook", "🦉": "owl", "📍": "pin", "🧑": "person", "🗡": "dagger", "🔍": "magnifier", "🕵": "detective", "💪": "muscle",
    "🍒": "cherry", "🎃": "pumpkin", "🕷": "spider", "🍄": "mushroom", "🌱": "sprout", "🌿": "herb", "👻": "ghost", "🔮": "crystal", "💥": "boom",
    "⭐": "star", "💎": "gem", "💧": "drop", "🐀": "rat", "🧪": "flask", "🫕": "pot", "☀": "sun", "🌙": "moon", "✨": "sparkles", "🔘": "dealer",
    "🎩": "tophat", "🖤": "blackheart", "🍓": "strawberry", "🍌": "banana", "🍇": "grape", "🍊": "orange", "🪳": "cockroach", "🪰": "fly", "🐸": "frog",
    "🦂": "scorpion", "🐞": "ladybug", "🦇": "bat", "👸": "princess", "⛪": "church", "🦝": "raccoon", "🧙": "witch", "🎭": "theater", "🌾": "wheat",
    "🔄": "=again", "🔁": "=again", "🏆": "=trophy", "🎪": "=tent",
  };
  var EMO_RE = new RegExp("(?:" + Object.keys(EMO_MAP).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")️?", "g");
  function emoIcon(m) {
    var k = EMO_MAP[m.replace(/️/g, "")];
    if (!k) return m;
    return GI(k.charAt(0) === "=" ? k.slice(1) : "e-" + k, "e") || m;
  }
  function emoText(t) { return t.replace(EMO_RE, emoIcon); }
  var EMO_KEEP = /^<(option|textarea|title|script|style)\b|class="[^"]*\b(emoji-clue|ke)\b/;
  function emo(html) {
    if (!window.MK_ICON) return html;
    var parts = String(html).split(/(<[^>]*>)/), prev = "";
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p) continue;
      if (p.charAt(0) === "<") { prev = p; continue; }
      if (EMO_KEEP.test(prev)) continue;
      parts[i] = emoText(p);
    }
    return parts.join("");
  }
  // ── 新版本提示：網站更新後，開著的頁面會在最上面提示重新整理（在首頁就直接更新）──
  var newVer = false;
  function checkVersion() {
    if (!window.MK_VERSION || newVer || !window.fetch) return;
    fetch("version.txt?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (v) {
      v = String(v || "").trim();
      if (!v || v === window.MK_VERSION || !/^[0-9a-f]{6,}$/.test(v)) return;
      newVer = true;
      if (!session) return location.reload();
      render();
    }).catch(function () {});
  }
  setTimeout(checkVersion, 4000);
  setInterval(checkVersion, 90000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checkVersion(); });
  function render() {
    if (pad && pad.drawing) { pendingRender = true; return; }
    var app = document.getElementById("app");
    var keep = {}, activeEl = document.activeElement, active = activeEl && app.contains(activeEl) && activeEl.id;
    // 打到一半的字要留著；滑桿的位置則跟著畫面狀態走（不留）
    app.querySelectorAll("input[id]").forEach(function (el) { if (el.type !== "range") keep[el.id] = el.type === "checkbox" ? el.checked : el.value; });
    var html;
    if (!session || !S) html = homeView();
    else if (S.status === "lobby") html = lobbyView();
    else if (S.status === "intro") html = introView();
    else html = gameView();
    if (newVer) html = '<div class="update-bar"><span>✨ 網站有新版本了</span><button class="btn small primary" data-a="reloadApp">更新</button></div>' + html;
    var next = document.createElement("div");
    next.innerHTML = emo(html);
    app.querySelectorAll("[data-mk]").forEach(function (el) { el.removeAttribute("data-mk"); });
    if (active) { mkMarkPath(app, activeEl); mkMarkPath(next, next.querySelector("#" + CSS.escape(active))); }
    morphChildren(app, next);
    Object.keys(keep).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el === document.activeElement) return;
      if (el.type === "checkbox") el.checked = keep[id]; else if (el.value !== keep[id]) el.value = keep[id];
    });
    if (active) { var a = document.getElementById(active); if (a && a !== document.activeElement) a.focus(); }
    mountPad();
    tick();
    // 換畫面（等待室 → 片頭 → 遊戲）時回到最上面，不然會停在剛剛按「開始」的位置，一進遊戲就看到一半
    var ph = !session || !S ? "home" : S.status === "ended" ? lastPh : (S.status === "lobby" ? "lobby" : S.status + "|" + (S.gid || ""));
    if (ph !== lastPh) { lastPh = ph; window.scrollTo(0, 0); }
    turnTipSoon();
  }
  var lastPh = "home";
  // 輪到我、可是能按的東西都在畫面外：浮出「輪到你了」，點一下捲過去
  var tipWait = false, TIP_SKIP = /^(volToggle|rulesToggle|rulesJump|leave|leaveNo|leaveYes|abort|abortYes|reloadApp|ansReplay|replay|soundTest|soundHelp|x\.zoom|c13Mark|c13Mode)$/;
  function turnTipSoon() { if (tipWait) return; tipWait = true; requestAnimationFrame(function () { tipWait = false; turnTip(); }); }
  function turnTargets() {
    return [].filter.call(document.querySelectorAll(".stage [data-a], .hand [data-a], .players [data-a]"), function (b) { return !b.disabled && !TIP_SKIP.test(b.getAttribute("data-a")) && b.getClientRects().length; });
  }
  function turnTip() {
    var el = document.getElementById("turnTip"), head = document.querySelector(".stage .head"), dir = "";
    if (!el) return;
    var ht = head ? head.textContent : "", mine = /輪到你|換你/.test(ht);
    if (session && S && S.status === "playing" && !/^等|正在/.test(ht) && (mine || /選|挑|請|繼續施法|對你出|交給你|要搶|抽材料|買材料/.test(ht))) {
      var list = turnTargets(), H = window.innerHeight, first = null, seen = false;
      list.forEach(function (b) { var r = b.getBoundingClientRect(); if (!first) first = r; if (r.top < H - 20 && r.bottom > 60) seen = true; });
      if (first && !seen) dir = first.top > 0 ? "↓" : "↑";
    }
    if (dir) el.textContent = mine ? "輪到你了 " + dir : "要選的在" + (dir === "↓" ? "下面 ↓" : "上面 ↑");
    el.style.display = dir ? "block" : "none";
  }
  window.addEventListener("scroll", turnTipSoon, { passive: true });
  window.addEventListener("resize", turnTipSoon);

  // 遊戲簡介與規則（資料在 rules.js）
  var RULES = window.MK_RULES || {};
  var rulesOpen = false;
  function introOf(m) { return (RULES[m] && RULES[m].intro) || MODE_DESC[m] || ""; }
  function rulesHtml(m) {
    var R = RULES[m];
    if (!R) return '<p class="rs-plain">' + esc(MODE_DESC[m] || "") + "</p>";
    var h = "";
    var li = function (x) { return "<li>" + esc(x) + "</li>"; };
    if (R.how) h += '<section class="rs rs-how"><h4>📖 怎麼玩</h4><ol class="steps">' + R.how.map(li).join("") + "</ol></section>";
    if (R.extra) {
      var dtw = Math.min(8, Math.max(2, Math.max.apply(null, R.extra[1].map(function (r) { return Array.from(r[0]).reduce(function (n, ch) { return n + (/[\x20-\x7e]/.test(ch) ? 0.55 : 1); }, 0); }))));
      h += '<section class="rs rs-extra"><h4>' + (/^e-/.test(R.extra[2] || "") ? GI(R.extra[2], "e") : R.extra[2] || "🃏") + " " + esc(R.extra[0]) + '</h4><dl class="rtable" style="--dtw:' + (dtw + 0.3).toFixed(2) + 'em">' + R.extra[1].map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl></section>";
    }
    if (R.win) h += '<section class="rs rs-win"><h4>🏆 怎麼贏</h4><ul class="wins">' + R.win.map(li).join("") + "</ul></section>";
    if (R.tips) h += '<section class="rs rs-tips"><h4>💡 小提醒</h4><ul class="tips">' + R.tips.map(li).join("") + "</ul></section>";
    return h;
  }
  function rulesCard(m, closable) {
    var MD = MODES[m] || {};
    return '<div class="card rules-card g-' + (MD.group || "sing") + '"><div class="rules-head"><span class="gicon">' + GI(m) + '</span><div class="grow"><div class="rules-kicker">遊戲規則</div><div class="rules-title">' + esc(MD.name || "") +
      (MD.variant ? '<small>' + (m === "kwchain" ? "接力版" : "搶答版") + "</small>" : "") + "</div></div>" +
      (closable ? '<button class="btn small ghost" data-a="rulesToggle">收起</button>' : "") + "</div>" + rulesHtml(m) + "</div>";
  }

  // ── 指定歌手：房主的瀏覽器從歌單整理出歌手名單（搜尋、熱門、隨機用）──
  var artistIdx = null, artistIdxLoading = false, artistQ = "", artistLang = "", artistMore = false, amFind = null;
  var ARTIST_SKIP = { "童謠": 1 };
  function splitArtists(name) { return String(name || "").split("、").map(function (x) { return x.trim(); }).filter(Boolean); }
  function loadArtistIdx() {
    if (artistIdx || artistIdxLoading || !host || !host.loadBank) return;
    artistIdxLoading = true;
    Promise.all([host.loadBank().catch(function () { return []; }), host.fb && host.fb.loadSongs ? host.fb.loadSongs().catch(function () { return []; }) : []]).then(function (r) {
      var map = {};
      function add(s, mine) {
        if (!mine && !(s.preview || (s.search && !s.search.failed))) return;
        if (s.tags && s.tags.indexOf("score") >= 0) return;
        splitArtists(s.artist).forEach(function (a) {
          var k = a.toLowerCase(), e = map[k] || (map[k] = { name: a, n: 0, cats: {} });
          e.n++; e.cats[s.cat || "zh"] = (e.cats[s.cat || "zh"] || 0) + 1;
        });
      }
      r[0].forEach(function (s) { add(s, false); });
      (r[1] || []).forEach(function (s) { add(s, true); });
      artistIdx = Object.keys(map).map(function (k) {
        var e = map[k], best = "zh", bn = -1;
        Object.keys(e.cats).forEach(function (c) { if (e.cats[c] > bn) { bn = e.cats[c]; best = c; } });
        return { name: e.name, n: e.n, cat: best, key: k.replace(/\s+/g, "") };
      }).sort(function (x, y) { return y.n - x.n || (x.name < y.name ? -1 : 1); });
      artistIdxLoading = false; render();
    }).catch(function () { artistIdxLoading = false; });
  }
  function artistInfo(name) {
    var k = String(name).toLowerCase();
    return (artistIdx || []).filter(function (e) { return e.name.toLowerCase() === k; })[0] || null;
  }
  function artistChip(name, act, chosen, tag) {
    var info = artistInfo(name), lib = S.lib || {}, n = info ? info.n : null;
    if (chosen && lib.artistCounts && lib.artistCounts[name] != null) n = lib.artistCounts[name];
    var am = chosen && lib.amState && lib.amState[name];
    var label = am && am.st === "loading" ? "找歌中…" : n != null ? n + " 首" : tag || "";
    return '<button class="ar-chip' + (chosen ? " on" : "") + (tag ? " am" : "") + '" data-a="' + act + '" data-v="' + esc(name) + '"><span>' + esc(name) + "</span>" + (label ? "<small>" + label + "</small>" : "") + (chosen ? '<i class="ar-x">×</i>' : "") + "</button>";
  }
  function amStatus(lib) {
    var st = lib.amState || {}, names = lib.artists || [];
    var loading = names.filter(function (n) { return st[n] && st[n].st === "loading"; });
    var failed = names.filter(function (n) { return st[n] && st[n].st === "fail"; });
    var h = "";
    if (loading.length) h += '<div class="ar-status busy"><span class="ar-spin"></span>正在到 Apple Music 找 ' + esc(loading.join("、")) + " 更多的歌…</div>";
    else if (lib.amCount) h += '<div class="ar-status ok">✓ 從 Apple Music 多補了 ' + lib.amCount + " 首歌單裡沒有的歌</div>";
    if (failed.length) h += '<div class="ar-status bad">⚠ Apple Music 連不上，' + esc(failed.join("、")) + " 先只用歌單裡的歌</div>";
    return h;
  }
  function artistPicker(lib) {
    loadArtistIdx();
    var chosen = lib.artists || [], low = chosen.map(function (x) { return x.toLowerCase(); });
    var h = '<div class="ar-pick">';
    h += '<div class="ar-chosen">' + (chosen.length ? chosen.map(function (n) { return artistChip(n, "arDel", true); }).join("") : '<span class="ar-empty">還沒選歌手：用下面搜尋，或點熱門歌手加進來（最多 12 位）</span>') + "</div>";
    if (chosen.length) h += amStatus(lib);
    h += '<div class="ar-search"><input id="arQ" type="search" placeholder="搜尋歌手，例如：五月天、Taylor" autocomplete="off" enterkeyhint="search"></div>';
    if (!artistIdx) return h + '<div class="muted small-t">正在整理歌手名單…</div></div>';
    var q = artistQ.toLowerCase().replace(/\s+/g, "");
    if (q) {
      var hits = artistIdx.filter(function (e) { return e.key.indexOf(q) >= 0 && low.indexOf(e.name.toLowerCase()) < 0; });
      hits.sort(function (x, y) { return (y.key.indexOf(q) === 0) - (x.key.indexOf(q) === 0) || y.n - x.n; });
      h += '<div class="ar-results">' + (hits.length ? hits.slice(0, 12).map(function (e) { return artistChip(e.name, "arAdd", false); }).join("") : '<span class="ar-empty">歌單裡找不到「' + esc(artistQ) + "」</span>");
      var hitKeys = hits.map(function (e) { return e.name.toLowerCase(); });
      if (amFind && amFind.q === artistQ.trim()) {
        if (amFind.st === "loading") h += '<div class="ar-amrow"><span class="ar-spin"></span>正在 Apple Music 搜尋…</div>';
        else if (amFind.st === "fail") h += '<div class="ar-amrow">Apple Music 連不上，等一下再試</div>';
        else {
          var more = amFind.list.filter(function (x) { return hitKeys.indexOf(x.name.toLowerCase()) < 0 && low.indexOf(x.name.toLowerCase()) < 0; });
          h += '<div class="ar-amrow"><b>Apple Music</b>' + (more.length ? "" : "：沒有找到其他歌手") + "</div>" + more.map(function (x) { return artistChip(x.name, "arAdd", false, "Apple Music"); }).join("");
        }
      } else h += '<button class="ar-amq" data-a="arAMQ">🔍 到 Apple Music 找「' + esc(artistQ.trim()) + "」</button>";
      h += "</div>";
    }
    var langs = CATS.filter(function (c) { return artistIdx.some(function (e) { return e.cat === c[0] && e.n >= 3 && !ARTIST_SKIP[e.name]; }); });
    if (!artistLang || !langs.some(function (c) { return c[0] === artistLang; })) artistLang = (langs[0] || ["zh"])[0];
    var top = artistIdx.filter(function (e) { return e.cat === artistLang && e.n >= 3 && !ARTIST_SKIP[e.name] && low.indexOf(e.name.toLowerCase()) < 0; });
    h += '<div class="ar-hot"><div class="ar-hot-head"><b>熱門歌手</b><button class="btn small ghost" data-a="arRandom">🎲 隨機抽 3 位</button></div>';
    h += '<div class="ar-langs">' + langs.map(function (c) { return '<button data-a="arLang" data-v="' + c[0] + '" class="' + (c[0] === artistLang ? "on" : "") + '">' + c[1] + "</button>"; }).join("") + "</div>";
    h += '<div class="ar-list">' + top.slice(0, artistMore ? 48 : 12).map(function (e) { return artistChip(e.name, "arAdd", false); }).join("") + "</div>";
    if (top.length > 12) h += '<button class="ar-more" data-a="arMore">' + (artistMore ? "收起" : "看更多（共 " + Math.min(top.length, 48) + " 位）") + "</button>";
    h += "</div>";
    return h + "</div>";
  }
  function sendArtists(list) {
    try { localStorage.setItem("mk_artists", list.join("|")); } catch (e) {}
    send({ t: "settings", artists: list.join("|") });
  }

  function lastMode() { try { var m = localStorage.getItem("mk_lastMode"); return MODES[m] ? m : "kill"; } catch (e) { return "kill"; } }
  function logoBig() { return window.MK_LOGO ? MK_LOGO.big() : '<h1 class="logo-t">娛樂聚寶盆</h1>'; }
  function logoMini() { return window.MK_LOGO ? MK_LOGO.mini() : '<span class="brand-mini">娛樂聚寶盆</span>'; }
  function homeView() {
    var h = logoBig() + '<p class="sub">開一間房，把家人朋友找進來，' + GAME_COUNT + ' 款遊戲隨時換著玩。</p>';
    var mq = GROUPS.map(function (g) { return "<span>" + GI("cat-" + g[0]) + g[1] + "</span>"; }).join("") + Object.keys(MODES).filter(function (m) { return !MODES[m].hidden; }).map(function (m) { return "<span>" + GI(m) + MODES[m].name + "</span>"; }).join("");
    h += '<div class="marquee" aria-hidden="true"><div>' + mq + mq + "</div></div>";
    if (session && !S) h += '<div class="card">正在連回房間 ' + esc(session.room) + '…<p><button class="btn small ghost" data-a="forget">不連了，回首頁</button></p></div>';
    h += '<div class="card"><h2>你的暱稱</h2><input id="name" class="field" maxlength="12" placeholder="例如：全零" value="' + esc(lastName()) + '"></div>';
    h += '<div class="card ticket"><h2>🎟️ 開新房間</h2><div class="muted small-t">你當房主，進房後再挑要玩哪一款，玩完可以直接換下一款。</div><button class="btn primary full" data-a="create" ' + (busy ? "disabled" : "") + ">開新房間</button></div>";
    h += '<div class="card"><h2>🔑 加入房間</h2><div class="row"><input id="room" class="field grow code-field" inputmode="numeric" maxlength="4" placeholder="四位數房號"><button class="btn cyan" data-a="join" ' + (busy ? "disabled" : "") + ">加入</button></div></div>";
    h += '<p class="muted small-t" style="text-align:center">想加歌到曲庫？到 <a href="admin.html">曲庫管理</a></p>';
    return h;
  }

  var GUESS_LV = [["auto", "漸進"], ["easy", "簡單"], ["normal", "普通"], ["hard", "困難"]];
  function guessLvName(v) { return (GUESS_LV.filter(function (x) { return x[0] === (v || "auto"); })[0] || GUESS_LV[0])[1]; }
  function guessLvDesc(v) {
    return { easy: "整局四選一、聽 10 秒", normal: "整局四選一、聽 7 秒，錯的選項會有同歌手的歌", hard: "整局六選一、只聽 5 秒，選項大多是同一位歌手的歌" }[v] || "前三首四選一聽 10 秒，接著越來越難，最後六選一只聽 5 秒";
  }
  var lobbyTab = null;
  function gameTags(m) {
    var M = MODES[m], t = [];
    t.push(M.max ? M.min + "～" + M.max + " 人" : M.min > 1 ? M.min + " 人以上" : "1 人也能玩");
    if (M.group === "sing") t.push("🎤 要唱歌");
    else if (M.songs === true) t.push("🎵 用曲庫");
    return t;
  }
  function lobbyView() {
    var isHost = S.hostId === S.me, MD = MODES[S.mode], wishes = S.wishes || {};
    var shown = S.mode === "kwchain" ? "keyword" : S.mode;
    if (!lobbyTab) lobbyTab = MD.group;
    var h = '<div class="topbar lobby-top">' + logoMini() + '<button class="pill pill-btn" data-a="volToggle">🔊 <span data-vol-label>' + Math.round(vol * 100) + "%</span></button></div>";
    if (volOpen) h += '<div class="card">' + volControl() + (soundHelp ? soundHelpBox() : '<div class="muted small-t">按「測試聲音」會響兩聲。聽不到的話，<a href="#" data-a="soundHelp">看檢查方法</a>。</div>') + "</div>";
    h += '<div class="room-sign"><div class="muted small-t">房號</div><div class="lobby-code">' + esc(S.code) + '</div><div class="muted small-t">把網址和房號傳給大家，就能一起進來</div></div>';
    h += '<div class="card"><h2>房裡的人（' + S.players.length + ' / 8）</h2><div class="pl-chips">';
    S.players.forEach(function (p) {
      var w = wishes[p.id];
      h += '<div class="list-pl' + (p.connected ? "" : " off") + '"><span class="av">' + esc(p.name.slice(0, 1)) + '</span><div class="grow"><b>' + esc(p.name) + "</b>" + (p.id === S.hostId ? '<span class="tag host">👑 房主</span>' : "") + (p.id === S.me ? '<span class="tag me">你</span>' : "") + (p.connected ? "" : '<span class="tag">離線</span>') +
        (w && MODES[w] ? '<div class="wish-t">🙋 想玩' + MODES[w].name + "</div>" : "") + "</div>";
      if (isHost && p.id !== S.me) h += '<button class="btn small ghost" data-a="kick" data-id="' + p.id + '">移除</button>';
      h += "</div>";
    });
    h += "</div></div>";

    // 現在要玩
    h += '<div class="card now g-' + MD.group + '"><div class="now-head"><span class="gicon">' + GI(S.mode) + '</span><div><div class="muted small-t">現在要玩</div><div class="now-name">' + esc(MD.name) + '</div><div class="gtags">' + gameTags(S.mode).map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div></div></div>";
    h += '<p class="gi-intro">' + esc(introOf(S.mode)) + '</p><a class="rules-jump" href="#rules" data-a="rulesJump">看遊戲規則 ↓</a>';
    if (isHost) {
      if (MD.variant) h += '<div class="muted small-t">關鍵字接唱的玩法</div><div class="seg"><button data-a="setMode" data-v="keyword" class="' + (S.mode === "keyword" ? "on" : "") + '">搶答</button><button data-a="setMode" data-v="kwchain" class="' + (S.mode === "kwchain" ? "on" : "") + '">輪流接力</button></div>';
      if (MD.counts) {
        h += '<div class="muted small-t">' + MD.label + '</div><div class="seg">' + MD.counts.map(function (n) { return '<button data-a="setQ" data-v="' + n + '" class="' + (S.qTotalSetting === n ? "on" : "") + '">' + (MD.countLabels ? MD.countLabels[n] : n + MD.unit) + "</button>"; }).join("") + "</div>";
      }
      if (S.mode === "guess") {
        h += '<div class="muted small-t">難度</div><div class="seg wrap">' + GUESS_LV.map(function (x) { return '<button data-a="setGuessLv" data-v="' + x[0] + '" class="' + ((S.guessLevel || "auto") === x[0] ? "on" : "") + '">' + x[1] + "</button>"; }).join("") + "</div>";
        h += '<div class="muted small-t">' + guessLvDesc(S.guessLevel) + "</div>";
      }
      if (MD.seats) {
        var bmax = Math.max(0, MD.seats[1] - S.players.length), bnow = Math.min(Number(S.bots) || 0, bmax), bopts = [];
        for (var bi = 0; bi <= Math.min(bmax, 5); bi++) bopts.push(bi);
        h += '<div class="muted small-t">電腦玩家</div><div class="seg">' + bopts.map(function (n) { return '<button data-a="setBots" data-v="' + n + '" class="' + (bnow === n ? "on" : "") + '">' + (n ? "🤖 " + n + " 位" : "不加") + "</button>"; }).join("") + "</div><div class=\"muted small-t\">" + (S.players.length + bnow) + " 個位子" + (S.mode === "big2" && S.players.length + bnow === 3 ? "（三人版：每人 17 張）" : "") + (S.mode === "mjjp" && S.players.length + bnow === 3 ? "（三麻）" : "") + "</div>";
      }
      if (S.mode === "blackjack" || S.mode === "tenhalf") h += '<div class="muted small-t">莊家</div><div class="seg"><button data-a="setBanker" data-v="cpu" class="' + (S.banker === "rotate" ? "" : "on") + '">🤖 電腦當莊家</button><button data-a="setBanker" data-v="rotate" class="' + (S.banker === "rotate" ? "on" : "") + '">大家輪流當</button></div>';
      if (S.mode === "masq") h += '<div class="muted small-t">面具組合</div><div class="seg"><button data-a="setMasqSet" data-v="classic" class="' + (S.masqSet === "random" ? "" : "on") + '">經典</button><button data-a="setMasqSet" data-v="random" class="' + (S.masqSet === "random" ? "on" : "") + '">隨機</button></div><div class="muted small-t">' + (S.masqSet === "random" ? "每場隨機挑面具，一定有法官；可能出現騙子、審判官、寡婦、農夫。" : "依人數用固定的面具：國王、皇后、法官、主教、小偷等。") + "</div>";
      if (MODES[S.mode].coop) {
        var nr = Math.max(2, Math.min(4, Math.max(Number(S.coopRoles) || 0, S.players.length)));
        h += '<div class="muted small-t">角色數</div><div class="seg">' + [2, 3, 4].map(function (n) { return '<button data-a="setRoles" data-v="' + n + '" class="' + (nr === n ? "on" : "") + '"' + (n < S.players.length ? " disabled" : "") + ">" + n + " 個角色</button>"; }).join("") + '</div><div class="muted small-t">' + (nr > S.players.length ? "人比角色少：有人會同時操作 " + Math.ceil(nr / Math.max(1, S.players.length)) + " 個角色，輪到哪個角色就由他行動。" : "每人操作 1 個角色。") + "</div>";
      }
      if (S.mode === "island") h += '<div class="muted small-t">難度（開局水位）</div><div class="seg">' + [[1, "新手"], [2, "普通"], [3, "菁英"], [4, "傳奇"]].map(function (o) { return '<button data-a="setIslandLv" data-v="' + o[0] + '" class="' + ((Number(S.islandLevel) || 2) === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div>";
      if (S.mode === "pandemic") h += '<div class="muted small-t">難度（疫情擴散卡）</div><div class="seg">' + [[4, "入門・4 張"], [5, "標準・5 張"], [6, "英雄・6 張"]].map(function (o) { return '<button data-a="setPdLv" data-v="' + o[0] + '" class="' + ((Number(S.pandemicLevel) || 4) === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div>";
      if (S.mode === "bingo") h += '<div class="muted small-t">道具牌：換歌卡</div><div class="seg">' + [[0, "不用"], [1, "每人 1 張"], [2, "每人 2 張"], [3, "每人 3 張"]].map(function (o) { return '<button data-a="setBgSwaps" data-v="' + o[0] + '" class="' + ((S.bingoSwaps === undefined ? 2 : S.bingoSwaps) === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + ((S.bingoSwaps === undefined ? 2 : S.bingoSwaps) ? "卡上的歌已經放過、你又沒圈到時，可以用一張換歌卡把那一格換成一首後面才會放的新歌。" : "這局不用道具牌。") + "</div>";
      if (S.mode === "clues13") h += '<div class="muted small-t">每回合的行動</div><div class="seg wrap"><button data-a="setC13Acts" data-v="turn" class="' + (S.c13Acts === "glass" ? "" : "on") + '">輪流制：每人每回合 1 次</button><button data-a="setC13Acts" data-v="glass" class="' + (S.c13Acts === "glass" ? "on" : "") + '">原版：放大鏡</button></div><div class="muted small-t">' + (S.c13Acts === "glass" ? "原版規則：問誰就把放大鏡給誰，放大鏡越多、下回合行動越多（被問很多次的人會連問好幾題）" : "大家輪流，一回合做一件事（問一題、看線人牌或指控），不會有人一直問") + "</div>";
      if (S.mode === "uno") h += '<div class="muted small-t">+2／+4 疊加</div><div class="seg"><button data-a="setUnoStack" data-v="on" class="' + (S.unoStack === "off" ? "" : "on") + '">可以疊加</button><button data-a="setUnoStack" data-v="off" class="' + (S.unoStack === "off" ? "on" : "") + '">不疊加</button></div><div class="muted small-t">' + (S.unoStack === "off" ? "被 +2／+4 的人直接抽牌、跳過。" : "被 +2 的人可以再出 +2 或 +4 丟給下一位，被 +4 的人只能再疊 +4；接不下去的人把累積的張數全部抽走。") + "</div>";
      if (S.mode === "liarbar") h += '<div class="muted small-t">惡魔牌</div><div class="seg"><button data-a="setDevil" data-v="off" class="' + (S.liarDevil === "on" ? "" : "on") + '">不加</button><button data-a="setDevil" data-v="on" class="' + (S.liarDevil === "on" ? "on" : "") + '">加入惡魔牌</button></div><div class="muted small-t">惡魔牌只能單獨出；被翻出來時，除了出牌的人，喊騙子的人和其他還有牌的人都要開槍（三人以上才有）。</div>';
      if (S.mode === "hum") h += '<div class="muted small-t">怎麼唱</div><div class="seg"><button data-a="setHumStyle" data-v="hum" class="' + (S.humStyle === "zhuyin" ? "" : "on") + '">用哼的</button><button data-a="setHumStyle" data-v="zhuyin" class="' + (S.humStyle === "zhuyin" ? "on" : "") + '">隨機注音</button></div>';
      if (MD.songs === "maybe") h += '<div class="muted small-t">題目</div><div class="seg"><button data-a="setDrawSrc" data-v="words" class="' + (S.drawSource === "songs" ? "" : "on") + '">一般詞語</button><button data-a="setDrawSrc" data-v="songs" class="' + (S.drawSource === "songs" ? "on" : "") + '">歌名</button></div>';
      if (modeUsesSongs(S.mode, { drawSource: S.drawSource })) h += '<div class="muted small-t">曲庫</div><div class="seg"><button data-a="setDemo" data-v="0" class="' + (S.useDemo ? "" : "on") + '">內建歌單</button><button data-a="setDemo" data-v="1" class="' + (S.useDemo ? "on" : "") + '">示範曲庫</button></div>';
      if (modeUsesSongs(S.mode, { drawSource: S.drawSource }) && !S.useDemo) {
        var ths = (S.lib && S.lib.themes) || ["hot"], tc = (S.lib && S.lib.themeCounts) || {};
        var cs = (S.lib && S.lib.cats) || ["zh"];
        var byArt = S.lib && S.lib.pickBy === "artist";
        h += '<div class="muted small-t">選歌方式</div><div class="seg"><button data-a="setPickBy" data-v="theme" class="' + (byArt ? "" : "on") + '">依語言與主題</button><button data-a="setPickBy" data-v="artist" class="' + (byArt ? "on" : "") + '">🎤 指定歌手</button></div>';
        if (byArt) h += artistPicker(S.lib);
        else {
        h += '<div class="muted small-t">語言（可複選）</div><div class="seg wrap">' + CATS.map(function (c) { return '<button data-a="setCat" data-v="' + c[0] + '" class="' + (cs.indexOf(c[0]) >= 0 ? "on" : "") + '">' + c[1] + "</button>"; }).join("") + "</div>";
        h += '<div class="muted small-t">主題（可複選，括號是符合所選語言的歌數）</div><div class="seg wrap">' + THEMES.map(function (c) { return '<button data-a="setTheme" data-v="' + c[0] + '" class="' + (ths.indexOf(c[0]) >= 0 ? "on" : "") + '">' + c[1] + (tc[c[0]] != null ? "（" + tc[c[0]] + "）" : "") + "</button>"; }).join("") + "</div>";
        }
      }
    }
    else { var extra = ((MODES[S.mode].counts ? "，" + MODES[S.mode].label + " " + (MODES[S.mode].countLabels ? MODES[S.mode].countLabels[S.qTotalSetting] || S.qTotalSetting : S.qTotalSetting + MODES[S.mode].unit) : "") + (S.mode === "hum" ? "，" + (S.humStyle === "zhuyin" ? "隨機注音" : "用哼的") : "") + (S.mode === "liarbar" ? (S.liarDevil === "on" ? "，有惡魔牌" : "，沒有惡魔牌") : "") + (S.mode === "uno" ? (S.unoStack === "off" ? "，+2／+4 不疊加" : "，+2／+4 可以疊加") : "") + (S.mode === "masq" ? (S.masqSet === "random" ? "，隨機面具" : "，經典面具") : "") + (MODES[S.mode].seats && Number(S.bots) ? "，電腦 " + S.bots + " 位" : "") + (S.mode === "blackjack" || S.mode === "tenhalf" ? (S.banker === "rotate" ? "，輪流當莊" : "，電腦當莊") : "") + (S.mode === "guess" ? "，難度：" + guessLvName(S.guessLevel) + "（" + guessLvDesc(S.guessLevel) + "）" : "")); if (extra) h += '<div class="setting-sum">房主的設定：' + extra.replace(/^，/, "") + "</div>"; }
    function nameOf(list, k) { return (list.filter(function (x) { return x[0] === k; })[0] || [k, k])[1]; }
    var lib = S.lib || {}, thNames = (lib.cats || ["zh"]).map(function (c) { return nameOf(CATS, c); }).join("、") + "的" + (lib.themes || ["hot"]).map(function (t) { return nameOf(THEMES, t); }).join("、");
    if (lib.pickBy === "artist") thNames = (lib.artists || []).length ? (lib.artists.length > 4 ? lib.artists.slice(0, 4).join("、") + " 等 " + lib.artists.length + " 位歌手" : lib.artists.join("、")) + "的歌" : "還沒選歌手";
    if (modeUsesSongs(S.mode, { drawSource: S.drawSource })) h += '<div class="muted small-t">' + (S.useDemo ? "這局使用示範曲庫（歌名與歌詞都是示範文字，沒有原曲片段）。" : "這局的歌：" + esc(thNames) + (lib.count != null ? "，共 " + lib.count + " 首" + (lib.mine ? "，含你自己加的 " + lib.mine + " 首" : "") : "，讀取中…") + "。" + (lib.pending ? "另外有 " + lib.pending + " 首新歌正在查原曲片段，查到就會加進來（第一次大約需要 " + Math.ceil(lib.pending * 3.5 / 60) + " 分鐘，之後就不用再等）。" : "") + (lib.look && lib.look.err ? "有 " + lib.look.err + " 首查片段時連線失敗（" + esc(lib.look.lastErr || "") + "），下次開房會再試。" : "")) + "</div>";
    var minP = MD.min, maxP = MD.max || 99, seatN = S.players.length + (MD.seats ? Math.min(Number(S.bots) || 0, MD.seats[1] - S.players.length) : 0);
    if (MD.group === "sing") {
      h += '<details class="mic"' + (micTest ? " open" : "") + '><summary>🎤 麥克風測試</summary><div class="muted small-t">按下後唱六秒，確認系統聽得到旋律和歌詞。</div>';
      if (micTest && micTest.running) h += '<div class="meter"><i id="testLevel"></i></div><div class="heard" id="testText"></div><div class="muted small-t"><span class="rec-dot"></span>錄音中…</div>';
      else {
        h += '<p><button class="btn small" data-a="micTest">開始測試</button></p>' + (micTest && micTest.result ? '<div class="heard">' + esc(micTest.result) + "</div>" : "");
        if (micTest && micTest.detail) h += '<div class="mic-detail">技術細節：' + esc(micTest.detail) + "</div>";
        if (micTest && micTest.sttFail && window.MKAudio && MKAudio.sttSupported()) {
          h += '<div class="stt-only"><div class="muted small-t">只測語音辨識（不錄旋律）：按下後對手機說「今天天氣很好」。</div>';
          if (sttTest && sttTest.running) h += '<div class="heard" id="sttText"></div><div class="muted small-t"><span class="rec-dot"></span>正在用' + esc(sttTest.step) + "辨識…</div>";
          else {
            h += '<p><button class="btn small ghost" data-a="sttTest">只測語音辨識</button></p>';
            if (sttTest && sttTest.result) h += '<div class="heard">' + esc(sttTest.result) + "</div>" + (sttTest.detail ? '<div class="mic-detail">技術細節：' + esc(sttTest.detail) + "</div>" : "");
          }
          h += "</div>";
        }
      }
      h += "</details>";
    }
    var seatShort = MD.seats && seatN < MD.seats[0];
    if (isHost) h += '<button class="btn primary full go" data-a="start" ' + (S.players.length < minP || S.players.length > maxP || seatShort ? "disabled" : "") + ">" + (S.players.length < minP ? "這款至少需要 " + minP + " 位玩家" : S.players.length > maxP ? "這款最多 " + maxP + " 位玩家" : seatShort ? "至少要 " + MD.seats[0] + " 個位子，請加電腦玩家" : "▶ 開始" + esc(MD.name)) + "</button>";
    else h += '<div class="waiting">等房主按開始…</div>';
    h += "</div>";

    // 遊戲規則
    h += '<div id="rules">' + rulesCard(S.mode, false) + "</div>";

    // 遊戲櫃
    h += '<div class="card"><h2>' + GI("tent", "hi") + '遊戲櫃（' + GAME_COUNT + " 款）" + (isHost ? "：點一下就換" : "：點一下跟房主許願") + "</h2>";
    h += '<div class="tabs">' + GROUPS.map(function (g) { return '<button data-a="lobbyTab" data-v="' + g[0] + '" class="tab g-' + g[0] + (lobbyTab === g[0] ? " on" : "") + '">' + GI("cat-" + g[0]) + g[1] + "</button>"; }).join("") + "</div>";
    h += '<div class="games">' + Object.keys(MODES).filter(function (m) { return MODES[m].group === lobbyTab && !MODES[m].hidden; }).map(function (m) {
      var who = Object.keys(wishes).filter(function (pid) { return wishes[pid] === m && P(pid); });
      var mine = wishes[S.me] === m;
      return '<button class="gcard g-' + MODES[m].group + (m === shown ? " on" : "") + (mine ? " wished" : "") + (who.length ? " has-wish" : "") + '" data-a="pickGame" data-v="' + m + '"><span class="gicon">' + GI(m) + '</span><b>' + MODES[m].name + "</b><small>" + gameTags(m).join("・") + "</small>" +
        (m === shown ? '<i class="now-badge">現在</i>' : "") + (who.length ? '<i class="wish-badge">🙋' + who.map(function (pid) { return P(pid).name; }).map(esc).join("、") + "</i>" : "") + "</button>";
    }).join("") + "</div></div>";
    h += '<p><button class="btn ghost small" data-a="leave">離開房間</button></p>';
    return h;
  }

  // 開場標題：先讓大家看清楚要玩什麼、準備好，再開始
  function introView() {
    var I = S.intro || { ready: [] }, MD = MODES[S.mode] || {}, R = RULES[S.mode] || {}, iAmHost = S.hostId === S.me;
    var ready = I.ready.indexOf(S.me) >= 0, left = Math.max(0, Math.ceil((S.timerEndsAt - fb.now()) / 1000));
    var sub = (I.text && I.text !== MD.name ? I.text + "：" : "") + (I.sub || "");
    var h = '<div class="topbar">' + logoMini() + '<button class="pill pill-btn" data-a="volToggle">🔊 <span data-vol-label>' + Math.round(vol * 100) + '%</span></button><span class="pill">房號 ' + esc(S.code) + "</span></div>";
    if (volOpen) h += '<div class="card">' + volControl() + (soundHelp ? soundHelpBox() : "") + "</div>";
    h += '<div class="card intro-card g-' + (MD.group || "sing") + '"><span class="gicon">' + GI(S.mode) + '</span><div class="intro-title' + (Array.from(MD.name || "").length > 5 ? " long" : "") + '">' + esc(MD.name || "") + "</div>";
    if (MD.variant) h += '<div class="intro-var">' + (S.mode === "kwchain" ? "接力版" : "搶答版") + "</div>";
    h += '<div class="intro-text">' + esc(introOf(S.mode)) + "</div>";
    if (sub) h += '<div class="intro-sub">' + esc(sub) + "</div>";
    if (R.win && R.win.length) h += '<div class="intro-win"><b>🏆 怎麼贏</b>' + esc(R.win[0]) + "</div>";
    h += '<div class="intro-count"><b data-left="' + S.timerEndsAt + '">' + left + "</b><small>秒後開始</small></div>";
    h += '<div class="intro-who">' + S.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<span class="' + (ok ? "ok" : "") + (p.connected ? "" : " off") + '">' + (ok ? "✅ " : "") + esc(p.name) + (p.connected ? "" : "（離線）") + "</span>"; }).join("") + "</div>";
    h += '<button class="btn primary full go" data-a="introReady"' + (ready ? " disabled" : "") + ">" + (ready ? "等大家準備好…" : "準備好了") + "</button>";
    h += '<div class="muted small-t">' + (MD.songs === true ? "把音量打開。" : "") + "大家都準備好，就會提早開始。</div></div>";
    h += '<p class="intro-foot">' + (iAmHost ? '<button class="btn ghost small" data-a="introGo">直接開始</button> <button class="btn ghost small" data-a="abortYes">先不玩，回房間</button>' : '<button class="btn ghost small" data-a="leave">離開房間</button>') + "</p>";
    return h;
  }

  // 這些遊戲的桌面上已經有每個人的名字和分數，上面不重複列（手機才不用一直往下滑），只留下離線、離開的人
  var SEATS_BELOW = { brew: 1, abraca: 1, halli: 1, masq: 1, fengsheng: 1, evolution: 1, island: 1, pandemic: 1, clues13: 1, big2: 1, sevens: 1, fishing: 1, holdem: 1, blackjack: 1, tenhalf: 1, mjtw: 1, mjjp: 1, splendor: 1, azul: 1 };
  function endButtons() {
    if (S.hostId !== S.me) return '<p class="muted">等房主決定：再玩一次，或回房間換一款</p>';
    return '<div class="end-btns"><button class="btn primary" data-a="again">' + GI("again", "bi") + '再玩一次' + esc(MODE_NAME[S.mode]) + '</button><button class="btn cyan" data-a="restart">' + GI("tent", "bi") + '回房間換遊戲</button></div>';
  }
  function gameView() {
    var relay = S.mode !== "kill", party = !!S.party;
    var h = '<div class="topbar">' + logoMini() + '<button class="pill pill-btn" data-a="volToggle">🔊 <span data-vol-label>' + Math.round(vol * 100) + '%</span></button><span class="pill">房號 ' + esc(S.code) + "</span>";
    var gpill = '<button class="pill pill-btn game-pill" data-a="rulesToggle">' + GI(S.mode) + esc(MODE_NAME[S.mode]) + '<i class="rules-q">規則</i></button>';
    if (party) h += gpill + '<span class="pill">' + esc(S.party.progress || "") + "</span></div>";
    else h += gpill + (relay ? '<span class="pill">第 ' + S.qIdx + " / " + S.qTotal + " 題</span>" : '<span class="pill">第 ' + S.round + " 輪</span>") + '<span class="pill ' + S.phase + '">' + esc(S.phaseName) + "</span>" + (relay ? "" : '<span class="pill">牌堆 ' + S.deckCount + "</span>") + "</div>";
    if (volOpen) h += '<div class="card">' + volControl() + (soundHelp ? soundHelpBox() : "") + "</div>";
    if (rulesOpen) h += rulesCard(S.mode, true);
    if (blocked) h += '<button class="bigbtn" data-a="playBlocked">🔊 瀏覽器擋住了原曲，點這裡播放</button>';
    var targetMode = !relay && !!sel && S.turnId === S.me && !S.pending;
    // 魔女的佳釀的分數、材料都在自己的座位區，上面不重複列
    var dupSeats = party && SEATS_BELOW[S.mode];
    h += '<div class="players' + (party ? " mini" : "") + '">';
    S.players.forEach(function (p) {
      if (dupSeats && p.connected && !p.left) return;
      var cls = "pl" + (p.id === S.turnId ? " turn" : "") + (p.alive ? "" : " dead");
      var pickable = targetMode && p.alive && p.id !== S.me;
      if (pickable) cls += " pickable";
      h += "<" + (pickable ? 'button data-a="target" data-id="' + p.id + '"' : "div") + ' class="' + cls + '">';
      h += '<div class="nm">' + esc(p.name) + (p.id === S.me ? ' <span class="tag me">你</span>' : "") + "</div>";
      if (S.party && S.party.score && S.party.seats && ["big2", "sevens", "fishing", "chinese", "holdem", "blackjack", "tenhalf", "mjtw", "mjjp"].indexOf(S.mode) >= 0) h += '<div class="hp" style="color:var(--warn)">' + (S.party.score[p.id] || 0) + ({ sevens: " 點", holdem: " 籌碼", blackjack: " 籌碼", tenhalf: " 籌碼", mjjp: " 點" }[S.mode] || " 分") + "</div>";
      else if (S.mode === "masq" && S.party) h += '<div class="hp" style="color:var(--warn)">💰 ' + (S.party.coins[p.id] || 0) + " / " + S.party.goal + "</div>";
      else if (S.mode === "nimmt" && S.party) h += '<div class="hp" style="color:var(--warn)">🐮 ' + (S.party.heads[p.id] || 0) + " 頭</div>";
      else if (S.mode === "roach" && S.party) h += '<div class="hp" style="color:var(--warn)">最多同種 ' + Math.max.apply(null, S.party.front[p.id] || [0]) + " / 4</div>";
      else if (S.mode === "letter" && S.party) h += '<div class="hp" style="color:var(--warn)">💌 ' + (S.party.tokens[p.id] || 0) + " / " + S.party.goal + (S.party.out[p.id] ? "・出局" : "") + "</div>";
      else if (S.mode === "muffin" && S.party) h += '<div class="hp" style="color:var(--warn)">' + S.party.counts[p.id] + " 張" + (S.party.muffin[p.id] ? " 🧁" : "") + "</div>";
      else if (S.mode === "liarbar" && S.party) h += '<div class="hp" style="color:var(--warn)">' + (S.party.alive.indexOf(p.id) < 0 ? "💀 出局" : "🔫 " + S.party.pulls[p.id] + " / 6") + "</div>";
      else if (S.mode === "bingo" && S.party && S.party.prog[p.id]) h += '<div class="hp" style="color:var(--warn)">圈 ' + S.party.prog[p.id].marked + " 格・" + S.party.prog[p.id].lines + " 線</div>";
      else if (S.mode === "halli" && S.party) h += '<div class="hp" style="color:var(--warn)">' + (S.party.out.indexOf(p.id) >= 0 ? "出局" : "🃏 " + scoreOf(p.id) + " 張") + "</div>";
      else if (S.mode === "uno" && S.party) h += '<div class="hp" style="color:var(--warn)">' + S.party.counts[p.id] + " 張手牌・" + scoreOf(p.id) + " 分</div>";
      else if (S.mode === "dice" && S.party) h += '<div class="hp" style="color:var(--warn)">' + (S.party.counts[p.id] > 0 ? "🎲 " + S.party.counts[p.id] + " 顆" : "出局") + "</div>";
      else if (S.mode === "kwchain" && S.party) h += '<div class="hp" style="color:var(--warn)">' + scoreOf(p.id) + " 分" + (S.party.out.indexOf(p.id) >= 0 ? "・這輪出局" : "") + "</div>";
      else if (S.mode === "telephone") h += '<div class="hp" style="color:var(--warn)">' + (S.party && S.party.step === "show" ? "看作品" : "傳話中") + "</div>";
      else if (S.mode === "justone") h += '<div class="hp" style="color:var(--warn)">' + (S.party && S.party.guesser === p.id ? "猜的人" : "給提示") + "</div>";
      else if (S.mode === "timeline" && S.party) h += '<div class="hp" style="color:var(--warn)">' + ((S.party.lines[p.id] || []).length) + " 首・代幣 " + (S.party.tokens[p.id] || 0) + "</div>";
      else if (relay) h += '<div class="hp" style="color:var(--warn)">' + scoreOf(p.id) + " 分" + (S.mode === "undercover" && S.party && S.party.alive.indexOf(p.id) < 0 ? "・出局" : "") + "</div>";
      else h += '<div class="hp">' + (p.alive ? hearts(p) : "淘汰") + "</div>";
      var off = p.left ? "已離開" : p.connected ? "" : "離線";
      if (!party) h += '<div class="meta">' + (relay ? "" : "手牌 " + p.handCount + (p.id === S.turnId ? " · 回合中" : "")) + (off ? " · " + off : "") + "</div>";
      else if (off) h += '<div class="meta">' + off + "</div>";
      h += "</" + (pickable ? "button" : "div") + ">";
    });
    h += "</div>";
    h += '<div class="stage">' + (party ? partyView() : S.mode === "guess" ? guessView() : relay ? relayView() : stageView(targetMode)) + "</div>";
    if (S.mode === "timeline" && S.party) h += timelineBoard(S.party);
    if (!relay) h += handView();
    h += '<details class="card"><summary>對局紀錄</summary><div class="log">' + S.log.slice().reverse().map(function (l) { return "<div>" + esc(l.text) + "</div>"; }).join("") + "</div></details>";
    var iHost = S.hostId === S.me && S.status === "playing";
    if (leaveAsk && S.status === "playing") {
      h += '<div class="card"><b>' + (leaveAsk === "abort" ? "要結束這一局嗎？" : "這局還沒結束，要離開嗎？") + '</b><div class="muted small-t">' +
        (leaveAsk === "abort" ? "大家會一起回到等待室，這一局不算結果。" : "離開後用這台裝置輸入房號 " + esc(S.code) + "，可以再回到這一局。") + "</div>" +
        '<div class="row" style="margin-top:8px"><button class="btn" data-a="leaveNo">繼續玩</button><button class="btn primary" data-a="' + (leaveAsk === "abort" ? "abortYes" : "leaveYes") + '">' + (leaveAsk === "abort" ? "結束這一局" : "離開") + "</button></div></div>";
    } else h += '<p>' + (iHost ? '<button class="btn ghost small" data-a="abort">結束這一局</button> ' : "") + '<button class="btn ghost small" data-a="leave">離開房間</button></p>';
    if (S.status === "ended" && S.mode === "telephone") {
      h += '<div class="overlay"><div class="big warm">📞 傳情畫意</div><div class="small">全部看完了！</div>';
      h += endButtons();
      h += "</div>";
    } else if (S.status === "ended" && S.mode === "justone" && S.party) {
      var sc = S.party.score, rate = JO_RATING.filter(function (r) { return sc >= Math.round(r[0] * S.party.total / 13); })[0];
      h += '<div class="overlay"><div class="big warm">' + sc + " / " + S.party.total + '</div><div class="small">' + (rate ? rate[1] : "") + "</div>";
      h += endButtons();
      h += "</div>";
    } else if (S.status === "ended") {
      var tops = relay ? S.players.filter(function (p) { return scoreOf(p.id) === Math.max.apply(null, S.players.map(function (q) { return scoreOf(q.id); })); }) : [];
      var tie = relay && tops.length > 1;
      var FIN = S.party && S.party.final;
      if (FIN) tie = FIN.winners.length > 1;
      var nobody = FIN && !FIN.big && !FIN.winners.length; // 例如幽靈筆跡 8 回合都沒人猜到
      var winText = nobody ? "沒有人獲勝" : FIN && FIN.big ? FIN.big : FIN ? FIN.winners.join("、") : tie ? tops.map(function (p) { return p.name; }).join("、") : (P(S.winnerId) || { name: "?" }).name;
      h += '<div class="overlay"><div class="trophy"' + (nobody || (S.party && S.party.win === false) ? ' style="display:none"' : "") + ">" + GI("trophy") + '</div><div class="big warm' + (winText.length > 5 ? " long" : "") + '">' + esc(winText) + '</div><div class="small">' + (nobody ? esc(FIN.none || "這一局沒有贏家") : FIN && FIN.small ? esc(FIN.small) : tie ? "平手！" : "獲勝！") + "</div>";
      if (FIN && FIN.rank && FIN.rank.length) h += '<div class="ranklist">' + FIN.rank.map(function (r, i) { return "<div><span>" + (i + 1) + ". " + esc(r.name) + "</span><b>" + r.score + (FIN.unit ? " " + FIN.unit : "") + "</b></div>"; }).join("") + "</div>";
      else if (relay) {
        var rank = S.players.slice().sort(function (a, b) { return scoreOf(b.id) - scoreOf(a.id); });
        h += '<div class="ranklist">' + rank.map(function (p, i) { return "<div><span>" + (i + 1) + ". " + esc(p.name) + "</span><b>" + scoreOf(p.id) + (S.mode === "dice" ? " 顆骰子" : " 分") + "</b></div>"; }).join("") + "</div>";
      }
      h += endButtons();
      h += "</div>";
    }
    return h;
  }

  function timerBar() {
    if (!S.timerEndsAt) return "";
    var start = S.timerStartsAt || S.now, total = Math.max(1, S.timerEndsAt - start);
    return '<div class="timer"><i data-ends="' + S.timerEndsAt + '" data-total="' + total + '"></i></div><div class="timer-t" data-ends-t="' + S.timerEndsAt + '" data-start="' + start + '"></div>';
  }
  function diffTag(d) { return '<span class="diff d' + d + '">' + DIFF[d] + "</span>"; }
  function optBtn(s, action, enabled, used) {
    return '<button class="opt' + (used ? " used" : "") + '" ' + (enabled && !used ? 'data-a="' + action + '" data-id="' + esc(s.id) + '"' : "disabled") + '><span><div class="ti">' + esc(s.title) + '</div><div class="ar">' + esc(s.artist) + "</div></span>" + diffTag(s.difficulty) + "</button>";
  }

  // 唱歌與投票（兩種玩法共用）
  function singView(pd) {
    var me = S.me, h = "";
    var sg = pd.sing, singing = sg.singerId === me;
    h += '<div class="head">🎤 ' + N(sg.singerId) + (pd.step === "sing" ? " 正在唱" : " 唱完了，開始投票") + "</div>";
    if (!sg.hideTitle) h += '<div class="desc">〈' + esc(sg.title) + "〉" + esc(sg.artist) + (sg.noPrompt ? "（歌手對決：自由選唱）" : "") + "</div>";
    if (sg.clip && pd.step === "sing" && fb.now() < sg.clip.at + (sg.clip.to - sg.clip.from) * 1000) h += '<div class="desc">🔊 先播一段原曲，播完接著唱</div>';
    if (sg.prompt) h += '<div class="lyric"><span class="lb">提示歌詞</span>' + esc(sg.prompt) + "</div>";
    if (sg.answer) h += '<div class="lyric answer"><span class="lb">答案歌詞（給評審看）</span>' + esc(sg.answer) + "</div>";
    if (pd.step === "vote" && S.answerClip) h += '<div class="desc">🔊 正在播原曲接下去的那段，幫你判斷</div>' + ansReplayBtn(S.answerClip);
    else if (singing && sg.prompt && pd.step === "sing") h += '<div class="desc">請接著提示歌詞唱下去！</div>';
    else if (!sg.prompt && !sg.noPrompt && pd.step === "sing") h += '<div class="desc">' + (singing ? "原曲停下的地方，接著唱下去！" : "聽原曲停在哪裡，看他接不接得下去") + "</div>";
    h += timerBar();
    var J = S.judge, rule;
    if (!sg.noPrompt && !sg.hasLyrics && !sg.hasMelody) rule = "這首還沒有歌詞和參考旋律，唱完由大家投票；判定唱對後會記下旋律，下次就能自動比對。";
    else if (!sg.noPrompt && !sg.hasLyrics) rule = "這首用旋律比對。";
    else if (!sg.prompt && sg.hasLyrics) rule = "唱出的歌詞會和整首歌的歌詞比對（歌名不算分，要唱出歌名以外至少 6 個字的歌詞）" + (sg.hasMelody ? "，也會比對旋律。" : "。");
    else rule = (J.mode === "all" ? "旋律和歌詞兩項都要過關" : "歌詞過關就算唱對；聽不到歌詞時才看旋律，歌詞明顯不對時交給大家投票") + (sg.noPrompt || sg.hasMelody ? "" : "（這題還沒有參考旋律，只比對歌詞）") + "。歌名和提示歌詞不算分。";
    if (pd.step === "sing") {
      if (singing) {
        if (!MKAudio.supported() || micFailed) {
          h += '<div class="desc">' + (micFailed ? "沒辦法使用麥克風" : "這個瀏覽器不能錄音") + "，唱完後改用投票判定。</div>";
          h += '<div class="row"><button class="btn primary" data-a="act" data-v="done">唱完了</button><button class="btn ghost" data-a="act" data-v="giveup">放棄（算唱錯）</button></div>';
        } else if (!rec) {
          h += '<div class="desc">按下「開始唱」會開始錄音，系統自動比對。' + esc(rule) + "</div>";
          h += '<div class="row"><button class="btn primary" data-a="recStart">🎙 開始唱</button><button class="btn ghost" data-a="act" data-v="giveup">放棄（算唱錯）</button></div>';
        } else if (rec.sending) h += '<div class="desc">分析中…</div>';
        else {
          h += '<div class="desc"><span class="rec-dot"></span>錄音中，唱完按「唱完了」；時間到會自動送出</div><div class="meter"><i id="recLevel"></i></div><div class="heard" id="recText">' + esc(rec.text) + "</div>";
          h += '<div class="row"><button class="btn primary" data-a="recStop">唱完了</button><button class="btn ghost" data-a="act" data-v="giveup">放棄（算唱錯）</button></div>';
        }
      } else h += '<div class="desc">仔細聽。系統會自動判定，分數接近門檻時才請大家投票。<br>' + esc(rule) + "</div>";
    } else {
      if (pd.scores && pd.scores.lyric == null && pd.scores.melody == null) h += '<div class="desc">這次沒辦法自動比對（沒有參考旋律，也沒有語音辨識結果），請大家投票</div>';
      else if (pd.scores) h += '<div class="desc">' + (pd.scores.note ? "系統" + esc(pd.scores.note) + "，沒辦法確定" : "自動比對分數接近門檻") + '，請大家決定</div><div class="scores"><span class="score">歌詞 ' + (pd.scores.note ? esc(pd.scores.note) : pctText(pd.scores.lyric)) + '</span><span class="score">旋律 ' + pctText(pd.scores.melody) + "</span></div>" + (pd.scores.transcript ? '<div class="heard">系統聽到：' + esc(pd.scores.transcript) + "</div>" : "");
      var voter = (pd.voters || []).indexOf(me) >= 0;
      if (voter && pd.myVote === null) h += '<div class="vote-row"><button class="btn good" data-a="vote" data-v="1">唱對了</button><button class="btn bad" data-a="vote" data-v="0">唱錯了</button></div>';
      else h += '<div class="desc">' + (voter ? "你投了「" + (pd.myVote ? "唱對了" : "唱錯了") + "」，" : "") + "等待投票（" + (pd.voted || []).length + " / " + (pd.voters || []).length + "）</div>";
    }
    return h;
  }

  // 公布答案時，在每個選項旁邊列出選了它的人
  function whoPicked(pids) {
    if (!pids.length) return "";
    return '<span class="who">' + pids.map(function (id) { return '<i class="' + (id === S.me ? "me" : "") + '">' + (id === S.me ? "你" : N(id)) + "</i>"; }).join("") + "</span>";
  }
  function guessView() {
    var pd = S.pending, me = S.me, h = "";
    if (S.status === "ended") return '<div class="head">猜歌結束</div>';
    if (!pd || !pd.guess) return '<div class="head">準備下一題…</div>';
    var g = pd.guess, rv = g.reveal;
    h += '<div class="head">第 ' + S.qIdx + " 題" + (S.qIdx === S.qTotal ? "（最後一題，分數加倍）" : "") + "</div>";
    if (rv) {
      if (rv.art) h += '<img class="cover" src="' + esc(rv.art) + '" alt="" onerror="this.remove()">';
      h += '<div class="reveal-title">〈' + esc(rv.title) + "〉</div><div class=\"desc\">" + esc(rv.artist) + "</div>";
      h += '<div class="ranklist">' + rv.results.slice().sort(function (x, y) { return y.pts - x.pts; }).map(function (r) {
        return "<div><span>" + N(r.pid) + "</span><b>" + (r.ok ? "+" + r.pts + "（" + r.sec + " 秒）" : r.opt ? "答錯" : "沒作答") + "</b></div>";
      }).join("") + "</div>";
      h += ansReplayBtn(S.answerClip);
      h += '<div class="opts">' + g.options.map(function (o) {
        var cls = o.id === rv.correctId ? " right" : o.id === g.mine ? " wrong" : "";
        var who = rv.results.filter(function (r) { return r.opt === o.id; }).map(function (r) { return r.pid; });
        return '<div class="opt' + cls + '"><span><div class="ti">' + (o.id === rv.correctId ? "✅ " : "") + esc(o.title) + '</div><div class="ar">' + esc(o.artist) + "</div></span>" + whoPicked(who) + "</div>";
      }).join("") + "</div>";
      return h + timerBar();
    }
    var open = fb.now() >= g.openAt;
    h += '<div class="desc">' + (g.clip ? (open ? "🔊 這是哪首歌？" : "🎧 準備聽…") : "這題沒有原曲片段") + "　已作答 " + g.answered.length + " / " + S.players.filter(function (p) { return p.connected; }).length + "</div>" + timerBar();
    h += '<div class="opts">' + g.options.map(function (o) {
      var mine = g.mine === o.id, can = open && !g.mine;
      return '<button class="opt' + (mine ? " picked" : "") + '" ' + (can ? 'data-a="guess" data-id="' + esc(o.id) + '"' : "disabled") + '><span><div class="ti">' + esc(o.title) + '</div><div class="ar">' + esc(o.artist) + "</div></span></button>";
    }).join("") + "</div>";
    if (g.mine) h += '<div class="desc">已作答，等其他人…</div>';
    if (!open) setTimeout(function () { if (S && S.pending && S.pending.guess && !S.pending.guess.reveal) render(); }, Math.max(50, g.openAt - fb.now() + 30));
    return h;
  }

  // ═════════ 共用畫布：筆畫即時寫進資料庫，其他人即時畫出來 ═════════
  // 一筆畫會切成好幾段送出，每段格式：「筆畫代號|顏色|粗細|x,y x,y …」，座標換算成 0–1000
  var pad = null, pendingRender = false;
  var PAD_COLORS = ["#222222", "#e53935", "#1e88e5", "#43a047", "#fdd835", "#fb8c00", "#8e24aa", "#6d4c41"];
  // 粗細（單位是畫布寬度的千分之一）：筆刷和橡皮擦各記各的
  var PAD_BRUSH = [2, 60, 12], PAD_ERASE = [10, 160, 40];
  function padPath(key) { return "rooms/" + session.room + "/canvas/" + key; }
  function createPad() {
    var el = document.createElement("div");
    el.className = "pad";
    var cv = document.createElement("canvas");
    cv.width = 800; cv.height = 800;
    el.appendChild(cv);
    var P = { el: el, cv: cv, ctx: cv.getContext("2d"), key: null, mode: null, recs: {}, listener: null, drawing: false, color: PAD_COLORS[0], size: PAD_BRUSH[2], esize: PAD_ERASE[2], eraser: false, sid: null, peek: null, lastW: 0, pts: [], sentFrom: 0, flushTimer: null, tmp: 0, posted: {} };
    P.render = function () {
      var c = P.ctx;
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, 800, 800);
      c.lineCap = "round"; c.lineJoin = "round";
      Object.keys(P.recs).sort().forEach(function (k) { drawRec(c, P.recs[k]); });
      if (P.drawing && P.pts.length - P.sentFrom >= 1) drawRec(c, segStr(P.pts.slice(Math.max(0, P.sentFrom - 1))));
      // 只畫在自己的畫面上：擦的時候看得到橡皮擦的範圍；調粗細時在中間示範實際大小
      var ring = null;
      if (P.drawing && P.eraser && P.pts.length) ring = { x: P.pts[P.pts.length - 1][0], y: P.pts[P.pts.length - 1][1], s: P.esize, er: true };
      else if (P.peek) ring = { x: 500, y: 500, s: P.peek.s, er: P.eraser };
      if (ring) {
        var rr = Math.max(1.5, ring.s * 0.4);
        c.beginPath(); c.arc(ring.x * 0.8, ring.y * 0.8, rr, 0, Math.PI * 2);
        if (!ring.er && P.peek) { c.fillStyle = P.color; c.fill(); }
        c.lineWidth = 2; c.setLineDash([6, 5]); c.strokeStyle = "rgba(90,90,110,.85)"; c.stroke(); c.setLineDash([]);
      }
    };
    // 調整粗細時，在畫板中間短暫示範實際大小
    P.showSize = function (s) {
      P.peek = { s: s };
      clearTimeout(P.peekTimer);
      P.peekTimer = setTimeout(function () { P.peek = null; P.render(); }, 900);
      P.render();
    };
    function segStr(pts) { return P.sid + "|" + (P.eraser ? "#ffffff" : P.color) + "|" + (P.eraser ? P.esize : P.size) + "|" + pts.map(function (p) { return p[0] + "," + p[1]; }).join(" "); }
    function drawRec(c, str) {
      if (typeof str !== "string") return;
      var f = str.split("|");
      if (f.length < 4) return;
      var pts = f[3].split(" ").map(function (q) { var a = q.split(","); return [+a[0] * 0.8, +a[1] * 0.8]; });
      if (!pts.length) return;
      c.strokeStyle = f[1]; c.fillStyle = f[1]; c.lineWidth = +f[2] * 0.8;
      if (pts.length === 1 || (pts.length === 2 && pts[0][0] === pts[1][0] && pts[0][1] === pts[1][1])) {
        c.beginPath(); c.arc(pts[0][0], pts[0][1], c.lineWidth / 2, 0, Math.PI * 2); c.fill(); return;
      }
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.stroke();
    }
    function point(e) {
      var r = cv.getBoundingClientRect();
      return [Math.max(0, Math.min(1000, Math.round((e.clientX - r.left) / r.width * 1000))), Math.max(0, Math.min(1000, Math.round((e.clientY - r.top) / r.height * 1000)))];
    }
    function flush(final) {
      if (!P.sid) return;
      var seg = P.pts.slice(Math.max(0, P.sentFrom - 1));
      if (seg.length < (final ? 1 : 2) || (P.sentFrom >= P.pts.length && !final)) return;
      if (P.sentFrom >= P.pts.length && final && P.sentFrom > 0) return;
      if (seg.length === 1) seg.push(seg[0]);
      var str = segStr(seg), tk = "~" + (++P.tmp + 1000000), key = P.key;
      P.recs[tk] = str;
      P.sentFrom = P.pts.length;
      fb.post(padPath(key), str).then(function (name) {
        if (P.key !== key) return;
        delete P.recs[tk];
        P.recs[name] = str;
        P.render();
      }).catch(function () { delete P.recs[tk]; P.render(); toast("有一筆沒有存到，請再畫一次"); });
    }
    cv.addEventListener("pointerdown", function (e) {
      if (P.mode !== "draw") return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      P.drawing = true;
      P.sid = Math.random().toString(36).slice(2, 7);
      P.pts = [point(e)];
      P.sentFrom = 0;
      clearInterval(P.flushTimer);
      P.flushTimer = setInterval(function () { flush(false); }, 150);
      P.render();
    });
    cv.addEventListener("pointermove", function (e) {
      if (!P.drawing) return;
      e.preventDefault();
      var p = point(e), last = P.pts[P.pts.length - 1];
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 4) return;
      P.pts.push(p);
      P.render();
    });
    function end() {
      if (!P.drawing) return;
      clearInterval(P.flushTimer);
      flush(true);
      P.drawing = false;
      P.sid = null; P.pts = []; P.sentFrom = 0;
      P.render();
      if (pendingRender) { pendingRender = false; render(); }
    }
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
    cv.addEventListener("pointerleave", function (e) { if (P.drawing && e.pointerType === "mouse") end(); });
    P.load = function (key, mode) {
      if (P.listener) { P.listener.close(); P.listener = null; }
      P.key = key; P.mode = mode; P.recs = {};
      P.render();
      if (mode === "draw") {
        fb.get(padPath(key)).then(function (d) { if (P.key === key) { for (var k in d || {}) P.recs[k] = d[k]; P.render(); } }).catch(function () {});
      } else {
        P.listener = fb.listen(padPath(key), function (d) { if (P.key !== key) return; P.recs = d || {}; P.render(); });
      }
    };
    P.unload = function () { if (P.listener) { P.listener.close(); P.listener = null; } P.key = null; P.mode = null; };
    P.undo = function () {
      var keys = Object.keys(P.recs).sort();
      if (!keys.length) return;
      var sid = String(P.recs[keys[keys.length - 1]]).split("|")[0];
      keys.forEach(function (k) {
        if (String(P.recs[k]).split("|")[0] !== sid) return;
        delete P.recs[k];
        if (k.charAt(0) !== "~") fb.del(padPath(P.key) + "/" + k).catch(function () {});
      });
      P.render();
    };
    P.clear = function () { P.recs = {}; P.render(); fb.del(padPath(P.key)).catch(function () {}); };
    return P;
  }
  // 畫面裡放一個 <div id="padHost">，render 完把同一個畫布搬進去（畫到一半不會被重繪打斷）
  function padSlot(key, mode) {
    var h = '<div id="padHost" data-key="' + esc(key) + '" data-mode="' + mode + '"></div>';
    if (mode === "draw") h += padBar();
    return h;
  }
  // 畫畫工具列（放在畫板下方）：筆刷／橡皮擦、粗細滑桿、顏色、復原、清除
  function padSizeDot(cur) {
    var er = !!cur.eraser, sz = er ? cur.esize : cur.size, w = (pad && pad.lastW) || 340, d = Math.max(3, Math.min(40, Math.round((sz / 1000) * w)));
    return '<i class="pad-dot' + (er ? " er" : "") + '" style="width:' + d + "px;height:" + d + "px" + (er ? "" : ";background:" + cur.color) + '"></i>';
  }
  function padBar() {
    var cur = pad || { color: PAD_COLORS[0], size: PAD_BRUSH[2], esize: PAD_ERASE[2], eraser: false }, er = !!cur.eraser, rg = er ? PAD_ERASE : PAD_BRUSH, sz = er ? cur.esize : cur.size;
    var h = '<div class="pad-bar">';
    h += '<div class="pad-row"><div class="pad-seg"><button class="' + (er ? "" : "on") + '" data-a="padTool" data-v="pen">' + GI("e-brush", "bi") + "筆刷</button>" +
      '<button class="' + (er ? "on" : "") + '" data-a="padTool" data-v="eraser">' + GI("e-eraser", "bi") + "橡皮擦</button></div>" +
      '<button class="pad-mini" data-a="padUndo">復原</button><button class="pad-mini" data-a="padClear">清除</button></div>';
    h += '<div class="pad-size"><span class="pad-dotbox" id="padDot">' + padSizeDot(cur) + '</span><input type="range" id="padSizeR" min="' + rg[0] + '" max="' + rg[1] + '" step="1" value="' + sz + '" aria-label="' + (er ? "橡皮擦" : "筆刷") + '粗細"><b id="padSizeV">' + sz + "</b></div>";
    h += '<div class="pad-colors' + (er ? " off" : "") + '">' + PAD_COLORS.map(function (c) { return '<button class="sw' + (!er && cur.color === c ? " on" : "") + '" style="background:' + c + '" data-a="padColor" data-v="' + c + '" aria-label="顏色"></button>'; }).join("") + "</div>";
    return h + "</div>";
  }
  function mountPad() {
    var host = document.getElementById("padHost");
    if (!host) { if (pad && pad.key) pad.unload(); return; }
    if (!pad) pad = createPad();
    var key = host.getAttribute("data-key"), mode = host.getAttribute("data-mode");
    if (pad.key !== key || pad.mode !== mode) pad.load(key, mode);
    if (pad.el.parentNode !== host) host.appendChild(pad.el);
    var w = pad.cv.clientWidth;
    if (w && w !== pad.lastW) { pad.lastW = w; var dot = document.getElementById("padDot"); if (dot) dot.innerHTML = padSizeDot(pad); }
  }

  // ── 你畫我猜 ──
  function drawView(P) {
    var me = S.me, drawer = P.drawer === me, h = "";
    h += '<div class="head">' + (drawer ? "輪到你畫" : N(P.drawer) + " 正在畫") + "</div>";
    if (P.step === "choose") {
      if (drawer) {
        h += '<div class="desc">選一個題目來畫' + (P.songs ? "（都是歌名）" : "") + "：</div>" + timerBar();
        h += '<div class="opts">' + P.options.map(function (w, i) { return '<button class="opt" data-a="drPick" data-v="' + i + '"><span><div class="ti">' + esc(w) + "</div></span></button>"; }).join("") + "</div>";
      } else h += '<div class="desc">' + N(P.drawer) + " 正在選題目…</div>" + timerBar();
      return h;
    }
    var rev = P.step === "reveal";
    if (drawer && !rev) h += '<div class="word-card"><small>你要畫的' + (P.songs ? "歌名" : "題目") + "</small><b>" + esc(P.word) + "</b><small>不能寫字、不能寫注音或英文</small></div>";
    else if (rev) h += '<div class="word-card"><small>答案</small><b>' + esc(P.word) + "</b>" + (P.artist ? "<small>" + esc(P.artist) + "</small>" : "") + "</div>";
    else if (P.word) h += '<div class="word-card"><small>你猜對了！+' + P.myPts + "</small><b>" + esc(P.word) + "</b></div>";
    else h += '<div class="word-card"><small>' + (P.songs ? "猜歌名" : "猜題目") + "・" + Array.from(P.pattern).length + " 個字" + (P.hint ? "・提示 " + P.hint : "") + '</small><b class="pattern">' + esc(P.pattern) + "</b></div>";
    h += timerBar();
    h += padSlot(P.canvas, drawer && !rev ? "draw" : "view");
    if (drawer && !rev) h += '<p><button class="btn ghost small" data-a="drSkip">畫不出來，直接公布</button></p>';
    if (!drawer && !rev && !P.word) {
      h += '<div class="row"><input id="drGuess" class="field grow" style="margin:0" maxlength="20" placeholder="輸入你的答案" autocomplete="off"><button class="btn primary" data-a="drGuess">猜</button></div>';
      if (P.myClose) h += '<div class="desc" style="color:var(--warn)">「' + esc(P.myClose) + "」很接近了！</div>";
    }
    h += '<div class="feed">' + P.feed.slice().reverse().map(function (f) {
      return "<div>" + (f.ok ? '<b style="color:var(--good)">' + N(f.pid) + " 猜對了！</b>" : f.near && f.text === null ? N(f.pid) + "：<i>很接近了</i>" : N(f.pid) + "：" + esc(f.text) + (f.near ? " <i>（很接近）</i>" : "")) + "</div>";
    }).join("") + "</div>";
    return h;
  }

  // ── 傳情畫意 ──
  function telephoneView(P) {
    var h = "";
    if (P.show) {
      var s = P.show;
      h += '<div class="head">' + N(s.owner) + " 的本子（第 " + (s.book + 1) + " / " + s.books + " 本）</div>";
      if (s.page < 0 || !s.cur) h += '<div class="word-card"><small>最一開始的題目</small><b>' + esc(s.word) + "</b></div>";
      else {
        var c = s.cur;
        h += '<div class="desc">第 ' + (s.page + 1) + " / " + s.pages + " 頁・" + N(c.by) + (c.type === "draw" ? " 畫的" : " 猜的") + "</div>";
        if (c.type === "draw") h += (s.prevText || s.page === 0 ? '<div class="muted small-t">他看到的是：「' + esc(s.page === 0 ? s.word : s.prevText) + "」</div>" : "") + padSlot(c.canvas, "view");
        else h += '<div class="word-card"><small>他覺得這張圖是</small><b>' + esc(c.text) + "</b></div>";
      }
      if (S.status !== "ended") h += '<div class="row"><button class="btn ghost" data-a="tpPrev">上一頁</button><button class="btn primary" data-a="tpNext">下一頁</button></div><div class="muted small-t">每個人都可以翻頁，大家看到的畫面會一起換。</div>';
      return h;
    }
    var t = P.task;
    if (!t) return '<div class="head">傳情畫意進行中…</div>';
    if (t.type === "draw") {
      h += '<div class="head">' + (t.firstPage ? "畫出你的題目" : "照著這段文字畫出來") + '</div><div class="word-card"><small>' + (t.firstPage ? "題目" : "上一棒寫的是") + "</small><b>" + esc(t.prompt) + "</b><small>不能寫字</small></div>" + timerBar();
      if (t.done) h += padSlot(t.canvas, "view") + '<div class="desc">已經交了，等其他人（' + P.doneCount + " 人完成）…</div>";
      else h += padSlot(t.canvas, "draw") + '<p><button class="btn primary" data-a="tpDone">畫好了，交出去</button></p>';
    } else {
      h += '<div class="head">這張圖畫的是什麼？</div>' + timerBar() + padSlot(t.viewCanvas, "view");
      if (t.done) h += '<div class="desc">你寫了「' + esc(t.mine) + "」，等其他人（" + P.doneCount + " 人完成）…</div>";
      else h += '<div class="row"><input id="tpText" class="field grow" style="margin:0" maxlength="24" placeholder="寫下你看到的" autocomplete="off"><button class="btn primary" data-a="tpText">交出去</button></div>';
    }
    return h;
  }

  // ── 吹牛骰 ──
  var DIE = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  var diceSel = null;
  function diceDefault(P) {
    if (!P.bid) return { qty: P.minQty, face: 2 };
    return P.bid.face < 6 ? { qty: P.bid.qty, face: P.bid.face + 1 } : { qty: Math.min(P.total, P.bid.qty + 1), face: 2 };
  }
  // 喊得不夠大時，按鈕先變灰並寫清楚要喊多少，不要等按下去才跳錯誤
  function diceBad(P) {
    var q = diceSel.qty, f = diceSel.face, b = P.bid;
    if (b && b.qty >= P.total && b.face === 6) return "已經喊到最大了，只能開！";
    if (q > P.total) return "場上只有 " + P.total + " 顆骰子";
    if (!b) return q < P.minQty ? "第一個人至少要喊 " + P.minQty + " 個" : "";
    if (q > b.qty || (q === b.qty && f > b.face)) return "";
    var more = b.qty < P.total ? "按 ＋ 增加數量" : "", big = b.face < 6 ? "選比 " + DIE[b.face] + " 大的點數" : "";
    return "要喊得比「" + b.qty + " 個 " + DIE[b.face] + "」大：" + (more && big ? more + "，或" + big : more || big);
  }
  function diceView(P) {
    var me = S.me, mine = P.turn === me && P.step === "bid", h = "";
    h += '<div class="head">' + (P.step === "bid" ? (mine ? "輪到你喊" : N(P.turn) + " 正在想…") : "開骰！") + "</div>";
    h += '<div class="desc">場上共 ' + P.total + " 顆骰子・" + (P.wild ? "一點萬用（可以當任何點數）" : "已經有人喊過一點，一點不萬用") + "</div>";
    if (P.result) {
      var r = P.result;
      h += '<div class="word-card"><small>' + N(r.opener) + " 開了 " + N(r.bid.by) + " 喊的</small><b>" + r.bid.qty + " 個 " + DIE[r.bid.face] + "</b><small>場上實際有 " + r.count + " 個" + (r.wild ? "（含萬用的一點）" : "") + "</small></div>";
      h += '<div class="gain">' + N(r.loser) + " 輸了，少一顆骰子</div>";
      h += '<div class="dice-all">' + P.order.filter(function (id) { return P.allDice[id]; }).map(function (id) {
        return "<div><span>" + N(id) + "</span><b>" + P.allDice[id].map(function (v) { var hit = v === r.bid.face || (r.wild && v === 1); return '<i class="' + (hit ? "hit" : "") + '">' + DIE[v] + "</i>"; }).join("") + "</b></div>";
      }).join("") + "</div>";
      return h + timerBar();
    }
    h += '<div class="dice-mine"><small>你的骰子（只有你看得到）</small><div>' + (P.myDice.length ? P.myDice.map(function (v) { return "<i>" + DIE[v] + "</i>"; }).join("") : "你已經出局了") + "</div></div>";
    h += P.bid ? '<div class="word-card"><small>' + N(P.bid.by) + " 喊</small><b>" + P.bid.qty + " 個 " + DIE[P.bid.face] + "</b></div>" : '<div class="desc">還沒有人喊，第一個人至少要喊 ' + P.minQty + " 個</div>";
    h += timerBar();
    if (mine) {
      if (!diceSel || diceSel.round !== P.round || diceSel.hist !== P.history.length) { var dd = diceDefault(P); diceSel = { round: P.round, hist: P.history.length, qty: dd.qty, face: dd.face }; }
      var dMin = P.bid ? P.bid.qty : P.minQty, dBad = diceBad(P);
      h += '<div class="dice-bid"><div class="row" style="justify-content:center"><button class="btn" data-a="dQty" data-v="-1"' + (diceSel.qty <= dMin ? " disabled" : "") + '>－</button><b class="dq">' + diceSel.qty + ' 個</b><button class="btn" data-a="dQty" data-v="1"' + (diceSel.qty >= P.total ? " disabled" : "") + '>＋</button></div>';
      h += '<div class="dice-faces">' + [1, 2, 3, 4, 5, 6].map(function (f) { return '<button class="' + (diceSel.face === f ? "on" : "") + '" data-a="dFace" data-v="' + f + '">' + DIE[f] + "</button>"; }).join("") + "</div>";
      if (dBad) h += '<div class="muted small-t" style="text-align:center">' + dBad + "</div>";
      h += '<div class="row" style="justify-content:center"><button class="btn primary" data-a="dBid"' + (dBad ? " disabled" : "") + ">喊「" + diceSel.qty + " 個 " + DIE[diceSel.face] + "」</button>" + (P.bid ? '<button class="btn bad" data-a="dOpen">開！</button>' : "") + "</div></div>";
    }
    if (P.history.length) h += '<div class="feed">' + P.history.slice().reverse().map(function (x) { return "<div>" + N(x.by) + "：" + x.qty + " 個 " + DIE[x.face] + (x.auto ? "（時間到自動喊）" : "") + "</div>"; }).join("") + "</div>";
    return h;
  }

  // ── 歌卡比大小 ──
  function cardsView(P) {
    var me = S.me, h = "", t = P.topic;
    h += '<div class="word-card"><small>第 ' + P.round + " / " + P.total + " 題" + (t.vote ? "・大家投票決定" : "") + "</small><b class=\"topic\">" + esc(t.text) + "</b>" + (t.note ? "<small>" + esc(t.note) + "</small>" : "") + "</div>";
    if (P.step === "pick") {
      h += timerBar();
      if (!P.myPlay) h += '<div class="desc">從手牌挑一張你覺得最符合的歌：</div>';
      else h += '<div class="desc">已出牌，等其他人（' + P.playedCount + " 人出了）…</div>";
      h += '<div class="opts">' + P.hand.map(function (c) {
        var on = P.myPlay === c.id;
        return '<button class="opt' + (on ? " picked" : "") + '" ' + (!P.myPlay ? 'data-a="cPlay" data-id="' + esc(c.id) + '"' : "disabled") + '><span><div class="ti">' + esc(c.title) + '</div><div class="ar">' + esc(c.artist) + "</div></span>" + (on ? "<span>出這張</span>" : "") + "</button>";
      }).join("") + "</div>";
      return h;
    }
    if (P.step === "vote") {
      h += timerBar() + '<div class="desc">' + (P.myVote ? "已投票，等其他人（" + P.votedCount + "）…" : "投給你覺得最符合的一首（不能投自己的）：") + "</div>";
      h += '<div class="opts">' + P.played.map(function (c) {
        var own = c.by === me, can = !P.myVote && !own && P.myPlay;
        return '<button class="opt' + (P.myVote === c.by ? " picked" : "") + '" ' + (can ? 'data-a="cVote" data-id="' + esc(c.by) + '"' : "disabled") + '><span><div class="ti">' + esc(c.title) + '</div><div class="ar">' + esc(c.artist) + "</div></span>" + (own ? "<span>你出的</span>" : "") + "</button>";
      }).join("") + "</div>";
      return h;
    }
    h += '<div class="opts">' + P.played.slice().sort(function (x, y) { return (y.win ? 1 : 0) - (x.win ? 1 : 0); }).map(function (c) {
      var val = t.vote ? (c.val || 0) + " 票" : c.val == null ? (t.lyrics ? "查不到歌詞" : "沒有資料") : c.val + " " + t.unit;
      return '<div class="opt' + (c.win ? " right" : "") + '"><span><div class="ti">' + esc(c.title) + '</div><div class="ar">' + esc(c.artist) + "・" + N(c.by) + "</div></span><b>" + val + (c.win ? GI("trophy", "ti") : "") + "</b></div>";
    }).join("") + "</div>";
    return h + timerBar();
  }

  // ── 關鍵字接唱（接力）──
  var kcRec = null;
  function kcKey() { var P = S && S.party; return P && P.kind === "kwchain" && P.step === "turn" && P.turn === S.me ? P.round + "|" + P.used.length + "|" + S.timerEndsAt : null; }
  function kcStart() {
    if (kcRec || !kcKey()) return;
    stopClip();
    kcRec = { key: kcKey(), text: "", sending: false };
    kcRec.ctrl = MKAudio.start({
      lang: "zh-TW",
      onLevel: function (rms) { var m = document.getElementById("recLevel"); if (m) m.style.width = Math.min(100, rms * 600) + "%"; },
      onText: function (t) { if (kcRec) kcRec.text = t; var el = document.getElementById("recText"); if (el) el.textContent = t; },
      onError: function (m) { toast(m); }
    });
    kcRec.ctrl.ready.catch(function () { micFailed = true; kcRec = null; render(); });
    render();
  }
  function kcStop() {
    if (!kcRec) return send({ t: "act", a: "sing", stt: false });
    if (kcRec.sending) return;
    kcRec.sending = true;
    render();
    kcRec.ctrl.stop().then(function (res) {
      kcRec = null;
      send({ t: "act", a: "sing", stt: !!res.stt, transcript: res.transcript || "" });
    });
  }
  function kwchainView(P) {
    var me = S.me, h = "";
    h += '<div class="head">輪流接唱這個字</div><div class="word-card"><b>' + esc(P.word) + "</b><small>直接唱出有這個字的歌詞，系統會認出是哪首歌；這輪唱過的歌不能再唱</small></div>";
    h += '<div class="desc">' + P.alive.map(function (id) { return (id === P.turn && P.step !== "reveal" ? "👉 " : "") + N(id); }).join("　") + (P.out.length ? '<br><span class="muted">出局：' + P.out.map(N).join("、") + "</span>" : "") + "</div>";
    if (P.step === "reveal") h += '<div class="gain">' + (P.winner ? N(P.winner) + " 撐到最後，+100！" : "這輪沒有人留下來") + "</div>" + timerBar();
    else if (P.step === "turn") {
      h += timerBar();
      if (P.turn === me) {
        if (!MKAudio.supported() || micFailed) h += '<div class="desc">這個瀏覽器不能錄音，唱完由大家投票。</div><div class="row"><button class="btn primary" data-a="kcStop">唱完了</button><button class="btn ghost" data-a="kcGiveup">接不下去</button></div>';
        else if (!kcRec) h += '<div class="row"><button class="btn primary" data-a="kcStart">🎙 開始唱</button><button class="btn ghost" data-a="kcGiveup">接不下去</button></div>';
        else if (kcRec.sending) h += '<div class="desc">分析中…</div>';
        else h += '<div class="desc"><span class="rec-dot"></span>錄音中…</div><div class="meter"><i id="recLevel"></i></div><div class="heard" id="recText">' + esc(kcRec.text) + '</div><div class="row"><button class="btn primary" data-a="kcStop">唱完了</button><button class="btn ghost" data-a="kcGiveup">接不下去</button></div>';
      } else h += '<div class="desc">🎤 輪到 ' + N(P.turn) + "</div>";
    } else if (P.step === "check") {
      h += '<div class="kw-check"><span class="ar-spin"></span>' + N(P.turn) + " 唱完了，正在比對是哪首歌…</div>" + (P.sung && P.sung.transcript ? '<div class="heard">系統聽到：' + esc(P.sung.transcript) + "</div>" : "") + timerBar();
    } else if (P.step === "vote") {
      h += '<div class="desc">' + N(P.turn) + (P.sung.title ? " 唱了〈" + esc(P.sung.title) + "〉。" : " 唱完了。") + (P.sung.transcript ? "系統聽到：「" + esc(P.sung.transcript) + "」" : "") + "</div>" + (P.note ? '<div class="kw-note">' + esc(P.note) + "</div>" : "") + timerBar();
      if (P.turn !== me && P.myVote === null) h += '<div class="vote-row"><button class="btn good" data-a="kcVote" data-v="1">有唱到這個字</button><button class="btn bad" data-a="kcVote" data-v="0">沒唱到</button></div>';
      else h += '<div class="desc">等待投票（' + P.voted.length + "）</div>";
    }
    if (P.used.length) h += '<div class="feed">' + P.used.slice().reverse().map(function (u) { return "<div>" + N(u.by) + "：" + (u.song || u.title ? "〈" + esc(u.song ? u.song.title : u.title) + "〉" : "（大家投票通過）") + (u.song && u.song.artist ? '<span class="muted">' + esc(u.song.artist) + "</span>" : "") + "</div>"; }).join("") + "</div>";
    return h;
  }

  // ── 德國心臟病 ──
  var hgSeen = {}, hgRang = {}, bellUrl = null, bellAudio = null;
  function bellSound() {
    try {
      if (!bellUrl) {
        var rate = 22050, n = Math.floor(rate * 0.9), buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
        function w(o, str) { for (var i = 0; i < str.length; i++) dv.setUint8(o + i, str.charCodeAt(i)); }
        w(0, "RIFF"); dv.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
        dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, n * 2, true);
        for (var i = 0; i < n; i++) {
          var t = i / rate, env = Math.exp(-t * 5) * Math.min(1, t * 400);
          var v = Math.sin(2 * Math.PI * 1568 * t) * 0.6 + Math.sin(2 * Math.PI * 2350 * t) * 0.3 + Math.sin(2 * Math.PI * 3136 * t) * 0.15;
          dv.setInt16(44 + i * 2, Math.round(v * 0.45 * env * 32767), true);
        }
        bellUrl = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
        bellAudio = new Audio(bellUrl);
      }
      bellAudio.volume = vol;
      bellAudio.currentTime = 0;
      var pr = bellAudio.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function hgCard(c, P) {
    if (!c) return '<div class="hg-card empty">－</div>';
    var f = P.fruits[c.f], icons = "";
    for (var i = 0; i < c.n; i++) icons += "<i>" + f.e + "</i>";
    return '<div class="hg-card f' + c.f + ' n' + c.n + '">' + icons + "</div>";
  }
  function halliView(P) {
    var me = S.me, h = "";
    if (hgSeen[P.seq] == null) hgSeen[P.seq] = fb.now();
    var left = Math.max(0, Math.ceil((P.endsAt - fb.now()) / 1000));
    h += '<div class="head">' + (P.step === "pause" ? "結算中…" : P.turn === me ? "輪到你翻牌" : "輪到 " + N(P.turn) + " 翻牌") + '</div><div class="desc">同一種水果剛好 5 個就按鈴！剩 ' + Math.floor(left / 60) + " 分 " + (left % 60) + " 秒</div>";
    if (P.last) {
      var L = P.last;
      if (P.step === "pause") {
        if (L.win) h += '<div class="gain">' + N(L.win) + " 最快按鈴（" + L.rt + " 秒），收走 " + L.n + " 張！</div>";
        L.wrong.forEach(function (x) { h += '<div class="gain" style="color:var(--bad)">' + N(x.pid) + " 按錯了，給大家 " + x.gave + " 張</div>"; });
      }
    }
    var many = P.order.length > 3; // 四個人以上縮成一排四張，所有的牌和鈴才能同時看到
    h += '<div class="hg-table' + (many ? " many" : "") + '">' + P.order.map(function (id) {
      var out = P.out.indexOf(id) >= 0;
      return '<div class="hg-seat' + (id === P.turn && P.step === "play" ? " turn" : "") + (out ? " out" : "") + '"><div class="hg-name">' + N(id) + (id === me ? "（你）" : "") + "</div>" + hgCard(P.tops[id], P) + '<div class="muted small-t">' + (many ? "手上 " + P.deck[id] + "<br>桌上 " + P.up[id] : "手上 " + P.deck[id] + " 張・桌上 " + P.up[id] + " 張") + "</div></div>";
    }).join("") + "</div>";
    if (S.status !== "playing") return h;
    var rang = hgRang[P.seq];
    var flipMe = P.turn === me && P.step === "play";
    h += timerBar() + '<div class="stick-bar hg-bar"><button class="bigbtn hg-bell" data-a="hgRing"' + (P.step !== "play" || rang ? " disabled" : "") + ">" + (rang ? "🔔 已按鈴" : "🔔 叮！") + "</button>";
    h += '<button class="btn' + (flipMe ? ' primary" data-a="hgFlip"' : '" disabled') + ">" + (flipMe ? "🂠 翻牌" : P.step === "play" ? "等 " + N(P.turn) + " 翻" : "結算中") + "</button></div>";
    return h;
  }

  // ── UNO ──
  var unoWild = null;
  var UNO_SYM = { skip: "⊘", rev: "⇄", d2: "+2", wild: "🌈", w4: "+4" };
  function unoCard(c, attrs, cls) {
    var v = UNO_SYM[c.v] || c.v;
    return "<" + (attrs ? "button " + attrs : "div") + ' class="uno-card c-' + c.c + (cls ? " " + cls : "") + '"><span>' + v + "</span></" + (attrs ? "button" : "div") + ">";
  }
  function unoView(P) {
    var me = S.me, mine = P.turn === me && P.step === "play", h = "";
    var CN = { r: "紅", y: "黃", g: "綠", b: "藍" };
    h += '<div class="head">' + (P.step === "roundEnd" || S.status === "ended" ? (P.roundWin ? N(P.roundWin.pid) + " 出完牌了！+" + P.roundWin.pts + " 分" : "這局結束") : mine && P.pending ? "累積 +" + P.pending + "！疊上去，或抽 " + P.pending + " 張" : mine ? "輪到你出牌" : "輪到 " + N(P.turn) + (P.pending ? "（累積 +" + P.pending + "）" : "")) + "</div>";
    h += '<div class="uno-table"><div class="uno-pile">' + unoCard(P.top, null, "big") + '<div class="uno-color c-' + P.color + '">現在是' + CN[P.color] + "色</div></div>";
    h += '<div class="uno-info"><div>' + (P.dir === 1 ? "↻ 順時針" : "↺ 逆時針") + "</div><div>牌堆剩 " + P.deckCount + " 張</div></div></div>";
    h += '<div class="uno-seats">' + P.order.map(function (id) {
      return '<span class="' + (id === P.turn ? "turn" : "") + '">' + N(id) + " " + P.counts[id] + " 張" + (P.counts[id] === 1 ? " ⚠️" : "") + "</span>";
    }).join("") + "</div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    if (P.risk && P.risk !== me) h += '<div class="row" style="justify-content:center"><button class="btn bad" data-a="unoCatch">🫵 抓！' + N(P.risk) + " 沒喊 UNO</button></div>";
    if (P.step === "roundEnd" || S.status === "ended") {
      if (P.hands) h += '<div class="feed">' + P.order.filter(function (id) { return P.hands[id].length; }).map(function (id) { return "<div>" + N(id) + "：" + P.hands[id].map(function (c) { return (c.c === "w" ? "" : CN[c.c]) + (UNO_SYM[c.v] || c.v); }).join("、") + "</div>"; }).join("") + "</div>";
      return h + timerBar();
    }
    h += timerBar();
    if (mine && unoWild) {
      h += '<div class="desc">選一個顏色</div><div class="uno-pick">' + ["r", "y", "g", "b"].map(function (c) { return '<button class="uno-card c-' + c + '" data-a="unoColor" data-v="' + c + '"><span>' + CN[c] + "</span></button>"; }).join("") + '</div><p style="text-align:center"><button class="btn ghost small" data-a="unoColor" data-v="">取消</button></p>';
    }
    var can = {};
    P.canPlay.forEach(function (id) { can[id] = 1; });
    h += '<div class="muted small-t">你的手牌（' + P.hand.length + " 張）" + (mine ? (P.pending ? "：亮的牌可以疊上去" : "：亮的牌可以出") : "") + "</div>";
    h += '<div class="uno-hand">' + P.hand.map(function (c) {
      var ok = mine && can[c.id];
      return unoCard(c, ok ? 'data-a="unoPlay" data-id="' + esc(c.id) + '"' : "disabled", ok ? "can" : mine ? "dim" : "") ;
    }).join("") + "</div>";
    var btns = "";
    if (mine && P.pending) btns += '<button class="btn bad" data-a="unoDraw">抽 ' + P.pending + " 張</button>";
    else if (mine && !P.drawn) btns += '<button class="btn" data-a="unoDraw">抽一張</button>';
    if (mine && P.drawn) btns += '<button class="btn" data-a="unoPass">不出</button>';
    if (P.hand.length <= 2 && !P.saidUno) btns += '<button class="btn primary" data-a="unoSay">UNO!</button>';
    if (btns) h += '<div class="row" style="justify-content:center;margin-top:10px">' + btns + "</div>";
    return h;
  }

  // ── Emoji 猜歌 ──
  function guessFeed(feed) {
    return '<div class="feed">' + feed.slice().reverse().map(function (f) {
      return "<div>" + (f.ok ? '<b style="color:var(--good)">' + N(f.pid) + " 猜對了！</b>" : f.near && f.text === null ? N(f.pid) + "：<i>很接近了</i>" : N(f.pid) + "：" + esc(f.text) + (f.near ? " <i>（很接近）</i>" : "")) + "</div>";
    }).join("") + "</div>";
  }
  function emojiView(P) {
    var me = S.me, giver = P.giver === me, rev = P.step === "reveal" || S.status === "ended", h = "";
    h += '<div class="head">' + (giver ? "輪到你出題" : N(P.giver) + " 出題") + "</div>";
    if (P.step === "choose") {
      if (giver) h += '<div class="desc">選一首歌，等一下只能用表情符號形容它：</div><div class="opts">' + P.options.map(function (o, i) { return '<button class="opt" data-a="emPick" data-v="' + i + '"><span><div class="ti">' + esc(o.title) + '</div><div class="ar">' + esc(o.artist) + "</div></span></button>"; }).join("") + "</div>";
      else h += '<div class="desc">' + N(P.giver) + " 正在選歌…</div>";
      return h + timerBar();
    }
    if (P.step === "clue") {
      if (giver) {
        h += '<div class="word-card"><small>你要形容的歌</small><b>' + esc(P.song.title) + "</b><small>" + esc(P.song.artist) + "</small></div>";
        h += '<div class="desc">只能用表情符號（最多 8 個），不能打字、不能用數字。用手機鍵盤的 <span class="ke">😀</span> 切換到表情符號。</div>';
        h += '<div class="row"><input id="emClue" class="field grow emoji-in" style="margin:0" placeholder="😀🎵…" autocomplete="off"><button class="btn primary" data-a="emClue">送出提示</button></div>';
        h += '<p><button class="btn ghost small" data-a="emSkip">想不到，直接公布</button></p>';
      } else h += '<div class="desc">' + N(P.giver) + " 正在想表情符號…</div>";
      return h + timerBar();
    }
    h += '<div class="emoji-clue">' + esc(P.clue || "（沒有提示）") + "</div>";
    if (rev) h += '<div class="word-card"><small>答案</small><b>' + esc(P.song ? P.song.title : "") + "</b>" + (P.song ? "<small>" + esc(P.song.artist) + "</small>" : "") + "</div>";
    else if (P.song && !giver) h += '<div class="word-card"><small>你猜對了！+' + P.myPts + "</small><b>" + esc(P.song.title) + "</b></div>";
    else if (giver) h += '<div class="word-card"><small>答案（只有你看得到）</small><b>' + esc(P.song.title) + "</b></div>";
    h += timerBar();
    if (!rev && giver) h += '<p><button class="btn ghost small" data-a="emSkip">他們猜不到，直接公布</button></p>';
    if (!rev && !giver && !P.song) {
      h += '<div class="row"><input id="emGuess" class="field grow" style="margin:0" maxlength="40" placeholder="輸入歌名" autocomplete="off"><button class="btn primary" data-a="emGuess">猜</button></div>';
      if (P.myClose) h += '<div class="desc" style="color:var(--warn)">「' + esc(P.myClose) + "」很接近了！</div>";
      if (P.rescue) h += '<div class="desc">還沒猜到？從四個選項挑一個（答對分數減半，只能選一次）：</div><div class="opts">' + P.rescue.map(function (o) { return '<button class="opt" data-a="emOpt" data-id="' + esc(o.id) + '"><span><div class="ti">' + esc(o.title) + '</div><div class="ar">' + esc(o.artist) + "</div></span></button>"; }).join("") + "</div>";
      else if (P.optWrong) h += '<div class="desc" style="color:var(--bad)">選錯了，還可以繼續打歌名猜</div>';
      else if (P.rescueAt && fb.now() < P.rescueAt) h += '<div class="muted small-t">猜不到的話，' + Math.ceil((P.rescueAt - fb.now()) / 1000) + " 秒後會出現選項</div>";
    }
    return h + guessFeed(P.feed);
  }

  // ── 音樂快問快答 ──
  function quizView(P) {
    var me = S.me, rev = P.step === "reveal" || S.status === "ended", h = "";
    var open = fb.now() >= P.openAt;
    h += '<div class="head">' + esc(P.text || "") + "</div>";
    if (P.type === "listen" && !rev) h += '<div class="desc">' + (open ? "🔊 正在播放，選出歌手" : "🔊 準備播放…") + "</div>";
    h += timerBar();
    h += '<div class="opts">' + (P.options || []).map(function (o, i) {
      var cls = "opt";
      if (rev && i === P.answer) cls += " right";
      else if (rev && P.mine === i) cls += " wrong";
      else if (P.mine === i) cls += " picked";
      var can = !rev && open && P.mine === null;
      var who = rev ? (P.results || []).filter(function (r) { return r.i === i; }).map(function (r) { return r.pid; }) : [];
      return '<button class="' + cls + '" ' + (can ? 'data-a="qzAns" data-v="' + i + '"' : "disabled") + "><span>" + (rev && i === P.answer ? "✅ " : "") + esc(o) + "</span>" + whoPicked(who) + "</button>";
    }).join("") + "</div>";
    if (!rev) {
      if (P.mine !== null) h += '<div class="desc">已作答，等其他人（' + P.answered + "）…</div>";
      if (!open) setTimeout(function () { if (S && S.party && S.party.kind === "quiz" && S.party.step === "answer") render(); }, Math.max(50, P.openAt - fb.now() + 30));
      return h;
    }
    if (P.song) h += '<div class="desc">〈' + esc(P.song.title) + "〉" + esc(P.song.artist) + (P.song.year ? "・" + P.song.year : "") + "</div>";
    h += '<div class="ranklist">' + (P.results || []).slice().sort(function (x, y) { return y.pts - x.pts; }).map(function (r) {
      return "<div><span>" + N(r.pid) + "</span><b>" + (r.ok ? "+" + r.pts + "（" + r.sec + " 秒）" : r.i !== null ? "答錯" : "沒作答") + "</b></div>";
    }).join("") + "</div>";
    return h;
  }

  // ── 歌詞填空 ──
  function fillView(P) {
    var rev = P.step === "reveal" || S.status === "ended", h = "";
    if (P.step === "loading") return '<div class="head">正在準備歌詞…</div><div class="desc">第一次查歌詞要幾秒鐘</div>';
    h += '<div class="head">〈' + esc(P.title) + "〉" + esc(P.artist) + "</div>";
    if (P.prev) h += '<div class="lyric"><span class="lb">上一句</span>' + esc(P.prev) + "</div>";
    if (rev && P.line) {
      var i = P.line.indexOf(P.answer);
      var full = i >= 0 ? esc(P.line.slice(0, i)) + '<b class="fill-ans">' + esc(P.answer) + "</b>" + esc(P.line.slice(i + P.answer.length)) : esc(P.line);
      h += '<div class="lyric answer fill-line">' + full + "</div>";
    } else h += '<div class="lyric fill-line">' + esc(P.shown) + "</div>";
    h += '<div class="desc">' + (P.en ? "缺 " + P.n + " 個英文單字" : "缺 " + P.n + " 個字") + (P.hint && !rev ? "・提示：第一個字是「" + esc(P.hint) + "」" : "") + "</div>";
    h += timerBar();
    if (!rev) {
      if (P.myPts) h += '<div class="gain">答對了！+' + P.myPts + "</div>";
      else {
        h += '<div class="row"><input id="flAns" class="field grow" style="margin:0" maxlength="40" placeholder="' + (P.en ? "缺的英文單字" : "缺的字") + '" autocomplete="off"><button class="btn primary" data-a="flAns">送出</button></div>';
        if (P.myTries) h += '<div class="desc" style="color:var(--bad)">不對，再試試（已經猜了 ' + P.myTries + " 次）</div>";
      }
      if (P.solved.length) h += '<div class="desc">已經答對：' + P.solved.map(N).join("、") + "</div>";
    }
    return h;
  }

  // ── 音樂賓果 ──
  var bgSwapMode = false;
  function bingoView(P) {
    var rev = P.step === "reveal", h = "", playing = S.status === "playing";
    var goal = P.need === 10 ? "整張圈滿" : "連成 " + P.need + " 條線";
    var missedN = P.card.filter(function (c) { return c.missed; }).length;
    var swapping = bgSwapMode && playing && P.swaps > 0 && missedN > 0 && P.canSwap;
    if (!swapping) bgSwapMode = false;
    if (swapping) {
      h += '<div class="head">換歌卡：點一格錯過的歌</div><div class="desc">那一格會換成一首後面才會放的新歌</div>';
    } else {
      h += '<div class="head">' + (rev ? "剛剛是〈" + esc(P.last.title) + "〉" : "🔊 聽出是哪首歌，卡上有就點它") + "</div>";
      h += '<div class="desc">' + (rev ? esc(P.last.artist) + (P.last.onCard ? "・你的卡上有這首" : "・你的卡上沒有這首") : "先" + goal + "的人贏") + "</div>";
    }
    if (P.wrongNow && !rev && !swapping) h += '<div class="desc" style="color:var(--bad)">點錯了！那一格鎖住到下一首歌結束</div>';
    h += timerBar();
    h += '<div class="bingo-card' + (swapping ? " swapping" : "") + '">' + P.card.map(function (c, i) {
      var cls = "bingo-cell" + (c.on ? " on" : "") + (c.lock ? " lock" : "") + (c.missed ? " missed" : "") + (c.fresh ? " fresh" : "");
      var attr = swapping ? (c.missed ? 'data-a="bgSwap" data-v="' + i + '"' : "disabled") : (!rev && !c.on && !c.lock && playing ? 'data-a="bgMark" data-v="' + i + '"' : "disabled");
      var tag = c.on ? '<i class="ck">✓</i>' : c.lock ? '<i class="ck">🔒</i>' : c.fresh ? '<i class="bg-tag new">新歌</i>' : c.missed ? '<i class="bg-tag">錯過</i>' : "";
      return '<button class="' + cls + '" ' + attr + '><span class="t">' + esc(c.title) + '</span><span class="a">' + esc(c.artist) + "</span>" + tag + "</button>";
    }).join("") + "</div>";
    if (P.swapMax && playing) {
      var why = !P.swaps ? "用完了" : !missedN ? "還沒有錯過的歌" : !P.canSwap ? "後面沒有新歌了" : "";
      h += '<div class="bg-items"><div class="bg-item' + (swapping ? " on" : "") + '"><span class="bg-ic">' + GI("e-swapcard", "e") + '</span><div class="bg-it"><b>換歌卡 <em>× ' + P.swaps + "</em></b><small>" + (why || "把一格錯過的歌換成還沒放的新歌") + "</small></div>" +
        (swapping ? '<button class="btn ghost small" data-a="bgSwapMode" data-v="0">取消</button>' : '<button class="btn cyan small" data-a="bgSwapMode" data-v="1"' + (why ? " disabled" : "") + ">使用</button>") + "</div></div>";
    }
    h += '<div class="uno-seats">' + Object.keys(P.prog).map(function (id) { return "<span>" + N(id) + " 圈 " + P.prog[id].marked + " 格・" + P.prog[id].lines + " 線" + (P.swapMax ? "・換歌卡 " + P.prog[id].swaps : "") + "</span>"; }).join("") + "</div>";
    return h;
  }

  // ── 騙子酒吧 ──
  var lbSel = {}, lbSelKey = null, lbHeardShot = 0, sfx = {};
  function sfxPlay(kind) {
    try {
      if (!sfx[kind]) {
        var rate = 22050, len = kind === "bang" ? 0.7 : 0.12, n = Math.floor(rate * len), buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
        function w(o, str) { for (var i = 0; i < str.length; i++) dv.setUint8(o + i, str.charCodeAt(i)); }
        w(0, "RIFF"); dv.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
        dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, n * 2, true);
        var lp = 0;
        for (var i = 0; i < n; i++) {
          var t = i / rate, v;
          if (kind === "bang") { lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4; v = lp * Math.exp(-t * 7) * 1.6 + Math.sin(2 * Math.PI * 60 * t) * Math.exp(-t * 10) * 0.6; }
          else v = (Math.random() * 2 - 1) * Math.exp(-t * 90) * 0.9 + Math.sin(2 * Math.PI * 2200 * t) * Math.exp(-t * 120) * 0.5;
          dv.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(v * 0.6 * 32767))), true);
        }
        sfx[kind] = new Audio(URL.createObjectURL(new Blob([buf], { type: "audio/wav" })));
      }
      sfx[kind].volume = vol;
      sfx[kind].currentTime = 0;
      var pr = sfx[kind].play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function lbCard(c, attrs, cls) {
    var label = c.t === "J" ? GI("e-joker", "e") : c.t, ic = { K: "e-crown", Q: "e-princess", A: "e-gem" }[c.t];
    return "<" + (attrs ? "button " + attrs : "div") + ' class="lb-card' + (c.t === "J" ? " joker" : "") + (c.devil ? " devil" : "") + (cls ? " " + cls : "") + '">' + (ic ? '<s>' + GI(ic, "e") + "</s>" : "") + "<b>" + label + "</b>" + (c.devil ? "<i>" + GI("e-devil", "e") + "</i>" : "") + "</" + (attrs ? "button" : "div") + ">";
  }
  function liarbarView(P) {
    var me = S.me, mine = P.turn === me && P.step === "play", h = "";
    var key = P.round + "|" + P.turn + "|" + P.pileCount;
    if (key !== lbSelKey) { lbSel = {}; lbSelKey = key; }
    if (P.shots && P.shotSeq !== lbHeardShot) {
      lbHeardShot = P.shotSeq;
      sfxPlay("click");
      if (P.shots.some(function (s) { return s.dead; })) setTimeout(function () { sfxPlay("bang"); }, 350);
    }
    h += '<div class="lb-table">' + lbCard({ t: P.table }, null, "big") + '<div><div class="head" style="margin:0">' + P.table + " 桌</div><div class=\"desc\">" + P.table + " 和 🃏 鬼牌是真話" + (P.devilLive ? "，😈 惡魔牌只能單獨出" : "") + "</div></div></div>";
    h += '<div class="lb-seats">' + P.order.map(function (id) {
      var dead = P.alive.indexOf(id) < 0;
      return '<div class="lb-seat' + (id === P.turn && P.step === "play" ? " turn" : "") + (dead ? " dead" : "") + '"><div class="nm">' + N(id) + "</div><div>" + (dead ? "💀 出局" : "🂠 " + P.counts[id] + " 張") + '</div><div class="muted small-t">🔫 已扣 ' + P.pulls[id] + " 次</div></div>";
    }).join("") + "</div>";
    if (P.step === "reveal" || P.step === "shot" || (S.status === "ended" && P.rev)) {
      var R = P.rev;
      h += '<div class="desc">' + N(R.by) + "：「騙子！」翻開 " + N(R.acc) + " 的牌</div>";
      h += '<div class="lb-hand">' + R.cards.map(function (c) { return lbCard(c, null, c.truth ? "truth" : "lie"); }).join("") + "</div>";
      h += '<div class="gain" style="color:' + (R.devil || R.lie ? "var(--bad)" : "var(--good)") + '">' + (R.devil ? "😈 是惡魔牌！" + R.shooters.map(N).join("、") + " 都要開槍" : R.lie ? N(R.acc) + " 說謊！要開槍" : N(R.acc) + " 說的是真話！" + N(R.by) + " 要開槍") + "</div>";
      if (P.shots) h += P.shots.map(function (s) { return '<div class="lb-shot' + (s.dead ? " dead" : "") + '">🔫 ' + N(s.pid) + "（第 " + s.n + " 發）" + (s.dead ? "💥 砰！出局" : "……喀，空包彈") + "</div>"; }).join("");
      else h += '<div class="lb-shot">🔫 ' + R.shooters.map(N).join("、") + " 舉起槍……</div>";
      return h + timerBar();
    }
    if (P.last) h += '<div class="desc">' + N(P.last.by) + " 蓋了 " + P.last.n + " 張，說都是 " + P.table + "（桌上共 " + P.pileCount + " 張）</div>";
    else h += '<div class="desc">' + (mine ? "你先出" : N(P.turn) + " 先出") + "，第一手不能喊騙子</div>";
    h += timerBar();
    var nSel = Object.keys(lbSel).length;
    h += '<div class="muted small-t">你的手牌' + (mine && !P.mustCall ? "（點選 1～3 張）" : "") + "</div>";
    h += '<div class="lb-hand">' + (P.hand.length ? P.hand.map(function (c) {
      var can = mine && !P.mustCall;
      return lbCard(c, can ? 'data-a="lbSel" data-id="' + esc(c.id) + '"' : "disabled", lbSel[c.id] ? "sel" : "");
    }).join("") : '<div class="muted">沒有牌了，這輪跳過</div>') + "</div>";
    if (mine) {
      var btns = "";
      if (!P.mustCall) btns += '<button class="btn primary" data-a="lbPlay"' + (nSel ? "" : " disabled") + ">蓋牌出 " + (nSel || "") + " 張，說是 " + P.table + "</button>";
      if (P.canCall) btns += '<button class="btn bad" data-a="lbCall">騙子！</button>';
      h += '<div class="row" style="justify-content:center;margin-top:10px">' + btns + "</div>";
      if (P.mustCall) h += '<div class="desc">其他人都沒牌了，你只能喊騙子</div>';
    }
    return h;
  }

  // ── 誰是牛頭王 ──
  function nmCard(c, attrs, cls) {
    var heads = c.b >= 7 ? "🐮×7" : c.b >= 5 ? "🐮×5" : new Array(c.b + 1).join("🐮");
    return "<" + (attrs ? "button " + attrs : "div") + ' class="nm-card b' + c.b + (cls ? " " + cls : "") + '"><b>' + c.n + "</b><i>" + heads + "</i></" + (attrs ? "button" : "div") + ">";
  }
  function nimmtView(P) {
    var me = S.me, h = "";
    var rowHeads = function (row) { return row.reduce(function (t, c) { return t + c.b; }, 0); };
    var choosing = P.step === "choose" && P.chooser === me;
    h += '<div class="head">' + (P.step === "pick" ? "選一張牌（大家同時出）" : P.step === "choose" ? (choosing ? "你的牌比每一列都小，選一列收走" : N(P.chooser) + " 正在選要收哪一列") : "放牌中…") + "</div>";
    h += '<div class="nm-rows">' + P.rows.map(function (row, i) {
      return '<div class="nm-row"><span class="nm-rn">' + (i + 1) + "</span>" + row.map(function (c) { return nmCard(c); }).join("") + (row.length >= 5 ? '<span class="nm-warn">下一張收走！</span>' : "") +
        (choosing ? '<button class="btn small bad" data-a="nmRow" data-v="' + i + '">收走（' + rowHeads(row) + " 頭）</button>" : "") + "</div>";
    }).join("") + "</div>";
    if (P.shown) h += '<div class="muted small-t">這一手大家出的牌（由小到大放）</div><div class="nm-shown">' + P.shown.map(function (x) { return "<div>" + nmCard(x) + "<small>" + N(x.pid) + "</small></div>"; }).join("") + "</div>";
    if (P.took && P.took.length) h += P.took.map(function (t) { return '<div class="desc" style="color:var(--bad)">' + N(t.pid) + " 收走 " + t.n + " 個牛頭</div>"; }).join("");
    h += timerBar();
    if (P.step === "pick") h += '<div class="desc">' + (P.myPick != null ? "你出了 " + P.myPick + "，等其他人（" + P.picked.length + "）…" : "") + "</div>";
    h += '<div class="muted small-t">你的手牌</div><div class="nm-hand">' + P.hand.map(function (c) {
      var can = P.step === "pick" && P.myPick == null && S.status === "playing";
      return nmCard(c, can ? 'data-a="nmPick" data-v="' + c.n + '"' : "disabled", P.myPick === c.n ? "sel" : "");
    }).join("") + "</div>";
    return h;
  }

  // ── 蟑螂撲克 ──
  var ckSel = { card: null, claim: null, to: null }, ckKey = null;
  function ckIcon(P, a) { return P.animals[a].e; }
  function roachView(P) {
    var me = S.me, h = "", ch = P.chain;
    var key = P.step + "|" + P.active + "|" + (ch ? ch.to + ch.passes : "");
    if (key !== ckKey) { ckSel = { card: null, claim: null, to: null }; ckKey = key; }
    var A = P.animals;
    h += '<div class="ck-fronts">' + P.order.map(function (id) {
      var f = P.front[id], items = f.map(function (n, a) { return n ? '<span class="' + (n >= 3 ? "hot" : "") + '">' + A[a].e + "×" + n + "</span>" : ""; }).join("");
      return '<div class="ck-front' + ((P.step === "give" && id === P.active) || (ch && ch.to === id) ? " turn" : "") + '"><b>' + N(id) + '</b><small>手牌 ' + P.counts[id] + "</small><div>" + (items || '<span class="muted">（還沒收到）</span>') + "</div></div>";
    }).join("") + "</div>";
    if (P.last && (P.step === "reveal" || S.status === "ended")) {
      var L = P.last;
      h += '<div class="ck-reveal">' + A[L.card].e + '</div><div class="desc">' + N(L.by) + " 猜「" + (L.sayTrue ? "是" : "不是") + A[L.claim].n + "」，翻開是" + A[L.card].n + "</div>";
      h += '<div class="gain" style="color:' + (L.right ? "var(--good)" : "var(--bad)") + '">' + (L.right ? "猜對了！" : "猜錯了！") + N(L.loser) + " 收下這張</div>";
      return h + timerBar();
    }
    if (P.step === "give") {
      if (P.active !== me) return h + '<div class="desc">' + N(P.active) + " 正在挑一張牌交給別人…</div>" + timerBar();
      h += '<div class="head">輪到你：挑一張牌，說它是什麼，交給一個人</div>' + timerBar();
      var cnt = {};
      P.hand.forEach(function (a) { cnt[a] = (cnt[a] || 0) + 1; });
      h += '<div class="muted small-t">挑一張牌</div><div class="ck-pick">' + Object.keys(cnt).map(function (a) { return '<button class="ck-btn' + (String(ckSel.card) === a ? " on" : "") + '" data-a="ckCard" data-v="' + a + '">' + A[a].e + "<small>" + A[a].n + "×" + cnt[a] + "</small></button>"; }).join("") + "</div>";
    } else if (ch && ch.to === me) {
      h += '<div class="head">' + N(ch.from) + " 交給你一張牌：「這是" + A[ch.claim].e + A[ch.claim].n + "」</div>" + timerBar();
      if (!ch.peeked) {
        h += '<div class="row" style="justify-content:center"><button class="btn good" data-a="ckGuess" data-v="1">是' + A[ch.claim].n + '</button><button class="btn bad" data-a="ckGuess" data-v="0">不是' + A[ch.claim].n + "</button></div>";
        if (P.canPass) h += '<p style="text-align:center"><button class="btn ghost small" data-a="ckPeek">偷看，再傳給別人</button></p>';
        return h;
      }
      h += '<div class="ck-reveal">' + (ch.card != null ? A[ch.card].e : "？") + '</div><div class="desc">偷看了！這張其實是' + (ch.card != null ? A[ch.card].n : "？") + "。要傳給誰、說它是什麼？</div>";
    } else {
      h += '<div class="desc">' + N(ch.from) + " 把一張牌交給 " + N(ch.to) + "：「這是" + A[ch.claim].e + A[ch.claim].n + "」" + (ch.card != null ? "（你看過：其實是" + A[ch.card].e + A[ch.card].n + "）" : "") + "</div>";
      return h + timerBar();
    }
    var targets = P.step === "give" ? P.order.filter(function (id) { return id !== me; }) : P.passTo;
    h += '<div class="muted small-t">說它是</div><div class="ck-pick">' + A.map(function (x, a) { return '<button class="ck-btn' + (ckSel.claim === a ? " on" : "") + '" data-a="ckClaim" data-v="' + a + '">' + x.e + "<small>" + x.n + "</small></button>"; }).join("") + "</div>";
    h += '<div class="muted small-t">交給</div><div class="seg wrap">' + targets.map(function (id) { return '<button data-a="ckTo" data-id="' + id + '" class="' + (ckSel.to === id ? "on" : "") + '">' + N(id) + "</button>"; }).join("") + "</div>";
    var ready = (P.step !== "give" || ckSel.card != null) && ckSel.claim != null && ckSel.to;
    h += '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" data-a="ckSend"' + (ready ? "" : " disabled") + ">" + (P.step === "give" ? "交出去" : "傳出去") + "</button></div>";
    return h;
  }

  // ── 情書 ──
  var llSel = { card: null, target: null, guess: null }, llKey = null;
  function llCard(P, v, attrs, cls) {
    var c = P.cards[v];
    var ic = { 1: "e-dagger", 2: "e-church", 3: "e-tophat", 4: "e-shield", 5: "e-star", 6: "e-crown", 7: "e-gem", 8: "e-princess" }[v];
    return "<" + (attrs ? "button " + attrs : "div") + ' class="ll-card' + (cls ? " " + cls : "") + '"><b>' + v + '</b><i class="ll-art">' + GI(ic, "e") + "</i><span>" + c.n + "</span><small>" + c.d + "</small></" + (attrs ? "button" : "div") + ">";
  }
  function letterView(P) {
    var me = S.me, mine = P.step === "play" && P.turn === me, h = "";
    var key = P.round + "|" + P.turn + "|" + P.deckCount;
    if (key !== llKey) { llSel = { card: null, target: null, guess: null }; llKey = key; }
    h += '<div class="head">' + (P.step === "roundEnd" || S.status === "ended" ? "這輪結束" : mine ? "輪到你：選一張出" : "輪到 " + N(P.turn)) + "</div>";
    h += '<div class="ll-seats">' + P.order.map(function (id) {
      var st = P.out[id] ? "💀 出局" : P.safe[id] ? "🛡️ 受保護" : "";
      return '<div class="ll-seat' + (id === P.turn && P.step === "play" ? " turn" : "") + (P.out[id] ? " out" : "") + '"><b>' + N(id) + "</b> 💌" + P.tokens[id] + "/" + P.goal + (st ? "<small>" + st + "</small>" : "") + '<div class="ll-played">' + (P.played[id] || []).map(function (v) { return "<i>" + v + P.cards[v].n + "</i>"; }).join("") + "</div></div>";
    }).join("") + "</div>";
    if (P.faceUp && P.faceUp.length) h += '<div class="muted small-t">兩人局先移除的牌：' + P.faceUp.map(function (v) { return P.cards[v].n; }).join("、") + "</div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    if (P.secret) h += '<div class="heard">🤫 只有你看得到：' + esc(P.secret) + "</div>";
    if (P.roundWin) {
      h += '<div class="gain">' + esc(P.roundWin.why) + "，" + P.roundWin.pids.map(N).join("、") + " 拿到信物 💌</div>";
      h += '<div class="feed">' + Object.keys(P.roundWin.hands).map(function (id) { return "<div>" + N(id) + " 手上是 " + P.cards[P.roundWin.hands[id]].n + "（" + P.roundWin.hands[id] + "）</div>"; }).join("") + "</div>";
      return h + timerBar();
    }
    h += timerBar();
    h += '<div class="muted small-t">你的手牌（牌堆剩 ' + P.deckCount + " 張）</div>";
    h += '<div class="ll-hand">' + (P.hand.length ? P.hand.map(function (v, i) { return llCard(P, v, mine ? 'data-a="llCard" data-v="' + v + '"' : "disabled", llSel.card === v ? "sel" : ""); }).join("") : '<div class="muted">你已經出局，這輪看大家玩</div>') + "</div>";
    if (!mine || llSel.card == null) return h;
    var c = llSel.card, needT = c === 1 || c === 2 || c === 3 || c === 5 || c === 6;
    var tg = P.targets.slice();
    if (c === 5) tg = tg.concat([me]);
    if (needT && tg.length) h += '<div class="muted small-t">指定誰</div><div class="seg wrap">' + tg.map(function (id) { return '<button data-a="llTarget" data-id="' + id + '" class="' + (llSel.target === id ? "on" : "") + '">' + (id === me ? "自己" : N(id)) + "</button>"; }).join("") + "</div>";
    else if (needT) h += '<div class="desc">大家都受保護，這張出了沒有效果</div>';
    if (c === 1 && tg.length) h += '<div class="muted small-t">猜他手上是</div><div class="seg wrap">' + [2, 3, 4, 5, 6, 7, 8].map(function (v) { return '<button data-a="llGuess" data-v="' + v + '" class="' + (llSel.guess === v ? "on" : "") + '">' + v + P.cards[v].n + "</button>"; }).join("") + "</div>";
    var ready = (!needT || !tg.length || llSel.target) && (c !== 1 || !tg.length || llSel.guess);
    h += '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" data-a="llPlay"' + (ready ? "" : " disabled") + ">出" + P.cards[c].n + "</button></div>";
    return h;
  }

  // ── 吸爆鬆餅 ──
  var mfSel = null, mfTarget = null, mfKey = null;
  function mfCard(c, attrs, cls) {
    var tg = { action: ["e-bolt", "行動"], trap: ["e-trap", "陷阱"], counter: ["e-shield", "反制"] }[c.type] || ["e-bolt", ""];
    return "<" + (attrs ? "button " + attrs : "div") + ' class="mf-card t-' + c.type + (cls ? " " + cls : "") + '"><span class="mf-tag">' + GI(tg[0], "e") + tg[1] + "</span><b>" + esc(c.n) + "</b><small>" + esc(c.d.replace(/^(陷阱|反制)：/, "")) + "</small></" + (attrs ? "button" : "div") + ">";
  }
  function mfPlayHead(it) {
    var verb = it.kind === "counter" ? "出了反制" : it.kind === "trap" ? "的陷阱被觸發" : "出了";
    return '<div class="mf-who">' + (it.kind === "counter" ? "🛡️ " : it.kind === "trap" ? "🪤 " : "⚡ ") + "<b>" + N(it.by) + "</b> " + verb + (it.target ? "　→ 對象：<b>" + N(it.target) + "</b>" : "") + "</div>";
  }
  function muffinView(P) {
    var me = S.me, mine = P.step === "turn" && P.turn === me, h = "";
    var key = P.turn + "|" + P.step + "|" + P.hand.length;
    if (key !== mfKey) { mfSel = null; mfTarget = null; mfKey = key; }
    h += '<div class="head">' + (P.step === "counter" ? "⏱️ 要不要擋？" : P.step === "rps" ? "✊ 猜拳對決" : P.step === "peek" ? "👀 偷看口袋" : mine ? "輪到你" : "輪到 " + N(P.turn)) + "</div>";
    h += '<div class="mf-seats">' + P.order.map(function (id) {
      return '<div class="mf-seat' + (id === P.turn ? " turn" : "") + (P.muffin[id] ? " muffin" : "") + '"><b>' + N(id) + (P.muffin[id] ? " 🧁" : "") + "</b><div>" + P.counts[id] + " 張" + (P.traps[id] ? "・🪤" + P.traps[id] : "") + (P.sleep[id] ? "・💤" : "") + "</div></div>";
    }).join("") + '</div><div class="muted small-t" style="text-align:center">' + (P.dir === 1 ? "↻ 順時針" : "↺ 逆時針") + "・牌堆 " + P.deckCount + " 張・剛好 10 張撐過一輪就贏</div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    if (P.step === "counter" && P.stack) {
      h += '<div class="mf-stack">' + P.stack.map(function (it, i) {
        return '<div class="mf-play' + (i === P.stack.length - 1 ? " top" : "") + '">' + mfPlayHead(it) + mfCard(it.card, null, "wide") + "</div>";
      }).join("") + "</div>" + timerBar();
      h += P.myCounters.length ? '<div class="row" style="justify-content:center">' + P.hand.filter(function (c) { return P.myCounters.indexOf(c.id) >= 0; }).map(function (c) { return '<button class="btn bad" data-a="mfCounter" data-id="' + c.id + '">擋下來：' + esc(c.n) + "</button>"; }).join("") + "</div>" : '<div class="muted small-t" style="text-align:center">你沒有可以用的反制牌</div>';
    } else if (P.step === "rps" && P.rps) {
      h += '<div class="desc">' + N(P.rps.a) + " 對 " + N(P.rps.b) + "，贏的人拿走對方 2 張</div>" + timerBar();
      if (P.rps.inIt && !P.rps.mine) h += '<div class="row" style="justify-content:center"><button class="btn rps" data-a="mfRps" data-v="r">✊ 石頭</button><button class="btn rps" data-a="mfRps" data-v="s">✌️ 剪刀</button><button class="btn rps" data-a="mfRps" data-v="p">✋ 布</button></div>';
      else h += '<div class="desc">' + (P.rps.inIt ? "已出拳，等對方…" : "看他們猜拳…") + "</div>";
    } else if (P.step === "peek" && P.peek) {
      h += timerBar();
      if (P.peek.cards) h += '<div class="desc">' + N(P.peek.target) + " 的手牌，挑一張拿走：</div><div class=\"mf-hand\">" + P.peek.cards.map(function (c) { return mfCard(c, 'data-a="mfPeek" data-id="' + c.id + '"'); }).join("") + "</div>";
      else h += '<div class="desc">' + N(P.peek.by) + " 正在偷看 " + N(P.peek.target) + " 的手牌…</div>";
    } else {
      h += timerBar();
      if (P.lastPlay) h += '<div class="mf-last"><div class="muted small-t">剛剛出的牌</div><div class="mf-play">' + mfPlayHead(P.lastPlay) + mfCard(P.lastPlay.card, null, "wide") + "</div></div>";
    }
    if (P.myTraps.length) h += '<div class="muted small-t">你蓋著的陷阱（別人看不到）</div><div class="mf-hand">' + P.myTraps.map(function (c) { return mfCard(c, null, "small"); }).join("") + "</div>";
    h += '<div class="muted small-t">你的手牌（' + P.hand.length + " 張）" + (mine ? "：點一張牌看可以做什麼" : "") + "</div>";
    h += '<div class="mf-hand">' + P.hand.map(function (c) { return mfCard(c, mine ? 'data-a="mfSel" data-id="' + c.id + '"' : "disabled", mfSel === c.id ? "sel" : ""); }).join("") + "</div>";
    if (!mine) return h;
    var sel = P.hand.filter(function (c) { return c.id === mfSel; })[0], btns = "";
    if (sel && sel.type === "trap") btns += P.trapSet ? '<span class="muted">這回合已經蓋過陷阱了</span>' : '<button class="btn" data-a="mfTrap">🪤 蓋成陷阱</button>';
    if (sel && sel.type === "counter") btns += '<span class="muted">反制牌要在別人出牌時用</span>';
    if (sel && sel.type === "action") {
      if (sel.tgt) h += '<div class="muted small-t">指定誰</div><div class="seg wrap">' + P.order.filter(function (id) { return id !== me; }).map(function (id) { return '<button data-a="mfTarget" data-id="' + id + '" class="' + (mfTarget === id ? "on" : "") + '">' + N(id) + "</button>"; }).join("") + "</div>";
      btns += '<button class="btn primary" data-a="mfPlay"' + (sel.tgt && !mfTarget ? " disabled" : "") + ">出「" + esc(sel.n) + "」</button>";
    }
    btns += '<button class="btn" data-a="mfDraw">抽一張</button>';
    h += '<div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap;gap:8px">' + btns + "</div>";
    return h;
  }

  // ── 化妝舞會 ──
  var mqSel = { mode: null, target: null, two: [] }, mqKey = null;
  function mqFace(P, k, cls) { var m = P.masks[k]; return '<div class="mq-face ' + (cls || "") + '"><span>' + m.e + "</span><b>" + m.n + "</b></div>"; }
  function mqBack(cls) { return '<div class="mq-back ' + (cls || "") + '"><span>？</span></div>'; }
  function masqView(P) {
    var me = S.me, h = "", mine = P.step === "turn" && P.turn === me;
    var key = P.step + "|" + P.turn + "|" + (P.last ? P.last.seq : 0);
    if (key !== mqKey) { mqSel = { mode: null, target: null, two: [] }; mqKey = key; }
    var head = P.step === "opening" ? "記住大家的面具！馬上就要蓋起來了" : P.step === "claim" ? "「我是" + P.masks[P.claim.mask].n + "！」有人要反對嗎？" : P.step === "reveal" ? "翻開面具！" : P.step === "ask" ? (P.ask.pid === me ? "輪到你使用能力" : N(P.ask.pid) + " 正在使用" + P.masks[P.ask.mask].n + "的能力…") : mine ? "輪到你" : "輪到 " + N(P.turn);
    h += '<div class="head">' + head + "</div>";
    h += '<div class="mq-court">⚖️ 法院 <b>' + P.court + '</b> 金幣<span>先到 ' + P.goal + " 金幣獲勝・有人歸零時最有錢的人贏</span></div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    h += timerBar();
    var revealed = P.reveal ? P.reveal.cards : {};
    h += '<div class="mq-seats">' + P.order.map(function (id) {
      var face = P.open ? mqFace(P, P.open[id]) : revealed[id] ? mqFace(P, revealed[id], P.reveal.truth.indexOf(id) >= 0 ? "true" : "lie") : mqBack();
      var claimed = P.claim && (P.claim.by === id || P.claim.claimers.indexOf(id) >= 0);
      return '<div class="mq-seat' + (id === P.turn ? " turn" : "") + (P.claim && P.claim.current === id ? " asking" : "") + '">' + face + '<b class="nm">' + N(id) + (id === me ? "（你）" : "") + '</b><div class="coins">💰 ' + P.coins[id] + "</div>" + (claimed && P.step !== "turn" ? '<i class="mq-claim">說自己是' + P.masks[P.claim.mask].n + "</i>" : "") + "</div>";
    }).join("") + "</div>";
    if (P.center.length) h += '<div class="muted small-t">中間的面具（沒有主人，也可以拿來交換）</div><div class="mq-center">' + P.center.map(function (c) { return P.open ? mqFace(P, P.open[c], "small") : mqBack("small"); }).join("") + "</div>";
    if (P.memo && !P.open) h += '<div class="heard">🤫 你最後一次看到自己是 <b>' + P.masks[P.memo.mask].e + " " + P.masks[P.memo.mask].n + "</b>" + (P.memo.fresh ? "" : "（之後有人跟你交換過，可能已經不是了）") + "</div>";
    // 輪到你
    if (mine) {
      var others = P.order.filter(function (id) { return id !== me; });
      if (!mqSel.mode) {
        h += '<div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px"><button class="btn primary" data-a="mqMode" data-v="swap">🔄 交換面具</button>' +
          '<button class="btn" data-a="mqLook"' + (P.mustSwap ? " disabled" : "") + '>👀 偷看自己</button><button class="btn cyan" data-a="mqMode" data-v="announce"' + (P.mustSwap ? " disabled" : "") + ">📣 宣告身分</button></div>";
        if (P.mustSwap) h += '<div class="muted small-t" style="text-align:center">前 4 個回合只能交換</div>';
      } else if (mqSel.mode === "swap") {
        h += '<div class="muted small-t">跟誰交換？（拿到桌子底下，大家看不到你換了沒）</div><div class="seg wrap">' + others.map(function (id) { return '<button data-a="mqTarget" data-id="' + id + '" class="' + (mqSel.target === id ? "on" : "") + '">' + N(id) + "</button>"; }).join("") +
          P.center.map(function (c, i) { return '<button data-a="mqTarget" data-id="' + c + '" class="' + (mqSel.target === c ? "on" : "") + '">中間第 ' + (i + 1) + " 張</button>"; }).join("") + "</div>";
        h += '<div class="row" style="justify-content:center;gap:8px;margin-top:8px"><button class="btn primary" data-a="mqSwap" data-v="1"' + (mqSel.target ? "" : " disabled") + '>真的換</button><button class="btn" data-a="mqSwap" data-v="0"' + (mqSel.target ? "" : " disabled") + '>假裝換</button><button class="btn ghost small" data-a="mqMode" data-v="">返回</button></div>';
      } else {
        h += '<div class="muted small-t">你要說自己是哪一個？（說錯了，被拆穿要付 1 金幣）</div><div class="mq-pick">' + P.uniq.map(function (k) { return '<button class="mq-opt" data-a="mqAnnounce" data-v="' + k + '"><span>' + P.masks[k].e + "</span><b>" + P.masks[k].n + "</b><small>" + P.masks[k].d + "</small></button>"; }).join("") + '</div><p style="text-align:center"><button class="btn ghost small" data-a="mqMode" data-v="">返回</button></p>';
      }
    }
    // 反對時間
    if (P.step === "claim") {
      if (P.claim.current === me) h += '<div class="row" style="justify-content:center;gap:8px"><button class="btn bad" data-a="mqClaim" data-v="1">不，我才是' + P.masks[P.claim.mask].n + "！</button><button class=\"btn\" data-a=\"mqClaim\" data-v=\"0\">不反對</button></div>";
      else h += '<div class="muted small-t" style="text-align:center">等 ' + N(P.claim.current) + " 決定…</div>";
    }
    // 能力的選擇
    var A = P.myAsk;
    if (A) {
      var M = P.masks[A.mask].n, tbtn = function (list, act) { return '<div class="seg wrap">' + list.map(function (id) { return '<button data-a="' + act + '" data-id="' + id + '">' + (id.charAt(0) === "c" && P.center.indexOf(id) >= 0 ? "中間第 " + (P.center.indexOf(id) + 1) + " 張" : N(id)) + "</button>"; }).join("") + "</div>"; };
      if (A.kind === "bishop") h += '<div class="muted small-t">' + M + "：好幾個人一樣有錢，選一位拿 2 金幣</div>" + tbtn(A.choices, "mqAnsT");
      else if (A.kind === "witch") h += '<div class="muted small-t">' + M + "：要和誰交換全部金幣？</div>" + tbtn(A.choices, "mqAnsT") + '<p style="text-align:center"><button class="btn ghost small" data-a="mqAnsNone">不交換</button></p>';
      else if (A.kind === "spy" && !A.target) h += '<div class="muted small-t">' + M + "：要偷看誰的面具？</div>" + tbtn(A.choices, "mqAnsT");
      else if (A.kind === "spy") h += '<div class="mq-spy"><div>你的面具' + mqFace(P, A.seen.mine) + "</div><div>對方的面具" + mqFace(P, A.seen.theirs) + '</div></div><div class="row" style="justify-content:center;gap:8px"><button class="btn primary" data-a="mqAnsSwap" data-v="1">交換</button><button class="btn" data-a="mqAnsSwap" data-v="0">不交換</button></div>';
      else if (A.kind === "fool") {
        h += '<div class="muted small-t">' + M + "：選兩位玩家，把他們的面具交換（或假裝交換）</div><div class=\"seg wrap\">" + A.choices.map(function (id) { return '<button data-a="mqFool" data-id="' + id + '" class="' + (mqSel.two.indexOf(id) >= 0 ? "on" : "") + '">' + N(id) + "</button>"; }).join("") + "</div>";
        h += '<div class="row" style="justify-content:center;gap:8px;margin-top:8px"><button class="btn primary" data-a="mqFoolGo" data-v="1"' + (mqSel.two.length === 2 ? "" : " disabled") + '>真的換</button><button class="btn" data-a="mqFoolGo" data-v="0"' + (mqSel.two.length === 2 ? "" : " disabled") + ">假裝換</button></div>";
      } else if (A.kind === "inquisitor") h += '<div class="muted small-t">' + M + "：要審問誰？</div>" + tbtn(A.choices, "mqAnsT");
      else if (A.kind === "confess") h += '<div class="muted small-t">審判官要你說出自己的面具，說錯要付 4 金幣</div><div class="mq-pick">' + A.choices.map(function (k) { return '<button class="mq-opt" data-a="mqConfess" data-v="' + k + '"><span>' + P.masks[k].e + "</span><b>" + P.masks[k].n + "</b></button>"; }).join("") + "</div>";
    }
    h += '<details class="mq-rules"><summary>這場的面具與能力</summary>' + P.uniq.map(function (k) { return '<div class="mq-rule"><span>' + P.masks[k].e + "</span><b>" + P.masks[k].n + (P.setKeys.filter(function (x) { return x === k; }).length > 1 ? " ×2" : "") + "</b><small>" + P.masks[k].d + "</small></div>"; }).join("") + "</details>";
    return h;
  }

  // ── 魔女的佳釀 ──
  // 插圖在 wbart.js（角色、鍋子、櫃子、魔咒書、烏鴉），小圖示在 icons.js（e-wbr 狼血、e-wbw 蛇毒、e-wbg 藥草汁、e-wbgold、e-wbvial）
  var wbSel = [], wbCount = { r: 0, w: 0, g: 0 }, wbKey = null, wbLook = null;
  function WA(k, cls) { return window.MK_WB ? window.MK_WB(k, cls) : ""; }
  function wbI(k) { return GI("e-wb" + k, "e"); }
  function wbN(k, n) { return '<span class="wb-n">' + wbI(k) + "<b>" + n + "</b></span>"; }
  function wbCost(c) { return ["r", "w", "g"].map(function (k) { return c[k] ? wbN(k, c[k]) : ""; }).join(""); }
  // 能力的圖示寫法：左邊付出 → 右邊得到
  var WB_AR = '<i class="ar">›</i>';
  function wbFx(P, k, full) {
    var r = P.roles[k], g3 = { wolf: "r", snake: "w", herb: "g" }[k];
    if (g3) return full ? wbI(g3) + wbI(g3) + wbI(g3) : wbI(g3);
    if (k === "alch") return wbI("any") + WB_AR + wbN("gold", full ? 5 : 2);
    if (k === "fort") return wbI("gold") + WB_AR + (full ? wbI("vial") + wbI("vial") : wbI("vial"));
    if (k === "assist") return wbI("gold") + WB_AR + wbN("any", full ? 3 : 1);
    if (r.stack) return wbI("any") + (full ? "" : wbN("gold", 2)) + WB_AR + WA(r.stack, "mi");
    if (k === "cutpurse") return full ? '<em>每人⅓</em>' + wbI("gold") + WB_AR + WA("gold", "mi") : "<em>少交</em>" + wbN("gold", 1);
    if (k === "monk") return full ? '<em>每人¼</em>' + wbI("any") + WB_AR + WA("ing", "mi") : "<em>少交</em>" + wbN("any", 1);
    return full ? WA("book", "mi") + "<em>施咒</em>" : wbI("gold");
  }
  // 角色牌。kind：""＝直式（圖示說明）、"wide"＝橫式（文字說明）、"big"＝桌上那張、"mini"＝只看名字
  function wbRole(P, k, attrs, cls, kind) {
    var r = P.roles[k], T = attrs ? "button" : "div", txt = kind === "wide" || kind === "big";
    var aria = ' aria-label="' + r.n + "。搶：" + r.full + "。讓：" + r.fav + '"';
    return "<" + T + (attrs ? " " + attrs + aria : "") + ' class="wb-role c-' + r.c + (kind ? " " + kind : "") + (cls ? " " + cls : "") + '"><span class="wb-art">' + WA(k) + '</span><span class="wb-body"><b>' + r.n + "</b>" +
      (kind === "mini" ? "" : '<span class="wb-fx claim"><i class="tg">搶</i>' + (txt ? "<span>" + r.full + "</span>" : '<span class="ics' + (k === "cutpurse" || k === "monk" ? " tight" : "") + '">' + wbFx(P, k, true) + "</span>") + '</span><span class="wb-fx favor"><i class="tg">讓</i>' + (txt ? "<span>" + r.fav + "</span>" : '<span class="ics' + (r.stack ? " tight" : "") + '">' + wbFx(P, k, false) + "</span>") + "</span>") +
      "</span></" + T + ">";
  }
  function wbPicker(P, A, mode) {
    var R = P.players[S.me].res, total = wbCount.r + wbCount.g + wbCount.w;
    var h = '<div class="wb-picker">' + ["r", "w", "g"].map(function (c) {
      var max = mode === "pay" || mode === "add" ? R[c] : 99;
      return '<div class="k-' + c + (wbCount[c] ? " on" : "") + '"><span class="ic0">' + wbI(c) + "</span><span class=\"nm\">" + P.ing[c] + "</span><small>你有 " + R[c] + '</small><div class="st"><button class="btn small" data-a="wbAdj" data-v="' + c + ':-1" aria-label="少一份' + P.ing[c] + '"' + (wbCount[c] ? "" : " disabled") + ">－</button><b>" + wbCount[c] + '</b><button class="btn small" data-a="wbAdj" data-v="' + c + ':1" aria-label="多一份' + P.ing[c] + '"' + (total < A.n && wbCount[c] < max ? "" : " disabled") + ">＋</button></div></div>";
    }).join("") + "</div>";
    return h + '<div class="wb-acts"><button class="btn primary" data-a="wbAns"' + (total === A.n ? "" : " disabled") + ">確定（" + total + " / " + A.n + "）</button>" + (mode === "add" ? '<button class="btn ghost" data-a="wbSkip">不補了</button>' : "") + "</div>";
  }
  function wbIngBtn(P, c, have) { return '<button class="wb-ingbtn k-' + c + '" data-a="wbColor" data-v="' + c + '">' + wbI(c) + "<b>" + P.ing[c] + "</b><small>你有 " + have + "</small></button>"; }
  // 夜空與樹枝：每出現一張烏鴉牌，就有一隻烏鴉停上來
  function wbSky(P) {
    var n = Math.max(4, Math.min(7, P.ravens)), w = 236 / n, h = '<svg class="wb-sky" viewBox="0 0 356 74" preserveAspectRatio="xMidYMid slice" role="img" aria-label="烏鴉 ' + P.ravens + ' 隻，到 4 隻這組打完就結束"><defs>' +
      '<linearGradient id="wbsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1048"/><stop offset=".6" stop-color="#4a2580"/><stop offset="1" stop-color="#7a3590"/></linearGradient><radialGradient id="wbmo" cx=".4" cy=".36" r=".7"><stop offset="0" stop-color="#fffbe6"/><stop offset=".6" stop-color="#ffe59a"/><stop offset="1" stop-color="#e8a94a"/></radialGradient>' +
      '<radialGradient id="wbmh"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".6"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient><linearGradient id="wbbr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4a8a"/><stop offset="1" stop-color="#1a0d2e"/></linearGradient></defs>' +
      '<rect width="356" height="74" fill="url(#wbsk)"/><g fill="#fff">' + [[18, 14, 1], [52, 8, 0.8], [96, 16, 1.1], [140, 7, 0.8], [186, 13, 1], [226, 6, 0.7], [262, 20, 0.9], [338, 12, 1], [350, 40, 0.8], [8, 40, 0.8]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" opacity=".8"/>'; }).join("") + "</g>" +
      '<circle cx="306" cy="30" r="46" fill="url(#wbmh)"/><circle cx="306" cy="30" r="21" fill="url(#wbmo)"/><ellipse cx="299" cy="24" rx="4.4" ry="3" fill="#d79a3c" opacity=".3"/><ellipse cx="314" cy="36" rx="3.4" ry="4.4" fill="#d79a3c" opacity=".25"/>' +
      '<path d="M0 74 V66 L12 58 L22 65 L34 50 L46 64 L58 58 L70 66 L90 60 L104 68 H220 L236 60 L250 66 L262 54 L276 64 L290 58 L306 67 L322 55 L338 65 L356 58 V74 Z" fill="#150a2c" opacity=".75"/>' +
      '<path d="M0 50 C40 58 90 60 140 57 C190 54 226 56 262 49 C266 48 268 51 264 53 C230 62 190 60 142 63 C90 67 40 66 0 62 Z" fill="url(#wbbr)"/><path d="M34 56 C40 48 44 42 43 34 C48 42 46 50 42 57 Z M214 55 C224 50 232 42 234 33 C238 43 232 52 222 57 Z M118 61 C122 66 128 69 136 70 C128 72 118 69 112 62 Z" fill="#3d2560"/><path d="M2 51 C44 59 92 61 140 58 C190 55 226 57 258 50.4" fill="none" stroke="#c9a6ff" stroke-width="1" opacity=".6"/>';
    for (var i = 0; i < n; i++) {
      var x = 14 + i * w + w / 2 - 22, on = i < P.ravens, y = 18 + [0.6, 1.4, 0.6, 0, -0.6, -2, -3][i];
      h += '<g id="wbrv' + i + (on ? "on" : "") + '" class="wb-rv' + (on ? " on" : "") + '"><use href="#wba-raven" x="' + x.toFixed(1) + '" y="' + y + '" width="46" height="40"/></g>';
    }
    return h + "</svg>";
  }
  function wbGot(c) { return '<span class="wb-got"' + (c.raven ? ' data-rv="1"' : "") + ">" + WA(c.t, "mi") + "<b>" + c.pts + "</b>" + (c.raven ? GI("e-raven", "e rv") : "") + "</span>"; }
  function wbBoard(P) {
    var bub = '<i class="bub b1"></i><i class="bub b2"></i><i class="bub b3"></i>';
    var h = '<div class="wb-board"><div class="wb-top">' + wbSky(P) + '<div class="wb-cap"><span>' + GI("e-raven", "e") + "烏鴉 <b>" + P.ravens + "</b> / 4</span><span>這組打完滿 4 隻就結束</span></div></div>";
    h += '<div class="wb-shelf">' + ["copper", "iron", "silver"].map(function (k) {
      var t = P.tops[k], T = t.top;
      return '<div class="wb-it s-' + k + (T ? "" : " out") + '"><div class="wb-pic">' + (T ? bub : "") + WA(k) + (T ? '<b class="wb-pt">' + T.pts + "<small>分</small></b>" + (T.raven ? WA("raven", "perch") : "") : '<b class="wb-sold">賣完了</b>') + '</div><div class="wb-nm">' + P.stackNames[k] + (T ? "<small>剩 " + t.left + "</small>" : "") + '</div><div class="wb-tag">' + (T ? wbCost(T) : "—") + "</div></div>";
    }).join("") + "</div>";
    h += '<div class="wb-shelf two">' + ["gold", "ing"].map(function (k) {
      var t = P.tops[k], T = t.top, pool = [];
      if (k === "gold") for (var i = 0; i < P.pool.gold; i++) pool.push("gold");
      else ["r", "w", "g"].forEach(function (c) { for (var j = 0; j < P.pool.ing[c]; j++) pool.push(c); });
      var pips = "";
      if (T) for (var q = 0; q < T.need; q++) pips += pool[q] ? "<i class=\"on\">" + wbI(pool[q]) + "</i>" : "<i></i>";
      return '<div class="wb-it v-' + k + (T ? "" : " out") + '"><div class="wb-pic">' + WA(k) + (T ? '<b class="wb-pt">' + T.pts + "<small>分</small></b>" + (T.raven ? WA("raven", "perch") : "") : '<b class="wb-sold">拿光了</b>') + '</div><div class="wb-nm">' + P.stackNames[k] + (T ? "<small>" + pool.length + " / " + T.need + "</small>" : "") + '</div><div class="wb-pips">' + pips + "</div></div>";
    }).join("") + '<div class="wb-it v-book"><div class="wb-pic"><span class="wb-halo"></span>' + WA("book") + '</div><div class="wb-nm">' + esc(P.spell.n) + '</div><div class="wb-sp">' + esc(P.spell.d) + "</div></div></div></div>";
    return h;
  }
  function wbOff(id) { var p = P(id); return p ? (p.left ? "已離開" : p.connected ? "" : "離線") : ""; }
  function wbBench(P, id) { // 我的工作桌：材料、金塊、試管、收集到的藥水
    var p = P.players[id], R = p.res;
    return '<div class="wb-bench"><div class="wb-bh"><b>' + N(id) + '</b><span class="tag me">你</span><span class="wb-score">' + p.pts + "<small>分</small></span></div><div class=\"wb-jars\">" +
      [["r", P.ing.r, R.r], ["w", P.ing.w, R.w], ["g", P.ing.g, R.g], ["gold", "金塊", R.gold], ["vial", "試管 1分", R.vial]].map(function (q) { return '<div class="k-' + q[0] + (q[2] ? "" : " zero") + '">' + wbI(q[0]) + "<b>" + q[2] + "</b><small>" + q[1] + "</small></div>"; }).join("") +
      "</div>" + (p.cards.length ? '<div class="wb-gots"><small>收集到的藥水</small>' + p.cards.map(wbGot).join("") + "</div>" : "") + "</div>";
  }
  function wbSeat(P, id, hold) {
    var p = P.players[id], R = p.res, off = wbOff(id);
    return '<div class="wb-seat' + (hold ? " hold" : "") + '"><div class="wb-bh"><b>' + N(id) + '</b><span class="wb-score">' + p.pts + '<small>分</small></span></div><div class="wb-row">' + wbN("r", R.r) + wbN("w", R.w) + wbN("g", R.g) + '</div><div class="wb-row">' + wbN("gold", R.gold) + wbN("vial", R.vial) +
      "<small>" + (off || (P.step === "pick" ? (p.picked ? "✓ 挑好了" : "挑選中…") : "手牌 " + p.hand)) + "</small></div>" + (p.cards.length ? '<div class="wb-gots">' + p.cards.map(wbGot).join("") + "</div>" : "") + "</div>";
  }
  // 這一輪：中間是被搶的角色，旁邊是每個人喊的話
  function wbRound(P) {
    var R0 = P.round, r = P.roles[R0.role], said = {}, last = R0.table.length - 1;
    var h = '<div class="wb-table c-' + r.c + '"><div class="wb-mid" id="wbmid-' + R0.role + '">' + wbRole(P, R0.role, null, "", "big") + '</div><div class="wb-calls">';
    R0.table.forEach(function (t, i) {
      said[t.pid] = 1;
      var hold = t.pid === R0.holder && t.kind === "claim";
      h += '<div id="wbc-' + i + "-" + t.kind + '" class="wb-call ' + t.kind + (hold ? " hold" : t.kind === "claim" ? " lost" : "") + (i === last ? " new" : "") + '"><small>' + N(t.pid) + (hold ? " 👑" : t.kind === "claim" ? "・被搶走了" : "") + "</small><span>" + (t.kind === "claim" ? (t.pid === R0.leader ? "我是" : "我才是") + r.n + "！" : t.kind === "favor" ? "就這樣吧" : "沒有這張") + "</span></div>";
    });
    if (P.step === "follow") P.order.slice(P.order.indexOf(R0.leader)).concat(P.order.slice(0, P.order.indexOf(R0.leader))).forEach(function (id) {
      if (said[id]) return;
      h += '<div class="wb-call wait' + (id === R0.current ? " now" : "") + '"><small>' + N(id) + "</small><span>" + (id === R0.current ? '<i class="dots"><i></i><i></i><i></i></i>' : "還沒輪到") + "</span></div>";
    });
    return h + "</div>" + (P.step === "follow" || (P.step === "ask" && P.ask.kind !== "vial") ? wbGoal(P) : "") + "</div>"; // 買完之後就不再顯示，免得看起來像還沒買
  }
  function wbGoal(P) {
    var k = P.round.role, st = P.roles[k].stack, t, T, have;
    if (st) { T = P.tops[st].top; return '<div class="wb-goal">' + WA(st) + "<span>" + P.stackNames[st] + "</span>" + (T ? '<span class="wb-cost">' + wbCost(T) + '</span><b class="wb-gp">' + T.pts + " 分" + (T.raven ? GI("e-raven", "e") : "") + "</b>" : "<em>賣完了</em>") + "</div>"; }
    if (k === "cutpurse" || k === "monk") {
      t = k === "monk" ? "ing" : "gold"; T = P.tops[t].top; have = t === "gold" ? P.pool.gold : P.pool.ing.r + P.pool.ing.w + P.pool.ing.g;
      return '<div class="wb-goal">' + WA(t) + "<span>" + P.stackNames[t] + "</span>" + (T ? '<span class="wb-cost">' + wbN(t === "gold" ? "gold" : "any", have + " / " + T.need) + '</span><b class="wb-gp">' + T.pts + " 分" + (T.raven ? GI("e-raven", "e") : "") + "</b>" : "<em>拿光了</em>") + "</div>";
    }
    if (k === "warlock") return '<div class="wb-goal">' + WA("book") + "<span>" + esc(P.spell.n) + '</span><span class="wb-cost">' + esc(P.spell.d) + "</span></div>";
    return "";
  }
  function brewView(P) {
    var me = S.me, h = "", R0 = P.round, mine = P.players[me];
    var key = P.step + "|" + (P.myAsk ? P.myAsk.kind + P.myAsk.n : "") + "|" + P.set;
    if (key !== wbKey) { if (P.step !== "pick") wbSel = []; wbCount = { r: 0, w: 0, g: 0 }; wbLook = null; wbKey = key; }
    var head = P.step === "pick" ? (P.picked ? "挑好了！等其他人…" : "第 " + P.set + " 組：從 12 張角色裡挑 5 張") : P.step === "lead" ? (R0.leader === me ? "輪到你帶頭：出一張角色" : N(R0.leader) + " 帶頭出牌中…") : P.step === "follow" ? (P.mustFollow ? "你也有這張！要搶還是拿小好處？" : "等 " + N(R0.current) + " 決定…") : P.step === "ask" ? (P.ask.pid === me ? "請你選擇" : N(P.ask.pid) + " 正在選擇…") : P.step === "pause" ? N(R0.holder) + " 完成了" + P.roles[R0.role].n + "的行動" : "這局的佳釀完成了";
    h += '<div class="wb"><div class="head">' + head + "</div>";
    if (P.last) h += '<div class="wb-last">' + esc(P.last.text) + "</div>";
    h += timerBar();
    var table = wbBoard(P), bench = mine ? wbBench(P, me) : "";
    if (P.step === "pick") h += table + bench;
    // 這一輪
    if (R0 && R0.role && P.step !== "pick") h += wbRound(P);
    // 挑角色
    if (P.step === "pick" && mine) {
      if (P.picked) h += '<div class="wb-sec">這組你帶的 5 張</div><div class="wb-hand mini">' + P.hand.map(function (k) { return wbRole(P, k, null, "", "mini"); }).join("") + "</div>";
      else {
        h += '<div class="wb-pickbox"><div class="wb-sec"><span class="wb-lg claim"><i class="tg">搶</i>喊「我才是」拿大好處</span><span class="wb-lg favor"><i class="tg">讓</i>說「就這樣吧」拿小好處</span></div>';
        h += '<div class="wb-grid">' + P.keys.map(function (k) {
          var blocked = P.blocked.indexOf(k) >= 0, on = wbSel.indexOf(k) >= 0;
          return wbRole(P, k, blocked ? "disabled" : 'data-a="wbToggle" data-v="' + k + '" aria-pressed="' + on + '"', (on ? "sel" : "") + (blocked ? " blocked" : "") + (!on && !blocked && wbSel.length === 5 ? " dim" : ""));
        }).join("") + "</div>";
        var L = wbLook && P.roles[wbLook], slots = "";
        for (var i = 0; i < 5; i++) slots += wbSel[i] ? '<i class="c-' + P.roles[wbSel[i]].c + '" id="wbsl-' + wbSel[i] + '">' + WA(wbSel[i]) + "</i>" : "<i class=\"em\">" + (i + 1) + "</i>";
        h += '<div class="wb-tray">' + (L ? '<div class="wb-look c-' + L.c + '"><b>' + L.n + '</b><span><i class="tg">搶</i>' + L.full + '</span><span class="fv"><i class="tg">讓</i>' + L.fav + "</span></div>" : "") +
          '<div class="wb-slots">' + slots + '<button class="btn primary" data-a="wbPick"' + (wbSel.length === 5 ? ">就這 5 張" : " disabled>還差 " + (5 - wbSel.length) + " 張") + "</button></div></div></div>";
      }
    }
    if (P.step === "lead" && R0.leader === me) h += '<div class="wb-sec">點一張帶頭，你會說「我是○○」</div><div class="wb-hand">' + P.hand.map(function (k) { return wbRole(P, k, 'data-a="wbLead" data-v="' + k + '"', "", "wide"); }).join("") + "</div>";
    if (P.mustFollow) h += '<div class="wb-duel"><button class="claim" data-a="wbFollow" data-v="1"><b>我才是' + P.roles[R0.role].n + "！</b><small>" + P.roles[R0.role].full + '</small></button><button class="favor" data-a="wbFollow" data-v="0"><b>就這樣吧</b><small>' + P.roles[R0.role].fav + '</small></button></div><div class="wb-hint">搶了之後，後面的人還可以再搶走</div>';
    var A = P.myAsk;
    if (A) {
      var R = mine.res;
      h += '<div class="wb-ask">';
      if (A.kind === "pick1") h += '<div class="wb-sec">要用哪一種材料換金塊？</div><div class="wb-ings">' + A.colors.map(function (c) { return wbIngBtn(P, c, R[c]); }).join("") + "</div>";
      else if (A.kind === "vial") h += '<div class="wb-sec">' + wbI("vial") + '買下鍋子了！要不要再交 1 份材料換 1 支試管？</div><div class="wb-ings">' + ["r", "w", "g"].filter(function (c) { return R[c] > 0; }).map(function (c) { return wbIngBtn(P, c, R[c]); }).join("") + '</div><div class="wb-acts"><button class="btn ghost" data-a="wbSkip">不用了</button></div>';
      else if (A.kind === "gain") h += '<div class="wb-sec">選 ' + A.n + " 份想要的材料</div>" + wbPicker(P, A, "gain");
      else if (A.kind === "pay") h += '<div class="wb-sec">用魔咒買' + P.stackNames[A.stack] + "：交出任意 " + A.n + " 份材料</div>" + wbPicker(P, A, "pay");
      else if (A.kind === "addIng") h += '<div class="wb-sec">藥櫃還差 ' + A.n + " 份，要自己補上拿走藥櫃嗎？</div>" + wbPicker(P, A, "add");
      else if (A.kind === "stack") h += '<div class="wb-sec">抉擇咒：選一個鍋子買下（照卡面價格）</div><div class="wb-ings">' + A.stacks.map(function (k) { var t = P.tops[k].top; return '<button class="wb-ingbtn pot" data-a="wbStack" data-v="' + k + '">' + WA(k) + "<b>" + P.stackNames[k] + "・" + t.pts + " 分</b><span class=\"wb-tag\">" + wbCost(t) + "</span></button>"; }).join("") + "</div>";
      else if (A.kind === "addGold") h += '<div class="wb-sec">金櫃還差 ' + A.n + ' 個金塊，要自己補上拿走金櫃嗎？</div><div class="wb-acts"><button class="btn primary" data-a="wbYes" data-v="1">補 ' + A.n + ' 個，拿走</button><button class="btn ghost" data-a="wbYes" data-v="0">不補</button></div>';
      h += "</div>";
    }
    if (P.step !== "pick") h += bench + table;
    if (mine && P.step !== "pick" && P.step !== "over" && !(P.step === "lead" && R0.leader === me)) h += '<div class="wb-sec">你的手牌</div>' + (P.hand.length ? '<div class="wb-hand mini">' + P.hand.map(function (k) { return wbRole(P, k, null, R0 && R0.role === k && P.mustFollow ? "hot" : "", "mini"); }).join("") + "</div>" : '<div class="wb-hint">這組出完了</div>');
    // 其他人
    h += '<div class="wb-sec">其他人</div><div class="wb-seats">' + P.order.filter(function (id) { return id !== me; }).map(function (id) { return wbSeat(P, id, R0 && R0.holder === id && P.step !== "pick"); }).join("") + "</div>";
    return h + "</div>";
  }

  // ═════════ 新桌遊：出包魔法師、13道線索、詐賭巫師、郎中闖江湖、幽靈筆跡 ═════════
  function hp(n, max) { var s = ""; for (var i = 0; i < max; i++) s += GI(i < n ? "e-heart" : "e-heartx", "e"); return s; }
  // ── 出包魔法師 ──
  // 勝利條件＋每個人的進度（出包魔法師等用）
  function goalBar(title, ids, val, goal, unit, how) {
    return '<div class="goal-bar"><div class="gb-head">🏆 ' + esc(title) + '</div><div class="gb-rows">' + ids.map(function (id) {
      var v = val(id), pct = Math.max(0, Math.min(100, v / goal * 100));
      return '<div class="gb-row' + (id === S.me ? " me" : "") + '"><span>' + N(id) + '</span><div class="gb-track"><i style="width:' + pct + '%"></i></div><b>' + v + " / " + goal + (unit ? " " + unit : "") + "</b></div>";
    }).join("") + "</div>" + (how ? '<div class="gb-how">' + esc(how) + "</div>" : "") + "</div>";
  }
  function abracaView(P) {
    var me = S.me, mine = P.step === "turn" && P.turn === me, h = "", ov = P.step === "roundEnd";
    h += '<div class="head">' + (ov ? "這一輪結束！" : mine ? (P.casts ? "繼續施法，或收手" : "輪到你：喊一個咒語") : "輪到 " + N(P.turn)) + "</div>";
    h += goalBar("先拿到 " + P.goal + " 分的人贏", P.order, function (id) { return P.pts[id] || 0; }, P.goal, "分", "得分：打倒別人 +3・回合結束時其他活著的人各 +1・一口氣用完手上的石頭 +3（每輪最多 3 分）");
    h += '<div class="ab-info">第 ' + P.roundNo + " 輪・石堆剩 " + P.pile + " 顆・秘密石 " + P.secret + " 顆" + (P.roll ? "・🎲 擲出 " + P.roll : "") + "</div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    h += timerBar();
    // 每種咒語：總數、用掉、看得到的
    var seenN = {}; for (var k = 1; k <= 8; k++) seenN[k] = 0;
    P.order.forEach(function (id) { if (id !== me) P.racks[id].forEach(function (x) { if (x) seenN[x]++; }); });
    (P.myOwls || []).forEach(function (x) { seenN[x]++; });
    h += '<div class="ab-seats">' + P.order.map(function (id) {
      var rack = P.racks[id].map(function (x) { return '<span class="ab-st' + (x ? " s" + x : " hid") + '">' + (x || "?") + "</span>"; }).join("");
      return '<div class="ab-seat' + (P.turn === id && !ov ? " turn" : "") + (id === me ? " me" : "") + '"><div class="ab-who"><b>' + N(id) + (id === me ? "（你）" : "") + '</b><span class="ab-hp">' + hp(P.life[id], 6) + "</span><small>" + P.pts[id] + " 分" + (P.owlN[id] ? "・🦉" + P.owlN[id] : "") + '</small></div><div class="ab-rack">' + rack + "</div>" +
        (ov && P.result && P.result.gain[id] ? '<div class="ab-gain">+' + P.result.gain[id] + " 分</div>" : "") + "</div>";
    }).join("") + "</div>";
    if ((P.myOwls || []).length) h += '<div class="heard">🦉 你偷看的秘密石：' + P.myOwls.map(function (x) { return x + " 號"; }).join("、") + "</div>";
    h += '<div class="ab-book">' + P.spells.map(function (s, i) {
      var k = i + 1, left = k - P.used[k] - seenN[k], can = mine && k >= P.chain;
      return '<button class="ab-sp s' + k + (can ? "" : " off") + '"' + (can ? ' data-a="abCast" data-v="' + k + '"' : " disabled") + '><span class="no">' + k + '</span><b>' + esc(s.n) + "</b><small>" + esc(s.d) + '</small><i>共 ' + k + "・用掉 " + P.used[k] + "・你看不到的 " + Math.max(0, left) + "</i></button>";
    }).join("") + "</div>";
    if (mine && P.casts) h += '<div class="row" style="justify-content:center"><button class="btn" data-a="abStop">收手，換下一位</button></div>';
    if (mine && P.chain) h += '<div class="muted small-t" style="text-align:center">接下來只能喊 ' + P.chain + " 號以上</div>";
    return h;
  }

  // ── 13道線索 ──
  var c13Sel = [], c13Key = null, c13Mode = null, c13To = null, c13Side = "L";
  var C13_TYPE = { P: "人物", L: "地點", W: "兇器" }, C13_CAT = { M: "男", F: "女", I: "室內", O: "室外", C: "近戰", R: "遠程" };
  var C13_MARK = { x: "e-cross", q: "e-question", s: "e-star" };
  function c13Rgb(hex) { var n = parseInt(String(hex).slice(1), 16) || 0; return (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255); }
  function c13Card(P, id, attrs, cls, mark) {
    var t = id.charAt(0), i = Number(id.slice(1)), d = P.cards[t][i], col = P.colors[i] || ["?", "#888888"];
    var tag = attrs ? "button" : "span";
    return "<" + tag + ' class="c13 t' + t + " " + (cls || "") + (mark ? " mk-" + mark : "") + '" style="--cc:' + col[1] + ";--cr:" + c13Rgb(col[1]) + '"' + (attrs ? " " + attrs : "") + '><span class="c13-type">' + C13_TYPE[t] + '</span><span class="c13-art">' + GI("e-c13" + t.toLowerCase() + i, "e") + "</span><b>" + esc(d[0]) +
      '</b><span class="c13-col"><em></em>' + col[0] + "・" + C13_CAT[d[1]] + "</span>" + (mark ? '<span class="c13-mk">' + GI(C13_MARK[mark], "e") + "</span>" : "") + "</" + tag + ">";
  }
  // 推理筆記的記號存在這台裝置（每一局分開）
  var c13Marks = {}, c13MarkKey = null, c13LogF = "all";
  function c13LoadMarks(P) {
    var k = "mk_c13_" + (S.code || "") + "_" + (S.gid || "") + "_" + P.inPlay.join("").length + "_" + P.order.join("").slice(0, 24) + "_" + P.inPlay.slice(0, 4).join("");
    if (k === c13MarkKey) return;
    c13MarkKey = k; c13Marks = {};
    try { c13Marks = JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) {}
  }
  function c13SaveMarks() { try { localStorage.setItem(c13MarkKey, JSON.stringify(c13Marks)); } catch (e) {} }
  function c13Sorted(cards) { return cards.slice().sort(function (a, b) { return "PLW".indexOf(a.charAt(0)) - "PLW".indexOf(b.charAt(0)); }); }
  function c13CardName(P, c) { var d = P.cards[c.charAt(0)][Number(c.slice(1))]; return P.colors[Number(c.slice(1))][0] + d[0]; }
  function clues13View(P) {
    var me = S.me, mine = P.step === "turn" && P.turn === me, h = "";
    if (P.step === "pick") {
      if (P.picked) return '<div class="head">等其他人挑好案件…</div>' + timerBar();
      h += '<div class="head">幫 ' + N(P.order[(P.order.indexOf(me) + 1) % P.order.length]) + " 挑案件</div>";
      h += '<div class="muted small-t" style="text-align:center">從你的 5 張牌挑人物、地點、武器各一張，交給下一位當他要破的案子（他自己看不到）。剩下 2 張留在你手上。</div>' + timerBar();
      h += '<div class="c13-row">' + (P.deal || []).map(function (c) { return c13Card(P, c, 'data-a="c13Pick" data-v="' + c + '"', c13Sel.indexOf(c) >= 0 ? "sel" : ""); }).join("") + "</div>";
      h += '<div class="row" style="justify-content:center"><button class="btn primary" data-a="c13PickGo"' + (c13Sel.length === 3 ? "" : " disabled") + ">交出這 3 張</button></div>";
      return h;
    }
    var key = P.turn + "|" + P.log.length + "|" + P.wrong.length + "|" + P.acts;
    if (key !== c13Key) { c13Key = key; c13Mode = null; c13Sel = []; c13To = null; }
    c13LoadMarks(P);
    h += '<div class="head">' + (P.step === "over" ? (P.solved ? N(P.solved) + " 破案了！" : "遊戲結束") : mine ? (P.noGlass ? "輪到你：問一題、看線人牌或指控" : "輪到你：還有 " + P.acts + " 次行動") : "輪到 " + N(P.turn)) + "</div>";
    if (!P.noGlass) h += '<div class="c13-info">🔍 放大鏡：'  + P.order.map(function (id) { return N(id) + " " + P.glass[id]; }).join("・") + "・中間 " + P.supply + (P.took ? "（" + N(P.turn) + " 從 " + N(P.took) + " 那裡拿了一個）" : "") + "</div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    // 案件
    h += '<div class="c13-cases">' + P.order.map(function (id) {
      var cs = P.cases[id];
      return '<div class="c13-case' + (P.turn === id ? " turn" : "") + '"><b>' + N(id) + (id === me ? "（你）的案件" : " 的案件") + '</b><div class="c13-row">' + (cs ? c13Sorted(cs).map(function (c) { return c13Card(P, c, null, "sm"); }).join("") : '<span class="c13 back sm">？</span><span class="c13 back sm">？</span><span class="c13 back sm">？</span>') + "</div></div>";
    }).join("") + "</div>";
    if (P.hand) h += '<div class="muted small-t">你手上的牌（只有你看得到）</div><div class="c13-row">' + P.hand.map(function (c, i) { return c13Card(P, c, null, "sm") + (P.two ? '<small class="c13-side">' + (i ? "右" : "左") + "</small>" : ""); }).join("") + "</div>";
    if (P.informant) h += '<div class="muted small-t">線人牌</div><div class="c13-row">' + Array.from({ length: P.informant }).map(function (_, i) { var k = P.known.filter(function (x) { return x.i === i; })[0]; return k ? c13Card(P, k.card, null, "sm") : '<span class="c13 back sm">' + String.fromCharCode(65 + i) + "</span>"; }).join("") + "</div>";
    // 倒數放在思考區旁邊
    h += '<div class="c13-think">' + timerBar();
    // 推理筆記：看得到的自動劃掉，其餘可以點一下做記號
    var vis = []; P.order.forEach(function (id) { if (id !== me && P.cases[id]) vis = vis.concat(P.cases[id]); }); vis = vis.concat(P.hand || []); P.known.forEach(function (k) { vis.push(k.card); });
    var accusing = mine && c13Mode === "accuse";
    if (!accusing) h += '<details class="c13-note" open><summary>📒 推理筆記</summary><div class="c13-legend">看得到的牌已自動劃掉；其他牌點一下做記號<span class="c13-steps"><span>' + GI("e-cross", "e") + '排除</span><span>' + GI("e-question", "e") + '可疑</span><span>' + GI("e-star", "e") + '最可能</span><span class="clr">再點一下清除</span></span></div>' + ["P", "L", "W"].map(function (t) {
      return '<div class="c13-nrow"><span class="c13-nlab t' + t + '">' + C13_TYPE[t] + '</span><div class="c13-row">' + P.inPlay.filter(function (c) { return c.charAt(0) === t; }).map(function (c) {
        var out = vis.indexOf(c) >= 0;
        return c13Card(P, c, out ? null : 'data-a="c13Mark" data-v="' + c + '"', "xs" + (out ? " out" : ""), out ? null : c13Marks[c]);
      }).join("") + "</div></div>";
    }).join("") + "</details>";
    // 行動
    if (mine) {
      if (!c13Mode) {
        h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn primary" data-a="c13Mode" data-v="ask">❓ 問問題</button>' + (P.informant ? '<button class="btn" data-a="c13Mode" data-v="inform">🕵️ 看線人牌</button>' : "") + '<button class="btn cyan" data-a="c13Mode" data-v="accuse">☝️ 指控</button>' + (P.noGlass ? "" : '<button class="btn ghost small" data-a="c13Pass">結束回合</button>') + "</div>";
      } else if (c13Mode === "ask") {
        var others = P.order.filter(function (id) { return id !== me; });
        if (!c13To && others.length === 1) c13To = others[0];
        h += '<div class="muted small-t">問誰？</div><div class="seg wrap">' + others.map(function (id) { return '<button data-a="c13To" data-id="' + id + '" class="' + (c13To === id ? "on" : "") + '">' + N(id) + "</button>"; }).join("") + "</div>";
        if (P.two) h += '<div class="muted small-t">要對方算哪一張手牌？</div><div class="seg"><button data-a="c13Side" data-v="L" class="' + (c13Side === "L" ? "on" : "") + '">左邊那張</button><button data-a="c13Side" data-v="R" class="' + (c13Side === "R" ? "on" : "") + '">右邊那張</button></div>';
        h += '<div class="muted small-t">問他看到幾張…</div><div class="seg wrap">' + P.colors.map(function (c, i) { return '<button data-a="c13Ask" data-v="' + i + '"' + (c13To ? "" : " disabled") + ' style="color:' + c[1] + '">' + c[0] + "色</button>"; }).join("") +
          ["M", "F", "I", "O", "C", "R"].map(function (q) { return '<button data-a="c13Ask" data-v="' + q + '"' + (c13To ? "" : " disabled") + ">" + { M: "男性", F: "女性", I: "室內地點", O: "室外地點", C: "近戰武器", R: "遠程武器" }[q] + "</button>"; }).join("") + "</div>";
        h += '<p style="text-align:center"><button class="btn ghost small" data-a="c13Mode" data-v="">返回</button></p>';
      } else if (c13Mode === "inform") {
        h += '<div class="muted small-t">看哪一張線人牌？</div><div class="seg wrap">' + Array.from({ length: P.informant }).map(function (_, i) { return '<button data-a="c13Inform" data-v="' + i + '">' + String.fromCharCode(65 + i) + (P.known.some(function (x) { return x.i === i; }) ? "（看過）" : "") + "</button>"; }).join("") + "</div>";
        h += '<p style="text-align:center"><button class="btn ghost small" data-a="c13Mode" data-v="">返回</button></p>';
      } else {
        var pickOf = function (t) { return c13Sel.filter(function (x) { return x.charAt(0) === t; })[0]; };
        h += '<div class="c13-acc"><div class="c13-acc-h">☝️ 指控：依序選人物、地點、兇器各一個</div><div class="muted small-t">看得到的牌不能選；猜錯這回合就結束。你做的記號也會顯示。</div>' + ["P", "L", "W"].map(function (t) {
          return '<div class="c13-nrow"><span class="c13-nlab t' + t + '">' + C13_TYPE[t] + '</span><div class="c13-row">' + P.inPlay.filter(function (c) { return c.charAt(0) === t; }).map(function (c) {
            var out = vis.indexOf(c) >= 0;
            return c13Card(P, c, out ? "disabled" : 'data-a="c13Acc" data-v="' + c + '"', "xs" + (out ? " out" : "") + (c13Sel.indexOf(c) >= 0 ? " sel" : ""), out ? null : c13Marks[c]);
          }).join("") + "</div></div>";
        }).join("");
        h += '<div class="c13-acc-sum">' + ["P", "L", "W"].map(function (t) { var c = pickOf(t); return "<span>" + C13_TYPE[t] + "：<b>" + (c ? esc(c13CardName(P, c)) : "還沒選") + "</b></span>"; }).join("") + "</div>";
        h += '<div class="row" style="justify-content:center;gap:8px"><button class="btn primary" data-a="c13AccGo"' + (c13Sel.length === 3 ? "" : " disabled") + '>確定指控</button><button class="btn ghost small" data-a="c13Mode" data-v="">返回</button></div></div>';
      }
    }
    h += "</div>";
    // 問答紀錄：可以只看某個人的對話
    if (P.log.length) {
      var whoF = P.order.filter(function (id) { return id !== me; });
      var lg = P.log.filter(function (x) { return c13LogF === "all" || (c13LogF === "me" ? x.by === me || x.to === me : x.by === c13LogF || x.to === c13LogF); });
      h += '<div class="c13-log"><div class="c13-log-h">問答紀錄</div><div class="c13-filter"><button data-a="c13LogF" data-v="all" class="' + (c13LogF === "all" ? "on" : "") + '">全部</button><button data-a="c13LogF" data-v="me" class="' + (c13LogF === "me" ? "on" : "") + '">跟我有關</button>' +
        whoF.map(function (id) { return '<button data-a="c13LogF" data-v="' + id + '" class="' + (c13LogF === id ? "on" : "") + '">' + N(id) + "</button>"; }).join("") + "</div>";
      h += '<div class="c13-qs">' + (lg.length ? lg.slice().reverse().map(function (x) {
        var isCol = /^\d+$/.test(x.q), qt = isCol ? P.colors[Number(x.q)][0] + "色" : { M: "男性", F: "女性", I: "室內地點", O: "室外地點", C: "近戰武器", R: "遠程武器" }[x.q];
        return '<div class="c13-q' + (x.by === me || x.to === me ? " me" : "") + '"><span class="qa">' + N(x.by) + '</span><span class="arrow">問</span><span class="qb">' + N(x.to) + '</span><span class="qq"' + (isCol ? ' style="--qc:' + P.colors[Number(x.q)][1] + '"' : "") + ">" + (isCol ? "<em></em>" : "") + qt + (x.side ? "（含" + (x.side === "L" ? "左" : "右") + "手牌）" : "") + '</span><b class="qn">' + x.ans + " 張</b></div>";
      }).join("") : '<div class="muted small-t">這段對話還沒有問答</div>') + "</div></div>";
    }
    if (P.wrong.length) h += '<div class="feed">' + P.wrong.map(function (w) { return "<div>❌ " + N(w.by) + " 指控錯誤：" + c13Sorted(w.cards).map(function (c) { return c13CardName(P, c); }).join("、") + "</div>"; }).join("") + "</div>";
    return h;
  }

  // ── 詐賭巫師 ──
  var cmBet = [], cmSel = null, cmKey = null, cmDetect = false;
  function cmSpellName(P, k) { var s = P.spells[k]; return s.n; }
  function cmSpellTag(P, k) { var s = P.spells[k]; return (s.t === "enchant" ? "蓋著" : s.t === "direct" ? "翻開" : "輔助") + "・魔力 " + s.m + (s.v ? "・" + (s.v > 0 ? "+" : "") + s.v : "") + (s.d ? "・" + s.d : ""); }
  function cheatyView(P) {
    var me = S.me, mine = P.step === "cast" && P.turn === me, h = "", J = P.judge || {};
    var key = P.step + "|" + P.turn + "|" + P.roundNo + "|" + (P.last ? P.last.seq : 0);
    if (key !== cmKey) { cmKey = key; cmSel = null; cmDetect = false; if (P.step !== "bet") cmBet = []; }
    h += '<div class="head">' + (P.step === "bet" ? (P.myBet ? "等其他人押注…" : "押注：選 1～3 隻鬥士") : P.step === "show" ? "公布結果！" : P.step === "over" ? "遊戲結束" : mine ? (cmDetect ? "偵測魔法：先選一張要丟的牌，再選鬥士" : cmSel !== null ? "選一個目標" : "輪到你：施法或跳過") : "輪到 " + N(P.turn) + " 施法") + "</div>";
    h += '<div class="cm-judge"><b>⚖️ ' + esc(J.n) + "</b>" + (J.j === "random" ? "上限和判決最後才決定" : "魔力上限 " + J.lim + "・超過就" + (J.j === "dispel" ? "驅散鬥士身上所有法術" : "判鬥士出場")) + (J.d ? "<small>" + esc(J.d) + "</small>" : "") + "</div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    h += timerBar();
    var R = P.step === "show" || P.step === "over" ? P.result : null;
    var selCard = cmSel !== null ? P.hand.filter(function (c) { return c.c === cmSel; })[0] : null, selS = selCard ? P.spells[selCard.k] : null;
    h += '<div class="cm-fighters">' + P.fighters.map(function (F, fi) {
      var row = R ? R.rows[fi] : null, win = R && R.winner === fi;
      var sp = F.spells.map(function (x) {
        if (!x.k) return '<span class="cm-sp back">？</span>';
        var tg = mine && !cmDetect && selS && selS.dispel && x.up;
        return "<" + (tg ? "button" : "span") + ' class="cm-sp' + (x.up ? " up" : "") + (x.mine ? " mine" : "") + (tg ? " tg" : "") + '"' + (tg ? ' data-a="cmTarget" data-v="' + x.c + '"' : "") + ">" + esc(P.spells[x.k].n) + "</" + (tg ? "button" : "span") + ">";
      }).join("");
      if (row) sp = row.spells.map(function (x) { return '<span class="cm-sp' + (x.up ? " up" : "") + '">' + esc(P.spells[x.k].n) + "</span>"; }).join("");
      var bet = P.step === "bet" && !P.myBet;
      var target = mine && (cmDetect ? cmSel !== null : !!(selS && selS.t !== "support"));
      var attrs = bet ? ' data-a="cmBet" data-v="' + fi + '"' : target ? ' data-a="cmCast" data-v="' + fi + '"' : "";
      return "<" + (attrs ? "button" : "div") + ' class="cm-f' + (cmBet.indexOf(fi) >= 0 || (P.myBet && P.myBet.indexOf(fi) >= 0) ? " bet" : "") + (win ? " win" : "") + (row && row.act === "eject" ? " out" : "") + (attrs ? " pick" : "") + '"' + attrs + '><div class="cm-top"><b>' + (fi + 1) + ". " + esc(F.n) + '</b><span>💪 ' + F.p + "</span><span>💰 " + F.prize + "</span></div>" + (F.d ? "<small>" + esc(F.d) + "</small>" : "") +
        '<div class="cm-sps">' + (sp || '<span class="muted">沒有法術</span>') + "</div>" + (row ? '<div class="cm-res">魔力 ' + row.mana + (row.act ? (row.act === "dispel" ? "・被驅散" : "・判出場") : "") + "・最後力量 " + row.power + (win ? GI("trophy", "ti") : "") + "</div>" : "") + "</" + (attrs ? "button" : "div") + ">";
    }).join("") + "</div>";
    if (P.step === "bet" && !P.myBet) {
      var mult = ["", "押中拿獎金 ×2", "押中拿獎金 ×1", "押中拿獎金 ÷2"][cmBet.length] || "";
      h += '<div class="row" style="justify-content:center;gap:8px"><button class="btn primary" data-a="cmBetGo"' + (cmBet.length ? "" : " disabled") + ">押注（" + cmBet.length + " 隻）</button></div><div class=\"muted small-t\" style=\"text-align:center\">" + (mult || "押 1 隻拿 2 倍、押 2 隻拿 1 倍、押 3 隻拿一半") + "</div>";
    }
    if (P.myBet && P.step !== "bet") h += '<div class="heard">你押了：' + P.myBet.map(function (i) { return (i + 1) + ". " + esc(P.fighters[i].n); }).join("、") + "</div>";
    if (R) {
      h += '<div class="feed">' + P.order.map(function (id) { return "<div>" + N(id) + " 押 " + (R.bets[id] || []).map(function (i) { return i + 1; }).join("、") + (R.gain[id] ? " → +" + R.gain[id] : "") + "</div>"; }).join("") + "</div>";
      if (R.lim !== undefined && J.j === "random") h += '<div class="muted small-t" style="text-align:center">矮人擲出上限 ' + R.lim + "，判決：" + (R.j === "dispel" ? "驅散" : "判出場") + "</div>";
    }
    h += '<div class="cm-players">' + P.order.map(function (id) { return "<span" + (P.turn === id && P.step === "cast" ? ' class="turn"' : "") + ">" + N(id) + " 💰" + P.coins[id] + "・" + P.counts[id] + " 張" + (P.passed[id] && P.step === "cast" ? "・跳過" : "") + (P.step === "bet" && P.betDone.indexOf(id) >= 0 ? "・已押" : "") + "</span>"; }).join("") + "</div>";
    if (P.hand.length) {
      h += '<div class="muted small-t">你的法術牌</div><div class="cm-hand">' + P.hand.map(function (x) {
        var can = mine && (cmDetect || x.ok);
        return "<" + (can ? "button" : "div") + ' class="cm-card' + (cmSel === x.c ? " sel" : "") + (x.ok ? "" : " ban") + (P.spells[x.k].forbidden ? " forb" : "") + '"' + (can ? ' data-a="cmSel" data-v="' + x.c + '"' : "") + "><b>" + esc(P.spells[x.k].n) + "</b><small>" + esc(cmSpellTag(P, x.k)) + (x.ok ? "" : "・裁判禁止") + "</small></" + (can ? "button" : "div") + ">";
      }).join("") + "</div>";
    }
    if (mine) {
      var sel = cmSel !== null ? P.hand.filter(function (c) { return c.c === cmSel; })[0] : null, s = sel ? P.spells[sel.k] : null;
      var tip = cmDetect ? (cmSel === null ? "選一張要丟掉的牌" : "選一隻鬥士偷看") : !sel ? "點一張法術牌" : s.t === "support" ? (s.dispel ? "點鬥士身上一張翻開的法術把它驅散" : "") : "點一隻鬥士施放";
      if (tip) h += '<div class="muted small-t" style="text-align:center">' + tip + "</div>";
      h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">' + (sel && s.t === "support" && !s.dispel && !cmDetect ? '<button class="btn primary" data-a="cmSupport">使用' + esc(s.n) + "</button>" : "") +
        '<button class="btn' + (cmDetect ? " on" : "") + '" data-a="cmDetect">' + (cmDetect ? "取消偵測" : "🔍 偵測魔法") + '</button><button class="btn ghost" data-a="cmPass">不再施法</button></div>';
    }
    return h;
  }

  // ── 郎中闖江湖 ──
  var qkBuy = [], qkKey = null;
  var QK_EMO = { w: "🍒", o: "🎃", g: "🕷️", b: "💀", r: "🍄", y: "🌱", p: "👻", k: "🌿" };
  function qkChip(c, extra) { return '<span class="qk-chip c' + c.charAt(0) + '"' + (extra || "") + "><i>" + GI("e-qk" + c.charAt(0), "e") + "</i><b>" + c.charAt(1) + "</b></span>"; }
  // 鍋子：0～53 格排成由內往外的螺旋（跟實體版的鍋子圖一樣），每格等距
  var QK_SPIRAL = null, QK_IC = { w: "cherry", o: "pumpkin", g: "spider", b: "skull", r: "mushroom", y: "sprout", p: "ghost", k: "herb" };
  var QK_GRAD = { w: ["#ffffff", "#c9cde2"], o: ["#ffc98a", "#ff8a1f"], g: ["#9af5b2", "#22a24b"], b: ["#a8ccff", "#2f6fe0"], r: ["#ffa3a3", "#de2b2b"], y: ["#fff3a8", "#efb200"], p: ["#dcb8ff", "#8a3ef0"], k: ["#8a8fa6", "#1e202c"] };
  function qkSpiral() {
    if (QK_SPIRAL) return QK_SPIRAL;
    var pts = [], gap = 29, b = 30 / (2 * Math.PI), r0 = 18, th = 0, acc = 0, dt = 0.004;
    var at = function (t) { var r = r0 + b * t, a = t - Math.PI / 2; return { x: 160 + r * Math.cos(a), y: 160 + r * Math.sin(a) }; };
    pts.push(at(0));
    while (pts.length < 54) { var r = r0 + b * th; acc += Math.sqrt(r * r + b * b) * dt; th += dt; if (acc >= gap) { acc -= gap; pts.push(at(th)); } }
    QK_SPIRAL = pts.map(function (q) { return { x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 }; });
    return QK_SPIRAL;
  }
  function qkCauldron(P, mp) {
    var S2 = qkSpiral(), pos = mp.pot.length ? mp.pot[mp.pot.length - 1].at : mp.start, next = Math.min(53, pos + 1);
    var danger = Math.min(1, mp.white / P.boom), liq = mp.boom ? ["#ff6a3d", "#5a0f0f"] : danger >= 6 / 7 ? ["#ff9a5a", "#7a2410"] : danger >= 4 / 7 ? ["#ffd36b", "#6a4a0a"] : ["#56f0c0", "#0d4a3c"];
    var h = '<svg class="qk-svg" viewBox="0 0 320 320" role="img" aria-label="我的鍋子"><defs>' +
      '<radialGradient id="qkLiq" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="' + liq[0] + '" stop-opacity=".55"/><stop offset=".65" stop-color="' + liq[1] + '" stop-opacity=".9"/><stop offset="1" stop-color="#07040f"/></radialGradient>' +
      '<linearGradient id="qkRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a8fa6"/><stop offset=".45" stop-color="#3a3d52"/><stop offset="1" stop-color="#14151f"/></linearGradient>' +
      '<radialGradient id="qkBadge" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff6c0"/><stop offset=".55" stop-color="#ffc21a"/><stop offset="1" stop-color="#c27a00"/></radialGradient>' +
      Object.keys(QK_GRAD).map(function (c) { return '<radialGradient id="qkg-' + c + '" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="' + QK_GRAD[c][0] + '"/><stop offset="1" stop-color="' + QK_GRAD[c][1] + '"/></radialGradient>' +
        '<linearGradient id="qkr-' + c + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + QK_GRAD[c][0] + '"/><stop offset=".5" stop-color="' + QK_GRAD[c][1] + '"/><stop offset="1" stop-color="#0c0818"/></linearGradient>'; }).join("") + "</defs>";
    // 鍋身、鍋口、藥水
    h += '<circle cx="160" cy="160" r="156" fill="url(#qkRim)"/><circle cx="160" cy="160" r="149" fill="#0c0818" stroke="#c9a96e" stroke-opacity=".55" stroke-width="2"/>';
    h += '<circle class="qk-liq" cx="160" cy="160" r="146" fill="url(#qkLiq)"/>';
    h += '<path d="M42 92 A140 140 0 0 1 118 26" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="5" stroke-linecap="round"/>';
    // 泡泡
    [[70, 220, 0], [240, 110, 1.2], [200, 250, 2.1], [110, 90, .6], [250, 200, 1.7]].forEach(function (q) { h += '<circle class="qk-bub" cx="' + q[0] + '" cy="' + q[1] + '" r="4" style="animation-delay:' + q[2] + 's"/>'; });
    // 軌道與格子
    h += '<polyline points="' + S2.map(function (q) { return q.x + "," + q.y; }).join(" ") + '" fill="none" stroke="#ffd23f" stroke-opacity=".16" stroke-width="3" stroke-linejoin="round"/>';
    var used = {}; mp.pot.forEach(function (x) { used[x.at] = 1; });
    h += "<g>" + S2.map(function (q, i) {
      var c = P.pot[i], o = '<circle cx="' + q.x + '" cy="' + q.y + '" r="12" class="qk-cell' + (i === next && !mp.boom ? " next" : "") + (i < mp.start ? " before" : "") + '"/>';
      if (!used[i]) o += '<text x="' + q.x + '" y="' + (q.y + 3) + '" class="qk-coin">' + c.coin + "</text>";
      if (c.ruby) o += '<circle cx="' + (q.x + 8.5) + '" cy="' + (q.y - 8.5) + '" r="3.2" class="qk-ruby"/>';
      return o;
    }).join("") + "</g>";
    // 水滴（起點）和老鼠尾巴
    var dp = S2[Math.min(53, mp.drop)], sp = S2[Math.min(53, mp.start)];
    h += '<use href="#ic-e-drop" x="' + (dp.x - 9) + '" y="' + (dp.y - 25) + '" width="18" height="18"/>';
    if (mp.rats) h += '<use href="#ic-e-rat" x="' + (sp.x - 10) + '" y="' + (sp.y - 26) + '" width="20" height="20"/>';
    // 下一格（結算格）
    if (!mp.boom) { var nq = S2[next]; h += '<circle class="qk-next" cx="' + nq.x + '" cy="' + nq.y + '" r="15"/>'; }
    // 材料：最後放進去的那顆有掉進鍋裡的動畫
    h += '<g class="qk-chips">' + mp.pot.map(function (x, k) {
      var q = S2[Math.min(53, x.at)], c = x.chip.charAt(0), v = x.chip.charAt(1), last = k === mp.pot.length - 1;
      return '<g transform="translate(' + q.x + " " + q.y + ')"><g class="qk-chipg' + (last ? " new" : "") + (c === "w" ? " white" : "") + '">' + (last ? '<circle class="qk-splash" r="13"/>' : "") +
        '<circle r="13.8" fill="url(#qkr-' + c + ')" stroke="rgba(0,0,0,.6)" stroke-width="1"/><circle r="11" fill="url(#qkg-' + c + ')"/><circle r="11" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/>' +
        '<path d="M-8 -6 A10 10 0 0 1 4 -10" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>' +
        '<use href="#ic-e-qk' + c + '" x="-9" y="-10" width="18" height="18"/>' +
        '<circle cx="9" cy="9" r="5.6" fill="url(#qkBadge)" stroke="#7a4a00" stroke-width=".8"/><text x="9" y="11.8" class="qk-val">' + v + "</text></g></g>";
    }).join("") + "</g>";
    if (mp.boom) h += '<g class="qk-boomfx"><circle cx="160" cy="160" r="70" fill="#ff5a1f" opacity=".35"/><use href="#ic-e-boom" x="105" y="95" width="110" height="110"/><text x="160" y="232" class="qk-boomtxt">爆鍋！</text></g>';
    h += "</svg>";
    // 櫻桃炸彈壓力計
    var g = '<div class="qk-gauge' + (mp.white >= P.boom - 1 ? " hot" : "") + '"><span class="lb">' + GI("e-cherry", "e") + "櫻桃炸彈</span><span class=\"pips\">";
    for (var i = 1; i <= P.boom; i++) g += '<i class="' + (i <= mp.white ? (i >= P.boom - 1 ? "on red" : i >= P.boom - 3 ? "on amber" : "on") : "") + '"></i>';
    g += "</span><b>" + mp.white + "／" + P.boom + "</b></div>";
    return '<div class="qk-cauldron' + (mp.boom ? " boom" : "") + '">' + h + "</div>" + g;
  }
  function quacksView(P) {
    var me = S.me, M = P.me, mp = P.players[me], h = "";
    var key = P.step + "|" + P.roundNo; if (key !== qkKey) { qkKey = key; qkBuy = []; }
    var head = P.step === "brew" ? (mp && mp.done ? (mp.boom ? "💥 爆鍋了！等其他人…" : "等其他人煮完…") : M && M.blue ? "烏鴉頭骨：挑一顆放進鍋" : "抽材料煮藥水") : P.step === "buy" ? "結算＆買材料" : "遊戲結束";
    h += '<div class="head">' + head + "</div>";
    h += '<div class="qk-fortune">🔮 ' + esc(P.fortune) + "</div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    h += timerBar();
    if (mp) {
      var pos = mp.pot.length ? mp.pot[mp.pot.length - 1].at : mp.start, next = Math.min(53, pos + 1), cell = P.pot[next];
      var lastChip = mp.pot.length ? mp.pot[mp.pot.length - 1].chip : null;
      h += '<div class="qk-me">' + qkCauldron(P, mp);
      h += '<div class="qk-stat">' + (lastChip ? '<span class="qk-lastc">剛放進去：' + qkChip(lastChip) + esc(P.col[lastChip.charAt(0)]) + "</span>" : '<span class="qk-lastc">鍋子還是空的</span>') + "<span>📍 第 " + pos + " 格</span><span>" + (mp.boom ? "爆鍋了" : "停手可拿：💰" + cell.coin + "・⭐" + cell.vp + (cell.ruby ? "・💎" : "")) + "</span></div>";
      if (M && M.note) h += '<div class="heard">' + esc(M.note) + "</div>";
      if (P.step === "brew" && !mp.done) {
        if (M.blue) h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">' + M.blue.map(function (c, i) { return '<button class="btn" data-a="qkBlue" data-v="' + i + '">' + qkChip(c) + "</button>"; }).join("") + '<button class="btn ghost" data-a="qkBlue" data-v="none">都不要</button></div>';
        else h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn primary big" data-a="qkDraw">抽一顆</button><button class="btn" data-a="qkStop">停手</button>' + (M.flask && M.lastWhite ? '<button class="btn cyan" data-a="qkFlask">🧪 用藥瓶放回</button>' : "") + "</div>";
      }
      h += '<div class="qk-mine">⭐ ' + mp.vp + " 分・💎 " + mp.ruby + "・💧 起點 " + mp.drop + "・🧪 藥瓶" + (mp.flask ? "滿的" : "空了") + "</div>";
      if (M) h += '<details class="qk-bag"><summary>袋子裡還有 ' + Object.keys(M.bagCount).reduce(function (t, k) { return t + M.bagCount[k]; }, 0) + " 顆</summary>" + Object.keys(M.bagCount).sort().map(function (c) { return qkChip(c) + "×" + M.bagCount[c]; }).join(" ") + "</details>";
      if (P.step === "buy" && M && M.eval) {
        var E = M.eval;
        h += '<div class="qk-eval">得分格 ' + E.space + "：💰" + E.coins + "・⭐" + E.vp + (E.events.length ? "<br>" + E.events.map(esc).join("<br>") : "") + "</div>";
        if (!mp.ready) {
          var buyBtn = "";
          if (mp.boom && !M.choice) h += '<div class="muted small-t" style="text-align:center">爆鍋了，只能二選一</div><div class="row" style="justify-content:center;gap:8px"><button class="btn primary" data-a="qkChoose" data-v="vp">拿 ' + E.vp + ' 分</button><button class="btn" data-a="qkChoose" data-v="buy">用 ' + E.coins + " 金幣買材料</button></div>";
          else if (!mp.boom || M.choice === "buy") {
            if (!M.bought) {
              var spent = qkBuy.reduce(function (t, c) { return t + P.price[c]; }, 0);
              h += '<div class="muted small-t">買材料（最多 2 顆、不同顏色）：已選 ' + spent + "／" + E.coins + " 金幣</div><div class=\"qk-shop\">" + Object.keys(P.price).map(function (c) {
                var lock = (P.unlock[c.charAt(0)] || 0) > P.roundNo, sel = qkBuy.indexOf(c) >= 0, can = !lock && (sel || (qkBuy.length < 2 && spent + P.price[c] <= E.coins && qkBuy.every(function (x) { return x.charAt(0) !== c.charAt(0); })));
                return '<button class="qk-item' + (sel ? " sel" : "") + '"' + (can ? ' data-a="qkPick" data-v="' + c + '"' : " disabled") + ">" + qkChip(c) + "<b>" + P.price[c] + "</b><small>" + (lock ? "第 " + P.unlock[c.charAt(0)] + " 回合開放" : esc(P.col[c.charAt(0)])) + "</small></button>";
              }).join("") + "</div>";
              buyBtn = '<button class="btn cyan" data-a="qkBuyGo"' + (qkBuy.length ? "" : " disabled") + ">" + (qkBuy.length ? "買下 " + qkBuy.length + " 顆" : "先選材料") + "</button>";
            } else h += '<div class="heard">買了：' + M.bought.map(function (c) { return qkChip(c); }).join(" ") + "</div>";
          }
          if (M.ruby >= 2) h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn" data-a="qkRuby" data-v="drop">💎×2 → 水滴前進</button>' + (!M.flask ? '<button class="btn" data-a="qkRuby" data-v="flask">💎×2 → 裝滿藥瓶</button>' : "") + "</div>";
          h += '<div class="stick-bar">' + buyBtn + '<button class="btn primary" data-a="qkDone"' + (mp.boom && !M.choice ? " disabled" : "") + ">" + (buyBtn ? "不買了，完成" : "完成") + "</button></div>";
        } else h += '<div class="muted small-t" style="text-align:center">等其他人…</div>';
      }
    }
    h += '<div class="qk-others">' + P.order.map(function (id) { var X = P.players[id], pos = X.pot.length ? X.pot[X.pot.length - 1].at : X.start; return '<div class="' + (id === me ? "me" : "") + (X.boom ? " boom" : "") + '" style="--qp:' + Math.round(pos / 53 * 100) + '%"><b>' + N(id) + "</b><span>⭐" + X.vp + "</span><span>📍" + pos + "</span><span>🍒" + X.white + "</span><span>" + (X.boom ? "💥 爆鍋" : X.done ? "✋ 停了" : P.step === "brew" ? "🫕 煮中" : X.ready ? "✓" : "") + "</span></div>"; }).join("") + "</div>";
    h += '<details class="qk-help"><summary>材料說明</summary>' + Object.keys(P.desc).map(function (c) { return "<div>" + qkChip(c + (c === "w" ? "1" : "1")) + " <b>" + esc(P.col[c]) + "</b>：" + esc(P.desc[c]) + "</div>"; }).join("") + "</details>";
    return h;
  }

  // ── 幽靈筆跡 ──
  var phSel = [], phKey = null;
  function phantomView(P) {
    var me = S.me, T = P.myTeam, h = "", active = P.active === T, med = T && !P.isSpirit;
    var key = P.step + "|" + P.round + "|" + P.active; if (key !== phKey) { phKey = key; phSel = []; }
    var tn = function (t) { return P.coop ? "大家" : t === "sun" ? "☀️日隊" : "🌙月隊"; };
    var head;
    if (P.step === "choose") head = P.chooser === me ? "選一個物品讓靈媒猜" : P.isSpirit ? "日隊的幽靈正在選物品…" : "幽靈正在選物品…";
    else if (P.step === "turn") head = active ? (P.isSpirit ? "等靈媒交題目卡給你" : "輪到你們：問問題或直接猜") : tn(P.active) + " 正在想…";
    else if (P.step === "answer") head = active && P.isSpirit ? "選一題回答，寫下答案" : active ? "幽靈正在寫答案…" : tn(P.active) + " 的幽靈正在寫…";
    else if (P.step === "reveal") head = active && med ? "覺得懂了就喊停！" : "幽靈一個字一個字寫…";
    else if (P.step === "pause") head = P.coop ? "下一回合…" : "換" + tn(P.active === "sun" ? "moon" : "sun") + "…";
    else head = P.winTeam ? tn(P.winTeam) + "猜到了！" : "沒有人猜到";
    h += '<div class="head">' + head + "</div>";
    h += '<div class="ph-teams">' + Object.keys(P.teams).map(function (t) { var X = P.teams[t]; return '<div class="ph-team ' + t + (P.active === t ? " on" : "") + '"><b>' + tn(t) + "</b>👻 " + N(X.spirit) + (X.mediums.length ? "<br>🔮 " + X.mediums.map(N).join("、") : "") + "</div>"; }).join("") + "</div>";
    h += '<div class="muted small-t" style="text-align:center">' + esc(P.progress) + (P.coop && P.maxChars ? "・這回合幽靈最多寫 " + P.maxChars + " 個字" : "") + (T ? "・你是" + (P.isSpirit ? "幽靈 👻" : "靈媒 🔮") : "") + "</div>";
    if (P.object) h += '<div class="heard">🤫 物品是「<b>' + esc(P.object) + "</b>」" + (P.banned ? "　答案不能用：" + P.banned.join("、") : "") + "</div>";
    if (P.last) h += '<div class="desc">' + esc(P.last.text) + "</div>";
    h += timerBar();
    if (P.step === "choose" && P.card) h += '<div class="ph-objs">' + P.card.map(function (o, i) { return P.chooser === me ? '<button class="btn" data-a="phChoose" data-v="' + i + '">' + esc(o) + "</button>" : '<span class="ph-obj">' + esc(o) + "</span>"; }).join("") + "</div>";
    // 通靈板
    h += '<div class="ph-pad">' + Object.keys(P.teams).map(function (t) {
      return '<div class="ph-col ' + t + '"><b>' + tn(t) + "</b>" + P.pad.filter(function (c) { return c.team === t; }).map(function (c) {
        if (c.type === "guess") { var ch = Array.from(c.text); return '<div class="ph-line guess' + (c.win ? " win" : "") + '"><small>猜</small>' + ch.map(function (x, i) { return i < c.ok ? "<span>" + esc(x) + "</span>" : '<s>' + esc(x) + "</s>"; }).join("") + (c.win ? " ✓" : "") + "</div>"; }
        var open = c.type === "clue" && c.shown < c.full, eyeBtn = P.eye && active && med && open;
        return '<div class="ph-line"><span class="ph-ink">' + esc(c.text) + (c.done ? (open ? "…" : "。") : '<i class="pen">✎</i>') + "</span>" + (c.q ? "<small>問：" + esc(c.q) + "</small>" : "") + (eyeBtn ? '<button class="btn ghost small" data-a="phEye" data-v="' + c.i + '">👁 多看一字</button>' : "") + "</div>";
      }).join("") + "</div>";
    }).join("") + "</div>";
    if (P.step === "reveal" && active && med) h += '<div class="row" style="justify-content:center"><button class="btn primary big" data-a="phStop">停！</button></div>';
    if (P.step === "turn" && active && med) {
      h += '<div class="muted small-t">挑 2 張題目卡交給幽靈（幽靈會選一題回答）</div><div class="ph-qs">' + P.hand.map(function (q) { return '<button class="ph-q' + (phSel.indexOf(q.q) >= 0 ? " sel" : "") + '" data-a="phQ" data-v="' + q.q + '">' + esc(q.t) + "</button>"; }).join("") + "</div>";
      h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn primary" data-a="phAsk"' + (phSel.length === 2 ? "" : " disabled") + ">交給幽靈</button>" + (P.teams[T].redrawn ? "" : '<button class="btn ghost small" data-a="phRedraw">整手換掉（一場一次）</button>') + "</div>";
      h += '<div class="row" style="margin-top:8px"><input id="phGuess" class="field grow" style="margin:0" maxlength="12" placeholder="直接猜物品（錯一個字就停）"><button class="btn cyan" data-a="phGuess">猜！</button></div>';
      if (P.eye) h += '<div class="muted small-t" style="text-align:center">👁 這回合有眼睛：可以要任一條沒寫完的線索多寫一個字</div>';
    }
    if (P.step === "answer" && active && P.isSpirit && P.ask) {
      h += '<div class="muted small-t">選一題回答（另一題會公開丟掉）</div><div class="ph-qs">' + P.ask.map(function (q) { return '<button class="ph-q' + (phSel[0] === q.q ? " sel" : "") + '" data-a="phPickQ" data-v="' + q.q + '">' + esc(q.t) + "</button>"; }).join("") + "</div>";
      h += '<div class="row"><input id="phAns" class="field grow" style="margin:0" maxlength="16" placeholder="答案（會一個字一個字顯示）"><button class="btn primary" data-a="phAnswer"' + (phSel.length ? "" : " disabled") + ">開始寫</button></div>";
    } else if (P.ask && active && med && P.step === "answer") h += '<div class="muted small-t" style="text-align:center">你們交出的題目：' + P.ask.map(function (q) { return "「" + esc(q.t) + "」"; }).join("、") + "</div>";
    return h;
  }

  // ═════════ 麻將 ═════════
  var MJ_NUM = ["一", "二", "三", "四", "五", "六", "七", "八", "九"], MJ_HON = ["東", "南", "西", "北", "白", "發", "中"], MJ_FL = ["春", "夏", "秋", "冬", "梅", "蘭", "竹", "菊"];
  function mjName(t) { var n = Number(t.charAt(0)), s = t.charAt(1); return s === "z" ? MJ_HON[n - 1] : s === "f" ? MJ_FL[n - 1] : n === 0 ? "赤五" + { m: "萬", p: "筒", s: "條" }[s] : MJ_NUM[n - 1] + { m: "萬", p: "筒", s: "條" }[s]; }
  var mjDora = {}; // 這一局的寶牌（牌的寫法，赤五另外算）
  function mt(t, attrs, cls) {
    var tag = attrs ? "button" : "span", a = attrs && attrs !== "disabled" ? " " + attrs : attrs === "disabled" ? " disabled" : "";
    if (t === "back") return "<" + tag + ' class="mj back ' + (cls || "") + '"' + a + "></" + tag + ">";
    var red = t.charAt(0) === "0", code = red ? "5" + t.charAt(1) : t;
    var dora = red || mjDora[code] ? " dora" : "";
    var inner = window.MK_MJ ? MK_MJ(code, red) : "<b>" + mjName(t) + "</b>";
    return "<" + tag + ' class="mj ' + (cls || "") + dora + '"' + a + ' title="' + mjName(t) + (dora ? "（寶牌）" : "") + '">' + inner + "</" + tag + ">";
  }
  function mtRow(ts, cls) { return ts.map(function (t) { return mt(t, null, cls || "xs"); }).join(""); }
  function mjMelds(ms, cls) {
    return ms.map(function (m) {
      var ts = m.type === "ankan" ? ["back", m.tiles[1], m.tiles[2], "back"] : m.tiles;
      return '<span class="mj-meld">' + ts.map(function (t) { return mt(t, null, cls || "xs"); }).join("") + "</span>";
    }).join("");
  }
  var mjSel = null, mjKey = null, mjRiichi = false;
  function mjView(P) {
    var me = S.me, TW = P.rule === "tw", h = "", seated = P.seats.indexOf(me) >= 0;
    var key = P.turn + "|" + P.step + "|" + (P.hand || []).length + "|" + P.label;
    if (key !== mjKey) { mjSel = null; mjKey = key; mjRiichi = false; }
    var mine = P.step === "turn" && P.turn === me, O = mine ? P.opts : null;
    mjDora = {};
    (P.doraNext || []).forEach(function (t) { mjDora[t] = true; });
    // 結果
    if (P.step === "result" && P.result) {
      var R = P.result;
      if (R.kind === "win") {
        h += '<div class="head">' + (R.tile ? N(R.winner) + (R.tsumo ? " 自摸！" : " 胡了！") : N(R.winner) + " 八仙過海！") + "</div>";
        if (R.tile && !R.tsumo) h += '<div class="muted small-t" style="text-align:center">' + N(R.from) + " 放槍</div>";
        h += '<div class="mj-win"><div class="mj-hand">' + mtRow(R.hand, "sm") + (R.tile ? '<span class="gap"></span>' + mt(R.tile, null, "sm win") : "") + '</div><div class="mj-hand">' + mjMelds(R.melds, "xs") + (R.flowers && R.flowers.length ? '<span class="mj-meld">' + mtRow(R.flowers) + "</span>" : "") + "</div></div>";
        var unit = TW ? " 台" : " 翻";
        h += '<div class="mj-yaku">' + (TW && !R.yaku.length ? "<div><span>屁胡（沒有台）</span><b>0 台</b></div>" : "") + R.yaku.map(function (y) { return "<div><span>" + esc(y[0]) + "</span><b>" + (R.yakuman ? "役滿" : y[1] + unit) + "</b></div>"; }).join("") +
          (R.dealerTai ? "<div><span>莊家" + (P.lian ? "（連 " + P.lian + "）" : "") + "</span><b>" + R.dealerTai + " 台</b></div>" : "") +
          '<div class="tot"><span>合計</span><b>' + (TW ? (R.tai + (R.dealerTai || 0)) + " 台" : R.yakuman ? (R.yakuman > 1 ? R.yakuman + " 倍役滿" : "役滿") : R.han + " 翻 " + R.fu + " 符") + "</b></div></div>";
      } else {
        h += '<div class="head">流局</div>';
        if (!TW) h += '<div class="muted small-t" style="text-align:center">' + (R.tenpai.length ? "聽牌：" + R.tenpai.map(N).join("、") : "大家都沒聽牌") + "</div>";
        else h += '<div class="muted small-t" style="text-align:center">牌摸完了，莊家連莊</div>';
      }
      h += '<div class="mj-pay">' + P.seats.map(function (id) { var v = R.pay[id] || 0; return '<div class="' + (v > 0 ? "up" : v < 0 ? "down" : "") + '"><span>' + N(id) + (id === me ? "（你）" : "") + "</span><b>" + (v > 0 ? "+" : "") + v + "</b><small>" + P.score[id] + "</small></div>"; }).join("") + "</div>";
      if (P.reveal) h += '<details class="mj-reveal"><summary>看大家的牌</summary>' + P.seats.map(function (id) { return '<div class="mj-hand"><small>' + N(id) + "</small>" + mtRow(P.reveal[id] || []) + mjMelds(P.melds[id] || []) + "</div>"; }).join("") + "</details>";
      h += timerBar();
      if (seated) { var ready = (P.ready || []).indexOf(me) >= 0; h += '<div class="row" style="justify-content:center"><button class="btn primary" data-a="mjNext"' + (ready ? " disabled" : "") + ">" + (ready ? "等其他人…" : "下一局 ▶") + "</button></div>"; }
      return h;
    }
    // 牌桌資訊
    var info = esc(P.label) + "・莊家 " + N(P.dealer) + "・剩 " + P.wall + " 張";
    h += '<div class="mj-info"><span>' + info + (P.sticks ? "・立直棒 " + P.sticks : "") + "</span></div>";
    if (!TW) h += '<div class="mj-dora"><div class="md-col"><small>寶牌指示牌</small><div class="md-tiles">' + P.dora.map(function (t) { return mt(t, null, "sm ind"); }).join("") + '</div></div><span class="md-arrow">➜</span><div class="md-col"><small>這局的寶牌</small><div class="md-tiles">' + (P.doraNext || []).map(function (t) { return mt(t, null, "sm"); }).join("") + '</div></div><div class="md-note">赤五也是寶牌<br>手上的寶牌有金色記號</div></div>';
    // 提示
    var C = P.claim, head;
    if (C && C.mine && !C.chosen) head = N(C.from) + (C.kakan ? " 加槓 " : " 打出 ") + mjName(C.tile) + "，你要嗎？";
    else if (C) head = (C.mine ? "等其他人決定…" : N(C.from) + " 打出 " + mjName(C.tile) + "…");
    else if (mine) head = O.locked ? "已立直：只能打摸到的牌" : mjRiichi ? "立直：選一張打出去（發亮的牌才會聽牌）" : O.tsumo ? "可以自摸了！" : "輪到你：點一張牌，再點一次打出";
    else head = P.turn ? "輪到 " + N(P.turn) : "";
    h += '<div class="head">' + head + "</div>";
    if (C && C.mine && !C.chosen) {
      h += '<div class="mj-claim">' + mt(C.tile, null, "") + '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">' +
        (C.mine.ron ? '<button class="btn primary big" data-a="mjClaim" data-v="ron">胡！</button>' : "") +
        (C.mine.kan ? '<button class="btn" data-a="mjClaim" data-v="kan">槓</button>' : "") +
        (C.mine.pon ? '<button class="btn" data-a="mjClaim" data-v="pon">碰</button>' : "") +
        C.mine.chi.map(function (p) { return '<button class="btn" data-a="mjClaim" data-v="chi:' + p.join(",") + '">吃 ' + mtRow(p.concat([C.tile]).sort(function (a, b) { return Number(a.charAt(0)) - Number(b.charAt(0)); })) + "</button>"; }).join("") +
        '<button class="btn ghost" data-a="mjClaim" data-v="pass">過</button></div></div>';
    }
    h += P.last ? '<div class="desc">' + esc(P.last.text) + "</div>" : "";
    h += timerBar();
    // 其他人（從自己的下家開始）
    var start = seated ? P.seats.indexOf(me) : 0, order = [];
    for (var k = 0; k < P.seats.length; k++) order.push(P.seats[(start + k) % P.seats.length]);
    var seatBox = function (id, isMe) {
      var disc = P.discards[id] || [], lastI = P.lastDisc === id ? disc.length - 1 : -1;
      return '<div class="mj-seat' + (P.turn === id ? " turn" : "") + (isMe ? " me" : "") + '"><div class="mj-who"><span class="wind' + (P.dealer === id ? " dealer" : "") + '">' + P.winds[id] + "</span><b>" + N(id) + (isMe ? "（你）" : "") + "</b>" +
        (P.riichi.indexOf(id) >= 0 ? '<span class="rc">立直</span>' : "") + "<small>" + P.score[id] + (TW ? " 分" : " 點") + (isMe ? "" : "・" + P.counts[id] + " 張") + "</small></div>" +
        ((P.melds[id] || []).length || (P.flowers[id] || []).length ? '<div class="mj-hand">' + mjMelds(P.melds[id] || []) + ((P.flowers[id] || []).length ? '<span class="mj-meld fl">' + mtRow(P.flowers[id]) + "</span>" : "") + "</div>" : "") +
        '<div class="mj-river">' + disc.map(function (d, i) { return mt(d.t, null, "xs" + (d.riichi ? " rot" : "") + (d.taken ? " taken" : "") + (i === lastI ? " last" : "")); }).join("") + "</div></div>";
    };
    h += '<div class="mj-seats">' + order.slice(seated ? 1 : 0).map(function (id) { return seatBox(id, false); }).join("") + "</div>";
    if (!seated) return h;
    // 自己
    h += seatBox(me, true);
    var allowed = mine ? (mjRiichi ? O.riichi || [] : O.locked ? [P.drawn] : null) : null;
    var tileBtn = function (t, extra) {
      if (!mine || (allowed && allowed.indexOf(t) < 0)) return mt(t, null, extra + (mine ? " dim" : ""));
      return mt(t, 'data-a="mjTap" data-v="' + t + '"', extra + (mjSel === t ? " sel" : "") + (mjRiichi ? " legal" : ""));
    };
    h += '<div class="mj-hand mine">' + P.hand.map(function (t) { return tileBtn(t, ""); }).join("") + (P.drawn ? '<span class="gap"></span>' + tileBtn(P.drawn, "drawn") : "") + "</div>";
    if (P.myWaits && P.myWaits.length) h += '<div class="muted small-t" style="text-align:center">聽牌：' + P.myWaits.map(mjName).join("、") + "</div>";
    if (mine) {
      var btns = "";
      if (O.tsumo) btns += '<button class="btn primary big" data-a="mjTsumo">自摸！</button>';
      if (mjSel) btns += '<button class="btn' + (O.tsumo ? "" : " primary") + '" data-a="mjGo">' + (mjRiichi ? "立直打出 " : "打出 ") + mjName(mjSel) + "</button>";
      (O.ankan || []).forEach(function (t) { btns += '<button class="btn" data-a="mjKan" data-v="ankan:' + t + '">暗槓 ' + mjName(t) + "</button>"; });
      (O.kakan || []).forEach(function (t) { btns += '<button class="btn" data-a="mjKan" data-v="kakan:' + t + '">加槓 ' + mjName(t) + "</button>"; });
      if (O.riichi && !O.locked) btns += '<button class="btn' + (mjRiichi ? " on" : "") + '" data-a="mjRiichi">' + (mjRiichi ? "取消立直" : "立直") + "</button>";
      if (btns) h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">' + btns + "</div>";
    }
    return h;
  }

  // ═════════ 撲克牌遊戲 ═════════
  var PC_SUIT = { S: "♠", H: "♥", D: "♦", C: "♣" }, PC_RANK = { 1: "A", 11: "J", 12: "Q", 13: "K" };
  function pc(c, attrs, cls) {
    var tag = attrs ? "button" : "span";
    if (c === "back") return "<" + tag + ' class="pc back ' + (cls || "") + '"' + (attrs ? " " + attrs : "") + "></" + tag + ">";
    var s = c.charAt(0), r = Number(c.slice(1)), red = s === "H" || s === "D";
    return "<" + tag + ' class="pc ' + (red ? "red " : "") + (r > 10 ? "face " : "") + (cls || "") + '"' + (attrs ? " " + attrs : "") + "><b>" + (PC_RANK[r] || r) + "</b><i>" + PC_SUIT[s] + "</i><em>" + (r > 10 ? PC_RANK[r] : PC_SUIT[s]) + "</em></" + tag + ">";
  }
  function pcRow(cards, cls) { return '<div class="pc-row ' + (cls || "") + '">' + cards.map(function (c) { return pc(c, null, "sm"); }).join("") + "</div>"; }
  function cgSeats(P, extra) {
    return '<div class="cg-seats">' + P.seats.map(function (id) {
      return '<div class="cg-seat' + (P.turn === id ? " turn" : "") + (id === S.me ? " me" : "") + '"><b>' + N(id) + (id === S.me ? "（你）" : "") + "</b>" + (extra ? extra(id) : "") + "</div>";
    }).join("") + "</div>";
  }
  function cgHead(P, mine, txt) { return '<div class="head">' + (txt || (mine ? "輪到你" : P.turn ? "輪到 " + N(P.turn) : "")) + "</div>"; }
  function cgLast(P) { return P.last ? '<div class="desc">' + esc(P.last.text) + "</div>" : ""; }

  // ── 大老二 ──
  var b2Sel = [], b2Key = null;
  function big2View(P) {
    var me = S.me, mine = P.step === "play" && P.turn === me, h = "";
    var key = P.turn + "|" + P.hand.length + "|" + P.round;
    if (key !== b2Key) { b2Sel = []; b2Key = key; }
    if (P.step === "roundEnd" && P.roundEnd) {
      var R = P.roundEnd;
      h += cgHead(P, false, N(R.win) + " 出完了！+" + R.gain);
      h += '<div class="feed">' + R.detail.map(function (x) { return "<div>" + N(x.id) + " 剩 " + x.left + " 張，付 " + x.pay + "</div>"; }).join("") + "</div>" + timerBar();
      return h;
    }
    h += cgHead(P, mine, mine && P.first ? "輪到你：第一手要包含梅花 3" : mine && !P.table ? "輪到你：重新出牌，什麼牌型都可以" : null);
    h += cgSeats(P, function (id) { return '<small>剩 ' + P.counts[id] + " 張・" + P.score[id] + " 分</small>"; });
    h += '<div class="cg-table">' + (P.table ? '<div class="muted small-t">' + N(P.table.by) + " 出的" + esc(P.table.kind) + "</div>" + pcRow(P.table.cards, "big") : '<div class="muted">桌上沒有牌</div>') + "</div>";
    h += cgLast(P) + timerBar();
    h += '<div class="muted small-t">你的手牌（點牌選取，可以多選）</div><div class="pc-hand">' + P.hand.map(function (c) { return pc(c, 'data-a="b2Sel" data-v="' + c + '"', b2Sel.indexOf(c) >= 0 ? "sel" : ""); }).join("") + "</div>";
    if (mine) h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn primary" data-a="b2Play"' + (b2Sel.length ? "" : " disabled") + ">出牌（" + b2Sel.length + " 張）</button>" + (P.table ? '<button class="btn" data-a="b2Pass">過</button>' : "") + '<button class="btn ghost small" data-a="b2Clear">清除</button></div><div class="muted small-t" style="text-align:center">牌型：單張、一對、順子、葫蘆、鐵支、同花順（鐵支和同花順可以壓單張、一對）</div>';
    return h;
  }

  // ── 牌七 ──
  function sevensView(P) {
    var me = S.me, mine = P.step === "play" && P.turn === me, h = "";
    if (P.step === "roundEnd" && P.roundEnd) {
      h += cgHead(P, false, "這局結束");
      h += '<div class="feed">' + P.seats.map(function (id) { return "<div>" + N(id) + " 蓋了 " + P.roundEnd.pen[id] + " 點" + (P.roundEnd.covered[id].length ? "：" + P.roundEnd.covered[id].map(function (c) { return PC_SUIT[c.charAt(0)] + (PC_RANK[Number(c.slice(1))] || c.slice(1)); }).join(" ") : "") + "</div>"; }).join("") + "</div>" + timerBar();
      return h;
    }
    h += cgHead(P, mine, mine ? (P.legal.length ? "輪到你：選一張能接的牌" : "輪到你：沒有能接的牌，選一張蓋起來") : null);
    h += cgSeats(P, function (id) { return '<small>剩 ' + P.counts[id] + " 張・蓋 " + P.coveredCount[id] + " 張・累計 " + P.score[id] + " 點</small>"; });
    h += '<div class="sv-rows">' + ["S", "H", "D", "C"].map(function (s) {
      var row = P.rows[s], cells = "";
      for (var r = 1; r <= 13; r++) { var on = row && r >= row[0] && r <= row[1]; cells += '<span class="' + (on ? "on" : "") + (r === 7 ? " seven" : "") + '">' + (PC_RANK[r] || r) + "</span>"; }
      return '<div class="sv-row ' + (s === "H" || s === "D" ? "red" : "") + '"><b>' + PC_SUIT[s] + "</b>" + cells + "</div>";
    }).join("") + "</div>";
    h += cgLast(P) + timerBar();
    h += '<div class="muted small-t">你的手牌' + (P.myCovered.length ? "（已蓋 " + P.myCovered.length + " 張）" : "") + '</div><div class="pc-hand">' + P.hand.map(function (c) {
      var can = mine && (P.legal.length ? P.legal.indexOf(c) >= 0 : true);
      return pc(c, can ? 'data-a="' + (P.legal.length ? "svPlay" : "svCover") + '" data-v="' + c + '"' : "disabled", P.legal.indexOf(c) >= 0 ? "legal" : "");
    }).join("") + "</div>";
    return h;
  }

  // ── 撿紅點 ──
  var fsSel = null, fsKey = null;
  function fishingView(P) {
    var me = S.me, mine = P.turn === me, h = "";
    var key = P.turn + "|" + P.hand.length + "|" + P.step;
    if (key !== fsKey) { fsSel = null; fsKey = key; }
    if (P.step === "roundEnd" && P.roundEnd) {
      h += cgHead(P, false, "這局結束（標準分 " + Math.round(P.roundEnd.standard * 10) / 10 + "）");
      h += '<div class="feed">' + P.seats.map(function (id) { var d = Math.round(P.roundEnd.pts[id] - P.roundEnd.standard); return "<div>" + N(id) + " 吃到 " + P.roundEnd.pts[id] + " 分，" + (d >= 0 ? "+" : "") + d + "</div>"; }).join("") + "</div>" + timerBar();
      return h;
    }
    var flipping = P.step === "flip" && P.flip;
    h += cgHead(P, mine, mine ? (flipping ? "翻到 " + PC_SUIT[P.flip.card.charAt(0)] + (PC_RANK[Number(P.flip.card.slice(1))] || P.flip.card.slice(1)) + "，選要吃哪一張" : fsSel ? "選海底要吃的那張" : "輪到你：出一張牌") : null);
    h += cgSeats(P, function (id) { return '<small>' + P.pts[id] + " 分・累計 " + (P.score[id] >= 0 ? "+" : "") + P.score[id] + "</small>"; });
    var targets = flipping && mine ? P.flip.options : fsSel ? P.matches[fsSel] : [];
    h += '<div class="cg-table"><div class="muted small-t">海底（牌堆剩 ' + P.pile + ' 張）</div><div class="pc-hand">' + P.table.map(function (c) {
      return pc(c, targets.indexOf(c) >= 0 ? 'data-a="' + (flipping ? "fsFlip" : "fsTake") + '" data-v="' + c + '"' : null, targets.indexOf(c) >= 0 ? "legal" : "");
    }).join("") + "</div>" + (flipping ? '<div class="muted small-t">翻出來的牌</div>' + pcRow([P.flip.card], "big") : "") + "</div>";
    h += cgLast(P) + timerBar();
    h += '<div class="muted small-t">你的手牌（A～9 湊十點、10～K 要同點數）</div><div class="pc-hand">' + P.hand.map(function (c) {
      var m = P.matches[c] || [];
      return pc(c, mine && P.step === "play" ? 'data-a="fsPlay" data-v="' + c + '"' : "disabled", (fsSel === c ? "sel " : "") + (m.length ? "legal" : ""));
    }).join("") + "</div>";
    if (P.myWon.length) h += '<div class="muted small-t">你吃到的分數牌</div>' + pcRow(P.myWon);
    return h;
  }

  // ── 十三支 ──
  var cpLanes = { head: [], mid: [], tail: [] }, cpSel = [], cpKey = null;
  var CP_LANE = { head: ["頭道", 3], mid: ["中道", 5], tail: ["尾道", 5] };
  function chineseView(P) {
    var me = S.me, h = "";
    if (cpKey !== P.round) { cpLanes = { head: [], mid: [], tail: [] }; cpSel = []; cpKey = P.round; }
    if (P.step === "reveal" && P.result) {
      var R = P.result;
      h += cgHead(P, false, "亮牌！" + (R.homerun ? N(R.homerun) + " 全壘打！" : ""));
      h += P.seats.map(function (id) {
        var I = R.info[id];
        return '<div class="cp-show' + (id === me ? " me" : "") + '"><div class="cp-who"><b>' + N(id) + '</b><span class="' + (R.delta[id] >= 0 ? "up" : "down") + '">' + (R.delta[id] >= 0 ? "+" : "") + R.delta[id] + "</span>" + (I.special ? '<i class="tag host">' + P.specials[I.special].n + "</i>" : "") + "</div>" +
          ["head", "mid", "tail"].map(function (k, i) { return '<div class="cp-lane"><small>' + CP_LANE[k][0] + "・" + (k === "head" && I.cats[0] === 3 ? "三條" : P.cats[I.cats[i]]) + "</small>" + pcRow(I.arr[k]) + "</div>"; }).join("") + "</div>";
      }).join("");
      var guns = Object.keys(R.pair).map(function (k) { return R.pair[k]; }).filter(function (p) { return p.gun; });
      if (guns.length) h += '<div class="muted small-t">🔫 打槍：' + guns.map(function (p) { return N(p.gun) + " → " + N(p.gun === p.a ? p.b : p.a); }).join("、") + "</div>";
      return h + timerBar();
    }
    if (P.mine) {
      h += cgHead(P, false, "已經排好了，等其他人…");
      h += ["head", "mid", "tail"].map(function (k) { return '<div class="cp-lane"><small>' + CP_LANE[k][0] + "</small>" + pcRow(P.mine[k]) + "</div>"; }).join("");
      h += '<p style="text-align:center"><button class="btn ghost small" data-a="cpUndo">重新排</button></p>';
      h += cgSeats(P, function (id) { return "<small>" + (P.ready[id] ? "✅ 排好了" : "排牌中…") + "</small>"; }) + timerBar();
      return h;
    }
    var used = cpLanes.head.concat(cpLanes.mid, cpLanes.tail), free = P.hand.filter(function (c) { return used.indexOf(c) < 0; });
    h += cgHead(P, false, "排牌：頭道 3 張、中道 5 張、尾道 5 張（尾 ≥ 中 ≥ 頭）");
    h += timerBar();
    h += ["tail", "mid", "head"].map(function (k) {
      var L = cpLanes[k];
      return '<div class="cp-lane edit"><div class="cp-lh"><small>' + CP_LANE[k][0] + "（" + L.length + " / " + CP_LANE[k][1] + '）</small><button class="btn small" data-a="cpPut" data-v="' + k + '"' + (cpSel.length && L.length + cpSel.length <= CP_LANE[k][1] ? "" : " disabled") + ">放這裡</button></div><div class=\"pc-hand\">" + L.map(function (c) { return pc(c, 'data-a="cpBack" data-v="' + c + '"'); }).join("") + "</div></div>";
    }).join("");
    h += '<div class="muted small-t">還沒排的牌（點選後按「放這裡」，點道裡的牌可以拿回來）</div><div class="pc-hand">' + free.map(function (c) { return pc(c, 'data-a="cpSel" data-v="' + c + '"', cpSel.indexOf(c) >= 0 ? "sel" : ""); }).join("") + "</div>";
    if (P.special) h += '<div class="heard">✨ 你的牌是特殊牌型「' + P.specials[P.special].n + "」，直接贏 " + P.specials[P.special].pts + " 墩</div>";
    h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn cyan" data-a="cpAuto">自動排牌</button>' + (P.suggest ? '<button class="btn" data-a="cpUse">用建議的排法</button>' : "") + '<button class="btn ghost small" data-a="cpReset">全部拿回</button></div>';
    h += '<button class="btn primary full" data-a="cpSubmit"' + (cpLanes.head.length === 3 && cpLanes.mid.length === 5 && cpLanes.tail.length === 5 ? "" : " disabled") + ">送出</button>";
    return h;
  }

  // ── 德州撲克 ──
  function holdemView(P) {
    var me = S.me, mine = P.step === "bet" && P.turn === me, h = "";
    h += cgHead(P, mine, P.step === "show" ? "這一手結束" : mine ? "輪到你（" + P.stage + "）" : null);
    h += '<div class="hd-table"><div class="hd-pot">底池 <b>' + P.pot + "</b></div>" + (P.board.length ? pcRow(P.board, "big") : '<div class="muted">' + P.stage + "</div>") + "</div>";
    h += cgSeats(P, function (id) {
      var tags = (P.dealer === id ? "🔘" : "") + (P.sb === id ? "小盲 " : "") + (P.bb === id ? "大盲 " : "");
      var shown = P.show && P.show.hands[id];
      return "<small>" + tags + "籌碼 " + P.score[id] + (P.bet[id] ? "・下注 " + P.bet[id] : "") + (P.folded[id] ? "・棄牌" : "") + (P.allin[id] ? "・全下" : "") + (P.inHand.indexOf(id) < 0 ? "・出局" : "") + "</small>" +
        (shown ? pcRow(shown.cards) + "<small>" + shown.cat + (P.show.won[id] ? "，贏 " + P.show.won[id] : "") + "</small>" : P.show && P.show.won[id] ? "<small>贏 " + P.show.won[id] + "</small>" : "");
    });
    h += cgLast(P) + timerBar();
    if (P.hand.length) h += '<div class="muted small-t">你的底牌' + (P.myBest ? "（目前最好：" + P.myBest + "）" : "") + "</div>" + pcRow(P.hand, "big");
    if (mine) {
      var minTo = P.curBet + P.minRaise, max = P.myBet + P.chips, opts = [];
      [minTo, P.curBet + P.minRaise * 2, P.curBet + P.pot].forEach(function (t) { if (t > P.curBet && t < max && opts.indexOf(t) < 0) opts.push(t); });
      h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn bad" data-a="hdAct" data-v="fold">棄牌</button>' +
        (P.need > 0 ? '<button class="btn primary" data-a="hdAct" data-v="call">跟注 ' + Math.min(P.need, P.chips) + "</button>" : '<button class="btn primary" data-a="hdAct" data-v="check">過牌</button>') + "</div>";
      if (P.chips > P.need) h += '<div class="muted small-t" style="text-align:center">加注到</div><div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">' + opts.map(function (t) { return '<button class="btn small cyan" data-a="hdRaise" data-v="' + t + '">' + t + "</button>"; }).join("") + '<button class="btn small" data-a="hdAct" data-v="allin">全下 ' + max + "</button></div>";
    }
    return h;
  }

  // ── 21 點、10 點半 ──
  function bankView(P) {
    var me = S.me, h = "", amBank = P.banker === me, myTurn = P.step === "play" && P.turn === me, bj = P.kind === "blackjack";
    var head = P.step === "bet" ? (P.players.indexOf(me) >= 0 ? (P.bets[me] ? "已下注 " + P.bets[me] + "，等其他人" : "請下注" + (bj ? "" : "（先看你的暗牌）")) : "閒家下注中…") :
      P.step === "play" ? (myTurn ? "輪到你：要牌還是停牌？" : "輪到 " + N(P.turn)) : P.step === "bank" ? (amBank ? "你是莊家，輪到你要牌" : "莊家 " + esc(P.bankName) + " 要牌中…") : "結算";
    h += '<div class="head">' + head + "</div>";
    h += '<div class="bk-bank"><div><b>🎩 莊家：' + esc(P.bankName) + "</b>" + (P.bankValue ? "<small>" + esc(P.bankValue.label) + "</small>" : "") + "</div>" + pcRow(P.bankHand, "big") + "</div>";
    h += '<div class="bk-players">' + P.players.map(function (id) {
      var r = P.result && P.result.res[id];
      return '<div class="bk-p' + (P.turn === id ? " turn" : "") + (id === me ? " me" : "") + '"><div><b>' + N(id) + (id === me ? "（你）" : "") + "</b><small>籌碼 " + P.score[id] + (P.bets[id] ? "・注 " + P.bets[id] : "") + "</small></div>" + pcRow(P.hands[id] || []) +
        (r ? '<small class="' + (r.delta >= 0 ? "up" : "down") + '">' + esc(r.me) + "：" + esc(r.label) + "（" + (r.delta >= 0 ? "+" : "") + r.delta + "）</small>" : id === me && P.my ? "<small>" + esc(P.my.label) + "</small>" : "") + "</div>";
    }).join("") + "</div>";
    if (P.mode === "rotate") h += '<div class="muted small-t">莊家累計籌碼：' + P.score[P.banker] + (P.result ? "（這局 " + (P.result.bankDelta >= 0 ? "+" : "") + P.result.bankDelta + "）" : "") + "</div>";
    h += cgLast(P) + timerBar();
    if (P.step === "bet" && P.players.indexOf(me) >= 0 && !P.bets[me]) h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">' + P.betOptions.map(function (n) { return '<button class="btn cyan" data-a="bkBet" data-v="' + n + '"' + (n > P.chips ? " disabled" : "") + ">" + n + "</button>"; }).join("") + "</div>";
    if (myTurn || (P.step === "bank" && amBank)) h += '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn primary" data-a="bkAct" data-v="hit">要牌</button><button class="btn" data-a="bkAct" data-v="stand">停牌</button>' + (P.canDouble ? '<button class="btn cyan" data-a="bkAct" data-v="double">加倍</button>' : "") + "</div>";
    h += '<div class="muted small-t" style="text-align:center">' + (bj ? "A 算 1 或 11、J/Q/K 算 10；兩張 21 點是黑傑克（贏 1.5 倍）；平手退回賭注" : "J/Q/K 算半點；十點半贏 2 倍、五小 3 倍、人五小 5 倍；平手算莊家贏") + "</div>";
    return h;
  }

  // ═════════ 派對玩法的畫面 ═════════
  var tlOpt = null, kwRec = null;
  var localLoad = "";
  function playLocal(url, from, to, forKey) {
    var myKey = "local:" + (forKey || url + "|" + from);
    // 還在載入時又按一次：不要從頭重新載入，說一聲就好
    if (localLoad && localLoad === myKey && clipKey === myKey) return toast("原曲載入中，請等一下…");
    stopClip();
    clipKey = localLoad = myKey;
    var slow = setTimeout(function () { if (localLoad === myKey && clipKey === myKey) toast("原曲載入中…"); }, 500);
    var late = setTimeout(function () { if (localLoad === myKey) { localLoad = ""; if (clipKey === myKey) toast("網路有點慢，原曲還沒載好，可以再按一次"); } }, 12000);
    clipTimers.push(slow, late);
    function done() { if (localLoad === myKey) localLoad = ""; clearTimeout(slow); clearTimeout(late); }
    mkResolveAudio(url).then(function (u) {
      if (clipKey !== myKey) return done();
      audio.src = u;
      try { audio.load(); } catch (e) {}
      if (audio.readyState >= 1) go(); else audio.addEventListener("loadedmetadata", go, { once: true });
    }, function () { done(); toast("這首的原曲片段暫時放不出來"); });
    function go() {
      if (clipKey !== myKey) return;
      done();
      try { audio.currentTime = from; } catch (e) {}
      var p = audio.play();
      if (p && p.then) p.then(function () { if (clipKey === myKey) toast("正在播放原曲"); }, function (e) { if (clipKey === myKey && (!e || e.name !== "AbortError")) toast("瀏覽器擋住了播放，請再按一次"); });
      clipTimers.push(setTimeout(function () { try { audio.pause(); } catch (e) {} }, (to - from) * 1000));
    }
  }
  function coverImg(src) { return src ? '<img class="cover" src="' + esc(src) + '" alt="" onerror="this.remove()">' : ""; }
  function partyView() {
    var P = S.party;
    if (!P) return '<div class="head">準備中…</div>';
    var fn = { timeline: timelineView, undercover: undercoverView, justone: justoneView, hum: humView, keyword: keywordView, draw: drawView, telephone: telephoneView, dice: diceView, cards: cardsView, kwchain: kwchainView, halli: halliView, uno: unoView, emoji: emojiView, quiz: quizView, fill: fillView, bingo: bingoView, liarbar: liarbarView, nimmt: nimmtView, roach: roachView, letter: letterView, muffin: muffinView, masq: masqView, brew: brewView, big2: big2View, sevens: sevensView, fishing: fishingView, chinese: chineseView, holdem: holdemView, blackjack: bankView, tenhalf: bankView, mahjong: mjView, abraca: abracaView, clues13: clues13View, cheaty: cheatyView, quacks: quacksView, phantom: phantomView }[P.kind];
    var html = fn ? fn(P) : window.MK_VIEWS && MK_VIEWS[P.kind] ? MK_VIEWS[P.kind].view(P) : "";
    var pc = partyAnsClip() || (P.kind === "cards" && P.step === "reveal" ? P.clip : null);
    return html + (pc ? ansReplayBtn(pc) : "");
  }

  // ── 年代排排站 ──
  function lineChips(line, slotAction, disabledSlots, picked) {
    var h = '<div class="tl">';
    for (var i = 0; i <= line.length; i++) {
      if (slotAction) {
        var dis = disabledSlots && disabledSlots[i];
        h += '<button class="tl-slot' + (picked === i ? " on" : "") + '" ' + (dis ? "disabled" : 'data-a="' + slotAction + '" data-v="' + i + '"') + ">" + (dis ? dis : "放這裡") + "</button>";
      }
      if (i < line.length) h += '<div class="tl-card"><b>' + line[i].year + "</b><span>" + esc(line[i].title) + "</span><small>" + esc(line[i].artist) + "</small></div>";
    }
    return h + "</div>";
  }
  function timelineView(P) {
    var me = S.me, mine = P.active === me, h = "", line = P.lines[P.active] || [];
    var rv = P.reveal;
    h += '<div class="head">' + (mine ? "輪到你排歌" : N(P.active) + " 的回合") + '</div><div class="desc">先排滿 ' + P.goal + " 首的人獲勝。你的代幣：" + (P.tokens[me] || 0) + " 個</div>";
    if (rv) {
      h += coverImg(rv.art) + '<div class="reveal-title">〈' + esc(rv.title) + '〉</div><div class="desc">' + esc(rv.artist) + "・<b>" + rv.year + " 年</b></div>";
      h += '<div class="gain">' + (rv.winner ? N(rv.winner) + (rv.by === "steal" ? " 搶對了，這首歸他！" : " 排對了！") : "沒有人排對，這首丟掉") + "</div>";
      if (rv.titleOk) h += '<div class="desc">' + N(P.active) + " 還猜中了歌名，代幣 +1</div>";
      return h + lineChips(line) + timerBar();
    }
    if (P.step === "place") {
      h += '<div class="desc">🔊 聽這首歌，判斷它比時間軸上的歌早還是晚。</div>' + timerBar();
      h += '<p><button class="btn small ghost" data-a="replay">再聽一次</button></p>';
      if (mine) {
        h += '<div class="muted small-t">加碼：猜中歌名可以多拿一個代幣（可不選）</div><div class="opts">' + P.options.map(function (o) {
          return '<button class="opt' + (tlOpt === o.id ? " picked" : "") + '" data-a="tlOpt" data-id="' + esc(o.id) + '"><span><div class="ti">' + esc(o.title) + '</div><div class="ar">' + esc(o.artist) + "</div></span></button>";
        }).join("") + "</div>";
        h += '<div class="muted small-t">點選要把這首歌放在哪裡：</div>' + lineChips(line, "tlPlace");
      } else h += '<div class="desc">' + N(P.active) + " 正在排…</div>" + lineChips(line);
      return h;
    }
    if (P.step === "steal") {
      h += '<div class="desc">' + N(P.active) + " 排好了（亮起的位置）。覺得他排錯了？花一個代幣選你認為對的位置。</div>" + timerBar();
      var dis = {};
      dis[P.place] = N(P.active);
      for (var k in P.steals) dis[P.steals[k]] = N(k);
      var decided = P.steals[me] != null || P.passed.indexOf(me) >= 0;
      if (!mine && !decided && (P.tokens[me] || 0) > 0) {
        h += lineChips(line, "tlSteal", dis) + '<p><button class="btn ghost" data-a="tlPass">不搶</button></p>';
      } else {
        h += lineChips(line, "noop", dis, P.place) + '<div class="desc">' + (mine ? "等其他人決定要不要搶…" : decided ? "已決定，等其他人…" : "你沒有代幣了") + "</div>";
      }
      return h;
    }
    return h;
  }
  function timelineBoard(P) {
    var h = '<details class="card" open><summary>大家的時間軸</summary>';
    S.players.forEach(function (p) {
      var line = P.lines[p.id] || [];
      h += '<div class="tl-row"><b>' + esc(p.name) + "</b>（" + line.length + " / " + P.goal + " 首・代幣 " + (P.tokens[p.id] || 0) + "）<div class=\"tl-mini\">" + line.map(function (x) { return "<span>" + x.year + " " + esc(x.title) + "</span>"; }).join("") + "</div></div>";
    });
    return h + "</details>";
  }

  // ── 誰是臥底 ──
  function undercoverView(P) {
    var me = S.me, alive = P.alive.indexOf(me) >= 0, h = "";
    h += '<div class="head">第 ' + P.game + " 局・第 " + P.round + ' 輪</div>';
    h += '<div class="word-card"><small>你的詞</small><b>' + esc(P.myWord) + "</b><small>大家拿到的詞一樣，只有臥底不一樣；你不知道自己是不是臥底</small></div>";
    if (P.result) {
      var r = P.result;
      h += '<div class="gain">' + (r.result === "civ" ? "好人獲勝！" : r.result === "spyguess" ? "臥底猜中翻盤！" : "臥底獲勝！") + "</div>";
      h += '<div class="desc">臥底是 <b>' + N(r.spy) + "</b>。大家的詞是「" + esc(r.civ) + "」，臥底的詞是「" + esc(r.spyWord) + "」" + (r.guess ? "。臥底猜「" + esc(r.guess) + "」" : "") + "</div>";
      return h + timerBar() + ucHistory(P);
    }
    if (!alive) h += '<div class="desc">你已經出局了，可以繼續看大家怎麼說。</div>';
    if (P.step === "describe") {
      h += timerBar();
      if (alive && !P.myDesc) h += '<div class="desc">用一句話描述你的詞，不能直接說出來。</div><div class="row"><input id="ucText" class="field grow" style="margin:0" maxlength="30" placeholder="例如：早餐常常喝"><button class="btn primary" data-a="ucDesc">送出</button></div>';
      else if (alive) h += '<div class="desc">你說：「' + esc(P.myDesc) + "」</div>";
      h += '<div class="desc">已送出 ' + P.submitted.length + " / " + P.alive.length + " 人</div>";
    } else if (P.step === "vote") {
      h += timerBar() + '<div class="desc">' + (alive && !P.myVote ? "誰最可疑？投他出局：" : alive ? "你投了 " + N(P.myVote) + "，等其他人…" : "大家正在投票…") + "</div>";
      h += '<div class="opts">' + P.alive.map(function (id) {
        var can = alive && !P.myVote && id !== me;
        return '<button class="opt' + (P.myVote === id ? " picked" : "") + '" ' + (can ? 'data-a="ucVote" data-id="' + id + '"' : "disabled") + '><span><div class="ti">' + N(id) + '</div><div class="ar">' + esc((P.curDesc || {})[id] || "") + "</div></span></button>";
      }).join("") + "</div>";
    } else if (P.step === "spyguess") {
      h += timerBar();
      if (P.iAmSpyOut) h += '<div class="desc">你就是臥底！最後一次機會：猜猜大家拿到的詞是什麼？</div><div class="row"><input id="ucGuess" class="field grow" style="margin:0" maxlength="20" placeholder="大家的詞"><button class="btn primary" data-a="ucGuess">猜</button></div>';
      else h += '<div class="desc">臥底被抓到了！他正在猜大家的詞，猜中就翻盤…</div>';
    }
    return h + ucHistory(P);
  }
  function ucHistory(P) {
    var rows = P.history.filter(function (x) { return x.desc; });
    if (!rows.length) return "";
    return '<details class="card" open><summary>大家說過的話</summary>' + rows.slice().reverse().map(function (x) {
      return '<div class="uc-round"><b>第 ' + x.round + " 輪</b>" + Object.keys(x.desc).map(function (id) { return "<div>" + N(id) + "：" + esc(x.desc[id]) + "</div>"; }).join("") + (x.out ? '<div class="muted">→ ' + N(x.out) + " 出局</div>" : x.out === null && x.desc ? "" : "") + "</div>";
    }).join("") + "</details>";
  }

  // ── 一字提示 ──
  var JO_RATING = [[13, "完美！"], [12, "太強了，大家默契滿分"], [11, "很厲害"], [9, "表現不錯"], [7, "還算可以"], [4, "再接再厲"], [0, "下次一定更好"]];
  function justoneView(P) {
    var me = S.me, guesser = P.guesser === me, h = "";
    h += '<div class="head">' + (guesser ? "這張換你猜" : "幫 " + N(P.guesser) + " 猜出這個詞") + '</div><div class="desc">大家同一隊：目前答對 ' + P.score + " 張，第 " + Math.min(P.total, P.done + 1) + " / " + P.total + " 張</div>";
    if (P.outcome) {
      h += '<div class="word-card"><small>答案</small><b>' + esc(P.word) + "</b></div>";
      h += '<div class="gain">' + (P.outcome === "right" ? (P.fixed ? "改判算對！" : "猜對了！") : P.outcome === "skip" ? "跳過這張" : "猜錯了（猜「" + esc(P.guess) + "」），多丟一張卡") + "</div>";
      if (P.outcome === "wrong" && !guesser && !P.fixed) h += '<p><button class="btn small" data-a="joFix">其實意思一樣，算對</button></p>';
      return h + joClues(P, false) + timerBar();
    }
    if (guesser) {
      if (P.step === "clue") h += '<div class="desc">大家正在想提示（' + P.submitted.length + " 人寫好了）…</div>" + timerBar();
      else if (P.step === "check") h += '<div class="desc">大家正在檢查提示，重複的會被拿掉…</div>' + timerBar();
      else {
        h += '<div class="desc">看提示猜出這個詞' + (P.hiddenCount ? "（有 " + P.hiddenCount + " 個提示被抵消了）" : "") + "：</div>" + joClues(P, false) + timerBar();
        h += '<div class="row"><input id="joGuess" class="field grow" style="margin:0" maxlength="20" placeholder="你的答案"><button class="btn primary" data-a="joGuess">猜</button><button class="btn ghost" data-a="joSkip">跳過</button></div>';
        h += '<div class="muted small-t">猜錯會多丟一張卡；沒把握可以跳過。</div>';
      }
      return h;
    }
    h += '<div class="word-card"><small>要讓他猜的詞</small><b>' + esc(P.word) + "</b></div>";
    if (P.step === "clue") {
      h += timerBar();
      if (!P.mine) {
        h += '<div class="desc">寫 ' + P.perGiver + " 個提示，每個只能是一個詞，不能用到答案裡的字；和別人一樣的提示會被抵消。</div>";
        h += '<div class="row"><input id="jo0" class="field grow" style="margin:0" maxlength="10" placeholder="提示一">' + (P.perGiver > 1 ? '<input id="jo1" class="field grow" style="margin:0" maxlength="10" placeholder="提示二">' : "") + '<button class="btn primary" data-a="joClue">送出</button></div>';
      } else h += '<div class="desc">你的提示：' + P.mine.map(esc).join("、") + "，等其他人（" + P.submitted.length + " 人寫好了）…</div>";
    } else if (P.step === "check") {
      h += '<div class="desc">檢查提示：紅色的會被拿掉。意思太像、同音的也可以點一下拿掉。</div>' + joClues(P, true) + timerBar();
      h += P.confirmed.indexOf(me) >= 0 ? '<div class="desc">已確認，等其他人…</div>' : '<p><button class="btn primary" data-a="joReady">確認，給他猜</button></p>';
    } else h += '<div class="desc">' + N(P.guesser) + " 正在猜…</div>" + joClues(P, false) + timerBar();
    return h;
  }
  function joClues(P, editable) {
    if (!P.clues) return "";
    return '<div class="clues">' + P.clues.map(function (c) {
      return "<" + (editable ? 'button data-a="joToggle" data-v="' + esc(c.key) + '"' : "div") + ' class="clue' + (c.off ? " off" : "") + '"><b>' + esc(c.word) + "</b><small>" + N(c.by) + (c.off ? "・" + esc(c.off) : "") + "</small></" + (editable ? "button" : "div") + ">";
    }).join("") + "</div>";
  }

  // ── 哼唱猜歌 ──
  function humView(P) {
    var me = S.me, hummer = P.hummer === me, h = "";
    var act = P.syl ? "唱歌" : "哼歌";
    h += '<div class="head">' + (hummer ? "輪到你" + act : N(P.hummer) + " 要" + act) + "</div>";
    if (P.reveal) {
      var rv = P.reveal;
      h += coverImg(P.song.art) + '<div class="reveal-title">〈' + esc(P.song.title) + '〉</div><div class="desc">' + esc(P.song.artist) + "</div>";
      if (P.clip) h += '<p style="text-align:center"><button class="btn small" data-a="humReplay">' + GI("again", "bi") + '再聽一次原曲</button></p>';
      h += '<div class="ranklist">' + rv.results.slice().sort(function (x, y) { return y.pts - x.pts; }).map(function (r) {
        return "<div><span>" + N(r.pid) + "</span><b>" + (r.ok ? "+" + r.pts + "（" + r.sec + " 秒）" : "猜錯") + "</b></div>";
      }).join("") + "<div><span>" + N(P.hummer) + "（哼的人）</span><b>+" + rv.hummerPts + "</b></div></div>";
      if (P.options) h += '<div class="opts">' + P.options.map(function (o) {
        var who = rv.results.filter(function (r) { return r.opt === o.id; }).map(function (r) { return r.pid; });
        var cls = o.id === rv.correctId ? " right" : who.indexOf(S.me) >= 0 ? " wrong" : "";
        return '<div class="opt' + cls + '"><span><div class="ti">' + (o.id === rv.correctId ? "✅ " : "") + esc(o.title) + '</div><div class="ar">' + esc(o.artist) + "</div></span>" + whoPicked(who) + "</div>";
      }).join("") + "</div>";
      return h + timerBar();
    }
    if (P.step === "prep") {
      if (hummer) {
        h += '<div class="word-card"><small>你要' + (P.syl ? "唱" : "哼") + "的歌</small><b>" + esc(P.song.title) + "</b><small>" + esc(P.song.artist) + "</small></div>";
        h += humSyl(P);
        h += '<div class="desc">可以先戴耳機偷聽原曲。準備好就按開始，' + (P.syl ? "整首只能用「" + esc(P.syl.zy) + "」這個音唱" : "只能用哼的") + "，不能唱出歌詞、不能說話比手畫腳。</div>" + timerBar();
        h += '<div class="row">' + (P.preview ? '<button class="btn" data-a="humPreview">🎧 偷聽原曲</button>' : "") + '<button class="btn primary" data-a="humGo">開始哼</button></div>';
      } else h += humSyl(P) + '<div class="desc">' + N(P.hummer) + " 正在偷聽原曲準備…</div>" + timerBar();
      return h;
    }
    var open = fb.now() >= (P.openAt || 0);
    if (hummer) {
      h += '<div class="word-card"><small>正在' + (P.syl ? "唱" : "哼") + "</small><b>" + esc(P.song.title) + "</b></div>" + humSyl(P) + timerBar();
      h += '<div class="desc">已經有 ' + P.answered.length + " 人作答</div>";
      if (P.preview) h += '<div class="row"><button class="btn small" data-a="humPreview">🎧 再聽一次原曲</button></div><div class="muted small-t">請戴耳機聽，不然通話裡的人也會聽到。</div>';
      h += '<p><button class="btn ghost small" data-a="humGiveup">' + (P.syl ? "唱" : "哼") + "不下去了，公布答案</button></p>";
      return h;
    }
    h += humSyl(P) + '<div class="desc">' + (open ? "🎵 這是哪首歌？" : "準備…") + "</div>" + timerBar();
    h += '<div class="opts">' + P.options.map(function (o) {
      var can = open && !P.mine;
      return '<button class="opt' + (P.mine === o.id ? " picked" : "") + '" ' + (can ? 'data-a="humAns" data-id="' + esc(o.id) + '"' : "disabled") + '><span><div class="ti">' + esc(o.title) + '</div><div class="ar">' + esc(o.artist) + "</div></span></button>";
    }).join("") + "</div>";
    if (!open) setTimeout(function () { if (S && S.party && S.party.kind === "hum" && S.party.step === "hum") render(); }, Math.max(50, P.openAt - fb.now() + 30));
    return h;
  }

  function humSyl(P) {
    return P.syl ? '<div class="word-card"><small>這次只能用這個音唱</small><b>' + esc(P.syl.zy) + "</b><small>（" + esc(P.syl.ch) + "）</small></div>" : "";
  }

  // ── 關鍵字接唱 ──
  function keywordView(P) {
    var me = S.me, h = "", tried = P.tried.indexOf(me) >= 0;
    h += '<div class="head">唱出含有這個字的歌</div><div class="word-card"><b>' + esc(P.word) + "</b><small>直接唱出有這個字的歌詞，系統會認出是哪首歌</small></div>";
    if (P.step === "reveal") {
      h += '<div class="gain">' + (P.winner ? N(P.winner) + " 唱出來了！+100" : "這題沒有人唱出來") + "</div>";
      if (P.winner && P.song) h += '<div class="kw-song">' + GI("e-note", "e") + "<span>〈" + esc(P.song.title) + "〉" + (P.song.artist ? "<small>" + esc(P.song.artist) + "</small>" : "") + "</span></div>";
      else if (P.winner && P.title) h += '<div class="kw-song"><span>〈' + esc(P.title) + "〉</span></div>";
      if (P.transcript && P.winner) h += '<div class="heard">系統聽到：' + esc(P.transcript) + "</div>";
      return h + timerBar();
    }
    if (P.step === "check") return h + '<div class="kw-check"><span class="ar-spin"></span>' + N(P.singer) + " 唱完了，正在比對是哪首歌…</div>" + (P.transcript ? '<div class="heard">系統聽到：' + esc(P.transcript) + "</div>" : "") + timerBar();
    if (P.step === "grab") {
      if (P.tried.length) h += '<div class="desc">已經唱過：' + P.tried.map(N).join("、") + "</div>";
      h += timerBar() + (tried ? '<button class="bigbtn" disabled>這題你已經唱過了</button>' : '<button class="bigbtn" data-a="kwGrab">🙋 我會唱！</button>');
      return h;
    }
    if (P.step === "sing") {
      if (P.singer === me) {
        h += timerBar();
        if (!MKAudio.supported() || micFailed) h += '<div class="desc">這個瀏覽器不能錄音，唱完後由大家投票。</div><div class="row"><button class="btn primary" data-a="kwStop">唱完了</button><button class="btn ghost" data-a="kwGiveup">放棄</button></div>';
        else if (!kwRec) h += '<div class="desc">按「開始唱」後直接唱，系統會比對歌詞認出是哪首歌，認出來而且有唱到這個字就自動過關。</div><div class="row"><button class="btn primary" data-a="kwStart">🎙 開始唱</button><button class="btn ghost" data-a="kwGiveup">放棄</button></div>';
        else if (kwRec.sending) h += '<div class="desc">分析中…</div>';
        else h += '<div class="desc"><span class="rec-dot"></span>錄音中…</div><div class="meter"><i id="recLevel"></i></div><div class="heard" id="recText">' + esc(kwRec.text) + '</div><div class="row"><button class="btn primary" data-a="kwStop">唱完了</button><button class="btn ghost" data-a="kwGiveup">放棄</button></div>';
      } else h += '<div class="desc">🎤 ' + N(P.singer) + " 正在唱…</div>" + timerBar();
      return h;
    }
    if (P.step === "vote") {
      h += '<div class="desc">' + N(P.singer) + (P.title ? " 唱了〈" + esc(P.title) + "〉。" : " 唱完了。") + (P.transcript ? "系統聽到：「" + esc(P.transcript) + "」" : "") + "</div>" + (P.note ? '<div class="kw-note">' + esc(P.note) + "</div>" : "") + timerBar();
      if (P.singer !== me && P.myVote === null) h += '<div class="vote-row"><button class="btn good" data-a="kwVote" data-v="1">有唱到</button><button class="btn bad" data-a="kwVote" data-v="0">沒唱到</button></div>';
      else h += '<div class="desc">等待投票（' + P.voted.length + "）</div>";
    }
    return h;
  }
  function kwKey() { var P = S && S.party; return P && P.kind === "keyword" && P.step === "sing" && P.singer === S.me ? P.word + "|" + S.timerEndsAt : null; }
  function kwStart() {
    if (kwRec || !kwKey()) return;
    stopClip();
    kwRec = { key: kwKey(), text: "", sending: false };
    kwRec.ctrl = MKAudio.start({
      lang: "zh-TW",
      onLevel: function (rms) { var m = document.getElementById("recLevel"); if (m) m.style.width = Math.min(100, rms * 600) + "%"; },
      onText: function (t) { if (kwRec) kwRec.text = t; var el = document.getElementById("recText"); if (el) el.textContent = t; },
      onError: function (m) { toast(m); }
    });
    kwRec.ctrl.ready.catch(function () { micFailed = true; kwRec = null; render(); });
    render();
  }
  function kwStop() {
    if (!kwRec) return send({ t: "act", a: "sung", stt: false });
    if (kwRec.sending) return;
    kwRec.sending = true;
    render();
    kwRec.ctrl.stop().then(function (res) {
      kwRec = null;
      send({ t: "act", a: "sung", stt: !!res.stt, transcript: res.transcript || "" });
    });
  }

  function relayView() {
    var pd = S.pending, me = S.me, h = "";
    if (S.status === "ended") return '<div class="head">接歌結束</div>';
    if (!pd || !pd.relay) return '<div class="head">準備下一題…</div>';
    var r = pd.relay;
    if (pd.step === "sing" || pd.step === "vote") {
      if (!pd.sing.prompt) pd.sing.prompt = r.prompt;
      return singView(pd);
    }
    h += '<div class="head">第 ' + S.qIdx + " 題" + (S.qIdx === S.qTotal ? "（最後一題，分數加倍）" : "") + "</div>";
    if (pd.step === "reveal") {
      var rv = r.reveal || {};
      if (rv.art) h += '<img class="cover" src="' + esc(rv.art) + '" alt="" onerror="this.remove()">';
      h += '<div class="reveal-title">〈' + esc(rv.title) + "〉</div><div class=\"desc\">" + esc(rv.artist) + "</div>";
      if (r.prompt) h += '<div class="lyric"><span class="lb">提示歌詞</span>' + esc(r.prompt) + "</div>";
      if (rv.answer) h += '<div class="lyric answer"><span class="lb">下一句</span>' + esc(rv.answer) + "</div>";
      h += rv.gain ? '<div class="gain">' + N(rv.gain.pid) + " 接對了，+" + rv.gain.pts + " 分</div>" : '<div class="desc">這題沒有人接對</div>';
      return h + ansReplayBtn(S.answerClip) + timerBar();
    }
    if (r.prompt) h += '<div class="lyric"><span class="lb">提示歌詞</span>' + esc(r.prompt) + "</div>";
    if (pd.step === "listen") {
      h += '<div class="desc">' + (r.clip ? "🔊 仔細聽，原曲停下後搶唱，接著唱下去" : "這題沒有原曲片段，看提示歌詞準備搶唱") + "</div>" + timerBar();
      h += '<button class="bigbtn" disabled>🙋 搶唱</button>';
      return h;
    }
    var tried = (r.tried || []).indexOf(me) >= 0;
    if (r.tried && r.tried.length) h += '<div class="desc">已經唱錯：' + r.tried.map(N).join("、") + "</div>";
    h += timerBar();
    h += tried ? '<button class="bigbtn" disabled>這題你已經唱過了</button>' : '<button class="bigbtn" data-a="relayGrab">🙋 搶唱！</button>';
    return h;
  }

  function stageView(targetMode) {
    var pd = S.pending, me = S.me, h = "";
    if (S.status === "ended") return '<div class="head">遊戲結束</div>';
    if (!pd) {
      if (S.turnId === me) {
        if (S.stage === "discard") {
          var need = S.hand.length - P(me).hp, picked = Object.keys(discardSel).length;
          h += '<div class="head">棄牌階段</div><div class="desc">手牌不能多於血量，請點選 ' + need + " 張牌棄掉（已選 " + picked + " 張）</div>";
          h += '<button class="btn primary" data-a="discard" ' + (picked === need ? "" : "disabled") + ">確認棄牌</button>";
        } else if (targetMode) {
          var c = S.hand.filter(function (x) { return x.id === sel; })[0];
          h += '<div class="head">選擇要指定的對手</div><div class="desc">準備出「' + CARD[c.type][0] + "」，點上方閃爍的玩家</div>";
          h += '<button class="btn ghost" data-a="cancelSel">取消</button>';
        } else {
          h += '<div class="head">你的回合</div><div class="desc">點下方的手牌出牌，出完按「結束出牌」</div>';
          h += '<button class="btn primary" data-a="endPlay">結束出牌</button>';
        }
      } else {
        h += '<div class="head">等待 ' + N(S.turnId) + " 出牌</div><div class=\"desc\">" + (S.stage === "discard" ? "正在棄牌" : "出牌階段") + "</div>";
      }
      return h;
    }
    if (pd.kind === "dying") {
      h += '<div class="head">' + N(pd.victim) + " 瀕死！</div>";
      if (pd.askId === me) {
        h += '<div class="desc">' + (pd.victim === me ? "要出桃自救嗎？" : "要出桃救他嗎？") + "</div>" + timerBar();
        h += '<div class="row"><button class="btn good" data-a="act" data-v="peach">出桃救援</button><button class="btn" data-a="act" data-v="pass">不救</button></div>';
      } else h += '<div class="desc">等待 ' + N(pd.askId) + " 決定是否出桃</div>" + timerBar();
      return h;
    }
    if (pd.step === "sing" || pd.step === "vote") return singView(pd);
    if (pd.kind === "music") {
      if (pd.step === "respond") {
        if (pd.target === me) {
          h += '<div class="head">' + N(pd.from) + " 對你出了音樂卡！</div><div class=\"desc\">出閃可以躲過，否則要選一首歌接唱</div>";
          h += '<div class="row">' + (myCount("dodge") ? '<button class="btn" data-a="act" data-v="dodge">出閃</button>' : "") + '<button class="btn primary" data-a="act" data-v="accept">接受挑戰，去選歌</button></div>';
        } else h += '<div class="head">' + N(pd.from) + " 對 " + N(pd.target) + " 出了音樂卡</div><div class=\"desc\">等待 " + N(pd.target) + " 回應</div>";
      } else {
        if (pd.target === me) {
          h += '<div class="head">從五首歌裡選一首你會唱的</div><div class="opts">' + pd.options.map(function (s) { return optBtn(s, "choose", true, false); }).join("") + "</div>";
          h += '<button class="btn ghost small" data-a="act" data-v="giveup">都不會唱（扣一滴血）</button>';
        } else h += '<div class="head">' + N(pd.target) + " 正在選歌</div><div class=\"opts\">" + pd.options.map(function (s) { return optBtn(s, "", false, false); }).join("") + "</div>";
      }
      return h;
    }
    if (pd.kind === "duel") {
      var my = pd.turn === me;
      h += '<div class="head">兩軍對決：' + N(pd.from) + " vs " + N(pd.target) + "</div>";
      h += '<div class="desc">' + (my ? "輪到你挑一首會唱的歌" : "輪到 " + N(pd.turn) + " 挑歌") + "</div>";
      h += '<div class="opts">' + pd.options.map(function (s) { return optBtn(s, "pick", my, (pd.used || []).indexOf(s.id) >= 0); }).join("") + "</div>";
      if (my) h += '<button class="btn ghost small" data-a="act" data-v="giveup">認輸（扣一滴血）</button>';
      return h;
    }
    if (pd.kind === "grab") {
      var mine = pd.from === me || pd.target === me;
      h += '<div class="head">搶歌：' + N(pd.from) + " vs " + N(pd.target) + "</div>";
      h += '<div class="desc">' + (mine ? "先點到的人唱！唱對對手扣血，唱錯自己扣血" : "看誰手速快") + "</div>" + timerBar();
      h += '<div class="opts">' + pd.options.map(function (s) { return optBtn(s, "grab", mine, false); }).join("") + "</div>";
      return h;
    }
    if (pd.kind === "singer") {
      var mt = pd.turn === me;
      h += '<div class="head">歌手對決：' + esc(pd.artist) + "</div>";
      h += '<div class="desc">' + N(pd.from) + " vs " + N(pd.target) + "，只算曲庫裡的歌（共 " + pd.total + " 首）。" + (mt ? "輪到你：先輸入歌名再開唱" : "輪到 " + N(pd.turn)) + "</div>";
      if ((pd.usedTitles || []).length) h += '<div class="desc">已唱過：' + pd.usedTitles.map(esc).join("、") + "</div>";
      if (mt) {
        h += '<div class="row"><input id="songTitle" class="field grow" style="margin:0" placeholder="輸入要唱的歌名"><button class="btn primary" data-a="sname">確定</button></div>';
        h += '<p><button class="btn ghost small" data-a="act" data-v="giveup">接不下去（扣一滴血）</button></p>';
      }
      return h;
    }
    return "";
  }

  function handView() {
    var me = P(S.me);
    if (!me || !me.alive) return '<div class="card muted">你已經被淘汰，可以繼續觀戰。</div>';
    var discarding = S.turnId === S.me && S.stage === "discard" && !S.pending;
    var h = '<div class="hand-head"><b>我的手牌（' + S.hand.length + '）</b><span class="muted small-t">' + (discarding ? "點選要棄掉的牌" : "") + "</span></div>";
    h += '<div class="hand">';
    S.hand.forEach(function (c) {
      var cls = "hc " + c.type + (sel === c.id ? " sel" : "") + (discardSel[c.id] ? " discard-sel" : "");
      h += '<button class="' + cls + '" data-a="card" data-id="' + c.id + '"><span class="cn">' + CARD[c.type][0] + '</span><span class="cd">' + CARD[c.type][1] + "</span></button>";
    });
    if (!S.hand.length) h += '<div class="muted small-t">沒有手牌</div>';
    return h + "</div>";
  }

  function tick() {
    var now = fb.now();
    if (rec && !rec.sending && S && S.timerEndsAt && now > S.timerEndsAt - 1500) recStop();
    if (kwRec && !kwRec.sending && S && S.timerEndsAt && now > S.timerEndsAt - 1500) kwStop();
    if (kcRec && !kcRec.sending && S && S.timerEndsAt && now > S.timerEndsAt - 1500) kcStop();
    document.querySelectorAll("[data-ends]").forEach(function (el) {
      var ends = +el.getAttribute("data-ends"), total = +el.getAttribute("data-total") || 1;
      el.style.width = Math.max(0, Math.min(100, ((ends - now) / total) * 100)) + "%";
    });
    document.querySelectorAll("[data-left]").forEach(function (el) { el.textContent = Math.max(0, Math.ceil((+el.getAttribute("data-left") - now) / 1000)); });
    document.querySelectorAll("[data-ends-t]").forEach(function (el) {
      var st = +el.getAttribute("data-start") || 0;
      el.textContent = now < st ? "音樂播放後開始倒數" : "剩 " + Math.max(0, Math.ceil((+el.getAttribute("data-ends-t") - now) / 1000)) + " 秒";
    });
  }
  setInterval(tick, 250);

  // ── 操作 ──
  document.addEventListener("click", function (e) {
    unlockAudio();
    var b = e.target.closest("[data-a]");
    if (!b || b.disabled) return;
    var a = b.getAttribute("data-a"), id = b.getAttribute("data-id"), v = b.getAttribute("data-v");
    // 外掛的遊戲畫面（src/bigui.js）：data-a 以 "x." 開頭
    if (a.indexOf("x.") === 0) { var xm = S && S.party && window.MK_VIEWS && MK_VIEWS[S.party.kind]; if (xm && xm.click) xm.click(a.slice(2), v, b, e); return; }
    if (a === "setDemo") return send({ t: "settings", demo: v === "1" });
    if (a === "setTheme") {
      var curT = ((S.lib && S.lib.themes) || ["hot"]).slice(), j = curT.indexOf(v);
      if (j >= 0) { if (curT.length === 1) return toast("至少要選一個主題"); curT.splice(j, 1); } else curT.push(v);
      return send({ t: "settings", themes: curT.join(",") });
    }
    if (a === "setCat") {
      var cur = ((S.lib && S.lib.cats) || ["zh"]).slice(), i = cur.indexOf(v);
      if (i >= 0) { if (cur.length === 1) return toast("至少要選一種語言"); cur.splice(i, 1); } else cur.push(v);
      return send({ t: "settings", cats: cur.join(",") });
    }
    if (a === "setPickBy") {
      if (v === "artist" && !((S.lib && S.lib.artists) || []).length) {
        var saved = ""; try { saved = localStorage.getItem("mk_artists") || ""; } catch (e2) {}
        if (saved) return send({ t: "settings", pickBy: "artist", artists: saved });
      }
      return send({ t: "settings", pickBy: v });
    }
    if (a === "arAdd" || a === "arDel" || a === "arRandom") {
      var curA = ((S.lib && S.lib.artists) || []).slice(), lowA = curA.map(function (x) { return x.toLowerCase(); });
      if (a === "arDel") curA = curA.filter(function (x) { return x !== v; });
      else if (curA.length >= 12) return toast("最多選 12 位歌手");
      else if (a === "arAdd") { if (lowA.indexOf(String(v).toLowerCase()) < 0) curA.push(v); artistQ = ""; var qi = document.getElementById("arQ"); if (qi) qi.value = ""; }
      else {
        var pool = shuffle((artistIdx || []).filter(function (x) { return x.cat === artistLang && x.n >= 8 && !ARTIST_SKIP[x.name] && lowA.indexOf(x.name.toLowerCase()) < 0; }));
        if (!pool.length) return toast("這個語言沒有更多歌多的歌手了");
        curA = curA.concat(pool.slice(0, Math.min(3, 12 - curA.length)).map(function (x) { return x.name; }));
      }
      return sendArtists(curA);
    }
    if (a === "arLang") { artistLang = v; artistMore = false; return render(); }
    if (a === "arMore") { artistMore = !artistMore; return render(); }
    if (a === "arAMQ") {
      var qq = artistQ.trim();
      if (!qq || !host || !host.searchArtistsAM) return;
      amFind = { q: qq, st: "loading", list: [] }; render();
      host.searchArtistsAM(qq).then(function (list) { if (amFind && amFind.q === qq) { amFind = { q: qq, st: "ok", list: list }; render(); } },
        function () { if (amFind && amFind.q === qq) { amFind = { q: qq, st: "fail", list: [] }; render(); } });
      return;
    }
    if (a === "lobbyTab") { lobbyTab = v; return render(); }
    if (a === "pickGame") {
      if (S.hostId === S.me) return send({ t: "settings", mode: v });
      return send({ t: "wish", mode: (S.wishes || {})[S.me] === v ? "" : v });
    }
    if (a === "introReady") { b.disabled = true; return send({ t: "introReady" }); }
    if (a === "introGo") { b.disabled = true; return send({ t: "introGo" }); }
    if (a === "again") { libCount = null; return send({ t: "again" }); }
    if (a === "forget") { clearSession(); S = null; return render(); }
    if (a === "create" || a === "join") {
      var name = (document.getElementById("name").value || "").trim();
      if (!name) return toast("請先輸入暱稱");
      try { localStorage.setItem("mk_name", name); } catch (x) {}
      if (a === "create") return createRoom(name, lastMode(), false);
      var room = (document.getElementById("room").value || "").trim();
      if (!/^\d{4}$/.test(room)) return toast("房號是四位數字");
      return joinRoom(room, name);
    }
    if (a === "start") { try { localStorage.setItem("mk_lastMode", S.mode); } catch (x) {} return send({ t: "start" }); }
    if (a === "setMode") return send({ t: "settings", mode: v });
    if (a === "setQ") return send({ t: "settings", questions: Number(v) });
    if (a === "recStart") return recStart();
    if (a === "recStop") return recStop();
    if (a === "micTest") return runMicTest();
    if (a === "sttTest") return runSttTest();
    if (a === "kick") return send({ t: "kick", target: id });
    if (a === "leave" && S && S.status === "playing") { leaveAsk = "leave"; return render(); }
    if (a === "abort") { leaveAsk = "abort"; return render(); }
    if (a === "leaveNo") { leaveAsk = ""; return render(); }
    if (a === "abortYes") { leaveAsk = ""; render(); return send({ t: "abort" }); }
    if (a === "leave" || a === "leaveYes") return leaveRoom();
    if (a === "restart") { libCount = null; return send({ t: "restart" }); }
    if (a === "endPlay") return send({ t: "endPlay" });
    if (a === "cancelSel") { sel = null; return render(); }
    if (a === "discard") return send({ t: "discard", ids: Object.keys(discardSel) });
    if (a === "act") return send({ t: "act", a: v });
    if (a === "vote") return send({ t: "act", a: "vote", ok: v === "1" });
    if (a === "guess") { document.querySelectorAll('[data-a="guess"]').forEach(function (x) { x.disabled = true; }); b.classList.add("picked"); return send({ t: "act", a: "answer", optId: id }); }
    if (a === "replay") { var cl = S.party && S.party.clip; if (cl) playLocal(cl.url, cl.from, cl.to, cl.url + "|" + cl.at); return; }
    if (a === "tlOpt") { tlOpt = tlOpt === id ? null : id; return render(); }
    if (a === "tlPlace") { var o = tlOpt; tlOpt = null; return send({ t: "act", a: "place", slot: Number(v), opt: o || "" }); }
    if (a === "tlSteal") return send({ t: "act", a: "steal", slot: Number(v) });
    if (a === "tlPass") return send({ t: "act", a: "pass" });
    if (a === "ucDesc") { var ut = (document.getElementById("ucText").value || "").trim(); if (!ut) return toast("請輸入描述"); document.getElementById("ucText").value = ""; return send({ t: "act", a: "describe", text: ut }); }
    if (a === "ucVote") return send({ t: "act", a: "vote", target: id });
    if (a === "ucGuess") { var ug = (document.getElementById("ucGuess").value || "").trim(); if (!ug) return toast("請輸入你猜的詞"); return send({ t: "act", a: "guess", text: ug }); }
    if (a === "joClue") {
      var c0 = (document.getElementById("jo0").value || "").trim(), e1 = document.getElementById("jo1"), c1 = e1 ? (e1.value || "").trim() : "";
      if (!c0 || (e1 && !c1)) return toast("請把提示寫滿");
      return send({ t: "act", a: "clue", c0: c0, c1: c1 });
    }
    if (a === "joToggle") return send({ t: "act", a: "toggle", key: v });
    if (a === "joReady") return send({ t: "act", a: "ready" });
    if (a === "joGuess") { var jg = (document.getElementById("joGuess").value || "").trim(); if (!jg) return toast("請輸入答案"); return send({ t: "act", a: "guess", text: jg }); }
    if (a === "joSkip") return send({ t: "act", a: "skip" });
    if (a === "joFix") return send({ t: "act", a: "fix" });
    if (a === "humPreview") { var pv = S.party && S.party.preview; if (pv) playLocal(pv.url, pv.from, pv.to); return; }
    if (a === "ansReplay") { var rc = replayableClip(); if (rc) playLocal(rc.url, rc.from, rc.to, rc.url + "|" + rc.at); return; }
    if (a === "humReplay") { var hc = S.party && S.party.clip; if (hc) playLocal(hc.url, hc.from, hc.to, hc.url + "|" + hc.at); return; }
    if (a === "humGo") { stopClip(); return send({ t: "act", a: "go" }); }
    if (a === "humGiveup") return send({ t: "act", a: "giveup" });
    if (a === "humAns") { document.querySelectorAll('[data-a="humAns"]').forEach(function (x) { x.disabled = true; }); b.classList.add("picked"); return send({ t: "act", a: "answer", optId: id }); }
    if (a === "kwGrab") { b.disabled = true; return send({ t: "act", a: "grab" }); }
    if (a === "kwStart") return kwStart();
    if (a === "kwStop") return kwStop();
    if (a === "kwGiveup") { if (kwRec && kwRec.ctrl && !kwRec.sending) kwRec.ctrl.stop(); kwRec = null; return send({ t: "act", a: "giveup" }); }
    if (a === "kwVote") return send({ t: "act", a: "vote", ok: v === "1" });
    if (a === "noop") return;
    if (a === "hgFlip") return send({ t: "act", a: "flip" });
    if (a === "nmPick") return send({ t: "act", a: "pick", card: Number(v) });
    if (a === "nmRow") return send({ t: "act", a: "row", row: Number(v) });
    if (a === "ckCard") { ckSel.card = Number(v); return render(); }
    if (a === "ckClaim") { ckSel.claim = Number(v); return render(); }
    if (a === "ckTo") { ckSel.to = id; return render(); }
    if (a === "ckPeek") return send({ t: "act", a: "peek" });
    if (a === "ckGuess") return send({ t: "act", a: "guess", yes: v === "1" ? 1 : 0 });
    if (a === "ckSend") { var CP = S.party; if (CP.step === "give") return send({ t: "act", a: "give", card: ckSel.card, claim: ckSel.claim, to: ckSel.to }); return send({ t: "act", a: "pass", claim: ckSel.claim, to: ckSel.to }); }
    if (a === "llCard") { llSel = { card: Number(v), target: null, guess: null }; return render(); }
    if (a === "llTarget") { llSel.target = id; return render(); }
    if (a === "llGuess") { llSel.guess = Number(v); return render(); }
    if (a === "llPlay") return send({ t: "act", a: "play", card: llSel.card, target: llSel.target || "", guess: llSel.guess || 0 });
    if (a === "mfSel") { mfSel = mfSel === id ? null : id; mfTarget = null; return render(); }
    if (a === "mfTarget") { mfTarget = id; return render(); }
    if (a === "mfTrap") return send({ t: "act", a: "trap", card: mfSel });
    if (a === "mfPlay") return send({ t: "act", a: "play", card: mfSel, target: mfTarget || "" });
    if (a === "mfDraw") return send({ t: "act", a: "draw" });
    if (a === "mfCounter") return send({ t: "act", a: "counter", card: id });
    if (a === "mfRps") return send({ t: "act", a: "rps", v: v });
    if (a === "mfPeek") return send({ t: "act", a: "peek", card: id });
    if (a === "lbSel") {
      if (lbSel[id]) delete lbSel[id];
      else { if (Object.keys(lbSel).length >= 3) return toast("一次最多出 3 張"); lbSel[id] = true; }
      return render();
    }
    if (a === "lbPlay") { var ids = Object.keys(lbSel); if (!ids.length) return toast("先點選要出的牌"); lbSel = {}; return send({ t: "act", a: "play", cards: ids.join(",") }); }
    if (a === "lbCall") return send({ t: "act", a: "call" });
    if (a === "emPick") return send({ t: "act", a: "pick", i: Number(v) });
    if (a === "emClue") { var ec = document.getElementById("emClue"), et = ec ? (ec.value || "").trim() : ""; if (!et) return toast("先輸入表情符號"); return send({ t: "act", a: "clue", text: et }); }
    if (a === "emSkip") return send({ t: "act", a: "skip" });
    if (a === "emGuess") { var eg = document.getElementById("emGuess"), egv = (eg.value || "").trim(); if (!egv) return; eg.value = ""; return send({ t: "act", a: "guess", text: egv }); }
    if (a === "emOpt") return send({ t: "act", a: "opt", id: id });
    if (a === "qzAns") { document.querySelectorAll('[data-a="qzAns"]').forEach(function (x) { x.disabled = true; }); b.classList.add("picked"); return send({ t: "act", a: "ans", i: Number(v) }); }
    if (a === "flAns") { var fa = document.getElementById("flAns"), fv = (fa.value || "").trim(); if (!fv) return; fa.value = ""; return send({ t: "act", a: "fill", text: fv }); }
    if (a === "bgMark") { b.disabled = true; return send({ t: "act", a: "mark", i: Number(v) }); }
    if (a === "hgRing") {
      var HP = S.party;
      if (!HP || hgRang[HP.seq]) return;
      hgRang[HP.seq] = true;
      bellSound();
      if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {}
      send({ t: "act", a: "ring", seq: HP.seq, rt: Math.max(0, fb.now() - (hgSeen[HP.seq] || fb.now())) });
      return render();
    }
    if (a === "unoPlay") {
      var card = (S.party.hand || []).filter(function (c) { return c.id === id; })[0];
      if (card && card.c === "w") { unoWild = id; return render(); }
      return send({ t: "act", a: "play", card: id });
    }
    if (a === "unoColor") { var wid = unoWild; unoWild = null; if (!v) return render(); render(); return send({ t: "act", a: "play", card: wid, color: v }); }
    if (a === "unoDraw") return send({ t: "act", a: "draw" });
    if (a === "unoPass") return send({ t: "act", a: "pass" });
    if (a === "unoSay") return send({ t: "act", a: "uno" });
    if (a === "unoCatch") return send({ t: "act", a: "catch" });
    if (a === "dQty") { diceSel.qty = Math.max(S.party.bid ? S.party.bid.qty : S.party.minQty || 1, Math.min(S.party.total, diceSel.qty + Number(v))); return render(); }
    if (a === "dFace") { diceSel.face = Number(v); return render(); }
    if (a === "dBid") return send({ t: "act", a: "bid", qty: diceSel.qty, face: diceSel.face });
    if (a === "dOpen") return send({ t: "act", a: "open" });
    if (a === "cPlay") { document.querySelectorAll('[data-a="cPlay"]').forEach(function (x) { x.disabled = true; }); b.classList.add("picked"); return send({ t: "act", a: "play", card: id }); }
    if (a === "cVote") return send({ t: "act", a: "vote", target: id });
    if (a === "kcStart") return kcStart();
    if (a === "kcStop") return kcStop();
    if (a === "kcGiveup") { if (kcRec && kcRec.ctrl && !kcRec.sending) kcRec.ctrl.stop(); kcRec = null; return send({ t: "act", a: "giveup" }); }
    if (a === "kcVote") return send({ t: "act", a: "vote", ok: v === "1" });
    if (a === "volToggle") { volOpen = !volOpen; return render(); }
    if (a === "turnTip") {
      var tb = turnTargets()[0];
      if (tb) tb.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (a === "rulesToggle") { rulesOpen = !rulesOpen; render(); if (rulesOpen) { var rc = document.querySelector(".rules-card"); if (rc) rc.scrollIntoView({ behavior: "smooth", block: "start" }); } return; }
    if (a === "rulesJump") { if (e && e.preventDefault) e.preventDefault(); var rj = document.getElementById("rules"); if (rj) rj.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (a === "soundTest") return testTone();
    if (a === "soundHelp") { e.preventDefault(); soundHelp = true; return render(); }
    if (a === "playBlocked") {
      var bk = blocked; blocked = null;
      if (bk && clipKey === bk.key) {
        var late = Math.max(0, fb.now() - bk.c.at) / 1000, left = (bk.c.to - bk.c.from) - late;
        if (left > 0.5) {
          try { audio.currentTime = bk.c.from + late; } catch (x) {}
          audio.play().catch(function () { toast("還是播不出來，請看聲音設定的檢查方法"); soundHelp = true; volOpen = true; render(); });
        } else playLocal(bk.c.url, bk.c.from, bk.c.to, bk.c.url + "|" + bk.c.at);
      }
      return render();
    }
    if (a === "padColor") { if (pad) { pad.color = v; pad.eraser = false; } return render(); }
    if (a === "padTool") { if (pad) pad.eraser = v === "eraser"; return render(); }
    if (a === "padUndo") { if (pad) pad.undo(); return; }
    if (a === "padClear") { if (pad) pad.clear(); return; }
    if (a === "setDrawSrc") return send({ t: "settings", drawSource: v });
    if (a === "setHumStyle") return send({ t: "settings", humStyle: v });
    if (a === "setDevil") return send({ t: "settings", liarDevil: v });
    if (a === "setUnoStack") return send({ t: "settings", unoStack: v });
    if (a === "setC13Acts") return send({ t: "settings", c13Acts: v });
    if (a === "setBgSwaps") return send({ t: "settings", bingoSwaps: Number(v) });
    if (a === "setIslandLv") return send({ t: "settings", islandLevel: Number(v) });
    if (a === "setPdLv") return send({ t: "settings", pandemicLevel: Number(v) });
    if (a === "setRoles") return send({ t: "settings", coopRoles: Number(v) });
    if (a === "bgSwapMode") { bgSwapMode = v === "1"; return render(); }
    if (a === "bgSwap") { bgSwapMode = false; return send({ t: "act", a: "swap", i: Number(v) }); }
    if (a === "reloadApp") { location.reload(); return; }
    if (a === "setMasqSet") return send({ t: "settings", masqSet: v });
    if (a === "setBots") return send({ t: "settings", bots: Number(v) });
    if (a === "setBanker") return send({ t: "settings", banker: v });
    if (a === "abCast") return send({ t: "act", a: "cast", n: Number(v) });
    if (a === "abStop") return send({ t: "act", a: "stop" });
    if (a === "c13Pick") { var ct = v.charAt(0); c13Sel = c13Sel.filter(function (x) { return x.charAt(0) !== ct; }); c13Sel.push(v); return render(); }
    if (a === "c13PickGo") { var cp = c13Sel.slice(); c13Sel = []; return send({ t: "act", a: "pick", cards: cp.join(",") }); }
    if (a === "c13Mode") { c13Mode = v || null; c13Sel = []; return render(); }
    if (a === "c13To") { c13To = b.getAttribute("data-id"); return render(); }
    if (a === "c13Side") { c13Side = v; return render(); }
    if (a === "c13Ask") return send({ t: "act", a: "ask", to: c13To, q: v, side: c13Side });
    if (a === "c13Inform") return send({ t: "act", a: "inform", i: Number(v) });
    if (a === "c13Acc") { var at = v.charAt(0); c13Sel = c13Sel.filter(function (x) { return x.charAt(0) !== at; }); c13Sel.push(v); return render(); }
    if (a === "c13AccGo") return send({ t: "act", a: "accuse", cards: c13Sorted(c13Sel).join(",") });
    if (a === "c13Mark") { var nx = { "": "x", x: "q", q: "s", s: "" }[c13Marks[v] || ""]; if (nx) c13Marks[v] = nx; else delete c13Marks[v]; c13SaveMarks(); return render(); }
    if (a === "c13LogF") { c13LogF = v; return render(); }
    if (a === "c13Pass") return send({ t: "act", a: "pass" });
    if (a === "cmBet") { var bi3 = cmBet.indexOf(Number(v)); if (bi3 >= 0) cmBet.splice(bi3, 1); else if (cmBet.length < 3) cmBet.push(Number(v)); return render(); }
    if (a === "cmBetGo") return send({ t: "act", a: "bet", fighters: cmBet.join(",") });
    if (a === "cmSel") { cmSel = cmSel === Number(v) ? null : Number(v); return render(); }
    if (a === "cmDetect") { cmDetect = !cmDetect; cmSel = null; return render(); }
    if (a === "cmCast") { var cc3 = cmSel; cmSel = null; if (cmDetect) { cmDetect = false; return send({ t: "act", a: "detect", card: cc3, f: Number(v) }); } return send({ t: "act", a: "cast", card: cc3, f: Number(v) }); }
    if (a === "cmTarget") { var cc4 = cmSel; cmSel = null; return send({ t: "act", a: "cast", card: cc4, target: Number(v) }); }
    if (a === "cmSupport") { var cc5 = cmSel; cmSel = null; return send({ t: "act", a: "cast", card: cc5 }); }
    if (a === "cmPass") return send({ t: "act", a: "pass" });
    if (a === "qkDraw") return send({ t: "act", a: "draw" });
    if (a === "qkStop") return send({ t: "act", a: "stop" });
    if (a === "qkFlask") return send({ t: "act", a: "flask" });
    if (a === "qkBlue") return send({ t: "act", a: "blue", i: v });
    if (a === "qkChoose") return send({ t: "act", a: "choose", c: v });
    if (a === "qkPick") { var qi = qkBuy.indexOf(v); if (qi >= 0) qkBuy.splice(qi, 1); else qkBuy.push(v); return render(); }
    if (a === "qkBuyGo") { var qb = qkBuy.slice(); qkBuy = []; return send({ t: "act", a: "buy", chips: qb.join(",") }); }
    if (a === "qkRuby") return send({ t: "act", a: "ruby", what: v });
    if (a === "qkDone") return send({ t: "act", a: "done" });
    if (a === "phChoose") return send({ t: "act", a: "choose", i: Number(v) });
    if (a === "phQ") { var pq = phSel.indexOf(Number(v)); if (pq >= 0) phSel.splice(pq, 1); else { if (phSel.length >= 2) phSel.shift(); phSel.push(Number(v)); } return render(); }
    if (a === "phAsk") { var pa = phSel.slice(); phSel = []; return send({ t: "act", a: "ask", qs: pa.join(",") }); }
    if (a === "phRedraw") return send({ t: "act", a: "redraw" });
    if (a === "phGuess") { var pg = (document.getElementById("phGuess").value || "").trim(); if (!pg) return toast("請輸入要猜的物品"); document.getElementById("phGuess").value = ""; return send({ t: "act", a: "guess", text: pg }); }
    if (a === "phEye") return send({ t: "act", a: "eye", clue: Number(v) });
    if (a === "phStop") return send({ t: "act", a: "stop" });
    if (a === "phPickQ") { phSel = [Number(v)]; return render(); }
    if (a === "phAnswer") { var pt = (document.getElementById("phAns").value || "").trim(); if (!pt) return toast("請寫下答案"); return send({ t: "act", a: "answer", q: phSel[0], text: pt }); }
    if (a === "mjTap") { if (mjSel === v) { mjSel = null; return send({ t: "act", a: "discard", tile: v, riichi: mjRiichi }); } mjSel = v; return render(); }
    if (a === "mjGo") { var mjt = mjSel; mjSel = null; if (mjt) return send({ t: "act", a: "discard", tile: mjt, riichi: mjRiichi }); return; }
    if (a === "mjTsumo") return send({ t: "act", a: "tsumo" });
    if (a === "mjKan") return send({ t: "act", a: v.split(":")[0], tile: v.split(":")[1] });
    if (a === "mjRiichi") { mjRiichi = !mjRiichi; mjSel = null; return render(); }
    if (a === "mjClaim") { document.querySelectorAll('[data-a="mjClaim"]').forEach(function (x) { x.disabled = true; }); return send({ t: "act", a: "claim", choice: v }); }
    if (a === "mjNext") return send({ t: "act", a: "next" });
    if (a === "b2Sel") { var bi2 = b2Sel.indexOf(v); if (bi2 >= 0) b2Sel.splice(bi2, 1); else b2Sel.push(v); return render(); }
    if (a === "b2Clear") { b2Sel = []; return render(); }
    if (a === "b2Play") return send({ t: "act", a: "play", cards: b2Sel.join(",") });
    if (a === "b2Pass") return send({ t: "act", a: "pass" });
    if (a === "svPlay") return send({ t: "act", a: "play", card: v });
    if (a === "svCover") return send({ t: "act", a: "cover", card: v });
    if (a === "fsPlay") { var fm = (S.party.matches || {})[v] || []; if (fm.length > 1) { fsSel = v; return render(); } return send({ t: "act", a: "play", card: v, target: fm[0] || "" }); }
    if (a === "fsTake") return send({ t: "act", a: "play", card: fsSel, target: v });
    if (a === "fsFlip") return send({ t: "act", a: "flipTake", target: v });
    if (a === "cpSel") { var ci = cpSel.indexOf(v); if (ci >= 0) cpSel.splice(ci, 1); else cpSel.push(v); return render(); }
    if (a === "cpPut") { cpLanes[v] = cpLanes[v].concat(cpSel).slice(0, CP_LANE[v][1]); cpSel = []; return render(); }
    if (a === "cpBack") { ["head", "mid", "tail"].forEach(function (k) { cpLanes[k] = cpLanes[k].filter(function (c) { return c !== v; }); }); return render(); }
    if (a === "cpReset") { cpLanes = { head: [], mid: [], tail: [] }; cpSel = []; return render(); }
    if (a === "cpAuto") return send({ t: "act", a: "auto" });
    if (a === "cpUse") { var sg = S.party.suggest; cpLanes = { head: sg.head.slice(), mid: sg.mid.slice(), tail: sg.tail.slice() }; cpSel = []; return render(); }
    if (a === "cpSubmit") return send({ t: "act", a: "submit", head: cpLanes.head.join(","), mid: cpLanes.mid.join(","), tail: cpLanes.tail.join(",") });
    if (a === "cpUndo") { var mn = S.party.mine; cpLanes = { head: mn.head.slice(), mid: mn.mid.slice(), tail: mn.tail.slice() }; return send({ t: "act", a: "unsubmit" }); }
    if (a === "hdAct") return send({ t: "act", a: v });
    if (a === "hdRaise") return send({ t: "act", a: "raise", to: Number(v) });
    if (a === "bkBet") return send({ t: "act", a: "bet", amount: Number(v) });
    if (a === "bkAct") return send({ t: "act", a: v });
    if (a === "mqMode") { mqSel = { mode: v || null, target: null, two: [] }; return render(); }
    if (a === "mqTarget") { mqSel.target = id; return render(); }
    if (a === "mqSwap") return send({ t: "act", a: "swap", target: mqSel.target, swap: v === "1" });
    if (a === "mqLook") return send({ t: "act", a: "look" });
    if (a === "mqAnnounce") return send({ t: "act", a: "announce", mask: v });
    if (a === "mqClaim") return send({ t: "act", a: "claim", yes: v === "1" });
    if (a === "mqAnsT") return send({ t: "act", a: "ans", target: id });
    if (a === "mqAnsNone") return send({ t: "act", a: "ans" });
    if (a === "mqAnsSwap") return send({ t: "act", a: "ans", swap: v === "1" });
    if (a === "mqFool") { var fi = mqSel.two.indexOf(id); if (fi >= 0) mqSel.two.splice(fi, 1); else if (mqSel.two.length < 2) mqSel.two.push(id); return render(); }
    if (a === "mqFoolGo") return send({ t: "act", a: "ans", targets: mqSel.two, swap: v === "1" });
    if (a === "mqConfess") return send({ t: "act", a: "ans", mask: v });
    if (a === "wbToggle") { var wi = wbSel.indexOf(v); if (wi >= 0) wbSel.splice(wi, 1); else if (wbSel.length < 5) wbSel.push(v); wbLook = v; return render(); }
    if (a === "wbPick") return send({ t: "act", a: "pick", roles: wbSel.slice() });
    if (a === "wbLead") return send({ t: "act", a: "lead", role: v });
    if (a === "wbFollow") return send({ t: "act", a: "follow", claim: v === "1" });
    if (a === "wbColor") return send({ t: "act", a: "ans", color: v });
    if (a === "wbSkip") return send({ t: "act", a: "ans" });
    if (a === "wbStack") return send({ t: "act", a: "ans", stack: v });
    if (a === "wbYes") return send({ t: "act", a: "ans", yes: v === "1" });
    if (a === "wbAdj") { var pc = v.split(":"); wbCount[pc[0]] = Math.max(0, wbCount[pc[0]] + Number(pc[1])); return render(); }
    if (a === "wbAns") { var cl = []; ["r", "w", "g"].forEach(function (c) { for (var q = 0; q < wbCount[c]; q++) cl.push(c); }); return send({ t: "act", a: "ans", colors: cl }); }
    if (a === "setGuessLv") return send({ t: "settings", guessLevel: v });
    if (a === "drPick") return send({ t: "act", a: "pick", i: Number(v) });
    if (a === "drSkip") return send({ t: "act", a: "skipdraw" });
    if (a === "drGuess") { var dg = document.getElementById("drGuess"); var dv = (dg.value || "").trim(); if (!dv) return; dg.value = ""; return send({ t: "act", a: "guess", text: dv }); }
    if (a === "tpDone") return send({ t: "act", a: "done" });
    if (a === "tpText") { var tt = (document.getElementById("tpText").value || "").trim(); if (!tt) return toast("請寫下你看到的"); return send({ t: "act", a: "text", text: tt }); }
    if (a === "tpNext" || a === "tpPrev") return send({ t: "act", a: a === "tpNext" ? "showNext" : "showPrev", at: S.party.show.book + ":" + S.party.show.page });
    if (a === "relayGrab") { b.disabled = true; return send({ t: "act", a: "grab" }); }
    if (a === "choose" || a === "pick" || a === "grab") return send({ t: "act", a: a, songId: id });
    if (a === "sname") {
      var t = (document.getElementById("songTitle").value || "").trim();
      if (!t) return toast("請輸入歌名");
      return send({ t: "act", a: "name", title: t });
    }
    if (a === "target") { var cid = sel; sel = null; return send({ t: "play", cardId: cid, target: id }); }
    if (a === "card") return onCard(id);
  });
  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "volRange") setVol(Number(e.target.value) / 100);
    if (e.target && e.target.id === "padSizeR" && pad) {
      var sv = Number(e.target.value);
      if (pad.eraser) pad.esize = sv; else pad.size = sv;
      var dot = document.getElementById("padDot"), lab = document.getElementById("padSizeV");
      if (dot) dot.innerHTML = padSizeDot(pad);
      if (lab) lab.textContent = sv;
      pad.showSize(sv);
    }
    if (e.target && e.target.id === "arQ") { artistQ = e.target.value; render(); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
    if (e.target.id === "songTitle") { var b = document.querySelector('[data-a="sname"]'); if (b) b.click(); }
    if (e.target.id === "room") { var j = document.querySelector('[data-a="join"]'); if (j) j.click(); }
    var enterMap = { ucText: "ucDesc", ucGuess: "ucGuess", jo0: "joClue", jo1: "joClue", joGuess: "joGuess", drGuess: "drGuess", tpText: "tpText", emClue: "emClue", emGuess: "emGuess", flAns: "flAns" };
    if (enterMap[e.target.id]) { var eb = document.querySelector('[data-a="' + enterMap[e.target.id] + '"]'); if (eb) eb.click(); }
  });

  function onCard(id) {
    var c = S.hand.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    var myTurn = S.turnId === S.me && S.status === "playing";
    if (myTurn && S.stage === "discard" && !S.pending) {
      if (discardSel[id]) delete discardSel[id]; else discardSel[id] = 1;
      return render();
    }
    // 被音樂卡指定時點手上的閃、有人瀕死輪到你決定時點手上的桃：直接打出去（和畫面中間的按鈕一樣）
    var pd = S.pending;
    if (pd && pd.kind === "music" && pd.step === "respond" && pd.target === S.me) return c.type === "dodge" ? send({ t: "act", a: "dodge" }) : toast("現在可以出閃，或按「接受挑戰，去選歌」");
    if (pd && pd.kind === "dying" && pd.askId === S.me) return c.type === "peach" ? send({ t: "act", a: "peach" }) : toast("現在只能出桃，或按「不救」");
    if (!myTurn) return toast("還沒輪到你出牌");
    if (pd) return toast("請先完成目前的互動");
    if (c.type === "dodge") return toast("閃只能在被音樂卡指定時使用");
    if (c.type === "peach") return send({ t: "play", cardId: id });
    if (TARGETED[c.type]) {
      var opp = S.players.filter(function (p) { return p.alive && p.id !== S.me; });
      if (opp.length === 1) return send({ t: "play", cardId: id, target: opp[0].id });
      sel = sel === id ? null : id;
      return render();
    }
  }

  // 只在本機測試環境：直接結束目前這局（測「再玩一次」「回房間換遊戲」用）
  window.MK_TEST_END = function () {
    if (!host || !/localhost/.test(CFG.firebaseUrl || "")) return false;
    var r = host.room;
    if (r.mode === "telephone" && r.ms && r.ms.step !== "show") Room.modes.telephone.toShow(r); // 沒畫完就結束會沒有本子可以看
    r.clearTimer(); r.status = "ended"; r.winnerId = r.players[0].id; r.addLog("測試：直接結束");
    host.flush();
    return true;
  };
  // 給外掛的遊戲畫面用的小工具（src/bigui.js）
  window.MK_UI = {
    N: N, esc: esc, GI: GI, timerBar: timerBar, toast: function (t) { toast(t); }, render: function () { render(); },
    S: function () { return S; }, send: function (a, d) { var o = { t: "act", a: a }; for (var k in d || {}) o[k] = d[k]; send(o); },
  };
  // 只在本機測試環境：直接改主機上的房間狀態（e2e 用來快轉計時）
  window.MK_TEST_ROOM = function (fn) {
    if (!host || !/localhost/.test(CFG.firebaseUrl || "")) return null;
    var res = fn(host.room, Room.modes);
    host.flush();
    return res === undefined ? true : res;
  };
  window.MK_DEBUG = function () { return { host: host ? { stopped: host.stopped, timers: host.timers.length, kind: host.room && host.room.timerKind, songArtists: host.room && host.room.songs ? host.room.songs.map(function (x) { return x.artist; }) : null, songList: host.room && host.room.songs ? host.room.songs.map(function (x) { return x.artist + "|" + x.title + "|" + (x.year || 0); }) : null } : null, hostStarting: hostStarting, meta: meta, pid: session && session.pid }; };
  render();
  if (session) joinRoom(session.room, session.name, true);
})();
