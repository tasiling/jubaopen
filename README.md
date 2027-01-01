# 音樂殺 × 接歌（免費版）

純靜態網頁，放在 GitHub Pages；連線與曲庫用 Firebase Realtime Database 免費方案。沒有自己的伺服器，不會產生費用（超過免費額度時 Firebase 只會暫停服務，不會扣款）。

## 檔案

- `src/engine.js`：遊戲規則（音樂殺、接歌、判定），在房主的瀏覽器裡執行
- `src/host.js`：房主端，處理大家的動作、把畫面寫回資料庫；房主斷線時由其他人接手
- `src/net.js`：Firebase REST 與即時串流
- `src/sw.js`：把畫面存在裝置上（只有伺服器版啟用，說明在下面「伺服器版」的「網路不好的地方也能玩」）
- `src/audio.js`：錄音、音高偵測、語音辨識
- `src/app.js`、`src/index.html`：遊戲畫面
- `src/hall/`：主介面（首頁、選頭像、房間、遊戲櫃、遊戲設定、規則）。`view.js` 畫面和操作，資料由 `app.js` 的 `homeView`、`lobbyView` 準備好傳進來；`hall.css` 全部限制在 `html.hall-on` 和 `.hall` 裡；`img/` 由 `tools/hall_art.py` 從美術包切出來；`fonts/` 是遊戲名稱用的字體，新增遊戲或改名後要重跑 `python3 tools/hall_fonts.py`；`covers/<遊戲代號>.webp` 放遊戲封面，還沒有封面的遊戲先用圖示
- 遊戲櫃的分類：`src/app.js` 的 `SHELVES`（八類，順序就是畫面順序）。新增遊戲時把代號加進其中一類；沒加的話會依 `MODES` 的 `group` 放到最接近的一類。`group` 只管遊戲中的外觀和設定，不影響遊戲櫃。合作遊戲在 `MODES` 加 `coop: true`，篩選就找得到。測試：`test/e2e_shelf.py`。
- 分類按鈕的圖示：`src/hall/img/cats.webp`（橫排九格），由 `tools/shelf_icons.py <八格透明底圖>` 產生，順序寫在 `src/hall/view.js` 的 `CAT_ICONS`。新增分類時兩邊都要加；沒加圖示的分類會先顯示「全部」的元寶。
- 手機的聲音解鎖：音效（`src/flow.js` 的 `wake`）和報牌聲（`src/mjx.js` 的 `prime`）都要在手指「放開」的當下解鎖，只聽 `pointerdown` 在 iPhone 上永遠解不開。念新的一句之前如果先取消舊的，要隔一下再念。測試：`test/e2e_voice.py` 用假的語音照 iPhone 的規則跑。
- 分享網址的縮圖和網站圖示：`src/og.jpg`、`src/icon-64.png`、`src/icon-180.png`、`src/icon-512.png`、`src/favicon.ico`（打包時另外放一份 `apple-touch-icon.png`，給固定抓預設檔名的瀏覽器），由 `tools/share_art.py` 用主介面的街景、招牌和標誌組成；標題和說明在 `src/index.html` 開頭的 `og:` 標籤。圖一換，網址後面的版本碼會自動跟著變，聊天室才會重新抓。
- `src/icons.js`：小圖示（規則標題、標籤、按鈕、血量、骰子）。線條圖示顏色跟著文字，標題和標籤是奶油金漸層；大部分取自 Phosphor Icons（MIT License, Copyright (c) 2023 Phosphor Icons），其餘自己畫。文字裡的 emoji 由 `app.js` 的 `EMO_MAP` 換成這些圖示。
- `src/bar/`：吹牛骰、騙子酒吧的畫面，用撲克牌（`src/pk/`）同一張牌桌和共用零件（`MK_PK.ui`、`MK_PK.fx`）。`view.js` 畫面和時間軸（開骰一家一家掀、翻牌、轉彈巢，依伺服器計時算演到第幾步）、`fx.js` 動畫和音效、`bar.css`、`img/`（`tools/bar_art.py` 產生）。遊戲中的外框照哪一類，看 `app.js` 的 `MODES[…].look`
- 桌上的特效大字（胡、自摸、贏、騙子…）和圓形按鈕：`python3 tools/neon_words.py <@fontsource/kaisei-decol 解開的資料夾> [預覽圖.png]`，一次做出麻將、撲克牌、吹牛骰和騙子酒吧的全部字圖；要加字就加在檔案開頭的 MJ、PK、BAR，顏色用 TONE 的名稱。
- `src/hall/avatars.js`：97 個玩家頭像（十二款遊戲）和分配規則（`MK_AV`）。頭像存在房主的房間狀態 `player.av`，同一間房不重複；每款遊戲都從這裡拿頭像：`MK_AV.img(玩家)`、`MK_AV.src(玩家)`，有自己頭像的遊戲用 `MK_AV.cast(...)`（選到這款遊戲的頭像就用原圖，電腦玩家避開已經有人用的）。圖片由 `tools/hall_av.py` 裁切；13道線索（`cl-0`～`cl-7`）和眾說紛雲（`my-0`～`my-7`）這兩組由 `tools/hall_faces.py` 產生，直接從人物圖裁成 240×240，換圖改檔案最上面的裁切表再重跑。測試：`python3 test/e2e_hall.py`
- `src/hall/photo.js`：玩家自己上傳的頭像（`MK_PHOTO`），只有伺服器版會開啟（`app.js` 看連線有沒有 `sendPic`）。選照片 → 拖曳、縮放、旋轉 → 重新存成 240×240 的 WebP（Safari 存 JPEG，24 KB 以內），原本的拍攝資料不會留下。照片存在玩家的裝置（`localStorage` 的 `mk_pics`，最多 12 張），代號是 `up-` 加圖片內容的雜湊。調整照片的畫面放在 `#app` 外面，房間重畫時不會被洗掉
- `src/brew/`：魔女的佳釀的全部畫面（復古版畫風格）。`view.js` 從開場到榮譽榜的每個階段；`kit.js` 共用元件；`brew.css` 色彩與樣式，全部限制在 `.bwx` 裡；`assets.js` 圖片登記表，換插畫只改這裡；`img/`、`fonts/`。`app.js` 的 `fullView()`、`ownIntro()` 會把畫面整個交給它。`python3 tools/brew_kit.py` 產生元件展示頁；改了畫面文字後要跑 `tools/brew_fonts.py` 重新打包字體；插畫的生圖指令和換圖方法在 `dev/brew-art-prompts.md`。玩家頭像用玩家自己選的（`MK_AV.cast`，代號對應 `{ br: 0 }`）：八位玩家人物也是主介面的頭像 `br-0`～`br-7`，選了的人用 `img/f0`～`f7`，選了別款遊戲頭像的人照樣顯示，沒有頭像資料的人從八位裡分配沒有人用的（照這一局的代號打散，同一局不重複）；榮譽榜的獲勝者是八位之一時，`img/p0`～`p7` 半身像放進大張牌框、名牌寫名字，人多、畫面矮時牌會縮小，一頁看得完。八位只代表玩家，不是角色牌，不在 `assets.js` 的 `ROLES` 裡（在 `players`）。換圖：`python3 tools/brew_faces.py 第一張 第二張 [--sheet 總覽.jpg]`（裁切表在檔案最上面，圖片網址的版本 `PV` 會自動更新），再跑 `python3 tools/hall_av.py`。測試：`python3 test/e2e_masqbrew.py`
- `src/clues/`：13道線索的全部畫面（1930 年代裝飾藝術偵探風格）。`data.js` 線索牌對照表（牌號順序＝引擎，不能調換）；`kit.js` 牌框、牌背、記號；`view.js` 從開場到破案的每個階段，電腦三欄、平板兩欄、手機三分頁；`clues.css` 色彩與樣式，全部限制在 `.clx` 裡；`art/` 30 張插畫（換圖只要同檔名覆蓋）；`fonts/`。改了畫面文字後要跑 `python3 tools/clues_fonts.py`。地點和兇器的圖由 `tools/clues_art/` 的程式產生，人物圖直接改 SVG。測試：`bun test/clues.test.js`、`python3 test/e2e_clues.py`
- `src/quacks/`：古堡庸醫的全部畫面（深靛藍羊皮紙、琥珀藥水、彩繪花窗，照 2026-12-18 定案美術包）。`data.js` 鍋面資料：所有裝置共用花瓣迴旋格位，第 0 格是鍋心的水滴、1～53 格沿連線排，格框（四瓣、八瓣、十瓣、尖角＝紅寶石格、星形＝最後一格、方框＝結算格）是向量，只放進頁面一次；格數、金幣、紅寶石格都以遊戲引擎為準；`view.js` 從開場到最終排名的每個階段，電腦鍋在左、操作在右，手機直放鍋在上、操作在下；爆鍋時鍋子上面蓋一整團爆炸火焰、旁邊換成燒焦的兔子、櫻桃引信換成噴火的龍、爆鍋的人頭像冒煙；最終排名第一名放在王冠藥瓶徽章裡；`quacks.css` 色彩與樣式，全部限制在 `.qkx` 裡；`img/`（換圖只要同檔名覆蓋；玩家肖像在 `img/portraits/`，六位動物醫生：野兔、狐狸、貓頭鷹、獾、黑貓、刺蝟，每局依房號打散後照座位分配）、`fonts/`。圖都從定案美術包切出來：`python3 tools/quacks_art/run.py 美術包資料夾` 會重切圖片和 `data.js`。改了畫面文字後要跑 `python3 tools/quacks_fonts.py`。哪張圖從美術包哪裡來、要補圖怎麼生，寫在 `dev/quacks-art-prompts.md`。測試：`python3 test/e2e_quacks.py`
- `src/splendor/`：璀璨寶石的全部畫面（暗色絨布配金框的珠寶商風格）。規則和電腦玩家在 `src/splendor.js`，畫面只讀資料、送出 `take`、`reserve`、`buy`、`discard`。`view.js` 從開場到最後排名的每個階段，電腦三欄、手機一欄，拿寶石在頁面裡直接選，其他操作是浮層；`splendor.css` 色彩與樣式，全部限制在 `.spx` 裡，class 一律用 `sx-` 開頭，避免和網站共用樣式同名；`img/`（換圖只要同檔名覆蓋：`noble-0`～`noble-9` 貴族照 `SP_NOBLES` 的順序、`player-0`～`player-7` 和 `merchant-0`～`merchant-3` 是十二張玩家頭像，依房號和玩家分配、同一間房固定同一張、`scene-級別-張數` 卡片場景、`gem-顏色` 寶石）、`fonts/`。圖片加字體不要超過 1.5 MB。改了畫面文字後要跑 `python3 tools/splendor_fonts.py`。測試：`bun test/splendor.test.js`、`python3 test/e2e_splendor.py`
- `src/letter/`：情書的全部畫面（酒紅底、細金線、玫瑰與蠟封）。`view.js` 從開場到最後排名的每個階段：`intro`、`playView`（輪到我、別人的回合、出局觀看）、`roundView`、`rankView`，以及只有自己看得到的信 `letterHtml`；`letter.css` 色彩與樣式，全部限制在 `.ltx` 裡，電腦和手機的分界（寬 1000、高 560）要和 `view.js` 的 `phone()` 一致；`frames.css` 外框、按鈕底、花飾（向量圖，由 `tools/letter_frames.py` 產生，不要手動改）；`img/`（換圖只要同檔名覆蓋，`-s` 是小頭像）、`fonts/`。改了畫面文字後要跑 `python3 tools/letter_fonts.py`。原始插圖去背用 `tools/letter_cut.py`（豪華版的人物、小丑蠟封、粉紅信封、玫瑰用 `--premium`），裁切壓縮用 `tools/letter_art.py`。開場背景是玫瑰花園 `img/garden.webp`（原色，只在文字後面加柔和底色）；這輪結束和電腦版右下角的信封是粉紅信封的前後兩層（`envpink-back`、`envpink-front`），信紙夾在中間。玩家頭像和璀璨寶石共用（`src/splendor/view.js` 的 `MK_FACES`），沒有圖時才顯示名字的第一個字。偷看和比大小的秘密（引擎給的 `peek`）在下一個人出牌後就會從資料裡消失，所以畫面自己留著（`secrets`），換新的一輪才清。房主在等待室可以選普通版（16 張，2～4 人）或豪華版（32 張，2～8 人，`room.settings.llSet`）；豪華版多了小丑、刺客、女衛兵、樞機主教、男爵夫人、追隨者、伯爵、警官、太后、主教，衛兵改猜數字，主教猜中後被猜中的人可以選擇重抽（`redraw`），同時湊滿信物的人加賽一輪。牌的代號 1～8 是普通版，豪華版新增 10～20，牌上的數字一律是「代號 % 10」。角色圖是 `img/<名字>.webp` 和小頭像 `<名字>-s.webp`（名字見 `view.js` 的 `ART`），列在 `HAVE` 裡的才會顯示，沒有圖的角色只放透明圖佔位；豪華版新角色的圖只在豪華版的局才下載。規則測試：`bun test/letter.test.js`；畫面測試：`python3 test/e2e_letter.py 截圖資料夾`（分組和開場的測法寫在檔案開頭）
- `src/masq/`：化妝舞會的整頁畫面（深茄紫的燭光舞廳、紫色絲綢按鈕，和情書、璀璨寶石同一套宮廷風格）。規則在 `src/party.js` 的 `Room.modes.masq`，畫面只讀資料、送出 `swap`、`look`、`announce`、`claim`、`ans`。`view.js` 從開場介紹（`intro()`）、開場記面具、輪到某人、有人宣告、翻開面具、使用能力（主教、女巫、間諜、弄臣、審判官和被問的人）、結算到最後排名和再玩一次都自己畫（`full()` 接手整局，`app.js` 的舊 `masqView` 已經用不到）；有人在台上（宣告、翻開、用能力）時那位放在上方，其他人分左右兩排。手機三欄（左右是玩家、中間是法院），7、8 人局其他人的框改成精簡的一列；電腦沿著舞池的橢圓坐，右邊是「這場的面具與能力」。動畫（翻牌、交換時兩張面具移到桌下再回來、金幣飛過去）在 `after()`，只用移動、縮放、旋轉、淡入淡出，系統設定減少動態效果時不做。`masq.css` 樣式全部限制在 `.mqx` 裡（body 上是 `.mqx-on`），class 用 `mx-` 開頭，不要用舊畫面的 `.mq-`。字體直接用情書的 `letter/fonts`（`tools/letter_fonts.py` 會一起打包這款的字，改了畫面文字要重跑）。`img/` 由 `python3 tools/masq_art.py --icons … --cards … --frames … --bg-desk … --bg-phone … --masks1 … --masks2 … --masks3 … --guests1 … --guests2 …` 從美術包切圖、去背、壓縮（按鈕、外框、標籤是九宮格；八位舞會賓客 `g-0`～`g-7` 依房號和玩家分配、同一局不重複；十二位面具人物的檔名是內容雜湊，對照表在它產生的 `art.js`，開局時十二張一起載）。圖片不要超過 1.5 MB。測試：`python3 test/e2e_masq.py 截圖資料夾 [shot|size|phase|act|game|secret]`（`game` 是 3、5、8 人一整局）、`python3 test/e2e_masqbrew.py`
- `src/modernart/`：現代藝術的整頁畫面（夜晚的畫室、木畫框、深藍按鈕）。規則和下發給每個人的資料在 `src/modernart.js`，畫面只讀資料、送出 `play`、`add`、`noadd`、`bid`、`pass`、`buy`、`price`。`view.js` 從開場（`intro()`）、開局說明卡、輪到我、五種拍賣方式、雙拍加畫、成交、回合結算到最後排名（`full()` 接手整局）；最後一回合的結算和遊戲結束是同一次更新，`settlement` 先停在第 4 回合結算，共用的終局提示播完再換到排名。手機的操作列黏在畫面最下面，價錢和倒數排在說明前面；電腦一頁放完。`modernart.css` 樣式全部限制在 `.mdx`（body 上是 `.mdx-on`），class 用 `mdx-` 開頭。`img/` 由 `python3 tools/ma_art.py` 從美術包切出來：`w畫家-編號.webp` 小圖、`-l` 大圖，用整張圖的哪一格寫在 `ma_art.py` 最上面的 `CELLS`，某格畫壞了就換成備用格、只重切那一張；`c-` 圓形頭像、`b-` 半身像（`a0`～`a4` 畫家、`host` 拍賣官、`p0`～`p7` 玩家，裁切表是 `FACES`）。畫室的場景也由它做：`bg-desk` 電腦版背景、`bg-intro` 電腦版開場、`bg-window` 窗外的月夜和 `bg-wall` 牆（手機用）、`lamp` 檯燈、`still` 畫筆罐、`easel-top`／`easel-base`／`easel-wide` 畫架（wide 是兩幅一起拍賣用的長托盤）、`table` 木檯面；按鈕、面板、標題牌、名牌、畫框、行情板木框、細邊框切自邊框素材十張（`--borders 資料夾`，裁切表是 `BORDERS`，角落大小寫在 `modernart.css` 最上面的註解），紅色倒數牌、輸入格、金色名牌是同一張圖換色；檯燈和畫筆罐是從背景原圖照外形剪下來、重新打光的，畫面上疊在面板前面（`.mdx-dc`，只是裝飾）。70 幅畫不在開場預先載入的清單裡，出現在畫面上才載，載不到就顯示畫家的代表色和名字。玩家的臉用這一局的代號打散、照座位順序分配，每支手機算出來都一樣。改了畫面文字後要跑 `python3 tools/ma_fonts.py`。測試：`node test/modernart.test.js`（含每一步的保密檢查）、`python3 test/e2e_modernart.py 截圖資料夾 [size|sheet|act|secret|lazy]`、整局在 `python3 test/e2e_newgames.py`
- `src/cheaty/`：詐賭巫師的畫面（1930 年代橡皮管卡通、夜晚賭場擂台）。共用流程：開場載圖登記在 `src/flow.js` 的 `SETS.cheaty`（清單由 build.py 的 `MK_ASSETS.cheaty` 產生）；最後幾輪上方的 `#egBar` 出現時（body 的 `eg-active`），整頁高度和比例尺扣掉 38px；`settlement` 讓最後一輪在結束過場前先照結算畫面翻牌。規則在 `src/tabletop.js` 的 `Room.modes.cheaty`，畫面只讀資料、送出 `bet`、`cast`（`card`、`f`，驅散另外帶 `target`）、`detect`、`pass`。從開場到最後排名都是自己的整頁畫面：開場（`intro()`）、每輪開始的裁判介紹（浮層，6.5 秒後自己關掉）、押注（點鬥士選 1～3 隻，鬥士上直接寫押中能拿多少，送出後不能改）、施法、結算（一隻一隻翻牌，`view.js` 的 `T0`、`TF`、`TW` 是翻牌的節奏，全部翻完才公布獲勝和每個人押了什麼、拿多少）、最後一輪結算和最後排名（房主可以再玩一次或回房間）。`app.js` 的 `cheatyView` 已經不會用到，留著當備用。`view.js` 電腦一頁三段（裁判和其他玩家、五隻鬥士、手牌和按鈕），手機同樣不用捲動，而且要留空隙：區塊之間留 10、同一區裡留 6～8（`cheaty.css` 的 `--g1`～`--g3`），空間不夠時先收掉次要資訊（其他玩家只留名字和金幣、5 人以上只留名字；鬥士的獎金和能力改成圖上的小標；手牌的魔力寫在圖示角落的寶石上；說明列寫成一行，細節點鬥士再看），不縮小文字；鬥士的力量和魔力只用自己看得到的牌算，看不到的牌疊成一張牌背加張數；`cheaty.css` 色彩與樣式，全部限制在 `.cmx` 裡（body 上是 `.cmx-on`），不要用 `.cm-` 開頭的名字（舊畫面用過），也不要用網站共用樣式已經有的名字（例如 `.hc`、`.av`、`.up`）；電腦和手機的分界（寬 1000、高 560）要和 `view.js` 的 `phone()` 一致。`img/` 插圖由 `python3 tools/cheaty_art.py 美術包資料夾` 裁切去背壓縮（換單張圖只要同檔名覆蓋：鬥士 `f-0`～`f-9` 照 `CM_FIGHTERS`、裁判 `j-0`～`j-7` 照 `CM_JUDGES`、法術 `s-代號` 照 `CM_SPELLS`、`o-back` 牌背、`o-coin`、`o-coins`、`o-chip`、`arena` 擂台、玩家頭像 `p-0`～`p-7`（照房間裡的玩家順序輪流用，同一局每個人不同；手機上方玩家列不放頭像，留空間）、`t-trophy` 最後排名的獎盃），`fonts/` 改了畫面文字後要跑 `python3 tools/cheaty_fonts.py`。圖片加字體不要超過 1.5 MB。測試：`python3 test/e2e_cheaty.py 截圖資料夾 [shot|shot2|size|secret|game|intro]`（`game` 是 3、4、6 人各打一整局，含偵測、驅散、魔力湧泉、被禁止的法術、時間到隨機押注、最後排名和再玩一次；`intro` 要另外用 `--intro` 建置、開在 8802）（尺寸可以用環境變數 `SIZES=360x640,1280x720`、人數 `COUNTS=3,6` 縮小範圍；文字對比沒過時會在截圖資料夾留一張 `contrast-N.png`，加 `CXDBG=1` 會在訊息裡附上是哪個元素）
- `src/azulx/`：花磚物語的整頁畫面（石造工坊裡的彩繪玻璃；預設深色，選單的「畫面色調」可切淺色，記在各自的裝置上）。規則和電腦玩家在 `src/azul.js`，畫面只讀資料、送出 `take`。`view.js` 從開場到最後排名的每個階段：開場、輪到我和別人的回合（磁磚從工坊飛到拿的人的板子）、這一輪結束（遊戲資料貼完磚就直接開下一輪，所以畫面記下前一次的資料，比對後算出每塊得分和地板扣分）、遊戲結束（排名、最後加分明細）；每位玩家配一種徽記（em-0～em-7），同一局不重複。`azulx.css` 全部限制在 `.azx` 裡，class 用 `ax-` 開頭。圖片由 `tools/azulx_art.py 美術包資料夾` 切圖去背壓縮，字體由 `tools/azulx_fonts.py` 產生，改了畫面文字要重跑。測試：`python3 test/e2e_azul.py`（2、3、4 個位子各玩一整局）
- `src/mystery/`：眾說紛雲（推理案件，原名霧港宅邸；「霧港宅邸」現在是其中一個場景的名稱）。`engine.js` 是推理案件引擎打包後的檔案，不要手動改；`mode.js` 房間流程，有兩種玩法：`mystery` 各自調查（評級）、`mytrade` 交換線索（輪流詢問、互換、搶先破案，可加電腦），兩種都能選場景（霧港宅邸、夜行列車、郵輪謎案、靜僻孤島；四個場景都用黑銅主題；地圖照相鄰關係畫：宅邸、列車排成一列，郵輪上排三處、下排兩處接成一圈，孤島山莊在中間、四處各有通道；等待室選場景用附圖的卡片。插圖用 `tools/mystery_art.py` 從美術包切圖、去背、壓縮，缺的檔案會跳過）、證詞、共犯、難度（場景對到世界包寫在 `PACKS`；另有不公開的五人測試場景 `five`，只能用 `MK_TEST_ROOM` 設 `caseScene`，等待室不列出），各自調查可以限時，交換線索可以選簡單或進階、節奏；`view.js`、`mystery.css` 畫面，樣式限制在 `.mys`、`.myx` 裡；人數、房間、物件都照世界包畫，插圖檔名是代號（`who-代號`、`room-代號`、`obj-代號`），打包清單裡沒有的圖就留空位，頭像標記改放名字第一個字；最上面「現在要做什麼」的內容在 `soloGuide`、`tradeGuide`，交換線索開局先有 30 秒整理線索階段（`mode.js` 的 `PREP`、`ms.prep`），瀏覽器測試用 `hall.skip_prep()` 跳過；筆記的格子是分開的方塊、欄名列名附插圖（`noteTables`、`noteHead`），不要改回連在一起的表格；第一次玩的教學在 `tourSteps`；進行中是整頁畫面（各自調查 `soloPage`、交換線索 `tradePage`），結算是兩種玩法共用的 `resultPage`，銅框轉角只轉一階（`--frame-outer`）；改了畫面上的字要重跑 `python3 tools/mystery_fonts.py`；樣式沿用 `src/table/table.css` 的 `.tb-now`（那份樣式在風聲的遊戲包裡，`build.py` 另外包一份進這款，限制在 `.mys` 裡）。測試：`bun test/mystery.test.js`、`bun test/mytrade.test.js`、`python3 test/e2e_mystery.py`、`python3 test/e2e_mytrade.py`、`python3 test/e2e_myoptions.py`、`python3 test/e2e_myguide.py`
- `pme/`：推理案件引擎的 TypeScript 原始碼、測試、命令列工具和說明。改完執行 `cd pme && npm install && npm run check && npm run site`，會重新產生 `src/mystery/engine.js`
- `src/evolution.js`：演化論的規則、20 種特性、電腦玩家和下發給每個人的資料；設計理由與平衡數據在 `dev/evolution-balance.md`，改數字後用 `bun tools/evolution_sim.js 人數 局數` 重新量。測試：`bun test/evolution.test.js`（含每一步的保密檢查）
- `src/evolution/`：演化論的整頁畫面（像素風的雨林水源區、木框面板、金色按鈕）。畫面只讀資料、送出 `food`、`trait`、`bs`、`pop`、`newsp`、`done`、`undone`、`reset`、`eat`、`stop`、`auto`。`view.js` 從開場（`intro()`）、選食物（先選一張再按「放入水源區」，別人選好之前可以換）、出牌（四種用法、替換特性、新物種放左邊或右邊）、進食（獵捕、用智力棄牌、自動餵食）、回合結算到最後排名（`full()` 接手整局）；最後一回合的結算和遊戲結束是同一次更新，`settlement` 先停在回合結算，共用的終局提示播完再換到排名。物種上的「搶食 +2」「分食 +1」「長頸 +1」「儲糧 +1」「被獵捕」是比對前後兩份資料算出來的（`effects`），五秒後消失。手機：標題、階段、提示固定在上面，中間捲動，按鈕列固定在下面；物種 1 個一欄、2 或 4 個兩欄、3 個或 5 個以上三欄窄卡（`cols`），窄卡的特性點一下看整個物種的說明；電腦三欄（水源區或選到的牌、物種和手牌、其他玩家和按鈕），4 個物種以上用窄卡排在同一列。`evolution.css` 樣式全部限制在 `.evx`（body 上是 `.evx-on`），class 用 `evx-` 開頭；電腦和手機的分界（寬 1240、高 600）在 `view.js` 的 `phone()`。`img/` 由 `python3 tools/evolution_art.py` 從美術圖切出來，裁切表寫在檔案最上面，給哪幾張就重做哪幾張（`t-特性` 手牌和卡片用、`l-特性` 說明用、`i-` 圖示、`c-` 卡片外框、`back` 牌背、`sp` 物種卡木框、`b-` 按鈕、`f0`～`f7` 圓形頭像、`h0`～`h7` 半身像、`pond` 水源區）。玩家的臉用這一局的代號打散、照座位順序分配，每支手機算出來都一樣。改了畫面文字後要跑 `python3 tools/evolution_fonts.py`。測試：`python3 test/e2e_evolution.py 截圖資料夾`（操作流程）、`python3 test/e2e_evolution_ui.py 截圖資料夾`（每個狀態的版面、截圖、手機頁面長度；`SIZES`、`SEATS`、`SP`、`STATES` 可以縮小範圍）
- `src/island.js`：禁制之島的規則和下發給每個人的資料。除了局面本身，另外下發剛剛抽到的寶物卡（`drew`）和這次翻開的淹水卡順序（`wave`），都是翻開後大家看得到的；兩個牌堆只給張數（`deckN`、`floodN`），順序不下發。測試：`bun test/island.test.js`（含把牌堆順序打亂、下發資料要一字不變的保密檢查）
- `src/island/`：禁制之島的整頁畫面（青銅王庭：深綠大理石、回紋金框、米色石板）。畫面只讀資料、送出 `move`、`shore`、`give`、`capture`、`nav`、`end`、`discard`、`swim`、`heli`、`sand`。`view.js` 從開場（`intro()`）、行動、抽卡、淹水、棄牌、游泳到成功逃離或探險失敗（`full()` 接手整局）。抽寶物卡、水位上升、淹水是比對前後兩份資料後在自己的裝置上一張一張播放（`begin`、`play`），可以按「跳過」；播放中不跳「輪到你了」（`flow.js` 的 `TURN.island` 看 `playing()`）；重新整理或斷線重連不會重播，直接回到目前的局面；最後一步的淹水播完才換到結果。選到一半的直升機和沙包不會因為隊友行動而清掉。點不亮的地塊看詳情，那塊地可以移動或補強時，面板裡也有按鈕。玩家頭像用玩家自己選的（`MK_AV.cast`，美術包的八位人物也加進主介面的頭像清單 `is-0`～`is-7`）；沒有頭像資料的人，才從八位裡用遊戲代號和玩家順序分配（`faces`）。手機：標題和提示固定在上面，中間捲動，按鈕列固定在下面；畫面高度 740px 以下（瀏覽器上下列還在）行動排成一列、不寫能力說明。`island.css` 樣式全部限制在 `.isx`（body 上是 `.isx-on`），電腦和手機的分界（寬 1100、高 600）在 `view.js` 的 `phone()`。`img/` 由 `python3 tools/island_art.py` 從美術圖切出來，裁切表寫在檔案最上面，給哪幾張就重做哪幾張；字體是霞鶩文楷，改了畫面文字要重跑 `python3 tools/island_fonts.py 字體檔`。版面檢查和截圖：`python3 test/e2e_island_ui.py 截圖資料夾`
- `src/heist.js`：柯爾特快車的規則（2～6 個位子，可以加電腦玩家）。流程：選盜匪（`pick`）→ 每回合謀劃（`plan`：輪流打出一張行動牌或改抽三張，隧道蓋著出、加速連出兩張、折返反著輪）→ 行動（`steal`：每 2.8 秒照順序執行一張；要選對象、方向、贓物而且不只一種選法時停下來問出牌的人 `ask`）→ 回合事件（`event`）→ 五回合後計分（`over`，子彈打出最多的人神槍手 +1000）。六位盜匪各有能力（`HX_WHO`）。下發的資料裡，別人的手牌、牌庫、贓物只給張數和件數，蓋著出的牌在執行前只給是誰出的；選項只下發給要選的人。測試：`bun test/heist.test.js`（逐條規則加 300 局隨機整局）
- `src/heist/`：柯爾特快車的整頁畫面（美式復古印刷漫畫：木板底、麻繩分隔、通緝海報、車票）。`view.js` 從選盜匪、謀劃、行動、回合結束到遊戲結束都接手（`full()`），送出 `pick`、`play`、`draw`、`choose`。行動階段每執行一張牌就用場景底圖加人物動作圖組成一格「劫案現場」，前面的縮成小格；畫面上的用詞是劫案現場、通緝榜、接下來出手、本回合路線，不寫「漫畫」。電腦（寬 1100、高 600 以上）照設計稿排成一個畫面、整頁不捲動：上面是標題列和火車，行動階段左邊是大畫格加右邊直排的小格、右邊是通緝榜、接下來出手、車票；謀劃階段左上是桌上的牌、左下是手牌，右邊是通緝榜、車票和出牌按鈕。大小跟著視窗高度縮放（`vh`、`cqh`），視窗矮於 740px 整頁才會捲動。謀劃階段會顯示自己的位置和這回合出過的牌；點一張手牌，它的功能會寫在出牌按鈕上方的紙條上（`ACT_D`），旁邊的「牌的功能」打開六種行動牌和路線記號的一覽，每台裝置第一次進謀劃階段會自動打開一次（`localStorage` 的 `hx_cards`）。手機：手牌五張一排不重疊，輪到自己時出牌按鈕固定在畫面下方；需要選擇時把大畫格收起來，選項留在第一個畫面；五、六個人時火車可以左右滑。`heist.css` 全部限制在 `.hsx`（body 上是 `.hsx-on`），電腦和手機的分界（寬 1100、高 600）在 `view.js` 的 `phone()`。`img/` 由兩支工具切出來：`python3 tools/heist_art.py 美術包資料夾 --scenes 場景底圖資料夾`（人物動作、物件、行動卡插圖、頭像，另外輸出主介面封面 `src/hall/covers/heist*.webp`；四張場景底圖是正側面的舞台式底圖，地面線在圖高 86%，人物腳底的位置在 `heist.css` 的 `--foot`）和 `python3 tools/heist_ui.py 介面包資料夾`（`u-` 開頭的木牌、紙張、按鈕、海報、車票、沙漠、車廂）；頭像再跑 `python3 tools/hall_av.py`。字體是系統裡的 Noto Sans CJK TC 取子集，改了畫面文字要重跑 `python3 tools/heist_fonts.py`。版面檢查和截圖：`python3 test/e2e_heist.py 截圖資料夾`（每個階段各看手機、小手機和三種電腦視窗 1280×800、1440×760、1920×950；電腦版會檢查整頁不捲動、沒有東西被切掉）
- `src/pandemic.js`：瘟疫危機的規則、48 座城市和下發給每個人的資料。`PD_CITY` 的 x、y 只用來畫圖，照 `src/pandemic/img/map.webp` 的位置量的（畫布 1600×881），換地圖時要一起重量。測試：`bun test/pandemic.test.js`（含保密檢查：兩副牌堆的內容和順序不下發，預報的 6 張只給正在排列的人）
- `src/pandemic/`：瘟疫危機的整頁畫面（衛星監控室、金色金屬框、世界地圖）。`view.js` 從開場（`intro()`）、行動、棄牌、預報、抽牌和感染到最後的勝利或失敗（`full()` 接手整局）。地圖上的城市、航線、方塊、研究站和棋子都由程式畫，名稱和方塊的標籤自己找空位（`layout`），太擠時移到旁邊用細線連回城市；可以拖曳、雙指或滾輪縮放，點一下挑最近的城市（`bind`）。右邊或下面的面板照現在要做的事換內容（`panel`）。抽牌、流行病三個步驟、感染、爆發連鎖是比對前後兩份資料和新的對局紀錄，照規則重算一次再一步一步播放（`build`、`startReplay`）；算出來和引擎不同，或斷線漏掉好幾個回合，就直接顯示引擎的結果；減少動態效果時一次列出。`pandemic.css` 樣式全部限制在 `.pdx`（body 上是 `.pdx-on`）；電腦和手機的分界（寬 1100、高 600）在 `phone()`。`img/` 由 `python3 tools/pandemic_art.py --map … --roles1 …` 從美術圖切出來，裁切表寫在檔案最上面，給哪幾張就重做哪幾張（`c-`、`b-` 角色頭像和半身像、`q-` 方塊、`v-` 解藥瓶、`e-` 事件卡插圖、`k-` 卡片外框、`back-` 牌背、`b-` 按鈕、`f0`～`f7`、`h0`～`h7` 八位人物）。玩家頭像用玩家自己在主介面選的（`MK_AV.cast`），角色旁邊標出是誰在操作；沒有頭像資料的人從八位人物裡分配沒有人用的（照這一局的代號打散，同一局不重複）。改了畫面文字後要跑 `python3 tools/pandemic_fonts.py`。測試：`python3 test/e2e_pandemic_ui.py 截圖資料夾`（每個狀態的版面、截圖、手機頁面長度；`SIZES`、`STATES`、`DPR` 可以縮小範圍），操作流程在 `test/e2e_bigfour.py`、`test/e2e_bigfour2.py`
- `src/omen.js`、`src/omen/`：異變奇談的劇本引擎——探索、轉折、依劇本對抗或合作的劇情桌遊。規則零件和主題包分開，劇本是資料檔；目前有「古墓」「深夜校園」「山區溫泉旅館」「歇業的遊樂園」「深海研究站」「風雪夜的山中客棧」「深山古寺」「仙俠秘境」「閉館後的博物館」「實境節目的攝影棚」「中世紀修道院」「巡迴馬戲團的冬季營地」「沙漠裡的商隊驛站」「妖怪夜市」「巨人的廚房」「夢境」十六個主題、各 50 個劇本，已經登記到遊戲櫃（策略桌遊）和 `build.py`，畫面在 `src/omen/view.js`（先畫在共用外框裡，還沒有美術圖），主題資料和畫面打包成遊戲包 `g/omen.js`。**還在 `omen-engine` 分支，沒有合併到 `main`、也沒有上線**；上線前 `server-referee` 的 `RULES` 清單要加檔案。檔案分工、劇本格式、產生器、文字匯出匯入、還沒做的事都寫在 `dev/omen-engine.md`；劇本總表在 `dev/omen-tomb-scenarios.md`。測試：`node test/omen.test.js`
- `src/admin.js`、`src/admin.html`：曲庫管理（登入、查 Apple 試聽、設停點、錄旋律、整批匯入匯出）
- `data/bank.txt`、`data/previews.json`：內建歌單（取自 songla 的歌單與 Apple 試聽連結），`data/make_bank.py` 轉成 `bank.json`
- `build.py`：組成網站（含 `bank.json`）

