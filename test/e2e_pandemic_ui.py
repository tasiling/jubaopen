"""瘟疫危機每個狀態的版面檢查和截圖：手機、電腦各種尺寸。畫面資料都由正式引擎產生（只擺局面，不改規則）。
先執行：python3 build.py …（同其他 e2e）→ bun test/fakefb.js 8800 /tmp/mk2dist，再 python3 test/e2e_pandemic_ui.py 截圖資料夾
環境變數：BASE 測試站網址、SIZES=375x812,1280x800、STATES=act,wait（只跑這些開頭的狀態）、DPR=2
檢查：左右不能捲、字至少 13px、按鈕至少 44px 高、區塊間隔至少 12px、文字和按鈕沒有被切掉或互相蓋住、地圖上的名稱沒有互相蓋住、手機每個狀態的主要按鈕在第一個畫面裡；最後列出手機每個狀態的頁面長度"""
import json, os, pathlib, sys, time, urllib.request
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去
BASE = os.environ.get("BASE", "http://localhost:8800"); OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/pdui"); OUT.mkdir(parents=True, exist_ok=True)
SIZES = [tuple(map(int, s.split("x"))) for s in os.environ.get("SIZES", "375x812,390x844,412x915,1280x800,1440x900").split(",")]
ONLY = [x for x in os.environ.get("STATES", "").split(",") if x]; DPR = float(os.environ.get("DPR", "1"))
fails, errs, lens = [], [], {}
def check(c, label):
    if not c: print("✘ " + label, flush=True); fails.append(label)

# 擺局面：p[0] 是真人，其他三位是假的玩家；roles 裡寫（角色、誰操作、在哪裡、手牌、存放的事件卡）
HEAD = """const p = r.players.map(q => q.id), ev = Object.keys({ airlift: 1, forecast: 1, grant: 1, quiet: 1, resilient: 1 }), K = k => ({ id: (ev.includes(k) ? 'v' : 'c') + k, t: ev.includes(k) ? 'event' : 'city', c: k }); r.clearTimer(); r.laters = [];
  const roles = (L) => { ms.roles = L.map((x, i) => ({ i, r: x[0], owner: p[x[1]], pos: x[2], hand: x[3].split(' ').filter(Boolean).map(K), stored: x[4] ? K(x[4]) : null })); };
  const cubes = (s) => { Object.keys(ms.cubes).forEach(k => { ms.cubes[k] = { B: 0, Y: 0, K: 0, R: 0 }; }); ms.supply = { B: 24, Y: 24, K: 24, R: 24 }; s.split(' ').filter(Boolean).forEach(t => { const [k, v] = t.split(':'); v.split('').forEach(c => { ms.cubes[k][c]++; ms.supply[c]--; }); }); };
  const all = Object.keys(ms.cubes), say = t => M.pandemic.say(r, t);
  ms.cured = { B: 0, Y: 0, K: 0, R: 1 }; ms.stations = ['atlanta', 'london']; ms.outbreaks = 2; ms.rate = 2; ms.quiet = false; ms.turn = 0; ms.left = 4; ms.step = 'act'; ms.need = null; ms.resume = null; ms.opsUsed = false; ms.turnNo = 3; ms.win = undefined; ms.lose = null; delete ms.fcBack; delete ms.fcNeed; delete ms.fcN; r.log = [];
  ms.idis = ['tokyo', 'lima', 'cairo', 'delhi', 'paris', 'manila', 'lagos', 'chicago', 'moscow', 'santiago', 'seoul']; ms.lastInfect = ['lagos', 'chicago']; ms.ideck = all.filter(k => !ms.idis.includes(k)); ms.pdis = [K('quiet'), K('grant')];
  ms.pdeck = []; for (let i = 0; i < 33; i++) ms.pdeck.push({ id: 'q' + i, t: 'city', c: all[(i * 7) % 48] }); [3, 12, 24].forEach((n, i) => { ms.pdeck[n] = { id: 'e' + i, t: 'epi' }; });
  cubes('chicago:BB atlanta:BB newyork:B paris:BBB london:B lima:YY lagos:YYY saopaulo:Y bogota:Y cairo:KK delhi:KKK istanbul:K riyadh:K tokyo:RR manila:RRR seoul:R bangkok:R hongkong:R');
  roles([['medic', 0, 'atlanta', 'newyork saopaulo cairo atlanta quiet'], ['dispatcher', 1, 'london', 'london paris'], ['scientist', 2, 'atlanta', 'lima santiago miami bogota'], ['ops', 3, 'delhi', 'tokyo osaka airlift']]);
  say('科學家 在利馬治療了 1 個黃色方塊'); say('感染：拉哥斯、芝加哥'); r.setTimer(277000, 'p_turn');
"""
def J(js=""): return HEAD + js
def city(k): return lambda q: q.evaluate("k => MK_VIEWS.pandemic.click('city', k)", k)
def click(*ids):
    def go(q):
        for i in ids: q.click("#" + i); q.wait_for_timeout(120)
    return go
