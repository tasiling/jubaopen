// 娛樂聚寶盆：遊戲畫面（build.py 打包，原始碼在 src/）
MK_CSS("azulx","/* 花磚物語：白天石造工坊裡的彩繪玻璃。全部限制在 .azx 裡（body 上是 .azx-on），class 用 ax- 開頭；舊畫面用過 .az-，不要沿用。\n   比例尺 --u：手機以 390×664、電腦以 1280×720 為 1；文字另外有下限（輔助文字 13px、內文 15px），不跟著縮到太小。\n   電腦和手機的分界（寬 1000、高 560）要和 view.js 的 layout() 一致。圖片由 tools/azulx_art.py 產生，九宮格的切線照它輸出的尺寸寫。 */\n@font-face { font-family: \"AzxSerif\"; font-weight: 700; font-display: swap; src: url(\"azulx/fonts/serif-700.woff2?v=53eaab07\") format(\"woff2\"); }\n@font-face { font-family: \"AzxSerif\"; font-weight: 900; font-display: swap; src: url(\"azulx/fonts/serif-900.woff2?v=53eaab07\") format(\"woff2\"); }\nbody.azx-on { background: #2c1f14; padding: 0; }\nbody.azx-on.azx-light { background: #f1e2c6; }\nbody.azx-on::before, body.azx-on::after { display: none; }\nbody.azx-on #banner, body.azx-on #turnTip { display: none !important; }\nbody.azx-on #app { max-width: none; padding: 0; margin: 0; }\nbody.azx-on .update-bar { position: static; margin: 0; border-radius: 0; background: #fff3d6; border: 0; border-bottom: 1px solid #c9a25a; color: #3a2610; box-shadow: none; }\nbody.azx-on .update-bar .btn { background: #ffd23c; border-color: #b8860b; color: #3a2610; box-shadow: none; }\nbody.azx-on .toast { background: #fff8ea; border: 1px solid #c9a25a; border-radius: 6px; color: #3a2610; }\n\n.azx { --u: clamp(.88px, min(100vw / 390, 100dvh / 664), 1.62px);\n  --ink: #3a2610; --ink2: #4a3317; --line: #c9a25a; --paper: rgba(255, 249, 235, .2); --glass: blur(3px) brightness(1.12) saturate(1.1); --warn: #8f2a10; --lit: #ffbf1f;\n  --dark: #3a2610; --chip: #fff9eb; --dlg: rgba(255, 249, 235, .86); --tag: #6b5a48; --xb: #3a2610; --xi: #fff8ea; --rowbg: rgba(255, 255, 255, .6); --first: #ffe9a6; --focus: #1c5fb8; --good: #1f6b2c; --wallbg: rgba(201, 162, 90, .35);\n  --f13: max(13px, calc(var(--u) * 13)); --f15: max(15px, calc(var(--u) * 15)); --f17: max(16px, calc(var(--u) * 17));\n  --t: calc(var(--u) * 28); --gp: calc(var(--u) * 3);\n  --im-panel: url(\"azulx/img/fr-panel.webp?v=53eaab07\"); --im-pri: url(\"azulx/img/btn-pri.webp?v=53eaab07\"); --im-sec: url(\"azulx/img/btn-sec.webp?v=53eaab07\");\n  font-family: \"AzxSerif\", \"Noto Serif TC\", \"Songti TC\", \"PMingLiU\", serif; font-weight: 700; font-size: var(--f15); line-height: 1.35; color: var(--ink); -webkit-text-size-adjust: 100%; }\n@media (min-width: 1000px) and (min-height: 560px) { .azx { --u: clamp(.78px, min(100vw / 1280, 100dvh / 720), 1.75px); } }\n.azx *, .azx *::before, .azx *::after { box-sizing: border-box; }\n.azx h1, .azx h2, .azx h3, .azx h4, .azx p, .azx ul, .azx ol, .azx dl, .azx dd { margin: 0; padding: 0; font-size: inherit; font-weight: inherit; letter-spacing: 0; line-height: inherit; }\n.azx ul, .azx ol { list-style: none; }\n.azx button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; text-align: inherit; -webkit-appearance: none; appearance: none; }\n.azx button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }\n.azx img { display: block; }\n.azx b { font-weight: 900; }\n.azx em { font-style: normal; }\n\n/* ── 磁磚：五種顏色各有花紋（藍鳶尾、黃日出、紅花瓣、黑菱形、冰晶），cF 是先手標記 ── */\n.azx .ax-t { display: block; flex: none; width: var(--t); height: var(--t); background: center / 100% 100% no-repeat; }\n.azx .ax-t.c0, .azx .ax-w.c0::after { background-image: url(\"azulx/img/t0.webp?v=53eaab07\"); }\n.azx .ax-t.c1, .azx .ax-w.c1::after { background-image: url(\"azulx/img/t1.webp?v=53eaab07\"); }\n.azx .ax-t.c2, .azx .ax-w.c2::after { background-image: url(\"azulx/img/t2.webp?v=53eaab07\"); }\n.azx .ax-t.c3, .azx .ax-w.c3::after { background-image: url(\"azulx/img/t3.webp?v=53eaab07\"); }\n.azx .ax-t.c4, .azx .ax-w.c4::after { background-image: url(\"azulx/img/t4.webp?v=53eaab07\"); }\n.azx .ax-t.cF { background-image: url(\"azulx/img/mark.webp?v=53eaab07\"); }\n.azx .ax-t.ax-dim { opacity: .3; filter: grayscale(.7); }\n.azx .ax-t.ax-pick { transform: scale(1.1); filter: drop-shadow(0 0 calc(var(--u) * 3) #fff0a0) drop-shadow(0 0 calc(var(--u) * 2) #ffb300); }\n.azx .ax-t.ax-ghost { opacity: .5; }\n.azx .ax-t { transition: transform .15s, opacity .15s; }\n\n/* ── 外框（九宮格）：底色畫在框的下面，角落用圓角收在金線裡 ── */\n.azx .ax-pn { position: relative; background: var(--paper); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); border: solid transparent; border-width: calc(var(--u) * 10); border-radius: calc(var(--u) * 9); border-image: var(--im-panel) 66 / calc(var(--u) * 27) stretch; }\n.azx .ax-pn.ax-cur { box-shadow: 0 0 0 calc(var(--u) * 2) #ffc93a, 0 0 calc(var(--u) * 14) calc(var(--u) * 3) rgba(255, 190, 40, .85); }\n.azx .ax-fl { position: absolute; pointer-events: none; }\n\n/* ── 按鈕（左右兩端是花飾，中間隨文字伸縮）：ax-b1 主要、ax-b2 次要、ax-b3 小的文字按鈕 ── */\n.azx .ax-b { --bh: max(44px, calc(var(--u) * 46)); display: inline-flex; align-items: center; justify-content: center; height: var(--bh); min-width: calc(var(--bh) * 2.1); border: solid transparent; border-width: 0 calc(var(--bh) * .64); font-size: var(--f17); font-weight: 900; white-space: nowrap; color: var(--dark); flex: none; }\n.azx .ax-b2 { border-image: var(--im-sec) 0 78 fill / 0 calc(var(--bh) * .82) stretch; }\n.azx .ax-b1 { border-width: 0 calc(var(--bh) * .74); border-image: var(--im-pri) 0 100 fill / 0 calc(var(--bh) * .877) stretch; }\n.azx .ax-b1:active:not(:disabled) { border-image-source: url(\"azulx/img/btn-prs.webp?v=53eaab07\"); }\n.azx .ax-b2:active:not(:disabled) { filter: brightness(.94); }\n.azx .ax-b:disabled { cursor: default; color: #5a5046; }\n.azx .ax-b1:disabled { border-image-source: url(\"azulx/img/btn-dis.webp?v=53eaab07\"); }\n.azx .ax-b2:disabled { filter: grayscale(.8) brightness(.95); }\n.azx .ax-b3 { --bh: max(44px, calc(var(--u) * 44)); min-width: 0; border: 0; padding: 0 calc(var(--u) * 4); font-size: var(--f13); font-weight: 700; color: var(--ink2); text-decoration: underline; text-underline-offset: 3px; }\n\n/* ── 小牌子：第幾輪、倒數、選單、輪到誰、分數 ── */\n.azx .ax-chip, .azx .ax-turn, .azx .ax-sc { --bh: calc(var(--u) * 32); display: inline-flex; align-items: center; justify-content: center; gap: calc(var(--u) * 4); flex: none; height: var(--bh); padding: 0 calc(var(--bh) * .2); background: var(--chip); border: solid transparent; border-width: calc(var(--bh) * .2); border-radius: calc(var(--bh) * .24); border-image: var(--im-panel) 66 / calc(var(--bh) * .46) stretch; font-size: var(--f13); white-space: nowrap; }\n.azx .ax-chip b { font-size: var(--f15); }\n.azx .ax-ic { width: auto; height: calc(var(--u) * 22); flex: none; }\n.azx .ax-ck.ax-low { color: var(--warn); }\n.azx .ax-mn { position: relative; }\n.azx .ax-mn::after { content: \"\"; position: absolute; left: 50%; top: 50%; width: max(44px, 100%); height: 44px; transform: translate(-50%, -50%); }\n.azx .ax-turn { font-size: var(--f15); font-weight: 900; }\n.azx .ax-turn.ax-mine, .azx .ax-sc { background: linear-gradient(180deg, #ffe763, #ffc41f); color: var(--dark); }\n.azx .ax-turn { padding: 0 calc(var(--bh) * .42); }\n.azx .ax-sc { --bh: calc(var(--u) * 28); font-size: var(--f13); padding: 0 calc(var(--bh) * .3); }\n.azx .ax-sc b { font-size: var(--f17); }\n.azx .ax-tg { display: inline-block; padding: 0 calc(var(--u) * 7); border-radius: 99px; background: var(--tag); color: #fff8ea; font-size: var(--f13); font-weight: 700; line-height: 1.45; white-space: nowrap; }\n.azx .ax-tg.ax-of { background: #7b2f1c; }\n.azx .ax-tg.ax-fin { background: #8f2a10; }\n.azx .ax-hint { font-size: var(--f13); color: var(--ink); }\n.azx .ax-em { --eh: calc(var(--u) * 30); display: block; flex: none; width: calc(var(--eh) * var(--ew, .8)); height: var(--eh); object-fit: contain; object-position: center bottom; pointer-events: none; }\n.azx .ax-chev { display: block; flex: none; width: calc(var(--u) * 9); height: calc(var(--u) * 9); border: solid var(--ink); border-width: 0 2px 2px 0; transform: rotate(45deg) translate(-2px, -2px); }\n\n/* ── 工坊和中央 ── */\n.azx .ax-fac { position: relative; display: grid; grid-template-columns: repeat(2, var(--ft)); gap: calc(var(--u) * 2); place-content: center; width: var(--fd); height: var(--fd); border-radius: 50%; background: url(\"azulx/img/disc.webp?v=53eaab07\") center / 100% 100% no-repeat; flex: none; transition: box-shadow .15s; }\n.azx .ax-fac .ax-t { --t: var(--ft); }\n.azx .ax-fac.ax-empty { opacity: .55; }\n.azx .ax-fac.ax-sel, .azx .ax-ctr.ax-sel { box-shadow: 0 0 0 calc(var(--u) * 3) var(--lit), 0 0 calc(var(--u) * 14) calc(var(--u) * 4) rgba(255, 185, 30, .8); }\n.azx .ax-tb { position: relative; display: block; }\n/* 按在磁磚外側一點也算：四個角的磁磚各自往外多 9px，往裡只到一半的間隙，不會蓋到旁邊那塊 */\n.azx .ax-fac .ax-tb::after { content: \"\"; position: absolute; inset: -1px; }\n.azx .ax-fac > .ax-tb:nth-child(1)::after { top: -9px; left: -9px; }\n.azx .ax-fac > .ax-tb:nth-child(2)::after { top: -9px; right: -9px; }\n.azx .ax-fac > .ax-tb:nth-child(3)::after { bottom: -9px; left: -9px; }\n.azx .ax-fac > .ax-tb:nth-child(4)::after { bottom: -9px; right: -9px; }\n.azx .ax-cg { position: relative; display: block; flex: none; }\n.azx .ax-cg.ax-tb::after { content: \"\"; position: absolute; inset: calc(var(--u) * -7) calc(var(--u) * -4); }\n.azx .ax-x { position: absolute; right: calc(var(--u) * -8); bottom: calc(var(--u) * -6); min-width: 20px; padding: 0 3px; border-radius: 99px; background: var(--xb); color: var(--xi); font-size: 13px; line-height: 20px; text-align: center; box-shadow: 0 0 0 1.5px #fff3d0; }\n.azx .ax-none { font-size: var(--f13); color: var(--ink2); }\n.azx .ax-ci { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; }\n\n/* ── 板子：準備區靠右、牆 5×5、地板 ── */\n.azx .ax-bd { display: flex; justify-content: center; align-items: flex-start; gap: calc(var(--u) * 8); }\n.azx .ax-lines { display: grid; gap: var(--gp); padding-left: var(--gut, 0px); }\n.azx .ax-ln { position: relative; display: flex; justify-content: flex-end; gap: var(--gp); width: calc(var(--t) * 5 + var(--gp) * 4); height: var(--t); }\n.azx .ax-s { position: relative; display: block; flex: none; width: var(--t); height: var(--t); background: url(\"azulx/img/slot.webp?v=53eaab07\") center / 100% 100% no-repeat; transition: box-shadow .15s, opacity .15s; }\n.azx .ax-s .ax-t { position: absolute; inset: 0; width: 100%; height: 100%; }\n.azx button.ax-ln { margin-left: calc(var(--gut, 0px) * -1); padding-left: var(--gut, 0px); width: calc(var(--t) * 5 + var(--gp) * 4 + var(--gut, 0px)); }\n.azx button.ax-ln::before { content: \"\"; position: absolute; inset: calc(var(--gp) / -2) 0; }\n.azx .ax-ln.ax-ok .ax-s { box-shadow: 0 0 0 calc(var(--u) * 2) var(--lit), 0 0 calc(var(--u) * 8) calc(var(--u) * 2) rgba(255, 185, 30, .85); border-radius: calc(var(--t) * .14); }\n.azx .ax-ln.ax-no { cursor: default; }\n.azx .ax-ln.ax-no .ax-s { opacity: .38; }\n.azx .ax-why { position: absolute; left: 0; top: 50%; z-index: 2; transform: translateY(-50%); padding: 0 calc(var(--u) * 7); border-radius: 99px; background: #fff8ea; border: 1px solid var(--line); color: var(--dark); font-size: var(--f13); line-height: 1.5; white-space: nowrap; }\n.azx .ax-why.ax-drop { background: #8f2a10; border-color: #8f2a10; color: #fff8ea; }\n.azx .ax-wall { display: grid; grid-template-columns: repeat(5, var(--t)); gap: var(--gp); padding: var(--gp); margin: calc(var(--gp) * -1); border-radius: calc(var(--u) * 5); background: var(--wallbg); box-shadow: 0 0 0 1px var(--line); }\n.azx .ax-w { position: relative; display: block; width: var(--t); height: var(--t); background: url(\"azulx/img/wall.webp?v=53eaab07\") center / 100% 100% no-repeat; }\n.azx .ax-w::after { content: \"\"; position: absolute; inset: 0; background: center / 100% 100% no-repeat; opacity: .25; filter: saturate(.85) brightness(1.1); }\n.azx .ax-w.ax-set::after { opacity: 1; filter: none; }\n.azx .ax-floor { display: flex; justify-content: center; gap: calc(var(--u) * 4); }\n.azx .ax-fc { display: grid; justify-items: center; gap: calc(var(--u) * 1); }\n.azx .ax-fs { position: relative; display: block; width: var(--ft2, var(--t)); height: var(--ft2, var(--t)); background: url(\"azulx/img/floor.webp?v=53eaab07\") center / 100% 100% no-repeat; }\n.azx .ax-fs .ax-t { position: absolute; inset: 0; width: 100%; height: 100%; }\n.azx .ax-fc small { font-size: var(--f13); line-height: 1.2; color: var(--warn); font-weight: 900; }\n.azx .ax-wait { font-size: var(--f15); color: var(--ink2); }\n\n/* ── 整頁 ── */\n.azx.ax-app { position: relative; isolation: isolate; display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; padding: calc(var(--u) * 6) calc(var(--u) * 10) calc(var(--u) * 6); padding-left: max(calc(var(--u) * 10), env(safe-area-inset-left)); padding-right: max(calc(var(--u) * 10), env(safe-area-inset-right)); overflow: hidden; }\n.azx .ax-bg { position: absolute; inset: 0; z-index: -1; background: #f3e4c8 url(\"azulx/img/bg-phone.webp?v=53eaab07\") center / cover no-repeat; }\n.azx .ax-bg::after { content: \"\"; position: absolute; inset: 0; background: rgba(255, 248, 232, .28); }\n\n/* 手機：由上往下一欄，區塊之間留 8，其他玩家收成一列、點開再看 */\n.azx.ax-app.ph { --g: calc(var(--u) * 8); --fd: calc(var(--u) * 60); --ft: calc(var(--u) * 24); --t: calc(var(--u) * 28); --gut: calc(var(--u) * 34); gap: var(--g); align-items: center; }\n.azx.ax-app.ph > :not(.ax-bg) { width: min(100%, calc(var(--u) * 370)); }\n.azx.ax-app.ph .ax-top { display: flex; align-items: center; gap: calc(var(--u) * 6); height: calc(var(--u) * 44); }\n.azx.ax-app.ph .ax-title { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; justify-content: center; height: calc(var(--u) * 40); background: var(--paper); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); border: solid transparent; border-width: calc(var(--u) * 8); border-radius: calc(var(--u) * 8); border-image: var(--im-panel) 66 / calc(var(--u) * 20) stretch; font-size: max(20px, calc(var(--u) * 22)); font-weight: 900; letter-spacing: .1em; white-space: nowrap; }\n.azx.ax-app.ph .ax-title > span { margin-right: -.1em; }\n.azx.ax-app.ph .ax-mn { --bh: calc(var(--u) * 40); width: calc(var(--u) * 44); padding: 0; }\n.azx.ax-app.ph .ax-mn .ax-ic { height: calc(var(--u) * 16); }\n.azx.ax-app.ph .ax-now { display: flex; align-items: center; gap: calc(var(--u) * 8); min-height: calc(var(--u) * 36); }\n.azx.ax-app.ph .ax-now .ax-chip, .azx.ax-app.ph .ax-now .ax-turn { --bh: calc(var(--u) * 34); }\n.azx.ax-app.ph .ax-now .ax-hint { flex: 1; min-width: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; line-height: 1.4; }\n.azx.ax-app.ph .ax-main { display: flex; flex-direction: column; gap: var(--g); flex: 1 1 auto; }\n.azx.ax-app.ph .ax-mkt { display: flex; flex-direction: column; align-items: center; gap: var(--g); }\n.azx.ax-app.ph .ax-facs { display: flex; flex-wrap: wrap; justify-content: center; gap: calc(var(--u) * 6) calc(var(--u) * 10); width: calc(var(--fd) * var(--per) + var(--u) * 10 * (var(--per) - 1)); max-width: 100%; }\n.azx.ax-app.ph .ax-ctr { display: flex; align-items: center; gap: calc(var(--u) * 10); width: 100%; height: calc(var(--u) * 46); padding: 0 calc(var(--u) * 6); background: var(--paper); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); border: solid transparent; border-width: calc(var(--u) * 6); border-radius: calc(var(--u) * 8); border-image: var(--im-panel) 66 / calc(var(--u) * 20) stretch; }\n.azx.ax-app.ph .ax-cl { flex: none; font-size: var(--f15); font-weight: 900; }\n.azx.ax-app.ph .ax-ci { flex: 1; gap: calc(var(--u) * 14); flex-wrap: nowrap; justify-content: flex-start; }\n.azx.ax-app.ph .ax-ctr .ax-t { --t: calc(var(--u) * 28); }\n.azx.ax-app.ph .ax-opps { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: calc(var(--u) * 6); }\n.azx.ax-app.ph .ax-op { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 5); min-height: max(44px, calc(var(--u) * 44)); border-width: calc(var(--u) * 5); border-image-width: calc(var(--u) * 16); padding: 0 calc(var(--u) * 4); }\n.azx.ax-app.ph .ax-on { display: grid; justify-items: center; min-width: 0; line-height: 1.2; }\n.azx.ax-app.ph .ax-op .ax-nm { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--f15); }\n.azx.ax-app.ph .ax-op .ax-tg { line-height: 1.3; }\n.azx.ax-app.ph .ax-k3 .ax-op .ax-chev { display: none; }\n.azx.ax-app.ph .ax-op .ax-em { --eh: calc(var(--u) * 34); --ew: .7; margin: 0 calc(var(--u) * -3) 0 calc(var(--u) * -2); }\n.azx.ax-app.ph .ax-op .ax-sc, .azx.ax-dark.ax-app.ph .ax-op .ax-sc { height: auto; padding: 0; border: 0; background: none; color: #7a4b00; }\n.azx.ax-app.ph .ax-op .ax-sc > span { margin: 0; }\n.azx.ax-dark.ax-app.ph .ax-op .ax-sc { color: var(--gold); }\n.azx.ax-app.ph .ax-op .ax-sc b { font-size: max(17px, calc(var(--u) * 18)); color: inherit; }\n.azx.ax-app.ph .ax-me { display: flex; flex-direction: column; gap: calc(var(--u) * 7); padding: 0 calc(var(--u) * 2) calc(var(--u) * 1); }\n.azx.ax-app.ph .ax-me > .ax-fl { left: calc(var(--u) * -12); top: calc(var(--u) * -12); width: calc(var(--u) * 44); }\n.azx.ax-app.ph .ax-mh { display: flex; align-items: center; gap: calc(var(--u) * 6); height: calc(var(--u) * 30); padding-left: calc(var(--u) * 24); }\n.azx.ax-app.ph .ax-mh .ax-em { --eh: calc(var(--u) * 30); margin-right: calc(var(--u) * -2); }\n.azx.ax-app.ph .ax-mh h2 { font-size: max(17px, calc(var(--u) * 19)); font-weight: 900; letter-spacing: .06em; margin-right: auto; }\n.azx.ax-app.ph .ax-mh .ax-b3 { margin: -8px 0; }\n.azx.ax-app.ph .ax-me .ax-floor { --ft2: calc(var(--u) * 30); gap: calc(var(--u) * 6); }\n.azx.ax-app.ph .ax-acts { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 8); min-height: max(44px, calc(var(--u) * 44)); }\n.azx.ax-app.ph .ax-acts .ax-b { --bh: max(44px, calc(var(--u) * 44)); font-size: var(--f15); }\n.azx.ax-app.ph .ax-acts .ax-b1 { flex: 1 1 auto; border-width: 0 calc(var(--bh) * .6); }\n.azx.ax-app.ph .ax-acts .ax-b2 { border-width: 0 calc(var(--bh) * .56); min-width: 0; }\n\n/* 電腦：上面標題列、左邊工坊圍著中央、右邊我的板子、下面其他玩家 */\n@media (min-width: 1000px) and (min-height: 560px) {\n  .azx .ax-bg { background-image: url(\"azulx/img/bg-desk.webp?v=53eaab07\"); }\n}\n.azx.ax-app.dk { --fd: calc(var(--u) * 112); --ft: calc(var(--u) * 36); --t: calc(var(--u) * 46); --gp: calc(var(--u) * 4); --gut: calc(var(--u) * 14); --f13: max(13px, calc(var(--u) * 14)); --f15: max(15px, calc(var(--u) * 17)); --f17: max(16px, calc(var(--u) * 20));\n  height: 100vh; height: 100dvh; display: grid; grid-template-rows: calc(var(--u) * 54) minmax(0, 1fr) calc(var(--u) * 132); gap: calc(var(--u) * 8); justify-items: center; padding: calc(var(--u) * 6) calc(var(--u) * 16) calc(var(--u) * 8); }\n.azx.ax-app.dk > :not(.ax-bg) { width: min(100%, calc(var(--u) * 1248)); }\n.azx.ax-app.dk .ax-top { display: flex; align-items: center; gap: calc(var(--u) * 14); padding: 0 calc(var(--u) * 82); }\n.azx.ax-app.dk .ax-title { position: relative; flex: 0 0 calc(var(--u) * 500); display: flex; align-items: center; justify-content: center; height: calc(var(--u) * 52); background: var(--paper); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); border: solid transparent; border-width: calc(var(--u) * 10); border-radius: calc(var(--u) * 9); border-image: var(--im-panel) 66 / calc(var(--u) * 26) stretch; font-size: calc(var(--u) * 34); font-weight: 900; letter-spacing: .14em; }\n.azx.ax-app.dk .ax-title > span { margin-right: -.14em; }\n.azx.ax-app.dk .ax-stat { flex: 1; display: flex; align-items: center; justify-content: flex-end; gap: calc(var(--u) * 12); }\n.azx.ax-app.dk .ax-chip, .azx.ax-app.dk .ax-turn { --bh: calc(var(--u) * 40); }\n.azx.ax-app.dk .ax-turn { font-size: var(--f17); }\n.azx.ax-app.dk .ax-ic { height: calc(var(--u) * 24); }\n.azx.ax-app.dk .ax-mn .ax-ic { height: calc(var(--u) * 16); }\n.azx.ax-app.dk .ax-main { display: grid; grid-template-columns: minmax(0, 1fr) calc(var(--u) * 600); gap: calc(var(--u) * 14); align-items: center; padding: 0 calc(var(--u) * 82); min-height: 0; }\n.azx.ax-app.dk .ax-mkt { display: grid; justify-items: center; align-content: center; gap: calc(var(--u) * 6); min-height: 0; }\n.azx.ax-app.dk .ax-mkt .ax-hint { --bh: calc(var(--u) * 36); display: flex; align-items: center; justify-content: center; max-width: 100%; height: var(--bh); padding: 0 calc(var(--u) * 16); background: var(--chip); border: solid transparent; border-width: calc(var(--bh) * .2); border-radius: calc(var(--bh) * .24); border-image: var(--im-panel) 66 / calc(var(--bh) * .46) stretch; font-size: var(--f13); }\n.azx.ax-app.dk .ax-mkt .ax-hint > span { display: block; max-width: calc(var(--u) * 440); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.azx.ax-app.dk .ax-facs { position: relative; width: calc(var(--u) * 462); height: calc(var(--u) * 462); --r: calc(var(--u) * 175); }\n.azx.ax-app.dk .ax-facs.ax-f7 { --r: calc(var(--u) * 172); }\n.azx.ax-app.dk .ax-facs.ax-f5 { --r: calc(var(--u) * 168); }\n.azx.ax-app.dk .ax-fac { position: absolute; left: 50%; top: 50%; --a: calc(360deg / var(--n) * var(--i)); margin: calc(var(--fd) / -2) 0 0 calc(var(--fd) / -2); transform: rotate(var(--a)) translateY(calc(var(--r) * -1)) rotate(calc(var(--a) * -1)); }\n.azx.ax-app.dk .ax-ctr { position: absolute; left: 50%; top: 50%; display: grid; place-items: center; width: calc(var(--u) * 226); height: calc(var(--u) * 226); margin: calc(var(--u) * -113) 0 0 calc(var(--u) * -113); border-radius: 50%; background: url(\"azulx/img/disc.webp?v=53eaab07\") center / 100% 100% no-repeat; }\n.azx.ax-app.dk .ax-cl { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }\n.azx.ax-app.dk .ax-ci { display: grid; grid-template-columns: repeat(3, auto); gap: calc(var(--u) * 14) calc(var(--u) * 14); }\n.azx.ax-app.dk .ax-ctr .ax-t { --t: calc(var(--u) * 42); }\n.azx.ax-app.dk .ax-me { display: flex; flex-direction: column; gap: calc(var(--u) * 10); padding: calc(var(--u) * 4) calc(var(--u) * 12) calc(var(--u) * 6); }\n.azx.ax-app.dk .ax-me > .ax-fl { left: calc(var(--u) * -14); top: calc(var(--u) * -14); width: calc(var(--u) * 62); }\n.azx.ax-app.dk .ax-mh { display: flex; align-items: center; height: calc(var(--u) * 42); padding-left: calc(var(--u) * 46); }\n.azx.ax-app.dk .ax-mh .ax-em { --eh: calc(var(--u) * 40); margin-right: calc(var(--u) * 8); }\n.azx.ax-app.dk .ax-mh h2 { margin-right: auto; font-size: calc(var(--u) * 26); font-weight: 900; letter-spacing: .1em; }\n.azx.ax-app.dk .ax-mh .ax-sc { --bh: calc(var(--u) * 40); font-size: var(--f15); }\n.azx.ax-app.dk .ax-mh .ax-sc b { font-size: calc(var(--u) * 26); }\n.azx.ax-app.dk .ax-me .ax-bd { gap: calc(var(--u) * 18); }\n.azx.ax-app.dk .ax-me .ax-floor { --ft2: calc(var(--u) * 46); gap: calc(var(--u) * 8); margin-top: calc(var(--u) * 4); }\n.azx.ax-app.dk .ax-acts { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 10); min-height: max(44px, calc(var(--u) * 48)); }\n.azx.ax-app.dk .ax-acts .ax-b { --bh: max(44px, calc(var(--u) * 48)); }\n.azx.ax-app.dk .ax-acts .ax-b2 { font-size: var(--f15); }\n.azx.ax-app.dk .ax-acts .ax-b1 { font-size: max(16px, calc(var(--u) * 18)); }\n.azx.ax-app.dk .ax-acts .ax-wait { flex: 1; text-align: center; }\n.azx.ax-app.dk .ax-opps { display: flex; justify-content: center; gap: calc(var(--u) * 14); }\n.azx.ax-app.dk .ax-op { flex: 0 1 calc(var(--u) * 406); min-width: 0; display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 10); padding: 0 calc(var(--u) * 10) 0 calc(var(--u) * 64); }\n.azx.ax-app.dk .ax-op > .ax-emb { --eh: calc(var(--u) * 92); position: absolute; left: calc(var(--u) * 6); top: 50%; width: calc(var(--u) * 52); object-position: center; transform: translateY(-50%); }\n.azx.ax-app.dk .ax-oi { display: grid; grid-template-columns: auto auto; justify-content: start; justify-items: start; align-items: center; gap: calc(var(--u) * 5) calc(var(--u) * 6); min-width: 0; }\n.azx.ax-app.dk .ax-oi > .ax-on, .azx.ax-app.dk .ax-oi > .ax-fn { grid-column: 1 / -1; }\n.azx.ax-app.dk .ax-on { display: flex; align-items: center; gap: calc(var(--u) * 6); max-width: 100%; }\n.azx.ax-app.dk .ax-op .ax-nm { font-size: calc(var(--u) * 22); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.azx.ax-app.dk .ax-op .ax-sc { --bh: calc(var(--u) * 30); }\n.azx.ax-app.dk .ax-fn { font-size: var(--f13); color: var(--ink2); white-space: nowrap; }\n.azx .ax-mini { --t: calc(var(--u) * 17); --gp: calc(var(--u) * 2); --gut: 0px; gap: calc(var(--u) * 10); flex: none; }\n\n/* ── 浮層 ── */\n.azx.ax-layer { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; padding: 12px; }\n.azx .ax-veil { position: absolute; inset: 0; width: 100%; height: 100%; background: rgba(58, 38, 16, .5); animation: axFade .2s; }\n.azx .ax-dlg { display: grid; grid-template-rows: auto minmax(0, 1fr); width: min(calc(var(--u) * 560), 100%); max-height: min(88dvh, 820px); border-width: 14px; border-image-width: 30px; background: var(--dlg); box-shadow: 0 12px 34px rgba(58, 38, 16, .45); animation: axPop .2s ease-out; ; -webkit-backdrop-filter: blur(10px) saturate(1.1); backdrop-filter: blur(10px) saturate(1.1)}\n.azx.ax-layer.ph { place-items: end center; padding: 0; }\n.azx.ax-layer.ph .ax-dlg { width: min(100%, 620px); max-height: 86dvh; padding-bottom: max(6px, env(safe-area-inset-bottom)); animation: axUp .26s ease-out; }\n.azx .ax-dh { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2px 4px 8px 10px; }\n.azx .ax-dh h3 { font-size: max(19px, calc(var(--u) * 21)); font-weight: 900; letter-spacing: .06em; outline: none; }\n.azx .ax-xb { position: relative; width: 44px; height: 44px; flex: none; }\n.azx .ax-xb i::before, .azx .ax-xb i::after { content: \"\"; position: absolute; left: 12px; right: 12px; top: 21px; height: 2.5px; border-radius: 2px; background: var(--ink); transform: rotate(45deg); }\n.azx .ax-xb i::after { transform: rotate(-45deg); }\n.azx .ax-db { overflow: auto; padding: 0 10px 8px; font-size: var(--f15); line-height: 1.7; -webkit-overflow-scrolling: touch; }\n.azx .ax-row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 50px; padding: 4px 6px; border-top: 1px solid rgba(201, 162, 90, .6); font-size: var(--f15); }\n.azx .ax-row > span { flex: 1; }\n.azx .ax-row .ax-ic { width: 30px; height: 30px; object-fit: contain; }\n.azx .ax-row em { color: var(--ink2); font-size: var(--f13); }\n.azx .ax-ru h4 { margin: 12px 0 4px; font-size: var(--f17); font-weight: 900; }\n.azx .ax-ru h4:first-child { margin-top: 0; }\n.azx .ax-ru ol, .azx .ax-ru ul { padding-left: 1.4em; } .azx .ax-ru ol { list-style: decimal; } .azx .ax-ru ul { list-style: disc; }\n.azx .ax-ru li { margin: 4px 0; }\n.azx .ax-lg { padding-left: 0; } .azx .ax-lg li { padding: 6px 2px; border-top: 1px solid rgba(201, 162, 90, .5); }\n.azx .ax-da { display: flex; justify-content: center; gap: 12px; margin-top: 16px; }\n.azx .ax-od { display: grid; justify-items: center; gap: 12px; --t: min(34px, calc((100vw - 110px) / 10)); --gp: 3px; --gut: 0px; padding-bottom: 6px; }\n.azx .ax-oh { display: flex; align-items: center; flex-wrap: wrap; justify-content: center; gap: 8px; }\n.azx .ax-oh small { font-size: var(--f13); color: var(--ink2); }\n.azx .ax-od .ax-floor { --ft2: 34px; }\n\n/* ── 開場、最後排名（暫時的版面）── */\n.azx.ax-app.ax-intro { display: grid; place-items: center; height: auto; min-height: 100dvh; grid-template-rows: none; }\n.azx.ax-app.ax-intro > .ax-mn { position: absolute; right: 12px; top: 10px; width: auto; }\n/* 開場：面板固定寬度置中，選單在面板上方，不壓到面板 */\n.azx.ax-app.ax-intro { padding-top: 64px; padding-bottom: 20px; }\n.azx.ax-app.ax-intro > .ax-in { width: min(100%, 560px); }\n.azx.ax-app.ax-intro .ax-wr h1 { font-size: max(28px, calc(var(--u) * 32)); text-shadow: 0 1px 3px rgba(0, 0, 0, .55); }\n.azx.ax-app.ax-intro .ax-row5 { --t: 40px; }\n.azx .ax-in { display: grid; justify-items: center; gap: calc(var(--u) * 12); width: min(100%, 520px); padding: calc(var(--u) * 14) calc(var(--u) * 12); text-align: center; }\n.azx .ax-wr { position: relative; display: grid; place-items: center; }\n.azx .ax-wr img { width: min(72vw, 300px); height: auto; }\n.azx .ax-wr h1 { position: absolute; font-size: max(26px, calc(var(--u) * 30)); font-weight: 900; letter-spacing: .1em; }\n.azx .ax-row5 { display: flex; gap: 8px; --t: 36px; }\n.azx .ax-q { font-size: var(--f17); } .azx .ax-wn, .azx .ax-cdn { font-size: var(--f15); color: var(--ink2); }\n.azx .ax-rdy { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 14px; } .azx .ax-rdy li { display: grid; } .azx .ax-rdy small { font-size: var(--f13); color: var(--ink2); } .azx .ax-rdy .ax-okk small { color: var(--good); }\n.azx .ax-ft { display: flex; gap: 18px; } .azx .ax-ft button { min-height: 44px; padding: 0 8px; text-decoration: underline; text-underline-offset: 3px; font-size: var(--f15); }\n.azx .ax-oh .ax-em { --eh: 36px; }\n\n/* ── 最後一輪、飛行中的磁磚 ── */\n.azx .ax-rd.ax-lastr { color: var(--warn); font-weight: 900; box-shadow: 0 0 calc(var(--u) * 10) rgba(255, 120, 60, .45); }\n.azx.ax-fx { position: fixed; inset: 0; z-index: 80; pointer-events: none; }\n.azx.ax-fx .ax-t { position: fixed; filter: drop-shadow(0 3px 4px rgba(0, 0, 0, .35)); }\n\n/* ── 這一輪結束 ── */\n.azx .ax-rn5 { display: grid; place-items: center; flex: none; width: calc(var(--t) * .95); height: calc(var(--t) * .78); margin-right: auto; border-radius: 99px; background: var(--chip); box-shadow: 0 0 0 1px var(--line); font-size: var(--f13); font-weight: 900; line-height: 1; }\n.azx .ax-sbd .ax-ln { width: calc(var(--t) * 5.95 + var(--gp) * 5); }\n.azx .ax-ln.ax-done .ax-s { box-shadow: 0 0 0 calc(var(--u) * 2) var(--lit), 0 0 calc(var(--u) * 8) rgba(255, 185, 30, .7); border-radius: calc(var(--t) * .14); }\n.azx .ax-w.ax-new { box-shadow: 0 0 0 calc(var(--u) * 2) var(--lit), 0 0 calc(var(--u) * 10) calc(var(--u) * 2) rgba(255, 185, 30, .8); border-radius: calc(var(--t) * .12); z-index: 1; }\n.azx .ax-gt { position: absolute; z-index: 2; right: -38%; top: -34%; min-width: 30px; padding: 0 5px; border-radius: 6px; background: linear-gradient(180deg, #ffe763, #ffc41f); box-shadow: 0 0 0 1px #8a5a00; color: #3a2610; font-size: 13px; font-weight: 900; line-height: 20px; text-align: center; white-space: nowrap; }\n.azx .ax-sh { display: flex; align-items: center; justify-content: center; }\n.azx .ax-sh > span { --bh: calc(var(--u) * 30); display: inline-flex; align-items: center; gap: .3em; height: var(--bh); padding: 0 calc(var(--u) * 18); border-radius: 99px; background: var(--chip); box-shadow: 0 0 0 1px var(--line); font-size: var(--f15); font-weight: 900; }\n.azx .ax-neg { color: var(--warn); }\n.azx .ax-fc.ax-hit .ax-fs { box-shadow: 0 0 0 calc(var(--u) * 2) #e0603a; border-radius: calc(var(--t) * .12); }\n.azx .ax-sban { display: flex; justify-content: center; outline: none; }\n.azx .ax-sban > span { --bh: calc(var(--u) * 42); display: inline-flex; align-items: center; height: var(--bh); padding: 0 calc(var(--u) * 30); border-radius: calc(var(--u) * 8); background: var(--chip); box-shadow: 0 0 0 1px var(--line); font-size: max(20px, calc(var(--u) * 24)); font-weight: 900; letter-spacing: .1em; }\n.azx .ax-sscore { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 8); }\n.azx .ax-sscore .ax-big { --bh: calc(var(--u) * 38); font-size: var(--f15); }\n.azx .ax-sscore .ax-big b { font-size: max(20px, calc(var(--u) * 24)); }\n.azx .ax-sscore .ax-gold { background: linear-gradient(180deg, #ffe763, #ffc41f); color: var(--dark); }\n.azx .ax-sscore .ax-dlt { --bh: calc(var(--u) * 32); }\n.azx .ax-sscore .ax-dlt b { font-size: var(--f17); color: #1f6b2c; }\n.azx .ax-sscore .ax-dlt.ax-neg b { color: var(--warn); }\n.azx .ax-arr { position: relative; display: block; flex: none; width: calc(var(--u) * 22); height: 2px; background: var(--ink); }\n.azx .ax-arr::after { content: \"\"; position: absolute; right: 0; top: 50%; width: calc(var(--u) * 8); height: calc(var(--u) * 8); border: solid var(--ink); border-width: 2px 2px 0 0; transform: translateY(-50%) rotate(45deg); }\n.azx .ax-tot { display: grid; gap: calc(var(--u) * 2); padding: calc(var(--u) * 6) calc(var(--u) * 14); }\n.azx .ax-tot > div { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-height: calc(var(--u) * 26); padding: calc(var(--u) * 2) 0; border-bottom: 1px solid rgba(201, 162, 90, .45); }\n.azx .ax-tot dt { font-size: var(--f15); }\n.azx .ax-tot dd { margin: 0; font-size: var(--f17); font-weight: 900; }\n.azx .ax-tot dd small { font-size: var(--f13); font-weight: 700; color: var(--ink2); margin-right: .4em; }\n.azx .ax-tot .ax-all { border-bottom: 0; margin-top: calc(var(--u) * 2); padding: calc(var(--u) * 4) calc(var(--u) * 10); border-radius: calc(var(--u) * 8); background: var(--first); }\n.azx .ax-tot .ax-all dt, .azx .ax-tot .ax-all dd { font-size: max(17px, calc(var(--u) * 19)); font-weight: 900; }\n.azx .ax-clamp { font-size: var(--f13); color: var(--ink2); }\n.azx .ax-oth { display: flex; flex-wrap: wrap; justify-content: center; gap: calc(var(--u) * 4) calc(var(--u) * 14); }\n.azx .ax-oth li { display: flex; align-items: center; gap: calc(var(--u) * 4); font-size: var(--f13); }\n.azx .ax-oth .ax-em { --eh: calc(var(--u) * 24); --ew: .7; }\n.azx .ax-oth .ax-nm { font-size: var(--f15); }\n.azx .ax-oth .ax-dv { font-weight: 900; font-size: var(--f15); }\n.azx .ax-oth small { color: var(--ink2); font-size: var(--f13); }\n.azx .ax-sft { display: grid; justify-items: center; gap: calc(var(--u) * 6); }\n.azx .ax-nxt { font-size: var(--f13); color: var(--ink2); text-align: center; }\n.azx .ax-sft .ax-b1 { min-width: min(100%, calc(var(--u) * 260)); }\n/* 手機：由上往下 */\n.azx.ax-app.ph.ax-sum { overflow: visible; }\n.azx.ax-app.ph.ax-sum .ax-main { gap: calc(var(--u) * 6); }\n.azx.ax-app.ph.ax-sum { gap: calc(var(--u) * 6); }\n.azx.ax-app.ph .ax-sban > span { --bh: calc(var(--u) * 38); font-size: max(19px, calc(var(--u) * 22)); }\n.azx.ax-app.ph .ax-sscore .ax-big { --bh: calc(var(--u) * 36); }\n.azx.ax-app.ph .ax-oth small { display: none; }\n.azx.ax-app.ph .ax-sum .ax-tot > div, .azx.ax-app.ph.ax-sum .ax-tot > div { min-height: calc(var(--u) * 22); padding: 0; }\n.azx.ax-app.ph.ax-sum .ax-tot .ax-all { padding: calc(var(--u) * 2) calc(var(--u) * 10); }\n.azx.ax-app.ph .ax-sfl .ax-sh > span { --bh: calc(var(--u) * 26); }\n.azx.ax-app.ph .ax-sme { display: grid; gap: calc(var(--u) * 6); padding: 0 calc(var(--u) * 2) calc(var(--u) * 2); }\n.azx.ax-app.ph .ax-sme > .ax-fl { left: calc(var(--u) * -12); top: calc(var(--u) * -12); width: calc(var(--u) * 44); }\n.azx.ax-app.ph .ax-sme .ax-mh { display: flex; align-items: center; gap: calc(var(--u) * 6); height: calc(var(--u) * 26); padding-left: calc(var(--u) * 24); }\n.azx.ax-app.ph .ax-sme .ax-mh .ax-em { --eh: calc(var(--u) * 26); }\n.azx.ax-app.ph .ax-sme h2 { font-size: max(17px, calc(var(--u) * 18)); font-weight: 900; letter-spacing: .06em; }\n.azx.ax-app.ph .ax-sbd { --t: calc(var(--u) * 27); --gut: 0px; gap: calc(var(--u) * 10); }\n.azx.ax-app.ph .ax-sfl { display: grid; gap: calc(var(--u) * 4); padding: calc(var(--u) * 2) 0; border-width: calc(var(--u) * 6); }\n.azx.ax-app.ph .ax-sfl .ax-floor { --ft2: calc(var(--u) * 27); gap: calc(var(--u) * 6); }\n.azx.ax-app.ph .ax-sum .ax-tot, .azx.ax-app.ph.ax-sum .ax-tot { border-width: calc(var(--u) * 6); }\n.azx.ax-app.ph.ax-sum .ax-sft .ax-b1 { --bh: max(44px, calc(var(--u) * 46)); }\n/* 電腦：左邊是板子和地板，右邊是分數、合計、其他玩家 */\n.azx.ax-app.dk.ax-sum .ax-main { grid-template-columns: minmax(0, 1fr) calc(var(--u) * 470); align-items: stretch; gap: calc(var(--u) * 18); }\n.azx.ax-app.dk .ax-sl { display: grid; align-content: center; gap: calc(var(--u) * 12); min-height: 0; }\n.azx.ax-app.dk .ax-sme { display: grid; gap: calc(var(--u) * 8); padding: calc(var(--u) * 4) calc(var(--u) * 14) calc(var(--u) * 10); }\n.azx.ax-app.dk .ax-sme > .ax-fl { left: calc(var(--u) * -14); top: calc(var(--u) * -14); width: calc(var(--u) * 62); }\n.azx.ax-app.dk .ax-sme .ax-mh { display: flex; align-items: center; gap: calc(var(--u) * 8); height: calc(var(--u) * 40); padding-left: calc(var(--u) * 46); }\n.azx.ax-app.dk .ax-sme .ax-mh .ax-em { --eh: calc(var(--u) * 38); }\n.azx.ax-app.dk .ax-sme h2 { font-size: calc(var(--u) * 24); font-weight: 900; letter-spacing: .1em; }\n.azx.ax-app.dk .ax-sbd { --t: calc(var(--u) * 44); --gut: 0px; gap: calc(var(--u) * 22); }\n.azx.ax-app.dk .ax-sfl { display: grid; gap: calc(var(--u) * 8); padding: calc(var(--u) * 6) 0; }\n.azx.ax-app.dk .ax-sfl .ax-floor { --ft2: calc(var(--u) * 44); gap: calc(var(--u) * 8); }\n.azx.ax-app.dk .ax-sr { display: grid; align-content: center; gap: calc(var(--u) * 16); padding: calc(var(--u) * 16) calc(var(--u) * 18); }\n.azx.ax-app.dk .ax-sr .ax-tot { padding: 0; }\n.azx.ax-app.dk .ax-sr .ax-oth { justify-content: flex-start; }\n.azx.ax-app.dk.ax-sum .ax-sft .ax-b1 { --bh: max(44px, calc(var(--u) * 50)); }\n\n/* ── 遊戲結束：排名、我的最後加分 ── */\n.azx.ax-app.ax-end { height: auto; min-height: 100vh; min-height: 100dvh; overflow: visible; }\n.azx.ax-app.ax-end .ax-main { display: grid; gap: calc(var(--u) * 12); align-content: start; }\n.azx .ax-res { display: grid; justify-items: center; gap: calc(var(--u) * 10); padding: calc(var(--u) * 12) calc(var(--u) * 10) calc(var(--u) * 14); text-align: center; }\n.azx .ax-res h2 { font-size: max(22px, calc(var(--u) * 26)); font-weight: 900; letter-spacing: .04em; outline: none; }\n.azx .ax-sub { font-size: var(--f15); color: var(--ink2); }\n.azx .ax-medal { width: calc(var(--u) * 96); height: auto; margin-bottom: calc(var(--u) * -4); }\n.azx .ax-rank { display: grid; gap: calc(var(--u) * 8); width: 100%; }\n.azx .ax-rank li { display: flex; align-items: center; gap: calc(var(--u) * 8); min-height: calc(var(--u) * 56); padding: calc(var(--u) * 6) calc(var(--u) * 10); border-radius: calc(var(--u) * 8); background: var(--rowbg); box-shadow: 0 0 0 1px var(--line); text-align: left; }\n.azx .ax-rank .ax-fst { background: var(--first); box-shadow: 0 0 0 calc(var(--u) * 2) var(--lit); }\n.azx .ax-rank .ax-mine .ax-nm { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 2px; }\n.azx .ax-plc { display: grid; place-items: center; flex: none; width: calc(var(--u) * 30); height: calc(var(--u) * 30); border-radius: 50%; background: var(--chip); box-shadow: 0 0 0 1px var(--line); font-size: var(--f17); font-weight: 900; }\n.azx .ax-fst .ax-plc { background: linear-gradient(180deg, #ffe763, #ffc41f); color: #3a2610; }\n.azx .ax-rank .ax-em { --eh: calc(var(--u) * 40); --ew: .7; }\n.azx .ax-rnm { flex: 1; display: grid; gap: 2px; min-width: 0; }\n.azx.ax-app .ax-rnm .ax-on { display: flex; flex-wrap: wrap; align-items: center; justify-items: start; gap: 4px 6px; line-height: 1.3; }\n.azx .ax-rnm .ax-nm { font-size: var(--f17); }\n.azx .ax-rnm small { font-size: var(--f13); color: var(--ink2); }\n.azx .ax-rank .ax-sc { --bh: calc(var(--u) * 34); font-size: var(--f13); }\n.azx .ax-rank .ax-sc b { font-size: max(18px, calc(var(--u) * 20)); }\n.azx .ax-note { font-size: var(--f13); color: var(--ink2); }\n.azx .ax-res .ax-da { margin-top: calc(var(--u) * 4); flex-wrap: wrap; }\n.azx .ax-bon { display: grid; justify-items: center; gap: calc(var(--u) * 10); padding: calc(var(--u) * 10) calc(var(--u) * 10) calc(var(--u) * 12); }\n.azx .ax-bwall { --t: calc(var(--u) * 30); }\n.azx .ax-w.ax-bon { box-shadow: 0 0 0 calc(var(--u) * 2) var(--lit), 0 0 calc(var(--u) * 8) rgba(255, 185, 30, .7); border-radius: calc(var(--t) * .12); }\n.azx .ax-bon .ax-tot { width: 100%; padding: 0 calc(var(--u) * 4); }\n.azx.ax-app.ph.ax-end .ax-main > * { width: 100%; }\n.azx.ax-app.dk.ax-end { display: grid; grid-template-rows: calc(var(--u) * 54) auto; align-content: start; }\n.azx.ax-app.dk.ax-end .ax-main { grid-template-columns: minmax(0, calc(var(--u) * 640)) calc(var(--u) * 420); justify-content: center; align-items: start; gap: calc(var(--u) * 20); padding: calc(var(--u) * 10) 0 calc(var(--u) * 20); }\n.azx.ax-app.dk .ax-bwall { --t: calc(var(--u) * 40); }\n\n/* ── 深色版（預設）：琥珀暮色的石造工坊。根元素加 ax-dark；選單可以切回淺色（view.js 存在這台裝置上）。\n   按鈕、黃色牌子、磁磚都是同一套圖，字維持深色；準備區和地板的空格先把淺色圖壓暗，等深色素材補上再換 ── */\n.azx.ax-dark { --glass: blur(2.5px) brightness(.84) saturate(1.3); --ink: #fbf0d8; --ink2: #e0cba4; --paper: rgba(30, 20, 12, .1); --warn: #ffb49c; --chip: #2e2014; --dlg: rgba(34, 23, 14, .84); --tag: #7a6248; --xb: #fff3d0; --xi: #3a2610; --rowbg: rgba(255, 240, 210, .08); --first: rgba(255, 196, 40, .24); --focus: #9cc7ff; --good: #9be3a8; --wallbg: rgba(201, 162, 90, .28); }\n.azx.ax-dark .ax-bg { background-color: #2c1f14; background-image: url(\"azulx/img/bg-phone-dark.webp?v=53eaab07\"); }\n.azx.ax-dark .ax-bg::after { background: none; }\n@media (min-width: 1000px) and (min-height: 560px) { .azx.ax-dark .ax-bg { background-image: url(\"azulx/img/bg-desk-dark.webp?v=53eaab07\"); } }\n/* 深色素材（tools/azulx_art.py 的 04_dark）：九宮格的切線照輸出的尺寸寫——d-pri 360×127 兩端花飾 92、d-sec 330×97 角 28、d-chip／d-chipg 330×99 尖角 44、\n   d-bar 330×53 兩端花 56、d-pill 260×88 圓頭 44、d-title 1100×133 兩端百合 280 */\n.azx.ax-dark { --im-dpri: url(\"azulx/img/d-pri.webp?v=53eaab07\"); --im-dsec: url(\"azulx/img/d-sec.webp?v=53eaab07\"); --im-dchip: url(\"azulx/img/d-chip.webp?v=53eaab07\"); --im-dchipg: url(\"azulx/img/d-chipg.webp?v=53eaab07\"); --gold: #ffd56b; }\n.azx.ax-dark .ax-s { background-image: url(\"azulx/img/d-slot.webp?v=53eaab07\"); }\n.azx.ax-dark .ax-fs { background-image: url(\"azulx/img/d-floor.webp?v=53eaab07\"); }\n.azx.ax-dark .ax-w { background-image: url(\"azulx/img/d-wall.webp?v=53eaab07\"); }\n.azx.ax-dark .ax-w::after { opacity: .3; filter: saturate(.8) brightness(1.15); }\n.azx.ax-dark .ax-w.ax-set::after { opacity: 1; filter: none; }\n.azx.ax-dark .ax-wall { background: rgba(20, 13, 7, .55); }\n.azx.ax-dark .ax-fac { background-image: url(\"azulx/img/d-disc.webp?v=53eaab07\"); }\n.azx.ax-dark.ax-app.dk .ax-ctr { background-image: url(\"azulx/img/d-ctr.webp?v=53eaab07\"); }\n/* 牌子：第幾輪、倒數、分數用深色六角；輪到你用亮金六角；選單用深色八角 */\n.azx.ax-dark .ax-chip, .azx.ax-dark .ax-turn, .azx.ax-dark .ax-sc { background: none; border-radius: 0; padding: 0 calc(var(--bh) * .08); border-width: 0 calc(var(--bh) * .44); border-image: var(--im-dchip) 0 44 fill / 0 calc(var(--bh) * .444) stretch; color: var(--ink); }\n.azx.ax-dark .ax-turn.ax-mine { border-image-source: var(--im-dchipg); color: var(--dark); }\n.azx.ax-dark .ax-sc b { color: var(--gold); }\n.azx.ax-dark .ax-mn { border-width: 0 calc(var(--bh) * .29); border-image: var(--im-dsec) 0 28 fill / 0 calc(var(--bh) * .289) stretch; }\n.azx.ax-dark.ax-app.ph .ax-mn { padding: 0; }\n.azx.ax-dark .ax-ck.ax-low { color: #ffb49c; }\n/* 提示：兩端有金色小花的橫條 */\n.azx.ax-dark.ax-app.dk .ax-mkt .ax-hint { background: none; border-radius: 0; padding: 0 calc(var(--u) * 6); border-width: 0 calc(var(--bh) * 1.06); border-image: url(\"azulx/img/d-bar.webp?v=53eaab07\") 0 56 fill / 0 calc(var(--bh) * 1.057) stretch; }\n/* 「電腦」標籤：深色膠囊 */\n.azx.ax-dark .ax-tg:not(.ax-of):not(.ax-fin) { background: none; border-radius: 0; padding: 0 calc(var(--u) * 1); border: solid transparent; border-width: 0 .72em; border-image: url(\"azulx/img/d-pill.webp?v=53eaab07\") 0 44 fill / 0 .73em stretch; color: var(--ink); }\n/* 按鈕：主要按鈕是兩端有花的琥珀八角，次要按鈕是深色八角 */\n.azx.ax-dark .ax-b1 { border-width: 0 calc(var(--bh) * .72); border-image: var(--im-dpri) 0 92 fill / 0 calc(var(--bh) * .724) stretch; color: var(--dark); }\n.azx.ax-dark .ax-b1:active:not(:disabled) { border-image-source: url(\"azulx/img/d-prs.webp?v=53eaab07\"); color: #fff3d0; }\n.azx.ax-dark .ax-b1:disabled { border-image-source: url(\"azulx/img/d-dis.webp?v=53eaab07\"); color: #f3e8d6; }\n.azx.ax-dark .ax-b2 { padding: 0 calc(var(--bh) * .3); border-width: 0 calc(var(--bh) * .29); border-image: var(--im-dsec) 0 28 fill / 0 calc(var(--bh) * .289) stretch; color: var(--ink); }\n.azx.ax-dark .ax-b2:disabled { filter: none; color: #a8977c; }\n.azx.ax-dark.ax-app.ph .ax-acts .ax-b1 { border-width: 0 calc(var(--bh) * .72); }\n.azx.ax-dark.ax-app.ph .ax-acts .ax-b2 { border-width: 0 calc(var(--bh) * .29); padding: 0 calc(var(--bh) * .4); }\n/* 標題：兩端是彩繪玻璃百合的橫幅 */\n.azx.ax-dark.ax-app .ax-title { --th: calc(var(--u) * 52); height: var(--th); background: none; border-radius: 0; border-width: 0 calc(var(--th) * 2.1); border-image: url(\"azulx/img/d-title.webp?v=53eaab07\") 0 280 fill / 0 calc(var(--th) * 2.105) stretch; color: var(--ink); text-shadow: 0 1px 2px rgba(0, 0, 0, .6); }\n.azx.ax-dark.ax-app.ph .ax-title { --th: calc(var(--u) * 38); flex: 0 0 auto; padding: 0 calc(var(--u) * 4); font-size: max(18px, calc(var(--u) * 21)); letter-spacing: .04em; border-width: 0 calc(var(--th) * 1.9); border-image: url(\"azulx/img/d-title.webp?v=53eaab07\") 0 280 fill / 0 calc(var(--th) * 1.9) stretch; }\n.azx.ax-dark.ax-app.ph .ax-title > span { margin-right: -.04em; }\n.azx.ax-dark.ax-app.ph .ax-top { justify-content: space-between; }\n.azx.ax-dark .ax-x { box-shadow: 0 0 0 1.5px #3a2610; }\n.azx.ax-dark .ax-veil { background: rgba(12, 7, 3, .62); }\n.azx.ax-dark .ax-dlg { box-shadow: 0 12px 34px rgba(0, 0, 0, .6); }\n.azx.ax-dark .ax-xb i::before, .azx.ax-dark .ax-xb i::after { background: var(--ink); }\n\n/* 這一輪結束、遊戲結束：橫幅和名次用深色素材 */\n.azx.ax-dark .ax-sban > span { background: none; box-shadow: none; border-radius: 0; padding: 0 calc(var(--u) * 6); border: solid transparent; border-width: 0 calc(var(--bh) * .72); border-image: var(--im-dpri) 0 92 fill / 0 calc(var(--bh) * .724) stretch; color: var(--dark); }\n.azx.ax-dark .ax-sh > span { background: none; box-shadow: none; border-radius: 0; padding: 0 calc(var(--u) * 4); border: solid transparent; border-width: 0 calc(var(--bh) * 1.06); border-image: url(\"azulx/img/d-bar.webp?v=53eaab07\") 0 56 fill / 0 calc(var(--bh) * 1.057) stretch; }\n.azx.ax-dark .ax-rn5 { background: none; box-shadow: none; border-radius: 0; border: solid transparent; border-width: 0 calc(var(--t) * .14); border-image: url(\"azulx/img/d-rowno.webp?v=53eaab07\") 0 26 fill / 0 calc(var(--t) * .16) stretch; color: var(--gold); }\n.azx.ax-dark .ax-plc { box-shadow: 0 0 0 1px var(--gold); color: var(--gold); }\n.azx.ax-dark .ax-fst .ax-plc { color: #3a2610; }\n.azx.ax-dark .ax-gt { width: auto; min-width: 34px; padding: 0 9px; background: none; box-shadow: none; border-radius: 0; border: solid transparent; border-width: 0 9px; border-image: url(\"azulx/img/d-tag.webp?v=53eaab07\") 0 34 fill / 0 10px stretch; padding: 0 2px; }\n.azx.ax-dark .ax-sscore .ax-gold { background: none; border-image-source: var(--im-dchipg); color: var(--dark); }\n.azx.ax-dark .ax-sscore .ax-gold b { color: var(--dark); }\n.azx.ax-dark .ax-sscore .ax-dlt b { color: #9be3a8; }\n.azx.ax-dark .ax-tot .ax-all { background: rgba(255, 196, 40, .16); box-shadow: 0 0 0 1px rgba(255, 213, 107, .55); }\n.azx.ax-dark .ax-tot .ax-all dd { color: var(--gold); }\n.azx.ax-dark .ax-rank .ax-fst small { color: var(--ink); }\n\n@keyframes axFade { from { opacity: 0; } }\n@keyframes axPop { from { opacity: 0; transform: scale(.96); } }\n@keyframes axUp { from { transform: translateY(40px); opacity: 0; } }\n@media (prefers-reduced-motion: reduce) { .azx *, .azx *::before, .azx *::after { animation: none !important; transition: none !important; } }\n/* 最後幾輪上方會多一條 38px 的提示條（src/endgame-ui.js 的 #egBar，body 掛 eg-active）：整頁高度和比例尺都扣掉那一條 */\nbody.eg-active .azx.ax-app { min-height: calc(100dvh - 38px); }\nbody.eg-active .azx.ax-app.dk { height: calc(100dvh - 38px); }\nbody.eg-active .azx { --u: clamp(.88px, min(100vw / 390, (100dvh - 38px) / 664), 1.62px); }\n@media (min-width: 1000px) and (min-height: 560px) { body.eg-active .azx { --u: clamp(.78px, min(100vw / 1280, (100dvh - 38px) / 720), 1.75px); } }\n/* 玩家選了別款遊戲的頭像：圓形金邊，高度和徽記一樣 */\n.azx img.ax-em.av0 { box-sizing: border-box; width: var(--eh); height: var(--eh); object-fit: cover; object-position: center; border-radius: 50%; border: 2px solid #c79a55; box-shadow: 0 0 0 1px rgba(20,26,30,.8); }\n.azx.ax-app.dk .ax-op > img.ax-em.av0 { width: calc(var(--u) * 54); height: calc(var(--u) * 54); }\n");
// 花磚物語：遊戲畫面（白天石造工坊裡的彩繪玻璃）。主程式 app.js 透過 MK_VIEWS.azul 呼叫，從開場到最後排名整頁都由這裡畫
// 規則和電腦玩家在 src/azul.js，這裡只讀資料、送出 take（src 是工坊編號或 "c"，color 0～4，line 0～4，放到地板是 -1）
// 版面：dk 電腦（上面標題列、左邊工坊圍著中央、右邊我的板子、下面其他玩家）、ph 手機和直放平板（由上往下一欄，其他玩家點開看）
// 樣式全部在 azulx.css 的 .azx 裡，class 用 ax- 開頭（舊畫面用過 .az-，不要沿用）
// 這一輪結束：src/azul.js 貼完磚會直接開下一輪（gain 會清掉），所以這裡每次更新前都記下一份狀態（snap），
// 新的一輪來了就拿前後兩份比對，算出貼了哪幾塊、各得幾分、地板扣幾分；最後一輪的資料裡有 gain，直接用
(function () {
  var U = null, V = (window.MK_VIEWS = window.MK_VIEWS || {}), loaded = false;
  // 只留在自己裝置上的狀態：選了哪一種顏色、打開的浮層、送出後的鎖
  var sel = null, sheet = "", from = "", key = "", sent = "", sentN = 0, gid = "";
  var snap = null, sum = null, sumOpen = false, jobs = [], calm = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var CN = ["藍", "黃", "紅", "黑", "冰藍"], PEN = [-1, -1, -2, -2, -2, -3, -3], VER = "53eaab07";
  // 色調：預設深色，選單可以切到淺色，記在這台裝置上
  var theme = "dark"; try { if (localStorage.getItem("azx_theme") === "light") theme = "light"; } catch (e) {}
  function rc() { document.body.classList.toggle("azx-light", theme === "light"); return theme === "light" ? "azx" : "azx ax-dark"; }
  function S() { return U.S(); }
  // 每位玩家一種徽記（花卉或彩繪玻璃常見的圖案），同一局裡不重複；起點依這一局的編號輪替，所以每一局的搭配不一樣
  // em-0 到 em-7 依序是百合、玫瑰、鳶尾、向日葵、蜻蜓、孔雀羽毛、蝴蝶、白鴿（tools/azulx_art.py 從 15_emblems_4x2.png 切出來）
  var EMB = ["em-0", "em-1", "em-2", "em-3", "em-4", "em-5", "em-6", "em-7"];
  function emb(P, id) { var g = String(S().gid || ""), h = 0; for (var i = 0; i < g.length; i++) h = (h * 31 + g.charCodeAt(i)) % 9973; return MK_AV.cast(P.order, EMB, function (x, k) { return h + k; }, { az: 0 })[id] || EMB[h % EMB.length]; }
  function embImg(P, id, cls) { var f = emb(P, id); return f.charAt(0) === "@" ? '<img class="ax-em av0' + (cls ? " " + cls : "") + '" src="' + MK_AV.url(f.slice(1)) + '" alt="" draggable="false">' : pic(f, "ax-em" + (cls ? " " + cls : "")); }
  function esc(x) { return U.esc(x); }
  function A(n) { return "azulx/img/" + n + ".webp?v=" + VER; }
  function layout() { return innerWidth >= 1000 && innerHeight >= 560 ? "dk" : "ph"; }
  function bare(t) { return String(t || "").replace(/🤖/g, ""); }
  function ply(id) { return S().players.filter(function (p) { return p.id === id; })[0] || null; }
  function off(P, id) { if (P.players[id].bot) return ""; var p = ply(id); return !p || p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  function live() { return S().status === "playing"; }
  function mine(P) { return live() && P.turn === S().me && P.step === "pick"; }
  function busy() { return !!sent && sent === key; }
  function nm(P, id) { return esc(bare(P.players[id].name)); }
  function wallCol(r, x) { return (x + r) % 5; }
  function wallColor(r, c) { return (c - r + 5) % 5; }
  function pens(P) { return P.floorPen || PEN; }

  // ── 小零件 ──
  function pic(n, cls) { return '<img class="' + cls + '" src="' + A(n) + '" alt="" draggable="false">'; }
  function tile(c, cls) { return '<i class="ax-t ' + (c === "F" ? "cF" : "c" + c) + (cls ? " " + cls : "") + '" role="img" aria-label="' + (c === "F" ? "起始玩家標記" : CN[c] + "色磁磚") + '"></i>'; }
  function btn(label, attrs, cls) { return '<button type="button" class="ax-b ' + (cls || "ax-b2") + '" ' + attrs + "><span>" + label + "</span></button>"; }
  function tags(P, id) { var o = off(P, id); return (P.players[id].bot ? '<em class="ax-tg">電腦</em>' : "") + (o ? '<em class="ax-tg ax-of">' + o + "</em>" : ""); }
  function glow(id) { var e = S().endGameState; return e && e.threats && e.threats.indexOf(id) >= 0 ? " eg-glow" : ""; }
  function finalRound() {
    var e = S().endGameState, P = S().party; if (e && e.phase === "FINAL_ROUND") return true;
    return !!P && P.step === "pick" && P.order.some(function (id) { var X = P.players[id]; return X.wall.some(function (row, r) { return row.filter(Boolean).length === 4 && X.lines[r].length === r + 1; }); });
  }
  function others(P) { var me = S().me, i = P.order.indexOf(me); return i < 0 ? P.order : P.order.slice(i + 1).concat(P.order.slice(0, i)); }

  // ── 倒數：電腦在想的時候只寫思考中，不倒數 ──
  function secs(end) { return Math.max(0, Math.ceil((end - U.now()) / 1000)); }
  function clock() {
    var s = S(); if (!s.timerEndsAt || !live()) return "";
    if (s.botTime) return '<span class="ax-chip ax-ck ax-think"><span>思考中</span></span>';
    return '<span class="ax-chip ax-ck' + (s.timerEndsAt - U.now() < 10500 ? " ax-low" : "") + '" role="timer" aria-label="剩餘時間">' + pic("i-glass", "ax-ic") + '<span><b data-ax-end="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + "</b> 秒</span></span>";
  }
  setInterval(function () {
    if (!U) return;
    document.querySelectorAll(".azx [data-ax-end]").forEach(function (b) { var e = +b.getAttribute("data-ax-end"), t = String(secs(e)); if (b.textContent !== t) b.textContent = t; b.parentNode.parentNode.classList.toggle("ax-low", e - U.now() < 10500); });
  }, 250);

  // ── 選了一種顏色之後：每一行能不能放、會掉幾塊、扣幾分（按之前就算好顯示出來）──
  function picked(P) { // 選到的那幾塊；從中央拿而且先手標記還在，就會一起拿到標記
    if (!sel) return null;
    var src = sel.src === "c" ? P.center : P.fac[Number(sel.src)] || [], n = src.filter(function (x) { return x === sel.color; }).length;
    return n ? { n: n, color: sel.color, mark: sel.src === "c" && !!P.marker } : null;
  }
  function floorCost(P, X, from, add) { var p = pens(P), s = 0; for (var i = from; i < from + add && i < p.length; i++) s += p[i]; return s; }
  function plan(P, X, k, r) { // r = -1 是全部放到地板
    var L = r >= 0 ? X.lines[r] : null, why = "";
    if (r >= 0) {
      if (L.length >= r + 1) why = "這一行已放滿";
      else if (L.length && L[0] !== k.color) why = "這一行已放置" + CN[L[0]] + "色";
      else if (X.wall[r][wallCol(r, k.color)]) why = "這一列牆上已有" + CN[k.color] + "色";
    }
    var fit = r >= 0 && !why ? Math.min(k.n, r + 1 - L.length) : 0, over = k.n - fit, f0 = X.floor.length + (k.mark ? 1 : 0);
    return { ok: !why, why: why, fit: fit, over: over, full: r >= 0 && !why && L.length + fit === r + 1, lose: -floorCost(P, X, f0, over), all: -floorCost(P, X, X.floor.length, over + (k.mark ? 1 : 0)) };
  }

  // ── 頁首 ──
  function menuBtn(m) { return '<button type="button" class="ax-chip ax-mn" id="axb-menu" data-a="x.sheet" data-v="menu" aria-label="選單：袋子和盒蓋、計分方式、規則、音量、房號、對局紀錄、離開">' + pic("i-menu", "ax-ic") + (m === "dk" ? "<span>選單</span>" : "") + "</button>"; }
  function turnTag(P) {
    if (!live()) return "";
    var me = P.turn === S().me, o = me ? "" : off(P, P.turn);
    return '<strong class="ax-turn' + (me ? " ax-mine" : "") + '" id="ax-turn"><span>' + (me ? "輪到你" : "輪到 " + nm(P, P.turn)) + "</span></strong>" + (o ? '<em class="ax-tg ax-of">' + o + "，由電腦代為行動</em>" : "");
  }
  function roundTag(P, n) { var f = n == null && finalRound(); return '<span class="ax-chip ax-rd' + (f ? " ax-lastr" : "") + '"' + (f ? ' aria-label="第 ' + P.round + ' 輪，本輪結束後遊戲結束"' : "") + "><span>" + (f ? "最後一輪" : "第 <b>" + (n == null ? P.round : n) + "</b> 輪") + "</span></span>"; }
  function hint(P) {
    var k = mine(P) ? picked(P) : null, me = P.players[S().me], t;
    if (mine(P) && k) {
      var any = [0, 1, 2, 3, 4].some(function (r) { return plan(P, me, k, r).ok; });
      t = "已選取 " + k.n + " 塊" + CN[k.color] + "色磁磚" + (k.mark ? "和起始玩家標記" : "") + (any ? "" : "，只能放到地板");
    } else if (mine(P)) t = "點選工坊或中央的一種顏色";
    else t = P.step === "settling" ? "本輪結束，即將公布結果" : P.last ? bare(P.last.text) : "";
    return '<p class="ax-hint" aria-live="polite"><span id="axh-' + (P.last ? P.last.seq : 0) + (k ? "s" : "") + '">' + esc(t) + "</span></p>";
  }
  function head(P, m) {
    if (m === "ph") return '<header class="ax-top"><h1 class="ax-title"><span>花磚物語</span></h1>' + roundTag(P) + menuBtn(m) + '</header><div class="ax-now">' + turnTag(P) + clock() + hint(P) + "</div>";
    return '<header class="ax-top"><h1 class="ax-title"><span>花磚物語</span></h1><div class="ax-stat">' + roundTag(P) + turnTag(P) + clock() + menuBtn(m) + "</div></header>";
  }

  // ── 工坊和中央 ──
  function facs(P, m) {
    var my = mine(P) && !busy(), n = P.fac.length, per = n > 5 ? Math.ceil(n / 2) : n;
    var h = P.fac.map(function (f, i) {
      var on = sel && sel.src === String(i), seen = {};
      return '<div class="ax-fac' + (on ? " ax-sel" : "") + (f.length ? "" : " ax-empty") + '" id="axf-' + i + '" style="--i:' + i + '"' + (f.length ? "" : ' aria-label="空的工坊"') + ">" + f.map(function (c) {
        var first = !seen[c]; seen[c] = 1;
        var cls = on ? (sel.color === c ? "ax-pick" : "ax-dim") : "";
        return my ? '<button type="button" class="ax-tb" data-a="x.pick" data-v="' + i + ":" + c + '"' + (first ? "" : ' tabindex="-1"') + ' aria-label="工坊 ' + (i + 1) + " 的" + CN[c] + "色磁磚" + (on && sel.color === c ? "，已選取" : "") + '">' + tile(c, cls) + "</button>" : tile(c, cls);
      }).join("") + "</div>";
    }).join("");
    return '<div class="ax-facs ax-f' + n + '" style="--n:' + n + ";--per:" + per + '">' + h + (m === "dk" ? center(P, m) : "") + "</div>" + (m === "ph" ? center(P, m) : "");
  }
  function center(P, m) {
    var my = mine(P) && !busy(), cnt = [0, 0, 0, 0, 0], on = sel && sel.src === "c";
    P.center.forEach(function (c) { cnt[c]++; });
    var h = (P.marker ? '<span class="ax-cg ax-mk" id="axc-F">' + tile("F", on ? "ax-pick" : "") + "</span>" : "") + [0, 1, 2, 3, 4].filter(function (c) { return cnt[c]; }).map(function (c) {
      var cls = on && sel.color === c ? "ax-pick" : "", body = tile(c, cls) + (cnt[c] > 1 ? '<b class="ax-x">×' + cnt[c] + "</b>" : "");
      return my ? '<button type="button" class="ax-cg ax-tb" id="axc-' + c + '" data-a="x.pick" data-v="c:' + c + '" aria-label="中央的' + CN[c] + "色磁磚 " + cnt[c] + " 塊" + (P.marker ? "，會一併取得起始玩家標記" : "") + '">' + body + "</button>" : '<span class="ax-cg" id="axc-' + c + '">' + body + "</span>";
    }).join("");
    return '<div class="ax-ctr' + (on ? " ax-sel" : "") + '" id="ax-ctr"><span class="ax-cl">中央</span><div class="ax-ci">' + (h || '<span class="ax-none">沒有磁磚</span>') + "</div></div>";
  }

  // ── 板子：準備區五行（靠右）、牆 5×5、地板七格 ──
  function linesHtml(P, X, k, big) {
    var h = "";
    for (var r = 0; r < 5; r++) {
      var L = X.lines[r], q = k ? plan(P, X, k, r) : null, cells = "";
      for (var i = 0; i <= r; i++) cells += '<span class="ax-s">' + (i < L.length ? tile(L[i]) : q && q.ok && i < L.length + q.fit ? tile(k.color, "ax-ghost") : "") + "</span>";
      var note = q ? (q.ok ? (q.over ? '<span class="ax-why ax-drop">掉 ' + q.over + " 塊" + (q.lose ? "，扣 " + q.lose + " 分" : "") + "</span>" : "") : '<span class="ax-why">' + q.why + "</span>") : "";
      var lab = "第 " + (r + 1) + " 行，" + (L.length ? CN[L[0]] + "色 " + L.length + " 塊" : "空的") + "，共 " + (r + 1) + " 格" + (q ? (q.ok ? "，可以放" + (q.over ? "，會掉 " + q.over + " 塊到地板" + (q.lose ? "扣 " + q.lose + " 分" : "") : "") : "，不能放：" + q.why) : "");
      h += big && q ? '<button type="button" class="ax-ln ' + (q.ok ? "ax-ok" : "ax-no") + '" id="axl-' + r + '" data-a="x.line" data-v="' + r + '"' + (q.ok ? "" : ' aria-disabled="true"') + ' aria-label="' + lab + '">' + note + cells + "</button>"
        : '<div class="ax-ln"' + (big ? ' id="axl-' + r + '"' : "") + ' role="group" aria-label="' + lab + '">' + cells + "</div>";
    }
    return '<div class="ax-lines">' + h + "</div>";
  }
  function wallHtml(X) {
    var h = "";
    for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) { var x = wallColor(r, c), on = X.wall[r][c]; h += '<i class="ax-w c' + x + (on ? " ax-set" : "") + '" role="img" aria-label="第 ' + (r + 1) + " 列" + CN[x] + "色" + (on ? "，已貼上" : "，尚未貼上") + '"></i>'; }
    return '<div class="ax-wall">' + h + "</div>";
  }
  function floorHtml(P, X) {
    return '<div class="ax-floor" role="group" aria-label="地板，扣分依序是 ' + pens(P).join("、") + '">' + pens(P).map(function (p, i) { var x = X.floor[i]; return '<span class="ax-fc"><span class="ax-fs">' + (x != null ? tile(x) : "") + '</span><small>' + String(p).replace("-", "−") + "</small></span>"; }).join("") + "</div>";
  }
  function myBoard(P, m) {
    var me = S().me, X = P.players[me]; if (!X) return '<section class="ax-me ax-pn" id="ax-me"><p class="ax-wait">你正在觀戰</p></section>';
    var my = mine(P), k = my && !busy() ? picked(P) : null, fl = k ? plan(P, X, k, -1) : null, acts;
    if (my) acts = btn("全部放到地板" + (fl ? "（扣 " + fl.all + " 分）" : "（扣分）"), 'id="axb-floor" data-a="x.line" data-v="-1"' + (k ? "" : " disabled"), "ax-b1") + btn("取消", 'id="axb-re" data-a="x.cancel"' + (k ? "" : " disabled")) + (m === "dk" ? btn("計分方式", 'id="axb-score" data-a="x.sheet" data-v="score"') : "");
    else acts = '<p class="ax-wait">' + (live() ? "等待 " + nm(P, P.turn) + " 取得磁磚" : "") + "</p>" + (m === "dk" ? btn("計分方式", 'id="axb-score" data-a="x.sheet" data-v="score"') : "");
    return '<section class="ax-me ax-pn' + (my ? " ax-cur" : "") + glow(me) + '" id="ax-me" aria-label="我的板子">' + pic("corner", "ax-fl") + '<div class="ax-mh">' + embImg(P, me) + '<h2>我的板子</h2><span class="ax-sc" id="ax-mysc"><span><b>' + X.score + "</b> 分</span></span>" + (m === "ph" ? btn("計分方式", 'id="axb-score" data-a="x.sheet" data-v="score"', "ax-b3") : "") + "</div>" +
      '<div class="ax-bd' + (k ? " ax-choose" : "") + '">' + linesHtml(P, X, k, true) + wallHtml(X) + "</div>" + floorHtml(P, X) + '<div class="ax-acts' + (my ? "" : " ax-idle") + '">' + acts + "</div></section>";
  }
  function floorShort(P, X) { var n = X.floor.length, s = -floorCost(P, X, 0, n); return n ? (s ? "地板扣 " + s + " 分" : "地板 " + n + " 塊") : "地板沒有磁磚"; }
  function floorNote(P, X) { var n = X.floor.length, s = -floorCost(P, X, 0, n), f = X.floor.indexOf("F") >= 0; return n ? (s ? "地板扣 " + s + " 分" : "地板 " + n + " 塊") + (f ? "・起始玩家" : "") : "地板沒有磁磚"; }
  function opps(P, m) {
    var ids = others(P);
    if (m === "ph") return '<section class="ax-opps ax-k' + ids.length + '" aria-label="其他玩家">' + ids.map(function (id) {
      var X = P.players[id];
      return '<button type="button" class="ax-op ax-pn' + (P.turn === id && live() ? " ax-cur" : "") + glow(id) + '" id="axo-' + P.order.indexOf(id) + '" data-a="x.sheet" data-v="opp:' + P.order.indexOf(id) + '" aria-label="' + nm(P, id) + "，" + X.score + " 分，" + floorNote(P, X) + '，點選查看板子">' + embImg(P, id) + '<span class="ax-on"><b class="ax-nm">' + nm(P, id) + "</b>" + tags(P, id) + '</span><span class="ax-sc"><span><b>' + X.score + '</b></span></span><i class="ax-chev" aria-hidden="true"></i></button>';
    }).join("") + "</section>";
    return '<section class="ax-opps ax-k' + ids.length + '" aria-label="其他玩家">' + ids.map(function (id) {
      var X = P.players[id];
      return '<button type="button" class="ax-op ax-pn' + (P.turn === id && live() ? " ax-cur" : "") + glow(id) + '" id="axo-' + P.order.indexOf(id) + '" data-a="x.sheet" data-v="opp:' + P.order.indexOf(id) + '" aria-label="' + nm(P, id) + "，" + X.score + " 分，" + floorNote(P, X) + '，點選放大">' + embImg(P, id, "ax-emb") +
        '<span class="ax-oi"><span class="ax-on"><b class="ax-nm">' + nm(P, id) + "</b>" + tags(P, id) + '</span><span class="ax-sc"><span><b>' + X.score + '</b> 分</span></span>' + (X.floor.indexOf("F") >= 0 ? '<em class="ax-tg ax-first">起始</em>' : "") + '<small class="ax-fn">' + floorShort(P, X) + '</small></span><span class="ax-bd ax-mini">' + linesHtml(P, X, null, false) + wallHtml(X) + "</span></button>";
    }).join("") + "</section>";
  }
  function board(P) {
    var m = layout();
    return '<div class="' + rc() + ' ax-app ' + m + " ax-n" + P.order.length + (mine(P) ? " ax-my" : "") + (finalRound() ? " ax-last" : "") + '"><div class="ax-bg" aria-hidden="true"></div>' + head(P, m) +
      (m === "dk" ? '<main class="ax-main"><section class="ax-mkt" aria-label="工坊和中央">' + hint(P) + facs(P, m) + "</section>" + myBoard(P, m) + "</main>" + opps(P, m)
        : '<main class="ax-main"><section class="ax-mkt" aria-label="工坊和中央">' + facs(P, m) + "</section>" + opps(P, m) + myBoard(P, m) + "</main>") + "</div>";
  }

  // ── 浮層：選單、計分方式、規則、音量、對局紀錄、其他玩家的板子 ──
  function lnk(id, icon, label, v, extra) { return '<button type="button" id="' + id + '" class="ax-row" data-a="x.sheet" data-v="' + v + '">' + (icon ? pic(icon, "ax-ic") : '<i class="ax-ic"></i>') + "<span>" + label + "</span>" + (extra || "") + '<i class="ax-chev" aria-hidden="true"></i></button>'; }
  function menuSheet(P) {
    var s = S(), host = s.hostId === s.me && live();
    return '<div class="ax-menu"><p class="ax-row ax-code"><i class="ax-ic"></i><span>房號</span><b>' + esc(s.code) + "</b></p>" +
      (P ? '<p class="ax-row ax-stock">' + pic("i-bag", "ax-ic") + "<span>袋子裡</span><b>" + P.bagN + " 塊</b></p>" + '<p class="ax-row ax-stock">' + pic("i-lid", "ax-ic") + "<span>盒蓋裡</span><b>" + P.lidN + " 塊</b></p>" : "") +
      lnk("axm-score", "i-score", "計分方式", "score") + lnk("axm-rules", "i-rules", "遊戲規則", "rules") + lnk("axm-vol", "i-vol", "音量", "vol", "<em>" + U.volPct() + "%</em>") + (P ? lnk("axm-log", "", "對局紀錄", "log") : "") +
      '<button type="button" id="axm-theme" class="ax-row" data-a="x.theme" aria-label="畫面色調，現在是' + (theme === "light" ? "淺色" : "深色") + '，點選切換"><i class="ax-ic"></i><span>畫面色調</span><em>' + (theme === "light" ? "淺色" : "深色") + "</em></button>" +
      (host && s.botPace && s.botPace.on ? '<div class="ax-row ax-pace"><i class="ax-ic"></i><span>電腦思考時間</span>' + U.paceSeg() + "</div>" : "") + (host ? lnk("axm-abort", "", "結束本局", "abort") : "") + lnk("axm-leave", "i-leave", "離開房間", "leave") + "</div>";
  }
  function scoreSheet(P) {
    var p = P ? pens(P) : PEN;
    return '<div class="ax-ru"><h4>貼磚得分</h4><ul><li>本輪結束時，排滿的行會貼一塊到牆上。</li><li>周圍沒有磚：得 1 分。</li><li>有相連的磚：橫向與直向相連的磚數相加，即為得分。</li></ul><h4>地板扣分</h4><p>地板 7 格，由左到右分別扣 ' + p.map(function (x) { return -x; }).join("、") + ' 分；起始玩家標記也算一格。超過 7 格的磁磚直接放入盒蓋，不再扣分。總分不會低於 0。</p><h4>最後加分</h4><ul><li>完整的橫排：每排加 2 分。</li><li>完整的直排：每排加 7 分。</li><li>同一種顏色貼滿 5 塊：每種加 10 分。</li></ul></div>';
  }
  function rules() {
    var R = (window.MK_RULES || {}).azul || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return '<div class="ax-ru"><h4>遊戲流程</h4><ol>' + (R.how || []).map(li).join("") + "</ol><h4>勝利條件</h4><ul>" + (R.win || []).map(li).join("") + "</ul><h4>補充說明</h4><ul>" + (R.tips || []).map(li).join("") + "</ul></div>";
  }
  function oppSheet(P, id) {
    var X = P.players[id];
    return '<div class="ax-od"><p class="ax-oh">' + embImg(P, id) + '<span class="ax-sc"><span><b>' + X.score + "</b> 分</span></span>" + tags(P, id) + "<small>" + floorNote(P, X) + '</small></p><div class="ax-bd">' + linesHtml(P, X, null, false) + wallHtml(X) + "</div>" + floorHtml(P, X) + "</div>";
  }
  function sheetHtml(P) {
    if (!sheet) return "";
    var i = sheet.indexOf(":"), k = i < 0 ? sheet : sheet.slice(0, i), a = i < 0 ? "" : sheet.slice(i + 1), s = S(), t = { menu: "選單", score: "計分方式", rules: "遊戲規則", vol: "音量", log: "對局紀錄", abort: "結束本局？", leave: "離開房間？" }[k] || "", b = "";
    if (k === "menu") b = menuSheet(P);
    else if (k === "score") b = scoreSheet(P);
    else if (k === "rules") b = rules();
    else if (k === "vol") b = '<div class="ax-vl">' + U.vol() + "</div>";
    else if (k === "log") b = '<ol class="ax-lg">' + s.log.slice().reverse().map(function (l) { return "<li>" + esc(bare(l.text)) + "</li>"; }).join("") + "</ol>";
    else if (k === "opp" && P && P.order[a]) { t = nm(P, P.order[a]) + " 的板子"; b = oppSheet(P, P.order[a]); }
    else if (k === "abort") b = '<p>所有玩家將返回房間，本局不計分。</p><div class="ax-da">' + btn("取消", 'data-a="x.sheet" data-v=""') + btn("結束", 'data-a="abortYes"', "ax-b1") + "</div>";
    else if (k === "leave") b = "<p>" + (s.status === "ended" ? "本局已結束。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="ax-da">' + btn("取消", 'data-a="x.sheet" data-v=""') + btn("離開", 'data-a="' + (s.status === "ended" ? "leave" : "leaveYes") + '"', "ax-b1") + "</div>";
    else return "";
    return '<div class="' + rc() + " ax-layer " + layout() + '" id="ax-layer"><button type="button" class="ax-veil" tabindex="-1" data-a="x.sheet" data-v="" aria-label="關閉"></button><div class="ax-dlg ax-pn ax-s-' + k + '" role="dialog" aria-modal="true" aria-labelledby="axdt"><div class="ax-dh"><h3 id="axdt" tabindex="-1">' + t + '</h3><button type="button" class="ax-xb" id="axdx" data-a="x.sheet" data-v="" aria-label="關閉"><i aria-hidden="true"></i></button></div><div class="ax-db">' + b + "</div></div></div>";
  }

  // ── 開場、最後排名（先放好同一個風格的版面，等「輪到我」確認後再細修）──
  function intro() {
    var s = S(), I = s.intro || { ready: [] }, host = s.hostId === s.me, ready = I.ready.indexOf(s.me) >= 0, R = (window.MK_RULES || {}).azul || {}, m = layout();
    return '<div class="' + rc() + ' ax-app ax-intro ' + m + '"><div class="ax-bg" aria-hidden="true"></div>' + menuBtn(m) + '<main class="ax-in ax-pn"><div class="ax-wr">' + pic("wreath", "") + '<h1>花磚物語</h1></div><p class="ax-row5" aria-hidden="true">' + [0, 1, 2, 3, 4].map(function (c) { return tile(c); }).join("") + '</p><p class="ax-q">' + esc(R.intro || "") + '</p><p class="ax-wn">' + esc((R.win || [""])[0]) + '</p><ul class="ax-rdy">' + s.players.map(function (p) { var ok = I.ready.indexOf(p.id) >= 0; return '<li class="' + (ok ? "ax-okk" : "") + '"><span class="ax-nm">' + esc(p.name) + "</span><small>" + (ok ? "已準備" : p.connected === false ? "離線" : "未準備") + "</small></li>"; }).join("") + "</ul>" +
      btn(ready ? "等待其他玩家" : "準備", 'id="axi-go" data-a="introReady"' + (ready ? " disabled" : ""), "ax-b1") + '<p class="ax-cdn"><b data-left="' + s.timerEndsAt + '">' + secs(s.timerEndsAt) + '</b> 秒後開始，全員準備完成即提前開始</p><p class="ax-ft">' + (host ? '<button type="button" data-a="introGo">立即開始</button><button type="button" data-a="abortYes">返回房間</button>' : '<button type="button" data-a="leave">離開房間</button>') + "</p></main></div>" + sheetHtml(null);
  }
  // ── 這一輪結束：一行一行貼到牆上、每塊的得分、地板扣分、這一輪的總分變化 ──
  function sgn(n) { return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n); }
  function rowNo(r) { return '<b class="ax-rn5" aria-hidden="true">' + (r + 1) + "</b>"; }
  function sumBoard(P, R, big) { // 左邊是貼之前的準備區（排滿的那幾行亮起來），右邊是貼好的牆，新貼的格子標上得分
    var h = "", w = "", done = {};
    R.put.forEach(function (p) { done[p.r] = p; });
    for (var r = 0; r < 5; r++) {
      var L = R.lines[r] || [], cells = "";
      for (var i = 0; i <= r; i++) cells += '<span class="ax-s">' + (i < L.length ? tile(L[i]) : "") + "</span>";
      h += '<div class="ax-ln' + (done[r] ? " ax-done" : "") + '" id="axs-l-' + r + '" role="group" aria-label="第 ' + (r + 1) + " 行" + (done[r] ? "排滿，貼到牆上得 " + done[r].s + " 分" : L.length ? "，尚未排滿" : "，空的") + '">' + rowNo(r) + cells + "</div>";
    }
    for (r = 0; r < 5; r++) for (var c = 0; c < 5; c++) {
      var x = wallColor(r, c), on = R.wall[r][c], nw = done[r] && done[r].c === c;
      w += '<i class="ax-w c' + x + (on ? " ax-set" : "") + (nw ? " ax-new" : "") + '"' + (nw ? ' id="axs-w-' + r + '"' : "") + ' role="img" aria-label="第 ' + (r + 1) + " 列" + CN[x] + "色" + (nw ? "，本輪貼上，得 " + done[r].s + " 分" : on ? "，已貼上" : "，尚未貼上") + '">' + (nw ? '<b class="ax-gt" id="axs-g-' + r + '">+' + done[r].s + "</b>" : "") + "</i>";
    }
    return '<div class="ax-bd ax-sbd' + (big ? " ax-big" : "") + '"><div class="ax-lines">' + h + '</div><div class="ax-wall">' + w + "</div></div>";
  }
  function sumFloor(P, R) {
    var n = R.floor ? R.floor.length : floorN(P, R.pen);
    return '<section class="ax-sfl ax-pn" id="axs-fl" aria-label="地板扣分 ' + sgn(R.pen) + ' 分"><h3 class="ax-sh"><span>地板扣分 <b class="ax-neg">' + sgn(R.pen) + "</b></span></h3>" +
      '<div class="ax-floor">' + pens(P).map(function (p, i) { var x = R.floor ? R.floor[i] : null; return '<span class="ax-fc' + (i < n ? " ax-hit" : "") + '"><span class="ax-fs">' + (x != null ? tile(x) : "") + "</span><small>" + String(p).replace("-", "−") + "</small></span>"; }).join("") + "</div></section>";
  }
  function floorN(P, pen) { var s = 0, p = pens(P); for (var i = 0; i < p.length; i++) { if (s === pen) return i; s += p[i]; } return s === pen ? p.length : 0; }
  function sumTotals(R) { // 總分不夠扣時，說明寫在地板扣分那一行，不另佔一行
    var raw = R.before + R.plus + R.pen;
    return '<dl class="ax-tot ax-pn" id="axs-tot"><div><dt>貼磚得分</dt><dd>' + sgn(R.plus) + '</dd></div><div><dt>地板扣分</dt><dd class="ax-neg">' +
      (raw < 0 ? '<small class="ax-clamp">總分扣到 0 分為止</small>' : "") + sgn(R.pen) + '</dd></div><div class="ax-all"><dt>本輪合計</dt><dd>' + sgn(R.after - R.before) + "</dd></div></dl>";
  }

  function sumOthers(P) {
    var me = S().me, ids = P.order.filter(function (id) { return id !== me && sum.rows[id]; });
    if (!ids.length) return "";
    return '<ul class="ax-oth" aria-label="其他玩家本輪的分數">' + ids.map(function (id) { var R = sum.rows[id]; return "<li>" + embImg(P, id) + '<b class="ax-nm">' + nm(P, id) + '</b><span class="ax-dv">' + sgn(R.after - R.before) + "</span><small>" + R.before + " → " + R.after + "</small></li>"; }).join("") + "</ul>";
  }
  function sumPage(P) {
    var m = layout(), me = S().me, R = sum.rows[me], d = R.after - R.before, nx = P.step === "pick" && live();
    var foot = sum.ended || !nx ? '<p class="ax-wait" id="axs-wait">即將公布最後結果</p>'
      : '<p class="ax-nxt">第 ' + P.round + " 輪已開始，" + (P.turn === me ? "輪到你取得磁磚" + (S().timerEndsAt && !S().botTime ? "（剩 <b data-ax-end=\"" + S().timerEndsAt + "\">" + secs(S().timerEndsAt) + "</b> 秒）" : "") : "輪到 " + nm(P, P.turn)) + "</p>" + btn(P.turn === me ? "返回工坊取得磁磚" : "下一輪", 'id="axs-next" data-a="x.sum"', "ax-b1");
    var top = m === "ph" ? '<header class="ax-top"><h1 class="ax-title"><span>花磚物語</span></h1>' + roundTag(P, sum.round) + menuBtn(m) + "</header>"
      : '<header class="ax-top"><h1 class="ax-title"><span>花磚物語</span></h1><div class="ax-stat">' + roundTag(P, sum.round) + clock() + menuBtn(m) + "</div></header>";
    var score = '<div class="ax-sscore" aria-label="總分從 ' + R.before + " 分變成 " + R.after + ' 分"><span class="ax-chip ax-big"><span><b>' + R.before + '</b> 分</span></span><i class="ax-arr" aria-hidden="true"></i><span class="ax-chip ax-big ax-gold"><span><b>' + R.after + '</b> 分</span></span><span class="ax-chip ax-dlt' + (d < 0 ? " ax-neg" : "") + '"><span><b>' + sgn(d) + "</b> 分</span></span></div>";
    var boardP = '<section class="ax-sme ax-pn" aria-label="我的板子">' + pic("corner", "ax-fl") + '<div class="ax-mh">' + embImg(P, me) + "<h2>我的板子</h2></div>" + sumBoard(P, R, m === "dk") + "</section>";
    var ban = '<h2 class="ax-sban" id="axs-ban" tabindex="-1"><span>第 ' + sum.round + " 輪結算</span></h2>";
    return '<div class="' + rc() + " ax-app ax-sum " + m + " ax-n" + P.order.length + '"><div class="ax-bg" aria-hidden="true"></div>' + top +
      (m === "ph" ? '<main class="ax-main">' + ban + score + boardP + sumFloor(P, R) + sumTotals(R) + sumOthers(P) + '<div class="ax-sft">' + foot + "</div></main>"
        : '<main class="ax-main"><div class="ax-sl">' + boardP + sumFloor(P, R) + '</div><div class="ax-sr ax-pn">' + ban + score + sumTotals(R) + sumOthers(P) + '<div class="ax-sft">' + foot + "</div></div></main>" + opps(P, m)) + "</div>";
  }

  // ── 遊戲結束：排名、最後加分的明細、再玩一次 ──
  function bonusRows(B) { return [["完整的橫排", B.rows, 2], ["完整的直排", B.cols, 7], ["同色貼滿 5 塊", B.colors, 10]]; }
  function bonusWall(X) { // 完成的橫排、直排、同色在牆上亮起來
    var hit = {}, r, c, x;
    for (r = 0; r < 5; r++) if (X.wall[r].every(Boolean)) for (c = 0; c < 5; c++) hit[r * 5 + c] = 1;
    for (c = 0; c < 5; c++) { var all = true; for (r = 0; r < 5; r++) if (!X.wall[r][c]) all = false; if (all) for (r = 0; r < 5; r++) hit[r * 5 + c] = 1; }
    for (x = 0; x < 5; x++) { var ok = true; for (r = 0; r < 5; r++) if (!X.wall[r][wallCol(r, x)]) ok = false; if (ok) for (r = 0; r < 5; r++) hit[r * 5 + wallCol(r, x)] = 1; }
    var h = "";
    for (r = 0; r < 5; r++) for (c = 0; c < 5; c++) { x = wallColor(r, c); h += '<i class="ax-w c' + x + (X.wall[r][c] ? " ax-set" : "") + (hit[r * 5 + c] ? " ax-bon" : "") + '"></i>'; }
    return '<div class="ax-wall ax-bwall" role="img" aria-label="我的牆，最後加分的格子亮起來">' + h + "</div>";
  }
  function endView(P) {
    var s = S(), me = s.me, host = s.hostId === me, m = layout(), X = P.players, end = function (id) { return X[id].end || { rows: 0, cols: 0, colors: 0, pts: 0 }; };
    var ids = P.order.slice().sort(function (a, b) { return X[b].score - X[a].score || end(b).rows - end(a).rows; });
    var same = function (a, b) { return X[a].score === X[b].score && end(a).rows === end(b).rows; }, win = ids.filter(function (id) { return same(id, ids[0]); }), won = win.indexOf(me) >= 0, rest = win.filter(function (id) { return id !== me; }).map(function (id) { return nm(P, id); }).join("、");
    var last = function (id) { var R = sum && sum.round === P.round && sum.rows[id]; if (R) return R.after - R.before; var G = X[id].gain; return G ? G.plus + G.pen : null; };
    var rank = '<ol class="ax-rank">' + ids.map(function (id) {
      var pl = 1 + ids.filter(function (o) { return !same(o, id) && ids.indexOf(o) < ids.indexOf(id); }).length, B = end(id), lr = last(id);
      return '<li class="' + (pl === 1 ? "ax-fst" : "") + (id === me ? " ax-mine" : "") + '"><b class="ax-plc">' + pl + "</b>" + embImg(P, id) + '<span class="ax-rnm"><span class="ax-on"><b class="ax-nm">' + nm(P, id) + "</b>" + (id === me ? '<em class="ax-tg">我</em>' : "") + tags(P, id) + "</span><small>" + (lr != null ? "最後一輪 " + sgn(lr) + "・" : "") + "最後加分 " + sgn(B.pts) + '</small></span><span class="ax-sc"><span><b>' + X[id].score + "</b> 分</span></span></li>";
    }).join("") + "</ol>" + (ids.length > 1 && win.length === 1 && X[ids[0]].score === X[ids[1]].score ? '<p class="ax-note">同分時，完整橫排較多的玩家獲勝</p>' : "");
    var mine = X[me] ? (function () {
      var B = end(me);
      return '<section class="ax-bon ax-pn" aria-label="我的最後加分"><h2 class="ax-sh"><span>我的最後加分 <b>' + sgn(B.pts) + "</b></span></h2>" + bonusWall(X[me]) +
        '<dl class="ax-tot">' + bonusRows(B).map(function (q) { return "<div><dt>" + q[0] + "</dt><dd><small>" + q[1] + " × " + q[2] + "</small> " + sgn(q[1] * q[2]) + "</dd></div>"; }).join("") + '<div class="ax-all"><dt>最後加分合計</dt><dd>' + sgn(B.pts) + "</dd></div></dl></section>";
    })() : "";
    var acts = host ? '<div class="ax-da">' + btn("返回房間", 'id="axe-room" data-a="restart"') + btn("再玩一局", 'id="axe-again" data-a="again"', "ax-b1") + "</div>" : '<p class="ax-wait">等待房主選擇</p>';
    var title = won ? (rest ? "你和" + rest + "並列第一" : "你獲勝") : rest + (win.length > 1 ? "並列第一" : "獲勝");
    return '<div class="' + rc() + " ax-app ax-end " + m + '"><div class="ax-bg" aria-hidden="true"></div><header class="ax-top"><h1 class="ax-title"><span>花磚物語</span></h1>' + (m === "dk" ? '<div class="ax-stat">' + menuBtn(m) + "</div>" : menuBtn(m)) + "</header>" +
      '<main class="ax-main"><section class="ax-res ax-pn" aria-labelledby="axe-t">' + pic("medal", "ax-medal") + '<h2 id="axe-t" tabindex="-1">' + title + '</h2><p class="ax-sub">遊戲結束：' + (X[me] ? "你的總分 " + X[me].score + " 分" : "加上最後加分後的排名") + "</p>" + rank + acts + "</section>" + mine + "</main></div>";
  }

  // ── 動畫：比較前後兩次的資料。磁磚從工坊飛到拿的人的板子，剩下的推到中央；只用移動、縮放、淡入淡出 ──
  function box(sel) { var e = typeof sel === "string" ? document.querySelector(sel) : sel; if (!e) return null; var r = e.getBoundingClientRect(); return r.width ? r : null; }
  function tcol(e) { var m = /\bc([0-4F])\b/.exec(e.className || ""); return m ? (m[1] === "F" ? "F" : Number(m[1])) : null; }
  function cnt(a) { var o = [0, 0, 0, 0, 0]; a.forEach(function (x) { o[x]++; }); return o; }
  function flyJobs(P, A) {
    if (calm.matches || document.hidden || (sum && sumOpen)) return;
    var id = A.turn, X = P.players[id], B = A.pl[id]; if (!X || !B) return;
    var src = -1, color = null, c0 = cnt(A.center), c1 = cnt(P.center), c;
    A.fac.forEach(function (f, i) { if (f.length && P.fac[i] && !P.fac[i].length) src = i; });
    if (src >= 0) { var cf = cnt(A.fac[src]); for (c = 0; c < 5; c++) if (cf[c] && c1[c] - c0[c] < cf[c]) color = c; }
    else for (c = 0; c < 5; c++) if (c0[c] && !c1[c]) color = c;
    if (color == null) return;
    var line = -1; for (var r = 0; r < 5; r++) if (X.lines[r].length > B.lines[r].length) { line = r; break; }
    var me = S().me, k = P.order.indexOf(id), to, land = [];
    if (id === me) { to = line >= 0 ? "#axl-" + line : "#ax-me .ax-floor"; if (line >= 0) for (var q = B.lines[line].length; q < X.lines[line].length; q++) land.push("#axl-" + line + " .ax-s:nth-child(" + (q + 1) + ") .ax-t"); }
    else if (layout() === "dk" && line >= 0) { to = "#axo-" + k + " .ax-lines > .ax-ln:nth-child(" + (line + 1) + ")"; for (q = B.lines[line].length; q < X.lines[line].length; q++) land.push(to + " .ax-s:nth-child(" + (q + 1) + ") .ax-t"); }
    else to = "#axo-" + k;
    if (src >= 0) [].forEach.call(document.querySelectorAll("#axf-" + src + " .ax-t"), function (e) { var x = tcol(e); jobs.push({ c: x, r: box(e), to: x === color ? to : "#ax-ctr", mid: x !== color }); });
    else {
      var e = document.querySelector("#axc-" + color + " .ax-t"), n = Math.min(4, c0[color]);
      for (q = 0; q < n; q++) jobs.push({ c: color, r: box(e), to: to });
      if (A.marker && !P.marker) jobs.push({ c: "F", r: box("#axc-F .ax-t"), to: id === me ? "#ax-me .ax-floor" : to });
    }
    jobs.land = land;
  }
  function fly() {
    var list = jobs, land = jobs.land || []; jobs = [];
    if (sum && sumOpen && !sum.anim) return sumAnim();
    if (!list.length || !document.body.animate) return;
    var L = document.createElement("div"), n = 0, dur = 640;
    L.className = rc() + " ax-fx"; L.setAttribute("aria-hidden", "true");
    list.forEach(function (j) {
      var z = box(j.to); if (!z || !j.r) return;
      var e = document.createElement("i"), w = j.r.width, h = j.r.height, dx = z.left + z.width / 2 - (j.r.left + w / 2), dy = z.top + z.height / 2 - (j.r.top + h / 2), sc = j.mid ? 0.85 : Math.max(0.4, Math.min(1, (Math.min(z.height, z.width) * 0.92) / h));
      e.className = "ax-t " + (j.c === "F" ? "cF" : "c" + j.c);
      e.style.cssText = "position:fixed;margin:0;left:" + j.r.left + "px;top:" + j.r.top + "px;width:" + w + "px;height:" + h + "px";
      L.appendChild(e);
      e.animate([{ transform: "none", opacity: 1 }, { transform: "translate(0,-6px) scale(1.08)", opacity: 1, offset: 0.18 }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + sc + ")", opacity: j.mid ? 0.4 : 0.25 }], { duration: dur, delay: 50 * n++, easing: "cubic-bezier(.45,.05,.35,1)", fill: "both" });
    });
    if (!L.childNodes.length) return;
    document.body.appendChild(L); setTimeout(function () { L.remove(); }, dur + 60 * n + 80);
    land.forEach(function (s) { var t = document.querySelector(s); if (t) t.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 220, delay: dur - 160, fill: "backwards" }); });
  }
  function sumAnim() { // 這一輪結束：一行一行把磁磚從準備區移到牆上，接著出現得分、地板扣分、合計
    sum.anim = true;
    var hb = document.getElementById("axs-ban"); if (hb && !document.querySelector(".ax-dlg")) hb.focus({ preventScroll: true });
    if (calm.matches || !document.body.animate) return;
    var R = sum.rows[S().me]; if (!R) return;
    var t = 350, L = document.createElement("div"), fade = function (sel, at, dur) { var e = typeof sel === "string" ? document.querySelector(sel) : sel; if (e) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur || 260, delay: at, fill: "backwards" }); };
    L.className = rc() + " ax-fx"; L.setAttribute("aria-hidden", "true"); document.body.appendChild(L);
    R.put.forEach(function (p) {
      var from = document.querySelector("#axs-l-" + p.r + " .ax-s:last-child .ax-t"), cell = document.getElementById("axs-w-" + p.r), a = box(from), z = box(cell);
      if (a && z) {
        var e = document.createElement("i"); e.className = "ax-t c" + wallColor(p.r, p.c);
        e.style.cssText = "position:fixed;margin:0;left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px";
        L.appendChild(e);
        e.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + (z.left - a.left + (z.width - a.width) / 2) + "px," + (z.top - a.top + (z.height - a.height) / 2) + "px) scale(" + z.width / a.width + ")", opacity: 1 }], { duration: 480, delay: t, easing: "cubic-bezier(.45,.05,.35,1)", fill: "both" })
          .onfinish = function () { e.remove(); };
        cell.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 120, delay: t + 420, fill: "backwards" });
      }
      var g = document.getElementById("axs-g-" + p.r); if (g) g.animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: t + 480, fill: "backwards" });
      t += 520;
    });
    fade("#axs-fl", t, 320); t += 360;
    [].forEach.call(document.querySelectorAll("#axs-tot > *"), function (e) { fade(e, t); t += 220; });
    fade(".ax-oth", t); fade(".ax-sscore .ax-gold", t, 300); fade(".ax-sscore .ax-dlt", t, 300);
    setTimeout(function () { L.remove(); }, t + 400);
  }

  // ── 前後兩次資料的比對 ──
  function copy(P) {
    var o = { gid: S().gid || "", round: P.round, turn: P.turn, step: P.step, fac: P.fac.map(function (f) { return f.slice(); }), center: P.center.slice(), marker: !!P.marker, seq: P.last ? P.last.seq : 0, pl: {} };
    P.order.forEach(function (id) { var X = P.players[id]; o.pl[id] = { lines: X.lines.map(function (l) { return l.slice(); }), wall: X.wall.map(function (w) { return w.slice(); }), floor: X.floor.slice(), score: X.score - (X.end ? X.end.pts : 0) }; });
    return o;
  }
  function placeScore(w, r, c) {
    var h = 1, v = 1, i;
    for (i = c - 1; i >= 0 && w[r][i]; i--) h++;
    for (i = c + 1; i < 5 && w[r][i]; i++) h++;
    for (i = r - 1; i >= 0 && w[i][c]; i--) v++;
    for (i = r + 1; i < 5 && w[i][c]; i++) v++;
    return h === 1 && v === 1 ? 1 : (h > 1 ? h : 0) + (v > 1 ? v : 0);
  }
  function lastTake(P, A) { // 這一輪最後一次拿磁磚和結算在同一次更新裡：拿的來源只剩一個、只有一種顏色，所以推得回來
    var src = [];
    A.fac.forEach(function (f, i) { if (f.length) src.push({ c: false, t: f }); });
    if (A.center.length) src.push({ c: true, t: A.center });
    if (src.length !== 1) return null;
    var tl = src[0].t, color = tl[0], id = A.turn, X = P.players[id], B = A.pl[id];
    if (!X || !B || tl.some(function (x) { return x !== color; })) return null;
    var line = -1;
    for (var r = 0; r < 5 && line < 0; r++) {
      if (X.lines[r].length > B.lines[r].length) line = r;
      else if (B.lines[r].length < r + 1 && X.wall[r].some(function (w, c) { return w && !B.wall[r][c]; })) line = r;
    }
    var fl = B.floor.slice(), fit = line >= 0 ? Math.min(tl.length, line + 1 - B.lines[line].length) : 0;
    if (src[0].c && A.marker) fl.push("F");
    for (var k = 0; k < tl.length - fit && fl.length < 7; k++) fl.push(color);
    return { id: id, floor: fl };
  }
  function summarize(P, A) {
    var tk = lastTake(P, A), out = { round: A.round, ended: P.step !== "pick", rows: {}, any: false, anim: false };
    P.order.forEach(function (id) {
      var X = P.players[id], B = A.pl[id]; if (!X || !B) return;
      var G = X.gain, wall = B.wall.map(function (w) { return w.slice(); }), put = [], r, c;
      if (G && G.put) put = G.put.map(function (p) { return { r: p.r, c: p.c, s: p.s }; });
      else for (r = 0; r < 5; r++) for (c = 0; c < 5; c++) if (X.wall[r][c] && !B.wall[r][c]) { wall[r][c] = 1; put.push({ r: r, c: c, s: placeScore(wall, r, c) }); }
      var plus = put.reduce(function (a, p) { return a + p.s; }, 0), after = X.score - (X.end ? X.end.pts : 0), before = B.score;
      var lines = X.lines.map(function (l) { return l.slice(); });
      put.forEach(function (p) { lines[p.r] = []; for (var i = 0; i <= p.r; i++) lines[p.r].push(wallColor(p.r, p.c)); });
      var floor = tk && tk.id === id ? tk.floor : B.floor.slice(), calc = floorCost(P, X, 0, floor.length), pen = G ? G.pen : after > 0 ? after - before - plus : calc;
      if (pen !== calc) floor = null; // 中間漏掉了更新，地板的樣子對不上：只寫扣分
      out.rows[id] = { put: put, plus: plus, pen: pen, before: before, after: after, lines: lines, floor: floor, wall: X.wall };
      if (put.length || pen || after !== before) out.any = true;
    });
    return out;
  }

  // ── 狀態變化、送出 ──
  function reset() { sel = null; sheet = ""; key = ""; sent = ""; snap = null; sum = null; sumOpen = false; jobs = []; }
  function watch(P) {
    var s = S(), g = s.gid || "";
    if (gid !== g) { reset(); gid = g; }
    if (s.notice && s.notice.seq !== sentN && sent) sent = ""; // 被遊戲退回（原因會跳提示），可以再按
    var nk = [g, s.status, P.step, P.turn, P.round, P.last ? P.last.seq : 0].join("|");
    if (nk !== key) { key = nk; sent = ""; sel = null; if (s.status === "ended" && !/^(leave|menu|vol|rules|log|score)$/.test(sheet)) sheet = ""; }
    if (sel && !picked(P)) sel = null;
    // 和上一次的資料比對：新的一輪開始（或遊戲結束）就整理這一輪的結算，同一輪裡有人拿了磁磚就排飛行動畫
    var ended = P.step !== "pick", me = s.me, A = snap;
    if (A && A.gid === g && P.players[me] && A.step === "pick") {
      if ((P.round === A.round + 1 && !ended) || (ended && P.round === A.round)) { var x = summarize(P, A); if (x.any && x.rows[me]) { sum = x; sumOpen = true; sheet = /^(menu|vol|rules|log|score|leave|abort)$/.test(sheet) ? sheet : ""; } }
      else if (P.round === A.round && !ended && (P.last ? P.last.seq : 0) !== A.seq) flyJobs(P, A);
    }
    snap = copy(P);
  }
  function act(a, d) { // 送出後鎖住，避免重複；太久沒回應就讓人再按一次
    if (busy()) return;
    var k0 = key; sent = key; sentN = S().notice ? S().notice.seq : 0; U.send(a, d); U.render();
    setTimeout(function () { if (sent === k0 && key === k0) { sent = ""; U.toast("尚未送出，請再試一次"); U.render(); } }, 7000);
  }
  function load() { if (loaded) return; loaded = true; ["t0", "t1", "t2", "t3", "t4", "mark", "disc", "slot", "floor", "wall", "fr-panel", "btn-pri", "btn-sec"].forEach(function (n) { new Image().src = A(n); }); }
  function focus(id) { setTimeout(function () { var e = document.getElementById(id); if (e) e.focus({ preventScroll: true }); }, 0); }

  V.azul = {
    cls: "azx-on",
    full: function () { return true; },
    intro: function () { U = window.MK_UI; load(); return intro(); },
    // 最後一手和結果常在同一次更新裡：主程式先用這份「結算中」的資料畫一次（看得到最後一輪貼磚），共用的「本局結束」提示過後才換成排名
    settlement: function (v) { return Object.assign({}, v, { status: "playing", turnId: null, party: Object.assign({}, v.party, { step: "settling", final: null }) }); },
    view: function (P) {
      U = window.MK_UI; load(); watch(P);
      if (S().status === "ended" || P.step === "over") return endView(P) + sheetHtml(P);
      return (sum && sumOpen && sum.rows[S().me] ? sumPage(P) : board(P)) + sheetHtml(P);
    },
    after: fly,
    reset: reset,
    click: function (a, v) {
      U = window.MK_UI; var P = S().party;
      if (a === "sheet") {
        if (v) { if (!sheet) from = document.activeElement && document.activeElement.id; sheet = v; U.render(); return focus("axdt"); }
        sheet = ""; U.render(); return from && focus(from);
      }
      if (a === "sum") { sumOpen = false; U.render(); return setTimeout(function () { var e = document.querySelector(".ax-fac .ax-tb, #axb-menu"); if (e) e.focus({ preventScroll: true }); }, 0); }
      if (a === "theme") { theme = theme === "light" ? "dark" : "light"; try { localStorage.setItem("azx_theme", theme); } catch (e) {} U.render(); return focus("axm-theme"); }
      if (!P || !P.players[S().me] || busy()) return;
      if (!mine(P)) return a === "pick" || a === "line" ? U.toast("尚未輪到你") : null;
      if (a === "pick") { var q = v.split(":"); sel = sel && sel.src === q[0] && sel.color === Number(q[1]) ? null : { src: q[0], color: Number(q[1]) }; return U.render(); }
      if (a === "cancel") { sel = null; return U.render(); }
      if (a === "line") {
        var k = picked(P); if (!k) return U.toast("請先點選工坊或中央的一種顏色");
        var r = Number(v), pl = plan(P, P.players[S().me], k, r);
        if (!pl.ok) return U.toast(pl.why);
        var d = { src: sel.src, color: sel.color, line: r }; sel = null; return act("take", d);
      }
    },
  };

  // 開場時主程式還沒有牌局資料，不會轉交 x. 開頭的按鈕：選單、規則、音量自己接
  document.addEventListener("click", function (e) {
    var b = U && S() && S().status === "intro" && e.target.closest && e.target.closest('.azx [data-a="x.sheet"], .azx [data-a="x.theme"]');
    if (b) V.azul.click(b.getAttribute("data-a").slice(2), b.getAttribute("data-v"));
  });
  // 鍵盤：Esc 關閉浮層或取消選取，Tab 留在浮層裡
  document.addEventListener("keydown", function (e) {
    if (!document.querySelector(".ax-app")) return;
    var dlg = document.querySelector(".ax-dlg");
    if (e.key === "Escape" && (sheet || sel)) { e.preventDefault(); return V.azul.click(sheet ? "sheet" : "cancel", ""); }
    if (e.key === "Escape" && sum && sumOpen && document.getElementById("axs-next")) { e.preventDefault(); return V.azul.click("sum", ""); }
    if (e.key === "Tab" && dlg) { var f = [].filter.call(dlg.querySelectorAll("button,input,a[href]"), function (x) { return !x.disabled && x.getClientRects().length; }); if (!f.length) return; var i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); } }
  });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (U && document.querySelector(".ax-app")) U.render(); }, 80); });
})();

