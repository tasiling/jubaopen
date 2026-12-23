// 娛樂聚寶盆：遊戲畫面（build.py 打包，原始碼在 src/）
MK_CSS("abraca","\n  /* ═════════ 出包魔法師：陽光下的魔法學校（立體剪紙）═════════\n     所有樣式都掛在 html.wz-on 底下，只有這款遊戲的畫面打開時才有作用，離開就恢復遊戲廳原本的樣子。 */\n  @font-face { font-family: \"WZ Title\"; src: url(\"abraca/fonts/title.woff2?v=01a7873b\") format(\"woff2\"); font-weight: 900; font-display: swap; }\n  @font-face { font-family: \"WZ Num\"; src: url(\"abraca/fonts/num.woff2?v=01a7873b\") format(\"woff2\"); font-weight: 900; font-display: swap; }\n  .wz-on {\n    --paper-bg: #FAF5EB; --paper-surface: #FFFDF6; --paper-shadow: #D9CBB5; --paper-divider: #C8BDAA;\n    --ink-primary: #103D3D; --ink-secondary: #425953; --teal-primary: #155D59; --teal-active: #D2EAE3;\n    --turn-highlight: #FFD66B; --success: #287A50; --danger: #BD3825; --heart: #E94D32; --disabled: #A49D90;\n    --spell-1: #D6482F; --spell-2: #79528F; --spell-3: #EB8EAB; --spell-4: #98643C; --spell-5: #376BC0; --spell-6: #65BBD9; --spell-7: #EF751E; --spell-8: #339B56; --stone-back: #20494D;\n    --grain: url(\"abraca/img/paper-texture.webp?v=01a7873b\");\n    --lift: 0 2px 0 rgba(106,77,42,.16), 0 3px 5px rgba(77,54,30,.10);\n    --cut: drop-shadow(0 1px 0 rgba(90,62,30,.28)) drop-shadow(0 2px 2px rgba(77,54,30,.22));\n    --ui: \"Noto Sans TC\", \"PingFang TC\", \"Microsoft JhengHei\", -apple-system, sans-serif; --tt: \"WZ Title\", \"Noto Sans TC\", \"PingFang TC\", \"Microsoft JhengHei\", sans-serif; --nm: \"WZ Num\", Georgia, serif;\n    --vh: var(--wz-vh, 100vh); --mine: rgba(237,179,68,.24); --star: polygon(50% 0, 64.7% 29.8%, 97.6% 34.5%, 73.8% 57.7%, 79.4% 90.5%, 50% 75%, 20.6% 90.5%, 26.2% 57.7%, 2.4% 34.5%, 35.3% 29.8%);\n  }\n  @supports (height: 100dvh) { .wz-on { --vh: 100dvh; } }\n  html.wz-on, .wz-on body { background: var(--paper-bg); color: var(--ink-primary); font-family: var(--ui); }\n  .wz-on body { min-height: 0; line-height: 1.5; background: var(--grain) 0 0 / 220px, var(--paper-bg); padding-top: 0; }\n  .wz-on body::before { display: none; }\n  .wz-on #app { max-width: none; padding: 0; }\n  .wz-on #app button { touch-action: manipulation; -webkit-appearance: none; appearance: none; font-family: inherit; }\n  .wz-on #app button:focus-visible { outline: 3px solid #E8871E; outline-offset: 2px; }\n  .wz-on button:disabled { cursor: default; }\n\n  /* ── 版面：一頁剛好放完，螢幕高的時候把空間分給間距 ── */\n  .wz { --g: clamp(0px, calc((var(--vh) - 664px) / 22), 9px); --n: 4; --rmin: 46px; --row: clamp(50px, calc((var(--vh) - 450px - 6 * var(--g)) / 4), 78px); --av: min(18.6vw, calc(var(--row) * 1.3)); --st: clamp(28px, 8.4vw, 34px); --pad: 8px;\n    display: flex; flex-direction: column; justify-content: space-between; gap: calc(2px + var(--g)); width: 100%; height: calc(var(--vh) - env(safe-area-inset-bottom)); color: var(--ink-primary); font-variant-numeric: tabular-nums; }\n  .wz.n2 { --n: 2; } .wz.n3 { --n: 3; } .wz.n2, .wz.n3 { --row: clamp(52px, calc((var(--vh) - 448px - 6 * var(--g)) / 3), 78px); }\n  .wz.n5 { --n: 5; --rmin: 43px; --row: clamp(44px, calc((var(--vh) - 450px - 6 * var(--g)) / 5), 74px); }\n  .wz > * { flex: none; width: 100%; max-width: 620px; margin: 0 auto; }\n  .wz h1, .wz h2, .wz-ov h2, .wz-ov h3, .wz-end h2 { margin: 0; font-family: var(--tt); font-weight: 900; line-height: 1.2; letter-spacing: 0; color: var(--ink-primary); }\n\n  /* 遊戲廳共用列：同樣的標誌、音量、房號，換成深墨綠紙條 */\n  .wz-bar { max-width: none !important; padding-top: env(safe-area-inset-top); background: var(--grain) 0 0 / 220px, var(--ink-primary); color: #FFF8E8; box-shadow: 0 1px 0 rgba(0,0,0,.25), 0 2px 4px rgba(77,54,30,.22); position: relative; z-index: 2; }\n  .wz-in { display: flex; align-items: center; height: 28px; max-width: 620px; margin: 0 auto; padding: 0 12px; font-size: 13px; font-weight: 700; line-height: 1; }\n  .wz-in .brand-mini { margin: 0 auto 0 0; } .wz-in .bm-mark { width: 24px; height: 24px; } .wz-in .bm-word { height: 19px; }\n  .wz-in > i { width: 1px; height: 14px; margin: 0 12px; background: rgba(255,248,232,.45); }\n  .wz-vol { position: relative; display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0; background: none; color: inherit; font-size: 13px; font-weight: 700; line-height: 1; }\n  .wz-vol::after { content: \"\"; position: absolute; left: -12px; right: -10px; top: 0; height: 44px; } .wz-spk { width: 18px; height: 15px; }\n  .wz-night { width: 18px; margin-right: 16px; } .wz-night svg { display: block; width: 17px; height: 17px; } .wz-night::after { left: -4px; right: -8px; }\n\n  .wz-head { display: flex; align-items: center; gap: 10px; min-height: 30px; padding: 4px 12px 0; }\n  .wz-head h1 { position: relative; top: -2px; font-size: 25px; letter-spacing: -.3px; white-space: nowrap; } /* 這套標題字偏低，往上 2px 才和按鈕對齊 */\n  .wz-round { margin-left: auto; font-family: var(--tt); font-weight: 900; font-size: 18px; white-space: nowrap; } .wz-round b, .wz-info b { color: var(--danger); font-weight: 900; } .wz-round b { font-size: 24px; line-height: 1; }\n  .wz-info { display: flex; align-items: center; justify-content: space-between; min-height: 23px; margin: calc(6.5px + var(--g) * .4) 10px 6px; padding: 0 14px; border-radius: 6px; font-size: 14px; font-weight: 700; line-height: 1.2; white-space: nowrap; background: rgba(255,253,246,.7); box-shadow: 0 0 0 1px rgba(200,189,170,.4), 0 1px 1px rgba(77,54,30,.06); }\n  .wz-info b { font-size: 17px; line-height: 1; } .wz-info i { width: 1px; height: 15px; background: var(--paper-divider); }\n\n  /* 按鈕：一片厚紙 */\n  .wz-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 8px 16px; border-radius: 7px; border: 1px solid rgba(120,95,60,.2); background: var(--grain) 0 0 / 220px, var(--paper-surface); color: var(--ink-primary); font-size: 16px; font-weight: 800; line-height: 1.25; white-space: nowrap; box-shadow: var(--lift); transition: transform .1s, box-shadow .1s, filter .1s; cursor: pointer; }\n  .wz-btn.main { background: var(--grain) 0 0 / 220px, var(--teal-primary); border-color: #0d4a47; color: #FFFDF6; box-shadow: 0 3px 0 #0b3f3d, 0 5px 8px rgba(77,54,30,.2); }\n  .wz-btn.danger { background: var(--grain) 0 0 / 220px, var(--danger); border-color: #962a1b; color: #FFFDF6; box-shadow: 0 3px 0 #86271a, 0 5px 8px rgba(77,54,30,.2); }\n  .wz-btn:disabled { filter: saturate(.35); opacity: .75; box-shadow: none; }\n  .wz-rule, .wz-btn.small { min-height: 27px; padding: 0 12px; font-size: 14px; border: 1.5px solid var(--ink-primary); box-shadow: none; background: var(--paper-surface); }\n  .wz-rule::after, .wz-fx::after { content: \"\"; position: absolute; left: -8px; right: -8px; top: -11px; bottom: -11px; }\n  .wz-sheet .wz-btn.small { min-height: 44px; padding: 0 16px; }\n  @media (hover: hover) { .wz-btn:not(:disabled):hover, .wz-sp.on:hover { transform: translateY(-1px); } }\n  .wz-btn:not(:disabled):active { transform: translateY(2px); box-shadow: 0 0 0 rgba(106,77,42,.16), 0 1px 1px rgba(77,54,30,.14); }\n\n  /* ── 目前回合 ── */\n  .wz-turn { display: flex; align-items: stretch; gap: 10px; margin: 0 4px; padding: 4px 8px 5px 12px; border-radius: 7px; background: var(--grain) 0 0 / 220px, var(--paper-surface); box-shadow: var(--lift), 0 0 0 1px rgba(200,189,170,.35); transition: background-color .22s; }\n  .wz-turn.mine, .wz-turn.over { background: var(--grain) 0 0 / 220px, var(--turn-highlight); box-shadow: 0 2px 0 #d9ac3e, 0 3px 5px rgba(77,54,30,.14); }\n  .wz-tl { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 3px; min-height: 36px; }\n  .wz-t { flex: 1; display: flex; align-items: center; gap: 8px; font-size: 20px; line-height: 1.15; } .wz-t strong { flex: 1; min-width: 0; font-family: var(--tt); font-weight: 900; overflow-wrap: anywhere; word-break: break-word; }\n  .wz-sec-t { flex: none; display: inline-flex; align-items: baseline; gap: 2px; font-size: 15px; font-weight: 900; color: #A82A18; font-family: var(--tt); } .wz-sec-t b { font-size: 24px; line-height: 1; font-weight: 900; } .wz-sec-t small { margin-right: 4px; font-size: 13px; color: var(--ink-primary); }\n  .wz-chain { flex: none; display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: var(--ink-secondary); } .wz-chain .wz-st { --st: 25px; }\n  .wz-time { height: 6px; border-radius: 3px; background: rgba(16,61,61,.16); overflow: hidden; } .wz-turn.mine .wz-time, .wz-turn.over .wz-time { background: rgba(255,253,246,.75); } .wz-time i { display: block; height: 100%; border-radius: 3px; background: var(--teal-primary); } /* 每 0.25 秒更新一次，一次不到 2px；不加過場，手機才不用每一格都重畫 */\n  .wz-stop { flex: none; min-height: 44px; margin: -4px -4px -4px 0; padding: 2px 14px; font-size: 15px; line-height: 1.25; text-align: center; }\n  .wz-ev { position: relative; z-index: 1; display: flex; align-items: center; gap: 6px; min-height: 34px; margin-top: calc(var(--g) * .8); padding: 2px 13px 0; font-size: 14px; line-height: 1.15; font-weight: 500; color: var(--ink-primary); } .wz-ev.sm { font-size: 13px; } .wz-ev span { text-wrap: balance; } .wz-ev u { text-decoration: none; white-space: nowrap; } /* 咒語名字不要從中間斷行 */ .wz-ev .wz-die { width: 26px; flex: none; } .wz-die { display: inline-block; } .wz-die img { display: block; width: 100%; height: auto; }\n\n  /* ── 玩家列 ── */\n  .wz-ps { list-style: none; display: flex; flex-direction: column; flex: 0 1 calc(var(--n) * var(--row)) !important; min-height: calc(var(--n) * var(--rmin)); padding: 0 4px; }\n  .wz-p { position: relative; display: grid; grid-template-columns: var(--av) minmax(0, 1fr) auto 42px; align-items: center; column-gap: 5px; flex: 1 1 0; min-height: var(--rmin); padding: 0 2px 0 3px; border-radius: 8px; transition: background-color .22s; }\n  .wz-p + .wz-p::before { content: \"\"; position: absolute; left: 4px; right: 4px; top: 0; height: 1px; background: var(--paper-divider); box-shadow: 0 1px 0 rgba(255,255,255,.7); }\n  .wz-p.turn { background: var(--grain) 0 0 / 220px, var(--teal-active); box-shadow: 0 1px 1px rgba(77,54,30,.10), inset 0 1px 0 rgba(255,255,255,.5); } .wz-p.turn::before, .wz-p.turn + .wz-p::before { display: none; }\n  .wz-p.ko { background: rgba(217,203,181,.35); }\n  .wz-av { position: relative; align-self: stretch; display: block; }\n  .wz-av .wz-avi { position: absolute; left: 0; bottom: 0; width: 100%; height: auto; filter: drop-shadow(0 1px 1px rgba(77,54,30,.3)); } .wz-av .wz-avi.wide { left: -8%; width: 115.6%; }\n  .wz-p:first-child { flex-grow: 1.15; } .wz-p:first-child .wz-avi.wide { left: -3%; width: 106%; } /* 第一列上面是事件文字，頭像不要蓋到字 */\n  .wz-p.offline .wz-avi { filter: grayscale(1) opacity(.55); } .wz-off { position: absolute; right: -2px; bottom: 2px; padding: 0 5px; border-radius: 4px; font-size: 13px; line-height: 18px; font-style: normal; font-weight: 700; background: var(--ink-secondary); color: #FFFDF6; }\n  .wz-who { min-width: 0; display: flex; flex-direction: column; gap: 4px; }\n  .wz-nm { display: flex; align-items: center; gap: 3px; min-width: 0; font-size: 14px; line-height: 1.2; white-space: nowrap; } .wz-nm b { font-weight: 700; }\n  .wz-tag { flex: none; padding: 0 4px; border-radius: 5px; font-style: normal; font-size: 13px; line-height: 18px; font-weight: 600; background: #BFE0D7; color: var(--ink-primary); white-space: nowrap; } .wz-p.turn .wz-tag:not(.me) { background: #FFFDF6; } .wz-tag.me { background: #C9431F; color: #FFFDF6; font-weight: 700; }\n  .wz-p.long .wz-nm { white-space: normal; } .wz-p.long .wz-nm b { font-size: 13px; line-height: 1.17; overflow-wrap: anywhere; word-break: break-word; } .wz-p.long .wz-tag { position: absolute; left: 0; bottom: 1px; box-shadow: 0 1px 1px rgba(77,54,30,.35); } .wz-p.long .wz-who { gap: 2px; } .wz-p.pack .wz-nm b { word-break: break-all; }\n  .wz-hp { display: flex; gap: 1px; } .wz-hp img { display: block; width: 12px; height: 11px; } .wz-hp .on { filter: drop-shadow(0 1px 0 rgba(120,30,10,.28)); }\n  .wz-rack { display: flex; gap: 1px; justify-content: flex-end; min-width: calc(var(--st) * 5 + 4px); } .wz-rack.n4, .wz-rack.n3, .wz-rack.n2, .wz-rack.n1 { justify-content: flex-start; } .wz-none { align-self: center; margin: auto; font-size: 13px; font-weight: 700; color: var(--ink-secondary); }\n  .wz-st, .wz-sec { position: relative; display: inline-flex; align-items: center; justify-content: center; flex: none; width: var(--st); height: calc(var(--st) * 1.1); }\n  .wz-st img, .wz-sec img { position: absolute; inset: 0; left: 0; top: 0; width: 100%; height: 100%; filter: var(--cut); }\n  .wz-st b, .wz-sec b { position: relative; font-family: var(--nm); font-weight: 900; font-size: calc(var(--st) * .62); line-height: 1; color: #FBF1D9; text-shadow: 0 1px 0 #d9c39a, 1px 2px 1px rgba(40,22,8,.5), 0 0 2px rgba(40,22,8,.42); }\n  .wz-sec b { display: flex; align-items: center; justify-content: center; width: 70%; height: 64%; border-radius: 46% 50% 48% 52%; background: #9E2B2B; box-shadow: 0 1px 1px rgba(60,10,10,.5), inset 0 1px 0 rgba(255,190,170,.35); text-shadow: none; }\n  .wz-sc { display: flex; flex-direction: column; align-items: center; gap: 3px; height: 40px; justify-content: center; border-left: 1px solid var(--paper-divider); padding-left: 4px; line-height: 1; }\n  .wz-pt { font-family: var(--tt); font-size: 18px; font-weight: 900; white-space: nowrap; } .wz-pt b { color: var(--danger); font-size: 21px; font-weight: 900; }\n  .wz-eye { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; } .wz-eye img { width: 18px; height: 12px; } .wz-eye b { font-weight: 800; }\n  .wz-gain { padding: 1px 6px; border-radius: 4px; font-size: 15px; font-weight: 900; background: var(--success); color: #FFFDF6; } .wz-gain, .wz-gain.zero { transition: opacity .15s; } .wz-gain.zero { background: none; color: var(--ink-secondary); font-weight: 700; }\n  .wz-on .wz-p[id] { scroll-margin: 0; }\n\n  /* ── 咒語 ── */\n  .wz-book { display: flex; flex-direction: column; flex: 1 1 auto !important; max-height: 318px; padding: 0 8px; }\n  .wz-bh { display: flex; align-items: center; gap: 8px; min-height: 27px; margin: 0 2px 3px; } .wz-bh h2 { font-size: 18px; white-space: nowrap; }\n  .wz-fx { min-height: 22px !important; padding: 0 9px !important; font-size: 13px !important; } .wz-fx::after { top: -24px; bottom: -3px; }\n  .wz-my { display: inline-flex; gap: 1px; } .wz-my .wz-sec { --st: 23px; }\n  .wz-lg { margin-left: auto; font-size: 13px; font-weight: 500; white-space: nowrap; color: var(--ink-primary); }\n  .wz-grid { flex: 1; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: minmax(44px, 1fr); gap: 4px 6px; }\n  .wz-sp { position: relative; display: flex; align-items: center; min-width: 0; padding: 0 4px 0 5px; border-radius: 7px; text-align: left; color: var(--ink-primary); background: var(--grain) 0 0 / 220px, var(--paper-surface); border: 1px solid rgba(120,95,60,.13); box-shadow: var(--lift); transition: transform .1s, box-shadow .1s, filter .2s; }\n  .wz-sp.on { cursor: pointer; } .wz-sp.on:active, .wz-sp.sent { transform: translateY(2px); box-shadow: 0 0 1px rgba(77,54,30,.3); background-color: var(--teal-active); }\n  .wz-sp.wait { box-shadow: 0 0 0 1px rgba(200,189,170,.25); background: rgba(255,253,246,.55); } .wz-sp.wait .wz-art { filter: saturate(.82); } .wz-sp.sent .wz-art { filter: none; }\n  .wz-sp.lock { box-shadow: none; background: rgba(217,203,181,.3); } .wz-sp.lock .wz-art { filter: saturate(.3) opacity(.72); } .wz-sp.lock .wz-tx { color: var(--ink-secondary); }\n  .wz-art { flex: none; display: flex; align-items: center; gap: 3px; padding-right: 6px; margin-right: 7px; border-right: 1px solid #b9a88c; } .wz-art .wz-st { --st: 37px; }  .wz-gl { display: block; width: 33px; height: 33px; filter: drop-shadow(0 1px 1px rgba(77,54,30,.28)); }\n  .wz-tx { min-width: 0; display: flex; flex-direction: column; line-height: 1.2; } .wz-tx > b { font-family: var(--tt); font-weight: 900; font-size: 15px; white-space: nowrap; }\n  .wz-cnt { font-size: 14px; white-space: nowrap; } .wz-cnt i { font-style: normal; margin: 0 4px; opacity: .6; } .wz-cnt strong { font-weight: 900; font-size: 15px; }\n  .wz-lock { position: absolute; left: 31px; bottom: 3px; width: 15px; height: 17px; color: var(--ink-primary); } .wz-lock svg { display: block; width: 100%; height: 100%; }\n\n  /* 一輪得分 */\n  .wz-how { display: flex; align-items: center; gap: 7px; margin: 0 2px 7px; font-size: 14px; line-height: 1.3; } .wz-how .wz-die { width: 26px; flex: none; }\n  .wz-res ul { list-style: none; margin: 0; padding: 0 2px; flex: 1; display: flex; flex-direction: column; justify-content: flex-start; } .wz-res { animation: wzIn .36s ease-out both; }\n  .wz-res li { position: relative; flex: 1; max-height: 54px; min-height: 35px; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-content: center; align-items: center; column-gap: 8px; padding: 0 6px 0 8px; border-radius: 6px; line-height: 1.2; } .wz-res li + li::before { content: \"\"; position: absolute; left: 4px; right: 4px; top: 0; height: 1px; background: var(--paper-divider); }\n  .wz-res li.me { background: var(--mine); } .wz-res li.me::before, .wz-res li.me + li::before { display: none; }\n  .wz-ln { display: flex; align-items: center; gap: 8px; min-width: 0; } .wz-ln b { font-size: 14px; line-height: 1.15; overflow-wrap: anywhere; word-break: break-word; } .wz-ln > span { flex: none; display: flex; align-items: center; gap: 3px; font-size: 13px; color: var(--ink-secondary); } .wz-star > span { display: flex; gap: 1px; margin-left: 5px; } .wz-star .wz-sec { --st: 20px; margin: -3px 0; } .wz-star .wz-sec b { font-size: 13px; }\n  .wz-res li strong { grid-column: 2; grid-row: 1 / 3; min-width: 34px; text-align: right; font-family: var(--tt); font-size: 25px; font-weight: 900; line-height: 1; color: var(--success); transition: opacity .15s; } .wz-res li.zero strong { font-size: 18px; color: var(--ink-secondary); } .wz .later { opacity: 0; } /* 得分還沒公布 */\n  /* 分數條：一分一顆星，這一輪拿到的是橘邊亮星 */\n  .wz-star { grid-column: 1; display: flex; align-items: center; gap: 2px; height: 17px; } .wz-star i { --a: rgba(130,110,80,.30); --b: rgba(130,110,80,.13); position: relative; display: block; width: 16px; height: 16px; } .wz-star i::before, .wz-star i::after { content: \"\"; position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: var(--a); -webkit-clip-path: var(--star); clip-path: var(--star); } .wz-star i::after { left: 17%; right: 17%; top: 18%; bottom: 16%; background: var(--b); }\n  .wz-star i.on { --a: #C98A1B; --b: #F2B53C; } .wz-star i.new { --a: #E2502B; --b: #FFC94F; } .wz-star em { margin-left: 6px; font-style: normal; font-size: 13px; font-weight: 800; line-height: 1; white-space: nowrap; color: var(--danger); transition: opacity .2s; }\n  .wz.n5 .wz-res li { min-height: 33px; } .wz.n5 .wz-star { height: 16px; } .wz.n5 .wz-ln b { font-size: 13px; } .wz.n5 .wz-how { margin-bottom: 1px; font-size: 13px; line-height: 1.2; }\n  @keyframes wzIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }\n\n  .wz-foot { display: flex; align-items: center; min-height: 44px; padding: 0 4px; } .wz-foot > span { flex: 1; } .wz-foot > i { width: 1px; height: 17px; background: var(--paper-divider); }\n  .wz-foot button { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 10px; background: none; color: var(--ink-primary); font-size: 14px; font-weight: 600; line-height: 1; } .wz-foot button svg { width: 8px; height: 10px; } .wz-foot button:active { color: var(--teal-primary); transform: translateY(1px); }\n\n  /* ── 說明、紀錄、確認 ── */\n  .wz-ov { position: fixed; inset: 0; left: 0; top: 0; width: 100%; height: 100%; z-index: 45; display: flex; align-items: flex-end; justify-content: center; color: var(--ink-primary); font-family: var(--ui); } .wz-ov.mid { align-items: center; padding: 20px; }\n  .wz-back { position: absolute; left: 0; top: 0; width: 100%; height: 100%; background: rgba(43,36,24,.46); }\n  .wz-sheet { position: relative; display: flex; flex-direction: column; width: 100%; max-width: 620px; max-height: 78%; border-radius: 12px 12px 0 0; background: var(--grain) 0 0 / 220px, var(--paper-bg); box-shadow: 0 -2px 0 #fff8, 0 -6px 22px rgba(50,34,14,.28); animation: wzUp .24s ease-out; } .wz-sheet.ask { max-width: 360px; padding: 20px 18px 18px; border-radius: 12px; box-shadow: 0 3px 0 rgba(106,77,42,.3), 0 14px 30px rgba(50,34,14,.32); animation: wzIn .2s ease-out; }\n  @keyframes wzUp { from { transform: translateY(40px); opacity: 0; } to { transform: none; opacity: 1; } }\n  .wz-sheet > header { flex: none; display: flex; align-items: center; justify-content: space-between; padding: 10px 12px 8px 18px; border-bottom: 1px solid var(--paper-divider); } .wz-sheet h2 { font-size: 20px; } .wz-sheet.ask p { margin: 10px 0 18px; font-size: 15px; line-height: 1.65; } .wz-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }\n  .wz-body { overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; padding: 6px 18px calc(20px + env(safe-area-inset-bottom)); font-size: 15px; line-height: 1.7; } .wz-body h3 { margin: 18px 0 6px; font-size: 17px; } .wz-body ol, .wz-body ul { margin: 0; padding-left: 1.35em; } .wz-body li { margin: 7px 0; }\n  .wz-body .wz-spl { list-style: none; padding: 0; } .wz-spl li { display: flex; align-items: center; gap: 8px; margin: 0; padding: 9px 0; border-top: 1px solid rgba(200,189,170,.7); } .wz-spl li:first-child { border-top: 0; } .wz-spl .wz-st { --st: 38px; } .wz-spl .wz-gl { width: 38px; height: 38px; flex: none; } .wz-spl b { font-size: 16px; font-weight: 800; } .wz-spl .wz-st b { font-size: 22px; } .wz-spl p { margin: 2px 0 0; font-size: 14px; line-height: 1.6; } .wz-spl div { padding-left: 4px; }\n  .wz-note { margin: 8px 0 0; font-size: 14px; line-height: 1.65; color: var(--ink-secondary); } .wz-log div { padding: 9px 0; border-top: 1px solid rgba(200,189,170,.6); font-size: 14px; line-height: 1.6; } .wz-log div:first-child { border-top: 0; font-weight: 700; }\n  .wz-on .vol-row { padding: 10px 0; gap: 12px; } .wz-on .vol-row > span { display: none; } .wz-on .vol-row input { accent-color: var(--teal-primary); height: 44px; } .wz-on .wz-body .btn { min-height: 44px; padding: 8px 14px; border-radius: 7px; font-size: 15px; color: var(--ink-primary); background: var(--paper-surface); border: 1px solid rgba(120,95,60,.25); box-shadow: var(--lift); } .wz-on .wz-body .muted, .wz-on .wz-body .heard { color: var(--ink-secondary); background: none; border: 0; padding: 0; font-size: 14px; }\n\n  /* ── 遊戲結束 ── */\n  .wz-end { position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: 40; overflow-y: auto; background: var(--grain) 0 0 / 220px, var(--paper-bg); animation: wzIn .4s ease-out var(--wz-endwait, 1.25s) both; }  /* 慢一點出現，先看完最後一擊 */\n  .wz-endin { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100%; max-width: 460px; margin: 0 auto; padding: 18px 20px calc(18px + env(safe-area-inset-bottom)); text-align: center; }\n  .wz-win { position: relative; display: flex; justify-content: center; height: clamp(170px, calc(var(--vh) * .33), 300px); } .wz-win .wz-avi { width: auto; height: 100%; filter: drop-shadow(0 2px 0 rgba(90,62,30,.25)) drop-shadow(0 5px 6px rgba(77,54,30,.28)); } .wz-win.n2 .wz-avi, .wz-win.n3 .wz-avi { height: 82%; align-self: flex-end; margin: 0 -14px; } .wz-win.n3 .wz-avi { height: 66%; } .wz-win.n4 .wz-avi, .wz-win.n5 .wz-avi { height: 50%; align-self: flex-end; margin: 0 -10px; } .wz-ros { position: absolute; left: calc(50% - 118px); bottom: 4px; width: 56px; height: auto; filter: var(--cut); transform: rotate(-8deg); }\n  .wz-wn { margin-top: 6px !important; font-size: 34px; } .wz-wn.long { font-size: 24px; } .wz-endin > p { margin: 2px 0 8px; font-size: 19px; font-weight: 900; color: var(--danger); }\n  .wz-rank { list-style: none; width: 100%; margin: 0; padding: 0; } .wz-rank li { display: grid; grid-template-columns: 26px 58px 1fr auto; align-items: center; gap: 8px; height: 52px; border-top: 1px solid var(--paper-divider); text-align: left; font-size: 16px; font-weight: 700; line-height: 1.2; } .wz-rank em { font-style: normal; font-family: var(--nm); font-weight: 900; font-size: 20px; text-align: center; } .wz-rank .wz-avi { align-self: end; justify-self: center; width: 52px; height: auto; } .wz-rank .wz-avi.wide { width: 60px; } .wz-rank b { font-size: 19px; font-weight: 900; color: var(--danger); } .wz-rank span { overflow-wrap: anywhere; word-break: break-word; }\n  .wz-endb { display: grid; gap: 12px; width: 100%; margin-top: 14px; } .wz-endin > p.wz-wait { margin-top: 16px; font-size: 15px; font-weight: 500; color: var(--ink-secondary); }\n\n  /* ── 開場標題 ── */\n  .wz-intro { justify-content: flex-start; text-align: center; } .wz-intro > *:not(.wz-bar) { padding-left: 20px; padding-right: 20px; } .wz-intro h1 { margin: 2px auto 0; font-size: clamp(40px, 12.4vw, 58px); letter-spacing: 1px; text-shadow: 0 2px 0 #e9dcc2, 0 3px 2px rgba(77,54,30,.22); }\n  .wz-cast { display: flex; justify-content: center; align-items: flex-end; flex: 0 1 min(var(--cw, 62vw), calc(var(--vh) * .25), 250px) !important; min-height: 84px; height: min(var(--cw, 62vw), calc(var(--vh) * .25), 250px); margin-top: auto !important; padding: 0 6px !important; } .wz-cast.n3 { --cw: 43vw; } .wz-cast.n4 { --cw: 37vw; } .wz-cast.n5 { --cw: 34vw; } .wz-cast .wz-avi { width: auto; height: 100%; margin: 0 -2.6%; filter: drop-shadow(0 2px 2px rgba(77,54,30,.3)); } .wz-cast.n4 .wz-avi { height: 92%; margin: 0 -4.6%; } .wz-cast.n5 .wz-avi { height: 84%; margin: 0 -5.4%; } .wz-cast .wz-avi:nth-child(even) { z-index: 1; }\n  .wz-it { margin: 6px auto 0 !important; font-size: 16px; line-height: 1.6; font-weight: 600; } .wz-iw { margin-top: 10px !important; font-size: 14px; line-height: 1.65; color: var(--ink-secondary); } .wz-iw b { margin-right: 8px; color: var(--danger); } .wz-ic { margin-top: 8px !important; font-size: 15px; font-weight: 700; } .wz-ic b { margin-right: 4px; font-size: 30px; color: var(--danger); font-weight: 900; line-height: 1; }\n  .wz-rd { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; list-style: none; margin: 8px auto 12px !important; } .wz-rd li { padding: 3px 10px; border-radius: 5px; font-size: 14px; font-weight: 700; background: rgba(217,203,181,.4); } .wz-rd li i { margin-left: 5px; font-style: normal; font-weight: 500; } .wz-rd li.ok { background: var(--teal-active); } .wz-rd li.off { opacity: .6; }\n  .wz-intro > .wz-btn.main { width: calc(100% - 40px); max-width: 400px; min-height: 50px; font-size: 18px; } .wz-intro .wz-note { margin: 8px auto 0; } .wz-intro .wz-foot { margin-top: auto; padding: 0 4px; }\n\n  /* ── 動畫層與共用的提示框 ── */\n  .wz-fxl { position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 44; pointer-events: none; } .wz-fxl .wz-st { --st: 44px; } .wz-fxl img { display: block; width: 100%; height: auto; } .wz-fxl .wz-st img { height: 100%; } .wz-scrap { display: block; }\n  .wz-num { display: block; padding: 2px 7px 3px; border-radius: 5px; font-family: var(--tt); font-weight: 900; font-size: 19px; line-height: 1; white-space: nowrap; background: #FFFDF6; box-shadow: 0 2px 0 rgba(106,77,42,.3), 0 3px 6px rgba(50,34,14,.3); } .wz-num.bad { color: var(--danger); } .wz-num.good { color: var(--success); }\n  .wz-on .toast { bottom: calc(64px + env(safe-area-inset-bottom)); background: var(--ink-primary); color: #FFFDF6; border-radius: 8px; box-shadow: 0 3px 0 #0a2a2a, 0 8px 16px rgba(50,34,14,.3); font-family: var(--ui); }\n  .wz-on #banner { background: rgba(250,245,235,.94); color: var(--ink-primary); } .wz-on #banner .big { color: var(--ink-primary); text-shadow: 0 2px 0 #e9dcc2; font-family: var(--tt); letter-spacing: 2px; } .wz-on #banner .small { color: var(--ink-secondary); }\n  .wz-on .update-bar { position: fixed; left: 8px; right: 8px; top: 34px; margin: 0; background: var(--paper-surface); color: var(--ink-primary); border: 1px solid var(--paper-divider); box-shadow: 0 3px 0 rgba(106,77,42,.2), 0 8px 18px rgba(50,34,14,.25); } .wz-on .update-bar .btn { color: #FFFDF6; background: var(--teal-primary); border-color: #0d4a47; box-shadow: none; min-height: 44px; } .wz-on .update-bar svg { display: none; }\n\n  /* ── 各種寬高 ── */\n  .wz-r2 { display: none; }\n  @media (max-height: 662px) and (max-width: 639px) { .wz.n5 .wz-top { display: grid; grid-template-columns: auto 1fr; align-items: center; padding: clamp(2px, calc((var(--vh) - 634px) / 4), 6px) 12px clamp(5px, calc((var(--vh) - 620px) / 4), 9px) 0; } .wz.n5 .wz-head { gap: 8px; min-height: 34px; padding-top: 0; padding-right: 0; } .wz.n5 .wz-head h1 { font-size: 22px; } .wz.n5 .wz-round { display: none; } .wz.n5 .wz-info { flex-wrap: wrap; justify-content: flex-end; align-content: center; gap: 1px 7px; min-height: 0; margin: 0; padding: 0; background: none; box-shadow: none; font-size: 13px; line-height: 1.25; } .wz.n5 .wz-info b { font-size: 15px; } .wz.n5 .wz-info i { height: 12px; } .wz.n5 .wz-info .wz-d2 { width: 100%; height: 0; } .wz.n5 .wz-r2 { display: block; } }\n  @media (max-height: 720px) and (max-width: 639px) { .wz-p:first-child .wz-avi.wide { width: auto; height: calc(100% + 4px); max-width: 109%; object-fit: contain; object-position: 0 100%; } .wz-how { margin-bottom: 3px; line-height: 1.2; } .wz-ln b { line-height: 1.1; } .wz.n5 .wz-how { margin-bottom: 0; line-height: 1.15; } .wz.n5 .wz-res li { min-height: 31px; } .wz-win { height: clamp(150px, calc(var(--vh) * .25), 180px); } .wz-rank li { height: 46px; } .wz-rank .wz-avi { width: 47px; } .wz-rank .wz-avi.wide { width: 54px; } } /* 螢幕矮的時候，第一列的煙和魔杖不要蓋到上面的字 */\n  @media (max-width: 374px) { .wz-in > i { margin: 0 8px; } .wz-night { margin-right: 12px; } .wz-night::after { left: 0; right: -6px; } .wz { --av: min(17.2vw, calc(var(--row) * 1.3)); --st: clamp(28px, 8vw, 30px); } .wz-p { column-gap: 5px; grid-template-columns: var(--av) minmax(0, 1fr) auto 39px; } .wz-art { padding-right: 4px; margin-right: 5px; gap: 1px; } .wz-art .wz-st { --st: 34px; } .wz-gl { width: 30px; height: 30px; } .wz-bh { gap: 5px; } .wz-bh h2 { font-size: 17px; } .wz-fx { padding: 0 6px !important; } .wz-my .wz-sec + .wz-sec { margin-left: -2px; } .wz-info { padding: 0 10px; } .wz-my .wz-sec { --st: 22px; } .wz-foot button { padding: 0 8px; } }\n  @media (min-width: 420px) { .wz-nm { font-size: 15px; } .wz-hp img { width: 13px; height: 12px; } .wz-tx > b { font-size: 16px; } .wz-head h1 { font-size: 26px; line-height: 1.12; } }\n  @media (min-height: 760px) { .wz-turn { padding: 7px 10px 9px 14px; } .wz-tl { min-height: 42px; } .wz-ev { font-size: 15px; } .wz-ev.sm { font-size: 14px; } .wz-info { min-height: 30px; } .wz-grid { gap: 7px 8px; } .wz-art .wz-st { --st: 40px; } .wz-gl { width: 36px; height: 36px; } .wz-lock { left: 34px; } .wz-cnt { font-size: 15px; } }\n  @media (min-width: 640px) and (min-height: 830px) {\n    .wz { --g: clamp(0px, calc((var(--vh) - 880px) / 14), 9px); --row: clamp(60px, calc((var(--vh) - 548px - 6 * var(--g)) / 5), 92px); --av: calc(var(--row) * 1.27); --st: 44px; } .wz.n2, .wz.n3 { --row: 92px; } .wz.n5 { --row: clamp(54px, calc((var(--vh) - 568px - 6 * var(--g)) / 5), 88px); }\n    .wz-in { height: 36px; font-size: 14px; } .wz-in .bm-mark { width: 28px; height: 28px; } .wz-in .bm-word { height: 22px; } .wz-vol { height: 36px; font-size: 14px; } .wz-vol::after { height: 46px; }\n    .wz-head { padding-top: 12px; } .wz-head h1 { font-size: 30px; } .wz-round { font-size: 21px; } .wz-round b { font-size: 28px; } .wz-info { min-height: 38px; margin: 8px 4px 5px; width: auto; font-size: 16px; padding: 0 28px; } .wz-info b { font-size: 20px; }\n    .wz-t { font-size: 24px; } .wz-sec-t b { font-size: 28px; } .wz-time { height: 8px; } .wz-ev { font-size: 16px; } .wz-ev.sm { font-size: 16px; }\n    .wz-p { grid-template-columns: var(--av) minmax(0, 1fr) auto 62px; column-gap: 12px; } .wz-nm { font-size: 17px; gap: 8px; } .wz-p.long .wz-nm b { font-size: 16px; } .wz-tag { font-size: 14px; padding: 1px 8px; } .wz-hp { gap: 2px; } .wz-hp img { width: 18px; height: 16px; } .wz-sc { height: 54px; } .wz-pt { font-size: 22px; } .wz-pt b { font-size: 26px; } .wz-eye img { width: 24px; height: 16px; } .wz-eye { font-size: 16px; }\n    .wz-ln b, .wz.n5 .wz-ln b { font-size: 16px; } .wz-ln > span, .wz-star em { font-size: 15px; } .wz-star, .wz.n5 .wz-star { gap: 4px; height: 21px; } .wz-star i { width: 20px; height: 20px; } .wz-star .wz-sec { --st: 24px; } .wz-res li strong { font-size: 30px; } .wz-res li { max-height: 62px; }\n    .wz-book { max-height: 380px; } .wz-bh { min-height: 34px; } .wz-bh h2 { font-size: 21px; } .wz-fx { min-height: 28px !important; } .wz-lg { font-size: 15px; } .wz-sp { padding: 4px 12px; } .wz-art { gap: 10px; padding-right: 14px; margin-right: 14px; } .wz-art .wz-st { --st: 48px; } .wz-gl { width: 46px; height: 46px; } .wz-tx > b { font-size: 18px; } .wz-cnt { font-size: 16px; } .wz-cnt strong { font-size: 18px; } .wz-lock { left: 46px; } .wz-foot button { font-size: 15px; padding: 0 14px; } .wz-my .wz-sec { --st: 28px; }\n  }\n\n  /* ── 登場演出：被打中、得分（紙帶；--u 是縮放後的 1px、--h 紙帶高、--c 角色高）── */\n  .wz-show { position: fixed; left: 0; width: 100%; height: var(--h); z-index: 43; pointer-events: none; font-family: var(--tt); font-weight: 900; } .wz-show img { display: block; }\n  .wz-busy .wz-bar .lg-tw1, .wz-busy .wz-bar .lg-tw2, .wz-busy .wz-bar .lg-tw3 { animation-play-state: paused; }\n  .wz-band { position: absolute; left: -6px; right: -6px; top: 0; bottom: 0; } .wz-band > i, .wz-be { position: absolute; left: 0; right: 0; top: 0; bottom: 0; display: block; } .wz-bs { filter: drop-shadow(0 3px 0 rgba(10,16,30,.28)) drop-shadow(0 6px 7px rgba(10,16,30,.32)); } .wz-be { background: #FFF6E2; } .wz-band > .wz-bf { top: 3px; bottom: 3px; overflow: hidden; background: var(--k); } /* 陰影只掛在不會動的紙邊上，會轉的光線和角色各自一層，手機才順 */ .wz-rays, .wz-hero img, .wz-bst, .wz-fst { will-change: transform; }\n  .wz-rays { position: absolute; left: 66%; top: 46%; --r: max(1100px, 230vw); width: var(--r); height: var(--r); margin: calc(var(--r) / -2); background: repeating-conic-gradient(rgba(255,248,226,.24) 0 9deg, transparent 9deg 20deg); -webkit-mask: radial-gradient(circle, #000 0 200px, rgba(0,0,0,.35) 520px); mask: radial-gradient(circle, #000 0 200px, rgba(0,0,0,.35) 520px); } .hit .wz-rays { left: 42%; top: 40%; }\n  .wz-sh { position: absolute; left: 0; right: 0; top: 0; bottom: 0; background: var(--grain) 0 0 / 220px, linear-gradient(100deg, rgba(8,14,28,.26), transparent 46%, transparent 78%, rgba(8,14,28,.16)); }\n  .wz-st-in { position: absolute; left: 50%; top: 0; width: min(100%, 620px); height: 100%; transform: translateX(-50%); }\n  .wz-hero { position: absolute; left: 0; top: max(calc(var(--h) - var(--c) * .865), calc(var(--u) * -36)); width: calc(var(--c) * .75); height: var(--c); clip-path: inset(-80px -900px calc(var(--c) - var(--h) + max(calc(var(--h) - var(--c) * .865), calc(var(--u) * -36)) + 2px) -80px); }\n  .wz-hero img { position: absolute; left: -1%; top: 0; width: 100%; height: 100%; filter: drop-shadow(0 0 .8px #FFF3D6) drop-shadow(0 0 .8px #FFF3D6) drop-shadow(2px 4px 2px rgba(8,14,28,.4)); transform-origin: 45% 80%; }\n  .wz-say { position: absolute; left: 46%; right: 2%; top: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(var(--u) * 7); color: #FFF8E6; text-align: center; }\n  .wz-say strong { font-size: calc(var(--u) * 37); line-height: 1.1; white-space: nowrap; text-shadow: 0 2px 0 rgba(8,14,28,.55), 0 0 1px rgba(8,14,28,.6), 0 4px 6px rgba(8,14,28,.35); } .wz-say i { display: inline-block; font-style: normal; }\n  .wz-say em { max-width: 100%; padding: 3px 10px 4px; border-radius: 5px; font: 800 max(14px, calc(var(--u) * 14.5))/1.25 var(--ui); text-wrap: balance; overflow-wrap: anywhere; background: #FFF6E2; color: #17233F; box-shadow: 0 2px 0 rgba(8,14,28,.35), 0 3px 6px rgba(8,14,28,.3); }\n  .wz-hh { display: flex; align-items: center; gap: 2px; margin-top: calc(var(--u) * 3); } .wz-hh > i { position: relative; width: calc(var(--u) * 23); height: calc(var(--u) * 21); } .wz-hh img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; } .wz-hh > i > img:first-child { filter: drop-shadow(0 0 .6px #FFF3D6) drop-shadow(0 1px 1px rgba(8,14,28,.5)); } .wz-hh b { margin-left: 5px; font-size: calc(var(--u) * 25); line-height: 1; text-shadow: 0 2px 0 rgba(8,14,28,.6); }\n  .wz-hh .lf { -webkit-clip-path: polygon(0 0,50% 0,42% 30%,58% 52%,46% 100%,0 100%); clip-path: polygon(0 0,50% 0,42% 30%,58% 52%,46% 100%,0 100%); } .wz-hh .rt { -webkit-clip-path: polygon(50% 0,100% 0,100% 100%,46% 100%,58% 52%,42% 30%); clip-path: polygon(50% 0,100% 0,100% 100%,46% 100%,58% 52%,42% 30%); }\n  .wz-lines { position: absolute; left: 44%; right: 0; top: 8px; bottom: 8px; } .wz-lines i { position: absolute; height: calc(var(--u) * 8); background: rgba(255,248,226,.85); -webkit-clip-path: polygon(0 50%, 90% 0, 100% 50%, 90% 100%); clip-path: polygon(0 50%, 90% 0, 100% 50%, 90% 100%); }\n  .wz-imp, .wz-glh, .wz-bit { position: absolute; left: 97%; top: 41%; } .wz-imp { width: calc(var(--u) * 150); height: calc(var(--u) * 150); margin: calc(var(--u) * -75); } .wz-imp svg, .wz-bst svg, .wz-bit svg, .wz-fst svg { display: block; width: 100%; height: 100%; overflow: visible; } .wz-imp svg, .wz-bst svg { filter: drop-shadow(0 3px 2px rgba(8,14,28,.35)); }\n  .wz-glh { width: calc(var(--u) * 74); height: calc(var(--u) * 74); margin: calc(var(--u) * -37); } .wz-glh::before { content: \"\"; position: absolute; left: -35%; right: -35%; top: -35%; bottom: -35%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,246,214,.85), rgba(255,246,214,.35) 55%, transparent); } .wz-hero .wz-glh img { left: 0; filter: drop-shadow(0 0 1px #FFF6E2) drop-shadow(0 0 1.2px #FFF6E2) drop-shadow(0 3px 2px rgba(8,14,28,.4)); transform-origin: center; }\n  /* 攻擊 */ .wz-aim { position: relative; width: calc(var(--u) * 66); height: calc(var(--u) * 58); margin-bottom: calc(var(--u) * -12); } .wz-aim .wz-bst { top: 50%; width: calc(var(--u) * 132); height: calc(var(--u) * 132); margin: calc(var(--u) * -66); } .wz-aim .wz-glh { left: 50%; top: 50%; } .wz-aim .wz-glh img { width: 100%; height: 100%; filter: drop-shadow(0 0 1px #FFF6E2) drop-shadow(0 0 1.2px #FFF6E2) drop-shadow(0 3px 2px rgba(8,14,28,.4)); } .wz-aim .wz-bit { left: 50%; top: 50%; } .wz-lines.go i { -webkit-clip-path: polygon(0 50%, 10% 0, 100% 50%, 10% 100%); clip-path: polygon(0 50%, 10% 0, 100% 50%, 10% 100%); }\n  .cast .wz-say { gap: calc(var(--u) * 4); } .cast .wz-say strong { position: relative; font-size: calc(var(--u) * 34); } .cast .wz-say em { position: relative; font-family: var(--tt); font-weight: 900; font-size: max(14px, calc(var(--u) * 16)); color: var(--kd); }\n  .wz-sht, .wz-smk, .wz-lit { display: block; } .wz-sht { width: 48px; height: 48px; } .wz-sht .wz-gl { width: 48px; height: 48px; filter: drop-shadow(0 0 1px #FFF6E2) drop-shadow(0 0 1px #FFF6E2) drop-shadow(0 2px 2px rgba(8,14,28,.45)); } .wz-sht.tr .wz-gl { filter: none; } .wz-smk { width: 80px; height: 80px; } .wz-smk svg { display: block; width: 100%; height: 100%; overflow: visible; } .wz-lit { border-radius: 8px; box-shadow: inset 0 0 0 2px var(--k), 0 0 14px var(--k); }\n  .wz-bit { display: block; } .wz-bit b { display: block; width: 100%; height: 100%; } .wz-plus .wz-bit { left: 50%; top: 50%; }\n  .wz-rim, .wz-flash { position: fixed; left: 0; top: 0; width: 100vw; height: var(--vh); opacity: 0; } .wz-rim { box-shadow: inset 0 0 60px 10px var(--kd), inset 0 0 16px 4px var(--kd); } .wz-flash { background: #FFF6E2; }\n  .wz-plus { position: relative; display: block; } .wz-plus > b { position: relative; display: block; font-size: calc(var(--u) * 86); line-height: 1; letter-spacing: -2px; white-space: nowrap; color: #C93A1D; text-shadow: -2px -2px 0 #FFF6E2, 2px -2px 0 #FFF6E2, -2px 2px 0 #FFF6E2, 2px 2px 0 #FFF6E2, 0 5px 0 #7E2410, 0 8px 8px rgba(60,20,5,.4); } .wz-plus small { margin-left: 4px; font-size: .4em; letter-spacing: 0; } .wz-bst { position: absolute; left: 50%; top: 58%; width: calc(var(--u) * 190); height: calc(var(--u) * 190); margin: calc(var(--u) * -95); }\n  .pts .wz-say em { font-family: var(--tt); font-weight: 900; font-size: calc(var(--u) * 19); color: #8F2D12; } .wz-fst { display: block; width: 18px; height: 18px; filter: drop-shadow(0 1px 1px rgba(80,40,0,.5)); }\n\n  /* ── 暗版：熄燈後的魔法學校。深藍厚紙，文字和剪紙邊是燭光的米黃 ── */\n  .wz-on.wz-dark {\n    --paper-bg: #121B33; --paper-surface: #1F2C4F; --paper-shadow: #080D1A; --paper-divider: #3A4A73; --ink-primary: #F7EDD7; --ink-secondary: #B6C1DA; --teal-primary: #7FB4EA; --teal-active: #2A3F70;\n    --turn-highlight: #EDB344; --success: #7EDBA2; --danger: #FF9A78; --heart: #F2654A; --disabled: #7E89A3; --mine: rgba(74,106,176,.42); color-scheme: dark;\n    --lift: 0 2px 0 rgba(3,6,16,.55), 0 4px 7px rgba(3,6,16,.35), inset 0 1px 0 rgba(255,240,208,.07); --cut: drop-shadow(0 0 .5px rgba(255,236,196,.55)) drop-shadow(0 2px 1px rgba(2,4,12,.6));\n  }\n  .wz-dark .wz-bar { background: var(--grain) 0 0 / 220px, #0B1122; color: #F7EDD7; box-shadow: 0 1px 0 rgba(255,236,196,.08), 0 2px 5px rgba(0,0,0,.45); }\n  .wz-dark .wz-info { background: rgba(31,44,79,.75); box-shadow: 0 0 0 1px rgba(130,150,200,.22), 0 1px 1px rgba(0,0,0,.3); }\n  .wz-dark .wz-btn { border-color: rgba(255,236,196,.16); } .wz-dark .wz-rule, .wz-dark .wz-btn.small { border-color: #93A7D3; background: #1A2543; }\n  .wz-dark .wz-btn.main { background: var(--grain) 0 0 / 220px, #EDB344; border-color: #b9821f; color: #17203A; box-shadow: 0 3px 0 #9c6f1d, 0 5px 9px rgba(0,0,0,.4); } .wz-dark .wz-btn.danger { background: var(--grain) 0 0 / 220px, #B23A27; border-color: #7f2417; box-shadow: 0 3px 0 #6b1f13, 0 5px 9px rgba(0,0,0,.4); }\n  .wz-dark .wz-turn { box-shadow: var(--lift), 0 0 0 1px rgba(130,150,200,.2); } .wz-dark .wz-sec-t { color: #FFB08F; } .wz-dark .wz-time { background: rgba(255,240,208,.16); }\n  .wz-dark .wz-turn.mine, .wz-dark .wz-turn.over { color: #17203A; box-shadow: 0 2px 0 #9c6f1d, 0 4px 14px rgba(237,179,68,.26), inset 0 1px 0 rgba(255,250,225,.5); } .wz-dark .wz-turn.mine .wz-sec-t, .wz-dark .wz-turn.over .wz-sec-t { color: #8A1F0F; } .wz-dark .wz-turn.mine .wz-sec-t small, .wz-dark .wz-turn.over .wz-sec-t small { color: #17203A; }\n  .wz-dark .wz-turn.mine .wz-time, .wz-dark .wz-turn.over .wz-time { background: rgba(18,27,51,.25); } .wz-dark .wz-turn.mine .wz-time i, .wz-dark .wz-turn.over .wz-time i { background: #1B3468; }\n  .wz-dark .wz-p + .wz-p::before { box-shadow: 0 1px 0 rgba(0,0,0,.35); } .wz-dark .wz-p.turn { box-shadow: 0 1px 2px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,240,208,.12); } .wz-dark .wz-p.ko { background: rgba(4,8,20,.4); }\n  .wz-dark .wz-avi { filter: drop-shadow(0 2px 2px rgba(0,0,0,.45)) !important; } .wz-dark .wz-hero img { filter: drop-shadow(2px 4px 2px rgba(8,14,28,.42)); } /* 暗版的角色圖自己帶白邊紙框 */ .wz-dark .wz-p.offline .wz-avi { filter: grayscale(1) opacity(.5) !important; } .wz-dark .wz-off { background: #55658C; }\n  .wz-dark .wz-tag { background: #3C5288; color: #F7EDD7; } .wz-dark .wz-p.turn .wz-tag:not(.me) { background: #121B33; } .wz-dark .wz-tag.me { background: #BF431F; color: #FFF6E4; }\n  .wz-dark .wz-st[aria-label^=\"看不到\"] img { filter: hue-rotate(38deg) brightness(1.55) saturate(.85) drop-shadow(0 0 .6px rgba(255,236,196,.8)) drop-shadow(0 2px 1px rgba(2,4,12,.6)); }\n  .wz-dark .wz-hp .off { filter: brightness(.5) sepia(.2); } .wz-dark .wz-eye img { filter: brightness(2.6) saturate(.4); } .wz-dark .wz-gain { color: #10282A; } .wz-dark .wz-gain.zero { color: var(--ink-secondary); }\n  .wz-dark .wz-sp { border-color: rgba(255,236,196,.1); } .wz-dark .wz-sp.wait { background: rgba(31,44,79,.55); box-shadow: 0 0 0 1px rgba(130,150,200,.14); } .wz-dark .wz-sp.lock { background: rgba(8,13,28,.5); }\n  .wz-dark .wz-art { border-right-color: #55679A; } .wz-dark .wz-gl { filter: brightness(1.12) drop-shadow(0 0 .7px rgba(255,236,196,.95)) drop-shadow(0 0 .6px rgba(255,236,196,.7)) drop-shadow(0 2px 1px rgba(0,0,0,.45)); } .wz-dark .wz-sp.sent { background-color: var(--teal-active); }\n  .wz-dark .wz-star i { --a: rgba(255,236,196,.26); --b: rgba(255,236,196,.08); } .wz-dark .wz-star i.on { --a: #F1C35A; --b: #D9962B; } .wz-dark .wz-star i.new { --a: #FFF0C4; --b: #FFB53A; filter: drop-shadow(0 0 4px rgba(255,190,80,.8)); }\n  .wz-dark .wz-back { background: rgba(2,5,14,.68); } .wz-dark .wz-sheet { box-shadow: 0 -1px 0 rgba(255,236,196,.16), 0 -8px 26px rgba(0,0,0,.5); } .wz-dark .wz-spl li, .wz-dark .wz-log div { border-top-color: rgba(58,74,115,.9); }\n  .wz-dark .wz-num { background: #F7EDD7; } .wz-dark .wz-num.bad { color: #B4321E; } .wz-dark .wz-num.good { color: #1F7A4A; }\n  .wz-on.wz-dark .wz-body .btn { border-color: rgba(255,236,196,.2); } .wz-on.wz-dark .vol-row input { accent-color: #EDB344; } .wz-on.wz-dark .toast { background: #F7EDD7; color: #17203A; box-shadow: 0 3px 0 #b9a983, 0 8px 16px rgba(0,0,0,.45); }\n  .wz-on.wz-dark #banner { background: rgba(18,27,51,.95); } .wz-on.wz-dark #banner .big { text-shadow: 0 2px 0 #080D1A; } .wz-on.wz-dark .update-bar .btn { color: #17203A; background: #EDB344; border-color: #b9821f; }\n  .wz-dark .wz-intro h1 { text-shadow: 0 2px 0 #080D1A, 0 4px 5px rgba(0,0,0,.5); } .wz-dark .wz-rd li { background: rgba(58,74,115,.55); } .wz-dark .wz-rd li.ok { background: #35549A; }\n  .wz-dark .wz-intro .wz-cast { position: relative; } .wz-dark .wz-intro .wz-cast::before, .wz-dark .wz-win::before { content: \"\"; position: absolute; left: 50%; bottom: -8%; width: 340px; height: 120%; transform: translateX(-50%); background: radial-gradient(closest-side, rgba(255,205,110,.28), rgba(255,205,110,.09) 55%, transparent); } .wz-dark .wz-win > * { position: relative; } .wz-dark .wz-win .wz-ros { position: absolute; }\n  @media (prefers-reduced-motion: reduce) { .wz *, .wz-ov *, .wz-end, .wz-res { animation: none !important; transition: none !important; } }\n  /* 玩家選了別款遊戲的頭像（主介面的圓形頭像）：和角色站在同一個位置，出局時變灰 */\n  .wz-avi.wz-avo { box-sizing: border-box; border-radius: 50%; aspect-ratio: 1; object-fit: cover; border: 3px solid #FFF6E2; box-shadow: 0 0 0 1.5px rgba(90,62,30,.75), 0 3px 6px rgba(40,26,10,.35); filter: none !important; }\n  .wz-av .wz-avo { left: 50% !important; bottom: 50% !important; width: auto !important; height: min(94%, 58px) !important; transform: translate(-50%, 50%); } .wz-avo.m-down { filter: grayscale(1) brightness(.75) !important; } .wz-avo.m-hit, .wz-avo.m-fail { box-shadow: 0 0 0 2px #C4452F, 0 3px 6px rgba(40,26,10,.35); } .wz-avo.m-success, .wz-avo.m-cast { box-shadow: 0 0 0 2px #E3A52B, 0 0 12px rgba(255,200,90,.7); }\n  .wz-win .wz-avo { align-self: center !important; width: auto; height: 74% !important; margin: 0 4px !important; } .wz-win.n4 .wz-avo, .wz-win.n5 .wz-avo { height: 44% !important; }\n  .wz-cast .wz-avo { flex: none; align-self: flex-end; width: 23%; max-width: 128px; height: auto !important; margin: 0 1% 4% !important; } .wz-cast.n4 .wz-avo { width: 20%; } .wz-cast.n5 .wz-avo { width: 16.5%; } .wz-rank .wz-avo { width: 46px !important; height: 46px !important; }\n  .wz-hero img[src*=\"hall/av/\"] { left: 8%; top: 20%; width: 84%; height: auto; aspect-ratio: 1; border-radius: 50%; border: 6px solid #FFF6E2; filter: drop-shadow(2px 4px 2px rgba(8,14,28,.4)); }\n");
// 出包魔法師：美術素材登記表。換圖只要換 src/abraca/img/ 裡同檔名的圖，或改這裡的檔名。
// 角色大圖 450×600（直式 3:4、透明背景），檔名加 -s 的是玩家列用的頭肩小圖（平常 228×202、倒下 228×228；成功、出包要放下魔杖和煙，264×224，頭的大小一樣）；
// 咒語石大圖 300×330、-s 是玩家列用的小圖 120×132（淡淡壓印簡化圖騰）。數字由網頁疊上去。
(function () {
  var BASE = "abraca/img/", V = "01a7873b";
  var SPELL = [null, "01-dragon", "02-ghost", "03-dream", "04-owl", "05-lightning", "06-blizzard", "07-fireball", "08-potion"];
  // 角色：g 是男（m）或女（f），分配時用來男女交錯。要加新角色，放好四種表情的圖、在這裡加一行就好
  var ROLES = [
    { f: "avatar-01", g: "m", n: "炸髮男孩" }, { f: "avatar-02", g: "f", n: "瞌睡女孩" }, { f: "avatar-03", g: "m", n: "小書呆" },
    { f: "avatar-04", g: "m", n: "自信大個子" }, { f: "avatar-05", g: "m", n: "老留級生" },
    { f: "avatar-06", g: "f", n: "掃帚冒失鬼" }, { f: "avatar-07", g: "f", n: "魔藥點子王" },
  ];
  // 這個房間的角色順序：用房號洗牌，所以每支手機算出來都一樣，重新整理、斷線重連、再玩一次都不會換人；
  // 男女交錯排，不管幾個人玩，男女最多差一位
  var lineups = {};
  function lineup(code) {
    code = String(code || "");
    if (lineups[code]) return lineups[code];
    var h = 2166136261, i;
    for (i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 16777619) >>> 0;
    function rnd(n) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = (h + 0x9e3779b9) >>> 0; return ((h ^ (h >>> 13)) >>> 0) % n; }
    function mix(a) { for (var j = a.length - 1; j > 0; j--) { var k = rnd(j + 1), t = a[j]; a[j] = a[k]; a[k] = t; } return a; }
    var f = [], m = [], out = [], lady = rnd(2) === 0;
    ROLES.forEach(function (r, n) { (r.g === "f" ? f : m).push(n); });
    mix(f); mix(m);
    while (f.length || m.length) { out.push((lady && f.length) || !m.length ? f.shift() : m.shift()); lady = !lady; }
    return (lineups[code] = out);
  }
  var MOODS = ["idle", "success", "fail", "down", "hit", "cast"];
  // 暗版的角色有一圈白邊紙框（檔名多 -w），亮版用原本的
  function edge() { return window.MK_ABRACA_ASSETS.dark ? "-w" : ""; }
  function url(f) { return BASE + f + ".webp?v=" + V; }
  var loaded = {};
  function load(list) { list.forEach(function (f) { if (loaded[f]) return; var im = loaded[f] = new Image(); im.src = url(f); }); }
  // 這個房間有人選的角色（主介面的頭像代號 ab-0 到 ab-6）；都還沒有頭像時，先載房間的前五位
  function cast(code) {
    var s = window.MK_UI && window.MK_UI.S(), ps = (s && s.players) || [], l = ps.map(function (p) { return p.av || ""; }).filter(function (a) { return a.indexOf("ab-") === 0; }).map(function (a) { return Number(a.slice(3)); });
    return l.length || ps.some(function (p) { return p.av; }) ? l : lineup(code).slice(0, 5);
  }
  window.MK_ABRACA_ASSETS = {
    url: url, roles: ROLES, lineup: lineup,
    stone: function (k, small) { return url((k ? SPELL[k] : "stone-back") + (small ? "-s" : "")); },
    secret: function (small) { return url("stone-secret" + (small ? "-s" : "")); },
    glyph: function (k) { return url("glyph-" + SPELL[k]); },
    avatar: function (i, mood, small) { return typeof i === "string" ? MK_AV.url(i) : url((ROLES[i] || ROLES[0]).f + "-" + (MOODS.indexOf(mood) < 0 ? "idle" : mood) + (small ? "-s" : "") + edge()); },
    dark: true, // 由 view.js 設定
    dice: function (n) { return url("dice-" + n); },
    // 先載好會突然出現的圖，換表情、翻石頭時才不會閃白。角色只載這個房間會用到的五位
    preload: function (code, mine) { load(this.names(code, mine)); },
    // 開場先載好的圖（src/flow.js）：preload 的那些加上得分時的大圖
    list: function (code, mine) { return this.names(code, mine).concat(this.bigNames(code)).map(url); },
    names: function (code, mine) {
      var l = ["stone-back-s", "stone-secret-s", "heart-full", "heart-empty", "eye-secret", "burst", "dice-1", "dice-2", "dice-3"];
      for (var k = 1; k <= 8; k++) l.push(SPELL[k], SPELL[k] + "-s", "glyph-" + SPELL[k]);
      cast(code).forEach(function (i) { MOODS.forEach(function (m) { l.push(ROLES[i].f + "-" + m + "-s" + edge()); }); });
      if (typeof mine === "number") ["idle", "hit", "success", "cast"].forEach(function (m) { l.push(ROLES[mine].f + "-" + m + edge()); }); // 自己的大圖：被打中、得分時登場
      return l;
    },
    bigNames: function (code) { return ["rosette", "stone-back"].concat(cast(code).map(function (i) { return ROLES[i].f + "-success" + edge(); })); },
    preloadBig: function (code) { load(this.bigNames(code)); },
  };
})();