### 32 款遊戲的共用外框（`src/neon/`）

沒有自己整頁畫面的遊戲（唱歌聽歌、畫畫推理、卡牌、撲克牌、麻將、我是大老闆）都走 `src/app.js` 的 `gameView()`，外框和樣式在 `src/neon/neon.css`，素材在 `src/neon/img/`（`tools/neon_art.py` 產生）和 `src/hall/img/`。

- `neon.css` 由 `build.py` 的 `scope()` 在每個選擇器前面加上 `html.nx-on`，不會影響等待室和有自己整頁畫面的遊戲；寫的時候照平常寫。
- 組畫面的小工具：`px()` 面板、`hd()` 標題加說明、`word()` 大字、`opt()` 選項列、`acts()` 固定在下緣的主要按鈕、`face()` 頭像、`timerBar()` 倒數。撲克牌桌的畫面回傳 `tableView(牌桌, 手牌, 按鈕)`。
- 玩家列每一格要寫什麼在 `seatInfo()`；規則、紀錄、音量、結束本局、離開收在右上角選單（`nxSheets()`）。
- 電腦版（寬 1000 以上）是同一份 HTML，版面寫在 `neon.css` 最後一段 `@media`：左邊玩家、中間遊戲、右邊對局紀錄；撲克牌和麻將是圓桌、方桌。
- 出牌先選再打：歌卡比大小、誰是牛頭王、年代排排站、撿紅點點一下是選起來，再點一次或按紅色按鈕才送出。

