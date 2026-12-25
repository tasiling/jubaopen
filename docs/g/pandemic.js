// 娛樂聚寶盆：遊戲畫面（build.py 打包，原始碼在 src/）
MK_CSS("pandemic","/* 瘟疫危機：夜晚的衛星監控室、金屬面板、金色燈條。版面照電腦版和手機版的定案設計\n   所有樣式都限制在 .pdx（和 body.pdx-on）裡，不影響其他遊戲；class 一律用 pdx- 開頭\n   按鈕、面板、卡片外框是美術圖切出來的九宮格（img/ 由 tools/pandemic_art.py 產生），角落不變形、中間隨文字伸縮\n   字體 PD Serif、PD Sans 只含用到的字（tools/pandemic_fonts.py），改了畫面文字要重跑\n   手機：標題固定在上面、按鈕列固定在下面（不蓋住內容），中間捲動；區塊之間 12px、按鈕至少 44px、字至少 13px */\n@font-face { font-family: \"PD Serif\"; font-weight: 900; font-display: swap; src: url(pandemic/fonts/serif-900.woff2?v=92a92a55) format(\"woff2\"); }\n@font-face { font-family: \"PD Sans\"; font-weight: 500; font-display: swap; src: url(pandemic/fonts/sans-500.woff2?v=92a92a55) format(\"woff2\"); }\n@font-face { font-family: \"PD Sans\"; font-weight: 700; font-display: swap; src: url(pandemic/fonts/sans-700.woff2?v=92a92a55) format(\"woff2\"); }\n.pdx {\n  --cream: #f8edd4; --soft: #cfc4ab; --gold: #ffcb5c; --amber: #f0a92e; --line: #8d6b34; --ink: #17130b; --bad: #ff6a55; --pane: rgba(19, 21, 25, .93);\n  --serif: \"PD Serif\", \"Noto Serif TC\", \"Songti TC\", \"PMingLiU\", serif;\n  color: var(--cream); font: 500 15px/1.5 \"PD Sans\", \"Noto Sans TC\", \"PingFang TC\", \"Microsoft JhengHei\", system-ui, sans-serif; letter-spacing: 0; text-align: left; font-variant-numeric: lining-nums;\n}\n.pdx *, .pdx *::before, .pdx *::after { box-sizing: border-box; }\n.pdx button { font: inherit; color: inherit; background: none; border: 0; border-radius: 0; padding: 0; margin: 0; min-width: 0; cursor: pointer; text-align: inherit; text-shadow: none; box-shadow: none; letter-spacing: inherit; touch-action: manipulation; -webkit-tap-highlight-color: transparent; } .pdx button:disabled { cursor: default; opacity: 1; }\n.pdx h1, .pdx h2, .pdx h3, .pdx h4, .pdx p, .pdx ul, .pdx ol { margin: 0; padding: 0; font-size: inherit; letter-spacing: 0; line-height: inherit; } .pdx ul, .pdx ol { list-style: none; } .pdx i, .pdx em { font-style: normal; } .pdx u { text-decoration: none; } .pdx small { font-size: 13px; line-height: inherit; font-weight: 500; }\n.pdx b, .pdx strong { font-weight: 700; } .pdx h1, .pdx h2, .pdx h3 { font-family: var(--serif); font-weight: 900; } .pdx h4 { font-weight: 700; } .pdx img { display: block; flex: none; -webkit-user-select: none; user-select: none; -webkit-user-drag: none; }\n.pdx :focus-visible { outline: 3px solid #fff0b8; outline-offset: 2px; } .pdx [tabindex=\"-1\"]:focus { outline: none; }\n.pdx .k-B { --kc: #4d9bff; --kd: #12469c; } .pdx .k-Y { --kc: #ffc93d; --kd: #8a5f00; } .pdx .k-K { --kc: #c3c8d2; --kd: #26282d; } .pdx .k-R { --kc: #ff5a4f; --kd: #8f1410; }\nbody.pdx-on { background: #0c0d10; padding: 0; overscroll-behavior: none; } body.pdx-on::before, body.pdx-on::after { display: none; } .pdx-on #banner, .pdx-on #turnTip { display: none !important; } .pdx-on #mkLoad:not(.on) { visibility: hidden; } .pdx-on #app { max-width: none; padding: 0; margin: 0; }\n.pdx-on .toast { background: #1b1d22; border: 1px solid #c98f3a; border-radius: 6px; color: #f8edd4; bottom: calc(150px + env(safe-area-inset-bottom)); } .pdx-on .update-bar { position: static; margin: 0; border-radius: 0; background: #2a2114; border: 0; border-bottom: 1px solid #c98f3a; color: #f8edd4; box-shadow: none; }\n\n/* ── 零件 ── */\n.pdx .pdx-ic { width: 20px; height: 20px; flex: none; display: block; }\n.pdx .pdx-pn { position: relative; background: var(--pane) padding-box; background-clip: padding-box; border: solid transparent; border-width: 12px 13px; border-image: url(pandemic/img/panel.webp?v=92a92a55) 36 42 / 17px 20px / 3px stretch; }\n/* 按鈕：主要（金）、alt 次要（鋼）、warn 警告（紅） */\n.pdx .pdx-b { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 0 4px; border: solid transparent; border-width: 7px 9px; border-image: url(pandemic/img/b-go.webp?v=92a92a55) 30 34 fill / 14px 16px stretch; color: #fff3d4; text-align: center; line-height: 1.25; text-shadow: 0 1px 2px #1c1204, 0 0 4px #1c1204; }\n.pdx .pdx-b > span { min-width: 0; } .pdx .pdx-b b { display: block; font: 900 17px/1.25 var(--serif); letter-spacing: .02em; } .pdx .pdx-b small { display: block; line-height: 1.3; } .pdx .pdx-b b, .pdx .pdx-b small { text-wrap: balance; }\n.pdx .pdx-b.alt { border-image-source: url(pandemic/img/b-sub.webp?v=92a92a55); } .pdx .pdx-b.warn { border-image-source: url(pandemic/img/b-warn.webp?v=92a92a55); }\n.pdx .pdx-b:not(:disabled):active { transform: translateY(1px); } .pdx .pdx-b:not(.alt):not(.warn):not(:disabled):active { border-image-source: url(pandemic/img/b-on.webp?v=92a92a55); }\n.pdx .pdx-b:disabled { border-image-source: url(pandemic/img/b-off.webp?v=92a92a55); color: #aaa698; }\n.pdx .pdx-b.sel { filter: brightness(1.15); outline: 2px solid var(--gold); outline-offset: -2px; }\n@media (hover: hover) { .pdx .pdx-b:not(:disabled):hover { filter: brightness(1.12); } }\n.pdx .pdx-av { position: relative; display: block; flex: none; width: 24px; height: 24px; border-radius: 50%; overflow: hidden; background: #4a5568; box-shadow: 0 0 0 1px #0c0d10, 0 0 0 2px #b88a45; } .pdx .pdx-av.r { width: 42px; height: 42px; box-shadow: 0 0 0 2px #0c0d10, 0 0 0 4px var(--pc, #b88a45); } .pdx .pdx-av img { width: 100%; height: 100%; }\n.pdx .pdx-own { display: inline-flex; align-items: center; gap: 6px; min-width: 0; font-size: 13px; line-height: 1.3; color: var(--soft); } .pdx .pdx-own b { font: 500 13px/1.3 inherit; font-family: inherit; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .pdx .pdx-own.me b { color: var(--gold); font-weight: 700; } .pdx .pdx-own small { flex: none; color: var(--bad); }\n.pdx .pdx-q { display: inline-block; flex: none; width: 17px; height: 19px; background: 50% / contain no-repeat; } .pdx .pdx-qs { display: inline-flex; gap: 1px; }\n.pdx .pdx-dt { flex: none; width: 13px; height: 13px; border-radius: 50%; background: var(--kc); box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .75), 0 0 0 1px #0c0d10; } .pdx .pdx-dt.k-K { background: #16171a; }\n.pdx .pdx-h { font-size: 14px; line-height: 1.4; font-weight: 700; color: var(--gold); font-family: inherit; }\n.pdx .pdx-tip { font-size: 13px; line-height: 1.5; color: var(--soft); text-wrap: pretty; }\n.pdx .pdx-lk { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 0 12px; font-size: 14px; font-weight: 700; color: var(--gold); background: rgba(240, 169, 46, .1); box-shadow: inset 0 0 0 1px rgba(240, 169, 46, .5); border-radius: 6px; white-space: nowrap; } .pdx .pdx-lk.wide { width: 100%; margin-top: 10px; }\n.pdx .pdx-x { flex: none; min-width: 56px; min-height: 44px; padding: 0 12px; text-align: center; font-size: 14px; font-weight: 700; color: var(--cream); background: #2a2c31; box-shadow: inset 0 0 0 1px #6d6a62; border-radius: 6px; }\n\n/* ── 卡片：外框是九宮格，上面的牌子寫名稱，中間是城市在地圖上的位置或事件插圖 ── */\n.pdx .pdx-card { position: relative; display: block; min-width: 0; height: 66px; padding: 0; background: #0b1420; text-align: center; color: var(--cream); isolation: isolate; clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px); }\n.pdx .pdx-card::after { content: \"\"; position: absolute; z-index: 1; inset: 0; pointer-events: none; border: solid transparent; border-width: 24px 6px 13px; border-image: url(pandemic/img/k-B.webp?v=92a92a55) 56 22 70 22 / 24px 6px 13px stretch; }\n.pdx .pdx-card.k-Y::after { border-image-source: url(pandemic/img/k-Y.webp?v=92a92a55); } .pdx .pdx-card.k-K::after { border-image-source: url(pandemic/img/k-K.webp?v=92a92a55); } .pdx .pdx-card.k-R::after { border-image-source: url(pandemic/img/k-R.webp?v=92a92a55); } .pdx .pdx-card.k-ev::after { border-image-source: url(pandemic/img/k-ev.webp?v=92a92a55); border-image-slice: 56 22 70 22; } .pdx .pdx-card.k-epi::after { border-image-source: url(pandemic/img/k-epi.webp?v=92a92a55); }\n.pdx .pdx-cn { position: absolute; z-index: 2; left: 4px; right: 4px; top: 3px; height: 19px; font-size: 13px; line-height: 19px; font-weight: 700; white-space: nowrap; background: #14161a; box-shadow: 0 1px 0 var(--kc, var(--amber)); } .pdx .pdx-cn.long { height: 32px; line-height: 16px; }\n.pdx .k-ev .pdx-cn { background: #2a1d08; color: #ffe2a0; } .pdx .k-epi .pdx-cn { background: #35090a; color: #ffd8cf; }\n.pdx .pdx-art { position: absolute; inset: 20px 4px 9px; overflow: hidden; background: #071522; } .pdx .pdx-art img { width: 100%; height: 100%; object-fit: cover; }\n.pdx .pdx-sp { position: absolute; left: 50%; top: 50%; width: 1280px; height: 705px; margin: calc(var(--y) * -.8px) 0 0 calc(var(--x) * -.8px); background: url(pandemic/img/map.webp?v=92a92a55) 0 0 / 100% 100%; filter: brightness(1.45) saturate(1.1); } .pdx .pdx-art u { position: absolute; left: 50%; top: 50%; width: 11px; height: 11px; margin: -5.5px 0 0 -5.5px; border-radius: 50%; background: var(--kc); box-shadow: 0 0 0 2px #fff, 0 0 7px 2px var(--kc); } .pdx .pdx-art u.k-K { background: #111; box-shadow: 0 0 0 2px #fff, 0 0 7px 2px #000; }\n.pdx .pdx-card > small { position: absolute; z-index: 2; left: 5px; right: 5px; bottom: 9px; font-size: 13px; line-height: 17px; background: rgba(20, 14, 4, .88); color: var(--gold); white-space: nowrap; }\n.pdx .pdx-card.on::before, .pdx .pdx-card.here::before { content: \"\"; position: absolute; z-index: 3; inset: 0; border: 3px solid #fff0b8; box-shadow: inset 0 0 9px 1px var(--amber); pointer-events: none; } .pdx .pdx-card.here::before { border-width: 2px; border-color: var(--gold); }\n.pdx .pdx-tick { position: absolute; z-index: 4; right: 5px; bottom: 5px; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; background: var(--gold); color: var(--ink); box-shadow: 0 0 0 2px #17130b; } .pdx .pdx-tick .pdx-ic { width: 16px; height: 16px; }\n.pdx .pdx-hand { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; } .pdx .pdx-no { grid-column: 1 / -1; padding: 8px 0; color: var(--soft); text-align: center; }\n.pdx .pdx-hand.wrap .pdx-card { height: 76px; }\n.pdx button.pdx-card:active { filter: brightness(1.2); }\n/* 城市小牌子 */\n.pdx .pdx-chip { display: inline-flex; align-items: center; gap: 7px; min-width: 0; padding: 4px 10px 4px 8px; font-size: 14px; line-height: 1.4; background: rgba(255, 255, 255, .06); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--kc) 65%, #000); border-radius: 5px; } .pdx .pdx-chip b { white-space: nowrap; } .pdx .pdx-chip small { color: var(--soft); } .pdx button.pdx-chip { min-height: 46px; justify-content: flex-start; } .pdx .pdx-chip em { flex: none; min-width: 24px; line-height: 24px; text-align: center; font-weight: 700; border-radius: 4px; background: #33353b; } .pdx .pdx-chip.on { background: rgba(240, 169, 46, .24); box-shadow: inset 0 0 0 2px var(--gold); } .pdx .pdx-chip.on em { background: var(--gold); color: var(--ink); }\n.pdx .pdx-gd { display: grid; grid-template-columns: repeat(auto-fill, minmax(142px, 1fr)); gap: 8px; } .pdx .pdx-cs1, .pdx .pdx-hits p { display: flex; flex-wrap: wrap; gap: 8px; }\n\n/* ── 整頁 ── */\n.pdx.pdx-app { position: relative; display: flex; flex-direction: column; height: 100vh; height: 100dvh; overflow: hidden; isolation: isolate; padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left); background: #0e0f12 url(pandemic/img/bg-phone.webp?v=92a92a55) 50% 0 / cover no-repeat; }\n.pdx.pdx-app.dk { background-image: url(pandemic/img/bg-desk.webp?v=92a92a55); background-position: 50% 50%; }\n.pdx-on .update-bar + .pdx-app { height: calc(100vh - 60px); height: calc(100dvh - 60px); } body.pdx-on.eg-active .pdx-app { height: calc(100vh - 38px); height: calc(100dvh - 38px); }\n.pdx .pdx-hd { flex: none; display: flex; align-items: center; gap: 10px; min-height: 58px; padding: 5px 12px; background: linear-gradient(#24262b, #141519); box-shadow: inset 0 1px 0 #55534c, inset 0 -1px 0 #8d6b34, 0 2px 8px rgba(0, 0, 0, .6); } .pdx .pdx-hd.go { background: linear-gradient(#4a3512, #1d160a); box-shadow: inset 0 1px 0 #c0944a, inset 0 -2px 0 var(--amber), 0 2px 10px rgba(240, 169, 46, .25); } .pdx .pdx-hd.bad { background: linear-gradient(#5a1712, #230a08); box-shadow: inset 0 1px 0 #b8574a, inset 0 -2px 0 #ff5a45; }\n.pdx .pdx-now { flex: 1; min-width: 0; } .pdx .pdx-now h2 { font-size: 19px; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .pdx .pdx-now.lg h2 { font-size: 16px; } .pdx .pdx-hd.go h2 { color: #ffe3a3; } .pdx .pdx-now p { display: flex; align-items: center; gap: 8px; font-size: 14px; line-height: 1.4; color: var(--soft); white-space: nowrap; } .pdx .pdx-now p > span:last-child { overflow: hidden; text-overflow: ellipsis; }\n.pdx .pdx-ap { flex: none; display: inline-flex; gap: 5px; } .pdx .pdx-ap i { width: 11px; height: 11px; border-radius: 50%; background: #2c2a25; box-shadow: inset 0 0 0 1px #8a8372; } .pdx .pdx-ap i.on { background: radial-gradient(circle at 35% 30%, #fff6d8, #ffc34a 60%, #c97f14); box-shadow: 0 0 5px rgba(255, 190, 70, .8); }\n.pdx .pdx-ck { flex: none; display: flex; align-items: baseline; justify-content: center; gap: 3px; min-width: 82px; height: 42px; border: solid transparent; border-width: 5px 9px; border-image: url(pandemic/img/clock.webp?v=92a92a55) 32 36 fill / 12px 14px stretch; line-height: 32px; white-space: nowrap; } .pdx .pdx-ck b { font-size: 19px; color: var(--gold); font-variant-numeric: tabular-nums; } .pdx .pdx-ck.low b { color: var(--bad); } .pdx .pdx-ck.em { visibility: hidden; }\n.pdx .pdx-hd nav { display: flex; gap: 8px; } .pdx .pdx-hd nav button { min-width: 54px; min-height: 44px; padding: 0 8px; text-align: center; font-size: 14px; font-weight: 700; border: solid transparent; border-width: 5px 7px; border-image: url(pandemic/img/tag.webp?v=92a92a55) 26 36 fill / 11px 14px stretch; }\n\n/* ── 爆發、感染率、牌堆、解藥 ── */\n.pdx .pdx-st { display: block; width: 100%; background: var(--pane); box-shadow: inset 0 0 0 1px #6d5429, 0 1px 6px rgba(0, 0, 0, .5); border-radius: 5px; } .pdx .pdx-r1 { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; } .pdx .pdx-r1 > span { display: grid; justify-items: center; padding: 4px 2px 3px; line-height: 1.25; } .pdx .pdx-r1 > span + span { box-shadow: inset 1px 0 0 #3d3525; } .pdx .pdx-r1 small { color: var(--soft); white-space: nowrap; } .pdx .pdx-r1 b { font-size: 17px; line-height: 1.25; font-variant-numeric: tabular-nums; } .pdx .pdx-r1 .bad b { color: var(--bad); } .pdx .pdx-r1 .rd { align-content: center; } .pdx .pdx-r1 .rd b { font-size: 15px; white-space: nowrap; }\n.pdx .pdx-vs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); } .pdx .pdx-st .pdx-vs { box-shadow: inset 0 1px 0 #3d3525; } .pdx .pdx-vs > span { display: flex; align-items: center; justify-content: center; gap: 4px; min-width: 0; padding: 4px 2px; font-size: 13px; line-height: 1.3; white-space: nowrap; } .pdx .pdx-vs > span + span { box-shadow: inset 1px 0 0 #3d3525; } .pdx .pdx-vs b { font-size: 15px; font-variant-numeric: tabular-nums; } .pdx .pdx-vs em { color: #b9ae96; } .pdx .pdx-vs .cs1 em { color: var(--gold); font-weight: 700; } .pdx .pdx-vs .cs2 em { color: #9be8a8; font-weight: 700; }\n.pdx .pdx-vi { position: relative; flex: none; display: block; } .pdx .pdx-vi img { width: 15px; height: auto; } .pdx .pdx-vs .cs0 .pdx-vi img { opacity: .8; filter: saturate(.8); } .pdx .pdx-vs .cs1 .pdx-vi img, .pdx .pdx-vs .cs2 .pdx-vi img { filter: drop-shadow(0 0 4px var(--kc)); } .pdx .pdx-vi .pdx-ic { position: absolute; right: -5px; bottom: -2px; width: 13px; height: 13px; color: #9be8a8; background: #12321a; border-radius: 50%; }\n.pdx .pdx-tk { display: flex; flex-wrap: wrap; gap: 4px; } .pdx .pdx-tk i { min-width: 24px; height: 24px; padding: 0 3px; display: grid; place-items: center; font-size: 13px; line-height: 1; font-weight: 700; color: #a89f8b; background: #24262b; box-shadow: inset 0 0 0 1px #55513f; border-radius: 4px; } .pdx .pdx-tk.o i { border-radius: 50%; } .pdx .pdx-tk .past { background: #5a4520; color: #ffe3a3; } .pdx .pdx-tk.o .past { background: #5b1f19; color: #ffc9bd; } .pdx .pdx-tk .on { background: var(--gold); color: var(--ink); box-shadow: 0 0 7px rgba(255, 190, 70, .8); } .pdx .pdx-tk.o .on { background: #ff5a45; color: #fff; box-shadow: 0 0 8px rgba(255, 90, 69, .9); } .pdx .pdx-tk .end { color: var(--bad); }\n\n/* ── 地圖 ── */\n.pdx .pdx-map { position: relative; overflow: hidden; overflow: clip; background: #000f26; box-shadow: inset 0 0 0 1px #0c0d10; border: solid transparent; border-width: 0; border-radius: 6px; isolation: isolate; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; } .pdx.ph .pdx-map.all { touch-action: pan-y; } .pdx .pdx-map:active { cursor: grabbing; }\n.pdx .pdx-map::after { content: \"\"; position: absolute; inset: 0; z-index: 6; pointer-events: none; border: 2px solid #a87c37; border-radius: 6px; box-shadow: inset 0 0 0 1px #17130b, inset 0 0 26px 4px rgba(0, 6, 18, .75); }\n.pdx .pdx-world { position: absolute; left: 0; top: 0; width: 0; height: 0; } .pdx .pdx-world.glide { transition: transform .55s cubic-bezier(.3, .1, .2, 1); }\n.pdx .pdx-land, .pdx .pdx-net { position: absolute; left: 0; top: 0; width: calc(var(--k) * 1600px); height: calc(var(--k) * 881px); max-width: none; pointer-events: none; } .pdx .pdx-land { -webkit-mask-image: linear-gradient(transparent, #000 5%, #000 96%, transparent); mask-image: linear-gradient(transparent, #000 5%, #000 96%, transparent); }\n.pdx .pdx-net path { fill: none; stroke: #dfe7f5; stroke-opacity: .5; stroke-width: 1.4; vector-effect: non-scaling-stroke; } .pdx .pdx-net .sea { stroke-dasharray: 7 6; } .pdx .pdx-net .on { stroke: #ffd069; stroke-opacity: 1; stroke-width: 2.4; } .pdx .tiny .pdx-net path { stroke-width: 1; }\n.pdx .pdx-lead { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; pointer-events: none; } .pdx .pdx-lead path { fill: none; stroke: var(--kc); stroke-width: 1.8; } .pdx .pdx-lead .u { stroke: #030a16; stroke-opacity: .85; stroke-width: 4.5; } .pdx .zooming .pdx-lead { opacity: 0; }\n.pdx .pdx-ed { position: absolute; top: calc(var(--k) * var(--y) * 1px); font-size: 13px; line-height: 18px; margin-top: -9px; padding: 0 5px; color: #ffe3a3; background: rgba(4, 12, 26, .85); border-radius: 3px; white-space: nowrap; pointer-events: none; } .pdx .pdx-ed.l::before { content: \"← \"; } .pdx .pdx-ed.r { transform: translateX(-100%); } .pdx .pdx-ed.r::after { content: \" →\"; }\n.pdx .pdx-c { position: absolute; left: calc(var(--k) * var(--x) * 1px); top: calc(var(--k) * var(--y) * 1px); width: 44px; height: 44px; margin: -22px 0 0 -22px !important; color: #fff; }\n.pdx .pdx-d { position: absolute; left: 50%; top: 50%; width: 15px; height: 15px; transform: translate(-50%, -50%); display: grid; place-items: center; border-radius: 50%; background: radial-gradient(circle at 35% 28%, #fff 0, var(--kc) 38%, var(--kd) 100%); box-shadow: 0 0 0 2px #fff, 0 0 0 3px rgba(0, 0, 0, .6); } .pdx .k-K .pdx-d { background: radial-gradient(circle at 35% 28%, #9a9da5 0, #2b2d32 40%, #000 100%); }\n.pdx .pdx-c.hot .pdx-d { width: 23px; height: 23px; background: #1b1405; color: var(--gold); box-shadow: 0 0 0 2px var(--gold), 0 0 0 4px var(--kd), 0 0 11px 5px rgba(255, 190, 70, .65); } .pdx .pdx-c.hot .pdx-ic { width: 17px; height: 17px; }\n.pdx .pdx-c.pick .pdx-d { box-shadow: 0 0 0 2px var(--gold), 0 0 8px 3px rgba(255, 190, 70, .7); }\n.pdx .pdx-c.sel .pdx-d::before { content: \"\"; position: absolute; inset: -11px; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 0 0 2px var(--amber), 0 0 12px 2px var(--amber); } .pdx .pdx-c.me .pdx-d { box-shadow: 0 0 0 2px #fff, 0 0 0 5px var(--amber), 0 0 12px 5px rgba(255, 190, 70, .55); }\n.pdx .pdx-c.hit .pdx-d::after, .pdx .pdx-c.nw .pdx-d::after, .pdx .pdx-c.boom .pdx-d::after { content: \"\"; position: absolute; inset: -9px; border-radius: 50%; border: 2px solid #ff5a45; background: rgba(255, 70, 50, .22); box-shadow: 0 0 10px rgba(255, 80, 60, .8); } .pdx .pdx-c.nw .pdx-d::after { inset: -13px; border-width: 3px; }\n.pdx .pdx-c.fc .pdx-d { box-shadow: 0 0 0 2px #fff, 0 0 0 5px var(--amber), 0 0 10px 5px rgba(255, 190, 70, .6); } .pdx .pdx-c.fc.no .pdx-d { width: 26px; height: 26px; background: #1b1405; box-shadow: 0 0 0 2px var(--gold), 0 0 10px 3px rgba(255, 190, 70, .6); } .pdx .pdx-d em { font-size: 14px; font-weight: 700; line-height: 1; color: var(--gold); }\n.pdx .pdx-bm { position: absolute; left: 50%; top: 50%; width: 32px; height: auto; margin: -22px 0 0 -16px; pointer-events: none; } .pdx .tiny .pdx-bm { width: 22px; margin: -15px 0 0 -11px; }\n.pdx .pdx-tg { position: absolute; margin: 22px 0 0 22px; display: flex; align-items: center; gap: 2px; line-height: 17px; font-size: 13px; text-align: left; } .pdx .pdx-tg > span { display: block; padding: 0 3px 0 4px; background: rgba(3, 10, 22, .72); border-left: 2px solid var(--kc); border-radius: 2px; } .pdx .pdx-tg b { display: block; white-space: nowrap; font-weight: 700; text-shadow: 0 1px 2px #000, 0 0 2px #000; } .pdx .pdx-tg em { display: flex; gap: 3px; height: 14px; align-items: center; } .pdx .pdx-tg .pdx-qs { gap: 0; } .pdx .pdx-tg .pdx-q { width: 12px; height: 13px; } .pdx .pdx-si { width: 21px; height: 19px; object-fit: contain; } .pdx .pdx-tg .pdx-si { width: 19px; filter: drop-shadow(0 0 2px #000); }\n.pdx .pdx-c.sel .pdx-tg > span, .pdx .pdx-c.me .pdx-tg > span { background: #3a2a0a; box-shadow: 0 0 0 1px var(--amber); } .pdx .pdx-c.mx .pdx-tg > span { box-shadow: 0 0 0 1px #ff6a55; }\n.pdx .tiny .pdx-d { width: 8px; height: 8px; box-shadow: 0 0 0 1px #fff; } .pdx .tiny .pdx-c.hot .pdx-d { width: 9px; height: 9px; background: var(--gold); box-shadow: 0 0 0 1px #fff, 0 0 5px 2px var(--amber); } .pdx .tiny .pdx-c.me .pdx-d { box-shadow: 0 0 0 1px #fff, 0 0 0 3px var(--amber); } .pdx .tiny .pdx-c.sel .pdx-d::before { inset: -6px; } .pdx .tiny .pdx-c.hit .pdx-d::after, .pdx .tiny .pdx-c.nw .pdx-d::after { inset: -5px; border-width: 1.5px; } .pdx .tiny .pdx-tg > span { padding: 0 1px; border-left-width: 1px; } .pdx .tiny .pdx-lead path { stroke-width: 1.2; } .pdx .tiny .pdx-lead .u { stroke-width: 2.6; } .pdx .tiny .pdx-tg em { height: 10px; gap: 2px; } .pdx .tiny .pdx-tg .pdx-q { width: 8px; height: 9px; } .pdx .tiny .pdx-c.fc.no .pdx-d { width: 20px; height: 20px; } .pdx .tiny .pdx-d em { font-size: 13px; }\n.pdx .pdx-ts { position: absolute; left: 50%; top: 50%; width: 9px; height: 9px; margin: -13px 0 0 -4px; background: #fff; clip-path: polygon(35% 0, 65% 0, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0 65%, 0 35%, 35% 35%); filter: drop-shadow(0 0 1px #0060ff); }\n.pdx .pdx-pw { position: absolute; z-index: 2; left: calc(var(--k) * var(--x) * 1px); top: calc(var(--k) * var(--y) * 1px); margin: -32px 0 0 calc(var(--dx) - 9.5px); pointer-events: none; } .pdx .pdx-pw img { width: 19px; height: 30px; filter: drop-shadow(0 0 1px #000) drop-shadow(0 2px 2px rgba(0, 0, 0, .8)); } .pdx .pdx-pw.on img { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 5px #ffc34a); } .pdx .pdx-pw.go { transition: left .6s ease-in-out, top .6s ease-in-out; } .pdx .tiny .pdx-pw { margin: -20px 0 0 calc(var(--dx) - 6px); } .pdx .tiny .pdx-pw img { width: 12px; height: 19px; }\n.pdx .pdx-ov { position: absolute; z-index: 5; left: 9px; top: 9px; display: flex; gap: 8px; pointer-events: none; } .pdx .pdx-nt { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px 3px 7px; font-size: 13px; font-weight: 700; color: #dce9ff; background: rgba(15, 32, 66, .93); box-shadow: 0 0 0 1px #6f93d6; border-radius: 99px; } .pdx .pdx-nt .pdx-ic { width: 17px; height: 17px; }\n.pdx .pdx-zm { position: absolute; z-index: 7; right: 8px; bottom: 8px; display: flex; gap: 8px; } .pdx .pdx-zm button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 44px; min-height: 44px; padding: 0 11px; font-size: 13px; color: var(--cream); background: rgba(16, 17, 21, .88); box-shadow: inset 0 0 0 1px #a87c37; border-radius: 6px; } .pdx .pdx-zm .pdx-ic { width: 17px; height: 17px; color: var(--gold); }\n\n/* ── 角色 ── */\n.pdx .pdx-role { --w: 74px; } .pdx .pdx-rh { display: flex; gap: 11px; margin-bottom: 10px; } .pdx .pdx-po { position: relative; flex: none; display: block; width: var(--w); height: 84px; overflow: hidden; box-shadow: 0 0 0 2px var(--pc, #b88a45); } .pdx .pdx-po img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 0; }\n.pdx .pdx-ri { flex: 1; min-width: 0; } .pdx .pdx-rn { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; } .pdx .pdx-rn > b { font: 900 19px/1.3 var(--serif); white-space: nowrap; } .pdx .pdx-rn > em { flex: none; padding: 0 6px; font-size: 13px; line-height: 20px; font-weight: 700; background: var(--amber); color: var(--ink); border-radius: 3px; }\n.pdx .pdx-lo { display: flex; align-items: center; gap: 4px; font-size: 14px; line-height: 1.5; } .pdx .pdx-lo .pdx-ic { width: 15px; height: 15px; color: var(--gold); } .pdx .pdx-lo b { white-space: nowrap; } .pdx .pdx-lo small { margin-left: auto; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.pdx .pdx-ab { font-size: 13px; line-height: 1.45; color: var(--soft); text-wrap: pretty; }\n.pdx .pdx-role.main.turn { background-color: rgba(38, 29, 12, .95); }\n.pdx .pdx-others { display: grid; gap: 12px; } .pdx .pdx-others > .pdx-h, .pdx .pdx-hits > .pdx-h { text-shadow: 0 1px 2px #000; margin-bottom: -4px; }\n.pdx .pdx-role.rw { border-width: 6px 7px; border-image-width: 12px 15px; } .pdx .pdx-rb { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 3px 6px; } .pdx .pdx-rt { flex: 1; min-width: 0; display: grid; } .pdx .rw .pdx-rn > b { font-size: 16px; } .pdx .rw .pdx-rn { justify-content: flex-start; } .pdx .rw .pdx-rn .pdx-own { margin-left: auto; } .pdx .pdx-ar { flex: none; width: 10px; height: 10px; border: solid var(--gold); border-width: 0 2px 2px 0; transform: rotate(45deg) translate(-3px, -3px); } .pdx [aria-expanded=\"true\"] .pdx-ar { transform: rotate(225deg) translate(-3px, -3px); } .pdx .rw .pdx-ab { padding: 6px 6px 0; } .pdx .rw .pdx-hand { padding: 8px 5px 5px; }\n.pdx .pdx-last { padding: 8px 12px; font-size: 13px; line-height: 1.5; background: var(--pane); box-shadow: inset 0 0 0 1px #4a4230; border-radius: 5px; } .pdx .pdx-last b { margin-right: 8px; color: var(--gold); } .pdx .pdx-hits { display: grid; gap: 10px; } .pdx .pdx-hits .pdx-chip { background: var(--pane); }\n\n/* ── 正在做的事 ── */\n.pdx .pdx-pa { display: flex; flex-direction: column; gap: 10px; } .pdx .pdx-ph { display: flex; align-items: center; gap: 9px; min-height: 30px; } .pdx .pdx-ph h3 { flex: 1; min-width: 0; font-size: 19px; line-height: 1.3; color: #ffe3a3; } .pdx .pdx-ph h3 small { margin-left: 9px; font-family: \"PD Sans\", sans-serif; color: var(--soft); }\n.pdx .pdx-ci { display: grid; gap: 0; } .pdx .pdx-ci li { display: flex; align-items: center; gap: 12px; min-height: 34px; padding: 4px 0; border-top: 1px solid #3d3525; } .pdx .pdx-ci li > small { flex: 0 0 44px; color: var(--soft); } .pdx .pdx-ci li > span { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 5px 14px; font-size: 14px; } .pdx .pdx-ql { display: inline-flex; align-items: center; gap: 1px; } .pdx .pdx-ql b { margin-left: 6px; } .pdx .pdx-hr { display: inline-flex; align-items: center; gap: 7px; } .pdx .pdx-hr .pdx-av { width: 24px; height: 24px; box-shadow: 0 0 0 2px var(--pc); }\n.pdx .pdx-sg { display: grid; grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); gap: 8px; } .pdx .pdx-sg button { display: flex; align-items: center; gap: 9px; min-height: 48px; padding: 4px 9px; font-size: 14px; background: #25272c; box-shadow: inset 0 0 0 1px #5d594c; border-radius: 6px; } .pdx .pdx-sg .pdx-av { width: 32px; height: 32px; box-shadow: 0 0 0 2px var(--pc); } .pdx .pdx-sg .on { background: #4a3512; box-shadow: inset 0 0 0 2px var(--gold); }\n.pdx .pdx-wy { display: grid; grid-template-columns: repeat(auto-fit, minmax(58px, 1fr)); gap: 7px; } .pdx .pdx-wy button { display: grid; justify-items: center; align-content: center; gap: 1px; min-height: 72px; padding: 6px 1px; text-align: center; line-height: 1.3; background: #25272c; box-shadow: inset 0 0 0 1px #8d6b34; border-radius: 6px; } .pdx .pdx-wy .pdx-ic { width: 25px; height: 25px; color: #ffe9bd; } .pdx .pdx-wy b { font-size: 13px; text-wrap: balance; letter-spacing: -.02em; } .pdx .pdx-wy u { display: inline-block; } .pdx .pdx-wy small { color: var(--soft); } .pdx .pdx-wy .on { background: #4a3512; box-shadow: inset 0 0 0 2px var(--gold), 0 0 10px rgba(255, 190, 70, .4); } .pdx .pdx-wy :disabled { opacity: .5; }\n.pdx .pdx-tr { display: grid; gap: 10px; } .pdx .pdx-tr .pdx-b { justify-content: flex-start; gap: 14px; padding: 0 12px; text-align: left; } .pdx .pdx-tr .pdx-qs { min-width: 56px; }\n.pdx .pdx-sw { display: flex; align-items: center; gap: 10px; min-height: 50px; padding: 5px 12px; font-size: 14px; line-height: 1.4; background: #25272c; box-shadow: inset 0 0 0 1px #8d6b34; border-radius: 6px; } .pdx .pdx-sw .pdx-av { width: 32px; height: 32px; box-shadow: 0 0 0 2px var(--pc); } .pdx .pdx-sw:active { background: #4a3512; }\n.pdx .pdx-el { display: grid; gap: 10px; } .pdx .pdx-er { display: flex; align-items: center; gap: 12px; width: 100%; padding: 7px; line-height: 1.45; background: #25272c; box-shadow: inset 0 0 0 1px #8d6b34; border-radius: 6px; } .pdx .pdx-er b { display: block; font: 900 16px/1.4 var(--serif); color: #ffe3a3; } .pdx .pdx-er small { display: block; color: var(--soft); } .pdx .pdx-er.on { background: #4a3512; box-shadow: inset 0 0 0 2px var(--gold); }\n.pdx .pdx-ei { flex: none; display: block; width: 62px; height: 62px; overflow: hidden; box-shadow: 0 0 0 1px #c98f3a; border-radius: 4px; } .pdx .pdx-ei img { width: 100%; height: 100%; object-fit: cover; } .pdx .pdx-eh { display: flex; align-items: center; gap: 13px; } .pdx .pdx-eh p { flex: 1; font-size: 14px; }\n.pdx .pdx-vb { position: absolute; right: 6px; top: -4px; width: 32px; filter: drop-shadow(0 0 9px var(--kc)); } .pdx .pdx-vb img { width: 100%; height: auto; } .pdx .pdx-pa.cure .pdx-ph { padding-right: 46px; }\n\n/* ── 過程：抽牌、疫情擴散、感染、爆發 ── */\n.pdx .pdx-pa.rp { align-items: stretch; justify-content: safe center; gap: 12px; } .pdx .pdx-dr { display: flex; justify-content: center; gap: 16px; } .pdx .pdx-card.big { width: 112px; height: 142px; } .pdx .pdx-card.big .pdx-cn { font-size: 16px; height: 28px; line-height: 28px; } .pdx .pdx-card.big .pdx-cn.long { height: 28px; font-size: 13px; line-height: 28px; } .pdx .pdx-card.big br { display: none; } .pdx .pdx-card.big .pdx-art { inset: 30px 7px 22px; } .pdx .pdx-card.big::after { border-width: 34px 10px 28px; border-image-width: 34px 10px 28px; }\n.pdx .pdx-e3 { display: grid; gap: 8px; } .pdx .pdx-e3 li { display: flex; align-items: center; gap: 11px; min-height: 44px; padding: 5px 11px; font-size: 15px; line-height: 1.4; background: #22201f; box-shadow: inset 0 0 0 1px #4a4038; border-radius: 6px; color: #a59c8c; } .pdx .pdx-e3 em { flex: none; width: 25px; height: 25px; line-height: 25px; text-align: center; border-radius: 50%; font-weight: 700; font-size: 14px; background: #3a3633; } .pdx .pdx-e3 .on, .pdx .pdx-e3 .ok { color: var(--cream); } .pdx .pdx-e3 .on { background: #5a1712; box-shadow: inset 0 0 0 2px #ff6a55, 0 0 12px rgba(255, 80, 60, .4); } .pdx .pdx-e3 .on em { background: #ff5a45; color: #fff; } .pdx .pdx-e3 .ok em { background: #7c2a22; color: #ffd8cf; } .pdx .pdx-e3 li > span { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px 7px; } .pdx .pdx-rt2 { display: inline-flex; align-items: center; gap: 6px; } .pdx .pdx-rt2 i { width: 26px; line-height: 26px; text-align: center; border-radius: 50%; background: #2c2a25; box-shadow: inset 0 0 0 1px #c98f3a; } .pdx .pdx-rt2 i:last-child { background: #ff5a45; color: #fff; }\n.pdx .pdx-sq { display: grid; grid-template-columns: repeat(auto-fit, minmax(74px, 126px)); justify-content: center; gap: 10px; } .pdx .pdx-ic1 { display: grid; justify-items: center; align-content: start; min-width: 0; padding-bottom: 6px; line-height: 1.35; text-align: center; background: #1c1e22; box-shadow: inset 0 0 0 1px #55513f; border-radius: 6px; } .pdx .pdx-ic1 .pdx-art { position: relative; inset: auto; width: calc(100% - 6px); height: 58px; margin: 3px 3px 5px; } .pdx .pdx-ic1 .pdx-art img { object-position: 50% 42%; } .pdx .pdx-ic1 b { min-height: 20px; font-size: 14px; } .pdx .pdx-ic1 small { min-height: 17px; color: var(--soft); } .pdx .pdx-ic1.on { background: #4b1510; box-shadow: inset 0 0 0 2px #ff6a55, 0 0 12px rgba(255, 80, 60, .5); }\n/* 減少動態效果：不逐步播放，一次列出結果，牌和城市只寫名稱才放得下 */\n.pdx .pdx-pa.calm { gap: 9px; } .pdx .calm .pdx-dr { gap: 8px; } .pdx .calm .pdx-card.big { flex: 0 1 150px; width: auto !important; height: 32px !important; } .pdx .calm .pdx-card.big .pdx-art, .pdx .calm .pdx-card.big::after { display: none; } .pdx .calm .pdx-card.big .pdx-cn, .pdx .calm .pdx-card.big .pdx-cn.long { position: static; display: block; width: 100%; height: 32px; line-height: 32px; border-radius: 5px; box-shadow: inset 0 0 0 1px var(--kc, #c98f3a); }\n.pdx .calm .pdx-e3 { gap: 5px; } .pdx .calm .pdx-e3 li { min-height: 34px; padding: 3px 10px; } .pdx .calm .pdx-sq { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; } .pdx .calm .pdx-ic1 { display: flex; align-items: center; justify-content: space-between; min-height: 32px; padding: 4px 10px; } .pdx .calm .pdx-ic1 .pdx-art { display: none; } .pdx .calm .pdx-ic1 b, .pdx .calm .pdx-ic1 small { min-height: 0; }\n.pdx .pdx-bo { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 5px 12px; background: linear-gradient(90deg, rgba(120, 20, 12, 0), #7a1a12 18%, #7a1a12 82%, rgba(120, 20, 12, 0)); font: 900 18px/1.35 var(--serif); color: #ffe0d6; } .pdx .pdx-bo i { font-style: normal; white-space: nowrap; } .pdx .pdx-bo img { width: 42px; height: auto; } .pdx .pdx-bo small { display: block; font-family: \"PD Sans\", sans-serif; }\n.pdx .pdx-pg { display: block; height: 3px; background: var(--amber); transform-origin: 0 50%; opacity: .8; }\n.pdx.pdx-fx { position: fixed; inset: 0; z-index: 55; display: grid; place-items: center; pointer-events: none; background: rgba(6, 8, 12, .88); } .pdx.pdx-fx > div { display: grid; justify-items: center; gap: 8px; text-align: center; } .pdx.pdx-fx img { width: 112px; height: auto; filter: drop-shadow(0 0 22px var(--kc)); } .pdx.pdx-fx b { font: 900 30px/1.3 var(--serif); color: #ffe3a3; text-shadow: 0 0 16px rgba(255, 190, 70, .8), 0 2px 3px #000; } .pdx.pdx-fx small { font-size: 16px; text-shadow: 0 1px 3px #000; }\n\n/* ── 手機 ── */\n.pdx.ph .pdx-main { flex: 1 1 0; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: none; display: flex; flex-direction: column; gap: 12px; padding: 12px; } .pdx.ph .pdx-main::-webkit-scrollbar { display: none; } .pdx.ph .pdx-main > * { flex: none; }\n.pdx.ph .pdx-map { height: var(--mh, 30vh); } .pdx.ph.has .pdx-main { overflow: hidden; } .pdx.ph.has .pdx-map { flex: 1 1000 var(--mh, 30vh) !important; height: auto; min-height: 196px; } .pdx.ph .pdx-pa { flex: 0 1 auto !important; min-height: 0; overflow: hidden auto; scrollbar-width: thin; scrollbar-color: #8d6b34 transparent; } .pdx.ph .pdx-pa.rp { min-height: 212px; }\n.pdx .pdx-dock { flex: none; padding: 8px 12px calc(10px + env(safe-area-inset-bottom)); background: linear-gradient(#1f2126, #111216); box-shadow: inset 0 1px 0 #8d6b34, 0 -3px 10px rgba(0, 0, 0, .55); } .pdx .pdx-dock.off { display: none !important; } .pdx .pdx-dock.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .pdx .pdx-dock.two.n1, .pdx .pdx-dock.two.n0 { grid-template-columns: 1fr; }\n.pdx .pdx-acts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; } .pdx .pdx-b.act { min-height: 56px; padding: 0; border-width: 6px 5px; } .pdx .pdx-b.act b { display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 15px; white-space: nowrap; letter-spacing: 0; } .pdx .pdx-b.act .pdx-ic { width: 17px; height: 17px; color: #ffe9bd; } .pdx .pdx-b.act:disabled .pdx-ic { color: #8b887c; } .pdx .pdx-b.act small { white-space: nowrap; }\n.pdx .busy .pdx-b, .pdx.busy .pdx-b, .pdx.busy .pdx-card { opacity: .6; pointer-events: none; }\n.pdx.ph .pdx-dock .pdx-b { gap: 8px; } .pdx.ph .pdx-dock.two .pdx-b small { word-break: keep-all; overflow-wrap: anywhere; } .pdx.ph .pdx-dock.two .pdx-b b.l7 { font-size: 15.5px; letter-spacing: 0; } .pdx.ph .pdx-dock.two .pdx-b:not(.act) .pdx-ic { width: 22px; height: 22px; }\n\n/* ── 電腦：左邊狀況和地圖，右邊角色，下面行動 ── */\n.pdx.dk .pdx-hd { min-height: 60px; padding: 6px 20px; gap: 18px; } .pdx.dk .pdx-hd h1 { font-size: 22px; letter-spacing: .06em; color: #ffe3a3; } .pdx.dk .pdx-now { display: flex; align-items: center; justify-content: center; gap: 20px; } .pdx.dk .pdx-now h2 { font-size: 24px; } .pdx.dk .pdx-now p { font-size: 16px; } .pdx.dk .pdx-ap i { width: 15px; height: 15px; } .pdx.dk .pdx-hd nav button { min-width: 64px; }\n.pdx.dk .pdx-main { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 352px; gap: 14px; padding: 12px 20px; width: 100%; max-width: 1720px; margin: 0 auto; } .pdx.dk .pdx-l { min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 12px; } .pdx.dk .pdx-map { flex: 1; min-height: 0; }\n.pdx.dk .pdx-r { min-height: 0; overflow: hidden auto; display: flex; flex-direction: column; gap: 10px; padding: 2px 3px; scrollbar-width: thin; scrollbar-color: #8d6b34 transparent; } .pdx.dk .pdx-r > * { flex: none; }\n.pdx.dk .pdx-st { flex: none; } .pdx.dk .pdx-r1 { display: flex; } .pdx.dk .pdx-r1 > span { display: flex; align-items: center; justify-content: center; gap: 7px; padding: 5px 10px; flex: 1 1 auto; } .pdx.dk .pdx-tk { flex-wrap: nowrap; gap: 3px; } .pdx.dk .pdx-tk i { min-width: 21px; height: 21px; padding: 0; } .pdx .pdx-gi { width: 26px; height: 24px; object-fit: contain; } .pdx .pdx-gi.c { width: 18px; }\n.pdx.dk .pdx-r2 { display: flex; align-items: stretch; box-shadow: inset 0 1px 0 #3d3525; } .pdx.dk .pdx-r2 .pdx-vs { flex: 1; box-shadow: none; } .pdx.dk .pdx-vs > span { gap: 7px; padding: 5px 6px; } .pdx.dk .pdx-vi img { width: 19px; } .pdx.dk .pdx-r2 .pdx-lk { margin: 2px 6px; min-height: 44px; }\n.pdx.dk .pdx-role.main { --w: 98px; } .pdx.dk .pdx-role.main .pdx-po { height: 104px; } .pdx.dk .pdx-card { height: 64px; } .pdx.dk .pdx-card.big { height: 142px; } .pdx.dk .pdx-role.main .pdx-rn { flex-wrap: wrap; gap: 0 8px; } .pdx.dk .pdx-role.main .pdx-rn > b { font-size: 21px; }\n.pdx .pdx-mh { display: flex; flex-wrap: wrap; gap: 6px; padding: 5px 5px 4px; } .pdx .pdx-mc { display: inline-flex; align-items: center; gap: 5px; padding: 0 8px 0 6px; font-size: 13px; line-height: 26px; background: #1d2026; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--kc, #f0a92e) 60%, #000); border-radius: 4px; } .pdx .pdx-mc.ev { background: #35260c; color: #ffe2a0; } .pdx .pdx-mc .pdx-dt { width: 10px; height: 10px; } .pdx .pdx-dt.k-ev { background: var(--amber); clip-path: polygon(50% 0, 63% 35%, 100% 38%, 70% 60%, 80% 100%, 50% 76%, 20% 100%, 30% 60%, 0 38%, 37% 35%); } .pdx .pdx-mc.on { box-shadow: inset 0 0 0 2px var(--gold); } .pdx .pdx-mh .pdx-no { padding: 0; }\n.pdx.dk .pdx-pb { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .pdx.dk .pdx-pb.n2 { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); } .pdx.dk .pdx-pb.n1, .pdx.dk .city .pdx-pb { grid-template-columns: 1fr; } .pdx.dk .city .pdx-pb { gap: 8px; } .pdx.dk .city .pdx-pb .pdx-b { min-height: 48px; } .pdx.dk .city .pdx-pb .pdx-b > span { flex: 1; display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding-right: 6px; text-align: left; } .pdx.dk .city .pdx-pb .pdx-ic { margin-left: 6px; }\n.pdx.dk .pdx-r .rw .pdx-rb { min-height: 46px; padding: 0 5px; } .pdx.dk .rw .pdx-av.r { width: 36px; height: 36px; } .pdx.dk .pdx-others { gap: 10px; } .pdx.dk .pdx-rw .pdx-mh { padding-top: 3px; }\n.pdx.dk .pdx-dock { padding: 10px 20px 12px; } .pdx.dk .pdx-dock.one { display: flex; justify-content: center; min-height: 84px; } .pdx.dk .pdx-dock.one .pdx-b { width: 380px; min-height: 62px; } .pdx.dk .pdx-acts { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; max-width: 1680px; margin: 0 auto; } .pdx.dk .pdx-acts.n7 { grid-template-columns: repeat(7, minmax(0, 1fr)); } .pdx.dk .pdx-b.act { min-height: 62px; } .pdx.dk .pdx-b.act b { gap: 8px; font-size: 19px; } .pdx.dk .pdx-acts.n7 .pdx-b.act b { font-size: 17px; } .pdx.dk .pdx-b.act .pdx-ic { width: 23px; height: 23px; }\n.pdx.dk .pdx-wt { display: flex; align-items: center; gap: 20px; min-height: 62px; max-width: 1680px; margin: 0 auto; } .pdx.dk .pdx-wt .pdx-last { flex: 1; min-width: 0; font-size: 15px; } .pdx.dk .pdx-wt .pdx-hits { display: flex; align-items: center; gap: 12px; } .pdx.dk .pdx-wt .pdx-h { margin: 0; white-space: nowrap; }\n\n/* ── 點開才看的面板 ── */\n.pdx.pdx-ly { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; padding: max(16px, env(safe-area-inset-top)) 12px max(16px, env(safe-area-inset-bottom)); } .pdx.pdx-ly .pdx-ve { position: absolute; inset: 0; background: rgba(4, 5, 8, .78); }\n.pdx .pdx-dlg { display: flex; flex-direction: column; width: 100%; max-width: 560px; max-height: 100%; min-height: 0; background-color: #16181c; } .pdx .pdx-dh { flex: none; display: flex; align-items: center; gap: 10px; padding: 2px 4px 10px; border-bottom: 1px solid #6d5429; } .pdx .pdx-dh h3 { flex: 1; font-size: 21px; line-height: 1.3; color: #ffe3a3; }\n.pdx .pdx-db { flex: 1 1 auto; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding: 12px 4px; font-size: 15px; line-height: 1.65; scrollbar-width: thin; scrollbar-color: #8d6b34 transparent; } .pdx .pdx-db > * + * { margin-top: 12px; } .pdx .pdx-db h4 { color: var(--gold); font-size: 16px; } .pdx .pdx-db > ol:not(.pdx-lg) { list-style: decimal; padding-left: 22px; } .pdx .pdx-db > ul { list-style: square; padding-left: 20px; } .pdx .pdx-db > ol li + li, .pdx .pdx-db > ul li + li { margin-top: 8px; } .pdx .pdx-lg li { padding: 0 0 8px; border-bottom: 1px solid #3d3525; font-size: 14px; }\n.pdx .pdx-db .pdx-vs { gap: 8px; grid-template-columns: repeat(2, minmax(0, 1fr)); } .pdx .pdx-db .pdx-vs > span { padding: 8px; background: #24262b; box-shadow: none; border-radius: 6px; gap: 8px; font-size: 14px; } .pdx .pdx-db .pdx-vi img { width: 24px; }\n.pdx .pdx-dk2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .pdx .pdx-dk2 > span { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 0 11px; padding: 8px; background: #24262b; border-radius: 6px; line-height: 1.4; } .pdx .pdx-dk2 img { grid-row: span 2; width: 34px; height: auto; } .pdx .pdx-dk2 b { font-size: 14px; align-self: end; } .pdx .pdx-dk2 small { align-self: start; color: var(--soft); }\n.pdx .pdx-ac { display: flex; flex-wrap: wrap; gap: 10px; } .pdx .pdx-ac .pdx-b { flex: 1 1 120px; } .pdx .pdx-rm b { font-size: 24px; letter-spacing: .12em; color: var(--gold); }\n.pdx .pdx-vl .vol-row { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; } .pdx .pdx-vl input[type=range] { flex: 1 1 130px; min-width: 0; height: 44px; accent-color: #f0a92e; } .pdx .pdx-vl .btn { min-height: 44px; padding: 4px 14px; border: 0; border-radius: 6px; background: #2a2c31; color: var(--cream); font-weight: 700; box-shadow: inset 0 0 0 1px #6d6a62; } .pdx .pdx-vl .muted { color: var(--soft); font-size: 13px; }\n.pdx .pdx-rl { display: grid; gap: 12px; } .pdx .pdx-rl > div { display: flex; align-items: center; gap: 14px; line-height: 1.5; } .pdx .pdx-rl b { display: block; } .pdx .pdx-rl small { display: block; font-size: 14px; color: var(--soft); } .pdx .pdx-rl .pdx-av { margin-left: 4px; } .pdx .pdx-r9 { display: flex; gap: 16px; } .pdx .pdx-r9 .pdx-po { width: 128px; height: 158px; --pc: #b88a45; } .pdx .pdx-r9 > div { display: grid; align-content: start; gap: 8px; flex: 1; }\n\n/* ── 遊戲結束 ── */\n.pdx.pdx-end .pdx-main { flex: 1; min-height: 0; overflow: hidden auto; display: flex; flex-direction: column; gap: 14px; padding: 16px 12px; } .pdx.pdx-end .pdx-main > * { flex: none; } .pdx .pdx-res { text-align: center; padding: 6px 4px 8px; } .pdx .pdx-kk { display: inline-block; padding: 1px 16px; font-weight: 700; letter-spacing: .2em; color: var(--ink); background: var(--gold); border-radius: 3px; } .pdx .lose .pdx-kk, .pdx.lose .pdx-kk { background: #c9301f; color: #fff; }\n.pdx .pdx-res h1 { margin: 8px 0 4px; font-size: 38px; line-height: 1.25; letter-spacing: .06em; color: #ffe3a3; text-shadow: 0 0 18px rgba(255, 190, 70, .55), 0 2px 3px #000; } .pdx.lose .pdx-res h1 { color: #ffb9aa; text-shadow: 0 0 18px rgba(255, 70, 50, .6), 0 2px 3px #000; } .pdx .pdx-why { font-size: 17px; line-height: 1.5; text-wrap: balance; }\n.pdx .pdx-hf { display: flex; justify-content: center; gap: 12px; margin-top: 14px; } .pdx .pdx-hf > span { flex: 0 1 118px; min-width: 0; } .pdx .pdx-hf img { width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; object-position: 50% 0; background: #4a5568; box-shadow: 0 0 0 2px #c98f3a; } .pdx.lose .pdx-hf img { filter: saturate(.45) brightness(.85); } .pdx .pdx-hf b { display: block; margin-top: 6px; font-size: 14px; line-height: 1.4; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } .pdx.ph .pdx-hf.n4 { gap: 8px; }\n.pdx .pdx-sum { display: grid; gap: 12px; } .pdx .pdx-sum .pdx-vs { background: #1f2126; border-radius: 5px; } .pdx.ph .pdx-sum .pdx-vs { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 0; padding: 5px 0; } .pdx.ph .pdx-sum .pdx-vs > span { gap: 7px; } .pdx.ph .pdx-sum .pdx-vs > span:nth-child(3) { box-shadow: none; } .pdx .pdx-er2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 10px; } .pdx .pdx-er2 li { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 0 11px; padding: 4px; } .pdx .pdx-er2 .pdx-av.r { grid-row: span 2; } .pdx .pdx-er2 li > b { font: 900 15px/1.4 var(--serif); white-space: nowrap; }\n.pdx .pdx-dock.end { display: flex; gap: 10px; justify-content: center; } .pdx .pdx-dock.end .pdx-b { flex: 1 1 0; max-width: 260px; }\n.pdx.dk.pdx-end .pdx-main { display: grid; grid-template-columns: minmax(0, 560px) minmax(0, 520px); align-items: center; align-content: center; justify-content: center; gap: 24px; } .pdx.dk .pdx-res { padding: 22px 20px; } .pdx.dk .pdx-res h1 { font-size: 54px; } .pdx.dk .pdx-why { font-size: 21px; } .pdx.dk .pdx-hf > span { flex-basis: 128px; } .pdx.dk .pdx-sum { padding: 10px 8px; gap: 18px; }\n\n/* ── 開場 ── */\n.pdx.pdx-in .pdx-main { flex: 1; min-height: 0; overflow: hidden auto; display: grid !important; grid-template-columns: minmax(0, 1fr) !important; place-items: center; padding: 16px 12px; } .pdx.pdx-in .pdx-pn { width: 100%; max-width: 540px; display: grid; gap: 13px; padding: 12px 8px; text-align: center; } .pdx .pdx-fan { display: flex; justify-content: center; gap: 10px; } .pdx .pdx-fan span { width: 66px; height: 66px; border-radius: 50%; overflow: hidden; box-shadow: 0 0 0 2px #0c0d10, 0 0 0 4px #c98f3a; } .pdx .pdx-fan img { width: 100%; height: 100%; }\n.pdx.pdx-in h1 { font-size: 38px; line-height: 1.25; letter-spacing: .1em; color: #ffe3a3; text-shadow: 0 0 18px rgba(255, 190, 70, .55), 0 2px 3px #000; } .pdx.pdx-in p { text-wrap: pretty; } .pdx .pdx-re { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; } .pdx .pdx-re li:only-child { grid-column: 1 / -1; } .pdx .pdx-re li { display: flex; align-items: center; gap: 9px; min-height: 46px; padding: 4px 11px; text-align: left; background: #25272c; box-shadow: inset 0 0 0 1px #5d594c; border-radius: 6px; } .pdx .pdx-re .pdx-av { flex: none; width: 38px; height: 38px; } .pdx .pdx-re li > span { min-width: 0; line-height: 1.35; } .pdx .pdx-re b { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } .pdx .pdx-re small { display: block; color: var(--soft); } .pdx .pdx-re .ok { background: #2f3d22; box-shadow: inset 0 0 0 1px #8fc86a; } .pdx .pdx-re .ok small { color: #c7f0a6; } .pdx .pdx-cd { font-size: 14px; color: var(--soft); }\n\n/* ── 動態 ── */\n@media (prefers-reduced-motion: no-preference) {\n  .pdx .pdx-c.nw .pdx-d::after, .pdx .pdx-c.hit .pdx-d::after { animation: pdxPulse 1.3s ease-out 2; } @keyframes pdxPulse { 0% { transform: scale(.5); opacity: .2; } 45% { transform: scale(1.18); opacity: 1; } 100% { transform: none; } }\n  .pdx .pdx-c.nw.boom .pdx-bm { animation: pdxBoom .7s ease-out; } @keyframes pdxBoom { from { transform: scale(.2); opacity: 0; } 60% { transform: scale(1.5); opacity: 1; } }\n  .pdx .pdx-dr .pdx-card { animation: pdxFlip .5s ease-out backwards; } .pdx .pdx-dr .pdx-card:nth-child(2) { animation-delay: .35s; } @keyframes pdxFlip { from { transform: rotateY(88deg) scale(.85); opacity: .2; } }\n  .pdx .pdx-ic1.on, .pdx .pdx-e3 .on, .pdx .pdx-bo { animation: pdxIn .3s ease-out; } @keyframes pdxIn { from { transform: scale(.94); opacity: .35; } }\n  .pdx .pdx-pg { animation: pdxPg var(--t) linear both; } @keyframes pdxPg { from { transform: scaleX(0); } }\n  .pdx.pdx-fx { animation: pdxFx 2.6s both; } @keyframes pdxFx { 0% { opacity: 0; } 12%, 82% { opacity: 1; } 100% { opacity: 0; } }\n  .pdx .pdx-dlg { animation: pdxUp .16s ease-out; } @keyframes pdxUp { from { transform: translateY(14px); opacity: .4; } }\n}\n");
// 瘟疫危機：整頁畫面（夜晚的衛星監控室、金屬面板、金色燈條）。主程式 app.js 透過 MK_VIEWS.pandemic 呼叫
// 從開場、輪到我、等別人、棄牌、預報、抽牌和感染的過程，到勝利、失敗和再玩一次，都是這裡的整頁畫面
// 規則、倒數、權限都以房主的遊戲引擎為準（src/pandemic.js），這裡只負責顯示和送出 move、build、treat、share、cure、plan、end、event、forecast、discard
// 保密：玩家牌堆、感染牌堆只有張數；預報的 6 張牌只在正在排列的那位玩家的資料裡（P.forecast），這裡不推測、不留存
// 圖片由 tools/pandemic_art.py 切；城市座標在 src/pandemic.js 的 PD_CITY，對齊 img/map.webp（寬 1600、高 881）
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var COL = ["B", "Y", "K", "R"], W = 1600, H = 881, BOX = [0, 150, 1600, 800]; // BOX：所有城市、名稱和兩側航線標示的範圍，「查看全圖」時一定看得到
  function S() { return U.S(); }
  function me() { return S().me; }
  function esc(x) { return U.esc(x); }
  function A(n) { return "pandemic/img/" + n + ".webp?v=92a92a55"; }
  function img(n, cls) { return '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">'; }
  function phone() { return !(innerWidth >= 1100 && innerHeight >= 600); } // 和 pandemic.css 的 .ph／.dk 一致
  function still() { return !document.body.animate || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  // 名字很長時縮短（中文 6 個字、英文 12 個字以內照原樣）
  function cut(n) { var w = 0, o = "", a = Array.from(String(n || "")), Q = function (c) { return /[\x00-\xff]/.test(c) ? (/[A-Z@%]/.test(c) ? 1.5 : 1) : 2; }; if (a.reduce(function (t, c) { return t + Q(c); }, 0) <= 13) return a.join(""); for (var i = 0; w + Q(a[i]) <= 10; i++) { w += Q(a[i]); o += a[i]; } return o + "…"; }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0]; }
  function off(id) { var p = ply(id); return !p ? "" : p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function cn(P, k) { return P.city[k] ? P.city[k][0] : k; }
  function rn(P, X) { return P.roleInfo[X.r].n; }
  function who(X) { return X.owner === me() ? "你" : esc(cut(X.ownerName)); }
  function here(P, k) { return P.roles.filter(function (X) { return X.pos === k; }); }
  function cubesAt(P, k) { return (rp && rp.steps[rp.i].cubes || P.cubes)[k] || {}; }
  function has(L, x) { return L.indexOf(x) >= 0; }

  // ── 圖示（單色，照設計圖的樣子自己畫） ──
  var IC = {
    drive: "M3 13l2-5.2A2.6 2.6 0 0 1 7.4 6h9.200a2.6 2.6 0 0 1 2.4 1.8L21 13v5a1 1 0 0 1-1 1h-1.500a1 1 0 0 1-1-1v-1h-11v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM6.900 8.200L5.600 12h12.800l-1.300-3.800a.8.8 0 0 0-.7-.5H7.600a.8.8 0 0 0-.7.5zM6.500 13.600a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600zm11 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z",
    direct: "M20.500 3.500c-1-1-2.600-1-3.600 0L13 7.400 4.500 5 3 6.500l7 3.900-3.700 3.700-2.600-.4L2.500 15l3.800 2.700L9 21.500l1.300-1.200-.4-2.600 3.700-3.700 3.900 7 1.500-1.500L16.600 11l3.900-3.900c1-1 1-2.600 0-3.600z",
    charter: "M2.500 19h19v2h-19zM22.070 9.640c-.21-.8-1.040-1.280-1.840-1.060L14.920 10l-6.900-6.430-1.930.51 4.140 7.170-4.970 1.330-1.970-1.540-1.450.39 2.590 4.490L21 11.490c.81-.23 1.280-1.050 1.070-1.850z",
    shuttle: "M4 4h16v1.600h-7.200V8H15c3.300 0 6 2.400 6 5.400 0 1.500-1.200 2.600-2.700 2.600H11c-2 0-3.700-1.200-4.500-3L3 12V9l1.400.9L9 9.400c.7-.9 1.400-1.400 2.200-1.400V5.600H4zM14 9.800v3h4.900c-.4-1.700-2-3-3.900-3zM8 18h11v1.600H8z",
    pawn: "M12 2.500a3.400 3.400 0 0 1 2 6.150L16 17h1.500v3.500h-11V17H8l2-8.350a3.400 3.400 0 0 1 2-6.150z",
    ops: "M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9z",
    build: "M4 21V9h5V3h6v6h5v12h-6v-4h-4v4zM11.100 4.600v1.300H9.900v1.700h1.200v1.300h1.800V7.600h1.200V5.900h-1.200V4.600zM6.200 11.500v2h2v-2zm0 3.800v2h2v-2zm9.600-3.800v2h2v-2zm0 3.800v2h2v-2zM11 11.500v2h2v-2z",
    treat: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
    share: "M16 11c1.660 0 2.990-1.340 2.990-3S17.660 5 16 5s-3 1.340-3 3 1.340 3 3 3zm-8 0c1.660 0 2.990-1.340 2.990-3S9.660 5 8 5 5 6.340 5 8s1.340 3 3 3zm0 2c-2.330 0-7 1.170-7 3.500V19h14v-2.500C15 14.170 10.330 13 8 13zm8 0c-.29 0-.62.020-.97.050 1.160.84 1.970 1.970 1.970 3.450V19h6v-2.500c0-2.330-4.670-3.500-7-3.500z",
    cure: "M8.500 2h7v2H14v5.200l5.600 9.300a2.300 2.300 0 0 1-2 3.500H6.400a2.300 2.300 0 0 1-2-3.500L10 9.200V4H8.500zM11.900 10.200l-2.600 4.300h5.400l-2.600-4.300z",
    end: "M3 5l9 7-9 7zm9 0l9 7-9 7z",
    pin: "M12 2a7 7 0 0 0-7 7c0 5.200 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7zm0 9.600A2.600 2.600 0 1 1 12 6.400a2.600 2.600 0 0 1 0 5.200z",
    plan: "M12.500 8c-2.650 0-5.050.99-6.900 2.600L2 7v9h9l-3.620-3.620c1.390-1.160 3.160-1.880 5.120-1.880 3.540 0 6.550 2.310 7.600 5.500l2.370-.78C21.080 11.030 17.150 8 12.500 8z",
    moon: "M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z",
    full: "M3 3h7v2H5v5H3zm11 0h7v7h-2V5h-5zM3 14h2v5h5v2H3zm16 0h2v7h-7v-2h5z",
    zin: "M10.500 4h3v6.500H20v3h-6.500V20h-3v-6.500H4v-3h6.500z", zout: "M4 10.500h16v3H4z",
    event: "M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9z",
    ok: "M9.500 18.500L3 12l2.200-2.200 4.300 4.300L18.800 5 21 7.200z",
  };
  function ic(n, cls) { return '<svg class="pdx-ic ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' + IC[n] + '"/></svg>'; }

  // ── 畫面狀態，只留在自己的裝置上 ──
  // sel 點選的城市、mode 正在做的事（move treat share plan cure ops rm ev）、mover 調度員要移動的角色、how 篩選的移動方式、ev 正在打的事件卡、cure 選到的牌、fc 預報排好的順序、rm 要拆研究站時記住的動作、disc 選到要棄置的牌、res 堅韌人口選到的城市
  var sel = null, mode = null, mover = null, how = null, ev = null, cure = [], cureCol = "", fc = [], rm = null, disc = null, res = null;
  var sheet = "", back = "", open = {}, key = "", skey = "", sent = "", sentN = 0, gid = "", prev = null, top0 = true, swapAt = 0;
  var mv = { k: 0, x: 0, y: 0, full: null, w: 0, h: 0, ck: "" }, mapH = 0, glide = 0, moved = {}, curedFx = null, curedT = 0;
  var rp = null, rpT = 0; // 正在播放的過程（抽牌、疫情擴散、感染、爆發）
  function clearPick() { mode = null; how = null; ev = null; cure = []; rm = null; disc = null; res = null; }
  function reset() { clearPick(); sel = null; mover = null; fc = []; sheet = ""; open = {}; key = skey = sent = ""; prev = null; stopReplay(); curedFx = null; moved = {}; mv = { k: 0, x: 0, y: 0, full: null, w: 0, h: 0, ck: "" }; mapH = 0; placed = {}; top0 = true; }

  // ── 小零件 ──
  function ident(a, v) { return "pdx-" + (a + (v != null ? "-" + v : "")).replace(/[^\w-]/g, "_"); }
  // label 第一行、sub 第二行小字
  function btn(a, label, v, cls, dis, icon, sub) { return '<button type="button" class="pdx-b ' + (cls || "") + '" id="' + ident(a, v) + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + (icon && !/act/.test(cls) ? ic(icon) : "") + "<span><b" + (label.length > 6 && !/</.test(label) ? ' class="l7"' : "") + ">" + (/act/.test(cls) ? ic(icon) : "") + label + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</span></button>"; }
  function raw(a, label, cls, id, dis) { return '<button type="button" class="pdx-b ' + (cls || "") + '" id="' + id + '" data-a="' + a + '"' + (dis ? " disabled" : "") + "><span><b>" + label + "</b></span></button>"; }
  // 玩家的臉：和其他遊戲一樣用玩家自己在主介面選的頭像（MK_AV），同一間房不重複、每個人的畫面都一樣
  // 沒有頭像資料的人：八位人物用「這一局的代號」打散，照玩家順序分配，避開已經有人用的
  function faces() {
    var g = "pd" + (S().gid || ""), h = 7, i, L = [0, 1, 2, 3, 4, 5, 6, 7];
    for (i = 0; i < g.length; i++) h = (h * 33 + g.charCodeAt(i)) % 1000003;
    for (i = 7; i > 0; i--) { h = (h * 1103 + 12345) % 1000003; var j = h % (i + 1), t = L[i]; L[i] = L[j]; L[j] = t; }
    return MK_AV.cast(S().players.map(function (p) { return p.id; }), ["0", "1", "2", "3", "4", "5", "6", "7"], function (p, k) { return L[k % 8]; }, {});
  }
  function faceImg(f, big) { return f.charAt(0) === "@" ? '<img src="' + MK_AV.url(f.slice(1)) + '" alt="" draggable="false">' : img((big ? "h" : "f") + f); }
  function face(id, cls) { var f = faces()[id]; return f == null ? "" : '<span class="pdx-av ' + (cls || "") + '" data-face="' + f + '" aria-hidden="true">' + faceImg(f) + "</span>"; }
  function roleAv(P, X, cls) { return '<span class="pdx-av r ' + (cls || "") + '" style="--pc:' + P.roleInfo[X.r].c + '" aria-hidden="true">' + img("c-" + X.r) + "</span>"; }
  function owner(X) { return '<span class="pdx-own' + (X.owner === me() ? " me" : "") + '">' + face(X.owner) + "<b>" + who(X) + "</b>" + (off(X.owner) ? "<small>" + off(X.owner) + "</small>" : "") + "</span>"; }
  function cube(c, cls) { return '<i class="pdx-q ' + (cls || "") + '" style="background-image:url(' + A("q-" + c) + ')"></i>'; }
  function cubes(o, sep) { return COL.filter(function (c) { return o[c]; }).map(function (c) { return '<span class="pdx-qs">' + new Array(o[c] + 1).join(cube(c)) + "</span>"; }).join(sep || ""); }
  // 卡片：城市卡中間是地圖上的位置（截圖裡的地標插圖沒有提供），事件卡是插圖
  function card(P, c, o) {
    o = o || {};
    var isEv = c.t === "event", col = isEv ? "ev" : P.city[c.c][1], C = P.city[c.c], n = isEv ? P.events[c.c].n : C[0], on = !!o.on;
    var art = isEv ? '<span class="pdx-art">' + img("e-" + c.c) + "</span>" : '<span class="pdx-art">' + spot(C) + "</span>";
    var body = '<b class="pdx-cn' + (n.length > 5 ? " long" : "") + '">' + (n.length > 5 ? esc(n.slice(0, 4)) + "<br>" + esc(n.slice(4)) : esc(n)) + "</b>" + art + (o.tag ? "<small>" + o.tag + "</small>" : "") + (on ? '<i class="pdx-tick">' + ic("ok") + "</i>" : "");
    var cls = "pdx-card k-" + col + (on ? " on" : "") + (o.cls ? " " + o.cls : ""), lab = esc(n) + (isEv ? "，事件卡" : "，" + P.col[col] + "城市卡");
    if (!o.a) return '<span class="' + cls + '" data-card="' + esc(c.id) + '">' + body + "</span>";
    return '<button type="button" class="' + cls + '" id="' + ident("k", (o.pre || "") + c.id) + '" data-card="' + esc(c.id) + '" data-a="x.' + o.a + '" data-v="' + esc(o.v) + '" aria-label="' + lab + '"' + (o.on != null ? ' aria-pressed="' + on + '"' : "") + ">" + body + "</button>";
  }
  function spot(C) { return '<i class="pdx-sp" style="--x:' + C[2] + ";--y:" + C[3] + '"></i><u class="k-' + C[1] + '"></u>'; }
  function cityChip(P, k, o) { // 感染牌：城市名稱加顏色
    o = o || {};
    var C = P.city[k], b = (o.n ? "<em>" + o.n + "</em>" : "") + '<i class="pdx-dt k-' + C[1] + '"></i><b>' + esc(C[0]) + "</b>" + (o.sub ? "<small>" + o.sub + "</small>" : "");
    return o.a ? '<button type="button" class="pdx-chip k-' + C[1] + (o.on ? " on" : "") + '" id="' + ident(o.a, k) + '" data-a="x.' + o.a + '" data-v="' + k + '"' + (o.on != null ? ' aria-pressed="' + !!o.on + '"' : "") + ">" + b + "</button>" : '<span class="pdx-chip k-' + C[1] + (o.cls ? " " + o.cls : "") + '">' + b + "</span>";
  }

  // ── 倒數 ──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function clock() {
    var s = S(), end = s.timerEndsAt;
    if (!end || s.status !== "playing") return '<span class="pdx-ck em" aria-hidden="true"></span>';
    var n = secs(end);
    return '<span class="pdx-ck' + (n <= 15 ? " low" : "") + '" role="timer" aria-label="剩餘秒數"><b data-pdx-sec="' + end + '">' + n + "</b><small>秒</small></span>";
  }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".pdx [data-pdx-sec]").forEach(function (el) { var n = secs(+el.getAttribute("data-pdx-sec")); if (el.textContent !== String(n)) { el.textContent = n; var c = el.closest(".pdx-ck"); if (c) c.classList.toggle("low", n <= 15); } });
  }, 250);

  // ── 目前的狀況 ──
  function cur(P) { return P.roles[P.turn]; }
  function isMine(P) { return P.step === "act" && cur(P).owner === me(); }
  function needMe(P) { return P.need != null && P.roles[P.need] && P.roles[P.need].owner === me(); }
  function moving(P) { var R = cur(P); return mover != null && R.r === "dispatcher" && P.roles[mover] ? P.roles[mover] : R; }
  function canEvent(P) { return P.step !== "forecast" && P.step !== "over" && P.step !== "settling" && S().status === "playing"; }
  function myEvents(P) { var L = []; P.roles.forEach(function (X) { if (X.owner !== me()) return; X.hand.concat(X.stored ? [X.stored] : []).forEach(function (c) { if (c.t === "event") L.push({ X: X, c: c }); }); }); return L; }
  // 主要顯示的角色：輪到我就是那個角色，要棄牌就是要棄牌的角色，等別人時是下一個輪到我的角色
  function mainRole(P) {
    if (isMine(P)) return cur(P);
    if (needMe(P)) return P.roles[P.need];
    for (var i = 1; i <= P.roles.length; i++) { var X = P.roles[(P.turn + i) % P.roles.length]; if (X.owner === me()) return X; }
    return cur(P);
  }
  var HOW = { drive: "開車／渡輪", direct: "直飛", charter: "包機", shuttle: "接駁機", pawn: "調度到隊友身邊", ops: "營運專機" };
  function moves(P, R, T, to) {
    var o = [], st = P.stations;
    if (!to || to === T.pos) return o;
    if (has(P.city[T.pos][4].split(" "), to)) o.push({ how: "drive", sub: "移動（相鄰）" });
    if (has(st, T.pos) && has(st, to)) o.push({ how: "shuttle", sub: "研究站之間" });
    if (R.r === "dispatcher" && P.roles.some(function (X) { return X.i !== T.i && X.pos === to; })) o.push({ how: "pawn", sub: "與隊友同一座城市" });
    var dc = R.hand.filter(function (c) { return c.t === "city" && c.c === to; })[0], cc = R.hand.filter(function (c) { return c.t === "city" && c.c === T.pos; })[0];
    if (dc) o.push({ how: "direct", card: dc.id, sub: "棄置「" + cn(P, to) + "」卡" });
    if (cc) o.push({ how: "charter", card: cc.id, sub: "棄置「" + cn(P, T.pos) + "」卡" });
    if (R.r === "ops" && T.i === R.i && !P.opsUsed && has(st, R.pos) && R.hand.some(function (c) { return c.t === "city"; })) o.push({ how: "ops", sub: "棄置任一張城市卡" });
    return o;
  }
  // 地圖上要亮起來的城市：{城市: 用哪一種方式}。包機和營運專機能到任何城市，選了那種方式才全部亮起來
  function hotMap(P) {
    var o = {}, R = cur(P);
    if (rp) return o;
    if (rm) { P.stations.forEach(function (k) { o[k] = "pick"; }); return o; }
    if (mode === "ev" && ev) {
      if (ev.k === "airlift" && ev.role != null) Object.keys(P.city).forEach(function (k) { if (k !== P.roles[ev.role].pos) o[k] = "pick"; });
      if (ev.k === "grant") Object.keys(P.city).forEach(function (k) { if (!has(P.stations, k)) o[k] = "pick"; });
      if (ev.k === "resilient") P.idis.forEach(function (k) { o[k] = "pick"; });
      return o;
    }
    if (!isMine(P) || (mode && mode !== "move")) return o;
    var T = moving(P);
    Object.keys(P.city).forEach(function (k) {
      var L = moves(P, R, T, k), x = how ? L.filter(function (m) { return m.how === how; })[0] : L.filter(function (m) { return m.how !== "charter" && m.how !== "ops"; })[0];
      if (x) o[k] = x.how;
    });
    return o;
  }
  // 對局紀錄最後一次感染前後的爆發：重新整理之後也標得出來
  function booms(P) {
    var L = S().log, i = L.length - 1, out = [], re = /^(.+) 爆發（/, name = {}, done = false;
    Object.keys(P.city).forEach(function (k) { name[P.city[k][0]] = k; });
    while (i >= 0 && !/^(感染：|寧靜之夜，本次|疫情擴散：)/.test(L[i].text) && !re.test(L[i].text)) i--;
    for (; i >= 0; i--) { // 從最後一次感染往回看，直到那回合的行動為止
      var t = L[i].text, m = re.exec(t); if (m) { if (name[m[1]]) out.push(name[m[1]]); continue; }
      if (/^(感染：|寧靜之夜，本次)/.test(t)) { if (done) break; done = true; } else if (!/^(疫情擴散：|時間到，自動棄牌)/.test(t)) break;
    }
    return out;
  }

  // ═════════ 地圖 ═════════
  // 地圖和航線跟著倍率放大，城市標記、方塊、名稱維持同樣大小；名稱會自己找空位，太擠時移到旁邊用細線連回城市
  var placed = {}, rects = {}, layKey = "";
  function fullK(w, h) { return Math.max(Math.min(w / (BOX[2] - BOX[0]), h / (BOX[3] - BOX[1])), Math.min(w / W, h / H)); }
  function nearK() { return phone() ? 1.12 : 1.15; }
  function isFull() { return mv.full == null ? !phone() : mv.full; }
  function clampView() {
    var w = mv.w, h = mv.h, kw = mv.k * W, kh = mv.k * H;
    mv.x = kw <= w ? (w - kw) / 2 : Math.min(0, Math.max(w - kw, mv.x)); mv.y = kh <= h ? (h - kh) / 2 : Math.min(0, Math.max(h - kh, mv.y));
  }
  function look(k, cx, cy) { mv.k = k; mv.x = mv.w / 2 - k * cx; mv.y = mv.h / 2 - k * cy; clampView(); }
  function fit() { look(fullK(mv.w, mv.h), (BOX[0] + BOX[2]) / 2, (BOX[1] + BOX[3]) / 2); }
  function zoomAt(k, px, py) { // 以畫面上的一點為中心縮放
    k = Math.max(fullK(mv.w, mv.h), Math.min(3.2, k)); var X = (px - mv.x) / mv.k, Y = (py - mv.y) / mv.k; mv.k = k; mv.x = px - X * k; mv.y = py - Y * k; clampView(); mv.full = k <= fullK(mv.w, mv.h) * 1.02;
  }
  function inView(C, pad) { var x = mv.x + mv.k * C[2], y = mv.y + mv.k * C[3]; return x > pad && x < mv.w - pad && y > pad && y < mv.h - pad; }
  function worldStyle() { return "--k:" + mv.k.toFixed(4) + ";transform:translate3d(" + mv.x.toFixed(1) + "px," + mv.y.toFixed(1) + "px,0)"; }
  function tiny() { return mv.k < 0.42; } // 手機看全圖：名稱只寫重要的城市，標記縮小

  var EDGE = [["sf", "tokyo"], ["sf", "manila"], ["la", "sydney"]]; // 跨太平洋：從地圖一邊出去、另一邊進來
  function edgeY(P, a, b) { var A1 = P.city[a], B1 = P.city[b]; return A1[3] + (B1[3] - A1[3]) * A1[2] / (A1[2] + W - B1[2]); }
  function routes(P, from) {
    var s = "", C = P.city, seen = {};
    EDGE.forEach(function (e) { var a = C[e[0]], b = C[e[1]], y = edgeY(P, e[0], e[1]), on = from === e[0] || from === e[1]; seen[e.join()] = seen[e[1] + "," + e[0]] = 1; s += '<path class="sea' + (on ? " on" : "") + '" d="M' + a[2] + " " + a[3] + " L0 " + y.toFixed(1) + "M" + b[2] + " " + b[3] + " L" + W + " " + y.toFixed(1) + '"/>'; });
    Object.keys(C).forEach(function (a) {
      C[a][4].split(" ").forEach(function (b) {
        if (a > b || seen[a + "," + b]) return;
        var x1 = C[a][2], y1 = C[a][3], x2 = C[b][2], y2 = C[b][3], d = Math.hypot(x2 - x1, y2 - y1), up = d > 130 ? Math.min(60, d * .11) : 0;
        s += '<path class="' + (from === a || from === b ? "on" : "") + '" d="M' + x1 + " " + y1 + (up ? " Q" + (x1 + x2) / 2 + " " + ((y1 + y2) / 2 - up * 1.5).toFixed(0) + " " : " L") + x2 + " " + y2 + '"/>';
      });
    });
    return s;
  }
  // 每座城市的標籤（名稱、研究站、方塊）找位置：離城市近、不蓋到別的城市和標籤
  function layout(P, info) {
    var k = mv.k, t = tiny(), keys = Object.keys(P.city), I = {}, bx = isFull() ? [-mv.x, -mv.x + mv.w] : [0, W * k], sig = k.toFixed(3) + bx.join() + keys.map(function (c) { return info[c].sig; }).join();
    if (sig === layKey) return rects;
    var obs = [];
    keys.forEach(function (c) {
      var q = info[c], x = P.city[c][2] * k, y = P.city[c][3] * k, r = q.r;
      obs.push({ c: c, a: [x - r, y - r, x + r, y + r] });
      if (q.pw) { var pw = (t ? 12 : 19), ph = (t ? 19 : 30), w = pw + (q.pw - 1) * (t ? 8 : 13); obs.push({ c: c, own: 1, a: [x - w / 2, y - ph - (t ? 1 : 2), x + w / 2, y] }); }
      if (q.w) I[c] = { x: x, y: y, r: r, w: q.w, h: q.h, pw: q.pw };
    });
    if (!t) EDGE.forEach(function (e) { var y = edgeY(P, e[0], e[1]) * k, a = P.city[e[1]][0].length * 13 + 22, b = P.city[e[0]][0].length * 13 + 22; obs.push({ a: [bx[0], y - 9, bx[0] + a, y + 9] }, { a: [bx[1] - b, y - 9, bx[1], y + 9] }); });
    var D = [[1, 0, 0], [-1, 0, 1], [0, 1, 1], [0, -1, 3], [.8, .8, 2], [-.8, .8, 2], [.8, -.8, 3], [-.8, -.8, 3], [.95, .4, 3], [-.95, .4, 3], [.95, -.4, 3], [-.95, -.4, 3]], G = [1, 7, 15, 25, 37, 51, 67, 85, 105];
    var all = Object.keys(I), out = {}, near = {}; // 重要的（目前位置、選到的）和最擠的先排
    all.forEach(function (c) { near[c] = all.reduce(function (n, d) { return n + (Math.hypot(I[d].x - I[c].x, I[d].y - I[c].y) < 95 ? 1 : 0); }, 0) + (info[c].top ? 100 : 0); });
    var ord = all.slice().sort(function (a, b) { return near[b] - near[a]; });
    function over(a, b, m) { var w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + m, h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + m; return w > 0 && h > 0 ? w * h : 0; }
    function best(c) {
      var q = I[c], bst = null;
      G.forEach(function (g, gi) { D.forEach(function (d, di) {
        var cx = q.x + d[0] * (q.r + g) + Math.sign(d[0]) * q.w / 2, cy = q.y + d[1] * (q.r + g) + (Math.abs(d[1]) > .5 ? Math.sign(d[1]) * q.h / 2 : 0); if (d[1] < 0 && q.pw && Math.abs(d[0]) < .9) cy -= t ? 14 : 24;
        var a = [cx - q.w / 2, cy - q.h / 2, cx + q.w / 2, cy + q.h / 2], cost = g * .55 + d[2] * 1.5; if (bst && cost >= bst.cost + 9) return;
        if (a[0] < Math.max(0, bx[0]) + 3 || a[1] < 3 || a[2] > Math.min(W * k, bx[1]) - 3 || a[3] > H * k - 3) cost += 400;
        for (var i = 0; i < obs.length; i++) { var o = obs[i], v = over(a, o.a, o.c === c ? 0 : 2); if (v) cost += o.c === c && !o.own ? 6 : 26 + v * .6; }
        for (var e in out) if (e !== c) { var u = over(a, out[e].a, 2); if (u) cost += 40 + u * .8; }
        if (g > 7) for (var f in I) if (f !== c && segHit(q.x, q.y, cx, cy, I[f].x, I[f].y, I[f].r)) cost += 14; // 細線不要穿過別的城市
        var id = gi * 20 + di; if (placed[c] === id) cost -= 5; // 內容變了也盡量留在原位
        if (!bst || cost < bst.cost) bst = { a: a, cost: cost, id: id, g: g };
      }); });
      return bst;
    }
    ord.forEach(function (c) { out[c] = best(c); });
    for (var n = 0; n < 3; n++) ord.forEach(function (c) { if (out[c].cost > 6) { delete out[c]; out[c] = best(c); } });
    ord.forEach(function (c) { placed[c] = out[c].id; });
    layKey = sig; rects = out; return out;
  }
  function segHit(x1, y1, x2, y2, px, py, r) { var dx = x2 - x1, dy = y2 - y1, t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1); return t > 0 && t < 1 && Math.hypot(x1 + t * dx - px, y1 + t * dy - py) < r + 1; }

  function map(P) {
    var hot = hotMap(P), R = cur(P), T = isMine(P) ? moving(P) : R, t = tiny(), info = {}, step = rp && rp.steps[rp.i], st = rp ? [] : booms(P), ord = P.step === "forecast" && P.forecast ? fc : [];
    var hit = rp ? [] : P.lastInfect, now = step && step.hl || [], inFc = P.step === "forecast" && P.forecast || [];
    Object.keys(P.city).forEach(function (c) {
      var q = cubesAt(P, c), n = COL.reduce(function (a, x) { return a + (q[x] || 0); }, 0), sta = has(P.stations, c), pw = here(P, c).length, imp = sel === c || T.pos === c || (has(now, c) && (!t || now[0] === c)) || (!t && (has(inFc, c) || (hot[c] && hot[c] !== "pick")));
      var nm = t ? imp : 1, L = P.city[c][0].length, cw = COL.reduce(function (a, x) { return a + (q[x] ? q[x] * (t ? 8 : 12) + 3 : 0); }, 0), w = Math.max(nm ? L * 13 + 7 : 0, cw + (cw ? 5 : 0)) + (sta && !t ? 21 : 0), h = (nm ? 17 : 0) + (n ? (t ? 10 : 14) : 0);
      if (sta && !t) h = Math.max(h, 20);
      info[c] = { w: w, h: h, r: t ? 5 : hot[c] && hot[c] !== "pick" ? (sel === c ? 24 : 11) : sel === c ? 21 : 8, nm: nm, pw: pw, top: imp && !t, sig: [w, h, pw, hot[c] ? 1 : 0, sel === c ? 1 : 0].join("/") };
    });
    var L = layout(P, info), k = mv.k, lead = "", h = "";
    Object.keys(P.city).forEach(function (c) {
      var C = P.city[c], q = cubesAt(P, c), a = L[c], x = C[2] * k, y = C[3] * k, tag = "", sta = has(P.stations, c), n = COL.reduce(function (s, z) { return s + (q[z] || 0); }, 0), w = hot[c], no = ord.indexOf(c);
      if (a) {
        var qs = cubes(q), g = a.a;
        tag = '<span class="pdx-tg' + (sta && !t ? " st" : "") + '" style="left:' + (g[0] - x).toFixed(1) + "px;top:" + (g[1] - y).toFixed(1) + "px;width:" + (g[2] - g[0]).toFixed(1) + 'px">' + (sta && !t ? img("station", "pdx-si") : "") + "<span>" + (info[c].nm ? "<b>" + esc(C[0]) + "</b>" : "") + (qs ? "<em>" + qs + "</em>" : "") + "</span></span>";
        if (a.g > 7) { var ex = Math.max(g[0], Math.min(g[2], x)), ey = Math.max(g[1], Math.min(g[3], y)); var ld = 'd="M' + x.toFixed(1) + " " + y.toFixed(1) + "L" + ex.toFixed(1) + " " + ey.toFixed(1) + '"/>'; lead += '<path class="u" ' + ld + '<path class="k-' + C[1] + '" ' + ld; }
      }
      var cls = "pdx-c k-" + C[1] + (w ? w === "pick" ? " pick" : " hot h-" + w : "") + (sel === c ? " sel" : "") + (T.pos === c && !rp ? " me" : "") + (has(hit, c) ? " hit" : "") + (has(st, c) || (step && step.t === "boom" && step.c === c) ? " boom" : "") + (has(now, c) ? " nw" : "") + (has(inFc, c) ? " fc" + (no >= 0 ? " no" : "") : "") + (n >= 3 && COL.some(function (z) { return q[z] >= 3; }) ? " mx" : "");
      var lab = C[0] + "，" + (COL.filter(function (z) { return q[z]; }).map(function (z) { return P.col[z] + "方塊 " + q[z] + " 個"; }).join("，") || "沒有疫情") + (sta ? "，有研究站" : "") + here(P, c).map(function (X) { return "，" + rn(P, X); }).join("") + (w && w !== "pick" ? "，可以前往：" + HOW[w] : "");
      h += '<button type="button" class="' + cls + '" id="pdx-c-' + c + '" data-a="x.city" data-v="' + c + '" data-n="' + n + '" style="--x:' + C[2] + ";--y:" + C[3] + '" aria-label="' + esc(lab) + '"><i class="pdx-d">' + (no >= 0 ? "<em>" + (no + 1) + "</em>" : w && w !== "pick" && !t ? ic(w) : "") + "</i>" + (has(st, c) || (step && step.t === "boom" && step.c === c) ? img("boom", "pdx-bm") : "") + (sta && t ? '<i class="pdx-ts"></i>' : "") + tag + "</button>";
    });
    var cnt = {}, pawns = P.roles.map(function (X) { var C = P.city[X.pos], n = here(P, X.pos).length, i = cnt[X.pos] = (cnt[X.pos] || 0) + 1, dx = (i - 1 - (n - 1) / 2) * (t ? 8 : 13); return '<span class="pdx-pw' + (X.i === T.i && !rp ? " on" : "") + (moved[X.i] && Date.now() - moved[X.i] < 900 ? " go" : "") + '" id="pdx-pw-' + X.i + '" data-pos="' + X.pos + '" style="--x:' + C[2] + ";--y:" + C[3] + ";--dx:" + dx + 'px">' + img("pawn-" + X.r) + "</span>"; }).join("");
    var x0 = isFull() ? -mv.x : 0, x1 = isFull() ? -mv.x + mv.w : W * mv.k, edge = t ? "" : EDGE.map(function (e) { var y = edgeY(P, e[0], e[1]); return '<span class="pdx-ed l" style="--y:' + y.toFixed(1) + ";left:" + (Math.max(0, x0) + 4).toFixed(1) + 'px">' + esc(cn(P, e[1])) + '</span><span class="pdx-ed r" style="--y:' + y.toFixed(1) + ";left:" + (Math.min(W * mv.k, x1) - 4).toFixed(1) + 'px">' + esc(cn(P, e[0])) + "</span>"; }).join("");
    var fullB = isFull();
    return '<section class="pdx-map' + (t ? " tiny" : "") + (fullB ? " all" : "") + (rp ? " play" : "") + '" id="pdx-map" aria-label="世界地圖"><div class="pdx-world' + (Date.now() - glide < 700 ? " glide" : "") + '" id="pdx-world" style="' + worldStyle() + '">' + img("map", "pdx-land") + '<img class="pdx-land" src="pandemic/img/coast.svg?v=92a92a55" alt="" draggable="false"><svg class="pdx-net" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + routes(P, isMine(P) && !mode ? T.pos : "") + '</svg><svg class="pdx-lead" aria-hidden="true">' + lead + "</svg>" + edge + h + pawns + '</div><div class="pdx-ov">' + (P.quiet ? '<span class="pdx-nt">' + ic("moon") + "寧靜之夜</span>" : "") + '</div><div class="pdx-zm">' + (phone() ? "" : zb("zin", "放大地圖") + zb("zout", "縮小地圖")) + '<button type="button" class="pdx-zf" id="pdx-zoom" data-a="x.zoom">' + ic("full") + "<b>" + (fullB ? "放大地圖" : "查看全圖") + "</b></button></div></section>";
    function zb(a, l) { return '<button type="button" class="pdx-zi" id="pdx-' + a + '" data-a="x.' + a + '" aria-label="' + l + '">' + ic(a) + "</button>"; }
  }

  // ── 手指和滑鼠：拖曳、兩指縮放、滾輪、點兩下放大。點選時挑最近的城市（歐洲、東亞的城市靠得很近） ──
  var pts = {}, drag = null, noClick = 0, lastTap = 0;
  function mapEl() { return document.getElementById("pdx-map"); }
  function paint(z) { var w = document.getElementById("pdx-world"); if (!w) return; w.classList.remove("glide"); w.style.setProperty("--k", mv.k.toFixed(4)); w.style.transform = "translate3d(" + mv.x.toFixed(1) + "px," + mv.y.toFixed(1) + "px,0)"; if (z) w.classList.add("zooming"); }
  function nPts() { return Object.keys(pts); }
  function bind(m) {
    if (m._pdx) return; m._pdx = 1;
    m.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".pdx-zm") || (e.pointerType === "mouse" && e.button)) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var L = nPts();
      drag = { x: mv.x, y: mv.y, k: mv.k, sx: e.clientX, sy: e.clientY, moved: drag ? drag.moved : false };
      if (L.length === 2) { var a = pts[L[0]], b = pts[L[1]]; drag.d = Math.hypot(a.x - b.x, a.y - b.y); drag.moved = true; }
    });
    window.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId] || !drag) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var L = nPts(), r = m.getBoundingClientRect();
      if (L.length === 2 && drag.d) { var a = pts[L[0]], b = pts[L[1]], d = Math.hypot(a.x - b.x, a.y - b.y); mv.x = drag.x; mv.y = drag.y; mv.k = drag.k; zoomAt(drag.k * d / drag.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); paint(true); return; }
      if (L.length !== 1) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 7) return;
      drag.moved = true; mv.x = drag.x + dx; mv.y = drag.y + dy; clampView(); paint();
    });
    var up = function (e) {
      if (!pts[e.pointerId]) return; delete pts[e.pointerId];
      if (nPts().length) { var q = pts[nPts()[0]]; drag = { x: mv.x, y: mv.y, k: mv.k, sx: q.x, sy: q.y, moved: true }; return; }
      if (drag && drag.moved) { noClick = Date.now(); U.render(); } drag = null;
    };
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    m.addEventListener("wheel", function (e) { e.preventDefault(); var r = m.getBoundingClientRect(); zoomAt(mv.k * Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); paint(true); clearTimeout(m._w); m._w = setTimeout(function () { U.render(); }, 140); }, { passive: false });
    m.addEventListener("focusin", function (e) { // 用鍵盤移到畫面外的城市：把地圖移過去
      var c = e.target.closest && e.target.closest(".pdx-c"), P = S().party, C = c && P && P.city[c.getAttribute("data-v")]; if (!C || isFull() || inView(C, 20) || !e.target.matches(":focus-visible")) return;
      look(mv.k, C[2], C[3]); paint();
    });
    m.addEventListener("click", function (e) {
      if (e.target.closest(".pdx-zm")) return;
      if (Date.now() - noClick < 350) { e.stopPropagation(); e.preventDefault(); return; }
      if (!e.detail) return; // 用鍵盤按的：照原本的城市
      var r = m.getBoundingClientRect(), w = document.getElementById("pdx-world").getBoundingClientRect(), x = e.clientX - w.left, y = e.clientY - w.top, best = null, bd = 34, P = S().party; e.stopPropagation();
      Object.keys(rects).forEach(function (c) { var a = rects[c].a; if (x >= a[0] - 2 && x <= a[2] + 2 && y >= a[1] - 2 && y <= a[3] + 2) { best = c; bd = 0; } });
      if (bd) Object.keys(P.city).forEach(function (c) { var d = Math.hypot(P.city[c][2] * mv.k - x, P.city[c][3] * mv.k - y); if (d < bd) { bd = d; best = c; } });
      if (best) return V.pandemic.click("city", best);
      if (Date.now() - lastTap < 320) { zoomAt(isFull() ? nearK() : mv.k * 1.6, e.clientX - r.left, e.clientY - r.top); glide = 0; U.render(); } lastTap = Date.now();
    }, true);
  }

  // ═════════ 最上面：現在的狀況、倒數、爆發、感染率、解藥 ═════════
  function title(P) {
    var R = cur(P), o = { t: "", s: "", go: false };
    if (rp) { var x = rp.steps[rp.i]; o.t = { draw: "抽牌", rate: "疫情擴散", epi: "疫情擴散", back: "疫情擴散", inf: "感染城市", quiet: "寧靜之夜", boom: "爆發" }[x.t] || "感染城市"; o.s = rn(P, P.roles[rp.role]) + "（" + who(P.roles[rp.role]) + "）"; o.bad = /rate|epi|back|boom/.test(x.t); return o; }
    if (P.step === "act") {
      o.go = isMine(P); o.pips = true;
      if (o.go) { o.t = "輪到你的" + rn(P, R); o.s = "還有 " + P.left + " 個行動"; } else { o.t = "輪到 " + esc(cut(R.ownerName)) + " 的" + rn(P, R); o.s = "剩 " + P.left + " 個行動"; }
    } else if (P.step === "discard") { var N = P.roles[P.need]; o.go = needMe(P); if (o.go) { o.t = "手牌超過 7 張"; o.s = "棄置 1 張" + (phone() ? "" : "（也可以打出事件卡）"); } else { o.t = "等待 " + rn(P, N); o.s = "棄牌中…（" + who(N) + "）"; } }
    else if (P.step === "forecast") { var F = P.roles[P.need]; o.go = needMe(P); if (o.go) { o.t = "預報"; o.s = "依你想要的順序排列感染牌"; } else { o.t = "等待 " + rn(P, F); o.s = "排列預報中…（" + who(F) + "）"; } }
    else { o.t = P.win ? "拯救世界" : "疫情失控"; o.bad = !P.win; }
    return o;
  }
  function round() { var m = /第 (\d+) 輪/.exec((S().party || {}).progress || ""); return m ? m[1] : ""; }
  function header(P, ph) {
    var o = title(P), dots = "", i; if (o.pips) { for (i = 0; i < 4; i++) dots += '<i class="' + (i < P.left ? "on" : "") + '"></i>'; dots = '<span class="pdx-ap" aria-hidden="true">' + dots + "</span>"; }
    var nav = ph ? '<button type="button" id="pdx-menu" data-a="x.sheet" data-v="menu">選單</button>' : '<button type="button" id="pdx-rules" data-a="x.sheet" data-v="rules">規則</button><button type="button" id="pdx-log" data-a="x.sheet" data-v="log">紀錄</button><button type="button" id="pdx-menu" data-a="x.sheet" data-v="menu">選單</button>';
    var b = busy();
    return '<header class="pdx-hd' + (o.go ? " go" : "") + (o.bad ? " bad" : "") + '">' + (ph ? "" : "<h1>瘟疫危機</h1>") + '<div class="pdx-now' + (o.t.replace(/&\w+;/g, "x").length > 11 ? " lg" : "") + '" role="status" aria-live="polite"><h2>' + o.t + "</h2><p>" + dots + "<span>" + (b ? "送出中…" : o.s) + "</span></p></div>" + clock() + "<nav>" + nav + "</nav></header>";
  }
  var CURE = ["未研發", "已研發", "已根除"];
  function supply(P, c) { if (!rp || !rp.steps[rp.i].cubes) return P.supply[c]; var q = rp.steps[rp.i].cubes, n = 24; Object.keys(q).forEach(function (k) { n -= q[k][c] || 0; }); return n; }
  function vials(P) { return '<div class="pdx-vs">' + COL.map(function (c) { var s = P.cured[c] || 0; return '<span class="k-' + c + " cs" + s + '" data-cure="' + s + '" aria-label="' + P.col[c] + "，" + CURE[s] + "，方塊剩 " + supply(P, c) + ' 個"><span class="pdx-vi">' + img("v-" + c) + (s === 2 ? ic("ok") : "") + "</span><b>" + supply(P, c) + "</b><em>" + CURE[s] + "</em></span>"; }).join("") + "</div>"; }
  function outNow(P) { return rp ? rp.steps[rp.i].out : P.outbreaks; }
  function rateNow(P) { return rp ? rp.steps[rp.i].rate : P.rateIdx; }
  function trackOut(P) { var h = "", n = outNow(P); for (var i = 0; i <= P.maxOut; i++) h += '<i class="' + (i === n ? "on" : i < n ? "past" : "") + (i === P.maxOut ? " end" : "") + '">' + i + "</i>"; return '<span class="pdx-tk o" aria-label="爆發 ' + n + "，上限 " + P.maxOut + '">' + h + "</span>"; }
  function trackRate(P) { var n = rateNow(P); return '<span class="pdx-tk r" aria-label="感染率 ' + P.rates[n] + '">' + P.rates.map(function (r, i) { return '<i class="' + (i === n ? "on" : i < n ? "past" : "") + '">' + r + "</i>"; }).join("") + "</span>"; }
  function status(P, ph) {
    var out = outNow(P), rate = P.rates[rateNow(P)], bad = out >= P.maxOut - 2;
    if (ph) return '<button type="button" class="pdx-st" id="pdx-info" data-a="x.sheet" data-v="info" aria-label="查看爆發、感染率、感染棄牌堆"><span class="pdx-r1"><span class="rd"><b>第 ' + round() + ' 輪</b></span><span class="' + (bad ? "bad" : "") + '"><small>爆發</small><b>' + out + "/" + P.maxOut + "</b></span><span><small>感染率</small><b>" + rate + "</b></span><span><small>牌堆</small><b>" + P.pdeckN + "</b></span><span><small>流行病</small><b>" + P.epiLeft + "</b></span></span>" + vials(P) + "</button>";
    return '<section class="pdx-st"><div class="pdx-r1"><span class="' + (bad ? "bad" : "") + '">' + img("boom", "pdx-gi") + "<small>爆發</small>" + trackOut(P) + "</span><span>" + img("rate", "pdx-gi") + "<small>感染率</small>" + trackRate(P) + "</span><span>" + img("back-p", "pdx-gi c") + "<small>牌堆</small><b>" + P.pdeckN + "</b></span><span><small>流行病</small><b>" + P.epiLeft + "</b></span><span><small>第</small><b>" + round() + "</b><small>輪</small></span></div>" + '<div class="pdx-r2">' + vials(P) + '<button type="button" class="pdx-lk" id="pdx-info" data-a="x.sheet" data-v="info">' + img("back-i", "pdx-gi c") + "感染棄牌堆 " + P.idis.length + "</button></div></section>";
  }

  // ═════════ 角色 ═════════
  function handCards(P, X, o) {
    if (o.mini) return '<div class="pdx-mh">' + (X.hand.concat(X.stored ? [X.stored] : []).map(function (c) {
      var isEv = c.t === "event", t = '<i class="pdx-dt k-' + (isEv ? "ev" : P.city[c.c][1]) + '"></i><b>' + esc(isEv ? P.events[c.c].n : cn(P, c.c)) + "</b>", cl = "pdx-mc" + (isEv ? " ev" : " k-" + P.city[c.c][1]) + (sel && sel === c.c ? " on" : "");
      return '<span class="' + cl + '" data-card="' + esc(c.id) + '">' + t + "</span>";
    }).join("") || '<span class="pdx-no">沒有牌</span>') + "</div>";
    var mineR = X.owner === me(), evOk = mineR && canEvent(P) && !rp, L = X.hand.map(function (c) {
      if (c.t === "event") return card(P, c, evOk ? { a: "ev", v: X.i + ":" + c.id + ":" + c.c, on: mode === "ev" && ev && ev.card === c.id ? true : null, pre: o.pre } : { pre: o.pre });
      return card(P, c, { a: "city", v: c.c, pre: o.pre, cls: sel === c.c ? "here" : "" });
    });
    if (X.stored) L.push(card(P, X.stored, evOk ? { a: "ev", v: X.i + ":" + X.stored.id + ":" + X.stored.c, tag: "角色卡上", pre: o.pre } : { tag: "角色卡上", pre: o.pre }));
    return '<div class="pdx-hand n' + Math.min(9, L.length) + '">' + (L.join("") || '<p class="pdx-no">沒有牌</p>') + "</div>";
  }
  function roleMain(P, X) {
    var I = P.roleInfo[X.r], ot = myEvents(P).filter(function (e) { return e.X !== X; });
    return '<section class="pdx-pn pdx-role main' + (X.i === P.turn && P.step === "act" ? " turn" : "") + '" data-role="' + X.i + '" data-r="' + X.r + '" style="--pc:' + I.c + '"><div class="pdx-rh"><span class="pdx-po" aria-hidden="true">' + img("b-" + X.r) + '</span><div class="pdx-ri"><p class="pdx-rn"><b>' + I.n + "</b>" + owner(X) + '</p><p class="pdx-lo">' + ic("pin") + "<b>" + esc(cn(P, X.pos)) + "</b><small>手牌 " + X.hand.length + "/7</small></p><p class=\"pdx-ab\">" + esc(I.d) + "</p></div></div>" + handCards(P, X, { pre: "m" }) + (phone() && isMine(P) && X === cur(P) && X.r === "planner" && !X.stored && P.pdisEvents.length ? '<button type="button" class="pdx-lk wide" id="pdx-planMode" data-a="x.planMode">' + ic("plan") + "取回事件卡（棄牌堆有 " + P.pdisEvents.length + " 張）</button>" : "") + (ot.length && canEvent(P) ? '<button type="button" class="pdx-lk wide" id="pdx-evs" data-a="x.sheet" data-v="evs">' + ic("event") + "其他角色的事件卡（" + ot.length + "）</button>" : "") + "</section>";
  }
  function roleRow(P, X) {
    var I = P.roleInfo[X.r], op = !phone() || open["r" + X.i] === true, turn = X.i === P.turn && P.step !== "over", ph = phone();
    var hd = roleAv(P, X) + '<span class="pdx-rt"><span class="pdx-rn"><b>' + I.n + "</b>" + (turn ? "<em>行動中</em>" : "") + owner(X) + '</span><span class="pdx-lo">' + ic("pin") + "<b>" + esc(cn(P, X.pos)) + "</b><small>手牌 " + X.hand.length + "/7" + (X.stored ? "・存放「" + esc(P.events[X.stored.c].n) + "」" : "") + "</small></span></span>";
    return '<div class="pdx-pn pdx-role rw' + (turn ? " turn" : "") + '" data-role="' + X.i + '" data-r="' + X.r + '" style="--pc:' + I.c + '">' + (ph ? '<button type="button" class="pdx-rb" id="pdx-role-' + X.i + '" data-a="x.open" data-v="r' + X.i + '" aria-expanded="' + op + '">' + hd + '<i class="pdx-ar"></i></button>' : '<button type="button" class="pdx-rb" id="pdx-role-' + X.i + '" data-a="x.sheet" data-v="role:' + X.i + '" aria-label="' + I.n + '的說明">' + hd + "</button>") + (op ? (ph ? '<p class="pdx-ab">' + esc(I.d) + "</p>" : "") + handCards(P, X, { pre: "o", mini: !ph }) : "") + "</div>";
  }
  function others(P, X) { return '<section class="pdx-others"><h3 class="pdx-h">其他角色</h3>' + P.roles.filter(function (Y) { return Y !== X; }).map(function (Y) { return roleRow(P, Y); }).join("") + "</section>"; }
  function lastLine(P) { return P.last ? '<p class="pdx-last"><b>最新動態</b><span>' + shortLog(P.last.text) + "</span></p>" : ""; }
  function shortLog(t) { S().players.map(function (p) { return p.name; }).filter(function (n) { return n && cut(n) !== n; }).sort(function (a, b) { return b.length - a.length; }).forEach(function (n) { t = t.split(n).join(cut(n)); }); return esc(t); }
  function hits(P) { return P.lastInfect.length ? '<section class="pdx-hits"><h3 class="pdx-h">最新感染</h3><p>' + P.lastInfect.map(function (k) { return cityChip(P, k); }).join("") + "</p></section>" : ""; }

  // ═════════ 行動 ═════════
  function shares(P, R) {
    var L = [];
    here(P, R.pos).forEach(function (O) {
      if (O.i === R.i) return;
      R.hand.forEach(function (c) { if (c.t === "city" && (c.c === R.pos || R.r === "researcher")) L.push({ O: O, c: c, d: "give" }); });
      O.hand.forEach(function (c) { if (c.t === "city" && (c.c === R.pos || O.r === "researcher")) L.push({ O: O, c: c, d: "take" }); });
    });
    return L;
  }
  function cureNeed(R) { return R.r === "scientist" ? 4 : 5; }
  function cureCols(P, R) { return COL.filter(function (x) { return !P.cured[x] && R.hand.filter(function (c) { return c.t === "city" && P.city[c.c][1] === x; }).length >= cureNeed(R); }); }
  function acts(P) { // 六個行動（應變規劃師多一個）；不能按的寫原因
    var R = cur(P), q = P.cubes[R.pos] || {}, tc = COL.filter(function (x) { return q[x]; }), st = has(P.stations, R.pos), own = R.hand.some(function (c) { return c.t === "city" && c.c === R.pos; }), mates = here(P, R.pos).length > 1, sh = shares(P, R), cc = cureCols(P, R), nHot = 0, h0 = how, m0 = mode;
    how = null; mode = null; nHot = Object.keys(hotMap(P)).length; how = h0; mode = m0;
    var L = [["move", "移動", null, nHot ? "可前往 " + nHot + " 座" : "無法前往", !nHot, "direct"],
      ["treat", "治療", null, tc.length ? tc.map(function (x) { return P.col[x].charAt(0) + " " + q[x]; }).join("・") : "沒有疫情", !tc.length, "treat"],
      ["build", "建造研究站", null, st ? "已有研究站" : R.r === "ops" ? "無須棄牌" : own ? "棄置本城市卡" : "須有本城市卡", st || (R.r !== "ops" && !own), "build"],
      ["share", "分享知識", null, !mates ? "沒有隊友在此" : sh.length ? "可交換 " + sh.length + " 張" : "沒有可交換的卡", !sh.length, "share"],
      ["cureMode", "研發解藥", cc[0] || "", !st ? "須在研究站" : cc.length ? P.col[cc[0]] + "解藥" : "同色卡不足", !st || !cc.length, "cure"]];
    if (R.r === "planner" && !phone()) L.push(["planMode", "取回事件卡", null, R.stored ? "角色卡上已有" : P.pdisEvents.length ? "棄牌堆有 " + P.pdisEvents.length + " 張" : "棄牌堆沒有", !!R.stored || !P.pdisEvents.length, "plan"]);
    var on = { move: "move", treat: "treat", share: "share", cureMode: "cure", planMode: "plan" };
    return '<div class="pdx-acts n' + (L.length + 1) + '">' + L.map(function (x) { return btn(x[0], x[1], x[2], "act" + (mode && on[x[0]] === mode ? " sel" : ""), x[4], x[5], x[3]); }).join("") + btn("end", "結束行動", null, "act alt", 0, "end", "剩 " + P.left + " 個行動") + "</div>";
  }

  // ── 正在做的事：panel 是內容，acts 是按鈕（手機放最下面，電腦放在內容下方） ──
  function cancel(t) { return btn("cancel", t || "取消", null, "alt"); }
  function pn(cls, ttl, body, act, x) { return { cls: cls, h: (x || "") + '<div class="pdx-ph"><h3>' + ttl + "</h3></div>" + body, a: act || "" }; }
  function panel(P) {
    var R = cur(P), mine = isMine(P), T = mine ? moving(P) : R;
    if (rp) return replayPanel(P);
    if (rm) return pn("rm", "拆除研究站", "<p>研究站最多 6 座，請選擇一座拆除</p><div class=\"pdx-gd\">" + P.stations.map(function (k) { return cityChip(P, k, { a: "rm", on: res === k, sub: here(P, k).length ? here(P, k).map(function (X) { return rn(P, X); }).join("、") : "" }); }).join("") + "</div>", cancel() + btn("rmGo", res ? "拆除" + esc(cn(P, res)) : "選擇研究站", null, "", !res));
    if (P.step === "forecast" && P.forecast) {
      var rest = P.forecast.filter(function (k) { return !has(fc, k); });
      return pn("fc", "預報", '<p>依序點選：第一張會最先被翻開</p><div class="pdx-gd">' + P.forecast.map(function (k) { var i = fc.indexOf(k); return cityChip(P, k, { a: "fc", on: i >= 0, n: i >= 0 ? i + 1 : "–" }); }).join("") + "</div>", btn("fcReset", "重新排列", null, "alt", !fc.length) + btn("fcGo", "確認順序", null, "", rest.length > 0));
    }
    if (mode === "ev" && ev) return eventPanel(P);
    if (P.step === "discard" && needMe(P)) {
      var N = P.roles[P.need], c = N.hand.filter(function (x) { return x.id === disc; })[0];
      return pn("disc", rn(P, N) + "的手牌 " + N.hand.length + "/7" + (phone() ? "<small>也可以打出事件卡</small>" : ""), '<div class="pdx-hand wrap">' + N.hand.map(function (x) { return card(P, x, { a: "disc", v: x.id, on: disc === x.id, pre: "d" }); }).join("") + "</div>", (c && c.t === "event" ? btn("ev", "打出事件卡", N.i + ":" + c.id + ":" + c.c, "alt") : "") + btn("discGo", c ? "棄置「" + esc(c.t === "event" ? P.events[c.c].n : cn(P, c.c)) + "」" : "選擇 1 張棄置", null, "warn", !c));
    }
    if (mode === "ops") return pn("ops", "營運專機", "<p>選擇 1 張城市卡棄置，飛到「" + esc(cn(P, sel)) + '」</p><div class="pdx-hand wrap">' + R.hand.filter(function (x) { return x.t === "city"; }).map(function (x) { return card(P, x, { a: "opsCard", v: x.id, on: disc === x.id, pre: "p" }); }).join("") + "</div>", cancel() + btn("opsGo", "飛到" + esc(cn(P, sel)), null, "", !disc));
    if (sel && P.city[sel] && (!mode || mode === "move")) return cityPanel(P, mine, R, T);
    if (!mine) return null;
    if (mode === "move") {
      var seg = R.r === "dispatcher" ? '<h4 class="pdx-h">調度員要移動誰？</h4><div class="pdx-sg">' + P.roles.map(function (X) { return '<button type="button" id="pdx-mover-' + X.i + '" data-a="x.mover" data-v="' + X.i + '" class="' + (T.i === X.i ? "on" : "") + '" aria-pressed="' + (T.i === X.i) + '">' + roleAv(P, X) + "<b>" + (X.i === R.i ? "自己" : rn(P, X)) + "</b></button>"; }).join("") + "</div>" : "";
      var ways = Object.keys(HOW).filter(function (h) { return (h !== "pawn" || R.r === "dispatcher") && (h !== "ops" || R.r === "ops"); });
      return pn("move", (T.i !== R.i ? "讓" + rn(P, T) + "移動" : "移動") + "<small>" + esc(cn(P, T.pos)) + "出發</small>", seg + '<h4 class="pdx-h">移動方式</h4><div class="pdx-wy">' + ways.map(function (h) { var n = Object.keys(P.city).filter(function (k) { return moves(P, R, T, k).some(function (m) { return m.how === h; }); }).length; return '<button type="button" id="pdx-how-' + h + '" data-a="x.how" data-v="' + h + '" class="' + (how === h ? "on" : "") + '" aria-pressed="' + (how === h) + '"' + (n ? "" : " disabled") + ">" + ic(h) + "<b>" + (h === "pawn" ? "調度" : h === "drive" ? "<u>開車／</u><u>渡輪</u>" : HOW[h]) + "</b><small>" + (n ? n + " 座" : h === "ops" && P.opsUsed ? "已使用" : "無") + "</small></button>"; }).join("") + '</div><p class="pdx-tip">點選地圖上亮起的城市' + (how ? "，以" + HOW[how] + "前往" : "") + "</p>", cancel());
    }
    if (mode === "treat") { var q = P.cubes[R.pos] || {}; return pn("treat", "治療<small>" + esc(cn(P, R.pos)) + "</small>", '<div class="pdx-tr">' + COL.filter(function (x) { return q[x]; }).map(function (x) { var all = R.r === "medic" || P.cured[x]; return '<button type="button" class="pdx-b k-' + x + '" id="pdx-treat-' + x + '" data-a="x.treat" data-v="' + x + '"><span class="pdx-qs">' + new Array(q[x] + 1).join(cube(x)) + "</span><span><b>治療" + P.col[x] + "</b><small>" + (all ? "清除全部 " + q[x] + " 個" : "清除 1 個") + "</small></span></button>"; }).join("") + "</div>", cancel()); }
    if (mode === "share") {
      var L = shares(P, R), row = function (s) { return '<button type="button" class="pdx-sw" id="' + ident("share", s.O.i + "_" + s.c.id + "_" + s.d) + '" data-a="x.share" data-v="' + s.O.i + ":" + s.c.id + ":" + s.d + '">' + roleAv(P, s.O) + '<i class="pdx-dt k-' + P.city[s.c.c][1] + '"></i><b>' + (s.d === "give" ? "把「" + esc(cn(P, s.c.c)) + "」交給" + rn(P, s.O) : "向" + rn(P, s.O) + "取得「" + esc(cn(P, s.c.c)) + "」") + "</b></button>"; }, g = L.filter(function (s) { return s.d === "give"; }), t = L.filter(function (s) { return s.d === "take"; });
      return pn("share", "分享知識<small>" + esc(cn(P, R.pos)) + "</small>", (g.length ? '<h4 class="pdx-h">交給隊友</h4>' + g.map(row).join("") : "") + (t.length ? '<h4 class="pdx-h">向隊友取得</h4>' + t.map(row).join("") : ""), cancel());
    }
    if (mode === "plan") return pn("plan", "取回事件卡", '<p>從棄牌堆取回 1 張事件卡</p><div class="pdx-el">' + P.pdisEvents.map(function (c) { return evRow(P, c, "plan", c.id, disc === c.id); }).join("") + "</div>", cancel() + btn("planGo", "取回", null, "", !disc));
    if (mode === "cure") {
      var need = cureNeed(R), cs = R.hand.filter(function (x) { return x.t === "city" && P.city[x.c][1] === cureCol; });
      return pn("cure", "研發" + P.col[cureCol] + "解藥<small>已選 " + cure.length + "/" + need + "</small>", "<p>選擇 " + need + " 張" + P.col[cureCol] + '城市卡</p><div class="pdx-hand wrap">' + cs.map(function (x) { return card(P, x, { a: "cureCard", v: x.id, on: has(cure, x.id), pre: "c" }); }).join("") + "</div>", cancel() + btn("cureGo", "研發解藥", null, "", cure.length !== need, 0, "已選 " + cure.length + " 張"), '<span class="pdx-vb k-' + cureCol + '" aria-hidden="true">' + img("v-" + cureCol) + "</span>");
    }
    return null;
  }
  function evRow(P, c, a, v, on) { var E = P.events[c.c]; return '<button type="button" class="pdx-er' + (on ? " on" : "") + '" id="' + ident(a, v) + '" data-a="x.' + a + '" data-v="' + esc(v) + '" aria-pressed="' + !!on + '"><span class="pdx-ei">' + img("e-" + c.c) + "</span><span><b>" + esc(E.n) + "</b><small>" + esc(E.d) + "</small></span></button>"; }
  function cityPanel(P, mine, R, T) {
    var k = sel, C = P.city[k], q = cubesAt(P, k), H1 = here(P, k), mvs = mine ? moves(P, R, T, k) : [], qs = COL.filter(function (x) { return q[x]; });
    if (how) mvs.sort(function (a, b) { return (b.how === how) - (a.how === how); });
    var body = '<ul class="pdx-ci"><li><small>疾病</small><span>' + (qs.length ? qs.map(function (x) { return '<span class="pdx-ql">' + new Array(q[x] + 1).join(cube(x)) + "<b>" + P.col[x] + " × " + q[x] + "</b></span>"; }).join("") : "沒有疫情") + "</span></li><li><small>研究站</small><span>" + (has(P.stations, k) ? img("station", "pdx-si") + "<b>有研究站</b>" : "無") + "</span></li><li><small>在這裡</small><span>" + (H1.length ? H1.map(function (X) { return '<span class="pdx-hr">' + roleAv(P, X) + "<b>" + rn(P, X) + "</b></span>"; }).join("") : "無") + "</span></li></ul>";
    if (mine) body += mvs.length ? '<h4 class="pdx-h">' + (T.i !== R.i ? "讓" + rn(P, T) : "") + "前往" + esc(C[0]) + "</h4>" : '<p class="pdx-tip">' + (k === T.pos ? (T.i !== R.i ? rn(P, T) : "你的" + rn(P, T)) + "在這裡" : (T.i !== R.i ? rn(P, T) : "你") + "目前無法抵達此處") + "</p>";
    var a = mvs.map(function (m, i) { return btn("go", HOW[m.how], m.how + ":" + (m.card || ""), i && mvs.length > 1 ? "alt" : "", 0, m.how, esc(m.sub)); }).join("");
    return { cls: "city k-" + C[1], h: '<div class="pdx-ph"><i class="pdx-dt k-' + C[1] + '"></i><h3>' + esc(C[0]) + "<small>" + P.col[C[1]] + "地區</small></h3>" + '<button type="button" class="pdx-x" id="pdx-unsel" data-a="x.unsel">關閉</button></div>' + body, a: a, many: mvs.length };
  }
  function eventPanel(P) {
    var E = P.events[ev.k], x = '<div class="pdx-eh"><span class="pdx-ei">' + img("e-" + ev.k) + "</span><p>" + esc(E.d) + "</p></div>", a = "";
    if (ev.k === "airlift") {
      x += '<h4 class="pdx-h">' + (ev.role == null ? "先選擇要空運的隊友" : "再點選地圖上的目的地") + '</h4><div class="pdx-sg">' + P.roles.map(function (X) { return '<button type="button" id="pdx-evRole-' + X.i + '" data-a="x.evRole" data-v="' + X.i + '" class="' + (ev.role === X.i ? "on" : "") + '" aria-pressed="' + (ev.role === X.i) + '">' + roleAv(P, X) + "<b>" + rn(P, X) + "</b></button>"; }).join("") + "</div>";
      a = btn("evGo", ev.role != null && sel ? "空運" + rn(P, P.roles[ev.role]) + "到" + esc(cn(P, sel)) : "空運", null, "", ev.role == null || !sel || P.roles[ev.role].pos === sel);
    } else if (ev.k === "grant") {
      x += '<h4 class="pdx-h">點選地圖上要建造研究站的城市</h4>' + (sel ? "<p>" + cityChip(P, sel, { sub: has(P.stations, sel) ? "該處已有研究站" : "" }) + "</p>" : "");
      a = btn("evGo", sel ? "在" + esc(cn(P, sel)) + "建造研究站" : "在此建造研究站", null, "", !sel || has(P.stations, sel));
    } else if (ev.k === "resilient") {
      x += P.idis.length ? '<h4 class="pdx-h">感染棄牌堆</h4><div class="pdx-gd">' + P.idis.map(function (k) { return cityChip(P, k, { a: "res", on: res === k }); }).join("") + "</div>" : "<p>感染棄牌堆已空</p>";
      a = btn("evGo", res ? "移除「" + esc(cn(P, res)) + "」" : "移除 1 張", null, "", !res);
    } else a = btn("evGo", "打出「" + esc(E.n) + "」", null, "");
    return pn("ev", esc(E.n) + "<small>不算行動</small>", x, cancel() + a);
  }

  // ═════════ 過程：抽牌、疫情擴散的三個步驟、感染城市、爆發連鎖，一步一步播放 ═════════
  // 引擎一次就把結果算完。這裡比對前後兩份公開的資料，照同樣的規則重放一次；重放的結果和引擎的不一樣時，只顯示結果、不推測中間
  function copy(q) { var o = {}; Object.keys(q).forEach(function (k) { o[k] = { B: q[k].B || 0, Y: q[k].Y || 0, K: q[k].K || 0, R: q[k].R || 0 }; }); return o; }
  function same(a, b, P) { return Object.keys(P.city).every(function (k) { return COL.every(function (c) { return ((a[k] || {})[c] || 0) === ((b[k] || {})[c] || 0); }); }); }
  function build(a, P, lines) {
    var drew = a.pdeckN - P.pdeckN, nEpi = Math.max(0, a.epiLeft - P.epiLeft), quiet = lines.some(function (t) { return /^寧靜之夜，本次/.test(t); }), old = {}, name = {}, i;
    var hit = nEpi ? P.idis.slice() : P.idis.filter(function (k) { return !has(a.idis, k); });
    if (P.step === "forecast" || (drew <= 0 && !hit.length && !quiet) || drew > 2 || hit.length > 4) return null; // 斷線太久漏掉好幾個回合時不重播
    Object.keys(P.city).forEach(function (k) { name[P.city[k][0]] = k; });
    a.roles.forEach(function (X) { X.hand.forEach(function (c) { old[c.id] = 1; }); });
    var role = a.turn, R = P.roles[role], got = drew > 0 ? R.hand.filter(function (c) { return !old[c.id]; }) : [], steps = [], q = copy(a.cubes), out = a.outbreaks, rate = a.rateIdx, dead = false;
    Object.keys(P.city).forEach(function (k) { q[k] = q[k] || { B: 0, Y: 0, K: 0, R: 0 }; });
    // 抽牌前最後一個行動（治療、醫生自動清除）先算進去
    lines.forEach(function (t) { var m = /在(.+?)治療了 (\d+) 個(.色)方塊/.exec(t); if (m && name[m[1]]) COL.forEach(function (c) { if (P.col[c] === m[3]) q[name[m[1]]][c] -= Number(m[2]); }); });
    P.roles.forEach(function (X) { if (X.r === "medic") COL.forEach(function (c) { if (P.cured[c] && !(P.cubes[X.pos] || {})[c]) q[X.pos][c] = 0; }); });
    function add(o) { if (steps.length) steps[steps.length - 1].cubes = steps[steps.length - 1].cubes || copy(q); o.out = out; o.rate = rate; steps.push(o); }
    function left(c) { var n = 24; Object.keys(q).forEach(function (k) { n -= q[k][c]; }); return n; }
    function stop(k, c) { for (var j = 0; j < P.roles.length; j++) { var X = P.roles[j]; if (X.r === "quarantine" && (X.pos === k || has(P.city[X.pos][4].split(" "), k))) return "檢疫專家"; if (X.r === "medic" && X.pos === k && P.cured[c]) return "醫生"; } return ""; }
    function place(k, c, n, done) {
      if (dead || P.cured[c] === 2 || stop(k, c)) return;
      for (var j = 0; j < n && !dead; j++) {
        if (q[k][c] >= 3) { if (done[k]) return; done[k] = 1; out++; add({ t: "boom", c: k, col: c, n: out, hl: [k].concat(P.city[k][4].split(" ")) }); if (out >= P.maxOut) { dead = true; return; } P.city[k][4].split(" ").forEach(function (z) { place(z, c, 1, done); }); return; }
        if (left(c) <= 0) { dead = true; return; }
        q[k][c]++;
      }
    }
    if (drew > 0) add({ t: "draw" });
    lines.forEach(function (t) {
      var m = /^疫情擴散：(.+)放上 3 個方塊，感染率變為/.exec(t); if (!m || !name[m[1]]) return;
      var k = name[m[1]], c = P.city[k][1], r0 = rate; rate = Math.min(P.rates.length - 1, rate + 1); add({ t: "rate", from: r0, to: rate, city: k });
      add({ t: "epi", c: k, col: c, hl: [k], city: k, stop: P.cured[c] === 2 ? "已根除" : stop(k, c) }); place(k, c, 3, {}); if (!dead) add({ t: "back", city: k });
    });
    if (quiet) add({ t: "quiet" });
    hit.forEach(function (k, n) { if (dead) return; var c = P.city[k][1]; add({ t: "inf", c: k, col: c, i: n, hl: [k], stop: P.cured[c] === 2 ? "已根除" : stop(k, c) }); place(k, c, 1, {}); });
    if (!steps.length) return null;
    steps[steps.length - 1].cubes = copy(q);
    if (!same(q, P.cubes, P) || out !== P.outbreaks) steps.forEach(function (s, n) { s.cubes = null; s.out = P.outbreaks; s.rate = s.t === "draw" ? a.rateIdx : P.rateIdx; }); // 對不上：直接顯示引擎的結果
    return { steps: steps, i: 0, role: role, got: got, epi: nEpi, hit: hit, over: P.step === "over" || P.step === "settling" };
  }
  var LONG = { draw: 1700, rate: 1300, epi: 1500, back: 1100, inf: 1050, boom: 1250, quiet: 1500 };
  function startReplay(r) {
    stopReplay(); rp = r; sel = null; top0 = true;
    var sum = r.steps.reduce(function (n, s) { return n + LONG[s.t]; }, 0); r.k = r.over ? Math.min(1, 3900 / sum) : Math.min(1, 14000 / sum); r.total = sum * r.k;
    if (still()) { r.i = r.steps.length - 1; r.calm = true; r.done = true; rpT = setTimeout(endReplay, r.over ? 10 : 15000); return; } // 減少動態效果：不逐步播放，直接列出結果
    next();
    function next() { rpT = setTimeout(function () { if (rp !== r) return; if (r.i < r.steps.length - 1) { r.i++; U.render(); next(); } else if (!r.over) { r.done = true; U.render(); rpT = setTimeout(endReplay, 3200); } }, LONG[r.steps[r.i].t] * r.k); }
  }
  function stopReplay() { clearTimeout(rpT); rp = null; }
  function endReplay() { stopReplay(); top0 = true; mv.ck = ""; if (U && U.inRoom() && document.querySelector(".pdx-app")) U.render(); }
  function replayPanel(P) {
    var s = rp.steps[rp.i], calm = rp.calm, seen = function (t) { return rp.steps.slice(0, rp.i + 1).some(function (x) { return x.t === t; }); }, epiS = rp.steps.filter(function (x) { return x.t === "epi"; }), h = "", part = s.t === "draw" ? "draw" : /rate|epi|back/.test(s.t) || (s.t === "boom" && !seen("inf")) ? "epi" : "inf";
    if (part === "draw" || calm) h += '<div class="pdx-dr">' + rp.got.map(function (c) { return card(P, c, { cls: "big" }); }).join("") + new Array(rp.epi + 1).join('<span class="pdx-card big k-epi"><b class="pdx-cn">流行病</b><span class="pdx-art">' + img("e-epi") + "</span></span>") + (rp.got.length || rp.epi || !rp.steps.some(function (x) { return x.t === "draw"; }) ? "" : "<p>抽取 2 張玩家卡</p>") + "</div>";
    if (part === "epi" || (calm && epiS.length)) {
      var n = calm ? epiS.length - 1 : Math.max(0, rp.steps.slice(0, rp.i + 1).filter(function (x) { return x.t === "rate"; }).length - 1), e = epiS[n], ra = rp.steps.filter(function (x) { return x.t === "rate"; })[n], at = { rate: 0, epi: 1, boom: 1, back: 2 }[s.t];
      var li = function (i, t) { return '<li class="' + (calm || i < at ? "ok" : i === at ? "on" : "") + '"><em>' + (i + 1) + "</em><span>" + t + "</span></li>"; };
      h += '<ol class="pdx-e3">' + li(0, '感染率上升 <b class="pdx-rt2"><i>' + P.rates[ra.from] + "</i>→<i>" + P.rates[ra.to] + "</i></b>") + li(1, "<b>" + esc(cn(P, e.c)) + "</b>" + (e.stop ? "沒有放上方塊（" + e.stop + "）" : "放上 3 個方塊 " + '<span class="pdx-qs">' + cube(e.col) + cube(e.col) + cube(e.col) + "</span>")) + li(2, "感染牌重新洗回牌堆頂") + "</ol>";
    }
    if (part === "inf" || (calm && rp.hit.length)) {
      if (s.t === "quiet") h += '<div class="pdx-eh"><span class="pdx-ei">' + img("e-quiet") + "</span><p>寧靜之夜，本次沒有感染</p></div>";
      else { var at2 = -1; rp.steps.slice(0, rp.i + 1).forEach(function (x) { if (x.t === "inf") at2 = x.i; }); h += '<div class="pdx-sq n' + rp.hit.length + '">' + rp.hit.map(function (k, i) { var st = rp.steps.filter(function (x) { return x.t === "inf" && x.i === i; })[0]; return '<span class="pdx-ic1 k-' + P.city[k][1] + (calm || i < at2 ? " ok" : i === at2 ? " on" : "") + '"><span class="pdx-art">' + (calm || i <= at2 ? spot(P.city[k]) : img("back-i")) + "</span><b>" + (calm || i <= at2 ? esc(cn(P, k)) : "") + "</b><small>" + (calm || i <= at2 ? (st && st.stop ? "沒有放上方塊" : st && (rp.steps[rp.steps.indexOf(st) + 1] || {}).t === "boom" ? "爆發" : "+1 " + P.col[P.city[k][1]]) : "") + "</small></span>"; }).join("") + "</div>"; }
    }
    var bs = rp.steps.slice(0, rp.i + 1).filter(function (x) { return x.t === "boom"; }), b = bs[bs.length - 1];
    if (b && (s.t === "boom" || rp.done || calm)) h += '<p class="pdx-bo">' + img("boom") + "<span>" + (rp.done || calm ? bs.map(function (x) { return "<i>" + esc(cn(P, x.c)) + "</i>"; }).join(" → ") : esc(cn(P, b.c))) + " 爆發<small>" + P.col[b.col] + "，第 " + b.n + " 次</small></span></p>";
    return { cls: "rp p-" + part + (calm ? " calm" : ""), step: s.t, h: h + (rp.over || calm ? "" : '<i class="pdx-pg" style="--t:' + Math.round(rp.total) + 'ms"></i>'), a: rp.over ? "" : btn("skip", "繼續", null, "", 0, "end") };
  }

  // ═════════ 整頁 ═════════
  function playView(P) {
    var ph = phone(), X = mainRole(P), pa = panel(P), mine = isMine(P) && !rp, last = P.step !== "settling" && !rp ? lastLine(P) : "";
    var app = '<div class="pdx pdx-app ' + (ph ? "ph" : "dk") + " s-" + P.step + (mine ? " my" : "") + (pa ? " has" : "") + (rp ? " rp" : "") + (busy() ? " busy" : "") + '"' + (mapH ? ' style="--mh:' + mapH + 'px"' : "") + ">" + header(P, ph), body;
    if (ph) {
      body = status(P, ph) + map(P) + (pa ? '<section class="pdx-pn pdx-pa ' + pa.cls + '"' + (pa.step ? ' data-step="' + pa.step + '" data-i="' + rp.i + '"' : "") + ">" + pa.h + "</section>" : roleMain(P, X) + last + others(P, X) + hits(P));
      var d = pa ? pa.a : mine ? acts(P) : "";
      return app + '<main class="pdx-main">' + body + "</main>" + '<footer class="pdx-dock' + (d ? "" : " off") + (pa ? " two n" + (d.match(/<button/g) || []).length : "") + '">' + d + "</footer></div>" + fxHtml(P);
    }
    return app + '<main class="pdx-main"><div class="pdx-l">' + status(P, ph) + map(P) + '</div><aside class="pdx-r">' + (pa ? '<section class="pdx-pn pdx-pa ' + pa.cls + '"' + (pa.step ? ' data-step="' + pa.step + '" data-i="' + rp.i + '"' : "") + ">" + pa.h + (pa.a && !rp ? '<div class="pdx-pb n' + (pa.a.match(/<button/g) || []).length + '">' + pa.a + "</div>" : "") + "</section>" : "") + roleMain(P, X) + others(P, X) + "</aside></main>" + '<footer class="pdx-dock' + (rp ? " one" : "") + '">' + (rp ? pa ? pa.a : "" : mine ? acts(P) : '<div class="pdx-wt">' + last + hits(P) + "</div>") + "</footer></div>" + fxHtml(P);
  }
  // 研發成功：解藥瓶和引擎的那兩句話，幾秒後自己消失
  function fxHtml(P) { return curedFx ? '<div class="pdx pdx-fx k-' + curedFx.c + '" role="status"><div><span>' + img("v-" + curedFx.c) + "</span><b>" + esc(P.col[curedFx.c]) + "解藥完成</b><small>已有 " + curedFx.n + "／4 種解藥</small></div></div>" : ""; }

  // ── 遊戲結束：勝利或失敗的原因、最後的狀況、每個角色是誰操作 ──
  function endView(P) {
    var s = S(), ph = phone(), F = P.final || {}, win = !!P.win, F8 = faces(), seen = {}, pl = P.roles.map(function (X) { return X.owner; }).filter(function (id) { return seen[id] ? false : (seen[id] = 1); }), n = COL.filter(function (c) { return P.cured[c]; }).length;
    return '<div class="pdx pdx-app pdx-end ' + (ph ? "ph" : "dk") + (win ? " win" : " lose") + '"><main class="pdx-main"><section class="pdx-pn pdx-res"><p class="pdx-kk">' + (win ? "勝利" : "失敗") + "</p><h1>" + esc(F.big || (win ? "拯救世界" : "疫情失控")) + '</h1><p class="pdx-why">' + esc(F.small || (P.last && P.last.text) || "") + '</p><div class="pdx-hf n' + pl.length + '">' + pl.map(function (id) { var p = ply(id); return "<span>" + (F8[id] != null ? faceImg(F8[id], true) : "") + "<b>" + (id === me() ? "你" : esc(cut(p ? p.name : "?"))) + "</b></span>"; }).join("") + "</div></section>" +
      '<section class="pdx-pn pdx-sum"><div class="pdx-r1"><span><small>解藥</small><b>' + n + "/4</b></span><span" + (P.outbreaks >= P.maxOut ? ' class="bad"' : "") + "><small>爆發</small><b>" + P.outbreaks + "/" + P.maxOut + "</b></span><span><small>牌堆</small><b>" + P.pdeckN + "</b></span><span><small>輪</small><b>" + round() + "</b></span><span><small>難度</small><b>" + esc(P.levelName) + "</b></span></div>" + vials(P) + '<ul class="pdx-er2">' + P.roles.map(function (X) { return "<li>" + roleAv(P, X) + "<b>" + rn(P, X) + "</b>" + owner(X) + "</li>"; }).join("") + '</ul><div class="pdx-ac">' + btn("sheet", "對局紀錄", "log", "alt") + btn("sheet", "選單", "menu", "alt") + "</div></section></main>" +
      '<footer class="pdx-dock end">' + (s.hostId === s.me ? raw("restart", "返回房間", "alt", "pdxf-room") + raw("again", "再玩一局", "", "pdxf-again") : '<p class="pdx-no">等待房主選擇</p>') + "</footer></div>";
  }

  // ── 開場 ──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, rd = has(I.ready, s.me), R = (window.MK_RULES || {}).pandemic || {};
    return '<div class="pdx pdx-app pdx-in ' + (phone() ? "ph" : "dk") + '"><main class="pdx-main"><section class="pdx-pn"><div class="pdx-fan" aria-hidden="true">' + ["planner", "medic", "dispatcher", "scientist"].map(function (r) { return "<span>" + img("c-" + r) + "</span>"; }).join("") + "</div><h1>瘟疫危機</h1><p>" + esc(R.intro || "") + "</p>" + (R.win ? '<p class="pdx-tip">' + esc(R.win[1] || R.win[0]) + "</p>" : "") +
      '<ul class="pdx-re">' + s.players.map(function (p) { var ok = has(I.ready, p.id); return '<li class="' + (ok ? "ok" : "") + '">' + face(p.id) + "<span><b>" + esc(cut(p.name)) + "</b><small>" + (ok ? "已準備" : p.connected === false ? "離線" : "未準備") + "</small></span></li>"; }).join("") + "</ul>" +
      raw("introReady", rd ? "等待其他玩家" : "準備", "", "pdxn-go", rd) + (I.wait || !s.timerEndsAt ? '<p class="pdx-cd">畫面載入完成後開始</p>' : '<p class="pdx-cd"><b data-pdx-sec="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒後開始，全員準備完成即提前開始</p>") +
      '<div class="pdx-ac">' + (host ? raw("abortYes", "返回房間", "alt", "pdxn-back") + raw("introGo", "立即開始", "alt", "pdxn-now") : raw("leave", "離開房間", "alt", "pdxn-leave")) + "</div></section></main></div>";
  }

  // ── 點開才看的面板 ──
  function rulesBody(P) {
    var R = (window.MK_RULES || {}).pandemic || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return "<p>" + esc(R.intro || "") + "</p><h4>遊戲流程</h4><ol>" + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>補充說明</h4><ul>" + (R.tips || []).map(li).join("") + "</ul><h4>角色能力</h4>" + '<div class="pdx-rl">' + Object.keys(P.roleInfo).map(function (r) { var I = P.roleInfo[r]; return "<div>" + roleAv(P, { r: r }) + "<span><b>" + I.n + "</b><small>" + esc(I.d) + "</small></span></div>"; }).join("") + "</div><h4>事件卡</h4>" + '<div class="pdx-rl">' + Object.keys(P.events).map(function (e) { return '<div><span class="pdx-ei">' + img("e-" + e) + "</span><span><b>" + esc(P.events[e].n) + "</b><small>" + esc(P.events[e].d) + "</small></span></div>"; }).join("") + "</div>";
  }
  function sheetBody(P) {
    var i = sheet.indexOf(":"), k = i < 0 ? sheet : sheet.slice(0, i), a = i < 0 ? "" : sheet.slice(i + 1), s = S(), close = function (t) { return btn("sheet", t || "取消", "", "alt"); };
    if (k === "rules") return ["遊戲規則", rulesBody(P)];
    if (k === "log") return ["對局紀錄", '<ol class="pdx-lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + shortLog(l.text) + "</li>"; }).join("") + "</ol>"];
    if (k === "info") return ["疫情狀況", "<h4>爆發</h4>" + trackOut(P) + '<p class="pdx-tip">爆發 ' + P.maxOut + " 次即失敗</p><h4>感染率</h4>" + trackRate(P) + "<h4>解藥和剩餘方塊</h4>" + vials(P) + '<p class="pdx-dk2"><span>' + img("back-p") + "<b>牌堆 " + P.pdeckN + "</b><small>流行病 " + P.epiLeft + "</small></span><span>" + img("back-i") + "<b>感染牌堆 " + P.ideckN + "</b><small>棄牌 " + P.idis.length + "</small></span></p><p class=\"pdx-tip\">難度：" + esc(P.levelName) + "（" + P.epi + " 張疫情擴散卡）</p>" + (P.lastInfect.length ? '<h4>最新感染</h4><p class="pdx-cs1">' + P.lastInfect.map(function (x) { return cityChip(P, x); }).join("") + "</p>" : "") + "<h4>感染棄牌堆（" + P.idis.length + "）</h4>" + (P.idis.length ? '<p class="pdx-cs1">' + P.idis.slice().reverse().map(function (x) { return cityChip(P, x); }).join("") + "</p>" : "<p>感染棄牌堆已空</p>")];
    if (k === "role" && P.roles[+a]) { var X = P.roles[+a], I = P.roleInfo[X.r]; return [I.n, '<div class="pdx-r9"><span class="pdx-po">' + img("b-" + X.r) + "</span><div>" + owner(X) + '<p class="pdx-lo">' + ic("pin") + "<b>" + esc(cn(P, X.pos)) + "</b></p><p>" + esc(I.d) + "</p></div></div>"]; }
    if (k === "evs") { var L = myEvents(P); return ["事件卡", L.length ? '<p class="pdx-tip">事件卡隨時可以打出，不算行動。</p><div class="pdx-el">' + L.map(function (e) { return evRow(P, e.c, "ev", e.X.i + ":" + e.c.id + ":" + e.c.c); }).join("") + "</div>" : "<p>沒有牌</p>"]; }
    if (k === "menu") {
      var gone = s.players.filter(function (p) { return p.left || p.connected === false; }), host = s.hostId === s.me && s.status === "playing";
      return ["選單", '<p class="pdx-rm">房號 <b>' + esc(s.code) + "</b></p>" + (gone.length ? "<p>" + gone.map(function (p) { return esc(cut(p.name)) + (p.left ? "（已離開）" : "（離線）"); }).join("、") + "</p>" : "") + '<div class="pdx-ac">' + btn("sheet", "規則", "rules", "alt") + btn("sheet", "紀錄", "log", "alt") + '</div><div class="pdx-vl">' + U.vol() + '</div><div class="pdx-ac">' + (host ? btn("sheet", "結束本局", "abort", "alt") : "") + btn("sheet", "離開房間", "leave", "alt") + "</div>"];
    }
    if (k === "abort") return ["結束本局？", '<p>所有玩家將返回房間，本局不計分。</p><div class="pdx-ac">' + close() + raw("abortYes", "結束", "warn", "pdx-abort-yes") + "</div>"];
    if (k === "leave") return ["離開房間？", "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="pdx-ac">' + close() + raw("leaveYes", "離開", "warn", "pdx-leave-yes") + "</div>"];
    return null;
  }
  function sheetHtml(P) {
    var x = sheet && sheetBody(P); if (!x) return "";
    return '<div class="pdx pdx-ly"><button type="button" class="pdx-ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="pdx-dlg pdx-pn k-' + sheet.split(":")[0] + '" role="dialog" aria-modal="true" aria-labelledby="pdxdt"><div class="pdx-dh"><h3 id="pdxdt" tabindex="-1">' + esc(x[0]) + '</h3><button type="button" class="pdx-x" id="pdxdx" data-a="x.sheet" data-v="">關閉</button></div><div class="pdx-db">' + x[1] + "</div></div></div>";
  }

  // ═════════ 狀態變化 ═════════
  function busy() { return !!sent && sent === skey; }
  function watch(P) {
    var s = S(), g = s.gid || "", L = s.log || [], top = L.length ? L[L.length - 1].seq : 0;
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    var k = P.step + "|" + P.turn + "|" + P.left + "|" + (P.need == null ? "" : P.need), sk = g + s.status + k + "|" + (P.last ? P.last.seq : 0) + "|" + P.roles.map(function (X) { return X.hand.length; }).join();
    if (prev && prev.P !== P) {
      P.roles.forEach(function (X, i) { var o = prev.P.roles[i]; if (o && o.pos !== X.pos && Math.abs(P.city[o.pos][2] - P.city[X.pos][2]) < 700 && !still()) moved[X.i] = Date.now(); });
      COL.forEach(function (c) { if (P.cured[c] && !prev.P.cured[c]) { curedFx = { c: c, n: COL.filter(function (z) { return P.cured[z]; }).length }; clearTimeout(curedT); curedT = setTimeout(function () { curedFx = null; if (U.inRoom() && document.querySelector(".pdx-app")) U.render(); }, 2600); } });
      var r = s.status === "playing" ? build(prev.P, P, L.filter(function (l) { return l.seq > prev.top; }).map(function (l) { return l.text; })) : null;
      if (r) startReplay(r); else if (rp && s.status !== "playing") stopReplay();
      if (s.status === "ended" && prev.st !== "ended") { stopReplay(); sheet = ""; }
    }
    if (k !== key) {
      if (key) { top0 = true; swapAt = Date.now(); if ((isMine(P) || needMe(P)) && /^(rules|log|info|role|evs)/.test(sheet) && key.split("|").slice(0, 2).join() !== k.split("|").slice(0, 2).join()) sheet = ""; } // 輪到自己時收掉面板
      var t1 = k.split("|"), t0 = key.split("|"); if (t0[0] !== t1[0] || t0[1] !== t1[1]) mover = null;
      key = k; clearPick(); if (P.step !== "forecast") fc = [];
    }
    if (sk !== skey) { skey = sk; sent = ""; }
    if (mode === "ev" && ev) { var E = P.roles[ev.by], still1 = E && E.owner === me() && canEvent(P) && (E.hand.some(function (c) { return c.id === ev.card; }) || (E.stored && E.stored.id === ev.card)); if (!still1) { clearPick(); sel = null; } }
    if (mode === "cure" && isMine(P)) cure = cure.filter(function (id) { return cur(P).hand.some(function (c) { return c.id === id; }); });
    if (disc && mode !== "plan" && !P.roles.some(function (X) { return X.hand.some(function (c) { return c.id === disc; }); })) disc = null;
    if (res && mode === "ev" && !has(P.idis, res)) res = null;
    prev = { g: g, P: P, st: s.status, top: top };
  }
  // 畫好之後：量地圖的大小、把畫面移到目前角色附近
  function after() {
    var m = mapEl(), app = document.querySelector(".pdx-app"); if (!app) return;
    var main = app.querySelector(".pdx-main"), P = S().party, again = false;
    if (top0) { top0 = false; app.querySelectorAll(".pdx-main, .pdx-r, .pdx-pa").forEach(function (e) { e.scrollTop = 0; }); }
    if (!m) return;
    bind(m);
    if (app.classList.contains("ph")) { // 手機：地圖、目前角色、手牌、按鈕放在第一個畫面裡，剩下的高度給地圖
      var R = main.querySelector(".pdx-role.main"), st = main.querySelector(".pdx-st"), pad = 24;
      if (R) { var free = main.clientHeight - pad - st.offsetHeight - 12 - R.offsetHeight - 12, peek = app.classList.contains("my") ? 0 : 40, h = Math.round(Math.max(196, Math.min(innerWidth * .82, 380, free - peek))); if (Math.abs(h - mapH) > 2) { mapH = h; again = true; } }
      else if (!mapH) { mapH = Math.round(Math.max(196, innerHeight * .29)); again = true; }
      if (again) app.style.setProperty("--mh", mapH + "px");
    }
    var r = [m.clientWidth, m.clientHeight];
    if (!r[0]) return;
    var size = r[0] !== mv.w || r[1] !== mv.h, first = !mv.w, C0 = first ? null : [(mv.w / 2 - mv.x) / mv.k, (mv.h / 2 - mv.y) / mv.k];
    if (size) { mv.w = r[0]; mv.h = r[1]; again = true; if (isFull()) fit(); else if (!first) look(Math.max(mv.k, fullK(mv.w, mv.h)), C0[0], C0[1]); }
    // 換人、換位置：移到目前角色附近；播放過程時移到正在感染的城市
    var T = isMine(P) ? moving(P) : needMe(P) ? P.roles[P.need] : cur(P), s = rp && rp.steps[rp.i], ck = rp ? "rp" + rp.i + (s.c || "") : [P.turn, T.i, T.pos, P.step].join("|");
    if (ck !== mv.ck) {
      var had = mv.ck; mv.ck = ck;
      var to = rp ? s.c && P.city[s.c] : P.city[T.pos];
      if (!isFull() && to && (!rp || !inView(to, 70))) { look(first || !mv.k ? nearK() : mv.k, to[2], to[3]); if (had && !still()) glide = Date.now(); again = true; }
      else if (first) { if (isFull()) fit(); else look(nearK(), P.city[T.pos][2], P.city[T.pos][3]); again = true; }
    }
    if (sel && P.city[sel] && !isFull() && !inView(P.city[sel], 30) && selSeen !== sel) { look(mv.k, P.city[sel][2], P.city[sel][3]); if (!still()) glide = Date.now(); again = true; }
    selSeen = sel;
    if (rp && rp.over && !rp.held && !still()) { rp.held = 1; m.animate([{ opacity: 1 }, { opacity: .999 }], { duration: Math.min(4300, rp.total + 200) }); } // 結束的過場等這段播完（src/endgame-ui.js 的 afterEffects）
    if (again) U.render();
  }
  var selSeen = null;
  function act(a, d) {
    if (busy()) return;
    var k0 = skey; sent = skey; sentN = S().notice ? S().notice.seq : 0; U.send(a, d || {}); U.render();
    setTimeout(function () { if (sent === k0 && skey === k0) { sent = ""; U.render(); } }, 4000);
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }

  V.pandemic = {
    cls: "pdx-on",
    // 遊戲結束的那一刻：先把最後的抽牌、感染、爆發播完，等全站的終局提示結束才換到勝利或失敗
    settlement: function (v) { return Object.assign({}, v, { status: "playing", turnId: null, timerEndsAt: null, party: Object.assign({}, v.party, { step: "settling" }) }); },
    full: function (P) { return !!P && P.kind === "pandemic"; },
    intro: function () { U = window.MK_UI; return intro(); },
    after: after,
    reset: reset,
    playing: function () { return !!rp; }, // 還在播放抽牌、感染的過程：播完才提示「輪到你了」（src/flow.js）
    view: function (P) {
      U = window.MK_UI; watch(P);
      return (S().status === "ended" || P.step === "over" ? endView(P) : playView(P)) + sheetHtml(P);
    },
    click: function (a, v) {
      U = window.MK_UI; var P = S().party, p;
      if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U.render(); var b = document.querySelector(".pdx-dlg .pdx-db"); if (b) b.scrollTop = 0; return focus("pdxdt"); }
        sheet = ""; U.render(); return back && focus(back);
      }
      if (!P) return;
      var R = cur(P);
      if (a === "open") { open[v] = !open[v]; return U.render(); }
      if (a === "skip") { return endReplay(); }
      if (a === "zoom") { if (isFull()) { mv.full = false; var C = P.city[sel || (isMine(P) ? moving(P) : R).pos]; look(nearK(), C[2], C[3]); } else { mv.full = true; fit(); } glide = 0; return U.render(); }
      if (a === "zin" || a === "zout") { zoomAt(mv.k * (a === "zin" ? 1.45 : 1 / 1.45), mv.w / 2, mv.h / 2); glide = 0; return U.render(); }
      if (rp) return; // 播放過程中先看完，或按「繼續」
      if (busy()) return;
      if (a === "city") {
        if (rm) { if (has(P.stations, v)) { res = v; U.render(); } return; }
        if (mode === "ev" && ev) {
          if (ev.k === "airlift" && ev.role == null) return U.toast("先選擇要空運的隊友");
          if (ev.k === "resilient") { if (has(P.idis, v)) { res = v; U.render(); } return; }
          sel = v; return U.render();
        }
        if (P.step === "forecast" && P.forecast) return has(P.forecast, v) && V.pandemic.click("fc", v);
        if (mode && mode !== "move") { mode = null; }
        sel = sel === v ? null : v; return U.render();
      }
      if (a === "unsel") { sel = null; return U.render(); }
      if (a === "cancel") { if (mode === "ops") { mode = null; disc = null; return U.render(); } clearPick(); sel = null; swapAt = Date.now(); return U.render(); }
      if (a === "move") { mode = mode === "move" ? null : "move"; how = null; sel = null; return U.render(); }
      if (a === "how") { how = how === v ? null : v; return U.render(); }
      if (a === "mover") { mover = Number(v); how = null; return U.render(); }
      if (a === "share" && v == null) { mode = mode === "share" ? null : "share"; sel = null; return U.render(); }
      if (a === "planMode") { mode = mode === "plan" ? null : "plan"; disc = null; sel = null; return U.render(); }
      if (a === "end") { if (Date.now() - swapAt < 450) return; return act("end"); } // 剛換畫面時不接受，避免連點誤觸
      if (a === "treat") {
        if (v == null) { var q = P.cubes[R.pos] || {}, tc = COL.filter(function (x) { return q[x]; }); if (tc.length === 1) return act("treat", { color: tc[0] }); mode = mode === "treat" ? null : "treat"; sel = null; return U.render(); }
        return act("treat", { color: v });
      }
      if (a === "go") {
        p = v.split(":"); var T = moving(P);
        if (p[0] === "ops") { mode = "ops"; disc = null; return U.render(); }
        var to = sel; sel = null; mode = null; how = null; return act("move", { to: to, how: p[0], card: p[1] || "", role: T.i });
      }
      if (a === "opsCard") { disc = disc === v ? null : v; return U.render(); }
      if (a === "opsGo") { var t2 = sel, c2 = disc; clearPick(); sel = null; return act("move", { to: t2, how: "ops", card: c2, role: R.i }); }
      if (a === "build") {
        var bc = R.hand.filter(function (c) { return c.t === "city" && c.c === R.pos; })[0], id = R.r === "ops" ? "" : bc ? bc.id : "";
        if (P.stations.length >= 6) { clearPick(); sel = null; rm = { a: "build", card: id }; return U.render(); }
        return act("build", { card: id });
      }
      if (a === "rm") { res = res === v ? null : v; return U.render(); }
      if (a === "rmGo") { var f = rm, r2 = res; clearPick(); sel = null; return f.a === "build" ? act("build", { card: f.card, remove: r2 }) : act("event", { by: f.by, card: f.card, to: f.to, remove: r2 }); }
      if (a === "share") { p = v.split(":"); mode = null; return act("share", { role: Number(p[0]), card: p[1], dir: p[2] }); }
      if (a === "plan") { disc = disc === v ? null : v; return U.render(); }
      if (a === "planGo") { var pc = disc; clearPick(); return act("plan", { card: pc }); }
      if (a === "cureMode") {
        if (mode === "cure") { clearPick(); return U.render(); }
        clearPick(); sel = null; mode = "cure"; cureCol = v; R.hand.forEach(function (c) { if (c.t === "city" && P.city[c.c][1] === v && cure.length < cureNeed(R)) cure.push(c.id); }); return U.render();
      }
      if (a === "cureCard") { var j = cure.indexOf(v); if (j >= 0) cure.splice(j, 1); else cure.push(v); return U.render(); }
      if (a === "cureGo") { var ids = cure.join(","); clearPick(); return act("cure", { cards: ids }); }
      if (a === "disc") { disc = disc === v ? null : v; return U.render(); }
      if (a === "discGo") { var d1 = disc; disc = null; return act("discard", { card: d1 }); }
      if (a === "ev") { p = v.split(":"); clearPick(); sheet = ""; sel = null; mode = "ev"; ev = { by: Number(p[0]), card: p[1], k: p[2] }; top0 = true; return U.render(); }
      if (a === "evRole") { ev.role = Number(v); if (sel === P.roles[ev.role].pos) sel = null; return U.render(); }
      if (a === "res") { res = res === v ? null : v; return U.render(); }
      if (a === "evGo") {
        var E = ev, s1 = sel;
        if (E.k === "grant" && P.stations.length >= 6) { clearPick(); rm = { a: "grant", by: E.by, card: E.card, to: s1 }; return U.render(); }
        var dt = { by: E.by, card: E.card }; if (E.k === "airlift") { dt.role = E.role; dt.to = s1; } if (E.k === "grant") dt.to = s1; if (E.k === "resilient") dt.to = res;
        clearPick(); sel = null; return act("event", dt);
      }
      if (a === "fc") { var fi = fc.indexOf(v); if (fi >= 0) fc.splice(fi, 1); else fc.push(v); return U.render(); }
      if (a === "fcReset") { fc = []; return U.render(); }
      if (a === "fcGo") { var o = fc.join(","); fc = []; return act("forecast", { order: o }); }
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉面板或取消選擇，Tab 留在面板裡
    if (!document.querySelector(".pdx-app") || !U) return;
    var d = document.querySelector(".pdx-dlg");
    if (e.key === "Escape" && (sheet || rp || mode || rm || sel)) { e.preventDefault(); return V.pandemic.click(sheet ? "sheet" : rp ? "skip" : mode || rm ? "cancel" : "unsel", ""); }
    if (e.key !== "Tab" || !d) return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".pdx-app")) U.render(); }, 80); });
})();

