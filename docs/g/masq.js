// 娛樂聚寶盆：遊戲畫面（build.py 打包，原始碼在 src/）
MK_CSS("masq","@font-face { font-family: \"LT Serif\"; font-weight: 900; font-display: swap; src: url(letter/fonts/serif-900.woff2?v=ab2b48c2) format(\"woff2\"); }\n@font-face { font-family: \"LT Serif\"; font-weight: 700; font-display: swap; src: url(letter/fonts/serif-700.woff2?v=ab2b48c2) format(\"woff2\"); }\n\n/* 化妝舞會：深茄紫的燭光舞廳、紫色絲綢按鈕，和情書、璀璨寶石同一套宮廷風格。版面照電腦版和手機版「輪到我」的定案設計\n   所有樣式都限制在 .mqx（和 body.mqx-on）裡，不影響其他遊戲\n   字體直接用情書的「LT Serif」（letter/fonts，同一份檔案，tools/letter_fonts.py 也會打包這款的字）\n   外框、按鈕、標籤都是美術包切出來的九宮格（img/ 由 tools/masq_art.py 產生），角落不變形、中間隨文字伸縮\n   座位用設計圖的座標擺（手機 390×360、電腦 944×510 的桌面，--x、--y 是設計像素），整個桌面跟著 --u 縮放 */\n.mqx {\n  --u: clamp(.88px, min(100vw / 390, 100vh / 664), 1.62px); --u: clamp(.88px, min(100vw / 390, 100dvh / 664), 1.62px);\n  --cream: #fbeedd; --soft: #e6d3e0; --gold: #ecc985; --ink: #3a1c0c;\n  --f13: max(13px, calc(var(--u) * 13)); --f15: max(15px, calc(var(--u) * 15)); --f17: max(16px, calc(var(--u) * 17)); --f20: max(17px, calc(var(--u) * 20)); --f24: max(19px, calc(var(--u) * 24));\n  color: var(--cream); font: 700 var(--f15)/1.35 \"LT Serif\", \"Noto Serif TC\", \"Noto Serif CJK TC\", \"Songti TC\", \"PMingLiU\", serif; font-variant-numeric: lining-nums; letter-spacing: 0; text-align: left;\n}\n@media (min-width: 1000px) and (min-height: 560px) { .mqx { --u: clamp(.78px, min(100vw / 1280, 100vh / 720), 1.75px); --u: clamp(.78px, min(100vw / 1280, 100dvh / 720), 1.75px); } }\n.mqx *, .mqx *::before, .mqx *::after { box-sizing: border-box; }\n.mqx button { font: inherit; color: inherit; background: none; border: 0; border-radius: 0; padding: 0; margin: 0; cursor: pointer; text-align: inherit; text-shadow: none; box-shadow: none; letter-spacing: inherit; -webkit-tap-highlight-color: transparent; touch-action: manipulation; } .mqx button:disabled { cursor: default; opacity: 1; }\n.mqx h1, .mqx h2, .mqx h3, .mqx h4, .mqx p, .mqx ul, .mqx ol { margin: 0; padding: 0; font-size: inherit; letter-spacing: 0; } .mqx ul { list-style: none; } .mqx i, .mqx em { font-style: normal; } .mqx small { font-size: var(--f13); } .mqx img { display: block; flex: none; -webkit-user-select: none; user-select: none; }\n.mqx b, .mqx strong, .mqx h1, .mqx h2, .mqx h3, .mqx h4 { font-weight: 900; }\n.mqx .li { width: 1.2em; height: 1.2em; flex: none; } .mqx :focus-visible { outline: 3px solid #ffe9b8; outline-offset: 2px; } .mqx [tabindex=\"-1\"]:focus { outline: none; }\nbody.mqx-on { background: #170a18; padding: 0; } body.mqx-on::before, body.mqx-on::after { display: none; } .mqx-on #banner, .mqx-on #turnTip { display: none !important; } .mqx-on #app { max-width: none; padding: 0; margin: 0; }\n.mqx-on .toast { background: #231024; border: 2px solid #ecc985; border-radius: 4px; color: #fbeedd; bottom: calc(170px + env(safe-area-inset-bottom)); } .mqx-on .update-bar { position: static; margin: 0; border-radius: 0; background: #4b1f5c; border: 0; border-bottom: 1px solid #ecc985; color: #fbeedd; box-shadow: none; }\n\n/* ── 九宮格零件 ── */\n.mqx .mx-b, .mqx .mx-b2, .mqx .mx-tg, .mqx .mx-mn, .mqx .mx-ab, .mqx .mx-now, .mqx .mx-tt, .mqx .mx-ev, .mqx .mx-seat, .mqx .mx-op { border-style: solid; border-color: transparent; }\n/* 主要按鈕：紫色絲綢；不能按時是灰色絲綢 */\n.mqx .mx-b { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 10); min-height: max(44px, calc(var(--u) * 44)); border-width: 2px; border-image: url(masq/img/btn.webp?v=512a8bcd) 40 44 fill / calc(var(--u) * 12) calc(var(--u) * 14); padding: calc(var(--u) * 4) calc(var(--u) * 18); color: #fff6ea; font-size: var(--f20); font-weight: 900; line-height: 1.2; text-align: center; text-shadow: 0 1px 2px #2a0a33, 0 0 6px #3b0d46; filter: drop-shadow(0 3px 5px rgba(12, 2, 14, .55)); }\n.mqx .mx-b > span { word-break: keep-all; overflow-wrap: anywhere; } .mqx .mx-b .bi { width: calc(var(--u) * 28); height: calc(var(--u) * 26); object-fit: contain; filter: drop-shadow(0 1px 2px rgba(20, 4, 20, .7)); }\n.mqx .mx-b:not(:disabled):hover { border-image-source: url(masq/img/btn-on.webp?v=512a8bcd); filter: drop-shadow(0 3px 5px rgba(12, 2, 14, .55)) brightness(1.08); } .mqx .mx-b:not(:disabled):active { transform: translateY(1px) scale(.985); }\n.mqx .mx-b:disabled, .mqx .mx-b.off { border-image-source: url(masq/img/btn-off.webp?v=512a8bcd); color: #f1e6ea; text-shadow: 0 1px 2px #1e161d; filter: none; }\n.mqx .mx-b .bl { display: grid; place-items: center; width: calc(var(--u) * 26); height: calc(var(--u) * 26); color: #f1e6ea; } .mqx .mx-b .bl .li { width: 84%; height: 84%; } .mqx .mx-b .why { font-size: var(--f13); font-weight: 700; color: #efe2e8; }\n/* 深色標籤：選單、狀態、返回、剛剛發生的事 */\n.mqx .mx-b2 { display: flex; align-items: center; justify-content: center; gap: .35em; min-height: 44px; border-width: 2px; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 11) calc(var(--u) * 13); padding: 0 calc(var(--u) * 14); font-size: var(--f17); color: var(--cream); }\n/* 座位上的標籤：金色名牌（輪到你、說自己是誰、已選），深色（離線、金幣提醒） */\n.mqx .mx-tg { position: absolute; z-index: 3; left: 50%; top: 0; transform: translate(-50%, -58%); display: inline-flex; align-items: center; justify-content: center; gap: .25em; min-height: calc(var(--u) * 24); border-width: 1px; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 7) calc(var(--u) * 8); padding: 0 calc(var(--u) * 10); font-size: var(--f13); font-weight: 900; line-height: 1.15; white-space: nowrap; color: var(--cream); }\n.mqx .mx-tg.gd { border-image: url(masq/img/plate.webp?v=512a8bcd) 30 72 fill / calc(var(--u) * 8) calc(var(--u) * 18); padding: 0 calc(var(--u) * 16); color: var(--ink); text-shadow: 0 1px 0 rgba(255, 240, 200, .5); }\n.mqx .mx-tg.y { color: #ffe08f; } .mqx .mx-tg.r { color: #ffc7d3; } .mqx .mx-tg.o { color: #e9dbe2; } .mqx .mx-tg .li { width: 1.1em; height: 1.1em; }\n/* 頭像和小頭像：金框方形 */\n.mqx .mx-av, .mqx .hf { position: relative; display: block; flex: none; padding: calc(var(--u) * 2); background: linear-gradient(135deg, #f8e3b0, #b98647 42%, #edcb8a 62%, #a8743a); box-shadow: 0 2px 4px rgba(10, 2, 10, .55); }\n.mqx .mx-av img, .mqx .hf .hd { width: 100%; height: 100%; object-fit: cover; outline: 1px solid rgba(60, 30, 10, .7); outline-offset: -1px; } .mqx .hf .hd { background: radial-gradient(circle at 50% 38%, #6c3b63, #2b1029 74%); }\n.mqx .mx-av.eg-glow { box-shadow: 0 0 10px 2px rgba(255, 205, 110, .8); }\n.mqx .mx-cd { display: block; flex: none; filter: drop-shadow(0 2px 3px rgba(10, 2, 10, .6)); } .mqx .mx-cd img { width: 100%; height: 100%; object-fit: contain; }\n.mqx .mx-cn { display: inline-flex; align-items: center; flex: none; white-space: nowrap; color: #fff3d6; line-height: 1; } .mqx .mx-cn img { width: 1em; height: 1em; margin-right: .15em; } .mqx .mx-cn .sl { display: inline-block; width: .55em; text-align: center; } .mqx .mx-cn b { font-size: max(17px, calc(var(--u) * 18)); font-variant-numeric: lining-nums tabular-nums; } .mqx .mx-cn small { color: var(--soft); margin-left: -.12em; letter-spacing: -.02em; }\n.mqx .mx-cn.hi b { color: #ffd76e; text-shadow: 0 0 8px rgba(255, 200, 90, .7); } .mqx .mx-cn.lo b { color: #ffb3c2; }\n\n/* ── 整頁（手機）── */\n.mqx.mx-app { position: relative; display: flex; flex-direction: column; height: 100vh; height: 100dvh; min-height: 520px; overflow: hidden; isolation: isolate; background: #231024 url(masq/img/bg-phone.webp?v=512a8bcd) 50% 0 / cover no-repeat; padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left); }\n.mqx.mx-app::before { content: \"\"; position: absolute; inset: 0; z-index: -1; pointer-events: none; background: linear-gradient(180deg, rgba(23, 8, 24, .4) 0, rgba(23, 8, 24, 0) 20%); }\n.mqx .mx-hd { position: relative; flex: none; display: flex; align-items: center; gap: calc(var(--u) * 10); height: calc(var(--u) * 50); min-height: 46px; padding: calc(var(--u) * 6) calc(var(--u) * 8) 0 calc(var(--u) * 12); }\n.mqx .mx-tt { position: relative; display: flex; align-items: center; height: calc(var(--u) * 40); border-width: 1px; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 10) calc(var(--u) * 12); padding: 0 calc(var(--u) * 14); font-size: calc(var(--u) * 23); line-height: 1; letter-spacing: .06em; color: #fff1d6; text-shadow: 0 0 8px rgba(236, 201, 133, .35); white-space: nowrap; }\n.mqx .mx-tt .cr { position: absolute; left: 50%; top: calc(var(--u) * -12); width: calc(var(--u) * 64); height: calc(var(--u) * 15); transform: translateX(-50%); background: url(masq/img/title-crest.webp?v=512a8bcd) 50% 0 / contain no-repeat; }\n.mqx .mx-rd { font-size: var(--f17); color: var(--gold); white-space: nowrap; text-shadow: 0 1px 3px #150714, 0 0 6px #150714; }\n.mqx .mx-mn { margin-left: auto; display: flex; align-items: center; gap: calc(var(--u) * 6); min-height: 44px; border-width: 1px; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 10) calc(var(--u) * 12); padding: 0 calc(var(--u) * 10) 0 calc(var(--u) * 14); font-size: var(--f17); white-space: nowrap; } .mqx .mx-mn .bi { width: calc(var(--u) * 22); }\n/* 第二列：輪到誰＋倒數（中間）、面具能力（右邊貼齊） */\n.mqx .mx-st { position: relative; flex: none; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, auto) minmax(max-content, 1fr); column-gap: calc(var(--u) * 6); align-items: center; height: calc(var(--u) * 46); min-height: 44px; }\n.mqx .mx-st .mx-now { grid-column: 2; min-width: 0; } .mqx .mx-st .mx-ab { grid-column: 3; justify-self: end; }\n.mqx .mx-now { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 8); min-height: calc(var(--u) * 40); max-width: 100%; border-width: 1px; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 10) calc(var(--u) * 12); padding: 0 calc(var(--u) * 16); font-size: max(18px, calc(var(--u) * 22)); font-weight: 900; color: #fff1d6; white-space: nowrap; }\n.mqx .mx-now > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; } .mqx .mx-now.my > span { color: #ffe9b0; text-shadow: 0 0 10px rgba(255, 210, 120, .45); }\n.mqx .mx-ck { display: inline-flex; align-items: center; gap: calc(var(--u) * 8); flex: none; } .mqx .mx-ck .cd { width: calc(var(--u) * 9); height: calc(var(--u) * 26); object-fit: contain; filter: drop-shadow(0 0 5px rgba(255, 210, 120, .75)); } .mqx .mx-ck b { font-variant-numeric: lining-nums tabular-nums; color: #fff1d6; } .mqx .mx-ck.low b { color: #ffc7d3; }\n.mqx .mx-ab { display: flex; align-items: center; gap: calc(var(--u) * 6); min-height: 44px; border-width: 1px; border-right: 0; border-image: url(masq/img/label.webp?v=512a8bcd) 40 0 40 48 fill / calc(var(--u) * 10) 0 calc(var(--u) * 10) calc(var(--u) * 12); padding: 0 calc(var(--u) * 10) 0 calc(var(--u) * 14); font-size: var(--f17); white-space: nowrap; } .mqx .mx-ab .bc { width: calc(var(--u) * 15); height: auto; border-radius: 2px; }\n\n/* ── 桌子：照設計圖的座標擺 ── */\n.mqx .mx-tb { position: relative; flex: 1 1 auto; min-height: 0; }\n.mqx .mx-tb .bx { position: absolute; left: 50%; top: 50%; width: calc(var(--u) * 390); height: calc(var(--u) * 360); transform: translate(-50%, -50%); }\n.mqx .bx > * { position: absolute; left: calc(var(--x) * var(--u)); top: calc(var(--y) * var(--u)); transform: translate(-50%, -50%); } .mqx .bx > .tg { z-index: 2; } .mqx .bx > .on, .mqx .bx > .sel { z-index: 3; } /* 有標籤的座位疊在上面，標籤才不會被上一排蓋住 */\n.mqx .nw { display: inline-block; }\n.mqx .mx-seat { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: \"av cd\" \"nm cn\"; align-items: center; justify-items: center; column-gap: calc(var(--u) * 4); row-gap: calc(var(--u) * 2); width: calc(var(--u) * 124); border-width: 2px; border-image: url(masq/img/panel.webp?v=512a8bcd) 100 fill / calc(var(--u) * 20); padding: calc(var(--u) * 6) calc(var(--u) * 7) calc(var(--u) * 4); filter: drop-shadow(0 3px 5px rgba(10, 2, 10, .5)); text-align: left; }\n.mqx .mx-seat .mx-av { grid-area: av; width: calc(var(--u) * 44); height: calc(var(--u) * 44); } .mqx .mx-seat .cw { grid-area: cd; position: relative; display: block; } .mqx .mx-seat .mx-cd { width: calc(var(--u) * 32); height: calc(var(--u) * 44); }\n.mqx .mx-seat .nm { grid-area: nm; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--f15); line-height: 1.25; } .mqx .mx-seat .mx-cn { grid-area: cn; }\n/* 正在行動的人（輪到我時就是我）：發亮的金框加上頂飾和金色名牌 */\n.mqx .mx-seat.on, .mqx .mx-seat.sel { border-image-source: url(masq/img/frame-on.webp?v=512a8bcd); filter: drop-shadow(0 0 7px rgba(255, 205, 110, .6)) drop-shadow(0 3px 5px rgba(10, 2, 10, .5)); }\n.mqx .mx-seat .cr { position: absolute; z-index: 4; left: 50%; top: calc(var(--u) * -25); width: calc(var(--u) * 62); height: calc(var(--u) * 13); transform: translateX(-50%); background: url(masq/img/frame-crest.webp?v=512a8bcd) 50% 100% / contain no-repeat; pointer-events: none; }\n/* 交換時可以點的人 */\n.mqx .mx-seat.can { cursor: pointer; filter: drop-shadow(0 0 5px rgba(217, 184, 240, .75)) drop-shadow(0 3px 5px rgba(10, 2, 10, .5)); } .mqx .mx-seat.can:hover { filter: drop-shadow(0 0 9px rgba(230, 200, 255, .95)); } .mqx .mx-seat.sel { filter: drop-shadow(0 0 9px rgba(255, 150, 190, .85)); }\n/* 7、8 人局：其他人的框改成精簡的一列（頭像、名字、金幣），蓋著的面具都一樣，先收起來 */\n.mqx .cmp .mx-seat:not(.me) { grid-template-columns: auto minmax(0, 1fr); grid-template-areas: \"av nm\" \"av cn\"; justify-items: start; row-gap: 0; column-gap: calc(var(--u) * 8); padding: calc(var(--u) * 6) calc(var(--u) * 9); } .mqx .cmp .mx-seat:not(.me):not(.fu) .cw { display: none; }\n.mqx .cmp .mx-seat.fu:not(.me) { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: \"nm cd\" \"cn cd\"; } .mqx .cmp .mx-seat.fu:not(.me) .mx-av { display: none; } .mqx .cmp .mx-seat.fu:not(.me) .mx-cd { width: calc(var(--u) * 34); height: calc(var(--u) * 46); } /* 開場、翻開時精簡的框改放面具 */ .mqx .cmp .mx-seat:not(.me) .mx-av { width: calc(var(--u) * 36); height: calc(var(--u) * 36); }\n/* 法院和中間的面具 */\n.mqx .mx-ct { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 6); } .mqx .mx-ct.hz { flex-direction: row; gap: calc(var(--u) * 14); } /* 3 人：法院和中間的面具並排 */\n.mqx .mx-court { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 2); text-align: center; } .mqx .mx-court .ch { width: calc(var(--u) * 64); height: auto; filter: drop-shadow(0 4px 6px rgba(10, 2, 10, .6)) drop-shadow(0 0 10px rgba(255, 200, 110, .25)); }\n.mqx .mx-court p { font-size: var(--f15); color: #ffe7b8; text-shadow: 0 1px 3px #150714, 0 0 6px #150714; white-space: nowrap; } .mqx .mx-court b { font-size: var(--f17); }\n.mqx .mx-mid { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 2); } .mqx .mx-mid .mm { display: flex; gap: calc(var(--u) * 6); } .mqx .mx-mid small { color: var(--soft); text-shadow: 0 1px 3px #150714; white-space: nowrap; }\n.mqx .mx-mc { position: relative; display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 2); } .mqx .mx-mc .mx-cd { width: calc(var(--u) * 30); height: calc(var(--u) * 41); }\n.mqx button.mx-mc { justify-content: center; min-width: 44px; min-height: 44px; filter: drop-shadow(0 0 5px rgba(217, 184, 240, .85)); } .mqx button.mx-mc.sel { filter: drop-shadow(0 0 9px rgba(255, 150, 190, .9)); }\n.mqx .ck { position: absolute; z-index: 2; right: calc(var(--u) * -6); top: calc(var(--u) * -6); width: calc(var(--u) * 22); height: calc(var(--u) * 22); border-radius: 50%; background: #a6304e; border: 1.5px solid #ffd3df; color: #fff; display: grid; place-items: center; } .mqx .ck .li { width: 70%; height: 70%; }\n/* 剛剛發生的事：右下角的深色標籤（手機貼齊右邊） */\n.mqx .mx-ev { width: calc(var(--u) * 130); border-width: 1px; border-right: 0; border-image: url(masq/img/label.webp?v=512a8bcd) 40 0 40 48 fill / calc(var(--u) * 10) 0 calc(var(--u) * 10) calc(var(--u) * 12); padding: calc(var(--u) * 7) calc(var(--u) * 6) calc(var(--u) * 7) calc(var(--u) * 11); line-height: 1.35; }\n.mqx .mx-ev small { display: block; color: var(--gold); } .mqx .mx-ev p { font-size: var(--f13); color: var(--cream); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }\n.mqx .evc .mx-ev { width: calc(var(--u) * 124); border-right-width: 1px; border-image-slice: 40 48 fill; border-image-width: calc(var(--u) * 10) calc(var(--u) * 12); padding-right: calc(var(--u) * 10); } /* 7、8 人局放在法院下面 */\n\n/* ── 下方：我的記憶、三個絲綢按鈕 ── */\n.mqx .mx-bt { position: relative; flex: none; display: flex; flex-direction: column; gap: calc(var(--u) * 8); padding: calc(var(--u) * 8) calc(var(--u) * 12) calc(var(--u) * 10 + env(safe-area-inset-bottom)); background: linear-gradient(180deg, #2a1230, #170919 70%); border-top: 1.5px solid #b48a4e; box-shadow: 0 -1px 0 rgba(0, 0, 0, .5), 0 -10px 18px rgba(12, 3, 12, .45); }\n.mqx .mx-mm { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 8); min-height: calc(var(--u) * 30); flex-wrap: wrap; row-gap: 0; text-align: center; }\n.mqx .mx-mm p { font-size: var(--f17); line-height: 1.3; } .mqx .mx-mm p small { font-size: inherit; color: var(--gold); } .mqx .mx-mm p b { color: #ffe39d; }\n.mqx .mx-mm .hf { width: calc(var(--u) * 30); height: calc(var(--u) * 30); padding: 1.5px; } .mqx .mx-mm em { display: inline-flex; align-items: center; gap: .25em; font-size: var(--f13); color: #ffc7d3; white-space: nowrap; } .mqx .mx-mm em img { width: calc(var(--u) * 20); height: auto; } .mqx .mx-mm.old p b { color: #f3dcb2; }\n.mqx .mx-acts { display: grid; gap: calc(var(--u) * 8); } .mqx .mx-lk { font-size: var(--f13); line-height: 1.3; color: var(--soft); text-align: center; } .mqx .mx-wt { text-align: center; color: var(--soft); }\n.mqx .mx-acts .bk .li { width: 1.1em; height: 1.1em; color: var(--gold); }\n/* 最後幾輪上方多一條提示時，手機的三個按鈕改成一排，才放得下 */\nbody.eg-active .mqx.ph .mx-acts.three { grid-template-columns: repeat(3, minmax(0, 1fr)); } body.eg-active .mqx.ph .mx-acts.three .mx-b, body.eg-active .mqx.ph .mx-acts.three .mx-b2 { flex-direction: column; gap: calc(var(--u) * 2); min-height: max(44px, calc(var(--u) * 58)); padding: calc(var(--u) * 4) calc(var(--u) * 8); font-size: var(--f17); }\nbody.eg-active .mqx.ph .mx-acts.three .why { display: none; }\n\n/* ── 浮層：選單、面具能力、宣告 ── */\n.mqx.mx-ly { position: fixed; inset: 0; z-index: 60; display: flex; align-items: flex-end; justify-content: center; } .mqx.mx-ly .ve { position: absolute; inset: 0; background: rgba(12, 3, 12, .62); cursor: default; }\n.mqx .mx-dg { position: relative; display: flex; flex-direction: column; width: 100%; max-height: min(88dvh, 640px); border: 2px solid transparent; border-image: url(masq/img/panel.webp?v=512a8bcd) 100 fill / calc(var(--u) * 30); padding: calc(var(--u) * 16) calc(var(--u) * 16) calc(var(--u) * 16 + env(safe-area-inset-bottom)); filter: drop-shadow(0 -4px 12px rgba(0, 0, 0, .5)); }\n.mqx .mx-dg .dh { flex: none; display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 8); padding: 0 0 calc(var(--u) * 8) calc(var(--u) * 6); } .mqx .mx-dg h3 { font-size: var(--f20); color: #fff1d6; } .mqx .mx-dg .dh button { display: grid; place-items: center; width: 44px; height: 44px; color: var(--gold); } .mqx .mx-dg .dh .li { width: 26px; height: 26px; }\n.mqx .mx-dg .db { flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 0 calc(var(--u) * 4) calc(var(--u) * 4); line-height: 1.6; } .mqx .mx-dg .db > p { margin-bottom: calc(var(--u) * 10); }\n.mqx .mx-mu { display: grid; gap: calc(var(--u) * 10); } .mqx .mx-rm { color: var(--soft); } .mqx .mx-rm b { color: #fff1d6; font-size: var(--f20); letter-spacing: .08em; }\n.mqx .mx-ru h4 { color: var(--gold); margin: calc(var(--u) * 10) 0 calc(var(--u) * 4); font-size: var(--f17); } .mqx .mx-ru ol, .mqx .mx-ru > ul { padding-left: 1.4em; } .mqx .mx-ru li { margin-bottom: calc(var(--u) * 4); } .mqx .mx-ru > ul { list-style: disc; } .mqx .mx-lo { padding-left: 1.6em; color: var(--soft); } .mqx .mx-lo li { margin-bottom: calc(var(--u) * 6); }\n.mqx .mx-sub { color: var(--soft); font-size: var(--f13); }\n.mqx .mx-df { flex: none; display: flex; align-items: center; gap: calc(var(--u) * 12); padding-top: calc(var(--u) * 10); } .mqx .mx-df .mx-b { flex: 1; } .mqx .mx-df .mx-ck { font-size: var(--f20); }\n/* 面具與能力的清單：金框小頭像、名稱、能力，中間有分隔線 */\n.mqx .mx-ls { display: flex; flex-direction: column; } .mqx .mx-ls li { display: flex; align-items: center; gap: calc(var(--u) * 12); padding: calc(var(--u) * 8) 0; } .mqx .mx-ls li + li { border-top: 1px solid rgba(180, 138, 78, .45); }\n.mqx .mx-ls b { display: block; color: #fff1d6; font-size: var(--f20); line-height: 1.25; } .mqx .mx-ls b small { color: var(--gold); margin-left: .35em; } .mqx .mx-ls p { color: var(--soft); line-height: 1.35; }\n.mqx .mx-ls .hf, .mqx .mx-pk .hf { width: calc(var(--u) * 48); height: calc(var(--u) * 48); }\n/* 宣告：選一個面具 */\n.mqx .mx-pk { display: grid; gap: calc(var(--u) * 8); } .mqx .mx-op { position: relative; display: flex; align-items: center; gap: calc(var(--u) * 10); min-height: 56px; border-width: 2px; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 10) calc(var(--u) * 12); padding: calc(var(--u) * 6) calc(var(--u) * 14) calc(var(--u) * 6) calc(var(--u) * 8); text-align: left; }\n.mqx .mx-op b { display: block; color: #fff1d6; font-size: var(--f17); } .mqx .mx-op small { display: block; color: var(--soft); font-size: var(--f15); line-height: 1.35; } .mqx .mx-op.on { border-image-source: url(masq/img/btn.webp?v=512a8bcd); filter: drop-shadow(0 0 6px rgba(255, 190, 230, .6)); } .mqx .mx-op.on small { color: #f6e6f4; } .mqx .mx-op .ck { right: calc(var(--u) * 6); top: calc(var(--u) * 6); }\n.mqx .mx-tt2 { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 2); font-size: var(--f24); color: #ffe7b0; text-align: center; white-space: nowrap; } .mqx .mx-tt2 i { display: none; } .mqx .mx-tt2::after { content: \"\"; width: calc(var(--u) * 200); height: calc(var(--u) * 20); background: url(masq/img/divider.webp?v=512a8bcd) 50% / contain no-repeat; }\n\n/* ── 翻開的面具：牌底、面具人物、金色牌框，下面寫名稱 ── */\n.mqx .mx-cd.fc { position: relative; border-radius: 7%; background: radial-gradient(circle at 50% 34%, #5d2c60, #261029 76%); }\n.mqx .mx-cd.fc .ch { position: absolute; left: 9%; top: 7%; width: 82%; height: 90%; object-fit: cover; object-position: 50% 0; border-radius: 4%; }\n.mqx .mx-cd.fc .fr { position: absolute; inset: 0; }\n.mqx .mx-cd.fc em { position: absolute; z-index: 1; left: 50%; bottom: 3%; transform: translateX(-50%); padding: 0 .35em; border: 1px solid #7a5222; border-radius: 3px; background: linear-gradient(#f7e2ab, #c99a55); color: var(--ink); font-size: var(--f13); font-weight: 900; line-height: 1.3; white-space: nowrap; }\n.mqx .sl2 { position: absolute; z-index: 2; right: -58%; top: 34%; width: 74%; pointer-events: none; } .mqx .mx-stg.rv .cw { margin-right: calc(var(--u) * 16); } .mqx .sl2 img { width: 100%; height: auto; filter: drop-shadow(0 2px 3px rgba(10, 2, 10, .6)); }\n/* 說真話：燭光金實線框；說謊：酒紅虛線框 */\n.mqx .mx-seat.tru, .mqx .mx-stg.tru { border-image-source: url(masq/img/frame-on.webp?v=512a8bcd); outline: 2px solid #f0cf86; outline-offset: 1px; }\n.mqx .mx-seat.lie, .mqx .mx-stg.lie { outline: 2px dashed #e0607e; outline-offset: 2px; filter: drop-shadow(0 0 8px rgba(200, 50, 90, .45)); }\n.mqx .mx-rs { position: absolute; z-index: 3; left: 50%; bottom: 0; transform: translate(-50%, 62%); padding: calc(var(--u) * 2) calc(var(--u) * 10); font-size: var(--f13); font-weight: 900; line-height: 1.25; white-space: nowrap; }\n.mqx .mx-rs.t { border: 1px solid transparent; border-image: url(masq/img/plate.webp?v=512a8bcd) 30 72 fill / calc(var(--u) * 8) calc(var(--u) * 16); padding: calc(var(--u) * 2) calc(var(--u) * 16); color: var(--ink); }\n.mqx .mx-rs.l { border: 1px solid #e0607e; border-radius: 4px; background: #4d1427; color: #ffe0e8; }\n.mqx.ph .mx-seat.lx .mx-rs { left: 0; transform: translate(0, 62%); } .mqx.ph .mx-seat.rx .mx-rs { left: auto; right: 0; transform: translate(0, 62%); } /* 手機靠邊的框：說明往內對齊，不出畫面 */\n/* 其他狀態的標籤：紫色絲綢（不，我才是…！） */\n.mqx .mx-tg.pu { border-image: url(masq/img/btn.webp?v=512a8bcd) 40 44 fill / calc(var(--u) * 7) calc(var(--u) * 9); color: #fff6ea; text-shadow: 0 1px 2px #2a0a33; }\n\n/* ── 台上：宣告的人、翻開的結果、正在用能力的人 ── */\n.mqx .bx > .mx-stg { z-index: 2; }\n.mqx .mx-stg { display: flex; align-items: center; gap: calc(var(--u) * 12); width: calc(var(--u) * 344); min-height: calc(var(--u) * 76); border: 2px solid transparent; border-image: url(masq/img/frame-on.webp?v=512a8bcd) 100 fill / calc(var(--u) * 22); padding: calc(var(--u) * 14) calc(var(--u) * 16) calc(var(--u) * 10); filter: drop-shadow(0 0 8px rgba(255, 205, 110, .45)) drop-shadow(0 3px 6px rgba(10, 2, 10, .55)); }\n.mqx .mx-stg .mx-av { width: calc(var(--u) * 52); height: calc(var(--u) * 52); } .mqx .mx-stg .cw { position: relative; display: block; flex: none; } .mqx .mx-stg .mx-cd { width: calc(var(--u) * 38); height: calc(var(--u) * 52); }\n.mqx .mx-stg .tx { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: calc(var(--u) * 2); }\n.mqx .mx-stg h2 { font-size: var(--f24); line-height: 1.15; color: #ffe9b0; text-shadow: 0 0 10px rgba(255, 210, 120, .35); }\n.mqx .mx-stg p { display: flex; align-items: center; gap: .35em; font-size: var(--f13); line-height: 1.3; color: var(--soft); } .mqx .mx-stg p .hd { width: calc(var(--u) * 20); height: calc(var(--u) * 20); flex: none; border: 1px solid #b48a4e; }\n.mqx .mx-stg .mx-cn { align-self: flex-start; } .mqx .mx-stg .r1 { display: flex; align-items: baseline; justify-content: space-between; gap: calc(var(--u) * 8); } .mqx .mx-stg .r1 .mx-cn { align-self: center; }\n.mqx .mx-stg p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; } .mqx.dk .mx-stg p { -webkit-line-clamp: 3; } .mqx .mx-stg.cl p { display: flex; }\n.mqx .mx-stg .mx-rs { white-space: normal; text-align: center; width: max-content; max-width: 92%; }\n.mqx .sm .mx-stg { min-height: calc(var(--u) * 64); padding-top: calc(var(--u) * 10); padding-bottom: calc(var(--u) * 8); }\n\n/* ── 開場：中間放大的倒數 ── */\n.mqx .mx-court.cd { gap: 0; } .mqx .mx-court.cd p { font-size: var(--f15); } .mqx .mx-court .mx-big { display: block; font-size: max(40px, calc(var(--u) * 46)); line-height: 1; color: #ffe39d; font-variant-numeric: lining-nums tabular-nums; text-shadow: 0 0 14px rgba(255, 200, 100, .55), 0 2px 3px #150714; }\n\n/* ── 下方：問句、兩個大按鈕和燭台倒數 ── */\n.mqx .mx-q { font-size: var(--f17); line-height: 1.35; text-align: center; color: #ffe7b8; } .mqx .mx-q b { color: #fff3d6; } .mqx .mx-q.rs { font-size: var(--f20); }\n.mqx .mx-acts.dc { grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: calc(var(--u) * 12); } .mqx .mx-acts.dc .bs { display: grid; gap: calc(var(--u) * 8); }\n.mqx .mx-acts.dc .mx-b, .mqx .mx-acts.dc .mx-b2 { min-height: max(44px, calc(var(--u) * 50)); font-size: var(--f20); } .mqx .mx-acts .mx-b2 .li { width: 1.15em; height: 1.15em; color: var(--gold); }\n.mqx .mx-dl { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; flex: none; width: calc(var(--u) * 72); height: calc(var(--u) * 72); margin-top: calc(var(--u) * 14); }\n.mqx .mx-dl svg { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); } .mqx .mx-dl .tr { fill: #1d0b1f; stroke: #6a4a2a; stroke-width: 3; } .mqx .mx-dl .pr { fill: none; stroke: #ecc985; stroke-width: 3.5; stroke-linecap: round; }\n.mqx .mx-dl .cd { position: absolute; left: 50%; top: calc(var(--u) * -22); width: calc(var(--u) * 10); height: calc(var(--u) * 26); transform: translateX(-50%); object-fit: contain; filter: drop-shadow(0 0 5px rgba(255, 210, 120, .75)); }\n.mqx .mx-dl b { position: relative; font-size: max(22px, calc(var(--u) * 28)); line-height: 1; color: #fff1d6; font-variant-numeric: lining-nums tabular-nums; } .mqx .mx-dl small { position: relative; color: var(--gold); line-height: 1.1; } .mqx .mx-dl.low b { color: #ffc7d3; } .mqx .mx-dl.low .pr { stroke: #e0607e; }\n.mqx .mx-acts.two .mx-b, .mqx .mx-acts.one .mx-b { font-size: var(--f17); } .mqx .mx-acts .mx-b .nw + .nw { font-size: var(--f15); }\n\n/* ── 開場介紹、最後排名：置中的金框面板 ── */\n.mqx.mx-app.mx-in, .mqx.mx-app.mx-end { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: calc(var(--u) * 14); overflow: auto; padding: calc(var(--u) * 24 + env(safe-area-inset-top)) calc(var(--u) * 14) calc(var(--u) * 18 + env(safe-area-inset-bottom)); }\n.mqx .mx-im, .mqx .mx-rk { margin: auto 0 0; display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 12); width: min(100%, 520px); border: 2px solid transparent; border-image: url(masq/img/panel.webp?v=512a8bcd) 100 fill / calc(var(--u) * 30); padding: calc(var(--u) * 30) calc(var(--u) * 20) calc(var(--u) * 22); text-align: center; filter: drop-shadow(0 6px 14px rgba(0, 0, 0, .5)); }\n.mqx .mx-im .lg2 { width: calc(var(--u) * 84); height: auto; filter: drop-shadow(0 0 12px rgba(255, 200, 110, .35)); } .mqx .mx-im .su { font-size: var(--f20); line-height: 1.45; color: #ffe7b8; }\n.mqx .rd1 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: calc(var(--u) * 8); width: 100%; } .mqx .rd1 li { position: relative; display: flex; align-items: center; gap: calc(var(--u) * 10); min-height: 48px; border: 1px solid transparent; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 9) calc(var(--u) * 11); padding: calc(var(--u) * 5) calc(var(--u) * 10) calc(var(--u) * 5) calc(var(--u) * 6); text-align: left; }\n.mqx .rd1 .mx-av { width: calc(var(--u) * 38); height: calc(var(--u) * 38); } .mqx .rd1 .w { display: flex; flex-direction: column; min-width: 0; } .mqx .rd1 .w b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .mqx .rd1 .w small { color: var(--soft); } .mqx .rd1 li.ok .w small { color: #ffe39d; } .mqx .rd1 .ck { right: calc(var(--u) * 6); top: 50%; transform: translateY(-50%); }\n.mqx .mx-im > .mx-b { width: min(100%, 320px); min-height: max(48px, calc(var(--u) * 54)); } .mqx .cd2 { font-size: var(--f13); color: var(--soft); } .mqx .cd2 b { color: #ffe39d; font-size: var(--f17); }\n.mqx .if { margin-bottom: auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: calc(var(--u) * 10); color: var(--soft); } .mqx .if span { margin-right: calc(var(--u) * 6); }\n.mqx .mx-end .mx-rk { margin: auto 0; } .mqx .mx-rk .cw2 { width: calc(var(--u) * 64); height: auto; margin-bottom: calc(var(--u) * -4); filter: drop-shadow(0 0 12px rgba(255, 200, 110, .45)); } .mqx .mx-rk h2.w { font-size: var(--f24); color: #ffe39d; } .mqx .mx-rk .why2 { color: var(--soft); }\n.mqx .rks { display: grid; gap: calc(var(--u) * 5); width: 100%; } .mqx .rks li { display: flex; align-items: center; gap: calc(var(--u) * 10); min-height: 46px; border: 1px solid transparent; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 9) calc(var(--u) * 11); padding: calc(var(--u) * 5) calc(var(--u) * 14) calc(var(--u) * 5) calc(var(--u) * 10); text-align: left; }\n.mqx .rks li.fst { border-image-source: url(masq/img/frame-on.webp?v=512a8bcd); border-image-slice: 100 fill; border-image-width: calc(var(--u) * 14); filter: drop-shadow(0 0 7px rgba(255, 205, 110, .5)); }\n.mqx .rks .plc { width: 1.6em; text-align: center; font-size: var(--f20); color: var(--gold); } .mqx .rks .mx-av { width: calc(var(--u) * 34); height: calc(var(--u) * 34); } .mqx .rks .nm { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--f17); }\n.mqx .mx-rk .bs { display: grid; gap: calc(var(--u) * 10); width: min(100%, 360px); } .mqx .mx-rk .bs .mx-b { min-height: max(48px, calc(var(--u) * 54)); }\n\n.mqx.ph .mx-im.big .lg2, .mqx.ph .mx-rk.big .cw2 { display: none; } .mqx.ph .mx-rk .bs { grid-template-columns: 1fr 1fr; width: 100%; } .mqx.ph .mx-rk .bs .mx-b, .mqx.ph .mx-rk .bs .mx-b2 { font-size: var(--f17); padding: 0 calc(var(--u) * 8); }\n.mqx.ph .mx-rk.big { gap: calc(var(--u) * 8); padding-top: calc(var(--u) * 24); } .mqx.ph .mx-rk.big .why2 { display: none; } .mqx.ph .mx-rk.big .rks li { min-height: 44px; padding-top: 0; padding-bottom: 0; }\n/* ── 電腦：上方標題列，左邊是舞池，右邊是這場的面具與能力，下方是我的記憶和三個按鈕 ── */\n@media (min-width: 1000px) and (min-height: 560px) {\n  .mqx.mx-app.dk { display: grid; grid-template-columns: minmax(0, 1fr) calc(var(--u) * 330); grid-template-rows: auto minmax(0, 1fr) auto; background-image: url(masq/img/bg-desk.webp?v=512a8bcd); background-position: 50% 30%; }\n  .mqx.dk .mx-hd { grid-column: 1 / 3; height: calc(var(--u) * 100); gap: calc(var(--u) * 18); padding: calc(var(--u) * 14) calc(var(--u) * 40) 0 calc(var(--u) * 40); }\n  .mqx.dk .mx-tt { height: calc(var(--u) * 58); font-size: calc(var(--u) * 34); padding: 0 calc(var(--u) * 24); border-image-width: calc(var(--u) * 13) calc(var(--u) * 15); } .mqx.dk .mx-tt .cr { width: calc(var(--u) * 84); height: calc(var(--u) * 20); top: calc(var(--u) * -16); }\n  .mqx.dk .mx-rd { font-size: var(--f24); }\n  .mqx.dk .mx-hd .mx-now { position: absolute; left: 50%; top: calc(var(--u) * 50 + var(--u) * 7); transform: translate(-50%, -50%); min-height: calc(var(--u) * 64); gap: calc(var(--u) * 14); padding: 0 calc(var(--u) * 30); font-size: calc(var(--u) * 34); border-image-width: calc(var(--u) * 14) calc(var(--u) * 16); } .mqx.dk .mx-ck .cd { width: calc(var(--u) * 12); height: calc(var(--u) * 36); }\n  .mqx.dk .mx-mn { min-height: max(44px, calc(var(--u) * 48)); font-size: var(--f20); padding: 0 calc(var(--u) * 14) 0 calc(var(--u) * 20); } .mqx.dk .mx-mn .bi { width: calc(var(--u) * 26); }\n  .mqx.dk .mx-tb { grid-column: 1; grid-row: 2; } .mqx.dk .mx-tb .bx { width: calc(var(--u) * 944); height: calc(var(--u) * 510); }\n  .mqx.dk .mx-seat { width: calc(var(--u) * 224); column-gap: calc(var(--u) * 14); row-gap: calc(var(--u) * 4); padding: calc(var(--u) * 12) calc(var(--u) * 16) calc(var(--u) * 7); border-image-width: calc(var(--u) * 30); }\n  .mqx.dk .mx-seat .mx-av { width: calc(var(--u) * 84); height: calc(var(--u) * 84); padding: calc(var(--u) * 3); } .mqx.dk .mx-seat .mx-cd { width: calc(var(--u) * 62); height: calc(var(--u) * 84); }\n  .mqx.dk .mx-seat .nm { font-size: var(--f20); } .mqx.dk .mx-cn { font-size: var(--f17); } .mqx.dk .mx-cn b { font-size: var(--f24); } .mqx.dk .mx-cn small { font-size: var(--f15); }\n  .mqx.dk .mx-tg { min-height: calc(var(--u) * 30); font-size: var(--f17); padding: 0 calc(var(--u) * 14); } .mqx.dk .mx-tg.gd { border-image-width: calc(var(--u) * 10) calc(var(--u) * 22); padding: 0 calc(var(--u) * 24); } .mqx.dk .mx-seat .cr { width: calc(var(--u) * 84); height: calc(var(--u) * 17); top: calc(var(--u) * -32); }\n  .mqx.dk .cmp .mx-seat:not(.me) { padding: calc(var(--u) * 10) calc(var(--u) * 16); column-gap: calc(var(--u) * 14); } .mqx.dk .cmp .mx-seat:not(.me) .mx-av { width: calc(var(--u) * 66); height: calc(var(--u) * 66); }\n  .mqx.dk .mx-court { gap: calc(var(--u) * 4); } .mqx.dk .mx-court .ch { width: calc(var(--u) * 94); } .mqx.dk .mx-court p { font-size: var(--f17); } .mqx.dk .mx-court p.n { font-size: var(--f20); } .mqx.dk .mx-court b { font-size: var(--f24); }\n  .mqx.dk .mx-mid .mm { gap: calc(var(--u) * 10); } .mqx.dk .mx-mc .mx-cd { width: calc(var(--u) * 70); height: calc(var(--u) * 95); } .mqx.dk .mx-mc small { font-size: var(--f15); color: var(--soft); text-shadow: 0 1px 3px #150714; white-space: nowrap; }\n  .mqx.dk .mx-ev, .mqx.dk .evc .mx-ev { width: calc(var(--u) * 224); border-width: 1px; border-image: url(masq/img/label.webp?v=512a8bcd) 40 48 fill / calc(var(--u) * 11) calc(var(--u) * 13); padding: calc(var(--u) * 10) calc(var(--u) * 16); } .mqx.dk .mx-ev small, .mqx.dk .mx-ev p { font-size: var(--f17); }\n  .mqx.dk .mx-bt { grid-column: 1; grid-row: 3; flex-direction: row; align-items: center; gap: calc(var(--u) * 22); height: calc(var(--u) * 94); padding: 0 calc(var(--u) * 26) 0 calc(var(--u) * 36); }\n  .mqx.dk .mx-mm { flex: 0 0 calc(var(--u) * 236); flex-direction: column; align-items: stretch; justify-content: center; gap: calc(var(--u) * 6); text-align: left; }\n  .mqx.dk .mx-mm h3 { display: flex; align-items: center; gap: calc(var(--u) * 10); font-size: var(--f20); color: #ffe7b0; } .mqx.dk .mx-mm h3::after { content: \"\"; flex: 1; height: 1px; background: linear-gradient(90deg, #b48a4e, rgba(180, 138, 78, 0)); }\n  .mqx.dk .mx-mm p { display: flex; align-items: center; gap: calc(var(--u) * 10); font-size: var(--f17); color: var(--soft); } .mqx.dk .mx-mm .hf { width: calc(var(--u) * 36); height: calc(var(--u) * 36); } .mqx.dk .mx-mm em { margin-top: calc(var(--u) * -4); }\n  .mqx.dk .mx-bt .sep { flex: none; width: 1px; height: calc(var(--u) * 64); background: linear-gradient(180deg, rgba(180, 138, 78, 0), #b48a4e 30%, #b48a4e 70%, rgba(180, 138, 78, 0)); }\n  .mqx.dk .mx-ac { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: calc(var(--u) * 4); } .mqx.dk .mx-acts.three { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: calc(var(--u) * 22); } .mqx.dk .mx-acts.sw { grid-template-columns: 1fr 1fr calc(var(--u) * 130); gap: calc(var(--u) * 14); }\n  .mqx.dk .mx-acts .mx-b { min-height: max(44px, calc(var(--u) * 60)); font-size: var(--f24); padding: calc(var(--u) * 4) calc(var(--u) * 16); } .mqx.dk .mx-acts .mx-b .bi { width: calc(var(--u) * 34); height: calc(var(--u) * 32); } .mqx.dk .mx-acts.sw .mx-b { font-size: var(--f20); }\n  .mqx.dk .mx-acts .mx-b .why { display: block; } .mqx.dk .mx-acts .mx-b:has(.why) { flex-wrap: wrap; column-gap: calc(var(--u) * 8); row-gap: 0; } .mqx.dk .mx-acts .mx-b .why { flex-basis: 100%; }\n  .mqx.dk .mx-acts .mx-b2 { min-height: max(44px, calc(var(--u) * 60)); font-size: var(--f20); }\n  .mqx.dk .mx-sd { grid-column: 2; grid-row: 2 / 4; display: flex; flex-direction: column; gap: calc(var(--u) * 8); min-height: 0; margin: calc(var(--u) * 14) calc(var(--u) * 20) calc(var(--u) * 22) 0; border: 2px solid transparent; border-image: url(masq/img/panel.webp?v=512a8bcd) 100 fill / calc(var(--u) * 34); padding: calc(var(--u) * 24) calc(var(--u) * 20) calc(var(--u) * 16); filter: drop-shadow(0 4px 10px rgba(0, 0, 0, .45)); }\n  .mqx.dk .mx-sd .mx-ls { flex: 1 1 auto; min-height: 0; overflow: auto; }\n  .mqx.dk .mx-sd .mx-ls.many li { padding: calc(var(--u) * 5) 0; align-items: flex-start; } .mqx.dk .mx-sd .mx-ls.many .hf { width: calc(var(--u) * 38); height: calc(var(--u) * 38); } .mqx.dk .mx-sd .mx-ls.many b { display: inline; font-size: var(--f17); margin-right: .4em; } .mqx.dk .mx-sd .mx-ls.many p { display: inline; } /* 7、8 種面具：名稱和能力接在同一段 */ .mqx.dk .mx-sd .mx-ls li { padding: calc(var(--u) * 8) 0; gap: calc(var(--u) * 10); } .mqx.dk .mx-sd .mx-ls .hf { width: calc(var(--u) * 50); height: calc(var(--u) * 50); } .mqx.dk .mx-sd .mx-ls b { font-size: var(--f20); } .mqx.dk .mx-sd .mx-ls p { font-size: var(--f15); line-height: 1.3; }\n  .mqx.mx-app.dk.mx-in, .mqx.mx-app.dk.mx-end { display: flex; } .mqx.dk .rd1 { grid-template-columns: repeat(4, minmax(0, 1fr)); } .mqx.dk .mx-im { width: min(100%, calc(var(--u) * 760)); } .mqx.dk .mx-rk { width: min(100%, calc(var(--u) * 620)); } .mqx.dk .mx-im, .mqx.dk .mx-rk { padding: calc(var(--u) * 40) calc(var(--u) * 40) calc(var(--u) * 30); } .mqx.dk .mx-rk .bs { grid-template-columns: 1fr 1fr; width: calc(var(--u) * 520); }\n  .mqx.dk .mx-rk.two { width: min(100%, calc(var(--u) * 820)); } .mqx.dk .mx-rk.two .rks { grid-template-columns: 1fr 1fr; grid-template-rows: repeat(4, auto); grid-auto-flow: column; column-gap: calc(var(--u) * 14); } /* 7、8 人：排名分兩欄 */\n  .mqx.dk .rd1 .w b, .mqx.dk .rks .nm { font-size: var(--f20); } .mqx.dk .mx-im .su { font-size: var(--f24); } .mqx.dk .mx-im .lg2 { width: calc(var(--u) * 140); }\n  .mqx.dk .mx-stg { width: calc(var(--u) * 410); min-height: calc(var(--u) * 116); gap: calc(var(--u) * 16); padding: calc(var(--u) * 20) calc(var(--u) * 24) calc(var(--u) * 14); border-image-width: calc(var(--u) * 30); }\n  .mqx.dk .mx-stg .mx-av { width: calc(var(--u) * 84); height: calc(var(--u) * 84); padding: calc(var(--u) * 3); } .mqx.dk .mx-stg .mx-cd { width: calc(var(--u) * 62); height: calc(var(--u) * 84); } .mqx.dk .mx-stg h2 { font-size: calc(var(--u) * 32); } .mqx.dk .mx-stg p { font-size: var(--f15); } .mqx.dk .mx-stg p .hd { width: calc(var(--u) * 28); height: calc(var(--u) * 28); }\n  .mqx.dk .mx-rs { font-size: var(--f15); } .mqx.dk .cmp .mx-seat.fu:not(.me) { grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: \"av nm cd\" \"av cn cd\"; } .mqx.dk .cmp .mx-seat.fu:not(.me) .mx-av { display: block; } .mqx.dk .cmp .mx-seat.fu:not(.me) .mx-cd { width: calc(var(--u) * 50); height: calc(var(--u) * 68); }\n  .mqx.dk .mx-court .mx-big { font-size: calc(var(--u) * 84); } .mqx.dk .mx-court.cd p { font-size: var(--f20); }\n  .mqx.dk .mx-q { font-size: var(--f17); text-align: left; } .mqx.dk .mx-acts.two, .mqx.dk .mx-acts.dc .bs { grid-template-columns: 1fr 1fr; gap: calc(var(--u) * 16); } .mqx.dk .mx-acts.one { grid-template-columns: minmax(0, calc(var(--u) * 560)); }\n  .mqx.dk .mx-acts.dc .mx-b, .mqx.dk .mx-acts.dc .mx-b2 { min-height: max(44px, calc(var(--u) * 54)); } .mqx.dk .mx-dl { margin-top: 0; width: calc(var(--u) * 64); height: calc(var(--u) * 64); } .mqx.dk .mx-dl .cd { display: none; } .mqx.dk .mx-acts .mx-b2.off, .mqx.dk .mx-acts.wt .mx-b { min-height: max(44px, calc(var(--u) * 60)); }\n  .mqx.dk .mx-acts.two .mx-b, .mqx.dk .mx-acts.one .mx-b { font-size: var(--f20); min-height: max(44px, calc(var(--u) * 56)); }\n  .mqx.mx-ly { align-items: center; } .mqx .mx-dg { width: min(calc(var(--u) * 540), 92vw); max-height: min(86dvh, calc(var(--u) * 640)); padding: calc(var(--u) * 24); }\n}\n\n/* 最後幾輪上方會多一條 38px 的提示條（src/endgame-ui.js 的 #egBar，body 掛 eg-active）：整頁高度和比例尺都扣掉那一條 */\nbody.eg-active .mqx.mx-app { height: calc(100vh - 38px); height: calc(100dvh - 38px); }\nbody.eg-active .mqx { --u: clamp(.88px, min(100vw / 390, (100dvh - 38px) / 664), 1.62px); }\n@media (min-width: 1000px) and (min-height: 560px) { body.eg-active .mqx { --u: clamp(.78px, min(100vw / 1280, (100dvh - 38px) / 720), 1.75px); } }\n@media (prefers-reduced-motion: reduce) { .mqx *, .mqx *::before, .mqx *::after { transition: none !important; animation: none !important; } }\n");
// 由 tools/masq_art.py 產生，不要手動改。面具人物的圖檔名稱用內容雜湊，看不出是誰；f 是牌面大圖、h 是小頭像
window.MQ_ART = {
  cheat: { f: "m-ffbcc896f2", h: "h-1343e7b520" },
  inquisitor: { f: "m-3048969518", h: "h-854a5261b3" },
  widow: { f: "m-3f8a063d63", h: "h-ae4282fc2c" },
  peasant: { f: "m-26c9518f9d", h: "h-4914ea0b0f" },
  thief: { f: "m-31cd9a45d6", h: "h-fc96264e1b" },
  witch: { f: "m-6415cf87ce", h: "h-05af5f2e39" },
  spy: { f: "m-1af1600c0e", h: "h-b1c9c9fda3" },
  fool: { f: "m-351b2c6093", h: "h-2e0c453409" },
  king: { f: "m-c584117dac", h: "h-5f74349901" },
  queen: { f: "m-36e45c2fdf", h: "h-375b9b7b02" },
  judge: { f: "m-19dcae5352", h: "h-c5f32b7c56" },
  bishop: { f: "m-c5a2d99a35", h: "h-10f9aefb94" },
};