### 遊戲包（選到才下載）

有自己整頁畫面的遊戲，畫面程式和樣式由 `build.py` 的 `PACK_OF`、`PACK_MODES` 打包成 `g/<名稱>.js`，等待室選到那款才下載（`src/app.js` 的 `packLoad()`），首頁和其他遊戲不用等。新增這類遊戲時，兩個表都要加；規則引擎照舊放在主程式。

### 有自己整頁版面的遊戲

`src/abraca/` 是出包魔法師的剪紙版畫面，和遊戲廳其他畫面分開：

- `assets.js` 素材登記表（換圖改這裡或直接換同檔名的圖）、`parts.js` 小元件（咒語石、頭像、生命、玩家列、咒語按鈕）、`view.js` 各種狀態的整頁畫面、`fx.js` 動畫（看出發生什麼、排時間）、`show.js` 出手、被打中和得分的登場紙帶、`abraca.css` 樣式（最後面是深藍暗版，預設就是暗版，標題列的月亮／太陽按鈕切換，每支手機自己記住）
- `img/` 圖片（角色每種表情有大圖、列表用的 `-s` 小圖；檔名多 `-w` 的是暗版用的白邊紙框版）、`fonts/` 標題與數字字體（只含用到的字；改了畫面文字要重跑 `python3 tools/abraca_fonts.py`）
- 樣式全部限定在 `html.wz-on` 底下，主程式只有在這款遊戲的畫面打開時才加上這個 class，離開就拿掉
- 主程式的掛勾和魔女的佳釀共用：`MK_VIEWS[玩法].full` 回傳 true 時由 `.view` 畫整頁、`.intro` 畫開場標題；另外可選 `.skin`（畫面打開時掛在 html 上的 class）、`.preload`（選到這款就先載圖）、`.after`（畫好之後播動畫）
- 測試：`python3 test/e2e_abraca.py 截圖資料夾`（2～5 人 × 9 種尺寸 × 4 種狀態的版面檢查，加上一整局的操作、出手／被打中／得分動畫、亮暗版）
- 角色分配測試：`sh test/run_abraca_roles.sh`（開場到再玩一次是同一位、男女平均）
- 這款遊戲要在一頁內放完，行距比下面的全站標準緊；說明視窗仍照標準

