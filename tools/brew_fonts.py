"""標題與名稱用的宋體：只打包遊戲會用到的字。改了畫面文字後要重跑：python3 tools/brew_fonts.py"""
import re,os,sys,pathlib
from fontTools import subset
from fontTools.ttLib import TTCollection,TTFont
from fontTools.varLib import instancer
R=pathlib.Path("/home/claude/jubaopen/src"); strip=lambda s: re.sub(r"(?m)//.*$","",s)
app=(R/"app.js").read_text("utf-8"); a=app.index("  // ── 魔女的佳釀 ──\n"); b=app.index("  // ═════════ 新桌遊：出包魔法師")
pty=(R/"party.js").read_text("utf-8"); c=pty.index("魔女的佳釀（Witch"); rl=(R/"rules.js").read_text("utf-8"); i=rl.index("    brew: {")
T=strip(app[a:b])+strip(pty[c:])+rl[i:i+900]+"".join(strip(p.read_text("utf-8")) for p in (R/"brew").glob("*.js"))+"搶角色挑角色帶頭出牌選材料目前持有者輪到你了等待送出中還需選擇份已選榮譽榜獲勝者排名總分得分來源再玩一次回房間換遊戲公會藥劑師女巫店鋪推開店門準備好了直接開始規則音量設定離開結束這一局最後秒數讓出得手停用已出查看桌面其他玩家一二三四五六七八九十"
ch={x for x in T if ord(x)>0x2e7f}|set(map(chr,range(0x20,0x7f)))|set("「」『』，。！？：；、・…—（）／％－＋½⅓¼✓〇")
def sub(f,out,text):
    o=subset.Options(); o.flavor="woff"; o.hinting=False; o.layout_features=["kern","lnum"]; s=subset.Subsetter(o); s.populate(text="".join(text)); s.subset(f); f.flavor="woff"; f.save(out); print(os.path.basename(out),len(text),"字",round(os.path.getsize(out)/1024),"KB")
for w in ("Black","Bold"):
    tc=TTCollection(f"/usr/share/fonts/opentype/noto/NotoSerifCJK-{w}.ttc"); k=[n for n,f in enumerate(tc.fonts) if "TC" in f["name"].getDebugName(1)+str(f["name"].getDebugName(16))][0]; sub(tc.fonts[k],str(R/f"brew/fonts/serif-{w.lower()}.woff"),ch)
sub(instancer.instantiateVariableFont(TTFont("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf"),{"wght":700}),str(R/"brew/fonts/num.woff"),set("0123456789/+-×. "))