def V(a, v=None): return lambda q: q.evaluate("([a, v]) => MK_VIEWS.pandemic.click(a, v == null ? undefined : v)", [a, v])
def seq(*f):
    def go(q):
        for x in f: x(q); q.wait_for_timeout(150)
    return go
CROWD = "cubes('sf:B chicago:BB montreal:B newyork:BBB washington:B atlanta:BYK london:BBB madrid:B paris:BBBKK essen:B milan:BBB stpetersburg:B la:YY mexico:YYB miami:YYY bogota:Y lima:YY santiago:Y buenosaires:YY saopaulo:YY lagos:YYY johannesburg:YY khartoum:YYKK algiers:KKK cairo:K istanbul:KKKBB moscow:K baghdad:KKK riyadh:K tehran:K karachi:KK delhi:K mumbai:K kolkata:K beijing:R seoul:RR tokyo:RR shanghai:RRR hongkong:RR taipei:RRR osaka:R bangkok:RR manila:R hcmc:R jakarta:RRR sydney:R'); ms.stations = ['atlanta', 'london', 'cairo', 'tokyo', 'lima', 'delhi'];"
DISC = "ms.roles[0].hand = ['newyork','saopaulo','cairo','atlanta','quiet','buenosaires','johannesburg','hcmc','airlift'].map(K); ms.step = 'discard'; ms.need = 0; ms.resume = 'infect'; r.setTimer(83000, 'p_discard');"
WAIT = "ms.turn = 1; ms.left = 3; say('調度員 移動到倫敦');"
# 抽牌和感染：真的讓引擎結束行動，前面的步驟由牌堆頂端決定
def TURN(cards, inf, extra="", bottom=""): return "ms.pdeck.push(%s); %s; ms.ideck = ms.ideck.filter(k => ![%s].includes(k)); %s ms.ideck.push(%s);" % (", ".join(cards), extra, ", ".join(inf + ([bottom] if bottom else [])), "ms.ideck.unshift(%s);" % bottom if bottom else "", ", ".join(reversed(inf)))
END = "M.pandemic.act(r, p[0], 'end', {});"
STATES = [
    # 名稱、擺局面、之後在畫面上做的事、手機第一個畫面裡一定要看得到的東西（selector）
    ("act-01輪到我", "", None, [".pdx-map", ".pdx-role.main .pdx-card", "#pdx-move", "#pdx-end"]),
    ("act-02手牌七張", "ms.turn = 0; roles([['dispatcher', 0, 'istanbul', 'buenosaires johannesburg stpetersburg hcmc kolkata forecast moscow'], ['medic', 1, 'delhi', 'paris'], ['quarantine', 2, 'paris', '']]);", None, [".pdx-map", ".pdx-role.main .pdx-card", "#pdx-move", "#pdx-end"]),
    ("act-03點城市", "", city("newyork"), [".pdx-map", "#pdx-go-direct_cnewyork", ".pdx-pa .pdx-ci"]),
    ("act-04點城市很多方式", "ms.stations = ['atlanta', 'chicago']; roles([['dispatcher', 0, 'atlanta', 'atlanta chicago'], ['medic', 0, 'chicago', 'paris'], ['ops', 1, 'chicago', '']]); cubes('chicago:BBBYKK');", city("chicago"), [".pdx-map", "#pdx-go-drive_", ".pdx-pa .pdx-ci"]),
    ("act-05移動方式", "", click("pdx-move"), [".pdx-map", "#pdx-how-drive", "#pdx-cancel"]),
    ("act-06包機", "", click("pdx-move", "pdx-how-charter"), [".pdx-map", "#pdx-how-charter", "#pdx-cancel"]),
    ("act-07調度員移動隊友", "roles([['dispatcher', 0, 'atlanta', 'atlanta chicago paris'], ['medic', 1, 'tokyo', 'paris'], ['ops', 2, 'london', ''], ['scientist', 0, 'cairo', 'grant']]);", click("pdx-move", "pdx-mover-1"), [".pdx-map", "#pdx-mover-1", "#pdx-how-pawn", "#pdx-cancel"]),
    ("act-08營運專機選牌", "roles([['ops', 0, 'atlanta', 'tokyo osaka paris essen'], ['medic', 1, 'tokyo', 'paris']]);", seq(city("sydney"), V("go", "ops:"), V("opsCard", "cosaka")), [".pdx-map", "#pdx-opsGo"]),
    ("act-09治療選顏色", "cubes('atlanta:BBBYYK paris:BBB lagos:YY'); ms.roles[0].r = 'researcher';", click("pdx-treat"), [".pdx-map", "#pdx-treat-Y", "#pdx-cancel"]),
    ("act-10分享知識", "roles([['researcher', 0, 'atlanta', 'atlanta tokyo cairo'], ['medic', 1, 'atlanta', 'paris'], ['scientist', 2, 'atlanta', 'lima']]);", click("pdx-share"), [".pdx-map", "#pdx-cancel"]),
    ("act-11研發解藥", "ms.roles[0].hand = ['lima','bogota','miami','mexico','saopaulo','lagos','tokyo'].map(K);", click("pdx-cureMode-Y"), [".pdx-map", ".pdx-pa .pdx-card.on", "#pdx-cureGo"]),
    ("act-12拆研究站", "ms.stations = ['atlanta', 'london', 'cairo', 'tokyo', 'lima', 'delhi']; roles([['ops', 0, 'chicago', 'tokyo'], ['medic', 1, 'cairo', 'paris']]);", seq(click("pdx-build"), V("rm", "cairo")), [".pdx-map", "#pdx-rmGo"]),
    ("act-13取回事件卡", "roles([['planner', 0, 'atlanta', 'tokyo osaka paris essen'], ['medic', 1, 'tokyo', 'paris']]);", seq(lambda q: q.click("#pdx-planMode"), V("plan", "vgrant")), [".pdx-map", "#pdx-planGo"]),
    ("act-14規劃師存放事件卡", "roles([['planner', 0, 'atlanta', 'tokyo osaka paris essen', 'forecast'], ['medic', 1, 'tokyo', 'paris']]);", None, [".pdx-map", ".pdx-role.main .pdx-card", "#pdx-end"]),
    ("act-15查看全圖", "", lambda q: q.click("#pdx-zoom"), [".pdx-map", "#pdx-end"]),
    ("act-16方塊最多", CROWD + "ms.roles[0].pos = 'milan'; ms.outbreaks = 6; ms.quiet = true;", None, [".pdx-map", "#pdx-end"]),
    ("act-17方塊最多全圖", CROWD + "ms.outbreaks = 6; ms.quiet = true;", lambda q: q.click("#pdx-zoom"), [".pdx-map", "#pdx-end"]),
    ("act-18剛爆發", "r.log = []; ms.outbreaks = 4; say('巴黎 爆發（藍色，第 3 次）'); say('倫敦 爆發（藍色，第 4 次）'); say('感染：巴黎、東京'); ms.lastInfect = ['paris', 'tokyo']; ms.roles[0].pos = 'madrid';", None, [".pdx-map", "#pdx-end"]),
    ("act-19不能做的行動", "roles([['medic', 0, 'sydney', ''], ['ops', 1, 'london', '']]); ms.left = 1;", None, [".pdx-map", "#pdx-end"]),
    ("act-20其他角色展開", "", lambda q: q.locator(".ph #pdx-role-1").count() and q.click("#pdx-role-1"), []),
    ("act-21快要失敗", "ms.outbreaks = 7; ms.turn = 0; roles([['dispatcher', 0, 'istanbul', 'buenosaires johannesburg stpetersburg hcmc kolkata forecast moscow'], ['medic', 1, 'delhi', 'paris']]);", None, [".pdx-map", ".pdx-role.main .pdx-card", "#pdx-move", "#pdx-end"]),
    ("wait-1等別人的回合", WAIT, None, [".pdx-map", ".pdx-role.main .pdx-card"]),
    ("wait-2等別人點城市", WAIT, city("delhi"), [".pdx-map", ".pdx-pa .pdx-ci"]),
    ("disc-1棄牌", DISC, None, [".pdx-map", ".pdx-pa .pdx-card", "#pdx-discGo"]),
    ("disc-2棄牌選事件卡", DISC, V("disc", "vairlift"), [".pdx-map", ".pdx-pa .pdx-card.on", "#pdx-discGo"]),
    ("disc-3等別人棄牌", "ms.turn = 1; ms.step = 'discard'; ms.need = 1; ms.resume = 'infect'; ms.roles[1].hand = ['newyork','saopaulo','cairo','atlanta','quiet','buenosaires','johannesburg','hcmc'].map(K); r.setTimer(80000, 'p_discard');", None, [".pdx-map", ".pdx-role.main .pdx-card"]),
    ("fc-1預報", "ms.fcBack = 'act'; ms.fcNeed = null; ms.fcN = 6; ms.step = 'forecast'; ms.need = 0; r.setTimer(82000, 'p_forecast');", lambda q: [q.locator("[data-a='x.fc']").nth(i).click() for i in (2, 0)], [".pdx-map", "[data-a='x.fc']", "#pdx-fcGo"]),
    ("fc-2等別人排預報", "ms.fcBack = 'act'; ms.fcNeed = null; ms.fcN = 6; ms.turn = 1; ms.step = 'forecast'; ms.need = 1; r.setTimer(82000, 'p_forecast');", None, [".pdx-map", ".pdx-role.main .pdx-card"]),
    ("ev-1空運", "ms.roles[0].hand = ['airlift','tokyo'].map(K);", seq(V("ev", "0:vairlift:airlift"), V("evRole", "2"), city("sydney")), [".pdx-map", "#pdx-evRole-2", "#pdx-evGo"]),
    ("ev-2政府撥款", "ms.roles[0].hand = ['grant','tokyo'].map(K);", seq(V("ev", "0:vgrant:grant"), city("cairo")), [".pdx-map", "#pdx-evGo"]),
    ("ev-3寧靜之夜", "", V("ev", "0:vquiet:quiet"), [".pdx-map", "#pdx-evGo"]),
    ("ev-4堅韌人口", "ms.roles[0].hand = ['resilient','tokyo'].map(K);", seq(V("ev", "0:vresilient:resilient"), V("res", "delhi")), [".pdx-map", "#pdx-evGo"]),
    ("ev-5預報", "ms.roles[0].hand = ['forecast','tokyo'].map(K);", V("ev", "0:vforecast:forecast"), [".pdx-map", "#pdx-evGo"]),
    ("ev-6別的角色的事件卡", "roles([['medic', 0, 'atlanta', 'newyork quiet'], ['dispatcher', 1, 'london', 'london paris'], ['scientist', 0, 'atlanta', 'lima airlift']]);", None, [".pdx-map", "#pdx-evs", "#pdx-end"]),
    ("rp-1抽牌", (TURN(["K('beijing')", "K('forecast')"], ["'osaka'", "'taipei'"]), END), "draw", [".pdx-map", "#pdx-skip", ".pdx-dr .pdx-card"]),
    ("rp-2感染", (TURN(["K('beijing')", "K('forecast')"], ["'osaka'", "'taipei'"]), END), "inf", [".pdx-map", "#pdx-skip", ".pdx-sq"]),
    ("rp-3感染率上升", (TURN(["{ id: 'ex', t: 'epi' }", "K('forecast')"], ["'osaka'"], "", "'sydney'"), END), "rate", [".pdx-map", "#pdx-skip", ".pdx-e3"]),
    ("rp-4放上三個方塊", (TURN(["{ id: 'ex', t: 'epi' }", "K('forecast')"], ["'osaka'"], "", "'sydney'"), END), "epi", [".pdx-map", "#pdx-skip", ".pdx-e3"]),
    ("rp-5洗回牌堆頂", (TURN(["{ id: 'ex', t: 'epi' }", "K('forecast')"], ["'osaka'"], "", "'sydney'"), END), "back", [".pdx-map", "#pdx-skip", ".pdx-e3"]),
    ("rp-6爆發", ("cubes('madrid:BBB london:BBB newyork:B lima:YY'); ms.rate = 5;" + TURN(["K('beijing')", "K('forecast')"], ["'madrid'", "'tokyo'", "'lima'", "'cairo'"]), END), "boom", [".pdx-map", "#pdx-skip", ".pdx-bo"]),
    ("rp-7寧靜之夜", ("ms.quiet = true; ms.pdeck.push(K('beijing'), K('forecast'));", END), "quiet", [".pdx-map", "#pdx-skip"]),
    ("calm-1減少動態抽牌感染", (TURN(["K('beijing')", "K('forecast')"], ["'osaka'", "'taipei'"]), END), "calm", [".pdx-map", "#pdx-skip", ".pdx-dr .pdx-card", ".pdx-sq"]),
    ("calm-2減少動態流行病爆發", ("cubes('madrid:BBB london:BBB newyork:B lima:YY'); ms.rate = 5; ms.outbreaks = 0; ms.idis = ['lagos', 'seoul', 'cairo'];" + TURN(["{ id: 'ex', t: 'epi' }", "K('forecast')"], ["'osaka'"], "", "'madrid'"), END), "calm", [".pdx-map", "#pdx-skip", ".pdx-e3", ".pdx-bo"]),
    ("cure-1研發成功", ("ms.roles[0].hand = ['lima','bogota','miami','mexico','saopaulo'].map(K);", "M.pandemic.act(r, p[0], 'cure', { cards: ms.roles[0].hand.map(c => c.id).join(',') });"), "fx", [".pdx-fx img"]),
    ("sheet-1選單", "", click("pdx-menu"), ["#pdxdx"]),
    ("sheet-2規則", "", V("sheet", "rules"), ["#pdxdx"]),
    ("sheet-3紀錄", "['應變規劃師 結束行動','感染：東京、大阪、首爾','疫情擴散：開羅放上 3 個方塊，感染率變為 3'].forEach(say);", V("sheet", "log"), ["#pdxdx"]),
    ("sheet-4疫情狀況", "", click("pdx-info"), ["#pdxdx"]),
    ("sheet-5事件卡", "roles([['medic', 0, 'atlanta', 'newyork quiet'], ['dispatcher', 1, 'london', 'london paris'], ['scientist', 0, 'atlanta', 'lima airlift']]);", V("sheet", "evs"), ["#pdxdx"]),
    ("sheet-6離開", "", V("sheet", "leave"), ["#pdxdx", "#pdx-leave-yes"]),
    ("sheet-7角色說明", "", V("sheet", "role:1"), ["#pdxdx"]),
    ("intro-1開場標題", ("", "r.status = 'intro'; r.intro = { ready: {}, load: {}, text: '', sub: '', until: 0 }; r.players.forEach(q => { r.intro.load[q.id] = 100; }); r.setTimer(60000, 'none');"), "intro", ["#pdxn-go", "#pdxn-now", "#pdxn-back"]),
    ("over-1勝利", ("", "ms.cured = { B: 1, Y: 1, K: 2, R: 1 }; M.pandemic.finish(r, true, '四種解藥已全部研發完成，人類得救');"), "end", [".pdx-res h1", "#pdxf-again"]),
    ("over-2爆發八次", ("", "ms.outbreaks = 8; M.pandemic.finish(r, false, '爆發 8 次，疫情失控…');"), "end", [".pdx-res h1", ".pdx-why", "#pdxf-again"]),
    ("over-3方塊用完", ("roles([['medic', 0, 'atlanta', 'newyork quiet'], ['dispatcher', 0, 'london', 'london paris']]);", "M.pandemic.finish(r, false, '黑色病毒的方塊已用完，疫情失控…');"), "end", [".pdx-res h1", ".pdx-why", "#pdxf-again"]),
    ("over-4牌堆抽完", ("", "ms.pdeck = []; M.pandemic.finish(r, false, '玩家牌堆已抽完，時間不足…');"), "end", [".pdx-res h1", ".pdx-why", "#pdxf-again"]),
]
MEASURE = """(must) => { const W = innerWidth, H = innerHeight, de = document.documentElement, ly = document.querySelector('.pdx-ly'), root = ly || document.querySelector('.pdx-app'), o = {}, add = (k, v) => { (o[k] = o[k] || new Set()).add(v); };
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none'; }, name = e => (e.id || String(e.className).slice(0, 30) || e.tagName) + '「' + e.textContent.trim().slice(0, 14) + '」';
  if (de.scrollWidth > W) add('左右超出', de.scrollWidth);
  root.querySelectorAll('main, .pdx-db, .pdx-pa, .pdx-r').forEach(m => { if (m.scrollWidth > m.clientWidth + 1) add('左右超出', name(m) + m.scrollWidth + '>' + m.clientWidth); });
  const inMap = e => e.closest('.pdx-world');
  root.querySelectorAll('button').forEach(b => { if (!vis(b) || b.classList.contains('pdx-ve') || inMap(b)) return; const r = b.getBoundingClientRect(); if (r.height < 43.5) add('按鈕太矮', name(b) + Math.round(r.height)); if (r.right > W + 1 || r.left < -1) add('按鈕出界', name(b)); });
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; if (!vis(e)) continue; const c = getComputedStyle(e), f = parseFloat(c.fontSize); if (f < 12.99) add('字太小', name(e) + f);
    if (inMap(e)) continue; const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) add('文字出界', name(e)); if (c.textOverflow === 'ellipsis') { if (e.scrollWidth > e.clientWidth + 1) add(e.closest('.pdx-now p') ? '說明被切掉' : '名字縮短', name(e)); continue; }
    const box = e.closest('.pdx-cn, .pdx-b, .pdx-card, .pdx-chip, .pdx-sg button, .pdx-wy button, .pdx-sw, .pdx-er, .pdx-ic1, .pdx-ck, .pdx-tk i, .pdx-vs > span, .pdx-r1 > span, .pdx-e3 li, .pdx-st, .pdx-pn, .pdx-hd, .pdx-re li'), q = box && box.getBoundingClientRect(); if (q && (r.right > q.right + 1.5 || r.left < q.left - 1.5 || (!e.closest('.pdx-pa, .pdx-db') && (r.bottom > q.bottom + 2 || r.top < q.top - 3)))) add('文字超出框', name(e) + '⊄' + String(box.className).slice(0, 24)); }
  // 地圖：看得到的名稱不能互相蓋住，也不能蓋到別的城市
  const mp = root.querySelector('.pdx-map'); if (mp && !ly) { const m = mp.getBoundingClientRect(), T = [...mp.querySelectorAll('.pdx-tg')].map(e => [e, e.getBoundingClientRect()]).filter(x => x[1].width && x[1].right > m.left && x[1].left < m.right && x[1].bottom > m.top && x[1].top < m.bottom), D = [...mp.querySelectorAll('.pdx-c')].map(e => [e, e.querySelector('.pdx-d').getBoundingClientRect()]); const ov = (a, b) => Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    T.forEach((a, i) => { T.slice(i + 1).forEach(b => { if (ov(a[1], b[1]) > 1.5) add('地圖名稱重疊', a[0].textContent + '×' + b[0].textContent + ov(a[1], b[1]).toFixed(1)); }); D.forEach(d => { if (d[0] !== a[0].parentElement && ov(a[1], d[1]) > 2) add('名稱蓋到城市', a[0].textContent + '×' + d[0].dataset.v); }); }); }
  if (!ly) { const ph = root.classList.contains('ph'), sec = [...root.querySelectorAll(ph ? '.pdx-main > *' : '.pdx-l > *, .pdx-r > *')].filter(vis), R = sec.map(e => e.getBoundingClientRect());
    if (ph) for (let i = 1; i < R.length; i++) if (R[i].top - R[i - 1].bottom < 11.5) add('間隔不到12', name(sec[i]) + (R[i].top - R[i - 1].bottom).toFixed(1));
    sec.forEach((a, i) => sec.forEach((b, j) => { if (j <= i) return; const p = R[i], q = R[j], x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 2 && y > 2) add('重疊', name(a) + '×' + name(b)); }));
    const dock = root.querySelector('.pdx-dock'), dt = dock && vis(dock) ? dock.getBoundingClientRect().top : H, main = root.querySelector('.pdx-main'), mt = main.getBoundingClientRect(), fx = document.querySelector('.pdx-fx');
    must.forEach(q => { const e = [...(fx && q.startsWith('.pdx-fx') ? document : root).querySelectorAll(q)].filter(vis)[0]; if (!e) return add('找不到', q); const r = e.getBoundingClientRect(), ind = dock && dock.contains(e); if (r.top < -1 || (ph && !ind && !fx && r.bottom > dt + 1) || r.bottom > H + 1) add('不在第一個畫面', q + ' ' + Math.round(r.bottom) + '>' + Math.round(ind ? H : dt)); });
    must.forEach(q => { const e = [...root.querySelectorAll(q)].filter(vis)[0], b = e && e.closest('.pdx-pa'); if (!b || b === e) return; const r = e.getBoundingClientRect(), z = b.getBoundingClientRect(); if (r.bottom > z.bottom + 1 || r.top < z.top - 1) add('要捲動才看得到', q); });
    const pa = root.querySelector('.pdx-pa'); if (pa && pa.scrollHeight > pa.clientHeight + 2) o.inner = pa.scrollHeight - pa.clientHeight;
    if (ph) { o.len = Math.round(mt.top + main.scrollHeight + (dock ? dock.getBoundingClientRect().height : 0)); o.map = mp ? Math.round(mp.getBoundingClientRect().height) : 0; }
  } else { must.forEach(q => { const e = root.querySelector(q); if (!e || e.getBoundingClientRect().bottom > H || e.getBoundingClientRect().top < 0) add('不在第一個畫面', q); }); const b = ly.querySelector('.pdx-db'); if (b) { const r = b.getBoundingClientRect(); if (r.bottom > H + 1) add('面板超出', Math.round(r.bottom)); o.len = Math.round(b.scrollHeight); } }
  const res = {}; Object.keys(o).forEach(k => { res[k] = o[k] instanceof Set ? [...o[k]] : o[k]; }); return res; }"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    urllib.request.urlopen(BASE + "/_reset")
    p = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=DPR).new_page()
    p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
    p.set_default_timeout(4000); p.goto(BASE); p.evaluate("localStorage.setItem('mk_lastMode','pandemic')"); p.fill("#name", "全零"); p.click("[data-a=create]"); p.wait_for_selector(".lobby-code", timeout=8000); code = p.inner_text(".lobby-code").strip()
    for i, nm in enumerate(["弟弟", "妹妹", "林小美Amanda"]): # 三位假的玩家：只在資料庫裡，讓畫面有別人的角色
        put = lambda path, d: urllib.request.urlopen(urllib.request.Request("%s/rooms/%s/%s.json" % (BASE, code, path), method="PUT", data=json.dumps(d).encode()))
        put("players/fake%d" % i, {"name": nm, "joined": 9e12 + i, "seen": 9e13}); put("actions/a%d" % i, {"t": "join", "name": nm, "pid": "fake%d" % i}); p.wait_for_function("n => document.querySelectorAll('.list-pl').length >= n", arg=i + 2, timeout=8000)
    p.click('[data-a=setRoles][data-v="4"]'); p.wait_for_timeout(400); p.click("[data-a=start]"); p.wait_for_selector(".pdx-map", timeout=9000)
    def room(js): # 改完房主的局面，等畫面收到同一份資料
        n = p.evaluate("(js) => MK_TEST_ROOM((r, M) => { const ms = r.ms; new Function('r', 'M', 'ms', js)(r, M, ms); ms.last = { text: ms.last.text, seq: ms.last.seq + 1 }; return ms.last.seq; })", js)
        p.wait_for_function("n => MK_UI.S().party.last.seq >= n", arg=n, timeout=6000)
    for name, js, do, must in STATES:
        if ONLY and not any(name.startswith(q) for q in ONLY): continue
        for w, h in SIZES:
            tag = "%s %dx%d" % (name, w, h); p.set_viewport_size({"width": w, "height": h}); p.evaluate("MK_VIEWS.pandemic.click('sheet','')")
            play = isinstance(do, str); p.emulate_media(reduced_motion="no-preference" if play and do not in ("end", "calm", "intro") else "reduce")
            p.evaluate("MK_TEST_ROOM((r) => { r.status = 'playing'; r.intro = null; r.ms.final = null; r.endGameState = null; })"); p.evaluate("MK_END_UI.clear()"); p.wait_for_timeout(120); p.evaluate("MK_END_UI.clear()")
            a, b = js if isinstance(js, tuple) else (js, None)
            room(J(a)); p.wait_for_timeout(120); p.evaluate("MK_VIEWS.pandemic.reset(); MK_UI.render()"); p.wait_for_timeout(200)
            try:
                if b: room("const p = r.players.map(q => q.id), ev = ['airlift','forecast','grant','quiet','resilient'], K = k => ({ id: (ev.includes(k) ? 'v' : 'c') + k, t: ev.includes(k) ? 'event' : 'city', c: k });" + b)
                if play: p.wait_for_selector({"fx": ".pdx-fx", "end": ".pdx-end", "calm": ".pdx-pa[data-step]", "intro": ".pdx-in"}.get(do, ".pdx-pa[data-step=%s]" % do), timeout=16000); p.wait_for_timeout(650)
                elif do: do(p)
            except Exception as e: check(False, tag + "：操作失敗 " + str(e).split("\n")[0])
            if not play: p.wait_for_timeout(240); p.evaluate("Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => 0))]).then(() => 1)")
            m = p.evaluate(MEASURE, must); ln, mh, inner = m.pop("len", None), m.pop("map", 0), m.pop("inner", 0); m.pop("名字縮短", None)
            if w < 1000 and ln: lens.setdefault(name, {})["%dx%d" % (w, h)] = (ln, h, mh, inner)
            check(not m, tag + "：" + json.dumps(m, ensure_ascii=False)[:700]); p.mouse.move(1, 1); p.evaluate("document.getElementById('egBanner')?.remove()"); p.screenshot(path=str(OUT / (name + "_%dx%d.png" % (w, h))))
            if w < 1000 and ln and ln > h + 4 and p.locator(".pdx-ly").count() == 0: # 手機要往下捲的：再截一張捲到底的
                p.evaluate("document.querySelector('.pdx-main').scrollTop = 99999"); p.wait_for_timeout(120); p.screenshot(path=str(OUT / (name + "_%dx%d_捲到底.png" % (w, h)))); p.evaluate("document.querySelector('.pdx-main').scrollTop = 0")
    br.close()
print("\n手機每個狀態的頁面長度（px）／手機畫面高度；地圖高度；內容要在框裡捲動的長度")
for n, d in lens.items(): print(n, "｜", "、".join("%s：%d（地圖 %d%s）" % (a, b[0], b[2], "，框內捲動 %d" % b[3] if b[3] else "") for a, b in d.items()))
errs = [e for e in errs if "favicon" not in e]
print("頁面錯誤：", errs[:5]); print("版面問題：%d 個" % len(fails)); sys.exit(1 if fails or errs else 0)