## 部署

**正式網站在 Cloudflare**，由 `server-referee` 分支自動發布。更新遊戲時：先改 `main`，再把 `main` 合併進 `server-referee` 並推上去，確認正式網站的 `version.txt` 換成新版本才算上線。
舊的 GitHub Pages 網址打開遊戲會自動轉到正式網站（`src/index.html` 最前面的程式）；`admin.html` 不轉（保留「資料庫規則」），但在那裡加的歌不會出現在正式網站，加歌要用正式網站的曲庫管理頁。以下是 GitHub Pages 版的部署方式。

1. Firebase 主控台建立專案 → 建立 Realtime Database → Authentication 開啟「電子郵件／密碼」並新增一個管理員帳號，再開啟「匿名」（玩家用，不用帳號密碼）。
2. 執行 `python3 build.py --url <資料庫網址> --key <網頁 API 金鑰>`。
3. 執行 `python3 build.py --url ... --key ... --out docs`，推上 GitHub；Pages 從 main 分支的 /docs 發布。
4. 打開 `admin.html` 登入，按「資料庫規則」，把產生的規則貼到 Firebase 主控台發布。

## 安全

- 玩家用匿名登入，玩家代號就是登入後的 uid。規則在 `src/dbrules.js`：房主可以讀寫整間房；玩家只能讀自己的畫面、用自己的名義送出動作；沒加入的人只查得到房間在不在。改了資料庫的路徑或欄位，要一起改規則、跑測試，再到 Firebase 重新發布。
- `build.py` 的 `secure()` 會加上內容安全政策：HTML 裡不能寫 `onclick=`、`onerror=` 這類屬性；要連新的外部網站，先把網址加進清單。
- 兩個頁面都加了 `noindex`，不會出現在搜尋結果。

