// 娛樂聚寶盆：遊戲畫面（build.py 打包，原始碼在 src/）
MK_CSS("mystery",".mys body.tb-on { padding: 0; overscroll-behavior: none; }\n.mys .tb-on #turnTip, .mys .tb-on #banner { display: none !important; }\n.mys body.tb-on::before { display: none; }\n.mys .tb-on #app { max-width: none; padding: 0; margin: 0; }\n.mys .tb-on .update-bar { margin: 0; border-radius: 0; top: 0; height: 52px; padding: 6px 12px; }\n.mys .tb-on .update-bar + .tbx { height: calc(100vh - 52px); height: calc(100dvh - 52px); }\n.mys .tbx { height: 100vh; height: 100dvh; width: 100%; max-width: 600px; margin: 0 auto; padding: env(safe-area-inset-top) 0 0; display: flex; flex-direction: column; overflow: hidden; line-height: 1.5; }\n.mys :where(.tbx, .tbx-layer) button { font: inherit; color: inherit; -webkit-appearance: none; appearance: none; touch-action: manipulation; }\n.mys .tbx p, .mys .tbx h1, .mys .tbx h2, .mys .tbx-layer p, .mys .tbx-layer h3 { margin: 0; }\n.mys .tb-top { flex: none; display: flex; align-items: center; gap: 8px; padding: 6px 12px 4px; }\n.mys .tb-top h1 { font-size: 16px; font-weight: 800; white-space: nowrap; display: flex; align-items: center; gap: 5px; text-shadow: none; }\n.mys .tb-top h1 svg.ic { width: 20px; height: 20px; }\n.mys .tb-top > span { flex: 1; min-width: 0; font-size: 13px; color: var(--mute); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.mys .tb-top nav { display: flex; gap: 2px; }\n.mys .tb-top nav button { min-height: 44px; padding: 0 9px; border: 0; background: none; color: #d6ccf5; font-size: 13.5px; border-radius: 9px; cursor: pointer; }\n.mys .tb-top nav button:active { background: rgba(255,255,255,.12); }\n.mys .tb-now { flex: none; position: relative; margin: 0 10px; padding: 9px 14px 12px; border-radius: 16px; overflow: hidden; border: 1.5px solid var(--line); background: #191031; }\n.mys .tb-rail { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--mute); }\n.mys .tb-rail i { flex: none; width: 8px; height: 1.5px; background: currentColor; opacity: .5; }\n.mys .tb-rail span.on { font-weight: 800; color: var(--ink); }\n.mys .tb-rail span.ok { opacity: .6; }\n.mys .tb-st { margin-right: auto; padding: 1px 10px; border-radius: 99px; font-size: 13px; background: rgba(255,255,255,.1); color: #d6ccf5; }\n.mys .tb-say { display: flex; align-items: center; gap: 10px; margin-top: 4px; min-height: 48px; }\n.mys .tb-say > div:first-child { flex: 1; min-width: 0; }\n.mys .tb-say h2 { font-size: 19px; line-height: 1.35; font-weight: 800; text-wrap: balance; }\n.mys .tb-say p { font-size: 13.5px; line-height: 1.45; color: var(--mute); text-wrap: pretty; }\n.mys .tb-clock { flex: none; display: flex; align-items: baseline; gap: 2px; font-variant-numeric: tabular-nums; }\n.mys .tb-clock b { font-size: 30px; line-height: 1; }\n.mys .tb-clock small { font-size: 13px; opacity: .8; }\n.mys .tb-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: rgba(255,255,255,.1); }\n.mys .tb-bar i { display: block; height: 100%; background: var(--mute); transition: width .25s linear; }\n.mys .tb-clock.think { align-items: center; gap: 4px; font-size: 14px; font-weight: 700; opacity: .85; }\n.mys .tb-clock.think i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; animation: tbDot 1.2s infinite; }\n.mys .tb-clock.think i:nth-of-type(2) { animation-delay: .2s; }\n.mys .tb-clock.think i:nth-of-type(3) { animation-delay: .4s; }\n@keyframes tbDot { 0%, 100% { opacity: .2; } 40% { opacity: 1; } }\n.mys .tb-bar.think { overflow: hidden; }\n.mys .tb-bar.think i { width: 30%; transition: none; animation: tbRun 1.7s ease-in-out infinite alternate; }\n@keyframes tbRun { to { transform: translateX(234%); } }\n.mys .tbx-layer .pace-in { display: block; margin: 12px 0 14px; }\n.mys .tbx-layer .pace-in h4 { margin: 0 0 4px; }\n.mys .tb-now.st-go { background: #ffd84d; border-color: #ffd84d; color: #241500; }\n.mys .st-go .tb-rail, .mys .st-go .tb-say p { color: #5c4208; }\n.mys .st-go .tb-rail span.on { color: #241500; }\n.mys .st-go .tb-st { background: #241500; color: #ffd84d; }\n.mys .st-go .tb-bar { background: rgba(36,21,0,.18); }\n.mys .st-go .tb-bar i { background: #241500; }\n.mys .tb-now.st-may { border-color: var(--cyan); background: #0d2638; }\n.mys .st-may .tb-st { background: var(--cyan); color: #04222b; }\n.mys .st-may .tb-say p { color: #a9dfe8; }\n.mys .st-may .tb-rail { color: #8cc4d0; }\n.mys .st-may .tb-bar i { background: var(--cyan); }\n.mys .tb-now.low .tb-clock b { color: var(--bad); }\n.mys .tb-now.low .tb-bar i { background: var(--bad); }\n.mys .tb-now.st-go.low .tb-clock b { color: #b3001f; }\n.mys .tb-now.st-go.low .tb-bar i { background: #b3001f; }\n.mys .tb-now.st-go.low .tb-clock { animation: tbBeat 1s ease-in-out infinite; }\n@keyframes tbBeat { 50% { transform: scale(1.12); } }\n.mys .tb-main { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 8px 10px; display: flex; flex-direction: column; gap: 8px; scrollbar-width: none; }\n.mys .tb-main::-webkit-scrollbar { display: none; }\n.mys .tb-main > * { flex: none; }\n.mys .tb-dock { flex: none; padding: 8px 10px calc(8px + env(safe-area-inset-bottom)); background: #150c2b; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 8px; }\n.mys .tb-dock.busy .tb-acts { opacity: .45; pointer-events: none; }\n.mys .tb-dock:empty { display: none; }\n.mys .tb-dock .no { padding: 8px; color: var(--mute); font-size: 13.5px; }\n.mys .tb-acts { display: flex; flex-wrap: wrap; gap: 8px; }\n.mys .tbb { flex: 1 1 96px; min-height: 46px; padding: 5px 10px; border-radius: 13px; border: 1.5px solid transparent; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.3; text-align: center; background: #35276b; }\n.mys .tbb span { font-size: 15.5px; font-weight: 800; }\n.mys .tbb small { font-size: 13px; opacity: .88; }\n.mys .tbb:active { transform: scale(.97); }\n.mys .tbb[disabled] { opacity: .4; cursor: default; }\n.mys .tbx .tbb.go, .mys .tbx-layer .tbb.go { background: var(--good); color: #04281a; }\n.mys .tbx .tbb.bad, .mys .tbx-layer .tbb.bad { background: #d92f52; color: #fff; }\n.mys .tbx .tbb.fn { background: #123a4a; border-color: #2f9db3; }\n.mys .tbx .tbb.sk { background: #3d2470; border-color: #9a6cf0; }\n.mys .tbx .tbb.ult { background: #ffb04d; color: #2a1400; }\n.mys .tbx .tbb.hunt { background: #d92f52; color: #fff; }\n.mys .tbx .tbb.line, .mys .tbx-layer .tbb.line { background: transparent; border-color: #6d5bb0; }\n.mys .tbb.sm { flex: 0 1 auto; }\n.mys .tb-acts.big .tbb { min-height: 56px; }\n.mys .tb-acts.big .tbb span { font-size: 18px; }\n.mys .tb-acts.more { display: grid; grid-template-columns: repeat(auto-fill, minmax(98px, 1fr)); gap: 6px; }\n.mys .tb-acts.more.cut { grid-template-columns: repeat(auto-fit, minmax(98px, 1fr)); }\n.mys .tbx .more.cut .tbb.fn { background: #0f5266; border-color: var(--cyan); }\n.mys .tb-acts.more .tbb { min-height: 44px; padding: 3px 6px; }\n.mys .tb-acts.more .tbb span { font-size: 14.5px; }\n.mys .tbx-layer { position: fixed; inset: 0; z-index: 60; display: grid; align-items: end; justify-items: center; }\n.mys .tbx-layer .veil { position: absolute; inset: 0; border: 0; background: rgba(6,3,14,.72); }\n.mys .tb-dlg { position: relative; width: 100%; max-width: 600px; max-height: 86vh; max-height: 86dvh; display: flex; flex-direction: column; background: #1c1238; border: 1px solid #4c3a8a; border-bottom: 0; border-radius: 20px 20px 0 0; line-height: 1.65; animation: tbUp .18s ease-out; }\n@keyframes tbUp { from { transform: translateY(24px); opacity: .4; } }\n.mys .tb-dlg .dh { flex: none; display: flex; align-items: center; gap: 10px; padding: 12px 10px 8px 18px; }\n.mys .tb-dlg .dh h3 { flex: 1; font-size: 18px; }\n.mys .tb-dlg .dh button { min-height: 40px; padding: 0 14px; border: 0; background: rgba(255,255,255,.1); border-radius: 10px; cursor: pointer; font-size: 14px; }\n.mys .tb-dlg .db { overflow-y: auto; overscroll-behavior: contain; padding: 4px 18px calc(18px + env(safe-area-inset-bottom)); font-size: 14.5px; }\n.mys .tb-dlg .db > * + * { margin-top: 10px; }\n.mys .tb-dlg h4 { margin: 14px 0 2px; font-size: 14.5px; color: var(--warn); }\n.mys .tb-dlg ol, .mys .tb-dlg ul { margin: 4px 0 0; padding-left: 22px; }\n.mys .tb-dlg li + li { margin-top: 4px; }\n.mys .tb-dlg .lg { padding-left: 0; list-style: none; }\n.mys .tb-dlg .lg li { padding: 6px 0; margin: 0; border-bottom: 1px solid rgba(255,255,255,.07); font-size: 13.5px; }\n.mys .tb-dlg .rm { font-size: 20px; letter-spacing: 2px; color: var(--warn); }\n.mys .tb-dlg .ex dt { font-weight: 800; margin-top: 10px; }\n.mys .tb-dlg .ex dd { margin: 0; color: #cfc5ee; font-size: 13.5px; }\n.mys .tb-dlg .tb-acts { padding-top: 4px; }\n@media (max-width: 374px) {\n.mys .tb-say h2 { font-size: 17.5px; }\n.mys .tb-say p { font-size: 13px; }\n}\n@media (max-height: 640px) {\n.mys .tb-say { min-height: 42px; }\n.mys .tb-say h2 { font-size: 17.5px; }\n.mys .tb-say p { font-size: 13px; }\n.mys .tb-now { padding: 6px 12px 10px; }\n.mys .tb-dock { gap: 6px; padding-top: 6px; }\n.mys .tb-acts.big .tbb { min-height: 48px; }\n}\n@media (min-height: 740px) {\n.mys .tb-acts.more .tbb { min-height: 48px; }\n.mys .tb-main { gap: 10px; }\n}\n@media (min-width: 700px) and (min-height: 700px) {\n.mys .tbx { max-width: 680px; padding-top: 10px; }\n.mys .tb-say h2 { font-size: 22px; }\n.mys .tb-dock { border: 1px solid var(--line); border-radius: 18px; margin: 0 0 12px; }\n.mys .tb-now { margin: 0; }\n.mys .tb-main { padding: 10px 0; }\n.mys .tb-dlg { align-self: center; border-radius: 20px; border-bottom: 1px solid #4c3a8a; }\n.mys .tbx-layer { align-items: center; }\n}\n@media (prefers-reduced-motion: reduce) {\n.mys .tb-dlg, .mys .tb-now .tb-clock, .mys .tb-clock.think i, .mys .tb-bar.think i { animation: none !important; }\n}\n\n  /* 霧港宅邸（共用畫面：交換線索、各自調查的結算）：只管自己的區塊（.mys），場景配色見檔案末端 */\n  .mys .my-h { margin: 18px 0 8px; font-size: 16px; text-align: left; }\n  .mys .my-stat, .mys .my-who { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 10px 0; }\n  .mys .my-stat span, .mys .my-who span { padding: 6px 12px; border-radius: 12px; background: var(--panel2); border: 1px solid var(--line); font-size: 14px; line-height: 1.5; }\n  .mys .my-stat b { color: var(--warn); } .mys .my-who small { display: block; margin-top: 3px; font-size: 13px; color: var(--mute); }\n  .mys .my-tabs { justify-content: center; } .mys .my-tabs button { flex: 1 1 0; min-height: 44px; padding: 8px 2px; white-space: nowrap; }\n  .mys .my-ic { width: 24px; height: 24px; flex: none; fill: none; stroke: var(--cyan); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }\n  .mys .my-offers { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }\n  .mys .my-offer { display: grid; grid-template-columns: 24px 1fr; align-items: center; gap: 2px 10px; min-height: 64px; padding: 10px 12px; border-radius: 14px; text-align: left; background: var(--panel2); border: 1px solid var(--line); color: var(--ink); line-height: 1.5; }\n  .mys .my-offer .my-ic { grid-row: span 2; } .mys .my-offer small { font-size: 13px; color: var(--mute); }\n  .mys .my-offer.on { border-color: var(--warn); background: #3a2d5e; } .mys .my-offer.on small { color: var(--warn); } .mys .my-offer:disabled { opacity: .4; }\n  .mys .my-got, .mys .my-rules, .mys .my-steps { margin: 0; text-align: left; line-height: 1.7; }\n  .mys .my-got { padding: 0; list-style: none; } .mys .my-got li { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 10px; padding: 12px; border-radius: 14px; background: var(--panel2); border: 1px solid var(--line); }\n  .mys .my-got small { display: block; font-size: 13px; color: var(--mute); } .mys .my-got .my-ic { margin-top: 2px; }\n  .mys .my-rules, .mys .my-steps { padding-left: 22px; } .mys .my-rules li, .mys .my-steps li { margin-bottom: 10px; } .mys .my-steps small { display: block; font-size: 13.5px; color: var(--mute); }\n  .mys .my-tbl { display: grid; grid-template-columns: minmax(64px, auto) repeat(var(--n), 1fr); gap: 6px; align-items: center; } .mys .my-tbl b { font-size: 14px; line-height: 1.4; text-align: center; }\n  .mys .my-tbl.five { grid-template-columns: 46px repeat(var(--n), 1fr); gap: 5px 3px; } .mys .my-tbl.five b { font-size: 13px; line-height: 1.3; } .mys .my-tbl.five .my-c { min-width: 0; }\n  .mys b.r { text-align: left !important; font-size: 14px; } .mys b.hot { color: var(--warn); }\n  .mys .my-c { width: 100%; min-width: 44px; height: 44px; padding: 0; border-radius: 10px; background: var(--panel2); border: 1px solid var(--line); color: var(--ink); font-size: 20px; line-height: 1; }\n  .mys .my-c.m-x { color: var(--bad); background: transparent; } .mys .my-c.m-o { color: #032417; background: var(--good); border-color: var(--good); font-weight: 700; }\n  .mys .my-pairs { display: grid; grid-template-columns: minmax(56px, auto) 1fr 1fr; gap: 8px; align-items: center; } .mys .my-objs { display: grid; grid-template-columns: repeat(var(--k, 3), 1fr); gap: 8px; }\n  .mys .my-pair { display: flex; align-items: center; gap: 8px; min-width: 0; } .mys .my-pair .my-c { width: 44px; flex: none; } .mys .my-pair i { font-style: normal; font-size: 14px; line-height: 1.4; text-align: left; }\n  .mys .my-objs .my-pair { flex-direction: column; gap: 4px; } .mys .my-objs .my-c { width: 100%; }\n  .mys .my-acc { text-align: left; } .mys .my-acc .small-t { margin-top: 10px; } .mys .my-acc .seg button { min-height: 44px; } .mys .my-say { font-size: 18px; font-weight: 700; line-height: 1.7; color: var(--warn); } .mys .my-sol { text-align: left; } .mys .row { gap: 10px; }\n  .mys .ranklist div { font-size: 17px; } .mys .rk-note { font-size: 13px !important; } .mys .ranklist { max-width: 420px; margin: 10px auto 16px; } .mys-end { margin: 16px 0; text-align: center; }\n  /* 交換線索 */\n  .mys .my-who.tr { display: grid; grid-template-columns: repeat(auto-fit, minmax(74px, 1fr)); gap: 6px; } .mys .my-who.tr span { min-width: 0; padding: 6px 4px; text-align: center; overflow-wrap: anywhere; } .mys .my-who.tr span.on { border-color: var(--warn); box-shadow: 0 0 0 1px var(--warn); }\n  .mys .my-last { margin: 10px 0; padding: 8px 12px; border-radius: 12px; background: rgba(62,242,255,.08); text-align: center; line-height: 1.6; text-wrap: balance; } .mys .timer-t { font-size: 13px; }\n  .mys .my-do { text-align: left; } .mys .my-do > p { margin: 8px 0; } .mys .my-do .row { margin-top: 12px; } .mys .my-do .row .btn { flex: 1 1 0; padding-left: 8px; padding-right: 8px; }\n  .mys .my-bar { display: flex; gap: 8px; } .mys .my-bar .btn { flex: 1 1 0; min-width: 0; padding-left: 6px; padding-right: 6px; }\n  .mys .my-subj { margin: 8px 0; } .mys .my-subj button { flex: 1 1 0; min-height: 44px; padding: 8px 4px; white-space: nowrap; }\n  .mys .my-row { display: flex; width: 100%; gap: 10px; align-items: flex-start; margin: 0 0 8px; padding: 10px 12px; border-radius: 14px; text-align: left; background: var(--panel2); border: 1px solid var(--line); color: var(--ink); line-height: 1.6; font-weight: 400; }\n  .mys .my-row .tx { flex: 1; min-width: 0; } .mys .my-row small { display: block; font-size: 13px; color: var(--mute); } .mys .my-row.on { border-color: var(--cyan); background: #223a63; box-shadow: 0 0 0 1px var(--cyan); }\n  .mys .my-got .my-row.dim { opacity: .72; } .mys .my-pt { flex: none; font-style: normal; font-size: 13px; padding: 1px 8px; border-radius: 99px; border: 1px solid var(--warn); color: var(--warn); line-height: 1.6; } .mys .my-new { color: #032417; background: var(--good); border-radius: 6px; padding: 0 6px; }\n  .mys .my-tbl b.obj { color: var(--cyan); }\n  .mys .my-row:disabled { opacity: .45; } .mys .my-stat b.low { color: var(--bad); }\n  /* 檔案：地圖與人物 */\n  .mys .my-map { margin: 0 auto; max-width: 620px; } .mys .my-map .top { display: block; width: 100%; height: 34px; fill: var(--panel2); stroke: var(--line); stroke-width: 2; }\n  .mys .my-map .rooms { display: flex; align-items: stretch; } .mys .my-map.manor .rooms { padding: 8px; background: var(--panel2); border: 1px solid var(--line); border-top: 0; border-radius: 0 0 10px 10px; }\n  .mys .my-map .door, .mys .my-map .wall { flex: 0 0 6px; } .mys .my-map .door { align-self: center; height: 26px; background: var(--warn); opacity: .75; } .mys .my-map.train .door { height: 6px; align-self: flex-end; margin-bottom: 14px; background: var(--mute); opacity: 1; }\n  .mys .my-room { position: relative; display: flex; flex: 1 1 0; flex-direction: column; align-items: center; gap: 4px; min-width: 0; min-height: 124px; padding: 10px 2px; border-radius: 8px; background: #1b1440; border: 1px solid var(--line); color: var(--ink); line-height: 1.4; }\n  .mys .my-map.train .my-room { margin-bottom: 8px; border-radius: 14px 14px 6px 6px; } .mys .my-map.train .my-room::after { content: \"\"; position: absolute; left: 14%; right: 14%; bottom: -8px; height: 12px; background: radial-gradient(circle at 6px 6px, var(--mute) 5px, transparent 5.6px) left / 12px 12px no-repeat, radial-gradient(circle at 6px 6px, var(--mute) 5px, transparent 5.6px) right / 12px 12px no-repeat; }\n  .mys .my-room b { font-size: 14px; } .mys .my-room span, .mys .my-room em { max-width: 100%; padding: 1px 5px; border-radius: 6px; font-size: 13px; font-style: normal; background: rgba(62,242,255,.16); } .mys .my-room .ob { background: rgba(255,209,102,.16); color: var(--warn); } .mys .my-room .no { background: none; color: var(--mute); padding: 1px 0; }\n  .mys .my-room em { padding: 1px 3px; word-break: keep-all; color: #2b1600; background: var(--warn); } .mys .my-room.hot { border-color: var(--warn); } .mys .my-room.on { border-color: var(--cyan); box-shadow: 0 0 0 1px var(--cyan); background: #223a63; }\n  .mys .my-cast { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; } .mys .my-cast .my-offer.on { border-color: var(--cyan); background: #223a63; } .mys .my-cast .my-offer.on small { color: var(--mute); }\n  .mys .my-file { margin: 10px 0; text-align: left; } .mys .my-file p { margin: 6px 0; } .mys .my-file .my-got { margin-top: 8px; } .mys .my-file .my-got li:last-child { margin-bottom: 0; }\n  /* 現在要做什麼（基本樣式是 src/table/table.css 的 .tb-now，build.py 會加上 .mys 一起包進這款；這裡只改間隔和黑銅配色）與操作教學 */\n  .mys .tb-now { margin: 0 0 10px; padding: 12px 14px 17px; text-align: left; line-height: 1.5; } .mys .tb-now h2, .mys .tb-now p { margin: 0; } .mys .tb-now .tb-say { margin-top: 8px; } .mys .tb-now h2 + p { margin-top: 4px; } .mys .tb-now h2 { word-break: keep-all; overflow-wrap: anywhere; } .mys .tb-say p { font-size: 13.5px; } .mys .tb-rail { font-size: 13px; } .mys .tb-st { font-size: 13px; } .mys .tb-clock small { font-size: 13px; }\n  .mys .my-jump { flex: none; min-height: 44px; padding: 0 14px; border: 0; border-radius: 12px; font-size: 15px; font-weight: 700; white-space: nowrap; background: var(--cyan); color: #04222b; } .mys .st-go .my-jump { background: #241500; color: #ffd84d; }\n  .mys .my-tour { position: sticky; top: 8px; z-index: 7; margin: 0 0 14px; padding: 12px 14px; border-radius: 16px; text-align: left; background: #2b1a5c; border: 2px solid var(--warn); box-shadow: 0 6px 22px rgba(0,0,0,.5); }\n  .mys .my-tour b { display: block; font-size: 17px; } .mys .my-tour b i { margin-right: 8px; font-style: normal; font-size: 14px; color: var(--warn); } .mys .my-tour p { margin: 4px 0 10px; font-size: 15px; line-height: 1.65; text-wrap: pretty; } .mys .my-tour .row { margin: 0; } .mys .my-tour .btn { flex: 1 1 0; }\n  .mys.tour-s1 .my-offers, .mys.tour-s2 .my-tbl, .mys.tour-s3 .my-map, .mys.tour-s4 .my-acc-go, .mys.tour-t1 .tb-now, .mys.tour-t2 .my-who, .mys.tour-t3 .my-tbl, .mys.tour-t4 .my-acc-go { outline: 3px solid var(--warn); outline-offset: 4px; border-radius: 14px; }\n  .mys .my-acc .my-next { color: var(--warn); font-weight: 700; } @media (max-width: 380px) { .mys .my-offer { padding: 10px 7px; gap: 2px 7px; } }\n\n/* ═════════ 霧港宅邸新畫面（黑銅電影風）：深炭黑底、銅色細框、米色紙卡、裝飾藝術扇形花飾。所有樣式都限制在 .myx 裡 ═════════ */\n@font-face { font-family: \"MY Serif\"; font-weight: 900; font-display: swap; src: url(mystery/fonts/serif-900.woff2?v=d756055a) format(\"woff2\"); }\n@font-face { font-family: \"MY Serif\"; font-weight: 700; font-display: swap; src: url(mystery/fonts/serif-700.woff2?v=d756055a) format(\"woff2\"); }\n/* --u 是一個設計像素：手機以 390×664、電腦以 1280×720 為準等比放大縮小，文字另外守住最小值（輔助 13、內文 15） */\n.myx {\n  --u: clamp(.86px, min(100vw / 390, 100vh / 664), 1.62px); --u: clamp(.86px, min(100vw / 390, 100dvh / 664), 1.62px);\n  --bg: #14161a; --bg2: #1b1e23; --pn: #1d2026; --pn2: #262a31; --cu: #d4884f; --cuh: #eba36a; --cud: #8f5a35; --cul: #e8bf95;\n  --cream: #f3e7d2; --mute: #c4b49c; --paper: #f5ead6; --paper2: #ead6b6; --pline: #b99b76; --ink: #221d18; --inkm: #5b4b3b; --red: #a8291f; --hi: #ffd58a;\n  --f13: max(13px, calc(var(--u) * 13)); --f15: max(15px, calc(var(--u) * 15)); --f17: max(16px, calc(var(--u) * 17)); --f20: max(17px, calc(var(--u) * 20)); --f24: max(19px, calc(var(--u) * 24));\n  color: var(--cream); font: 700 var(--f15)/1.45 \"MY Serif\", \"Noto Serif TC\", \"Noto Serif CJK TC\", \"Songti TC\", \"PMingLiU\", serif; font-variant-numeric: lining-nums tabular-nums; letter-spacing: 0; text-align: left;\n}\n@media (min-width: 1000px) and (min-height: 560px) { .myx { --u: clamp(.78px, min(100vw / 1280, 100vh / 720), 1.75px); --u: clamp(.78px, min(100vw / 1280, 100dvh / 720), 1.75px); } }\n.myx *, .myx *::before, .myx *::after { box-sizing: border-box; }\n.myx button { font: inherit; color: inherit; background: none; border: 0; border-radius: 0; padding: 0; margin: 0; cursor: pointer; text-align: inherit; text-shadow: none; box-shadow: none; letter-spacing: inherit; -webkit-tap-highlight-color: transparent; touch-action: manipulation; min-height: 0; } .myx button:disabled { cursor: default; opacity: 1; }\n.myx h1, .myx h2, .myx h3, .myx h4, .myx p, .myx ul, .myx ol { margin: 0; padding: 0; font-size: inherit; letter-spacing: 0; } .myx i, .myx em { font-style: normal; } .myx small { font-size: var(--f13); } .myx img { display: block; flex: none; -webkit-user-select: none; user-select: none; }\n.myx b, .myx strong, .myx h1, .myx h2, .myx h3, .myx h4 { font-weight: 900; } .myx table { border-collapse: collapse; }\n.myx .li { width: 1.2em; height: 1.2em; flex: none; } .myx :focus-visible { outline: 3px solid var(--hi); outline-offset: 2px; } .myx [tabindex=\"-1\"]:focus { outline: none; }\n.myx .my-ic { width: calc(var(--u) * 22); height: calc(var(--u) * 22); min-width: 18px; min-height: 18px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }\n/* 遊戲打開時，主程式在 body 掛上 myx-on：拿掉遊戲廳的外框，提示訊息改成同一個風格 */\n.myx-on { background: #14161a; padding: 0; } .myx-on::before, .myx-on::after { display: none; } .myx-on #banner, .myx-on #turnTip { display: none !important; } .myx-on #app { max-width: none; padding: 0; margin: 0; }\n.myx-on .toast { background: #1d2026; border: 1.5px solid #d4884f; border-radius: 2px; color: #f3e7d2; font-weight: 700; bottom: calc(96px + env(safe-area-inset-bottom)); box-shadow: 0 6px 24px rgba(0, 0, 0, .6); }\n@media (min-width: 1000px) and (min-height: 560px) { .myx-on .toast { top: 132px; bottom: auto; } }\n.myx-on .update-bar { position: static; margin: 0; border-radius: 0; background: #3a2515; border: 0; border-bottom: 1px solid #d4884f; color: #f3e7d2; box-shadow: none; }\n\n/* ── 共用：面板外框、標題、按鈕 ── */\n.myx .pn { position: relative; display: flex; flex-direction: column; min-height: 0; background: var(--pn); border: 1px solid var(--cu); box-shadow: inset 0 0 0 3px var(--pn), inset 0 0 0 4px var(--cud), 0 6px 18px rgba(0, 0, 0, .35); }\n.myx .pn::before, .myx .pn::after { content: \"\"; position: absolute; width: 9px; height: 9px; border: 1px solid var(--cu); background: var(--bg); transform: rotate(45deg); pointer-events: none; }\n.myx .pn::before { left: -5px; top: -5px; } .myx .pn::after { right: -5px; bottom: -5px; }\n.myx .pt { position: relative; flex: none; display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 10); padding: calc(var(--u) * 16) calc(var(--u) * 12) calc(var(--u) * 6); font-size: var(--f20); line-height: 1.2; letter-spacing: .12em; color: var(--cream); }\n.myx .pt .fan { position: absolute; left: 50%; top: calc(var(--u) * -13); width: calc(var(--u) * 46); height: calc(var(--u) * 22); transform: translateX(-50%); fill: var(--pn); stroke: var(--cu); stroke-width: 1.6; }\n.myx .pt i { flex: 1 1 0; max-width: calc(var(--u) * 70); height: 5px; border-top: 1px solid var(--cu); border-bottom: 1px solid var(--cu); }\n.myx .pt small { display: none; }\n.myx .st { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: calc(var(--u) * 8) 0 calc(var(--u) * 6); font-size: var(--f15); color: var(--cul); letter-spacing: .06em; } .myx .st small { font-weight: 700; color: var(--mute); letter-spacing: 0; } .myx .st small b { color: var(--cuh); }\n.myx .nb { margin: calc(var(--u) * 8) 0; font-size: var(--f13); line-height: 1.55; color: var(--mute); text-wrap: pretty; }\n.myx .em { margin: calc(var(--u) * 6) 0; padding: calc(var(--u) * 10) calc(var(--u) * 12); border: 1px dashed var(--cud); color: var(--mute); font-size: var(--f15); line-height: 1.6; text-wrap: pretty; }\n.myx .b1, .myx .b2 { display: inline-flex; align-items: center; justify-content: center; gap: .3em; min-height: 44px; padding: 0 calc(var(--u) * 16); font-weight: 900; font-size: var(--f15); line-height: 1.25; text-align: center; }\n.myx .b1 { color: #1d130c; background: linear-gradient(180deg, var(--cuh), var(--cu)); border: 1px solid #f6c391; box-shadow: inset 0 0 0 2px rgba(29, 19, 12, .25); } .myx .b1:disabled { color: #e8dccb; background: #5a4c3f; border-color: #7d6a58; box-shadow: none; }\n.myx .b2 { color: var(--cream); background: var(--pn2); border: 1px solid var(--cu); } .myx .b1:not(:disabled):active, .myx .b2:active { transform: translateY(1px); }\n.myx .ln { min-height: 44px; padding: 0 4px; color: var(--cul); text-decoration: underline; text-underline-offset: 3px; font-size: var(--f15); }\n.myx .tg { display: inline-flex; align-items: center; min-height: calc(var(--u) * 22); padding: 0 calc(var(--u) * 8); border: 1px solid var(--cu); color: var(--cul); font-size: var(--f13); font-weight: 900; white-space: nowrap; }\n\n/* ── 整頁 ── */\n.myx.my-app { position: relative; display: flex; flex-direction: column; height: 100vh; height: 100dvh; min-height: 520px; overflow: hidden; padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left);\n  background: radial-gradient(90% 60% at 70% 0%, rgba(212, 136, 79, .14), transparent 70%), radial-gradient(120% 80% at 50% 120%, rgba(0, 0, 0, .5), transparent 60%), var(--bg); }\n.myx.my-app::before { content: \"\"; position: absolute; inset: calc(var(--u) * 5); border: 1px solid var(--cud); pointer-events: none; z-index: 0; }\n\n/* 標題列 */\n.myx .hd { position: relative; z-index: 2; flex: none; display: flex; align-items: center; gap: calc(var(--u) * 12); min-height: 44px; height: calc(var(--u) * 48); padding: 0 calc(var(--u) * 8) 0 calc(var(--u) * 18); }\n.myx .hd h1 { display: flex; align-items: center; gap: calc(var(--u) * 10); flex: none; font-size: var(--f24); line-height: 1.1; letter-spacing: .08em; white-space: nowrap; color: var(--cream); }\n.myx .hd h1 i { width: 1px; height: 1.05em; background: var(--cu); } .myx .hd h1 .md { font-size: var(--f20); color: var(--cul); } .myx .hd h1 .tg { letter-spacing: 0; }\n.myx .hd .hl { flex: 1 1 0; min-width: 8px; height: 5px; border-top: 1px solid var(--cud); border-bottom: 1px solid var(--cud); }\n.myx .hd .sts { display: flex; align-items: center; flex: none; } .myx .hd .sv { display: flex; align-items: baseline; gap: .35em; padding: 0 calc(var(--u) * 12); white-space: nowrap; font-size: var(--f17); }\n.myx .hd .sv + .sv { border-left: 1px solid var(--cud); } .myx .hd .sv small { color: var(--mute); font-size: var(--f15); } .myx .hd .sv b { color: var(--cream); font-size: var(--f20); } .myx .hd .sv.ov b { color: #ff9b7a; } .myx .hd .tm.low b { color: #ff9b7a; }\n.myx .hd .gr { display: grid; place-items: center; width: 44px; height: 44px; flex: none; color: var(--cul); } .myx .hd .gr .li { width: 24px; height: 24px; }\n\n/* 現在要做什麼：電腦是一條緞帶（步驟＋說明），手機是一張卡片 */\n.myx .nw, .myx .tr { position: relative; z-index: 2; flex: none; display: flex; align-items: center; gap: calc(var(--u) * 14); color: var(--ink); background: var(--paper); border: 1px solid var(--cu); box-shadow: inset 0 0 0 3px var(--paper), inset 0 0 0 4px var(--pline); }\n.myx .nw .sy, .myx .tr .sy { flex: 1 1 0; min-width: 0; display: grid; grid-template-columns: auto 1fr; align-items: baseline; column-gap: calc(var(--u) * 10); row-gap: 2px; }\n.myx .nw .tg, .myx .tr .tg { grid-row: span 2; align-self: center; color: var(--ink); border-color: var(--cud); background: var(--paper2); }\n.myx .nw.st-go .tg { color: #1d130c; background: var(--cu); border-color: var(--cud); }\n.myx .nw h2, .myx .tr h2 { font-size: var(--f20); line-height: 1.3; text-wrap: balance; } .myx .nw p, .myx .tr p { grid-column: 2; font-size: var(--f15); line-height: 1.45; color: var(--inkm); text-wrap: pretty; }\n.myx .nw .rl { flex: none; display: flex; align-items: stretch; list-style: none; height: 100%; } .myx .nw .rl li { position: relative; display: flex; align-items: center; padding: 0 calc(var(--u) * 18) 0 calc(var(--u) * 22); font-size: var(--f17); font-weight: 900; color: var(--inkm); white-space: nowrap; }\n.myx .nw .rl li::after { content: \"\"; position: absolute; right: -2px; top: 50%; width: 10px; height: 10px; border-top: 2px solid var(--cud); border-right: 2px solid var(--cud); transform: translateY(-50%) rotate(45deg); }\n.myx .nw .rl li:last-child::after { display: none; } .myx .nw .rl li.ok { color: var(--inkm); }\n.myx .nw .rl li.on { color: #1d130c; background: linear-gradient(180deg, var(--cuh), var(--cu)); clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 10px 50%); padding-right: calc(var(--u) * 26); }\n.myx .nw .rl li.on::after { display: none; }\n.myx .jp { flex: none; min-height: 44px; padding: 0 calc(var(--u) * 12); color: #1d130c; background: linear-gradient(180deg, var(--cuh), var(--cu)); border: 1px solid var(--cud); font-size: var(--f15); font-weight: 900; white-space: nowrap; }\n.myx .tr { border-color: var(--hi); box-shadow: inset 0 0 0 3px var(--paper), inset 0 0 0 4px var(--cu), 0 0 0 3px rgba(255, 213, 138, .35); } .myx .tr .tg { color: #1d130c; background: var(--hi); border-color: var(--cud); }\n.myx .tr .bs { flex: none; display: flex; gap: calc(var(--u) * 8); } .myx .tr .b2 { color: var(--ink); background: var(--paper2); border-color: var(--cud); }\n\n/* ── 電腦：線索、筆記、地圖三欄同時看得到 ── */\n.myx.dk .nw, .myx.dk .tr { margin: 0 calc(var(--u) * 14) calc(var(--u) * 10); min-height: calc(var(--u) * 58); padding: calc(var(--u) * 6) calc(var(--u) * 14) calc(var(--u) * 6) 0; clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 14px 100%, 0 50%); }\n.myx.dk .tr { padding-left: calc(var(--u) * 24); }\n.myx.dk .nw .rl { margin: calc(var(--u) * -6) 0; padding-left: calc(var(--u) * 10); }\n.myx .bd { position: relative; z-index: 1; flex: 1 1 0; min-height: 0; display: grid; grid-template-columns: calc(var(--u) * 150) calc(var(--u) * 318) minmax(0, 1fr) calc(var(--u) * 346); gap: calc(var(--u) * 12); padding: 0 calc(var(--u) * 14) calc(var(--u) * 14); }\n@media (max-width: 1180px) { .myx .bd { grid-template-columns: 0 calc(var(--u) * 292) minmax(0, 1fr) calc(var(--u) * 330); column-gap: calc(var(--u) * 10); margin-left: calc(var(--u) * -10); } .myx.dk .hr { visibility: hidden; } }\n.myx.dk .hr { position: relative; overflow: hidden; border: 1px solid var(--cud); }\n.myx .hr .hb { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 92% 40%; filter: saturate(.9); } .myx.sc-train .hr .hb { object-position: 22% 40%; }\n.myx .hr::after { content: \"\"; position: absolute; inset: 0; z-index: 2; pointer-events: none; background: linear-gradient(180deg, rgba(20, 22, 26, .15), transparent 25%, transparent 80%, rgba(20, 22, 26, .55)); }\n.myx .hr .grp { position: absolute; inset: 0; z-index: 1; background: radial-gradient(60% 34% at 50% 64%, rgba(246, 206, 150, .62), rgba(212, 136, 79, .22) 55%, transparent 100%); }\n.myx .hr .sil { position: absolute; width: auto; max-width: none; -webkit-mask-image: linear-gradient(180deg, #000 74%, transparent 98%); mask-image: linear-gradient(180deg, #000 74%, transparent 98%); filter: brightness(0) drop-shadow(0 0 1px rgba(255, 214, 160, .95)) drop-shadow(0 0 6px rgba(212, 136, 79, .5)); }\n.myx.dk .hr .s0 { left: -26%; bottom: 33%; height: 27%; } .myx.dk .hr .s1 { right: -28%; bottom: 35%; height: 26%; } .myx.dk .hr .s2 { left: -46%; bottom: 0; height: 40%; } .myx.dk .hr .s3 { right: -44%; bottom: 0; height: 42%; }\n.myx.dk .pn .sc { flex: 1 1 0; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 0 calc(var(--u) * 12) calc(var(--u) * 10); scrollbar-width: thin; scrollbar-color: var(--cud) transparent; }\n.myx.dk .cl .ofs { flex: none; max-height: 56%; overflow: auto; padding: 0 calc(var(--u) * 12) calc(var(--u) * 12); border-top: 1px solid var(--cud); scrollbar-width: thin; scrollbar-color: var(--cud) transparent; }\n.myx.dk .nt { background: var(--paper); color: var(--ink); border-color: var(--cu); box-shadow: inset 0 0 0 3px var(--paper), inset 0 0 0 4px var(--pline), 0 6px 18px rgba(0, 0, 0, .35); }\n.myx.dk .nt .pt { color: var(--ink); } .myx.dk .nt .pt .fan { fill: var(--paper); } .myx.dk .nt .pt i { border-color: var(--cud); } .myx.dk .nt .sc { scrollbar-color: var(--pline) transparent; padding: 0 calc(var(--u) * 14) calc(var(--u) * 10); }\n.myx .rc { display: flex; flex-direction: column; gap: calc(var(--u) * 12); min-height: 0; }\n.myx .mpn { flex: none; overflow: hidden; padding-bottom: calc(var(--u) * 10); } .myx .mpn .bn { position: absolute; left: 4px; right: 4px; top: 4px; height: calc(var(--u) * 96); overflow: hidden; }\n.myx .mpn .bn img { width: 100%; height: 100%; object-fit: cover; object-position: 55% 38%; opacity: .75; } .myx .mpn .bn::after { content: \"\"; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(29, 32, 38, .1), var(--pn) 96%); }\n.myx .mpn .pt { margin-top: calc(var(--u) * 16); text-shadow: 0 1px 6px #000; } .myx .mpn .bn { height: calc(var(--u) * 80); }\n.myx .pgn { flex: 1 1 0; min-height: calc(var(--u) * 110); } .myx .pgn .sc { padding-top: 0; }\n\n/* ── 線索卡、取得線索 ── */\n.myx .cg { list-style: none; display: flex; flex-direction: column; gap: calc(var(--u) * 8); }\n.myx .cc { display: grid; grid-template-columns: auto 1fr; gap: calc(var(--u) * 10); align-items: start; padding: calc(var(--u) * 9) calc(var(--u) * 11); color: var(--ink); background: var(--paper); border: 1px solid var(--pline); box-shadow: inset 0 0 0 2px var(--paper), inset 0 0 0 3px #dcc5a3; }\n.myx .cc .ci { display: grid; place-items: center; width: calc(var(--u) * 34); height: calc(var(--u) * 34); min-width: 28px; min-height: 28px; color: #fff3e4; background: var(--cud); border-radius: 50%; }\n.myx .cc small { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; color: var(--inkm); line-height: 1.4; } .myx .cc p { margin-top: 2px; font-size: var(--f15); line-height: 1.55; text-wrap: pretty; }\n.myx .cc.fr { border-color: var(--cu); box-shadow: inset 0 0 0 2px var(--paper), inset 0 0 0 3px var(--cu), 0 0 0 2px rgba(212, 136, 79, .45); animation: my-in .42s ease-out both; }\n.myx .nwt { padding: 0 6px; color: #1d130c; background: var(--cu); font-size: var(--f13); }\n@keyframes my-in { from { opacity: 0; transform: translateY(-10px) scale(.985); } to { opacity: 1; transform: none; } }\n.myx .of-g { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--u) * 6); }\n.myx .of { position: relative; display: grid; grid-template-columns: auto 1fr; align-items: center; column-gap: calc(var(--u) * 8); min-height: 48px; padding: calc(var(--u) * 4) calc(var(--u) * 8); color: var(--cream); background: var(--pn2); border: 1px solid var(--cud); line-height: 1.25; }\n.myx .of .my-ic { grid-row: span 2; color: var(--cuh); } .myx .of b { font-size: var(--f15); min-width: 0; white-space: nowrap; } .myx .of em { display: flex; flex-wrap: wrap; align-items: baseline; font-size: var(--f17); font-weight: 900; line-height: 1.2; color: var(--cuh); } .myx .of em small { font-size: var(--f13); font-weight: 700; color: var(--mute); }\n.myx .of .why { white-space: nowrap; }\n.myx .of:not(:disabled):hover { border-color: var(--cu); } .myx .of.on { color: #1d130c; background: linear-gradient(180deg, var(--cuh), var(--cu)); border-color: #f6c391; } .myx .of.on .my-ic, .myx .of.on em, .myx .of.on em small, .myx .of.on .why { color: #1d130c; }\n.myx .of:disabled { color: var(--mute); background: transparent; border-style: dashed; } .myx .of:disabled .my-ic, .myx .of:disabled em { color: var(--mute); }\n.myx .cf { margin: 0 0 calc(var(--u) * 8); padding: calc(var(--u) * 8) calc(var(--u) * 10); color: var(--ink); background: var(--paper); border: 1px solid var(--cu); font-size: var(--f15); line-height: 1.5; animation: my-in .25s ease-out both; } .myx .cf p + p { margin-top: 4px; }\n.myx .cf .wn { display: flex; gap: 6px; align-items: flex-start; color: var(--red); } .myx .cf.ov { border-color: var(--red); } .myx .cf .wn .li { margin-top: .15em; }\n.myx .lh { margin: calc(var(--u) * 6) 0 calc(var(--u) * 8); padding: calc(var(--u) * 6) calc(var(--u) * 10); border-left: 3px solid var(--cu); background: rgba(212, 136, 79, .1); } .myx .lh .st { margin: 0; } .myx .lh p { font-size: var(--f13); color: var(--mute); line-height: 1.55; } .myx .lh .ln { min-height: 44px; }\n\n/* ── 推理筆記：表格對齊，手機不用左右捲動；五節車廂也放得下 ── */\n.myx .lg { display: flex; flex-wrap: wrap; justify-content: center; gap: calc(var(--u) * 6) calc(var(--u) * 18); margin: 0 0 calc(var(--u) * 8); padding: calc(var(--u) * 4) calc(var(--u) * 10); color: var(--ink); border: 1px solid var(--pline); background: var(--paper2); font-size: var(--f15); }\n.myx .lg span { display: inline-flex; align-items: center; gap: 4px; } .myx .lg span:last-child { color: var(--inkm); } .myx .lg .mk { width: 1.3em; height: 1.3em; }\n.myx .tbs { display: flex; flex-direction: column; gap: calc(var(--u) * 12); }\n.myx .tb { width: 100%; table-layout: fixed; color: var(--ink); background: var(--paper); border: 1.5px solid var(--cud); }\n.myx .tb caption { caption-side: top; padding: 0 0 4px; text-align: left; font-size: var(--f13); color: var(--inkm); }\n.myx .tb th, .myx .tb td { border: 1px solid var(--pline); padding: 0; text-align: center; vertical-align: middle; }\n.myx .tb thead th, .myx .tb .sh th { padding: calc(var(--u) * 5) 2px; background: var(--paper2); font-size: var(--f15); line-height: 1.2; word-break: keep-all; overflow-wrap: anywhere; }\n.myx .tb thead th:first-child, .myx .tb .sh th:first-child { width: calc(var(--u) * 78); color: #6b3f20; background: #e2c7a0; }\n.myx .tb tbody th { padding: 2px 3px; font-size: var(--f15); line-height: 1.2; word-break: keep-all; background: #f0e2c8; }\n.myx .tb .hot th { color: #1d130c; background: #e9b98b; } .myx .tb .hot td { background: #f6e0c6; } .myx .tb .emr th { color: var(--inkm); }\n.myx .nc { display: grid; place-items: center; width: 100%; height: max(44px, calc(var(--u) * 40)); color: var(--ink); } .myx .nc:hover { background: rgba(212, 136, 79, .14); }\n.myx .mk { width: calc(var(--u) * 24); height: calc(var(--u) * 24); min-width: 20px; min-height: 20px; fill: none; stroke-linecap: round; } .myx .mk.x { stroke: var(--red); stroke-width: 2.8; } .myx .mk.o { stroke: var(--ink); stroke-width: 2.4; } .myx .mk.q { stroke: #1f4f7a; stroke-width: 2.4; } .myx .mk.q circle { fill: #1f4f7a; stroke-width: 2.2; }\n.myx .nc .mk { animation: my-pop .18s ease-out; } @keyframes my-pop { from { transform: scale(.6); opacity: .3; } to { transform: none; opacity: 1; } }\n.myx .tb td.na { background: repeating-linear-gradient(135deg, transparent 0 6px, rgba(143, 90, 53, .22) 6px 7px); }\n.myx .nt .nb { color: var(--inkm); } .myx .wp { margin-bottom: calc(var(--u) * 4); text-align: center; } .myx .nt .ln { color: var(--cud); } .myx .nt .ln.on { color: var(--red); font-weight: 900; }\n\n/* ── 地圖：房間、人物、物件 ── */\n.myx .mp { position: relative; padding: 0 calc(var(--u) * 12); }\n.myx .rms { display: flex; align-items: stretch; }\n.myx .rms .dr, .myx .rms .wl { flex: 0 0 calc(var(--u) * 6); align-self: center; } .myx .rms .dr { height: calc(var(--u) * 16); border-top: 2px solid var(--cu); border-bottom: 2px solid var(--cu); margin-top: calc(var(--u) * -18); }\n.myx .rmt { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: stretch; color: var(--ink); }\n.myx .rmt .ri { position: relative; display: block; aspect-ratio: 3 / 2; overflow: hidden; border: 1px solid var(--cu); background: #000; }\n.myx .rmt .ri > img { width: 100%; height: 100%; object-fit: cover; } .myx .rmt .ri em { position: absolute; right: 0; top: 0; padding: 0 5px; color: #1d130c; background: var(--cu); font-size: var(--f13); font-weight: 900; line-height: 1.5; }\n.myx .rmt .mks { position: absolute; left: 2px; bottom: 2px; display: flex; flex-wrap: wrap; gap: 2px; max-width: calc(100% - 4px); }\n.myx .rmt .mks img { width: calc(var(--u) * 22); height: calc(var(--u) * 22); min-width: 18px; min-height: 18px; border-radius: 50%; border: 1.5px solid var(--cuh); background: var(--pn); object-fit: cover; } .myx .rmt .mks .mo { background: #1a1c21; padding: 1px; }\n.myx .rmt .ep { padding: 0 4px; color: var(--ink); background: var(--paper); font-size: var(--f13); line-height: 1.4; }\n.myx .rmt > b { display: flex; justify-content: center; align-items: baseline; gap: 4px; margin-top: -1px; padding: 2px 2px 0; background: var(--paper); border: 1px solid var(--cu); border-top: 0; font-size: var(--f15); line-height: 1.3; white-space: nowrap; overflow: hidden; }\n.myx .rmt > small { margin: -1px 0 0; padding: 0 2px 2px; text-align: center; background: var(--paper); border: 1px solid var(--cu); border-top: 0; color: var(--cud); font-weight: 900; line-height: 1.2; }\n.myx .rmt > small::before { content: \"線索 \"; color: var(--inkm); font-weight: 700; }\n.myx .rmt.on .ri, .myx .rmt.on > b, .myx .rmt.on > small { border-color: var(--hi); } .myx .rmt.on > b, .myx .rmt.on > small { background: #ffe2b3; } .myx .rmt.on .ri { box-shadow: 0 0 0 2px var(--hi); }\n.myx .pps { display: grid; grid-template-columns: repeat(var(--n, 4), 1fr); gap: calc(var(--u) * 5); margin-top: calc(var(--u) * 8); } .myx .pps.ob:has(> :nth-child(5)) { grid-template-columns: repeat(5, 1fr); } .myx .pps.ob:has(> :nth-child(6)) { grid-template-columns: repeat(6, 1fr); }\n.myx .pp { min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-height: 44px; padding: calc(var(--u) * 3) 2px; border: 1px solid var(--cud); background: var(--pn2); }\n.myx .pp .pi { display: block; width: calc(var(--u) * 34); height: calc(var(--u) * 34); min-width: 28px; min-height: 28px; border-radius: 50%; overflow: hidden; border: 1.5px solid var(--cu); background: #2c2f36; } .myx .pp .pi img { width: 100%; height: 100%; object-fit: cover; }\n.myx .pps.ob .pi { border-radius: 4px; background: radial-gradient(circle at 50% 42%, #4a3a2b, #1a1c21 78%); padding: 2px; } .myx .pp .pi.tx { display: grid; place-items: center; color: var(--cuh); background: var(--pn); }\n.myx .pp b { font-size: var(--f15); line-height: 1.25; white-space: nowrap; } .myx .pp.on { border-color: var(--hi); background: #3b3024; box-shadow: 0 0 0 2px var(--hi); }\n\n/* ── 玩家進度 ── */\n.myx .pg { width: 100%; table-layout: fixed; } .myx .pg th, .myx .pg td { padding: calc(var(--u) * 4) 4px; text-align: center; white-space: nowrap; }\n.myx .pg thead th { font-size: var(--f13); color: var(--cul); font-weight: 700; border-bottom: 1px solid var(--cud); } .myx .pg thead th:first-child { width: 38%; text-align: left; } .myx .pg thead th:last-child { width: 30%; }\n.myx .pg tbody tr { color: var(--ink); background: var(--paper); border-bottom: 3px solid var(--pn); } .myx .pg tbody tr.me { background: #f9e4c6; } .myx .pg td { font-size: var(--f15); }\n.myx .pg tbody th { text-align: left; } .myx .pg .pnm { display: flex; align-items: center; gap: 6px; min-width: 0; } .myx .pg .pnm b { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: var(--f15); }\n.myx .mav { display: grid; place-items: center; flex: none; width: calc(var(--u) * 32); height: calc(var(--u) * 32); min-width: 28px; min-height: 28px; color: var(--cream); background: var(--pn2); border: 1.5px solid var(--cu); font-size: var(--f15); font-weight: 900; line-height: 1; }\n.myx .sg { display: inline-block; min-width: 4.5em; padding: 1px 6px; border: 1px solid var(--cud); background: var(--paper2); font-size: var(--f13); font-weight: 900; } .myx .sg.ok { color: #1d130c; background: var(--cu); } .myx .sg.dn { color: var(--inkm); background: transparent; border-style: dashed; }\n\n/* ── 提出指控（固定在下方／右欄最下面） ── */\n.myx .ac-go { position: relative; display: flex; align-items: center; justify-content: center; flex: none; width: 100%; min-height: max(52px, calc(var(--u) * 62)); color: #1d130c; background: linear-gradient(180deg, #f2b07a, var(--cu) 55%, #b9703f); border: 1px solid #f6c391; box-shadow: inset 0 0 0 3px rgba(29, 19, 12, .28), inset 0 0 0 4px rgba(246, 195, 145, .6), 0 6px 18px rgba(0, 0, 0, .45); font-size: max(20px, calc(var(--u) * 28)); font-weight: 900; letter-spacing: .3em; text-indent: .3em; }\n.myx .ac-go { flex-direction: column; gap: 2px; } .myx .ac-go small { font-size: var(--f13); font-weight: 700; letter-spacing: 0; text-indent: 0; }\n.myx .ac-go:not(:disabled):active { transform: translateY(1px); }\n.myx .ac-go small { opacity: .9; } .myx .ac-go.last small { opacity: 1; font-weight: 900; } .myx .acd .dn.last { color: #ffb08f; font-weight: 900; }\n\n/* ── 手機：上方固定提示和分頁、中間捲動、下方固定提出指控 ── */\n.myx.ph .hd { height: calc(var(--u) * 46); padding-left: calc(var(--u) * 14); gap: calc(var(--u) * 6); } .myx.ph .hd .hl { flex: 1 1 0; min-width: 0; visibility: hidden; } .myx.ph .hd .sts { margin-left: auto; } .myx.ph .hd h1 { font-size: var(--f20); } .myx.ph .hd .sv { padding: 0 calc(var(--u) * 6); font-size: var(--f15); } .myx.ph .hd .gr { margin-right: calc(var(--u) * -4); } .myx.ph .hd .sv b { font-size: var(--f17); } .myx.ph .hd .sv small { font-size: var(--f13); }\n.myx.ph .tp { position: relative; z-index: 2; flex: none; display: flex; gap: calc(var(--u) * 8); padding: calc(var(--u) * 2) calc(var(--u) * 10) calc(var(--u) * 8); }\n.myx.ph .tp .hr { position: relative; flex: 0 0 31%; max-width: calc(var(--u) * 132); overflow: hidden; border: 1px solid var(--cud); }\n.myx.ph .hr .grp { background: radial-gradient(70% 42% at 50% 66%, rgba(246, 206, 150, .6), rgba(212, 136, 79, .2) 55%, transparent 100%); } .myx.ph .hr .s0 { left: -18%; bottom: 30%; height: 52%; } .myx.ph .hr .s1 { right: -20%; bottom: 32%; height: 50%; } .myx.ph .hr .s2 { left: -34%; bottom: -4%; height: 68%; } .myx.ph .hr .s3 { right: -34%; bottom: -6%; height: 72%; }\n.myx.ph .tw { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: calc(var(--u) * 7); }\n.myx.ph .nw, .myx.ph .tr { flex: 1 1 auto; align-items: center; gap: calc(var(--u) * 8); padding: calc(var(--u) * 7) calc(var(--u) * 10); }\n.myx.ph .nw .sy, .myx.ph .tr .sy { display: block; } .myx.ph .nw .jp { float: right; margin: 0 0 4px 8px; min-height: 44px; } .myx.ph .nw .tg, .myx.ph .tr .tg { margin-bottom: 2px; } .myx.ph .nw h2, .myx.ph .tr h2 { font-size: var(--f17); } .myx.ph .nw p, .myx.ph .tr p { font-size: var(--f13); }\n.myx.ph .tr { flex-direction: column; align-items: stretch; } .myx.ph .tr .bs > * { flex: 1 1 0; }\n.myx.ph .tbr { flex: none; display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid var(--cu); background: var(--pn); }\n.myx.ph .tbr button { position: relative; min-height: 44px; font-size: var(--f17); font-weight: 900; text-align: center; color: var(--cream); letter-spacing: .1em; } .myx.ph .tbr button + button { border-left: 1px solid var(--cud); }\n.myx.ph .tbr button.on { color: #1d130c; background: linear-gradient(180deg, var(--cuh), var(--cu)); } .myx.ph .tbr .dt { position: absolute; right: 6px; top: 6px; width: 9px; height: 9px; border-radius: 50%; background: #ff7a55; box-shadow: 0 0 0 2px var(--pn); }\n.myx.ph .mn { position: relative; z-index: 1; flex: 1 1 0; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 0 calc(var(--u) * 10) calc(var(--u) * 12); scrollbar-width: thin; scrollbar-color: var(--cud) transparent; }\n.myx.ph .mn > .pn { padding: calc(var(--u) * 4) calc(var(--u) * 10) calc(var(--u) * 10); }\n.myx.ph .nt { background: var(--paper); color: var(--ink); box-shadow: inset 0 0 0 3px var(--paper), inset 0 0 0 4px var(--pline); padding-top: calc(var(--u) * 10) !important; }\n.myx.ph .nt .tb thead th:first-child, .myx.ph .nt .tb .sh th:first-child { width: max(70px, calc(var(--u) * 72)); } .myx.ph.five .nt .tb-r thead th:first-child, .myx.ph.five .nt .tb-r .sh th:first-child { width: max(56px, calc(var(--u) * 60)); }\n.myx.ph .cl .ofs { margin-top: calc(var(--u) * 6); padding-top: calc(var(--u) * 2); border-top: 1px solid var(--cud); }\n.myx.ph .ft { position: relative; z-index: 2; flex: none; padding: calc(var(--u) * 8) calc(var(--u) * 10) calc(var(--u) * 10 + env(safe-area-inset-bottom)); background: linear-gradient(180deg, rgba(20, 22, 26, .6), var(--bg) 30%); border-top: 1px solid var(--cud); }\n.myx.ph .ac-go { min-height: max(52px, calc(var(--u) * 58)); }\n.myx.ph .fl .mp { padding: 0; } .myx.ph .fl .pg { margin-bottom: calc(var(--u) * 4); }\n.myx.ph .rl2 .ru { padding-top: calc(var(--u) * 4); }\n\n/* ── 浮層：提出指控、選單 ── */\n.myx.my-ly { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: calc(var(--u) * 10); animation: my-fade .2s ease-out both; }\n.myx.my-ly .ve { position: absolute; inset: 0; background: rgba(8, 9, 11, .8); cursor: default; }\n@keyframes my-fade { from { opacity: 0; } to { opacity: 1; } }\n.myx .dg { position: relative; display: flex; flex-direction: column; width: min(calc(var(--u) * 520), 100%); max-height: 100%; background: var(--pn); border: 1px solid var(--cu); box-shadow: inset 0 0 0 3px var(--pn), inset 0 0 0 4px var(--cud), 0 18px 50px rgba(0, 0, 0, .7); animation: my-rise .22s ease-out both; }\n@keyframes my-rise { from { opacity: 0; transform: translateY(12px) scale(.985); } to { opacity: 1; transform: none; } }\n.myx .dh { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: calc(var(--u) * 10) calc(var(--u) * 8) calc(var(--u) * 6) calc(var(--u) * 18); border-bottom: 1px solid var(--cud); }\n.myx .dh h3 { font-size: var(--f24); letter-spacing: .12em; color: var(--cream); } .myx .dh .x { display: grid; place-items: center; width: 44px; height: 44px; color: var(--cul); }\n.myx .dg .db { flex: 1 1 auto; min-height: 0; overflow: auto; padding: calc(var(--u) * 12) calc(var(--u) * 18) calc(var(--u) * 16); scrollbar-width: thin; scrollbar-color: var(--cud) transparent; }\n.myx .dg .db > p { line-height: 1.6; } .myx .mu { display: flex; flex-direction: column; gap: calc(var(--u) * 8); margin-top: calc(var(--u) * 12); } .myx .dg p.rno { margin-bottom: 4px; color: var(--mute); } .myx .dg p.rno b { color: var(--cream); font-size: var(--f20); letter-spacing: .1em; }\n.myx .ru h4 { margin: calc(var(--u) * 12) 0 calc(var(--u) * 6); font-size: var(--f17); color: var(--cul); } .myx .ru h4:first-child { margin-top: 0; } .myx .ru ol, .myx .ru ul { padding-left: 1.4em; line-height: 1.7; } .myx .ru li { margin-bottom: 6px; } .myx .ru p { margin-top: calc(var(--u) * 12); }\n.myx .lo { padding-left: 1.3em; line-height: 1.65; } .myx .lo li { margin-bottom: 4px; } .myx .vl { color: var(--cream); }\n.myx .acd { width: min(calc(var(--u) * 900), 100%); }\n.myx .acd .dn { flex: none; padding: calc(var(--u) * 8) calc(var(--u) * 18) 0; color: var(--mute); font-size: var(--f15); line-height: 1.5; }\n.myx .acd .db { display: grid; grid-template-columns: 1fr 1fr; gap: 0 calc(var(--u) * 22); padding-top: calc(var(--u) * 4); }\n.myx .ag { margin-top: calc(var(--u) * 10); } .myx .ag h4 { display: flex; align-items: center; gap: 8px; margin-bottom: calc(var(--u) * 6); font-size: var(--f17); letter-spacing: .1em; color: var(--cul); }\n.myx .ag h4 small { display: inline-flex; align-items: center; gap: 3px; letter-spacing: 0; color: #1d130c; background: var(--hi); padding: 0 6px; font-weight: 900; } .myx .ag h4 small.ok { color: var(--cul); background: none; padding: 0; } .myx .ag.nx h4 { color: var(--hi); }\n.myx .ag .nb { margin: 0; padding: calc(var(--u) * 8) 0; }\n.myx .cs { display: grid; grid-template-columns: repeat(var(--n, 4), 1fr); gap: calc(var(--u) * 6); } .myx .cs.crs { grid-template-columns: repeat(var(--n), 1fr); } .myx .cs.tx { display: flex; flex-wrap: wrap; }\n.myx .ch { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 3px; width: 100%; min-width: 0; min-height: 44px; padding: calc(var(--u) * 5) 3px; color: var(--cream); background: var(--pn2); border: 1px solid var(--cud); text-align: center; }\n.myx .cs.tx .ch { flex: 1 1 0; width: auto; min-width: calc(var(--u) * 96); justify-content: center; padding: 0 calc(var(--u) * 12); }\n.myx .ch b { font-size: var(--f15); line-height: 1.25; word-break: keep-all; overflow-wrap: anywhere; }\n.myx .ch .pi { display: block; flex: none; width: 100%; max-width: calc(var(--u) * 72); aspect-ratio: 1; overflow: hidden; border: 1px solid var(--cud); background: #2c2f36; } .myx .ch .pi img { width: 100%; height: 100%; object-fit: cover; }\n.myx .cs.ob .pi { background: radial-gradient(circle at 50% 42%, #4a3a2b, #1a1c21 78%); padding: 4px; } .myx .cs.crs .pi { aspect-ratio: 3 / 2; max-width: none; }\n.myx .ch.on { color: #1d130c; background: linear-gradient(180deg, var(--cuh), var(--cu)); border-color: #f6c391; box-shadow: 0 0 0 2px var(--hi); } .myx .ch.on .pi { border-color: #1d130c; }\n.myx .ch .ck { position: absolute; right: 3px; top: 3px; display: grid; place-items: center; width: 22px; height: 22px; color: #1d130c; background: var(--hi); border-radius: 50%; } .myx .ch .ck .li { width: 15px; height: 15px; }\n.myx .acd .df { flex: none; padding: calc(var(--u) * 10) calc(var(--u) * 18) calc(var(--u) * 14); border-top: 1px solid var(--cud); background: var(--bg2); }\n.myx .acd .sy { min-height: 1.6em; margin-bottom: calc(var(--u) * 10); padding: calc(var(--u) * 8) calc(var(--u) * 12); color: var(--ink); background: var(--paper); border: 1px solid var(--cu); font-size: var(--f20); font-weight: 900; line-height: 1.5; text-align: center; text-wrap: balance; } .myx .acd .sy.pd { color: var(--inkm); font-size: var(--f15); font-weight: 700; }\n.myx .acd .bs { display: flex; gap: calc(var(--u) * 10); } .myx .acd .bs > * { flex: 1 1 0; } .myx .acd .bs .b1 { flex: 2 1 0; font-size: var(--f17); }\n.myx.my-ly .dg .db .ch .pi img { pointer-events: none; }\n@media not all and (min-width: 1000px) and (min-height: 560px) {\n  .myx.my-ly { padding: 0; align-items: stretch; } .myx .dg { width: 100%; } .myx .dg:not(.acd) { margin: auto calc(var(--u) * 10); max-height: calc(100% - 20px); width: calc(100% - var(--u) * 20); }\n  .myx .acd { height: 100%; } .myx .acd .db { grid-template-columns: 1fr; } .myx .acd .c2 { order: -1; } .myx .acd .c1 { order: -2; }\n  .myx .ch .pi { max-width: calc(var(--u) * 64); }\n}\n\n/* ── 第一次玩的教學：框出要看的地方 ── */\n.myx.tour-s1 .of-g, .myx.tour-s2 .tbs, .myx.tour-s3 .mp, .myx.tour-s4 .ac-go { outline: 3px solid var(--hi); outline-offset: 3px; }\n.myx.tour-s3 .mp { outline-offset: 1px; }\n\n@media (prefers-reduced-motion: reduce) { .myx *, .myx.my-ly, .myx .dg { animation: none !important; transition: none !important; } }\n/* 還沒有插圖：留空位；頭像和物件小圖放名字的第一個字 */\n.myx .noimg { display: block; width: 100%; height: 100%; }\n.myx .noimg.tx { display: grid; place-items: center; color: var(--cuh); font-family: \"MY Serif\", serif; font-weight: 900; font-size: max(15px, calc(var(--u) * 18)); line-height: 1; }\n.myx .rmt .mks .noimg.tx { display: inline-grid; width: calc(var(--u) * 22); height: calc(var(--u) * 22); min-width: 18px; min-height: 18px; border-radius: 50%; border: 1.5px solid var(--cuh); background: var(--pn); font-size: 13px; }\n.myx .rmt .mks .noimg.tx.mo { border-radius: 4px; }\n.myx .hr .grp .noimg { display: none; }\n/* 紫色畫面的地圖形狀：圍成一圈（下方的線把兩端接起來）、中間一處連到四周 */\n.mys .my-map.sh-ring .loop { display: flex; align-items: flex-end; justify-content: center; margin: 2px 16px 0; min-height: 34px; padding: 0 6px 5px; border: 2px solid var(--warn); border-top: 0; border-radius: 0 0 14px 14px; }\n.mys .my-map.sh-ring .loop span { font-size: 13px; line-height: 1.35; text-align: center; color: var(--warn); }\n.mys .my-map .hubs { display: grid; grid-template-columns: 1fr 8px 1fr 8px 1fr; grid-template-rows: auto 10px auto 10px auto; align-items: stretch; }\n.mys .my-map .hubs .cell { display: flex; min-width: 0; } .mys .my-map .hubs .cell .my-room { flex: 1 1 auto; min-height: 104px; }\n.mys .my-map .hubs .door { display: block; background: var(--warn); opacity: .75; } .mys .my-map .hubs .door.v { width: 6px; height: 10px; justify-self: center; } .mys .my-map .hubs .door.h { width: 8px; height: 26px; align-self: center; }\n\n\n/* 霧港宅邸：沿用試玩版的兩階銅框。保留原有邊框佔位、底色與命中區內的文字。 */\n@supports (clip-path: polygon(evenodd, 0 0, 100% 0, 0 100%)) {\n  .myx button:is(.of,.pp,.rmt,.ch,.ac-go,.b1,.b2,.jp):not(:disabled):not(:focus-visible),\n  body[data-case-scene] :is(.now,.stage,.end-btns) button:is(.btn,.my-row,.my-offer,.my-jump,.seg button):not(:focus-visible) {\n    --frame-edge: #d39964;\n    --frame-offset: -1px;\n    --frame-outer: 0 8px, 5px 8px, 5px 4px, 10px 4px, 10px 0,\n      calc(100% - 10px) 0, calc(100% - 10px) 4px, calc(100% - 5px) 4px, calc(100% - 5px) 8px, 100% 8px,\n      100% calc(100% - 8px), calc(100% - 5px) calc(100% - 8px), calc(100% - 5px) calc(100% - 4px), calc(100% - 10px) calc(100% - 4px), calc(100% - 10px) 100%,\n      10px 100%, 10px calc(100% - 4px), 5px calc(100% - 4px), 5px calc(100% - 8px), 0 calc(100% - 8px);\n    position: relative;\n    clip-path: polygon(var(--frame-outer));\n  }\n  .myx button.rmt:not(:disabled):not(:focus-visible) { --frame-offset: 0px; }\n  .myx button:is(.on,.ac-go,.b1,.jp):not(:disabled):not(:focus-visible) { --frame-edge: #f6c391; }\n  .myx button:is(.of,.pp,.rmt,.ch,.ac-go,.b1,.b2,.jp):not(:disabled):not(:focus-visible)::after,\n  body[data-case-scene] :is(.now,.stage,.end-btns) button:is(.btn,.my-row,.my-offer,.my-jump,.seg button):not(:focus-visible)::after {\n    content: \"\";\n    position: absolute;\n    inset: var(--frame-offset);\n    pointer-events: none;\n    background: var(--frame-edge);\n    clip-path: polygon(evenodd, var(--frame-outer), 0 8px,\n      1px 9px, 6px 9px, 6px 5px, 11px 5px, 11px 1px,\n      calc(100% - 11px) 1px, calc(100% - 11px) 5px, calc(100% - 6px) 5px, calc(100% - 6px) 9px, calc(100% - 1px) 9px,\n      calc(100% - 1px) calc(100% - 9px), calc(100% - 6px) calc(100% - 9px), calc(100% - 6px) calc(100% - 5px), calc(100% - 11px) calc(100% - 5px), calc(100% - 11px) calc(100% - 1px),\n      11px calc(100% - 1px), 11px calc(100% - 5px), 6px calc(100% - 5px), 6px calc(100% - 9px), 1px calc(100% - 9px), 1px 9px);\n  }\n  .myx.tour-s4 button.ac-go:not(:disabled):not(:focus-visible) { clip-path: none; }\n  .myx.tour-s4 button.ac-go:not(:disabled):not(:focus-visible)::after { display: none; }\n}\n\n/* 只在案件使用共用版面時啟用，離開或進入 .myx 後由 render 清除。 */\nbody[data-case-scene] {\n  --case-art: url(mystery/img/bg-manor.webp?v=d756055a);\n  --bg:#14161a; --ink:#fff0da; --mute:#dfcdb7; --panel:#1d2025; --panel2:#28292c;\n  --line:#996a45; --cyan:#ffbc7d; --pink:#f4ae74; --warn:#ffd397; --accent:#ef9e60;\n  --glow-c:none; --glow-p:none;\n  background:#14161a; color:var(--ink);\n}\nbody[data-case-scene=\"train\"] { --case-art:url(mystery/img/bg-train.webp?v=d756055a); }\nbody[data-case-scene=\"cruise\"] { --case-art:url(mystery/img/bg-cruise.webp?v=d756055a); }\nbody[data-case-scene=\"island\"] { --case-art:url(mystery/img/bg-island.webp?v=d756055a); }\nbody[data-case-scene]::before, body[data-case-scene]::after { display:none; }\nbody[data-case-scene] #app :is(.stage,.card,.room-sign,.pill,.list-pl,.setting-sum,.pace-in,.waiting) {\n  background:var(--panel); color:var(--ink); border-color:var(--line); border-radius:3px;\n  box-shadow:none; text-shadow:none;\n}\nbody[data-case-scene] #app :is(.stage,.now,.intro-card) {\n  border:1px solid #e3a367; outline:1px solid #815538; outline-offset:-6px;\n  padding:16px; font-family:\"MY Serif\",\"Songti TC\",\"Noto Serif CJK TC\",serif;\n}\nbody[data-case-scene] #app :is(.stage,.now,.intro-card)::before {\n  content:\"\"; display:block; position:static; width:100%; height:auto;\n  aspect-ratio:3.56; margin:0 0 14px; background:var(--case-art) center/cover no-repeat;\n  border-bottom:1px solid #d49962; pointer-events:none;\n}\nbody[data-case-scene] #app :is(.head,.my-h,.now-name,.intro-title,.intro-count,.lobby-code,.rules-jump,.intro-var,.card h2,.ranklist b) {\n  color:#ffc68f; text-shadow:none; background-image:none; -webkit-text-fill-color:currentColor;\n}\nbody[data-case-scene] .mys .head { text-align:center; font-size:clamp(20px,5vw,26px); }\nbody[data-case-scene] #app :is(.now,.stage,.intro-card) :is(.muted,.gi-intro,.intro-sub,.intro-text,.rk-note,.my-steps small) { color:var(--mute); }\nbody[data-case-scene] #app :is(.seg button,.btn,.my-jump,.my-row,.my-offer,.my-tour,.my-last,.my-who span,.my-stat span,.my-got li,.tb-now,.my-c:not(.m-o),.gtags span,.intro-win,.intro-who span) {\n  background:#28292d; border:1px solid #bd8859; border-radius:2px; box-shadow:none; text-shadow:none;\n}\nbody[data-case-scene] #app :where(.now,.stage,.end-btns) button:where(:not(.my-c,.my-room)) {\n  min-height:44px; font-family:inherit; font-weight:700; color:#fff0da;\n}\nbody[data-case-scene] #app :is(.seg button.on,.btn.primary,.btn.cyan,.btn.good,.my-jump,.tb-st,.my-who.tr span.on) {\n  background:linear-gradient(#ffc48c,#de8749); color:#21160e; border-color:#ffd3a0; box-shadow:none;\n}\nbody[data-case-scene] #app .btn:disabled { background:#43372f; color:#ead2b5; opacity:1; border-color:#916a4d; }\nbody[data-case-scene] #app :is(.my-who.tr span.on small,.my-who.tr span.on b) { color:#332115; }\nbody[data-case-scene] #app :is(.my-row.on,.my-room.on,.my-offer.on,.tb-now.st-go) { background:#412d22; border-color:#ffbc7d; box-shadow:inset 0 0 0 1px #e5a367; }\nbody[data-case-scene] #app :is(.tb-say p,.tb-rail,.tb-clock,.tb-now) { color:var(--ink); }\nbody[data-case-scene] #app .tb-rail span.on { color:#ffc68f; }\nbody[data-case-scene] #app .tb-bar { background:#5a4030; }\nbody[data-case-scene] #app .tb-bar i { background:#ffc48c; }\nbody[data-case-scene] #app .tb-now.low .tb-clock b { color:#ff9d8a; }\nbody[data-case-scene] #app .tb-now.low .tb-bar i { background:#ff9d8a; }\nbody[data-case-scene] #app .my-sol {\n  --mute:#574332; color:#271d17; background:#fff0d6; outline:1px solid #b78054; outline-offset:-5px;\n}\nbody[data-case-scene] #app .my-sol .my-say { color:#803610; }\nbody[data-case-scene] #app .mys details.card { background:#252426; border-block:1px solid #ba8556; }\nbody[data-case-scene] .mys summary { color:#ffd09e; }\nbody[data-case-scene] .now > .muted.small-t:has(+ .seg) { color:#ffc68f; font-size:16px; font-weight:900; }\nbody[data-case-scene] .now .seg button { flex:1 1 auto; padding-inline:9px; }\nbody[data-case-scene] #app .mys .my-c.m-x { background:transparent; color:#ff9582; }\nbody[data-case-scene] #app .mys .my-c.m-o { background:#ffce94; color:#251911; border-color:#ffc188; }\n\n/* 霧港宅邸：連續筆記與可切換的線索 */\n.myx button.cc {width:100%;text-align:left;font:inherit;cursor:pointer}\n.mys .my-got li:has(>button.my-row) {padding:0}\n.myx .my-reader,.mys .my-reader {\n display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:stretch;\n background:#211e1c;border:1px solid #cc9059;color:#ffefd6;\n flex:none;touch-action:pan-y;line-height:1.4;isolation:isolate;\n}\n.mys .my-reading .my-reader {position:sticky;top:4px;z-index:5;margin:8px 0}\n.myx.ph .my-reader {margin:0 9px 4px}\n.myx .my-reader button,.mys .my-reader button {\n font:inherit;font-size:25px;background:transparent;color:#ffc889;min-height:44px;\n border:0;border-radius:0;padding:2px;cursor:pointer;box-shadow:none;\n}\n.myx .my-reader button[data-a=\"x.locate\"],.mys .my-reader button[data-a=\"x.locate\"] {\n font-size:15px;text-align:left;color:#fff0d8;padding:6px 0;white-space:normal;\n max-height:22dvh;overflow:auto;line-height:1.45;\n}\n.my-reader small {display:block;color:#ffc384;font-size:13px}\n.my-reader button:disabled {opacity:.3}\n.myx .tb .nc.my-linked,body[data-case-scene] #app .mys .my-c.my-linked {\n outline:2px solid #e4923e;outline-offset:-3px;box-shadow:inset 0 0 0 30px #e89a442e;\n}\n/* 紫色畫面（郵輪謎案、靜僻孤島）：換線索列和標亮格子改用遊戲廳的紫色配色 */\nbody:not([data-case-scene]) .mys .my-reader { background: var(--panel2); border: 1px solid var(--line); border-radius: 12px; color: var(--ink); overflow: hidden; }\nbody:not([data-case-scene]) .mys .my-reader button { color: var(--cyan); }\nbody:not([data-case-scene]) .mys .my-reader button[data-a=\"x.locate\"] { color: var(--ink); }\nbody:not([data-case-scene]) .mys .my-reader small { color: var(--warn); }\nbody:not([data-case-scene]) #app .mys .my-c.my-linked { outline: 2px solid var(--cyan); outline-offset: -3px; box-shadow: inset 0 0 0 30px rgba(62, 242, 255, .16); }\n.mys .my-got li.my-gl { padding: 0; }\n.mys .my-got .my-gb { display: flex; gap: 10px; align-items: flex-start; width: 100%; min-height: 44px; padding: 12px; margin: 0; border: 0; border-radius: inherit; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; box-shadow: none; }\n/* 郵輪謎案、靜僻孤島：主視覺的取景、第五個人的剪影 */\n.myx.sc-cruise .hr .hb { object-position: 56% 40%; } .myx.sc-island .hr .hb { object-position: 64% 40%; }\n.myx.dk .hr .s4 { left: 50%; bottom: 18%; height: 30%; transform: translateX(-50%); z-index: -1; }\n.myx.ph .hr .s4 { left: 50%; bottom: 14%; height: 56%; transform: translateX(-50%); z-index: -1; }\n.myx .hr .grp.n5 { isolation: isolate; }\n/* 地圖：郵輪上排三處、下排兩處接成一圈；孤島山莊在中間，四處各有通道通到山莊 */\n.myx .rms:is(.ring, .hub) { display: grid; grid-template-columns: minmax(0, 1fr) calc(var(--u) * 12) minmax(0, 1fr) calc(var(--u) * 12) minmax(0, 1fr); align-items: start; max-width: calc(var(--u) * 470); margin-inline: auto; }\n.myx .rms.ring { grid-template-rows: auto calc(var(--u) * 16) auto; }\n.myx .rms.hub { grid-template-rows: auto auto; row-gap: calc(var(--u) * 10); }\n.myx .rms.hub .hd2 { position: relative; align-self: stretch; } /* 山莊和上、下兩格重疊的高度，各畫一條通道 */\n.myx .rms.hub .hd2::before, .myx .rms.hub .hd2::after { content: \"\"; position: absolute; left: 0; right: 0; height: calc(var(--u) * 16); border-top: 2px solid var(--cu); border-bottom: 2px solid var(--cu); transform: translateY(-50%); }\n.myx .rms.hub .hd2::before { top: 36%; } .myx .rms.hub .hd2::after { top: 64%; }\n.myx .rms .rmc { display: flex; min-width: 0; } .myx .rms .rmc > .rmt { flex: 1 1 auto; }\n.myx .rms .rmh { align-self: center; }\n.myx .rms:is(.ring, .hub) .dr { align-self: center; height: calc(var(--u) * 16); border-top: 2px solid var(--cu); border-bottom: 2px solid var(--cu); }\n.myx .rms.ring .dr { margin-top: calc(var(--u) * -18); } .myx .rms.ring .dr.dl { margin-inline: calc(var(--u) * -1); }\n.myx .rms.ring .vd { justify-self: center; width: calc(var(--u) * 16); height: 100%; border-left: 2px solid var(--cu); border-right: 2px solid var(--cu); }\n.myx :is(.tb th, .ch b, .pp b, .rmt > b), .mys :is(.my-tbl b, .my-room b) { word-break: keep-all; overflow-wrap: break-word; }\n/* 桌機：右欄放不下兩排的地圖，改成精簡格（圖較扁、名稱疊在圖的下緣、線索數放左上角）；螢幕再矮時地圖區自己捲動，提出指控一定看得到 */\n.myx.dk .rms:is(.ring, .hub) .rmt { position: relative; }\n.myx.dk .rms:is(.ring, .hub) .rmt .ri { aspect-ratio: 16 / 9; }\n.myx.dk .rms:is(.ring, .hub) .rmt > b { position: absolute; left: 0; right: 0; bottom: 0; margin: 0; padding: 1px 2px; border-top: 1px solid var(--cu); }\n.myx.dk .rms:is(.ring, .hub) .rmt > small { position: absolute; left: 1px; top: 1px; margin: 0; padding: 0 3px; border: 0; font-size: max(11px, calc(var(--u) * 11)); line-height: 1.35; background: rgba(255, 240, 218, .9); }\n.myx.dk .rms:is(.ring, .hub) .rmt .mks { bottom: calc(var(--u) * 24); }\n.myx.dk .rms.ring { grid-template-rows: auto calc(var(--u) * 12) auto; } .myx.dk .rms.ring .dr { margin-top: 0; } .myx.dk .rms.hub { row-gap: calc(var(--u) * 8); }\n.myx.dk:is(.sc-cruise, .sc-island) .mpn { flex: 0 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--cud) transparent; }\n/* 等待室：選場景用附圖的卡片（手機兩欄、寬螢幕四欄） */\n#app .scn { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 6px 0 8px; }\n@media (min-width: 720px) { #app .scn { grid-template-columns: repeat(4, minmax(0, 1fr)); } }\n#app .scn button { display: flex; flex-direction: column; min-width: 0; margin: 0; padding: 0; overflow: hidden; border-radius: 12px; background: var(--panel2); border: 2px solid var(--line); color: var(--ink); font: inherit; cursor: pointer; }\n#app .scn img { display: block; width: 100%; aspect-ratio: 2 / 1; object-fit: cover; background: #14161a; }\n#app .scn b { padding: 7px 4px 8px; font-size: 15px; line-height: 1.3; text-align: center; }\n#app .scn button.on { border-color: var(--cyan); box-shadow: 0 0 0 1px var(--cyan), 0 0 12px rgba(62, 242, 255, .35); } #app .scn button.on b { color: var(--cyan); }\n/* 交換線索的地圖格子：黑銅主題也換成黑銅底（原本是紫色畫面的深藍底） */\nbody[data-case-scene] #app .mys .my-room:not(.on) { background: #232326; border-color: #8d6443; color: var(--ink); }\nbody[data-case-scene] #app .mys .my-room span { background: rgba(255, 188, 125, .16); }\n.mys .my-map .hubs .cell .my-room { min-height: 84px; }\n/* 五個人的共犯表有六格：手機上拿掉左邊的「共犯／是誰」（上方已有標題），每格才夠寬 */\n.myx.ph .tb-h.wide tr > th:first-child { display: none; }\n.mys .my-map .hubs.ring { grid-template-rows: auto 10px auto; }\n.mys .my-map .hubs .door.h.long { width: auto; height: 8px; }\n@media (max-aspect-ratio: 8 / 5) { .myx.dk .rms:is(.ring, .hub) .rmt .ri { aspect-ratio: 3 / 2; } } /* 16:10 以上比較高的螢幕，右欄有空間，圖可以高一點 */\n/* 玩家頭像（主介面選的） */\n.myx .mav img { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }\n");
// 霧港宅邸：遊戲畫面（黑銅電影風：深炭黑底、銅色細框、米色紙卡、裝飾藝術的扇形花飾）。主程式 app.js 透過 MK_VIEWS.mystery、MK_VIEWS.mytrade 呼叫
// 各自調查進行中是自己的整頁畫面（full）：電腦三欄（線索、筆記、地圖）同時看得到，手機用分頁，上方固定「現在要做什麼」、下方固定「提出指控」
// 樣式全部限制在 .myx 裡（mystery.css），插圖在 img/（tools/mystery_art.py 產生，檔名只用人物、房間、物件的代號，和答案無關）
// 規則、倒數、權限都以房主的遊戲引擎為準，這裡只顯示自己拿得到的資料、送出動作，不另外推測或補資料
// 筆記只存在自己的裝置（localStorage「mk_my_房號_案件」，教學看過的紀錄在「mk_my_tour」）；系統不會自動幫忙排除答案
(function () {
  var V = (window.MK_VIEWS = window.MK_VIEWS || {});
  var tab = "clue", pick = "", sel = {}, ask = "", key = "", stage = "", notes = {}, noteKey = null, look = "";
  var picks = [], pay = {}, stepKey = "", bar = ""; // 交換線索：還沒送出的選擇。picks＝要問的對象或要拿出的線索；pay＝要付給每個人的線索
  var sheet = "", back = "", wipe = false, seen0 = null, fresh = [], lastSeq = -1, gid = "", loaded = ""; // sheet＝打開的浮層；wipe＝清除筆記要再按一次；seen0／fresh＝各自調查新取得的線索（記到筆記後就不再標「新」）
  function U() { return window.MK_UI; }
  function S() { return U().S(); }
  function esc(s) { return U().esc(s); }
  function btn(a, label, v, cls, dis) { return '<button class="btn ' + (cls || "") + '" data-a="x.' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : "") + (dis ? " disabled" : "") + ">" + label + "</button>"; }
  var TOPIC = {
    suspect: ["嫌疑人", '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4.4 3.6-6.5 7.5-6.5s6.7 2.1 7.5 6.5"/>'],
    object: ["物件", '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>'],
    scene: ["案發地點", '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'],
    motive: ["動機", '<path d="M12 4v16M7 20h10M4.5 8h15M6.8 8 4 14.5h5.6zM17.2 8 14.4 14.5H20z"/>'],
    testimony: ["證詞", '<path d="M4 5h16v11h-8.5L7 20v-4H4zM8 9h8M8 12.3h5"/>'],
    accomplice: ["共犯", '<circle cx="8.5" cy="8.5" r="3.5"/><circle cx="16.5" cy="9.5" r="2.8"/><path d="M2.5 20c.6-3.9 2.8-5.8 6-5.8s5.4 1.9 6 5.8M15.5 14.8c3.2-.3 5.4 1.4 6 4.7"/>'],
    whereabouts: ["行蹤", '<path d="M8 3.5c2 0 2.8 2 2.5 4.5S9.3 12 7.7 12 5 10.5 5 8s1-4.5 3-4.5zM5.8 14.5h3.7c0 2-.6 3-1.8 3s-1.9-1-1.9-3zM16 7.5c2 0 3 2 3 4.5s-1.1 4-2.7 4-2.5-1.5-2.8-4 .5-4.5 2.5-4.5zM14.5 18.5h3.7c0 1.5-.7 2.5-1.9 2.5s-1.8-1-1.8-2.5z"/>'],
  };
  function ic(t) { return '<svg class="my-ic" viewBox="0 0 24 24" aria-hidden="true">' + TOPIC[t][1] + "</svg>"; }
  // 地圖和人物檔案的小圖示（舊版畫面還在用）
  var GLYPH = {
    L: "M4 4h3.2v16H4zM9 4h3.2v16H9zM14 5.2l3-.8 4 15-3 .8z", H: "M12 2.5v4M5.5 10.5h13M5.5 10.5c0 3.4 3 5.5 6.5 5.5s6.5-2.1 6.5-5.5M5.5 10.5v-3M12 10.5v-4M18.5 10.5v-3M12 16v3.5",
    S: "M6 20.5h12M12 20.5V14M6.5 14h11L15 6.5H9zM12 3v3.5", G: "M7 15h10l-1.5 6h-7zM12 15V8.5M12 11c0-4-3.4-5.4-6.5-5C5.6 9.4 8.4 11.4 12 11zM12 8.5c0-3.2 3-5.2 6-4.8.2 3.200-2.500 5.400-6 4.800z",
    T1: "M12 3.500l2.600 5.500 6 .7-4.500 4.100 1.200 6L12 16.800l-5.300 3 1.200-6L3.400 9.700l6-.7z", T2: "M7 3v18M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M16.500 12V3c-2.200 1-3.200 4.600-3 9zM16.500 12v9",
    T3: "M3 6v13M3 15.500h18V19M21 15.500V13a3.500 3.500 0 0 0-3.500-3.500H10v6M6.500 13.200a1.900 1.900 0 1 0 0-3.800 1.900 1.900 0 0 0 0 3.800z", T4: "M4 8.500h16V19H4zM9 8.500v-3h6v3M8 8.500V19M16 8.500V19", T5: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M16 9h.01",
    A: "M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 7.500v9M9 9.800h6M9 14.200h6", B: "M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z", C: "M5 20.500C6 13 10 7 19.500 4 19 12.500 15 17.200 7.500 17.200M5 20.500l6.500-8.500", D: "M7 4.500h10L21 9.500l-9 11-9-11zM3 9.500h18M9 9.500l3 11 3-11",
    P1: "M4 14c0-5 3.200-8 8-8s8 3 8 8M3 14h18v3.500H3zM12 9v2", P2: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6", P3: "M4 8h4l1.800-3h4.400L16 8h4v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z", P4: "M2.500 9.500L12 5l9.500 4.500L12 14zM6.500 11.800V16c2 2.200 9 2.200 11 0v-4.200M21.500 9.500v6",
  };
  function glyph(id) { return '<svg class="my-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (GLYPH[id] || "") + '"/></svg>'; }
  function by(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].n; return "?"; }
  function keep(s) { return esc(s).replace(/ /g, "&nbsp;"); } // 「展示物 A」不要拆成兩行
  // 四、五個字的名稱（船首甲板、燈塔看守人）只在中間斷行，不會斷成「船首甲／板」；搭配 CSS 的 word-break: keep-all
  var BRK = { "舊禮拜堂": 1 };
  function nb(t) { t = String(t || ""); var a = Array.from(t), k = BRK[t] || (a.length === 4 || a.length === 5 ? 2 : 0); return k ? esc(a.slice(0, k).join("")) + "<wbr>" + esc(a.slice(k).join("")) : esc(t); }
  function num(offer) { return Number(String(offer).replace(/\D/g, "")); }

  // ═════════ 新畫面的零件 ═════════
  // 插圖：檔名是人物、房間、物件的代號（和世界包一致），每個場景固定同一組，不會因為案件答案換圖
  function A(n) { return "mystery/img/" + n + ".webp?v=d756055a"; }
  // 打包時列出的圖（build.py 的 MK_ASSETS）；還沒有圖的就留空位，不放替代圖
  var HAVE = null;
  function have(n) {
    if (!HAVE) { var list = (window.MK_ASSETS || {}).mystery; if (!list) return true; HAVE = {}; list.forEach(function (u) { var m = /mystery\/img\/([^/?]+)\.webp/.exec(u); if (m) HAVE[m[1]] = 1; }); }
    return !!HAVE[n];
  }
  function img(n, cls) { return have(n) ? '<img class="' + (cls || "") + '" src="' + A(n) + '" alt="" draggable="false">' : '<span class="' + (cls || "") + ' noimg" aria-hidden="true"></span>'; }
  // 頭像、物件小圖：還沒有圖時放名字的第一個字，標記才看得出是誰
  function thumb(n, name, cls) { return have(n) ? img(n, cls) : '<span class="' + (cls || "") + ' noimg tx" aria-hidden="true">' + esc(String(name || "").charAt(0)) + "</span>"; }
  // 主視覺：這個場景全部嫌疑人的群像剪影，每個人同樣處理，和誰是兇手無關
  function cast(P) { return P.people.map(function (x) { return x.id; }); }
  function preload(P) { // 這個場景的圖一次全部先載好，出現時不會閃；只載得到列表裡有的
    if (loaded === P.theme) return; loaded = P.theme;
    var ids = cast(P);
    ["bg-" + P.theme].concat(ids.map(function (x) { return "who-" + x + "-s"; }), ids.map(function (x) { return "who-" + x; }), P.rooms.map(function (x) { return "room-" + x.id; }), P.weapons.map(function (x) { return "obj-" + x.id; })).forEach(function (n) { if (have(n)) new Image().src = A(n); });
  }
  var IC = {
    close: "M6 6l12 12M18 6L6 18", gear: "M10.1 5.0L10.4 2.4L13.6 2.4L13.9 5.0L15.6 5.6L17.6 4.1L19.9 6.4L18.4 8.4L19.0 10.1L21.6 10.4L21.6 13.6L19.0 13.9L18.4 15.6L19.9 17.6L17.6 19.9L15.6 18.4L13.9 19.0L13.6 21.6L10.4 21.6L10.1 19.0L8.4 18.4L6.4 19.9L4.1 17.6L5.6 15.6L5.0 13.9L2.4 13.6L2.4 10.4L5.0 10.1L5.6 8.4L4.1 6.4L6.4 4.1L8.4 5.6ZM12 8.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2z",
    ok: "M4.5 12.5l5 5L19.5 7", to: "M4 12h15M13 6l6 6-6 6", lock: "M6.5 11h11v8.5h-11zM8.8 11V8a3.2 3.2 0 0 1 6.4 0v3", warn: "M12 4 21.5 20h-19zM12 10v4.5M12 17.2v.3",
  };
  function icon(n) { return '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  // 筆記的記號：✗ 排除、○ 確定、？ 考慮（用向量畫，任何字體都一樣清楚）
  var MARK = { q: '<svg class="mk q" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 9.2a3.5 3.5 0 1 1 5.1 3.1c-1.1.6-1.7 1.3-1.7 2.6v.6"/><circle cx="12" cy="18.6" r=".4"/></svg>', x: '<svg class="mk x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>', o: '<svg class="mk o" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.2"/></svg>' };
  // 裝飾藝術的扇形花飾（放在面板標題上方）
  var FAN = '<svg class="fan" viewBox="0 0 64 30" aria-hidden="true"><path d="M5 29a27 27 0 0 1 54 0M14 29a18 18 0 0 1 36 0M32 29 9.5 11.5M32 29 19.5 5M32 29V2.5M32 29 44.5 5M32 29 54.5 11.5M2 29h60"/></svg>';
  function title(t, cls, sub) { return '<h2 class="pt ' + (cls || "") + '">' + FAN + "<i></i><span>" + t + "</span><i></i>" + (sub ? "<small>" + sub + "</small>" : "") + "</h2>"; }
  function phone() { return !(innerWidth >= 1000 && innerHeight >= 560); } // 和 mystery.css 的 @media 一致
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || {}; }
  // 玩家頭像：這款還沒有玩家頭像的插圖，先留同樣大小的框，放名字的第一個字（不用其他遊戲的頭像，也不畫替代品）
  function face(id, nm) { var u = MK_AV.src(id); return u ? '<span class="mav" aria-hidden="true"><img src="' + u + '" alt="" draggable="false"></span>' : '<span class="mav" aria-hidden="true">' + esc(Array.from(String(nm || ply(id).name || "？"))[0]) + "</span>"; }
  function clock(end) { var s = Math.max(0, Math.ceil((end - U().now()) / 1000)); return ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }
  setInterval(function () {
    if (!window.MK_UI) return;
    document.querySelectorAll(".myx [data-my-clock]").forEach(function (el) {
      var end = +el.getAttribute("data-my-clock"), t = clock(end); if (el.textContent !== t) el.textContent = t;
      el.parentNode.classList.toggle("low", end - U().now() <= 60000);
    });
  }, 400);

  // ── 筆記：空白 → ✗ → ○ → 空白 ──
  function load(P) {
    var k = "mk_my_" + S().code + "_" + P.caseId;
    if (k === noteKey) return;
    reading = ""; relatedKeys.clear(); noteKey = k; notes = {}; tab = "clue"; pick = ""; sel = {}; ask = ""; look = ""; picks = []; pay = {}; stepKey = ""; redo = false; freshNoted = ""; sheet = ""; wipe = false; seen0 = null; fresh = [];
    tour = (P.kind === "mytrade" ? P.inGame : P.mine) && P.step !== "over" && !seenTour(P.kind) ? 1 : 0;
    if (tour) reveal(P);
    try { notes = JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) {}
  }
  function save() { try { localStorage.setItem(noteKey, JSON.stringify(notes)); } catch (e) {} }
  var MW = { "": "空白", x: "排除", o: "確定", q: "考慮" }, NEXT = { "": "x", x: "o", o: "q", q: "" }; // 點一下換下一個記號
  // 只用自己已看過的線索定位，不更改 notes，也不判斷證詞真假。
  var reading = "", relatedKeys = new Set(), jumpFrame = 0;
  function readingList(P) {
    var list = known(P);
    if (P.kind === "mytrade") list = list.slice().reverse();
    return list;
  }
  function locateKeys(P, c) {
    var keys = new Set(), subjects = c.subjects || [];
    function named(kind, x) { return subjects.indexOf(kind + ":" + x.id) !== -1; }
    function match(kind) { return function (x) { return named(kind, x); }; }
    var people = P.people.filter(match("person")), objects = P.weapons.filter(match("object")), rooms = P.rooms.filter(match("room"));
    function positions(prefix, rows) {
      (rows.length ? rows : P.people).forEach(function (p) {
        (rooms.length ? rooms : P.rooms).forEach(function (r) { keys.add(prefix + p.id + r.id); });
      });
    }
    if (c.topic === "accomplice" && P.helper) {
      (people.length ? people : helpers(P)).forEach(function (p) { keys.add("h:" + p.id); });
    } else if (c.topic === "scene" || (P.spare && !people.length && !objects.length && rooms.length && c.topic === "whereabouts")) {
      (rooms.length ? rooms : P.rooms).forEach(function (r) { keys.add((c.topic === "scene" ? "r:" : "e:") + r.id); });
    } else if (c.topic === "motive" || c.topic === "suspect") {
      var ms = P.motives.filter(function (m) { return c.text.indexOf(m.n) !== -1; });
      (people.length ? people : P.people).forEach(function (p) {
        p.m.forEach(function (id) { if (!ms.length || ms.some(function (m) { return m.id === id; })) keys.add("m:" + p.id + id); });
      });
    } else if (c.topic === "object" && (!P.placed || /本案使用的物件/.test(c.text) || (!rooms.length && !people.length && !/調查時點/.test(c.text)))) {
      (objects.length ? objects : P.weapons).forEach(function (w) { keys.add("w:" + w.id); });
    } else {
      if (objects.length && P.placed) positions("o:", objects);
      if (people.length || !keys.size) positions("p:", people);
    }
    return keys;
  }
  function syncReading(P) {
    var list = readingList(P), c = list.find(function (x) { return x.id === reading; });
    if (!c && list.length) {
      var ids = P.kind === "mytrade" ? P.fresh : fresh;
      c = list.find(function (x) { return (ids || []).indexOf(x.id) >= 0; }) || list[0];
    }
    reading = c ? c.id : "";
    relatedKeys = c ? locateKeys(P,c) : new Set();
  }
  function reader(P) {
    var list = readingList(P), i = list.findIndex(function (x) { return x.id === reading; });
    if (i < 0) return "";
    var c = list[i], dis = list.length < 2 ? " disabled" : "";
    return '<div class="my-reader" aria-label="我的線索"><button type="button" data-a="x.cycle" data-v="-1" aria-label="上一張線索"' + dis + '>‹</button>' +
      '<button type="button" data-a="x.locate" data-v="' + esc(c.id) + '" aria-live="polite"><small>' + TOPIC[c.topic][0] + " · " + (i+1) + " / " + list.length + (c.open ? " · 已公開" : c.held === false ? " · 已換出" : "") + '</small>' + esc(c.text) +
      '</button><button type="button" data-a="x.cycle" data-v="1" aria-label="下一張線索"' + dis + '>›</button></div>';
  }
  function jumpNote() {
    cancelAnimationFrame(jumpFrame);
    jumpFrame = requestAnimationFrame(function () {
      var bar = document.querySelector(".my-reader"), cell = document.querySelector(".my-linked");
      if (!bar || !cell) return;
      var panel = cell.closest("#my-main, #my-nt"), area = panel || window;
      var top = panel ? panel.getBoundingClientRect().top : bar.offsetHeight + 10;
      var height = panel ? panel.clientHeight : innerHeight - top - 100;
      var rect = cell.getBoundingClientRect(), title = cell.closest("table,.my-tbl,.my-objs,.my-pairs");
      var dy = rect.top - top - 54;
      if (title) {
        var row = cell.closest("tr"), section = title;
        while (row && row.previousElementSibling && !row.classList.contains("sh")) row = row.previousElementSibling;
        if (row && row.classList.contains("sh")) section = row;
        if (title.classList.contains("my-tbl") && cell.dataset.v.startsWith("o:")) section = title.querySelector(".obj") || title;
        dy = Math.max(section.getBoundingClientRect().top - top - 28, rect.bottom - top - height + 14);
      }
      area.scrollBy({top: dy, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
    });
  }
  var swipeStart;
  document.addEventListener("touchstart", function (e) {
    swipeStart = e.touches.length === 1 && e.target.closest(".my-reader") ? e.touches[0] : null;
  }, {passive:true});
  document.addEventListener("touchend", function (e) {
    var start = swipeStart; swipeStart = null;
    if (!start || !e.target.closest(".my-reader")) return;
    var dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)*1.4) {
      if (e.cancelable) e.preventDefault();
      V.mystery.click("cycle", dx < 0 ? "1" : "-1");
    }
  }, {passive:false});
  function cell(k, label) {
    var m = notes[k] || "";
    return '<td><button class="nc' + (relatedKeys.has(k) ? " my-linked" : "") + (m ? " m-" + m : "") + '" data-a="x.note" data-v="' + esc(k) + '" aria-label="' + esc(label) + "，" + MW[m] + '">' + (MARK[m] || "") + "</button></td>";
  }
  function noteTables(P) {
    var R = P.rooms, n = R.length, h = '<table class="tb tb-r" style="--n:' + n + '"><caption>調查時點的位置</caption><thead><tr><th scope="col">人物</th>' + R.map(function (r) { return '<th scope="col">' + nb(r.n) + "</th>"; }).join("") + "</tr></thead><tbody>";
    P.people.forEach(function (p) { h += '<tr><th scope="row">' + nb(p.n) + "</th>" + R.map(function (r) { return cell("p:" + p.id + r.id, p.n + "在" + r.n); }).join("") + "</tr>"; });
    if (P.spare) h += '<tr class="emr"><th scope="row">空的<wbr>' + esc(P.place.n) + "</th>" + R.map(function (r) { return cell("e:" + r.id, r.n + "是空的"); }).join("") + "</tr>";
    h += '<tr class="hot"><th scope="row">案發<wbr>地點</th>' + R.map(function (r) { return cell("r:" + r.id, "案發地點是" + r.n); }).join("") + "</tr>";
    if (P.placed) h += '<tr class="sh"><th scope="col">物件</th>' + R.map(function (r) { return '<th scope="col">' + nb(r.n) + "</th>"; }).join("") + "</tr>" + P.weapons.map(function (w) { return '<tr><th scope="row">' + nb(w.n) + "</th>" + R.map(function (r) { return cell("o:" + w.id + r.id, w.n + "在" + r.n); }).join("") + "</tr>"; }).join("");
    h += "</tbody></table>";
    // 動機：每個人只有兩種可能（公開規則），其他格子是斜線，不能點
    h += '<table class="tb tb-m" style="--n:' + P.motives.length + '"><caption>動機與兇器</caption><thead><tr><th scope="col">人物</th>' + P.motives.map(function (m) { return '<th scope="col">' + nb(m.n) + "</th>"; }).join("") + "</tr></thead><tbody>";
    P.people.forEach(function (p) { h += '<tr><th scope="row">' + nb(p.n) + "</th>" + P.motives.map(function (m) { return p.m.indexOf(m.id) >= 0 ? cell("m:" + p.id + m.id, p.n + "因" + m.n) : '<td class="na"><span aria-label="' + esc(p.n) + "不可能因" + esc(m.n) + '"></span></td>'; }).join("") + "</tr>"; });
    h += '<tr class="sh"><th scope="col">兇器</th>' + P.weapons.map(function (w) { return '<th scope="col">' + nb(w.n) + "</th>"; }).join("") + "</tr><tr class=\"hot\"><th scope=\"row\">用來<wbr>犯案</th>" + P.weapons.map(function (w) { return cell("w:" + w.id, "兇器是" + w.n); }).join("") + "</tr></tbody></table>";
    if (P.helper) h += '<table class="tb tb-h' + (P.people.length > 4 ? " wide" : "") + '" style="--n:' + (P.people.length + 1) + '"><caption>共犯</caption><thead><tr><th scope="col">共犯</th>' + helpers(P).map(function (p) { return '<th scope="col">' + nb(p.n) + "</th>"; }).join("") + '</tr></thead><tbody><tr class="hot"><th scope="row">是誰</th>' + helpers(P).map(function (p) { return cell("h:" + p.id, p.id === NONE ? "沒有共犯" : "共犯是" + p.n); }).join("") + "</tr></tbody></table>";
    return h;
  }
  function legend() { return '<p class="lg"><span>' + MARK.x + "排除</span><span>" + MARK.o + "確定</span><span>" + MARK.q + "考慮</span><span>再點一下清除</span></p>"; }
  function notesBody(P) {
    return legend() + '<div class="tbs">' + noteTables(P) + "</div>" + '<p class="nb">相鄰的' + esc(P.place.n) + "：" + P.edges.map(function (e) { return esc(by(P.rooms, e[0])) + "—" + esc(by(P.rooms, e[1])); }).join("、") + "。系統不會自動排除，筆記只儲存在這台裝置。</p>" +
      '<p class="wp"><button type="button" class="ln' + (wipe ? " on" : "") + '" data-a="x.clear">' + (wipe ? "再按一次以清除全部筆記" : "清除全部筆記") + "</button></p>";
  }

  // ── 線索：已取得的線索卡，加上還沒取得的（只看得到種類和花費）──
  function clueCard(P, c) {
    var nw = fresh.indexOf(c.offerId) >= 0;
    return '<li><button type="button" data-a="x.locate" data-v="' + esc(c.offerId) + '" class="cc' + (nw ? " fr" : "") + '" id="myc-' + esc(c.offerId) + '"><span class="ci">' + ic(c.topic) + "</span><div><small>線索 " + num(c.offerId) + "・" + TOPIC[c.topic][0] + "・" + c.cost + " 點" + (nw ? '<b class="nwt">新・記到筆記</b>' : "") + "</small><p>" + esc(c.text) + "</p></div></button></li>";
  }
  function spentOf(P) { return P.budget - P.mine.left; }
  function leftOf(P) { return Math.max(0, (P.chances || 3) - P.mine.wrong); } // 還有幾次指控機會（依難度：簡單 3、普通 2、困難 1）
  function offerGrid(P) {
    var m = P.mine, left = P.offers.filter(function (o) { return m.got.indexOf(o.offerId) < 0; }), poor = left.some(function (o) { return o.cost > m.left; }), o = left.filter(function (x) { return x.offerId === pick; })[0];
    if (!left.length) return '<div class="ofs"><h3 class="st">取得線索</h3><p class="em">已取得全部線索。綜合所有線索，必定能推理出答案。</p></div>';
    var h = '<div class="ofs"><h3 class="st">取得線索<small>預算剩餘 <b>' + m.left + "</b> 點</small></h3>", g = '<div class="of-g">' + left.map(function (x) {
      var on = pick === x.offerId, no = x.cost > m.left;
      return '<button class="of' + (on ? " on" : "") + '" data-a="x.offer" data-v="' + x.offerId + '" aria-pressed="' + on + '"' + (no ? ' disabled aria-label="線索 ' + num(x.offerId) + "，" + TOPIC[x.topic][0] + "，需要 " + x.cost + " 點，預算只剩 " + m.left + ' 點，無法取得"' : "") + ">" + ic(x.topic) + "<b>" + TOPIC[x.topic][0] + "</b><em>" + x.cost + "<small> 點</small>" + (no ? '<small class="why">・預算不足</small>' : on ? '<small class="why">・再點一次</small>' : "") + "</em></button>";
    }).join("") + "</div>";
    if (o) { // 選了一張：先寫清楚種類、花費和評級的影響，再點一次才取得
      var after = spentOf(P) + o.cost, over = after > P.target;
      h += '<div class="cf' + (over ? " ov" : "") + '" role="status"><p><b>線索 ' + num(o.offerId) + "・" + TOPIC[o.topic][0] + "</b>，花費 " + o.cost + " 點。取得後已花費 " + after + "，目標 " + P.target + " 以內。</p>" + (over ? '<p class="wn">' + icon("warn") + "超過目標花費，評級會降低，但仍可繼續調查。</p>" : "") + "<p>再點選一次即可取得；若不需要，請點選其他線索。</p></div>";
    } else if (poor) h += '<p class="nb">灰色線索所需點數超過剩餘預算，無法取得。</p>';
    return h + g + "</div>";
  }
  function clueList(P, ph) {
    var m = P.mine, list = m.clues.slice().reverse(), lk = look && !ph;
    list.sort(function (a, b) { return (fresh.indexOf(b.offerId) >= 0) - (fresh.indexOf(a.offerId) >= 0); });
    if (lk) list = list.filter(function (c) { return c.subjects.indexOf(look) >= 0; });
    var h = lk ? lookHead(P) : '<h3 class="st">已取得<small>' + m.clues.length + " 張</small></h3>";
    if (!list.length) return h + '<p class="em">' + (lk ? "你手上尚無提到它的線索。" : "尚無線索。請先從下方選擇 1 張，取得前只看得到種類和花費。") + "</p>";
    return h + '<ul class="cg">' + list.map(function (c) { return clueCard(P, c); }).join("") + "</ul>";
  }

  // ── 地圖：房間、人物、物件；點一下列出手上提到它的線索。圖上只有自己在筆記裡標 ○ 的內容 ──
  var NONE = "none", ANY = "accomplice:any";
  function helpers(P) { return [{ id: NONE, n: "沒有" }].concat(P.people); }
  function known(P) { return P.kind === "mytrade" ? P.ex.clues : P.mine ? P.mine.clues.map(function (c) { return { id: c.offerId, topic: c.topic, text: c.text, cost: c.cost, subjects: c.subjects, held: true }; }) : []; }
  function hits(P, k) { return known(P).filter(function (c) { return c.subjects.indexOf(k) >= 0; }).length; }
  function sure(k) { return notes[k] === "o"; }
  function lookInfo(P) { // 選到的對象的公開資料
    var i = look.split(":");
    if (i[0] === "room") return "隔壁是" + P.edges.filter(function (e) { return e.indexOf(i[1]) >= 0; }).map(function (e) { return esc(by(P.rooms, e[0] === i[1] ? e[1] : e[0])); }).join("、") + "。";
    if (i[0] === "person") {
      var me = P.people.filter(function (p) { return p.id === i[1]; })[0], same = P.helper ? me.m.map(function (m) { return P.people.filter(function (p) { return p !== me && p.m.indexOf(m) >= 0; }).map(function (p) { return esc(p.n) + "（" + esc(by(P.motives, m)) + "）"; }).join("、"); }).filter(Boolean).join("、") : "";
      return "如果是兇手，動機只可能是" + me.m.map(function (m) { return esc(by(P.motives, m)); }).join("或") + "。" + (same ? "有相同動機的人：" + same + "。" : "");
    }
    if (i[0] === "accomplice") return "可能有一名，也可能沒有。若有，他與兇手動機相同，而且位於案發地點隔壁的" + esc(P.place.n) + "。";
    return "";
  }
  function lookHead(P) { return '<div class="lh"><h3 class="st">提到「' + esc(subj(P, look)) + '」的線索</h3><p>' + lookInfo(P) + '</p><button type="button" class="ln" data-a="x.look" data-v="' + esc(look) + '">顯示全部線索</button></div>'; }
  function pickBtn(P, k, inner, cls) { var on = look === k; return '<button type="button" class="' + cls + (on ? " on" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + on + '">' + inner + "</button>"; }
  // 房間的排法：一列（宅邸、列車），圍成一圈（郵輪：上排三處、下排兩處接成環），山莊在中間（孤島：其他四處從左上角順時針排，和交換線索的地圖同一個順序）
  function mapRms(P, tile) {
    var R = P.rooms, sh = shapeOf(P), at = function (r, c, cls) { return '<div class="' + (cls || "rmc") + '" style="grid-row:' + r + ";grid-column:" + c + '">'; };
    var ring = sh.k === "ring" && R.length === 5, hub = sh.k === "hub";
    if (ring) {
      var dr = function (r, c, k) { return at(r, c, k) + "</div>"; };
      return '<div class="rms ring" role="group" aria-label="' + esc(R.map(function (r) { return r.n; }).join("、") + "依序相連，" + R[4].n + "和" + R[0].n + "也相連，五處圍成一圈") + '">' +
        at(1, 1) + tile(R[0]) + "</div>" + dr(1, 2, "dr") + at(1, 3) + tile(R[1]) + "</div>" + dr(1, 4, "dr") + at(1, 5) + tile(R[2]) + "</div>" +
        dr(2, 1, "vd") + dr(2, 5, "vd") + at(3, 5) + tile(R[3]) + "</div>" + dr(3, "2/5", "dr dl") + at(3, 1) + tile(R[4]) + "</div></div>";
    }
    if (hub) {
      var c = R.filter(function (r) { return r.id === sh.c; })[0], o = R.filter(function (r) { return r.id !== sh.c; });
      return '<div class="rms hub" role="group" aria-label="' + esc(c.n + "在中間，" + o.map(function (r) { return r.n; }).join("、") + "各自只和" + c.n + "相連") + '">' +
        at(1, 1) + tile(o[0]) + "</div>" + at(1, 5) + tile(o[1]) + "</div>" + at("1/3", 3, "rmc rmh") + tile(c) + "</div>" + at(2, 5) + tile(o[2]) + "</div>" + at(2, 1) + tile(o[3]) + "</div>" +
        at("1/3", 2, "hd2") + "</div>" + at("1/3", 4, "hd2") + "</div></div>";
    }
    return '<div class="rms">' + R.map(function (r, i) {
      var link = i && P.edges.some(function (e) { return e.indexOf(r.id) >= 0 && e.indexOf(R[i - 1].id) >= 0; });
      return (i ? '<i class="' + (link ? "dr" : "wl") + '" aria-hidden="true"></i>' : "") + tile(r);
    }).join("") + "</div>";
  }
  function mapBody(P) {
    var R = P.rooms, h = '<div class="mp" style="--n:' + R.length + '">' + mapRms(P, function (r) {
      var k = "room:" + r.id, who = P.people.filter(function (p) { return sure("p:" + p.id + r.id); }), what = P.weapons.filter(function (w) { return sure("o:" + w.id + r.id); }), hot = sure("r:" + r.id), em = P.spare && sure("e:" + r.id), n = hits(P, k);
      var tag = who.map(function (p) { return p.n; }).concat(what.map(function (w) { return w.n; })), lab = r.n + (hot ? "，你標記為案發地點" : "") + (tag.length ? "，你標記為" + tag.join("、") : "") + (em ? "，你標記為空的" : "") + "，手上有 " + n + " 張線索提到它";
      return '<button type="button" class="rmt' + (look === k ? " on" : "") + (hot ? " hot" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + (look === k) + '" aria-label="' + esc(lab) + '"><span class="ri">' + img("room-" + r.id) + (hot ? "<em>案發</em>" : "") + '<span class="mks">' + who.map(function (p) { return thumb("who-" + p.id + "-s", p.n, "mw"); }).join("") + what.map(function (w) { return thumb("obj-" + w.id, w.n, "mo"); }).join("") + (em ? '<span class="ep">空</span>' : "") + "</span></span><b>" + esc(r.n) + "</b><small>" + n + "</small></button>";
    });
    h += '<div class="pps" style="--n:' + P.people.length + '">' + P.people.map(function (p) { return pickBtn(P, "person:" + p.id, '<span class="pi">' + thumb("who-" + p.id + "-s", p.n) + "</span><b>" + nb(p.n) + "</b>", "pp"); }).join("") + "</div>";
    h += '<div class="pps ob" style="--n:' + (P.weapons.length + (P.helper ? 1 : 0)) + '">' + P.weapons.map(function (w) { return pickBtn(P, "object:" + w.id, '<span class="pi">' + thumb("obj-" + w.id, w.n) + "</span><b>" + nb(w.n) + "</b>", "pp"); }).join("") + (P.helper ? pickBtn(P, ANY, '<span class="pi tx">' + ic("accomplice") + "</span><b>共犯</b>", "pp") : "") + "</div>";
    return h + "</div>";
  }

  // ── 其他玩家的進度 ──
  function progress(P) {
    var me = S().me, ids = [me].filter(function (id) { return P.order.indexOf(id) >= 0; }).concat(P.order.filter(function (id) { return id !== me; }));
    return '<table class="pg"><thead><tr><th scope="col">玩家</th><th scope="col">線索</th><th scope="col">失敗</th><th scope="col">狀態</th></tr></thead><tbody>' + ids.map(function (id) {
      var x = P.prog[id], p = ply(id), st = x.out ? ["機會用完", "dn"] : x.done === "-" ? ["已看解答", "dn"] : x.done ? ["已破案・" + x.done, "ok"] : p.left ? ["已離開", "dn"] : p.connected === false ? ["離線", "dn"] : ["調查中", ""];
      return '<tr class="' + (id === me ? "me" : "") + '"><th scope="row"><span class="pnm">' + face(id) + "<b>" + (id === me ? "我" : U().N(id)) + "</b></span></th><td>" + x.n + " 張</td><td>" + x.wrong + ' 次</td><td><span class="sg ' + st[1] + '">' + st[0] + "</span></td></tr>";
    }).join("") + "</tbody></table>";
  }

  // ── 上方：標題列、現在要做什麼 ──
  function sceneName(P) { return String(P.scene || "").split("・")[0]; }
  function mapName(P) { return { train: "車廂圖", manor: "宅邸地圖", cruise: "郵輪平面圖", island: "島上地圖" }[P.theme] || "地圖"; }
  function head(P, mode) {
    var s = S(), m = P.mine, ph = phone(), lim = P.limit && s.timerEndsAt, sp = spentOf(P), over = sp > P.target;
    var stats = ph ? '<span class="sv' + (over ? " ov" : "") + '"><small>花費</small><b>' + sp + "／" + P.target + '</b></span><span class="sv' + (leftOf(P) === 1 ? " ov" : "") + '"><small>機會</small><b>' + leftOf(P) + "</b></span>" + (lim ? '<span class="sv tm"><b data-my-clock="' + s.timerEndsAt + '">' + clock(s.timerEndsAt) + "</b></span>" : "")
      : '<span class="sv' + (over ? " ov" : "") + '"><small>已花費</small><b>' + sp + '</b></span><span class="sv"><small>目標花費</small><b>' + P.target + '</b></span><span class="sv"><small>指控失敗</small><b>' + m.wrong + ' 次</b></span><span class="sv' + (leftOf(P) === 1 ? " ov" : "") + '"><small>剩餘機會</small><b>' + leftOf(P) + "／" + (P.chances || 3) + "</b></span>" + (lim ? '<span class="sv tm"><small>倒數</small><b data-my-clock="' + s.timerEndsAt + '">' + clock(s.timerEndsAt) + "</b></span>" : "");
    var tags = ph ? "" : (P.rules.join("").indexOf("兇手說的一定是假話") >= 0 ? '<span class="tg">證詞</span>' : "") + (P.helper ? '<span class="tg">共犯</span>' : "");
    return '<header class="hd"><h1><span>' + sceneName(P) + "</span>" + (ph ? "" : '<i aria-hidden="true"></i><span class="md">' + mode + "</span>" + tags) + '</h1><span class="hl" aria-hidden="true"></span><div class="sts">' + stats + '</div><button type="button" class="gr" id="myb-menu" data-a="x.sheet" data-v="menu" aria-label="選單：規則、音量、房號、對局紀錄、離開">' + icon("gear") + "</button></header>";
  }
  function nowBar(g) { // g：st 狀態、tag、title、sub、i 第幾步、go 捷徑按鈕（手機才有）
    var ph = phone();
    return '<section class="nw st-' + g.st + '" role="status" aria-live="polite">' + (ph ? "" : '<ol class="rl">' + g.rail.map(function (r, i) { return '<li class="' + (i === g.i ? "on" : i < g.i ? "ok" : "") + '">' + r + "</li>"; }).join("") + "</ol>") +
      '<div class="sy">' + (ph && g.go ? '<button type="button" class="jp" data-a="x.' + g.go[0] + '" data-v="' + g.go[2] + '">' + g.go[1] + "</button>" : "") + '<b class="tg">' + g.tag + "</b><h2>" + g.title + "</h2>" + (g.sub ? "<p>" + g.sub + "</p>" : "") + "</div></section>";
  }
  function tourBox(P) {
    var all = tourSteps(P), t = all[tour - 1], last = tour === all.length;
    return '<section class="tr" aria-label="操作教學"><div class="sy"><b class="tg">教學 ' + tour + "／" + all.length + "</b><h2>" + t[0] + "</h2><p>" + t[1] + '</p></div><div class="bs">' + (last ? "" : '<button type="button" class="b2" data-a="x.tour" data-v="end">跳過教學</button>') + '<button type="button" class="b1" data-a="x.tour" data-v="' + (last ? "end" : tour + 1) + '">' + (last ? "開始遊戲" : "下一步") + "</button></div></section>";
  }

  // ── 提出指控：一個視窗裡選完，送出前寫出完整的一句話 ──
  function claim(P, who, why, where, what, helper) { return esc(by(P.people, who)) + "因" + esc(by(P.motives, why)) + "，在" + esc(by(P.rooms, where)) + "用" + keep(by(P.weapons, what)) + "犯案" + (P.helper ? (helper === NONE ? "，沒有共犯" : "，共犯是" + esc(by(P.people, helper))) : "") + "。"; }
  function partners(P) { return [{ id: NONE, n: "沒有共犯" }].concat(P.people.filter(function (p) { return p.id !== sel.who && p.m.indexOf(sel.why) >= 0; })); } // 公開規則：共犯和兇手有同一個動機
  var NEED = [["who", "兇手"], ["why", "動機"], ["what", "物件"], ["where", "案發地點"], ["helper", "共犯"]];
  function need(P) { return NEED.filter(function (x) { return x[0] !== "helper" || P.helper; }); }
  function chip(k, id, inner, cls) { var on = sel[k] === id; return '<button type="button" class="ch ' + (cls || "") + (on ? " on" : "") + '" data-a="x.sel" data-v="' + k + ":" + esc(id) + '" aria-pressed="' + on + '">' + inner + (on ? '<i class="ck">' + icon("ok") + "</i>" : "") + "</button>"; }
  function accuseHtml(P) {
    if (ask !== "accuse") return "";
    var p = P.people.filter(function (x) { return x.id === sel.who; })[0], nd = need(P), next = nd.filter(function (x) { return !sel[x[0]]; }), full = !next.length;
    var sec = function (k, t, body) { var nx = next.length && next[0][0] === k; return '<section class="ag' + (nx ? " nx" : "") + '"><h4>' + t + (nx ? "<small>請選擇</small>" : sel[k] ? '<small class="ok">' + icon("ok") + "已選</small>" : "") + "</h4>" + body + "</section>"; };
    var who = sec("who", "兇手", '<div class="cs cwho" style="--n:' + P.people.length + '">' + P.people.map(function (x) { return chip("who", x.id, '<span class="pi">' + thumb("who-" + x.id + "-s", x.n) + "</span><b>" + nb(x.n) + "</b>", "chp"); }).join("") + "</div>");
    var why = sec("why", "動機", p ? '<div class="cs tx">' + p.m.map(function (m) { return chip("why", m, "<b>" + esc(by(P.motives, m)) + "</b>"); }).join("") + "</div>" : '<p class="nb">請先選擇兇手，此處會列出他可能的兩種動機。</p>');
    var what = sec("what", "物件", '<div class="cs ob" style="--n:' + P.weapons.length + '">' + P.weapons.map(function (w) { return chip("what", w.id, '<span class="pi">' + thumb("obj-" + w.id, w.n) + "</span><b>" + nb(w.n) + "</b>", "chp"); }).join("") + "</div>");
    var where = sec("where", "案發地點", '<div class="cs crs" style="--n:' + P.rooms.length + '">' + P.rooms.map(function (r) { return chip("where", r.id, '<span class="pi">' + img("room-" + r.id) + "</span><b>" + nb(r.n) + "</b>", "chp"); }).join("") + "</div>");
    var hlp = P.helper ? sec("helper", "共犯", sel.who && sel.why ? '<div class="cs tx">' + partners(P).map(function (x) { return chip("helper", x.id, "<b>" + esc(x.n) + "</b>"); }).join("") + "</div>" : '<p class="nb">請先選擇兇手和動機。共犯與兇手的動機相同。</p>') : "";
    var say = full ? '<p class="sy" aria-live="polite">' + claim(P, sel.who, sel.why, sel.where, sel.what, sel.helper) + "</p>" : '<p class="sy pd" aria-live="polite">尚需選擇：' + next.map(function (x) { return x[1]; }).join("、") + "</p>";
    return '<div class="myx my-ly"><button type="button" class="ve" tabindex="-1" data-a="x.ask" data-v="" aria-label="關閉"></button><div class="dg acd" role="dialog" aria-modal="true" aria-labelledby="myat"><div class="dh"><h3 id="myat" tabindex="-1">提出指控</h3><button type="button" class="x" data-a="x.ask" data-v="" aria-label="關閉">' + icon("close") + "</button></div>" +
      '<p class="dn' + (leftOf(P) === 1 ? " last" : "") + '">' + items(P) + "項全部正確才算破案，錯誤時不會告知是哪一項。" + (leftOf(P) === 1 ? "這是最後一次機會，指控錯誤即未能破案。" : "剩餘 " + leftOf(P) + " 次機會，每次指控錯誤降一級評級，用完即未能破案。") + "</p>" + '<div class="db"><div class="c1">' + who + why + hlp + '</div><div class="c2">' + what + where + "</div></div>" +
      '<div class="df">' + say + '<div class="bs"><button type="button" class="b2" data-a="x.ask" data-v="">取消</button><button type="button" class="b1" data-a="x.accuse"' + (full ? "" : " disabled") + ">確認指控</button></div></div></div></div>";
  }

  // ── 浮層：選單、規則、音量、對局紀錄、看解答、結束、離開 ──
  function rulesBody(P) {
    var R = (window.MK_RULES || {})[P.kind] || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return '<div class="ru"><h4>本案規則</h4><ol>' + P.rules.map(li).join("") + "</ol><h4>遊戲流程</h4><ol>" + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + '</ul><p><button type="button" class="b2" data-a="x.tour" data-v="1">重新查看操作教學</button></p></div>';
  }
  function sheetHtml(P) {
    if (!sheet) return "";
    var s = S(), host = s.hostId === s.me, b = "", t = { menu: "選單", rules: "遊戲規則", vol: "音量", log: "對局紀錄", giveup: "直接查看解答？", abort: "結束本局？", leave: "離開房間？" }[sheet];
    var go = function (v, x) { return '<button type="button" class="b2" data-a="x.sheet" data-v="' + v + '">' + x + "</button>"; };
    if (sheet === "menu") b = '<p class="rno">房號 <b>' + esc(s.code) + '</b></p><div class="mu">' + go("rules", "遊戲規則") + go("vol", "音量 " + U().volPct() + "%") + go("log", "對局紀錄") + (P.mine && !P.mine.done ? go("giveup", "放棄並查看解答") : "") + (host && s.status === "playing" ? go("abort", "結束本局") : "") + go("leave", "離開房間") + "</div>";
    else if (sheet === "rules") b = rulesBody(P);
    else if (sheet === "vol") b = '<div class="vl">' + U().vol() + "</div>";
    else if (sheet === "log") b = '<ol class="lo">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(l.text) + "</li>"; }).join("") + "</ol>";
    else if (sheet === "giveup") b = '<p>查看解答後，本案即視為未破案。其他玩家仍在調查時，請勿透露答案。</p><div class="mu">' + go("", "繼續調查") + '<button type="button" class="b1" data-a="x.giveup">查看解答</button></div>';
    else if (sheet === "abort") b = '<p>所有玩家將返回房間，本局不計分。</p><div class="mu">' + go("", "取消") + '<button type="button" class="b1" data-a="abortYes">結束</button></div>';
    else if (sheet === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="mu">' + go("", "取消") + '<button type="button" class="b1" data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '">離開房間</button></div>';
    return '<div class="myx my-ly"><button type="button" class="ve" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="dg" role="dialog" aria-modal="true" aria-labelledby="mydt"><div class="dh"><h3 id="mydt" tabindex="-1">' + t + '</h3><button type="button" class="x" id="mydx" data-a="x.sheet" data-v="" aria-label="關閉">' + icon("close") + '</button></div><div class="db">' + b + "</div></div></div>";
  }

  // ── 各自調查：整頁 ──
  function heroArt(P) { return '<span class="hr" aria-hidden="true">' + img("bg-" + P.theme, "hb") + '<span class="grp n' + cast(P).length + '">' + cast(P).map(function (x, i) { return img("who-" + x, "sil s" + i); }).join("") + "</span></span>"; }
  function soloPage(P) {
    syncReading(P);
    var ph = phone(), m = P.mine, top = tour ? tourBox(P) : soloGuide(P), cls = "myx my-app sc-" + P.theme + (ph ? " ph" : " dk") + (tour ? " tour-s" + tour : "") + (P.rooms.length > 4 ? " five" : "");
    var ch = leftOf(P), acc = '<button type="button" class="ac-go' + (ch === 1 ? " last" : "") + '" id="myb-acc" data-a="x.ask" data-v="accuse"><span>提出指控</span><small>' + (ch === 1 ? "最後一次機會" : "剩餘 " + ch + " 次機會") + "</small></button>";
    if (ph) {
      var tabs = '<div class="tbr" role="tablist">' + [["clue", "線索"], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]].map(function (t) { return '<button type="button" role="tab" id="myt-' + t[0] + '" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? "on" : "") + '" data-a="x.tab" data-v="' + t[0] + '">' + t[1] + (t[0] === "clue" && fresh.length ? '<i class="dt" aria-label="有新線索"></i>' : "") + "</button>"; }).join("") + "</div>";
      var body = tab === "note" ? '<section class="pn nt">' + notesBody(P) + "</section>" : tab === "file" ? '<section class="pn fl"><h3 class="st">玩家進度</h3>' + progress(P) + '<h3 class="st">' + mapName(P) + "</h3>" + mapBody(P) + (look ? lookHead(P) + fileList(P) : '<p class="nb">點選房間、人物或物件，即可列出手上提到它的線索。在筆記標記 ○ 的人物和物件會顯示在圖上。</p>') + "</section>" : tab === "rule" ? '<section class="pn rl2">' + rulesBody(P) + "</section>" : '<section class="pn cl">' + clueList(P, true) + offerGrid(P) + "</section>";
      return '<div class="' + cls + '">' + head(P, "各自調查") + '<div class="tp' + (tour ? " t" : "") + '">' + (tour ? "" : heroArt(P)) + '<div class="tw">' + top + tabs + '</div></div>' + (tab === "note" ? reader(P) : "") + '<main class="mn" id="my-main" data-tab="' + tab + '">' + body + '</main><footer class="ft">' + acc + "</footer></div>";
    }
    return '<div class="' + cls + '">' + head(P, "各自調查") + top + '<div class="bd">' + heroArt(P) +
      '<section class="pn cl">' + title("線索") + '<div class="sc" id="my-cl">' + clueList(P, false) + "</div>" + offerGrid(P) + "</section>" +
      '<section class="pn nt">' + title("推理筆記") + reader(P) + '<div class="sc" id="my-nt">' + notesBody(P) + "</div></section>" +
      '<div class="rc"><section class="pn mpn"><span class="bn" aria-hidden="true">' + img("bg-" + P.theme) + "</span>" + title(mapName(P)) + mapBody(P) + '</section><section class="pn pgn">' + title(P.order.length > 1 ? "玩家進度" : "調查進度") + '<div class="sc">' + progress(P) + "</div></section>" + acc + "</div></div></div>";
  }
  function fileList(P) { var l = known(P).filter(function (c) { return c.subjects.indexOf(look) >= 0; }); return l.length ? '<ul class="cg">' + l.map(function (c) { return clueCard(P, { offerId: c.id, topic: c.topic, cost: c.cost, text: c.text }); }).join("") + "</ul>" : '<p class="em">你手上尚無提到它的線索。</p>'; }
  // 各自調查哪些狀態用新的整頁畫面（其他狀態暫時沿用舊畫面，下一階段再換）
  // 有黑銅電影風美術的場景；郵輪謎案、靜僻孤島先用原本的紫色畫面，主題介面之後再做
  var NEW_LOOK = { manor: 1, train: 1, five: 1, cruise: 1, island: 1 };
  function playing(P) { var s = S(); return !!(P && P.kind === "mystery" && s.status === "playing" && P.step === "play" && P.mine && !P.mine.done); }
  function soloFull(P) { return playing(P) && !!NEW_LOOK[P.theme]; }
  // 新取得的線索：記到筆記之前一直標「新」
  function watchSolo(P) {
    var s = S(), got = P.mine ? P.mine.got : [];
    if (gid !== (s.gid || "") + P.caseId) { gid = (s.gid || "") + P.caseId; seen0 = null; fresh = []; lastSeq = P.last ? P.last.seq : 0; }
    if (!seen0) seen0 = got.slice();
    got.forEach(function (id) { if (seen0.indexOf(id) < 0) { seen0.push(id); fresh.push(id); } });
    if (P.last && P.last.seq !== lastSeq) { // 別人破案、看了解答、指控錯誤：跳一個提示
      var me = U().N(s.me); lastSeq = P.last.seq; if (P.last.text.indexOf(me + " ") !== 0) U().toast(P.last.text);
    }
  }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }
  function toMain() { setTimeout(function () { var m = document.getElementById("my-main"); if (m) m.scrollTop = 0; }, 0); }

  // ═════════ 現在要做什麼 ＋ 第一次玩的操作教學 ═════════
  // 只教操作；進度只看「拿了幾張、自己有沒有記筆記」，不會透露該懷疑誰
  var tour = 0, redo = false, freshNoted = "";
  var LABEL = { go: "輪到你", may: "可以回應", wait: "請稍候" };
  function noted() { for (var k in notes) return true; return false; }
  // 自己的筆記裡，每一項都標了 ○
  function settled(P) { var has = function (c) { return Object.keys(notes).some(function (k) { return k.charAt(0) === c && k.charAt(1) === ":" && notes[k] === "o"; }); }; return has("r") && has("w") && has("m") && (!P.helper || has("h")); }
  function items(P) { return P.helper ? "五" : "四"; }
  function accuseGuide(P) {
    var nd = [["who", "選擇兇手"], ["why", "選擇動機"], ["what", "選擇使用的物件"], ["where", "選擇案發地點"]].concat(P.helper ? [["helper", "選擇共犯，或選擇沒有共犯"]] : []), next = nd.filter(function (x) { return !sel[x[0]]; });
    return { st: "go", tag: "提出指控", title: next.length ? next[0][1] : "確認下方的內容無誤後送出", sub: next.length ? "已選 " + (nd.length - next.length) + " 項，共 " + nd.length + " 項" : "若要繼續調查，請點選「取消」。" };
  }
  function soloGuide(P) {
    var m = P.mine, spent = P.budget - m.left, o = P.offers.filter(function (x) { return x.offerId === pick; })[0], left = P.offers.length - m.got.length, g, ph = phone(), ch = leftOf(P);
    var money = spent > P.target ? "已超過目標花費，評級會降低，但仍可繼續調查。" : "已花費 " + spent + "，目標為 " + P.target + " 以內。";
    if (ask === "accuse") g = accuseGuide(P), g.i = 3;
    else if (redo) g = { st: "may", tag: "指控不正確", title: "請重新檢查線索和筆記", sub: "系統不會告知錯誤的項目。" + (ch === 1 ? "只剩最後一次機會，" : "剩餘 " + ch + " 次機會，") + "確認問題後再提出指控。", i: 1, go: tab === "note" ? null : ["tab", "查看筆記", "note"] };
    else if (fresh.length && !o) g = { st: "go", tag: "新線索", title: "把新線索記到筆記", sub: "標示「新」的線索中，確定的畫 ○、可排除的畫 ✗。", i: 1, go: tab === "note" ? null : ["tab", "開啟筆記", "note"] };
    else if (settled(P)) g = { st: "go", title: "筆記已完成，可以提出指控", sub: items(P) + "項全部正確才算破案，" + (ch === 1 ? "只剩最後一次機會" : "剩餘 " + ch + " 次機會") + "，送出前請再核對一次。", i: 3 };
    else if (o) g = { st: "go", tag: "下一步", title: "再點選一次即可取得線索 " + num(o.offerId), sub: "這張是「" + TOPIC[o.topic][0] + "」，花費 " + o.cost + "。" + (spent + o.cost > P.target ? "取得後會超過目標花費，評級會降低。" : "若不需要，請點選其他線索。"), i: 0 };
    else if (tab === "note") g = { st: "may", title: noted() ? "繼續整理筆記" : "把線索記到格子裡", sub: "點選一下為 ✗ 排除，兩下為 ○ 確定，三下為 ？ 考慮，四下清除。", i: 1 };
    else if (tab === "file") g = { st: "may", title: "對照地圖和人物", sub: "點選房間、人物或物件，查看手上哪些線索提到它。", i: 2 };
    else if (!m.got.length) g = { st: "may", title: "請先取得 1 張線索", sub: "點選線索查看種類和花費，再點選一次即可取得。", i: 0, go: tab === "clue" ? null : ["tab", "查看線索", "clue"] };
    else if (!noted()) g = { st: "may", title: "把線索記到筆記", sub: "記下確定與可排除的內容，再決定是否取得下一張。", i: 1, go: ["tab", "開啟筆記", "note"] };
    else g = { st: "may", title: left ? "取得下一張線索，或對照" + (ph ? "檔案" : "地圖") : "已取得全部線索，開始推理", sub: left ? money : "綜合所有線索，必定能推理出答案。", i: left ? 0 : 2, go: ["tab", "查看檔案", "file"] };
    if (!g.tag) g.tag = "下一步";
    g.rail = ["取得線索", "記在筆記", "對照地圖", "提出指控"];
    return nowBar(g);
  }
  // 交換線索（舊畫面）用的提示列：樣式沿用 src/table/table.css 的 .tb-now
  function nowBarOld(o) {
    var s = S(), end = o.clock ? s.timerEndsAt : 0, left = end ? Math.max(0, Math.ceil((end - U().now()) / 1000)) : 0, all = end ? Math.max(1, end - (s.timerStartsAt || s.now)) : 1, think = s.botTime && o.st === "wait" && !!end;
    return '<section class="tb-now st-' + o.st + '" role="status" aria-live="polite"' + (end && !think ? ' data-low="' + end + '"' : "") + '><div class="tb-rail"><b class="tb-st">' + (o.tag || LABEL[o.st]) + "</b>" + o.rail.map(function (r, i) { return '<span class="' + (i === o.i ? "on" : i < o.i ? "ok" : "") + '">' + r + "</span>"; }).join("<i></i>") + '</div><div class="tb-say"><div><h2>' + o.title + "</h2>" + (o.sub ? "<p>" + o.sub + "</p>" : "") + "</div>" +
      (think ? '<div class="tb-clock think"><span>思考中</span><i></i><i></i><i></i></div>' : end ? '<div class="tb-clock" role="timer" aria-label="剩餘秒數"><b data-left="' + end + '">' + left + "</b><small>秒</small></div>" : o.go ? '<button class="my-jump" data-a="x.' + o.go[0] + '" data-v="' + o.go[2] + '">' + o.go[1] + "</button>" : "") + "</div>" +
      (think ? '<div class="tb-bar think"><i></i></div>' : end ? '<div class="tb-bar"><i data-ends="' + end + '" data-total="' + all + '" style="width:' + Math.max(0, Math.min(100, (end - U().now()) / all * 100)) + '%"></i></div>' : "") + "</section>";
  }
  // 輪到別人時，可以先做的事
  function meanwhile(P) {
    var x = P.ex, f = P.fresh.join();
    if (x.skip[S().me]) return "你上次指控錯誤，下次輪到你時將跳過。請先重新整理筆記。";
    if (f && f !== freshNoted) return "你有新線索，請把握時間記到筆記。";
    return noted() ? "可以利用時間到「檔案」對照線索。推理完成後，隨時可以提出指控。" : "可以利用時間把手上的線索記到筆記。";
  }
  function tradeGuide(P) {
    var x = P.ex, me = S().me, mine = x.turn === me, who = mine ? "" : U().N(x.turn), g, n = picks.length, many = P.asks > 1, wait = function (t, sub) { return { st: "wait", title: t, sub: sub || meanwhile(P) }; };
    if (!P.inGame) g = wait("你本局為觀戰", "下一局即可加入遊戲。");
    else if (ask === "accuse") g = accuseGuide(P);
    else if (x.step === "ask") g = !mine ? wait(who + " 正在思考要詢問的內容") : n >= P.asks ? { st: "go", title: "可以送出詢問", sub: "請點選最下方的按鈕。若要更換對象，請點選其他項目。" } :
      { st: "go", title: !many ? "選擇 1 個詢問對象" : n ? "再選擇 1 個對象" : "選擇 2 個詢問對象", sub: many ? "其他玩家可以提供提到其中一個對象的線索，張數不限；無人提供時，抽取 " + P.drawNone + " 張。" : "其他玩家可以提供提到它的線索與你交換。" };
    else if (x.step === "offer") g = mine ? wait("等待其他玩家決定是否提供線索") : x.answered.indexOf(me) >= 0 ? wait(x.myOffer && x.myOffer.length ? "已提供線索 " + x.myOffer.map(num).join("、") + "，等待 " + who + " 決定" : "本次不提供，等待其他玩家回應") :
      !x.canOffer.length ? wait("你手上沒有他需要的線索", "數秒後將自動回應，其他玩家不會得知。") :
      n ? { st: "may", title: "點選最下方的按鈕提供", sub: "對方只看得到" + (many ? "總" : "") + "點數。" + (many ? "可以再選擇其他線索。" : "若要更換，請點選其他線索。") } :
      { st: "may", title: "是否提供線索與 " + who + " 交換？", sub: "須與" + asked(P, "或") + "有關。成交後，你會換到" + (many ? "總" : "") + "點數相同以上的新線索。" };
    else {
      var cur = x.offers.filter(function (o) { return o.from === pick; })[0], gap = cur ? cur.cost - cost(P, paid(cur.from)) : 0;
      g = !mine ? wait(who + " 正在選擇交換對象") : !cur ? { st: "go", title: "選擇交換對象", sub: "目前只看得到點數。" + (many ? "可以同時與多位玩家交換。" : "") } :
        gap > 0 ? { st: "go", title: "選擇要支付給 " + U().N(cur.from) + " 的線索", sub: "尚差 " + gap + " 點。支付出去的線索內容，你仍看得到。" } : { st: "go", title: "可以交換", sub: many && x.offers.length > 1 ? "請點選最下方的按鈕，或再選擇 1 位玩家一起交換。" : "請點選最下方的按鈕。" };
    }
    g.rail = ["詢問", "回應", "交換"]; g.i = { ask: 0, offer: 1, choose: 2 }[x.step]; g.clock = true;
    return nowBarOld(g);
  }

  // ── 操作教學：四個步驟，畫面跟著切換、框出位置；看過或跳過就不再自動出現 ──
  var SEEN = "mk_my_tour", seen = null;
  function seenTour(k, set) {
    if (!seen) { try { seen = JSON.parse(localStorage.getItem(SEEN) || "{}") || {}; } catch (e) { seen = {}; } }
    if (set) { seen[k] = 1; try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch (e) {} }
    return !!seen[k];
  }
  var NOTE_TIP = "點選已取得的線索會定位到筆記。上下滑動可查看全部表格，左右滑動可切換線索卡。點選格子做記號：一下為 ✗ 排除，兩下為 ○ 確定，三下為 ？ 考慮，四下清除。系統不會自動排除，筆記也只有你看得到。";
  function tourSteps(P) {
    var again = "之後可以在「規則」中重新查看本教學。";
    if (P.kind === "mystery" && !NEW_LOOK[P.theme]) return [
      ["取得線索", "點選線索後，再點選一次即可取得。取得前只看得到種類和費用；花費越少，評級越高。", "clue", ".my-offers"],
      ["記在筆記", NOTE_TIP, "note", ".my-tbl"],
      ["對照檔案", "點" + P.place.n + "、人物或物件，即可列出手上提到它的線索。在筆記標記 ○ 的人物和物件會顯示在地圖上。", "file", ".my-map"],
      ["提出指控", "推理完成後點選「提出指控」，" + items(P) + "項全部正確才算破案。本局有 " + (P.chances || 3) + " 次機會，每次指控錯誤降一級評級，且不會告知錯誤的項目；機會用完即未能破案。" + again, "clue", ".my-acc-go"],
    ];
    return P.kind === "mytrade" ? [
      ["請看最上方這一格", "這裡會顯示目前輪到誰、你要做什麼，黃色表示輪到你。操作按鈕都在最下方。教學期間倒數照常進行，必要時可以先跳過。", "clue", ".tb-now"],
      ["輪流詢問、交換線索", "輪到你時，詢問" + (P.asks > 1 ? "兩" : "一") + "個對象。其他玩家提供線索後，你以點數相同以上的線索交換；交換前只看得到點數。", "clue", ".my-who"],
      ["取得後記到筆記", NOTE_TIP + "「檔案」會照人物和房間整理你的線索。", "note", ".my-tbl"],
      ["推理完成即可指控", "任何時候都可以點選「提出指控」，最先" + items(P) + "項全部正確的玩家獲勝。指控錯誤須公開自己的 1 張線索，並暫停一次詢問。" + again, "clue", ".my-acc-go"],
    ] : [
      ["取得線索", "點選線索查看種類和花費，再點選一次即可取得。花費越少，評級越高。", "clue", ".of-g"],
      ["記在筆記", NOTE_TIP, "note", ".tbs"],
      ["對照地圖", "點選房間、人物或物件，即可列出手上提到它的線索。在筆記標記 ○ 的人物和物件會顯示在地圖上。", "file", ".mp"],
      ["提出指控", "推理完成後點選「提出指控」，" + items(P) + "項全部正確才算破案。本局有 " + (P.chances || 3) + " 次機會，每次指控錯誤降一級評級，且不會告知錯誤的項目；機會用完即未能破案。" + again, "clue", ".ac-go"],
    ];
  }
  function tourCard(P) {
    if (!tour) return "";
    var all = tourSteps(P), t = all[tour - 1], last = tour === all.length;
    return '<section class="my-tour" aria-label="操作教學"><b><i>' + tour + "／" + all.length + "</i>" + t[0] + "</b><p>" + t[1] + '</p><div class="row">' + (last ? "" : btn("tour", "跳過教學", "end", "")) + btn("tour", last ? "開始遊戲" : "下一步", last ? "end" : String(tour + 1), "primary") + "</div></section>";
  }
  function root(P) { return '<div class="mys' + (tour ? " tour-" + (P.kind === "mytrade" ? "t" : "s") + tour : "") + '">'; }
  function goTour(P, v) {
    ask = ""; look = ""; pick = P.kind === "mytrade" ? pick : ""; sheet = "";
    if (v === "end") { tour = 0; tab = "clue"; seenTour(P.kind, true); setTimeout(function () { window.scrollTo(0, 0); }, 0); toMain(); return; }
    tour = Number(v) || 1; tab = tourSteps(P)[tour - 1][2];
    reveal(P);
  }
  // 捲到框出來的地方，讓教學卡片和它同時看得到
  function reveal(P) {
    setTimeout(function () {
      if (!tour) return;
      var t = tourSteps(P)[tour - 1][3];
      if (P.kind === "mystery" && NEW_LOOK[P.theme]) { var mn = document.getElementById("my-main"), el2 = document.querySelector(".myx " + t); if (mn && el2 && mn.contains(el2)) mn.scrollTop = Math.max(0, el2.offsetTop - mn.offsetTop - 8); return; }
      var el = document.querySelector(".mys " + t), c = document.querySelector(".mys .my-tour"); if (!el || !c) return;
      var y = el.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo(0, tour === 1 && y < window.innerHeight - 170 ? 0 : Math.max(0, y - c.offsetHeight - 28));
    }, 30);
  }

  // ═════════ 舊畫面：交換線索、各自調查的結算（下一階段換成新畫面）═════════
  function cell0(k, label) {
    var m = notes[k] || "", t = MW[m];
    return '<button class="my-c ' + (relatedKeys.has(k) ? "my-linked " : "") + (m ? "m-" + m : "") + '" data-a="x.note" data-v="' + esc(k) + '" aria-label="' + esc(label) + "，" + t + '">' + (m === "x" ? "✗" : m === "o" ? "○" : m === "q" ? "？" : "") + "</button>";
  }
  function notesTab(P) {
    var h = '<div class="my-tbl' + (P.rooms.length > 4 ? " five" : "") + '" style="--n:' + P.rooms.length + '"><span></span>' + P.rooms.map(function (r) { return "<b>" + nb(r.n) + "</b>"; }).join("");
    P.people.forEach(function (p) { h += '<b class="r">' + nb(p.n) + "</b>" + P.rooms.map(function (r) { return cell0("p:" + p.id + r.id, p.n + "在" + r.n); }).join(""); });
    if (P.placed) P.weapons.forEach(function (w) { h += '<b class="r obj">' + nb(w.n) + "</b>" + P.rooms.map(function (r) { return cell0("o:" + w.id + r.id, w.n + "在" + r.n); }).join(""); });
    if (P.spare) h += '<b class="r">空' + esc(P.place.n) + "</b>" + P.rooms.map(function (r) { return cell0("e:" + r.id, r.n + "是空的"); }).join("");
    h += '<b class="r hot">案發<wbr>地點</b>' + P.rooms.map(function (r) { return cell0("r:" + r.id, "案發地點是" + r.n); }).join("") + "</div>";
    h += '<p class="muted small-t">相鄰的' + esc(P.place.n) + "：" + P.edges.map(function (e) { return esc(by(P.rooms, e[0])) + "—" + esc(by(P.rooms, e[1])); }).join("、") + "</p>";
    h += '<h3 class="my-h">兇手與動機</h3><div class="my-pairs">' + P.people.map(function (p) {
      return '<b class="r">' + nb(p.n) + "</b>" + p.m.map(function (m) { var n = by(P.motives, m); return '<span class="my-pair">' + cell0("m:" + p.id + m, p.n + "因" + n) + "<i>" + esc(n) + "</i></span>"; }).join("");
    }).join("") + "</div>";
    h += '<h3 class="my-h">使用的物件</h3><div class="my-objs" style="--k:' + P.weapons.length + '">' + P.weapons.map(function (w) { return '<span class="my-pair">' + cell0("w:" + w.id, w.n) + "<i>" + esc(w.n) + "</i></span>"; }).join("") + "</div>";
    if (P.helper) h += '<h3 class="my-h">共犯</h3><div class="my-objs" style="--k:' + (P.people.length + 1) + '">' + helpers(P).map(function (p) { return '<span class="my-pair">' + cell0("h:" + p.id, p.id === NONE ? "沒有共犯" : "共犯是" + p.n) + "<i>" + esc(p.n) + "</i></span>"; }).join("") + "</div>";
    return h + '<p class="muted small-t">點選一下為 ✗（排除），再點一下為 ○（確定），再點一下為 ？（考慮）。筆記只有你看得到。</p>' + btn("clear", "清除全部筆記", null, "ghost small");
  }
  function panel(P) {
    var i = look.split(":"), list = known(P).filter(function (c) { return c.subjects.indexOf(look) >= 0; }), h = '<div class="card my-file" id="my-file"><b>' + esc(subj(P, look)) + "</b>";
    h += '<p class="muted small-t">' + lookInfo(P) + "</p>";
    h += '<p class="small-t">你手上提到「' + esc(subj(P, look)) + "」的線索：" + (list.length ? list.length + " 張" : "尚無") + "</p>";
    return h + (list.length ? '<ul class="my-got">' + list.map(function (c) { return row(P, c); }).join("") + "</ul>" : "") + "</div>";
  }
  // 地圖的形狀照相鄰關係畫：排成一列、圍成一圈（兩端相連）、中間一處連到四周
  function shapeOf(P) {
    var R = P.rooms.map(function (r) { return r.id; }), key = function (a, b) { return [a, b].sort().join("|"); }, E = P.edges.map(function (e) { return key(e[0], e[1]); });
    var has = function (a, b) { return E.indexOf(key(a, b)) >= 0; }, line = R.every(function (r, i) { return !i || has(R[i - 1], r); });
    if (line && E.length === R.length - 1) return { k: "line" };
    if (line && E.length === R.length && R.length > 2 && has(R[R.length - 1], R[0])) return { k: "ring" };
    var hub = R.filter(function (r) { return R.every(function (o) { return o === r || has(r, o); }); })[0];
    if (hub && R.length === 5 && E.length === 4) return { k: "hub", c: hub };
    return { k: "other" };
  }
  function roomBtn(P, r) {
    var who = P.people.filter(function (p) { return sure("p:" + p.id + r.id); }), what = P.weapons.filter(function (w) { return sure("o:" + w.id + r.id); }), hot = sure("r:" + r.id), k = "room:" + r.id;
    return '<button class="my-room' + (look === k ? " on" : "") + (hot ? " hot" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + (look === k) + '">' + glyph(r.id) + "<b>" + esc(r.n) + "</b>" + (hot ? "<em>案發<wbr>地點</em>" : "") + who.map(function (p) { return "<span>" + esc(p.n) + "</span>"; }).join("") + what.map(function (w) { return '<span class="ob">' + esc(w.n) + "</span>"; }).join("") + (P.spare && sure("e:" + r.id) ? '<span class="no">沒有人</span>' : "") + "</button>";
  }
  function mapRooms(P) {
    var sh = shapeOf(P), R = P.rooms, open = '<div class="my-map ' + P.theme + " sh-" + sh.k + '" style="--n:' + R.length + '">';
    if (sh.k === "hub") {
      var c = R.filter(function (r) { return r.id === sh.c; })[0], rest = R.filter(function (r) { return r.id !== sh.c; });
      var at = [["1", "3"], ["3", "5"], ["5", "3"], ["3", "1"]]; // 上、右、下、左
      var arm = [["2", "3", "v"], ["3", "4", "h"], ["4", "3", "v"], ["3", "2", "h"]];
      return open + '<div class="rooms hubs">' + '<div class="cell" style="grid-row:3;grid-column:3">' + roomBtn(P, c) + "</div>" + rest.map(function (r, i) {
        return '<i class="door ' + arm[i][2] + '" style="grid-row:' + arm[i][0] + ";grid-column:" + arm[i][1] + '"></i><div class="cell" style="grid-row:' + at[i][0] + ";grid-column:" + at[i][1] + '">' + roomBtn(P, r) + "</div>";
      }).join("") + "</div></div>";
    }
    if (sh.k === "ring" && R.length === 5) { // 和各自調查的地圖一樣：上排三處、下排兩處，接成一圈
      var g = function (r, c, x) { return '<div class="cell" style="grid-row:' + r + ";grid-column:" + c + '">' + roomBtn(P, x) + "</div>"; }, d = function (r, c, k) { return '<i class="door ' + k + '" style="grid-row:' + r + ";grid-column:" + c + '"></i>'; };
      return open + '<div class="rooms hubs ring" role="group" aria-label="' + esc(R.map(function (r) { return r.n; }).join("、") + "依序相連，" + R[4].n + "和" + R[0].n + "也相連，五" + P.place.u + "圍成一圈") + '">' +
        g(1, 1, R[0]) + d(1, 2, "h") + g(1, 3, R[1]) + d(1, 4, "h") + g(1, 5, R[2]) + d(2, 1, "v") + d(2, 5, "v") + g(3, 1, R[4]) + d(3, "2/5", "h long") + g(3, 5, R[3]) + "</div></div>";
    }
    var row = R.map(function (r, i) {
      var link = i && P.edges.some(function (e) { return e.indexOf(r.id) >= 0 && e.indexOf(R[i - 1].id) >= 0; });
      return (i ? '<i class="' + (link ? "door" : "wall") + '"></i>' : "") + roomBtn(P, r);
    }).join("");
    return open + (P.theme === "manor" ? '<svg class="top" viewBox="0 0 400 46" preserveAspectRatio="none" aria-hidden="true"><path d="M2 46 52 8h296l50 38z"/><path d="M92 8V1h18v7M290 8V1h18v7"/></svg>' : "") + '<div class="rooms">' + row + "</div>" +
      (sh.k === "ring" ? '<div class="loop"><span>' + esc(R[R.length - 1].n) + "和" + esc(R[0].n) + "也相連，" + ["", "一", "兩", "三", "四", "五", "六"][R.length] + esc(P.place.u) + "圍成一圈</span></div>" : "") + "</div>";
  }
  function fileTab(P) {
    var kind = look.split(":")[0];
    var h = '<h3 class="my-h">地圖</h3>' + mapRooms(P) + '<p class="muted small-t">點選' + esc(P.place.n) + "，查看提到它的線索。在筆記標記 ○ 的人物和物件會顯示在圖上。</p>" + (kind === "room" ? panel(P) : "");
    h += '<h3 class="my-h">人物</h3><div class="my-cast">' + P.people.map(function (p) {
      var k = "person:" + p.id, at = P.rooms.filter(function (r) { return sure("p:" + p.id + r.id); })[0];
      return '<button class="my-offer' + (look === k ? " on" : "") + '" data-a="x.look" data-v="' + k + '" aria-pressed="' + (look === k) + '">' + glyph(p.id) + "<b>" + esc(p.n) + "</b><small>" + p.m.map(function (m) { return esc(by(P.motives, m)); }).join("或") + (at ? "・在" + esc(at.n) : "") + "</small></button>";
    }).join("") + "</div>" + (kind === "person" ? panel(P) : "");
    h += '<h3 class="my-h">物件' + (P.helper ? "與共犯" : "") + '</h3><div class="seg my-subj">' + P.weapons.map(function (w) { return lookBtn("object:" + w.id, w.n); }).join("") + "</div>" + (P.helper ? '<div class="seg my-subj">' + lookBtn(ANY, "共犯") + "</div>" : "");
    return h + (kind === "object" || kind === "accomplice" ? panel(P) : "");
  }
  function lookBtn(k, n) { return '<button data-a="x.look" data-v="' + k + '" class="' + (look === k ? "on" : "") + '">' + esc(n) + "</button>"; }
  function rulesTab(P) { return "<p>" + btn("tour", "重新查看操作教學", "1", "") + '</p><ul class="my-rules">' + P.rules.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>"; }
  function say(P, who, why, where, what, helper) { return esc(by(P.people, who)) + "因" + esc(by(P.motives, why)) + "，在" + esc(by(P.rooms, where)) + "使用了" + keep(by(P.weapons, what)) + (P.helper ? (helper === NONE ? "，沒有共犯" : "，共犯是" + esc(by(P.people, helper))) : "") + "。"; }
  function choices(k, list) { return '<div class="seg wrap">' + list.map(function (x) { return '<button data-a="x.sel" data-v="' + k + ":" + esc(x.id) + '" class="' + (sel[k] === x.id ? "on" : "") + '">' + esc(x.n) + "</button>"; }).join("") + "</div>"; }
  function accuseForm(P) {
    var next = ["who", "why", "what", "where"].concat(P.helper ? ["helper"] : []).filter(function (k) { return !sel[k]; })[0], lab = function (k, t) { return '<div class="small-t' + (k === next ? " my-next" : "") + '">' + t + (k === next ? "：請選擇" : "") + "</div>"; };
    var p = P.people.filter(function (x) { return x.id === sel.who; })[0], full = sel.who && sel.why && sel.what && sel.where && (!P.helper || sel.helper);
    var h = '<div class="card my-acc"><b>提出指控</b><div class="muted small-t">' + (P.helper ? "五" : "四") + '項全部正確才算破案，錯誤時不會告知是哪一項。' + (P.kind === "mytrade" ? "指控錯誤須公開自己的 1 張線索，並失去下一次詢問。" : leftOf(P) === 1 ? "這是最後一次機會，指控錯誤即未能破案。" : "剩餘 " + leftOf(P) + " 次機會，每次指控錯誤降一級評級。") + '</div>';
    h += lab("who", "兇手") + choices("who", P.people);
    h += lab("why", "動機") + (p ? choices("why", p.m.map(function (m) { return { id: m, n: by(P.motives, m) }; })) : '<p class="muted small-t">請先選擇兇手</p>');
    h += lab("what", "物件") + choices("what", P.weapons) + lab("where", "案發地點") + choices("where", P.rooms);
    if (P.helper) h += lab("helper", "共犯") + (sel.who && sel.why ? choices("helper", partners(P)) : '<p class="muted small-t">請先選擇兇手和動機</p>');
    if (full) h += '<p class="my-say">' + say(P, sel.who, sel.why, sel.where, sel.what, sel.helper) + "</p>";
    return h + '<div class="row">' + btn("ask", "取消", "", "") + btn("accuse", "確認指控", null, "primary", !full) + "</div></div>";
  }
  function others(P) {
    var list = P.order.filter(function (id) { return id !== S().me; });
    if (!list.length) return "";
    return '<div class="my-who">' + list.map(function (id) {
      var x = P.prog[id], p = ply(id);
      return "<span>" + MK_AV.img(id, "in") + U().N(id) + "<small>" + (x.out ? "機會用完" : x.done === "-" ? "已看解答" : x.done ? "破案，評級 " + x.done : (p.left ? "已離開" : p.connected === false ? "離線" : "線索 " + x.n + " 條") + (x.wrong ? "，失敗 " + x.wrong + " 次" : "")) + "</small></span>";
    }).join("") + "</div>";
  }
  function ending(P) {
    var f = P.final, solo = P.order.length === 1;
    return (P.win ? '<div class="trophy">' + U().GI("trophy") + "</div>" : "") + '<div class="head">' + (!P.win ? (solo ? (P.mine && P.mine.out ? "指控機會已用完，以下為解答" : "本案解答") : esc(f.none)) : solo ? "破案" + esc(f.big) : esc(f.winners.join("、")) + " 獲勝") + "</div>" +
      '<div class="ranklist">' + f.rank.map(function (r, i) { return "<div><span>" + (solo ? "" : i + 1 + ". ") + esc(r.name) + '<small class="rk-note">' + esc(r.note) + "</small></span><b>" + esc(r.score) + "</b></div>"; }).join("") + "</div>";
  }
  function solution(P) {
    var a = P.answer, t = a.truth, h = '<div class="card my-sol"><b>真相</b><p class="my-say">' + say(P, t.culpritId, t.motiveId, t.crimeRoomId, t.weaponId, t.accompliceId) + "</p>";
    h += '<p class="muted small-t">調查時點：' + P.people.map(function (p) { return esc(p.n) + "在" + esc(by(P.rooms, a.at[p.id])); }).join("、") + "。" + (a.put ? "<br>物件：" + P.weapons.map(function (w) { return esc(w.n) + "在" + esc(by(P.rooms, a.put[w.id])); }).join("、") + "。" : "") + (P.spare ? "<br>空的" + esc(P.place.n) + "是" + P.rooms.filter(function (r) { return !P.people.some(function (p) { return a.at[p.id] === r.id; }); }).map(function (r) { return esc(r.n); }).join("") + "。" : "") + "</p></div>";
    h += '<details class="card"><summary>推理過程</summary><ol class="my-steps">' + a.steps.map(function (s) { return "<li><b>" + esc(s.c) + "</b><small>" + s.b.map(esc).join("<br>") + "</small></li>"; }).join("") + "</ol></details>";
    return h + '<details class="card"><summary>全部線索</summary><ol class="my-rules">' + a.all.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></details>";
  }

  // ═════════ 交換線索（舊畫面）═════════
  function keyOf(s) { return s.kind + ":" + s.id; }
  function asked(P, w) { return P.ex.subjects.map(function (s) { return "「" + esc(subj(P, keyOf(s))) + "」"; }).join(w); }
  function cost(P, ids) { return ids.reduce(function (n, id) { return n + card(P, id).cost; }, 0); }
  function paid(id) { return Object.keys(pay[id] || {}); }
  function subj(P, k) { var i = k.split(":"); if (i[0] === "accomplice") return "共犯"; return by(i[0] === "person" ? P.people : i[0] === "room" ? P.rooms : P.weapons, i[1]); }
  function seats(P) {
    var x = P.ex;
    return '<div class="my-who tr">' + x.order.map(function (id) {
      var p = S().players.filter(function (q) { return q.id === id; })[0], off = p && p.left ? "已離開，由電腦代為行動" : p && p.connected === false ? "離線" : "";
      return '<span class="' + (x.turn === id && x.step !== "over" ? "on" : "") + '">' + MK_AV.img(id, "in") + (id === S().me ? "<b>你</b>" : U().N(id)) + "<small>" + (off || "線索 " + x.counts[id] + " 張") + (x.wrong[id] ? "・失敗 " + x.wrong[id] : "") + (x.skip[id] ? "・暫停一次" : "") + "</small></span>";
    }).join("") + "</div>";
  }
  function points(n) { return '<em class="my-pt">' + n + " 點</em>"; }
  function row(P, c, o) { // 一張線索；o.act 有值時是可以選的按鈕
    o = o || {};
    var fr = (P.fresh || []).indexOf(c.id) >= 0, inner = ic(c.topic) + '<span class="tx"><small>線索 ' + num(c.id) + "・" + TOPIC[c.topic][0] + (fr ? ' <b class="my-new">新</b>' : "") + (c.open ? "・已公開" : !c.held && !o.act ? "・已換出" : "") + (o.note ? "・" + o.note : "") + "</small>" + esc(c.text) + "</span>" + (P.kind === "mytrade" ? points(c.cost) : '<em class="my-pt">費用 ' + c.cost + "</em>");
    return o.act ? '<button class="my-row' + (o.on ? " on" : "") + '" data-a="x.' + o.act + '" data-v="' + c.id + '" aria-pressed="' + !!o.on + '"' + (o.dis ? " disabled" : "") + ">" + inner + "</button>" : '<li><button type="button" data-a="x.locate" data-v="' + esc(c.id) + '" class="my-row' + (c.held && !c.open ? "" : " dim") + '">' + inner + "</button></li>";
  }
  function card(P, id) { return P.ex.clues.filter(function (c) { return c.id === id; })[0]; }
  function action(P) {
    var x = P.ex, me = S().me, mine = x.turn === me, h = "";
    bar = ""; // 輪到自己時，當下要按的按鈕固定在畫面底部
    if (!P.inGame) return "";
    if (x.step === "ask") {
      if (!mine) return "";
      h += '<div class="card my-do">';
      [["person", P.people], ["room", P.rooms], ["object", P.weapons]].concat(P.helper ? [["accomplice", [{ id: "any", n: "共犯" }]]] : []).forEach(function (g) {
        h += '<div class="seg my-subj">' + g[1].map(function (o) { var k = g[0] + ":" + o.id; return '<button data-a="x.about" data-v="' + k + '" class="' + (picks.indexOf(k) >= 0 ? "on" : "") + '">' + esc(o.n) + "</button>"; }).join("") + "</div>";
      });
      var left = P.asks - picks.length;
      bar = btn("askgo", left ? (P.asks === 1 ? "請先選擇 1 個對象" : left === 2 ? "請先選擇 2 個對象" : "再選擇 1 個對象") : "詢問" + picks.map(function (k) { return "「" + esc(subj(P, k)) + "」"; }).join("和"), null, "primary", left > 0);
      return h + "<p>" + btn("draw", x.archive ? "不詢問，抽取 1 張（檔案櫃剩餘 " + x.archive + " 張）" : "檔案櫃已空，本次跳過", null, "ghost small") + "</p></div>";
    }
    if (x.step === "offer") {
      if (mine || x.answered.indexOf(me) >= 0 || !x.canOffer.length) return "";
      var many = P.asks > 1;
      h += '<div class="card my-do"><b>你有這些線索提到' + asked(P, "或") + '</b><div class="my-pick">' + x.canOffer.map(function (id) { return row(P, card(P, id), { act: "offpick", on: picks.indexOf(id) >= 0 }); }).join("") + "</div>";
      bar = btn("offno", "本次不提供", null, "") + btn("offgo", !picks.length ? "選擇要提供的線索" : many ? "提供 " + picks.length + " 張（" + cost(P, picks) + " 點）" : "提供這張", null, "primary", !picks.length);
      return h + "</div>";
    }
    if (x.step === "choose") {
      if (!mine) return "";
      var cur = x.offers.filter(function (o) { return o.from === pick; })[0];
      var on = x.offers.filter(function (o) { return paid(o.from).length; }), short = on.filter(function (o) { return cost(P, paid(o.from)) < o.cost; })[0];
      h += '<div class="card my-do"><b>他們提供與' + asked(P, "或") + "有關的線索" + '</b><div class="seg my-subj">' + x.offers.map(function (o) { var full = paid(o.from).length && cost(P, paid(o.from)) >= o.cost; return '<button data-a="x.from" data-v="' + esc(o.from) + '" class="' + (pick === o.from ? "on" : "") + '">' + (full ? "✓ " : "") + U().N(o.from) + " " + points(o.cost) + "</button>"; }).join("") + "</div>";
      if (cur) {
        var used = {}, sum = cost(P, paid(cur.from));
        x.offers.forEach(function (o) { if (o.from !== cur.from) paid(o.from).forEach(function (id) { used[id] = o.from; }); });
        var can = cost(P, cur.payable.filter(function (id) { return !used[id]; }));
        h += '<p class="small-t">選擇要交給 ' + U().N(cur.from) + " 的線索，合計至少 " + cur.cost + " 點" + (sum ? "（已選 " + sum + " 點）" : "") + "</p>" + (can < cur.cost ? '<p class="muted">你手上他未看過的線索，點數不足以交換這一份。</p>' : "") + '<div class="my-pick">' + cur.payable.map(function (id) { return row(P, card(P, id), { act: "pay", on: pay[cur.from] && pay[cur.from][id], dis: used[id], note: used[id] ? "要支付給 " + U().N(used[id]) : "" }); }).join("") + "</div>";
      }
      bar = btn("swapno", x.archive ? "不交換，抽取 1 張" : "不交換", null, "") + btn("swapgo", !on.length ? (cur ? "選擇要支付的線索" : "請先選擇 1 位玩家") : short ? (on.length > 1 ? U().N(short.from) + " " : "") + "尚差 " + (short.cost - cost(P, paid(short.from))) + " 點" : on.length > 1 ? "和 " + on.length + " 人交換" : "用 " + cost(P, paid(on[0].from)) + " 點交換", null, "primary", !on.length || !!short);
      return h + "</div>";
    }
    return "";
  }
  function tabs(list) { return '<div class="seg my-tabs" role="tablist">' + list.map(function (t) { return '<button role="tab" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? "on" : "") + '" data-a="x.tab" data-v="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>"; }
  V.mytrade = {
    ownFinale: true, // 排名、案件解答由本遊戲自己的結果頁顯示
    reset: function () { V.mystery.reset(); },
    view: function (P) {
      load(P);
      var x = P.ex, s = S(), now = P.caseId + P.step, k = x.turnNo + x.step;
      if (now !== stage) { if (stage.indexOf(P.caseId) === 0) setTimeout(function () { window.scrollTo(0, 0); }, 0); stage = now; }
      if (k !== stepKey) { stepKey = k; pick = x.step === "choose" && x.offers.length === 1 ? x.offers[0].from : ""; picks = []; pay = {}; }
      var w = x.wrong[s.me] || 0;
      if (String(w) !== key) { if (key !== "" && w > Number(key)) { U().toast("指控不正確"); ask = ""; } key = String(w); }
      if (P.step === "over") tour = 0;
      var h = root(P);
      if (P.step === "over") return h + ending(P) + solution(P) + "</div>";
      h += tradeGuide(P) + tourCard(P) + seats(P);
      if (P.last) h += '<p class="my-last" aria-live="polite">' + esc(P.last.text) + "</p>";
      if (ask === "accuse") return h + accuseForm(P) + "</div>";
      if (ask === "giveup") return h + '<div class="card"><b>結束本局並公布解答？</b><div class="muted small-t">所有玩家都會看到答案，本局無人獲勝。</div><div class="row" style="margin-top:8px">' + btn("ask", "取消", "", "") + btn("wrap", "公布解答", null, "bad") + "</div></div></div>";
      h += action(P);
      h += tabs([["clue", "線索 " + x.clues.length], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]]);
      if (tab === "note") { syncReading(P); h += '<div class="my-reading">' + reader(P) + notesTab(P) + '</div>'; }
      else if (tab === "file") h += fileTab(P);
      else if (tab === "rule") h += rulesTab(P);
      else h += '<ul class="my-got">' + x.clues.slice().reverse().sort(function (a, b) { return (P.fresh.indexOf(b.id) >= 0) - (P.fresh.indexOf(a.id) >= 0); }).map(function (c) { return row(P, c); }).join("") + "</ul>";
      if (P.inGame) h += bar ? '<div class="row my-acc-go">' + btn("ask", "提出指控", "accuse", "") + '</div><div class="stick-bar my-bar">' + bar + "</div>" : '<div class="stick-bar my-acc-go">' + btn("ask", "提出指控", "accuse", "primary") + "</div>";
      return h + (s.hostId === s.me ? "<p>" + btn("ask", "無人破案，公布解答", "giveup", "ghost small") + "</p>" : "") + "</div>";
    },
    click: function (a, v) {
      var send = U().send;
      var P = S().party, many = P.asks > 1, i = picks.indexOf(v);
      if (a === "about") { if (i >= 0) picks.splice(i, 1); else { picks.push(v); if (picks.length > P.asks) picks.shift(); } }
      else if (a === "askgo") return send("ask", { about: picks.join(",") });
      else if (a === "draw") return send("draw");
      else if (a === "offpick") { if (i >= 0) picks.splice(i, 1); else if (many) picks.push(v); else picks = [v]; }
      else if (a === "offgo") return send("offer", { clues: picks.join(",") });
      else if (a === "offno") return send("offer", { clues: "" });
      else if (a === "from") { if (!many && pick !== v) pay = {}; pick = v; }
      else if (a === "pay") { var mine = (pay[pick] = pay[pick] || {}); if (mine[v]) delete mine[v]; else mine[v] = 1; }
      else if (a === "swapgo") return send("swap", { deals: JSON.stringify(Object.keys(pay).filter(function (id) { return paid(id).length; }).map(function (id) { return { from: id, pay: paid(id) }; })) });
      else if (a === "swapno") return send("swap", { deals: "" });
      else return V.mystery.click(a, v);
      U().render();
    },
  };

  // ═════════ 各自調查：紫色畫面（郵輪謎案、靜僻孤島）═════════
  // 限時：共用的倒數只顯示秒數，這裡自己顯示幾分幾秒
  function remain(end) { var n = Math.max(0, Math.ceil((Number(end) - U().now()) / 1000)); return { n: n, t: (n >= 60 ? Math.floor(n / 60) + " 分 " : "") + (n % 60) + " 秒" }; }
  setInterval(function () {
    var e = document.querySelector(".mys [data-my-end]"); if (!e) return;
    var r = remain(e.getAttribute("data-my-end"));
    if (e.textContent !== r.t) { e.textContent = r.t; e.className = r.n <= 60 ? "low" : ""; }
  }, 500);
  function cluesTab(P) {
    var m = P.mine, h = "", left = P.offers.filter(function (o) { return m.got.indexOf(o.offerId) < 0; });
    if (left.length) {
      h += '<h3 class="my-h">尚未取得（' + left.length + '）</h3><div class="my-offers">' + left.map(function (o) {
        var on = pick === o.offerId;
        return '<button class="my-offer' + (on ? " on" : "") + '" data-a="x.offer" data-v="' + o.offerId + '"' + (o.cost > m.left ? " disabled" : "") + ">" + ic(o.topic) + "<b>" + TOPIC[o.topic][0] + "</b><small>" + (on ? "再按一次以取得" : "線索 " + num(o.offerId) + "・費用&nbsp;" + o.cost) + "</small></button>";
      }).join("") + "</div>";
    }
    h += '<h3 class="my-h">已取得（' + m.clues.length + "）</h3>";
    if (!m.clues.length) return h + '<p class="muted">請先選擇 1 張線索。取得前只看得到種類和費用。</p>';
    return h + '<ul class="my-got">' + m.clues.slice().reverse().map(function (c) { return '<li class="my-gl"><button type="button" class="my-gb" data-a="x.locate" data-v="' + esc(c.offerId) + '" aria-label="線索 ' + num(c.offerId) + '，到筆記標記">' + ic(c.topic) + "<span><small>線索 " + num(c.offerId) + "・" + TOPIC[c.topic][0] + "・費用 " + c.cost + "</small>" + esc(c.text) + "</span></button></li>"; }).join("") + "</ul>";
  }
  function purpleGuide(P) {
    var m = P.mine, spent = P.budget - m.left, o = P.offers.filter(function (x) { return x.offerId === pick; })[0], left = P.offers.length - m.got.length, ch = leftOf(P), g;
    var money = spent > P.target ? "已超過目標花費，評級會降低，但仍可繼續調查。" : "已花費 " + spent + "，目標為 " + P.target + " 以內。";
    if (ask === "accuse") g = accuseGuide(P), g.i = 3;
    else if (redo) g = { st: "may", tag: "指控不正確", title: "請重新檢查線索和筆記", sub: "系統不會告知錯誤的項目。" + (ch === 1 ? "只剩最後一次機會，" : "剩餘 " + ch + " 次機會，") + "確認問題後再提出指控。", i: 1, go: tab === "note" ? null : ["tab", "查看筆記", "note"] };
    else if (settled(P)) g = { st: "go", title: "筆記已完成，可以提出指控", sub: items(P) + "項全部正確才算破案，" + (ch === 1 ? "只剩最後一次機會" : "剩餘 " + ch + " 次機會") + "，送出前請再核對一次。", i: 3 };
    else if (tab === "note") g = { st: "may", title: noted() ? "繼續整理筆記" : "把線索記到格子裡", sub: "點選一下為 ✗ 排除，兩下為 ○ 確定，三下為 ？ 考慮，四下清除。", i: 1 };
    else if (tab === "file") g = { st: "may", title: "對照地圖和人物", sub: "點" + P.place.n + "、人物或物件，查看手上哪些線索提到它。", i: 2 };
    else if (o) g = { st: "go", tag: "下一步", title: "再點選一次即可取得線索 " + num(o.offerId), sub: "費用 " + o.cost + "。若不需要，請點選其他線索。", i: 0 };
    else if (!m.got.length) g = { st: "may", title: "請先取得 1 張線索", sub: "點選線索後，再點選一次即可取得。", i: 0, go: tab === "clue" ? null : ["tab", "查看線索", "clue"] };
    else if (!noted()) g = { st: "may", title: "把線索記到筆記", sub: "記下確定與可排除的內容，再決定是否取得下一張。", i: 1, go: ["tab", "開啟筆記", "note"] };
    else g = { st: "may", title: left ? "取得下一張線索，或對照檔案" : "已取得全部線索，開始推理", sub: left ? money : "綜合所有線索，必定能推理出答案。", i: left ? 0 : 2, go: ["tab", "查看檔案", "file"] };
    if (!g.tag) g.tag = "下一步";
    g.rail = ["線索", "筆記", "檔案", "指控"];
    return nowBarOld(g);
  }
  function purpleSolo(P) {
    var m = P.mine, s = S(), ch = leftOf(P), h = root(P);
    h += purpleGuide(P) + tourCard(P) + others(P);
    h += '<div class="my-stat"><span>已花費 <b>' + (P.budget - m.left) + "</b></span><span>目標 <b>" + P.target + "</b> 以內</span><span>剩餘機會 <b>" + ch + "／" + (P.chances || 3) + "</b></span>" + (P.limit && s.timerEndsAt ? '<span>剩餘 <b data-my-end="' + s.timerEndsAt + '">' + remain(s.timerEndsAt).t + "</b></span>" : "") + "</div>";
    if (ask === "accuse") return h + accuseForm(P) + "</div>";
    if (ask === "giveup") return h + '<div class="card"><b>直接查看解答？</b><div class="muted small-t">查看解答後，本案即視為未破案。</div><div class="row" style="margin-top:8px">' + btn("ask", "繼續調查", "", "") + btn("giveup", "查看解答", null, "bad") + "</div></div></div>";
    h += tabs([["clue", "線索"], ["note", "筆記"], ["file", "檔案"], ["rule", "規則"]]);
    if (tab === "note") syncReading(P);
    h += tab === "note" ? '<div class="my-reading">' + reader(P) + notesTab(P) + "</div>" : tab === "file" ? fileTab(P) : tab === "rule" ? rulesTab(P) : cluesTab(P);
    h += '<div class="stick-bar my-acc-go">' + btn("ask", "提出指控（" + (ch === 1 ? "最後一次機會" : "剩餘 " + ch + " 次機會") + "）", "accuse", "primary") + "</div>";
    return h + "<p>" + btn("ask", "放棄並查看解答", "giveup", "ghost small") + "</p></div>";
  }

  // ═════════ 各自調查 ═════════
  function oldSolo(P) {
    var m = P.mine, s = S(), h = root(P);
    if (P.step === "over") return h + ending(P) + solution(P) + "</div>";
    if (!m) return h + '<div class="head">所有玩家正在調查</div>' + others(P) + "</div>";
    h += '<div class="head">' + (m.out ? "指控機會已用完，以下為解答" : m.done === "-" ? "本案解答" : "破案，評級 " + m.done) + '</div><p class="muted">其他玩家仍在調查，請勿透露答案。</p>' + others(P);
    if (s.hostId === s.me) h += "<p>" + btn("wrap", "立即結算", null, "small") + "</p>";
    return h + solution(P) + "</div>";
  }
  V.mystery = {
    ownFinale: true, // 排名、案件解答由本遊戲自己的結果頁顯示
    cls: "myx-on",
    full: function (P) { return soloFull(P); },
    reset: function () { noteKey = null; notes = {}; tab = "clue"; pick = ""; sel = {}; ask = ""; key = ""; stage = ""; look = ""; picks = []; pay = {}; stepKey = ""; sheet = ""; wipe = false; seen0 = null; fresh = []; gid = ""; },
    view: function (P) {
      load(P); preload(P);
      var now = P.caseId + P.step + (P.mine ? P.mine.done : ""); // 破案、結算時捲回最上面，先看到評級
      if (now !== stage) { if (stage.indexOf(P.caseId) === 0) setTimeout(function () { window.scrollTo(0, 0); }, 0); stage = now; }
      if (P.step === "over" || (P.mine && P.mine.done)) tour = 0;
      var m = P.mine;
      if (m) {
        watchSolo(P);
        var k = m.wrong + "|" + m.done;
        if (k !== key) { if (key && m.wrong > Number(key.split("|")[0]) && !m.done) U().toast("指控不正確（第 " + m.wrong + " 次）" + (leftOf(P) === 1 ? "，只剩最後一次機會" : "，剩餘 " + leftOf(P) + " 次機會")), redo = true; key = k; ask = ""; }
      }
      if (!soloFull(P)) { sheet = ""; return playing(P) ? purpleSolo(P) : oldSolo(P); }
      return soloPage(P) + accuseHtml(P) + sheetHtml(P);
    },
    click: function (a, v) {
      var P = S().party, m = P.mine, ph = phone();
      if (a === "locate" || a === "cycle") {
        var list = readingList(P), pos = list.findIndex(function (c) { return c.id === reading; });
        if (!list.length) return;
        reading = a === "cycle" ? list[(pos + Number(v) + list.length) % list.length].id : v;
        tab = "note"; wipe = false; U().render(); return jumpNote();
      }
      if (a === "tab") { tab = v; if (v === "note" && known(P).length) jumpNote(); else if (ph) toMain(); }
      else if (a === "sheet") {
        if (v) { if (!sheet) back = document.activeElement && document.activeElement.id; sheet = v; U().render(); return focus("mydt"); }
        sheet = ""; U().render(); return back && focus(back);
      }
      else if (a === "tour") goTour(P, v);
      else if (a === "look") { look = look === v ? "" : v; if (!ph) { tab = "file"; var c = document.getElementById("my-cl"); if (c) c.scrollTop = 0; } }
      else if (a === "note") { notes[v] = NEXT[notes[v] || ""]; if (!notes[v]) delete notes[v]; redo = false; wipe = false; fresh = []; if (!ph) tab = "note"; if (P.fresh) freshNoted = P.fresh.join(); save(); }
      else if (a === "clear") { if (!wipe) wipe = true; else { notes = {}; wipe = false; save(); } }
      else if (a === "offer") { if (!ph) tab = "clue"; if (pick === v) { pick = ""; redo = false; if (ph) toMain(); return U().send("buy", { offer: v }); } pick = v; }
      else if (a === "ask") { ask = v; if (v === "accuse") { sheet = ""; back = document.activeElement && document.activeElement.id; U().render(); return focus("myat"); } if (!v && back) { U().render(); return focus(back); } }
      else if (a === "sel") { var i = v.indexOf(":"), k = v.slice(0, i); sel[k] = v.slice(i + 1); if (k === "who" && sel.why) { var p = P.people.filter(function (x) { return x.id === sel.who; })[0]; if (p.m.indexOf(sel.why) < 0) sel.why = ""; }
        if (sel.helper && !partners(P).some(function (x) { return x.id === sel.helper; })) sel.helper = ""; }
      else if (a === "accuse") return U().send("accuse", { who: sel.who, why: sel.why, what: sel.what, where: sel.where, helper: sel.helper || "" });
      else if (a === "giveup" || a === "wrap") { sheet = ""; return U().send(a); }
      U().render();
    },
  };

  document.addEventListener("keydown", function (e) { // Esc 關閉浮層，Tab 留在浮層裡
    var d = document.querySelector(".myx .dg"); if (!d || !(sheet || ask === "accuse")) return;
    if (e.key === "Escape") { e.preventDefault(); return V.mystery.click(sheet ? "sheet" : "ask", ""); }
    if (e.key !== "Tab") return;
    var f = [].filter.call(d.querySelectorAll("button,input"), function (x) { return !x.disabled && x.getClientRects().length; }), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  });
  var rt = 0, wasPh = null;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (window.MK_UI && document.querySelector(".myx.my-app")) { var p = phone(); if (p !== wasPh) { wasPh = p; } U().render(); } }, 80); });
})();