;
// 出包魔法師：可重用的小元件（咒語石、頭像、生命、骰子、玩家列、咒語按鈕）
(function () {
  var A = window.MK_ABRACA_ASSETS, U = null;
  var NAMES = [null, "古代巨龍", "黑暗幽靈", "甜蜜的夢", "貓頭鷹", "閃電暴風雨", "暴風雪", "火球", "魔法藥水"];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // 字寬：中文算 1、英數算 0.56，用來決定名字要不要換成長名字的排法
  function units(s) { return Array.from(String(s || "")).reduce(function (n, c) { return n + (c === " " ? 0.28 : /[\x21-\x7e]/.test(c) ? (/[MWmw@]/.test(c) ? 0.85 : 0.6) : 1); }, 0); }
  function img(src, cls, w, h) { return '<img class="' + cls + '" src="' + src + '" width="' + w + '" height="' + h + '" alt="" draggable="false">'; }

  // 咒語石：k 是 1～8，0 是自己看不到的背面；small 用玩家列的小圖
  function stone(k, small, cls) {
    return '<span class="wz-st' + (cls ? " " + cls : "") + '" role="img" aria-label="' + (k ? k + " 號" + NAMES[k] : "看不到的咒語石") + '">' + img(A.stone(k, small), "", 30, 33) + "<b>" + (k || "?") + "</b></span>";
  }
  // 秘密石；k 有值就把號碼疊上去（自己偷看過、或一輪結束翻開）
  function secret(k, cls) {
    return '<span class="wz-sec' + (k ? " seen" : "") + (cls ? " " + cls : "") + '" role="img" aria-label="' + (k ? "秘密石：" + k + " 號" + NAMES[k] : "秘密石") + '">' + img(A.secret(true), "", 30, 33) + (k ? "<b>" + k + "</b>" : "") + "</span>";
  }
  function glyph(k, cls) { return img(A.glyph(k), "wz-gl" + (cls ? " " + cls : ""), 32, 32); }
  function avatar(i, mood, small) { if (typeof i === "string") return img(A.avatar(i), "wz-avi wz-avo m-" + mood, 240, 240); var wide = mood !== "idle" && mood !== "down"; return img(A.avatar(i, mood, small), "wz-avi" + (wide ? " wide" : ""), small ? (wide ? 264 : 228) : 450, small ? (wide ? 224 : mood === "down" ? 228 : 202) : 600); }
  function health(n, max) {
    var h = "";
    for (var i = 0; i < max; i++) h += img(A.url(i < n ? "heart-full" : "heart-empty"), i < n ? "on" : "off", 24, 22);
    return '<span class="wz-hp" role="img" aria-label="生命 ' + n + "／" + max + '">' + h + "</span>";
  }
  function dice(n, cls) { return '<span class="wz-die' + (cls ? " " + cls : "") + '" role="img" aria-label="骰子 ' + n + ' 點">' + img(A.dice(n), "", 45, 49) + "</span>"; }

  // 玩家列。p：{ id, i（哪個角色，見 assets.js）, name, mood, tag, tagHint, off, me, turn, down, life, max, rack, pts, goal, owls, gain, later（得分還沒公布） }
  function playerRow(p) {
    var tagW = p.tag ? Array.from(p.tag).length * 13 + 11 : 0, long = units(p.name) * 14 + tagW > 79, pack = long && String(p.name).split(" ").some(function (w) { return units(w) * 13 > 76; });
    var tag = p.tag ? '<em class="wz-tag' + (p.me ? " me" : "") + '"' + (p.tagHint ? ' title="' + esc(p.tagHint) + '"' : "") + ">" + esc(p.tag) + "</em>" : "";
    return '<li id="wz-p-' + esc(p.id) + '" class="wz-p' + (p.me ? " me" : "") + (p.turn ? " turn" : "") + (p.down ? " ko" : "") + (p.off ? " offline" : "") + (long ? " long" : "") + (pack ? " pack" : "") + '"' + (p.turn ? ' aria-current="true"' : "") + ">" +
      '<span class="wz-av">' + avatar(p.i, p.mood, true) + (long ? tag : "") + (p.off ? '<em class="wz-off">' + esc(p.off) + "</em>" : "") + "</span>" +
      '<span class="wz-who"><span class="wz-nm"><b>' + esc(p.name) + "</b>" + (long ? "" : tag) + "</span>" + health(p.life, p.max) + "</span>" +
      '<span class="wz-rack n' + p.rack.length + '">' + p.rack.map(function (k) { return stone(k, true); }).join("") + (p.rack.length ? "" : '<small class="wz-none">' + (p.empty || "") + "</small>") + "</span>" +
      '<span class="wz-sc"><span class="wz-pt" aria-label="' + p.pts + " 分，" + p.goal + ' 分獲勝"><b>' + p.pts + "</b>/" + p.goal + "</span>" +
      (p.gain != null ? '<span class="wz-gain' + (p.gain ? "" : " zero") + (p.later ? " later" : "") + '">+' + p.gain + "</span>" : '<span class="wz-eye" title="本輪查看過的秘密石數量">' + img(A.url("eye-secret"), "", 30, 20) + "<b>" + p.owls + "</b></span>") + "</span></li>";
  }

  // 咒語按鈕。s：{ k, n, total, used, left, state: "on" 可施法 | "lock" 這回合鎖住 | "wait" 還不能施法, sent }
  function spellButton(s) {
    var on = s.state === "on";
    return '<button class="wz-sp ' + s.state + (s.sent ? " sent" : "") + '"' + (on ? ' data-a="x.cast" data-v="' + s.k + '"' : " disabled") + ' aria-label="' + (on ? "施放" : "") + s.k + " 號" + esc(s.n) + "，共計 " + s.total + "，已用 " + s.used + "，看不到 " + s.left + (s.state === "lock" ? "，本回合不能宣告" : "") + '">' +
      '<span class="wz-art">' + stone(s.k, false) + glyph(s.k) + '</span><span class="wz-tx"><b>' + esc(s.n) + '</b><span class="wz-cnt">' + s.total + "<i>/</i>" + s.used + "<i>/</i><strong>" + s.left + "</strong></span></span>" +
      (s.state === "lock" ? '<span class="wz-lock"><svg viewBox="0 0 20 22" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="2.5" y="9.5" width="15" height="11" rx="2" fill="currentColor"/><circle cx="10" cy="14.4" r="1.7" fill="#FFFDF6"/></svg></span>' : "") + "</button>";
  }
  function sheet(title, body, close, cls) {
    return '<div class="wz-ov"><button class="wz-back" data-a="' + close + '" aria-label="關閉"></button><section class="wz-sheet ' + (cls || "") + '" role="dialog" aria-label="' + esc(title) + '"><header><h2>' + esc(title) + '</h2><button class="wz-btn small" data-a="' + close + '">關閉</button></header><div class="wz-body">' + body + "</div></section></div>";
  }
  window.MK_ABRACA_PARTS = { esc: esc, units: units, img: img, stone: stone, secret: secret, glyph: glyph, avatar: avatar, health: health, dice: dice, playerRow: playerRow, spellButton: spellButton, sheet: sheet, NAMES: NAMES };
})();