```
npm i --prefix /tmp/rules targaryen@3        # 規則模擬器，不放進專案
TARGARYEN=/tmp/rules/node_modules/targaryen bun test/dbrules.test.js
RULES=/tmp/rules/node_modules/targaryen bun test/fakefb.js 8800 /tmp/mk2dist &   # 假的 Firebase 照正式規則檢查每次讀寫
```

## 伺服器版（Cloudflare）

裁判從房主的瀏覽器搬到伺服器：每支手機只收到自己的畫面，房主也一樣。規則和畫面用同一份原始碼，`build.py --server` 會讓玩家頁改連伺服器，並產生 `server/gen/`。

- `server/index.js`：入口、次數限制；`server/room.js`：一間房一個裁判（Durable Object）；`server/library.js`：歌曲資料；`server/auth.js`：曲庫管理員；`src/wsnet.js`：玩家頁的連線。
- 玩家代號由裝置鑰匙的雜湊算出來，不用登入。身分和時間都由伺服器填。
- 玩家上傳的頭像（`server/photo.js`、`server/room.js` 的 `takePic`）：進房間或換頭像時才傳來，只收 240×240 的 WebP／JPEG、24 KB 以內，代號要和內容的雜湊對得上。照片跟著房間存，換掉、離開、房間刪除時一起刪。網址是 `/hall/av/u/<房號>/<代號>`，要同時知道房號和代號才拿得到。房主可以把別人的照片換成內建頭像（`avReset`）。測試：`node test/server.test.mjs`、`python3 test/e2e_photo.py`
- 沒有人動作的房間會休息，不佔額度；六小時沒人回來就整間刪掉。
- 查歌詞由房裡的裝置輪流幫忙（`server/room.js` 的 `lyrics`、`src/wsnet.js` 的 `find`）：歌詞庫照 IP 限制次數，雲端主機的 IP 是很多網站共用的，很容易被擋；Cloudflare 免費方案每次執行也最多對外查 50 次。裝置連不上才由伺服器自己查，伺服器也查不到就再找一台裝置。只請連線時報上 `ly: 2` 的網頁。
- 曲庫管理員：把 Firebase 的使用者 UID 填進 `server/wrangler.jsonc` 的 `ADMIN_UID`。
- 部署：Cloudflare 連接 GitHub，根目錄 `server`，部署指令 `npx wrangler deploy`（會自己執行 build.py）。
- **玩家頁不帶遊戲規則和裁判程式**（`build.py` 的 `slim()`、`tools/shake.mjs`）：規則檔（`build.py` 的 `RULES`）在伺服器上有完整的一份（`server/gen/rules.js`）；網頁那一份在建置時自動瘦身，只留畫面程式真的用到的小工具（牌型判斷 `MK_CARDS`、麻將聽牌 `MK_MJE`、卡片名稱表 `MK_TT`、在手機上比對歌聲、幫忙查歌的部分）。別人把網頁存下來，拿不到能運作的遊戲。
  - 怎麼判斷：工具讀所有會放進網頁的畫面程式，看它們提到哪些名字，再從那些名字一路往下找；沒人用到的整塊拿掉，`Room.modes.xxx = {…}` 一律拿掉，註解也拿掉。新增遊戲或改畫面不用另外設定。
  - 寫畫面時的規矩：**畫面程式不要直接呼叫 `Room.modes.xxx` 裡的函式**（伺服器版的網頁上沒有）。要顯示的資料放進 `view()` 傳回的畫面資料，或從 `window.MK_xxx` 這種小工具拿；只是讀一筆資料（例如 `Room.modes.mystery.chances`）可以，工具會只留那筆資料。
  - 保險：建置完會再檢查一次（`slim_check`），網頁裡出現任何規則或裁判主程式就停止建置，正式網站留在上一版。需要 `server/node_modules`（`npm ci --prefix server`）。
  - 改了規則檔、打包方式或這支工具之後要跑 `BASE=http://localhost:8820 python3 test/server_allmodes.py`（50 款各開一局，檢查頁面錯誤）和各遊戲的 `test/e2e_*.py`。`--keep-rules` 可以建出沒瘦身的網頁來比對，不能拿來發布。

