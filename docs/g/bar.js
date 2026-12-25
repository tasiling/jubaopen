// 娛樂聚寶盆：遊戲畫面（build.py 打包，原始碼在 src/）
MK_CSS("bar","html.nx-on .kd.ptb { background: radial-gradient(90% 70% at 50% 46%, #46509f, #272f70 48%, #10143c 90%); }\nhtml.nx-on .kl.ptb { background: radial-gradient(75% 58% at 50% 47%, rgba(255,184,96,.38), rgba(90,40,10,.10) 55%, rgba(0,0,0,.66) 100%), url(bar/img/wood.webp?v=02b61e5f) center / cover; }\nhtml.nx-on .g-poker .kd .pt-mid p, html.nx-on .g-poker .kl .pt-mid p { margin: 0; font-size: 16px; font-weight: 700; line-height: 1.35; color: #e9e4f6; }\nhtml.nx-on .g-poker .kl .pt-mid p { color: #f3e3c6; text-shadow: 0 1px 3px rgba(0,0,0,.8); }\nhtml.nx-on .g-poker .ptb .pt-mid p b { font-size: inherit; color: #ffd35a; }\nhtml.nx-on .mjb.bt-open, html.nx-on .mjb.bt-liar { background: url(bar/img/bt.webp?v=02b61e5f) 0 50% / 200% 100% no-repeat; }\nhtml.nx-on .mjb.bt-liar { background-position: 100% 50%; }\nhtml.nx-on .mjb.bt-liar.hot::before { content: \"\"; position: absolute; z-index: -1; inset: 1px; border-radius: 50%; box-shadow: 0 0 0 3px rgba(255,214,110,.9), 0 0 22px 8px rgba(255,150,40,.9); animation: mjGl .55s ease-in-out infinite alternate; }\nhtml.nx-on .pt-seat.hurt .fc { background: #ff5a3c; box-shadow: 0 0 16px 4px rgba(255,80,50,.9); }\nhtml.nx-on .dz { flex: none; display: inline-block; width: var(--ds, 46px); aspect-ratio: 1; padding: 0; border: 0; background: url(bar/img/dice.webp?v=02b61e5f) calc(var(--v) * 20%) calc(var(--r) * 33.3333%) / 600% 400% no-repeat; }\nhtml.nx-on .dz.no { filter: brightness(.5) saturate(.6); }\nhtml.nx-on .bx-cup { width: 0; height: 0; z-index: 3; }\nhtml.nx-on .bx-cup img { position: absolute; left: 0; top: 0; width: var(--w); max-width: none; transform: translate(-50%, -50%); filter: drop-shadow(0 8px 10px rgba(0,0,0,.5)); }\nhtml.nx-on .cu { position: relative; display: block; height: 32px; }\nhtml.nx-on .cu img { display: block; height: 100%; width: auto; }\nhtml.nx-on .cu em { position: absolute; right: -11px; bottom: -3px; min-width: 21px; height: 20px; padding: 0 5px; display: grid; place-items: center; border-radius: 99px; font-style: normal; font-size: 14px; font-weight: 800; color: #ffe9b0; background: #1d1108; box-shadow: 0 0 0 1.5px #c79a4e; }\nhtml.nx-on .cu.hot em { color: #fff; background: linear-gradient(180deg, #ff4f86, #a80f45); box-shadow: 0 0 0 1.5px #ffd0de; }\nhtml.nx-on .ptb .pf > i.tg:has(.dz) { gap: 3px; grid-auto-flow: column; --ds: 16px; padding: 0 5px 0 7px; }\nhtml.nx-on .ds { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px; width: 64px; --ds: 20px; }\nhtml.nx-on .ds .dz.hit { border-radius: 5px; box-shadow: 0 0 0 1.5px #ffca4d, 0 0 8px 2px rgba(255,186,50,.9); }\nhtml.nx-on .p-t .ds { width: auto; flex-wrap: nowrap; }\nhtml.nx-on .g-poker .ct { display: grid; place-items: center; min-width: 30px; height: 24px; padding: 0 7px; border-radius: 99px; background: linear-gradient(180deg, #fff0b8, #ffb52e); box-shadow: 0 0 0 1.5px #fff3cf, 0 2px 6px rgba(0,0,0,.55); font-style: normal; font-size: 16px; font-weight: 900; line-height: 1; color: #2a1503; }\nhtml.nx-on .g-poker .ct.no { color: #c9c4b4; background: #2a2b45; box-shadow: 0 0 0 1.5px #7d7fa5; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .ct { position: absolute; z-index: 4; top: -9px; right: 2px; }\nhtml.nx-on .pt-seat.p-r .ct { right: auto; left: 2px; }\nhtml.nx-on .kd .pt-seat:is(.p-l, .p-r) .pt-who small:empty, html.nx-on .kl .pt-seat .pt-who small:empty { display: none; }\nhtml.nx-on .kd.ptb .pt-in::before { content: \"\"; position: absolute; left: 50%; top: calc(var(--tb) + var(--H) / 2); width: min(calc(var(--W) * 1.12), calc(var(--H) * .92)); aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 50%; background: radial-gradient(circle, rgba(140,156,255,.20), rgba(140,156,255,0) 68%); box-shadow: inset 0 0 0 1.5px rgba(255,214,130,.16), inset 0 0 0 9px rgba(12,16,60,.10); pointer-events: none; }\nhtml.nx-on .bq { gap: 7px; }\nhtml.nx-on .bn { display: flex; align-items: center; justify-content: center; gap: 7px; --ds: min(calc(var(--W) * .33), calc(var(--H) * .30), 128px); }\nhtml.nx-on .g-poker .bn b { font-size: min(calc(var(--W) * .36), calc(var(--H) * .32), 138px); font-weight: 900; line-height: .95; color: #ffd76c; font-variant-numeric: tabular-nums; text-shadow: 0 1px 0 #fff3c4, 0 3px 0 #9a5a10, 0 6px 12px rgba(0,0,0,.6); }\nhtml.nx-on .g-poker .bn span { align-self: flex-end; margin-bottom: 8%; font-size: 22px; font-weight: 800; color: #fff0c8; }\nhtml.nx-on .bn .dz { filter: drop-shadow(0 6px 7px rgba(0,0,0,.45)); }\nhtml.nx-on .bq.rv .bn { --ds: min(calc(var(--W) * .25), calc(var(--H) * .26), 104px); gap: 4px; }\nhtml.nx-on .g-poker .bq.rv .bn span { font-size: 21px; white-space: nowrap; }\nhtml.nx-on .bq.free img { width: min(calc(var(--W) * .38), 120px); filter: drop-shadow(0 8px 9px rgba(0,0,0,.5)); }\nhtml.nx-on .bq.free > span { color: #cfd4f5 !important; }\nhtml.nx-on .bc { position: absolute; z-index: 4; bottom: 9px; display: inline-flex; align-items: center; gap: 4px; height: 32px; padding: 0 10px; border-radius: 99px; background: rgba(8,10,38,.72); box-shadow: inset 0 0 0 1.5px rgba(255,207,110,.5); font-size: 14px; font-weight: 700; color: #d9dcf2; white-space: nowrap; --ds: 19px; }\nhtml.nx-on .g-poker .bc b { font-size: 16px; color: #ffd35a; }\nhtml.nx-on .bc.l { left: 8px; }\nhtml.nx-on .bc.r { right: 8px; }\nhtml.nx-on .bc.r.on { color: #ffe9b0; }\nhtml.nx-on .bc.r:not(.on) .dz { filter: grayscale(1) brightness(.75); }\nhtml.nx-on .bs { display: flex; align-items: center; gap: 4px; height: 52px; max-width: 176px; padding: 0 5px; border-radius: 99px; background: rgba(0,0,0,.4); box-shadow: inset 0 0 0 1.5px #d99a42; }\nhtml.nx-on .g-poker .bs b { flex: 1 1 0; font-size: 27px; font-weight: 900; line-height: 1; text-align: center; color: #ffe9b0; font-variant-numeric: tabular-nums; white-space: nowrap; }\nhtml.nx-on .bs i { margin-left: 2px; font-style: normal; font-size: 15px; font-weight: 700; }\nhtml.nx-on .bs button { flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: linear-gradient(180deg, #ffdf8a, #e5a135); color: #1d1004; font: inherit; font-size: 26px; font-weight: 900; line-height: 1; cursor: pointer; }\nhtml.nx-on .bs button:disabled { background: rgba(255,255,255,.1); color: #9a937f; cursor: default; }\nhtml.nx-on .bs button:active:not(:disabled) { transform: scale(.92); }\nhtml.nx-on .bf { flex: none !important; display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; padding: 0 2px; }\nhtml.nx-on .fk { display: grid; justify-items: center; gap: 1px; padding: 5px 0 4px; border: 0; border-radius: 12px; background: rgba(0,0,0,.28); box-shadow: inset 0 0 0 1px rgba(217,154,66,.4); font: inherit; --ds: 36px; -webkit-tap-highlight-color: transparent; }\nhtml.nx-on .g-poker .fk small { font-size: 13px; font-weight: 800; line-height: 1.3; color: #ffd35a; }\nhtml.nx-on .g-poker .fk small.no { color: #8f9a99; }\nhtml.nx-on .bf.my .fk { cursor: pointer; background: linear-gradient(180deg, rgba(120,72,20,.75), rgba(60,30,8,.75)); box-shadow: inset 0 0 0 1.5px #d99a42; }\nhtml.nx-on .fk.on { box-shadow: inset 0 0 0 1.5px rgba(255,211,90,.85); background: rgba(120,80,20,.4); }\nhtml.nx-on .bf.my .fk.on { background: linear-gradient(180deg, #ffe59a, #e8a534); box-shadow: 0 0 0 2px #fff3cf, 0 0 15px 3px rgba(255,180,50,.9); }\nhtml.nx-on .g-poker .bf.my .fk.on small, html.nx-on .g-poker .bf.my .fk.on small.no { color: #3a1f04; }\nhtml.nx-on .bf .fk:disabled { filter: grayscale(.8) brightness(.55); cursor: default; }\nhtml.nx-on .bf.my .fk:active:not(:disabled) { transform: scale(.94); }\nhtml.nx-on .dm { display: flex; justify-content: center; gap: 7px; --ds: min(62px, calc((100vw - 74px) / 5)); }\nhtml.nx-on .dm .dz { transition: filter .2s; }\nhtml.nx-on .dm .dz { filter: drop-shadow(0 5px 5px rgba(0,0,0,.45)); }\nhtml.nx-on .dm .dz.hit { filter: drop-shadow(0 0 1px #ffd35a) drop-shadow(0 0 7px rgba(255,190,60,1)); }\nhtml.nx-on .dm .dz.no { filter: brightness(.5) saturate(.6); }\nhtml.nx-on .g-poker .pk-tray.bt0 { padding: 18px 10px 13px; }\nhtml.nx-on .pk-c.lc { background: url(bar/img/card.webp?v=02b61e5f) calc(var(--i) * 14.2857%) 0 / 800% 100% no-repeat; }\nhtml.nx-on .kl .pk-c.slot { background: rgba(0,0,0,.28); box-shadow: inset 0 0 0 1.5px rgba(255,214,150,.35); }\nhtml.nx-on .kl .fan { --fw: 18px; }\nhtml.nx-on .kl .fan s { aspect-ratio: 224 / 322; background: url(bar/img/card.webp?v=02b61e5f) 100% 0 / 800% 100% no-repeat; }\nhtml.nx-on .kl .fan s + s { margin-left: calc(var(--fw) * -.80); }\nhtml.nx-on .kl .fan.no em { position: static; color: #cbbb9c; background: rgba(0,0,0,.45); box-shadow: 0 0 0 1px #8a7350; }\nhtml.nx-on .cy { flex: none; display: inline-block; width: var(--cz, 30px); aspect-ratio: 1; background: url(bar/img/cyl.webp?v=02b61e5f) calc(var(--k) * 16.6667%) 0 / 700% 100% no-repeat; filter: drop-shadow(0 1px 2px rgba(0,0,0,.7)); }\nhtml.nx-on .gx { display: flex; align-items: center; gap: 5px; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .gx { gap: 2px; --cz: 25px; margin-right: 7px; }\nhtml.nx-on .g-poker .kl .fan em { bottom: -7px; }\nhtml.nx-on .cy.hot { border-radius: 50%; box-shadow: 0 0 0 2px #ff5a3c, 0 0 11px 3px rgba(255,70,40,.9); }\nhtml.nx-on .g-poker .kl .pt-who small { color: #ffdca6; text-shadow: 0 1px 2px rgba(0,0,0,.8); }\nhtml.nx-on .kl .pt-seat:is(.p-l, .p-r) { gap: 5px; }\nhtml.nx-on .lt { grid-template-columns: 1fr 1fr; align-items: end; gap: 11px 8px; --cw: min(calc(var(--W) * .345), calc(var(--H) * .27), 128px); }\nhtml.nx-on .lt > div { display: grid; justify-items: center; gap: 6px; }\nhtml.nx-on .g-poker .lt-p small { position: relative; z-index: 3; }\nhtml.nx-on .g-poker .lt small, html.nx-on .g-poker .rc > small { font-size: 14px; font-weight: 800; line-height: 1.3; color: #ffe3ad; text-shadow: 0 1px 3px rgba(0,0,0,.9); white-space: nowrap; }\nhtml.nx-on .lt-t .pk-c { box-shadow: 0 0 0 2px #ffca4d, 0 0 20px 4px rgba(255,186,50,.75); }\nhtml.nx-on .lt > p { grid-column: 1 / 3; justify-self: center; padding: 4px 15px; border-radius: 99px; background: rgba(20,8,2,.74); box-shadow: inset 0 0 0 1.5px rgba(255,207,110,.6); white-space: nowrap; }\nhtml.nx-on .pi { position: relative; width: var(--cw); height: calc(var(--cw) * 1.4375); }\nhtml.nx-on .pi .lc { position: absolute; left: 0; top: 0; transform: translate(calc(var(--x) * var(--cw) / 80), calc(var(--y) * var(--cw) / 80)) rotate(var(--o)); }\nhtml.nx-on .pi .old { filter: brightness(.6); }\nhtml.nx-on .pi .new { z-index: 2; box-shadow: 0 0 0 1.5px rgba(255,214,120,.9), 0 5px 11px rgba(0,0,0,.55); }\nhtml.nx-on .rc { gap: 10px; }\nhtml.nx-on .rcs { display: flex; justify-content: center; gap: 8px; --cw: min(calc((var(--W) - 34px) / max(2, var(--k))), calc(var(--H) * .40), 146px); }\nhtml.nx-on .rcs .ok { box-shadow: 0 0 0 3px #6be08d, 0 0 20px 4px rgba(80,220,130,.8); }\nhtml.nx-on .rcs .bad { box-shadow: 0 0 0 3px #ff5a3c, 0 0 20px 4px rgba(255,80,50,.85); }\nhtml.nx-on .sh { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px 14px; --cz: min(calc(var(--W) * .70), calc(var(--H) * .56), 260px); }\nhtml.nx-on .sh.k2, html.nx-on .sh.k3, html.nx-on .sh.k4 { --cz: min(calc(var(--W) * .40), calc(var(--H) * .27), 170px); }\nhtml.nx-on .sh:has(.sg:nth-child(5)) { --cz: min(calc(var(--W) * .28), calc(var(--H) * .145), 130px); gap: 5px 9px; }\nhtml.nx-on .sh:has(.sg:nth-child(5)) .sg { gap: 4px; }\nhtml.nx-on .sg { display: grid; justify-items: center; gap: 9px; }\nhtml.nx-on .wh { position: relative; display: block; line-height: 0; }\nhtml.nx-on .cy.big { transform: rotate(var(--t)); filter: drop-shadow(0 6px 9px rgba(0,0,0,.65)); }\nhtml.nx-on .wh u { position: absolute; left: 50%; top: calc(var(--cz) * -.075); width: calc(var(--cz) * .15); height: calc(var(--cz) * .15); transform: translateX(-50%); background: linear-gradient(180deg, #fff0b0, #e2951f); clip-path: polygon(0 0, 100% 0, 50% 100%); filter: drop-shadow(0 2px 2px rgba(0,0,0,.6)); }\nhtml.nx-on .sg.safe .cy { filter: drop-shadow(0 0 9px rgba(110,230,150,.95)); }\nhtml.nx-on .sg.bang .cy { filter: brightness(.62) drop-shadow(0 0 14px rgba(255,110,40,1)); }\nhtml.nx-on .g-poker .sg p { padding: 3px 13px; border-radius: 99px; background: rgba(20,8,2,.72); white-space: nowrap; }\nhtml.nx-on .g-poker .sg.bang p { background: #7c1408; }\nhtml.nx-on .g-poker .sh:not(.k1) .sg p { font-size: 14px; padding: 2px 9px; }\nhtml.nx-on .g-poker .sh:has(.sg:nth-child(5)) .sg p { font-size: 13px; padding: 1px 7px; }\nhtml.nx-on .kl ~ .pk-tray .pk-hand .pk-c.lit:not(.sel) { box-shadow: 0 0 0 2px #ffca4d, 0 2px 5px rgba(0,0,0,.45); }\nhtml.nx-on .g-poker .kl ~ .pk-tray .pk-hand { --cw: min(76px, calc((100vw - 58px) / 5 - 4px)); }\nhtml.nx-on .kl ~ .pk-tray .pk-hr .pk-c + .pk-c { margin-left: 5px; }\n@media (max-width: 559px) {\nhtml.nx-on :is(.n5, .n7) .pt-seat.p-t { gap: 5px; }\nhtml.nx-on .nx :is(.n5, .n7) .pt-seat.p-t .pt-who { gap: 6px; }\nhtml.nx-on .g-poker :is(.n5, .n7) .pt-seat.p-t .pt-who b { max-width: 52px; }\nhtml.nx-on .g-poker .kl:is(.n5, .n7) .pt-seat.p-t .pt-who small { display: none; }\nhtml.nx-on :is(.n5, .n7) .pt-seat.p-t .gx { --cz: 24px; gap: 3px; }\nhtml.nx-on :is(.n5, .n7) .pt-seat.p-t .fan { --fw: 15px; }\nhtml.nx-on :is(.n5, .n7) .pt-seat.p-t .ds { --ds: 15px; gap: 1px; }\nhtml.nx-on :is(.n5, .n7) .pt-seat.p-t .ct { position: absolute; z-index: 4; top: -5px; left: 26px; min-width: 26px; height: 21px; padding: 0 5px; font-size: 14px; }\n}\n@container (max-height: 430px) and (max-width: 560px) {\nhtml.nx-on .n7 .pt-seat:is(.p-l, .p-r), html.nx-on .n8 .pt-seat:is(.p-l, .p-r) { top: calc(var(--p) * .91%); gap: 0; line-height: 1.1; }\nhtml.nx-on .n7 .pt-seat:is(.p-l, .p-r) .pf, html.nx-on .n8 .pt-seat:is(.p-l, .p-r) .pf { --av: 34px; }\nhtml.nx-on .g-poker .n7 .pt-seat:is(.p-l, .p-r) .pt-who :is(b, small), html.nx-on .g-poker .n8 .pt-seat:is(.p-l, .p-r) .pt-who :is(b, small) { font-size: 13px; line-height: 1.2; }\nhtml.nx-on .g-poker .n7 .pt-seat:is(.p-l, .p-r) .pt-who small, html.nx-on .g-poker .n8 .pt-seat:is(.p-l, .p-r) .pt-who small { display: none; }\nhtml.nx-on :is(.n7, .n8) .pt-seat:is(.p-l, .p-r) .cu { height: 24px; }\nhtml.nx-on :is(.n7, .n8) .pt-seat:is(.p-l, .p-r) .cu em { height: 18px; min-width: 19px; font-size: 13px; bottom: -1px; }\nhtml.nx-on :is(.n7, .n8) .pt-seat:is(.p-l, .p-r) .ds { --ds: 14.5px; width: auto; flex-wrap: nowrap; gap: 1.5px; }\nhtml.nx-on :is(.n7, .n8) .pt-seat:is(.p-l, .p-r) .ds .dz.hit { border-radius: 4px; box-shadow: 0 0 0 1.5px #ffca4d; }\nhtml.nx-on :is(.n7, .n8) .pt-seat:is(.p-l, .p-r) .gx { --cz: 22px; }\nhtml.nx-on :is(.n7, .n8) .pt-seat:is(.p-l, .p-r) .fan { --fw: 14px; }\nhtml.nx-on :is(.n7, .n8) .ptb .pf > i.tg { bottom: -7px; }\nhtml.nx-on :is(.n6, .n7, .n8) .bc { bottom: 4px; height: 27px; padding: 0 8px; font-size: 13px; --ds: 16px; }\n}\n@media (max-height: 640px) and (max-width: 999px) {\nhtml.nx-on .fk { --ds: 30px; padding: 3px 0; }\nhtml.nx-on .g-poker .pk-tray.bt0 { padding: 16px 10px 10px; }\nhtml.nx-on .dm { --ds: min(52px, calc((100vw - 74px) / 5)); }\nhtml.nx-on .cu { height: 26px; }\nhtml.nx-on .bs { height: 48px; }\nhtml.nx-on .bs button { width: 40px; height: 40px; }\nhtml.nx-on .gx { --cz: 26px; }\n}\n@media (max-height: 540px) and (min-width: 560px) and (max-width: 999px) {\nhtml.nx-on .g-poker .stage:has(.kd) { grid-template-columns: auto auto minmax(0, 1fr); }\nhtml.nx-on .stage:has(.kd) > .ptb { grid-area: 1 / 1 / 2 / 4; }\nhtml.nx-on .stage:has(.kd) > .pk-tray { grid-area: 2 / 1; align-self: stretch; display: grid; align-content: center; }\nhtml.nx-on .stage:has(.kd) > .pk-tray:has(.pk-empty) { grid-column: 1 / 3; }\nhtml.nx-on .stage:has(.kd) > .bf { grid-area: 2 / 2; align-self: center; width: min(30vw, 280px); gap: 4px; }\nhtml.nx-on .g-poker .stage:has(.kd) > .pt-bar { grid-area: 2 / 3; place-self: center stretch; justify-content: flex-end; max-width: none; height: 54px; margin: 0; padding: 0 4px; gap: 6px; }\nhtml.nx-on .g-poker .pk-tray.bt0 { padding: 13px 13px 10px; }\nhtml.nx-on .dm { gap: 4px; --ds: min(40px, 4.2vw); }\nhtml.nx-on .fk { --ds: min(27px, 3.6vw); padding: 4px 0 3px; border-radius: 9px; }\nhtml.nx-on .bs { flex: 0 1 142px !important; height: 44px; min-width: 116px; padding: 0 4px; gap: 1px; }\nhtml.nx-on .bs button { width: 34px; height: 36px; font-size: 21px; }\nhtml.nx-on .g-poker .bs b { font-size: 20px; }\nhtml.nx-on .bs i { font-size: 13px; }\nhtml.nx-on .g-poker .stage:has(.kd) > .pt-bar .pt-go { min-width: 78px; }\nhtml.nx-on .stage:has(.kd) > .pt-bar .pt-say { flex: 1 1 0; background: none; }\nhtml.nx-on :is(.kd, .kl) .pt-in { --cl: 160px; --cr: 160px; --mx: 50%; }\nhtml.nx-on :is(.kd, .kl) .pt-seat.p-t { left: calc(var(--p) * 1%); transform: translateX(-50%); }\nhtml.nx-on :is(.kd, .kl) .pt-seat.me { left: calc(50% - 110px); transform: translateX(-50%); }\nhtml.nx-on :is(.kd, .kl) .pt-seat:is(.p-l, .p-r) { flex-direction: row; width: auto; gap: 8px; }\nhtml.nx-on :is(.kd, .kl) .pt-seat.p-r { flex-direction: row-reverse; top: calc(46px + (100cqh - 58px) * var(--p) / 100); transform: translateY(-50%); }\nhtml.nx-on :is(.kd, .kl) .pt-seat:is(.p-l, .p-r) .pt-who { flex-direction: row; gap: 8px; text-align: left; }\nhtml.nx-on :is(.kd, .kl) .pt-seat.p-r .pt-who { flex-direction: row-reverse; text-align: right; }\nhtml.nx-on :is(.kd, .kl) .pt-seat .pf { --av: 34px !important; }\nhtml.nx-on .pt-seat:is(.p-l, .p-r) .ct { position: static; }\nhtml.nx-on .ds, html.nx-on .p-t .ds { width: auto; flex-wrap: nowrap; --ds: 17px; }\nhtml.nx-on .kd.ptb .pt-in::before { width: min(300px, 96cqh); top: 50%; }\nhtml.nx-on .bq { top: 50%; gap: 2px; }\nhtml.nx-on .bn { --ds: min(70px, 30cqh); }\nhtml.nx-on .g-poker .bn b { font-size: min(74px, 34cqh); }\nhtml.nx-on .bq.rv .bn { --ds: min(56px, 26cqh); }\nhtml.nx-on .bq.free { grid-template-columns: auto auto; column-gap: 12px; text-align: left; }\nhtml.nx-on .bq.free img { width: min(58px, 25cqh); grid-row: 1 / 3; }\nhtml.nx-on .bc { height: 28px; font-size: 13px; }\nhtml.nx-on .bc.l { bottom: auto; top: 6px; }\nhtml.nx-on .bc.r { bottom: auto; top: 6px; right: auto; left: 104px; }\nhtml.nx-on :is(.kd, .kl) .pt-seat.p-l { left: 13px; }\nhtml.nx-on :is(.kd, .kl) .pt-seat.p-r { right: 13px; }\nhtml.nx-on .lt { top: 48%; grid-template-columns: auto auto auto; align-items: center; --cw: min(90px, 36cqh, 11cqw); gap: 0 min(60px, 6cqw); }\nhtml.nx-on .lt > p { display: none; }\nhtml.nx-on .rc { top: 50%; }\nhtml.nx-on .rc > small, html.nx-on .rc > p { display: none; }\nhtml.nx-on .rcs { --cw: min(96px, 42cqh, 10.5cqw); gap: 7px; }\nhtml.nx-on .sh { top: 48%; gap: 8px 14px; --cz: min(150px, 45cqh); }\nhtml.nx-on .sh.k2, html.nx-on .sh.k3, html.nx-on .sh.k4 { --cz: min(80px, 30cqh); flex-wrap: nowrap; }\nhtml.nx-on .sg { gap: 4px; }\nhtml.nx-on .sh:has(.sg:nth-child(5)) { --cz: min(54px, 20cqh); flex-wrap: wrap; gap: 4px 7px; }\nhtml.nx-on .sh:has(.sg:nth-child(5)) .sg { gap: 2px; }\nhtml.nx-on .sh:has(.sg:nth-child(5)) { width: min(340px, 46cqw); }\nhtml.nx-on .g-poker .stage:has(.kl) > .pt-bar { grid-area: 2 / 1; place-self: center end; max-width: 49%; margin: 0 14px 0 0; }\nhtml.nx-on .stage:has(.kl) > .pk-tray { padding-right: 49%; }\nhtml.nx-on .g-poker .kl ~ .pk-tray .pk-hand { --cw: min(52px, 14dvh, calc((50vw - 40px) / 5 - 4px)); }\n}\n@media (min-width: 1000px) and (min-height: 560px) {\nhtml.nx-on .g-poker .stage:has(.kd) { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: minmax(0, 1fr) auto auto; gap: 9px 14px; }\nhtml.nx-on .stage:has(.kd) > .ptb, html.nx-on .stage:has(.kd) > .pk-tray { grid-column: 1 / 3; }\nhtml.nx-on .stage:has(.kd) > .pt-bar { grid-area: 2 / 1; justify-content: flex-end; height: 84px; }\nhtml.nx-on .stage:has(.kd) > .pt-bar:not(:has(.pt-bt)) { justify-content: center; }\nhtml.nx-on .stage:has(.kd) > .pt-bar:only-child, html.nx-on .stage:has(.kd):not(:has(.bf)) > .pt-bar { grid-column: 1 / 3; }\nhtml.nx-on .bf { grid-area: 2 / 2; align-self: center; width: 100%; max-width: 560px; gap: 10px; }\nhtml.nx-on .fk { --ds: 46px; padding: 7px 0 5px; border-radius: 14px; }\nhtml.nx-on .g-poker .fk small { font-size: 16px; }\nhtml.nx-on button.fk:not(:disabled):hover { filter: brightness(1.12); }\nhtml.nx-on .bs { height: 66px; max-width: none; width: 236px; padding: 0 7px; }\nhtml.nx-on .bs button { width: 54px; height: 54px; font-size: 32px; }\nhtml.nx-on .g-poker .bs b { font-size: 38px; }\nhtml.nx-on .bs i { font-size: 20px; }\nhtml.nx-on .g-poker .stage:has(.kd) .pt-go { min-width: 140px; }\nhtml.nx-on .dm { gap: 18px; --ds: min(92px, 11dvh); }\nhtml.nx-on .g-poker .pk-tray.bt0 { padding: 24px 18px 17px; }\nhtml.nx-on .g-poker .kd .pt-mid p, html.nx-on .g-poker .kl .pt-mid p { font-size: 21px; }\nhtml.nx-on .bn { gap: 14px; --ds: min(150px, calc(var(--H) * .40)); }\nhtml.nx-on .g-poker .bn b { font-size: min(168px, calc(var(--H) * .44)); }\nhtml.nx-on .g-poker .bn span { font-size: 34px; }\nhtml.nx-on .bq.rv .bn { --ds: min(130px, calc(var(--H) * .36)); gap: 10px; }\nhtml.nx-on .g-poker .bq.rv .bn span { font-size: 34px; }\nhtml.nx-on .bq.free img { width: min(150px, calc(var(--H) * .42)); }\nhtml.nx-on .bc { height: 44px; padding: 0 17px; bottom: 17px; font-size: 19px; --ds: 28px; gap: 7px; }\nhtml.nx-on .g-poker .bc b { font-size: 23px; }\nhtml.nx-on .bc.l { left: 18px; }\nhtml.nx-on .bc.r { right: 18px; }\nhtml.nx-on .cu { height: 52px; }\nhtml.nx-on .cu em { min-width: 29px; height: 27px; font-size: 18px; right: -15px; }\nhtml.nx-on .ptb .pf > i.tg:has(.dz) { --ds: 21px; }\nhtml.nx-on .ds { --ds: 31px; width: 102px; gap: 4px; }\nhtml.nx-on .pt-seat.d-t .ds { width: auto; flex-wrap: nowrap; }\nhtml.nx-on .pt-seat:is(.d-l, .d-r) .ds { width: 102px; flex-wrap: wrap; }\nhtml.nx-on .g-poker .ct { min-width: 42px; height: 33px; font-size: 22px; }\nhtml.nx-on .pt-seat:is(.d-l, .d-r) .ct { position: absolute; top: -10px; right: 24px; left: auto; }\nhtml.nx-on .pt-seat.d-t .ct { position: static; }\nhtml.nx-on :is(.n7, .n8) .pt-seat:is(.d-l, .d-r) .pf { --av: clamp(44px, 13cqh, 80px); }\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat:is(.d-l, .d-r) { gap: 3px; }\nhtml.nx-on .kl .fan { --fw: 32px; }\nhtml.nx-on .gx, html.nx-on .pt-seat:is(.p-l, .p-r) .gx { gap: 7px; --cz: 46px; margin-right: 12px; }\nhtml.nx-on .lt { grid-template-columns: auto auto auto; align-items: center; --cw: min(158px, calc((var(--H) - 30px) / 1.46)); gap: 0 34px; }\nhtml.nx-on .lt > p { grid-area: 1 / 2; }\nhtml.nx-on .g-poker .lt small, html.nx-on .g-poker .rc > small { font-size: 19px; }\nhtml.nx-on .lt > p { padding: 7px 26px; }\nhtml.nx-on .rc > small, html.nx-on .rc > p { display: none; }\nhtml.nx-on .rcs { gap: 20px; --cw: min(180px, calc((var(--H) - 12px) / 1.44)); }\nhtml.nx-on .sh { --cz: min(300px, calc(var(--H) * .74)); gap: 14px 40px; }\nhtml.nx-on .sh.k2, html.nx-on .sh.k3, html.nx-on .sh.k4 { --cz: min(180px, calc(var(--H) * .5)); flex-wrap: nowrap; }\nhtml.nx-on .sh:has(.sg:nth-child(5)) { --cz: min(110px, calc(var(--W) * .12), calc(var(--H) * .55)); gap: 8px 9px; }\nhtml.nx-on .g-poker .sh:not(.k1) .sg p { font-size: 18px; }\nhtml.nx-on .g-poker .sh:has(.sg:nth-child(5)) .sg p { font-size: 15px; padding: 2px 7px; }\nhtml.nx-on .g-poker .kl ~ .pk-tray .pk-hand { --cw: min(110px, 14dvh); }\nhtml.nx-on .kl ~ .pk-tray .pk-hr .pk-c + .pk-c { margin-left: 16px; }\n}\n@media (min-width: 1000px) and (min-height: 560px) {\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat.d-t .ds { --ds: 23px; gap: 2px; }\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat.d-t .ct { position: absolute; top: -7px; left: 42px; right: auto; min-width: 34px; height: 27px; font-size: 18px; }\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat.d-t { gap: 10px; }\nhtml.nx-on .kl:is(.n6, .n7, .n8) .pt-seat.d-t .gx { --cz: 38px; gap: 4px; }\nhtml.nx-on .kl:is(.n6, .n7, .n8) .pt-seat.d-t .fan { --fw: 24px; }\n}\n@container (min-width: 700px) and (max-height: 430px) and (min-height: 300px) {\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat .pf { --av: 42px !important; }\nhtml.nx-on .g-poker :is(.n6, .n7, .n8) .pt-seat .pt-who b { font-size: 15px; }\nhtml.nx-on .g-poker :is(.n6, .n7, .n8) .pt-seat:is(.d-l, .d-r) .pt-who small { display: none; }\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat:is(.d-l, .d-r) { gap: 1px; line-height: 1.15; }\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat .cu { height: 30px; }\nhtml.nx-on :is(.n6, .n7, .n8) .cu em { min-width: 22px; height: 21px; font-size: 14px; right: -11px; }\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat:is(.d-l, .d-r) .ds { --ds: 20px; width: auto; flex-wrap: nowrap; gap: 2px; }\nhtml.nx-on :is(.n6, .n7, .n8) .pt-seat .gx { --cz: 30px !important; }\nhtml.nx-on :is(.n6, .n7, .n8) .fan { --fw: 20px !important; }\nhtml.nx-on :is(.n6, .n7, .n8) .fan em { min-width: 22px; height: 20px; font-size: 14px; }\nhtml.nx-on :is(.n6, .n7, .n8) .bc { height: 32px; padding: 0 12px; font-size: 15px; bottom: 10px; --ds: 20px; }\n}\n");
// 吹牛骰、騙子酒吧的畫面：和撲克牌同一張牌桌（零件在 src/pk/view.js 的 MK_PK.ui），加上自己的骰子、骰盅、彈巢和牌
// 開骰、翻牌、扣扳機都有時間軸：phase() 依照伺服器的計時算出現在演到第幾步，畫面只看第幾步決定要露出什麼，時間到了自己再畫一次。
// 動畫和音效在 fx.js，樣式在 bar.css，圖由 tools/bar_art.py 產生
(function () {
  "use strict";
  var V = window.MK_VIEWS, K = window.MK_PK, X = K.ui, IMG = "bar/img/", VER = "?v=02b61e5f", S = null, me = null;
  function U() { return window.MK_UI; }
  function set(P) { X.set(P); S = U().S(); me = S.me; return P; }
  function gone() { return Math.max(0, U().now() - (S.timerStartsAt || S.now || 0)); } // 這一步演了多久（毫秒）
  function snd(k) { if (K.snd) K.snd(k); }
  function N(id) { return K.N(id); }

  // 時間軸：到了 at 裡的第幾個時間點。時間到了要再畫一次，由 painted() 排定
  function step(at) { var t = gone(), k = 0; while (k < at.length && t >= at[k] - 12) k++; return k; }
  var tick = 0;
  function again(at) { clearTimeout(tick); if (!at) return; var t = gone(), nx = at.filter(function (x) { return x - 12 > t; })[0]; if (nx) tick = setTimeout(function () { U().render(); }, nx - t + 4); }

  // ═════════ 吹牛骰 ═════════
  var D = { key: null, qty: 0, face: 2 };
  // row 0～2 是立體的骰子（轉不同角度）、3 是正上方看的
  function die(v, row, cls, a) { var T = a ? "button" : "i"; return "<" + T + (a || "") + ' class="dz ' + (cls || "") + '" style="--v:' + (v - 1) + ";--r:" + row + '"' + (a ? "" : ' role="img"') + ' aria-label="' + v + ' 點"></' + T + ">"; }
  function mineOf(P, f) { return P.myDice.filter(function (v) { return v === f || (P.wild && f !== 1 && v === 1); }).length; }
  // 這個點數最少要喊幾個（比上一手大：數量一樣要點數更大，不然數量要多一個）
  function least(P, f) { return !P.bid ? P.minQty : f > P.bid.face ? P.bid.qty : P.bid.qty + 1; }
  function ready(P) {
    var key = P.round + "|" + P.history.length; if (D.key === key) return; D.key = key;
    if (!P.bid) { D.face = 2; D.qty = P.minQty; } else if (P.bid.face < 6) { D.face = P.bid.face + 1; D.qty = P.bid.qty; } else { D.face = 2; D.qty = Math.min(P.total, P.bid.qty + 1); }
  }
  function openers(P) { var L = P.order.filter(function (id) { return P.allDice[id]; }), i = L.indexOf(P.result.bid.by) + 1; return L.slice(i).concat(L.slice(0, i)); } // 從喊的人的下一位開始掀，喊的人最後
  V.dice = {
    times: function (P) { if (P.step !== "reveal" || !P.result) return null; var n = openers(P).length, L = [], i; for (i = 0; i < n; i++) L.push(950 + i * 500); L.push(950 + n * 500 + 250); return L; },
    phase: function (P) { S = U().S(); var t = this.times(P); return t ? step(t) : 0; },
    openers: openers,
    view: function (P) {
      set(P);
      var rv = P.step === "reveal" && P.result, ph = rv ? this.phase(P) : 0, ord = rv ? openers(P) : [], done = rv && ph > ord.length, mine = P.step === "bid" && P.turn === me, b = rv ? rv.bid : P.bid, last = {}, sum = 0;
      P.history.forEach(function (x) { last[x.by] = x; });
      var hit = function (v) { return v === b.face || (rv.wild && v === 1); };
      if (rv) ord.slice(0, ph).forEach(function (id) { sum += P.allDice[id].filter(hit).length; });
      var h = X.seats(P.order, function (id) {
        var n = P.counts[id], o = { turn: P.step === "bid" && P.turn === id, sub: "" }, w = last[id];
        if (rv) {
          var L = P.allDice[id]; if (!L) { o.cls = "dead"; o.tag = ["出局", "gr"]; return o; }
          var open = ord.indexOf(id) < ph, c = L.filter(hit).length;
          if (id === rv.opener && !open) o.tag = ["開", "pk"];
          if (open) o.x = (id === me ? "" : '<span class="ds">' + L.map(function (v) { return die(v, 3, hit(v) ? "hit" : "no"); }).join("") + "</span>") + '<em class="ct' + (c ? "" : " no") + '">' + (c ? "+" + c : "0") + "</em>";
          else o.x = id === me ? "" : cup(L.length);
          if (done && id === rv.loser) { o.cls = n ? "hurt" : "dead2"; o.tag = n ? ["少 1 顆", "pk"] : ["出局", "gr"]; }
          return o;
        }
        if (!n) { o.cls = "dead"; o.tag = ["出局", "gr"]; return o; }
        if (w) o.tag = [w.qty + " 個" + die(w.face, 3), w === P.history[P.history.length - 1] ? "go" : "gr"];
        o.x = id === me ? "" : cup(n);
        return o;
      });
      if (rv) h += '<div class="pt-mid bq rv"><div class="bn"><b>' + sum + "</b><span>／" + b.qty + " 個</span>" + die(b.face, 1, "xl") + "</div><p>" + (done ? "<b>" + N(rv.loser) + "</b> " + (P.counts[rv.loser] ? "失去 1 顆骰子" : "骰子用完，出局") : "<b>" + N(b.by) + "</b> 喊 " + b.qty + " 個，數數看") + "</p></div>";
      else if (b) h += '<div class="pt-mid bq"><div class="bn"><b>' + b.qty + "</b><span>個</span>" + die(b.face, 1, "xl") + "</div><p><b>" + N(b.by) + "</b> 喊的</p></div>";
      else h += '<div class="pt-mid bq free"><img src="' + IMG + "cup.webp" + VER + '" alt=""><b>' + (mine ? "你" : N(P.turn) + " ") + '先喊</b><span>最少喊 ' + P.minQty + " 個</span></div>";
      h += '<div class="bc l">場上 <b>' + (rv ? ord.reduce(function (t, id) { return t + P.allDice[id].length; }, 0) : P.total) + '</b> 顆</div><div class="bc r' + ((rv ? rv.wild : P.wild) ? " on" : "") + '">' + die(1, 3) + ((rv ? rv.wild : P.wild) ? "萬用" : "不萬用") + "</div>";
      h = X.table(h, "kd n" + P.order.length);
      var out = !P.myDice.length, L, R = "", fc = b ? b.face : 0;
      if (mine) {
        ready(P); fc = D.face; var top = b && b.qty >= P.total && b.face === 6, lo = least(P, D.face);
        L = top ? X.say("已經喊到最大", "只能開骰") : '<div class="bs"><button data-a="x.q" data-v="-1"' + (D.qty <= lo ? " disabled" : "") + ' aria-label="減少">−</button><b>' + D.qty + '<i>個</i></b><button data-a="x.q" data-v="1"' + (D.qty >= P.total ? " disabled" : "") + ' aria-label="增加">＋</button></div>';
        R = (b ? '<button class="mjb bt-open" data-a="x.open" aria-label="開" title="開"><span>開</span></button>' : "") + (top ? "" : X.go("x.bid", "喊", D.qty + " 個 " + D.face + " 點"));
      } else L = rv ? X.say(done ? (rv.count >= b.qty ? N(b.by) + " 沒有吹牛" : N(b.by) + " 吹牛被抓到") : N(rv.opener) + " 開骰", done ? "全場有 " + rv.count + " 個" + (rv.wild ? "（一點也算）" : "") : "一家一家掀開來數") : X.say("輪到 " + N(P.turn), b && !out ? "你手上有 " + mineOf(P, b.face) + " 個 " + b.face + " 點" : b ? N(b.by) + " 喊 " + b.qty + " 個 " + b.face + " 點" : "還沒有人喊");
      h += X.bar(L, R, "bdb");
      if (out) return h + X.tray('<div class="pk-empty">你的骰子用完了，看看誰能留到最後</div>', "bt0");
      h += '<div class="bf' + (mine ? " my" : "") + '" role="group" aria-label="點數">' + [1, 2, 3, 4, 5, 6].map(function (f) {
        var n = mineOf(P, f), bad = least(P, f) > P.total; return "<" + (mine ? 'button data-a="x.f" data-v="' + f + '"' + (bad ? " disabled" : "") + ' aria-label="' + f + " 點，你有 " + n + ' 個"' : "span") + ' class="fk' + (f === fc ? " on" : "") + '">' + die(f, 3) + "<small" + (n ? "" : ' class="no"') + ">有 " + n + "</small></" + (mine ? "button" : "span") + ">";
      }).join("") + "</div>";
      return h + X.tray('<div class="dm" style="--n:' + P.myDice.length + '">' + P.myDice.map(function (v, i) { return die(v, [0, 1, 2, 1, 0, 2][i], fc && (v === fc || ((rv ? rv.wild : P.wild) && fc !== 1 && v === 1)) ? "hit" : rv ? "no" : ""); }).join("") + "</div>", "bt0" + (mine ? " my" : ""));
    },
    click: function (a, v) {
      var P = U().S().party; if (P.step !== "bid" || P.turn !== U().S().me) return;
      ready(P);
      if (a === "q") { D.qty = Math.max(least(P, D.face), Math.min(P.total, D.qty + Number(v))); snd("pick"); return U().render(); }
      if (a === "f") { D.face = Number(v); D.qty = Math.max(least(P, D.face), D.qty); snd("pick"); return U().render(); }
      if (a === "bid") return U().send("bid", { qty: D.qty, face: D.face });
      if (a === "open") return U().send("open");
    },
    reset: function () { D.key = null; },
  };
  function cup(n) { return '<span class="cu' + (n === 1 ? " hot" : "") + '"><img src="' + IMG + "cup.webp" + VER + '" alt=""><em>' + n + "</em></span>"; }

  // ═════════ 騙子酒吧 ═════════
  var L = { sel: [], key: null }, CI = { K: 0, Q: 1, A: 2, J: 3 }, CN = { K: "K", Q: "Q", A: "A", J: "鬼牌" };
  function card(c, cls, o) {
    o = o || {}; var i = c === "back" ? 7 : CI[c.t] + (c.devil ? 4 : 0), T = o.a ? "button" : "span", lab = c === "back" ? "蓋著的牌" : c.devil ? "惡魔牌 " + c.t : CN[c.t];
    return "<" + T + ' class="pk-c lc ' + (cls || "") + '"' + (o.id ? ' data-c="' + o.id + '"' : "") + (o.a ? ' data-a="' + o.a + '" data-v="' + o.id + '" aria-label="' + lab + '"' : ' role="img" aria-label="' + lab + '"') + ' style="--i:' + i + (o.css ? ";" + o.css : "") + '"></' + T + ">";
  }
  function cyl(n, cls, css) { return '<i class="cy ' + (cls || "") + '" style="--k:' + Math.min(6, n) + (css ? ";" + css : "") + '" role="img" aria-label="彈巢，扣過 ' + n + ' 次"></i>'; }
  function fan(n) { var h = "", i; for (i = 0; i < n; i++) h += "<s></s>"; return '<span class="fan' + (n ? "" : " no") + '" style="--n:' + Math.max(1, n) + '">' + h + "<em>" + (n || "出完") + "</em></span>"; }
  function honest(P, c) { return !c.devil && (c.t === P.table || c.t === "J"); }
  function claim(P, b) { return (b ? "<b>" + N(P.last.by) + "</b>" : N(P.last.by)) + " 說 " + P.last.n + " 張" + (P.last.n > 1 ? "都" : "") + "是 " + CN[P.table]; }
  function pileCss(i) { return "--x:" + [0, -9, 8, -4, 10, -11, 5][i % 7] + ";--y:" + [0, 6, 2, -3, 7, 1, 9][i % 7] + ";--o:" + [-7, 12, -17, 24, 7, -24, 16][i % 7] + "deg"; }
  V.liarbar = {
    multi: true,
    times: function (P) {
      var i, T = [];
      if (P.step === "reveal" && P.rev) { for (i = 0; i < P.rev.cards.length; i++) T.push(1100 + i * 550); T.push(1100 + i * 550 + 250); return T; }
      if (P.step === "shot" && P.shots) { T.push(1000); for (i = 0; i < P.shots.length; i++) T.push(2000 + i * 600); return T; }
      return null;
    },
    phase: function (P) { S = U().S(); var t = this.times(P); return t ? step(t) : 0; },
    view: function (P) {
      set(P);
      var play = P.step === "play", R = !play && P.rev, shot = P.step === "shot" && P.shots, ph = this.phase(P), mine = play && P.turn === me, key = P.round + "|" + P.turn + "|" + P.pileCount, nC = R ? R.cards.length : 0, told = R && (shot || ph > nC);
      if (key !== L.key) { L.key = key; L.sel = []; }
      L.sel = L.sel.filter(function (id) { return P.hand.some(function (c) { return c.id === id; }); });
      var shots = {}, dead = {}; if (shot) P.shots.forEach(function (s, i) { shots[s.pid] = { s: s, fired: ph >= i + 2 }; });
      P.order.forEach(function (id) { dead[id] = P.alive.indexOf(id) < 0 && !(shots[id] && !shots[id].fired); });
      var h = X.seats(P.order, function (id) {
        var z = shots[id], n = P.pulls[id] - (z && !z.fired ? 1 : 0), o = { turn: play && P.turn === id, sub: n ? "扣過 " + n + " 次" : "還沒扣過" };
        if (dead[id]) { o.cls = z ? "dead2" : "dead"; o.tag = ["出局", "gr"]; o.sub = ""; return o; }
        o.x = '<span class="gx">' + cyl(n, n >= 4 ? "hot" : "") + (id === me ? "" : fan(P.counts[id])) + "</span>";
        if (R) { if (R.by === id && !shot) o.tag = ["喊騙子", "pk"]; if (told && !shot && R.shooters.indexOf(id) >= 0) { o.cls = "hurt"; o.tag = ["要扣扳機", "pk"]; } if (z && z.fired) o.tag = ["沒事", "go"]; }
        else if (P.last && P.last.by === id) o.tag = [P.last.n + " 張", "go"];
        return o;
      });
      if (shot) {
        h += '<div class="pt-mid sh k' + Math.min(4, P.shots.length) + '">' + P.shots.map(function (s, i) {
          var f = ph >= i + 2, n = s.n - (f && !s.dead ? 0 : 1), turn = -(s.n - 1) * 60;
          return '<div class="sg' + (f ? (s.dead ? " bang" : " safe") : "") + '" data-id="' + U().esc(s.pid) + '"><span class="wh">' + cyl(f ? s.n : n, "big", "--t:" + turn + "deg") + "<u></u></span><p>" + (f ? (s.dead ? "<b>" + N(s.pid) + "</b> 出局" : "<b>" + N(s.pid) + "</b> 空包彈") : "<b>" + N(s.pid) + "</b> " + (s.n === 6 ? "這格必中" : (P.shots.length > 1 ? "" : "中彈機率 ") + "1／" + (7 - s.n))) + "</p></div>";
        }).join("") + "</div>";
      } else if (R) {
        h += '<div class="pt-mid rc"><small>' + N(R.acc) + " 說都是 " + CN[P.table] + '</small><div class="rcs" style="--k:' + nC + '">' + R.cards.map(function (c, i) { return ph > i ? card(c, c.truth ? "ok" : "bad") : card("back"); }).join("") + "</div><p>" + (told ? (R.devil ? "<b>惡魔牌！</b>其他玩家都要扣扳機" : R.lie ? "<b>" + N(R.acc) + "</b> 說謊，要扣扳機" : "都是真話，<b>" + N(R.by) + "</b> 要扣扳機") : "翻開來看…") + "</p></div>";
      } else {
        var last = P.last ? P.last.n : 0, old = Math.min(6, P.pileCount - last), i, pl = "";
        for (i = 0; i < old; i++) pl += card("back", "old", { css: pileCss(i + 1) });
        for (i = 0; i < last; i++) pl += card("back", "new", { css: "--x:" + (i - (last - 1) / 2) * 19 + ";--y:0;--o:" + (i - (last - 1) / 2) * 13 + "deg" });
        h += '<div class="pt-mid lt"><div class="lt-t"><small>這輪要出</small>' + card({ t: P.table }) + '</div><div class="lt-p"><small>' + (P.pileCount ? "桌上 " + P.pileCount + " 張" : "還沒出牌") + '</small><div class="pi">' + (pl || '<span class="pk-c slot"></span>') + "</div></div><p>" + (P.last ? claim(P, true) : "<b>" + (mine ? "你" : N(P.turn) + " ") + "</b>先出牌") + "</p></div>";
      }
      h = X.table(h, "kl n" + P.order.length);
      var A, B = "", s = L.sel.length, cs = P.hand.filter(function (c) { return L.sel.indexOf(c.id) >= 0; }), ok = cs.every(function (c) { return honest(P, c); }), dv = s > 1 && cs.some(function (c) { return c.devil; });
      if (mine) {
        A = P.mustCall ? X.say("只能喊騙子", "別人都沒有牌了") : X.say(P.canCall ? "相信嗎？" : "輪到你先出", P.canCall ? claim(P) : "蓋 1～3 張牌");
        B = (P.canCall ? '<button class="mjb bt-liar' + (P.mustCall ? " hot" : "") + '" data-a="x.call" aria-label="喊騙子" title="喊騙子"><span>騙子</span></button>' : "") + (P.mustCall ? "" : X.go("x.play", s ? "蓋 " + s + " 張" : "蓋牌", dv ? "惡魔牌要單獨出" : s ? (ok ? "是真話" : "在說謊") : "先選牌", !s || dv));
      } else A = shot ? X.say(ph >= P.shots.length + 1 ? "準備下一輪" : "轉動彈巢…", ph >= P.shots.length + 1 ? '<span data-left="' + S.timerEndsAt + '"></span> 秒後繼續' : "六格裡只有一發") : R ? (told ? X.say(R.devil ? "是惡魔牌！" : N(R.acc) + (R.lie ? " 說謊" : " 說的是真話"), (R.devil ? "其他玩家都" : N(R.lie ? R.acc : R.by) + " ") + "要扣扳機") : X.say(N(R.by) + " 喊騙子", "翻開 " + N(R.acc) + " 蓋的牌")) : X.say("輪到 " + N(P.turn), P.last ? claim(P) : "第一手不能喊騙子");
      h += X.bar(A, B);
      if (dead[me]) return h + X.tray('<div class="pk-empty">你已經出局，看看誰能留到最後</div>');
      if (!P.hand.length) return h + X.tray('<div class="pk-empty">' + (play ? "你的牌都出完了，等下一輪" : "這一輪結束") + "</div>");
      return h + X.tray('<div class="pk-hand' + (mine ? " my" : "") + '" style="--k:5;--n:5"><div class="pk-hr">' + P.hand.map(function (c) { var t = honest(P, c); return card(c, (L.sel.indexOf(c.id) >= 0 ? "sel" : "") + (t && play ? " lit" : ""), { id: c.id, a: mine && !P.mustCall ? "x.card" : "" }); }).join("") + "</div></div>");
    },
    sel: function () { return L.sel; },
    click: function (a, v) {
      var P = U().S().party; if (P.step !== "play" || P.turn !== U().S().me) return;
      if (a === "card") { var i = L.sel.indexOf(v); if (i >= 0) L.sel.splice(i, 1); else if (L.sel.length >= 3) return U().toast("一次最多蓋 3 張"); else L.sel.push(v); snd("pick"); return U().render(); }
      if (a === "play") {
        if (!L.sel.length || P.mustCall) return; if (L.sel.length > 1 && P.hand.some(function (c) { return c.devil && L.sel.indexOf(c.id) >= 0; })) return U().toast("惡魔牌只能單獨蓋");
        K.hold(L.sel); return U().send("play", { cards: L.sel.join(",") });
      }
      if (a === "call") return U().send("call");
    },
    reset: function () { L.key = null; L.sel = []; },
  };

  var PICS = { dice: ["dice", "cup", "bt", "w-open", "w-bluff", "w-real", "w-out"], liarbar: ["card", "cyl", "wood", "bt", "w-liar", "w-lie", "w-true", "w-devil", "w-bang", "w-blank"] };
  Object.keys(PICS).forEach(function (m) {
    V[m].assets = function () { return PICS[m].map(function (f) { return IMG + f + ".webp" + VER; }).concat(["neon/img/b-rect.webp?v=8219d5a8", K.IMG + "pw-win.webp" + K.VER]); };
    V[m].painted = function (st) { if (K.painted) K.painted(st); var P = st && st.party; S = st; again(st && st.status === "playing" && P && P.kind === m ? V[m].times(P) : null); };
  });
  K.bar = { IMG: IMG, VER: VER, card: card, die: die };
})();

