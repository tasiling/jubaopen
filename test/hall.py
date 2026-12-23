"""主介面分成房間、遊戲櫃、規則三頁，遊戲設定收在對話框裡。匯入這個檔案後，測試按設定、分類、遊戲、開始時會先切到那一頁，寫法不用變。
放在測試檔開頭：import hall（和 playwright 的匯入放在一起）"""
import re
from playwright.sync_api import Page, Locator

OPEN = """n => {
  const hit = s => { const e = document.querySelector(s); if (e) e.click(); }, dlg = document.querySelector('.hl-set:not(.shut)');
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
def _page_click(self, selector, **kw):
    n = _name(selector)
    if n: self.evaluate(OPEN, n)
    return _pc(self, selector, **kw)
def _loc_click(self, **kw):
    n = _name(self)
    if n: self.page.evaluate(OPEN, n)
    return _lc(self, **kw)
Page.click, Locator.click = _page_click, _loc_click
