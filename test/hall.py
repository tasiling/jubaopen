"""主介面分成房間、遊戲櫃、規則三頁，遊戲設定收在對話框裡。匯入這個檔案後，測試按設定、分類、遊戲、開始時會先切到那一頁，寫法不用變。
遊戲進行中的音量、結束本局、離開收在選單裡（規則按遊戲名稱也能打開），也會先打開選單。
放在測試檔開頭：import hall（和 playwright 的匯入放在一起）"""
import re
from playwright.sync_api import Page, Locator

OPEN = """n => {
  const hit = s => { const e = document.querySelector(s); if (e) e.click(); }, dlg = document.querySelector('.hl-set:not(.shut)');
  if (document.querySelector('.nx-menu') && !document.querySelector('.nx-sheet')) { if (/^(abort|leave|soundTest|soundHelp|setPace|nxLog|volToggle)$/.test(n)) hit('.nx-menu'); return; } // 遊戲中：這些收在右上角的選單裡
  if (!document.querySelector('.hl-room')) return;
  const set = /^(set|ar)[A-Z]/.test(n), shelf = n === 'lobbyTab' || n === 'pickGame' || n === 'gq';
  if (set) { if (!dlg) hit('.hl-opt [data-a="hl.set"]'); return; }
  if (dlg) hit('.hl-set [data-a="hl.close"]');
  if (/^(hl|volToggle|sound|rulesJump)/.test(n)) return;
  if (innerWidth < 1000 || innerHeight < 560) { const t = shelf ? 'shelf' : 'room'; if (!document.querySelector('.hl-room.t-' + t)) hit('.hl-nav [data-v=' + t + ']'); }
}"""
def _name(sel):
    m = re.search(r"data-a\*?\^?=\\?[\"']?([\w.]+)", str(sel)); return m.group(1) if m else "gq" if "#gq" in str(sel) else ""
_pc, _lc = Page.click, Locator.click
CAST = []  # 要固定玩家頭像的測試（例如出包魔法師要看角色表情）：hall.CAST = ["ab-0", "ab-1", …]，照進房間的順序輪流用
_seat = [0]
def _before(page, n):
    if CAST and n in ("create", "join"): page.evaluate("a => { MK_AV.mine(a); }", CAST[_seat[0] % len(CAST)]); _seat[0] += 1
def _page_click(self, selector, **kw):
    n = _name(selector); _before(self, n)
    if n == "kick" and ".list-pl" in selector: # 移除玩家：先點他，再按小選單裡的移除
        _pc(self, selector[:selector.rindex("[data-a")].strip()); return _pc(self, ".hl-menu [data-a=kick]")
    if n: self.evaluate(OPEN, n)
    return _pc(self, selector, **kw)
def _loc_click(self, **kw):
    n = _name(self)
    if n: self.page.evaluate(OPEN, n)
    return _lc(self, **kw)
Page.click, Locator.click = _page_click, _loc_click

# 伺服器版：MK_TEST_ROOM 的函式是送到伺服器上執行的，外層傳進來的參數要一起送過去
_ev = Page.evaluate
def _page_ev(self, expr, arg=None):
    m = re.match(r"\s*(?:\((.*?)\)|(\w+))\s*=>", expr, re.S) if arg is not None and "MK_TEST_ROOM" in expr else None
    if not m: return _ev(self, expr, arg)
    _ev(self, "a => { window.MK_TEST_ARG = a; }", {"p": m.group(1) or m.group(2), "v": arg})
    try: return _ev(self, expr, arg)
    finally: _ev(self, "() => { window.MK_TEST_ARG = null; }")
Page.evaluate = _page_ev
FACES = """s => [...document.querySelectorAll(s)].filter(i => i.getClientRects().length).map(i => { // 頭像後面接的字就是那個人的名字（自己寫「你」或「我」）
  let n = i.closest('.mav') || i, t = ''; while ((n = n.nextSibling) && !(n.matches && n.matches('img, .mav'))) t += n.textContent;
  const S = MK_UI.S(), p = S.players.find(x => t.includes(x.name)) || (/[你我]/.test(t) ? S.players.find(x => x.id === S.me) : null), a = i.getAttribute('src').split('/').pop().split('.')[0];
  return [p ? p.name : t.trim(), a, !!p && p.av === a && i.complete && i.naturalWidth === 240]; })"""
def faces(page, sel):  # 遊戲裡玩家名字旁邊的頭像：[[名字, 頭像代號, 是不是他選的而且載好了], …]
    return page.evaluate(FACES, sel)

def skip_prep(*pages):  # 眾說紛雲・交換線索：直接結束開局 30 秒的整理線索階段，回到「交換」那一頁（要測那一段就不要呼叫）
    pages[0].evaluate("() => window.MK_TEST_ROOM((r, M) => { if (r.ms && r.ms.prep) M.mytrade.timer(r, 'my_prep'); return true; })")
    for p in pages:
        p.wait_for_function("() => !(MK_UI.S().party || {}).prep", timeout=9000)
        t = p.locator('.myx.ph [data-a="x.tab"][data-v=act]')
        if t.count() and not p.locator('.myx.ph [data-a="x.tour"]').count(): _lc(t.first)