```
npm i --prefix /tmp/mf miniflare@4.20260730.0 esbuild ws opencc-js@1.0.5   # 本機的 Cloudflare 執行環境，不放進專案
python3 build.py --server --url http://localhost:8820 --key test --auth-base http://localhost:8820/auth --token-base http://localhost:8820/token --itunes-base http://localhost:8820/itunes --lrclib-base http://localhost:8820/lrclib --out /tmp/sv
bun test/fakefb.js 8821 /tmp/sv &   # 假的 Apple、歌詞、登入
cp test/serve.mjs /tmp/mf/ && SERVER=$PWD/server node /tmp/mf/serve.mjs 8820 /tmp/sv 8821 '{"lrclibBase":"http://localhost:8820/lrclib"}' &
WS_FROM=/tmp/mf/x.js node test/server.test.mjs http://localhost:8820 http://localhost:8821   # 安全與連線
```

- **網路不好的地方也能玩**（只有伺服器版）：
  - `src/sw.js`（service worker，`src/flow.js` 註冊）把看過的檔案留在裝置上。圖片、字體、遊戲畫面程式的網址都帶內容雜湊（`?v=` 八碼），存過就直接用，不再連線問有沒有更新；首頁和 `config.js` 先連線拿最新的，三秒半沒回應或連不上才用存好的那一份。連線、開房間、歌曲資料、`version.txt`、曲庫管理頁、玩家上傳的頭像、專屬歌單的音檔都不經過它。**新增的圖片網址一定要帶 `?v=` 雜湊**（照現有資料夾的做法），沒帶的不會被存。要停用時把 `src/sw.js` 換成只做 `self.registration.unregister()` 的版本發布即可。
  - 「網路不好怎麼辦」（首頁和遊戲櫃的連結，`src/hall/view.js` 的 `dlDialog`、`src/flow.js` 的 `stash`）：照遊戲櫃的八類，一次把那一類每款遊戲的畫面程式、圖片、字體，加上主介面、頭像、封面和共用外框存進裝置。要存哪些檔案是把那幾款的遊戲包載進來後，用開場預載同一份清單（`urlsFor`）列出來的，另外加上開場不載的圖：`build.py` 的 `MK_ASSETS` 裡結尾是 `+` 的清單，和畫面模組的 `assetsAll()`（異變奇談每個主題的全部圖）。新遊戲只要照原本的方式接上開場預載，就會自動被包含。大小的估計用 `build.py` 算的 `MK_KB`（每個資料夾的 KB）。
  - 存過哪幾類記在 `localStorage` 的 `mk_stash`。網站更新後再打開，會在首頁或等待室自己把換過的檔案補齊（`topUp`，遊戲進行中會暫停；瀏覽器回報 2G 或開了省流量就不做）。
  - 換新版本（`reloadApp`、首頁自動更新）之前，先把新的首頁存進裝置再重新整理（`freshPage`）：不然網路慢時 `sw.js` 會一直拿到舊的那一份。
  - 連線（`src/wsnet.js`）：等報到回應的時間跟著量到的來回時間調整（`patience`：平常兩秒半，最多九秒；例行報到至少等六秒），慢的網路不會被當成斷線而一直重連；連不上時每次多等五秒（最多 25 秒）。斷線時按的動作八秒內連回來會補送，超過就不補送並提醒玩家再按一次。
  - 測試：`ASSET_LOG=/tmp/assets.log python3 test/e2e_offline.py`（測試站也要帶同一個 `ASSET_LOG`）、`bun test/wsnet.test.js`
- **問題回報與遊戲回饋**（只有伺服器版）：
  - 玩家那一頭在 `src/report.js`（樣式 `src/report.css`）：首頁、等待室的連結和遊戲中的選單都是 `data-a="report"`，`src/app.js` 轉給 `MK_REPORT.open()`。對話框自己掛在 `<body>` 底下、自己畫，不經過 `render()`，遊戲畫面更新時打到一半的字不會被洗掉。可以附一張截圖，在手機上先縮成長邊 1280、190 KB 以內的 JPEG。送出時一起帶：名字、哪一款、進度、房號、幾位玩家幾個電腦、裝置和瀏覽器、畫面大小、網站版本、連線延遲、最近五筆程式錯誤。
  - **遊戲中的選單不用一款一款加**：`render()` 最後呼叫 `MK_REPORT.attach()`，在畫面上找字是「離開房間」的按鈕（同一塊裡看得到「房號」才算選單），照旁邊按鈕的樣子複製一顆「問題回報」放在前面，外觀跟著那款遊戲。新遊戲的選單只要有「離開房間」和房號就自動有。各遊戲裁過的字體要包含「問題回報」這四個字：`tools/*_fonts.py` 的固定字串都加了，新做字體時記得帶上。
  - 伺服器在 `server/feedback.js`，資料放在 `server/library.js` 的另一個實例（`"feedback"`，`fb` 和 `fbimg` 兩張表，最多留 600 筆）。誰都能送（同一個來源十分鐘 5 則、一天 40 則；內容 2000 字、截圖 220 KB 以內，看檔案內容確認是 JPEG 或 WebP）；看、改狀態、刪除都要管理員登入（沿用曲庫管理的登入，憑證放 `Authorization` 標頭）。
  - 全零在曲庫管理頁最上面的「玩家回報」看（`src/admin-report.js`）：還沒處理／處理過／全部、看截圖、展開當時的狀況、「複製還沒處理的全部內容」（貼給 Claude 處理用）。在這台裝置登入過曲庫管理的話，首頁「曲庫管理」旁邊會標出還沒處理的則數。
  - 測試：`python3 test/e2e_report.py`（伺服器版的測試站）