;
// 吹牛骰、騙子酒吧的動畫和音效：接在撲克牌的 K.painted() 後面，和上一次的牌局比較。ph 是時間軸演到第幾步（view.js 的 phase）
(function () {
  "use strict";
  var K = window.MK_PK, F = K.fx, X = window.MK_FX, V = window.MK_VIEWS, B = K.bar, SND = K.SND, snd = K.snd, R = Math.random, anim = X.anim, mid = X.mid, calm = X.calm;
  var CN = ["零", "一", "兩", "三", "四", "五", "六", "七", "八", "九", "十"], DN = ["", "一", "二", "三", "四", "五", "六"];
  function num(n) { return n <= 10 ? CN[n] : n < 20 ? "十" + DN2(n - 10) : (n < 30 ? "二" : n < 40 ? "三" : "四") + "十" + (n % 10 ? DN2(n % 10) : ""); }
  function DN2(n) { return n === 2 ? "二" : CN[n]; }
  function $(q) { return document.querySelector(q); }
  function $$(q) { return [].slice.call(document.querySelectorAll(q)); }
  function me() { return window.MK_UI.S().me; }
  function word(k, at, size, ms, len) { F.word("b-" + k, at, size, ms, B.IMG + "w-" + k + ".webp" + B.VER, len); }
  function center(k) { var c = F.tableMid(); return { x: c.x, y: c.y - c.h * (k || 0) }; }
  function inSeat(id, q) { var e = F.seatEl(id); return e && e.querySelector(q); }

  // ═════════ 音效 ═════════
  var noise = X.noise, ping = X.ping;
  function knock(A, at, g) { var k = 0.9 + R() * 0.25; noise(A, at, 0.03, 2400 * k, 1.4, 0.5 * g); ping(A, at, 0.045, 820 * k, 0.16 * g, "triangle"); }
  SND.rattle = function (A) { for (var i = 0; i < 26; i++) knock(A, i * 0.036 + R() * 0.02, 0.35 + R() * 0.5); noise(A, 0.98, 0.09, 380, 0.7, 0.9); ping(A, 0.98, 0.12, 140, 0.5, "sine", 70); };
  SND.lift = function (A) { noise(A, 0, 0.12, 900, 0.7, 0.3); knock(A, 0.05, 0.6); };
  SND.bid = function (A) { noise(A, 0, 0.05, 420, 0.8, 0.7); ping(A, 0, 0.09, 180, 0.42, "sine", 95); ping(A, 0.03, 0.22, 784, 0.12, "triangle"); };
  SND.slam = function (A) { noise(A, 0, 0.5, 130, 0.6, 1.4); ping(A, 0, 0.45, 100, 0.9, "sine", 36); noise(A, 0, 0.09, 1900, 0.6, 0.8); };
  SND.ratchet = function (A) { noise(A, 0, 0.022, 4300, 2, 0.6); ping(A, 0, 0.03, 2300, 0.12); noise(A, 0.035, 0.016, 2700, 2, 0.35); };
  SND.heart = function (A) { ping(A, 0, 0.16, 62, 0.95, "sine", 40); ping(A, 0.17, 0.14, 54, 0.7, "sine", 36); };
  SND.hammer = function (A) { noise(A, 0, 0.03, 3000, 1.4, 1); ping(A, 0, 0.05, 1500, 0.25); ping(A, 0.012, 0.12, 420, 0.18, "triangle", 260); };
  SND.bang = function (A) { noise(A, 0, 0.22, 1300, 0.35, 1.7); ping(A, 0, 0.16, 170, 0.75, "square", 42); noise(A, 0.02, 0.8, 300, 0.4, 0.8); ping(A, 0, 0.7, 70, 0.8, "sine", 28); };
  [1, 2, 3, 4, 5, 6].forEach(function (n) { SND["hit" + n] = function (A) { for (var i = 0; i < n; i++) ping(A, i * 0.05, 0.24, 523 * Math.pow(2, (base + i) / 12 * 2), 0.17, "triangle"); }; });
  var base = 0; // 數到越多，音越高

  // ═════════ 吹牛骰 ═════════
  function cupAt(p, w, ms) { var e = X.add("bx-cup", '<img src="' + B.IMG + "cup.webp" + B.VER + '" alt="">', ms); e.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;--w:" + w + "px"; return e; }
  function shakeCup(P) { // 新的一輪：骰盅搖一搖再掀開
    if (P.step !== "bid") return;
    snd("rattle");
    $$(".kd .cu img").forEach(function (e, i) { anim(e, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (k) { return { transform: "translate(" + (k % 9 ? (k % 2 ? 4 : -4) : 0) + "px," + (k % 9 ? -(k % 3) * 2 : 0) + "px) rotate(" + (k % 9 ? (k % 2 ? 11 : -11) : 0) + "deg)" }; }), { duration: 900, delay: i * 30 }); });
    var dm = $(".dm"); if (!dm || calm) return;
    var p = mid(dm), L = $$(".dm .dz"), w = Math.min(170, Math.max(120, p.h * 2.1)), c = cupAt({ x: p.x, y: p.y - w * 0.16 }, w, 1700), kf = [{ transform: "translate(-50%,-50%) translateY(-60px)", opacity: 0 }, { offset: 0.08, transform: "translate(-50%,-50%)", opacity: 1 }], i;
    for (i = 0; i < 11; i++) kf.push({ offset: 0.1 + i * 0.05, transform: "translate(-50%,-50%) translate(" + (i % 2 ? 1 : -1) * (14 + R() * 12) + "px," + -R() * 13 + "px) rotate(" + (i % 2 ? 1 : -1) * (6 + R() * 7) + "deg)" });
    kf.push({ offset: 0.67, transform: "translate(-50%,-50%)", opacity: 1 }, { offset: 0.76, transform: "translate(-50%,-50%)", opacity: 1, easing: "cubic-bezier(.5,0,.8,.5)" }, { transform: "translate(-50%,-50%) translateY(-" + w * 1.1 + "px) rotate(-16deg)", opacity: 0 });
    anim(c.firstChild, kf, { duration: 1500, fill: "both" });
    L.forEach(function (e, k) { anim(e, [{ opacity: 0, scale: ".7", rotate: (k - 2) * 24 + "deg" }, { offset: 0.8, opacity: 0, scale: ".7", rotate: (k - 2) * 24 + "deg" }, { offset: 0.93, opacity: 1, scale: "1.1", rotate: "0deg" }, { opacity: 1, scale: "1", rotate: "0deg" }], { duration: 1440, fill: "backwards" }); });
    F.later(1120, function () { snd("lift"); });
  }
  K.G.dice = {
    snap: function (P) { return { ph: V.dice.phase(P), hist: P.history.length }; },
    deal: shakeCup,
    fx: function (a, b, P) {
      if (b.hist > a.hist && b.step === "bid") {
        var h = P.history[b.hist - 1], s = F.seatAt(h.by), bn = $(".kd .bn"), who = P.order.indexOf(h.by);
        if (bn) F.fly(bn, { x: s.x, y: s.y, w: 40 }, 340, 0, { fade: true }); F.later(calm ? 0 : 230, function () { snd("bid"); if (bn) { X.ring(mid(bn), 190, "#ffe9b0"); X.spark(mid(bn), 7, 90); } F.shake(1.4); });
        F.pop(inSeat(h.by, ".tg"), 60); X.say(num(h.qty) + "個" + DN[h.face], who);
      }
      if (b.step !== "reveal" || !P.result) return;
      var rv = P.result, L = V.dice.openers(P);
      if (a.step !== "reveal") { var o = F.seatAt(rv.opener), c = F.tableMid(); base = 0; snd("slam"); word("open", rv.opener === me() ? center(0.06) : F.toward(o, 0.45), F.size(0.52), 1150, 1); X.say("開", P.order.indexOf(rv.opener), true); F.later(150, function () { F.shake(6); X.ring(c, c.w * 0.9, "#ff9a5c"); }); }
      for (var k = Math.max(a.step === "reveal" ? a.ph : 0, b.ph - 2) + 1; k <= b.ph; k++) {
        if (k <= L.length) this.open(P, rv, L[k - 1]); else this.verdict(P, rv);
      }
    },
    open: function (P, rv, id) {
      var D = P.allDice[id], n = D.filter(function (v) { return v === rv.bid.face || (rv.wild && v === 1); }).length, own = id === me(), L = own ? $$(".dm .dz") : [].slice.call((F.seatEl(id) || document).querySelectorAll(".ds .dz")), box = own ? $(".dm") : inSeat(id, ".ds");
      snd("lift"); if (box && !own && !calm) { var p = mid(box), w = Math.max(44, p.w * 0.8), c = cupAt({ x: p.x, y: p.y - 6 }, w, 420); anim(c.firstChild, [{ transform: "translate(-50%,-50%)", opacity: 1 }, { transform: "translate(-50%,-50%) translateY(-" + w * 1.1 + "px) rotate(18deg)", opacity: 0 }], { duration: 330, fill: "both", easing: "cubic-bezier(.4,0,.8,.6)" }); }
      L.forEach(function (e, i) { if (e.classList.contains("hit")) anim(e, [{ scale: "1" }, { scale: "1" }, { scale: "1.35" }, { scale: "1" }], { duration: 420, delay: i * 40 }); });
      F.pop(inSeat(id, ".ct"), 120); if (n) F.later(130, function () { snd("hit" + Math.min(6, n)); base += n; var bn = $(".kd .bn b"); F.pulse(bn, 1.3); if (bn && box) for (var i = 0; i < Math.min(5, n); i++) X.spark(mid(bn), 3, 46); });
    },
    verdict: function (P, rv) {
      var ok = rv.count >= rv.bid.qty, c = center(0.2), id = rv.loser, out = !P.counts[id], who = P.order.indexOf(id);
      word(ok ? "real" : "bluff", c, F.size(0.34), 1500, 2); snd(ok ? "full" : "bust"); X.say(ok ? "真的有" : "吹牛", P.order.indexOf(rv.bid.by), true); F.shake(4);
      F.later(1080, function () { var s = F.seatAt(id); F.float("−1 顆", { x: Math.max(62, Math.min(innerWidth - 62, s.x)), y: Math.max(34, s.y - 26) }, "big"); F.pop(inSeat(id, ".tg")); if (id === me()) { snd("lose"); var L = $$(".dm .dz"); anim(L[L.length - 1], [{ translate: "0 0" }, { translate: "0 -8px" }, { translate: "0 0" }], 300); } else if (rv.opener === me() || rv.bid.by === me()) snd("up"); });
      if (out) F.later(1500, function () { word("out", F.toward(F.seatAt(id), 0.6), F.size(0.24), 1200, 2); snd("cover"); X.say("出局", who); });
      var left = P.order.filter(function (x) { return P.counts[x] > 0; }); if (left.length === 1) F.later(2300, function () { F.celebrate("win", left[0], "骰子留到最後"); });
    },
  };

  // ═════════ 騙子酒吧 ═════════
  var TN = { K: "K", Q: "Q", A: "A" };
  K.G.liarbar = {
    snap: function (P) { return { ph: V.liarbar.phase(P), pile: P.pileCount }; },
    deal: function (P) {
      F.deal(); var t = $(".lt-t .pk-c"); if (t) { anim(t, [{ scale: ".05 1", opacity: 0 }, { offset: 0.5, scale: ".05 1.08", opacity: 1 }, { offset: 0.8, scale: "1.12 1.08" }, { scale: "1 1", opacity: 1 }], { duration: 620, delay: 420, fill: "backwards" }); F.later(760, function () { snd("flip"); X.ring(mid(t), mid(t).w * 2); X.say("這輪出 " + TN[P.table], 0); }); }
    },
    fx: function (a, b, P) {
      if (b.step === "play" && b.pile > a.pile && P.last) {
        var id = P.last.by, own = id === me(), s = F.seatAt(id), h = K.tapped, src = own ? Object.keys(h).filter(function (k) { return h[k] && h[k].x; }).map(function (k) { return h[k]; }) : [];
        $$(".lt-p .new").forEach(function (e, i) { F.fly(e, src[i] || { x: s.x, y: s.y, w: 28 }, 300, i * 45, { r: src[i] ? 0 : (i - 1) * 14 }); });
        F.later(calm ? 0 : 270, function () { snd("slap"); F.shake(2); var p = $(".lt-p .pi"); if (p) X.ring(mid(p), 150); }); F.pop(inSeat(id, ".tg"), 60); X.say(num(P.last.n) + "張 " + TN[P.table], P.order.indexOf(id));
      }
      var rv = P.rev, k; if (!rv) return;
      if (b.step === "reveal") {
        if (a.step !== "reveal") { snd("slam"); word("liar", rv.by === me() ? center(0.05) : F.toward(F.seatAt(rv.by), 0.5), F.size(0.37), 1250, 2); X.say("騙子", P.order.indexOf(rv.by), true); F.later(140, function () { F.shake(7); }); }
        for (k = (a.step === "reveal" ? a.ph : 0) + 1; k <= b.ph; k++) { if (k <= rv.cards.length) this.flip(rv, k - 1); else this.told(P, rv); }
      }
      if (b.step === "shot" && P.shots) {
        if (a.step !== "shot") {
          $$(".sg .cy").forEach(function (e) { anim(e, [{ rotate: "60deg" }, { offset: 0.3, rotate: "42deg", easing: "steps(1)" }, { offset: 0.34, rotate: "40deg" }, { offset: 0.62, rotate: "20deg", easing: "steps(1)" }, { offset: 0.66, rotate: "18deg" }, { rotate: "0deg" }], { duration: 700, fill: "backwards" }); });
          [60, 270, 480, 700].forEach(function (t) { F.later(t, function () { snd("ratchet"); }); }); [980, 1520].forEach(function (t) { F.later(t, function () { snd("heart"); $$(".sg .wh").forEach(function (e) { F.pulse(e, 1.06); }); }); });
        }
        for (k = Math.max(a.step === "shot" ? a.ph : 0, b.ph - 3) + 1; k <= b.ph; k++) if (k >= 2) this.fire(P, P.shots[k - 2], k - 2);
      }
    },
    flip: function (rv, i) {
      var e = $$(".rcs .pk-c")[i], c = rv.cards[i]; if (!e) return; anim(e, [{ scale: ".06 1.05" }, { offset: 0.6, scale: "1.12 1.05" }, { scale: "1 1" }], 300); snd("flip"); F.later(140, function () { snd(c.truth ? "up" : "down"); X.ring(mid(e), mid(e).w * 2, c.truth ? "#9df0b4" : "#ff7a5e"); });
    },
    told: function (P, rv) {
      var k = rv.devil ? "devil" : rv.lie ? "lie" : "true"; word(k, center(0.2), F.size(0.34), 1350, 2); snd(rv.devil ? "bomb" : rv.lie ? "bust" : "full"); X.say(rv.devil ? "惡魔牌" : rv.lie ? "說謊" : "是真的", P.order.indexOf(rv.acc), true); F.shake(rv.devil ? 7 : 3);
      rv.shooters.forEach(function (id) { F.pop(inSeat(id, ".tg"), 260); });
    },
    fire: function (P, s, i) {
      var g = $$(".sg")[i], w = g && g.querySelector(".wh"), p = w ? mid(w) : F.tableMid(), many = P.shots.length > 1, who = P.order.indexOf(s.pid);
      if (s.dead) {
        snd("bang"); var f = X.add("pkx-flash", "", 700); anim(f, [{ opacity: 0 }, { offset: 0.08, opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "both" }); F.shake(11); X.spark(p, 46, Math.max(150, p.w)); X.ring(p, p.w * 2.4, "#ffb25c");
        word("bang", { x: p.x, y: p.y }, many ? F.size(0.3) : F.size(0.6), 1500, 1); X.say("砰", who, true); anim(w, [{ translate: "0 0" }, { translate: "0 -16px" }, { translate: "0 0" }], 420); F.later(500, function () { F.pop(inSeat(s.pid, ".tg")); if (s.pid === me()) snd("lose"); });
      } else {
        snd("hammer"); anim(w, [{ translate: "0 0" }, { translate: "0 3px" }, { translate: "0 0" }], 160); word("blank", { x: p.x, y: p.y }, many ? F.size(0.17) : F.size(0.3), 1150, 2); X.say("空包彈", who); F.later(220, function () { if (s.pid === me()) snd("up"); F.pop(inSeat(s.pid, ".tg")); });
      }
      if (i === P.shots.length - 1 && P.alive.length === 1) F.later(1500, function () { F.celebrate("win", P.alive[0], "活到最後"); });
    },
  };
})();

