// 娛樂聚寶盆：遊戲畫面（build.py 打包，原始碼在 src/）
MK_CSS("pk","html.nx-on .pk-c { position: relative; flex: none; display: inline-block; width: var(--cw, 46px); aspect-ratio: 224 / 322; padding: 0; margin: 0; border: 0; border-radius: calc(var(--cw, 46px) * .095); background: url(pk/img/pc-f.webp?v=8cc1411b) 0 0 / 1300% 400% no-repeat; box-shadow: 0 1px 2px rgba(0,0,0,.4), 0 calc(var(--cw, 46px) * .05) calc(var(--cw, 46px) * .12) rgba(0,0,0,.42); font: inherit; vertical-align: top; }\nhtml.nx-on .pk-c.m { aspect-ratio: 114 / 163; background-image: url(pk/img/pc-m.webp?v=8cc1411b); }\nhtml.nx-on .pk-c.back { background: url(pk/img/pc-b.webp?v=8cc1411b) center / 100% 100% no-repeat; }\nhtml.nx-on .pk-c.slot { background: #0c5240; box-shadow: inset 0 0 0 1.5px rgba(226,214,170,.34); }\nhtml.nx-on .pk-c.dim { filter: brightness(.56) saturate(.8); }\nhtml.nx-on .pk-c.lit { box-shadow: 0 0 0 2px #ffca4d, 0 0 13px 2px rgba(255,186,50,.9); }\nhtml.nx-on button.pk-c { cursor: pointer; -webkit-tap-highlight-color: transparent; }\nhtml.nx-on .g-poker .nx-main { padding: 6px 8px calc(8px + env(safe-area-inset-bottom)); gap: 6px; }\nhtml.nx-on .g-poker .stage { gap: 7px; align-items: stretch; }\nhtml.nx-on .g-poker .stage > * { width: 100%; }\nhtml.nx-on .g-poker:has(.ptb) { height: 100dvh; min-height: 500px; overflow: hidden; }\nhtml.nx-on .g-poker:has(.ptb) :is(.nx-main, .nx-mid, .stage) { min-height: 0; }\nhtml.nx-on .ptb { position: relative; flex: 1 1 0; min-height: 240px; container-type: size; isolation: isolate; border-radius: 20px; background: radial-gradient(90% 70% at 50% 46%, #1a7a5b, #0e5340 48%, #07342b 88%); box-shadow: inset 0 0 46px rgba(0,0,0,.5); }\nhtml.nx-on .ptb::before { content: \"\"; position: absolute; inset: 13px; border-radius: 13px; box-shadow: inset 0 0 0 1px rgba(255,214,130,.28); pointer-events: none; }\nhtml.nx-on .ptb::after { content: \"\"; position: absolute; z-index: 6; inset: -3px; border: solid transparent; border-width: 16px; border-image: url(hall/img/f-card.webp?v=239ce83d) 45 / 15px stretch; background: linear-gradient(transparent, transparent); pointer-events: none; }\nhtml.nx-on .pt-in { --sw: 66px; --tb: 54px; --bb: 52px; --W: calc(100cqw - 16px - 2 * var(--sw)); --H: calc(100cqh - 18px - var(--tb) - var(--bb)); position: absolute; inset: 9px 8px; }\nhtml.nx-on .pt-seat { position: absolute; z-index: 3; display: flex; align-items: center; gap: 4px; line-height: 1.25; }\nhtml.nx-on .pt-seat .pf { --av: 42px; position: relative; }\nhtml.nx-on .pt-who { display: flex; align-items: center; gap: 8px; }\nhtml.nx-on .pt-who > div { min-width: 0; }\nhtml.nx-on .g-poker .pt-who b { display: block; max-width: 96px; font-size: 14px; font-weight: 800; color: #fff6e0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nhtml.nx-on .g-poker .pt-who small { display: block; font-size: 14px; font-weight: 700; color: #ffe2a2; white-space: nowrap; font-variant-numeric: tabular-nums; }\nhtml.nx-on .pt-who small .ptn { display: inline; font-size: inherit; color: inherit; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) { top: calc(var(--p) * 1%); width: var(--sw); flex-direction: column; transform: translateY(-50%); }\nhtml.nx-on .pt-seat.p-l { left: 0; }\nhtml.nx-on .pt-seat.p-r { right: 0; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .pt-who { flex-direction: column; gap: 3px; text-align: center; }\nhtml.nx-on .g-poker .pt-seat:is(.p-l, .p-r) .pt-who > div > * { max-width: var(--sw); }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .pf { --av: 46px; }\nhtml.nx-on .pt-seat.p-t { top: 4px; left: calc(var(--p) * 1%); transform: translateX(-50%); gap: 10px; min-height: 46px; }\nhtml.nx-on .pt-seat.me { bottom: 4px; left: 50%; transform: translateX(-50%); gap: 10px; min-height: 46px; }\nhtml.nx-on .nx .ptb .pt-seat.me .pt-who { gap: 19px; }\nhtml.nx-on .pt-seat.turn .fc { background: #ffc53d; box-shadow: 0 0 17px 4px rgba(255,180,50,.95); }\nhtml.nx-on .g-poker .pt-seat.turn .pt-who b { color: #ffd35a; }\nhtml.nx-on .pt-seat.off .fc img { filter: grayscale(1) brightness(.6); }\nhtml.nx-on .pt-seat.dead { opacity: .5; }\nhtml.nx-on .pt-seat.dead2 .fc { filter: saturate(.5) brightness(.75); }\nhtml.nx-on .pt-seat.won .fc { background: #ffd35a; box-shadow: 0 0 0 2px rgba(255,240,190,.7), 0 0 20px 6px rgba(255,190,60,.95); }\nhtml.nx-on .pt-seat .pf > i, html.nx-on .pt-seat .pf > em { position: absolute; display: grid; place-items: center; font-style: normal; font-weight: 900; line-height: 1; }\nhtml.nx-on .g-poker .pt-seat .you { z-index: 2; width: 20px; height: 20px; right: -8px; bottom: -4px; font-size: 13px; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .pt-who:has(.tg) { gap: 12px; }\nhtml.nx-on .ptb .pf > i.rg { inset: -5px; z-index: 1; border-radius: 50%; background: conic-gradient(#ffe27a calc(var(--rp, 100) * 1%), rgba(20,8,0,.6) 0); -webkit-mask: radial-gradient(closest-side, transparent calc(100% - 4.5px), #000 calc(100% - 4px)); mask: radial-gradient(closest-side, transparent calc(100% - 4.5px), #000 calc(100% - 4px)); pointer-events: none; }\nhtml.nx-on .ptb .rg.low { background: conic-gradient(#ff5a3c calc(var(--rp, 100) * 1%), rgba(20,8,0,.6) 0); }\nhtml.nx-on .ptb .rg.think { background: conic-gradient(#ffe27a 0 28%, rgba(20,8,0,.5) 0); animation: pkSpin 1.1s linear infinite; }\n@keyframes pkSpin { to { transform: rotate(360deg); } }\nhtml.nx-on .ptb .pf > em.sc { z-index: 3; left: -13px; top: -8px; min-width: 27px; height: 27px; padding: 0 4px; border-radius: 99px; font-size: 15px; color: #ffe9b0; background: linear-gradient(180deg, #4a2b0c, #1d0f04); box-shadow: 0 0 0 1.5px #ffcf6e, 0 2px 5px rgba(0,0,0,.6); font-variant-numeric: tabular-nums; }\nhtml.nx-on .ptb .sc.low { color: #fff; background: linear-gradient(180deg, #ff5a3c, #9c150a) !important; }\nhtml.nx-on .ptb .pf > i.tg { z-index: 2; left: 50%; bottom: -10px; transform: translateX(-50%); height: 21px; padding: 0 7px; border-radius: 7px; font-size: 13px; white-space: nowrap; color: #2a1503; background: linear-gradient(180deg, #fff0b8, #ffb52e); box-shadow: 0 0 0 1.5px #fff3cf, 0 2px 6px rgba(0,0,0,.55); }\nhtml.nx-on .ptb .pf > i.tg.gr { color: #f0e6cf; background: linear-gradient(180deg, #55524a, #2a2823); box-shadow: 0 0 0 1.5px #a89a78, 0 2px 6px rgba(0,0,0,.55); }\nhtml.nx-on .ptb .pf > i.tg.bl { color: #fff; background: linear-gradient(180deg, #3f83e0, #16407f); box-shadow: 0 0 0 1.5px #cfe2ff, 0 2px 6px rgba(0,0,0,.55); }\nhtml.nx-on .ptb .pf > i.tg.pk { color: #fff; background: linear-gradient(180deg, #ff4f86, #a80f45); box-shadow: 0 0 0 1.5px #ffd6e4, 0 0 12px 2px rgba(255,60,120,.85); }\nhtml.nx-on .ptb .pf > i.zj { z-index: 2; left: -7px; top: -4px; width: 20px; height: 20px; border-radius: 50%; font-size: 13px; color: #3a1c05; background: linear-gradient(180deg, #fffdf0, #e8c98a); box-shadow: 0 0 0 1.5px #8a5a1c, 0 2px 4px rgba(0,0,0,.6); }\nhtml.nx-on .fan { --fw: 19px; position: relative; display: flex; padding-right: 3px; }\nhtml.nx-on .fan s { flex: none; width: var(--fw); aspect-ratio: 210 / 304; border-radius: 2px; background: url(pk/img/pc-b.webp?v=8cc1411b) center / 100% 100%; box-shadow: 0 1px 2px rgba(0,0,0,.6); }\nhtml.nx-on .fan s + s { margin-left: calc(var(--fw) * -.82); }\nhtml.nx-on .fan em { position: absolute; right: -9px; bottom: -6px; min-width: 22px; height: 20px; padding: 0 5px; display: grid; place-items: center; border-radius: 99px; font-style: normal; font-size: 14px; font-weight: 800; color: #ffe9b0; background: #1d1108; box-shadow: 0 0 0 1.5px #c79a4e; font-variant-numeric: tabular-nums; }\nhtml.nx-on .fan.hot em { color: #fff; background: linear-gradient(180deg, #ff4f86, #a80f45); box-shadow: 0 0 0 1.5px #ffd6e4, 0 0 12px 3px rgba(255,60,120,.9); animation: pkHot .7s ease-in-out infinite alternate; }\n@keyframes pkHot { to { transform: scale(1.18); } }\nhtml.nx-on .fan.no em { position: static; }\nhtml.nx-on .pt-seat.me .fan { display: none; }\nhtml.nx-on .p-r .fan { padding: 0 0 0 3px; }\nhtml.nx-on .p-r .fan em { right: auto; left: -9px; }\nhtml.nx-on .p-t .lf, html.nx-on .me .lf { flex: none; }\nhtml.nx-on .lf { display: flex; flex-wrap: wrap; justify-content: center; max-width: 72px; --cw: 23px; padding-left: calc(var(--cw) * .5); row-gap: 2px; }\nhtml.nx-on .lf .pk-c { margin-left: calc(var(--cw) * -.5); }\nhtml.nx-on .p-t .lf { max-width: 118px; }\nhtml.nx-on .p-t:has(.lf) { align-items: flex-start; }\nhtml.nx-on .g-poker .ptb .dl { display: block; font-size: 19px; font-weight: 900; line-height: 1.25; color: #f1e6cd; white-space: nowrap; text-shadow: 0 2px 3px rgba(0,0,0,.7); font-variant-numeric: tabular-nums; }\nhtml.nx-on .g-poker .ptb .dl.up { color: #ffd35a; }\nhtml.nx-on .g-poker .ptb .dl.dn { color: #ff9b86; }\nhtml.nx-on .pt-mid { position: absolute; z-index: 2; left: 50%; top: calc(var(--tb) + var(--H) / 2); transform: translate(-50%, -50%); width: calc(var(--W) - 8px); display: grid; justify-items: center; gap: 5px; text-align: center; }\nhtml.nx-on .pt-mid b { white-space: nowrap; font-size: 19px; font-weight: 800; color: #fff6e0; }\nhtml.nx-on .pt-mid > span:not(.pf) { font-size: 15px; font-weight: 700; color: #cfe6d6; }\nhtml.nx-on .pt-mid .xl { --av: 74px; }\nhtml.nx-on .pt-mid .xl .fc { background: #ffd35a; box-shadow: 0 0 24px 6px rgba(255,190,60,.9); }\nhtml.nx-on .pt-mid.end b { font-size: 23px; color: #ffd98a; }\nhtml.nx-on .pt-mid .em { width: 92px; height: 26px; margin-bottom: 4px; opacity: .55; background: radial-gradient(circle, #ffe2a2, #c79a4e); -webkit-mask: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 184 52'%3E%3Cpath d='M20 4C12 16 2 22 2 32c0 6 4 9 9 9 3 0 6-1 7-4 0 5-1 8-4 11h12c-3-3-4-6-4-11 1 3 4 4 7 4 5 0 9-3 9-9C38 22 28 16 20 4zM68 48C60 36 50 28 50 17c0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 11-10 19-18 31zM116 4l15 22-15 22-15-22zM164 4a9 9 0 0 0-7 15 9 9 0 1 0 5 16c0 5-1 9-4 13h12c-3-4-4-8-4-13a9 9 0 1 0 5-16 9 9 0 0 0-7-15z'/%3E%3C/svg%3E\") center / contain no-repeat; mask: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 184 52'%3E%3Cpath d='M20 4C12 16 2 22 2 32c0 6 4 9 9 9 3 0 6-1 7-4 0 5-1 8-4 11h12c-3-3-4-6-4-11 1 3 4 4 7 4 5 0 9-3 9-9C38 22 28 16 20 4zM68 48C60 36 50 28 50 17c0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 11-10 19-18 31zM116 4l15 22-15 22-15-22zM164 4a9 9 0 0 0-7 15 9 9 0 1 0 5 16c0 5-1 9-4 13h12c-3-4-4-8-4-13a9 9 0 1 0 5-16 9 9 0 0 0-7-15z'/%3E%3C/svg%3E\") center / contain no-repeat; }\nhtml.nx-on .g-poker .pt-sort { position: absolute; z-index: 5; left: 9px; bottom: 8px; display: inline-flex; align-items: center; gap: 5px; height: 34px; padding: 0 11px 0 9px; border: 0; border-radius: 99px; background: rgba(3,24,26,.72); box-shadow: inset 0 0 0 1.5px rgba(255,207,110,.65); color: #ffe9bf; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; }\nhtml.nx-on .pt-sort::before { content: \"\"; position: absolute; inset: -7px -6px; }\nhtml.nx-on .pt-sort.r { left: auto; right: 9px; padding: 0 11px; }\nhtml.nx-on .pt-sort i { width: 11px; height: 14px; background: linear-gradient(#ffd35a, #ffd35a) 0 1px / 11px 2px no-repeat, linear-gradient(#ffd35a, #ffd35a) 0 6px / 8px 2px no-repeat, linear-gradient(#ffd35a, #ffd35a) 0 11px / 5px 2px no-repeat; }\nhtml.nx-on .pt-sort:active { transform: scale(.94); }\nhtml.nx-on .pt-bar { position: relative; flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 62px; padding: 0 4px; }\nhtml.nx-on .pt-bar > :first-child { flex: 1 1 0; min-width: 0; }\nhtml.nx-on .pt-bt { flex: none; display: flex; align-items: center; gap: 7px; }\nhtml.nx-on .g-poker .pt-say { text-align: center; }\nhtml.nx-on .g-poker .pt-say .head { font-size: 19px; line-height: 1.35; }\nhtml.nx-on .g-poker .pt-say .desc { margin: 0; font-size: 15px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }\nhtml.nx-on .pt-bar:has(.pt-bt) .pt-say { text-align: left; padding-left: 6px; }\nhtml.nx-on .pt-say .bad { color: #ff9b86; }\nhtml.nx-on .g-poker :is(.pt-go, .pt-b) { flex: none; flex-direction: column; gap: 0; min-width: 88px; min-height: 54px; padding: 0 9px; font-size: 19px; line-height: 1.2; }\nhtml.nx-on .g-poker :is(.pt-go, .pt-b) small { font-size: 13px; font-weight: 700; line-height: 1.2; white-space: nowrap; color: inherit; opacity: .92; }\nhtml.nx-on .g-poker .pt-go:not(:disabled) { animation: pkGo 1.1s ease-in-out infinite alternate; }\n@keyframes pkGo { to { filter: brightness(1.16); } }\nhtml.nx-on .b-pass.hot::before { content: \"\"; position: absolute; z-index: -1; inset: 1px; border-radius: 50%; box-shadow: 0 0 0 3px rgba(255,214,110,.9), 0 0 22px 8px rgba(255,150,40,.9); animation: mjGl .55s ease-in-out infinite alternate; }\nhtml.nx-on .pk-kinds { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }\nhtml.nx-on .g-poker .pk-k { display: inline-flex; align-items: center; gap: 5px; min-height: 42px; padding: 0 12px; border: 0; border-radius: 99px; background: rgba(0,0,0,.35); box-shadow: inset 0 0 0 1.5px #d99a42; color: #ffe9bf; font: inherit; font-size: 16px; font-weight: 700; cursor: pointer; }\nhtml.nx-on .pk-k small { font-size: 13px; color: #cbb98f; }\nhtml.nx-on .g-poker .pk-k.on { background: linear-gradient(180deg, #ffdf8a, #e5a135); color: #1d1004; }\nhtml.nx-on .pk-k.on small { color: #5a3a0c; }\nhtml.nx-on .pk-k:active { transform: scale(.94); }\nhtml.nx-on .pk-kinds.many { gap: 5px; }\nhtml.nx-on .g-poker .many .pk-k { min-height: 29px; padding: 0 9px; font-size: 14px; gap: 4px; }\nhtml.nx-on .ab { display: flex; gap: 8px; }\nhtml.nx-on .g-poker .ab > .btn { flex: 1 1 0; min-width: 0; min-height: 58px; font-size: 20px; }\nhtml.nx-on .pre { display: flex; }\nhtml.nx-on .bets { display: flex; justify-content: space-around; }\nhtml.nx-on .chb { position: relative; width: 62px; height: 60px; padding: 0; border: 0; background: none; cursor: pointer; font: inherit; -webkit-tap-highlight-color: transparent; transition: transform .1s; }\nhtml.nx-on .chb i { position: absolute; left: 0; right: 0; bottom: 0; aspect-ratio: 96 / 76; background: url(pk/img/pk-chip.webp?v=8cc1411b) calc(var(--c) * 25%) 0 / 500% 100%; filter: drop-shadow(0 4px 5px rgba(0,0,0,.6)); }\nhtml.nx-on .chb b { position: absolute; left: 50%; top: 11px; transform: translateX(-50%); min-width: 34px; padding: 1px 5px; border-radius: 99px; background: rgba(20,8,2,.82); font-size: 16px; font-weight: 900; line-height: 1.3; color: #fff3cf; text-align: center; box-shadow: 0 0 0 1px rgba(255,231,172,.8); }\nhtml.nx-on .chb:active { transform: translateY(-4px) scale(1.05); }\nhtml.nx-on .chb:disabled { opacity: .35; filter: grayscale(.8); }\nhtml.nx-on .g-poker .pk-tray { flex: none; padding: 21px 10px 14px; }\nhtml.nx-on .pk-tray::before { border-image: url(hall/img/f-card.webp?v=239ce83d) 45 / 15px stretch !important; background: linear-gradient(transparent, transparent) !important; }\nhtml.nx-on .g-poker .pk-tray::after { content: \"\"; position: absolute; z-index: -2; inset: 4px; border-radius: 15px; background: linear-gradient(180deg, #5a2c1a, #2e140b 55%, #40200f); }\nhtml.nx-on .g-poker .pk-tray:is(.my, :has(.my))::after { background: linear-gradient(180deg, #8a5316, #46210c 55%, #5e3410); box-shadow: inset 0 0 22px rgba(255,180,60,.4); }\nhtml.nx-on .pk-hand { --cw: min(74px, calc((100vw - 58px) / (1 + (var(--k) - 1) * .76))); display: flex; flex-direction: column; align-items: center; touch-action: none; user-select: none; -webkit-user-select: none; }\nhtml.nx-on .pk-hr { display: flex; justify-content: center; }\nhtml.nx-on .pk-hr .pk-c + .pk-c { margin-left: calc(var(--cw) * -.24); }\nhtml.nx-on .pk-hr .pk-c + .pk-c.gp { margin-left: calc(var(--cw) * .06); }\nhtml.nx-on .pk-hand.two .pk-hr + .pk-hr { position: relative; z-index: 2; margin-top: calc(var(--cw) * -.68); }\nhtml.nx-on .pk-hand .pk-c { touch-action: none; transition: transform .13s cubic-bezier(.3,1.5,.5,1); box-shadow: -1px 0 2px rgba(0,0,0,.3), 0 2px 5px rgba(0,0,0,.45); }\nhtml.nx-on .pk-hand .pk-c.sel { transform: translateY(calc(var(--cw) * -.2)); box-shadow: 0 0 0 2.5px #ffca4d, 0 0 15px 3px rgba(255,180,50,.95); }\nhtml.nx-on .pk-hand .pk-c.lit { box-shadow: 0 0 0 2px #ffca4d, 0 0 11px 1px rgba(255,186,50,.85); }\nhtml.nx-on .pk-hand .pk-c.go { z-index: 9; box-shadow: 0 0 0 3px #ff8a3d, 0 8px 22px rgba(255,120,40,.95) !important; }\nhtml.nx-on .pk-hand .pk-c u { position: absolute; z-index: 2; left: 3px; top: -16px; height: 20px; padding: 0 6px; display: grid; place-items: center; border-radius: 7px; background: linear-gradient(180deg, #ff5a3c, #a3160a); box-shadow: 0 0 0 1.5px #ffd9b8, 0 2px 5px rgba(0,0,0,.5); font-size: 13px; font-weight: 800; line-height: 1; color: #fff; text-decoration: none; white-space: nowrap; }\nhtml.nx-on .pk-hand .pk-c.sel u { display: none; }\nhtml.nx-on .pk-empty { padding: 20px 8px; text-align: center; font-size: 18px; font-weight: 700; color: #ffe9bf; }\nhtml.nx-on .g-poker .pk-tray.side { flex-direction: row; align-items: center; justify-content: center; gap: 14px; min-height: 128px; }\nhtml.nx-on .pk-two, html.nx-on .pk-few { flex: none; display: flex; --cw: 66px; }\nhtml.nx-on .pk-two .pk-c + .pk-c { margin-left: -14px; }\nhtml.nx-on .pk-two.dead { filter: grayscale(.7) brightness(.55); }\nhtml.nx-on .pk-few { --cw: 62px; }\nhtml.nx-on .pk-few .pk-c + .pk-c { margin-left: calc(min(0px, (100vw - 200px - var(--cw)) / max(1, var(--k) - 1) - var(--cw)) * 1 + -10px); }\nhtml.nx-on .hv { flex: 1 1 0; min-width: 0; display: grid; justify-items: center; gap: 1px; text-align: center; }\nhtml.nx-on .g-poker .hv small { font-size: 14px; font-weight: 700; color: #e6cfa0; }\nhtml.nx-on .hv b { font-size: 24px; font-weight: 900; line-height: 1.25; color: #fff1cf; }\nhtml.nx-on .g-poker .hv span { font-size: 14px; font-weight: 700; color: #ffd35a; line-height: 1.35; min-height: 19px; }\nhtml.nx-on .hv:is(.k1, .k2, .k3) b { color: #ffd35a; }\nhtml.nx-on .hv:is(.k4, .k5, .k6, .k7, .k8) b { color: #ffb52e; text-shadow: 0 0 16px rgba(255,150,30,.95); }\nhtml.nx-on .hv .num { font-size: 50px; line-height: 1.05; font-variant-numeric: tabular-nums; }\nhtml.nx-on .hv.good .num { color: #9df0b4; }\nhtml.nx-on .hv.top .num { color: #ffd35a; text-shadow: 0 0 20px rgba(255,170,40,.95); }\nhtml.nx-on .hv.bust .num { color: #ff8a73; }\nhtml.nx-on .hv .num:not(:empty) { white-space: nowrap; }\nhtml.nx-on .hv.top .num, html.nx-on .hv.bust .num { font-size: 36px; }\nhtml.nx-on .pt-pile { position: absolute; z-index: 2; left: 50%; top: calc(var(--tb) + var(--H) * .43); --cw: min(calc(var(--W) / 3.55), calc(var(--H) / 2.35), 124px); }\nhtml.nx-on .pl-r { position: absolute; display: flex; transform: translate(-50%, -50%); }\nhtml.nx-on .pl-r .pk-c + .pk-c { margin-left: calc(var(--cw) * -.38); }\nhtml.nx-on .pl-r.now { z-index: 3; }\nhtml.nx-on .pl-r.old { filter: brightness(.55) saturate(.8); }\nhtml.nx-on .pl-r.o1 { z-index: 2; transform: translate(-50%, -50%) translate(-9px, -13px) rotate(-6deg) scale(.94); }\nhtml.nx-on .pl-r.o2 { z-index: 1; transform: translate(-50%, -50%) translate(11px, -20px) rotate(7deg) scale(.88); }\nhtml.nx-on .pt-lab { position: absolute; z-index: 4; left: 50%; top: calc(var(--tb) + var(--H) * .43 + min(calc(var(--W) / 3.55), calc(var(--H) / 2.35), 124px) * .8 + 7px); transform: translateX(-50%); display: flex; align-items: center; gap: 7px; padding: 3px 13px 3px 4px; border-radius: 99px; background: rgba(3,24,22,.78); box-shadow: inset 0 0 0 1.5px rgba(255,207,110,.6); font-size: 14px; font-weight: 700; color: #f1e6cd; white-space: nowrap; }\nhtml.nx-on .pt-lab b { padding: 2px 9px; border-radius: 99px; background: linear-gradient(180deg, #fff0b8, #ffb52e); color: #2a1503; font-weight: 800; }\nhtml.nx-on .k7 .pt-in { --sw: 62px; }\nhtml.nx-on .sv { position: absolute; z-index: 2; left: var(--sw); width: var(--W); top: calc(var(--tb) + var(--H) / 2); transform: translateY(-50%); display: grid; gap: min(7px, 1.6cqh); --cw: min(calc(var(--W) * .155), calc((var(--H) - 22px) / 5.74), 84px); --st: calc((var(--W) - var(--cw)) / 12); }\nhtml.nx-on .sv-r { position: relative; height: calc(var(--cw) * 1.43); }\nhtml.nx-on .sv-r > * { position: absolute; left: calc(var(--i) * var(--st)); top: 0; }\nhtml.nx-on .sv-r .pk-c { z-index: 1; box-shadow: -1px 0 2px rgba(0,0,0,.4), 0 2px 4px rgba(0,0,0,.4); }\nhtml.nx-on .sv-r .pk-c.last { box-shadow: 0 0 0 2px #ffca4d, 0 0 12px 2px rgba(255,186,50,.95); }\nhtml.nx-on .sl { width: calc(min(var(--st), var(--cw)) - 1.5px); height: 100%; padding: 0; display: grid; place-items: center; border: 1px solid rgba(214,226,206,.2); border-radius: 4px; background: rgba(3,32,25,.3); font: inherit; }\nhtml.nx-on .sl b { font-size: clamp(13px, calc(var(--cw) * .3), 22px); font-weight: 700; color: rgba(220,232,212,.42); letter-spacing: -.06em; }\nhtml.nx-on .sl.sv7 { border-color: rgba(255,211,90,.55); }\nhtml.nx-on .sl.sv7 b { color: rgba(255,222,140,.75); }\nhtml.nx-on .sl.can { z-index: 2; border: 0; background: linear-gradient(180deg, #ffe9a6, #f0a526); box-shadow: 0 0 0 1.5px #fff6d8, 0 0 14px 3px rgba(255,186,50,.95); cursor: pointer; animation: pkCan .7s ease-in-out infinite alternate; }\nhtml.nx-on .sl.can b { color: #2a1503; font-weight: 900; }\nhtml.nx-on .sl.can.rd b { color: #a80f16; }\nhtml.nx-on .sl.can::after { content: \"\"; position: absolute; inset: -4px -9px; }\nhtml.nx-on .sl.tgt { transform: scale(1.18); z-index: 3; background: linear-gradient(180deg, #fff, #ffd35a); }\n@keyframes pkCan { to { filter: brightness(1.18); } }\nhtml.nx-on .cv { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: #f6c9b4; white-space: nowrap; }\nhtml.nx-on .cv s { width: 12px; aspect-ratio: 210 / 304; border-radius: 1.5px; background: url(pk/img/pc-b.webp?v=8cc1411b) center / 100% 100%; box-shadow: 0 1px 2px rgba(0,0,0,.6); }\nhtml.nx-on .cv.no { color: #a9c7b6; }\nhtml.nx-on .cv.no s { opacity: .45; }\nhtml.nx-on .k7.end .sv { visibility: hidden; }\nhtml.nx-on .deck { position: absolute; z-index: 2; left: 10px; top: 8px; --cw: 34px; width: 44px; height: 56px; }\nhtml.nx-on .deck .pk-c { position: absolute; left: 0; top: 0; }\nhtml.nx-on .deck .pk-c:nth-child(2) { transform: translate(2px, -2px); }\nhtml.nx-on .deck .pk-c:nth-child(3) { transform: translate(4px, -4px); }\nhtml.nx-on .deck em { position: absolute; left: 4px; right: 6px; top: 13px; font-style: normal; font-size: 17px; font-weight: 900; text-align: center; color: #fff3cf; text-shadow: 0 0 5px #000, 0 1px 3px #000; }\nhtml.nx-on .flp { position: absolute; z-index: 4; right: 12px; top: 4px; display: flex; align-items: flex-start; gap: 5px; --cw: 40px; }\nhtml.nx-on .flp small { font-size: 13px; font-weight: 700; color: #ffe3ad; writing-mode: vertical-rl; margin-top: 8px; }\nhtml.nx-on .sea { position: absolute; z-index: 2; left: 50%; top: calc(var(--tb) + var(--H) / 2 + 4px); transform: translate(-50%, -50%); display: grid; grid-template-columns: repeat(var(--c), var(--cw)); justify-content: center; gap: 8px 6px; --cw: min(calc((var(--W) - (var(--c) - 1) * 6px) / var(--c)), calc((var(--H) - (var(--r) - 1) * 8px - 8px) / var(--r) / 1.44), 92px); }\nhtml.nx-on .sea .pk-c.tgt { z-index: 3; box-shadow: 0 0 0 2.5px #ffca4d, 0 0 18px 4px rgba(255,186,50,.95); animation: pkTgt .55s ease-in-out infinite alternate; }\n@keyframes pkTgt { to { transform: translateY(-5px) scale(1.05); } }\nhtml.nx-on .sea .pk-c u { position: absolute; right: -6px; top: -9px; padding: 3px 7px; border-radius: 8px; background: linear-gradient(180deg, #ff5a3c, #a3160a); box-shadow: 0 0 0 1.5px #ffd9b8; color: #fff; font-size: 14px; font-weight: 900; line-height: 1; text-decoration: none; }\nhtml.nx-on .sea.n0 .pt-mid { position: static; transform: none; width: auto; }\nhtml.nx-on .wn { display: flex; align-items: center; justify-content: center; --cw: 20px; position: relative; }\nhtml.nx-on .wn .pk-c + .pk-c { margin-left: calc(var(--cw) * -.42); }\nhtml.nx-on .wn .back { aspect-ratio: 210 / 302; }\nhtml.nx-on .g-poker .wn em { margin-left: 4px; font-style: normal; font-size: 13px; font-weight: 700; color: #cfe6d6; white-space: nowrap; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .wn { flex-wrap: wrap; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .wn em { flex: 0 0 100%; margin: 0; text-align: center; }\nhtml.nx-on .pt-eq { display: flex; align-items: center; gap: 12px; padding-left: 4px; }\nhtml.nx-on .eq { display: flex; align-items: center; gap: 4px; --cw: 32px; }\nhtml.nx-on .eq i { font-style: normal; font-size: 16px; font-weight: 800; color: #ffd98a; }\nhtml.nx-on .eq b { font-size: 17px; font-weight: 800; white-space: nowrap; }\nhtml.nx-on .pt-eq strong { font-size: 19px; font-weight: 900; color: #ffd35a; white-space: nowrap; }\nhtml.nx-on .cp { position: absolute; z-index: 2; left: calc(var(--sw) - 4px); right: calc(var(--sw) - 4px); top: calc(var(--tb) + var(--H) / 2 + 2px); transform: translateY(-50%); display: grid; gap: min(7px, 1.4cqh); --cw: min(calc((var(--W) - 46px) / 3.88), calc((var(--H) - 16px) / 4.32), 88px); }\nhtml.nx-on .cp-l { position: relative; display: flex; align-items: center; gap: 6px; border-radius: 10px; }\nhtml.nx-on .g-poker .cp-l > small { flex: 0 0 44px; display: grid; justify-items: center; font-size: 15px; font-weight: 800; line-height: 1.3; color: #f3e6c8; }\nhtml.nx-on .cp-l small em { font-style: normal; font-size: 14px; font-weight: 700; color: #a9c7b6; white-space: nowrap; }\nhtml.nx-on .cp-l:not(:has(.slot)) small em { color: #ffd35a; font-weight: 900; }\nhtml.nx-on .cp-c { display: flex; }\nhtml.nx-on .cp-c .pk-c + .pk-c { margin-left: calc(var(--cw) * -.28); }\nhtml.nx-on .cp-l.can { cursor: pointer; }\nhtml.nx-on .cp-l.can .cp-c { border-radius: 8px; box-shadow: 0 0 0 2px #ffca4d, 0 0 16px 3px rgba(255,186,50,.85); animation: pkCan .7s ease-in-out infinite alternate; }\nhtml.nx-on .pt-put { position: absolute; left: calc(50px + var(--cw) * 1.94); top: 50%; transform: translate(-50%, -50%); padding: 7px 14px; border-radius: 99px; background: linear-gradient(180deg, #fff0b8, #ffb52e); box-shadow: 0 0 0 1.5px #fff6d8, 0 3px 9px rgba(0,0,0,.6); color: #2a1503; font-style: normal; font-size: 15px; font-weight: 800; white-space: nowrap; pointer-events: none; }\nhtml.nx-on .cp-l:first-child .pt-put { left: calc(50px + var(--cw) * 1.22); }\nhtml.nx-on .cp-l.bad .cp-c { box-shadow: 0 0 0 2px #ff6a4d, 0 0 14px 2px rgba(255,70,40,.85); border-radius: 8px; }\nhtml.nx-on .cp-l.bad small em { color: #ff9b86 !important; }\nhtml.nx-on .rv .pt-in { --cw: min(8.6cqw, calc((100cqh - 216px) / 12.95), 66px); }\nhtml.nx-on .rv.n2 .pt-in { --cw: min(12cqw, calc((100cqh - 136px) / 9.6), 66px); }\nhtml.nx-on .rv .pt-seat { display: grid !important; grid-template: \"w d\" auto \"b b\" auto / 1fr auto; width: auto !important; gap: 5px 8px; }\nhtml.nx-on .rv .pt-who { grid-area: w; }\nhtml.nx-on .rv .cp-b { grid-area: b; }\nhtml.nx-on .rv .pt-seat.won .fc { background: none; box-shadow: none; animation: pkWon .3s var(--te) both; }\n@keyframes pkWon { to { background: #ffd35a; box-shadow: 0 0 0 2px rgba(255,240,190,.7), 0 0 20px 6px rgba(255,190,60,.95); } }\nhtml.nx-on .rv .pt-seat .pt-who { flex-direction: row !important; text-align: left !important; }\nhtml.nx-on .rv .pt-seat .pf { --av: 34px !important; }\nhtml.nx-on .rv .pt-seat:is(.p-l, .p-r) { top: 50%; }\nhtml.nx-on .rv.n4 .pt-seat:is(.p-l, .p-r), html.nx-on .rv.n3 .pt-seat:is(.p-l, .p-r) { top: 50%; }\nhtml.nx-on .rv .pt-seat.p-l { left: 4px; }\nhtml.nx-on .rv .pt-seat.p-r { right: 4px; }\nhtml.nx-on .g-poker .rv .pt-seat .dl { grid-area: d; font-size: 25px; line-height: 1; animation: pkPop .45s var(--t) cubic-bezier(.2,1.6,.4,1) backwards; }\nhtml.nx-on .g-poker .rv .pt-who small { animation: pkFade .3s 1 both; }\nhtml.nx-on .cp-b { position: relative; display: grid; gap: 5px; padding: 5px 47px 5px 5px; border-radius: 10px; background: rgba(2,26,20,.45); box-shadow: inset 0 0 0 1px rgba(255,214,130,.25); }\nhtml.nx-on .pt-seat.me .cp-b { box-shadow: inset 0 0 0 1.5px rgba(255,207,110,.85); }\nhtml.nx-on .ln { position: relative; display: flex; min-width: calc(var(--cw) * 3.32); min-height: calc(var(--cw) * 1.43); }\nhtml.nx-on .ln .fl { position: relative; flex: none; width: var(--cw); height: calc(var(--cw) * 1.43); }\nhtml.nx-on .ln .fl + .fl { margin-left: calc(var(--cw) * -.42); }\nhtml.nx-on .ln .fl .pk-c { position: absolute; left: 0; top: 0; }\nhtml.nx-on .ln .fl .back { animation: pkFb .17s calc(var(--t) + var(--j) * 55ms) ease-in both; }\nhtml.nx-on .ln .fl .m { animation: pkFf .2s calc(var(--t) + 170ms + var(--j) * 55ms) ease-out both; }\n@keyframes pkFb { to { transform: scaleX(0); } }\n@keyframes pkFf { from { transform: scaleX(0); } }\n@keyframes pkPop { from { transform: scale(0); opacity: 0; } }\n@keyframes pkFade { from { opacity: 0; } }\nhtml.nx-on .ln .rt { position: absolute; left: calc(100% + 3px); top: 50%; width: 42px; transform: translateY(-50%); display: grid; justify-items: center; }\nhtml.nx-on .g-poker .ln .ct { font-style: normal; font-size: 13px; font-weight: 700; line-height: 1.25; color: #e6d8b4; white-space: nowrap; animation: pkFade .25s calc(var(--t) + 480ms) both; }\nhtml.nx-on .g-poker .ln .ct:is(.c4, .c5, .c6, .c7, .c8) { color: #ffd35a; font-weight: 900; }\nhtml.nx-on .ln .lp { font-size: 20px; font-weight: 900; line-height: 1.15; color: #cbbf9e; animation: pkPop .35s calc(var(--t) + 620ms) cubic-bezier(.2,1.6,.4,1) backwards; }\nhtml.nx-on .ln .lp.up { color: #ffd35a; }\nhtml.nx-on .ln .lp.dn { color: #ff9b86; }\nhtml.nx-on .cp-b .sp { position: absolute; z-index: 4; left: 50%; top: 50%; transform: translate(-50%, -50%); padding: 4px 13px; border-radius: 10px; background: linear-gradient(180deg, #b06bff, #4a148f); box-shadow: 0 0 0 1.5px #ead6ff, 0 0 16px 3px rgba(160,80,255,.9); font-style: normal; font-size: 18px; font-weight: 900; color: #fff; white-space: nowrap; animation: pkFade .3s calc(var(--t) + 500ms) both; }\nhtml.nx-on .cp-st { --z: 20px; position: relative; flex: none; display: inline-block; width: var(--z); height: calc(var(--z) * .79 + (var(--h) - 1) * var(--z) * .17); }\nhtml.nx-on .cp-st s { position: absolute; left: 0; bottom: calc(var(--i) * var(--z) * .17); width: var(--z); aspect-ratio: 96 / 76; background: url(pk/img/pk-chip.webp?v=8cc1411b) calc(var(--c) * 25%) 0 / 500% 100%; }\nhtml.nx-on .ic { display: inline-block; width: 12px; height: 12px; margin-right: 4px; vertical-align: -1.5px; border-radius: 50%; background: radial-gradient(circle, #ffe7ac 0 24%, #b3211b 26% 50%, #fff3da 52% 68%, #b3211b 70%); }\nhtml.nx-on .bt { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px 1px 3px; border-radius: 99px; background: rgba(2,22,18,.8); box-shadow: inset 0 0 0 1px rgba(255,207,110,.5); white-space: nowrap; }\nhtml.nx-on .g-poker .bt b { max-width: none; font-size: 14px; font-weight: 800; color: #ffe9b0; font-variant-numeric: tabular-nums; }\nhtml.nx-on .bt.wt { padding: 2px 9px; font-size: 13px; font-weight: 700; color: #cfe6d6; }\nhtml.nx-on .kh .pt-in { --sw: 68px; }\nhtml.nx-on .kh.ptb::before { inset: 50px 52px 46px; border-radius: 120px; box-shadow: inset 0 0 0 1.5px rgba(255,214,130,.3), 0 0 0 7px rgba(0,0,0,.09); }\nhtml.nx-on .hb { position: absolute; z-index: 2; left: 50%; top: calc(var(--tb) + var(--H) * .5); transform: translate(-50%, -50%); display: grid; justify-items: center; gap: min(10px, 2.4cqh); }\nhtml.nx-on .pot { display: flex; align-items: flex-end; gap: 8px; }\nhtml.nx-on .pot .cp-st { --z: 30px; }\nhtml.nx-on .pot > span:last-child { display: grid; font-size: 13px; font-weight: 700; line-height: 1.2; color: #cfe6d6; }\nhtml.nx-on .pot b { font-size: 23px; font-weight: 900; line-height: 1.1; color: #ffd98a; font-variant-numeric: tabular-nums; }\nhtml.nx-on .bd { display: flex; gap: 4px; --cw: min(calc((var(--W) - 22px) / 5), calc(var(--H) / 3), 104px); }\nhtml.nx-on .stg { display: flex; gap: 9px; font-size: 14px; font-weight: 800; color: #ffd98a; text-align: center; }\nhtml.nx-on .stg i { font-style: normal; font-size: 13px; font-weight: 700; color: rgba(214,232,206,.42); }\nhtml.nx-on .stg i.on { color: #ffd98a; }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r) .pf { --av: 42px; }\nhtml.nx-on .hk { --cw: 21px; display: flex; }\nhtml.nx-on .hk .pk-c + .pk-c { margin-left: calc(var(--cw) * -.45); transform: rotate(9deg); }\nhtml.nx-on .hk .pk-c:first-child { transform: rotate(-7deg); }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r) .hk { position: absolute; top: 9px; z-index: -1; }\nhtml.nx-on .kh .p-l .hk { left: 51px; }\nhtml.nx-on .kh .p-r .hk { right: 51px; }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r) .bt { position: absolute; top: -9px; }\nhtml.nx-on .kh .p-l .bt { left: 44px; }\nhtml.nx-on .kh .p-r .bt { right: 44px; }\nhtml.nx-on .kh .p-t .bt { position: absolute; left: 50%; top: calc(100% + 5px); transform: translateX(-50%); }\nhtml.nx-on .kh .me .bt { position: absolute; left: calc(100% + 10px); top: 50%; transform: translateY(-50%); }\nhtml.nx-on .hk.up { --cw: 32px; gap: 2px; }\nhtml.nx-on .hk.up .pk-c, html.nx-on .hk.up .pk-c + .pk-c { transform: none; margin: 0; }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r) .hk.up { z-index: 3; top: -2px; left: 50%; right: auto; transform: translateX(-50%); }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r):has(.hk.up) .tg { bottom: -12px; z-index: 5; }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r) .dl { position: absolute; top: -26px; left: 50%; transform: translateX(-50%); }\nhtml.nx-on .kh .p-t .dl { position: absolute; left: 50%; top: 100%; transform: translateX(-50%); }\nhtml.nx-on .kh .me .dl { position: absolute; left: calc(100% + 10px); top: 50%; transform: translateY(-50%); }\nhtml.nx-on .rs { flex: 1 1 0; min-width: 0; display: grid; gap: 13px; }\nhtml.nx-on .rs .pre { gap: 6px; }\nhtml.nx-on .rs .pre button { flex: 1 1 0; min-width: 0; height: 44px; padding: 0; display: grid; align-content: center; border: 0; border-radius: 11px; background: rgba(0,0,0,.4); box-shadow: inset 0 0 0 1.5px #d99a42; color: #ffe9bf; font: inherit; font-size: 15px; font-weight: 800; line-height: 1.2; cursor: pointer; }\nhtml.nx-on .g-poker .rs .pre small { font-size: 13px; color: #d9c79c; }\nhtml.nx-on .rs .pre .cur { background: linear-gradient(180deg, #ffdf8a, #e5a135); color: #1d1004; }\nhtml.nx-on .g-poker .rs .pre .cur small { color: #4a2c06; }\nhtml.nx-on .rs-n { display: flex; align-items: center; gap: 9px; }\nhtml.nx-on .rs-n button { flex: none; width: 38px; height: 36px; padding: 0; border: 0; border-radius: 10px; background: rgba(0,0,0,.4); box-shadow: inset 0 0 0 1.5px #d99a42; color: #ffe9bf; font: inherit; font-size: 21px; font-weight: 800; line-height: 1; cursor: pointer; }\nhtml.nx-on .rs input { -webkit-appearance: none; appearance: none; flex: 1 1 0; min-width: 0; height: 32px; margin: 0; background: none; touch-action: pan-x; }\nhtml.nx-on .rs input::-webkit-slider-runnable-track { height: 9px; border-radius: 9px; background: linear-gradient(90deg, #ffd35a, #e5601f); box-shadow: 0 0 0 1.5px #3a2106; }\nhtml.nx-on .rs input::-moz-range-track { height: 9px; border-radius: 9px; background: linear-gradient(90deg, #ffd35a, #e5601f); }\nhtml.nx-on .rs input::-webkit-slider-thumb { -webkit-appearance: none; width: 34px; height: 27px; margin-top: -9px; background: url(pk/img/pk-chip.webp?v=8cc1411b) 0 0 / 500% 100%; filter: drop-shadow(0 2px 3px rgba(0,0,0,.6)); }\nhtml.nx-on .rs input::-moz-range-thumb { width: 34px; height: 27px; border: 0; background: url(pk/img/pk-chip.webp?v=8cc1411b) 0 0 / 500% 100%; }\nhtml.nx-on .g-poker .ab > .w2 { flex: 1.7 1 0; }\nhtml.nx-on .w2 b { font-size: 17px; }\nhtml.nx-on .kb .pt-in { --tb: 0px; }\nhtml.nx-on .bk { position: absolute; z-index: 2; left: 50%; top: 8px; transform: translateX(-50%); display: grid; justify-items: center; gap: 7px; }\nhtml.nx-on .bk-w { display: flex; align-items: center; gap: 9px; }\nhtml.nx-on .bk-w .pf { --av: 34px; position: relative; }\nhtml.nx-on .bk-w b { font-size: 16px; font-weight: 800; color: #ffd98a; }\nhtml.nx-on .g-poker .bk-w > div { display: flex; align-items: baseline; gap: 7px; }\nhtml.nx-on .g-poker .bk-w small { font-size: 14px; font-weight: 700; color: #f1e6cd; }\nhtml.nx-on .dl0 > i:last-child { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #7a1f16, #3a0a06); box-shadow: 0 0 0 2px #d9a659; }\nhtml.nx-on .dl0 > i:last-child::after { content: \"莊\"; position: absolute; inset: 0; display: grid; place-items: center; font: 900 17px / 1 var(--serif); color: #ffe2a2; }\nhtml.nx-on .bk-w.turn b { color: #fff; }\nhtml.nx-on .bk-c { position: relative; display: flex; --cw: min(17cqw, 20cqh, 116px); }\nhtml.nx-on .bk-c .pk-c + .pk-c { margin-left: calc(var(--cw) * (min(0, 2.6 - var(--k)) * .16 - .1)); }\nhtml.nx-on .bk-c .pk-c.slot + .slot { margin-left: 6px; }\nhtml.nx-on .g-poker .ptb .pv { position: absolute; z-index: 4; left: 50%; bottom: -10px; transform: translateX(-50%); min-width: 28px; padding: 1px 8px; border-radius: 99px; background: #1d1108; box-shadow: 0 0 0 1.5px #c79a4e, 0 2px 6px rgba(0,0,0,.6); font-size: 16px; font-weight: 900; line-height: 1.35; text-align: center; color: #fff1cf; white-space: nowrap; }\nhtml.nx-on .g-poker .ptb .pv.xl { font-size: 21px; bottom: -14px; padding: 1px 13px; }\nhtml.nx-on .g-poker .ptb .pv.good { color: #9df0b4; }\nhtml.nx-on .g-poker .ptb .pv.top { color: #2a1503; background: linear-gradient(180deg, #fff0b8, #ffb52e); box-shadow: 0 0 0 1.5px #fff3cf, 0 0 14px 3px rgba(255,170,40,.9); }\nhtml.nx-on .g-poker .ptb .pv.bust { color: #fff; background: linear-gradient(180deg, #8d3a2a, #44130b); box-shadow: 0 0 0 1.5px #ff9b86; }\nhtml.nx-on .bh { position: relative; display: flex; --cw: 34px; }\nhtml.nx-on .bh .pk-c + .pk-c { margin-left: calc(var(--cw) * -.5); }\nhtml.nx-on .bh .back { aspect-ratio: 114 / 163; }\nhtml.nx-on .bx { position: absolute; top: 0; display: flex; flex-direction: column; gap: 13px; }\nhtml.nx-on .p-l .bx { left: calc(100% + 1px); align-items: flex-start; }\nhtml.nx-on .p-r .bx { right: calc(100% + 1px); align-items: flex-end; }\nhtml.nx-on .bx:not(:has(.bh)) { top: 10px; }\nhtml.nx-on .kb .me :is(.bt, .dl) { position: absolute; left: calc(100% + 10px); top: 50%; transform: translateY(-50%); }\nhtml.nx-on .kb .me .bt .cp-st { --z: 26px; }\nhtml.nx-on .shoe { position: absolute; z-index: 2; right: 12px; top: 10px; --cw: 27px; width: 34px; height: 46px; }\nhtml.nx-on .shoe .pk-c { position: absolute; left: 0; top: 4px; }\nhtml.nx-on .shoe .pk-c:nth-child(2) { transform: translate(2px, -2px); }\nhtml.nx-on .shoe .pk-c:nth-child(3) { transform: translate(4px, -4px); }\nhtml.nx-on .pt-rule { position: absolute; z-index: 1; left: 50%; bottom: 60px; transform: translateX(-50%); width: calc(var(--W) - 20px); font-size: 14px; font-weight: 700; line-height: 1.45; text-align: center; color: rgba(255,226,162,.62); }\nhtml.nx-on .kb:is(.n4, .n5, .n6, .n7) .pt-rule { display: none; }\nhtml.nx-on .kb:is(.n5, .n6, .n7) .pt-seat:is(.p-l, .p-r) .pf { --av: 36px; }\nhtml.nx-on .kb:is(.n5, .n6, .n7) .pt-seat:is(.p-l, .p-r) { gap: 0; }\nhtml.nx-on .kb:is(.n5, .n6, .n7) .bx { gap: 9px; }\nhtml.nx-on .kb:is(.n5, .n6, .n7) .bh { --cw: 30px; }\nhtml.nx-on .kb:is(.n6, .n7) .bk-c { --cw: min(12.5cqw, 15cqh, 100px); }\nhtml.nx-on .pkw img { width: auto; }\nhtml.nx-on .pkx-g { width: 0; height: 0; z-index: 2; will-change: transform; }\nhtml.nx-on .pkx-g .pk-c { position: absolute; left: calc(var(--cw) * -.5); top: calc(var(--cw) * -.72); box-shadow: 0 9px 16px rgba(0,0,0,.5); }\nhtml.nx-on .pkx-n { z-index: 4; font: 900 25px / 1 var(--sans, sans-serif); color: #ffe27a; -webkit-text-stroke: 5px #5a1a05; paint-order: stroke fill; white-space: nowrap; }\nhtml.nx-on .pkx-n.big { font-size: 38px; }\nhtml.nx-on .pkx-c { z-index: 2; width: 26px; aspect-ratio: 96 / 76; background: url(pk/img/pk-chip.webp?v=8cc1411b) calc(var(--c) * 25%) 0 / 500% 100%; filter: drop-shadow(0 4px 4px rgba(0,0,0,.5)); }\nhtml.nx-on .pkx-flash { inset: 0; background: radial-gradient(circle at 50% 40%, rgba(255,250,220,.95), rgba(255,170,60,.5) 45%, transparent 75%); }\nhtml.nx-on .pkx-hole { z-index: 3; width: 34px; height: 34px; background: radial-gradient(circle, #050302 0 20%, #2a1a10 22% 27%, rgba(255,230,180,.85) 29% 34%, rgba(60,30,12,.55) 36% 48%, transparent 62%), conic-gradient(from 12deg, rgba(20,10,4,.75) 0 4deg, transparent 5deg 47deg, rgba(20,10,4,.7) 48deg 51deg, transparent 52deg 110deg, rgba(20,10,4,.75) 111deg 115deg, transparent 116deg 190deg, rgba(20,10,4,.7) 191deg 194deg, transparent 195deg 262deg, rgba(20,10,4,.75) 263deg 267deg, transparent 268deg); border-radius: 50%; }\nhtml.nx-on .pkhu .wd { height: min(calc(84vw / var(--w)), 44vh, 380px); max-width: 94vw; }\nhtml.nx-on .pkhu .wn b { display: grid; }\nhtml.nx-on .pkhu .wn small { font-size: 17px; font-weight: 700; color: #ffd35a; }\n@media (max-height: 640px) and (max-width: 999px) {\nhtml.nx-on .pt-in { --tb: 46px; --bb: 44px; }\nhtml.nx-on .pt-seat .pf { --av: 36px; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .pf { --av: 38px; }\nhtml.nx-on .pt-seat:is(.p-t, .me) { min-height: 38px; }\nhtml.nx-on .pt-bar { height: 57px; }\nhtml.nx-on .g-poker .pk-tray { padding: 19px 10px 11px; }\nhtml.nx-on .pk-hand { --cw: min(68px, calc((100vw - 58px) / (1 + (var(--k) - 1) * .76))); }\nhtml.nx-on .g-poker .pk-tray.side { min-height: 112px; }\nhtml.nx-on .pk-two, html.nx-on .pk-few { --cw: 58px; }\nhtml.nx-on .hv .num { font-size: 42px; }\nhtml.nx-on .g-poker .ab > .btn { min-height: 52px; }\nhtml.nx-on .g-poker .pt-sort { height: 30px; }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r) .pf, html.nx-on .kb .pt-seat:is(.p-l, .p-r) .pf { --av: 34px; }\nhtml.nx-on .kh .p-l .hk { left: 48px; }\nhtml.nx-on .kh .p-r .hk { right: 48px; }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r) .hk { top: 4px; }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r), html.nx-on .kb .pt-seat:is(.p-l, .p-r) { gap: 0; line-height: 1.15; }\nhtml.nx-on .pk-empty { padding: 12px 8px; }\nhtml.nx-on .rs { gap: 8px; }\nhtml.nx-on .rs .pre button { height: 40px; }\nhtml.nx-on .pt-lab { font-size: 13px; }\n}\n@media (max-height: 540px) and (min-width: 560px) and (max-width: 999px) {\nhtml.nx-on .g-poker:has(.ptb) { min-height: 300px; }\nhtml.nx-on .g-poker:has(.ptb) .nx-top { position: absolute; z-index: 20; right: 8px; top: 8px; left: auto; width: 50px; height: 44px; min-height: 0; padding: 0; border: 0; border-image: none; background: none; box-shadow: none; }\nhtml.nx-on .g-poker:has(.ptb) .nx-top::before, html.nx-on .g-poker:has(.ptb) .nx-top::after, html.nx-on .g-poker:has(.ptb)::before, html.nx-on .g-poker:has(.ptb)::after { display: none; }\nhtml.nx-on .g-poker:has(.ptb) .nx-top > :not(.nx-menu) { display: none; }\nhtml.nx-on .g-poker:has(.ptb) .nx-menu { width: 50px; height: 44px; margin: 0; border-radius: 12px; background: rgba(3,24,26,.8); }\nhtml.nx-on .g-poker .nx-main { padding: 5px calc(6px + env(safe-area-inset-right)) 5px calc(6px + env(safe-area-inset-left)); }\nhtml.nx-on .g-poker .stage:has(.ptb) { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 5px; }\nhtml.nx-on .stage:has(.ptb) > :is(.ptb, .pt-bar) { grid-area: 1 / 1; }\nhtml.nx-on .stage:has(.ptb) > .pk-tray { grid-area: 2 / 1; }\nhtml.nx-on .stage:has(.rv) > .ptb { grid-row: 1 / 3; }\nhtml.nx-on .ptb { min-height: 170px; }\nhtml.nx-on .pt-in { --sw: 120px; --tb: 8px; --bb: 6px; }\nhtml.nx-on .g-poker .stage:has(.ptb) > .pt-bar { z-index: 8; place-self: end; margin: 0 14px 10px 0; padding: 0; height: 50px; width: auto; max-width: 38%; }\nhtml.nx-on .g-poker .pt-say .head { font-size: 16px; }\nhtml.nx-on .g-poker .pt-say .desc { font-size: 13px; -webkit-line-clamp: 1; }\nhtml.nx-on .pt-say { padding: 3px 12px; border-radius: 12px; background: rgba(3,24,26,.72); }\nhtml.nx-on .g-poker :is(.pt-go, .pt-b) { min-width: 74px; min-height: 46px; font-size: 17px; }\nhtml.nx-on .g-poker .ab > .btn { min-width: 78px; min-height: 46px; font-size: 17px; }\nhtml.nx-on .g-poker .pt-bar .mjb { width: 46px; height: 46px; }\nhtml.nx-on .g-poker .pk-k, html.nx-on .g-poker .many .pk-k { min-height: 27px; padding: 0 8px; font-size: 13px; }\nhtml.nx-on .chb { width: 48px; height: 46px; }\nhtml.nx-on .chb b { top: 6px; font-size: 14px; }\nhtml.nx-on .pt-in { --cl: 246px; --cr: 104px; --W: calc(100cqw - 16px - var(--cl) - var(--cr)); --mx: calc(var(--cl) + var(--W) / 2); --sw: 84px; }\nhtml.nx-on .pt-seat.p-t, html.nx-on .pt-seat.me { left: 94px; transform: none; }\nhtml.nx-on .pt-seat.p-t { top: 5px; }\nhtml.nx-on .pt-seat.me { bottom: 5px; }\nhtml.nx-on .pt-pile, html.nx-on .pt-lab, html.nx-on .pt-mid, html.nx-on .sea, html.nx-on .hb { left: var(--mx); }\nhtml.nx-on .sv, html.nx-on .cp { left: var(--cl); width: var(--W); right: auto; }\nhtml.nx-on .cp { width: max-content; }\nhtml.nx-on .g-poker .pt-sort { left: 6px; bottom: 6px; height: 30px; padding: 0 9px 0 8px; font-size: 13px; }\nhtml.nx-on .g-poker .pt-sort.r { left: auto; right: 104px; bottom: 68px; }\nhtml.nx-on .pt-pile { --cw: min(calc(var(--H) / 2.15), 84px); top: 45%; }\nhtml.nx-on .pt-lab { top: auto; bottom: 4px; }\nhtml.nx-on .flp, html.nx-on .shoe { right: 66px; }\nhtml.nx-on .deck { --cw: 28px; left: 4px; top: 2px; width: 34px; height: 44px; }\nhtml.nx-on .deck em { top: 9px; font-size: 15px; }\nhtml.nx-on .ptb:has(.deck) .pt-seat.p-l { top: 51%; gap: 4px; }\nhtml.nx-on .p-t .lf, html.nx-on .me .lf { max-width: 100px; }\nhtml.nx-on .kh .pt-in, html.nx-on .kb .pt-in { --cl: 190px; --cr: 190px; --mx: 50%; }\nhtml.nx-on .kh .pt-seat.p-t { left: calc(var(--p) * 1%); transform: translateX(-50%); }\nhtml.nx-on .kh .pt-seat.me, html.nx-on .kb .pt-seat.me { left: calc(50% - 96px); }\nhtml.nx-on :is(.kh, .kb) .pt-seat:is(.p-l, .p-r) { flex-direction: row; width: auto; gap: 7px; }\nhtml.nx-on :is(.kh, .kb) .pt-seat.p-r { flex-direction: row-reverse; top: calc(var(--p) * .87%); }\nhtml.nx-on :is(.kh, .kb) .pt-seat:is(.p-l, .p-r) .pt-who { flex-direction: row; gap: 7px; text-align: left; }\nhtml.nx-on :is(.kh, .kb) .pt-seat.p-r .pt-who { flex-direction: row-reverse; text-align: right; }\nhtml.nx-on .kh .pt-seat:is(.p-l, .p-r) :is(.hk, .hk.up, .bt, .dl), html.nx-on .kh .pt-seat:is(.p-l, .p-r) .hk.up, html.nx-on .kh .pt-seat.p-t :is(.bt, .dl) { position: static; transform: none; z-index: auto; }\nhtml.nx-on .kh .hk.up { --cw: 25px; }\nhtml.nx-on .kb .bx { top: -8px; flex-direction: row; align-items: center !important; }\nhtml.nx-on .kb .p-l .bx { left: calc(100% + 7px); }\nhtml.nx-on .kb .p-r .bx { right: calc(100% + 7px); flex-direction: row-reverse; }\nhtml.nx-on .kb .bx:not(:has(.bh)) { top: 6px; }\nhtml.nx-on .hb { top: calc(50% + 16px); gap: 5px; }\nhtml.nx-on .pot .cp-st { --z: 22px; }\nhtml.nx-on .pot b { font-size: 19px; }\nhtml.nx-on .bd { --cw: min(calc((100cqh - 100px) / 1.55), 74px); }\nhtml.nx-on .kh.ptb::before { display: none; }\nhtml.nx-on .bk-c, html.nx-on .kb:is(.n6, .n7) .bk-c { --cw: min(24cqh, 66px); }\nhtml.nx-on .bk { top: 2px; gap: 4px; }\nhtml.nx-on .bk-w .pf { --av: 28px; }\nhtml.nx-on .pt-rule { display: none; }\nhtml.nx-on .g-poker .pk-tray { padding: 15px 10px 8px; }\nhtml.nx-on .pk-hand { --cw: min(56px, 15dvh, calc((100vw - 70px) / (1 + (var(--n) - 1) * .82))); flex-direction: row; justify-content: center; }\nhtml.nx-on .pk-hr .pk-c + .pk-c, html.nx-on .pk-hand.two .pk-hr + .pk-hr { margin: 0 0 0 calc(var(--cw) * -.18); }\nhtml.nx-on .pk-hr .pk-c + .pk-c.gp { margin-left: calc(var(--cw) * .1); }\nhtml.nx-on .g-poker .pk-tray.side { min-height: 0; }\nhtml.nx-on .pk-two, html.nx-on .pk-few { --cw: 46px; }\nhtml.nx-on .hv .num { font-size: 32px; }\nhtml.nx-on .hv b { font-size: 19px; }\nhtml.nx-on .g-poker .hv span { min-height: 0; }\nhtml.nx-on .pk-empty { padding: 6px; font-size: 16px; }\nhtml.nx-on .rs { grid-template-columns: 1fr 1fr; align-items: center; }\nhtml.nx-on .pt-seat.p-r { top: 56px; transform: none; }\nhtml.nx-on .rv .pt-seat.p-r { top: 50%; transform: translateY(-50%); }\nhtml.nx-on :is(.kh, .kb) .pt-seat.p-r { top: calc(46px + (100cqh - 58px) * var(--p) / 100); transform: translateY(-50%); }\nhtml.nx-on .g-poker .ptb .dl { font-size: 17px; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .lf { --cw: 18px; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r):has(.lf) { gap: 3px; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r):has(.lf) .pf { --av: 32px; }\nhtml.nx-on .pt-seat.p-r:has(.lf) { top: 54px; }\nhtml.nx-on .k7 .pt-in { --cl: 262px; }\nhtml.nx-on .k7 .p-t .cv { position: absolute; right: 0; top: calc(100% - 1px); }\nhtml.nx-on .k7 .lf { max-width: 84px; }\nhtml.nx-on .stage:has(.k7) > .pt-bar { max-width: 100px; margin-right: 8px; }\nhtml.nx-on .stage:has(.k7) > .pt-bar:has(.pt-go) .pt-say { display: none; }\nhtml.nx-on .stage:has(.k7) > .pt-bar .pt-say { padding: 4px 8px; text-align: center; }\nhtml.nx-on .g-poker .stage:has(.k7) > .pt-bar .pt-say .head { font-size: 15px; white-space: normal; }\nhtml.nx-on .g-poker .stage:has(.k7) > .pt-bar .pt-say .desc { display: none; }\nhtml.nx-on .pt-mid.end { top: 41%; gap: 2px; }\nhtml.nx-on .pt-mid.end .xl { --av: 58px; }\nhtml.nx-on .g-poker .stage:has(.pt-mid.end) > .pt-bar { place-self: end center; max-width: 60%; margin: 0 0 8px 142px; height: 42px; }\nhtml.nx-on .stage:has(.k7 .pt-mid.end) > .pt-bar { margin-left: 158px; }\nhtml.nx-on .g-poker .stage:has(.kh, .kb) > .pt-bar { grid-area: 2 / 1; place-self: center end; max-width: 300px; margin: 0 12px 0 0; }\nhtml.nx-on .stage:has(.kh, .kb) > .pk-tray.side { padding-right: 280px; }\nhtml.nx-on .stage:has(.kh, .kb) > .pt-bar .pt-say { background: rgba(3,24,26,.5); }\nhtml.nx-on .hb { top: 50%; gap: 4px; }\nhtml.nx-on .stg { display: none; }\nhtml.nx-on .bd { --cw: min(calc((100cqh - 143px) / 1.45), 76px); }\nhtml.nx-on .kh .pt-seat:has(.dl) .pt-who small { visibility: hidden; }\nhtml.nx-on .g-poker .kh .pt-seat:is(.p-l, .p-r, .p-t, .me) .dl { position: absolute; top: auto; bottom: -1px; left: 43px; right: auto; transform: none; }\nhtml.nx-on .g-poker .kh .pt-seat.p-r .dl { left: auto; right: 43px; }\nhtml.nx-on .rs { grid-template-columns: 1fr; gap: 7px; }\nhtml.nx-on .rs .pre button { height: 34px; display: flex; align-items: center; justify-content: center; gap: 5px; }\nhtml.nx-on .rs-n button { height: 32px; }\nhtml.nx-on .g-poker .rs .pre small { font-size: 13px; }\nhtml.nx-on .stage:has(.kh) > .pk-tray.side { min-height: 100px; }\nhtml.nx-on .kb:is(.n5, .n6, .n7) .bh { --cw: 25px; display: flex; align-items: center; }\nhtml.nx-on .g-poker .kb:is(.n5, .n6, .n7) .bh .pv { position: static; transform: none; margin-left: 5px; }\nhtml.nx-on .g-poker .kb:is(.n5, .n6, .n7) .p-r .bh .pv { order: -1; margin: 0 5px 0 0; }\nhtml.nx-on .kb:is(.n5, .n6, .n7) .bx { top: 1px; }\nhtml.nx-on .g-poker .stage:has(.kc:not(.rv)) > .pt-bar { flex-direction: column; align-items: flex-end; justify-content: flex-end; gap: 6px; height: auto; }\nhtml.nx-on .g-poker .kc .pt-sort.r { left: 6px; right: auto; bottom: 41px; }\nhtml.nx-on .kc:not(.rv) .pt-seat.p-r { top: 52px; }\nhtml.nx-on .kc:not(.rv) .pt-seat.p-l { top: 40%; }\nhtml.nx-on .g-poker .stage:has(.kc:not(.rv)) > .pt-bar .pk-kinds { position: absolute; right: 126px; bottom: 10px; width: calc(100vw - 606px); max-height: none; flex-wrap: wrap; justify-content: flex-end; }\nhtml.nx-on .rv .pt-in { --cw: min(4.4cqw, calc((100cqh - 60px) / 4.8)); }\nhtml.nx-on .rv.n2 .pt-in { --cw: min(8cqw, calc((100cqh - 60px) / 4.8)); }\nhtml.nx-on .rv .pt-seat.p-l { left: 0; }\nhtml.nx-on .rv .pt-seat.p-r { right: 0; }\nhtml.nx-on .rv .pt-seat.p-t { left: calc(50% - 12.6cqw); top: 50%; transform: translate(-50%, -50%); }\nhtml.nx-on .rv .pt-seat.me { left: calc(50% + 12.6cqw); top: 50%; bottom: auto; transform: translate(-50%, -50%); }\nhtml.nx-on .rv .cp-b { padding: 4px 40px 4px 4px; }\n}\n@media (min-width: 1000px) and (min-height: 560px) {\nhtml.nx-on .g-poker .nx-main { padding: 0; }\nhtml.nx-on .g-poker:has(.ptb) { height: 100dvh; }\nhtml.nx-on .g-poker .nx-mid { padding: 3px 5px; overflow: hidden; }\nhtml.nx-on .g-poker .stage { gap: 9px; justify-content: flex-start; }\nhtml.nx-on .pt-in { --sw: 180px; --tb: 78px; --bb: 72px; }\nhtml.nx-on .ptb::before { inset: 16px; }\nhtml.nx-on .pt-seat { gap: 8px; }\nhtml.nx-on .pt-seat .pf { --av: 62px; }\nhtml.nx-on .pt-who { gap: 13px; }\nhtml.nx-on .g-poker .pt-who b { max-width: 170px; font-size: 19px; }\nhtml.nx-on .g-poker .pt-who small { font-size: 17px; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .pf { --av: clamp(60px, 17cqh, 100px); }\nhtml.nx-on .pt-seat.d-l, html.nx-on .pt-seat.d-r { top: calc(var(--d) * 1%); bottom: auto; width: var(--sw); flex-direction: column; transform: translateY(-50%); }\nhtml.nx-on .pt-seat.d-l { left: 6px; right: auto; }\nhtml.nx-on .pt-seat.d-r { right: 6px; left: auto; }\nhtml.nx-on .pt-seat.d-t { top: 6px; left: calc(var(--d) * 1%); right: auto; bottom: auto; width: auto; flex-direction: row; transform: translateX(-50%); gap: 18px; min-height: 66px; }\nhtml.nx-on .pt-seat.d-t .pt-who { flex-direction: row; gap: 13px; text-align: left; }\nhtml.nx-on .pt-seat.d-t .pf { --av: 62px !important; }\nhtml.nx-on .pt-seat.me { bottom: 6px; gap: 18px; min-height: 66px; }\nhtml.nx-on .g-poker .pt-seat .you { width: 25px; height: 25px; font-size: 16px; }\nhtml.nx-on .ptb .pf > em.sc { min-width: 34px; height: 34px; font-size: 19px; left: -16px; top: -9px; }\nhtml.nx-on .ptb .pf > i.tg { height: 27px; padding: 0 11px; font-size: 16px; bottom: -12px; }\nhtml.nx-on .ptb .pf > i.zj { width: 27px; height: 27px; font-size: 16px; }\nhtml.nx-on .fan { --fw: 34px; }\nhtml.nx-on .fan em { min-width: 32px; height: 27px; font-size: 18px; right: -13px; }\nhtml.nx-on .p-r .fan em { left: -13px; right: auto; }\nhtml.nx-on .d-t .fan em { left: auto; right: -13px; }\nhtml.nx-on .lf { --cw: 38px; max-width: 150px; }\nhtml.nx-on .d-t .lf { max-width: 330px; }\nhtml.nx-on .g-poker .ptb .dl { font-size: 27px; }\nhtml.nx-on .pt-mid { gap: 9px; }\nhtml.nx-on .pt-mid b { font-size: 28px; }\nhtml.nx-on .pt-mid > span:not(.pf) { font-size: 19px; }\nhtml.nx-on .pt-mid .xl { --av: 120px; }\nhtml.nx-on .pt-mid.end b { font-size: 32px; }\nhtml.nx-on .pt-mid .em { width: 138px; height: 39px; }\nhtml.nx-on .g-poker .pt-sort { left: 18px; bottom: 16px; height: 42px; padding: 0 17px 0 14px; font-size: 17px; }\nhtml.nx-on .g-poker .pt-sort.r { right: 18px; left: auto; }\nhtml.nx-on .pt-bar { height: 76px; justify-content: center; gap: 22px; padding: 0 10px; }\nhtml.nx-on .pt-bar > :first-child { flex: 0 1 auto; }\nhtml.nx-on .pt-bt { gap: 14px; }\nhtml.nx-on .g-poker .pt-say .head { font-size: 26px; }\nhtml.nx-on .g-poker .pt-say .desc { font-size: 17px; }\nhtml.nx-on .g-poker :is(.pt-go, .pt-b) { min-width: 156px; min-height: 64px; font-size: 24px; }\nhtml.nx-on .g-poker :is(.pt-go, .pt-b) small { font-size: 15px; }\nhtml.nx-on .g-poker .pt-bar .mjb { width: 70px; height: 70px; }\nhtml.nx-on .pk-kinds, html.nx-on .pk-kinds.many { gap: 10px; }\nhtml.nx-on .g-poker .pk-k, html.nx-on .g-poker .many .pk-k { min-height: 48px; padding: 0 18px; font-size: 19px; }\nhtml.nx-on .pk-k small { font-size: 15px; }\nhtml.nx-on .ab { gap: 14px; }\nhtml.nx-on .g-poker .ab > .btn { flex: 0 0 auto; min-width: 170px; min-height: 66px; font-size: 24px; }\nhtml.nx-on .bets { gap: 22px; }\nhtml.nx-on .chb { width: 82px; height: 74px; }\nhtml.nx-on .chb b { top: 14px; font-size: 20px; }\nhtml.nx-on .g-poker .pk-tray { padding: 29px 18px 18px; }\nhtml.nx-on .pk-hand { --cw: min(104px, 13.2dvh, calc((100vw - 420px) / (1 + (var(--n) - 1) * .82))); flex-direction: row; justify-content: center; }\nhtml.nx-on .pk-hr .pk-c + .pk-c, html.nx-on .pk-hand.two .pk-hr + .pk-hr { margin: 0 0 0 calc(var(--cw) * -.18); }\nhtml.nx-on .pk-hr .pk-c + .pk-c.gp { margin-left: calc(var(--cw) * .12); }\nhtml.nx-on .pk-hand .pk-c u { height: 26px; font-size: 16px; top: -19px; padding: 0 9px; }\nhtml.nx-on button.pk-c:hover { filter: brightness(1.06); }\nhtml.nx-on .pk-hand button.pk-c:not(.sel):hover { transform: translateY(-6px); }\nhtml.nx-on .pk-empty { padding: 34px; font-size: 22px; }\nhtml.nx-on .g-poker .pk-tray.side { min-height: 0; gap: 44px; }\nhtml.nx-on .pk-two, html.nx-on .pk-few { --cw: min(98px, 12.6dvh); }\nhtml.nx-on .hv { flex: 0 1 460px; }\nhtml.nx-on .g-poker .hv small { font-size: 17px; }\nhtml.nx-on .hv b { font-size: 34px; }\nhtml.nx-on .g-poker .hv span { font-size: 18px; min-height: 25px; }\nhtml.nx-on .hv .num { font-size: 72px; }\nhtml.nx-on .hv.top .num, html.nx-on .hv.bust .num { font-size: 50px; }\nhtml.nx-on .pk-few .pk-c + .pk-c { margin-left: -16px; }\nhtml.nx-on .rs { flex: 0 1 560px; }\nhtml.nx-on .rs .pre { gap: 12px; }\nhtml.nx-on .rs .pre button { height: 54px; font-size: 18px; }\nhtml.nx-on .g-poker .rs .pre small { font-size: 15px; }\nhtml.nx-on .rs-n button { width: 48px; height: 42px; }\nhtml.nx-on .pt-pile { --cw: min(calc(var(--H) / 2.25), 138px); }\nhtml.nx-on .pt-lab { top: calc(var(--tb) + var(--H) * .43 + min(calc(var(--H) / 2.25), 138px) * .8 + 8px); font-size: 18px; padding: 4px 18px 4px 5px; }\nhtml.nx-on .pt-lab b { padding: 3px 13px; }\nhtml.nx-on .k7 .pt-in { --sw: 180px; }\nhtml.nx-on .sv { --cw: min(calc((var(--H) - 26px) / 5.74), calc(var(--W) * .098), 84px); }\nhtml.nx-on .sv-r > * { left: calc(var(--i) * var(--st)); }\nhtml.nx-on .sl b { font-size: clamp(17px, calc(var(--cw) * .42), 27px); }\nhtml.nx-on .cv { font-size: 16px; }\nhtml.nx-on .cv s { width: 18px; }\nhtml.nx-on .deck { --cw: min(66px, 11.5cqh); left: 26px; top: 18px; width: calc(var(--cw) + 8px); height: calc(var(--cw) * 1.45 + 6px); }\nhtml.nx-on .deck em { top: 32%; font-size: 26px; }\nhtml.nx-on .flp { --cw: min(70px, 12cqh); right: 30px; top: 16px; }\nhtml.nx-on .flp small { font-size: 18px; }\nhtml.nx-on .sea { gap: 14px 12px; --cw: min(calc((var(--W) - (var(--c) - 1) * 12px) / var(--c)), calc((var(--H) - (var(--r) - 1) * 14px - 8px) / var(--r) / 1.44), 112px); }\nhtml.nx-on .sea .pk-c u { font-size: 18px; }\nhtml.nx-on .wn { --cw: 34px; }\nhtml.nx-on .g-poker .wn em { font-size: 16px; margin-left: 8px; }\nhtml.nx-on .pt-eq { gap: 22px; }\nhtml.nx-on .eq { --cw: 46px; gap: 9px; }\nhtml.nx-on .eq b, html.nx-on .eq i { font-size: 22px; }\nhtml.nx-on .pt-eq strong { font-size: 26px; }\nhtml.nx-on .cp { --cw: min(calc((var(--H) - 22px) / 4.32), 108px); width: max-content; left: 50%; right: auto; transform: translate(-50%, -50%); }\nhtml.nx-on .g-poker .cp-l > small { flex-basis: 92px; font-size: 20px; }\nhtml.nx-on .cp-l small em { font-size: 18px; }\nhtml.nx-on .cp-l { gap: 14px; }\nhtml.nx-on .cp-c .pk-c + .pk-c { margin-left: calc(var(--cw) * -.1); }\nhtml.nx-on .pt-put, html.nx-on .cp-l:first-child .pt-put { left: calc(106px + var(--cw) * 2.3); font-size: 18px; padding: 9px 20px; }\nhtml.nx-on .cp-l:first-child .pt-put { left: calc(106px + var(--cw) * 1.4); }\nhtml.nx-on .rv .pt-in { --cw: min(calc((100cqh - 150px) / 9.6), 5cqw, 66px); }\nhtml.nx-on .rv.n2 .pt-in { --cw: min(calc((100cqh - 150px) / 9.6), 84px); }\nhtml.nx-on .rv .pt-seat .pf { --av: 48px !important; }\nhtml.nx-on .rv .pt-seat:is(.p-l, .p-r) { top: 50%; }\nhtml.nx-on .rv .pt-seat.p-l { left: 5%; }\nhtml.nx-on .rv .pt-seat.p-r { right: 5%; }\nhtml.nx-on .cp-b { padding: 8px 74px 8px 8px; gap: 8px; }\nhtml.nx-on .ln .rt { width: 66px; }\nhtml.nx-on .g-poker .ln .ct { font-size: 18px; }\nhtml.nx-on .ln .lp { font-size: 27px; }\nhtml.nx-on .g-poker .rv .pt-seat .dl { font-size: 36px; }\nhtml.nx-on .cp-b .sp { font-size: 26px; }\nhtml.nx-on .kh .pt-in { --sw: 170px; }\nhtml.nx-on .kh.ptb::before { inset: 74px 130px 66px; border-radius: 200px; }\nhtml.nx-on .pot .cp-st { --z: 46px; }\nhtml.nx-on .pot > span:last-child { font-size: 17px; }\nhtml.nx-on .pot b { font-size: 34px; }\nhtml.nx-on .bd { gap: 10px; --cw: min(calc((var(--W) - 140px) / 5), calc((var(--H) - 36px) / 2.55), 122px); }\nhtml.nx-on .stg { font-size: 21px; gap: 18px; }\nhtml.nx-on .stg i { font-size: 18px; }\nhtml.nx-on .hb { gap: min(13px, 2.4cqh); top: calc(var(--tb) + 34px + (var(--H) - 34px) / 2); }\nhtml.nx-on .hk { --cw: 38px; }\nhtml.nx-on .hk.up { --cw: 58px; gap: 4px; }\nhtml.nx-on .ic { width: 16px; height: 16px; margin-right: 6px; vertical-align: -2px; }\nhtml.nx-on .cp-st { --z: 32px; }\nhtml.nx-on .bt { padding: 2px 13px 2px 4px; gap: 7px; }\nhtml.nx-on .g-poker .bt b { font-size: 18px; }\nhtml.nx-on .bt.wt { font-size: 16px; }\nhtml.nx-on .kh .pt-seat:is(.d-l, .d-r) .pf { --av: clamp(52px, 13cqh, 80px); }\nhtml.nx-on .kh .pt-seat.d-l .hk:not(.up) { position: absolute; left: calc(50% + 34px); right: auto; top: 14px; z-index: -1; }\nhtml.nx-on .kh .pt-seat.d-r .hk:not(.up) { position: absolute; right: calc(50% + 34px); left: auto; top: 14px; z-index: -1; }\nhtml.nx-on .kh .pt-seat.d-l .bt { left: calc(50% + 48px); right: auto; top: -12px; transform: none; }\nhtml.nx-on .kh .pt-seat.d-r .bt { right: calc(50% + 48px); left: auto; top: -12px; transform: none; }\nhtml.nx-on .kh .pt-seat.d-t .hk { position: static; transform: none; }\nhtml.nx-on .kh .pt-seat.d-t .bt { position: absolute; left: 50%; right: auto; top: calc(100% + 8px); transform: translateX(-50%); }\nhtml.nx-on .kh .pt-seat:is(.d-l, .d-r) .hk.up { --cw: 44px; position: absolute; left: 50%; right: auto; top: 0; transform: translateX(-50%); }\nhtml.nx-on .kh .pt-seat:is(.d-l, .d-r) .pt-who { gap: 15px; }\nhtml.nx-on .kh .pt-seat:is(.d-l, .d-r) .dl { top: -37px; }\nhtml.nx-on .kh .pt-seat.d-t:is(.p-l, .p-r, .p-t) .hk.up { --cw: 44px; position: static; transform: none; z-index: auto; }\nhtml.nx-on .kh .pt-seat.d-t:is(.p-l, .p-r, .p-t) .dl { position: absolute; left: 50%; right: auto; top: calc(100% + 2px); bottom: auto; transform: translateX(-50%); }\nhtml.nx-on .kb .pt-in { --sw: 170px; }\nhtml.nx-on .bk { top: 14px; gap: 11px; }\nhtml.nx-on .bk-w .pf { --av: 50px; }\nhtml.nx-on .bk-w b { font-size: 22px; }\nhtml.nx-on .g-poker .bk-w small { font-size: 17px; }\nhtml.nx-on .dl0 > i:last-child::after { font-size: 25px; }\nhtml.nx-on .bk-c, html.nx-on .kb:is(.n6, .n7) .bk-c { --cw: min(24cqh, 116px); }\nhtml.nx-on .g-poker .ptb .pv { font-size: 20px; bottom: -13px; padding: 1px 13px; }\nhtml.nx-on .g-poker .ptb .pv.xl { font-size: 28px; padding: 1px 19px; bottom: -17px; }\nhtml.nx-on .bh, html.nx-on .kb:is(.n5, .n6, .n7) .bh { --cw: min(13cqh, 66px); }\nhtml.nx-on .bx, html.nx-on .kb:is(.n5, .n6, .n7) .bx { flex-direction: row; align-items: center !important; gap: 22px; }\nhtml.nx-on .p-l .bx { left: calc(100% - 30px); }\nhtml.nx-on .p-r .bx { right: calc(100% - 30px); flex-direction: row-reverse; }\nhtml.nx-on .kb .pt-seat:is(.p-l, .p-r) .pf, html.nx-on .kb:is(.n5, .n6, .n7) .pt-seat:is(.p-l, .p-r) .pf { --av: min(12.4cqh, 70px); }\nhtml.nx-on .shoe { --cw: min(58px, 10cqh); right: 34px; top: 20px; width: calc(var(--cw) + 8px); height: calc(var(--cw) * 1.45 + 6px); }\nhtml.nx-on .pt-rule { bottom: 80px; font-size: 19px; }\nhtml.nx-on .pkx-n { font-size: 40px; }\nhtml.nx-on .pkx-n.big { font-size: 60px; }\nhtml.nx-on .pkx-c { width: 42px; }\nhtml.nx-on .pkx-hole { width: 52px; height: 52px; }\n}\n@media (min-width: 1000px) and (max-width: 1199px) and (min-height: 560px) {\nhtml.nx-on .g-poker .nx-main:not(:has(> .players)) { grid-template-columns: minmax(0, 1fr); }\nhtml.nx-on .g-poker .nx-log { display: none; }\nhtml.nx-on .pk-hand { --cw: min(104px, 13.2dvh, calc((100vw - 130px) / (1 + (var(--n) - 1) * .82))); }\n}\n@media (min-width: 1000px) and (min-height: 560px) and (max-height: 800px) {\nhtml.nx-on .pt-in { --tb: 62px; --bb: 58px; --sw: 150px; }\nhtml.nx-on .pt-seat .pf, html.nx-on .pt-seat.d-t .pf { --av: 50px !important; }\nhtml.nx-on .pt-seat:is(.d-t, .me) { min-height: 54px; }\nhtml.nx-on .pt-seat:is(.d-l, .d-r) .pf { --av: clamp(46px, 15cqh, 70px) !important; }\nhtml.nx-on .g-poker .pt-who b { font-size: 17px; }\nhtml.nx-on .g-poker .pt-who small { font-size: 15px; }\nhtml.nx-on .fan { --fw: 27px; }\nhtml.nx-on .pt-bar { height: 64px; }\nhtml.nx-on .g-poker .pt-bar .mjb { width: 60px; height: 60px; }\nhtml.nx-on .g-poker :is(.pt-go, .pt-b), html.nx-on .g-poker .ab > .btn { min-height: 56px; font-size: 21px; }\nhtml.nx-on .g-poker .pk-tray { padding: 24px 16px 14px; }\nhtml.nx-on .wn { --cw: 27px; }\nhtml.nx-on .deck em { font-size: 21px; }\nhtml.nx-on .pt-mid .xl { --av: 70px; }\nhtml.nx-on .pt-mid.end { gap: 3px; }\nhtml.nx-on .hv .num { font-size: 54px; }\nhtml.nx-on .hv b { font-size: 28px; }\nhtml.nx-on .chb { width: 70px; height: 62px; }\nhtml.nx-on .chb b { font-size: 17px; top: 9px; }\nhtml.nx-on .rv .pt-seat .pf { --av: 38px !important; }\nhtml.nx-on .g-poker .rv .pt-seat .dl { font-size: 29px; }\nhtml.nx-on .g-poker .ln .ct { font-size: 15px; }\nhtml.nx-on .ln .lp { font-size: 22px; }\nhtml.nx-on .cp-b { gap: 5px; padding: 6px 66px 6px 6px; }\nhtml.nx-on .rv .pt-in { --cw: min(calc((100cqh - 158px) / 9.6), 5cqw); }\nhtml.nx-on .kh .pt-seat:is(.d-l, .d-r) .pf { --av: 46px !important; }\nhtml.nx-on .hk { --cw: 30px; }\nhtml.nx-on .hk.up { --cw: 46px; }\nhtml.nx-on .lf { --cw: 30px; max-width: 120px; }\nhtml.nx-on .kh.ptb::before { display: none; }\nhtml.nx-on .pt-lab { top: auto; bottom: 63px; }\nhtml.nx-on .ptb:has(.deck) .pt-seat:is(.p-l, .p-r) { top: 57%; }\nhtml.nx-on .deck, html.nx-on .flp { --cw: 40px; }\nhtml.nx-on .pt-rule { display: none; }\nhtml.nx-on .stg { display: none; }\nhtml.nx-on .pot .cp-st { --z: 32px; }\nhtml.nx-on .pot b { font-size: 27px; }\nhtml.nx-on .hb { gap: 7px; top: calc(var(--tb) + 38px + (var(--H) - 38px) / 2); }\nhtml.nx-on .kh .pt-in { --W: calc(100cqw - 500px); }\nhtml.nx-on .bd { gap: 7px; --cw: min(calc((var(--W) - 28px) / 5), calc((var(--H) - 92px) / 1.45), 96px); }\nhtml.nx-on .pt-pile { --cw: min(calc(var(--H) / 2.45), 138px); }\nhtml.nx-on .ptb:has(.deck) .pt-sort { left: 160px; bottom: 12px; }\nhtml.nx-on .ptb:has(.deck) .pt-seat.p-l { gap: 4px; }\nhtml.nx-on :is(.kh, .kb) .pt-seat:is(.d-l, .d-r) { width: auto; flex-direction: row; gap: 9px; }\nhtml.nx-on :is(.kh, .kb) .pt-seat.d-r { flex-direction: row-reverse; }\nhtml.nx-on :is(.kh, .kb) .pt-seat:is(.d-l, .d-r) .pt-who { flex-direction: row; gap: 9px; text-align: left; }\nhtml.nx-on :is(.kh, .kb) .pt-seat.d-r .pt-who { flex-direction: row-reverse; text-align: right; }\nhtml.nx-on :is(.kh, .kb) .pt-seat:is(.d-l, .d-r) .pf, html.nx-on .kb:is(.n5, .n6, .n7) .pt-seat:is(.p-l, .p-r) .pf { --av: 46px !important; }\nhtml.nx-on .kh .pt-seat:is(.d-l, .d-r) :is(.hk, .bt), html.nx-on .kh .pt-seat.d-l .hk:not(.up), html.nx-on .kh .pt-seat.d-r .hk:not(.up), html.nx-on .kh .pt-seat:is(.d-l, .d-r) .hk.up { position: static; transform: none; z-index: auto; }\nhtml.nx-on .kh .pt-seat.d-t:is(.p-l, .p-r, .p-t) .hk.up, html.nx-on .kh .pt-seat:is(.d-l, .d-r) .hk.up { --cw: 36px; }\nhtml.nx-on .kh .pt-seat:is(.d-l, .d-r):has(.dl) .pt-who small { visibility: hidden; }\nhtml.nx-on .g-poker .kh .pt-seat:is(.d-l, .d-r) .dl { position: absolute; top: auto; bottom: -3px; left: 55px; right: auto; transform: none; font-size: 21px; }\nhtml.nx-on .g-poker .kh .pt-seat.d-r .dl { left: auto; right: 55px; }\nhtml.nx-on .kb .bx, html.nx-on .kb:is(.n5, .n6, .n7) .bx { top: 50%; transform: translateY(-50%); gap: 12px; }\nhtml.nx-on .kb .p-l .bx { left: calc(100% + 12px); }\nhtml.nx-on .kb .p-r .bx { right: calc(100% + 12px); }\nhtml.nx-on .kb .bh, html.nx-on .kb:is(.n5, .n6, .n7) .bh { --cw: min(12cqh, 38px); display: flex; align-items: center; }\nhtml.nx-on .g-poker .kb .bh .pv { position: static; transform: none; margin-left: 7px; }\nhtml.nx-on .g-poker .kb .p-r .bh .pv { order: -1; margin: 0 7px 0 0; }\nhtml.nx-on .g-poker .ptb .dl { font-size: 22px; }\nhtml.nx-on .bk-c, html.nx-on .kb:is(.n6, .n7) .bk-c { --cw: min(23cqh, 74px); }\n}\n@media (prefers-reduced-motion: reduce) {\nhtml.nx-on .fan.hot em, html.nx-on .sl.can, html.nx-on .sea .pk-c.tgt, html.nx-on .cp-l.can .cp-c, html.nx-on .pt-go, html.nx-on .b-pass.hot::before { animation: none !important; }\n}\n");
// 撲克牌系列（大老二、牌七、撿紅點、十三支、德州撲克、21 點、10 點半）的畫面：共用一張牌桌，玩家坐在四個邊、自己在下面
// 選到這幾款才下載（build.py 打包成 g/pk.js）；主程式 app.js 透過 MK_VIEWS 呼叫 view()、click()、painted()。動畫和音效在 pk/fx.js，樣式在 pk/pk.css
(function () {
  "use strict";
  var V = (window.MK_VIEWS = window.MK_VIEWS || {}), MC = window.MK_CARDS, K = (window.MK_PK = { IMG: "pk/img/", VER: "?v=8cc1411b" });
  var S = null, me = null;
  function U() { return window.MK_UI; }
  function N(id) { return U().N(id); }
  function esc(t) { return U().esc(t); }
  function face(id) { return U().NX.face(id); }
  function clean(t) { return String(t || "").replace(/🤖\s*/g, ""); }
  function send(a, d) { U().send(a, d); }
  function draw() { U().render(); }
  function snd(k) { if (K.snd) K.snd(k); }

  // ═════════ 牌 ═════════
  var SU = "SHDC", SN = { S: "黑桃", H: "紅心", D: "方塊", C: "梅花" }, RT = { 1: "A", 11: "J", 12: "Q", 13: "K" };
  function rk(c) { return Number(c.slice(1)); }
  function rt(c) { return RT[rk(c)] || String(rk(c)); }
  function cname(c) { return SN[c.charAt(0)] + " " + rt(c); }
  // cls 加 m 是小牌面（只有大的點數和花色）；o.a 有值就是可以按的
  function pc(c, cls, o) {
    o = o || {};
    if (c === "back") return '<span class="pk-c back ' + (cls || "") + '"' + (o.css ? ' style="' + o.css + '"' : "") + "></span>";
    var T = o.a ? "button" : "span", bp = (((rk(c) - 1) / 12) * 100).toFixed(2) + "% " + ((SU.indexOf(c.charAt(0)) / 3) * 100).toFixed(2) + "%";
    return "<" + T + ' class="pk-c ' + (cls || "") + '" data-c="' + c + '"' + (o.a ? ' data-a="' + o.a + '" data-v="' + c + '" aria-label="' + cname(c) + (o.lab || "") + '"' : "") + (o.off ? " disabled" : "") + ' style="background-position:' + bp + (o.css ? ";" + o.css : "") + '">' + (o.in || "") + "</" + T + ">";
  }
  function row(cs, cls) { return cs.map(function (c) { return pc(c, cls); }).join(""); }

  // ═════════ 手牌：排序、兩排交疊 ═════════
  var sortBy = {}, SORTS = [["rank", "點數"], ["suit", "花色"], ["combo", "牌型"]];
  try { sortBy = JSON.parse(localStorage.getItem("mk_handSort") || "{}") || {}; } catch (e) {}
  var SV0 = { C: 0, D: 1, H: 2, S: 3 };
  // 各遊戲的點數大小：大老二 3 最小 2 最大；十三支 A 最大；其他 A 最小
  function val(kind, c) { var r = rk(c), s = SV0[c.charAt(0)]; return (kind === "big2" ? (r === 1 ? 11 : r === 2 ? 12 : r - 3) : kind === "chinese" ? (r === 1 ? 14 : r) : r) * 4 + s; }
  function groups(kind, cards) {
    var mode = sortBy[kind] || (kind === "sevens" ? "suit" : "rank"), by = function (a, b) { return val(kind, a) - val(kind, b); };
    if (mode === "suit") return ["S", "H", "C", "D"].map(function (s) { return cards.filter(function (c) { return c.charAt(0) === s; }).sort(by); }).filter(function (g) { return g.length; });
    if (mode === "combo") {
      var B = {}; cards.forEach(function (c) { var r = c.slice(1); (B[r] = B[r] || []).push(c); });
      var ks = Object.keys(B), multi = ks.filter(function (r) { return B[r].length > 1; }).map(function (r) { return B[r].sort(by); }).sort(function (a, b) { return b.length - a.length || val(kind, a[0]) - val(kind, b[0]); });
      var one = ks.filter(function (r) { return B[r].length === 1; }).map(function (r) { return B[r][0]; }).sort(by); return multi.concat(one.length ? [one] : []);
    }
    return [cards.slice().sort(by)];
  }
  function sortBtn(kind) { var m = sortBy[kind] || (kind === "sevens" ? "suit" : "rank"); return '<button class="pt-sort" data-a="x.sort" data-v="' + kind + '" aria-label="手牌排序"><i></i>' + SORTS.filter(function (o) { return o[0] === m; })[0][1] + "</button>"; }
  // 手牌超過 8 張：手機排成兩排、下排疊在上排上面，露出每張牌的點數和花色；電腦一排
  function hand(kind, cards, fn, my) {
    var L = [], gaps = 0;
    groups(kind, cards).forEach(function (g, gi) { g.forEach(function (c, i) { var o = fn(c); if (gi && !i) { o.cls += " gp"; } L.push([c, o]); }); });
    var n = L.length, half = Math.ceil(n / 2), rows = n > 8 ? [L.slice(0, half), L.slice(half)] : [L], k = 1;
    rows.forEach(function (R, i) { var g = R.filter(function (x, j) { return j && / gp/.test(x[1].cls); }).length; gaps = L.filter(function (x) { return / gp/.test(x[1].cls); }).length; k = Math.max(k, R.length + g * 0.3); });
    return '<div class="pk-hand' + (my ? " my" : "") + (rows.length > 1 ? " two" : "") + '" style="--k:' + Math.max(5, k).toFixed(2) + ";--n:" + Math.max(5, n + gaps * 0.3).toFixed(2) + '">' + rows.map(function (R) { return '<div class="pk-hr">' + R.map(function (x) { return pc(x[0], x[1].cls, x[1]); }).join("") + "</div>"; }).join("") + "</div>";
  }
  function tray(h, cls) { return '<div class="px sm wood pk-tray ' + (cls || "") + '">' + h + "</div>"; }

  // ═════════ 牌桌：座位、中間、提示列 ═════════
  // 座位從自己的下一位開始順時針排：左邊由下往上、上面由左往右、右邊由上往下。字母是哪一邊，數字是沿著那一邊的位置（%）；p 手機、d 電腦
  var EDGE = {
    p: { 1: ["t50"], 2: ["l47", "r47"], 3: ["l47", "t50", "r47"], 4: ["l50", "t27", "t73", "r50"], 5: ["l73", "l33", "t50", "r33", "r73"], 6: ["l70", "l40", "t27", "t73", "r40", "r70"], 7: ["l76", "l50", "l24", "t50", "r24", "r50", "r76"] },
    d: { 1: ["t50"], 2: ["l47", "r47"], 3: ["l47", "t50", "r47"], 4: ["l47", "t32", "t68", "r47"], 5: ["l47", "t24", "t50", "t76", "r47"], 6: ["l66", "l28", "t34", "t66", "r28", "r66"], 7: ["l66", "l28", "t26", "t50", "t74", "r28", "r66"] },
  };
  var BANK_EDGE = { 0: [], 1: ["l62"], 2: ["l62", "r62"], 3: ["l83", "l53", "r62"], 4: ["l83", "l53", "r53", "r83"], 5: ["l87", "l61", "l35", "r53", "r83"], 6: ["l87", "l61", "l35", "r35", "r61", "r87"] };
  function order(ids) { var i = ids.indexOf(me); return i > 0 ? ids.slice(i).concat(ids.slice(0, i)) : ids.slice(); }
  function clock(on, own) { // 頭像外圈的倒數；自己的再加上秒數
    if (!on || !S.timerEndsAt) return "";
    if (S.botTime) return '<i class="rg think"></i>';
    return '<i class="rg" data-ring="' + S.timerEndsAt + '" data-total="' + Math.max(1, S.timerEndsAt - (S.timerStartsAt || S.now)) + '" data-low="' + S.timerEndsAt + '"></i>' + (own ? '<em class="sc" data-low="' + S.timerEndsAt + '" data-left="' + S.timerEndsAt + '"></em>' : "");
  }
  function pState(id) { var p = (S.players || []).filter(function (x) { return x.id === id; })[0]; return !p ? "" : p.left ? "已離開" : p.connected === false ? "離線" : ""; }
  // o：turn 輪到他、sub 名字下面那行、tag [字, 樣式]、mk 頭像左上的小標（莊）、x 其他內容、cls
  function seat(id, at, o) {
    var own = id === me, off = pState(id), pos = own || !at ? "" : " p-" + at[0].charAt(0) + " d-" + at[1].charAt(0);
    return '<div class="pt-seat' + pos + (own ? " me" : "") + (o.turn ? " turn" : "") + (off ? " off" : "") + (o.cls ? " " + o.cls : "") + '" data-id="' + esc(id) + '"' + (at && !own ? ' style="--p:' + at[0].slice(1) + ";--d:" + at[1].slice(1) + '"' : "") + ">" +
      '<div class="pt-who"><span class="pf">' + clock(o.turn, own) + face(id) + (own ? '<i class="you">你</i>' : "") + (o.mk || "") + (o.tag ? '<i class="tg ' + (o.tag[1] || "") + '">' + o.tag[0] + "</i>" : "") + "</span><div><b>" + N(id) + "</b><small>" + (off || o.sub || "") + "</small></div></div>" + (o.x || "") + "</div>";
  }
  function seats(ids, fn, edge) {
    var L = order(ids), own = L[0] === me, m = L.length - (own ? 1 : 0);
    return L.map(function (id, i) { var k = own ? i - 1 : i, E = edge ? edge[m] : null; return seat(id, k < 0 ? null : [(E || EDGE.p[m])[k], (E || EDGE.d[m])[k]], fn(id, i)); }).join("");
  }
  function table(h, cls, css) { return '<div class="ptb ' + (cls || "") + '"' + (css ? ' style="' + css + '"' : "") + '><div class="pt-in">' + h + "</div></div>"; }
  function fan(n, hot) { var h = ""; for (var i = 0; i < Math.min(13, n); i++) h += "<s></s>"; return '<span class="fan' + (hot && n ? " hot" : "") + (n ? "" : " no") + '" style="--n:' + Math.max(1, Math.min(13, n)) + '">' + h + "<em>" + (n || "出完") + "</em></span>"; }
  function say(t, sub) { return '<div class="pt-say"><div class="head">' + t + "</div>" + (sub ? '<div class="desc">' + sub + "</div>" : "") + "</div>"; }
  function bar(l, r, cls) { return '<div class="pt-bar ' + (cls || "") + '">' + l + (r ? '<div class="pt-bt">' + r + "</div>" : "") + "</div>"; }
  function winner(id, t) { return '<div class="pt-mid end"><span class="pf xl">' + face(id) + "</span><b>" + N(id) + "</b><span>" + t + "</span></div>"; }
  function lastTxt(P) { return P.last ? esc(clean(P.last.text)) : ""; }
  function go(a, t, sub, off, cls) { return '<button class="btn primary pt-go ' + (cls || "") + '" data-a="' + a + '"' + (off ? " disabled" : "") + "><span>" + t + "</span>" + (sub ? "<small>" + sub + "</small>" : "") + "</button>"; }
  function btn(a, v, t, sub, off, cls) { return '<button class="btn pt-b ' + (cls || "") + '" data-a="' + a + '"' + (v !== "" ? ' data-v="' + v + '"' : "") + (off ? " disabled" : "") + "><span>" + t + "</span>" + (sub ? "<small>" + sub + "</small>" : "") + "</button>"; }
  function sgn(n) { return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n); }
  function delta(n) { return '<strong class="dl ' + (n > 0 ? "up" : n < 0 ? "dn" : "") + '">' + sgn(n) + "</strong>"; }
  function kinds(have, cnt, pick, a) { return '<div class="pk-kinds' + (have.length > 3 ? " many" : "") + '">' + have.map(function (k) { var n = cnt[k[0]].length, on = pick.kind === k[0]; return '<button class="pk-k' + (on ? " on" : "") + '" data-a="' + a + '" data-v="' + k[0] + '">' + k[1] + "<small>" + (on && n > 1 ? pick.i + 1 + "/" + n : n) + "</small></button>"; }).join("") + "</div>"; }
  function wait(t) { return say(t, S.timerEndsAt ? '<span data-left="' + S.timerEndsAt + '"></span> 秒後繼續' : ""); }
  function set(P) { S = U().S(); me = S.me; return P; }
  var tapped = {}; K.tapped = tapped; // 牌在手上的位置（打出去的時候從那裡飛）
  function hold(cs) { Object.keys(tapped).forEach(function (k) { delete tapped[k]; }); cs.forEach(function (c) { var e = document.querySelector('.pk-hand .pk-c[data-c="' + c + '"]'); if (e) { var r = e.getBoundingClientRect(); tapped[c] = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; } }); tapped.at = Date.now(); }
  function toggle(L, c) { var i = L.indexOf(c); if (i >= 0) L.splice(i, 1); else L.push(c); }
  function doSort(kind) { var m = sortBy[kind] || (kind === "sevens" ? "suit" : "rank"), i = SORTS.map(function (o) { return o[0]; }).indexOf(m); sortBy[kind] = SORTS[(i + 1) % 3][0]; try { localStorage.setItem("mk_handSort", JSON.stringify(sortBy)); } catch (e) {} snd("deal3"); draw(); }

  // ═════════ 大老二 ═════════
  var B = { sel: [], key: null, pick: { kind: null, i: 0 }, ck: null, opts: null, can: {} };
  var BK = [["single", "單張"], ["pair", "一對"], ["straight", "順子"], ["house", "葫蘆"], ["quads", "鐵支"], ["sflush", "同花順"]];
  // 手上所有能出的牌型（壓得過桌上、第一手含梅花 3），同一種只留一組代表，從小排到大；can 是用得到的牌
  function b2opts(P) {
    var key = P.hand.join(",") + "|" + (P.table ? P.table.cards.join(",") : "") + "|" + (P.first ? 1 : 0);
    if (B.ck === key) return B.opts;
    var tt = P.table ? MC.b2type(P.table.cards) : null, o = {}, seen = {}, can = {};
    MC.b2all(P.hand).forEach(function (cards) {
      var t = MC.b2type(cards);
      if (!t || (P.first && cards.indexOf("C3") < 0) || (tt && !MC.b2beats(t, tt))) return;
      cards.forEach(function (c) { can[c] = 1; });
      var srt = MC.b2sort(cards), ranks = srt.map(function (c) { return c.slice(1); }).join(",");
      var sig = t.kind + "|" + (t.kind === "single" || t.kind === "pair" || t.kind === "sflush" ? srt.join(",") : ranks);
      if (t.kind === "quads") { var cnt = {}; srt.forEach(function (c) { cnt[c.slice(1)] = (cnt[c.slice(1)] || 0) + 1; }); sig = "quads|" + Object.keys(cnt).filter(function (r) { return cnt[r] === 4; })[0]; }
      var w = t.cat * 1000 + t.val * 4 + MC.b2val(srt[srt.length - 1]) / 100;
      if (seen[sig] && seen[sig].w <= w) return;
      if (seen[sig]) o[t.kind].splice(o[t.kind].indexOf(seen[sig]), 1);
      seen[sig] = { cards: srt, w: w }; (o[t.kind] = o[t.kind] || []).push(seen[sig]);
    });
    Object.keys(o).forEach(function (k) { o[k].sort(function (a, b) { return a.w - b.w; }); });
    B.ck = key; B.opts = o; B.can = can; return o;
  }
  function b2state(P) { // 選起來的牌能不能出：[可以, 按鈕上的小字]
    if (!B.sel.length) return [false, ""];
    var t = MC.b2type(B.sel), tt = P.table ? MC.b2type(P.table.cards) : null, k = t && BK.filter(function (x) { return x[0] === t.kind; })[0][1];
    if (!t) return [false, "不成牌型"];
    if (P.first && B.sel.indexOf("C3") < 0) return [false, "須含梅花 3"];
    if (tt && !MC.b2beats(t, tt)) return [false, k + "壓不過"];
    return [true, k];
  }
  V.big2 = {
    multi: true,
    view: function (P) {
      set(P);
      var mine = P.step === "play" && P.turn === me, end = P.step === "roundEnd" && P.roundEnd, key = P.round + "|" + P.hand.length, A = P.acts || {};
      if (key !== B.key) { B.key = key; B.sel = []; B.pick = { kind: null, i: 0 }; }
      B.sel = B.sel.filter(function (c) { return P.hand.indexOf(c) >= 0; });
      var h = seats(P.seats, function (id) {
        var o = { turn: P.step === "play" && P.turn === id, sub: P.score[id] + " 分" }, n = P.counts[id] || 0;
        if (end) { var d = end.detail.filter(function (x) { return x.id === id; })[0]; o.cls = id === end.win ? "won" : ""; o.x = delta(d ? -d.pay : end.gain) + (d && id !== me ? '<span class="lf">' + row(end.hands[id] || [], "m") + "</span>" : ""); return o; }
        if (A[id] === "pass") o.tag = ["過", "gr"]; else if (P.table && P.table.by === id) o.tag = [P.table.kind, "go"];
        if (id !== me) o.x = fan(n, n <= 2); else if (n && n <= 2) o.tag = o.tag || ["剩 " + n + " 張", "pk"];
        return o;
      });
      var T = P.trick && P.trick.length ? P.trick : P.table ? [{ by: P.table.by, cards: P.table.cards }] : [];
      if (end) h += winner(end.win, "最先出完，贏得 " + end.gain + " 分");
      else if (P.table) h += '<div class="pt-pile">' + T.map(function (t, i) { var last = i === T.length - 1; return '<div class="pl-r ' + (last ? "now" : "old o" + (T.length - 1 - i)) + '" style="--k:' + t.cards.length + '">' + row(t.cards) + "</div>"; }).join("") + '</div><div class="pt-lab"><b>' + P.table.kind + "</b>" + N(P.table.by) + "</div>";
      else h += '<div class="pt-mid free"><i class="em"></i><b>' + (P.turn === me ? "你" : N(P.turn)) + " 先出牌</b><span>" + (P.first ? "第一手須包含梅花 3" : "可以出任何牌型") + "</span></div>";
      h = table(h + (end || !P.hand.length ? "" : sortBtn("big2")), "k2");
      if (end) return h + bar(wait(P.round >= P.rounds ? "本局結束" : "準備下一局"), "") + tray(P.hand.length ? hand("big2", P.hand, function () { return { cls: "dim" }; }) : '<div class="pk-empty">你出完手牌，這一局獲勝！</div>');
      var L, R = "", st = b2state(P);
      if (mine) {
        var o = b2opts(P), have = BK.filter(function (k) { return o[k[0]] && o[k[0]].length; });
        L = have.length ? kinds(have, o, B.pick, "x.kind") : say("沒有能壓過的牌", "只能過");
        R = (P.table ? '<button class="mjb b-pass' + (have.length ? "" : " hot") + '" data-a="x.pass" aria-label="過" title="過"><span>過</span></button>' : "") + (have.length ? go("x.play", "出牌", st[1] || "先選牌", !st[0]) : "");
      } else L = say(P.turn ? "輪到 " + N(P.turn) : "", lastTxt(P));
      return h + bar(L, R) + tray(hand("big2", P.hand, function (c) { return { a: "x.card", cls: (B.sel.indexOf(c) >= 0 ? "sel" : "") + (mine && P.table && !B.can[c] ? " dim" : "") }; }, mine));
    },
    sel: function () { return B.sel; },
    click: function (a, v) {
      var P = U().S().party;
      if (a === "sort") return doSort(v);
      if (a === "card") { toggle(B.sel, v); B.pick = { kind: null, i: 0 }; snd("pick"); return draw(); }
      if (a === "kind") {
        var L = b2opts(P)[v] || []; if (!L.length) return;
        B.pick = { kind: v, i: B.pick.kind === v ? (B.pick.i + 1) % L.length : 0 }; B.sel = L[B.pick.i].cards.slice(); snd("pick"); return draw();
      }
      if (a === "pass") { B.sel = []; return send("pass"); }
      if (a === "play") {
        if (P.turn !== U().S().me || P.step !== "play") return U().toast("還沒輪到你");
        var st = b2state(P); if (!st[0]) return U().toast(st[1] || "先選要出的牌");
        hold(B.sel); send("play", { cards: B.sel.join(",") });
      }
    },
    reset: function () { B.key = null; B.sel = []; },
  };

  // ═════════ 牌七 ═════════
  var Q = { sel: null, key: null };
  V.sevens = {
    view: function (P) {
      set(P);
      var mine = P.step === "play" && P.turn === me, end = P.step === "roundEnd" && P.roundEnd, key = P.round + "|" + P.hand.length + "|" + P.turn, cover = mine && !P.legal.length, least = end ? Math.min.apply(null, P.seats.map(function (id) { return end.pen[id]; })) : 0;
      if (key !== Q.key) { Q.key = key; Q.sel = null; }
      var h = seats(P.seats, function (id) {
        var n = P.counts[id] || 0, cv = P.coveredCount[id] || 0, o = { turn: P.step === "play" && P.turn === id, sub: P.rounds > 1 ? "累計 " + P.score[id] : "" };
        if (end) { o.cls = end.pen[id] === least ? "won" : ""; o.sub = "累計 " + P.score[id]; o.x = '<strong class="dl ' + (end.pen[id] ? "dn" : "up") + '">' + (end.pen[id] ? "蓋 " + end.pen[id] + " 點" : "沒有蓋牌") + "</strong>" + (end.covered[id].length ? '<span class="lf">' + row(end.covered[id], "m") + "</span>" : ""); return o; }
        o.x = (id === me ? "" : fan(n, n <= 2)) + '<span class="cv' + (cv ? "" : " no") + '" title="蓋了 ' + cv + ' 張"><s></s>蓋 ' + cv + "</span>";
        return o;
      });
      h += '<div class="sv">' + ["S", "H", "D", "C"].map(function (s) {
        var R = P.rows[s], x = "";
        for (var r = 1; r <= 13; r++) {
          var c = s + r, on = R && r >= R[0] && r <= R[1], can = mine && P.legal.indexOf(c) >= 0;
          x += on ? pc(c, "m" + (P.mv && P.mv.card === c ? " last" : ""), { css: "--i:" + (r - 1) }) : "<" + (can ? 'button data-a="x.card" data-v="' + c + '" aria-label="接 ' + cname(c) + '"' : "span") + ' class="sl' + (can ? " can" : "") + (Q.sel === c ? " tgt" : "") + (r === 7 ? " sv7" : "") + (s === "H" || s === "D" ? " rd" : "") + '" style="--i:' + (r - 1) + '"><b>' + (RT[r] || r) + "</b></" + (can ? "button" : "span") + ">";
        }
        return '<div class="sv-r s' + s + (R && R[0] === 1 && R[1] === 13 ? " full" : "") + '">' + x + "</div>";
      }).join("") + "</div>";
      if (end) h += winner(P.seats.filter(function (id) { return end.pen[id] === least; })[0], least ? "蓋牌最少，只有 " + least + " 點" : "一張都沒蓋");
      h = table(h + (end || !P.hand.length ? "" : sortBtn("sevens")), "k7" + (end ? " end" : ""));
      if (end) return h + bar(wait(P.round >= P.rounds ? "本局結束" : "準備下一局"), "") + tray('<div class="pk-empty">' + (end.pen[me] === least ? "你蓋的點數最少！" : "你蓋了 " + (end.pen[me] || 0) + " 點") + "</div>");
      var sum = P.myCovered.reduce(function (t, c) { return t + rk(c); }, 0), L, R2 = "";
      if (cover) { L = say("沒有可以接的牌", "選 1 張蓋起來，點數會扣分"); R2 = go("x.play", "蓋牌", Q.sel ? rk(Q.sel) + " 點" : "先選牌", !Q.sel, "cv"); }
      else if (mine) { L = say("輪到你接牌", "發亮的牌可以接"); R2 = go("x.play", "打出", Q.sel ? cname(Q.sel) : "先選牌", !Q.sel); }
      else L = say(P.turn ? "輪到 " + N(P.turn) : "", sum ? "你蓋了 " + P.myCovered.length + " 張，共 " + sum + " 點" : lastTxt(P));
      return h + bar(L, R2) + tray(P.hand.length ? hand("sevens", P.hand, function (c) { var ok = mine && (cover || P.legal.indexOf(c) >= 0); return { a: ok ? "x.card" : "", cls: (Q.sel === c ? "sel" : "") + (mine && !ok ? " dim" : ok && !cover ? " lit" : "") }; }, mine) : '<div class="pk-empty">你的牌都出完了</div>');
    },
    sel: function () { return Q.sel ? [Q.sel] : []; },
    click: function (a, v) {
      if (a === "sort") return doSort(v);
      if (a === "card" && Q.sel !== v) { Q.sel = v; snd("pick"); return draw(); }
      if (a === "card" || a === "play") {
        var P = U().S().party, c = a === "card" ? v : Q.sel; if (!c || P.turn !== U().S().me) return;
        hold([c]); send(P.legal.length ? "play" : "cover", { card: c });
      }
    },
    reset: function () { Q.key = null; Q.sel = null; },
  };

  // ═════════ 撿紅點 ═════════
  var F = { sel: null, key: null };
  V.fishing = {
    view: function (P) {
      set(P);
      var mine = P.turn === me && P.step === "play", flip = P.step === "flip" && P.flip, pick = flip && P.turn === me, end = P.step === "roundEnd" && P.roundEnd, key = P.round + "|" + P.hand.length + "|" + P.turn + "|" + P.step, pv = P.pval || {};
      if (key !== F.key) { F.key = key; F.sel = null; }
      var ms = mine && F.sel ? P.matches[F.sel] || [] : [], tg = pick ? P.flip.options : ms, best = end ? Math.max.apply(null, P.seats.map(function (id) { return end.pts[id]; })) : 0;
      var h = seats(P.seats, function (id) {
        var o = { turn: !end && P.turn === id, sub: '<b class="ptn">' + P.pts[id] + "</b> 分" }, W = (P.wonTop && P.wonTop[id]) || [], n = P.wonCount[id] || 0;
        if (end) { o.cls = end.pts[id] === best ? "won" : ""; o.x = delta(Math.round(end.pts[id] - end.standard)); return o; }
        o.x = '<span class="wn' + (n ? "" : " no") + '">' + (n ? row(W, "m") + (n > W.length ? '<span class="pk-c back"></span>' : "") + "<em>" + n + " 張</em>" : "") + "</span>" + (P.rounds > 1 ? "" : "");
        return o;
      });
      h += '<div class="deck"><span class="pk-c back"></span><span class="pk-c back"></span><span class="pk-c back"></span><em>' + P.pile + "</em></div>" + (flip ? '<div class="flp"><small>翻開</small>' + pc(P.flip.card, "lit") + "</div>" : "");
      var n = P.table.length; if (end) h += winner(P.seats.filter(function (id) { return end.pts[id] === best; })[0], "吃到最多，" + best + " 分"); else h += '<div class="sea n' + n + '" style="--c:' + (n <= 4 ? Math.max(2, n) : n <= 8 ? 4 : 5) + ";--r:" + Math.max(1, Math.ceil(n / (n <= 8 ? 4 : 5))) + '">' + P.table.map(function (c) { var t = tg.indexOf(c) >= 0, p = pv[c]; return pc(c, t ? "tgt" : tg.length ? "dim" : "", { a: t ? "x.take" : "", in: p && t ? "<u>+" + (p + (pv[flip ? P.flip.card : F.sel] || 0)) + "</u>" : "" }); }).join("") + (n ? "" : '<div class="pt-mid free"><i class="em"></i><b>海底沒有牌</b></div>') + "</div>";
      h = table(h + (end || !P.hand.length ? "" : sortBtn("fishing")), "kf");
      if (end) return h + bar(wait(P.round >= P.rounds ? "本局結束" : "準備下一局"), "") + tray('<div class="pk-empty">你吃到 ' + end.pts[me] + " 分，標準分是 " + Math.round(end.standard * 10) / 10 + " 分</div>");
      var L, R = "", eq = function (a, b) { return '<span class="eq">' + pc(a, "m") + "<i>＋</i>" + pc(b, "m") + "<i>＝</i><b>" + (rk(a) >= 10 ? "同點數" : "10") + "</b></span>"; };
      if (pick) L = say("選擇要吃哪一張", "翻開 " + cname(P.flip.card));
      else if (mine && F.sel) {
        if (ms.length === 1) { var g = (pv[F.sel] || 0) + (pv[ms[0]] || 0); L = '<div class="pt-eq">' + eq(F.sel, ms[0]) + "<strong>" + (g ? "+" + g + " 分" : "沒有分數") + "</strong></div>"; R = go("x.play", "吃牌", g ? "+" + g + " 分" : ""); }
        else if (ms.length) { L = say("要吃哪一張？", "點海底發亮的牌"); }
        else { L = say("吃不到牌", "會放進海底"); R = go("x.play", "打出", cname(F.sel)); }
      } else if (mine) L = say("輪到你出牌", "有標「吃」的牌可以吃海底");
      else L = say(P.turn ? "輪到 " + N(P.turn) : "", lastTxt(P));
      return h + bar(L, R) + tray(P.hand.length ? hand("fishing", P.hand, function (c) {
        var M = mine ? P.matches[c] || [] : [], g = M.length ? Math.max.apply(null, M.map(function (x) { return pv[x] || 0; })) + (pv[c] || 0) : 0;
        return { a: mine ? "x.card" : "", cls: (F.sel === c ? "sel" : "") + (M.length ? " eat" : ""), in: M.length ? "<u>吃" + (g ? " +" + g : "") + "</u>" : "" };
      }, mine) : '<div class="pk-empty">你的牌都出完了</div>');
    },
    sel: function () { return F.sel ? [F.sel] : []; },
    click: function (a, v) {
      var P = U().S().party;
      if (a === "sort") return doSort(v);
      if (a === "take") { if (P.step === "flip") return send("flipTake", { target: v }); if (F.sel) { hold([F.sel]); send("play", { card: F.sel, target: v }); } return; }
      if (a === "card" && F.sel !== v) { F.sel = v; snd("pick"); return draw(); }
      if (a === "card" || a === "play") {
        var M = P.matches[F.sel] || []; if (!F.sel) return;
        if (M.length > 1) return U().toast("這張可以吃好幾張，請點海底要吃的那一張");
        hold([F.sel]); send("play", M.length ? { card: F.sel, target: M[0] } : { card: F.sel });
      }
    },
    reset: function () { F.key = null; F.sel = null; },
  };

  // ═════════ 十三支 ═════════
  var C = { L: { head: [], mid: [], tail: [] }, sel: [], key: null, pick: { kind: null, i: 0 }, ck: null, opts: null }, LN = { head: ["頭道", 3], mid: ["中道", 5], tail: ["尾道", 5] }, LK = ["head", "mid", "tail"];
  var CK = [["sflush", "同花順"], ["quads", "鐵支"], ["house", "葫蘆"], ["flush", "同花"], ["straight", "順子"], ["trips", "三條"], ["twopair", "兩對"], ["pair", "一對"]];
  function pr(c) { var r = rk(c); return r === 1 ? 14 : r; }
  // 還沒排的牌裡有哪些牌型（每種從大排到小，同樣點數的只留一組）
  function cpOpts(free) {
    var key = free.join(","); if (C.ck === key) return C.opts;
    var out = {}, seen = {}, add = function (k, cards, e, sig) { if (seen[k + sig]) return; seen[k + sig] = 1; out[k].push({ cards: cards, e: e }); };
    CK.forEach(function (k) { out[k[0]] = []; });
    if (free.length >= 5) MC.combos(free, 5).forEach(function (f) {
      var e = MC.eval5(f), k = { 8: "sflush", 7: "quads", 6: "house", 5: "flush", 4: "straight" }[e[0]];
      if (!k) return;
      if (k === "quads") return add(k, f.filter(function (c) { return pr(c) === e[1]; }), [7, e[1]], e[1]);
      add(k, f, e, k === "flush" || k === "sflush" ? f.slice().sort().join() : e.slice(1, 3).join());
    });
    var by = {}; free.forEach(function (c) { var r = pr(c); (by[r] = by[r] || []).push(c); });
    var rs = Object.keys(by).map(Number).sort(function (a, b) { return b - a; }), ps = rs.filter(function (r) { return by[r].length >= 2; });
    rs.forEach(function (r) { if (by[r].length >= 3) add("trips", by[r].slice(0, 3), [3, r], r); if (by[r].length >= 2) add("pair", by[r].slice(0, 2), [1, r], r); });
    for (var a = 0; a < ps.length; a++) for (var b = a + 1; b < ps.length; b++) add("twopair", by[ps[a]].slice(0, 2).concat(by[ps[b]].slice(0, 2)), [2, ps[a], ps[b]], ps[a] + "-" + ps[b]);
    Object.keys(out).forEach(function (k) { out[k].sort(function (x, y) { return MC.pkcmp(y.e, x.e); }); out[k] = out[k].slice(0, 12); });
    C.ck = key; return (C.opts = out);
  }
  function lname(P, k, L) { if (L.length !== LN[k][1]) return ""; return P.cats[(k === "head" ? MC.eval3(L) : MC.eval5(L))[0]]; }
  function laneSort(L) { return L.slice().sort(function (a, b) { return pr(a) - pr(b) || val("chinese", a) - val("chinese", b); }); }
  V.chinese = {
    multi: true,
    view: function (P) {
      set(P);
      if (C.key !== P.round) { C.key = P.round; C.L = { head: [], mid: [], tail: [] }; C.sel = []; C.pick = { kind: null, i: 0 }; }
      if (P.step === "reveal" && P.result) return this.show(P);
      var sent = !!P.mine, L = sent ? P.mine : C.L, used = L.head.concat(L.mid, L.tail), free = P.hand.filter(function (c) { return used.indexOf(c) < 0; }), full = !free.length && used.length === 13, bad = full && !MC.cpValid(L), wrong = "";
      C.sel = C.sel.filter(function (c) { return free.indexOf(c) >= 0; });
      if (bad) wrong = MC.pkcmp(MC.eval3(L.head), MC.eval5(L.mid)) > 0 ? "head" : "mid";
      var h = seats(P.seats, function (id) { return { sub: P.score[id] + " 分", turn: id === me && !sent, tag: P.ready[id] ? ["排好了", "go"] : id === me ? null : ["排牌中", "gr"] }; });
      h += '<div class="cp">' + LK.map(function (k) {
        var n = LN[k][1], X = L[k], can = !sent && C.sel.length && X.length + C.sel.length <= n, x = laneSort(X).map(function (c) { return pc(c, "", { a: sent || C.sel.length ? "" : "x.back", lab: "，拿回手上" }); }).join("");
        for (var i = X.length; i < n; i++) x += '<span class="pk-c slot"></span>';
        return '<div class="cp-l' + (can ? " can" : "") + (bad && (wrong === k || (wrong === "head" && k === "mid") || (wrong === "mid" && k === "tail")) ? " bad" : "") + '"' + (can ? ' role="button" data-a="x.put" data-v="' + k + '" aria-label="放到' + LN[k][0] + '"' : "") + "><small>" + LN[k][0] + "<em>" + (lname(P, k, X) || X.length + "/" + n) + '</em></small><span class="cp-c" style="--k:' + n + '">' + x + "</span>" + (can ? '<i class="pt-put">放這裡</i>' : "") + "</div>";
      }).join("") + "</div>";
      h = table(h + (free.length ? sortBtn("chinese") : "") + (used.length && !sent ? '<button class="pt-sort r" data-a="x.clear">全部拿回</button>' : ""), "kc");
      var A, R = "", sp = P.special ? P.specials[P.special] : null;
      if (sent) { A = say("已經排好了", "等待其他玩家"); R = btn("x.undo", "", "重新排牌"); }
      else if (full) { A = bad ? say('<span class="bad">倒水了</span>', wrong === "head" ? "中道不能比頭道小" : "尾道不能比中道小") : say(sp ? "特殊牌型：" + sp.n : "排好了", sp ? "直接贏 " + sp.pts + " 墩" : "按「確認」送出"); R = btn("x.auto", "", "自動排牌") + go("x.ok", "確認", "", bad); }
      else { var o = cpOpts(free), have = CK.filter(function (k) { return o[k[0]].length; }); A = have.length ? kinds(have, o, C.pick, "x.kind") : say("排牌", sp ? "特殊牌型：" + sp.n : "尾道 ≥ 中道 ≥ 頭道"); R = btn("x.auto", "", "自動排牌", "", false, "am"); }
      return h + bar(A, R) + tray(free.length ? hand("chinese", free, function (c) { return { a: "x.card", cls: C.sel.indexOf(c) >= 0 ? "sel" : "" }; }, true) : '<div class="pk-empty">' + (sent ? "等所有人排好就一起亮牌" : "13 張都排好了") + "</div>");
    },
    // 亮牌：每家三道依序翻開、比分，再打槍、全壘打，最後總分（時間軸在 pk/fx.js 的 cpShow，這裡用 --t 帶入開始的時間）
    show: function (P) {
      var R = P.result, T = K.cpTime(P);
      return table(seats(P.seats, function (id) {
        var I = R.info[id], pts = [0, 0, 0];
        Object.keys(R.pair).forEach(function (k) { var p = R.pair[k]; if (p.a === id || p.b === id) p.lanes.forEach(function (v, i) { pts[i] += p.a === id ? v : -v; }); });
        return { sub: P.score[id] - R.delta[id] + " 分", cls: R.delta[id] > 0 ? "won" : "", x: '<div class="cp-b">' + LK.map(function (k, i) {
          var cat = I.cats[i], t = T.lane(i);
          return '<div class="ln l' + i + '" style="--t:' + t + 'ms">' + laneSort(I.arr[k]).map(function (c, j) { return '<span class="fl" style="--j:' + j + '">' + pc("back") + pc(c, "m") + "</span>"; }).join("") + '<span class="rt"><em class="ct c' + cat + '">' + P.cats[cat] + "</em>" + (I.special ? "" : '<b class="lp ' + (pts[i] > 0 ? "up" : pts[i] < 0 ? "dn" : "") + '">' + (pts[i] ? sgn(pts[i]) : "0") + "</b>") + "</span></div>";
        }).join("") + (I.special ? '<i class="sp" style="--t:' + T.lane(0) + 'ms">' + P.specials[I.special].n + "</i>" : "") + "</div>" + '<strong class="dl ' + (R.delta[id] > 0 ? "up" : R.delta[id] < 0 ? "dn" : "") + '" style="--t:' + T.end + 'ms">' + sgn(R.delta[id]) + "</strong>" };
      }), "kc rv n" + P.seats.length, "--te:" + T.end + "ms");
    },
    sel: function () { return C.sel; },
    click: function (a, v) {
      var P = U().S().party, L = C.L;
      if (a === "sort") return doSort(v);
      if (a === "card") { toggle(C.sel, v); C.pick = { kind: null, i: 0 }; snd("pick"); return draw(); }
      if (a === "put") { L[v] = L[v].concat(C.sel).slice(0, LN[v][1]); C.sel = []; C.pick = { kind: null, i: 0 }; snd("slap"); return draw(); }
      if (a === "back") { LK.forEach(function (k) { L[k] = L[k].filter(function (c) { return c !== v; }); }); snd("pick"); return draw(); }
      if (a === "clear") { C.L = { head: [], mid: [], tail: [] }; C.sel = []; snd("deal3"); return draw(); }
      if (a === "auto") { var s = MC.cpAuto(P.hand); if (s) { C.L = { head: s.head, mid: s.mid, tail: s.tail }; C.sel = []; snd("deal"); draw(); } return; }
      if (a === "kind") {
        var used = L.head.concat(L.mid, L.tail), O = cpOpts(P.hand.filter(function (c) { return used.indexOf(c) < 0; }))[v] || []; if (!O.length) return;
        C.pick = { kind: v, i: C.pick.kind === v ? (C.pick.i + 1) % O.length : 0 }; C.sel = O[C.pick.i].cards.slice(); snd("pick"); return draw();
      }
      if (a === "ok") return send("submit", { head: L.head.join(","), mid: L.mid.join(","), tail: L.tail.join(",") });
      if (a === "undo") { var m = P.mine; C.L = { head: m.head.slice(), mid: m.mid.slice(), tail: m.tail.slice() }; return send("unsubmit"); }
    },
    reset: function () { C.key = null; },
  };

  // ═════════ 籌碼 ═════════
  var DEN = [[500, 4], [100, 3], [50, 2], [20, 1], [10, 0]];
  function chips(n, max) { var h = "", i = 0; max = max || 5; DEN.forEach(function (d) { while (n >= d[0] && i < max) { h += '<s style="--c:' + d[1] + ";--i:" + i++ + '"></s>'; n -= d[0]; } }); if (!i) h = '<s style="--c:0;--i:0"></s>'; return '<span class="cp-st" style="--h:' + Math.max(1, i) + '">' + h + "</span>"; }

  // ═════════ 德州撲克 ═════════
  var H = { raise: null, key: null }, ACT = { check: ["過牌", "gr"], call: ["跟注", "bl"], raise: ["加注", "go"], allin: ["全下", "pk"] };
  function rn(r) { return r === 14 ? "A" : RT[r] || r; }
  function best(P) { // 目前最好的牌型，寫清楚是哪幾張
    var b = P.board, h = P.hand; if (!h.length) return null;
    if (b.length < 3) return rk(h[0]) === rk(h[1]) ? { k: 1, t: "一對 " + rt(h[0]), use: h } : { k: 0, t: rn(Math.max(pr(h[0]), pr(h[1]))) + " 高牌", use: [], sub: h[0].charAt(0) === h[1].charAt(0) ? "兩張同花色" : "等待翻牌" };
    var e = MC.best7(h.concat(b)).e, k = e[0], t = k === 0 ? rn(e[1]) + " 高牌" : k === 1 ? "一對 " + rn(e[1]) : k === 2 ? "兩對 " + rn(e[1]) + "、" + rn(e[2]) : k === 3 ? "三條 " + rn(e[1]) : k === 4 ? "順子" : k === 5 ? "同花" : k === 6 ? "葫蘆" : k === 7 ? "鐵支 " + rn(e[1]) : e[1] === 14 ? "皇家同花順" : "同花順";
    var o = { k: k, t: t, use: P.myUse || [] };
    if (k < 5 && b.length < 5) { // 差一張就成順子或同花
      var seen = h.concat(b), st = 0, fl = 0;
      MC.deck52().forEach(function (c) { if (seen.indexOf(c) >= 0) return; var x = MC.best7(seen.concat([c])).e[0]; if (x === 5 || x === 8) fl++; else if (x === 4 && k < 4) st++; });
      if (MC.best7) { if (fl) o.sub = "差 1 張同花，還有 " + fl + " 張"; else if (st) o.sub = "差 1 張順子，還有 " + st + " 張"; }
    }
    return o;
  }
  V.holdem = {
    view: function (P) {
      set(P);
      var mine = P.step === "bet" && P.turn === me, W = P.show, A = P.acts || {}, key = P.round + "|" + P.stage + "|" + P.turn + "|" + P.curBet, Bst = P.folded[me] ? null : best(P), top = W ? Object.keys(W.won).sort(function (a, b) { return W.won[b] - W.won[a]; })[0] : null, lit = W ? (top && W.hands[top] ? W.hands[top].best : []) : Bst ? Bst.use : [];
      if (key !== H.key) { H.key = key; H.raise = null; }
      var h = seats(P.seats, function (id) {
        var out = P.inHand.indexOf(id) < 0, f = P.folded[id], s = W && W.hands[id], won = W && W.won[id], act = P.turn === id ? null : ACT[A[id]] || (P.allin[id] ? ACT.allin : null), o = { turn: P.step === "bet" && P.turn === id, sub: '<i class="ic"></i>' + P.score[id], cls: (f || out ? "dead" : "") + (won ? " won" : "") };
        o.tag = out ? ["出局", "gr"] : f ? ["棄牌", "gr"] : W ? (s ? [s.cat, won ? "go" : "gr"] : null) : act;
        o.mk = P.dealer === id ? '<i class="zj d" title="莊家位">莊</i>' : "";
        o.x = (id === me || out ? "" : s ? '<span class="hk up">' + row(s.cards, "m" + (won ? " lit" : "")) + "</span>" : f ? "" : '<span class="hk">' + pc("back") + pc("back") + "</span>") + (won ? '<strong class="dl up">+' + won + "</strong>" : P.bet[id] ? '<span class="bt">' + chips(P.bet[id], 3) + "<b>" + P.bet[id] + "</b></span>" : P.sb === id && P.stage === "翻牌前" ? "" : "");
        return o;
      });
      var bd = "", i; for (i = 0; i < 5; i++) bd += P.board[i] ? pc(P.board[i], lit.indexOf(P.board[i]) >= 0 && lit.length ? "lit" : W && lit.length ? "dim" : "") : '<span class="pk-c slot"></span>';
      h += '<div class="hb"><div class="pot">' + chips(P.pot, 6) + "<span>底池<b>" + P.pot + '</b></span></div><div class="bd">' + bd + '</div><div class="stg">' + (W ? Object.keys(W.won).map(N).join("、") + " 獲勝" + (top && W.hands[top] ? "，" + W.hands[top].cat : "") : ["翻牌前", "翻牌", "轉牌", "河牌"].map(function (t) { return "<i" + (t === P.stage ? ' class="on"' : "") + ">" + t + "</i>"; }).join("")) + "</div></div>";
      h = table(h, "kh n" + P.seats.length);
      var L, R = "", max = P.myBet + P.chips, min = Math.min(max, P.curBet + P.minRaise), need = Math.min(P.need, P.chips), side = "";
      if (mine && H.raise != null) {
        H.raise = Math.max(min, Math.min(max, H.raise)); var pre = [["最少", min], ["半池", P.curBet + Math.max(P.minRaise, Math.round((P.pot + P.need) / 20) * 10)], ["底池", P.curBet + Math.max(P.minRaise, Math.round((P.pot + P.need) / 10) * 10)]].filter(function (x, i, a) { return x[1] < max && !a.slice(0, i).some(function (y) { return y[1] === x[1]; }); }).concat([["全下", max]]);
        L = '<div class="ab">' + btn("x.back", "", "返回") + go("x.raise", H.raise >= max ? "全下" : "加注到", '<b id="hdTo">' + H.raise + "</b>", false, "w2") + "</div>";
        side = '<div class="rs"><div class="pre">' + pre.map(function (x) { return '<button class="' + (x[1] === H.raise ? "cur" : "") + '" data-a="x.to" data-v="' + x[1] + '">' + x[0] + "<small>" + x[1] + "</small></button>"; }).join("") + '</div><div class="rs-n"><button data-a="x.step" data-v="-1" aria-label="減少">−</button><input type="range" id="hdSl" min="' + min + '" max="' + max + '" step="10" value="' + H.raise + '" aria-label="加注到"><button data-a="x.step" data-v="1" aria-label="增加">＋</button></div></div>';
      } else if (mine) {
        L = btn("x.act", "fold", "棄牌", "", false, "fd") + (P.need > 0 ? btn("x.act", "call", need >= P.chips ? "全下跟注" : "跟注", need) : btn("x.act", "check", "過牌")) + (P.chips > P.need ? go("x.open", "加注") : ""); L = '<div class="ab">' + L + "</div>";
      } else L = W ? wait(P.round >= P.rounds ? "這是最後一手" : "準備下一手") : say(P.turn ? "輪到 " + N(P.turn) : "", lastTxt(P));
      if (!side) side = Bst ? '<div class="hv k' + Bst.k + '"><small>你目前的牌型</small><b>' + Bst.t + "</b><span>" + (Bst.sub || "") + "</span></div>" : '<div class="hv"><b>' + (P.folded[me] ? "你已棄牌" : P.chips ? "" : "你沒有籌碼了") + "</b><span>等待下一手</span></div>";
      return h + bar(L, R, mine ? "act" : "") + tray((P.hand.length ? '<div class="pk-two' + (P.folded[me] ? " dead" : "") + '">' + P.hand.map(function (c) { return pc(c, lit.indexOf(c) >= 0 ? "lit" : ""); }).join("") + "</div>" : "") + side, "side" + (mine ? " my" : ""));
    },
    click: function (a, v) {
      var P = U().S().party;
      if (a === "act") return send(v);
      if (a === "open") { H.raise = P.curBet + P.minRaise; snd("chip"); return draw(); }
      if (a === "back") { H.raise = null; return draw(); }
      if (a === "to") { H.raise = Number(v); snd("chip"); return draw(); }
      if (a === "step") { H.raise = (H.raise || 0) + Number(v) * 10; snd("pick"); return draw(); }
      if (a === "raise") { var max = P.myBet + P.chips; return H.raise >= max ? send("allin") : send("raise", { to: H.raise }); }
    },
    reset: function () { H.key = null; },
  };
  document.addEventListener("input", function (e) { if (e.target.id !== "hdSl") return; H.raise = Number(e.target.value); var b = document.getElementById("hdTo"); if (b) b.textContent = H.raise; });
  document.addEventListener("change", function (e) { if (e.target.id === "hdSl") { snd("chip"); draw(); } });

  // ═════════ 21 點、10 點半 ═════════
  function tone(P, v) { var bj = P.kind === "blackjack"; return !v ? "" : v.bust ? "bust" : (bj ? v.pts === 21 : v.rank >= 2) ? "top" : v.pts >= (bj ? 17 : 8) ? "good" : ""; }
  function bankView(P) {
    set(P);
    var bj = P.kind === "blackjack", amBank = P.banker === me, playing = P.players.indexOf(me) >= 0, turn = P.step === "play" && P.turn === me, bankTurn = P.step === "bank" && amBank, R = P.result, betting = P.step === "bet" && playing && !P.bets[me], all = P.players.filter(function (id) { return id !== me; }), L = order(P.players);
    var pt = function (v, cls) { return v ? '<b class="pv ' + tone(P, v) + " " + (cls || "") + '">' + esc(v.bust ? "爆 " + v.pts : bj && v.bj ? "黑傑克" : v.rank > 1 ? v.label : String(v.pts)) + "</b>" : ""; };
    var res = function (r) { return r ? '<strong class="dl ' + (r.delta > 0 ? "up" : r.delta < 0 ? "dn" : "") + '">' + (r.delta ? sgn(r.delta) : "平手") + "</strong>" : ""; };
    var h = seats((playing ? [me] : []).concat(L.filter(function (id) { return id !== me; })), function (id) {
      var r = R && R.res[id], cs = P.hands[id] || [], v = P.vals && P.vals[id], o = { turn: (P.step === "play" && P.turn === id) || (id === me && betting), sub: '<i class="ic"></i>' + P.score[id], cls: r ? (r.delta > 0 ? "won" : r.delta < 0 ? "dead2" : "") : "" };
      if (id !== me) { o.x = '<span class="bx">' + (cs.length ? '<span class="bh" style="--k:' + cs.length + '">' + row(cs, "m") + pt(v) + "</span>" : "") + (r ? res(r) : P.bets[id] ? '<span class="bt">' + chips(P.bets[id], 3) + "<b>" + P.bets[id] + "</b></span>" : P.step === "bet" ? '<span class="bt wt">下注中</span>' : "") + "</span>"; if (P.done[id] && !r && v && !v.bust) o.tag = ["停牌", "gr"]; if (v && v.bust) o.tag = ["爆牌", "pk"]; }
      else o.x = r ? res(r) : P.bets[id] ? '<span class="bt">' + chips(P.bets[id], 4) + "<b>" + P.bets[id] + "</b></span>" : "";
      return o;
    }, BANK_EDGE);
    var real = P.banker && P.names && P.names[P.banker], bn = P.bankHand.length ? P.bankHand : [];
    h += '<div class="bk"><div class="bk-w' + (P.step === "bank" ? " turn" : "") + '">' + (real ? '<span class="pf">' + clock(P.step === "bank") + face(P.banker) + "</span>" : '<span class="pf dl0">' + clock(P.step === "bank") + "<i></i></span>") + "<div><b>莊家</b><small>" + (real ? N(P.banker) + (P.mode === "rotate" ? " " + P.score[P.banker] : "") : "電腦") + '</small></div></div><div class="bk-c" style="--k:' + Math.max(2, bn.length) + '">' + (bn.length ? row(bn, "") : '<span class="pk-c slot"></span><span class="pk-c slot"></span>') + pt(P.bankValue, "xl") + "</div>" + (R && P.mode === "rotate" ? delta(R.bankDelta) : "") + "</div>";
    h += '<div class="pt-rule">' + (bj ? "最接近 21 點獲勝<br>超過就爆牌" : "最接近十點半獲勝<br>J、Q、K 算半點") + '</div><div class="shoe"><span class="pk-c back"></span><span class="pk-c back"></span><span class="pk-c back"></span></div>';
    h = table(h, "kb n" + P.players.length);
    var A, B2 = "", mineH = amBank ? P.bankHand : P.hands[me] || [], mv = amBank ? P.bankValue || P.my : P.my, r0 = R && R.res[me];
    if (betting) { A = '<div class="bets">' + P.betOptions.map(function (n, i) { return '<button class="chb" data-a="x.bet" data-v="' + n + '" style="--c:' + i + '"' + (n > P.chips ? " disabled" : "") + ' aria-label="下注 ' + n + '"><i></i><b>' + n + "</b></button>"; }).join("") + "</div>"; }
    else if (turn || bankTurn) { A = '<div class="ab">' + btn("x.act", "stand", "停牌") + (P.canDouble ? btn("x.act", "double", "加倍", "+" + P.bets[me]) : "") + go("x.hit", "要牌") + "</div>"; }
    else A = P.step === "settle" ? wait(P.round >= P.rounds ? "這是最後一局" : "準備下一局") : say(P.step === "bet" ? (playing ? "已下注 " + (P.bets[me] || 0) : amBank ? "你是莊家" : "等待下一局") : P.step === "bank" ? "莊家要牌中" : P.turn ? "輪到 " + N(P.turn) : "", P.step === "bet" ? "等待其他玩家下注" : lastTxt(P));
    var side = betting ? '<div class="hv"><small>你有 ' + P.chips + " 籌碼</small><b>請下注</b><span>" + (mineH.length ? "先看自己的暗牌再決定" : "點選籌碼") + "</span></div>" : mv ? '<div class="hv ' + tone(P, mv) + '"><small>' + (amBank ? "你是莊家" : "你的點數") + '</small><b class="num">' + (mv.bust ? "爆牌" : mv.bj || mv.rank > 1 ? esc(mv.label) : mv.pts) + "</b><span>" + (r0 ? esc(r0.label) + (r0.delta ? " " + sgn(r0.delta) : "") : mv.bust ? mv.pts + " 點" : bj && mv.soft && !mv.bj ? "A 也可以算 1" : "") + "</span></div>" : '<div class="hv"><b>' + (amBank ? "你是莊家" : "等待發牌") + "</b></div>";
    return h + bar(A, B2, turn || bankTurn || betting ? "act" : "") + tray((mineH.length ? '<div class="pk-few" style="--k:' + mineH.length + '">' + row(mineH, "") + "</div>" : "") + side, "side" + (turn || bankTurn || betting ? " my" : ""));
  }
  function bankClick(a, v) { if (a === "bet") return send("bet", { amount: Number(v) }); if (a === "hit") return send("hit"); if (a === "act") return send(v); }
  V.blackjack = { view: bankView, click: bankClick }; V.tenhalf = { view: bankView, click: bankClick };

  // 每款要先載好的圖：牌面、牌背共用，大字只載這款會用到的
  var WORDS = { big2: ["straight", "house", "quads", "sflush", "win", "last"], sevens: ["cover", "win"], fishing: ["win"], chinese: ["gun", "homer", "dragon", "flush3", "straight3", "pairs6", "win"], holdem: ["allin", "win", "pair", "twopair", "trips", "straight", "flush", "house", "quads", "sflush"], blackjack: ["bj", "bust", "win"], tenhalf: ["half", "five", "face5", "bust", "win"] };
  Object.keys(WORDS).forEach(function (m) {
    V[m].assets = function () { return ["pc-f", "pc-m", "pc-b"].concat(m === "holdem" || m === "blackjack" || m === "tenhalf" ? ["pk-chip"] : [], WORDS[m].map(function (w) { return "pw-" + w; })).map(function (f) { return K.IMG + f + ".webp" + K.VER; }).concat(["neon/img/b-rect.webp?v=8219d5a8"], m === "big2" ? ["neon/img/mj-bt.webp?v=8219d5a8"] : []); };
    V[m].painted = function (st) { if (K.painted) K.painted(st); };
  });
  // 其他用同一張牌桌的遊戲（吹牛骰、騙子酒吧 src/bar/）從這裡拿零件
  K.ui = { set: set, seats: seats, table: table, bar: bar, tray: tray, say: say, go: go, btn: btn, wait: wait, clock: clock };
  K.pc = pc; K.row = row; K.rk = rk; K.rt = rt; K.cname = cname; K.hold = hold; K.clean = clean; K.val = val; K.face = face; K.N = N;
})();