- 手機畫圖（你畫我猜、傳情畫意，`src/app.js` 的 `createPad`）：畫圖模式下畫板和邊框（`.pad.draw`）設了 `touch-action: none`，另外掛一個不是 passive 的 `touchmove` 取消預設動作，iPhone 上頁面才不會跟著手指滑。只能看的時候不擋，手指放在圖上可以捲頁面。
- 搶快的遊戲（德國心臟病）：鈴和「翻開」標了 `data-fast`，手指一碰到（pointerdown）就處理，不等放開（`src/app.js`）。第一聲鈴馬上放進每個人的畫面資料（`party.bell`），結果等一下才公布；等多久看 `Room.modes.halli.wait`：伺服器版用每台裝置回報的連線來回時間（`src/wsnet.js` 的 `gotLag` → `server/room.js` 的 `lag()` → `room.lag`），最慢那位＋0.2 秒，最少 0.3、最多 0.7 秒；Firebase 版不知道延遲，固定 0.7 秒。選單會顯示自己的連線延遲。測試：`python3 test/e2e_halli_fast.py`、`node test/server.test.mjs`、`bun test/party.test.js`
- `test/serve.mjs` 送出的快取設定和 Cloudflare 一樣（沒有另外設定就是每次回來問）；`ASSET_LAG=毫秒` 模擬慢網路、`ASSET_LOG=檔案` 記下每一次要求

瀏覽器測試（`test/e2e_*.py`）兩種版本共用，把網址換成伺服器版的就能跑。

## 測試

```
bun test/engine.test.js                      # 規則測試
bun test/room.test.js                        # 房間穩定度（離線、換房主、再玩一次）
bun test/wsnet.test.js                       # 伺服器版的連線在慢速網路下：不誤判斷線、斷線時按的動作
bun test/fengsheng.test.js                   # 風聲的規則、18 個絕招、隨機亂按
bun test/fs_balance.js 5000                  # 風聲的平衡模擬：角色和任務的勝率
python3 build.py --url http://localhost:8800 --key test-key \
  --auth-base http://localhost:8800/auth --token-base http://localhost:8800/token \
  --itunes-base http://localhost:8800/itunes --out /tmp/mk2dist
bun test/fakefb.js 8800 /tmp/mk2dist &       # 假的 Firebase
python3 test/e2e.py                          # 瀏覽器整合測試
python3 test/e2e_hall.py                     # 主介面和玩家頭像
python3 test/e2e_bingo_ui.py             # 音樂賓果的版面、連線的光束和大字、「賓果」收尾
python3 test/e2e_timeline_ui.py          # 年代排排站的版面（電腦、手機都不能有東西互相蓋住）
python3 test/e2e_fs4.py                      # 風聲的膽量和絕招（從畫面上按）
python3 test/e2e_fs6.py                      # 風聲的雙色牌、新功能牌、收下那一刻的絕招、跟著角色走的任務
python3 test/e2e_handy.py                    # 手機操作（捲動、提示、固定按鈕列）
node test/omen.test.js                       # 異變奇談的規則、保密、每個劇本每種人數整局跑完
python3 test/e2e_omen.py                     # 異變奇談：等待室設定、選角色、用按鈕打完一局、每種零件的畫面、手機版面量測
python3 test/playthrough.py 8800 a uno,dice  # 三支手機亂玩，找卡住和按不到的地方（SHOT=1 每個階段各截一張圖）
```

測試站（localhost）預設不顯示開場標題，測試才不用每局等 15 秒；要測開場標題時，`build.py` 加 `--intro`，再跑 `test/e2e_intro.py`。

```
sh test/run_intro.sh                         # 開場標題的整合測試
```

## 行距標準

內文行距 1.7；上下兩行文字、文字和按鈕或卡片、卡片和卡片之間都至少留 8px（樣式在 `src/index.html` 最後的「行距與上下間距」）。新增畫面後跑 `python3 test/spacing.py 名稱 玩法` 量一次，報告會列出太擠的地方。

## 字和按鈕大小

所有遊戲用同一個標準（新版整頁畫面和舊版畫面一致）：內文 15px，最小的字 13px，能按的東西至少 44px 高。舊版畫面的共用樣式在 `src/index.html` 的「字和按鈕大小」；沒寫字級的 `<small>` 也至少 13px。手機上字放不下時，先拆行、搬位置或拿掉重複的資訊，不要把字縮小。新增畫面後量一次：

```
AUDIT=size_audit.js python3 test/spacing.py 名稱 玩法   # 列出小於 13px 的字、矮於 44px 的按鈕
```

## 手機操作

- 桌面上已經列出每個人名字和分數的遊戲（德州撲克、21 點、10 點半、麻將），要加進 `src/app.js` 的 `OWN_SEATS`，上面就不重複列。
- 主要按鈕用 `acts()` 固定在畫面下緣。
- 內容和上一次一樣就不重畫（`render()` 的 `lastHtml`）；倒數一律用 `timerBar()` 或 `data-clock`、`data-left` 交給 `tick()` 更新，不要把秒數直接寫進 HTML，不然每秒都會整頁重畫。
- 輪到玩家、可是能按的東西都在畫面外時，會自動浮出「輪到你了」；靠 `.stage .head` 的文字判斷，所以標題要寫「輪到你…」或「選／挑…」。
- 不能按的按鈕要變灰並寫原因，不要等按下去才跳錯誤。

## 所有遊戲共用的流程（`src/flow.js`）

- **風聲開場**：直接進入原本的賽博龐克標題等待區（準備確認、載圖、60 秒自動開始），不再先經過聚寶盆的共用開場，也不另跳共用標題遮罩。之後照常揭曉身分、選角色。
- **開場先載好畫面**：開場標題時，每支手機載入這款遊戲的圖片和字體並回報進度（引擎的 `introLoad`），大家都載好才開始；標題時間到了還有人沒載好，上方會寫等誰、幾 %，最多再等 20 秒（`LOAD_MAX`），房主按「直接開始」就不等。舊版網頁不會回報，不等他。要載哪些檔案寫在 `SETS`：`lists` 是 `build.py` 列好的整個資料夾（`MK_ASSETS`，網址含 `?v=`，要和畫面用的一字不差），`css` 是樣式表裡網址開頭相同的圖和字體，畫面模組有 `assets()` 的再補上程式組出來的圖（出包魔法師、魔女的佳釀）。新遊戲有自己的圖，記得加進 `SETS`。遊戲中圖片沒載到會自動再載（同一張最多 3 次）。
- **輪到你**：上方跳出「輪到你了！」、畫面外框發亮、提示音（跟著網站音量）、Android 震動、分頁標題加鈴鐺。判斷寫在 `TURN`（和各畫面自己的 `mine` 一致）；風聲、霧港宅邸的交換線索看 `.tb-now.st-go`；其他看 `.stage .head` 開頭是不是「輪到你／換你／你的回合」。新遊戲是輪流的，要加進 `TURN`。
- **遊戲結束的過場**：狀態從 playing 變成 ended 時，如果遊戲有自己的全頁結算（full 在 ended 時成立），或畫面模組宣告 ownFinale: true（內嵌的排名、解答頁），直接讓遊戲顯示自己的結算，不蓋共用紫色過場。只有沒有專屬結算的遊戲才先蓋一層「遊戲結束」和最後兩句對局紀錄，再「獲勝的是…」、贏家和名次（資料來自 `party.final`，沒有就看分數或 `winnerId`），點一下或 11 秒後露出遊戲自己的結算畫面。測試站預設不播過場、不跳「輪到你了」、不亮外框，免得擋住其他測試的按鈕和截圖；要測時在瀏覽器設 `localStorage.mk_fin = "1"`。

## 原曲播放

- 原曲先整段下載到手機裡再播（`src/app.js` 的 `loadClip`）：失敗會自動重試三次，下一首會提早下載。
- 聽歌作答的玩法（賓果、猜歌、接歌、快問快答的聽歌題、年代排排站）要提供 `clipStep(room)`，並在設好倒數後呼叫 `room.openGate()`：大家的手機都載好才開始播，最多等 9 秒；載不到就換一首。能先知道下一首的，再加 `nextSid`、`dropSong`。
- 房主也抓不到的內建片段會記在資料庫 `previews/bad1_<歌 id>`，之後自動改用重新查到的片段（`r2_<歌 id>`）。
- 測試：`bun test/clip.test.js`、`python3 test/e2e_clip.py`。
- 音樂賓果的連線：算法和特效在 `src/bingofx.js`（連成的線、差一格、小賓果卡、光束、大字、「賓果」收尾），樣式在 `src/neon/neon.css` 的 `.bl`、`.win`、`.near`、`#bgFx`。伺服器給每個人圈了哪幾格（`prog[id].m`），不給歌名。有人賓果時不會馬上結束：自己跳「賓果」大字、其他人收到通知，那首歌照常播完、公布歌名，才進收尾和結算（`Room.modes.bingo` 的 `reveal`、`settle`；同一首歌賓果的人連線多的贏，一樣多就一起贏）。收尾時先照遊戲中的樣子畫（`MK_VIEWS.bingo.settlement`），播完「賓果」才換成結算；大字由 `tools/neon_words.py` 產生，只重做這一組加 `--only=bgw-`

