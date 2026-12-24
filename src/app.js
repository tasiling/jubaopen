// 娛樂聚寶盆：遊戲畫面
(function () {
  var CFG = window.MK_CONFIG || {};
  // CFG.server：裁判在伺服器上（server/），這裡只收自己的畫面；沒有的話照舊用 Firebase，由房主的瀏覽器當裁判
  var ONLINE = !!CFG.server, fb = ONLINE ? new MKNet(CFG) : new FB(CFG.firebaseUrl, CFG.apiKey);
  // 封面圖載不到就拿掉（網頁的安全設定不允許把程式寫在 HTML 標籤裡，所以統一在這裡處理）
  document.addEventListener("error", function (e) { var t = e.target; if (t && t.tagName === "IMG" && t.hasAttribute("data-x")) t.remove(); }, true);
  var CARD = {
    music: ["音樂卡", "指定一位對手，五選一接唱"],
    dodge: ["閃", "被音樂卡指定時抵銷"],
    peach: ["桃", "回復 1 點血量，或救援瀕死者"],
    duel: ["兩軍對決", "輪流選歌演唱，先唱錯者失去血量"],
    grab: ["搶歌", "先搶到者演唱，對錯定勝負"],
    singer: ["歌手對決", "輪流唱同一位歌手的歌"]
  };
  var TARGETED = { music: 1, duel: 1, grab: 1, singer: 1 };
  var DIFF = { 1: "簡單", 2: "中等", 3: "困難" };
  // 玩法：名稱、說明、分組、最少人數、要不要曲庫、局數選項
  var MODES = {
    kill: { name: "音樂殺", group: "sing", min: 2, songs: true, desc: "卡牌對戰：打出音樂卡指定對手唱歌，唱錯即失去血量。" },
    relay: { name: "接歌", group: "sing", min: 1, songs: true, counts: [5, 10, 15, 20], label: "題數", unit: " 題", desc: "所有玩家一起聆聽一段原曲，片段停下後搶唱下一句，唱對即得分。" },
    keyword: { name: "關鍵字接唱", group: "sing", min: 1, songs: false, counts: [5, 10, 15], label: "題數", unit: " 題", variant: "race", desc: "搶答版：畫面出現一個字，搶先唱出含有這個字的歌，系統聽到即過關。" },
    kwchain: { name: "關鍵字接唱", group: "sing", min: 2, songs: false, counts: [3, 5, 7], label: "輪數", unit: " 輪", variant: "chain", hidden: true, desc: "接力版：每輪一個字，玩家輪流說出歌名、唱出含有這個字的歌詞；同一輪不能唱重複的歌，無法接唱即出局，最後留下的玩家得分。" },
    cards: { name: "歌卡比大小", group: "listen", min: 2, songs: true, counts: [5, 8, 10], label: "題數", unit: " 題", desc: "每人五張歌卡，依照題目（哪首最新、歌名最長、最適合分手時唱…）打出最符合的一張，比較數據或由玩家投票決定。" },
    emoji: { name: "Emoji 猜歌", group: "listen", min: 2, songs: true, counts: [1, 2, 3], label: "每人出題幾次", unit: " 次", desc: "出題者只能用表情符號形容歌名，其他玩家輸入歌名猜歌；40 秒後仍未猜到的玩家可以改用四選一（分數減半）。" },
    quiz: { name: "音樂快問快答", group: "listen", min: 1, songs: true, counts: [10, 15, 20], label: "題數", unit: " 題", desc: "由曲庫自動出四選一的題目：誰唱的、哪一年、哪部劇的歌、聽片段猜歌手、這句歌詞出自哪首。越快答對分數越高。" },
    fill: { name: "歌詞填空", group: "listen", min: 1, songs: true, counts: [10, 15], label: "題數", unit: " 題", desc: "真實歌詞挖空幾個字，輸入缺少的字；越後面挖空越多，最後 5 秒會出現四個選項。只出華語和英文歌。" },
    bingo: { name: "音樂賓果", group: "listen", min: 1, songs: true, counts: [1, 2, 10], countLabels: { 1: "一條線", 2: "兩條線", 10: "全滿" }, label: "勝利條件", unit: "", desc: "每人一張 4×4 的歌名賓果卡，播歌時不顯示歌名，聽出是哪首歌且卡上有這首歌時點選；點錯會鎖住一首歌的時間。" },
    big2: { name: "大老二", group: "poker", min: 1, max: 4, seats: [3, 4], songs: false, counts: [1, 3, 5], label: "局數", unit: " 局", desc: "台灣規則：3 最小，2 最大，花色黑桃＞紅心＞方塊＞梅花。牌型有單張、一對、順子、葫蘆、鐵支、同花順，鐵支和同花順可以壓過單張和一對。持有梅花 3 的玩家先出牌，最先出完手牌的玩家獲勝，其他玩家依剩餘張數支付分數。3 個位子時每人 17 張。" },
    sevens: { name: "牌七", group: "poker", min: 1, max: 4, seats: [2, 4], songs: false, counts: [1, 3, 5], label: "局數", unit: " 局", desc: "持有黑桃 7 的玩家先出牌。輪到你時，有可接的牌就必須打出（7 可以開新的一排，或接在上一張、下一張），沒有則蓋 1 張牌。牌出完後，蓋牌的點數即為扣分，扣分最少的玩家獲勝。" },
    fishing: { name: "撿紅點", group: "poker", min: 1, max: 4, seats: [2, 4], songs: false, counts: [1, 3, 5], label: "局數", unit: " 局", desc: "打出 1 張手牌吃海底的牌：A～9 湊成 10，10～K 須同點數。出牌後再翻開牌堆的 1 張牌，同樣可以吃就吃。紅色牌有分數（A 20、9～K 10、2～8 依點數），黑桃 A 30、梅花 A 40。分數與標準分比較，高於標準分即贏分。" },
    chinese: { name: "十三支", group: "poker", min: 1, max: 4, seats: [2, 4], songs: false, counts: [3, 5, 10], label: "局數", unit: " 局", desc: "13 張牌排成頭道 3 張、中道 5 張、尾道 5 張，須符合尾道 ≥ 中道 ≥ 頭道。與每位對手逐道比較大小，三道全贏稱為打槍（加倍），對所有玩家打槍稱為全壘打。可以使用自動排牌。" },
    holdem: { name: "德州撲克", group: "poker", min: 1, max: 8, seats: [2, 8], songs: false, counts: [10, 15, 25], label: "手數", unit: " 手", desc: "每人 1000 籌碼，盲注 10／20。以 2 張底牌加 5 張公牌組成最佳的 5 張牌，翻牌前、翻牌、轉牌、河牌各進行一輪下注：棄牌、過牌、跟注、加注或全下。進行完設定的手數後，籌碼最多的玩家獲勝。" },
    blackjack: { name: "21 點", group: "poker", min: 1, max: 7, songs: false, counts: [5, 8, 12], label: "局數", unit: " 局", desc: "與莊家比較誰接近 21 點，超過即爆牌。A 算 1 或 11，J/Q/K 算 10，起始 2 張即為 21 點稱為黑傑克，贏 1.5 倍；持有 2 張牌時可以加倍。莊家可以由電腦擔任，或由玩家輪流擔任。" },
    mjtw: { name: "台灣麻將", group: "mahjong", min: 1, max: 4, seats: [4, 4], songs: false, counts: [1, 2, 4], countLabels: { 1: "一圈", 2: "兩圈", 4: "四圈" }, label: "圈數", unit: "", desc: "台灣十六張：湊成五組加一對即可胡牌。可以吃（只能吃上家的牌）、碰、槓，摸到花牌須補花。胡牌依台數計算：底 50，每台 20，莊家與連莊另外加台；流局時莊家連莊。不足 4 位玩家時以電腦補位。" },
    mjjp: { name: "日本麻將", group: "mahjong", min: 1, max: 4, seats: [3, 4], songs: false, counts: [1, 2], countLabels: { 1: "東風戰", 2: "半莊戰" }, label: "長度", unit: "", desc: "日本立直麻將：四組加一對，而且至少須有一個「役」才能胡牌（門清聽牌時可以宣告立直）。有寶牌、裏寶牌、一發，打過的牌不能榮和（振聽）。每人 25000 點，依翻數和符數計算點數。3 個位子時為三麻：移除二到八萬、不能吃，每人 35000 點。" },
    tenhalf: { name: "10 點半", group: "poker", min: 1, max: 7, songs: false, counts: [5, 8, 12], label: "局數", unit: " 局", desc: "與莊家比較誰接近十點半，J/Q/K 算半點，超過即爆牌。第一張為暗牌。十點半贏 2 倍、五小（5 張未爆牌）3 倍、人五小 5 倍，平手由莊家獲勝。莊家可以由電腦擔任，或由玩家輪流擔任。" },
    abraca: { name: "出包魔法師", group: "cards", min: 2, max: 5, songs: false, desc: "每位玩家面前有 5 顆咒語石，其他人都看得到，只有自己看不到。玩家在自己的回合宣告一個咒語（1～8 號），面前有該咒語石即施放成功，可以繼續宣告相同或更大的號碼；宣告錯誤失去 1 點生命（宣告古代巨龍錯誤須擲骰失去生命）。打倒對手得 3 分、其他存活玩家得 1 分；一次用完咒語石也得 3 分。最先達到 8 分的玩家獲勝。" },
    clues13: { name: "13道線索", group: "cards", min: 2, max: 6, songs: false, desc: "每位玩家選擇人物、地點、兇器各 1 張交給下一位玩家作為案件；你看得到其他人的案件，但看不到自己的。向其他玩家提問（例如「你看到幾張紅色？」「幾位女性？」）、查看線人牌，推理出自己的 3 張牌，最先指控正確的玩家獲勝。被提問越多次的玩家，下回合的行動越多。" },
    mystery: { name: "眾說紛雲", group: "cards", min: 1, max: 8, songs: false, alt: "各自調查", desc: "各自調查：推理案件。四位客人、四件物件，找出兇手、動機、物件和案發地點。所有玩家調查同一個案件、各自取得線索，花費越少、指控越準確，評級越高。每局都是新案件。" },
    mytrade: { name: "眾說紛雲", group: "cards", min: 1, max: 6, seats: [2, 6], songs: false, alt: "交換線索", hidden: true, desc: "交換線索：線索分散在每位玩家手上。玩家輪流詢問，以自己的線索與其他玩家交換，最先破案的玩家獲勝。" },
    cheaty: { name: "詐賭巫師", group: "cards", min: 3, max: 6, songs: false, desc: "5 隻鬥士登上擂台。玩家先秘密押注（押 1 隻得 2 倍獎金、2 隻得 1 倍、3 隻得一半），再輪流把法術放在鬥士身上，協助自己押注的鬥士獲勝、阻撓其他人押注的鬥士。鬥士身上的魔力超過裁判上限時，法術會被驅散或鬥士直接出場。3 輪結束後，金幣最多的玩家獲勝。" },
    quacks: { name: "古堡庸醫", group: "cards", min: 2, max: 4, songs: false, desc: "所有玩家同時從自己的袋中逐顆抽取材料放入鍋中，前進越遠取得越多金幣和分數；但白色櫻桃炸彈總和超過 7 即爆鍋。回合結束時使用金幣購買更好的材料放入袋中，紅寶石可以讓起點前進或裝滿藥瓶。9 回合結束後分數最高的玩家獲勝。" },
    phantom: { name: "幽靈筆跡", group: "cards", min: 2, max: 8, songs: false, desc: "幽靈心中想著一個物品，靈媒交出 2 張題目卡（例如「如果它是動物，會是什麼？」），幽靈選擇一題，逐字寫出答案，靈媒覺得懂了即可喊停；寫得太多，對手也看得到。4 人以上分兩隊搶答，2～3 人為合作模式。8 回合內猜中物品即獲勝。" },
    masq: { name: "化妝舞會", group: "talk", min: 3, max: 8, songs: false, desc: "每位玩家持有 6 枚金幣與 1 張面具。開場時記住所有面具，蓋上後開始交換。輪到你時可以交換（或假裝交換）面具、查看自己的面具，或宣告「我是國王」以使用能力；有玩家質疑時全部翻開，說謊的玩家支付 1 枚金幣。最先達到 13 枚金幣的玩家獲勝。" },
    brew: { name: "魔女的佳釀", group: "cards", min: 3, max: 5, songs: false, desc: "每回合從 12 張角色牌選擇 5 張。起始玩家宣告「我是女巫」，手牌有相同角色的玩家必須回應：宣告「我才是女巫！」搶奪，或宣告「就這樣吧」讓出並取得較小的效果。蒐集材料購買鍋子得分，第 4 隻烏鴉出現後計分。" },
    muffin: { name: "吸爆鬆餅", group: "cards", min: 2, max: 6, songs: false, desc: "Muffin Time 網路版：每位玩家 3 張，在自己的回合可以先蓋上陷阱，再抽取 1 張或打出行動牌；其他玩家出牌時可以使用反制牌反制。手牌剛好 10 張即進入鬆餅時間，保持到自己的下一回合即獲勝。" },
    nimmt: { name: "誰是牛頭王", group: "cards", min: 2, songs: false, counts: [1, 3, 66], countLabels: { 1: "打 1 局", 3: "打 3 局", 66: "到 66 頭牛" }, label: "局數", unit: "", desc: "所有玩家同時打出 1 張數字牌，依大小排入四列，放到第六張的玩家須收取整列；比每列都小的牌須自行選擇一列收取。牛頭最少的玩家獲勝。" },
    roach: { name: "蟑螂撲克", group: "talk", min: 2, songs: false, desc: "將 1 張動物牌蓋著交給其他玩家，並宣稱它是什麼動物。收到牌的玩家猜測真假，或查看後再傳給其他玩家。同一種動物收取 4 張的玩家落敗。" },
    letter: { name: "情書", group: "cards", min: 2, max: 8, songs: false, counts: [2, 3, 4], label: "要拿到幾個信物", unit: " 個", desc: "每位玩家手上只有一張牌，輪到時抽取一張再打出一張：衛兵猜牌、神父查看、男爵比大小、侍女保護、王子重抽、國王換牌。最後留在場上或手牌最大的玩家取得信物。普通版 2～4 人；豪華版共 32 張，新增小丑、刺客、樞機主教、主教等十種角色，2～8 人。" },
    liarbar: { name: "騙子酒吧", group: "talk", min: 2, songs: false, desc: "每輪一張桌牌（K、Q 或 A），玩家蓋牌並宣稱「這些都是桌牌」，下一位玩家可以喊騙子翻開牌。說謊被抓或抓錯的玩家須對自己開槍，六發中只有一發子彈，最後存活的玩家獲勝。" },
    uno: { name: "UNO", group: "cards", min: 2, songs: false, counts: [1, 3, 5], label: "局數", unit: " 局", desc: "同顏色、同數字或同符號即可打出，有禁止、迴轉、+2、萬用 +4（可以選擇是否疊加）；剩 1 張時須點選「UNO!」，被抓到時罰抽 2 張。" },
    halli: { name: "德國心臟病", group: "cards", min: 2, songs: false, counts: [3, 5, 8], label: "遊戲時間", unit: " 分鐘", desc: "玩家輪流翻開水果牌，桌上同一種水果剛好 5 個時搶先按鈴，最快的玩家收取桌上的牌；按錯時須支付每位玩家 1 張。考驗翻牌後的反應速度。" },
    dice: { name: "吹牛骰", group: "talk", min: 2, songs: false, counts: [3, 4, 5], label: "每人骰子數", unit: " 顆", desc: "每位玩家只看得到自己的骰子，輪流喊「幾個幾」，不相信即可開骰。一點萬用，落敗者失去 1 顆骰子。" },
    guess: { name: "猜歌", group: "listen", min: 1, songs: true, counts: [5, 10, 15, 20], label: "題數", unit: " 題", desc: "聆聽一小段原曲，從選項中猜出是哪首歌，越快答對分數越高。" },
    timeline: { name: "年代排排站", group: "listen", min: 1, songs: true, counts: [5, 8, 10], label: "排滿幾首獲勝", unit: " 首", desc: "聆聽歌曲判斷年代，將歌曲排入自己的時間軸；排錯時，其他玩家可以支付代幣搶奪。" },
    hum: { name: "哼唱猜歌", group: "listen", min: 2, songs: true, counts: [1, 2, 3], label: "每人哼幾次", unit: " 次", desc: "輪到的玩家只能哼唱（或用抽到的注音演唱），其他玩家從選項中猜是哪首歌，公布答案時會播放原曲。" },
    draw: { name: "你畫我猜", group: "draw", min: 2, songs: "maybe", counts: [1, 2, 3], label: "每人畫幾次", unit: " 次", desc: "輪到的玩家在手機上畫圖，其他玩家即時看到筆畫，輸入答案搶答。" },
    telephone: { name: "傳情畫意", group: "draw", min: 3, songs: "maybe", desc: "畫圖與猜字輪流傳遞，最後一起查看題目如何變得面目全非。" },
    undercover: { name: "誰是臥底", group: "talk", min: 3, songs: false, counts: [3, 5, 7], label: "局數", unit: " 局", desc: "所有玩家拿到相同的詞，只有臥底的詞不同。玩家輪流描述，並透過投票找出臥底。" },
    fengsheng: { name: "風聲", group: "talk", min: 1, max: 7, seats: [3, 7], songs: false, desc: "每位玩家擁有一個祕密身分：潛伏戰線（紅）、軍情處（藍）或神秘人。玩家輪流傳出情報，情報傳到誰面前，由該玩家決定是否接收；並以試探、鎖定、截獲、識破等功能牌互相攻防。同陣營有玩家接收 3 張自己顏色的情報即獲勝，接收 3 張假情報的玩家死亡。每位玩家選擇一個角色，擁有隨時可用的技能，以及須累積膽量才能使用的絕招；人數不足時可以加入電腦玩家。" },
    evolution: { name: "演化論", group: "cards", min: 1, max: 6, seats: [2, 6], songs: false, desc: "經營自己的物種：從 20 種特性中搭配（搶食、保護色、擬態、毒腺、肉食…），成長、繁衍，在水源區爭取植物，肉食動物還能獵捕其他玩家的物種。吃到的食物、族群數與特性數合計，分數最高的玩家獲勝。人數不足時可以加入電腦玩家。" },
    splendor: { name: "璀璨寶石", group: "cards", min: 1, max: 4, seats: [2, 4], songs: false, desc: "扮演寶石商人：取得寶石、購買發展卡（每張發展卡都提供永久的寶石折扣），條件達成時貴族會來訪。有玩家達到 15 分時，本輪結束後總分最高者獲勝。人數不足時可以加入電腦玩家。" },
    azul: { name: "花磚物語", group: "cards", min: 1, max: 4, seats: [2, 4], songs: false, desc: "玩家輪流從工坊取得同一種顏色的磁磚，排滿準備區的一行後貼到自己的牆上，與周圍相連的磚越多，分數越高；取得過多而掉到地板會扣分。人數不足時可以加入電腦玩家。" },
    modernart: { name: "現代藝術", group: "cards", min: 1, max: 5, seats: [3, 5], songs: false, desc: "扮演藝術品商人：輪流拍賣五位畫家的作品（公開喊價、輪流出價、暗標、定價、雙拍），回合結束時越熱門的畫家每幅價值越高，買到的畫賣給銀行。四個回合後金錢最多的玩家獲勝。人數不足時可以加入電腦玩家。" },
    boss: { name: "我是大老闆", group: "cards", min: 1, max: 6, seats: [3, 6], songs: false, desc: "談判遊戲：錢幣停在哪一筆生意，你就能擔任老闆湊齊需要的投資家族，與提供家族的玩家談妥股份分配。所有玩家可用影響卡攪局：派家族去旅行、打出家族卡頂替、搶奪投資人，或大喊「我是大老闆」搶走生意。金錢最多的玩家獲勝。人數不足時可以加入電腦玩家。" },
    island: { name: "禁制之島", group: "cards", min: 1, max: 4, songs: false, coop: true, desc: "合作遊戲：島嶼正在下沉。所有玩家扮演不同專長的探險家，補強淹水的地、交換寶物卡，取得四件寶物後全員回到降落場搭直升機離開。一位玩家也可以操作多個角色。" },
    pandemic: { name: "瘟疫危機", group: "cards", min: 1, max: 4, songs: false, coop: true, desc: "合作遊戲：四種疾病在世界各地擴散。所有玩家扮演醫生、科學家、調度員等專家，搭飛機前往各地治療、建造研究站、收集同色城市卡研發解藥；爆發次數過多或方塊用完即失敗。一位玩家也可以操作多個角色。" },
    justone: { name: "一字提示", group: "talk", min: 3, songs: false, counts: [7, 10, 13], label: "卡片張數", unit: " 張", desc: "所有玩家同一隊，各寫一個詞作為提示讓猜題者猜詞；與他人重複的提示會被抵消。" }
  };
  var MODE_NAME = {}, MODE_DESC = {};
  Object.keys(MODES).forEach(function (k) { MODE_NAME[k] = MODES[k].name; MODE_DESC[k] = MODES[k].desc; });
  var GROUPS = [["sing", "開口唱", "🎤"], ["listen", "聽歌猜歌", "🎧"], ["draw", "畫畫", "🎨"], ["talk", "推理嘴砲", "🕵️"], ["cards", "卡牌桌遊", "🃏"], ["poker", "撲克牌", "🂡"], ["mahjong", "麻將", "🀄"]];
  function GI(m, cls) { return window.MK_ICON ? window.MK_ICON(m, cls) : ""; } // 小圖示（icons.js）
  var GAME_COUNT = Object.keys(MODES).filter(function (m) { return !MODES[m].hidden; }).length;
  function modeUsesSongs(m, st) { var s = MODES[m].songs; return s === "maybe" ? !!(st && st.drawSource === "songs") : !!s; }
  function modeSeg(action, cur) {
    return GROUPS.map(function (g) {
      return '<div class="muted small-t">' + g[1] + '</div><div class="seg wrap">' + Object.keys(MODES).filter(function (m) { return MODES[m].group === g[0] && !MODES[m].hidden; }).map(function (m) {
        var on = cur === m || (m === "keyword" && cur === "kwchain") || (m === "mystery" && cur === "mytrade");
        return '<button data-a="' + action + '" data-v="' + m + '" class="' + (on ? "on" : "") + '">' + MODES[m].name + "</button>";
      }).join("") + "</div>";
    }).join("");
  }
  var OWN_LISTS = { mermaid: 1 }; // 自家音檔做的專屬歌單（不分語言）
  var THEMES = [["hot", "熱門金曲"], ["ktv", "KTV 熱門點歌"], ["new", "新歌排行"], ["douyin", "抖音熱歌"], ["drama", "偶像劇・台劇"], ["cdrama", "陸劇・古裝・港劇"], ["movie", "電影主題曲"], ["kdrama", "韓劇 OST"], ["jdrama", "日劇"], ["anime", "動漫"], ["disney", "迪士尼・動畫電影"], ["kids", "兒歌"], ["folk", "校園民歌"], ["mermaid", "真珠美人魚"]];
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
  var nxNow = false; // 現在畫的是共用外框的遊戲（每次 render 更新）：頭像已經是機器人，名字前面不用再放機器人圖示
  function N(id) { var p = P(id); if (p) return esc(p.name); var nm = S && S.party && S.party.names && S.party.names[id]; return nm ? esc(nxNow ? noBot(nm) : nm) : "?"; }
  function noBot(t) { return String(t).replace(/🤖\s*/g, ""); }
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
    // 重新整理後的第一下：這首歌已經準備好了，直接用它解鎖（換成無聲檔的話，這首就聽不到了）
    if (nowClip && clipKey === nowClip.key && nowClip.loaded) {
      if (nowClip.started) return startClip(nowClip.c, nowClip.key);
      var nc = nowClip;
      audio.muted = true;
      try { var q = audio.play(); if (q && q.then) q.then(function () { if (!nc.started) audio.pause(); }, function () {}).then(function () { audio.muted = false; }); } catch (e) { audio.muted = false; }
      return;
    }
    try { audio.src = SILENT; var p = audio.play(); if (p && p.then) p.then(function () { audio.pause(); }).catch(function () {}); } catch (e) {}
  }
  function stopClip() { clipTimers.forEach(clearTimeout); clipTimers = []; blocked = null; clipBad = null; nowClip = null; try { audio.pause(); } catch (e) {} }

  // ── 原曲先整段下載到手機裡再播：播的時候不用等網路，失敗會自動重試 ──
  var clips = {}, clipOrder = [], noCors = {}, nowClip = null, clipBad = null;
  function clipErr(why) { var e = new Error("原曲載不到"); e.why = why; return e; }
  function waitMs(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function loadClip(url) {
    var it = clips[url];
    if (it) return it.p;
    it = clips[url] = { src: "", direct: "", blob: false };
    clipOrder.push(url);
    while (clipOrder.length > 8) {
      var k = clipOrder[0] === url || (clips[clipOrder[0]] && clips[clipOrder[0]].src === audio.src) ? 1 : 0, old = clips[clipOrder[k]];
      if (old && old.blob) try { URL.revokeObjectURL(old.src); } catch (e) {}
      delete clips[clipOrder[k]]; clipOrder.splice(k, 1);
    }
    it.p = tryClip(url, 0).then(function (r) { it.src = r.src; it.direct = r.direct; it.blob = r.blob; return it.src; }, function (e) {
      if (clips[url] === it) { delete clips[url]; clipOrder.splice(clipOrder.indexOf(url), 1); }
      throw e;
    });
    return it.p;
  }
  function tryClip(url, n) {
    var dz = String(url).indexOf("dz:") === 0, linked = false;
    // Deezer 的歌存的是編號（dz:…），下載前才換成新的試聽連結
    return mkResolveAudio(url).then(function (u) { linked = true; return fetchClip(u); }).catch(function (e) {
      if (n >= 2 || (e.why === "gone" && !(dz && linked && !n))) throw e.why ? e : clipErr("net");
      if (dz) delete mkDzCache[String(url).slice(3)]; // 連結可能過期了，換一個新的再試
      return waitMs(n ? 1500 : 400).then(function () { return tryClip(url, n + 1); });
    });
  }
  function fetchClip(u) {
    var host = String(u).split("/")[2] || "";
    if (/^(data|blob):/.test(u) || !window.fetch || !window.AbortController || noCors[host] > 1) return probeClip(u);
    var ctrl = new AbortController(), late = false, t = setTimeout(function () { late = true; ctrl.abort(); }, 8000);
    return fetch(u, { signal: ctrl.signal, credentials: "omit" }).then(function (r) {
      if (!r.ok) throw clipErr(r.status >= 500 || r.status === 429 ? "net" : "gone");
      return r.arrayBuffer();
    }).then(function (buf) {
      clearTimeout(t);
      if (buf.byteLength < 1000) throw clipErr("gone");
      return { src: URL.createObjectURL(new Blob([buf], { type: /\.mp3(\?|$)/i.test(u) ? "audio/mpeg" : "audio/mp4" })), direct: u, blob: true };
    }).catch(function (e) {
      clearTimeout(t);
      if (e.why) throw e;
      if (late) throw clipErr("net");
      // 網路斷了一下，或是對方不准網頁直接下載：改讓播放器自己載載看
      return probeClip(u).then(function (r) { noCors[host] = (noCors[host] || 0) + 1; return r; });
    });
  }
  function probeClip(u) {
    if (/^(data|blob):/.test(u)) return Promise.resolve({ src: u, direct: u, blob: false });
    return new Promise(function (ok, no) {
      var a = document.createElement("audio"), t = setTimeout(function () { end(ok, { src: u, direct: u, blob: false }); }, IS_IOS ? 2500 : 6000);
      function end(f, v) { clearTimeout(t); a.onloadedmetadata = a.onerror = null; f(v); }
      a.preload = "auto"; a.muted = true;
      a.onloadedmetadata = function () { end(ok, { src: u, direct: u, blob: false }); };
      a.onerror = function () { end(no, clipErr("net")); };
      a.src = u;
      try { a.load(); } catch (e) {}
    });
  }
  // 告訴房主「這首載好了／載不到」，大家都好了才會開始播；下一首也先偷偷載
  var gateTold = "", nextTold = {};
  function syncGate() {
    var G = S && S.gate, c = currentClip();
    if (!G) return;
    if (G.id && c && gateTold !== G.id) {
      var gid = gateTold = G.id;
      loadClip(c.url).then(function () { send({ t: "clip", id: gid, ok: true }); }, function (e) { send({ t: "clip", id: gid, ok: false, why: e.why || "net" }); });
    }
    if (G.nu) loadClip(G.nu).catch(function (e) {
      if (e.why !== "gone" || nextTold[G.nx]) return; // 只是網路慢的話，輪到那首時會再試
      nextTold[G.nx] = 1;
      send({ t: "clip", nx: G.nx, ok: false, why: "gone" });
    });
  }

  // ── 音量、聲音測試、被瀏覽器擋住時的補救 ──
  var IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var vol = 0.7, volOpen = false, blocked = null, toneUrl = null;
  try { var sv = parseFloat(localStorage.getItem("mk_vol")); if (sv >= 0 && sv <= 1) vol = sv; } catch (e) {}
  audio.volume = vol;
  audio.addEventListener("error", function () {
    var src = audio.src || "", nc = nowClip;
    if (!src || src.indexOf("data:") === 0) return;
    // 有些手機放不了下載好的檔：改直接播網址
    for (var u in clips) if (clips[u].blob && clips[u].src === src) {
      clips[u].blob = false; clips[u].src = clips[u].direct;
      audio.src = clips[u].direct;
      try { audio.load(); } catch (e) {}
      if (nc && clipKey === nc.key && nc.started) startClip(nc.c, nc.key);
      return;
    }
    localLoad = "";
    if (nc && clipKey === nc.key) { clipBad = nc.key; render(); } else toast("原曲載入失敗，可能是網路不穩");
  });
  // 手機鎖屏、切到別的 App 再回來：這首還沒播完就接著播
  document.addEventListener("visibilitychange", function () {
    var nc = nowClip;
    if (document.visibilityState === "visible" && nc && clipKey === nc.key && nc.started && !nc.over && audio.paused && !blocked) startClip(nc.c, nc.key);
  });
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
    return c ? '<p style="text-align:center"><button class="btn small" data-a="ansReplay">' + '再聽一次原曲</button></p>' : "";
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
    if (c.at - fb.now() + (c.to - c.from) * 1000 < 300) return;
    var nc = nowClip = { c: c, key: key, loaded: false, started: false, over: false };
    loadClip(c.url).then(function (src) {
      if (clipKey !== key || nowClip !== nc) return;
      if (audio.src !== src) { audio.src = src; try { audio.load(); } catch (e) {} }
      nc.loaded = true;
      clipTimers.push(setTimeout(function () { startClip(c, key); }, Math.max(0, c.at - fb.now())));
    }, function () {
      if (clipKey !== key) return;
      clipBad = key;
      render();
    });
  }
  function startClip(c, key) {
    var nc = nowClip;
    if (!nc || nc.key !== key || clipKey !== key) return;
    var dur = c.to - c.from, late = Math.max(0, fb.now() - c.at) / 1000;
    if (late > 1.2) late = 0; // 太晚才載好、才按播放：從頭播，不要只聽到尾巴
    var want = c.from + late, began = Date.now();
    nc.started = true; nc.over = false; blocked = null;
    audio.muted = false;
    function seek() { if (clipKey === key && Math.abs(audio.currentTime - want) > 0.3) try { audio.currentTime = want; } catch (e) {} }
    if (audio.readyState >= 1) seek(); else audio.addEventListener("loadedmetadata", seek, { once: true });
    function stuck() { if (clipKey !== key || nowClip !== nc || blocked) return; blocked = { c: c, key: key }; render(); }
    // 有些手機要先呼叫播放才肯載入，所以不等載入完成就先按播放
    var p = null;
    try { p = audio.play(); } catch (e) {}
    if (p && p.catch) p.catch(function (e) { if (!e || e.name !== "AbortError") stuck(); });
    clipTimers.push(setTimeout(function () { if (clipKey !== key) return; nc.over = true; try { audio.pause(); } catch (e) {} if (blocked) { blocked = null; render(); } }, Math.max(0, dur - late) * 1000));
    // 兩秒半後還是沒在播（沒有錯誤訊息的那種）：請他點一下
    clipTimers.push(setTimeout(function () { if (clipKey === key && nowClip === nc && Date.now() - began > 2000 && (audio.paused || audio.readyState < 2)) stuck(); }, 2500));
  }

  // ── 連線 ──
  // 換了一局：清掉上一局留在畫面上的選取和記錄（很多是用「第幾張、第幾輪」當記號，新的一局會重複）
  var curGid = null, leaveAsk = "", joinAt = 0; // joinAt：這次加入房間的時間
  function newGame(gid) {
    curGid = gid; leaveAsk = "";
    hgSeen = {}; hgRang = {}; hgGo = null; hgBellHeard = 0; lbHeardShot = 0; unoWild = null; bgSwapMode = false; diceSel = null; tlOpt = null;
    lbSelKey = ckKey = mfKey = mqKey = cmKey = phKey = mjKey = b2Key = fsKey = cpKey = null;
    cmBet = [];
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
      if (v.rejected) { if (!(v.notice && v.notice.seq < joinAt - 300)) leaveRoom(true); return; } // 重新加入之前的「被移出」不算
      viewTick++;
      if ((v.gid || "") !== curGid) newGame(v.gid || "");
      MK_END_UI.receive(S, v, applyView);
    }));
    function applyView(v) {
      var prevS = S;
      S = v;
      if (S.status !== "playing") { sel = null; discardSel = {}; }
      if (sel && !(S.hand || []).some(function (c) { return c.id === sel; })) sel = null;
      if (S.stage !== "discard" || S.turnId !== S.me) discardSel = {};
      checkBanner(); checkResult(); syncRecording(); syncClip(); syncGate(); render();
      if (window.MK_FLOW) MK_FLOW.state(prevS); // src/flow.js：開場載入、輪到你、遊戲結束的過場
    }
    clearInterval(beat);
    if (ONLINE) return; // 誰在線上、誰是房主都由伺服器管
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

  // 自己開過的房間，超過一天沒人用就從資料庫刪掉，暱稱和牌局不會一直留著
  function sweepRooms(now) {
    var old = [];
    try { old = JSON.parse(localStorage.getItem("mk_rooms") || "[]"); } catch (e) {}
    if (!Array.isArray(old)) old = [];
    function save() { try { localStorage.setItem("mk_rooms", JSON.stringify(old.slice(-30))); } catch (e) {} }
    old = old.filter(function (c) { return c !== now; }).concat([now]); save();
    old.slice(0, -1).forEach(function (c) {
      function drop() { old = old.filter(function (x) { return x !== c; }); save(); }
      fb.get("rooms/" + c + "/meta").then(function (m) {
        if (!m) return drop();
        if (fb.now() - (m.hb || 0) > 25 * 3600 * 1000) return fb.del("rooms/" + c).then(drop);
      }).catch(function () {});
    });
  }
  function enterRoom(code, name) {
    return fb.enter(code, { name: name, av: MK_AV.mine() }).then(function (r) {
      session = { room: code, pid: r.pid, name: name };
      saveSession(); joinAt = 0; attach(); MK_HALL.noInvite();
    });
  }
  // 查歌手名字、整理歌手名單：只有選歌的房主用得到，在自己的瀏覽器做
  var libTool = null;
  function songTool() { return host || (ONLINE && S && S.hostId === S.me ? libTool || (libTool = new MKHost(fb, "", "")) : null); }
  if (ONLINE) {
    fb.onGone = function (e) { toast(e.message); leaveRoom(true); };
    fb.onLink = function (on, text) {
      var el = document.getElementById("mkLink");
      if (on || !text) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement("div"); el.id = "mkLink"; el.setAttribute("role", "status"); document.body.appendChild(el); }
      el.textContent = text;
    };
  }
  function createRoom(name, mode, demo) {
    if (ONLINE) {
      busy = true; render();
      var pace = ""; try { pace = localStorage.getItem("mk_botPace") || ""; } catch (e) {}
      return fb.create({ name: name, mode: mode, demo: demo, av: MK_AV.mine(), pace: pace }).then(function (r) { return enterRoom(r.code, name); })
        .catch(function (e) { toast("開房失敗：" + e.message); session = null; }).then(function () { busy = false; render(); });
    }
    if (!CFG.firebaseUrl) return toast("還沒設定 Firebase（config.js）");
    busy = true; render();
    var pid, code, len = 6; // 房號六位數，外人很難猜中
    function tryCode(n) {
      code = String(Math.floor((1 + Math.random() * 9) * Math.pow(10, len - 1)));
      return fb.get("rooms/" + code + "/meta").then(function (m) {
        if (m && fb.now() - (m.hb || 0) < 6 * 3600 * 1000 && n < 10) return tryCode(n + 1);
      }, function (e) {
        // 資料庫還在用舊規則（只收四位數房號）：先開四位數的，發布新規則後就不會走到這裡
        if (len === 6 && /沒有權限/.test(e.message)) { len = 4; return tryCode(n); }
        throw e;
      });
    }
    fb.signInGuest(CFG).then(function (uid) { pid = uid || rid(10); return fb.syncClock(pid); }).then(function () { return tryCode(0); }).then(function () {
      return fb.put("rooms/" + code, { meta: { host: pid, hb: FB.SV, created: FB.SV }, players: (function () { var o = {}; o[pid] = { name: name, joined: FB.SV, seen: FB.SV }; return o; })() });
    }).then(function () {
      session = { room: code, pid: pid, name: name };
      saveSession();
      sweepRooms(code);
      host = new MKHost(fb, code, pid);
      return host.init({ name: name, mode: mode, demo: demo, av: MK_AV.mine() });
    }).then(function () { attach(); }).catch(function (e) { toast("開房失敗：" + e.message); session = null; })
      .then(function () { busy = false; render(); });
  }

  function joinRoom(code, name, quiet) {
    if (ONLINE) {
      busy = true; render();
      return enterRoom(code, name).catch(function (e) { if (!quiet || !e.gone) toast(e.message); clearSession(); MK_HALL.noInvite(); }).then(function () { busy = false; render(); });
    }
    if (!CFG.firebaseUrl) return toast("還沒設定 Firebase（config.js）");
    busy = true; render();
    // 中途離開過這間房：用原來的身分回到自己的座位
    var was = null;
    try { was = JSON.parse(localStorage.getItem("mk_left") || "null"); } catch (e) {}
    var reuse = session && session.room === code ? session.pid : was && was.room === code && Date.now() - was.at < 6 * 3600 * 1000 ? was.pid : null;
    var pid;
    fb.signInGuest(CFG).then(function (uid) { pid = uid || reuse || rid(10); return fb.syncClock(pid); }).then(function () { return fb.get("rooms/" + code + "/meta"); }).then(function (m) {
      if (!m) throw new Error("找不到這個房間，請確認房號");
      return fb.get("rooms/" + code + "/players/" + pid);
    }).then(function (old) {
      joinAt = old ? 0 : fb.now();
      if (old) return fb.patch("rooms/" + code + "/players/" + pid, { seen: FB.SV, name: old.name || name });
      // 同一台裝置的代號是固定的：先清掉上次在這間房留下的畫面（例如被移出房間），再重新加入
      return fb.del("rooms/" + code + "/view/" + pid).catch(function () {}).then(function () {
        return fb.put("rooms/" + code + "/players/" + pid, { name: name, joined: FB.SV, seen: FB.SV });
      });
    }).then(function () {
      session = { room: code, pid: pid, name: name };
      saveSession();
      attach();
      send({ t: "join", name: name, av: MK_AV.mine() });
      MK_HALL.noInvite();
    }).catch(function (e) {
      if (!quiet) toast(e.message);
      if (/找不到這個房間/.test(e.message)) { clearSession(); MK_HALL.noInvite(); }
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
    if (ONLINE) fb.leave();
    stopClip();
    clearSession();
    leaveAsk = ""; curGid = null;
    MK_END_UI.clear();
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
      el.innerHTML = emo('<div class="big ' + S.phase + (String(b.text || "").length > 5 ? " long" : "") + '">' + esc(noBot(b.text)) + '</div><div class="small">' + esc(noBot(b.sub || "")) + "</div>");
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
    "🔊": "speaker", "🎤": "mic", "🎧": "headphones", "🎵": "note", "👑": "crown", "🤖": "robot", "▶": "play", "🪙": "coin", "💌": "letter", "🧁": "pancake", "🔫": "boom", "🃏": "cards", "🎲": "dice",
    "⚀": "d1", "⚁": "d2", "⚂": "d3", "⚃": "d4", "⚄": "d5", "⚅": "d6", "✅": "check", "⚠": "warn", "📖": "book", "💡": "bulb", "🏆": "=trophy", "🔍": "magnifier", "⭐": "star", "☀": "sun", "🌙": "moon", "✨": "sparkles", "🔮": "wand",
    "🍓": "+strawberry", "🍌": "+banana", "🍇": "+grape", "🍊": "+orange", "🪳": "+cockroach", "🐌": "+snail", "🪰": "+fly", "🐸": "+frog", "🦂": "+scorpion", "🐞": "+bug", "🦇": "+bat", "🕷": "+spider", // ＋：彩繪圖片 neon/img/c-…
  };
  var EMO_RE = new RegExp("(?:" + Object.keys(EMO_MAP).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")️?", "g");
  function emoIcon(m) {
    var k = EMO_MAP[m.replace(/️/g, "")];
    if (!k) return m;
    if (k.charAt(0) === "+") return '<img class="ic e" src="' + NXI("c-" + k.slice(1)) + '" alt="" draggable="false">';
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
    var packing = false;
    if (session && S) { packLoad(S.mode); packing = S.status !== "lobby" && !packOk(S.mode); }
    nxNow = packing || nxOn();
    if (!session || !S) html = homeView();
    else if (S.status === "lobby") html = lobbyView();
    else if (packing) html = packView();
    else if (S.status === "intro") html = ownIntro() ? ownIntro().intro() : MODES[S.mode].alt ? caseIntro() : introView();
    else html = gameView();
    if (newVer) html = '<div class="update-bar"><span>✨ 網站有新版本了</span><button class="btn small primary" data-a="reloadApp">更新</button></div>' + html;
    // 整頁畫面的樣式開關：skin 掛在 html（出包魔法師），cls 掛在 body（13道線索 cl-on、古堡庸醫 qk-on、情書 lt-on、詐賭巫師 cmx-on），都沒寫就是魔女的佳釀的 bw-on
    var next = document.createElement("div"), own = session && S ? fullView() || ownIntro() : null, fvCls = own && !own.skin ? own.cls || "bw-on" : "";
    setSkin(own);
    // 等待室沿用大廳樣式，片頭、交換線索與結算才使用案件主題。
    var caseUI = session && S && S.status !== "lobby" && !own && !packing && (S.mode === "mystery" || S.mode === "mytrade");
    // 每個場景用自己的背景圖；不公開的五人測試場景沿用宅邸。之後新增、還沒有主題圖的場景維持原本的紫色
    var scene = caseUI && (!S.party ? S.caseScene : S.party.theme || S.caseScene), art = { manor: "manor", train: "train", five: "manor", cruise: "cruise", island: "island" }[scene || "manor"];
    if (caseUI && art) document.body.dataset.caseScene = art;
    else delete document.body.dataset.caseScene;
    var hallOn = !session || !S || S.status === "lobby";
    document.documentElement.classList.toggle("hall-on", hallOn);
    document.documentElement.classList.toggle("nx-on", nxNow);
    document.body.classList.toggle("hl-lock", hallOn ? MK_HALL.locked() || !!(S && volOpen) : nxNow && !!(nxSheet || rulesOpen || volOpen || leaveAsk));
    if (fvCls !== fvOn) { if (fvOn) document.body.classList.remove(fvOn); if (fvCls) document.body.classList.add(fvCls); fvOn = fvCls; window.scrollTo(0, 0); }
    // 內容和上一次一模一樣（中間也沒有人按過）：畫面不用重做，手機比較省電也比較順
    var same = (nxNow || hallOn) && html === lastHtml; lastHtml = html;
    if (!same) {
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
    }
    mountPad();
    tick();
    // 換畫面（等待室 → 片頭 → 遊戲）時回到最上面，不然會停在剛剛按「開始」的位置，一進遊戲就看到一半
    var ph = !session || !S ? "home" : S.status === "ended" ? lastPh : (S.status === "lobby" ? "lobby" : S.status + "|" + (S.gid || ""));
    if (ph !== lastPh) { lastPh = ph; window.scrollTo(0, 0); if (hallOn) MK_HALL.reset(); }
    turnTipSoon();
    if (own && own.after) own.after();
    if (window.MK_FLOW) MK_FLOW.rendered();
  }
  var lastPh = "home", fvOn = "", lastHtml = "";
  // 輪到我、可是能按的東西都在畫面外：浮出「輪到你了」，點一下捲過去
  var tipWait = false, TIP_SKIP = /^(volToggle|rulesToggle|rulesJump|leave|leaveNo|leaveYes|abort|abortYes|reloadApp|ansReplay|replay|soundTest|soundHelp|x\.zoom)$/;
  function turnTipSoon() { if (tipWait) return; tipWait = true; requestAnimationFrame(function () { tipWait = false; turnTip(); }); }
  function turnTargets() {
    return [].filter.call(document.querySelectorAll(".nx-mid [data-a], .stage [data-a], .hand [data-a], .players [data-a]"), function (b) { return !b.disabled && !TIP_SKIP.test(b.getAttribute("data-a")) && b.getClientRects().length; });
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
    if (dir) el.textContent = mine ? "輪到你了 " + dir : "可選擇的項目在" + (dir === "↓" ? "下方 ↓" : "上方 ↑");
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
    if (R.how) h += '<section class="rs rs-how"><h4>📖 遊戲流程</h4><ol class="steps">' + R.how.map(li).join("") + "</ol></section>";
    if (R.extra) {
      var dtw = Math.min(8, Math.max(2, Math.max.apply(null, R.extra[1].map(function (r) { return Array.from(r[0]).reduce(function (n, ch) { return n + (/[\x20-\x7e]/.test(ch) ? 0.55 : 1); }, 0); }))));
      h += '<section class="rs rs-extra"><h4>' + (/^e-/.test(R.extra[2] || "") ? GI(R.extra[2], "e") : R.extra[2] || "🃏") + " " + esc(R.extra[0]) + '</h4><dl class="rtable" style="--dtw:' + (dtw + 0.3).toFixed(2) + 'em">' + R.extra[1].map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl></section>";
    }
    if (R.win) h += '<section class="rs rs-win"><h4>🏆 勝利條件</h4><ul class="wins">' + R.win.map(li).join("") + "</ul></section>";
    if (R.tips) h += '<section class="rs rs-tips"><h4>💡 補充說明</h4><ul class="tips">' + R.tips.map(li).join("") + "</ul></section>";
    return h;
  }
  // 眾說紛雲的場景：代號、名稱、等待室的說明（「霧港宅邸」現在是其中一個場景的名稱）
  var CASE_SCENES = [
    // 最後兩欄：選場景時的小圖、取景位置。郵輪和孤島有專用的場景小圖；宅邸和列車沒有，從它們的背景長圖取一段
    ["manor", "霧港宅邸", "四個房間、四個人，每個房間剛好一人。第一次玩選這個。", "bg-manor", "52% 50%"],
    ["train", "夜行列車", "五節車廂、四個人，有一節是空的。比霧港宅邸多想一層。", "bg-train", "30% 50%"],
    ["cruise", "郵輪謎案", "五處場所沿著船身圍成一圈、四個人，有一處是空的。每一處都有兩個鄰居，沒有頭尾。", "scene-cruise", "50% 55%"],
    ["island", "靜僻孤島", "五個地點、五個人，每處剛好一人。山莊在中間，其他地點只和山莊相連。", "scene-island", "50% 50%"],
  ];
  function sceneOf(k) { return CASE_SCENES.filter(function (o) { return o[0] === k; })[0] || CASE_SCENES[0]; }
  function rulesCard(m, closable) {
    var MD = MODES[m] || {};
    return '<div class="card rules-card g-' + (MD.group || "sing") + '"><div class="rules-head"><div class="grow"><div class="rules-kicker">遊戲規則</div><div class="rules-title">' + esc(MD.name || "") +
      (MD.variant ? '<small>' + (m === "kwchain" ? "接力版" : "搶答版") + "</small>" : MD.alt ? "<small>" + MD.alt + "</small>" : "") + "</div></div>" +
      (closable ? '<button class="btn small ghost" data-a="rulesToggle">關閉</button>' : "") + "</div>" + rulesHtml(m) + "</div>";
  }

  // ── 指定歌手：房主的瀏覽器從歌單整理出歌手名單（搜尋、熱門、隨機用）──
  var artistIdx = null, artistIdxLoading = false, artistQ = "", artistLang = "", artistMore = false, amFind = null;
  var ARTIST_SKIP = { "童謠": 1 };
  function splitArtists(name) { return String(name || "").split("、").map(function (x) { return x.trim(); }).filter(Boolean); }
  function loadArtistIdx() {
    var tool = songTool();
    if (artistIdx || artistIdxLoading || !tool || !tool.loadBank) return;
    artistIdxLoading = true;
    Promise.all([tool.loadBank().catch(function () { return []; }), tool.fb && tool.fb.loadSongs ? tool.fb.loadSongs().catch(function () { return []; }) : []]).then(function (r) {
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
  // 還要查多久：用剛剛幾首實際花的時間估
  function lookEta(lib) {
    var sec = lib.pending * ((lib.look && lib.look.per) || 3.5);
    return sec < 60 ? "不到 1 分鐘" : "大約需要 " + Math.ceil(sec / 60) + " 分鐘";
  }
  function amStatus(lib) {
    var st = lib.amState || {}, names = lib.artists || [];
    var loading = names.filter(function (n) { return st[n] && st[n].st === "loading"; });
    var failed = names.filter(function (n) { return st[n] && st[n].st === "fail"; });
    var h = "";
    if (loading.length) h += '<div class="ar-status busy"><span class="ar-spin"></span>正在到 Apple Music 找 ' + esc(loading.join("、")) + " 更多的歌…</div>";
    else if (lib.amCount) h += '<div class="ar-status ok">✓ 從 Apple Music 多補了 ' + lib.amCount + " 首歌單裡沒有的歌</div>";
    if (failed.length) h += '<div class="ar-status bad"><span>⚠ Apple Music 連不上，' + esc(failed.join("、")) + '先用歌單裡的歌</span><button class="btn small ghost" data-a="arRetry">重新查詢</button></div>';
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
  // 主介面（src/hall/view.js）：首頁、房間、遊戲櫃、規則、選頭像
  function homeView() { return MK_HALL.home({ count: GAME_COUNT, name: lastName(), busy: busy, back: session && !S ? session.room : "" }); }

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
    var shown = S.mode === "kwchain" ? "keyword" : S.mode === "mytrade" ? "mystery" : S.mode;
    if (!lobbyTab) lobbyTab = MD.group;
    // set：房主的設定項目；sum：目前的設定；info：歌單狀態；mic：麥克風測試
    var h = "", set, sum, info, mic, bnowAll = MD.seats ? Math.min(Number(S.bots) || 0, Math.max(0, MD.seats[1] - S.players.length)) : 0;
    if (isHost) {
      if (MD.alt) h += '<div class="muted small-t">眾說紛雲的玩法</div><div class="seg">' + ["mystery", "mytrade"].map(function (m) { return '<button data-a="setMode" data-v="' + m + '" class="' + (S.mode === m ? "on" : "") + '">' + MODES[m].alt + "</button>"; }).join("") + '</div><div class="muted small-t">' + (S.mode === "mytrade" ? "線索在大家手上，輪流詢問、互相交換，第一個破案的人贏。2～6 個位子，可以加電腦。" : "每個人自己取得線索，最後比評級。1～8 人。") + "</div>";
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
      if (S.botPace && ((MD.seats && bnow) || ((S.mode === "blackjack" || S.mode === "tenhalf") && S.banker !== "rotate")))
        h += '<div class="muted small-t">電腦思考時間</div>' + paceSeg() + '<div class="muted small-t">這一款電腦' + (S.mode === "evolution" ? "餵一口食物" : S.mode === "blackjack" || S.mode === "tenhalf" ? "補一張牌" : "每一步") + "大約想 " + (S.botPace.lo === S.botPace.hi ? S.botPace.lo : S.botPace.lo + "～" + S.botPace.hi) + " 秒，玩到一半也可以改。</div>";
      if (S.mode === "fengsheng") {
        var fsSeat = S.players.length + Math.min(Number(S.bots) || 0, Math.max(0, MD.seats[1] - S.players.length)), fsT = S.fsSplit === "teams";
        if (fsSeat === 4) h += '<div class="muted small-t">4 個位子的陣營</div><div class="seg wrap"><button data-a="setFsSplit" data-v="mystery" class="' + (fsT ? "" : "on") + '">1 紅、1 藍、2 神秘人</button><button data-a="setFsSplit" data-v="teams" class="' + (fsT ? "on" : "") + '">2 紅對 2 藍</button></div><div class="muted small-t">' + (fsT ? "兩兩一隊，沒有神秘人：同隊有人收到 3 張自己顏色的情報，或對方兩人都陣亡，就獲勝。隊友是誰要自己推理。" : "紅方、藍方各一人，兩位神秘人各有祕密任務。") + "</div>";
        if (Number(S.bots) > 0) h += '<div class="muted small-t">電腦的程度</div><div class="seg"><button data-a="setFsBotLv" data-v="easy" class="' + (S.fsBotLv === "hard" ? "" : "on") + '">新手</button><button data-a="setFsBotLv" data-v="hard" class="' + (S.fsBotLv === "hard" ? "on" : "") + '">高手</button></div><div class="muted small-t">' + (S.fsBotLv === "hard" ? "會記得大家傳過什麼、拒收過什麼，會唬人，也會幫隊友擋牌。" : "猜身分比較慢，有時會看漏、會忘記，適合剛學會的時候。") + "</div>";
        h += '<div class="muted small-t">大家的思考時間</div><div class="seg"><button data-a="setFsPace" data-v="slow" class="' + (S.fsPace === "fast" ? "" : "on") + '">慢慢來</button><button data-a="setFsPace" data-v="fast" class="' + (S.fsPace === "fast" ? "on" : "") + '">快一點</button></div><div class="muted small-t">' + (S.fsPace === "fast" ? "手上有牌能插手的人，最多想 8 秒。適合大家都玩熟之後。" : "手上有牌能插手的人，有 20 秒可以想；按了「不插手」就馬上繼續。") + "</div>";
      }
      if (S.mode === "evolution") {
        var evT = S.evPlay === "turns", evE = S.evBot === "easy";
        h += '<div class="muted small-t">出牌方式</div><div class="seg"><button data-a="setEvPlay" data-v="together" class="' + (evT ? "" : "on") + '">一起出</button><button data-a="setEvPlay" data-v="turns" class="' + (evT ? "on" : "") + '">輪流出</button></div><div class="muted small-t">' + (evT ? "照順序一個一個出牌，後面的人可以看前面的人長大了多少再決定，但要等比較久。" : "大家同時出牌，都好了才一起翻開，不用等別人想。") + "</div>";
        if (Number(S.bots)) h += '<div class="muted small-t">電腦的程度</div><div class="seg"><button data-a="setEvBot" data-v="easy" class="' + (evE ? "on" : "") + '">輕鬆</button><button data-a="setEvBot" data-v="hard" class="' + (evE ? "" : "on") + '">認真</button></div>';
      }
      if (S.mode === "letter") h += '<div class="muted small-t">版本</div><div class="seg"><button data-a="setLlSet" data-v="classic" class="' + (S.llSet === "premium" ? "" : "on") + '">普通版</button><button data-a="setLlSet" data-v="premium" class="' + (S.llSet === "premium" ? "on" : "") + '">豪華版</button></div><div class="muted small-t">' + (S.llSet === "premium" ? "32 張牌，2～8 人。多了小丑、刺客、女衛兵、樞機主教、男爵夫人、追隨者、伯爵、警官、太后、主教；衛兵猜的是數字。" : "16 張牌，2～4 人：衛兵、神父、男爵、侍女、王子、國王、伯爵夫人、公主。") + "</div>";
      if (S.mode === "masq") h += '<div class="muted small-t">面具組合</div><div class="seg"><button data-a="setMasqSet" data-v="classic" class="' + (S.masqSet === "random" ? "" : "on") + '">經典</button><button data-a="setMasqSet" data-v="random" class="' + (S.masqSet === "random" ? "on" : "") + '">隨機</button></div><div class="muted small-t">' + (S.masqSet === "random" ? "每場隨機挑面具，一定有法官；可能出現騙子、審判官、寡婦、農夫。" : "依人數用固定的面具：國王、皇后、法官、主教、小偷等。") + "</div>";
      if (MODES[S.mode].coop) {
        var nr = Math.max(2, Math.min(4, Math.max(Number(S.coopRoles) || 0, S.players.length)));
        h += '<div class="muted small-t">角色數</div><div class="seg">' + [2, 3, 4].map(function (n) { return '<button data-a="setRoles" data-v="' + n + '" class="' + (nr === n ? "on" : "") + '"' + (n < S.players.length ? " disabled" : "") + ">" + n + " 個角色</button>"; }).join("") + '</div><div class="muted small-t">' + (nr > S.players.length ? "人比角色少：有人會同時操作 " + Math.ceil(nr / Math.max(1, S.players.length)) + " 個角色，輪到哪個角色就由他行動。" : "每人操作 1 個角色。") + "</div>";
      }
      if (S.mode === "island") h += '<div class="muted small-t">難度（開局水位）</div><div class="seg">' + [[1, "新手"], [2, "普通"], [3, "菁英"], [4, "傳奇"]].map(function (o) { return '<button data-a="setIslandLv" data-v="' + o[0] + '" class="' + ((Number(S.islandLevel) || 2) === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div>";
      if (S.mode === "pandemic") h += '<div class="muted small-t">難度（疫情擴散卡）</div><div class="seg">' + [[4, "入門・4 張"], [5, "標準・5 張"], [6, "英雄・6 張"]].map(function (o) { return '<button data-a="setPdLv" data-v="' + o[0] + '" class="' + ((Number(S.pandemicLevel) || 4) === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div>";
      if (S.mode === "bingo") h += '<div class="muted small-t">道具牌：換歌卡</div><div class="seg">' + [[0, "不用"], [1, "每人 1 張"], [2, "每人 2 張"], [3, "每人 3 張"]].map(function (o) { return '<button data-a="setBgSwaps" data-v="' + o[0] + '" class="' + ((S.bingoSwaps === undefined ? 2 : S.bingoSwaps) === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + ((S.bingoSwaps === undefined ? 2 : S.bingoSwaps) ? "卡上的歌已經放過、你又沒圈到時，可以用一張換歌卡把那一格換成一首後面才會放的新歌。" : "這局不用道具牌。") + "</div>";
      if (S.mode === "clues13") h += '<div class="muted small-t">每回合的行動</div><div class="seg wrap"><button data-a="setC13Acts" data-v="turn" class="' + (S.c13Acts === "glass" ? "" : "on") + '">輪流制：每人每回合 1 次</button><button data-a="setC13Acts" data-v="glass" class="' + (S.c13Acts === "glass" ? "on" : "") + '">原版：放大鏡</button></div><div class="muted small-t">' + (S.c13Acts === "glass" ? "原版規則：問誰就把放大鏡給誰，放大鏡越多、下回合行動越多（被問很多次的人會連問好幾題）" : "大家輪流，一回合做一件事（問一題、看線人牌或指控），不會有人一直問") + "</div>";
      if (MD.alt) h += '<div class="muted small-t">場景</div><div class="scn">' + CASE_SCENES.map(function (o) { var on = (S.caseScene || "manor") === o[0]; return '<button data-a="setCaseScene" data-v="' + o[0] + '" class="' + (on ? "on" : "") + '" aria-pressed="' + on + '"><img src="mystery/img/' + o[3] + '.webp?v=@@MYSTERY_V@@" alt="" draggable="false" style="object-position:' + o[4] + '"><b>' + o[1] + "</b></button>"; }).join("") + '</div><div class="muted small-t">' + sceneOf(S.caseScene)[2] + "</div>" +
        '<div class="muted small-t">證詞</div><div class="seg">' + [["", "都是真話"], ["1", "有人說謊"]].map(function (o) { return '<button data-a="setCaseTalk" data-v="' + o[0] + '" class="' + (!!S.caseTalk === !!o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + (S.caseTalk ? (S.caseScene === "island" ? "五" : "四") + "個人各說一句話。兇手說的一定是假話，其他人說的一定是真話。" : "沒有證詞，所有線索都是真的。") + "</div>" +
        '<div class="muted small-t">共犯</div><div class="seg">' + [["", "沒有共犯"], ["1", "可能有共犯"]].map(function (o) { return '<button data-a="setCaseHelper" data-v="' + o[0] + '" class="' + (!!S.caseHelper === !!o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + (S.caseHelper ? "可能有一名共犯，也可能沒有。有的話，他和兇手有同一個動機，而且就在隔壁" + (S.caseTalk ? "，說的也是假話" : "") + "。破案時要一起說對。" : "兇手只有一個人。第一次玩選這個。") + "</div>";
      if (MD.alt) h += '<div class="muted small-t">案件難度</div><div class="seg">' + [["easy", "簡單"], ["normal", "普通"], ["hard", "困難"]].map(function (o) { return '<button data-a="setCaseLv" data-v="' + o[0] + '" class="' + (S.caseLevel === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + { easy: "線索直接，四條關鍵線索就能破案。第一次玩選這個。", normal: "至少要五、六條線索，一定會用到誰在哪個房間。", hard: "至少要七條以上，要把相鄰、位置一步一步推出來。" }[S.caseLevel || "easy"] + "</div>" + (S.mode === "mystery" ? '<div class="small-t my-chances">指控機會 <b>' + Room.modes.mystery.chances[S.caseLevel || "easy"] + ' 次</b>：猜錯一次降一級評級，用完就算沒有破案（簡單 3 次、普通 2 次、困難 1 次）</div>' : "");
      if (S.mode === "mytrade") h += '<div class="muted small-t">交換方式</div><div class="seg">' + [["simple", "簡單"], ["advanced", "進階"]].map(function (o) { return '<button data-a="setCaseTrade" data-v="' + o[0] + '" class="' + ((S.caseTrade || "simple") === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + (S.caseTrade === "advanced" ? "一次問兩個對象，別人可以拿出好幾張，你也可以同時和好幾個人換。線索流動比較快，回合比較少。" : "一次問一個對象，每個人最多拿出一張，選一個人換。") + "</div>" +
        '<div class="muted small-t">節奏（每一步最多想多久）</div><div class="seg">' + [["slow", "慢"], ["normal", "一般"], ["fast", "快"]].map(function (o) { return '<button data-a="setCasePace" data-v="' + o[0] + '" class="' + ((S.casePace || "normal") === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + { slow: "詢問和選擇各 3 分鐘，回應 90 秒。想慢慢推理選這個。", normal: "詢問和選擇各 90 秒，回應 45 秒。", fast: "詢問和選擇各 45 秒，回應 25 秒。適合已經很熟的人。" }[S.casePace || "normal"] + "</div>";
      if (S.mode === "mystery") h += '<div class="muted small-t">時間限制</div><div class="seg">' + [[0, "不限時"], [20, "20 分鐘"], [10, "10 分鐘"]].map(function (o) { return '<button data-a="setCaseLimit" data-v="' + o[0] + '" class="' + ((Number(S.caseLimit) || 0) === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + (Number(S.caseLimit) ? "時間到就直接結算，還沒破案的人算沒有破案。" : "大家都查完才結算。") + "</div>";
      if (S.mode === "mytrade" && Number(S.bots) > 0) h += '<div class="muted small-t">電腦的程度</div><div class="seg">' + [["easy", "新手"], ["hard", "高手"]].map(function (o) { return '<button data-a="setCaseBot" data-v="' + o[0] + '" class="' + ((S.caseBot || "easy") === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + '</div><div class="muted small-t">' + (S.caseBot === "hard" ? "不會漏看線索，想通了就搶著指控。" : "會漏看一些線索，而且只在輪到自己時才指控。") + "</div>";
      if (S.mode === "uno") h += '<div class="muted small-t">+2／+4 疊加</div><div class="seg"><button data-a="setUnoStack" data-v="on" class="' + (S.unoStack === "off" ? "" : "on") + '">可以疊加</button><button data-a="setUnoStack" data-v="off" class="' + (S.unoStack === "off" ? "on" : "") + '">不疊加</button></div><div class="muted small-t">' + (S.unoStack === "off" ? "被 +2／+4 的人直接抽牌、跳過。" : "被 +2 的人可以再出 +2 或 +4 丟給下一位，被 +4 的人只能再疊 +4；接不下去的人把累積的張數全部抽走。") + "</div>";
      if (S.mode === "liarbar") h += '<div class="muted small-t">惡魔牌</div><div class="seg"><button data-a="setDevil" data-v="off" class="' + (S.liarDevil === "on" ? "" : "on") + '">不加</button><button data-a="setDevil" data-v="on" class="' + (S.liarDevil === "on" ? "on" : "") + '">加入惡魔牌</button></div><div class="muted small-t">惡魔牌只能單獨出；被翻出來時，除了出牌的人，喊騙子的人和其他還有牌的人都要開槍（三人以上才有）。</div>';
      if (S.mode === "hum") h += '<div class="muted small-t">怎麼唱</div><div class="seg"><button data-a="setHumStyle" data-v="hum" class="' + (S.humStyle === "zhuyin" ? "" : "on") + '">用哼的</button><button data-a="setHumStyle" data-v="zhuyin" class="' + (S.humStyle === "zhuyin" ? "on" : "") + '">隨機注音</button></div>';
      if (MD.songs === "maybe") h += '<div class="muted small-t">題目</div><div class="seg"><button data-a="setDrawSrc" data-v="words" class="' + (S.drawSource === "songs" ? "" : "on") + '">一般詞語</button><button data-a="setDrawSrc" data-v="songs" class="' + (S.drawSource === "songs" ? "on" : "") + '">歌名</button></div>';
      if (modeUsesSongs(S.mode, { drawSource: S.drawSource })) h += '<div class="muted small-t">曲庫</div><div class="seg"><button data-a="setDemo" data-v="0" class="' + (S.useDemo ? "" : "on") + '">內建歌單</button><button data-a="setDemo" data-v="1" class="' + (S.useDemo ? "on" : "") + '">示範曲庫</button></div>';
      if (modeUsesSongs(S.mode, { drawSource: S.drawSource }) && !S.useDemo) {
        var ths = (S.lib && S.lib.themes) || ["hot"], tc = (S.lib && S.lib.themeCounts) || {};
        var thBtn = function (c) { return '<button data-a="setTheme" data-v="' + c[0] + '" class="' + (ths.indexOf(c[0]) >= 0 ? "on" : "") + '">' + c[1] + (tc[c[0]] != null ? "（" + tc[c[0]] + "）" : "") + "</button>"; };
        var cs = (S.lib && S.lib.cats) || ["zh"];
        var byArt = S.lib && S.lib.pickBy === "artist";
        h += '<div class="muted small-t">選歌方式</div><div class="seg"><button data-a="setPickBy" data-v="theme" class="' + (byArt ? "" : "on") + '">依語言與主題</button><button data-a="setPickBy" data-v="artist" class="' + (byArt ? "on" : "") + '">🎤 指定歌手</button></div>';
        if (byArt) h += artistPicker(S.lib);
        else {
        h += '<div class="muted small-t">語言（可複選）</div><div class="seg wrap">' + CATS.map(function (c) { return '<button data-a="setCat" data-v="' + c[0] + '" class="' + (cs.indexOf(c[0]) >= 0 ? "on" : "") + '">' + c[1] + "</button>"; }).join("") + "</div>";
        h += '<div class="muted small-t">主題（可複選，括號是符合所選語言的歌數）</div><div class="seg wrap">' + THEMES.filter(function (c) { return !OWN_LISTS[c[0]]; }).map(thBtn).join("") + "</div>";
        var own = THEMES.filter(function (c) { return OWN_LISTS[c[0]] && tc[c[0]]; });
        if (own.length) h += '<div class="muted small-t">專屬歌單（不分語言，選了就整份出題）</div><div class="seg wrap">' + own.map(thBtn).join("") + "</div>";
        }
      }
    }
    set = h; h = "";
    { var extra = ((MODES[S.mode].counts ? "，" + MODES[S.mode].label + " " + (MODES[S.mode].countLabels ? MODES[S.mode].countLabels[S.qTotalSetting] || S.qTotalSetting : S.qTotalSetting + MODES[S.mode].unit) : "") + (S.mode === "hum" ? "，" + (S.humStyle === "zhuyin" ? "隨機注音" : "用哼的") : "") + (MD.variant ? "，" + (S.mode === "kwchain" ? "接力版" : "搶答版") : "") + (MD.alt ? "，" + MD.alt + "，" + sceneOf(S.caseScene)[1] + (S.caseTalk ? "，有人說謊" : "") + (S.caseHelper ? "，可能有共犯" : "") + "，" + { easy: "簡單", normal: "普通", hard: "困難" }[S.caseLevel || "easy"] + "案件" + (S.mode === "mystery" ? "，指控機會 " + Room.modes.mystery.chances[S.caseLevel || "easy"] + " 次" : "") + (S.mode === "mytrade" ? "，" + (S.caseTrade === "advanced" ? "進階交換" : "簡單交換") + "，節奏" + { slow: "慢", normal: "一般", fast: "快" }[S.casePace || "normal"] : Number(S.caseLimit) ? "，限時 " + S.caseLimit + " 分鐘" : "") : "") + (S.mode === "liarbar" ? (S.liarDevil === "on" ? "，有惡魔牌" : "，沒有惡魔牌") : "") + (S.mode === "uno" ? (S.unoStack === "off" ? "，+2／+4 不疊加" : "，+2／+4 可以疊加") : "") + (S.mode === "masq" ? (S.masqSet === "random" ? "，隨機面具" : "，經典面具") : "") + (S.mode === "letter" ? (S.llSet === "premium" ? "，豪華版" : "，普通版") : "") + (S.mode === "fengsheng" && S.fsSplit === "teams" && S.players.length + (Number(S.bots) || 0) === 4 ? "，2 紅對 2 藍" : "") + (S.mode === "evolution" ? (S.evPlay === "turns" ? "，輪流出牌" : "，一起出牌") : "") + (MD.seats ? "，" + (bnowAll ? "電腦玩家 " + bnowAll + " 位" : "沒有電腦玩家") : "") + (S.mode === "blackjack" || S.mode === "tenhalf" ? (S.banker === "rotate" ? "，輪流當莊" : "，電腦當莊") : "") + (S.mode === "guess" ? "，難度：" + guessLvName(S.guessLevel) + "（" + guessLvDesc(S.guessLevel) + "）" : "")); sum = extra.replace(/^，/, "").replace(/（[^）]*）/g, "").split("，").join("・"); }
    function nameOf(list, k) { return (list.filter(function (x) { return x[0] === k; })[0] || [k, k])[1]; }
    var lib = S.lib || {}, thAll = lib.themes || ["hot"], thLang = thAll.filter(function (t) { return !OWN_LISTS[t]; }), thOwn = thAll.filter(function (t) { return OWN_LISTS[t]; });
    // 專屬歌單不分語言，不加「華語的」
    var thNames = (thLang.length ? (lib.cats || ["zh"]).map(function (c) { return nameOf(CATS, c); }).join("、") + "的" + thLang.map(function (t) { return nameOf(THEMES, t); }).join("、") : "") + (thLang.length && thOwn.length ? "，加上" : "") + thOwn.map(function (t) { return nameOf(THEMES, t); }).join("、");
    if (lib.pickBy === "artist") thNames = (lib.artists || []).length ? (lib.artists.length > 4 ? lib.artists.slice(0, 4).join("、") + " 等 " + lib.artists.length + " 位歌手" : lib.artists.join("、")) + "的歌" : "還沒選歌手";
    if (modeUsesSongs(S.mode, { drawSource: S.drawSource })) h += '<div class="muted small-t">' + (S.useDemo ? "這局使用示範曲庫（歌名與歌詞都是示範文字，沒有原曲片段）。" : "這局的歌：" + esc(thNames) + (lib.count != null ? "，共 " + lib.count + " 首" + (lib.mine ? "，含你自己加的 " + lib.mine + " 首" : "") : "，讀取中…") + "。" + (lib.pending ? "另外有 " + lib.pending + " 首新歌正在查原曲片段，查到就會加進來（" + lookEta(lib) + "，之後就不用再等）。" : "") + (lib.look && lib.look.err ? "有 " + lib.look.err + " 首連線失敗（" + esc(lib.look.lastErr || "") + "）" + (S.hostId === S.me ? "，可以按「重新查詢」。" : "。") : "")) + "</div>";
    if (modeUsesSongs(S.mode, { drawSource: S.drawSource }) && !S.useDemo && S.hostId === S.me && lib.look && lib.look.err && !(lib.pickBy === "artist" && (lib.artists || []).some(function (n) { return ((lib.amState || {})[n] || {}).st === "fail"; }))) h += '<p><button class="btn small ghost" data-a="arRetry">重新查詢</button></p>';
    // 這款要的歌數不夠：先說，不要等按了開始才知道
    var minSongs = { bingo: 20, quiz: 12, timeline: S.players.length * 3 + 5 }[S.mode] || 0;
    if (minSongs && !S.useDemo && lib.count != null && lib.count < minSongs && !(lib.pickBy === "artist" && !(lib.artists || []).length)) h += '<div class="ar-status bad"><span>⚠ ' + esc(MODES[S.mode].name) + "至少需要 " + minSongs + " 首歌，目前 " + lib.count + " 首。" + (lib.pending ? "請等候查詢，或多選幾位歌手、幾個主題。" : "請多選幾位歌手或幾個主題。") + "</span></div>";
    var minP = MD.min, maxP = S.mode === "letter" && S.llSet !== "premium" ? 4 : MD.max || 99, seatN = S.players.length + (MD.seats ? Math.min(Number(S.bots) || 0, MD.seats[1] - S.players.length) : 0);
    info = h; h = "";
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
    mic = h;
    var seatShort = MD.seats && seatN < MD.seats[0];
    return MK_HALL.room({
      S: S, isHost: isHost, shown: shown, cat: lobbyTab, count: GAME_COUNT, bots: bnowAll, pct: Math.round(vol * 100), alt: MD.alt || (MD.variant ? (S.mode === "kwchain" ? "接力版" : "搶答版") : ""),
      set: set, sum: sum, info: info, mic: mic, intro: introOf(S.mode), rules: rulesHtml(S.mode),
      start: { off: S.players.length < minP || S.players.length > maxP || seatShort, text: S.players.length < minP ? "至少需要 " + minP + " 位玩家" : S.players.length > maxP ? (S.mode === "letter" ? "普通版最多 4 位玩家，請改選豪華版" : "這款最多 " + maxP + " 位玩家") : seatShort ? "至少要 " + MD.seats[0] + " 個位子，請加電腦玩家" : "開始" + MD.name },
      vol: volOpen ? volControl() + (soundHelp ? soundHelpBox() : '<div class="muted small-t">按「測試聲音」會響兩聲。聽不到的話，<a href="#" data-a="soundHelp">看檢查方法</a>。</div>') : "",
    });
  }

  // 開場標題：先讓大家看清楚要玩什麼、準備好，再開始
  // ── 眾說紛雲（霧港宅邸）的外框：有自己的案件主題，不套用共用外框 ──
  function caseIntro() {
    var I = S.intro || { ready: [] }, MD = MODES[S.mode] || {}, R = RULES[S.mode] || {}, iAmHost = S.hostId === S.me;
    var ready = I.ready.indexOf(S.me) >= 0, left = Math.max(0, Math.ceil((S.timerEndsAt - fb.now()) / 1000));
    var sub = I.text && I.text !== MD.name ? I.text + (I.sub ? "：" + I.sub : "") : ""; // 一般遊戲的副標和介紹是同一件事，只留介紹
    var h = '<div class="topbar">' + logoMini() + '<button class="pill pill-btn" data-a="volToggle">🔊 <span data-vol-label>' + Math.round(vol * 100) + '%</span></button><span class="pill">房號 ' + esc(S.code) + "</span></div>";
    if (volOpen) h += '<div class="card">' + volControl() + (soundHelp ? soundHelpBox() : "") + "</div>";
    h += '<div class="card intro-card g-' + (MD.group || "sing") + '"><img class="case-cov" src="' + MK_HALL.coverUrl("mystery") + '" alt=""><div class="intro-title">' + esc(MD.name || "") + '</div><div class="intro-var">' + MD.alt + "</div>";
    h += '<div class="intro-text">' + esc(introOf(S.mode)) + "</div>";
    if (sub) h += '<div class="intro-sub">' + esc(sub) + "</div>";
    if (R.win && R.win.length) h += '<div class="intro-win"><b>🏆 勝利條件</b>' + esc(R.win[0]) + "</div>";
    var LDp = I.load || {};
    if (I.wait) h += '<div class="intro-count"><small>畫面載入完成後開始</small></div>';
    else h += '<div class="intro-count"><b data-left="' + S.timerEndsAt + '">' + left + "</b><small>秒後開始</small></div>";
    h += '<div class="intro-who">' + S.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0, ld = LDp[p.id] != null && LDp[p.id] < 100 && p.connected; return '<span class="' + (ok ? "ok" : "") + (p.connected ? "" : " off") + '">' + (ok ? "✅ " : "") + AV(p.id) + esc(p.name) + (p.connected ? "" : "（離線）") + (ld ? "・載入中 " + LDp[p.id] + "%" : "") + "</span>"; }).join("") + "</div>";
    h += '<button class="btn primary full go" data-a="introReady"' + (ready ? " disabled" : "") + ">" + (ready ? "等待其他玩家" : "準備") + "</button>";
    h += '<div class="muted small-t">全員準備完成即提前開始。</div></div>';
    return h + '<p class="intro-foot">' + (iAmHost ? '<button class="btn ghost small" data-a="introGo">立即開始</button> <button class="btn ghost small" data-a="abortYes">返回房間</button>' : '<button class="btn ghost small" data-a="leave">離開房間</button>') + "</p>";
  }
  function caseView() {
    var h = '<div class="topbar">' + logoMini() + '<button class="pill pill-btn" data-a="volToggle">🔊 <span data-vol-label>' + Math.round(vol * 100) + '%</span></button><span class="pill">房號 ' + esc(S.code) + '</span><button class="pill pill-btn game-pill" data-a="rulesToggle">' + GI(S.mode) + esc(MODE_NAME[S.mode]) + '<i class="rules-q">規則</i></button><span class="pill">' + esc((S.party && S.party.progress) || "") + "</span></div>";
    if (volOpen) h += '<div class="card">' + volControl() + (soundHelp ? soundHelpBox() : "") + "</div>";
    if (rulesOpen) h += rulesCard(S.mode, true);
    // 桌面上已經有每個人的名字和分數，上面只留下離線、離開的人
    h += '<div class="players mini">' + S.players.filter(function (p) { return !p.connected || p.left; }).map(function (p) { return '<div class="pl"><div class="nm">' + AV(p.id) + esc(p.name) + (p.id === S.me ? ' <span class="tag me">你</span>' : "") + '</div><div class="meta">' + (p.left ? "已離開" : "離線") + "</div></div>"; }).join("") + "</div>";
    h += '<div class="stage">' + partyView() + "</div>";
    h += '<details class="card"><summary>對局紀錄</summary>' + logHtml() + "</details>";
    var iHost = S.hostId === S.me && S.status === "playing";
    if (iHost && S.botPace && S.botPace.on) h += '<div class="pace-in"><span class="muted small-t">🤖 電腦思考時間</span>' + paceSeg() + "</div>";
    if (leaveAsk && S.status === "playing") {
      h += '<div class="card" id="leaveAsk"><b>' + (leaveAsk === "abort" ? "結束本局？" : "離開房間？") + '</b><div class="muted small-t">' +
        (leaveAsk === "abort" ? "所有玩家將返回房間，本局不計分。" : "使用同一台裝置輸入房號 " + esc(S.code) + "，即可返回本局。") + "</div>" +
        '<div class="row" style="margin-top:8px"><button class="btn" data-a="leaveNo">取消</button><button class="btn primary" data-a="' + (leaveAsk === "abort" ? "abortYes" : "leaveYes") + '">' + (leaveAsk === "abort" ? "結束" : "離開") + "</button></div></div>";
    } else h += '<p>' + (iHost ? '<button class="btn ghost small" data-a="abort">結束本局</button> ' : "") + '<button class="btn ghost small" data-a="leave">離開房間</button></p>';
    if (S.status === "ended") h += '<div class="mys-end">' + endButtons() + "</div>"; // 排名和解答在同一頁，不用全螢幕遮罩蓋住
    return h;
  }
  function introView() {
    var I = S.intro || { ready: [] }, MD = MODES[S.mode] || {}, R = RULES[S.mode] || {}, iAmHost = S.hostId === S.me;
    var ready = I.ready.indexOf(S.me) >= 0, LDp = I.load || {}, now = fb.now();
    if (introT.g !== S.gid) introT = { g: S.gid, at: now };
    var total = Math.max(1, S.timerEndsAt - introT.at), left = Math.max(0, Math.ceil((S.timerEndsAt - now) / 1000));
    var sub = I.text && I.text !== MD.name ? I.text + (I.sub ? "：" + I.sub : "") : ""; // 一般遊戲的副標和介紹是同一件事，只留介紹
    var h = nxTop("即將開始") + '<div class="nx-main nx-intro">';
    h += '<div class="players n' + S.players.length + '">' + S.players.map(function (p) {
      var ok = I.ready.indexOf(p.id) >= 0, ld = LDp[p.id] != null && LDp[p.id] < 100 && p.connected;
      return seatHtml(p.id, { v: !p.connected ? "離線" : ok ? "已準備" : ld ? "載入 " + LDp[p.id] + "%" : "未準備", ok: ok, dk: !ok });
    }).join("") + "</div>";
    var cov = MK_HALL.coverUrl(S.mode === "kwchain" ? "keyword" : S.mode);
    h += '<div class="px gr intro-card">' + (cov ? '<span class="nx-cov"><img src="' + cov + '" alt=""></span>' : "") + '<div class="intro-title' + (Array.from(MD.name || "").length > 5 ? " long" : "") + '">' + esc(MD.name || "") + "</div>";
    if (MD.alt) h += '<div class="intro-var">' + MD.alt + "</div>";
    if (MD.variant) h += '<div class="intro-var">' + (S.mode === "kwchain" ? "接力版" : "搶答版") + "</div>";
    h += '<div class="intro-text">' + esc(introOf(S.mode)) + "</div>";
    if (sub) h += '<div class="intro-sub">' + esc(sub) + "</div>";
    if (R.win && R.win.length) h += '<div class="intro-win"><b>勝利條件</b>' + esc(R.win[0]) + "</div>";
    h += '<div class="intro-count">' + (I.wait ? "<small>畫面載入完成後開始</small>" : '<span class="ic-n"><b data-left="' + S.timerEndsAt + '">' + left + '</b><small> 秒後開始</small></span><div class="timer"><i data-ends="' + S.timerEndsAt + '" data-total="' + total + '" data-x></i></div>') + "</div></div>";
    if (MD.songs === true) h += '<div class="nx-tip">請開啟音量。全員準備完成即提前開始。</div>';
    h += '<div class="acts"><button class="bigbtn go" data-a="introReady"' + (ready ? " disabled" : "") + ">" + (ready ? "等待其他玩家" : "準備") + "</button></div>";
    h += '<p class="intro-foot">' + (iAmHost ? '<button class="nx-link" data-a="introGo">立即開始</button><button class="nx-link" data-a="abortYes">返回房間</button>' : '<button class="nx-link" data-a="leave">離開房間</button>') + "</p></div>";
    return '<div class="nx g-' + (MD.group || "sing") + ' m-intro">' + h + nxSheets() + "</div>";
  }
  function paceSeg() {
    var now = (S.botPace && S.botPace.v) || "normal";
    return '<div class="seg pace">' + [["fast", "快"], ["normal", "普通"], ["slow", "慢"], ["deep", "很慢"]].map(function (x) { return '<button data-a="setPace" data-v="' + x[0] + '" class="' + (now === x[0] ? "on" : "") + '">' + x[1] + "</button>"; }).join("") + "</div>";
  }
  function endButtons() {
    if (S.hostId !== S.me) return '<p class="muted">等待房主選擇</p>';
    return '<div class="end-btns"><button class="btn primary" data-a="again">再玩一局</button><button class="btn cyan" data-a="restart">返回房間</button></div>';
  }
  // 名字前面的小頭像（電腦玩家是機器人）
  function AV(id) { return MK_AV.img(id, "in"); }

  // ═════════ 遊戲中共用的外框：標題列、玩家列、選單浮層、結算（樣式在 src/neon/neon.css，限制在 html.nx-on 和 .nx 裡）═════════
  var nxSheet = "", introT = {};
  var CARDS_MODE = { big2: 1, sevens: 1, fishing: 1, chinese: 1 }, OWN_SEATS = { holdem: 1, blackjack: 1, tenhalf: 1, mjtw: 1, mjjp: 1 };
  function nxOn() { return !!(session && S && S.status !== "lobby" && !fullView() && !ownIntro() && !MODES[S.mode].alt); }
  function px(h, cls) { return '<div class="px' + (cls ? " " + cls : "") + '">' + h + "</div>"; }
  function acts(h, cls) { return h ? '<div class="acts' + (cls ? " " + cls : "") + '">' + h + "</div>" : ""; }
  function hd(t, sub) { return '<div class="head">' + t + "</div>" + (sub ? '<div class="desc">' + sub + "</div>" : ""); }
  function face(id, cls) { var u = MK_AV.src(id); return '<span class="fc' + (cls ? " " + cls : "") + '" title="' + N(id) + '">' + (u ? '<img src="' + u + '" alt="" draggable="false">' : "<i>" + N(id).charAt(0) + "</i>") + "</span>"; }
  // 大字：依字數縮放，英文字算半個寬
  function big(w, cls) { var n = 0; Array.from(String(w || "")).forEach(function (c) { n += c.charCodeAt(0) < 256 ? 0.6 : 1; }); return '<b class="' + (cls || "") + '" style="--n:' + Math.max(1.6, Math.round(n * 10) / 10) + '">' + esc(w) + "</b>"; }
  function word(top, w, sub, cls) { return '<div class="word-card">' + (top ? "<small>" + top + "</small>" : "") + big(w, cls) + (sub ? "<small>" + sub + "</small>" : "") + "</div>"; }
  function opt(t, a, cls, attrs, ex) { var T = attrs != null ? "button" : "div"; return "<" + T + ' class="opt' + (cls ? " " + cls : "") + '"' + (attrs ? " " + attrs : "") + '><span class="ol"><span class="ti">' + t + "</span>" + (a ? '<span class="ar">' + a + "</span>" : "") + "</span>" + (ex || "") + "</" + T + ">"; }
  function has(a, x) { return Array.isArray(a) && a.indexOf(x) >= 0; }
  function nxTop(prog) {
    return '<header class="topbar nx-top"><button class="game-pill" data-a="rulesToggle" aria-label="遊戲規則">' + esc(MODE_NAME[S.mode]) + '</button><span class="nx-prog">' + prog + '</span><button class="nx-menu' + (nxSheet === "menu" ? " on" : "") + '" data-a="nxMenu" aria-label="選單"><i></i><b>選單</b></button></header>';
  }
  function sheet(title, body, cls) {
    return '<div class="nx-scrim" data-a="nxClose"></div><section class="nx-sheet ' + (cls || "") + '" role="dialog"><div class="nx-sh"><h2>' + title + '</h2><button class="nx-x" data-a="nxClose" aria-label="關閉"></button></div><div class="nx-sb">' + body + "</div></section>";
  }
  function nxSheets() {
    var iHost = S.hostId === S.me && S.status === "playing";
    if (leaveAsk && S.status === "playing") {
      var ab = leaveAsk === "abort";
      return '<div class="nx-scrim" data-a="leaveNo"></div><section class="nx-sheet ask" role="dialog"><div class="nx-sb"><h2>' + (ab ? "結束本局？" : "離開房間？") + "</h2><p>" + (ab ? "所有玩家將返回房間，本局不計分。" : "使用同一台裝置輸入房號 " + esc(S.code) + "，即可返回本局。") + '</p><div class="row"><button class="btn" data-a="leaveNo">取消</button><button class="btn primary" data-a="' + (ab ? "abortYes" : "leaveYes") + '">' + (ab ? "結束" : "離開") + "</button></div></div></section>";
    }
    if (rulesOpen) return sheet("遊戲規則", rulesCard(S.mode, false), "tall");
    if (nxSheet === "log") return sheet("對局紀錄", logHtml(), "tall");
    if (nxSheet !== "menu" && !volOpen) return "";
    var h = '<div class="nx-room">房號 <b>' + esc(S.code) + "</b>" + (fb.lag >= 0 ? "<small>連線延遲約 " + (Math.round(fb.lag / 10) / 100).toFixed(2) + " 秒</small>" : "") + "</div>";
    h += '<div class="nx-two"><button class="btn" data-a="rulesToggle">遊戲規則</button><button class="btn" data-a="nxLog">對局紀錄</button></div>';
    h += "<h3>音量</h3>" + volControl() + (soundHelp ? soundHelpBox() : "");
    if (iHost && S.botPace && S.botPace.on) h += '<h3>電腦思考時間</h3><div class="pace-in">' + paceSeg() + "</div>";
    h += '<div class="nx-two end">' + (iHost ? '<button class="btn warn" data-a="abort">結束本局</button>' : "") + '<button class="btn warn" data-a="leave">離開房間</button></div>';
    return sheet("選單", h, "menu");
  }
  // 確認框在頁面最下面的玩法（交換線索）：自動捲到看得見的地方
  function showAsk() { var e = document.getElementById("leaveAsk"); if (e) e.scrollIntoView({ block: "center" }); }
  function logHtml() { return '<div class="log">' + (S.log || []).slice().reverse().map(function (l) { return "<div>" + esc(nxNow ? noBot(l.text) : l.text) + "</div>"; }).join("") + "</div>"; }

  // 玩家列：頭像、名字、膠囊（分數或張數）。v 主要數字、s 第二行、tag 正在做的事、turn 輪到他、ok 已作答、out 出局
  function seatInfo(id) {
    var Q = S.party, p = P(id) || {}, sc = scoreOf(id), o = { v: sc + " 分" }, me = S.me;
    if (!Q) {
      var pd = S.pending || {};
      if (S.mode === "kill") { o.hp = hearts(p); o.v = p.alive ? "手牌 " + p.handCount : "出局"; o.turn = id === S.turnId; o.out = !p.alive; if (pd.sing && pd.step === "sing" && pd.sing.singerId === id) o.tag = "正在唱"; return o; }
      if (pd.sing && (pd.step === "sing" || pd.step === "vote") && pd.sing.singerId === id) { o.turn = true; if (pd.step === "sing") o.tag = "正在唱"; }
      if (pd.relay && has(pd.relay.tried, id)) o.s = "唱過了";
      if (pd.guess) { var rv = pd.guess.reveal, r0 = rv && rv.results.filter(function (r) { return r.pid === id; })[0]; if (rv) o.s = !r0 || !r0.opt ? "未作答" : r0.ok ? "+" + r0.pts + "・" + r0.sec + " 秒" : "答錯"; else o.ok = has(pd.guess.answered, id); }
      return o;
    }
    var T = Q.turn === id && Q.step !== "roundEnd" && Q.step !== "reveal" && Q.step !== "result";
    switch (Q.kind) {
      case "timeline": o.v = (Q.lines[id] || []).length + " 首"; o.s = "代幣 " + (Q.tokens[id] || 0); o.turn = Q.active === id; break;
      case "undercover": o.out = Q.alive.indexOf(id) < 0; if (o.out) o.s = "出局"; o.ok = Q.step === "describe" ? has(Q.submitted, id) : Q.step === "vote" && has(Q.voted, id); break;
      case "justone": o.v = Q.guesser === id ? "猜題者" : "提示者"; o.turn = Q.guesser === id; o.ok = Q.step === "clue" ? has(Q.submitted, id) : Q.step === "check" && has(Q.confirmed, id); break;
      case "hum":
        o.turn = Q.hummer === id; if (o.turn && !Q.reveal) o.tag = Q.step === "prep" ? "準備中" : Q.syl ? "唱歌中" : "哼歌中";
        if (Q.reveal) { var hr = Q.reveal.results.filter(function (r) { return r.pid === id; })[0]; o.s = o.turn ? "+" + Q.reveal.hummerPts : hr ? (hr.ok ? "+" + hr.pts + "・" + hr.sec + " 秒" : "猜錯") : "未作答"; } else o.ok = has(Q.answered, id);
        break;
      case "keyword": if (Q.singer === id && Q.step !== "reveal") { o.turn = true; if (Q.step === "sing") o.tag = "正在唱"; } else if (has(Q.tried, id) && Q.step !== "reveal") o.s = "唱過了"; break;
      case "kwchain": o.out = has(Q.out, id); if (o.out) o.s = "本輪出局"; o.turn = T; break;
      case "draw": o.turn = Q.drawer === id; o.ok = Q.step === "draw" && has(Q.solved, id); break;
      case "emoji": o.turn = Q.giver === id; if (o.turn && Q.step !== "reveal") o.tag = "出題"; o.ok = has(Q.solved, id); break;
      case "fill": o.ok = has(Q.solved, id); break;
      case "quiz": if (Q.step === "reveal") { var qr = (Q.results || []).filter(function (r) { return r.pid === id; })[0]; o.s = !qr || qr.i === null ? "未作答" : qr.ok ? "+" + qr.pts + "・" + qr.sec + " 秒" : "答錯"; } break;
      case "telephone": o.v = Q.step === "show" ? "看作品" : id === me && Q.task && Q.task.done ? "已提交" : "傳話中"; break;
      case "dice": o.v = Q.counts[id] > 0 ? Q.counts[id] + " 顆" : "出局"; o.out = !(Q.counts[id] > 0); o.turn = Q.turn === id && Q.step === "bid"; break;
      case "bingo": if (Q.prog[id]) { o.v = Q.prog[id].lines + " 線"; o.s = "圈 " + Q.prog[id].marked + " 格"; } break;
      case "halli": o.out = has(Q.out, id); o.v = o.out ? "出局" : Q.deck[id] + " 張"; o.turn = T && Q.step === "play"; break;
      case "uno": o.v = Q.counts[id] + " 張"; o.s = sc + " 分"; o.turn = T; o.hot = Q.counts[id] === 1; break;
      case "liarbar": o.out = Q.alive.indexOf(id) < 0; o.v = o.out ? "出局" : "手牌 " + (Q.counts[id] || 0); o.wheel = Q.pulls[id] || 0; o.turn = T && Q.step === "play"; break;
      case "nimmt": o.v = (Q.heads[id] || 0) + " 頭"; o.ok = Q.step === "pick" && has(Q.picked, id); o.turn = Q.step === "choose" && Q.chooser === id; break;
      case "roach": o.v = "同種 " + Math.max.apply(null, Q.front[id] || [0]) + "/4"; o.s = "手牌 " + Q.counts[id]; o.turn = (Q.step === "give" && Q.active === id) || (!!Q.chain && Q.chain.to === id); break;
      case "muffin": o.v = Q.counts[id] + " 張"; o.s = [Q.muffin[id] ? "鬆餅時間" : "", Q.traps[id] ? "陷阱 " + Q.traps[id] : "", Q.sleep[id] ? "暫停" : ""].filter(Boolean).join("・"); o.turn = Q.turn === id; o.hot = !!Q.muffin[id]; break;
      case "phantom": Object.keys(Q.teams).forEach(function (t) { var X = Q.teams[t]; if (X.spirit === id || X.mediums.indexOf(id) >= 0) { o.v = X.spirit === id ? "幽靈" : "靈媒"; if (!Q.coop) o.s = t === "sun" ? "日隊" : "月隊"; o.turn = Q.active === t; } }); break;
      case "big2": o.v = "剩 " + Q.counts[id] + " 張"; o.s = Q.score[id] + " 分"; o.turn = T; break;
      case "sevens": o.v = "剩 " + Q.counts[id] + " 張"; o.s = "蓋 " + Q.coveredCount[id] + "・" + Q.score[id] + " 點"; o.turn = T; break;
      case "fishing": o.v = Q.pts[id] + " 分"; o.s = "累計 " + (Q.score[id] >= 0 ? "+" : "") + Q.score[id]; o.turn = T; break;
      case "chinese": o.v = Q.step === "reveal" ? Q.score[id] + " 分" : Q.ready[id] ? "已完成" : "排牌中"; o.ok = Q.step !== "reveal" && !!Q.ready[id]; if (Q.step !== "reveal") o.s = Q.score[id] + " 分"; break;
      case "boss": var bx = Q.players[id] || { money: 0, n: 0 }; o.v = bx.money + " 萬"; o.s = "手牌 " + bx.n; o.turn = Q.ng ? Q.ng.boss === id : T; o.hot = !!Q.ng && Q.ng.boss === id; if (Q.ng && Q.ng.offer && Q.ng.yes[id] === true) o.ok = true; break;
      case "island": case "pandemic": var rs = Q.roles.filter(function (X) { return X.owner === id; }); o.v = rs.map(function (X) { return Q.roleInfo[X.r].n; }).join("、") || "旁觀"; o.turn = (Q.step === "act" && Q.roles[Q.turn] && Q.roles[Q.turn].owner === id) || (Q.need != null && Q.roles[Q.need] && Q.roles[Q.need].owner === id); break;
    }
    return o;
  }
  function seatHtml(id, o, attrs, at) {
    var p = P(id), off = p && (p.left ? "已離開" : p.connected === false ? "離線" : ""), T = attrs ? "button" : "div";
    return "<" + T + (attrs ? " " + attrs : "") + ' class="pl' + (id === S.me ? " me" : "") + (o.turn ? " turn" : "") + (o.out ? " dead" : "") + (off ? " off" : "") + (attrs ? " pickable" : "") + (o.hot ? " hot" : "") + (/--x:[6-9]\d/.test(at || "") ? " rt" : "") + '"' + (at ? ' style="' + at + '"' : "") + ">" +
      '<span class="pf">' + face(id) + (id === S.me ? '<i class="you">你</i>' : "") + (o.ok ? '<i class="okk"></i>' : "") + "</span>" +
      '<span class="pt"><b class="nm">' + N(id) + "</b>" + (o.hp ? '<span class="hp">' + o.hp + "</span>" : "") +
      '<span class="pv' + (o.tag || o.dk ? " dk" : "") + '">' + (off || o.tag || o.v) + "</span>" + (o.wheel != null ? '<span class="whl w' + o.wheel + '" title="已扣 ' + o.wheel + ' 次"></span>' : "") + (o.s ? '<small class="ps">' + o.s + "</small>" : "") + "</span></" + T + ">";
  }
  // 這一局的人：照行動順序，自己排第一個；電腦玩家也在裡面
  function seatIds() {
    var Q = S.party, ids = [], add = function (id) { if (typeof id === "string" && ids.indexOf(id) < 0 && (P(id) || (Q && Q.names && Q.names[id]))) ids.push(id); };
    var base = Q && (Array.isArray(Q.seats) ? Q.seats : Array.isArray(Q.order) ? Q.order : null);
    if (base) base.forEach(add);
    S.players.forEach(function (p) { if (!base || !p.left || ids.indexOf(p.id) >= 0) add(p.id); });
    if (base) { var i = ids.indexOf(S.me); if (i > 0) ids = ids.slice(i).concat(ids.slice(0, i)); }
    return ids;
  }
  function strip(pickable) {
    var ids = seatIds();
    return '<div class="players n' + ids.length + '">' + ids.map(function (id, i) {
      var a = 90 + (i * 360) / ids.length, r = Math.PI / 180, pick = pickable && P(id) && P(id).alive && id !== S.me;
      return seatHtml(id, seatInfo(id), pick ? 'data-a="target" data-id="' + id + '"' : "", "--x:" + Math.round((50 + 43 * Math.cos(a * r)) * 10) / 10 + "%;--y:" + Math.round((50 + 43 * Math.sin(a * r)) * 10) / 10 + "%");
    }).join("") + "</div>";
  }
  function gameView() {
    var FV = fullView();
    if (FV) return FV.view(S.party);
    if (MODES[S.mode].alt) return caseView();
    var kill = S.mode === "kill", party = !!S.party, G = MODES[S.mode].group, k = S.party ? S.party.kind : S.mode;
    var prog = party ? esc(S.party.progress || "") : kill ? "第 " + S.round + " 輪・" + esc(S.phaseName) : "第 " + S.qIdx + " / " + S.qTotal + " 題";
    if (k === "roach") prog = prog.replace("第 0 手", "第 1 手"); // 第一張牌還沒交出去時引擎寫第 0 手
    if (k === "halli") { prog = '<span data-clock="' + S.party.endsAt + '"></span>'; }
    var cls = "nx g-" + G + " m-" + S.mode + " k-" + k, table = CARDS_MODE[S.mode];
    if (S.status === "ended") return '<div class="' + cls + '">' + nxTop(prog) + '<main class="nx-main"></main>' + endView() + nxSheets() + "</div>"; // 結算蓋滿整頁，底下的牌桌不用畫
    var targetMode = kill && !!sel && S.turnId === S.me && !S.pending, h = "", st, extra = "";
    if (blocked) h += '<button class="nx-note snd-fix" data-a="playBlocked">沒有聲音嗎？點這裡播放</button>';
    else if (clipBad && clipBad === clipKey) h += '<button class="nx-note snd-fix" data-a="clipRetry">你的手機無法載入這首歌，點這裡再試一次</button>';
    killActs = "";
    st = party ? partyView() : S.mode === "guess" ? guessView() : S.mode === "relay" ? relayView() : stageView(targetMode);
    if (k === "timeline") extra += timelineBoard(S.party);
    if (kill) extra += handView() + killActs;
    var ps = OWN_SEATS[S.mode] ? "" : strip(targetMode);
    var h2 = '<main class="nx-main">' + (table ? "" : ps) + '<section class="nx-mid">' + h + '<div class="stage">' + (table ? '<div class="tb">' + ps + '<div class="felt-bg"></div>' + st.t + "</div>" + st.b : st) + "</div>" + extra + "</section>" +
      '<aside class="nx-log"><h3>對局紀錄</h3>' + logHtml() + "</aside></main>";
    return '<div class="' + cls + (table ? " tbl" : "") + '">' + nxTop(prog) + h2 + nxSheets() + "</div>";
  }
  var killActs = "";
  // 結算：前三名站上頒獎台，其他人列在下面
  function endView() {
    var Q = S.party, FIN = Q && Q.final, h = "", rows = [], title = "遊戲結束", win = "", small = "", bad = false, nobody = false;
    if (S.mode === "telephone") { win = "作品都看完了"; }
    else if (S.mode === "justone" && Q) {
      var sc = Q.score, rate = JO_RATING.filter(function (r) { return sc >= Math.round((r[0] * Q.total) / 13); })[0];
      win = sc + " / " + Q.total; small = rate ? rate[1] : "";
    } else {
      var relay = S.mode !== "kill", tops = relay ? S.players.filter(function (p) { return scoreOf(p.id) === Math.max.apply(null, S.players.map(function (q) { return scoreOf(q.id); })); }) : [];
      var tie = FIN ? FIN.winners.length > 1 : relay && tops.length > 1;
      nobody = !!FIN && !FIN.big && !FIN.winners.length; bad = nobody || (Q && Q.win === false); // 例如幽靈筆跡 8 回合都沒人猜到
      win = nobody ? "無人獲勝" : FIN && FIN.big ? FIN.big : FIN ? FIN.winners.join("、") : tie ? tops.map(function (p) { return p.name; }).join("、") : (P(S.winnerId) || { name: "?" }).name;
      small = nobody ? FIN.none || "本局結束" : FIN && FIN.small ? FIN.small : tie ? "平手" : "獲勝";
      if (FIN && FIN.rank && FIN.rank.length) rows = FIN.rank.map(function (r) { return { n: noBot(r.name), id: idByName(r.name), s: r.score, t: r.score + (FIN.unit ? " " + FIN.unit : ""), note: r.note }; });
      else if (relay && !FIN) rows = S.players.slice().sort(function (a, b) { return scoreOf(b.id) - scoreOf(a.id); }).map(function (p) { return { n: p.name, id: p.id, s: scoreOf(p.id), t: scoreOf(p.id) + (S.mode === "dice" ? " 顆骰子" : " 分") }; });
    }
    var no = 0; rows.forEach(function (r, i) { if (!i || r.s !== rows[i - 1].s) no = i + 1; r.no = no; });
    // 頒獎台：前三名；有陣營或身分的遊戲（roles）和只有一個人時只列名次。贏家的名字已經在頒獎台上，就只用一行小字帶過
    if (nobody && rows.every(function (r) { return !r.s; })) rows = []; // 沒有人贏、也沒有人得分，就只放大家的頭像
    var pod = rows.length > 1 && !nobody && !(Q && Q.roles) ? rows.slice(0, 3) : [], rest = rows.slice(pod.length);
    var byName = !nobody && (FIN ? !FIN.big : S.mode !== "telephone" && S.mode !== "justone"), names = !byName ? [] : FIN ? FIN.winners.map(noBot) : win.split("、");
    var wins = byName ? (FIN ? FIN.winners.map(idByName) : names.map(idByName)).filter(Boolean) : FIN ? (FIN.winners || []).map(idByName).filter(Boolean) : [], mine = !bad && !(tie && byName) && wins.indexOf(S.me) >= 0, cheer = mine ? '<div class="ov-me">恭喜你獲勝</div>' : "";
    var fc = function (id, n) { return '<span class="pf">' + (id ? face(id) : '<span class="fc"><i>' + esc(n.charAt(0)) + "</i></span>") + (id && id === S.me ? '<i class="you">你</i>' : "") + "</span>"; };
    var note = function (r) { return r.note ? '<small class="rk-note">' + esc(r.note) + "</small>" : ""; };
    h += '<div class="overlay' + (bad ? " bad" : "") + '"><div class="ov-in"><div class="ov-t"><i></i><b>' + title + "</b><i></i></div>";
    if (cheer && small === "獲勝") small = ""; // 牌子上已經寫了
    if (pod.length && byName) h += cheer && !small ? "" : '<div class="ov-w"><b>' + (wins.length > 3 ? wins.length + " 人" : esc(noBot(win))) + "</b> " + esc(small) + "</div>";
    else h += '<div class="big' + (win.length > 5 ? " long" : "") + '">' + esc(noBot(win)) + "</div>" + (small ? '<div class="small">' + esc(small) + "</div>" : "");
    h += cheer;
    if (rows.length) {
      if (!pod.length && wins.length) h += '<div class="ov-team hero">' + wins.slice(0, 6).map(function (id) { return '<span class="win">' + fc(id, "") + (rows.length === 1 ? '<b class="pv">' + rows[0].t + "</b>" : "") + "</span>"; }).join("") + "</div>";
      if (rows.length > 1 || !wins.length) h += '<div class="ranklist">' + (pod.length ? '<div class="pod p' + pod.length + '">' + pod.map(function (r, i) { return '<div class="pd-' + (i + 1) + " r" + Math.min(3, r.no) + '">' + fc(r.id, r.n) + "<b>" + esc(r.n) + '</b><span class="pv' + (String(r.t).length > 7 ? " lg" : "") + '">' + r.t + "</span>" + note(r) + "<em><u>" + r.no + "</u></em></div>"; }).join("") + "</div>" : "") +
        (rest.length ? '<div class="rrs' + (rest.length > 3 ? " two" : "") + '">' + rest.map(function (r) { return '<div class="rr' + (r.id === S.me ? " me" : "") + '"><em>' + r.no + "</em>" + (r.id ? face(r.id) : "") + "<span>" + esc(r.n) + note(r) + '</span><b class="pv">' + r.t + "</b></div>"; }).join("") + "</div>" : "") + "</div>";
    } else {
      // 沒有分數的：贏家放大在上面；大家一起玩的（一字提示、傳情畫意）放所有人的頭像
      var lose = wins.length ? S.players.filter(function (p) { return wins.indexOf(p.id) < 0; }) : S.players, one = function (id, n, c) { return "<span" + (c ? ' class="' + c + '"' : "") + ">" + fc(id, n) + "<b>" + esc(n) + "</b></span>"; };
      h += '<div class="ov-mid">' + (wins.length ? '<div class="ov-team hero">' + wins.map(function (id) { return '<span class="win">' + fc(id, "") + "</span>"; }).join("") + "</div>" : "") + '<div class="ov-team n' + lose.length + (wins.length ? " sub" : "") + '">' + lose.map(function (p) { return one(p.id, p.name); }).join("") + "</div></div>";
    }
    return h + endButtons() + "</div></div>";
  }
  function idByName(n) {
    var hit = S.players.filter(function (p) { return p.name === n; })[0], nm = S.party && S.party.names;
    if (hit) return hit.id;
    return (nm && Object.keys(nm).filter(function (id) { return nm[id] === n; })[0]) || "";
  }
  // 倒數：「剩 40 秒」和長條同一列。長條用位移（data-x），不用改寬度，手機才不會一直重新排版
  function timerBar() {
    if (!S.timerEndsAt) return "";
    var NX = nxNow;
    if (S.botTime) { var th = '<div class="timer think"><i></i></div>', tt = '<div class="timer-t think">' + esc(thinker()) + '<span class="dots" aria-hidden="true"><b>・</b><b>・</b><b>・</b></span></div>'; return NX ? '<div class="tmr think">' + tt + th + "</div>" : th + tt; }
    var start = S.timerStartsAt || S.now, total = Math.max(1, S.timerEndsAt - start);
    var bar = '<div class="timer"><i data-ends="' + S.timerEndsAt + '" data-total="' + total + '"' + (NX ? " data-x" : "") + "></i></div>", txt = '<div class="timer-t" data-ends-t="' + S.timerEndsAt + '" data-start="' + start + '"></div>';
    return NX ? '<div class="tmr" data-low="' + S.timerEndsAt + '">' + txt + bar + "</div>" : bar + txt;
  }
  function optBtn(s, action, enabled, used) {
    return opt(esc(s.title), esc(s.artist), used ? "used" : "", enabled && !used ? 'data-a="' + action + '" data-id="' + esc(s.id) + '"' : "disabled", diffTag(s.difficulty));
  }
  var WAVE = '<i class="wave"><b></b><b></b><b></b><b></b><b></b><b></b><b></b></i>';
  function onAir(id, on) { return '<div class="onair' + (on ? " on" : "") + '">' + WAVE + face(id, "xl") + WAVE + "</div>"; }

  // 唱歌與投票（兩種玩法共用）
  function singView(pd) {
    var me = S.me, h = "", b = "";
    var sg = pd.sing, singing = sg.singerId === me;
    h += onAir(sg.singerId, pd.step === "sing") + '<div class="head">' + N(sg.singerId) + (pd.step === "sing" ? " 正在唱" : " 演唱完畢，開始投票") + "</div>";
    if (!sg.hideTitle) h += '<div class="song">〈' + esc(sg.title) + "〉<small>" + esc(sg.artist) + (sg.noPrompt ? "（歌手對決：自由選唱）" : "") + "</small></div>";
    if (sg.clip && pd.step === "sing" && fb.now() < sg.clip.at + (sg.clip.to - sg.clip.from) * 1000) h += '<div class="desc">先播放一段原曲，播放完畢後接著演唱</div>';
    if (sg.prompt) h += '<div class="lyric"><span class="lb">提示歌詞</span>' + esc(sg.prompt) + "</div>";
    if (sg.answer) h += '<div class="lyric answer"><span class="lb">答案歌詞（供評審參考）</span>' + esc(sg.answer) + "</div>";
    if (pd.step === "vote" && S.answerClip) h += '<div class="desc">正在播放原曲接續的段落，協助判斷</div>' + ansReplayBtn(S.answerClip);
    else if (singing && sg.prompt && pd.step === "sing") h += '<div class="desc">請接著提示歌詞唱下去。</div>';
    else if (!sg.prompt && !sg.noPrompt && pd.step === "sing") h += '<div class="desc">' + (singing ? "從原曲停下的地方接著唱下去。" : "聆聽原曲停下的位置，判斷他能否接唱") + "</div>";
    var J = S.judge, rule;
    if (!sg.noPrompt && !sg.hasLyrics && !sg.hasMelody) rule = "這首歌尚無歌詞與參考旋律，演唱完畢後由所有玩家投票；判定唱對後會記錄旋律，下次即可自動比對。";
    else if (!sg.noPrompt && !sg.hasLyrics) rule = "這首歌以旋律比對。";
    else if (!sg.prompt && sg.hasLyrics) rule = "唱出的歌詞會與整首歌的歌詞比對（歌名不計分，須唱出歌名以外至少 6 個字的歌詞）" + (sg.hasMelody ? "，也會比對旋律。" : "。");
    else rule = (J.mode === "all" ? "旋律與歌詞兩項都須過關" : "歌詞過關即算唱對；聽不到歌詞時才比對旋律，歌詞明顯不符時交由所有玩家投票") + (sg.noPrompt || sg.hasMelody ? "" : "（本題尚無參考旋律，只比對歌詞）") + "。歌名與提示歌詞不計分。";
    var give = '<button class="btn" data-a="act" data-v="giveup">放棄（視為唱錯）</button>';
    if (pd.step === "sing") {
      if (singing) {
        if (!MKAudio.supported() || micFailed) {
          h += '<div class="desc">' + (micFailed ? "無法使用麥克風" : "此瀏覽器無法錄音") + "，演唱完畢後改由投票判定。</div>";
          b = '<button class="btn primary" data-a="act" data-v="done">結束演唱</button>' + give;
        } else if (!rec) {
          h += '<div class="desc">按下「開始唱」會開始錄音，系統自動比對。' + esc(rule) + "</div>";
          b = '<button class="btn primary" data-a="recStart">開始唱</button>' + give;
        } else if (rec.sending) h += '<div class="desc">分析中…</div>';
        else {
          h += '<div class="desc"><span class="rec-dot"></span>錄音中，唱完後按「結束演唱」；時間到會自動送出</div><div class="meter"><i id="recLevel"></i></div><div class="heard" id="recText">' + esc(rec.text) + "</div>";
          b = '<button class="btn primary" data-a="recStop">結束演唱</button>' + give;
        }
      } else h += '<div class="desc">請仔細聆聽。系統會自動判定，分數接近門檻時才請所有玩家投票。<br>' + esc(rule) + "</div>";
    } else {
      if (pd.scores && pd.scores.lyric == null && pd.scores.melody == null) h += '<div class="desc">本次無法自動比對（沒有參考旋律，也沒有語音辨識結果），請所有玩家投票</div>';
      else if (pd.scores) h += '<div class="desc">' + (pd.scores.note ? "系統" + esc(pd.scores.note) + "，無法確定" : "自動比對分數接近門檻") + '，請所有玩家決定</div><div class="scores"><span class="score">歌詞 ' + (pd.scores.note ? esc(pd.scores.note) : pctText(pd.scores.lyric)) + '</span><span class="score">旋律 ' + pctText(pd.scores.melody) + "</span></div>" + (pd.scores.transcript ? '<div class="heard">系統聽到：' + esc(pd.scores.transcript) + "</div>" : "");
      var voter = (pd.voters || []).indexOf(me) >= 0;
      if (voter && pd.myVote === null) b = '<button class="btn good" data-a="vote" data-v="1">唱對了</button><button class="btn bad" data-a="vote" data-v="0">唱錯了</button>';
      else h += '<div class="desc">' + (voter ? "你投了「" + (pd.myVote ? "唱對了" : "唱錯了") + "」，" : "") + "等待投票（" + (pd.voted || []).length + " / " + (pd.voters || []).length + "）</div>";
    }
    return px(h + timerBar(), "gr") + acts(b);
  }

  // 公布答案時，在每個選項旁邊放選了它的人的頭像
  function whoPicked(pids) {
    if (!pids.length) return "";
    return '<span class="who">' + pids.map(function (id) { return face(id, id === S.me ? "me" : ""); }).join("") + "</span>";
  }
  function vinyl(art, spin) { return '<div class="vinyl' + (spin ? " spin" : "") + '"><img src="' + NXI("vinyl") + '" alt="">' + (art ? '<img class="lab" src="' + esc(art) + '" alt="" data-x="1">' : "") + "</div>"; }
  function NXI(n) { return "neon/img/" + n + ".webp?v=@@NEON_V@@"; }
  function answerLine(title, artist, more) { return '<div class="reveal-title">〈' + esc(title) + "〉<small>" + esc(artist) + (more || "") + "</small></div>"; }
  function guessView() {
    var pd = S.pending, me = S.me;
    if (S.status === "ended") return px(hd("猜歌結束"));
    if (!pd || !pd.guess) return px(vinyl("", true) + hd("準備下一題…"));
    var g = pd.guess, rv = g.reveal, last = S.qIdx === S.qTotal ? "最後一題，分數加倍" : "";
    if (rv) {
      return px(vinyl(rv.art) + answerLine(rv.title, rv.artist) + timerBar()) + '<div class="opts">' + g.options.map(function (o) {
        var cls = o.id === rv.correctId ? "right" : o.id === g.mine ? "wrong" : "";
        var who = rv.results.filter(function (r) { return r.opt === o.id; }).map(function (r) { return r.pid; });
        return opt(esc(o.title), esc(o.artist), cls, null, whoPicked(who));
      }).join("") + "</div>" + ansReplayBtn(S.answerClip);
    }
    var open = fb.now() >= g.openAt;
    var h = px(vinyl("", true) + hd(g.clip ? (open ? "這是哪首歌？" : "準備聆聽…") : "本題沒有原曲片段", (last ? last + "・" : "") + "已作答 " + g.answered.length + " / " + S.players.filter(function (p) { return p.connected; }).length) + timerBar());
    h += '<div class="opts">' + g.options.map(function (o) {
      return opt(esc(o.title), esc(o.artist), g.mine === o.id ? "picked" : "", open && !g.mine ? 'data-a="guess" data-id="' + esc(o.id) + '"' : "disabled");
    }).join("") + "</div>";
    if (!open) setTimeout(function () { if (S && S.pending && S.pending.guess && !S.pending.guess.reveal) render(); }, Math.max(50, g.openAt - fb.now() + 30));
    return h;
  }
  function padBar() {
    var cur = pad || { color: PAD_COLORS[0], size: PAD_BRUSH[2], esize: PAD_ERASE[2], eraser: false }, er = !!cur.eraser, rg = er ? PAD_ERASE : PAD_BRUSH, sz = er ? cur.esize : cur.size;
    var h = '<div class="pad-bar"><div class="seg pad-seg"><button class="' + (er ? "" : "on") + '" data-a="padTool" data-v="pen">筆刷</button><button class="' + (er ? "on" : "") + '" data-a="padTool" data-v="eraser">橡皮擦</button><button data-a="padUndo">復原</button><button data-a="padClear">清除</button></div>';
    h += '<div class="pad-size"><span class="pad-dotbox" id="padDot">' + padSizeDot(cur) + '</span><input type="range" id="padSizeR" min="' + rg[0] + '" max="' + rg[1] + '" step="1" value="' + sz + '" aria-label="' + (er ? "橡皮擦" : "筆刷") + '粗細"><b id="padSizeV">' + sz + "</b></div>";
    h += '<div class="pad-colors' + (er ? " off" : "") + '">' + PAD_COLORS.map(function (c) { return '<button class="sw' + (!er && cur.color === c ? " on" : "") + '" style="background:' + c + '" data-a="padColor" data-v="' + c + '" aria-label="顏色"></button>'; }).join("") + "</div>";
    return h + "</div>";
  }
  // 輸入框＋紅色按鈕
  function ask(id, ph, act, label, max, cls) { return '<div class="ask' + (cls ? " " + cls : "") + '"><input id="' + id + '" class="field" maxlength="' + (max || 40) + '" placeholder="' + ph + '" autocomplete="off"><button class="btn primary" data-a="' + act + '">' + label + "</button></div>"; }
  function drawView(P) {
    var me = S.me, drawer = P.drawer === me, h = "";
    if (P.step === "choose") {
      if (drawer) return px(hd("輪到你畫", "選擇一個題目來畫" + (P.songs ? "（都是歌名）" : "")) + timerBar()) + '<div class="opts c">' + P.options.map(function (w, i) { return opt(esc(w), "", "", 'data-a="drPick" data-v="' + i + '"'); }).join("") + "</div>";
      return px(onAir(P.drawer) + hd(N(P.drawer) + " 正在選題目…") + timerBar(), "gr");
    }
    var rev = P.step === "reveal", t;
    if (drawer && !rev) t = word("你要畫的" + (P.songs ? "歌名" : "題目"), P.word, "不能寫字、注音或英文");
    else if (rev) t = word("答案", P.word, P.artist ? esc(P.artist) : "");
    else if (P.word) t = word("你猜對了 +" + P.myPts, P.word);
    else t = word((P.songs ? "猜歌名" : "猜題目") + "・" + Array.from(P.pattern).length + " 個字" + (P.hint ? "・提示 " + P.hint : ""), P.pattern, "", "pattern");
    h += px('<div class="head sr">' + (drawer ? "輪到你畫" : N(P.drawer) + " 正在畫") + "</div>" + t + timerBar(), "sm") + padSlot(P.canvas, drawer && !rev ? "draw" : "view");
    if (!drawer && !rev && !P.word) {
      h += ask("drGuess", "輸入你的答案", "drGuess", "猜", 20);
      if (P.myClose) h += '<div class="nx-tip hot">「' + esc(P.myClose) + "」很接近了</div>";
    }
    h += guessFeed(P.feed);
    if (drawer && !rev) h += acts('<button class="btn" data-a="drSkip">放棄並公布答案</button>');
    return h;
  }

  // ── 傳情畫意 ──
  function telephoneView(P) {
    if (P.show) {
      var s = P.show, h = '<div class="head">' + N(s.owner) + " 的本子<small>第 " + (s.book + 1) + " / " + s.books + " 本</small></div>";
      if (s.page < 0 || !s.cur) h = px(h + word("最初的題目", s.word), "gr");
      else {
        var c = s.cur, dw = c.type === "draw", say = '<div class="desc">第 ' + (s.page + 1) + " / " + s.pages + " 頁・" + N(c.by) + (dw ? " 畫的" : " 猜的") + "</div>";
        if (dw) h = px(h + say + (s.prevText || s.page === 0 ? '<div class="desc">他看到的是：「' + esc(s.page === 0 ? s.word : s.prevText) + "」</div>" : ""), "sm") + padSlot(c.canvas, "view");
        else h = px(h + onAir(c.by) + say + word("他認為這張圖是", c.text), "gr");
      }
      if (S.status !== "ended") h += '<div class="nx-tip">每位玩家都可以翻頁，所有玩家看到的畫面會同步切換。</div>' + acts('<button class="btn" data-a="tpPrev">上一頁</button><button class="btn primary" data-a="tpNext">下一頁</button>');
      return h;
    }
    var t = P.task;
    if (!t) return px(hd("傳情畫意進行中…"), "gr");
    if (t.type === "draw") return px('<div class="head">' + (t.firstPage ? "畫出你的題目" : "依照這段文字畫出來") + "</div>" + word(t.firstPage ? "題目" : "上一棒寫的是", t.prompt, "不能寫字") + timerBar(), "sm") +
      (t.done ? padSlot(t.canvas, "view") + '<div class="nx-tip">已提交，等待其他玩家（已完成 ' + P.doneCount + " 人）…</div>" : padSlot(t.canvas, "draw") + acts('<button class="btn primary" data-a="tpDone">完成並提交</button>'));
    return px(hd("這張圖畫的是什麼？") + timerBar(), "sm") + padSlot(t.viewCanvas, "view") +
      (t.done ? '<div class="nx-tip">你寫了「' + esc(t.mine) + "」，等待其他玩家（已完成 " + P.doneCount + " 人）…</div>" : ask("tpText", "寫下你看到的", "tpText", "交出去", 24));
  }

  // ── 吹牛骰 ──
  var DIE = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  function die(v, cls, attrs) { var T = attrs ? "button" : "span"; return "<" + T + (attrs ? " " + attrs : "") + ' class="die d' + v + (cls ? " " + cls : "") + '" aria-label="' + v + ' 點"><i></i></' + T + ">"; }
  function diceView(P) {
    var me = S.me, mine = P.turn === me && P.step === "bid", h = "";
    if (P.result) {
      var r = P.result;
      h += px('<div class="head">開骰！</div><div class="bidl">' + N(r.opener) + " 開了 " + N(r.bid.by) + " 喊的 <b>" + r.bid.qty + " 個</b>" + die(r.bid.face) + '</div><div class="desc">場上實際有 ' + r.count + " 個" + (r.wild ? "（含萬用的一點）" : "") + '</div><div class="gain">' + N(r.loser) + " 落敗，失去 1 顆骰子</div>" + timerBar());
      return h + px('<div class="dice-all">' + P.order.filter(function (id) { return P.allDice[id]; }).map(function (id) {
        return "<div>" + face(id) + "<span>" + N(id) + "</span><b>" + P.allDice[id].map(function (v) { return die(v, v === r.bid.face || (r.wild && v === 1) ? "hit" : "no"); }).join("") + "</b></div>";
      }).join("") + "</div>", "sm");
    }
    h += px('<div class="head' + (mine ? "" : " q") + '">' + (mine ? "輪到你喊" : N(P.turn) + " 正在思考…") + "</div>" +
      (P.bid ? '<div class="bidl xl">' + N(P.bid.by) + " 喊：<b>" + P.bid.qty + " 個</b>" + die(P.bid.face) + "</div>" : '<div class="bidl">尚無玩家喊，第一位玩家至少須喊 ' + P.minQty + " 個</div>") +
      '<div class="desc">' + (P.wild ? "一點萬用（可以當作任何點數）" : "已有玩家喊過一點，一點不再萬用") + "</div>" + timerBar());
    var d = '<div class="dice-mine"><small>你的骰子（只有你看得到）</small><div>' + (P.myDice.length ? P.myDice.map(function (v) { return die(v); }).join("") : "你已出局") + "</div></div>", b = "";
    if (mine) {
      if (!diceSel || diceSel.round !== P.round || diceSel.hist !== P.history.length) { var dd = diceDefault(P); diceSel = { round: P.round, hist: P.history.length, qty: dd.qty, face: dd.face }; }
      var dMin = P.bid ? P.bid.qty : P.minQty, dBad = diceBad(P);
      d += '<div class="dice-bid"><div class="dqr"><button class="btn" data-a="dQty" data-v="-1"' + (diceSel.qty <= dMin ? " disabled" : "") + ' aria-label="減少">－</button><b class="dq">' + diceSel.qty + ' 個</b><button class="btn" data-a="dQty" data-v="1"' + (diceSel.qty >= P.total ? " disabled" : "") + ' aria-label="增加">＋</button></div>';
      d += '<div class="dice-faces">' + [1, 2, 3, 4, 5, 6].map(function (f) { return die(f, diceSel.face === f ? "on" : "", 'data-a="dFace" data-v="' + f + '"'); }).join("") + "</div>" + (dBad ? '<div class="nx-tip">' + dBad + "</div>" : "") + "</div>";
      b = '<button class="btn' + (P.bid ? "" : " primary") + '" data-a="dBid"' + (dBad ? " disabled" : "") + ">喊 " + diceSel.qty + " 個 " + diceSel.face + " 點</button>" + (P.bid ? '<button class="btn primary" data-a="dOpen">開！</button>' : "");
    }
    h += px(d, "sm");
    if (P.history.length) h += '<div class="feed">' + P.history.slice().reverse().map(function (x) { return "<div><b>" + N(x.by) + "</b><span>" + x.qty + " 個 " + x.face + " 點" + (x.auto ? "（時間到自動喊）" : "") + "</span></div>"; }).join("") + "</div>";
    return h + acts(b);
  }

  // ── 歌卡比大小 ──：點一張選起來，再按「打出這張」（或再點一次）
  var ctSel = null, ctKey = null;
  function songCard(c, cls, attrs, ex) { var T = attrs != null ? "button" : "div"; return "<" + T + (attrs ? " " + attrs : "") + ' class="sgc' + (cls ? " " + cls : "") + '"><b class="ti">' + esc(c.title) + '</b><span class="ar">' + esc(c.artist) + "</span>" + (ex || "") + "</" + T + ">"; }
  function cardsView(P) {
    var me = S.me, t = P.topic, top = '<div class="word-card"><small>' + (t.vote ? "由玩家投票決定" : "選出最符合的一首歌") + '</small><b class="topic">' + esc(t.text) + "</b>" + (t.note ? "<small>" + esc(t.note) + "</small>" : "") + "</div>";
    var key = P.round + "|" + P.step; if (key !== ctKey) { ctKey = key; ctSel = null; }
    if (P.step === "pick") {
      return px(top + (P.myPlay ? '<div class="desc">已出牌，等待其他玩家（已出牌 ' + P.playedCount + " 人）…</div>" : "") + timerBar()) + '<div class="sgs">' + P.hand.map(function (c) {
        return songCard(c, (P.myPlay || ctSel) === c.id ? "picked" : P.myPlay ? "dim" : "", !P.myPlay ? 'data-a="cPlay" data-id="' + esc(c.id) + '"' : "disabled");
      }).join("") + "</div>" + (P.myPlay ? "" : acts('<button class="btn primary" data-a="cGo"' + (ctSel ? "" : " disabled") + ">打出這張</button>"));
    }
    if (P.step === "vote") return px(top + '<div class="desc">' + (P.myVote ? "已投票，等待其他玩家（" + P.votedCount + "）…" : "投票給你認為最符合的一首（不能投給自己）") + "</div>" + timerBar()) + '<div class="sgs">' + P.played.map(function (c) {
      var own = c.by === me, can = !P.myVote && !own && P.myPlay;
      return songCard(c, P.myVote === c.by ? "picked" : own ? "dim" : "", can ? 'data-a="cVote" data-id="' + esc(c.by) + '"' : "disabled", own ? "<em>你打出的</em>" : "");
    }).join("") + "</div>";
    return px(top + timerBar()) + '<div class="opts">' + P.played.slice().sort(function (x, y) { return (y.win ? 1 : 0) - (x.win ? 1 : 0); }).map(function (c) {
      var val = t.vote ? (c.val || 0) + " 票" : c.val == null ? (t.lyrics ? "查無歌詞" : "沒有資料") : c.val + " " + t.unit;
      return opt(esc(c.title), esc(c.artist), c.win ? "right" : "", null, '<b class="val">' + val + "</b>" + face(c.by, c.by === me ? "me" : ""));
    }).join("") + "</div>";
  }
  // 錄音中的畫面（關鍵字接唱兩種版本共用）；回傳 [面板裡的字, 下面的按鈕]
  function singRec(R, pre, tip) {
    var give = '<button class="btn" data-a="' + pre + 'Giveup">放棄</button>', stop = '<button class="btn primary" data-a="' + pre + 'Stop">結束演唱</button>';
    if (!MKAudio.supported() || micFailed) return ['<div class="desc">此瀏覽器無法錄音，演唱完畢後由所有玩家投票。</div>', stop + give];
    if (!R) return [tip ? '<div class="desc">' + tip + "</div>" : "", '<button class="btn primary" data-a="' + pre + 'Start">開始唱</button>' + give];
    if (R.sending) return ['<div class="desc">分析中…</div>', ""];
    return ['<div class="desc"><span class="rec-dot"></span>錄音中…</div><div class="meter"><i id="recLevel"></i></div><div class="heard" id="recText">' + esc(R.text) + "</div>", stop + give];
  }
  function kwchainView(P) {
    var me = S.me, h = "", b = "";
    h += '<div class="head q">輪流接唱這個字</div>' + word("", P.word) + '<div class="desc">直接唱出含有這個字的歌詞；本輪唱過的歌不能再唱</div>';
    if (P.step === "reveal") h += '<div class="gain">' + (P.winner ? N(P.winner) + " 留到最後，+100" : "本輪無人留下") + "</div>";
    else if (P.step === "turn") { if (P.turn === me) { var r = singRec(kcRec, "kc"); h += r[0]; b = r[1]; } else h += '<div class="gain">輪到 ' + N(P.turn) + "</div>"; }
    else if (P.step === "check") h += '<div class="kw-check"><span class="ar-spin"></span>' + N(P.turn) + " 演唱完畢，正在比對是哪首歌…</div>" + (P.sung && P.sung.transcript ? '<div class="heard">系統聽到：' + esc(P.sung.transcript) + "</div>" : "");
    else if (P.step === "vote") {
      h += '<div class="desc">' + N(P.turn) + (P.sung.title ? " 唱了〈" + esc(P.sung.title) + "〉。" : " 演唱完畢。") + (P.sung.transcript ? "系統聽到：「" + esc(P.sung.transcript) + "」" : "") + "</div>" + (P.note ? '<div class="kw-note">' + esc(P.note) + "</div>" : "");
      if (P.turn !== me && P.myVote === null) b = '<button class="btn good" data-a="kcVote" data-v="1">有唱到這個字</button><button class="btn bad" data-a="kcVote" data-v="0">沒有唱到</button>';
      else h += '<div class="desc">等待投票（' + P.voted.length + "）</div>";
    }
    h = px(h + timerBar(), P.used.length ? "" : "gr");
    if (P.used.length) h += px('<h4>本輪唱過的歌</h4><div class="feed">' + P.used.slice().reverse().map(function (u) { return "<div><b>" + N(u.by) + "</b><span>" + (u.song || u.title ? "〈" + esc(u.song ? u.song.title : u.title) + "〉" : "（玩家投票通過）") + (u.song && u.song.artist ? "<small>" + esc(u.song.artist) + "</small>" : "") + "</span></div>"; }).join("") + "</div>", "sm");
    return h + acts(b);
  }

  // ── 德國心臟病 ──
  function hgCard(c, P) {
    if (!c) return '<div class="hg-card empty"></div>';
    var f = P.fruits[c.f], icons = "";
    for (var i = 0; i < c.n; i++) icons += "<i>" + f.e + "</i>";
    return '<div class="hg-card f' + c.f + ' n' + c.n + '">' + icons + "</div>";
  }
  function halliView(P) {
    var me = S.me, h = "", t = "";
    if (hgSeen[P.seq] == null) hgSeen[P.seq] = fb.now();
    if (hgGo && (hgGo.seq !== P.seq || P.turn !== me || Date.now() - hgGo.at >= 2500)) hgGo = null; // 新的牌到了，或太久沒有回應：可以再按
    if (P.bell && P.bell.n !== hgBellHeard) { hgBellHeard = P.bell.n; if (P.bell.pid !== me) bellSound(); } // 別人按鈴：馬上聽到
    if (P.bell && P.step === "play") t += '<div class="gain">' + N(P.bell.pid) + " 按鈴</div>";
    if (P.last && P.step === "pause") {
      var L = P.last;
      if (L.win) t += '<div class="gain">' + N(L.win) + " 最快按鈴（" + L.rt + " 秒），收取 " + L.n + " 張</div>";
      L.wrong.forEach(function (x) { t += '<div class="gain no">' + N(x.pid) + " 按錯，支付其他玩家共 " + x.gave + " 張</div>"; });
    }
    var n = P.order.length, many = n > 3, i0 = Math.max(0, P.order.indexOf(me)), ord = P.order.slice(i0).concat(P.order.slice(0, i0)); // 四個人以上縮成一排四張，所有的牌和鈴才能同時看到
    h += '<div class="hg-table' + (many ? " many" : "") + " n" + n + '">' + ord.map(function (id) {
      var out = P.out.indexOf(id) >= 0;
      return '<div class="hg-seat' + (id === P.turn && P.step === "play" ? " turn" : "") + (out ? " out" : "") + (id === me && hgGo ? " going" : "") + '">' + hgCard(P.tops[id], P) + '<div class="hg-name">' + N(id) + "<small>桌上 " + P.up[id] + "</small></div></div>";
    }).join("") + "</div>";
    h = px(h + (t || '<div class="nx-pill">同一種水果剛好 5 個就按鈴</div>') + '<div class="head sr">' + (P.step === "pause" ? "結算中…" : P.turn === me ? "輪到你翻開牌" : "輪到 " + N(P.turn) + " 翻開牌") + "</div>" + timerBar(), "gr");
    if (S.status !== "playing") return h;
    var rang = hgRang[P.seq], flipMe = P.turn === me && P.step === "play";
    return h + '<div class="acts hg-bar"><button class="hg-bell' + (rang ? " rang" : "") + (P.bell ? " hit" : "") + '" data-a="hgRing" data-fast' + (P.step !== "play" || rang ? " disabled" : "") + '><img src="' + NXI("bell") + '" alt=""><span>' + (rang ? "已按鈴" : "叮！") + "</span></button>" +
      '<button class="btn' + (flipMe ? ' primary" data-a="hgFlip" data-fast' + (hgGo ? " disabled" : "") : '" disabled') + ">" + (flipMe ? "翻開" : P.step === "play" ? "等待<br>" + N(P.turn) : "結算中") + "</button></div>";
  }

  // ── UNO ──
  var UNO_SYM = { skip: "⊘", rev: "⇄", d2: "+2", wild: "W", w4: "+4" };
  function unoCard(c, attrs, cls) {
    var v = c.v === "wild" ? '<i class="w4c"></i>' : c.v === "skip" ? '<svg class="us" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4"/><path d="M6.2 17.8 17.8 6.2"/></svg>' : c.v === "rev" ? '<svg class="us" viewBox="0 0 24 24"><path d="M4 9h13l-4-4M20 15H7l4 4"/></svg>' : UNO_SYM[c.v] || c.v;
    return "<" + (attrs ? "button " + attrs : "div") + ' class="uno-card c-' + c.c + (cls ? " " + cls : "") + '"><span>' + v + "</span></" + (attrs ? "button" : "div") + ">";
  }
  function unoView(P) {
    var me = S.me, mine = P.turn === me && P.step === "play", h = "", over = P.step === "roundEnd" || S.status === "ended";
    var CN = { r: "紅", y: "黃", g: "綠", b: "藍" };
    h += '<div class="head">' + (over ? (P.roundWin ? N(P.roundWin.pid) + " 出完手牌，+" + P.roundWin.pts + " 分" : "本局結束") : mine && P.pending ? "累積 +" + P.pending + "，請疊加或抽取 " + P.pending + " 張" : mine ? "輪到你出牌" : "輪到 " + N(P.turn) + (P.pending ? "（累積 +" + P.pending + "）" : "")) + "</div>";
    h += '<div class="uno-table"><div class="uno-pile glow-' + P.color + '">' + unoCard(P.top, null, "big") + '</div><div class="uno-deck"><img src="' + NXI("back") + '" alt="牌堆"></div></div>';
    h += '<div class="uno-info"><span><i class="cd c-' + P.color + '"></i>現在是' + CN[P.color] + "色</span><span>" + (P.dir === 1 ? "順時針" : "逆時針") + "</span><span>牌堆剩 " + P.deckCount + " 張</span></div>";
    if (P.last) h += '<div class="desc last">' + esc(noBot(P.last.text)) + "</div>";
    if (P.risk && P.risk !== me) h += '<div class="row c"><button class="btn primary" data-a="unoCatch">抓！' + N(P.risk) + " 未宣告 UNO</button></div>";
    if (over) {
      if (P.hands) h += '<div class="feed">' + P.order.filter(function (id) { return P.hands[id].length; }).map(function (id) { return "<div><b>" + N(id) + '</b><span class="mini">' + P.hands[id].map(function (c) { return unoCard(c, null, "xs"); }).join("") + "</span></div>"; }).join("") + "</div>";
      return px(h + timerBar(), "gr");
    }
    h = px(h + timerBar());
    if (mine && unoWild) return h + px('<div class="head">選擇一個顏色</div><div class="uno-pick">' + ["r", "y", "g", "b"].map(function (c) { return '<button class="uno-card c-' + c + '" data-a="unoColor" data-v="' + c + '"><span>' + CN[c] + "</span></button>"; }).join("") + "</div>", "sm") + acts('<button class="btn" data-a="unoColor" data-v="">取消</button>');
    var can = {};
    P.canPlay.forEach(function (id) { can[id] = 1; });
    var um = hsMode.uno || "color", UC = { r: 0, y: 1, g: 2, b: 3, w: 4 }, UV = function (c) { var n = Number(c.v); return isNaN(n) ? { skip: 10, rev: 11, d2: 12, wild: 13, w4: 14 }[c.v] || 15 : n; };
    var uh = P.hand.slice().sort(function (a, b) { return um === "num" ? UV(a) - UV(b) || UC[a.c] - UC[b.c] : um === "play" ? (can[b.id] ? 1 : 0) - (can[a.id] ? 1 : 0) || UC[a.c] - UC[b.c] || UV(a) - UV(b) : UC[a.c] - UC[b.c] || UV(a) - UV(b); });
    var hh = '<div class="hs-bar"><small>排序</small><div class="seg">' + [["color", "顏色"], ["num", "數字"], ["play", "可打出優先"]].map(function (o) { return '<button data-a="hsSort" data-v="uno:' + o[0] + '" class="' + (um === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div></div>";
    hh += '<div class="uno-hand" style="--k:' + perRow(uh.length, 7) + '">' + uh.map(function (c) { var ok = mine && can[c.id]; return unoCard(c, ok ? 'data-a="unoPlay" data-id="' + esc(c.id) + '"' : "disabled", ok ? "can" : mine ? "dim" : ""); }).join("") + "</div>";
    var btns = "";
    if (mine && P.pending) btns += '<button class="btn" data-a="unoDraw">抽取 ' + P.pending + " 張</button>";
    else if (mine && !P.drawn) btns += '<button class="btn" data-a="unoDraw">抽取 1 張</button>';
    if (mine && P.drawn) btns += '<button class="btn" data-a="unoPass">跳過</button>';
    if (P.hand.length <= 2 && !P.saidUno) btns += '<button class="btn primary" data-a="unoSay">UNO!</button>';
    return h + px(hh, "sm") + acts(btns);
  }
  // 一排放幾張：先看一排放不放得下，放不下就平均分成兩、三排
  function perRow(n, max) { var rows = Math.ceil(n / max); return Math.max(Math.min(n, 5), Math.ceil(n / Math.max(1, rows))); }

  // ── Emoji 猜歌 ──
  function guessFeed(feed) {
    if (!feed.length) return "";
    return '<div class="feed">' + feed.slice().reverse().map(function (f) {
      return "<div>" + face(f.pid) + "<b>" + N(f.pid) + "</b><span>" + (f.ok ? "<em>猜對了</em>" : f.near && f.text === null ? "<i>很接近了</i>" : esc(f.text) + (f.near ? " <i>（很接近）</i>" : "")) + "</span></div>";
    }).join("") + "</div>";
  }
  function emojiView(P) {
    var me = S.me, giver = P.giver === me, rev = P.step === "reveal" || S.status === "ended", h = "";
    if (P.step === "choose") {
      if (giver) return px(hd("輪到你出題", "選擇一首歌，接下來只能用表情符號形容它") + timerBar()) + '<div class="opts">' + P.options.map(function (o, i) { return opt(esc(o.title), esc(o.artist), "", 'data-a="emPick" data-v="' + i + '"'); }).join("") + "</div>";
      return px(onAir(P.giver) + hd(N(P.giver) + " 正在選歌…") + timerBar(), "gr");
    }
    if (P.step === "clue") {
      if (!giver) return px(onAir(P.giver) + hd(N(P.giver) + " 正在構思表情符號…") + timerBar(), "gr");
      return px('<div class="head q">輪到你出題</div>' + word("你要形容的歌", P.song.title, esc(P.song.artist)) + '<div class="desc">只能用表情符號（最多 8 個），不能輸入文字或數字。可用手機鍵盤的 <span class="ke">😀</span> 切換至表情符號。</div>' + timerBar()) +
        ask("emClue", "😀🎵…", "emClue", "確認", 40, "emoji-in") + acts('<button class="btn" data-a="emSkip">放棄並公布答案</button>');
    }
    h += '<div class="head q">' + (giver ? "你的提示" : N(P.giver) + " 的提示") + '</div><div class="emoji-clue">' + esc(P.clue || "（無提示）") + "</div>";
    if (rev) h += word("答案", P.song ? P.song.title : "", P.song ? esc(P.song.artist) : "");
    else if (P.song && !giver) h += word("你猜對了 +" + P.myPts, P.song.title);
    else if (giver) h += word("答案（僅你可見）", P.song.title);
    h = px(h + timerBar());
    if (!rev && !giver && !P.song) {
      h += ask("emGuess", "輸入歌名", "emGuess", "猜");
      if (P.myClose) h += '<div class="nx-tip hot">「' + esc(P.myClose) + "」很接近了</div>";
      if (P.rescue) h += '<div class="nx-tip">尚未猜到？從四個選項中選擇一個（答對分數減半，只能選擇一次）</div><div class="opts">' + P.rescue.map(function (o) { return opt(esc(o.title), esc(o.artist), "", 'data-a="emOpt" data-id="' + esc(o.id) + '"'); }).join("") + "</div>";
      else if (P.optWrong) h += '<div class="nx-tip hot">選擇錯誤，仍可繼續輸入歌名猜歌</div>';
      else if (P.rescueAt && fb.now() < P.rescueAt) h += '<div class="nx-tip">若猜不到，' + Math.ceil((P.rescueAt - fb.now()) / 1000) + " 秒後會出現選項</div>";
    }
    return h + guessFeed(P.feed) + (!rev && giver ? acts('<button class="btn" data-a="emSkip">直接公布答案</button>') : "");
  }

  // ── 音樂快問快答 ──
  function quizView(P) {
    var rev = P.step === "reveal" || S.status === "ended", open = fb.now() >= P.openAt;
    var h = (P.type === "listen" ? vinyl("", !rev) : "") + '<div class="head qz">' + esc(P.text || "") + "</div>";
    if (P.type === "listen" && !rev) h += '<div class="desc">' + (open ? "正在播放，選出歌手" : "準備播放…") + "</div>";
    if (rev && P.song) h += '<div class="desc">〈' + esc(P.song.title) + "〉" + esc(P.song.artist) + (P.song.year ? "・" + P.song.year : "") + "</div>";
    if (!rev && P.mine !== null) h += '<div class="desc">已作答，等待其他玩家（' + P.answered + "）…</div>";
    h = px(h + timerBar()) + '<div class="opts c">' + (P.options || []).map(function (o, i) {
      var cls = rev && i === P.answer ? "right" : rev && P.mine === i ? "wrong" : P.mine === i ? "picked" : "";
      var who = rev ? (P.results || []).filter(function (r) { return r.i === i; }).map(function (r) { return r.pid; }) : [];
      return opt(esc(o), "", cls, !rev && open && P.mine === null ? 'data-a="qzAns" data-v="' + i + '"' : "disabled", whoPicked(who));
    }).join("") + "</div>";
    if (!rev && !open) setTimeout(function () { if (S && S.party && S.party.kind === "quiz" && S.party.step === "answer") render(); }, Math.max(50, P.openAt - fb.now() + 30));
    return h;
  }

  // ── 歌詞填空 ──
  function fillView(P) {
    var rev = P.step === "reveal" || S.status === "ended", h = "";
    if (P.step === "loading") return px(vinyl("", true) + hd("正在準備歌詞…", "首次查詢歌詞需要幾秒鐘"), "gr");
    h += '<div class="head sg">〈' + esc(P.title) + "〉<small>" + esc(P.artist) + "</small></div>";
    if (P.prev) h += '<div class="lyric prev"><span class="lb">上一句</span>' + esc(P.prev) + "</div>";
    if (rev && P.line) {
      var i = P.line.indexOf(P.answer);
      h += '<div class="lyric answer fill-line">' + (i >= 0 ? esc(P.line.slice(0, i)) + '<b class="fill-ans">' + esc(P.answer) + "</b>" + esc(P.line.slice(i + P.answer.length)) : esc(P.line)) + "</div>";
    } else h += '<div class="lyric fill-line">' + esc(P.shown) + "</div>";
    h += '<div class="desc">' + (P.en ? "缺 " + P.n + " 個英文單字" : "缺 " + P.n + " 個字") + (P.hint && !rev ? "・提示：第一個字是「" + esc(P.hint) + "」" : "") + "</div>";
    if (!rev && P.myPts) h += '<div class="gain">答對了 +' + P.myPts + "</div>";
    h = px(h + timerBar(), rev || P.myPts ? "gr" : "");
    if (!rev) {
      if (!P.myPts) {
        // 最後 5 秒的選項：還沒打字的人，輸入框換成選項（鍵盤會收起來，不會擋住）；打到一半的人保留輸入框，選項排在下面
        var box = document.getElementById("flAns"), typing = !!(box && box.value.trim());
        if (!P.opts || typing) h += ask("flAns", P.en ? "缺的英文單字" : "缺的字", "flAns", "確認");
        if (P.opts) h += '<div class="opts c two fl-opts">' + P.opts.map(function (t, i) { return opt(esc(t), "", "", 'data-a="flOpt" data-v="' + i + '"'); }).join("") + '</div><div class="nx-tip">選對得一半分數，只能選擇一次</div>';
        else if (P.optWrong) h += '<div class="nx-tip hot">選擇錯誤，仍可繼續輸入</div>';
        else if (P.myTries) h += '<div class="nx-tip hot">不對，再試試（已猜 ' + P.myTries + " 次）</div>";
        if (P.optSoon) h += '<div class="nx-tip">最後 5 秒會出現四個選項</div>';
      }
      if (P.solved.length) h += '<div class="nx-tip">已答對：' + P.solved.map(N).join("、") + "</div>";
    }
    return h;
  }

  // ── 音樂賓果 ──
  function bingoView(P) {
    var rev = P.step === "reveal", h = "", playing = S.status === "playing";
    var goal = P.need === 10 ? "整張圈滿" : "連成 " + P.need + " 條線";
    var missedN = P.card.filter(function (c) { return c.missed; }).length;
    var swapping = bgSwapMode && playing && P.swaps > 0 && missedN > 0 && P.canSwap;
    if (!swapping) bgSwapMode = false;
    if (swapping) h += hd("換歌卡：點選一格錯過的歌", "該格會換成一首稍後才會播放的新歌");
    else h += hd(rev ? "剛剛是〈" + esc(P.last.title) + "〉" : "聽出是哪首歌，卡上有就點選它", rev ? esc(P.last.artist) + (P.last.onCard ? "・你的卡上有這首" : "・你的卡上沒有這首") : P.wrongNow ? "點選錯誤，該格將鎖住至下一首歌結束" : P.swapped ? "剛才那首無法播放，已換了一首，不算錯過" : "先" + goal + "的玩家獲勝");
    h += timerBar();
    // 這一列一直留著位置：不然公布答案時整張卡會往上跳，容易點錯格
    if (playing) h += '<div class="bg-sound">';
    if (!rev && playing && !swapping && P.playClip) {
      var mutedMe = (P.mute || []).indexOf(S.me) >= 0, onN = S.players.filter(function (p) { return p.connected && !p.left; }).length;
      h += (!P.again ? '<button class="btn small" data-a="bgAgain" data-wait="' + P.playClip.at + '"' + (fb.now() < P.playClip.at ? " disabled" : "") + '>沒聽到，所有玩家再聽一次</button>' :
        '<button class="btn small" data-a="bgNoSound"' + (mutedMe ? " disabled" : "") + ">仍然沒有聲音，換一首（" + P.mute.length + "/" + Math.ceil(onN / 2) + "）</button>");
    }
    if (playing) h += "</div>";
    h = px(h);
    h += '<div class="bingo-card' + (swapping ? " swapping" : "") + '">' + P.card.map(function (c, i) {
      var cls = "bingo-cell" + (c.on ? " on" : "") + (c.lock ? " lock" : "") + (c.missed ? " missed" : "") + (c.fresh ? " fresh" : "") + (Array.from(c.title).length > 8 ? " l" : "");
      var attr = swapping ? (c.missed ? 'data-a="bgSwap" data-v="' + i + '"' : "disabled") : (!rev && !c.on && !c.lock && playing ? 'data-a="bgMark" data-v="' + i + '"' : "disabled");
      var tag = c.on ? '<i class="ck"></i>' : c.lock ? '<i class="bg-tag">鎖住</i>' : c.fresh ? '<i class="bg-tag new">新歌</i>' : c.missed ? '<i class="bg-tag">錯過</i>' : "";
      return '<button class="' + cls + '" ' + attr + '><span class="t">' + esc(c.title) + '</span><span class="a">' + esc(c.artist) + "</span>" + tag + "</button>";
    }).join("") + "</div>";
    if (P.swapMax && playing) {
      var why = !P.swaps ? "用完了" : !missedN ? "尚無錯過的歌" : !P.canSwap ? "後續沒有新歌" : "";
      h += px('<div class="bg-item' + (swapping ? " on" : "") + '"><div class="bg-it"><b>換歌卡 <em>× ' + P.swaps + "</em></b><small>" + (why || "將一格錯過的歌換成尚未播放的新歌") + "</small></div>" +
        (swapping ? '<button class="btn" data-a="bgSwapMode" data-v="0">取消</button>' : '<button class="btn" data-a="bgSwapMode" data-v="1"' + (why ? " disabled" : "") + ">使用</button>") + "</div>" +
        '<div class="uno-seats">' + Object.keys(P.prog).filter(function (id) { return id !== S.me || Object.keys(P.prog).length === 1; }).map(function (id) { return "<span>" + N(id) + " 換歌卡 " + P.prog[id].swaps + "</span>"; }).join("") + "</div>", "sm");
    }
    return h;
  }

  // ── 騙子酒吧 ──
  function lbCard(c, attrs, cls) {
    var T = attrs ? "button" : "div";
    if (c === "back") return '<div class="lb-card back' + (cls ? " " + cls : "") + '"><img src="' + NXI("back") + '" alt="蓋著的牌"></div>';
    return "<" + T + (attrs ? " " + attrs : "") + ' class="lb-card' + (c.t === "J" ? " joker" : "") + (c.devil ? " devil" : "") + (cls ? " " + cls : "") + '">' + (c.t === "J" ? GI("e-jester", "e") + "<small>鬼牌</small>" : "<b>" + c.t + "</b>") + (c.devil ? "<i>惡魔</i>" : "") + "</" + T + ">";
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
    if (P.step === "reveal" || P.step === "shot" || (S.status === "ended" && P.rev)) {
      var R = P.rev;
      h += '<div class="lb-table sr"></div>' + hd(N(R.by) + "：「騙子！」", "翻開 " + N(R.acc) + " 的牌，本輪要出 " + P.table);
      h += '<div class="lb-hand" style="--k:3">' + R.cards.map(function (c) { return lbCard(c, null, c.truth ? "truth" : "lie"); }).join("") + "</div>";
      h += '<div class="gain' + (R.devil || R.lie ? " no" : "") + '">' + (R.devil ? "是惡魔牌！" + R.shooters.map(N).join("、") + " 都須開槍" : R.lie ? N(R.acc) + " 說謊，須開槍" : N(R.acc) + " 說的是真話，" + N(R.by) + " 須開槍") + "</div>";
      if (P.shots) h += P.shots.map(function (s) { return '<div class="lb-shot' + (s.dead ? " dead" : "") + '">' + face(s.pid) + "<span>" + N(s.pid) + "（第 " + s.n + " 發）</span><b>" + (s.dead ? "砰！出局" : "喀，空包彈") + "</b></div>"; }).join("");
      else h += '<div class="lb-shot">' + R.shooters.map(function (id) { return face(id); }).join("") + "<span>" + R.shooters.map(N).join("、") + " 舉起槍……</span></div>";
      return px(h + timerBar(), "gr");
    }
    var nSel = Object.keys(lbSel).length, pile = "";
    for (var i = 0; i < Math.min(3, P.pileCount || 1); i++) pile += lbCard("back", null, "big");
    h += '<div class="lb-table"><div class="lb-card big"><b>' + P.table + '</b></div><div class="lb-pile">' + pile + "</div></div>";
    h += '<div class="head">' + (mine ? (P.last ? "輪到你" : "輪到你，第一手不能喊騙子") : P.last ? "輪到 " + N(P.turn) : N(P.turn) + " 為起始玩家，第一手不能喊騙子") + "</div>";
    h += '<div class="desc">這一輪要出 ' + P.table + "，鬼牌也算" + (P.devilLive ? "；惡魔牌只能單獨打出" : "") + (P.last ? "<br>" + N(P.last.by) + " 蓋上 " + P.last.n + " 張，宣稱都是 " + P.table + "（桌上共 " + P.pileCount + " 張）" : "") + "</div>";
    h = px(h + timerBar());
    var btns = "";
    if (mine) {
      if (!P.mustCall) btns += '<button class="btn' + (P.canCall ? "" : " primary") + '" data-a="lbPlay"' + (nSel ? "" : " disabled") + ">" + (nSel ? "蓋牌出 " + nSel + " 張" : "點選 1～3 張") + "</button>";
      if (P.canCall) btns += '<button class="btn primary" data-a="lbCall">騙子！</button>';
    }
    h += px('<div class="lb-hand" style="--k:5">' + (P.hand.length ? P.hand.map(function (c) {
      return lbCard(c, mine && !P.mustCall ? 'data-a="lbSel" data-id="' + esc(c.id) + '"' : "disabled", lbSel[c.id] ? "sel" : "");
    }).join("") : '<div class="muted">已沒有手牌，本輪跳過</div>') + "</div>" + (P.mustCall && mine ? '<div class="nx-tip">其他玩家都已沒有手牌，你只能喊騙子</div>' : ""), "sm");
    return h + acts(btns);
  }

  // ── 誰是牛頭王 ──：點一張選起來，再按「打出這張」（或再點一次）
  var nmSel = null, nmKey = null;
  function nmCard(c, attrs, cls) {
    var T = attrs ? "button" : "div", heads = "";
    for (var i = 0; i < c.b; i++) heads += "<u></u>";
    return "<" + T + (attrs ? " " + attrs : "") + ' class="nm-card b' + c.b + (cls ? " " + cls : "") + '"><b>' + c.n + "</b><i>" + heads + "</i></" + T + ">";
  }
  function nimmtView(P) {
    var me = S.me, h = "", key = P.round + "|" + P.turnNo + "|" + P.hand.length;
    if (key !== nmKey) { nmKey = key; nmSel = null; }
    var rowHeads = function (row) { return row.reduce(function (t, c) { return t + c.b; }, 0); };
    var choosing = P.step === "choose" && P.chooser === me, can = P.step === "pick" && P.myPick == null && S.status === "playing";
    h += '<div class="nm-rows">' + P.rows.map(function (row, i) {
      var cells = row.map(function (c) { return nmCard(c, null, P.shown && P.shown.some(function (x) { return x.n === c.n; }) ? "new" : ""); }).join("");
      for (var j = row.length; j < 5; j++) cells += '<div class="nm-slot"></div>';
      return "<" + (choosing ? 'button data-a="nmRow" data-v="' + i + '"' : "div") + ' class="nm-row' + (row.length >= 5 ? " full" : "") + (choosing ? " pick" : "") + '">' + cells + (choosing ? '<span class="nm-take">收取 ' + rowHeads(row) + " 頭</span>" : "") + "</" + (choosing ? "button" : "div") + ">";
    }).join("") + "</div>";
    h = px(h, "sm") + '<div class="nm-say">' + '<div class="head">' + (P.step === "pick" ? (P.myPick != null ? "你打出 " + P.myPick + "，等待其他玩家（" + P.picked.length + "）…" : "選一張牌，大家同時出") : P.step === "choose" ? (choosing ? "你的牌比每一列都小，請選擇一列收取" : N(P.chooser) + " 正在選擇要收取的列") : "放牌中…") + "</div>";
    if (P.took && P.took.length) h += P.took.map(function (t) { return '<div class="gain no">' + N(t.pid) + " 收取 " + t.n + " 個牛頭</div>"; }).join("");
    if (P.shown) h += '<div class="nm-shown">' + P.shown.map(function (x) { return "<div>" + nmCard(x) + "<small>" + N(x.pid) + "</small></div>"; }).join("") + "</div>";
    h += timerBar() + "</div>";
    h += px('<div class="nm-hand" style="--k:' + Math.min(5, Math.max(3, Math.ceil(P.hand.length / 2))) + '">' + P.hand.map(function (c) {
      return nmCard(c, can ? 'data-a="nmPick" data-v="' + c.n + '"' : "disabled", (P.myPick != null ? P.myPick : nmSel) === c.n ? "sel" : P.myPick != null ? "dim" : "");
    }).join("") + "</div>", "sm");
    return h + (can ? acts('<button class="btn primary" data-a="nmGo"' + (nmSel != null ? "" : " disabled") + ">打出這張</button>") : "");
  }

  // ── 蟑螂撲克 ──
  function ckBack(open, P) { return open == null ? '<div class="ck-reveal"><img src="' + NXI("back") + '" alt="蓋著的牌"></div>' : '<div class="ck-reveal open">' + P.animals[open].e + "<b>" + P.animals[open].n + "</b></div>"; }
  function roachView(P) {
    var me = S.me, h = "", ch = P.chain, A = P.animals, b = "", more = "";
    var key = P.step + "|" + P.active + "|" + (ch ? ch.to + ch.passes : "");
    if (key !== ckKey) { ckSel = { card: null, claim: null, to: null }; ckKey = key; }
    var fronts = px('<h4>大家收到的牌</h4><div class="ck-fronts">' + seatIds().filter(function (id) { return P.front[id]; }).map(function (id) {
      var items = P.front[id].map(function (n, a) { return n ? '<span class="' + (n >= 3 ? "hot" : "") + '">' + A[a].e + A[a].n + " " + n + "</span>" : ""; }).join("");
      return "<div><b>" + N(id) + "</b><p>" + (items || '<span class="muted">沒有</span>') + "</p></div>";
    }).join("") + "</div>", "sm");
    if (P.last && (P.step === "reveal" || S.status === "ended")) {
      var L = P.last;
      return px(ckBack(L.card, P) + hd(L.right ? "猜對了" : "猜錯了", N(L.by) + " 猜「" + (L.sayTrue ? "是" : "不是") + A[L.claim].n + "」，翻開是" + A[L.card].n) + '<div class="gain' + (L.right ? "" : " no") + '">' + N(L.loser) + " 收取這張</div>" + timerBar()) + fronts;
    }
    if (P.step === "give" && P.active !== me) return px(ckBack(null) + hd("等待 " + N(P.active), "正在選擇要交給其他玩家的牌…") + timerBar()) + fronts;
    if (P.step === "give") {
      h = '<div class="head">輪到你：選擇 1 張牌，宣稱它是什麼動物，再交給一位玩家</div>' + timerBar();
      var cnt = {};
      P.hand.forEach(function (a) { cnt[a] = (cnt[a] || 0) + 1; });
      more = '<h4>選擇 1 張牌</h4><div class="ck-pick">' + Object.keys(cnt).map(function (a) { return '<button class="ck-btn' + (String(ckSel.card) === a ? " on" : "") + '" data-a="ckCard" data-v="' + a + '">' + A[a].e + "<small>" + A[a].n + " " + cnt[a] + "</small></button>"; }).join("") + "</div>";
    } else if (ch && ch.to === me) {
      if (!ch.peeked) return px(ckBack(null) + '<div class="head">' + N(ch.from) + " 交給你一張牌，說：這是" + A[ch.claim].e + A[ch.claim].n + "</div>" + timerBar()) + fronts +
        acts('<button class="btn good" data-a="ckGuess" data-v="1">是' + A[ch.claim].n + '</button><button class="btn bad" data-a="ckGuess" data-v="0">不是' + A[ch.claim].n + "</button>" + (P.canPass ? '<button class="btn wide" data-a="ckPeek">查看後傳給其他玩家</button>' : ""), "wrap");
      h = ckBack(ch.card, P) + hd("這張其實是" + (ch.card != null ? A[ch.card].n : "？"), "請選擇要傳給誰，並宣稱它是什麼") + timerBar();
    } else return px(ckBack(ch.card != null ? ch.card : null, P) + hd(N(ch.from) + " 將 1 張牌交給 " + N(ch.to), "說：這是" + A[ch.claim].e + A[ch.claim].n + (ch.card != null ? "（你已查看：其實是" + A[ch.card].n + "）" : "")) + timerBar()) + fronts;
    var targets = P.step === "give" ? P.order.filter(function (id) { return id !== me; }) : P.passTo;
    more += '<h4>宣稱是</h4><div class="ck-pick">' + A.map(function (x, a) { return '<button class="ck-btn' + (ckSel.claim === a ? " on" : "") + '" data-a="ckClaim" data-v="' + a + '">' + x.e + "<small>" + x.n + "</small></button>"; }).join("") + "</div>";
    more += '<h4>交給</h4><div class="seg wrap who-seg">' + targets.map(function (id) { return '<button data-a="ckTo" data-id="' + id + '" class="' + (ckSel.to === id ? "on" : "") + '">' + face(id) + N(id) + "</button>"; }).join("") + "</div>";
    var ready = (P.step !== "give" || ckSel.card != null) && ckSel.claim != null && ckSel.to;
    return px(h) + px(more, "sm") + fronts + acts('<button class="btn primary" data-a="ckSend"' + (ready ? "" : " disabled") + ">確認</button>");
  }

  // ── 吸爆鬆餅 ──
  function mfCard(c, attrs, cls) {
    var tg = { action: "行動", trap: "陷阱", counter: "反制" }[c.type] || "", T = attrs ? "button" : "div";
    return "<" + T + (attrs ? " " + attrs : "") + ' class="mf-card t-' + c.type + (cls ? " " + cls : "") + '"><span class="mf-tag">' + tg + "</span><b>" + esc(c.n) + "</b><small>" + esc(c.d.replace(/^(陷阱|反制)：/, "")) + "</small></" + T + ">";
  }
  function mfPlayHead(it) {
    return '<div class="mf-who"><b>' + N(it.by) + "</b> " + (it.kind === "counter" ? "打出反制" : it.kind === "trap" ? "的陷阱被觸發" : "打出") + (it.target ? "，對象：<b>" + N(it.target) + "</b>" : "") + "</div>";
  }
  function muffinView(P) {
    var me = S.me, mine = P.step === "turn" && P.turn === me, h = "", b = "", mid = "";
    var key = P.turn + "|" + P.step + "|" + P.hand.length;
    if (key !== mfKey) { mfSel = null; mfTarget = null; mfKey = key; }
    var head = '<div class="head">' + (P.step === "counter" ? "是否反制？" : P.step === "rps" ? "猜拳對決" : P.step === "peek" ? "偷看口袋" : mine ? "輪到你" : "輪到 " + N(P.turn)) + "</div>";
    if (P.step === "counter" && P.stack) {
      h = head + '<div class="mf-stack">' + P.stack.map(function (it, i) { return '<div class="mf-play' + (i === P.stack.length - 1 ? " top" : "") + '">' + mfPlayHead(it) + mfCard(it.card, null, "wide") + "</div>"; }).join("") + "</div>" + (P.myCounters.length ? "" : '<div class="desc">你沒有可使用的反制牌</div>');
      b = P.hand.filter(function (c) { return P.myCounters.indexOf(c.id) >= 0; }).map(function (c) { return '<button class="btn primary" data-a="mfCounter" data-id="' + c.id + '">反制：' + esc(c.n) + "</button>"; }).join("");
    } else if (P.step === "rps" && P.rps) {
      h = head + '<div class="vs">' + face(P.rps.a, "xl") + "<b>對</b>" + face(P.rps.b, "xl") + '</div><div class="desc">' + N(P.rps.a) + " 對 " + N(P.rps.b) + "，勝方搶奪對方 2 張</div>";
      if (P.rps.inIt && !P.rps.mine) b = '<button class="btn" data-a="mfRps" data-v="r">石頭</button><button class="btn" data-a="mfRps" data-v="s">剪刀</button><button class="btn" data-a="mfRps" data-v="p">布</button>';
      else h += '<div class="desc">' + (P.rps.inIt ? "已出拳，等待對方…" : "觀看猜拳…") + "</div>";
    } else if (P.step === "peek" && P.peek) {
      h = head + '<div class="desc">' + (P.peek.cards ? N(P.peek.target) + " 的手牌，選擇 1 張搶奪" : N(P.peek.by) + " 正在查看 " + N(P.peek.target) + " 的手牌…") + "</div>";
      if (P.peek.cards) mid = px('<div class="mf-hand">' + P.peek.cards.map(function (c) { return mfCard(c, 'data-a="mfPeek" data-id="' + c.id + '"'); }).join("") + "</div>", "sm");
    } else {
      h = '<div class="mf-deck"><img src="' + NXI("deck") + '" alt=""><div>' + head + "<small>牌堆</small><b>" + P.deckCount + "<i> 張</i></b></div></div>" + (P.lastPlay ? '<div class="mf-last">' + mfPlayHead(P.lastPlay) + mfCard(P.lastPlay.card, null, "wide") + "</div>" : "");
    }
    h = px(h + '<div class="desc">剛好 10 張手牌撐過一輪就獲勝・' + (P.dir === 1 ? "順時針" : "逆時針") + "</div>" + (P.last ? '<div class="nx-pill">' + esc(noBot(P.last.text)) + "</div>" : "") + timerBar()) + mid;
    if (P.myTraps.length) h += px('<h4>你蓋著的陷阱（其他玩家看不到）</h4><div class="mf-hand">' + P.myTraps.map(function (c) { return mfCard(c, null, "small"); }).join("") + "</div>", "sm");
    var sel = P.hand.filter(function (c) { return c.id === mfSel; })[0], tip = "";
    if (mine) {
      b = '<button class="btn" data-a="mfDraw">抽取 1 張</button>';
      if (sel && sel.type === "trap") { if (P.trapSet) tip = "本回合已蓋過陷阱"; else b += '<button class="btn primary" data-a="mfTrap">蓋成陷阱</button>'; }
      if (sel && sel.type === "counter") tip = "反制牌須在其他玩家出牌時使用";
      if (sel && sel.type === "action") {
        if (sel.tgt) tip = '<div class="seg wrap who-seg">' + P.order.filter(function (id) { return id !== me; }).map(function (id) { return '<button data-a="mfTarget" data-id="' + id + '" class="' + (mfTarget === id ? "on" : "") + '">' + face(id) + N(id) + "</button>"; }).join("") + "</div>";
        b += '<button class="btn primary" data-a="mfPlay"' + (sel.tgt && !mfTarget ? " disabled" : "") + ">" + (sel.tgt && !mfTarget ? "先指定玩家" : "打出這張") + "</button>";
      }
    }
    h += px('<div class="mf-hand mine">' + P.hand.map(function (c) { return mfCard(c, mine ? 'data-a="mfSel" data-id="' + c.id + '"' : "disabled", mfSel === c.id ? "sel" : ""); }).join("") + "</div>" + (tip ? '<div class="nx-tip">' + tip + "</div>" : ""), "sm");
    return h + acts(b);
  }

  // ── 幽靈筆跡 ──
  function phantomView(P) {
    var me = S.me, T = P.myTeam, h = "", b = "", active = P.active === T, med = T && !P.isSpirit;
    var key = P.step + "|" + P.round + "|" + P.active; if (key !== phKey) { phKey = key; phSel = []; }
    var tn = function (t) { return P.coop ? "全員" : t === "sun" ? "日隊" : "月隊"; };
    var head;
    if (P.step === "choose") head = P.chooser === me ? "選擇一個物品讓靈媒猜測" : P.isSpirit ? "日隊的幽靈正在選物品…" : "幽靈正在選物品…";
    else if (P.step === "turn") head = active ? (P.isSpirit ? "等待靈媒交出題目卡" : "輪到你們：提問或直接猜測") : tn(P.active) + " 正在思考…";
    else if (P.step === "answer") head = active && P.isSpirit ? "選擇一題並寫下答案" : active ? "幽靈正在寫答案…" : tn(P.active) + " 的幽靈正在寫…";
    else if (P.step === "reveal") head = active && med ? "覺得懂了即可喊停" : "幽靈正在逐字書寫…";
    else if (P.step === "pause") head = P.coop ? "下一回合…" : "換" + tn(P.active === "sun" ? "moon" : "sun") + "…";
    else head = P.winTeam ? tn(P.winTeam) + "猜中" : "無人猜中";
    // 通靈板：每一隊一張紙，寫過的字都留著
    h += '<div class="ph-pad t' + Object.keys(P.teams).length + '">' + Object.keys(P.teams).map(function (t) {
      var lines = P.pad.filter(function (c) { return c.team === t; }).map(function (c) {
        if (c.type === "guess") { var ch = Array.from(c.text); return '<div class="ph-line guess' + (c.win ? " win" : "") + '"><small>猜</small>' + ch.map(function (x, i) { return i < c.ok ? "<span>" + esc(x) + "</span>" : "<s>" + esc(x) + "</s>"; }).join("") + "</div>"; }
        var open = c.type === "clue" && c.shown < c.full, eyeBtn = P.eye && active && med && open;
        return '<div class="ph-line"><span class="ph-ink">' + esc(c.text) + (c.done ? (open ? "…" : "。") : '<i class="pen"></i>') + "</span>" + (c.q ? "<small>題目：" + esc(c.q) + "</small>" : "") + (eyeBtn ? '<button class="btn small" data-a="phEye" data-v="' + c.i + '">多看一字</button>' : "") + "</div>";
      }).join("");
      return '<div class="ph-col ' + t + (P.active === t ? " on" : "") + '"><b>' + (P.coop ? "幽靈寫下" : tn(t)) + "</b>" + (lines || '<div class="ph-line none">還沒有寫字</div>') + "</div>";
    }).join("") + "</div>";
    h += '<div class="head">' + head + "</div>";
    if (P.object) h += '<div class="ph-ob">物品是「<b>' + esc(P.object) + "</b>」" + (P.banned ? "<small>答案不能用：" + P.banned.join("、") + "</small>" : "") + "</div>";
    if (P.coop && P.maxChars) h += '<div class="desc">本回合幽靈最多寫 ' + P.maxChars + " 個字</div>";
    if (P.last) h += '<div class="desc last">' + esc(noBot(P.last.text)) + "</div>";
    h = px(h + timerBar());
    if (P.step === "choose" && P.card) h += '<div class="opts c two">' + P.card.map(function (o, i) { return P.chooser === me ? opt(esc(o), "", "", 'data-a="phChoose" data-v="' + i + '"') : opt(esc(o), ""); }).join("") + "</div>";
    if (P.step === "reveal" && active && med) b = '<button class="bigbtn" data-a="phStop">停！</button>';
    if (P.step === "turn" && active && med) {
      h += '<div class="nx-tip">選擇 2 張題目卡交給幽靈（幽靈會選擇一題回答）' + (P.eye ? "；本回合有眼睛，可以要求任一條未寫完的線索多寫一個字" : "") + '</div><div class="opts ph-qs">' + P.hand.map(function (q) { return opt(esc(q.t), "", phSel.indexOf(q.q) >= 0 ? "picked" : "", 'data-a="phQ" data-v="' + q.q + '"'); }).join("") + "</div>";
      h += ask("phGuess", "直接猜測物品（錯一個字即停止）", "phGuess", "猜！", 12);
      b = '<button class="btn primary" data-a="phAsk"' + (phSel.length === 2 ? "" : " disabled") + ">交給幽靈</button>" + (P.teams[T].redrawn ? "" : '<button class="btn" data-a="phRedraw">全部更換<small>每局一次</small></button>');
    }
    if (P.step === "answer" && active && P.isSpirit && P.ask) {
      h += '<div class="nx-tip">選擇一題回答（另一題公開棄置）</div><div class="opts ph-qs">' + P.ask.map(function (q) { return opt(esc(q.t), "", phSel[0] === q.q ? "picked" : "", 'data-a="phPickQ" data-v="' + q.q + '"'); }).join("") + "</div>";
      h += '<div class="ask"><input id="phAns" class="field" maxlength="16" placeholder="答案（會一個字一個字顯示）" autocomplete="off"><button class="btn primary" data-a="phAnswer"' + (phSel.length ? "" : " disabled") + ">開始寫</button></div>";
    } else if (P.ask && active && med && P.step === "answer") h += '<div class="nx-tip">你們交出的題目：' + P.ask.map(function (q) { return "「" + esc(q.t) + "」"; }).join("、") + "</div>";
    return h + acts(b);
  }
  function mjView(P) {
    var me = S.me, TW = P.rule === "tw", h = "", b = "", seated = P.seats.indexOf(me) >= 0;
    var key = P.turn + "|" + P.step + "|" + (P.hand || []).length + "|" + P.label;
    if (key !== mjKey) { mjSel = null; mjKey = key; mjRiichi = false; }
    var mine = P.step === "turn" && P.turn === me, O = mine ? P.opts : null;
    mjDora = {};
    (P.doraNext || []).forEach(function (t) { mjDora[t] = true; });
    // 結果
    if (P.step === "result" && P.result) {
      var R = P.result;
      if (R.kind === "win") {
        h += '<div class="mj-res">' + face(R.winner, "xl") + '<div class="head">' + (R.tile ? N(R.winner) + (R.tsumo ? " 自摸" : " 胡牌") : N(R.winner) + " 八仙過海") + (R.tile && !R.tsumo ? "<small>" + N(R.from) + " 放槍</small>" : "") + "</div></div>";
        h += '<div class="mj-win"><div class="mj-hand">' + mtRow(R.hand, "sm") + (R.tile ? '<span class="gap"></span>' + mt(R.tile, null, "sm win") : "") + "</div>" + (R.melds.length || (R.flowers && R.flowers.length) ? '<div class="mj-hand">' + mjMelds(R.melds, "sm") + (R.flowers && R.flowers.length ? '<span class="mj-meld">' + mtRow(R.flowers, "sm") + "</span>" : "") + "</div>" : "") + "</div>";
        var unit = TW ? " 台" : " 翻";
        h += '<div class="mj-yaku">' + (TW && !R.yaku.length ? "<div><span>屁胡（無台）</span><b>0 台</b></div>" : "") + R.yaku.map(function (y) { return "<div><span>" + esc(y[0]) + "</span><b>" + (R.yakuman ? "役滿" : y[1] + unit) + "</b></div>"; }).join("") +
          (R.dealerTai ? "<div><span>莊家" + (P.lian ? "（連 " + P.lian + "）" : "") + "</span><b>" + R.dealerTai + " 台</b></div>" : "") +
          '<div class="tot"><span>合計</span><b>' + (TW ? (R.tai + (R.dealerTai || 0)) + " 台" : R.yakuman ? (R.yakuman > 1 ? R.yakuman + " 倍役滿" : "役滿") : R.han + " 翻 " + R.fu + " 符") + "</b></div></div>";
      } else h += hd("流局", TW ? "牌已摸完，莊家連莊" : R.tenpai.length ? "聽牌：" + R.tenpai.map(N).join("、") : "無人聽牌");
      h = px(h);
      h += px('<div class="mj-pay">' + P.seats.map(function (id) { var v = R.pay[id] || 0; return '<div class="' + (v > 0 ? "up" : v < 0 ? "down" : "") + (id === me ? " me" : "") + '">' + face(id) + "<span>" + N(id) + "</span><b>" + (v > 0 ? "+" : "") + v + "</b><small>" + P.score[id] + "</small></div>"; }).join("") + "</div>" + timerBar(), "sm");
      if (P.reveal) h += '<details class="card mj-reveal"><summary>查看所有玩家的牌</summary>' + P.seats.map(function (id) { return '<div class="mj-hand"><small>' + N(id) + "</small>" + mtRow(P.reveal[id] || []) + mjMelds(P.melds[id] || []) + "</div>"; }).join("") + "</details>";
      if (seated) { var ready = (P.ready || []).indexOf(me) >= 0; h += acts('<button class="btn primary" data-a="mjNext"' + (ready ? " disabled" : "") + ">" + (ready ? "等待其他玩家…" : "下一局") + "</button>"); }
      return h;
    }
    // 牌桌：四邊是每個人的牌河；自己在下面，下家在右邊。手機的頭像和吃碰槓在四個角（正方形的桌子放不下），電腦的頭像在四個邊（neon.css 最後的電腦版）
    var start = seated ? P.seats.indexOf(me) : 0, n = P.seats.length, pos = n === 3 ? [0, 1, 3] : [0, 1, 2, 3], most = 0;
    var tb = "", rows = function (id, per) { var d = P.discards[id] || []; return Math.ceil((d.length + (d.some(function (x) { return x.riichi; }) ? 1 : 0)) / per); }; // 立直那張橫放，多算一張的位置
    P.seats.forEach(function (id) { most = Math.max(most, rows(id, 6)); });
    // 電腦版：上下兩家一排 11 張（--r 是排數）、左右兩家一排 6 張（--c 是排數）
    var longest = function (qs, per, min) { return qs.reduce(function (a, q) { var j = pos.indexOf(q); return j < 0 ? a : Math.max(a, rows(P.seats[(start + j) % n], per)); }, min); };
    for (var k = 0; k < n; k++) {
      var id = P.seats[(start + k) % n], disc = P.discards[id] || [], lastI = P.lastDisc === id ? disc.length - 1 : -1, q = pos[k], M = P.melds[id] || [], F = P.flowers[id] || [];
      tb += '<div class="mj-seat s' + q + (P.turn === id ? " turn" : "") + (id === me ? " me" : "") + '"><div class="mj-who"><span class="pf">' + face(id) + (id === me ? '<i class="you">你</i>' : "") + '</span><div><b>' + N(id) + '</b><small><span class="wind' + (P.dealer === id ? " dealer" : "") + '">' + P.winds[id] + (P.dealer === id ? "・莊家" : "") + "</span>" + P.score[id] + '<i class="un">' + (TW ? " 分" : " 點") + "</i></small>" + (P.riichi.indexOf(id) >= 0 ? '<span class="rc">立直</span>' : "") + "</div></div>" +
        ((M.length || F.length) && id !== me ? '<div class="mj-open' + (M.length + (F.length ? 1 : 0) > 2 ? " many" : "") + '">' + mjMelds(M) + (F.length ? '<span class="mj-meld fl">' + mtRow(F) + "</span>" : "") + "</div>" : "") + "</div>" +
        '<div class="mj-river r' + q + '"><div>' + disc.map(function (d, i) { return mt(d.t, null, "xs" + (d.riichi ? " rot" : "") + (d.taken ? " taken" : "") + (i === lastI ? " last" : "")); }).join("") + "</div></div>";
    }
    var lab = String(P.label), mid = '<div class="mj-info"><b>' + esc(lab) + "</b><span>剩 " + P.wall + " 張</span>" + (n === 3 || !TW ? "" : "") + "<small>莊家 " + N(P.dealer) + "</small>" + (P.sticks ? "<small>立直棒 " + P.sticks + "</small>" : "") + "</div>";
    h += '<div class="mj-table w' + Math.max(3, most) + '" style="--r:' + longest([0, 2], 11, 2) + ";--c:" + longest([1, 3], 6, 3) + '">' + tb + '<div class="mj-mid">' + mid + "</div>" + ((P.myWaits || []).length ? '<div class="mj-wait' + (P.myWaits.length > 6 ? " many" : "") + '"><b>聽牌</b>' + mtRow(P.myWaits, "xs") + "</div>" : "") + "</div>"; // 聽牌：電腦版放在桌子右下角，手機版放在手牌下面
    if (!TW) h += '<div class="mj-dora"><small>寶牌指示牌</small>' + P.dora.map(function (t) { return mt(t, null, "sm ind"); }).join("") + '<i class="ar"></i><small>本局的寶牌</small>' + (P.doraNext || []).map(function (t) { return mt(t, null, "sm"); }).join("") + "</div>";
    // 提示
    var C = P.claim, head;
    if (C && C.mine && !C.chosen) head = N(C.from) + (C.kakan ? " 加槓 " : " 打出 ") + mjName(C.tile) + "，是否要這張牌？";
    else if (C) head = (C.mine ? "等待其他玩家決定…" : N(C.from) + " 打出 " + mjName(C.tile) + "…");
    else if (mine) head = O.locked ? "已立直：只能打出摸到的牌" : mjRiichi ? "立直：選擇 1 張牌打出（亮起的牌才會聽牌）" : O.tsumo ? "可以自摸" : "輪到你：同一張牌點選兩次即打出";
    else head = P.turn ? "輪到 " + N(P.turn) : "";
    h += '<div class="mj-say"><div class="head">' + head + "</div>" + (P.last && !(C && C.mine) ? '<div class="desc last">' + esc(noBot(P.last.text)) + "</div>" : "") + timerBar() + "</div>";
    if (!seated) return h;
    if (C && C.mine && !C.chosen) {
      b = '<div class="mj-claim">' + mt(C.tile, null, "") +
        (C.mine.ron ? '<button class="btn primary" data-a="mjClaim" data-v="ron">胡！</button>' : "") +
        (C.mine.kan ? '<button class="btn" data-a="mjClaim" data-v="kan">槓</button>' : "") +
        (C.mine.pon ? '<button class="btn" data-a="mjClaim" data-v="pon">碰</button>' : "") +
        C.mine.chi.map(function (p) { return '<button class="btn chi" data-a="mjClaim" data-v="chi:' + p.join(",") + '">吃 ' + mtRow(p.concat([C.tile]).sort(function (a, b) { return Number(a.charAt(0)) - Number(b.charAt(0)); })) + "</button>"; }).join("") +
        '<button class="btn" data-a="mjClaim" data-v="pass">過</button></div>';
    }
    // 自己
    var allowed = mine ? (mjRiichi ? O.riichi || [] : O.locked ? [P.drawn] : null) : null;
    var tileBtn = function (t, extra) {
      if (!mine || (allowed && allowed.indexOf(t) < 0)) return mt(t, null, extra + (mine ? " dim" : ""));
      return mt(t, 'data-a="mjTap" data-v="' + t + '"', extra + (mjSel === t ? " sel" : "") + (mjRiichi ? " legal" : ""));
    };
    var mM = P.melds[me] || [], mF = P.flowers[me] || [], cnt = P.hand.length + (P.drawn ? 1 : 0), own = "";
    if (mM.length || mF.length) own += '<div class="mj-hand mj-mine">' + mjMelds(mM, "sm") + (mF.length ? '<span class="mj-meld fl">' + mtRow(mF, "sm") + "</span>" : "") + "</div>";
    own += '<div class="mj-hand mine" style="--k:' + (cnt > 9 ? Math.ceil((cnt + 0.4) / 2) : Math.max(7, cnt)) + ";--n:" + (cnt + 0.4) + '">' + P.hand.map(function (t) { return tileBtn(t, ""); }).join("") + (P.drawn ? tileBtn(P.drawn, "drawn") : "") + "</div>";
    if (P.myWaits && P.myWaits.length) own += '<div class="nx-tip">聽牌：' + P.myWaits.map(mjName).join("、") + "</div>";
    if (mine) {
      if (O.tsumo) b += '<button class="btn primary" data-a="mjTsumo">自摸！</button>';
      if (mjSel) b += '<button class="btn' + (O.tsumo ? "" : " primary") + '" data-a="mjGo">' + (mjRiichi ? "立直打出 " : "打出 ") + mjName(mjSel) + "</button>";
      (O.ankan || []).forEach(function (t) { b += '<button class="btn" data-a="mjKan" data-v="ankan:' + t + '">暗槓 ' + mjName(t) + "</button>"; });
      (O.kakan || []).forEach(function (t) { b += '<button class="btn" data-a="mjKan" data-v="kakan:' + t + '">加槓 ' + mjName(t) + "</button>"; });
      if (O.riichi && !O.locked) b += '<button class="btn' + (mjRiichi ? " on" : "") + '" data-a="mjRiichi">' + (mjRiichi ? "取消立直" : "立直") + "</button>";
    }
    return h + px(own, "sm wood") + acts(b, "wrap");
  }

  // ═════════ 撲克牌遊戲 ═════════
  var PC_SUIT = { S: "♠", H: "♥", D: "♦", C: "♣" }, PC_RANK = { 1: "A", 11: "J", 12: "Q", 13: "K" };
  function pc(c, attrs, cls) {
    var tag = attrs ? "button" : "span";
    if (c === "back") return "<" + tag + ' class="pc back ' + (cls || "") + '"' + (attrs ? " " + attrs : "") + "></" + tag + ">";
    var s = c.charAt(0), r = Number(c.slice(1)), red = s === "H" || s === "D";
    return "<" + tag + ' class="pc ' + (red ? "red " : "") + (cls || "") + '"' + (attrs ? " " + attrs : "") + "><b>" + (PC_RANK[r] || r) + "</b><i>" + PC_SUIT[s] + "\uFE0E</i><em>" + PC_SUIT[s] + "\uFE0E</em></" + tag + ">";
  }
  function pcTxt(c) { return PC_SUIT[c.charAt(0)] + "\uFE0E" + (PC_RANK[Number(c.slice(1))] || c.slice(1)); }
  function pcRow(cards, cls) { return '<div class="pc-row ' + (cls || "") + '">' + cards.map(function (c) { return pc(c, null, "sm"); }).join("") + "</div>"; }
  function cgHead(P, mine, txt) { return '<div class="head">' + (txt || (mine ? "輪到你" : P.turn ? "輪到 " + N(P.turn) : "")) + "</div>"; }
  function cgLast(P) { return P.last ? '<div class="desc last">' + esc(noBot(P.last.text)) + "</div>" : ""; }
  function hsBar(kind) {
    var m = hsMode[kind] || "rank";
    return '<div class="hs-bar"><small>排序</small><div class="seg">' + [["rank", "點數"], ["suit", "花色"], ["combo", "牌型"]].map(function (o) { return '<button data-a="hsSort" data-v="' + kind + ":" + o[0] + '" class="' + (m === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div></div>";
  }
  // 依目前的排序畫出手牌；組和組之間留空隙
  function hsHand(kind, cards, cardFn) {
    return '<div class="pc-hand" style="--k:' + perRow(cards.length, 7) + ";--n:" + Math.max(5, cards.length) + '">' + hsGroups(kind, cards).map(function (g) { return '<span class="pc-grp">' + g.map(cardFn).join("") + "</span>"; }).join("") + "</div>";
  }
  var PK_PICK_TIP = "";
  // 牌桌（上）＋手牌與按鈕（下）；電腦版時上面變成橢圓桌，玩家坐在四周
  function tableView(center, below, b) { return { t: '<div class="px felt cg-table">' + center + "</div>", b: (below ? '<div class="hz">' + below + "</div>" : "") + acts(b) }; }
  function roundFeed(rows) { return '<div class="feed">' + rows.map(function (r) { return "<div>" + face(r[0]) + "<b>" + N(r[0]) + "</b><span>" + r[1] + "</span></div>"; }).join("") + "</div>"; }
  function pickBar(title, has, cnt, pick, act) {
    return '<div class="pk-pick"><small>' + title + "</small>" + has.map(function (k) { var n = cnt[k[0]].length, on = pick.kind === k[0]; return '<button class="pk-k' + (on ? " on" : "") + '" data-a="' + act + '" data-v="' + k[0] + '">' + k[1] + "<small>" + (on ? pick.i + 1 + "/" + n : n) + "</small></button>"; }).join("") + "</div>";
  }
  function big2View(P) {
    var me = S.me, mine = P.step === "play" && P.turn === me, h = "", b = "";
    var key = P.turn + "|" + P.hand.length + "|" + P.round;
    if (key !== b2Key) { b2Sel = []; b2Key = key; b2Pick = { kind: null, i: 0 }; }
    if (P.step === "roundEnd" && P.roundEnd) {
      var R = P.roundEnd;
      return tableView(cgHead(P, false, N(R.win) + " 出完手牌 +" + R.gain) + roundFeed(R.detail.map(function (x) { return [x.id, "剩 " + x.left + " 張，支付 " + x.pay]; })) + timerBar());
    }
    var c = (P.table ? pcRow(P.table.cards, "big") + '<div class="desc">' + N(P.table.by) + " 出的" + esc(P.table.kind) + "</div>" : '<div class="empty">桌面上沒有牌</div>') +
      cgHead(P, mine, mine && P.first ? "輪到你：第一手須包含梅花 3" : mine && !P.table ? "輪到你：重新出牌，可打出任何牌型" : null) + cgLast(P) + timerBar();
    h += hsBar("big2") + hsHand("big2", P.hand, function (x) { return pc(x, 'data-a="b2Sel" data-v="' + x + '"', b2Sel.indexOf(x) >= 0 ? "sel" : ""); });
    if (mine) {
      var opts = b2Options(P), have = B2_KINDS.filter(function (k) { return opts[k[0]] && opts[k[0]].length; });
      h += have.length ? pickBar(P.table ? "可壓過桌面的牌型" : "選擇牌型", have, opts, b2Pick, "b2Kind") : '<div class="nx-tip">沒有可壓過桌面的牌，只能過</div>';
    }
    if (b2Sel.length) {
      var st = window.MK_CARDS.b2type(b2Sel), tt2 = P.table ? window.MK_CARDS.b2type(P.table.cards) : null, kn = st && B2_KINDS.filter(function (k) { return k[0] === st.kind; })[0];
      var ok2 = st && (!tt2 || window.MK_CARDS.b2beats(st, tt2)) && (!P.first || b2Sel.indexOf("C3") >= 0);
      h += '<div class="pk-state ' + (ok2 ? "ok" : "bad") + '">已選 ' + b2Sel.length + " 張：" + (!st ? "不是合法的牌型" : kn[1] + (ok2 ? "，可以打出" : P.first && b2Sel.indexOf("C3") < 0 ? "，第一手須包含梅花 3" : "，無法壓過桌面上的牌")) + "</div>";
    }
    if (mine) b = '<button class="btn primary" data-a="b2Play"' + (b2Sel.length ? "" : " disabled") + ">出牌（" + b2Sel.length + " 張）</button>" + (P.table ? '<button class="btn" data-a="b2Pass">過</button>' : "") + (b2Sel.length ? '<button class="btn" data-a="b2Clear">清除</button>' : "");
    return tableView(c, h, b);
  }

  // ── 牌七 ──
  function sevensView(P) {
    var me = S.me, mine = P.step === "play" && P.turn === me;
    if (P.step === "roundEnd" && P.roundEnd) return tableView(cgHead(P, false, "本局結束") + roundFeed(P.seats.map(function (id) { return [id, "蓋牌 " + P.roundEnd.pen[id] + " 點" + (P.roundEnd.covered[id].length ? "<small>" + P.roundEnd.covered[id].map(pcTxt).join(" ") + "</small>" : "")]; })) + timerBar());
    var c = '<div class="sv-rows">' + ["S", "H", "D", "C"].map(function (s) {
      var row = P.rows[s], cells = "";
      for (var r = 1; r <= 13; r++) { var on = row && r >= row[0] && r <= row[1]; cells += '<span class="' + (on ? "on" : "") + (r === 7 ? " seven" : "") + '"><u>' + (PC_RANK[r] || r) + "</u><i>" + PC_SUIT[s] + "\uFE0E</i></span>"; }
      return '<div class="sv-row ' + (s === "H" || s === "D" ? "red" : "") + '">' + cells + "</div>";
    }).join("") + "</div>" + cgHead(P, mine, mine ? (P.legal.length ? "輪到你：選擇 1 張可接的牌" : "輪到你：沒有可接的牌，請選擇 1 張牌蓋牌") : null) + cgLast(P) + timerBar();
    var h = hsBar("sevens") + hsHand("sevens", P.hand, function (x) {
      var can = mine && (P.legal.length ? P.legal.indexOf(x) >= 0 : true);
      return pc(x, can ? 'data-a="' + (P.legal.length ? "svPlay" : "svCover") + '" data-v="' + x + '"' : "disabled", mine && !can ? "dim" : "");
    });
    return tableView(c, h + (P.myCovered.length ? '<div class="nx-tip">你已蓋 ' + P.myCovered.length + " 張</div>" : ""));
  }

  // ── 撿紅點 ──：點手牌選起來（亮起可以吃的海底牌），再按「打出這張」（或再點一次、或直接點要吃的那張）
  function fishingView(P) {
    var me = S.me, mine = P.turn === me, b = "";
    var key = P.turn + "|" + P.hand.length + "|" + P.step;
    if (key !== fsKey) { fsSel = null; fsTgt = null; fsKey = key; }
    if (P.step === "roundEnd" && P.roundEnd) return tableView(cgHead(P, false, "本局結束（標準分 " + Math.round(P.roundEnd.standard * 10) / 10 + "）") + roundFeed(P.seats.map(function (id) { var d = Math.round(P.roundEnd.pts[id] - P.roundEnd.standard); return [id, "吃到 " + P.roundEnd.pts[id] + " 分，" + (d >= 0 ? "+" : "") + d]; })) + timerBar());
    var flipping = P.step === "flip" && P.flip, ms = fsSel ? P.matches[fsSel] || [] : [];
    var targets = flipping && mine ? P.flip.options : ms;
    var c = '<div class="fs-top">海底<i></i>牌堆剩 ' + P.pile + ' 張</div><div class="fs-sea">' + (flipping ? '<div class="fs-flip"><small>翻開的牌</small>' + pc(P.flip.card, null, "legal") + "</div>" : "") + '<div class="pc-hand" style="--k:' + Math.max(4, Math.min(6, Math.ceil(P.table.length / 2))) + ";--n:" + Math.max(6, P.table.length) + '">' + P.table.map(function (x) {
      var t = targets.indexOf(x) >= 0;
      return pc(x, t ? 'data-a="' + (flipping ? "fsFlip" : "fsTake") + '" data-v="' + x + '"' : null, t ? (fsTgt === x || (!flipping && ms.length === 1) ? "sel" : "legal") : targets.length ? "dim" : "");
    }).join("") + (P.table.length ? "" : '<div class="empty">海底沒有牌</div>') + "</div></div>" +
      cgHead(P, mine, mine ? (flipping ? "翻開 " + pcTxt(P.flip.card) + "，請選擇要吃哪一張" : fsSel ? (ms.length > 1 && !fsTgt ? "選擇要吃的海底牌" : ms.length ? "可以吃這張" : "沒有可以吃的牌，會放到海底") : "輪到你：打出 1 張牌") : null) + cgLast(P) + timerBar();
    var h = (P.myWon.length ? '<div class="fs-won"><small>你吃到的分數牌</small>' + pcRow(P.myWon) + "</div>" : "") + hsBar("fishing") + hsHand("fishing", P.hand, function (x) {
      return pc(x, mine && P.step === "play" ? 'data-a="fsPlay" data-v="' + x + '"' : "disabled", (fsSel === x ? "sel " : "") + ((P.matches[x] || []).length && mine ? "legal" : ""));
    }) + '<div class="nx-tip">A 到 9 湊成十點，10 到 K 要同點數</div>';
    if (mine && P.step === "play") b = '<button class="btn primary" data-a="fsGo"' + (fsSel && (ms.length < 2 || fsTgt) ? "" : " disabled") + ">打出這張</button>";
    return tableView(c, h, b);
  }
  function chineseView(P) {
    var me = S.me, h = "", b = "";
    if (cpKey !== P.round) { cpLanes = { head: [], mid: [], tail: [] }; cpSel = []; cpKey = P.round; cpPick = { kind: null, i: 0 }; }
    if (P.step === "reveal" && P.result) {
      var R = P.result, guns = Object.keys(R.pair).map(function (k) { return R.pair[k]; }).filter(function (p) { return p.gun; });
      h += cgHead(P, false, "亮牌" + (R.homerun ? "：" + N(R.homerun) + " 全壘打" : ""));
      if (guns.length) h += '<div class="desc">打槍：' + guns.map(function (p) { return N(p.gun) + " 對 " + N(p.gun === p.a ? p.b : p.a); }).join("、") + "</div>";
      h += '<div class="cp-shows">' + P.seats.map(function (id) {
        var I = R.info[id];
        return '<div class="cp-show' + (id === me ? " me" : "") + '"><div class="cp-who">' + face(id) + "<b>" + N(id) + '</b><span class="' + (R.delta[id] >= 0 ? "up" : "down") + '">' + (R.delta[id] >= 0 ? "+" : "") + R.delta[id] + "</span>" + (I.special ? '<i class="tag">' + P.specials[I.special].n + "</i>" : "") + "</div>" +
          ["head", "mid", "tail"].map(function (k, i) { return '<div class="cp-lane"><small>' + CP_LANE[k][0] + "<br>" + (k === "head" && I.cats[0] === 3 ? "三條" : P.cats[I.cats[i]]) + "</small>" + pcRow(I.arr[k]) + "</div>"; }).join("") + "</div>";
      }).join("") + "</div>";
      return { t: px(h + timerBar(), "felt cg-table shows"), b: "" };
    }
    if (P.mine) {
      h = ["head", "mid", "tail"].map(function (k) { return '<div class="cp-lane"><small>' + CP_LANE[k][0] + "</small>" + pcRow(P.mine[k]) + "</div>"; }).join("");
      return { t: px(h + cgHead(P, false, "已完成排牌，等待其他玩家…") + timerBar(), "felt cg-table"), b: acts('<button class="btn" data-a="cpUndo">重新排牌</button>') };
    }
    var used = cpLanes.head.concat(cpLanes.mid, cpLanes.tail), free = P.hand.filter(function (c) { return used.indexOf(c) < 0; });
    var c = '<div class="cp-lanes">' + ["head", "mid", "tail"].map(function (k) {
      var L = cpLanes[k], n = CP_LANE[k][1], can = cpSel.length && L.length + cpSel.length <= n, cells = L.map(function (x) { return pc(x, 'data-a="cpBack" data-v="' + x + '"'); }).join("");
      for (var i = L.length; i < n; i++) cells += '<span class="pc slot"></span>';
      var nm = L.length === n ? cpName(P, k, L) : "";
      return '<div class="cp-lane edit k-' + k + '"><small>' + CP_LANE[k][0] + "<br>" + L.length + " / " + n + (nm ? "<em>" + nm + "</em>" : "") + '</small><div class="pc-hand">' + cells + "</div>" + (can ? '<button class="btn put" data-a="cpPut" data-v="' + k + '">放這裡</button>' : "") + "</div>";
    }).join("") + '</div><div class="head">排牌：尾道 ≥ 中道 ≥ 頭道</div>' + (P.special ? '<div class="desc">你的牌為特殊牌型「' + P.specials[P.special].n + "」，直接贏得 " + P.specials[P.special].pts + " 墩</div>" : "") + timerBar();
    if (free.length) {
      h += hsBar("chinese") + hsHand("chinese", free, function (x) { return pc(x, 'data-a="cpSel" data-v="' + x + '"', cpSel.indexOf(x) >= 0 ? "sel" : ""); });
      var co = cpOptions(free), hasK = CP_KINDS.filter(function (k) { return co[k[0]].length; });
      h += hasK.length ? pickBar("選擇牌型", hasK, co, cpPick, "cpKind") : '<div class="nx-tip">點選牌，再按要放的那一道；點選道中的牌可以取回</div>';
    }
    var full = cpLanes.head.length === 3 && cpLanes.mid.length === 5 && cpLanes.tail.length === 5;
    b = '<button class="btn" data-a="cpAuto">自動排牌</button>' + (P.suggest && !full ? '<button class="btn" data-a="cpUse">建議排法</button>' : "") + (used.length ? '<button class="btn" data-a="cpReset">全部取回</button>' : "") + '<button class="btn primary" data-a="cpSubmit"' + (full ? "" : " disabled") + ">確認</button>";
    return tableView(c, h, b);
  }
  function cpName(P, k, L) {
    var MC = window.MK_CARDS;
    if (k !== "head") return P.cats[MC.eval5(L)[0]] || "";
    var r = {}; L.forEach(function (c) { var n = c.slice(1); r[n] = (r[n] || 0) + 1; });
    var m = Math.max.apply(null, Object.keys(r).map(function (x) { return r[x]; }));
    return m === 3 ? "三條" : m === 2 ? "一對" : P.cats[0] || "";
  }

  // ── 德州撲克 ──
  function seatAt(i, n) { var a = ((90 + (i * 360) / n) * Math.PI) / 180; return "--x:" + Math.round((50 + 42 * Math.cos(a)) * 10) / 10 + "%;--y:" + Math.round((50 + 41 * Math.sin(a)) * 10) / 10 + "%"; }
  function holdemView(P) {
    var me = S.me, mine = P.step === "bet" && P.turn === me, h = "", b = "", ids = seatIds().filter(function (id) { return P.seats.indexOf(id) >= 0; });
    var seat = function (id, i) {
      var tag = P.folded[id] ? "棄牌" : P.allin[id] ? "全下" : P.inHand.indexOf(id) < 0 ? "出局" : P.bet[id] ? "下注 " + P.bet[id] : "", pos = (P.dealer === id ? "莊" : "") + (P.sb === id ? "小盲" : "") + (P.bb === id ? "大盲" : "");
      var shown = P.show && P.show.hands[id], won = P.show && P.show.won[id];
      return '<div class="cg-seat hds' + (P.turn === id && P.step === "bet" ? " turn" : "") + (id === me ? " me" : "") + (P.folded[id] || P.inHand.indexOf(id) < 0 ? " dead" : "") + (won ? " won" : "") + '" style="' + seatAt(i, ids.length) + '"><span class="pf">' + face(id) + (id === me ? '<i class="you">你</i>' : "") + "</span><div><b>" + N(id) + (pos ? '<i class="ps">' + pos + "</i>" : "") + "</b><small><i class=\"lb\">籌碼 </i>" + P.score[id] + "</small>" + (won ? '<small class="up">贏 ' + won + "</small>" : tag ? '<small class="tg">' + tag + "</small>" : "") + "</div>" + (shown ? '<div class="sh">' + pcRow(shown.cards) + "<small>" + shown.cat + "</small></div>" : "") + "</div>";
    };
    var bd = P.board.map(function (c) { return pc(c, null, "sm"); }).join("");
    for (var i = P.board.length; i < 5; i++) bd += pc("back", null, "sm");
    var meI = ids.indexOf(me);
    h += '<div class="hd-table n' + ids.length + '"><div class="hd-oth">' + ids.map(function (id, i) { return i === meI ? "" : seat(id, i); }).join("") + '</div><div class="hd-mid"><div class="hd-pot">' + P.stage + "・底池 <b>" + P.pot + '</b></div><div class="pc-row big">' + bd + "</div></div>" + (meI >= 0 ? seat(me, meI) : "") + "</div>";
    h += '<div class="hz">' + cgHead(P, mine, P.step === "show" ? "本手結束" : mine ? "輪到你" : null) + cgLast(P) + timerBar();
    if (P.hand.length) h += '<div class="hd-me"><small>你的底牌' + (P.myBest ? "<br><b>" + P.myBest + "</b>" : "") + "</small>" + pcRow(P.hand, "big xl") + "</div>";
    if (mine) {
      var minTo = P.curBet + P.minRaise, max = P.myBet + P.chips, opts = [];
      [minTo, P.curBet + P.minRaise * 2, P.curBet + P.pot].forEach(function (t) { if (t > P.curBet && t < max && opts.indexOf(t) < 0) opts.push(t); });
      opts.sort(function (x, y) { return x - y; });
      if (P.chips > P.need) h += '<div class="hd-raise"><small>加注到</small>' + opts.map(function (t) { return '<button class="btn small" data-a="hdRaise" data-v="' + t + '">' + t + "</button>"; }).join("") + '<button class="btn small" data-a="hdAct" data-v="allin">全下 ' + max + "</button></div>";
      b = (P.need > 0 ? '<button class="btn primary" data-a="hdAct" data-v="call">跟注 ' + Math.min(P.need, P.chips) + "</button>" : '<button class="btn primary" data-a="hdAct" data-v="check">過牌</button>') + '<button class="btn" data-a="hdAct" data-v="fold">棄牌</button>';
    }
    return h + "</div>" + acts(b);
  }

  // ── 21 點、10 點半 ──
  function bankN(P) { return noBot(P.bankName || "莊家"); }
  function bankView(P) {
    var me = S.me, h = "", b = "", amBank = P.banker === me, myTurn = P.step === "play" && P.turn === me, bj = P.kind === "blackjack";
    var head = P.step === "bet" ? (P.players.indexOf(me) >= 0 ? (P.bets[me] ? "已下注 " + P.bets[me] + "，等待其他玩家" : "請下注" + (bj ? "" : "（請先查看你的暗牌）")) : "閒家下注中…") :
      P.step === "play" ? (myTurn ? "輪到你：請選擇要牌或停牌" : "輪到 " + N(P.turn)) : P.step === "bank" ? (amBank ? "你是莊家，輪到你要牌" : "莊家" + (bankN(P) === "莊家" ? "" : " " + esc(bankN(P)) + " ") + "要牌中…") : "結算";
    h += '<div class="px felt bk-bank"><div class="bk-bn">' + (P.banker && P.names && P.names[P.banker] ? face(P.banker) : "") + "<b>莊家</b>" + (bankN(P) !== "莊家" ? "<span>" + esc(bankN(P)) + "</span>" : "") + (P.bankValue ? "<em>" + esc(P.bankValue.label) + "</em>" : "") + (P.mode === "rotate" ? "<small>籌碼 " + P.score[P.banker] + (P.result ? "（" + (P.result.bankDelta >= 0 ? "+" : "") + P.result.bankDelta + "）" : "") + "</small>" : "") + "</div>" + (P.bankHand.length ? pcRow(P.bankHand, "big xl") : pcRow(["back"], "big xl")) + "</div>";
    var i0 = Math.max(0, P.players.indexOf(me)), ord = P.players.slice(i0).concat(P.players.slice(0, i0));
    h += '<div class="bk-players n' + ord.length + '">' + ord.map(function (id) {
      var r = P.result && P.result.res[id], cs = P.hands[id] || [];
      return '<div class="px felt sm bk-p' + (P.turn === id ? " turn" : "") + (id === me ? " me" : "") + '"><div class="bk-f"><span class="pf">' + face(id) + (id === me ? '<i class="you">你</i>' : "") + "</span><b>" + N(id) + "</b></div>" + '<div class="bk-c" style="--c:' + cs.length + '">' + pcRow(cs) + '</div><div class="bk-v">' +
        (r ? "<b>" + esc(r.me) + '</b><small class="' + (r.delta >= 0 ? "up" : "down") + '">' + esc(r.label) + " " + (r.delta >= 0 ? "+" : "") + r.delta + "</small>" : id === me && P.my ? "<b>" + esc(P.my.label) + "</b>" : "") + "<small>籌碼 " + P.score[id] + "</small>" + (P.bets[id] ? "<small>注 " + P.bets[id] + "</small>" : "") + "</div></div>";
    }).join("") + "</div>";
    h += '<div class="bk-say"><div class="head">' + head + "</div>" + cgLast(P) + timerBar() + '<div class="nx-tip">' + (bj ? "A 算 1 或 11，J、Q、K 算 10；起始 2 張就 21 點贏 1.5 倍" : "J、Q、K 算半點；十點半贏 2 倍、五小 3 倍、人五小 5 倍；平手由莊家獲勝") + "</div></div>";
    if (P.step === "bet" && P.players.indexOf(me) >= 0 && !P.bets[me]) b = P.betOptions.map(function (n) { return '<button class="btn chip c' + (n >= 500 ? 500 : n >= 100 ? 100 : n >= 50 ? 50 : 10) + '" data-a="bkBet" data-v="' + n + '"' + (n > P.chips ? " disabled" : "") + "><i></i>" + n + "</button>"; }).join("");
    if (myTurn || (P.step === "bank" && amBank)) b = '<button class="btn primary" data-a="bkAct" data-v="hit">要牌</button><button class="btn" data-a="bkAct" data-v="stand">停牌</button>' + (P.canDouble ? '<button class="btn" data-a="bkAct" data-v="double">加倍</button>' : "");
    return h + acts(b);
  }
  function partyView() {
    var P = S.party;
    if (!P) return px(hd("準備中…"), "gr");
    var fn = { timeline: timelineView, undercover: undercoverView, justone: justoneView, hum: humView, keyword: keywordView, draw: drawView, telephone: telephoneView, dice: diceView, cards: cardsView, kwchain: kwchainView, halli: halliView, uno: unoView, emoji: emojiView, quiz: quizView, fill: fillView, bingo: bingoView, liarbar: liarbarView, nimmt: nimmtView, roach: roachView, muffin: muffinView, big2: big2View, sevens: sevensView, fishing: fishingView, chinese: chineseView, holdem: holdemView, blackjack: bankView, tenhalf: bankView, mahjong: mjView, phantom: phantomView }[P.kind];
    var html = fn ? fn(P) : window.MK_VIEWS && MK_VIEWS[P.kind] ? MK_VIEWS[P.kind].view(P) : "";
    if (typeof html !== "string") return html;
    var pc = partyAnsClip() || (P.kind === "cards" && P.step === "reveal" ? P.clip : null);
    return html + (pc ? ansReplayBtn(pc) : "");
  }

  // ── 年代排排站 ──：點一個位置選起來，再按「確定位置」（或再點一次）
  var tlSel = null, tlKey = null;
  function lineChips(line, slotAction, disabledSlots, picked) {
    var h = '<div class="tl">';
    for (var i = 0; i <= line.length; i++) {
      if (slotAction) {
        var dis = disabledSlots && disabledSlots[i];
        h += '<button class="tl-slot' + (picked === i ? " on" : "") + '" ' + (dis ? "disabled" : 'data-a="' + slotAction + '" data-v="' + i + '"') + ">" + (dis ? dis : "放在這裡") + "</button>";
      }
      if (i < line.length) h += '<div class="tl-card"><b>' + line[i].year + "</b><span>" + esc(line[i].title) + "</span><small>" + esc(line[i].artist) + "</small></div>";
    }
    return h + "</div>";
  }
  function timelineView(P) {
    var me = S.me, mine = P.active === me, line = P.lines[P.active] || [], rv = P.reveal, h = "";
    var key = P.step + "|" + P.active + "|" + line.length; if (key !== tlKey) { tlKey = key; tlSel = null; }
    if (rv) return px(vinyl(rv.art) + answerLine(rv.title, rv.artist, "・" + rv.year + " 年") + '<div class="gain' + (rv.winner ? "" : " no") + '">' + (rv.winner ? N(rv.winner) + (rv.by === "steal" ? " 搶奪正確，這首歌歸他所有" : " 排對位置") : "無人排對位置，這首歌棄置") + "</div>" + (rv.titleOk ? '<div class="desc">' + N(P.active) + " 也猜中歌名，代幣 +1</div>" : "") + timerBar()) + lineChips(line);
    if (P.step === "place") {
      h = px('<div class="head">' + (mine ? "輪到你排歌：聽這首歌，放進時間軸" : N(P.active) + " 的回合") + '</div><button class="btn small" data-a="replay">再聽一次</button>' + timerBar());
      if (!mine) return h + '<div class="nx-tip">' + N(P.active) + " 正在排歌…</div>" + lineChips(line);
      return h + lineChips(line, "tlPlace", null, tlSel) + px("<h4>加碼：猜中歌名可以多取得 1 枚代幣（可不選）</h4>" + '<div class="opts two">' + P.options.map(function (o) { return opt(esc(o.title), esc(o.artist), tlOpt === o.id ? "picked" : "", 'data-a="tlOpt" data-id="' + esc(o.id) + '"'); }).join("") + "</div>", "sm") +
        acts('<button class="btn primary" data-a="tlGo"' + (tlSel != null ? "" : " disabled") + ">確定位置</button>");
    }
    if (P.step === "steal") {
      var dis = {};
      dis[P.place] = N(P.active) + " 排在這裡";
      for (var k in P.steals) dis[P.steals[k]] = N(k) + " 搶這裡";
      var decided = P.steals[me] != null || P.passed.indexOf(me) >= 0, can = !mine && !decided && (P.tokens[me] || 0) > 0;
      h = px(hd(N(P.active) + " 已排好", can ? "如果認為他排錯，可以支付 1 枚代幣選擇你認為正確的位置" : mine ? "等待其他玩家決定是否搶奪…" : decided ? "已決定，等待其他玩家…" : "你已沒有代幣") + timerBar());
      return h + lineChips(line, can ? "tlSteal" : "noop", dis, can ? null : P.place) + (can ? acts('<button class="btn" data-a="tlPass">跳過</button>') : "");
    }
    return h;
  }
  function timelineBoard(P) {
    var h = '<details class="card"' + (window.innerWidth >= 1000 ? " open" : "") + "><summary>所有玩家的時間軸</summary>";
    S.players.forEach(function (p) {
      var line = P.lines[p.id] || [];
      h += '<div class="tl-row">' + face(p.id) + "<div><b>" + esc(p.name) + "</b><small>" + line.length + " / " + P.goal + " 首・代幣 " + (P.tokens[p.id] || 0) + '</small><div class="tl-mini">' + line.map(function (x) { return "<span>" + x.year + " " + esc(x.title) + "</span>"; }).join("") + "</div></div></div>";
    });
    return h + "</details>";
  }

  // ── 誰是臥底 ──
  function undercoverView(P) {
    var me = S.me, alive = P.alive.indexOf(me) >= 0, h = "", b = "";
    h += '<div class="head q">第 ' + P.game + " 局・第 " + P.round + " 輪</div>" + word("你的詞", P.myWord, P.result ? "" : "只有臥底的詞不一樣，你不知道自己是不是臥底");
    if (P.result) {
      var r = P.result;
      h += '<div class="gain">' + (r.result === "civ" ? "好人獲勝" : r.result === "spyguess" ? "臥底猜中翻盤" : "臥底獲勝") + '</div><div class="desc">臥底是 <b>' + N(r.spy) + "</b>。其他玩家的詞是「" + esc(r.civ) + "」，臥底的詞是「" + esc(r.spyWord) + "」" + (r.guess ? "。臥底猜「" + esc(r.guess) + "」" : "") + "</div>";
      return px(h + timerBar()) + ucHistory(P);
    }
    if (!alive) h += '<div class="desc">你已出局，可以繼續觀看其他玩家的描述。</div>';
    if (P.step === "describe") {
      b = alive && !P.myDesc ? ask("ucText", "用一句話描述你的詞", "ucDesc", "確認", 30) : "";
      if (alive && P.myDesc) h += '<div class="desc">你說：「' + esc(P.myDesc) + "」</div>";
      h += '<div class="desc">已送出 ' + P.submitted.length + " / " + P.alive.length + " 人</div>";
      return px(h + timerBar()) + b + ucHistory(P);
    }
    if (P.step === "vote") {
      h += '<div class="desc">' + (alive && !P.myVote ? "投票選出要出局的玩家" : alive ? "你投了 " + N(P.myVote) + "，等待其他玩家…" : "所有玩家正在投票…") + "</div>";
      return px(h + timerBar()) + '<div class="opts vt">' + P.alive.map(function (id) {
        return opt(face(id) + N(id), esc((P.curDesc || {})[id] || ""), P.myVote === id ? "picked" : "", alive && !P.myVote && id !== me ? 'data-a="ucVote" data-id="' + id + '"' : "disabled");
      }).join("") + "</div>" + ucHistory(P);
    }
    if (P.step === "spyguess") {
      h += '<div class="desc">' + (P.iAmSpyOut ? "你是臥底。最後一次機會：猜測其他玩家拿到的詞。" : "臥底已被抓到，正在猜測其他玩家的詞，猜中即翻盤…") + "</div>";
      return px(h + timerBar()) + (P.iAmSpyOut ? ask("ucGuess", "其他玩家的詞", "ucGuess", "猜", 20) : "") + ucHistory(P);
    }
    return px(h + timerBar()) + ucHistory(P);
  }
  function ucHistory(P) {
    var rows = P.history.filter(function (x) { return x.desc; });
    if (!rows.length) return "";
    return rows.slice().reverse().map(function (x) {
      return px("<h4>第 " + x.round + ' 輪說過的話</h4><div class="feed">' + Object.keys(x.desc).map(function (id) { return "<div>" + face(id) + "<b>" + N(id) + "</b><span>" + esc(x.desc[id]) + "</span></div>"; }).join("") + (x.out ? '<div class="out">' + N(x.out) + " 出局</div>" : "") + "</div>", "sm uc-round");
    }).join("");
  }
  function justoneView(P) {
    var me = S.me, guesser = P.guesser === me, h = "";
    if (P.outcome) {
      h += word("答案", P.word) + '<div class="gain' + (P.outcome === "wrong" && !P.fixed ? " no" : "") + '">' + (P.outcome === "right" ? (P.fixed ? "改判為正確" : "猜對了") : P.outcome === "skip" ? "跳過這張" : "猜錯（猜「" + esc(P.guess) + "」），多棄置 1 張卡") + "</div>";
      return px(h + timerBar()) + joClues(P, false) + (P.outcome === "wrong" && !guesser && !P.fixed ? acts('<button class="btn" data-a="joFix">意思相同，判定為正確</button>') : "");
    }
    if (guesser) {
      if (P.step === "clue") return px('<div class="head">輪到你猜題</div>' + word("你要猜的詞", "？") + '<div class="desc">所有玩家正在思考提示（已完成 ' + P.submitted.length + " 人）…</div>" + timerBar(), "gr");
      if (P.step === "check") return px('<div class="head">輪到你猜題</div>' + word("你要猜的詞", "？") + '<div class="desc">所有玩家正在檢查提示，重複的提示會被移除…</div>' + timerBar(), "gr");
      return px(hd("輪到你猜題", "依提示猜出這個詞" + (P.hiddenCount ? "（有 " + P.hiddenCount + " 個提示被抵消）" : "")) + timerBar()) + joClues(P, false) + ask("joGuess", "你的答案", "joGuess", "猜", 20) + '<div class="nx-tip">猜錯會多棄置 1 張卡；沒有把握時可以跳過。</div>' + acts('<button class="btn" data-a="joSkip">跳過</button>');
    }
    h += '<div class="head">幫 ' + N(P.guesser) + " 猜出這個詞</div>" + word("", P.word);
    if (P.step === "clue") {
      if (P.mine) return px(h + '<div class="desc">你的提示：' + P.mine.map(esc).join("、") + "，等待其他玩家（已完成 " + P.submitted.length + " 人）…</div>" + timerBar(), "gr");
      return px(h + '<div class="desc">不能使用答案中的字；和別人一樣的提示會互相抵消</div>' + timerBar()) + '<div class="ask col"><input id="jo0" class="field" maxlength="10" placeholder="提示一" autocomplete="off">' + (P.perGiver > 1 ? '<input id="jo1" class="field" maxlength="10" placeholder="提示二" autocomplete="off">' : "") + '<button class="btn primary" data-a="joClue">確認</button></div>';
    }
    if (P.step === "check") return px(h + '<div class="desc">紅色的提示會被移除。意思過於相近或同音的提示也可以點選移除。</div>' + timerBar()) + joClues(P, true) + (P.confirmed.indexOf(me) >= 0 ? '<div class="nx-tip">已確認，等待其他玩家…</div>' : acts('<button class="btn primary" data-a="joReady">確認</button>'));
    return px(h + '<div class="desc">' + N(P.guesser) + " 正在猜題…</div>" + timerBar()) + joClues(P, false);
  }

  // ── 哼唱猜歌 ──
  function humView(P) {
    var me = S.me, hummer = P.hummer === me, h = "", act = P.syl ? "唱歌" : "哼歌", preB = P.preview ? '<button class="btn" data-a="humPreview">試聽原曲</button>' : "";
    if (P.reveal) {
      var rv = P.reveal;
      h = px(vinyl(P.song.art) + answerLine(P.song.title, P.song.artist) + timerBar());
      if (P.options) h += '<div class="opts">' + P.options.map(function (o) {
        var who = rv.results.filter(function (r) { return r.opt === o.id; }).map(function (r) { return r.pid; });
        return opt(esc(o.title), esc(o.artist), o.id === rv.correctId ? "right" : who.indexOf(S.me) >= 0 ? "wrong" : "", null, whoPicked(who));
      }).join("") + "</div>";
      return h + (P.clip ? '<p class="rp"><button class="btn small" data-a="humReplay">再聽一次原曲</button></p>' : "");
    }
    if (P.step === "prep") {
      if (!hummer) return px(onAir(P.hummer) + hd(N(P.hummer) + " 要" + act, "正在試聽原曲準備…") + humSyl(P) + timerBar(), "gr");
      return px('<div class="head">輪到你' + act + "</div>" + word("你要" + (P.syl ? "唱" : "哼") + "的歌", P.song.title, esc(P.song.artist)) + humSyl(P) + '<div class="desc">可以先戴耳機私下試聽原曲。準備完成後按下開始，' + (P.syl ? "整首歌只能用「" + esc(P.syl.zy) + "」這個音演唱" : "只能哼唱") + "，不能唱出歌詞，也不能說話或比手畫腳。</div>" + timerBar(), "gr") + acts(preB + '<button class="btn primary" data-a="humGo">開始' + (P.syl ? "唱" : "哼") + "</button>");
    }
    var open = fb.now() >= (P.openAt || 0);
    if (hummer) return px(onAir(me, true) + word("正在" + (P.syl ? "唱" : "哼"), P.song.title) + humSyl(P) + '<div class="desc">已有 ' + P.answered.length + " 人作答" + (P.preview ? "。再聽原曲時請戴耳機，否則通話中的玩家也會聽到。" : "") + "</div>" + timerBar(), "gr") + acts((P.preview ? '<button class="btn" data-a="humPreview">再聽一次原曲</button>' : "") + '<button class="btn" data-a="humGiveup">放棄並公布答案</button>');
    h = px(onAir(P.hummer, open) + hd(open ? N(P.hummer) + " 正在" + act + "，猜猜是哪一首" : "準備中…") + humSyl(P) + timerBar()) + '<div class="opts">' + P.options.map(function (o) {
      return opt(esc(o.title), esc(o.artist), P.mine === o.id ? "picked" : "", open && !P.mine ? 'data-a="humAns" data-id="' + esc(o.id) + '"' : "disabled");
    }).join("") + "</div>";
    if (!open) setTimeout(function () { if (S && S.party && S.party.kind === "hum" && S.party.step === "hum") render(); }, Math.max(50, P.openAt - fb.now() + 30));
    return h;
  }
  function humSyl(P) { return P.syl ? '<div class="syl"><small>本次只能用這個音演唱</small><b>' + esc(P.syl.zy) + "</b><small>（" + esc(P.syl.ch) + "）</small></div>" : ""; }

  // ── 關鍵字接唱 ──
  function keywordView(P) {
    var me = S.me, h = "", b = "", tried = P.tried.indexOf(me) >= 0;
    h += '<div class="head q">唱出含有這個字的歌</div>' + word("", P.word) + '<div class="desc">直接唱出有這個字的歌詞，系統會辨識是哪首歌</div>';
    if (P.step === "reveal") {
      h += '<div class="gain' + (P.winner ? "" : " no") + '">' + (P.winner ? N(P.winner) + " 唱出來了 +100" : "本題無人唱出") + "</div>";
      if (P.winner && P.song) h += '<div class="song">〈' + esc(P.song.title) + "〉" + (P.song.artist ? "<small>" + esc(P.song.artist) + "</small>" : "") + "</div>";
      else if (P.winner && P.title) h += '<div class="song">〈' + esc(P.title) + "〉</div>";
      if (P.transcript && P.winner) h += '<div class="heard">系統聽到：' + esc(P.transcript) + "</div>";
    } else if (P.step === "check") h += '<div class="kw-check"><span class="ar-spin"></span>' + N(P.singer) + " 演唱完畢，正在比對是哪首歌…</div>" + (P.transcript ? '<div class="heard">系統聽到：' + esc(P.transcript) + "</div>" : "");
    else if (P.step === "grab") {
      if (P.tried.length) h += '<div class="desc">已唱過：' + P.tried.map(N).join("、") + "</div>";
      b = tried ? '<button class="bigbtn" disabled>本題你已唱過</button>' : '<button class="bigbtn" data-a="kwGrab">我會唱！</button>';
    } else if (P.step === "sing") {
      if (P.singer === me) { var r = singRec(kwRec, "kw", "按「開始唱」後直接演唱，系統會比對歌詞辨識是哪首歌；辨識成功且唱到這個字即自動過關。"); h += r[0]; b = r[1]; }
      else h += onAir(P.singer, true) + '<div class="gain">' + N(P.singer) + " 正在唱…</div>";
    } else if (P.step === "vote") {
      h += '<div class="desc">' + N(P.singer) + (P.title ? " 唱了〈" + esc(P.title) + "〉。" : " 演唱完畢。") + (P.transcript ? "系統聽到：「" + esc(P.transcript) + "」" : "") + "</div>" + (P.note ? '<div class="kw-note">' + esc(P.note) + "</div>" : "");
      if (P.singer !== me && P.myVote === null) b = '<button class="btn good" data-a="kwVote" data-v="1">有唱到</button><button class="btn bad" data-a="kwVote" data-v="0">沒有唱到</button>';
      else h += '<div class="desc">等待投票（' + P.voted.length + "）</div>";
    }
    return px(h + timerBar(), "gr") + acts(b);
  }
  function micPic() { return '<img class="mic" src="' + NXI("mic") + '" alt="">'; }
  function relayView() {
    var pd = S.pending, me = S.me, h = "";
    if (S.status === "ended") return px(hd("接歌結束"), "gr");
    if (!pd || !pd.relay) return px(micPic() + hd("準備下一題…"), "gr");
    var r = pd.relay, last = S.qIdx === S.qTotal ? '<div class="desc">最後一題，分數加倍</div>' : "";
    if (pd.step === "sing" || pd.step === "vote") {
      if (!pd.sing.prompt) pd.sing.prompt = r.prompt;
      return singView(pd);
    }
    var ly = r.prompt ? '<div class="lyric"><span class="lb">提示歌詞</span>' + esc(r.prompt) + "</div>" : "";
    if (pd.step === "reveal") {
      var rv = r.reveal || {};
      return px(vinyl(rv.art) + answerLine(rv.title, rv.artist) + ly + (rv.answer ? '<div class="lyric answer"><span class="lb">下一句</span>' + esc(rv.answer) + "</div>" : "") + (rv.gain ? '<div class="gain">' + N(rv.gain.pid) + " 接唱正確，+" + rv.gain.pts + " 分</div>" : '<div class="gain no">本題無人接對</div>') + timerBar(), "gr") + ansReplayBtn(S.answerClip);
    }
    if (pd.step === "listen") return px(micPic() + '<div class="head">' + (r.clip ? "原曲停下後搶唱，接著唱下去" : "本題沒有原曲片段，請依提示歌詞準備搶唱") + "</div>" + last + ly + timerBar(), "gr") + acts('<button class="bigbtn" disabled>搶唱！</button>');
    var tried = (r.tried || []).indexOf(me) >= 0;
    if (r.tried && r.tried.length) last += '<div class="desc">已唱錯：' + r.tried.map(N).join("、") + "</div>";
    return px(micPic() + '<div class="head">原曲停下後搶唱，接著唱下去</div>' + last + ly + timerBar(), "gr") + acts(tried ? '<button class="bigbtn" disabled>本題你已唱過</button>' : '<button class="bigbtn" data-a="relayGrab">搶唱！</button>');
  }
  function stageView(targetMode) {
    var pd = S.pending, me = S.me, h = "", pile = '<div class="nx-pill">牌堆 ' + S.deckCount + "</div>";
    if (S.status === "ended") return px(hd("遊戲結束"));
    if (!pd) {
      if (S.turnId === me) {
        if (S.stage === "discard") {
          var need = S.hand.length - P(me).hp, picked = Object.keys(discardSel).length;
          killActs = acts('<button class="btn primary" data-a="discard" ' + (picked === need ? "" : "disabled") + ">確認棄牌</button>");
          return px(hd("棄牌階段", "手牌張數不能多於血量，請點選 " + need + " 張牌棄置（已選 " + picked + " 張）") + timerBar());
        }
        if (targetMode) {
          var c = S.hand.filter(function (x) { return x.id === sel; })[0];
          killActs = acts('<button class="btn" data-a="cancelSel">取消</button>');
          return px(hd("選擇要指定的對手", "準備打出「" + CARD[c.type][0] + "」，請點選上方亮起的玩家") + timerBar());
        }
        killActs = acts('<button class="btn primary" data-a="endPlay">結束出牌</button>');
        return px('<div class="head hero">你的回合</div><div class="desc">點選下方的手牌出牌，出牌完畢後按「結束出牌」</div>' + pile + timerBar());
      }
      return px(hd("等待 " + N(S.turnId) + " 出牌", S.stage === "discard" ? "正在棄牌" : "出牌階段") + pile + timerBar());
    }
    if (pd.kind === "dying") {
      h = '<div class="head">' + N(pd.victim) + " 瀕死</div>";
      if (pd.askId === me) return px(h + '<div class="desc">' + (pd.victim === me ? "是否打出桃自救？" : "是否打出桃救援他？") + "</div>" + timerBar()) + acts('<button class="btn good" data-a="act" data-v="peach">打出桃救援</button><button class="btn" data-a="act" data-v="pass">不救援</button>', "in");
      return px(h + '<div class="desc">等待 ' + N(pd.askId) + " 決定是否打出桃</div>" + timerBar());
    }
    if (pd.step === "sing" || pd.step === "vote") return singView(pd);
    var opts = function (list, a, can, used) { return '<div class="opts">' + list.map(function (s) { return optBtn(s, a, can, used && used.indexOf(s.id) >= 0); }).join("") + "</div>"; };
    var vs = '<div class="vs">' + face(pd.from, "xl") + "<b>VS</b>" + face(pd.target, "xl") + "</div>";
    if (pd.kind === "music") {
      if (pd.step === "respond") {
        if (pd.target === me) return px(vs + hd(N(pd.from) + " 對你打出音樂卡", "打出閃可以躲過，否則須選擇一首歌接唱") + timerBar()) + acts((myCount("dodge") ? '<button class="btn" data-a="act" data-v="dodge">打出閃</button>' : "") + '<button class="btn primary" data-a="act" data-v="accept">接受挑戰並選歌</button>', "in");
        return px(vs + hd(N(pd.from) + " 對 " + N(pd.target) + " 打出音樂卡", "等待 " + N(pd.target) + " 回應") + timerBar());
      }
      if (pd.target === me) return px(hd("從五首歌中選擇一首你會唱的歌") + timerBar()) + opts(pd.options, "choose", true) + acts('<button class="btn" data-a="act" data-v="giveup">都不會唱（失去 1 點血量）</button>', "in");
      return px(hd(N(pd.target) + " 正在選歌") + timerBar()) + opts(pd.options, "", false);
    }
    if (pd.kind === "duel") {
      var my = pd.turn === me;
      return px(vs + hd("兩軍對決", my ? "輪到你選擇一首會唱的歌" : "輪到 " + N(pd.turn) + " 選歌") + timerBar()) + opts(pd.options, "pick", my, pd.used || []) + (my ? acts('<button class="btn" data-a="act" data-v="giveup">認輸（失去 1 點血量）</button>', "in") : "");
    }
    if (pd.kind === "grab") {
      var mine = pd.from === me || pd.target === me;
      return px(vs + hd("搶歌", mine ? "最先點選的玩家演唱，唱對時對手失去血量，唱錯時自己失去血量" : "看誰手速快") + timerBar()) + opts(pd.options, "grab", mine);
    }
    if (pd.kind === "singer") {
      var mt = pd.turn === me;
      h = px(vs + hd("歌手對決：" + esc(pd.artist), "只計算曲庫中的歌（共 " + pd.total + " 首）。" + (mt ? "輪到你：先輸入歌名再開始演唱" : "輪到 " + N(pd.turn))) + ((pd.usedTitles || []).length ? '<div class="desc">已唱過：' + pd.usedTitles.map(esc).join("、") + "</div>" : "") + timerBar());
      return h + (mt ? ask("songTitle", "輸入要唱的歌名", "sname", "確認") + acts('<button class="btn" data-a="act" data-v="giveup">放棄（失去 1 點血量）</button>', "in") : "");
    }
    return "";
  }
  function handView() {
    var me = P(S.me);
    if (!me || !me.alive) return '<div class="nx-tip">你已出局，可以繼續觀戰。</div>';
    var discarding = S.turnId === S.me && S.stage === "discard" && !S.pending;
    return '<div class="hand">' + S.hand.map(function (c) {
      return '<button class="hc ' + c.type + (sel === c.id ? " sel" : "") + (discardSel[c.id] ? " discard-sel" : "") + '" data-a="card" data-id="' + c.id + '"><span class="cn">' + CARD[c.type][0] + '</span><span class="cd">' + CARD[c.type][1] + "</span></button>";
    }).join("") + (S.hand.length ? "" : '<div class="nx-tip">沒有手牌</div>') + "</div>";
  }

  // 有自己整頁畫面的遊戲：畫面程式和樣式各自一個檔案（build.py 的 PACK_OF），等待室選到那款就下載；還沒好的時候先顯示載入畫面
  var PACKS = window.MK_PACKS || {}, packSt = {}; // 網址 → 1 下載中、2 好了、3 失敗（會自己再試）
  window.MK_CSS = function (name, css) { var e = document.createElement("style"); e.setAttribute("data-pack", name); e.textContent = css; document.head.appendChild(e); };
  function packOk(mode) { return !(PACKS[mode] || []).some(function (u) { return packSt[u] !== 2; }); }
  function packLoad(mode) {
    (PACKS[mode] || []).forEach(function (u) {
      if (packSt[u]) return;
      packSt[u] = 1;
      var e = document.createElement("script");
      e.async = false; e.src = u;
      e.onload = function () { packSt[u] = 2; if (!packOk(mode)) return; if (window.MK_FLOW && MK_FLOW.packed) MK_FLOW.packed(); render(); };
      e.onerror = function () { e.remove(); packSt[u] = 3; if (session && S && S.status !== "lobby") render(); setTimeout(function () { packSt[u] = 0; if (session && S && PACKS[S.mode] && PACKS[S.mode].indexOf(u) >= 0) packLoad(S.mode); }, 2500); };
      document.head.appendChild(e);
    });
  }
  function packView() {
    var bad = PACKS[S.mode].some(function (u) { return packSt[u] === 3; }), cov = MK_HALL.coverUrl(S.mode);
    return '<div class="nx nx-load"><div class="px intro-card">' + (cov ? '<span class="nx-cov"><img src="' + cov + '" alt=""></span>' : "") + '<div class="intro-title">' + esc(MODES[S.mode].name) + '</div><p class="nx-tip" role="status">' + (bad ? "網路不穩，正在重新載入遊戲畫面…" : "正在載入遊戲畫面…") + "</p></div></div>";
  }

  // 這些遊戲的桌面上已經有每個人的名字和分數，上面不重複列（手機才不用一直往下滑），只留下離線、離開的人
  // 有自己全螢幕畫面的遊戲（魔女的佳釀 src/brew/view.js、出包魔法師 src/abraca/view.js、13道線索 src/clues/view.js、古堡庸醫 src/quacks/view.js、情書 src/letter/view.js、詐賭巫師 src/cheaty/view.js、現代藝術 src/modernart/view.js）：從開場到結束都由它接手，不畫共用的外框
  function fullView() { var v = S && (S.status === "playing" || S.status === "ended") && S.party && window.MK_VIEWS && MK_VIEWS[S.party.kind]; return v && v.full && v.full(S.party) ? v : null; }
  // 整頁畫面有自己的樣式時（skin，例如出包魔法師的 wz-on）：畫面打開才掛上 class，離開就拿掉；選到那款遊戲就先載圖
  var skinNow = "";
  function setSkin(own) {
    var mv = session && S && window.MK_VIEWS && MK_VIEWS[S.mode], skin = (own && own.skin) || "";
    if (mv && mv.preload) mv.preload();
    if (skin === skinNow) return;
    var root = document.documentElement, tc = document.querySelector('meta[name="theme-color"]');
    if (skinNow) root.classList.remove(skinNow);
    if (skin) root.classList.add(skin);
    if (tc) tc.setAttribute("content", skin && own.theme ? own.theme : "#0a0614");
    skinNow = skin;
    window.scrollTo(0, 0);
  }
  function ownIntro() { var v = S && S.status === "intro" && window.MK_VIEWS && MK_VIEWS[S.mode]; return v && v.intro ? v : null; }

  // 電腦在想的時候寫「○○ 思考中」，不要顯示倒數（一看就知道幾秒後會出手，很像機器）
  function thinker() {
    var P = S.party || {}, id = P.step === "pass" && P.flow ? P.flow.at : P.step === "rumor" && P.rumor ? P.rumor.who : P.step === "claim" || P.step === "rescue" ? null : P.turn;
    if (P.step === "bank") return "思考中"; // 標題已經寫了莊家是誰
    if (!id || !P.names || !P.names[id]) return "電腦思考中";
    return P.names[id] + (String(id).indexOf("bot") === 0 ? " 思考中" : P.players && P.players[id] && P.players[id].auto ? " 自動餵食中" : "（電腦代為行動）思考中");
  }
  function diffTag(d) { return '<span class="diff d' + d + '">' + DIFF[d] + "</span>"; }

  // 唱歌與投票（兩種玩法共用）

  // 公布答案時，在每個選項旁邊列出選了它的人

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
      }).catch(function () { delete P.recs[tk]; P.render(); toast("有一筆筆畫未儲存，請重新繪製"); });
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

  // ── 傳情畫意 ──

  // ── 吹牛骰 ──
  var diceSel = null;
  function diceDefault(P) {
    if (!P.bid) return { qty: P.minQty, face: 2 };
    return P.bid.face < 6 ? { qty: P.bid.qty, face: P.bid.face + 1 } : { qty: Math.min(P.total, P.bid.qty + 1), face: 2 };
  }
  // 喊得不夠大時，按鈕先變灰並寫清楚要喊多少，不要等按下去才跳錯誤
  function diceBad(P) {
    var q = diceSel.qty, f = diceSel.face, b = P.bid;
    if (b && b.qty >= P.total && b.face === 6) return "已喊到最大，只能開骰";
    if (q > P.total) return "場上只有 " + P.total + " 顆骰子";
    if (!b) return q < P.minQty ? "第一位玩家至少須喊 " + P.minQty + " 個" : "";
    if (q > b.qty || (q === b.qty && f > b.face)) return "";
    var more = b.qty < P.total ? "點選 ＋ 增加數量" : "", big = b.face < 6 ? "選擇比 " + DIE[b.face] + " 大的點數" : "";
    return "須喊得比「" + b.qty + " 個 " + DIE[b.face] + "」大：" + (more && big ? more + "，或" + big : more || big);
  }

  // ── 歌卡比大小 ──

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

  // ── 德國心臟病 ──
  var hgSeen = {}, hgRang = {}, hgGo = null, hgBellHeard = 0, bellUrl = null, bellAudio = null, bellOk = false, bellWant = 0, bellTok = 0;
  // 鈴聲先做好、先載好：第一次按的時候才不會慢半拍
  function bellPrep() {
    if (bellUrl) return;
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
    bellAudio.preload = "auto";
    try { bellAudio.load(); } catch (e) {}
  }
  function bellSound() {
    try {
      bellPrep(); bellTok++;
      bellAudio.muted = false;
      bellAudio.volume = vol;
      bellAudio.currentTime = 0;
      var pr = bellAudio.play();
      if (pr && pr.catch) pr.catch(function () { bellWant = Date.now(); }); // 手機還不讓它出聲：等緊接著的點擊再播一次
    } catch (e) {}
  }
  // 手機要在真正的點擊裡播過一次，之後才能隨時出聲（別人按鈴時、手指一碰到鈴時）
  function bellUnlock() {
    if (!S || S.mode !== "halli" || S.status === "lobby") return;
    if (bellWant && Date.now() - bellWant < 600) { bellWant = 0; bellOk = true; return bellSound(); }
    if (bellOk) return;
    bellOk = true;
    try {
      bellPrep();
      var k = ++bellTok, p;
      bellAudio.muted = true;
      p = bellAudio.play();
      if (p && p.then) p.then(function () { if (k !== bellTok) return; bellAudio.pause(); bellAudio.currentTime = 0; bellAudio.muted = false; }, function () { if (k === bellTok) bellAudio.muted = false; bellOk = false; });
    } catch (e) { bellOk = false; }
  }

  // ── UNO ──
  var unoWild = null;

  // ── Emoji 猜歌 ──

  // ── 音樂快問快答 ──

  // ── 歌詞填空 ──

  // ── 音樂賓果 ──
  var bgSwapMode = false;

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

  // ── 誰是牛頭王 ──

  // ── 蟑螂撲克 ──
  var ckSel = { card: null, claim: null, to: null }, ckKey = null;

  // 情書的畫面在 src/letter/view.js（整頁，從開場到排名）

  // ── 吸爆鬆餅 ──
  var mfSel = null, mfTarget = null, mfKey = null;

  // ── 化妝舞會 ──
  var mqSel = { mode: null, target: null, two: [] }, mqKey = null;

  // ═════════ 新桌遊：出包魔法師、13道線索、詐賭巫師、古堡庸醫、幽靈筆跡 ═════════
  // ── 詐賭巫師 ──
  var cmBet = [], cmSel = null, cmKey = null, cmDetect = false;

  // 古堡庸醫的畫面在 src/quacks/view.js（整頁，從開場到排名）

  // ── 幽靈筆跡 ──
  var phSel = [], phKey = null;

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

  // ═════════ 撲克牌遊戲 ═════════

  // ── 手牌排序（撲克牌遊戲共用）：點數、花色、牌型 ──
  var hsMode = {};
  try { hsMode = JSON.parse(localStorage.getItem("mk_handSort") || "{}") || {}; } catch (e) { hsMode = {}; }
  var HS_SUIT = { S: 0, H: 1, C: 2, D: 3 }, HS_SUIT_V = { C: 0, D: 1, H: 2, S: 3 };
  // 各遊戲的點數大小：大老二 3 最小 2 最大；十三支、德州 A 最大；其他 A 最小
  function hsVal(kind, c) {
    var r = Number(c.slice(1)), s = HS_SUIT_V[c.charAt(0)];
    if (kind === "big2") return (r === 1 ? 11 : r === 2 ? 12 : r - 3) * 4 + s;
    if (kind === "chinese") return (r === 1 ? 14 : r) * 4 + s;
    return r * 4 + s;
  }
  function hsGroups(kind, cards) {
    var mode = hsMode[kind] || "rank", byVal = function (a, b) { return hsVal(kind, a) - hsVal(kind, b); };
    if (mode === "suit") return ["S", "H", "C", "D"].map(function (s) { return cards.filter(function (c) { return c.charAt(0) === s; }).sort(byVal); }).filter(function (g) { return g.length; });
    if (mode === "combo") {
      var by = {};
      cards.forEach(function (c) { var r = c.slice(1); (by[r] = by[r] || []).push(c); });
      var multi = Object.keys(by).filter(function (r) { return by[r].length > 1; }).map(function (r) { return by[r].sort(byVal); });
      multi.sort(function (a, b) { return b.length - a.length || hsVal(kind, a[0]) - hsVal(kind, b[0]); });
      var single = Object.keys(by).filter(function (r) { return by[r].length === 1; }).map(function (r) { return by[r][0]; }).sort(byVal);
      return multi.concat(single.length ? [single] : []);
    }
    return [cards.slice().sort(byVal)];
  }
  // 依目前的排序畫出手牌；組和組之間留空隙

  // ── 大老二 ──
  var b2Sel = [], b2Key = null, b2Pick = { kind: null, i: 0 }, b2Cache = { key: null, opts: null };
  var B2_KINDS = [["single", "單張"], ["pair", "一對"], ["straight", "順子"], ["house", "葫蘆"], ["quads", "鐵支"], ["sflush", "同花順"]];
  // 手上所有能出的牌型（壓得過桌上、第一手含梅花 3），同一種只留一組代表，從小排到大
  function b2Options(P) {
    var MC = window.MK_CARDS, key = P.hand.join(",") + "|" + (P.table ? P.table.cards.join(",") : "") + "|" + (P.first ? 1 : 0);
    if (b2Cache.key === key) return b2Cache.opts;
    var tt = P.table ? MC.b2type(P.table.cards) : null, opts = {}, seen = {};
    MC.b2all(P.hand).forEach(function (cards) {
      var t = MC.b2type(cards);
      if (!t || (P.first && cards.indexOf("C3") < 0) || (tt && !MC.b2beats(t, tt))) return;
      var srt = MC.b2sort(cards), ranks = srt.map(function (c) { return c.slice(1); }).join(",");
      var sig = t.kind + "|" + (t.kind === "single" || t.kind === "pair" || t.kind === "sflush" ? srt.join(",") : t.kind === "quads" ? ranks.split(",").sort().join("") : ranks);
      if (t.kind === "quads") { var cnt = {}; srt.forEach(function (c) { cnt[c.slice(1)] = (cnt[c.slice(1)] || 0) + 1; }); sig = "quads|" + Object.keys(cnt).filter(function (r) { return cnt[r] === 4; })[0]; }
      var w = t.cat * 1000 + t.val * 4 + MC.b2val(srt[srt.length - 1]) / 100;
      if (seen[sig] && seen[sig].w <= w) return;
      if (seen[sig]) opts[t.kind].splice(opts[t.kind].indexOf(seen[sig]), 1);
      seen[sig] = { cards: srt, w: w };
      (opts[t.kind] = opts[t.kind] || []).push(seen[sig]);
    });
    Object.keys(opts).forEach(function (k) { opts[k].sort(function (a, b) { return a.w - b.w; }); });
    b2Cache = { key: key, opts: opts };
    return opts;
  }

  // ── 牌七 ──

  // ── 撿紅點 ──
  var fsSel = null, fsTgt = null, fsKey = null;

  // ── 十三支 ──
  var cpLanes = { head: [], mid: [], tail: [] }, cpSel = [], cpKey = null, cpPick = { kind: null, i: 0 }, cpCache = { key: null, opts: null };
  var CP_KINDS = [["sflush", "同花順"], ["quads", "鐵支"], ["house", "葫蘆"], ["flush", "同花"], ["straight", "順子"], ["trips", "三條"], ["twopair", "兩對"], ["pair", "一對"]];
  // 還沒排的牌裡有哪些牌型（每種從大排到小，同樣點數的只留一組）
  function cpOptions(free) {
    var key = free.join(",");
    if (cpCache.key === key) return cpCache.opts;
    var MC = window.MK_CARDS, out = {}, seen = {}, pr = function (c) { var r = Number(c.slice(1)); return r === 1 ? 14 : r; };
    CP_KINDS.forEach(function (k) { out[k[0]] = []; });
    var add = function (k, cards, e, sig) { if (seen[k + sig]) return; seen[k + sig] = 1; out[k].push({ cards: cards, e: e }); };
    if (free.length >= 5) MC.combos(free, 5).forEach(function (f) {
      var e = MC.eval5(f), k = { 8: "sflush", 7: "quads", 6: "house", 5: "flush", 4: "straight" }[e[0]];
      if (!k) return;
      if (k === "quads") { var q = f.filter(function (c) { return pr(c) === e[1]; }); return add(k, q, [7, e[1]], e[1]); }
      add(k, f, e, k === "flush" || k === "sflush" ? f.slice().sort().join() : e.slice(1, 3).join());
    });
    var by = {};
    free.forEach(function (c) { var r = pr(c); (by[r] = by[r] || []).push(c); });
    var rs = Object.keys(by).map(Number).sort(function (a, b) { return b - a; });
    rs.forEach(function (r) { if (by[r].length >= 3) add("trips", by[r].slice(0, 3), [3, r], r); if (by[r].length >= 2) add("pair", by[r].slice(0, 2), [1, r], r); });
    var pairs = rs.filter(function (r) { return by[r].length >= 2; });
    for (var a = 0; a < pairs.length; a++) for (var b = a + 1; b < pairs.length; b++) add("twopair", by[pairs[a]].slice(0, 2).concat(by[pairs[b]].slice(0, 2)), [2, pairs[a], pairs[b]], pairs[a] + "-" + pairs[b]);
    Object.keys(out).forEach(function (k) { out[k].sort(function (x, y) { return MC.pkcmp(y.e, x.e); }); if (out[k].length > 12) out[k] = out[k].slice(0, 12); });
    cpCache = { key: key, opts: out };
    return out;
  }
  var CP_LANE = { head: ["頭道", 3], mid: ["中道", 5], tail: ["尾道", 5] };

  // ── 德州撲克 ──

  // ── 21 點、10 點半 ──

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
    var late = setTimeout(function () { if (localLoad === myKey) { localLoad = ""; if (clipKey === myKey) toast("網路較慢，原曲尚未載入完成，可以再按一次"); } }, 12000);
    clipTimers.push(slow, late);
    function done() { if (localLoad === myKey) localLoad = ""; clearTimeout(slow); clearTimeout(late); }
    loadClip(url).then(function (u) {
      if (clipKey !== myKey) return done();
      if (audio.src !== u) { audio.src = u; try { audio.load(); } catch (e) {} }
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
  function coverImg(src) { return src ? '<img class="cover" src="' + esc(src) + '" alt="" data-x="1">' : ""; }

  // ── 年代排排站 ──

  // ── 誰是臥底 ──

  // ── 一字提示 ──
  var JO_RATING = [[13, "完美！"], [12, "太強了，大家默契滿分"], [11, "很厲害"], [9, "表現不錯"], [7, "還算可以"], [4, "再接再厲"], [0, "下次一定更好"]];
  function joClues(P, editable) {
    if (!P.clues) return "";
    return '<div class="clues">' + P.clues.map(function (c) {
      return "<" + (editable ? 'button data-a="joToggle" data-v="' + esc(c.key) + '"' : "div") + ' class="clue' + (c.off ? " off" : "") + '"><b>' + esc(c.word) + "</b><small>" + N(c.by) + (c.off ? "・" + esc(c.off) : "") + "</small></" + (editable ? "button" : "div") + ">";
    }).join("") + "</div>";
  }

  // ── 哼唱猜歌 ──


  // ── 關鍵字接唱 ──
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




  // 還在等誰把歌載好
  function gateWait() {
    var w = (S && S.gate && S.gate.wait) || [];
    if (!w.length) return "";
    var names = w.map(function (id) { var p = P(id); return id === S.me ? "你" : p ? p.name : ""; }).filter(Boolean);
    return "等待 " + names.slice(0, 3).join("、") + (names.length > 3 ? " 等人" : "") + "的手機載入歌曲…";
  }
  function setText(el, t) { t = String(t); if (el.textContent !== t) el.textContent = t; }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });
  function tick() {
    var now = fb.now();
    if (rec && !rec.sending && S && S.timerEndsAt && now > S.timerEndsAt - 1500) recStop();
    if (kwRec && !kwRec.sending && S && S.timerEndsAt && now > S.timerEndsAt - 1500) kwStop();
    if (kcRec && !kcRec.sending && S && S.timerEndsAt && now > S.timerEndsAt - 1500) kcStop();
    if (document.hidden) return;
    document.querySelectorAll("[data-ends]").forEach(function (el) {
      var ends = +el.getAttribute("data-ends"), total = +el.getAttribute("data-total") || 1;
      var pct = Math.max(0, Math.min(100, ((ends - now) / total) * 100));
      if (el.hasAttribute("data-x")) el.style.transform = "translateX(" + (pct - 100).toFixed(2) + "%)"; else el.style.width = pct + "%";
    });
    document.querySelectorAll("[data-wait]").forEach(function (el) { el.disabled = now < +el.getAttribute("data-wait"); }); // 歌開始播了才能按
    document.querySelectorAll("[data-low]").forEach(function (el) { el.classList.toggle("low", +el.getAttribute("data-low") - now <= 5000); });
    document.querySelectorAll("[data-left]").forEach(function (el) { setText(el, Math.max(0, Math.ceil((+el.getAttribute("data-left") - now) / 1000))); });
    document.querySelectorAll("[data-clock]").forEach(function (el) { var n = Math.max(0, Math.ceil((+el.getAttribute("data-clock") - now) / 1000)); setText(el, "剩 " + Math.floor(n / 60) + " 分 " + (n % 60) + " 秒"); });
    document.querySelectorAll("[data-ends-t]").forEach(function (el) {
      var st = +el.getAttribute("data-start") || 0;
      setText(el, now < st ? gateWait() || "音樂播放後開始倒數" : "剩 " + Math.max(0, Math.ceil((+el.getAttribute("data-ends-t") - now) / 1000)) + " 秒");
    });
  }
  setInterval(tick, 250);

  // ── 操作 ──
  // 搶快的按鈕（data-fast：德國心臟病的鈴和「翻開」）：手指一碰到就算，不等手指放開
  var fastNow = false, fastHit = null;
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest("[data-fast]");
    if (!b || b.disabled || e.button > 0 || e.isPrimary === false) return;
    var a = b.getAttribute("data-a");
    fastNow = true;
    try { b.click(); } finally { fastNow = false; }
    fastHit = { a: a, at: Date.now() };
  });
  document.addEventListener("click", function (e) {
    lastHtml = ""; // 按下去的按鈕可能被直接改成不能按，下一次要重畫
    if (!fastNow) { unlockAudio(); bellUnlock(); } // 手機只在真正的點擊裡才讓聲音解鎖
    var b = e.target.closest("[data-a]");
    if (!b || b.disabled) return;
    var a = b.getAttribute("data-a"), id = b.getAttribute("data-id"), v = b.getAttribute("data-v");
    if (!fastNow && fastHit && fastHit.a === a && Date.now() - fastHit.at < 900) { fastHit = null; return; } // 手指碰到時已經處理過了
    // 外掛的遊戲畫面（各遊戲資料夾的 view.js、src/bidui.js）：data-a 以 "x." 開頭
    if (a.indexOf("x.") === 0) { var xm = S && S.party && window.MK_VIEWS && MK_VIEWS[S.party.kind]; if (xm && xm.click) xm.click(a.slice(2), v, b, e); return; }
    if (a.indexOf("hl.") === 0) { MK_HALL.click(a.slice(3), v, id); return; } // 主介面自己的按鈕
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
    if (a === "arRetry") { b.disabled = true; if (ONLINE) send({ t: "retryLook" }); else if (host && host.retryLook) host.retryLook(); return toast("重新查詢中"); }
    if (a === "arAMQ") {
      var qq = artistQ.trim();
      var tool = songTool();
      if (!qq || !tool || !tool.searchArtistsAM) return;
      amFind = { q: qq, st: "loading", list: [] }; render();
      tool.searchArtistsAM(qq).then(function (list) { if (amFind && amFind.q === qq) { amFind = { q: qq, st: "ok", list: list }; render(); } },
        function () { if (amFind && amFind.q === qq) { amFind = { q: qq, st: "fail", list: [] }; render(); } });
      return;
    }
    if (a === "lobbyTab") { lobbyTab = v; MK_HALL.search(""); var gq = document.getElementById("gq"); if (gq) gq.value = ""; render(); var gl = document.getElementById("hlGames"); if (gl) gl.scrollTop = 0; return; }
    if (a === "pickGame") {
      if (S.hostId === S.me) { send({ t: "settings", mode: v }); return MK_HALL.picked(); }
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
      if (!/^(\d{6}|\d{4})$/.test(room)) return toast("房號是六位數字");
      return joinRoom(room, name);
    }
    if (a === "start") { try { localStorage.setItem("mk_lastMode", S.mode); } catch (x) {} return send({ t: "start" }); }
    if (a === "setMode") return send({ t: "settings", mode: v });
    if (a === "setQ") return send({ t: "settings", questions: Number(v) });
    if (a === "recStart") return recStart();
    if (a === "recStop") return recStop();
    if (a === "micTest") return runMicTest();
    if (a === "sttTest") return runSttTest();
    if (a === "kick") { MK_HALL.close(); send({ t: "kick", target: id }); return render(); }
    if (a === "leave" && S && S.status === "playing") { leaveAsk = "leave"; nxSheet = ""; volOpen = false; render(); return showAsk(); }
    if (a === "abort") { leaveAsk = "abort"; nxSheet = ""; volOpen = false; render(); return showAsk(); }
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
    if (a === "tlPlace" || a === "tlGo") { if (a === "tlPlace" && tlSel !== Number(v)) { tlSel = Number(v); return render(); } if (tlSel == null) return; var o = tlOpt, sl = tlSel; tlOpt = null; tlSel = null; return send({ t: "act", a: "place", slot: sl, opt: o || "" }); }
    if (a === "tlSteal") return send({ t: "act", a: "steal", slot: Number(v) });
    if (a === "tlPass") return send({ t: "act", a: "pass" });
    if (a === "ucDesc") { var ut = (document.getElementById("ucText").value || "").trim(); if (!ut) return toast("請輸入描述"); document.getElementById("ucText").value = ""; return send({ t: "act", a: "describe", text: ut }); }
    if (a === "ucVote") return send({ t: "act", a: "vote", target: id });
    if (a === "ucGuess") { var ug = (document.getElementById("ucGuess").value || "").trim(); if (!ug) return toast("請輸入你猜的詞"); return send({ t: "act", a: "guess", text: ug }); }
    if (a === "joClue") {
      var c0 = (document.getElementById("jo0").value || "").trim(), e1 = document.getElementById("jo1"), c1 = e1 ? (e1.value || "").trim() : "";
      if (!c0 || (e1 && !c1)) return toast("請填寫所有提示");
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
    if (a === "hgFlip") {
      // 先讓自己的牌抬起來，表示按到了；新的牌到了再換上去
      if (S.party) hgGo = { seq: S.party.seq, at: Date.now() };
      send({ t: "act", a: "flip" });
      setTimeout(function () { if (hgGo && Date.now() - hgGo.at >= 2500) { hgGo = null; lastHtml = ""; render(); } }, 2600);
      return render();
    }
    if (a === "nmPick" || a === "nmGo") { if (a === "nmPick" && nmSel !== Number(v)) { nmSel = Number(v); return render(); } if (nmSel == null) return; return send({ t: "act", a: "pick", card: nmSel }); }
    if (a === "nmRow") return send({ t: "act", a: "row", row: Number(v) });
    if (a === "ckCard") { ckSel.card = Number(v); return render(); }
    if (a === "ckClaim") { ckSel.claim = Number(v); return render(); }
    if (a === "ckTo") { ckSel.to = id; return render(); }
    if (a === "ckPeek") return send({ t: "act", a: "peek" });
    if (a === "ckGuess") return send({ t: "act", a: "guess", yes: v === "1" ? 1 : 0 });
    if (a === "ckSend") { var CP = S.party; if (CP.step === "give") return send({ t: "act", a: "give", card: ckSel.card, claim: ckSel.claim, to: ckSel.to }); return send({ t: "act", a: "pass", claim: ckSel.claim, to: ckSel.to }); }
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
      else { if (Object.keys(lbSel).length >= 3) return toast("一次最多打出 3 張"); lbSel[id] = true; }
      return render();
    }
    if (a === "lbPlay") { var ids = Object.keys(lbSel); if (!ids.length) return toast("請先點選要打出的牌"); lbSel = {}; return send({ t: "act", a: "play", cards: ids.join(",") }); }
    if (a === "lbCall") return send({ t: "act", a: "call" });
    if (a === "emPick") return send({ t: "act", a: "pick", i: Number(v) });
    if (a === "emClue") { var ec = document.getElementById("emClue"), et = ec ? (ec.value || "").trim() : ""; if (!et) return toast("請先輸入表情符號"); return send({ t: "act", a: "clue", text: et }); }
    if (a === "emSkip") return send({ t: "act", a: "skip" });
    if (a === "emGuess") { var eg = document.getElementById("emGuess"), egv = (eg.value || "").trim(); if (!egv) return; eg.value = ""; return send({ t: "act", a: "guess", text: egv }); }
    if (a === "emOpt") return send({ t: "act", a: "opt", id: id });
    if (a === "qzAns") { document.querySelectorAll('[data-a="qzAns"]').forEach(function (x) { x.disabled = true; }); b.classList.add("picked"); return send({ t: "act", a: "ans", i: Number(v) }); }
    if (a === "flOpt") return send({ t: "act", a: "opt", i: Number(v) });
    if (a === "flAns") { var fa = document.getElementById("flAns"), fv = (fa.value || "").trim(); if (!fv) return; fa.value = ""; return send({ t: "act", a: "fill", text: fv }); }
    if (a === "bgAgain") return send({ t: "act", a: "again" });
    if (a === "bgNoSound") return send({ t: "act", a: "nosound" });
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
    if (a === "cPlay" || a === "cGo") { if (a === "cPlay" && ctSel !== id) { ctSel = id; return render(); } var cc1 = ctSel; if (!cc1) return; document.querySelectorAll('[data-a="cPlay"],[data-a="cGo"]').forEach(function (x) { x.disabled = true; }); return send({ t: "act", a: "play", card: cc1 }); }
    if (a === "cVote") return send({ t: "act", a: "vote", target: id });
    if (a === "kcStart") return kcStart();
    if (a === "kcStop") return kcStop();
    if (a === "kcGiveup") { if (kcRec && kcRec.ctrl && !kcRec.sending) kcRec.ctrl.stop(); kcRec = null; return send({ t: "act", a: "giveup" }); }
    if (a === "kcVote") return send({ t: "act", a: "vote", ok: v === "1" });
    if (a === "nxMenu") { nxSheet = nxSheet === "menu" ? "" : "menu"; rulesOpen = false; return render(); }
    if (a === "nxLog") { nxSheet = "log"; volOpen = false; return render(); }
    if (a === "nxClose") { nxSheet = ""; rulesOpen = false; volOpen = false; return render(); }
    if (a === "volToggle") { volOpen = !volOpen; return render(); }
    if (a === "turnTip") {
      var tb = turnTargets()[0];
      if (tb) tb.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (a === "rulesToggle") { rulesOpen = !rulesOpen; nxSheet = ""; volOpen = false; render(); if (rulesOpen && !nxOn()) { var rc = document.querySelector(".rules-card"); if (rc) rc.scrollIntoView({ behavior: "smooth", block: "start" }); } return; }
    if (a === "rulesJump") return MK_HALL.click("tab", "rules");
    if (a === "soundTest") return testTone();
    if (a === "soundHelp") { e.preventDefault(); soundHelp = true; return render(); }
    if (a === "clipRetry") { clipBad = null; clipKey = null; gateTold = ""; syncClip(); syncGate(); return render(); }
    if (a === "playBlocked") {
      var bk = blocked; blocked = null;
      if (bk && clipKey === bk.key && nowClip) startClip(bk.c, bk.key);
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
    if (a === "setCaseLv") return send({ t: "settings", caseLevel: v });
    if (a === "setCaseScene") return send({ t: "settings", caseScene: v });
    if (a === "setCaseTalk") return send({ t: "settings", caseTalk: v === "1" });
    if (a === "setCaseBot") return send({ t: "settings", caseBot: v });
    if (a === "setCaseHelper") return send({ t: "settings", caseHelper: v === "1" });
    if (a === "setCaseTrade") return send({ t: "settings", caseTrade: v });
    if (a === "setCasePace") return send({ t: "settings", casePace: v });
    if (a === "setCaseLimit") return send({ t: "settings", caseLimit: Number(v) });
    if (a === "setBgSwaps") return send({ t: "settings", bingoSwaps: Number(v) });
    if (a === "setIslandLv") return send({ t: "settings", islandLevel: Number(v) });
    if (a === "setPdLv") return send({ t: "settings", pandemicLevel: Number(v) });
    if (a === "setRoles") return send({ t: "settings", coopRoles: Number(v) });
    if (a === "bgSwapMode") { bgSwapMode = v === "1"; return render(); }
    if (a === "bgSwap") { bgSwapMode = false; return send({ t: "act", a: "swap", i: Number(v) }); }
    if (a === "reloadApp") { location.reload(); return; }
    if (a === "setMasqSet") return send({ t: "settings", masqSet: v });
    if (a === "setLlSet") return send({ t: "settings", llSet: v });
    if (a === "setFsSplit") return send({ t: "settings", fsSplit: v });
    if (a === "setEvPlay") return send({ t: "settings", evPlay: v });
    if (a === "setEvBot") return send({ t: "settings", evBot: v });
    if (a === "setFsBotLv") return send({ t: "settings", fsBotLv: v });
    if (a === "setFsPace") return send({ t: "settings", fsPace: v });
    if (a === "setPace") { try { localStorage.setItem("mk_botPace", v); } catch (x) {} return send({ t: "settings", botPace: v }); }
    if (a === "setBots") return send({ t: "settings", bots: Number(v) });
    if (a === "setBanker") return send({ t: "settings", banker: v });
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
    if (a === "b2Sel") { var bi2 = b2Sel.indexOf(v); if (bi2 >= 0) b2Sel.splice(bi2, 1); else b2Sel.push(v); b2Pick = { kind: null, i: 0 }; return render(); }
    if (a === "b2Clear") { b2Sel = []; b2Pick = { kind: null, i: 0 }; return render(); }
    if (a === "b2Kind") {
      var bo = b2Options(S.party)[v] || [];
      if (!bo.length) return;
      b2Pick = b2Pick.kind === v ? { kind: v, i: (b2Pick.i + 1) % bo.length } : { kind: v, i: 0 };
      b2Sel = bo[b2Pick.i].cards.slice();
      return render();
    }
    if (a === "hsSort") { var hq = v.split(":"); hsMode[hq[0]] = hq[1]; try { localStorage.setItem("mk_handSort", JSON.stringify(hsMode)); } catch (e) {} return render(); }
    if (a === "b2Play") return send({ t: "act", a: "play", cards: b2Sel.join(",") });
    if (a === "b2Pass") return send({ t: "act", a: "pass" });
    if (a === "svPlay") return send({ t: "act", a: "play", card: v });
    if (a === "svCover") return send({ t: "act", a: "cover", card: v });
    if (a === "fsPlay" || a === "fsGo") {
      if (a === "fsPlay" && fsSel !== v) { fsSel = v; fsTgt = null; return render(); }
      var fm = (S.party.matches || {})[fsSel] || [];
      if (!fsSel || (fm.length > 1 && !fsTgt)) return toast("請先選擇要吃的海底牌");
      return send({ t: "act", a: "play", card: fsSel, target: fsTgt || fm[0] || "" });
    }
    if (a === "fsTake") { if (fsTgt === v || ((S.party.matches || {})[fsSel] || []).length === 1) return send({ t: "act", a: "play", card: fsSel, target: v }); fsTgt = v; return render(); }
    if (a === "fsFlip") return send({ t: "act", a: "flipTake", target: v });
    if (a === "cpSel") { var ci = cpSel.indexOf(v); if (ci >= 0) cpSel.splice(ci, 1); else cpSel.push(v); cpPick = { kind: null, i: 0 }; return render(); }
    if (a === "cpPut") { cpLanes[v] = cpLanes[v].concat(cpSel).slice(0, CP_LANE[v][1]); cpSel = []; cpPick = { kind: null, i: 0 }; return render(); }
    if (a === "cpKind") {
      var used2 = cpLanes.head.concat(cpLanes.mid, cpLanes.tail), co2 = cpOptions(S.party.hand.filter(function (c) { return used2.indexOf(c) < 0; }))[v] || [];
      if (!co2.length) return;
      cpPick = cpPick.kind === v ? { kind: v, i: (cpPick.i + 1) % co2.length } : { kind: v, i: 0 };
      cpSel = co2[cpPick.i].cards.slice();
      return render();
    }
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
    if (a === "setGuessLv") return send({ t: "settings", guessLevel: v });
    if (a === "drPick") return send({ t: "act", a: "pick", i: Number(v) });
    if (a === "drSkip") return send({ t: "act", a: "skipdraw" });
    if (a === "drGuess") { var dg = document.getElementById("drGuess"); var dv = (dg.value || "").trim(); if (!dv) return; dg.value = ""; return send({ t: "act", a: "guess", text: dv }); }
    if (a === "tpDone") return send({ t: "act", a: "done" });
    if (a === "tpText") { var tt = (document.getElementById("tpText").value || "").trim(); if (!tt) return toast("請寫下你看到的內容"); return send({ t: "act", a: "text", text: tt }); }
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
    if (e.target && e.target.id === "gq") { MK_HALL.search(e.target.value); render(); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && (nxSheet || rulesOpen || volOpen || leaveAsk) && document.documentElement.classList.contains("nx-on")) { nxSheet = ""; rulesOpen = volOpen = false; leaveAsk = ""; return render(); }
    if (e.key === "Escape" && document.documentElement.classList.contains("hall-on")) { if (MK_HALL.close()) return render(); if (volOpen) { volOpen = false; return render(); } }
    if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
    if (e.target.id === "songTitle") { var b = document.querySelector('[data-a="sname"]'); if (b) b.click(); }
    if (e.target.id === "room") { var j = document.querySelector('[data-a="join"]'); if (j) j.click(); }
    var enterMap = { ucText: "ucDesc", ucGuess: "ucGuess", jo0: "joClue", jo1: "joClue", joGuess: "joGuess", drGuess: "drGuess", tpText: "tpText", emClue: "emClue", emGuess: "emGuess", flAns: "flAns", phGuess: "phGuess", phAns: "phAnswer" };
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
    if (pd && pd.kind === "music" && pd.step === "respond" && pd.target === S.me) return c.type === "dodge" ? send({ t: "act", a: "dodge" }) : toast("目前可以打出閃，或按「接受挑戰並選歌」");
    if (pd && pd.kind === "dying" && pd.askId === S.me) return c.type === "peach" ? send({ t: "act", a: "peach" }) : toast("目前只能打出桃，或按「不救援」");
    if (!myTurn) return toast("尚未輪到你出牌");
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
  // 伺服器版的測試站：把函式送到伺服器上執行（正式站沒有這個入口，server/test.js）
  function testCall(what, src) {
    var x = new XMLHttpRequest();
    x.open("POST", "_test/" + what + "?room=" + (session ? session.room : ""), false); x.send(src || "");
    if (x.status !== 200) throw new Error(x.responseText);
    var r = JSON.parse(x.responseText || "null");
    return r;
  }
  window.MK_TEST_END = function () {
    if (ONLINE && /localhost/.test(CFG.firebaseUrl || "")) return testCall("end");
    if (!host || !/localhost/.test(CFG.firebaseUrl || "")) return false;
    var r = host.room;
    if (r.mode === "telephone" && r.ms && r.ms.step !== "show") Room.modes.telephone.toShow(r); // 沒畫完就結束會沒有本子可以看
    r.clearTimer(); r.status = "ended"; r.winnerId = r.players[0].id; r.addLog("測試：直接結束");
    host.flush();
    return true;
  };
  // 給外掛的遊戲畫面用的小工具（各遊戲資料夾的 view.js、src/bidui.js）
  window.MK_UI = {
    N: N, esc: esc, GI: GI, timerBar: timerBar, vol: function () { return volControl() + (soundHelp ? soundHelpBox() : ""); }, toast: function (t) { toast(t); }, render: function () { render(); },
    S: function () { return S; }, post: function (o) { send(o); }, inRoom: function () { return !!(session && S); }, send: function (a, d) { var o = { t: "act", a: a }; for (var k in d || {}) o[k] = d[k]; send(o); },
    // 整頁版面共用的零件：遊戲廳標誌、音量面板、目前打開了哪些面板
    NX: { px: px, acts: acts, face: face, img: NXI }, // 共用外框的零件（bidui.js 用）
    packOk: packOk, paceSeg: paceSeg, now: function () { return fb.now(); }, volPct: function () { return Math.round(vol * 100); }, logoMini: logoMini, volControl: volControl, soundHelpBox: soundHelpBox,
    state: function () { return { vol: vol, volOpen: volOpen, soundHelp: soundHelp, rulesOpen: rulesOpen, leaveAsk: leaveAsk }; },
  };
  // 只在本機測試環境：直接改主機上的房間狀態（e2e 用來快轉計時）
  window.MK_TEST_ROOM = function (fn) {
    if (ONLINE && /localhost/.test(CFG.firebaseUrl || "")) { var ta = window.MK_TEST_ARG, tr = testCall("room", ta ? "(r, M) => ((" + ta.p + ") => (" + fn.toString() + "))(" + JSON.stringify(ta.v) + ")(r, M)" : fn.toString()); return tr === null ? true : tr; }
    if (!host || !/localhost/.test(CFG.firebaseUrl || "")) return null;
    var res = fn(host.room, Room.modes);
    host.flush();
    return res === undefined ? true : res;
  };
  window.MK_DEBUG = function () { if (ONLINE) return Object.assign((S && S.hostId === S.me && testCall("debug")) || { host: null }, { hostStarting: false, meta: null, pid: session && session.pid }); return { host: host ? { stopped: host.stopped, timers: host.timers.length, kind: host.room && host.room.timerKind, songArtists: host.room && host.room.songs ? host.room.songs.map(function (x) { return x.artist; }) : null, songList: host.room && host.room.songs ? host.room.songs.map(function (x) { return x.artist + "|" + x.title + "|" + (x.year || 0); }) : null } : null, hostStarting: hostStarting, meta: meta, pid: session && session.pid }; };
  MK_HALL.setup({ esc: esc, GI: GI, MODES: MODES, GROUPS: GROUPS, tags: gameTags, S: function () { return S; }, send: send, toast: function (t) { toast(t); }, render: function () { render(); } });
  render();
  if (session) joinRoom(session.room, session.name, true);
})();