;
// 撲克牌系列的回饋：發牌、出牌飛到桌上、大字、音效、報牌聲、籌碼移動、滑動選牌、往上滑出牌
// 每次畫完畫面呼叫 painted()，和上一次的牌局比較（引擎的 mv 是剛剛發生的動作，編號 n 每次加一），找出該播什麼
(function () {
  "use strict";
  var K = window.MK_PK, X = window.MK_FX, V = window.MK_VIEWS, calm = X.calm, IMG = K.IMG, VER = K.VER;
  function U() { return window.MK_UI; }
  function $(q) { return document.querySelector(q); }
  function $$(q) { return [].slice.call(document.querySelectorAll(q)); }
  var mid = X.mid, anim = X.anim, add = X.add, T = [];
  function later(ms, f) { T.push(setTimeout(f, ms)); }
  function stopAll() { T.forEach(clearTimeout); T = []; }
  function seatEl(id) { return $$(".pt-seat").filter(function (e) { return e.getAttribute("data-id") === id; })[0]; }
  function seatAt(id) { var e = seatEl(id), f = e && (e.querySelector(".pf") || e); return f ? mid(f) : tableMid(); }
  function tableMid() { var e = $(".ptb"); return e ? mid(e) : { x: innerWidth / 2, y: innerHeight * 0.4, w: 300, h: 300 }; }
  function idx(P, id) { return Math.max(0, (P.seats || P.players || []).indexOf(id)); }
  function say(t, who, strong) { X.say(t, who, strong); }

  // ═════════ 音效 ═════════
  var noise = X.noise, ping = X.ping, R = Math.random;
  function clink(A, at, g) { var k = 0.95 + R() * 0.12; ping(A, at, 0.09, 3150 * k, 0.13 * g); ping(A, at, 0.06, 4720 * k, 0.08 * g); noise(A, at, 0.02, 6200, 1.2, 0.16 * g); }
  function slap(A, at, g) { noise(A, at, 0.05, 1500, 0.7, 0.8 * g); noise(A, at, 0.022, 5200, 1, 0.34 * g); ping(A, at, 0.08, 165, 0.36 * g, "sine", 85); }
  function swish(A, at, g) { noise(A, at, 0.045, 2500 + R() * 900, 0.9, 0.26 * g); }
  function boom(A, at, g) { noise(A, at, 0.95, 95, 0.6, 1.5 * g); ping(A, at, 0.9, 92, 0.9 * g, "sine", 27); noise(A, at, 0.24, 850, 0.5, 0.75 * g); }
  function run(A, at, L, gap, len, g, ty) { L.forEach(function (f, i) { ping(A, at + i * gap, len, f, g, ty || "triangle"); }); }
  var SND = {
    pick: function (A) { noise(A, 0, 0.016, 3800, 1.2, 0.26); ping(A, 0, 0.025, 1900, 0.04); },
    slap: function (A) { slap(A, 0, 0.9); },
    play: function (A) { slap(A, 0, 1); },
    play5: function (A) { for (var i = 0; i < 4; i++) swish(A, i * 0.03, 0.8); slap(A, 0.1, 1.15); },
    bomb: function (A) { slap(A, 0, 1); boom(A, 0.04, 1); run(A, 0.25, [392, 523, 784], 0.09, 0.5, 0.18); },
    pass: function (A) { ping(A, 0, 0.07, 235, 0.32, "sine", 140); noise(A, 0, 0.03, 700, 1, 0.2); ping(A, 0.12, 0.07, 220, 0.28, "sine", 130); noise(A, 0.12, 0.03, 700, 1, 0.18); },
    deal: function (A) { for (var i = 0; i < 13; i++) swish(A, i * 0.055, 0.9); slap(A, 0.74, 0.5); },
    deal3: function (A) { for (var i = 0; i < 4; i++) swish(A, i * 0.04, 0.9); },
    flip: function (A) { swish(A, 0, 1.1); slap(A, 0.07, 0.55); },
    alarm: function (A) { [880, 1175, 880, 1175].forEach(function (f, i) { ping(A, i * 0.13, 0.13, f, 0.2, "triangle"); }); },
    sweep: function (A) { noise(A, 0, 0.22, 1300, 0.6, 0.28); swish(A, 0.05, 0.8); },
    eat: function (A) { slap(A, 0, 0.7); run(A, 0.05, [784, 1047, 1319], 0.055, 0.28, 0.14); },
    coin: function (A) { slap(A, 0, 0.6); run(A, 0.04, [988, 1319, 1760], 0.06, 0.4, 0.17); for (var i = 0; i < 6; i++) clink(A, 0.18 + i * 0.05, 0.8); },
    cover: function (A) { swish(A, 0, 0.8); ping(A, 0.05, 0.2, 130, 0.45, "sine", 70); noise(A, 0.05, 0.06, 500, 0.8, 0.4); },
    full: function (A) { run(A, 0, [523, 659, 784, 1047], 0.07, 0.4, 0.16); },
    chip: function (A) { clink(A, 0, 1); clink(A, 0.05, 0.7); },
    chips: function (A) { for (var i = 0; i < 7; i++) clink(A, i * 0.045 + R() * 0.02, 0.9); },
    pot: function (A) { for (var i = 0; i < 16; i++) clink(A, i * 0.04 + R() * 0.025, 1); run(A, 0.1, [523, 659, 784, 1047], 0.08, 0.5, 0.15); },
    allin: function (A) { for (var i = 0; i < 12; i++) clink(A, i * 0.035, 1.1); boom(A, 0.12, 0.7); run(A, 0.2, [330, 415, 494, 659], 0.09, 0.6, 0.17); },
    gun: function (A) { noise(A, 0, 0.15, 1500, 0.4, 1.5); ping(A, 0, 0.13, 190, 0.6, "square", 48); noise(A, 0.03, 0.42, 520, 0.5, 0.42); },
    up: function (A) { run(A, 0, [659, 880], 0.08, 0.3, 0.15); },
    down: function (A) { run(A, 0, [330, 262], 0.1, 0.3, 0.16); },
    win: function (A) { run(A, 0, [523, 659, 784, 1047, 1319, 1568], 0.09, 0.55, 0.2); ping(A, 0, 0.7, 131, 0.35, "sine", 98); for (var i = 0; i < 14; i++) clink(A, 0.55 + i * 0.06, 0.8); },
    lose: function (A) { run(A, 0, [392, 330, 262], 0.17, 0.5, 0.2); },
    bust: function (A) { ping(A, 0, 0.5, 300, 0.32, "sawtooth", 70); noise(A, 0, 0.3, 300, 0.6, 0.6); },
  };
  function snd(k) { if (window.MK_MJLOG) MK_MJLOG.push([Date.now(), k]); var A = X.au(); if (A && SND[k]) try { SND[k](A); } catch (e) { K.err = String(e); } }
  K.snd = snd; K.SND = SND;

  // ═════════ 動畫零件 ═════════
  // 牌從 from 飛到畫面上現在的位置（用 translate、scale、rotate，不動到它本來的 transform）
  function fly(el, from, ms, delay, o) {
    if (!el || !from) return; o = o || {}; var t = mid(el), k = Math.max(0.2, (from.w || t.w) / Math.max(1, t.w));
    return anim(el, [{ translate: from.x - t.x + "px " + (from.y - t.y) + "px", scale: String(o.k || k), rotate: (o.r || 0) + "deg", opacity: o.fade ? 0 : 1, easing: "cubic-bezier(.2,.7,.35,1)" }, { offset: 0.72, translate: (from.x - t.x) * 0.03 + "px " + ((from.y - t.y) * 0.03 - t.h * 0.12) + "px", scale: "1.13", rotate: "0deg", opacity: 1, easing: "cubic-bezier(.6,0,1,.7)" }, { translate: "0px 0px", scale: "1", rotate: "0deg", opacity: 1 }], { duration: ms || 260, delay: delay || 0, fill: "backwards" });
  }
  // 桌上已經沒有的牌（被吃走的、翻開的）：另外畫一張來飛
  function ghost(c, p, cls) { var g = add("pkx-g", K.pc(c, cls || ""), 6000); g.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;--cw:" + p.w + "px"; return g; }
  function move(g, a, b, ms, delay, kf) { return anim(g, [{ transform: "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px) scale(" + (a.w / b.w || 1) + ")", opacity: 1 }].concat(kf || [], [{ transform: "none", opacity: 1 }]), { duration: ms, delay: delay || 0, fill: "both", easing: "cubic-bezier(.3,.7,.35,1)" }); }
  function shake(px) { X.shake(px, ".ptb"); }
  function pulse(el, k) { anim(el, [{ scale: "1" }, { scale: String(k || 1.25) }, { scale: "1" }], 380); }
  var WIDE = { 1: 1, 2: 1.69, 3: 2.39 }, LEN = { win: 1, sflush: 3, last: 3, homer: 3, dragon: 3, flush3: 3, straight3: 3, pairs6: 3, bj: 3, half: 3, face5: 3 };
  // 大字：at 是出現的位置，size 是字高
  function word(k, at, size, ms, src, len) { // src、len：別的遊戲包自己的大字圖和字數
    var w = WIDE[len || LEN[k] || 2]; size = Math.min(size, (innerWidth * 0.86) / w); ms = ms || 1050;
    var hw = (size * w) / 2 + 6, x = Math.max(hw, Math.min(innerWidth - hw, at.x)), y = at.y, e = add("mjx-w pkw " + k, '<i></i><img src="' + (src || IMG + "pw-" + k + ".webp" + VER) + '" alt="">', ms + 60);
    e.style.cssText = "left:" + x + "px;top:" + y + "px;--s:" + size + "px;--w:" + w;
    if (calm) return;
    anim(e.lastChild, [{ transform: "translate(-50%,-50%) scale(2.5) rotate(-7deg)", opacity: 0, easing: "cubic-bezier(.5,0,.9,.4)" }, { offset: 0.14, transform: "translate(-50%,-50%) scale(.88) rotate(2deg)", opacity: 1 }, { offset: 0.21, transform: "translate(-50%,-50%) scale(1.06)" }, { offset: 0.27, transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { offset: 0.78, transform: "translate(-50%,-50%) scale(1.02)", opacity: 1 }, { transform: "translate(-50%,-80%) scale(.92)", opacity: 0 }], { duration: ms, fill: "both" });
    setTimeout(function () { X.ring({ x: x, y: y }, size * w * 1.25, "#ffd76a"); X.spark({ x: x, y: y }, 16, size * w * 0.6); }, ms * 0.13);
  }
  function toward(p, k) { var c = tableMid(); return { x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k }; }
  function size(k) { var t = tableMid(); return Math.min(170, Math.max(74, Math.min(t.w, t.h) * k)); }
  // 全畫面的贏牌：光芒、大字、頭像
  function celebrate(k, id, txt) {
    $$(".mjx-w.pkw, .pkx-hole").forEach(function (e) { e.remove(); }); snd("win"); var w = WIDE[LEN[k] || 2], e = add("mjx-hu pkhu" + (calm ? " calm" : ""), '<div class="ry"></div><div class="fl"></div><img class="wd" style="--w:' + w + '" src="' + IMG + "pw-" + k + ".webp" + VER + '" alt=""><div class="wn">' + K.face(id) + "<b>" + K.N(id) + (txt ? "<small>" + txt + "</small>" : "") + "</b></div>", 2300);
    e.addEventListener("pointerdown", function () { e.remove(); }); if (!calm) setTimeout(function () { X.spark({ x: innerWidth / 2, y: innerHeight * 0.38 }, 44, Math.min(innerWidth, 620) * 0.6); }, 260);
  }
  function float(txt, p, cls) { var e = add("pkx-n " + (cls || ""), txt, 1500); e.style.cssText = "left:" + p.x + "px;top:" + p.y + "px"; anim(e, [{ transform: "translate(-50%,-20%) scale(.5)", opacity: 0 }, { offset: 0.18, transform: "translate(-50%,-60%) scale(1.2)", opacity: 1 }, { offset: 0.7, transform: "translate(-50%,-110%) scale(1)", opacity: 1 }, { transform: "translate(-50%,-170%) scale(1)", opacity: 0 }], { duration: 1450, fill: "both" }); }
  // 籌碼從 a 飛到 b
  function coins(a, b, n, c, delay) { if (calm) return; for (var i = 0; i < n; i++) (function (i) { later((delay || 0) + i * 45, function () { var g = add("pkx-c", "", 700); g.style.cssText = "left:" + b.x + "px;top:" + b.y + "px;--c:" + (c != null ? c : i % 5); anim(g, [{ transform: "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px) translate(-50%,-50%) scale(.9)", opacity: 1 }, { offset: 0.5, transform: "translate(" + ((a.x - b.x) * 0.45 + (R() - 0.5) * 30) + "px," + ((a.y - b.y) * 0.45 - 34) + "px) translate(-50%,-50%) scale(1.25)", opacity: 1 }, { transform: "translate(-50%,-50%) scale(.8)", opacity: 0.2 }], { duration: 430, fill: "both", easing: "cubic-bezier(.4,.1,.6,1)" }); }); })(i); }
  function pop(el, delay) { anim(el, [{ scale: ".4", opacity: 0 }, { offset: 0.6, scale: "1.15", opacity: 1 }, { scale: "1", opacity: 1 }], { duration: 300, delay: delay || 0, fill: "backwards" }); }
  // 新的一局：手牌一張張發下來，別人的牌扇展開
  function deal(quiet) {
    if (!quiet) snd("deal");
    $$(".pk-hand .pk-c, .pk-two .pk-c, .pk-few .pk-c").forEach(function (e, i) { anim(e, [{ translate: "0px -90px", rotate: "14deg", opacity: 0 }, { offset: 0.75, translate: "0px 4px", rotate: "0deg", opacity: 1 }, { translate: "0px 0px", opacity: 1 }], { duration: 330, delay: 60 + i * 52, fill: "backwards", easing: "cubic-bezier(.3,.8,.4,1)" }); });
    $$(".pt-seat .fan, .pt-seat .hk").forEach(function (e, i) { anim(e, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(-20% -20% -20% -20%)" }], { duration: 620, delay: 80 + i * 60, fill: "backwards" }); });
  }
  function fresh(id) { var h = K.tapped, on = id === U().S().me && Date.now() - (h.at || 0) < 5000; return function (c) { return on && h[c] ? h[c] : null; }; }

  // ═════════ 各遊戲 ═════════
  var CR = { 1: "A", 2: "老二", 11: "J", 12: "Q", 13: "K" }, NUM = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  function rw(c, two) { var r = K.rk(c); return r === 2 && !two ? "二" : CR[r] || NUM[r]; }
  var G = {
    big2: {
      snap: function (P) { return { cnt: Object.assign({}, P.counts) }; },
      fx: function (a, b, P) {
        var m = P.mv, id = m && m.by, w = P.seats.indexOf(id);
        if (b.step === "roundEnd" && a.step !== "roundEnd") { var win = P.roundEnd.win; if (m && m.n !== a.mv) this.land(P, m, []); later(420, function () { celebrate("win", win, "+" + P.roundEnd.gain + " 分"); say(win === U().S().me ? "你贏了" : "贏了", w, true); }); $$(".pt-seat .dl, .pt-seat .lf, .pt-mid.end").forEach(function (e) { pop(e, 2300); }); return; }
        if (!m || m.n === a.mv) return;
        if (m.a === "pass") { var tg = seatEl(id); pop(tg && tg.querySelector(".tg")); snd("pass"); say("過", w); }
        else this.land(P, m, $$(".pt-pile .now .pk-c"));
        if (!P.table && a.table) snd("sweep");
      },
      land: function (P, m, L) {
        var id = m.by, src = fresh(id), from = seatAt(id), big = m.kind === "quads" || m.kind === "sflush", w = P.seats.indexOf(id), five = m.cards && m.cards.length === 5;
        L.forEach(function (e, i) { var p = src(e.getAttribute("data-c")); fly(e, p || { x: from.x, y: from.y, w: 26 }, 270, i * 26, { r: p ? 0 : (i - 2) * 9 }); });
        later(calm ? 0 : 235, function () { snd(big ? "bomb" : five ? "play5" : "play"); shake(big ? 8 : five ? 3 : 1.6); var c = $(".pt-pile .now"); if (c) { var p = mid(c); X.ring(p, Math.max(120, p.w * 1.2)); X.spark(p, big ? 40 : five ? 14 : 6, big ? 220 : 90); } });
        var c0 = m.cards ? m.cards[m.cards.length - 1] : "", t = { single: rw(c0, true), pair: "一對" + rw(c0, true), straight: "順子", house: "葫蘆", quads: "鐵支", sflush: "同花順" }[m.kind];
        if (five) later(big ? 200 : 260, function () { var c = tableMid(); word(m.kind, { x: c.x, y: c.y - c.h * 0.17 }, size(big ? 0.4 : 0.3), big ? 1500 : 1050); });
        if (big) { var f = add("pkx-flash", "", 700); anim(f, [{ opacity: 0 }, { offset: 0.2, opacity: 0.9 }, { opacity: 0 }], { duration: 650, delay: 200, fill: "both" }); }
        say(t, w, five);
        if (m.left === 1) later(five ? 1300 : 700, function () { var s = seatAt(id); snd("alarm"); word("last", toward(s, 0.62), size(0.2), 1200); say("剩一張", w, true); });
      },
    },
    sevens: {
      snap: function () { return {}; },
      fx: function (a, b, P) {
        var m = P.mv, id = m && m.by, w = P.seats.indexOf(id);
        if (m && m.n !== a.mv && m.a === "play") {
          var e = $('.sv .pk-c[data-c="' + m.card + '"]'), p = fresh(id)(m.card), s = seatAt(id); fly(e, p || { x: s.x, y: s.y, w: 26 }, 270); later(calm ? 0 : 240, function () { if (e) { var t = mid(e); snd("play"); X.ring(t, t.w * 3.2); X.spark(t, 6, 60); } });
          say({ S: "黑桃", H: "紅心", D: "方塊", C: "梅花" }[m.card.charAt(0)] + rw(m.card), w);
          var R0 = P.rows[m.card.charAt(0)]; if (R0 && R0[0] === 1 && R0[1] === 13) later(420, function () { snd("full"); $$(".sv-r.s" + m.card.charAt(0) + " .pk-c").forEach(function (x, i) { anim(x, [{ translate: "0 0" }, { translate: "0 -9px" }, { translate: "0 0" }], { duration: 320, delay: i * 34 }); }); });
        } else if (m && m.n !== a.mv && m.a === "cover") {
          var q = seatEl(id), cv = q && q.querySelector(".cv"), at = cv ? mid(cv) : seatAt(id), own = id === U().S().me, h = K.tapped, fr = own ? Object.keys(h).filter(function (k) { return h[k] && h[k].x; }).map(function (k) { return h[k]; })[0] : null;
          var g = ghost("back", { x: at.x, y: at.y, w: 24 }); move(g, fr || seatAt(id), { x: at.x, y: at.y, w: 24 }, 360); later(370, function () { g.remove(); snd("cover"); pulse(cv, 1.35); });
          later(120, function () { word("cover", toward(seatAt(id), 0.58), size(own ? 0.3 : 0.22), 1000); }); say("蓋牌", w, true);
        }
        if (b.step === "roundEnd" && a.step !== "roundEnd") { var least = P.seats.slice().sort(function (x, y) { return P.roundEnd.pen[x] - P.roundEnd.pen[y]; })[0]; $$(".pt-seat .dl, .pt-seat .lf").forEach(function (e, i) { pop(e, 500 + i * 120); }); later(700, function () { snd("flip"); }); later(1700, function () { celebrate("win", least, P.roundEnd.pen[least] ? "只蓋 " + P.roundEnd.pen[least] + " 點" : "一張都沒蓋"); }); }
      },
    },
    fishing: {
      snap: function () { var o = {}; $$(".sea .pk-c[data-c]").forEach(function (e) { o[e.getAttribute("data-c")] = mid(e); }); return { sea: o }; },
      fx: function (a, b, P) {
        var m = P.mv, id = m && m.by, w = P.seats.indexOf(id), t = 0, self = this, src = fresh(id);
        if (m && m.n !== a.mv && m.ev) m.ev.forEach(function (ev) {
          if (ev.k === "open") { var o = $(".flp .pk-c"), dk = $(".deck"); if (o && dk) fly(o, mid(dk), 330, t); later(t + 260, function () { snd("flip"); }); t += 400; return; }
          var play = ev.k === "play", dk2 = $(".deck"), from = play ? src(ev.card) || { x: seatAt(id).x, y: seatAt(id).y, w: 30 } : dk2 ? mid(dk2.querySelector(".pk-c")) : tableMid();
          if (ev.take) {
            var at = a.sea[ev.take] || b.sea[ev.take] || tableMid(), wn = seatEl(id) && seatEl(id).querySelector(".wn"), end = wn && mid(wn).w > 4 ? mid(wn) : seatAt(id); end = { x: end.x, y: end.y, w: 20 };
            self.eat(ev, at, from, end, t, w, play); t += 1080;
          } else {
            var el = $('.sea .pk-c[data-c="' + ev.card + '"]'); if (el) fly(el, from, play ? 270 : 420, t, { k: null }); later(t + (play ? 240 : 380), function () { snd(play ? "play" : "flip"); if (el) X.ring(mid(el), mid(el).w * 2.4); }); t += play ? 480 : 560;
          }
        });
        if (b.step === "roundEnd" && a.step !== "roundEnd") { var top = P.seats.slice().sort(function (x, y) { return P.roundEnd.pts[y] - P.roundEnd.pts[x]; })[0]; $$(".pt-seat .dl").forEach(function (e, i) { pop(e, t + 300 + i * 120); }); later(t + 900, function () { celebrate("win", top, P.roundEnd.pts[top] + " 分"); }); }
      },
      eat: function (ev, at, from, end, t, w, play) {
        later(t, function () {
          var g2 = ghost(ev.take, at), g1 = ghost(ev.card, { x: at.x + at.w * 0.3, y: at.y + at.w * 0.22, w: at.w }), b1 = { x: at.x + at.w * 0.3, y: at.y + at.w * 0.22, w: at.w };
          move(g1, from, b1, play ? 260 : 380); var t1 = calm ? 0 : play ? 250 : 370;
          later(t1, function () { snd(ev.pts ? (ev.pts >= 20 ? "coin" : "eat") : "play"); X.ring(b1, at.w * 3); X.spark(b1, ev.pts ? 12 : 5, at.w * 1.6); shake(ev.pts >= 20 ? 3 : 1.4); if (ev.pts) float("+" + ev.pts, { x: b1.x, y: b1.y - at.w * 0.8 }, ev.pts >= 20 ? "big" : ""); say("吃", w, ev.pts >= 20); });
          later(t1 + 400, function () { [g1, g2].forEach(function (g) { var r = { x: parseFloat(g.style.left), y: parseFloat(g.style.top), w: at.w }; anim(g, [{ transform: "none", opacity: 1 }, { transform: "translate(" + (end.x - r.x) + "px," + (end.y - r.y) + "px) scale(" + end.w / r.w + ")", opacity: 0.5 }], { duration: 300, fill: "both", easing: "cubic-bezier(.5,0,.8,.6)" }); setTimeout(function () { g.remove(); }, calm ? 0 : 310); }); });
        });
      },
    },
    chinese: {
      snap: function (P) { return { ready: Object.assign({}, P.ready) }; },
      fx: function (a, b, P) {
        P.seats.forEach(function (id) { if (b.ready[id] && !a.ready[id] && b.step === "arrange") { snd(id === U().S().me ? "up" : "chip"); var e = seatEl(id); pop(e && e.querySelector(".tg")); if (id !== U().S().me) say("排好了", P.seats.indexOf(id)); } });
        if (b.step === "reveal" && a.step !== "reveal") cpShow(P);
      },
    },
    holdem: {
      snap: function (P) { var p = {}; $$(".pt-seat .bt").forEach(function (e) { var s = e.closest(".pt-seat"); p[s.getAttribute("data-id")] = mid(e); }); return { n: P.board.length, bet: Object.assign({}, P.bet), bp: p, show: !!P.show, pot: P.pot }; },
      fx: function (a, b, P) {
        var m = P.mv, id = m && m.by, w = P.seats.indexOf(id), me = U().S().me, d = 0;
        if (m && m.n !== a.mv) {
          var e = seatEl(id), bt = e && e.querySelector(".bt"), f = seatAt(id), to = bt ? mid(bt) : null; pop(e && e.querySelector(".tg"));
          if (m.a === "allin") { snd("allin"); coins(f, to || potAt(), 9, 4); later(120, function () { word("allin", toward(f, 0.45), size(0.42), 1200); shake(6); }); say("全下", w, true); d = 1150; }
          else if (m.a === "raise") { snd("chips"); coins(f, to || potAt(), 5); say("加注", w, true); d = 250; }
          else if (m.a === "call") { snd("chip"); coins(f, to || potAt(), 3); say("跟注", w); d = 200; }
          else if (m.a === "check") { snd("pass"); say("過牌", w); }
          else if (m.a === "fold") { snd("sweep"); say("棄牌", w); if (id !== me) for (var i = 0; i < 2; i++) { var c = potAt(), g = ghost("back", { x: f.x + i * 8, y: f.y, w: 24 }); anim(g, [{ transform: "none", opacity: 1 }, { transform: "translate(" + (c.x - f.x) * 0.55 + "px," + (c.y - f.y) * 0.55 + "px) rotate(" + (i ? 150 : 100) + "deg) scale(.8)", opacity: 0 }], { duration: 420, fill: "both" }); setTimeout(function (g) { g.remove(); }, 440, g); } }
          if (bt) pop(bt, 200);
        }
        if (b.n !== a.n || (b.show && !a.show)) { // 這一圈下注結束：籌碼收進底池，再翻公牌
          Object.keys(a.bp).forEach(function (k) { if (a.bet[k]) coins(a.bp[k], potAt(), 3, null, d); }); if (Object.keys(a.bet).some(function (k) { return a.bet[k]; })) later(d + 60, function () { snd("chips"); pulse($(".pot"), 1.18); });
          var S0 = d + 480, L = $$(".hb .bd .pk-c:not(.slot)"); for (var j = a.n; j < b.n; j++) (function (el, k) { if (!el) return; var c0 = potAt(); anim(el, [{ translate: (c0.x - mid(el).x) * 0.4 + "px -70px", scale: "0.1 1", opacity: 0 }, { offset: 0.55, translate: "0px -10px", scale: "0.12 1.06", opacity: 1 }, { translate: "0px 0px", scale: "1 1", opacity: 1 }], { duration: 380, delay: S0 + k * 210, fill: "backwards" }); later(S0 + k * 210 + 200, function () { snd("flip"); }); })(L[j], j - a.n);
          if (b.n > a.n) { say({ 3: "翻牌", 4: "轉牌", 5: "河牌" }[b.n] || "", 0); d = S0 + (b.n - a.n) * 210 + 200; }
        }
        if (b.show && !a.show) {
          var W = Object.keys(P.show.won), top = W.sort(function (x, y) { return P.show.won[y] - P.show.won[x]; })[0], hd = P.show.hands[top], kk = hd && ["", "pair", "twopair", "trips", "straight", "flush", "house", "quads", "sflush"][hd.k]; d += 200;
          $$(".hk.up .pk-c").forEach(function (e, i) { anim(e, [{ scale: "0.05 1", opacity: 0 }, { scale: "1 1", opacity: 1 }], { duration: 260, delay: d + Math.floor(i / 2) * 160, fill: "backwards" }); }); if (hd) later(d, function () { snd("flip"); });
          $$(".pt-seat .dl").forEach(function (e) { pop(e, d + 900); });
          later(d + (hd ? 750 : 100), function () { var s = seatAt(top), c = potAt(); if (kk) { word(kk, { x: c.x, y: c.y - 6 }, size(0.34), 1400); say(hd.cat, P.seats.indexOf(top), true); } W.forEach(function (x) { coins(c, seatAt(x), 10); }); snd("pot"); X.spark(s, 20, 110); pulse(seatEl(top) && seatEl(top).querySelector(".pf"), 1.3); });
          if (top === me && P.show.won[me] >= 100) later(d + (hd ? 2100 : 500), function () { celebrate("win", me, "+" + P.show.won[me]); });
        }
      },
    },
    bank: {
      snap: function (P) { var h = {}; Object.keys(P.hands).forEach(function (k) { h[k] = P.hands[k].length; }); return { h: h, bk: P.bankHand.length, open: P.bankHand.indexOf("back") < 0 && P.bankHand.length > 0, bets: Object.assign({}, P.bets) }; },
      fx: function (a, b, P) {
        var me = U().S().me, m = P.mv, bj = P.kind === "blackjack", d = 0, sh = $(".shoe"), from = sh ? mid(sh) : tableMid(), n = 0;
        P.players.forEach(function (id) { if (b.bets[id] && !a.bets[id]) { var e = seatEl(id), t = e && e.querySelector(".bt"); coins(seatAt(id), t ? mid(t) : tableMid(), 3); snd("chip"); pop(t, 260); } });
        var drop = function (el) { if (!el) return; var k = n++; fly(el, { x: from.x, y: from.y, w: from.w }, 330, k * 130, { r: 60 }); later(k * 130 + 250, function () { snd("flip"); }); };
        P.players.forEach(function (id) { // 新發的牌從牌盒飛出來
          var x = a.h[id] || 0, y = b.h[id] || 0, L = id === me ? $$(".pk-few .pk-c") : seatEl(id) ? [].slice.call(seatEl(id).querySelectorAll(".bh .pk-c")) : []; for (var i = x; i < y; i++) drop(L[i]);
        });
        var BL = $$(".bk-c .pk-c:not(.slot)"); for (var i = a.bk; i < b.bk; i++) drop(BL[i]);
        if (b.open && !a.open && a.bk === b.bk) { var k0 = bj ? 1 : 0; anim(BL[k0], [{ scale: "0.05 1" }, { scale: "1 1" }], { duration: 280 }); snd("flip"); }
        d = n * 130 + 330;
        if (m && m.n !== a.mv) {
          var id = m.by, w = P.players.indexOf(id), v = P.vals && P.vals[id], self = id === me, at = self ? handAt() : toward(seatAt(id), 0.75), sz = size(self ? 0.4 : 0.24);
          if (m.a === "bust") { later(d, function () { snd("bust"); word("bust", at, sz, 1200); shake(self ? 5 : 2); }); say("爆牌", w, true); }
          else if (m.a === "stand") { snd("pass"); say("停牌", w); }
          else { say(m.a === "double" ? "加倍" : "要牌", w); if (m.a === "double") snd("chips"); special(v, at, sz, d, w); }
        } else if (b.step === "play" && a.step === "bet") P.players.forEach(function (id) { var v = P.vals && P.vals[id]; if (v && v.bj) special(v, id === me ? handAt() : toward(seatAt(id), 0.75), size(id === me ? 0.4 : 0.24), d, P.players.indexOf(id)); });
        function special(v, at, sz, d, w) { var k = !v ? null : v.bj ? "bj" : bj ? null : { 2: "half", 3: "five", 4: "face5" }[v.rank]; if (k) later(d, function () { snd("full"); word(k, at, sz, 1400); say(v.label, w, true); }); else if (v && bj && v.pts === 21) later(d, function () { snd("full"); say("二十一點", w, true); }); }
        if (b.step === "settle" && a.step !== "settle" && P.result) {
          var c = mid($(".bk") || $(".ptb")), r = P.result.res[me]; $$(".pt-seat .dl").forEach(function (e, i) { pop(e, d + i * 90); }); if (P.bankValue && P.bankValue.bust) { later(d, function () { word("bust", { x: c.x, y: c.y }, size(0.26), 1200); snd("bust"); }); d += 500; }
          later(d + 100, function () { P.players.forEach(function (id) { var x = P.result.res[id]; if (x.delta > 0) coins(c, seatAt(id), 5); else if (x.delta < 0) coins(seatAt(id), c, 4); }); snd("chips"); });
          if (r) later(d + 600, function () { if (r.delta > 0) celebrate("win", me, r.label + " +" + r.delta); else if (r.delta < 0) snd("lose"); else snd("up"); });
        }
      },
    },
  };
  G.blackjack = G.tenhalf = G.bank;
  function potAt() { var e = $(".pot"); return e ? mid(e) : tableMid(); }
  function handAt() { var e = $(".pk-tray"); return e ? { x: mid(e).x, y: e.getBoundingClientRect().top - 30 } : tableMid(); }

  // ═════════ 十三支亮牌 ═════════
  // 時間軸：頭道、中道、尾道各 1.5 秒，再一槍一槍打、全壘打，最後總分
  K.cpTime = function (P) { var g = Object.keys(P.result.pair).filter(function (k) { return P.result.pair[k].gun; }).length, l = function (i) { return 700 + i * 1500; }, gun = l(3); return { lane: l, gun: gun, homer: gun + g * 950, end: gun + g * 950 + (P.result.homerun ? 1700 : 0) + 200 }; };
  function cpShow(P) {
    var Z = K.cpTime(P), Rz = P.result, me = U().S().me;
    snd("sweep");
    P.seats.forEach(function (id) { var sp = Rz.info[id].special; if (sp) later(Z.lane(0) + 300, function () { var e = seatEl(id); word({ dragon: "dragon", flush3: "flush3", straight3: "straight3", pairs6: "pairs6" }[sp], e ? mid(e) : tableMid(), size(0.2), 2200); snd("full"); }); });
    ["頭道", "中道", "尾道"].forEach(function (t, i) { later(Z.lane(i), function () { snd("flip"); say(t, 0, true); }); later(Z.lane(i) + 620, function () { snd(i === 2 ? "eat" : "up"); }); });
    Object.keys(Rz.pair).filter(function (k) { return Rz.pair[k].gun; }).forEach(function (k, i) {
      var p = Rz.pair[k], who = p.gun, hit = p.gun === p.a ? p.b : p.a;
      later(Z.gun + i * 950, function () {
        var a = seatEl(who), e = seatEl(hit); if (!a || !e) return; var A = mid(a), B0 = e.querySelector(".cp-b") || e, r = B0.getBoundingClientRect();
        word("gun", toward(A, 0.8), size(0.24), 900); say("打槍", P.seats.indexOf(who), true);
        for (var s = 0; s < 3; s++) (function (s) { later(120 + s * 150, function () {
          var x = r.left + r.width * (0.2 + 0.3 * s + R() * 0.1), y = r.top + r.height * (0.25 + 0.25 * ((s * 2) % 3) + R() * 0.1); snd("gun"); shake(4);
          var h = add("pkx-hole", "", 2600); h.style.cssText = "left:" + x + "px;top:" + y + "px"; anim(h, [{ transform: "translate(-50%,-50%) scale(2.4)", opacity: 0 }, { offset: 0.06, transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { offset: 0.85, opacity: 1, transform: "translate(-50%,-50%) scale(1)" }, { transform: "translate(-50%,-50%) scale(1)", opacity: 0 }], { duration: 2500, fill: "both" });
          X.spark({ x: x, y: y }, 7, 60); anim(B0, [{ translate: "0 0" }, { translate: "6px -3px" }, { translate: "-5px 3px" }, { translate: "0 0" }], 160);
        }); })(s);
      });
    });
    if (Rz.homerun) later(Z.homer, function () { celebrate("homer", Rz.homerun); say("全壘打", P.seats.indexOf(Rz.homerun), true); });
    later(Z.end, function () { var d = Rz.delta[me] || 0; snd(d > 0 ? "win" : d < 0 ? "lose" : "up"); });
  }

  // 開場的遊戲名稱蓋著整個畫面，等它收起來再發牌，才看得到
  function opening() { var b = document.getElementById("banner"); if (b && b.style.display === "flex") return later(30, opening); fresh0(); }
  function fresh0() { var S = U() && U().S(), P = S && S.party, g = P && G[P.kind]; if (g && g.deal) g.deal(P); else deal(); }

  // ═════════ 和上一次的牌局比較 ═════════
  var last = null, warn = "";
  K.painted = function (S) {
    var P = S && S.party, g = P && G[P.kind];
    if (!g || S.status !== "playing") { if (last) stopAll(); last = null; return; }
    var a = last, b = last = Object.assign({ gid: S.gid, kind: P.kind, round: P.round, step: P.step, turn: P.turn, table: !!P.table, mv: P.mv ? P.mv.n : 0 }, g.snap(P));
    if (!a || a.gid !== b.gid || a.kind !== b.kind) { stopAll(); if (!P.mv && P.round <= 1 && P.step !== "reveal") later(20, opening); return; }
    if (a.round !== b.round) { stopAll(); fresh0(); return; }
    g.fx(a, b, P);
    if (b.turn === S.me && a.turn !== S.me && b.step !== "roundEnd") { warn = ""; pulse($(".pt-seat.me .pf"), 1.3); }
  };
  K.G = G; K.fx = { word: word, fly: fly, ghost: ghost, move: move, seatEl: seatEl, seatAt: seatAt, tableMid: tableMid, toward: toward, size: size, celebrate: celebrate, later: later, stopAll: stopAll, float: float, pop: pop, pulse: pulse, shake: shake, fresh: fresh, deal: deal };
  K.demo = { word: word, celebrate: celebrate, float: float, coins: coins, deal: deal, at: tableMid };
  // 倒數最後 5 秒
  setInterval(function () {
    var s = $(".pt-seat.me .sc.low"); if (!s) return; var n = s.textContent; if (n === warn || Number(n) <= 0) return; warn = n; snd("pick"); X.snd("tick"); anim(s, [{ scale: "1.7" }, { scale: "1" }], 300);
  }, 200);

  // ═════════ 滑動選牌、往上滑出牌 ═════════
  // 手指橫著滑過手牌：經過的牌一起選起來（大老二、十三支）；往上滑超過一張牌的高度放開：打出去
  var D = null;
  function view() { var S = U() && U().S(), P = S && S.party; return P && V[P.kind]; }
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(".pk-hand button.pk-c"); if (!b || !e.isPrimary) return;
    var v = view(), c = b.getAttribute("data-c"); D = { el: b, c: c, v: v, x: e.clientX, y: e.clientY, h: b.offsetHeight, id: e.pointerId, mode: "", seen: {}, on: !(v.sel && v.sel().indexOf(c) >= 0) };
  }, true);
  document.addEventListener("pointermove", function (e) {
    if (!D || e.pointerId !== D.id) return;
    var dx = e.clientX - D.x, dy = e.clientY - D.y;
    if (!D.mode) {
      if (dy < -11 && Math.abs(dx) < -dy * 1.5) { D.mode = "up"; var L = D.v.sel ? D.v.sel() : []; D.set = L.indexOf(D.c) >= 0 ? L.slice() : [D.c]; D.els = D.set.map(function (c) { return $('.pk-hand .pk-c[data-c="' + c + '"]'); }).filter(Boolean); }
      else if (Math.abs(dx) > 12 && D.v.multi) { D.mode = "side"; sweep(D.el); }
      else return;
    }
    if (D.mode === "up") { D.dy = dy; D.els.forEach(function (x) { x.style.translate = dx + "px " + Math.min(6, dy) + "px"; x.classList.toggle("go", dy < -D.h * 0.75); }); }
    else { var t = document.elementFromPoint(e.clientX, e.clientY); t = t && t.closest && t.closest(".pk-hand button.pk-c"); if (t) sweep(t); }
  }, true);
  function sweep(b) { var c = b.getAttribute("data-c"); if (D.seen[c]) return; D.seen[c] = 1; if ((D.v.sel().indexOf(c) >= 0) !== D.on) D.v.click("card", c); }
  function end(e) {
    if (!D || e.pointerId !== D.id) return; var d = D; D = null; if (!d.mode) return;
    var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", stop, true); setTimeout(function () { document.removeEventListener("click", stop, true); }, 60);
    if (d.mode !== "up") return;
    var S = U().S(), P = S.party, go = e.type === "pointerup" && d.dy < -d.h * 0.75;
    if (go && P.kind !== "chinese") { if (d.set.length === 1 && d.v.sel().indexOf(d.c) < 0) { if (d.v.multi) d.v.sel().length = 0; d.v.click("card", d.c); } d.v.click("play"); }
    d.els.forEach(function (x) { var y = x.style.translate; x.style.translate = ""; x.classList.remove("go"); anim(x, [{ translate: y }, { translate: "0px 0px" }], { duration: 190, easing: "ease-out" }); });
  }
  document.addEventListener("pointerup", end, true); document.addEventListener("pointercancel", end, true);
})();