;
// 出包魔法師：兩段登場演出——「被打中了！」和「+3 分」。畫面上方展開一條紙帶，蓋住標題和回合列，不蓋玩家列、不擋點擊。
// 這裡只負責畫面和時間軸；什麼時候播由 fx.js 決定。
(function () {
  var A = window.MK_ABRACA_ASSETS, C = window.MK_ABRACA_PARTS, root = null, gone = 0;
  // 每種咒語的紙帶顏色：[亮面, 暗面]
  var INK = [null, ["#C9432A", "#9A2A16"], ["#7A5394", "#553470"], ["#DB7396", "#A9436A"], ["#98643C", "#6B3F1E"], ["#376BC0", "#1F4791"], ["#3D9DC0", "#1F6F92"], ["#E0661A", "#A9440A"], ["#339B56", "#1C6636"]];
  var CLIP = ["polygon(0 20%,70% 0,100% 80%,30% 100%)", "polygon(50% 0,100% 100%,0 80%)", "polygon(10% 0,100% 30%,80% 100%,0 70%)"];
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  // 剪紙星芒：n 個角，r 是內圈；兩層顏色疊出厚度
  function burst(n, r, c1, c2) {
    for (var p = "", i = 0; i < n * 2; i++) { var a = i / n * Math.PI - Math.PI / 2, R = i % 2 ? r : n > 6 && i % 4 ? 0.44 : 0.5; p += (i ? "L" : "M") + (0.5 + Math.cos(a) * R).toFixed(3) + " " + (0.5 + Math.sin(a) * R).toFixed(3); }
    return '<svg viewBox="0 0 1 1" aria-hidden="true"><path d="' + p + 'Z" fill="' + c1 + '"/><path d="' + p + 'Z" fill="' + c2 + '" transform="translate(' + (n > 6 ? ".11 .11) scale(.78" : ".17 .18) scale(.66") + ')"/></svg>';
  }
  function torn(seed) { // 撕紙邊
    var r = rng(seed), a = [], n = 26, i;
    for (i = 0; i <= n; i++) a.push((i / n * 100).toFixed(2) + "% " + (r() * 5).toFixed(1) + "px");
    for (i = n; i >= 0; i--) a.push((i / n * 100).toFixed(2) + "% calc(100% - " + (r() * 5).toFixed(1) + "px)");
    a = "polygon(" + a.join(",") + ")"; return "clip-path:" + a + ";-webkit-clip-path:" + a;
  }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstChild; }
  function go(e, frames, delay, dur, ease, fill) { return e ? e.animate(frames, { delay: delay, duration: dur, easing: ease || "ease-out", fill: fill || "both" }) : null; }
  function each(l, fn) { Array.prototype.forEach.call(l, fn); }
  function busy(on) { document.documentElement.classList.toggle("wz-busy", on); } // 演出時先停下標題的星星閃爍，讓動畫順一點
  function clear() { clearTimeout(gone); if (root) root.remove(); root = null; busy(false); }
  // 紙帶：從標題列下面到玩家列上面，大小照這支手機量出來的
  function open(ink, cls, right) {
    clear();
    var bar = document.querySelector(".wz-bar"), ps = document.querySelector(".wz-ps"); if (!bar || !ps) return null;
    var top = bar.getBoundingClientRect().bottom + 5, h = Math.max(120, Math.min(250, ps.getBoundingClientRect().top - top + 2)), w = Math.min(620, window.innerWidth), u = Math.min(h / 152, w / 390, 1.5);
    root = el('<div class="wz-show ' + cls + '" aria-hidden="true" style="--u:' + u.toFixed(3) + "px;--h:" + h + "px;--c:" + Math.min(h * 1.48, w * 0.62).toFixed(1) + "px;--k:" + ink[0] + ";--kd:" + ink[1] + ';top:' + top + 'px"><div class="wz-band"><i class="wz-bs"><b class="wz-be" style="' + torn(77) + '"></b></i><i class="wz-bf" style="' + torn(86) + '"><b class="wz-rays"></b><b class="wz-sh"></b></i></div><div class="wz-st-in"></div></div>');
    document.body.appendChild(root); busy(true);
    var off = right ? "inset(-20px 0 -20px 100%)" : "inset(-20px 100% -20px 0)", on = right ? "inset(-20px 0 -20px -5%)" : "inset(-20px -5% -20px 0)";
    go(root.querySelector(".wz-band"), [{ clipPath: off }, { clipPath: on }], 0, 170);
    return root.querySelector(".wz-st-in");
  }
  function close(at) {
    go(root, [{ transform: "none" }, { transform: "translateY(-" + (root.offsetTop + root.offsetHeight + 60) + "px)" }], at, 210, "cubic-bezier(.6,0,.9,.4)");
    var me = root; gone = setTimeout(function () { if (root === me) clear(); }, at + 230);
  }
  function scraps(box, at, n, col) {
    var r = rng(5), u = parseFloat(root.style.getPropertyValue("--u"));
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, d = (60 + r() * 115) * u, z = (7 + r() * 11) * u, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.62;
      var e = el('<i class="wz-bit" style="width:' + z + "px;height:" + z + "px;margin:" + -z / 2 + 'px">' + (i % 3 ? '<b style="background:' + col[i % col.length] + ";clip-path:" + CLIP[i % 3] + ";-webkit-clip-path:" + CLIP[i % 3] + '"></b>' : burst(4, 0.17, "#FFE9A8", "#FFF6E2")) + "</i>");
      box.appendChild(e);
      go(e, [{ transform: "scale(0)", opacity: 0 }, { transform: "translate(" + x * 0.75 + "px," + y * 0.75 + "px) rotate(" + r() * 200 + "deg) scale(1.15)", opacity: 1, offset: 0.35 }, { transform: "translate(" + x + "px," + (y + 34 * u) + "px) rotate(" + r() * 400 + "deg)", opacity: 0 }], at, 950, "cubic-bezier(.15,.7,.5,1)");
    }
  }
  function rays(at, dur) { go(root.querySelector(".wz-rays"), [{ transform: "rotate(0) scale(.2)", opacity: 0 }, { transform: "rotate(5deg)", opacity: 1, offset: 0.12 }, { transform: "rotate(" + dur / 55 + "deg)", opacity: 1 }], at, dur, "linear"); }
  function shake(x, y, at, dur) { go(document.querySelector(".wz"), [{ transform: "none" }, { transform: "translate(" + -x + "px," + y + "px)" }, { transform: "translate(" + x * 0.8 + "px," + -y + "px)" }, { transform: "translate(" + -x * 0.55 + "px," + y * 0.6 + "px)" }, { transform: "none" }], at, dur, "linear", "none"); }

  // 被打中。o：{ spell, role, from（誰打的）, before（打之前的生命）, lose, max, dead }；第 IM 毫秒打中
  var IM = 430, HIT = 1990;
  function hit(o) {
    var k = INK[o.spell], box = open([k[1], k[0]], "hit", true); if (!box) return;
    var g = A.glyph(o.spell), left = o.before - o.lose, hp = "", words = o.dead ? "倒下了！" : "被打中了！";
    for (var i = 0; i < o.max; i++) hp += "<i>" + C.img(A.url(i < left ? "heart-full" : "heart-empty"), "", 24, 22) + (i >= left && i < o.before ? C.img(A.url("heart-full"), "lf", 24, 22) + C.img(A.url("heart-full"), "rt", 24, 22) : "") + "</i>";
    var lines = el('<div class="wz-lines">' + [[14, 34], [30, 14], [48, 28], [66, 10], [84, 30]].map(function (q, j) { return '<i style="top:' + q[0] + "%;left:" + q[1] + "%;width:" + (34 + j % 3 * 9) + '%"></i>'; }).join("") + "</div>");
    var who = el('<div class="wz-hero"><div class="wz-imp">' + burst(12, 0.29, "#FFF6E2", k[0]) + '</div><img class="a" src="' + A.avatar(o.role, "idle", false) + '" alt=""><img class="b" src="' + A.avatar(o.role, "hit", false) + '" alt=""><div class="wz-glh"><img src="' + g + '" alt=""></div></div>');
    var tx = el('<div class="wz-say"><strong>' + words.split("").map(function (c) { return "<i>" + c + "</i>"; }).join("") + '</strong><em>' + C.esc(o.from) + " 的" + C.NAMES[o.spell] + '</em><span class="wz-hh">' + hp + "<b>−" + o.lose + "</b></span></div>");
    box.appendChild(lines); box.appendChild(who); box.appendChild(tx);
    var rim = el('<div class="wz-rim"></div>'), flash = el('<div class="wz-flash"></div>'); root.appendChild(rim); root.appendChild(flash);
    rays(IM, 1500);
    each(lines.children, function (q, j) { go(q, [{ transform: "translateX(90px) scaleX(.1)", opacity: 0 }, { transform: "none", opacity: 0.8, offset: 0.5 }, { transform: "translateX(-90px) scaleX(.5)", opacity: 0 }], 120 + j * 30, 340); });
    var a = who.querySelector(".a"), b = who.querySelector(".b"), gl = who.querySelector(".wz-glh");
    go(a, [{ transform: "translateX(-110%)" }, { transform: "translateX(3%)", offset: 0.75 }, { transform: "none" }], 40, 210); go(a, [{ opacity: 1 }, { opacity: 0 }], IM + 5, 15, "linear", "forwards"); go(b, [{ opacity: 0 }, { opacity: 1 }], IM, 15, "linear");
    go(b, [{ transform: "translateX(26px) rotate(7deg)" }, { transform: "translateX(-22px) rotate(-13deg)", offset: 0.28 }, { transform: "translateX(6px) rotate(4deg)", offset: 0.55 }, { transform: "translateX(-4px) rotate(-3deg)", offset: 0.78 }, { transform: "none" }], IM, 620);
    go(gl, [{ transform: "translate(280%,-80%) scale(.5) rotate(40deg)", opacity: 0 }, { transform: "translate(200%,-46%) scale(.8) rotate(26deg)", opacity: 1, offset: 0.25 }, { transform: "scale(1.5)", opacity: 1, offset: 0.86 }, { transform: "translate(-6%,2%) scale(1.15)", opacity: 1 }], 170, 290, "ease-in");
    go(gl, [{ transform: "translate(-6%,2%) scale(1.15)", opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: "translate(34%,-44%) scale(.7) rotate(60deg)", opacity: 0 }], IM + 30, 330, "ease-in", "forwards");
    go(who.querySelector(".wz-imp"), [{ transform: "scale(0) rotate(-30deg)", opacity: 1 }, { transform: "scale(1.35) rotate(8deg)", opacity: 1, offset: 0.3 }, { transform: "scale(1)", opacity: 1, offset: 0.55 }, { transform: "scale(.5) rotate(30deg)", opacity: 0 }], IM, 520);
    go(flash, [{ opacity: 0 }, { opacity: 0.34, offset: 0.25 }, { opacity: 0 }], IM - 10, 150, "linear"); go(rim, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0.7, offset: 0.6 }, { opacity: 0 }], IM, 1150, "linear");
    each(tx.querySelectorAll("strong i"), function (c, j) { go(c, [{ transform: "translateX(40px) scale(1.9) rotate(12deg)", opacity: 0 }, { transform: "translateX(-3px) scale(.94) rotate(-5deg)", opacity: 1, offset: 0.65 }, { transform: "rotate(" + [-3, 2, -2, 3, 0][j] + "deg)", opacity: 1 }], IM + 70 + j * 34, 170); });
    go(tx.querySelector("em"), [{ transform: "scale(1.5)", opacity: 0 }, { transform: "none", opacity: 1 }], IM + 250, 130);
    each(tx.querySelectorAll(".wz-hh > i"), function (q, j) { go(q, [{ transform: "scale(0)" }, { transform: "scale(1.15)", offset: 0.7 }, { transform: "none" }], IM + 280 + j * 16, 130); });
    ["lf", "rt"].forEach(function (c, s) { var d = s ? 1 : -1; each(tx.querySelectorAll("." + c), function (q, j) { go(q, [{ transform: "none", opacity: 1 }, { transform: "scale(1.7)", opacity: 1, offset: 0.3 }, { transform: "translate(" + 7 * d + "px,-4px) scale(1.5) rotate(" + 20 * d + "deg)", opacity: 1, offset: 0.5 }, { transform: "translate(" + 20 * d + "px,34px) rotate(" + 80 * d + "deg)", opacity: 0 }], IM + 540 + j * 110, 520, "ease-in"); }); });
    go(tx.querySelector(".wz-hh b"), [{ transform: "scale(2.4)", opacity: 0 }, { transform: "scale(.9)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }], IM + 660, 180);
    scraps(who.querySelector(".wz-imp").parentNode, IM, 20, [k[0], "#FFF6E2", k[1], "#FFD66B"]); shake(9, 3, IM, 330); close(HIT - 210);
  }

  // 攻擊（施法成功）。o：{ spell, role, name, sub（打誰、或效果）, fly（第幾毫秒咒語飛出去）, until }；回傳咒語圖的位置，咒語從那裡飛向對方
  function cast(o) {
    var k = INK[o.spell], box = open(k, "cast", false); if (!box) return null;
    var g = A.glyph(o.spell), nm = C.NAMES[o.spell];
    var lines = el('<div class="wz-lines go">' + [[10, 18], [27, 4], [44, 22], [62, 8], [79, 20], [91, 2]].map(function (q, j) { return '<i style="top:' + q[0] + "%;left:" + q[1] + "%;width:" + (38 + j % 3 * 10) + '%"></i>'; }).join("") + "</div>");
    var who = el('<div class="wz-hero"><img class="a" src="' + A.avatar(o.role, "cast", false) + '" alt=""><img class="b" src="' + A.avatar(o.role, "success", false) + '" alt=""></div>');
    var tx = el('<div class="wz-say"><span class="wz-aim"><i class="wz-bst">' + burst(11, 0.3, "#FFF6E2", "#FFD98A") + '</i><i class="wz-glh"><img src="' + g + '" alt=""></i></span><strong>' + nm.split("").map(function (c) { return "<i>" + c + "</i>"; }).join("") + "</strong><em>" + C.esc(o.sub) + "</em></div>");
    box.appendChild(lines); box.appendChild(tx); box.appendChild(who);
    var a = who.querySelector(".a"), b = who.querySelector(".b"), gl = tx.querySelector(".wz-glh"), aim = tx.querySelector(".wz-aim").getBoundingClientRect(), w = box.getBoundingClientRect().width, GO = 450;
    rays(330, 1500);
    each(lines.children, function (q, j) { go(q, [{ transform: "translateX(-60px) scaleX(.1)", opacity: 0 }, { transform: "none", opacity: 0.85, offset: 0.45 }, { transform: "translateX(90px) scaleX(.5)", opacity: 0 }], 110 + j * 26, 360); });
    go(a, [{ transform: "translateX(-110%) rotate(-12deg)" }, { transform: "translateX(5%) rotate(3deg)", offset: 0.7 }, { transform: "none" }], 40, 230); go(a, [{ opacity: 1 }, { opacity: 0 }], GO + 5, 20, "linear", "forwards"); go(b, [{ opacity: 0 }, { opacity: 1 }], GO - 10, 20, "linear");
    go(b, [{ transform: "scale(.82) translateY(16px) rotate(6deg)" }, { transform: "scale(1.09) translateY(-5px) rotate(-3deg)", offset: 0.5 }, { transform: "none" }], GO - 10, 280);
    var tip = -w * 0.2 + "px, 26%"; // 起手時咒語先在魔杖前面成形
    go(gl, [{ transform: "translate(" + tip + ") scale(0) rotate(-90deg)", opacity: 0 }, { transform: "translate(" + tip + ") scale(.72)", opacity: 1, offset: 0.26 }, { transform: "translate(" + tip + ") scale(.9)", opacity: 1, offset: 0.62 }, { transform: "scale(1.5)", opacity: 1, offset: 0.82 }, { transform: "none", opacity: 1 }], 120, 510, "ease-in-out");
    go(tx.querySelector(".wz-bst"), [{ transform: "scale(0) rotate(-40deg)" }, { transform: "scale(1.25) rotate(6deg)", offset: 0.55 }, { transform: "none" }], GO, 260);
    if (o.fly) go(gl, [{ transform: "none" }, { transform: "scale(1.35) rotate(-10deg)", offset: 0.4 }, { transform: "scale(.9)" }], o.fly - 60, 240, "ease-out", "none");
    each(tx.querySelectorAll("strong i"), function (c, j) { go(c, [{ transform: "translateY(-26px) scale(1.7)", opacity: 0 }, { transform: "translateY(2px) scale(.94)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], GO + 50 + j * 34, 170); });
    go(tx.querySelector("em"), [{ transform: "scale(2) rotate(6deg)", opacity: 0 }, { transform: "scale(.94) rotate(-3deg)", opacity: 1, offset: 0.65 }, { transform: "rotate(-2deg)", opacity: 1 }], GO + 240, 180);
    scraps(tx.querySelector(".wz-aim"), GO, 12, [k[0], "#FFF6E2", "#FFD66B", k[1]]); close(o.until);
    return { x: aim.left + aim.width / 2, y: aim.top + aim.height / 2 };
  }

  // 得分。o：{ role, gain, note, until（紙帶收起的時間） }；回傳「+3」的位置，星星從那裡飛出去
  function score(o) {
    var box = open(["#EFAA2A", "#8F2D12"], "pts", false); if (!box) return null;
    var who = el('<div class="wz-hero"><img class="b" src="' + A.avatar(o.role, "success", false) + '" alt=""></div>'), tx = el('<div class="wz-say"><span class="wz-plus"><i class="wz-bst">' + burst(13, 0.34, "#FFF6E2", "#FFD36A") + "</i><b>+" + o.gain + "<small>分</small></b></span><em>" + C.esc(o.note) + "</em></div>");
    box.appendChild(tx); box.appendChild(who);
    var b = who.querySelector(".b"), big = tx.querySelector(".wz-plus > b"), r = tx.querySelector(".wz-plus").getBoundingClientRect();
    rays(120, o.until);
    go(b, [{ transform: "translateY(90%) rotate(-8deg)" }, { transform: "translateY(-5%) rotate(3deg)", offset: 0.65 }, { transform: "none" }], 90, 300);
    [640, 900].forEach(function (d, i) { go(b, [{ transform: "none" }, { transform: "translateY(-" + (11 - i * 4) + "px) rotate(" + (i ? 2 : -2) + "deg)", offset: 0.45 }, { transform: "none" }], d, 240, "ease-out", "none"); });
    go(tx.querySelector(".wz-bst"), [{ transform: "scale(0) rotate(-50deg)" }, { transform: "scale(1.2) rotate(8deg)", offset: 0.6 }, { transform: "none" }], 360, 260);
    go(big, [{ transform: "scale(3.2) rotate(14deg)", opacity: 0 }, { transform: "scale(.86) rotate(-6deg)", opacity: 1, offset: 0.62 }, { transform: "scale(1.06) rotate(-3deg)", opacity: 1, offset: 0.82 }, { transform: "rotate(-4deg)", opacity: 1 }], 330, 250, "cubic-bezier(.4,0,.5,1)");
    go(tx.querySelector("em"), [{ transform: "scale(1.8)", opacity: 0 }, { transform: "scale(.95)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }], 600, 180);
    scraps(tx.querySelector(".wz-plus"), 480, 28, ["#FFF6E2", "#D6482F", "#FFD66B", "#287A50", "#376BC0"]); shake(0, 5, 485, 200); close(o.until);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  window.MK_ABRACA_SHOW = { hit: hit, cast: cast, score: score, clear: clear, burst: burst, INK: INK, go: go, IM: IM, HIT: HIT };
})();

;
// 出包魔法師：動畫。比對前後兩次的遊戲狀態，看出發生了什麼再播；全部疊在畫面上面、不擋點擊，
// 也不影響同步和倒數。分頁在背景、剛進房、或手機設定「減少動態效果」時就不播飛行和震動。
(function () {
  var C = window.MK_ABRACA_PARTS, A = window.MK_ABRACA_ASSETS, B = window.MK_ABRACA_SHOW, prev = null, layer = null;
  function still() { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || !document.body.animate; }
  function $(id) { return document.getElementById("wz-p-" + id); }
  function box(el) { return el ? el.getBoundingClientRect() : null; }
  function mid(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function put(html, x, y, w) {
    if (!layer || !layer.isConnected) { layer = document.createElement("div"); layer.className = "wz-fxl"; layer.setAttribute("aria-hidden", "true"); document.body.appendChild(layer); }
    var d = document.createElement("div"); d.innerHTML = html; d = d.firstChild;
    d.style.position = "absolute"; d.style.left = x + "px"; d.style.top = y + "px"; if (w) d.style.width = w + "px";
    layer.appendChild(d); return d;
  }
  function run(el, frames, opt) { // 播完自動收掉
    opt.fill = "both"; var an = el.animate(frames, opt);
    an.onfinish = an.oncancel = function () { if (el.parentNode === layer) layer.removeChild(el); };
    return an;
  }
  function nudge(el, frames, opt) { if (el) el.animate(frames, opt); }

  function snap(S) {
    var P = S.party, o = { gid: S.gid, seq: P.last ? P.last.seq : 0, step: P.step, turn: P.turn, round: P.roundNo, roll: P.roll, used: {}, life: {}, secret: P.secret };
    for (var k = 1; k <= 8; k++) o.used[k] = P.used[k];
    P.order.forEach(function (id) { o.life[id] = P.life[id]; });
    return o;
  }
  // 咒語石從施法的人手上翻開、放大，再從魔杖（自己施法時從上面的紙帶）飛向目標，後面拖著幾張淡掉的影子。at：打到人的時間
  var FLY = 340;
  function castStone(k, who, targets, at, from) {
    var row = $(who), rk = row && row.querySelector(".wz-rack"), r = box(rk); if (!r) return;
    var w = 44, x = r.left + r.width / 2 - w / 2, y = r.top + r.height / 2 - 25, s = put(C.stone(k, false, "fly"), x, y, w), T = targets.length ? at - FLY + 60 : 700;
    run(s, [{ transform: "rotateY(90deg) scale(.7)", opacity: 0 }, { transform: "rotateY(0) scale(1.35)", opacity: 1, offset: 0.35 }, { transform: "scale(1.35)", opacity: 1, offset: 0.8 }, { transform: "scale(.5)", opacity: 0 }], { duration: T, easing: "ease-out" });
    var av = row.querySelector(".wz-av"); nudge(av, [{ transform: "none" }, { transform: "translateX(-5px) rotate(-5deg)", offset: 0.45 }, { transform: "translateX(13px) rotate(7deg) scale(1.1)", offset: 0.72 }, { transform: "none" }], { duration: 460, delay: Math.max(0, at - FLY - 300), easing: "ease-in-out" });
    targets.forEach(function (id) {
      var a = box($(id) && $(id).querySelector(".wz-av")), v = box(av); if (!a || !v) return;
      var m = mid(a), o = (from && from()) || { x: v.right + 2, y: v.top + 10 }, up = Math.abs(m.y - o.y) > 150, mx = (o.x + m.x) / 2 + (up ? 46 : 64), my = (o.y + m.y) / 2 - (up ? 0 : 12);
      var p = function (q, z, d) { return "translate(" + (q[0] - 24) + "px," + (q[1] - 24) + "px) scale(" + z + ") rotate(" + d + "deg)"; };
      for (var n = 3; n >= 0; n--) {
        var g = put('<span class="wz-sht' + (n ? " tr" : "") + '">' + C.glyph(k, "fly") + "</span>", 0, 0, 48), op = n ? 0.42 - n * 0.1 : 1;
        run(g, [{ transform: p([o.x, o.y], 0.5, 0), opacity: 0 }, { transform: p([o.x, o.y], 1.25 - n * 0.14, -8), opacity: op, offset: 0.16 }, { transform: p([mx, my], 1.2 - n * 0.16, -16), opacity: op, offset: 0.6 }, { transform: p([m.x, m.y], 1 - n * 0.16, 4), opacity: op, offset: 0.95 }, { transform: p([m.x, m.y], n ? 0.3 : 1.6, 4), opacity: 0 }], { duration: FLY + 20, delay: at - FLY + n * 26, easing: "cubic-bezier(.4,0,.8,.8)" });
      }
      smack(k, id, at);
    });
  }
  // 打中：那個人身上爆出一圈咒語顏色的紙星芒，整列亮一下
  function smack(k, id, at) {
    var row = $(id), a = box(row.querySelector(".wz-av")), r = box(row), m = mid(a);
    var b = put('<span class="wz-smk">' + B.burst(10, 0.28, "#FFF6E2", B.INK[k][0]) + "</span>", m.x - 40, m.y - 40, 80), l = put('<span class="wz-lit" style="height:' + r.height + "px;--k:" + B.INK[k][0] + '"></span>', r.left, r.top, r.width);
    run(b, [{ transform: "scale(0)", opacity: 1 }, { transform: "scale(1.05) rotate(12deg)", opacity: 1, offset: 0.35 }, { transform: "scale(1.25) rotate(22deg)", opacity: 0 }], { duration: 300, delay: at - 10, easing: "ease-out" });
    run(l, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 900, delay: at, easing: "linear" });
  }
  function rollDice(n, who) {
    var r = box($(who)); if (!r) return;
    var d = put(C.dice(n, "fly"), r.left + r.width * .22, r.top + r.height / 2 - 34, 60);
    run(d, [{ transform: "translate(-70px,-46px) rotate(-220deg) scale(.5)", opacity: 0 }, { transform: "translate(6px,4px) rotate(14deg) scale(1.15)", opacity: 1, offset: .42 }, { transform: "none", opacity: 1, offset: .58 }, { transform: "none", opacity: 1, offset: .9 }, { transform: "scale(.8)", opacity: 0 }], { duration: 1150, delay: 120, easing: "ease-out" });
  }
  // 生命增減：少掉的愛心先留著，等咒語打到才掉下來；補回的愛心彈出來
  function hearts(id, from, to, delay) {
    var row = $(id), hp = row && row.querySelectorAll(".wz-hp img"); if (!hp || !hp.length) return;
    for (var i = Math.min(from, to); i < Math.max(from, to); i++) {
      var r = box(hp[i]); if (!r) continue;
      if (to < from) {
        var h = put(C.img(A.url("heart-full"), "fly", 24, 22), r.left, r.top, r.width);
        run(h, [{ transform: "none", opacity: 1 }, { transform: "scale(1.5)", opacity: 1, offset: .25 }, { transform: "translate(" + (i % 2 ? 7 : -7) + "px,26px) rotate(" + (i % 2 ? 50 : -50) + "deg)", opacity: 0 }], { duration: 380, delay: delay + (from - 1 - i) * 60, easing: "ease-in" });
      } else nudge(hp[i], [{ transform: "scale(0)" }, { transform: "scale(1.55)", offset: .6 }, { transform: "none" }], { duration: 340, delay: delay + (i - from) * 60, fill: "backwards", easing: "ease-out" });
    }
    var a = box(hp[hp.length - 1]); // 數字放在愛心右邊，不擋臉上的表情
    var n = put('<span class="wz-num ' + (to < from ? "bad" : "good") + '">' + (to < from ? "−" : "+") + Math.abs(to - from) + "</span>", a.right + 3, a.top - 8);
    run(n, [{ transform: "translateY(8px)", opacity: 0 }, { transform: "none", opacity: 1, offset: .25 }, { transform: "translateY(-4px)", opacity: 1, offset: .75 }, { transform: "translateY(-14px)", opacity: 0 }], { duration: 950, delay: delay, easing: "ease-out" });
    if (to < from) nudge(row.querySelector(".wz-av"), [{ transform: "none" }, { transform: "translateX(-4px) rotate(-3deg)" }, { transform: "translateX(4px) rotate(3deg)" }, { transform: "translateX(-2px)" }, { transform: "none" }], { duration: 300, delay: delay });
  }
  // 出包：紙片爆炸＋短暫震動
  var SCRAP = ["#3B3A38", "#EF751E", "#FFD66B", "#D6482F", "#FFFDF6", "#5b5750"], CLIP = ["polygon(0 20%,70% 0,100% 80%,30% 100%)", "polygon(50% 0,100% 100%,0 80%)", "polygon(10% 0,100% 30%,80% 100%,0 70%)"];
  function boom(id, k) {
    var row = $(id), r = box(row && row.querySelector(".wz-av")); if (!r) return;
    var m = mid(r), b = put(C.img(A.url("burst"), "fly", 130, 119), m.x - 62, m.y - 58, 124);
    run(b, [{ transform: "scale(.2) rotate(-25deg)", opacity: 0 }, { transform: "scale(1.12) rotate(4deg)", opacity: 1, offset: .3 }, { transform: "scale(1)", opacity: 1, offset: .55 }, { transform: "scale(1.15)", opacity: 0 }], { duration: 640, easing: "ease-out" });
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * Math.PI * 2 + Math.random() * .4, d = 46 + Math.random() * 52, z = 7 + Math.random() * 9;
      var p = put('<i class="wz-scrap" style="background:' + SCRAP[i % SCRAP.length] + ";clip-path:" + CLIP[i % 3] + ";-webkit-clip-path:" + CLIP[i % 3] + ";height:" + z + 'px"></i>', m.x - z / 2, m.y - z / 2, z);
      run(p, [{ transform: "none", opacity: 1 }, { transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d * .8 + "px) rotate(" + (Math.random() * 360 - 180) + "deg)", opacity: 1, offset: .6 }, { transform: "translate(" + Math.cos(a) * d * 1.1 + "px," + (Math.sin(a) * d * .8 + 34) + "px) rotate(" + (Math.random() * 540 - 270) + "deg)", opacity: 0 }], { duration: 820, easing: "cubic-bezier(.15,.7,.4,1)" });
    }
    nudge(row, [{ transform: "none" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(2px)" }, { transform: "none" }], { duration: 320 });
    if (k) { var q = box(row.querySelector(".wz-rack")); if (q) { var s = put(C.stone(k, false, "fly no"), q.left + q.width / 2 - 22, q.top + q.height / 2 - 25, 44); run(s, [{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.2)", opacity: 1, offset: .2 }, { transform: "scale(1.15) rotate(-4deg)", opacity: 1, offset: .7 }, { transform: "translateY(34px) rotate(26deg) scale(.9)", opacity: 0 }], { duration: 850, easing: "ease-out" }); } }
  }
  function reveal(me) { // 一輪結束：自己的石頭一顆顆翻開
    var row = $(me), st = row && row.querySelectorAll(".wz-rack .wz-st"); if (!st) return;
    for (var i = 0; i < st.length; i++) nudge(st[i], [{ transform: "rotateY(90deg) scale(.9)" }, { transform: "rotateY(0) scale(1.12)", offset: .7 }, { transform: "none" }], { duration: 320, delay: 120 + i * 70, fill: "backwards", easing: "ease-out" });
  }
  // ── 看出發生了什麼、排好時間（畫面更新前先算好，分數和表情才不會先露出結果）──
  // play：正在演的事。hit＝誰在哪段時間露出「被打中」的表情；pts＝分數還沒加完的人；job＝等畫面更新後要播的動畫
  var play = { hit: {}, cast: {}, pts: {} }, job = null, timers = [];
  function clock() { return window.performance && performance.now ? performance.now() : Date.now(); }
  function later(fn, ms) { timers.push(setTimeout(fn, Math.max(0, ms))); }
  function repaint() { if (window.MK_UI) MK_UI.render(); }
  function stop() { timers.forEach(clearTimeout); timers = []; play = { hit: {}, cast: {}, pts: {} }; job = null; B.clear(); document.documentElement.style.removeProperty("--wz-endwait"); }
  function nameOf(S, id) { var p = (S.players || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : ""; }
  function plan(S) {
    var P = S.party; if (!P || P.kind !== "abraca") { prev = null; return; }
    var now = snap(S), was = prev; prev = now;
    if (was && (was.gid !== now.gid || now.round !== was.round)) stop();
    if (!was || was.gid !== now.gid || now.seq <= was.seq || now.round !== was.round || document.hidden || still()) return;
    var k = 0, who = was.turn, d = {}, hit = [], any = false, t = clock(), me = S.me;
    delete play.hit[who]; // 輪到他出手了，表情以這次的結果為準
    for (var i = 1; i <= 8; i++) if (now.used[i] > was.used[i]) k = i;
    P.order.forEach(function (id) { d[id] = now.life[id] - was.life[id]; if (d[id]) any = true; if (d[id] < 0) hit.push(id); });
    var text = (S.log || []).slice(-3).map(function (l) { return l.text; }), fail = null;
    if (!k) for (i = text.length - 1; i >= 0; i--) if (text[i].indexOf("出包了") > 0) { fail = text[i].match(/沒有 (\d) 號/); break; }
    var rolled = (k === 1 || k === 3 || (fail && fail[1] === "1")) && now.roll, hurt = k ? hit.filter(function (x) { return x !== who; }) : [];
    var at = k ? (rolled ? 560 : 0) + (hurt.length ? 1060 : 700) : fail && d[who] < 0 ? (rolled ? 700 : 260) : 0; // 打到人的時間點
    job = { k: k, who: who, d: d, was: was, now: now, fail: fail, rolled: rolled, hurt: hurt, at: at, any: any };
    hurt.forEach(function (id) { var end = at + (now.life[id] > 0 ? 1300 : 900); play.hit[id] = [t + at, t + end]; later(repaint, at + 4); later(repaint, end + 4); });
    if (k) { play.cast[who] = [t, t + at - (hurt.length ? 240 : 250)]; later(repaint, at - 236); } // 出手前是施法的姿勢，咒語飛出去後變成得意的表情
    if (k && who === me) { var sub = hurt.length ? "打中 " + (hurt.length > 2 ? "其他所有人" : hurt.map(function (id) { return nameOf(S, id); }).join("、")) + "！" : "施放成功！"; job.mine = { spell: k, role: V().roleOf(me), sub: sub, fly: hurt.length ? at - FLY : 0, until: at + (hurt.length ? 560 : 620) }; }
    var free = at + 620; // 可以開始演得分的時間
    if (hurt.indexOf(me) >= 0) { job.hitAt = Math.max(0, at - B.IM); free = job.hitAt + B.HIT - 100; }
    if (now.step === was.step || now.step === "turn" || !P.result) return;
    // 一輪結束：分數先停在加分前，等星星飛到才一分一分往上跳
    var R = P.result, order = P.order.slice(), m = order.indexOf(me), tick = {}, last = 0; if (m > 0) order = order.slice(m).concat(order.slice(0, m));
    var mine = m >= 0 ? R.gain[me] || 0 : 0, until = 820 + mine * 170 + 210 + 600;
    job.score = { at: free, until: until, stars: [] };
    order.forEach(function (id, n) {
      var g = R.gain[id] || 0, own = id === me && mine > 0, go = free + (own ? 820 : mine ? 1330 + n * 70 : 260 + n * 110), dur = own ? 380 : 240, land = [];
      for (var j = 0; j < g; j++) { var s0 = go + j * (own ? 170 : 110); land.push(t + s0 + dur); tick[s0 + dur] = 1; last = Math.max(last, s0 + dur); job.score.stars.push({ id: id, j: j, at: s0, dur: dur, own: own, slot: (P.pts[id] || 0) - g + j }); }
      var show = own ? free + 620 : go - 160; tick[show] = 1; last = Math.max(last, show); play.pts[id] = { from: (P.pts[id] || 0) - g, land: land, show: t + show };
    });
    Object.keys(tick).forEach(function (x) { later(repaint, Number(x) + 3); });
    var end = Math.max(last + 350, mine ? free + until + 260 : 0); later(function () { play.pts = {}; repaint(); }, end);
    if (S.status === "ended") document.documentElement.style.setProperty("--wz-endwait", (end + 350) + "ms"); // 結算頁等得分演完再出現
  }
  // 得分的星星：從「+3」飛進那個人的分數條
  function starFly(q, from) {
    var li = document.getElementById("wz-g-" + q.id), sl = li && li.querySelectorAll(".wz-star i")[q.slot], a = box(sl), g = from || (li && mid(box(li.querySelector("strong")))); if (!g) return;
    if (!a || !a.width) return; var to = mid(a), big = q.own ? 2.5 : 1.3, x = q.own ? Math.max(g.x, to.x) + 46 - q.j * 16 : (g.x + to.x) / 2, y = q.own ? g.y + (to.y - g.y) * 0.42 : Math.min(g.y, to.y) - 16;
    var s = put('<i class="wz-fst">' + B.burst(5, 0.25, "#FFF6E2", "#F4B63A") + "</i>", 0, 0, 18), p = function (px, py, z, r) { return "translate(" + (px - 9) + "px," + (py - 9) + "px) scale(" + z + ") rotate(" + r + "deg)"; };
    run(s, [{ transform: p(g.x, g.y, 0.5, 0), opacity: 0 }, { transform: p(g.x + 6, g.y + 6, big, 40), opacity: 1, offset: 0.18 }, { transform: p(x, y, big * 0.85, 170), opacity: 1, offset: 0.58 }, { transform: p(to.x, to.y, 1, 360), opacity: 1, offset: 0.97 }, { transform: p(to.x, to.y, 1, 360), opacity: 0 }], { duration: q.dur, easing: "cubic-bezier(.35,0,.7,1)" });
    later(function () {
      var l = document.getElementById("wz-g-" + q.id), e = l && l.querySelectorAll(".wz-star i")[q.slot], n = $(q.id) && $(q.id).querySelector(".wz-pt b");
      nudge(e, [{ transform: "none" }, { transform: "scale(2)", offset: 0.3 }, { transform: "none" }], { duration: 260 }); nudge(n, [{ transform: "none" }, { transform: "scale(1.7)", offset: 0.4 }, { transform: "none" }], { duration: 240 });
    }, q.dur + 6);
  }
  function scoreShow(S, q) {
    var P = S.party, R = P && P.result; if (!R) return;
    var g = R.gain[S.me] || 0, from = null;
    if (g) {
      var mine = R.who === S.me, dead = (R.dead || []).map(function (id) { return nameOf(S, id); }).join("、"), base = R.why === "empty" || mine ? 3 : 1;
      from = B.score({ role: V().roleOf(S.me), gain: g, until: q.until, note: (R.why === "empty" ? "用完咒語石" : mine ? "打倒 " + dead : "存活") + (g > base ? "＋秘密石" : "") + "！" });
    }
    q.stars.forEach(function (s) { later(function () { starFly(s, s.own ? from : null); }, s.at - q.at); });
  }
  function V() { return window.MK_ABRACA; }
  function update(S) {
    var j = job; job = null; if (!j) return;
    var P = S.party, now = j.now, was = j.was;
    if (now.step === "over") A.preloadBig(S.code);
    var from = j.mine ? B.cast(j.mine) : null;
    if (j.k) castStone(j.k, j.who, j.hurt, j.at, from && function () { return from; });
    else if (j.fail && j.d[j.who] < 0) boom(j.who, Number(j.fail[1]));
    if (j.rolled) rollDice(now.roll, j.who);
    if (j.any) P.order.forEach(function (id) { if (j.d[id]) hearts(id, was.life[id], now.life[id], j.at); });
    if (now.step !== was.step && now.step !== "turn") reveal(S.me);
    if (j.hitAt != null) { var o = { spell: j.k, role: V().roleOf(S.me), from: nameOf(S, j.who), before: was.life[S.me], lose: was.life[S.me] - now.life[S.me], max: 6, dead: now.life[S.me] <= 0 }; later(function () { B.hit(o); }, j.hitAt); }
    if (j.score) later(function () { scoreShow(S, j.score); }, j.score.at);
  }
  window.MK_ABRACA_FX = {
    plan: plan, update: update, reset: function () { prev = null; stop(); if (layer) { layer.remove(); layer = null; } },
    mood: function (id) { var t = clock(), on = function (h) { return !!h && t >= h[0] && t < h[1]; }; return on(play.hit[id]) ? "hit" : on(play.cast[id]) ? "cast" : ""; },
    pts: function (id, real) { var p = play.pts[id], t = clock(); return p ? p.from + p.land.filter(function (x) { return t >= x; }).length : real; },
    shown: function (id) { var p = play.pts[id]; return !p || clock() >= p.show; },
  };
})();

;
// 出包魔法師：整頁畫面（開場標題、遊戲中、一輪結束、遊戲結束）。
// 只負責呈現：規則、同步、計時都在 tabletop.js／host.js；這裡讀到什麼就畫什麼。
(function () {
  var C = window.MK_ABRACA_PARTS, A = window.MK_ABRACA_ASSETS, esc = C.esc;
  var V = (window.MK_VIEWS = window.MK_VIEWS || {});
  function U() { return window.MK_UI; }
  function S() { return U().S(); }
  function FX() { return window.MK_ABRACA_FX; }
  var sheet = null, sent = null; // sheet：打開的說明（"spells"、"log"）；sent：剛送出的咒語（等主機回應前先擋住重複點）

  // ── 座位 ──
  function seatOf(P, id) { return P.order.indexOf(id); }
  // 從自己開始、照輪流的順序往下排：第二位是下一位（左鄰），最後一位是上一位（右鄰）
  function seatsFromMe(P, me) { var i = seatOf(P, me); return i < 0 ? P.order.slice() : P.order.slice(i).concat(P.order.slice(0, i)); }
  function nextTo(P, id, k) { var n = P.order.length; return P.order[(((seatOf(P, id) + k) % n) + n) % n]; }
  function neighborTag(P, me, id) {
    if (id === me) return ["你", ""];
    if (seatOf(P, me) < 0) return ["", ""];
    var L = nextTo(P, me, 1) === id, R = nextTo(P, me, -1) === id;
    return L && R ? ["左右鄰", "兩人局：他是你的左鄰，也是右鄰"] : L ? ["左鄰", "左鄰（你的下一位）"] : R ? ["右鄰", "右鄰（你的上一位）"] : ["", ""];
  }
  function playerOf(id) { return (S().players || []).filter(function (p) { return p.id === id; })[0]; }
  // 這個人是哪個角色：照加入房間的順序對到這個房間的角色表，從開場到再玩一次都是同一位
  function roleOf(id) {
    var a = MK_AV.of(id); if (a) return a.indexOf("ab-") === 0 ? Number(a.slice(3)) : a; // 玩家自己選的頭像：這款遊戲的角色有表情，別款遊戲的用圓形頭像
    var ps = S().players || [], i = -1, L = A.lineup(S().code);
    for (var k = 0; k < ps.length; k++) if (ps[k].id === id) i = k;
    if (i < 0 && S().party && S().party.order) i = S().party.order.indexOf(id);
    return L[(i < 0 ? 0 : i) % L.length];
  }
  function nameOf(id) { var p = playerOf(id); return p ? p.name : (S().party && S().party.names && S().party.names[id]) || "?"; }

  // ── 從遊戲狀態看出剛剛發生的事（不改主機送來的資料格式）──
  function ended(P) { return P.step === "roundEnd" || P.step === "over"; }
  function boomer(P) { // 剛剛出包的人（只看最新一筆事件，下一件事發生就恢復平常表情）
    if (P.step !== "turn" || !P.last) return null;
    var id = nextTo(P, P.turn, -1);
    return P.last.text.indexOf(nameOf(id) + " 宣告「") === 0 && P.last.text.indexOf("出包了") > 0 ? id : null;
  }
  function moodOf(P, id) {
    if (P.life[id] <= 0) return "down";
    if (ended(P)) return P.result && (P.result.why === "self" ? false : P.result.who === id) ? "success" : "idle";
    if (boomer(P) === id) return "fail";
    return P.turn === id && P.casts > 0 ? "success" : "idle";
  }
  // 推理用的數量：共計、已用、你看不到的（自己看得到的＝別人面前的＋自己偷看過的秘密石）
  function counts(P, me) {
    var seen = {}, out = [null], k;
    for (k = 1; k <= 8; k++) seen[k] = 0;
    P.order.forEach(function (id) { if (id !== me) P.racks[id].forEach(function (x) { if (x) seen[x]++; }); });
    (P.myOwls || []).forEach(function (x) { seen[x]++; });
    for (k = 1; k <= 8; k++) out.push({ total: k, used: P.used[k], left: Math.max(0, k - P.used[k] - seen[k]) });
    return out;
  }

  // ── 各區塊 ──
  var SPK = '<svg class="wz-spk" viewBox="0 0 24 20" aria-hidden="true"><path d="M2 7h4l6-5v16l-6-5H2z" fill="currentColor"/><path d="M15 6.5a5 5 0 0 1 0 7M18 3.5a9.5 9.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  // 亮版／暗版：每支手機自己選，記在這支手機裡
  var MOON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.8 1.8a8.4 8.4 0 1 0 5.4 11.3A7.3 7.3 0 0 1 12.8 1.8z" fill="currentColor"/></svg>', SUN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0l1.8 3.4L15.4 2l-.1 3.9 3.9.6-2.6 2.9 2.6 2.9-3.9.6.1 3.9-3.6-1.4L10 20l-1.8-4.6-3.6 1.4.1-3.9-3.9-.6 2.6-2.9L.8 6.5l3.9-.6L4.6 2l3.6 1.4z" fill="currentColor"/></svg>';
  var dark = true; try { dark = localStorage.getItem("mk_wz_dark") !== "0"; } catch (e) {} // 預設暗版，自己換成亮版的人照舊
  function barColor() { return dark ? "#0B1122" : "#103D3D"; }
  function paintTheme() { document.documentElement.classList.toggle("wz-dark", dark); }
  A.dark = dark;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-wz="night"]'), m = document.querySelector('meta[name="theme-color"]'); if (!b) return;
    A.dark = dark = !dark; try { localStorage.setItem("mk_wz_dark", dark ? "1" : "0"); } catch (x) {}
    if (m) m.setAttribute("content", barColor()); U().render();
  });
  function topBar() {
    var u = U().state();
    return '<div class="wz-bar"><div class="wz-in">' + U().logoMini() + '<button class="wz-vol wz-night" data-wz="night" aria-pressed="' + dark + '" aria-label="' + (dark ? "換成亮版" : "換成暗版") + '">' + (dark ? SUN : MOON) + '</button><button class="wz-vol" data-a="volToggle" aria-label="音量">' + SPK + '<span data-vol-label>' + Math.round(u.vol * 100) + '%</span></button><i></i><span class="wz-room">房號 ' + esc(S().code) + "</span></div></div>";
  }
  function head(P) {
    return '<div class="wz-top"><div class="wz-head"><h1>出包魔法師</h1><button class="wz-btn wz-rule" data-a="rulesToggle">規則</button><span class="wz-round">第 <b>' + P.roundNo + "</b> 輪</span></div>" +
      '<div class="wz-info"><span>石堆 <b>' + P.pile + "</b> 顆</span><i></i><span>秘密石 <b>" + P.secret + "</b> 顆</span><i class=\"wz-d2\"></i><span class=\"wz-r2\">第 <b>" + P.roundNo + "</b> 輪</span><i class=\"wz-r2\"></i><span>先得 <b>" + P.goal + "</b> 分獲勝</span></div></div>";
  }
  function turnBanner(P, mine) {
    var s = S(), t = "", right = "", over = ended(P);
    if (P.step === "over") t = "遊戲結束";
    else if (over) t = "第 " + P.roundNo + " 輪結束";
    else if (mine) t = P.casts ? "繼續宣告 " + P.chain + " 號以上" : "輪到你，宣告一個咒語";
    else t = "輪到 <span>" + esc(nameOf(P.turn)) + "</span>";
    if (!mine && !over && P.chain) right += '<span class="wz-chain">已宣告' + C.stone(P.chain, true) + "</span>";
    if (s.timerEndsAt) {
      var st = s.timerStartsAt || s.now, total = Math.max(1, s.timerEndsAt - st), left = Math.max(0, Math.ceil((s.timerEndsAt - U().now()) / 1000));
      right += '<span class="wz-sec-t">' + (over ? "<small>下一輪</small>" : "") + '<b data-left="' + s.timerEndsAt + '">' + left + "</b>秒</span>";
      var bar = '<div class="wz-time"><i data-ends="' + s.timerEndsAt + '" data-total="' + total + '"></i></div>';
    }
    return '<div class="wz-turn' + (mine ? " mine" : "") + (over ? " over" : "") + '"><div class="wz-tl"><div class="wz-t"><strong>' + t + "</strong>" + right + "</div>" + (bar || "") + "</div>" +
      (mine && P.casts ? '<button class="wz-btn wz-stop" data-a="x.stop">結束施放</button>' : "") + "</div>";
  }
  function eventLine(P) {
    var tx = P.last ? P.last.text : "", roll = P.roll && tx.indexOf("擲骰") >= 0;
    // 愛心就在下面，這裡寫短一點（對局紀錄仍是完整句子）；一行放不下的長句子，字小一點，盡量還是一行
    tx = tx.replace(/失去 (\d+) 點生命/g, "失去 $1 點").replace("……", "…");
    var w = 0; for (var i = 0; i < tx.length; i++) w += tx.charCodeAt(i) > 255 ? 1 : .56;
    return '<div class="wz-ev' + (w > 25 ? " sm" : "") + '" aria-live="polite">' + (roll ? C.dice(P.roll) : "") + "<span>" + esc(tx).replace(/「[^」]{1,8}」/g, "<u>$&</u>") + "</span></div>";
  }
  function players(P, me) {
    var over = ended(P), R = over ? P.result : null;
    return '<ol class="wz-ps">' + seatsFromMe(P, me).map(function (id) {
      var p = playerOf(id), tg = neighborTag(P, me, id);
      return C.playerRow({ id: id, i: roleOf(id), name: nameOf(id), mood: FX().mood(id) || moodOf(P, id), tag: tg[0], tagHint: tg[1], off: !p || p.left ? "已離開" : p.connected ? "" : "離線",
        me: id === me, turn: P.step === "turn" && P.turn === id, down: P.life[id] <= 0, life: P.life[id], max: 6, rack: P.racks[id], empty: over ? "用完咒語石" : "", pts: FX().pts(id, P.pts[id] || 0), goal: P.goal, owls: P.owlN[id], gain: R ? R.gain[id] || 0 : null, later: !FX().shown(id) });
    }).join("") + "</ol>";
  }
  function book(P, me, mine) {
    var cnt = counts(P, me), owls = P.myOwls || [];
    var busy = sent && sent.seq === (P.last ? P.last.seq : 0) && Date.now() - sent.at < 1500 ? sent.k : 0;
    var h = '<section class="wz-book"><div class="wz-bh"><h2>' + (mine ? "選擇咒語" : "咒語一覽") + '</h2><button class="wz-btn small wz-fx" data-a="x.sheet" data-v="spells">效果</button>' +
      (owls.length ? '<span class="wz-my" aria-label="你查看過的秘密石">' + owls.map(function (k) { return C.secret(k); }).join("") + "</span>" : "") + '<span class="wz-lg">共計／已用／看不到</span></div><div class="wz-grid">';
    h += P.spells.map(function (s, i) {
      var k = i + 1, c = cnt[k], lock = P.chain && k < P.chain;
      return C.spellButton({ k: k, n: s.n, total: c.total, used: c.used, left: c.left, state: !P.casts || !lock ? (mine && !busy ? "on" : "wait") : "lock", sent: busy === k });
    }).join("");
    return h + "</div></section>";
  }
  // 一輪結束：誰得幾分、為什麼，並翻開大家偷看過的秘密石
  function roundResult(P) {
    var R = P.result;
    if (!R) return "";
    // 造成這一輪結束的那個咒語（最新一筆是結果，前一筆才是經過）
    var lg = S().log || [], at = lg.length - 1; while (at > 0 && P.last && lg[at].text !== P.last.text) at--;
    var how = at > 0 && /施放「|宣告「|時間到/.test(lg[at - 1].text) ? lg[at - 1].text : "";
    var why = function (id) {
      var dead = (R.dead || []).indexOf(id) >= 0, t;
      if (R.why === "kill") t = id === R.who ? "打倒對手" : dead ? "倒下" : "存活";
      else if (R.why === "self") t = id === R.who ? "被自己的魔法反噬" : "存活";
      else t = id === R.who ? "用完咒語石" : "本輪未得分";
      var base = R.why === "empty" ? 3 : id === R.who ? 3 : 1;
      return t + (R.gain[id] > base ? "＋秘密石" : "");
    };
    return '<section class="wz-book wz-res"><div class="wz-bh"><h2>本輪得分</h2><span class="wz-lg">每輪最多 3 分</span></div>' + (how ? '<p class="wz-how">' + (P.roll && how.indexOf("擲骰") >= 0 ? C.dice(P.roll) : "") + "<span>" + esc(how) + "</span></p>" : "") + "<ul>" + seatsFromMe(P, S().me).map(function (id) {
      var o = (R.owls && R.owls[id]) || [], g = R.gain[id] || 0, all = P.pts[id] || 0, n = FX().pts(id, all), me = id === S().me, ok = FX().shown(id), st = "";
      for (var i = 0; i < P.goal; i++) st += '<i class="' + (i < all - g ? "on" : i < n ? "on new" : "") + '"></i>'; // 分數條：一分一顆星
      return '<li id="wz-g-' + esc(id) + '" class="' + (g ? "" : "zero") + (me ? " me" : "") + '"><div class="wz-ln"><b>' + esc(nameOf(id)) + "</b><span>" + why(id) + "</span></div>" +
        '<div class="wz-star" role="img" aria-label="' + all + " 分，" + P.goal + ' 分獲勝">' + st + (me ? '<em class="' + (n < all ? "later" : "") + '">' + (all < P.goal ? "還差 " + (P.goal - all) + " 分" : "達到 " + P.goal + " 分") + "</em>" : "") + (o.length ? "<span>" + o.map(function (k) { return C.secret(k); }).join("") + "</span>" : "") + '</div><strong class="' + (ok ? "" : "later") + '">+' + g + "</strong></li>";
    }).join("") + "</ul></section>";
  }
  function foot() {
    var s = S(), host = s.hostId === s.me && s.status === "playing";
    return '<div class="wz-foot"><button data-a="x.sheet" data-v="log"><svg viewBox="0 0 10 12" aria-hidden="true"><path d="M1 0l9 6-9 6z" fill="currentColor"/></svg>對局紀錄</button><span></span>' + (host ? '<button data-a="abort">結束本局</button><i></i>' : "") + '<button data-a="leave">離開房間</button></div>';
  }

  // ── 說明、紀錄、確認視窗 ──
  function spellList(P) {
    var R = (window.MK_RULES || {}).abraca, rows = P ? P.spells.map(function (s) { return [s.n, s.d]; }) : ((R && R.extra) || ["", []])[1].map(function (r) { return [r[0].replace(/^\d\s*/, ""), r[1]]; });
    return '<ul class="wz-spl">' + rows.map(function (r, i) { return "<li>" + C.stone(i + 1, false) + C.glyph(i + 1) + "<div><b>" + esc(r[0]) + "</b><p>" + esc(r[1]) + "</p></div></li>"; }).join("") + "</ul>";
  }
  function rulesBody(P) {
    var R = (window.MK_RULES || {}).abraca || {}, li = function (x) { return "<li>" + esc(x) + "</li>"; };
    return (R.how ? "<h3>遊戲流程</h3><ol>" + R.how.map(li).join("") + "</ol>" : "") + "<h3>八種咒語</h3>" + spellList(P) + (R.win ? "<h3>勝利條件</h3><ul>" + R.win.map(li).join("") + "</ul>" : "") + (R.tips ? "<h3>補充說明</h3><ul>" + R.tips.map(li).join("") + "</ul>" : "");
  }
  function overlays(P) {
    var u = U().state(), s = S(), h = "";
    if (u.rulesOpen) h += C.sheet("出包魔法師規則", rulesBody(P), "rulesToggle");
    else if (u.volOpen) h += C.sheet("音量", U().volControl() + (u.soundHelp ? U().soundHelpBox() : ""), "volToggle", "low");
    else if (sheet === "spells") h += C.sheet("咒語效果", spellList(P) + '<p class="wz-note">打倒對手 +3・其他存活玩家各 +1・一次用完咒語石 +3。有得分時，每顆查看過的秘密石額外 +1 分，每輪最多 3 分。</p>', "x.close");
    else if (sheet === "log") h += C.sheet("對局紀錄", '<div class="wz-log">' + s.log.slice().reverse().map(function (l) { return "<div>" + esc(l.text) + "</div>"; }).join("") + "</div>", "x.close");
    if (u.leaveAsk && s.status === "playing") {
      var ab = u.leaveAsk === "abort";
      h += '<div class="wz-ov mid"><button class="wz-back" data-a="leaveNo" aria-label="關閉"></button><section class="wz-sheet ask" role="alertdialog" aria-label="確認"><h2>' + (ab ? "結束本局？" : "離開房間？") + "</h2><p>" +
        (ab ? "所有玩家將返回房間，本局不計分。" : "使用同一台裝置輸入房號 " + esc(s.code) + "，即可返回本局。") + '</p><div class="wz-2"><button class="wz-btn" data-a="leaveNo">取消</button><button class="wz-btn danger" data-a="' + (ab ? "abortYes" : "leaveYes") + '">' + (ab ? "結束" : "離開") + "</button></div></section></div>";
    }
    return h;
  }
  function gameOver(P) {
    var s = S(), top = Math.max.apply(null, P.order.map(function (id) { return P.pts[id] || 0; }));
    var wins = P.final ? P.order.filter(function (id) { return P.pts[id] === top; }) : [s.winnerId].filter(function (id) { return seatOf(P, id) >= 0; });
    var rank = P.order.slice().sort(function (a, b) { return P.pts[b] - P.pts[a]; });
    var h = '<div class="wz-end"><div class="wz-endin"><div class="wz-win n' + wins.length + '">' + wins.map(function (id) { return C.avatar(roleOf(id), "success", false); }).join("") + C.img(A.url("rosette"), "wz-ros", 60, 78) + "</div>" +
      '<h2 class="wz-wn' + (wins.map(nameOf).join("、").length > 7 ? " long" : "") + '">' + esc(wins.map(nameOf).join("、")) + "</h2><p>" + (wins.length > 1 ? "平手" : "獲勝") + '</p><ol class="wz-rank">' +
      rank.map(function (id) { var no = 1 + rank.filter(function (x) { return P.pts[x] > P.pts[id]; }).length; return '<li><em>' + no + "</em>" + C.avatar(roleOf(id), wins.indexOf(id) >= 0 ? "success" : P.life[id] <= 0 ? "down" : "idle", true) + "<span>" + esc(nameOf(id)) + "</span><b>" + (P.pts[id] || 0) + " 分</b></li>"; }).join("") + "</ol>";
    if (s.hostId === s.me) h += '<div class="wz-endb"><button class="wz-btn main" data-a="again">再玩一局</button><button class="wz-btn" data-a="restart">返回房間</button></div>';
    else h += '<p class="wz-wait">等待房主選擇</p>';
    return h + "</div></div>";
  }

  V.abraca = {
    skin: "wz-on", get theme() { return barColor(); }, full: function () { return true; },
    preload: function () { A.preload(S().code, S().me ? roleOf(S().me) : null); },
    assets: function () { return A.list(S().code, S().me ? roleOf(S().me) : null); },
    reset: function () { sheet = null; sent = null; if (window.MK_ABRACA_FX) MK_ABRACA_FX.reset(); },
    // 遊戲中、一輪結束、遊戲結束
    settlement: function (v) { return { ...v, status: "playing", party: { ...v.party, step: "roundEnd" } }; },
    view: function () {
      paintTheme(); FX().plan(S()); // 先看出發生了什麼，下面畫的分數和表情才對得上動畫
      var P = S().party, me = S().me, mine = P.step === "turn" && P.turn === me, over = ended(P);
      var h = '<div class="wz n' + P.order.length + (mine ? " mine" : "") + (over ? " rest" : "") + '">' + topBar() + head(P) + '<div class="wz-now">' + turnBanner(P, mine) + eventLine(P) + "</div>" + players(P, me) + (over ? roundResult(P) : book(P, me, mine)) + foot() + "</div>";
      h += overlays(P);
      if (S().status === "ended") h += gameOver(P);
      return h;
    },
    // 開場標題：大家按「準備好了」的那一頁（流程和其他遊戲相同）
    intro: function () {
      paintTheme();
      var s = S(), I = s.intro || { ready: [] }, R = (window.MK_RULES || {}).abraca || {}, P = s.party, isHost = s.hostId === s.me, u = U().state();
      var ready = I.ready.indexOf(s.me) >= 0, left = Math.max(0, Math.ceil((s.timerEndsAt - U().now()) / 1000));
      var ord = P && P.order ? P.order : s.players.map(function (p) { return p.id; });
      var h = '<div class="wz wz-intro">' + topBar() + '<div class="wz-cast n' + ord.length + '">' + ord.map(function (id) { return C.avatar(roleOf(id), I.ready.indexOf(id) >= 0 ? "success" : "idle", false); }).join("") + "</div>";
      h += "<h1>出包魔法師</h1><p class=\"wz-it\">" + esc(R.intro || I.sub || "") + "</p>";
      if (R.win && R.win.length) h += '<div class="wz-iw"><b>勝利條件</b>' + esc(R.win[0]) + "</div>";
      h += '<div class="wz-ic"><b data-left="' + s.timerEndsAt + '">' + left + "</b>秒後開始</div>";
      h += '<ul class="wz-rd">' + ord.map(function (id) { var p = playerOf(id), ok = I.ready.indexOf(id) >= 0; return '<li class="' + (ok ? "ok" : "") + (p && p.connected ? "" : " off") + '">' + esc(nameOf(id)) + (ok ? "<i>已準備</i>" : p && p.connected ? "" : "<i>離線</i>") + "</li>"; }).join("") + "</ul>";
      h += '<button class="wz-btn main" data-a="introReady"' + (ready ? " disabled" : "") + ">" + (ready ? "等待其他玩家" : "準備") + '</button><p class="wz-note">全員準備完成即提前開始。</p>';
      h += '<div class="wz-foot"><span></span>' + (isHost ? '<button data-a="introGo">立即開始</button><i></i><button data-a="abortYes">返回房間</button>' : '<button data-a="leave">離開房間</button>') + "</div></div>";
      if (u.volOpen) h += C.sheet("音量", U().volControl() + (u.soundHelp ? U().soundHelpBox() : ""), "volToggle", "low");
      return h;
    },
    after: function () { if (window.MK_ABRACA_FX) MK_ABRACA_FX.update(S()); },
    click: function (a, v) {
      var P = S().party;
      if (a === "cast") {
        sent = { k: Number(v), seq: P.last ? P.last.seq : 0, at: Date.now() };
        U().send("cast", { n: Number(v) });
        setTimeout(function () { if (sent && Date.now() - sent.at >= 1500) { sent = null; U().render(); } }, 1550); // 主機沒回應就恢復，可以再按
        return U().render();
      }
      if (a === "stop") return U().send("stop");
      if (a === "sheet") { sheet = v; return U().render(); }
      if (a === "close") { sheet = null; return U().render(); }
    },
  };
  window.MK_ABRACA = { counts: counts, seatsFromMe: seatsFromMe, neighborTag: neighborTag, moodOf: moodOf, roleOf: roleOf };
  // 舊版 iOS 沒有 dvh：自己量可視高度，網址列收起、展開時跟著變
  if (!(window.CSS && CSS.supports && CSS.supports("height", "100dvh"))) {
    var setVh = function () { document.documentElement.style.setProperty("--wz-vh", window.innerHeight + "px"); };
    setVh(); window.addEventListener("resize", setVh);
  }
})();