## 查歌（Apple、Deezer）

- 查 Apple 一律用 `src/host.js` 的 `mkAppleSearch`，不要自己組網址。Apple 會把 **iPhone** 的 `/search` 轉去「音樂」App（`musics://…`），網頁拿不到資料；改用 `//search` 就有。電腦、iPad、Android 兩種都可以，所以只用電腦測不出來。兩種都不通就停查 10 分鐘，歌直接問 Deezer。
- Apple 一分鐘大約只能查 20 次：這局選到的歌優先（`search.sel`），其他主題在背景慢慢查；指定歌手時先整批查那位歌手，查到的歌直接補給歌單裡還沒有試聽的。連線失敗的歌記成 `failed = "net"`，房主按「重新查詢」（`retryLook`）再查。
- 同名的歌：歌手寫的是別人的中文名就不採用；Apple、Deezer 上只寫英文名的歌手，把英文名加進 `MK_ALSO`。
- 只用原唱原版：卡拉OK、純伴奏、鋼琴版、音樂盒、混音、加速版、組曲、搖籃曲改編不採用（`src/host.js` 的 `mkIsCover`，Apple 和 Deezer 都套用）。改了這條規則，就把資料庫 `previews/` 的代號往上加（目前 `v4_`、`r2_`），舊結果才會重查。歌名太常見、會對到同名別首歌時，在 `data/extra.txt` 最後一欄寫上歌手名，就一定要對上才採用。
- **新增歌單的歌**（`data/bank.txt`、`data/extra.txt`）：不使用 GitHub Actions 跑程式，由幫忙加歌的人（Claude）順手查好。重建 docs 後執行 `node tools/find_previews.js --out found.json`，核對對到的是原唱原版（最後會印出每首對到的歌名、歌手、專輯；工具先查歌手自己的作品目錄，一般搜尋常漏掉原唱），再用 `--apply found.json` 存進 `data/previews.json`，然後再重建一次 docs。環境要能連 `itunes.apple.com`。沒查的歌遊戲也會自己查：房主的裝置開房時查，查到就存進資料庫的 `previews/`，之後大家共用；`data/previews.json` 有連結的歌以它為準。
- 測試：`python3 test/lookup_test.py`、`python3 test/e2e_applephone.py`、`python3 test/e2e_artists.py`（測試站會模擬 iPhone 被轉走；`/_apple?mode=down` 模擬完全不通）。

## 查歌詞（LRCLIB）

- 歌詞填空、快問快答、歌卡比大小、唱歌和接唱的比對都要查歌詞（`src/host.js` 的 `fetchLyrics`）。歌詞只留在記憶體，不存檔。
- **歌詞庫有流量限制**（https://lrclib.net/docs.txt）：報上名字（`Lrclib-Client`）的程式每個 IP 一分鐘大約 90 次，沒報名字只有 45 次；超過會回 429，要等 `Retry-After` 的秒數才能再查，不照做可能被暫時封鎖。所以查歌詞一律用 `mkLrcGet`：一台裝置一次只查一個，中間隔 0.3 秒，被擋過之後一分鐘內隔 1 秒。不要直接 `fetch`，也不要一次送很多首。
- 華語歌有的用繁體收錄、有的只有簡體（例如〈演員〉〈不說〉）：先查繁體，沒有再查簡體。
- 一次要查很多首的時候用 `queueLyrics` 排隊。
- 結果記在歌上，三種情況要分開：`lyricsAll` 有歌詞；`lyricsNo` 歌詞庫沒有這首，不再查；`lyricsBad` 連不上幾次了，最多查三次，新的一局重新算。連續四首都連不上時，改成每兩秒試一首。
- 歌詞填空的備題在 `Room.modes.fill.stock`：手上隨時留著「剩下的題數＋8」首還能出的歌，沒有歌詞的、連不上的都不算，馬上換別首補上。每查完一首就重算一次。
- 真的出不了題才提早結束，原因放在 `ms.why`，結算頁會顯示。
- 測試：`python3 test/e2e_fill.py`（測試站的 `/_lrc` 可以調慢、讓一部分的歌沒有歌詞、讓連線失敗、模擬流量限制）。

## 電腦玩家的思考時間

- 全部集中在 `src/engine.js` 的 `THINK` 表，要調快調慢只改這裡；各遊戲用 `room.think("board")` 這種方式取時間，計時器名稱要含 `bot`（例如 `p_bot`），畫面就會自動顯示「○○ 思考中」而不是倒數。
- 大家同時選的步驟（選食物卡、挑角色、排牌），電腦用 `room.later(room.think("pick"), …)` 各自想好再選，不要一開始就全部選完。
- 真人已經沒事可做（吃飽了、棄牌了）用 `idle`，快一點，免得乾等。
- 房主可以選「快、普通、慢、很慢」（`PACE`：0.6、1、1.6、2.4 倍），等待室和遊戲中都能改，下次開房間會記得。新遊戲要在等待室寫對大約幾秒，就把它加進 `PACE_KIND`。
- 風聲有自己的時間（`fsPlay`、`fsNext`、`fsPass`、`fsReact`、`fsDeny`）：截獲一定要比收情報早決定，識破不能超過真人的 6 秒。

## 風聲的規則重點（改程式前先看）

- **牌的顏色** `c`：`R`、`B`、`K`，雙色牌是兩個字母 `RB`、`RK`、`BK`。判斷顏色一律用 `has(c, "K")`，不要用 `===`；`count` 是某種顏色幾張（雙色兩邊都算），`trueN` 是真情報幾張（雙色算 1 張）。
- **先看獲勝、再看死亡**：同時湊滿三張自己的顏色和三張假情報，算獲勝。
- **神秘人的任務跟著角色走**：`FS_MISSIONS[角色]`，做過的事記在 `ms.st`，做到第幾次看 `misNow`，判定在 `misDone`。**每個任務只能有一個數字，而且有人死亡之後也要做得到**：不要寫「幾個不同的人」或「A 而且 B」，3 人局死一個就湊不齊，玩家也會以為要做兩個任務。加角色時，`misNow`、進度 `progOf`、電腦的 `misOf` 要一起加。
- **收下的那一刻**（`ms.step === "react"`）：絕招有 `r` 的角色可以馬上用，沒有人能用就直接往下走。
- **電腦**：知道對方是隊友就不會塞假情報、知道是敵人就不會送他的顏色（`wrongSend`）；記仇只在不確定身分時有作用，而且每回合會淡掉（`grudgeOf`、`coolDown`）。
- 改了牌組、角色或任務後跑 `bun test/fs_balance.js`，神秘人每個任務的勝率大約在兩成到四成。
- 測試站預設一半的時間，`python3 build.py … --think 1` 可以用正式站的速度。
- 測試：`bun test/think.test.js`（會自動找出所有可以加電腦的遊戲）。

## 終局預警與過場

- `src/endgame.ts` 的 `settle(previous, input)` 接受依行動順序排列的公開分數與結算結果。整數門檻預設向上取整到 80%，短賽制可用 `threatThreshold` 指定差一分提醒。預設跌破門檻取消光暈，傳入 `protectWarning` 可保留。最後一輪一旦成立，後續扣分不會撤銷。引擎決定勝負，演出不會增加行動或延長倒數。
- `src/endgame-modes.js` 登記每個模式的公開進度。分數競速顯示最高分者與個別徽章，固定局數顯示距末局的局數。淘汰、推理與合作模式用公開事件提示局勢，無法預知的突然獲勝只播結局提示。能判定本輪誰還有行動時才傳入 `track` 和 `pending`。多次出手、跟注或加賽時，不可將第一次出手直接視為完賽。
- `src/endgame-ui.js` 在本機等候有限動畫，最長 4.8 秒，接著播放 1.75 秒橫幅。遊戲畫面可提供 `settlement(v, prev)`，讓最後一步與排名合併送達時仍能顯示更新後的桌面。其餘模式保留先前畫面到過場結束。`src/endgame.css` 支援減少動態效果。
- 房主將狀態和各玩家畫面同步寫入同一次更新，換房主從引擎快照還原。同房同局拒收較舊的 revision，首次連入以現有 bannerVersion 為基準。切換房間、局號或回到等待室時清除計時器。

修改 TypeScript 後用 Node 22.18 以上執行 `node tools/endgame.mjs` 更新瀏覽器用的 JS。執行 `node test/endgame.test.js`，再照原流程建站。啟動測試站後用 `python3 test/e2e_splendor.py endgame flow` 跑雙人測試，環境變數 `CHROME` 可指定瀏覽器路徑。