;
// 化妝舞會：遊戲畫面（深茄紫的燭光舞廳、紫色絲綢按鈕；和情書、璀璨寶石同一套宮廷風格）。主程式 app.js 透過 MK_VIEWS.masq 呼叫
// 從開場介紹、開場記面具、輪到某人、有人宣告、翻開面具、使用能力、審判官問話，到最後排名和再玩一次，都是這裡的整頁畫面（照電腦版和手機版的定案設計）
// 規則、倒數、權限都以房主的遊戲引擎為準（src/party.js 的 Room.modes.masq），這裡只負責顯示和送出 swap、look、announce、claim、ans
// 保密：開場結束後，別人的面具、中間的面具、我自己現在的面具都不在資料裡，這裡也不推測；畫面上只有「我最後看到自己是誰」（引擎給的 memo）
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  function S() { return U.S(); }
  function esc(x) { return U.esc(x); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 名字很長時，在標題、按鈕和「剛剛發生的事」裡縮短（中文 6 個字、英文 12 個字以內照原樣）
  function cut(n) { var w = 0, o = "", a = Array.from(String(n || "")), W = function (c) { return /[\x00-\xff]/.test(c) ? (/[A-Z@%]/.test(c) ? 1.5 : 1) : 2; }; if (a.reduce(function (t, c) { return t + W(c); }, 0) <= 12) return a.join(""); for (var i = 0; w + W(a[i]) <= 9; i++) { w += W(a[i]); o += a[i]; } return o + "…"; }
  function nick(id) { return esc(cut(ply(id).name || "？")); }
  function nm(id) { return id === S().me ? "我" : nick(id); }
  function slot(P, id) { var i = P.center.indexOf(id); return i >= 0 ? "中間第 " + (i + 1) + " 張" : nick(id); }
  // 遊戲送來的句子：自己的名字改成「我」，太長的名字縮短
  function say(t) {
    var L = S().players.map(function (p) { return { n: p.name, t: p.id === S().me ? "我" : cut(p.name) }; }).sort(function (a, b) { return b.n.length - a.n.length; });
    L.forEach(function (x, i) { t = t.split(x.n).join("\u0001" + i + "\u0002"); });
    return esc(t.replace(/\u0001(\d+)\u0002/g, function (m, i) { return L[i].t; })).replace(/([^\x00-\xff]) (?=[^\x00-\xff])/g, "$1");
  }
  function off(id) { var p = ply(id); return p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function A(n) { return "masq/img/" + n + ".webp?v=512a8bcd"; }
  function img(n, cls, alt) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="' + (alt || "") + '" draggable="false">'; }
  function head(k) { return window.MQ_ART && MQ_ART[k] ? img(MQ_ART[k].h, "hd") : '<i class="hd na"></i>'; } // 面具人物的小頭像（檔名看不出是誰）
  function phone() { return !(innerWidth >= 1000 && innerHeight >= 560); } // 和 masq.css 的 @media 一致
  function myTurn(P) { return S().status === "playing" && P.step === "turn" && P.turn === S().me; }
  function seated(P) { return P.order.indexOf(S().me) >= 0; }

  // ── 小零件 ──
  var IC = { close: "M6 6l12 12M18 6L6 18", lock: "M6.5 11h11v8.5h-11zM8.8 11V8a3.2 3.2 0 0 1 6.4 0v3", ok: "M4.5 12.5l5 5L19.5 7", prev: "M15 5l-7 7 7 7" };
  function ic(n) { return '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  // 八位舞會賓客：跟著人走（房號加玩家），同一間房裡從開場到再玩一次都是同一位；撞到就換下一位，所以同一局不會重複
  function guests(ids) {
    return MK_AV.cast(ids.slice().sort(), [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return "g-" + i; }), function (id) {
      var t = "mq" + (S().code || "") + id, h = 11, i; for (i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) % 10007; return h;
    }, { mq: 0 });
  }
  function gimg(g) { return g.charAt(0) === "@" ? '<img src="' + MK_AV.url(g.slice(1)) + '" alt="" draggable="false">' : img(g); }
  function avatar(P, id) { var g = guests(P.order)[id], w = (S().endGameState && S().endGameState.threats || []).indexOf(id) >= 0; return '<span class="mx-av' + (w ? " eg-glow" : "") + '" aria-hidden="true">' + (g ? gimg(g) : "") + "</span>"; }
  function backCard(cls) { return '<span class="mx-cd ' + (cls || "") + '" role="img" aria-label="蓋著的面具">' + img("back") + "</span>"; }
  function coins(P, id) {
    var c = P.coins[id] || 0, hi = c >= P.goal - 2, lo = c <= 2;
    return '<span class="mx-cn' + (hi ? " hi" : lo ? " lo" : "") + '" role="img" aria-label="' + c + " 枚金幣，目標 " + P.goal + ' 枚">' + img("coin") + "<b>" + c + '</b><small><i class="sl">／</i>' + P.goal + "</small></span>";
  }
  function warn(P, id) { var c = P.coins[id] || 0; return c >= P.goal - 2 ? '<span class="mx-tg y">快到 ' + P.goal + " 枚</span>" : c <= 2 ? '<span class="mx-tg r">只剩 ' + c + " 枚</span>" : ""; }
  function title(t) { return '<h2 class="mx-tt2"><i></i><span>' + t + "</span><i></i></h2>"; }
  // 蓋著的面具、翻開的面具（金色牌框疊在面具人物上，下面寫名稱）
  function faceCard(k, cls) { var m = MQ_MASKS_P && MQ_MASKS_P[k]; return '<span class="mx-cd fc ' + (cls || "") + '">' + (window.MQ_ART && MQ_ART[k] ? img(MQ_ART[k].f, "ch", m ? m.n : "") : "") + img("front", "fr") + (m ? "<em>" + esc(m.n) + "</em>" : "") + "</span>"; }
  var MQ_MASKS_P = null; // 這一局的面具資料（名稱、能力），每次畫面更新時從 P.masks 拿

  // ── 倒數：「輪到你 🕯 00:45」；要自己決定時另外有圓形的燭台倒數 ──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function mmss(s) { return (s < 600 ? "0" : "") + Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
  function clock() {
    var end = S().timerEndsAt; if (!end) return "";
    var s = secs(end);
    return '<span class="mx-ck' + (s <= 10 ? " low" : "") + '" role="timer" aria-label="剩餘 ' + s + ' 秒">' + img("candle", "cd") + '<b data-mx-clk="' + end + '">' + mmss(s) + "</b></span>";
  }
  function dial(total) {
    var end = S().timerEndsAt; if (!end) return "";
    var s = secs(end), f = Math.max(0, Math.min(1, s / total));
    return '<span class="mx-dl' + (s <= 5 ? " low" : "") + '" role="timer" aria-label="剩餘 ' + s + ' 秒">' + img("candle", "cd") + '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="tr" cx="24" cy="24" r="20.5"/><circle class="pr" cx="24" cy="24" r="20.5" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + (100 - f * 100).toFixed(1) + '" data-mx-ring="' + end + "|" + total + '"/></svg><b data-mx-sec="' + end + '">' + s + "</b><small>秒</small></span>";
  }
  function big() { var end = S().timerEndsAt; return end ? '<b class="mx-big" data-mx-sec="' + end + '">' + secs(end) + "</b>" : ""; }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".mqx [data-mx-clk]").forEach(function (el) { var s = secs(+el.getAttribute("data-mx-clk")), t = mmss(s); if (el.textContent !== t) { el.textContent = t; var c = el.closest(".mx-ck"); if (c) { c.classList.toggle("low", s <= 10); c.setAttribute("aria-label", "剩餘 " + s + " 秒"); } } });
    document.querySelectorAll(".mqx [data-mx-sec]").forEach(function (el) { var t = String(secs(+el.getAttribute("data-mx-sec"))); if (el.textContent !== t) { el.textContent = t; var d = el.closest(".mx-dl"); if (d) { d.classList.toggle("low", +t <= 5); d.setAttribute("aria-label", "剩餘 " + t + " 秒"); } } });
    document.querySelectorAll(".mqx [data-mx-ring]").forEach(function (el) { var a = el.getAttribute("data-mx-ring").split("|"), f = Math.max(0, Math.min(1, (a[0] - U.now()) / 1000 / a[1])); el.setAttribute("stroke-dashoffset", (100 - f * 100).toFixed(1)); });
  }, 250);

  // ── 誰說過自己是誰：從這一局公開的紀錄找（「小滿：「我是皇后！」」），之後被換過面具就拿掉 ──
  function byName() { var o = {}; S().players.forEach(function (p) { o[p.name] = o[p.name] ? "?" : p.id; }); return o; }
  function idOf(B, n) { return B[n] && B[n] !== "?" ? B[n] : n && /^中間第 (\d) 張$/.test(n) ? "c" + (Number(n.match(/\d/)[0]) - 1) : null; }
  function swapPair(t) { // 「A 將自己和 B 的面具拿到桌下…」「把 A 和 B 的面具交換」「查看了自己和 B 的面具，然後交換」：回傳兩個名字
    var w = /^(.+?) 將自己和(.+)的面具拿到桌下/.exec(t); if (w) return [w[1], w[2]];
    w = /並把 (.+?) 和 (.+) 的面具交換（或假裝交換）$/.exec(t); if (w) return [w[1], w[2]];
    w = /：(.+?) 查看了自己和(.+)的面具，然後交換（或假裝交換）$/.exec(t); if (w) return [w[1], w[2]];
    return null;
  }
  function said(P) { // 回傳 { 玩家 id: "說自己是國王" 或 "翻開是皇后" }
    var L = S().log || [], out = {}, i, st = 0, B = byName();
    for (i = L.length - 1; i >= 0; i--) if (/^化妝舞會開始/.test(L[i].text)) { st = i; break; }
    L.slice(st).forEach(function (l) {
      var t = l.text, m = /^(.+)：「(?:不，)?我(?:才)?是(.+?)！」$/.exec(t), w = swapPair(t), r = /^所有玩家翻開面具：(.+)$/.exec(t), c = /^(.+) 說自己是(.+?)，翻開(?:確實是|卻是(.+?)，支付給)/.exec(t);
      if (m && idOf(B, m[1])) out[idOf(B, m[1])] = "說自己是" + m[2];
      if (r) r[1].split("、").forEach(function (x) { var k = /^(.+) 是(.+)$/.exec(x); if (k && idOf(B, k[1])) out[idOf(B, k[1])] = "翻開是" + k[2]; });
      if (c && idOf(B, c[1])) out[idOf(B, c[1])] = "翻開是" + (c[3] || c[2]);
      if (w) w.forEach(function (n) { var id = idOf(B, n); if (id) delete out[id]; });
    });
    return out;
  }

  // ── 現在這一步：誰在台上、可以點誰、哪些面具翻開 ──
  function phase(P) { return S().status === "ended" || P.step === "over" ? "end" : P.step; }
  function mine(P) { return S().status === "playing" && P.myAsk && P.ask && P.ask.pid === S().me ? P.myAsk : null; }
  function onStage(P) { var ph = phase(P); return ph === "claim" || ph === "reveal" ? P.claim && P.claim.by : ph === "ask" && P.ask ? P.ask.pid : null; }
  function picking(P) { // 可以點的人（或中間的面具），以及要選幾個
    var me = S().me, M = mine(P);
    if (myTurn(P) && mode === "swap") return { ids: P.order.filter(function (id) { return id !== me; }).concat(P.center), n: 1 };
    if (M && (M.kind === "bishop" || M.kind === "witch" || M.kind === "fool" || (M.kind === "spy" || M.kind === "inquisitor") && !M.target)) return { ids: M.choices.slice(), n: M.kind === "fool" ? 2 : 1 };
    return { ids: [], n: 0 };
  }
  function canPick(P, id) { return picking(P).ids.indexOf(id) >= 0; }
  function picked(id) { return picks.indexOf(id) >= 0; }
  function faces(P) { // 哪些位置要翻開：開場全部、翻開面具時宣告的人、間諜自己偷看到的兩張（只有間諜看得到）
    var f = {}, M = mine(P);
    if (P.step === "opening" && P.open) Object.keys(P.open).forEach(function (k) { f[k] = P.open[k]; });
    if (P.reveal && P.reveal.cards) Object.keys(P.reveal.cards).forEach(function (k) { f[k] = P.reveal.cards[k]; });
    if (M && M.kind === "spy" && M.seen && M.target) { f[S().me] = M.seen.mine; f[M.target] = M.seen.theirs; }
    return f;
  }

  // ── 玩家 ──
  function seat(P, id, pos, ctx) {
    var me = id === S().me, ph = phase(P), tn = ph === "turn" && P.turn === id, can = canPick(P, id), on = can && picked(id), o = off(id), my = me && myTurn(P);
    var C = P.claim, R = ph === "reveal" && P.reveal, fk = ctx.face[id], tag = "", res = "";
    if (on) tag = '<span class="mx-tg gd">' + ic("ok") + "已選</span>";
    else if (my) tag = '<span class="mx-tg gd">輪到你</span>';
    else if (tn) tag = '<span class="mx-tg gd">' + (o ? o + "，等時間到" : "正在行動") + "</span>";
    else if (ph === "claim" && C) {
      var nmM = esc(P.masks[C.mask].n);
      tag = C.claimers.indexOf(id) >= 0 ? '<span class="mx-tg pu">不，我才是' + nmM + "！</span>" : C.current === id ? '<span class="mx-tg gd">' + (me ? "輪到你決定" : "正在決定") + "</span>" : C.by === id ? "" : decided(P, id) ? '<span class="mx-tg o">' + ic("ok") + "不質疑</span>" : '<span class="mx-tg gd dim">等待決定</span>';
    } else if (R && R.cards[id]) {
      var tr = R.truth.indexOf(id) >= 0;
      res = '<span class="mx-rs ' + (tr ? "t" : "l") + '">' + (tr ? "說真話，使用" + esc(P.masks[R.mask].n) + "的能力" : R.confess ? "說錯，支付 4 枚金幣" : "說謊，支付 1 枚金幣") + "</span>";
    } else if (o) tag = '<span class="mx-tg o">' + o + "</span>";
    else if (ctx.said[id]) tag = '<span class="mx-tg gd">' + esc(ctx.said[id]) + "</span>";
    else tag = warn(P, id);
    var rv = R && R.cards[id] ? (R.truth.indexOf(id) >= 0 ? " tru" : " lie") : "";
    var col = +pos[0] < 150 ? " lx" : +pos[0] > 240 && +pos[0] < 400 ? " rx" : "";
    var cls = "mx-seat" + col + (me ? " me" : "") + (tn || my || (ph === "claim" && C && C.current === id) ? " on" : "") + (can ? " can" : "") + (on ? " sel" : "") + (tag ? " tg" : "") + rv + (fk ? " fu" : "") + (ctx.extra || ""), st = ' style="--x:' + pos[0] + ";--y:" + pos[1] + '"';
    var card = fk ? faceCard(fk) + (rv ? '<span class="sl2">' + img(rv === " tru" ? "seal-ok" : "seal-no", "", rv === " tru" ? "說真話" : "說謊") + "</span>" : "") : backCard();
    var body = (cls.indexOf(" on") >= 0 ? '<span class="cr" aria-hidden="true"></span>' : "") + tag + avatar(P, id) + '<span class="cw">' + card + "</span>" + '<b class="nm">' + (me ? "我" : esc(ply(id).name || "？")) + "</b>" + coins(P, id) + res;
    var lab = (me ? "我" : esc(ply(id).name || "？")) + "，" + (P.coins[id] || 0) + " 枚金幣" + (fk ? "，面具是" + esc(P.masks[fk].n) : "");
    return can ? '<button type="button" class="' + cls + '" id="mxs-' + P.order.indexOf(id) + '" data-slot="' + esc(id) + '" data-a="x.pick" data-id="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + lab + '"' + st + ">" + body + "</button>" : '<div class="' + cls + '" data-slot="' + esc(id) + '"' + st + ">" + body + "</div>";
  }
  function decided(P, id) { var C = P.claim, q = P.order.indexOf(C.by), n = P.order.length, cur = C.current ? (P.order.indexOf(C.current) - q + n) % n : n, mine = (P.order.indexOf(id) - q + n) % n; return mine > 0 && mine < cur; }
  function others(P, skip) { // 從我左手邊（下一位行動的人）開始，順時針排；台上的人不在桌邊
    var o = P.order, i = o.indexOf(S().me), l = i < 0 ? o.slice() : o.slice(i + 1).concat(o.slice(0, i));
    return l.filter(function (id) { return id !== skip; });
  }
  function center(P, pos, ph, ctx) {
    var one = ph || ctx.count || ctx.side; // 手機、開場、有人在台上：中間的面具共用一行說明，法院只寫一行
    var c = P.court, n = P.center.length, mids = P.center.map(function (id, i) {
      var can = canPick(P, id), on = can && picked(id), lab = one ? "" : "<small>第 " + (i + 1) + " 張</small>", fk = ctx.face[id], card = fk ? faceCard(fk) : backCard();
      return can ? '<button type="button" class="mx-mc' + (on ? " sel" : "") + '" id="mxc-' + i + '" data-slot="' + id + '" data-a="x.pick" data-id="' + id + '" aria-pressed="' + on + '" aria-label="中間第 ' + (i + 1) + ' 張面具">' + card + lab + (on ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</button>" : '<span class="mx-mc" data-slot="' + id + '">' + card + lab + "</span>";
    }).join("");
    var mid = n ? '<div class="mx-mid n' + n + '"' + (ph ? "" : ' style="--x:' + pos.mid[0] + ";--y:" + pos.mid[1] + '"') + '><span class="mm">' + mids + "</span>" + (one ? "<small>中間面具</small>" : "") + "</div>" : "";
    if (ctx.count) { // 開場：中間放大的倒數
      var cd = '<div class="mx-court cd"><p>記住面具！</p>' + big() + "<p>秒後蓋起來</p></div>";
      return ph ? '<div class="mx-ct' + (ctx.hz ? " hz" : "") + '" style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '">' + cd + mid + "</div>" : '<div class="mx-court cd" style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '"><p>記住面具！</p>' + big() + "<p>秒後蓋起來</p></div>" + mid;
    }
    var court = '<div class="mx-court" data-slot="court"' + (ph ? "" : ' style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '"') + ">" + (one ? "" : "<p>法院的金幣</p>") + img(c ? "court" : "court0", "ch") + "<p" + (one ? "" : ' class="n"') + ">" + (one ? "法院金幣：<b>" + c + "</b>" : "<b>" + c + "</b> 枚金幣") + "</p></div>";
    return ph ? '<div class="mx-ct' + (ctx.hz ? " hz" : "") + '" style="--x:' + pos.court[0] + ";--y:" + pos.court[1] + '">' + court + mid + "</div>" : court + mid;
  }
  // 座位的位置（設計圖的座標：手機在 390×360 的桌面、電腦在 944×510 的桌面，單位都是設計像素）
  // 我在最下面正中間；其他人從我左手邊開始順時針；右下角空著的位置放「剛剛發生的事」
  var PH = { LB: [70, 232], LM: [70, 138], LT: [98, 44], T: [195, 44], RT: [292, 44], RM: [320, 138], RB: [320, 232] };
  var PHC = { LB: [70, 268], LM: [70, 198], LT: [70, 128], L0: [70, 58], R0: [320, 58], RT: [320, 128], RM: [320, 198] }; // 7、8 人：精簡的框
  var DK = { LB: [151, 336], LM: [151, 240], LT: [151, 144], T: [472, 83], RT: [793, 144], RM: [793, 240], RB: [793, 336] };
  var DKC = { LB: [151, 378], LM: [151, 262], LT: [151, 146], T: [472, 70], RT: [793, 146], RM: [793, 262], RB: [793, 378] };
  function ring(k, ph) { // 輪到某人、開場：大家圍成一圈
    var S6 = (ph ? { 2: ["LT", "RT"], 3: ["LM", "T", "RM"], 4: ["LB", "LT", "RT", "RB"], 5: ["LB", "LM", "LT", "RT", "RM"], 6: ["LB", "LM", "LT", "RT", "RM", "RB"], 7: ["LB", "LM", "LT", "L0", "R0", "RT", "RM"] }
      : { 2: ["LM", "RM"], 3: ["LM", "T", "RM"], 4: ["LB", "LT", "RT", "RB"], 5: ["LB", "LT", "T", "RT", "RB"], 6: ["LB", "LM", "LT", "RT", "RM", "RB"], 7: ["LB", "LM", "LT", "T", "RT", "RM", "RB"] })[k] || [];
    var cmp = k >= 6, M = ph ? (k >= 7 ? PHC : PH) : cmp ? DKC : DK, o = { seats: S6.map(function (s) { return M[s]; }), cmp: cmp };
    if (ph) { o.me = [195, 314]; o.court = [195, { 2: 150, 3: 162, 4: 170, 5: 130 }[k] || 116]; o.ev = k === 4 ? [325, 138] : k >= 6 ? [195, 224] : [325, k === 2 ? 250 : 240]; o.evc = k >= 6; o.hz = k === 2; }
    else { o.me = [472, 430]; o.ev = [787, cmp ? 478 : 462]; o.court = [k === 2 ? 340 : k <= 4 ? 345 : 472, k <= 4 ? 250 : 240]; o.mid = [k === 2 ? 550 : 595, k <= 4 ? 250 : 240]; }
    return o;
  }
  function side(m, ph) { // 有人在台上（宣告、翻開、用能力）：台上那位在最上面，其他人分左右兩邊
    var L = Math.ceil(m / 2), R = m - L, cmp = m >= 5, o = { seats: [], cmp: cmp, stage: [ph ? 195 : 472, ph ? (m >= 7 ? 48 : 58) : 95], sm: ph && m >= 5 };
    // 左右兩排可以一路排到最下面（我在下方正中間，不會撞到）
    var ys = ph ? (m >= 7 ? [332, 262, 192, 122] : cmp ? [316, 224, 132] : L === 1 ? [200] : [264, 162]) : (m >= 7 ? [425, 318, 211, 104] : cmp ? [410, 280, 150] : L === 1 ? [240] : [336, 144]);
    var lx = ph ? 70 : 151, rx = ph ? 320 : 793;
    for (var i = 0; i < L; i++) o.seats.push([lx, ys[i]]);
    var ry = ys.slice(0, L).reverse(); if (R === 1 && L === 2 && !cmp) ry = [ph ? 200 : 240]; if (R < L && cmp) ry = ys.slice(0, R).reverse();
    for (i = 0; i < R; i++) o.seats.push([rx, ry[i]]);
    if (ph) { o.me = [195, 314]; o.court = [195, 185]; }
    else { o.me = [472, 430]; o.court = [330, 272]; o.mid = [566, 272]; }
    return o;
  }
  function table(P, ph, ctx) {
    var top = onStage(P), o = others(P, top), k = o.length, L = top ? side(k, ph) : ring(k, ph), h = "";
    if (top && !ph && !P.center.length) L.court = [472, 272];
    if (top && ph && P.center.length) L.court = [195, 196];
    o.forEach(function (id, i) { h += seat(P, id, (L.seats[i] || [195, 44]).map(String), ctx); });
    ctx.side = !!top; ctx.hz = !!L.hz; h += center(P, { court: L.court.map(String), mid: L.mid ? L.mid.map(String) : null }, ph, ctx);
    if (top) h += stage(P, L.stage, ctx);
    if (P.order.indexOf(S().me) >= 0 && top !== S().me) h += seat(P, S().me, L.me.map(String), ctx); // 我在台上時，下面不再放一次
    if (!top && P.last && phase(P) !== "opening") h += '<section class="mx-ev" style="--x:' + L.ev[0] + ";--y:" + L.ev[1] + '" aria-live="polite"><small>剛剛發生的事：</small><p>' + say(short(P.last.text)) + "</p></section>";
    return '<main class="mx-tb n' + k + (L.cmp ? " cmp" : "") + (L.evc ? " evc" : "") + (top ? " stg" : "") + (L.sm ? " sm" : "") + '" aria-label="舞會的桌子"><div class="bx">' + h + "</div></main>";
  }
  // 台上：宣告的人說了什麼、翻開的結果、誰在用能力
  function stage(P, pos, ctx) {
    var ph = phase(P), C = P.claim, id = onStage(P), me = id === S().me, who = me ? "我" : nick(id) + " ", st = ' style="--x:' + pos[0] + ";--y:" + pos[1] + '"', A = P.ask, inner = "";
    if (ph === "claim" && C) inner = '<span class="mx-tg gd">' + who + "宣告</span>" + avatar(P, id) + '<div class="tx"><h2>我是' + esc(P.masks[C.mask].n) + "</h2><p>" + head(C.mask).replace('class="hd"', 'class="hd mi"') + esc(P.masks[C.mask].n) + "能力：" + esc(P.masks[C.mask].d) + "</p></div>";
    else if (ph === "reveal" && C) {
      var fk = ctx.face[id], tr = P.reveal && P.reveal.truth.indexOf(id) >= 0;
      inner = '<span class="mx-tg ' + (tr ? "gd" : "r") + '">' + who + "（" + (fk ? esc(P.masks[fk].n) : "？") + "）</span>" + avatar(P, id) + '<span class="cw">' + (fk ? faceCard(fk) + '<span class="sl2">' + img(tr ? "seal-ok" : "seal-no") + "</span>" : backCard()) + '</span><div class="tx"><h2>' + (tr ? "說真話" : "說謊") + "</h2>" + coins(P, id) + '</div><span class="mx-rs ' + (tr ? "t" : "l") + '">' + (tr ? "真話：" + esc(P.masks[C.mask].d) : "說謊，支付 1 枚金幣至法院") + "</span>";
      return '<section class="mx-stg rv' + (tr ? " tru" : " lie") + '" data-slot="' + esc(id) + '"' + st + ">" + inner + "</section>";
    } else if (ph === "ask" && A) {
      var M = P.masks[A.mask], conf = A.kind === "confess";
      inner = '<span class="mx-tg gd">' + (conf ? who + "要說出自己的面具" : who + "使用" + esc(M.n) + "的能力") + "</span>" + avatar(P, id) + '<span class="cw">' + (ctx.face[id] ? faceCard(ctx.face[id]) : backCard()) + '</span><div class="tx"><div class="r1"><h2>' + (conf ? "審判官問話" : esc(M.n)) + "</h2>" + coins(P, id) + "</div><p>" + (conf ? "說錯時須支付 4 枚金幣給審判官" : esc(M.d)) + "</p></div>";
    }
    return '<section class="mx-stg' + (ph === "claim" ? " cl" : "") + '" data-slot="' + esc(id) + '"' + st + ">" + inner + "</section>";
  }

  // ── 剛剛發生的事、我的記憶 ──
  // 交換的句子比較長，畫面上改短一點（意思不變）：「A 將自己和 B 的面具拿到桌下，交換（或假裝交換）」→「A 和 B 交換（或假裝交換）了面具」
  function short(t) { return String(t || "").replace(/^(.+?) 將自己和(.+)的面具拿到桌下，交換（或假裝交換）$/, "$1 和 $2 交換（或假裝交換）了面具"); }
  function memo(P, ph) {
    var M = P.memo; if (!M || !P.masks[M.mask]) return "";
    var n = esc(P.masks[M.mask].n), warnT = M.fresh ? "" : '<em>' + img("i-alert") + "可能已被交換</em>", th = '<span class="hf">' + head(M.mask) + "</span>";
    if (ph) return '<section class="mx-mm' + (M.fresh ? "" : " old") + '" aria-label="我的記憶"><p>' + (M.fresh ? "<small>我的記憶：</small>" : "") + "<span>我最後看到自己是<b>" + n + "</b></span></p>" + th + warnT + "</section>";
    return '<section class="mx-mm' + (M.fresh ? "" : " old") + '" aria-label="我的記憶"><h3>我的記憶</h3><p><span>我最後看到自己是：<b>' + n + "</b></span>" + th + "</p>" + warnT + "</section>";
  }

  // ── 操作 ──
  function two(x, y) { return '<i class="nw">' + x + '</i><i class="nw">' + y + "</i>"; } // 按鈕放不下一行時，從括號前面換行
  function btn(id, a, v, label, on, extra) { return '<button type="button" class="mx-b' + (extra || "") + '" id="' + id + '" data-a="' + a + '"' + (v !== null ? ' data-v="' + v + '"' : "") + (on ? "" : " disabled") + "><span>" + label + "</span></button>"; }
  function waitBtn(t) { return '<div class="mx-acts wt"><button type="button" class="mx-b off" disabled><span>' + t + "</span></button></div>"; }
  function acts(P) {
    var lk = sent && sent === key, ph = phase(P), me = S().me, M = mine(P), C = P.claim, pk = picks.map(function (id) { return slot(P, id); });
    if (P.order.indexOf(me) < 0) return '<div class="mx-acts"><p class="mx-wt">你正在觀戰，無法進行操作。</p></div>';
    if (lk) return waitBtn("送出中…");
    if (ph === "opening") return '<p class="mx-lk">時間到時面具會蓋起來，之後只能依靠記憶</p>';
    if (ph === "settling") return waitBtn("結算中…");
    if (ph === "turn") {
      if (!myTurn(P)) return waitBtn("等待" + nick(P.turn) + "行動");
      if (mode === "swap") {
        var d = picks.length === 1, hint = d ? "" : '<small class="why">先點選一位玩家' + (P.center.length ? "或中間的面具" : "") + "</small>";
        return '<div class="mx-acts three sw"><button type="button" class="mx-b" id="mxb-real" data-a="x.swap" data-v="1"' + (d ? "" : " disabled") + "><span>" + (d ? two("和" + pk[0] + "交換面具", "（真的交換）") : "真的交換") + "</span>" + hint + '</button><button type="button" class="mx-b" id="mxb-fake" data-a="x.swap" data-v="0"' + (d ? "" : " disabled") + "><span>" + (d ? two("和" + pk[0] + "交換面具", "（假裝交換）") : "假裝交換") + "</span>" + hint + '</button><button type="button" class="mx-b2 bk" id="mxb-back" data-a="x.mode" data-v="">' + ic("prev") + "<span>返回</span></button></div>" +
          (d && !phone() ? '<p class="mx-lk">真的交換和假裝交換，在其他玩家眼中完全相同</p>' : "");
      }
      var must = P.mustSwap, why = '<small class="why">' + esc(P.swapWhy || "前 4 個回合只能交換") + "</small>"; // 前 4 回合，或面具剛翻開給大家看過
      return '<div class="mx-acts three"><button type="button" class="mx-b" id="mxb-swap" data-a="x.mode" data-v="swap">' + img("i-swap", "bi") + '<span>交換面具</span></button><button type="button" class="mx-b" id="mxb-look" data-a="x.look"' + (must ? " disabled" : "") + ">" + (must ? '<i class="bl">' + ic("lock") + "</i>" : img("i-peek", "bi")) + "<span>查看自己</span>" + (must ? why : "") + '</button><button type="button" class="mx-b" id="mxb-claim" data-a="x.mode" data-v="claim"' + (must ? " disabled" : "") + ">" + (must ? '<i class="bl">' + ic("lock") + "</i>" : img("i-claim", "bi")) + "<span>宣告身分</span>" + (must ? why : "") + "</button></div>";
    }
    if (ph === "claim" && C) {
      var n = esc(P.masks[C.mask].n);
      if (C.current === me) return (phone() ? '<p class="mx-q">輪到你決定：是否質疑？</p>' : "") + '<div class="mx-acts dc"><div class="bs"><button type="button" class="mx-b" id="mxb-yes" data-a="x.claim" data-v="1">' + img("i-claim", "bi") + "<span>不，我才是" + n + '！</span></button><button type="button" class="mx-b2" id="mxb-no" data-a="x.claim" data-v="0">' + ic("ok") + "<span>跳過</span></button></div>" + dial(12) + "</div>";
      return waitBtn(C.by === me ? "等待其他玩家決定是否質疑" : "等待" + nick(C.current) + "決定");
    }
    if (ph === "reveal") return '<p class="mx-q rs">' + revealLine(P) + "</p>" + waitBtn("即將繼續…");
    if (ph === "ask") {
      if (!M) return waitBtn(P.ask && P.ask.kind === "confess" ? "等待" + nick(P.ask.pid) + "說出自己的面具" : "等待" + nick(P.ask.pid) + "選擇");
      var hint2 = function (t) { return '<small class="why">' + t + "</small>"; }, one = picks.length === 1, k = M.kind;
      if (k === "bishop") return '<div class="mx-acts one">' + btn("mxb-ok", "x.ans", "", one ? "從" + pk[0] + "處搶奪 2 枚金幣" : "先點選一位金幣最多的玩家", one) + "</div>";
      if (k === "witch") return '<div class="mx-acts two">' + btn("mxb-ok", "x.ans", "", one ? two("和" + pk[0] + "交換全部金幣", "（你 " + P.coins[me] + " 枚，" + pk[0] + " " + P.coins[picks[0]] + " 枚）") : "先點選一位玩家", one) + '<button type="button" class="mx-b2" id="mxb-no" data-a="x.ans" data-v="none"><span>跳過</span></button></div>';
      if (k === "inquisitor") return '<div class="mx-acts one">' + btn("mxb-ok", "x.ans", "", one ? two("要" + pk[0] + "說出自己的面具", "（說錯時支付你 4 枚金幣）") : "先點選一位玩家", one) + "</div>";
      if (k === "spy" && !M.target) return '<div class="mx-acts one">' + btn("mxb-ok", "x.ans", "", one ? two("查看" + pk[0] + "的面具", "（也會看到自己的）") : "先點選一位玩家或中間的面具", one) + "</div>";
      if (k === "spy") { var t = slot(P, M.target); return '<p class="mx-q">你看到：自己是<b>' + esc(P.masks[M.seen.mine].n) + "</b>，" + t + "是<b>" + esc(P.masks[M.seen.theirs].n) + '</b></p><div class="mx-acts two">' + btn("mxb-real", "x.ans", "1", two("和" + t + "交換面具", "（真的交換）"), 1) + btn("mxb-fake", "x.ans", "0", two("和" + t + "交換面具", "（假裝交換）"), 1) + "</div>"; }
      if (k === "fool") { var ok2 = picks.length === 2, w = ok2 ? pk[0] + "和" + pk[1] : ""; return (ok2 ? "" : '<p class="mx-q">先點選兩位玩家（你已取得 1 枚金幣）</p>') + '<div class="mx-acts two">' + btn("mxb-real", "x.ans", "1", ok2 ? two("交換" + w + "的面具", "（真的交換）") : "真的交換", ok2) + btn("mxb-fake", "x.ans", "0", ok2 ? two("交換" + w + "的面具", "（假裝交換）") : "假裝交換", ok2) + "</div>"; }
      if (k === "confess") return '<p class="mx-q">審判官要求你說出自己的面具，說錯時須支付 4 枚金幣</p><div class="mx-acts one"><button type="button" class="mx-b" id="mxb-conf" data-a="x.sheet" data-v="confess">' + img("i-claim", "bi") + "<span>" + (conf ? "我要說：我是" + esc(P.masks[conf].n) : "選擇我的面具") + "</span></button></div>";
    }
    return "";
  }
  function revealLine(P) { // 「小陳真的是國王！阿福是皇后（說謊）」
    var R = P.reveal, C = P.claim; if (!R) return "";
    var t = R.truth.map(function (id) { return nm(id) + "真的是" + esc(P.masks[R.mask].n) + "！"; }).join(""), l = R.liars.map(function (id) { return nm(id) + "是" + esc(P.masks[R.cards[id]].n) + "（說謊）"; }).join("、");
    return t + (t && l ? "" : "") + l + (R.truth.length ? "" : "沒有人是" + esc(P.masks[R.mask].n) + "！");
  }
  function nowText(P) {
    var ph = phase(P), C = P.claim, me = S().me, A = P.ask;
    if (ph === "opening") return "記住面具！";
    if (ph === "settling") return "結算中";
    if (ph === "claim" && C) return C.current === me ? "輪到你決定" : C.by === me ? "等待其他玩家決定" : nick(C.by) + "宣告" + esc(P.masks[C.mask].n);
    if (ph === "reveal" && C) return "揭曉面具：誰是" + esc(P.masks[C.mask].n) + "？";
    if (ph === "ask" && A) return A.pid === me ? (A.kind === "confess" ? "說出你的面具" : "輪到你使用能力") : A.kind === "confess" ? "等待" + nick(A.pid) + "回答" : nick(A.pid) + "使用能力";
    if (!myTurn(P)) return "輪到" + nick(P.turn);
    if (mode === "swap") return picks.length ? "和" + slot(P, picks[0]) + "交換" : "選擇交換對象";
    return "輪到你";
  }
  function list(P) { // 這場的面具與能力：名稱和能力都從資料讀
    return '<ul class="mx-ls' + (P.uniq.length > 6 ? " many" : "") + '">' + P.uniq.map(function (k) { var n = P.setKeys.filter(function (x) { return x === k; }).length; return '<li><span class="hf">' + head(k) + "</span><div><b>" + esc(P.masks[k].n) + (n > 1 ? "<small>×" + n + "</small>" : "") + "</b><p>" + esc(P.masks[k].d) + "</p></div></li>"; }).join("") + "</ul>";
  }

  // ── 整頁 ──
  function header(P, ph) {
    var now = '<p class="mx-now' + (isMine(P) ? " my" : "") + '"><span>' + nowText(P) + "</span>" + (phase(P) === "reveal" || phase(P) === "settling" ? "" : clock()) + "</p>";
    return '<header class="mx-hd"><h1 class="mx-tt"><span class="cr" aria-hidden="true"></span><span>化妝舞會</span></h1><span class="mx-rd">' + esc(P.step === "opening" ? "開場" : P.progress || "") + "</span>" + (ph ? "" : now) +
      '<button type="button" class="mx-mn" id="mxb-menu" data-a="x.sheet" data-v="menu"><span>選單</span>' + img("i-menu", "bi") + "</button></header>" +
      (ph ? '<div class="mx-st">' + now + '<button type="button" class="mx-ab" id="mxb-list" data-a="x.sheet" data-v="masks"><span>面具能力</span>' + img("back", "bc") + "</button></div>" : "");
  }
  function isMine(P) { var C = P.claim; return myTurn(P) || !!mine(P) || (phase(P) === "claim" && C && C.current === S().me); }
  function playView(P) {
    var ph = phone(), ctx = { face: faces(P), said: said(P), count: P.step === "opening" };
    var bottom = '<section class="mx-bt">' + memo(P, ph) + (ph ? "" : '<i class="sep" aria-hidden="true"></i>') + '<div class="mx-ac">' + acts(P) + "</div></section>";
    var aside = ph ? "" : '<aside class="mx-sd" aria-label="本局的面具與能力">' + title("本局的面具與能力") + list(P) + "</aside>";
    return '<div class="mqx mx-app ' + (ph ? "ph" : "dk") + " p-" + phase(P) + (isMine(P) ? " my" : "") + (mode ? " m-" + mode : "") + '">' + header(P, ph) + table(P, ph, ctx) + bottom + aside + "</div>";
  }
  // 最後排名：金幣由多到少；房主可以再玩一次
  function endView(P) {
    var s = S(), host = s.hostId === s.me, ids = P.order.slice().sort(function (a, b) { return P.coins[b] - P.coins[a]; }), top = P.coins[ids[0]], win = ids.filter(function (id) { return P.coins[id] === top; });
    var h = win.length > 1 ? win.map(nm).join("、") + "並列最有錢！" : (win[0] === s.me ? "我" : nick(win[0])) + "贏得這場舞會！";
    var why = (s.log && s.log.length ? s.log[s.log.length - 1].text : "");
    return '<div class="mqx mx-app mx-end ' + (phone() ? "ph" : "dk") + '"><main class="mx-rk' + (ids.length >= 6 ? " big" : "") + (ids.length >= 7 ? " two" : "") + '"><h1 class="mx-tt"><span class="cr" aria-hidden="true"></span><span>最終排名</span></h1>' + img("crown", "cw2") + '<h2 class="w">' + h + "</h2>" + (why ? '<p class="why2">' + say(why) + "</p>" : "") +
      '<ol class="rks">' + ids.map(function (id) { var pl = 1 + ids.filter(function (x) { return P.coins[x] > P.coins[id]; }).length; return '<li class="' + (pl === 1 ? "fst" : "") + '" data-slot="' + esc(id) + '"><b class="plc">' + pl + "</b>" + avatar(P, id) + '<b class="nm">' + (id === s.me ? "我" : esc(ply(id).name || "？")) + "</b>" + coins(P, id) + "</li>"; }).join("") + "</ol>" +
      (host ? '<div class="bs"><button type="button" class="mx-b" id="mxf-again" data-a="again"><span>再玩一局</span></button><button type="button" class="mx-b2" id="mxf-room" data-a="restart"><span>返回房間</span></button></div>' : '<p class="mx-wt">等待房主選擇</p>') +
      '<button type="button" class="mx-b2 lg" data-a="x.sheet" data-v="log"><span>對局紀錄</span></button></main></div>';
  }
  // 開場介紹：一句話、準備好了
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ok = function (id) { return I.ready.indexOf(id) >= 0; }, rd = ok(s.me), R = (window.MK_RULES || {}).masq || {}, G = guests(s.players.map(function (p) { return p.id; }));
    var li = s.players.map(function (p) { var y = ok(p.id); return '<li class="' + (y ? "ok" : "") + '"><span class="mx-av" aria-hidden="true">' + (G[p.id] ? gimg(G[p.id]) : "") + "</span><span class=\"w\"><b>" + nm(p.id) + "</b><small>" + (y ? "已準備" : p.connected === false ? "離線" : "未準備") + "</small></span>" + (y ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</li>"; }).join("");
    return '<div class="mqx mx-app mx-in ' + (phone() ? "ph" : "dk") + '"><main class="mx-im' + (s.players.length >= 7 ? " big" : "") + '"><h1 class="mx-tt"><span class="cr" aria-hidden="true"></span><span>化妝舞會</span></h1>' + img("logo", "lg2") + '<p class="su">' + esc(R.intro || "戴上面具並互相交換，記住自己現在是誰。") + '</p><ul class="rd1 n' + s.players.length + '">' + li + "</ul>" +
      '<button type="button" class="mx-b" id="mxn-go" data-a="introReady"' + (rd ? " disabled" : "") + "><span>" + (rd ? "等待其他玩家" : "準備") + '</span></button>' + (I.wait || !s.timerEndsAt ? '<p class="cd2">畫面載入完成後開始</p>' : '<p class="cd2"><b data-mx-sec="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒後開始，全員準備後提前開始</p>") + '</main><footer class="if"><span>房號 ' + esc(s.code) + "</span>" + (host ? '<button type="button" class="mx-b2" data-a="introGo"><span>立即開始</span></button><button type="button" class="mx-b2" data-a="abortYes"><span>返回房間</span></button>' : '<button type="button" class="mx-b2" data-a="leave"><span>離開房間</span></button>') + "</footer></div>";
  }

  // ── 浮層：選單、面具能力、宣告、被審判官問話 ──
  function picker(P, kind) { // 宣告和回答審判官，都是從這場的面具裡選一個
    var cur = kind === "claim" ? ann : conf;
    return '<div class="mx-pk" role="radiogroup" aria-label="選擇一個面具">' + P.uniq.map(function (k) { var on = cur === k; return '<button type="button" class="mx-op' + (on ? " on" : "") + '" role="radio" aria-checked="' + on + '" data-a="x.' + (kind === "claim" ? "ann" : "conf") + '" data-v="' + k + '"><span class="hf">' + head(k) + "</span><span><b>" + esc(P.masks[k].n) + "</b><small>" + esc(P.masks[k].d) + "</small></span>" + (on ? '<i class="ck">' + ic("ok") + "</i>" : "") + "</button>"; }).join("") + "</div>";
  }
  function sheetHtml(P) {
    var s = S(), host = s.hostId === s.me, b = "", foot = "", R = (window.MK_RULES || {}).masq || {}, pk = sheet === "claim" || sheet === "confess";
    if (!sheet) return "";
    var t = { masks: "本局的面具與能力", menu: "選單", rules: "遊戲規則", vol: "音量", log: "對局紀錄", abort: "結束本局？", leave: "離開房間？", claim: "你要宣告自己是誰？", confess: "你的面具是什麼？" }[sheet];
    var li = function (x) { return "<li>" + esc(x) + "</li>"; }, go = function (v, x) { return '<button type="button" class="mx-b2" data-a="x.sheet" data-v="' + v + '">' + x + "</button>"; };
    if (sheet === "masks") b = list(P);
    else if (sheet === "claim") {
      var m = ann && P.masks[ann];
      b = '<p class="mx-sub">有人質疑時全部翻開；說謊的玩家須支付 1 枚金幣至法院</p>' + picker(P, "claim");
      foot = '<div class="mx-df">' + (myTurn(P) ? clock() : "") + btn("mxb-ann", "x.announce", null, m ? "我要宣告：我是" + esc(m.n) + "，" + esc(m.d) : "請先選擇一個面具", !!m) + "</div>";
    } else if (sheet === "confess") {
      var c = conf && P.masks[conf];
      b = '<p class="mx-sub">審判官要求你說出自己的面具；說錯時須支付 4 枚金幣給審判官</p>' + picker(P, "confess");
      foot = '<div class="mx-df">' + clock() + btn("mxb-say", "x.confess", null, c ? "我要說：我是" + esc(c.n) : "請先選擇一個面具", !!c) + "</div>";
    } else if (sheet === "menu") b = '<p class="mx-rm">房號 <b>' + esc(s.code) + '</b></p><div class="mx-mu">' + go("rules", "遊戲規則") + go("vol", "音量 " + U.volPct() + "%") + go("log", "對局紀錄") + (host && s.status === "playing" ? go("abort", "結束本局") : "") + go("leave", "離開房間") + "</div>";
    else if (sheet === "rules") b = '<div class="mx-ru"><h4>遊戲流程</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>本局的面具</h4>" + list(P) + "</div>";
    else if (sheet === "vol") b = '<div class="mx-vl">' + U.vol() + "</div>";
    else if (sheet === "log") b = '<ol class="mx-lo">' + s.log.slice().reverse().map(function (l) { return "<li>" + say(l.text) + "</li>"; }).join("") + "</ol>";
    else if (sheet === "abort") b = '<p>所有玩家將返回房間，本局不計分。</p><div class="mx-mu">' + go("", "取消") + '<button type="button" class="mx-b" data-a="abortYes"><span>結束</span></button></div>';
    else if (sheet === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="mx-mu">' + go("", "取消") + '<button type="button" class="mx-b" data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"><span>離開房間</span></button></div>';
    return '<div class="mqx mx-ly"><button type="button" class="ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="mx-dg' + (pk ? " cl" : "") + '" role="dialog" aria-modal="true" aria-labelledby="mxdt"><div class="dh"><h3 id="mxdt" tabindex="-1">' + t + '</h3><button type="button" id="mxdx" data-a="x.sheet" data-v="" aria-label="關閉">' + ic("close") + '</button></div><div class="db">' + b + "</div>" + foot + "</div></div>";
  }

  // ── 狀態變化、送出 ──
  // 畫面狀態，只留在自己的裝置上：mode 是輪到我時正在做的選擇（swap 交換、claim 宣告）；picks 是點選的人或中間的面具；ann 要宣告的面具；conf 回答審判官的面具
  var mode = "", picks = [], ann = "", conf = "", key = "", sent = "", sentN = 0, sheet = "", back = "", gid = "", loaded = false;
  function reset() { mode = ""; picks = []; ann = ""; conf = ""; key = ""; sent = ""; sheet = ""; }
  function watch(P) {
    var s = S(), g = s.gid || "", M = P.myAsk, nk = [g, s.status, P.step, P.turn, P.last ? P.last.seq : 0, P.claim ? P.claim.current : "", P.ask ? P.ask.pid + P.ask.kind : "", M && M.target || ""].join("|");
    MQ_MASKS_P = P.masks;
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    if (nk !== key) { key = nk; mode = ""; picks = []; ann = ""; conf = ""; sent = ""; if (sheet === "claim" || sheet === "confess") sheet = ""; }
    if (!myTurn(P)) { mode = ""; if (sheet === "claim") sheet = ""; }
    if (sheet === "confess" && !(mine(P) && mine(P).kind === "confess")) sheet = "";
    picks = picks.filter(function (id) { return canPick(P, id); });
  }
  // 開局時十二張面具人物一起下載（照雜湊後的檔名排序），不會從下載順序或檔名看出誰拿到什麼
  function load() {
    if (loaded || !window.MQ_ART) return; loaded = true;
    Object.keys(MQ_ART).reduce(function (l, k) { return l.concat([MQ_ART[k].f, MQ_ART[k].h]); }, []).sort().forEach(function (n) { new Image().src = A(n); });
    ["back", "front", "coin", "court", "court0", "candle", "i-alert", "seal-ok", "seal-no"].forEach(function (n) { new Image().src = A(n); });
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function send(a, d) {
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0; if (sheet === "claim" || sheet === "confess") sheet = "";
    U.send(a, d || {}); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("尚未送出，請再試一次"); U.render(); } }, 7000);
  }

  // ── 動畫：只用移動、縮放、旋轉、淡入淡出；系統設定減少動態效果時不做 ──
  var seenSeq = -1, seenStep = "", seenGid = "", seenCoins = null, seenCourt = 0;
  function still() { return !document.body.animate || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function box(sel) { var e = document.querySelector(".mqx.mx-app " + sel); return e ? e.getBoundingClientRect() : null; }
  function after() {
    var P = S() && S().party; if (!P || P.kind !== "masq" || !document.querySelector(".mqx.mx-app")) return;
    var g = S().gid || "", step = P.step, seq = P.last ? P.last.seq : 0, first = seenGid !== g;
    var was = seenStep, old = seenSeq, oc = seenCoins, ocourt = seenCourt; seenGid = g; seenStep = step; seenSeq = seq; seenCoins = Object.assign({}, P.coins); seenCourt = P.court;
    if (first || still() || sheet) return;
    // 金幣變了：從付錢的人（或法院、銀行）飛到拿錢的人（或法院）
    if (oc) {
      var up = [], down = [], z0 = box(".bx");
      P.order.forEach(function (id) { var d = (P.coins[id] || 0) - (oc[id] || 0); if (d > 0) up.push(id); if (d < 0) down.push(id); });
      var at = function (id) { return id === "court" ? box('[data-slot="court"] .ch') : box('[data-slot="' + id + '"] .mx-cn img'); }, n = 0;
      var bank = z0 ? { left: z0.left + z0.width / 2 - 10, top: z0.top, width: 20, height: 20 } : null;
      if (P.court > ocourt) down.forEach(function (id) { var a = at(id), b = at("court"); if (a && b) coin(a, b, 180 * n++); });
      up.forEach(function (id) { var to = at(id), from = P.court < ocourt ? at("court") : down.length ? at(down[0]) : bank; if (to && from) coin(from, to, 180 * n++); });
    }
    // 開場結束：每張牌翻過去蓋起來
    if (was === "opening" && step !== "opening") document.querySelectorAll(".mqx .bx .mx-cd").forEach(function (c, i) { c.animate([{ transform: "rotateY(90deg)", opacity: .4 }, { transform: "rotateY(0)", opacity: 1 }], { duration: 420, delay: 60 * i, easing: "ease-out", fill: "backwards" }); });
    // 翻開面具：一張一張翻開，封蠟蓋上去；說謊的人的金幣飛到法院
    if (step === "reveal" && was !== "reveal") {
      var list = [].slice.call(document.querySelectorAll(".mqx .bx .fc"));
      list.forEach(function (c, i) { c.animate([{ transform: "rotateY(90deg)", opacity: .3 }, { transform: "rotateY(0)", opacity: 1 }], { duration: 480, delay: 500 * i, easing: "ease-out", fill: "backwards" }); });
      document.querySelectorAll(".mqx .bx .sl2").forEach(function (s, i) { s.animate([{ transform: "scale(2.2)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 300, delay: 500 * i + 420, easing: "ease-out", fill: "backwards" }); });
    }
    // 交換：兩張面具一起移到桌子底下再回來；真的換和假裝換看起來一模一樣
    if (seq !== old && P.last) {
      var pair = swapPair(P.last.text), B = byName();
      if (pair) {
        var z = box(".bx") || { left: 0, top: 0, width: innerWidth, height: innerHeight }, tx = z.left + z.width / 2, ty = z.top + z.height * .62;
        pair.forEach(function (n) {
          var id = idOf(B, n), e = id && document.querySelector('.mqx .bx [data-slot="' + id + '"] .mx-cd'); if (!e) return;
          var r = e.getBoundingClientRect(), dx = tx - (r.left + r.width / 2), dy = ty - (r.top + r.height / 2);
          e.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.55)", opacity: .15, offset: .45 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.55)", opacity: .15, offset: .55 }, { transform: "none", opacity: 1 }], { duration: 1300, easing: "ease-in-out" });
        });
      }
    }
  }
  function coin(from, to, delay) {
    var e = document.createElement("img"); e.src = A("coin"); e.alt = ""; e.className = "mx-fly"; e.setAttribute("aria-hidden", "true");
    var w = 26; e.style.cssText = "position:fixed;z-index:70;pointer-events:none;width:" + w + "px;height:" + w + "px;left:" + (from.left + from.width / 2 - w / 2) + "px;top:" + (from.top + from.height / 2 - w / 2) + "px;opacity:0";
    document.body.appendChild(e);
    var dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height * .4 - (from.top + from.height / 2);
    var an = e.animate([{ transform: "none", opacity: 0 }, { transform: "translate(0,-14px) scale(1.15)", opacity: 1, offset: .2 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.7)", opacity: 1, offset: .9 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.4)", opacity: 0 }], { duration: 900, delay: delay, easing: "ease-in-out", fill: "both" });
    an.onfinish = function () { e.remove(); };
  }

  V.masq = {
    cls: "mqx-on",
    // 遊戲結束的那一刻：先停在桌面（金幣已經更新），等全站的終局動畫跑完才換到排名
    settlement: function (v) { return Object.assign({}, v, { status: "playing", turnId: null, party: Object.assign({}, v.party, { step: "settling" }) }); },
    full: function (P) { return !!P && P.kind === "masq"; },
    intro: function () { U = window.MK_UI; load(); return intro(); },
    // 開場就先載好這款的字體（和情書共用同一份）
    assets: function () { return ((window.MK_ASSETS || {}).letter || []).filter(function (u) { return /\/fonts\//.test(u); }); },
    view: function (P) {
      U = window.MK_UI; load(); watch(P);
      return (phase(P) === "end" ? endView(P) : playView(P)) + sheetHtml(P);
    },
    after: after,
    reset: reset,
    click: function (a, v, b) {
      U = window.MK_UI; var P = S().party, id = b && b.getAttribute("data-id"), M = P && mine(P);
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); return focus("mxdt"); }
        if (sheet === "claim") mode = "";
        sheet = ""; U.render(); return back && focus(back);
      }
      if (!P || (sent && sent === key)) return;
      if (a === "pick") {
        var pg = picking(P); if (pg.ids.indexOf(id) < 0) return;
        picks = picked(id) ? picks.filter(function (x) { return x !== id; }) : pg.n === 1 ? [id] : picks.concat(id).slice(-pg.n);
        return U.render();
      }
      if (a === "claim" && P.step === "claim" && P.claim && P.claim.current === S().me) return send("claim", { yes: v === "1" });
      if (M) {
        if (a === "conf") { if (P.uniq.indexOf(v) >= 0) conf = conf === v ? "" : v; return U.render(); }
        if (a === "confess" && M.kind === "confess" && conf) return send("ans", { mask: conf });
        if (a === "ans") {
          if (M.kind === "witch") return v === "none" ? send("ans", {}) : picks.length === 1 && send("ans", { target: picks[0] });
          if (M.kind === "bishop" || M.kind === "inquisitor" || M.kind === "spy" && !M.target) return picks.length === 1 && send("ans", { target: picks[0] });
          if (M.kind === "spy") return send("ans", { swap: v === "1" });
          if (M.kind === "fool") return picks.length === 2 && send("ans", { targets: picks.slice(), swap: v === "1" });
        }
        return;
      }
      if (!myTurn(P)) return;
      if (a === "mode") { mode = v || ""; picks = []; ann = ""; if (v === "claim") { if (P.mustSwap) { mode = ""; return; } sheet = "claim"; back = "mxb-claim"; U.render(); return focus("mxdt"); } U.render(); return focus(v ? "mxb-real" : "mxb-swap"); }
      if (a === "ann") { if (P.uniq.indexOf(v) >= 0) ann = ann === v ? "" : v; return U.render(); }
      if (a === "swap" && mode === "swap" && picks.length === 1) return send("swap", { target: picks[0], swap: v === "1" });
      if (a === "look" && !P.mustSwap) return send("look");
      if (a === "announce" && mode === "claim" && ann && !P.mustSwap) { mode = ""; return send("announce", { mask: ann }); }
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉浮層或取消選擇，Tab 留在浮層裡
    if (!document.querySelector(".mx-app")) return;
    var d = document.querySelector(".mqx .mx-dg");
    if (e.key === "Escape" && (sheet || mode)) { e.preventDefault(); return sheet ? V.masq.click("sheet", "") : V.masq.click("mode", ""); }
    if (e.key !== "Tab" || !d) return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".mx-app")) U.render(); }, 80); });
})();

