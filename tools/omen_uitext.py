# 異變奇談：把規則頁、劇本目標和特殊規則的句型、畫面上的文字整理成一份給人（或 AI）修稿的清單 dev/omen-ui-text.txt。
# 用法（在專案根目錄）：python3 tools/omen_uitext.py。句型是從 dev/omen-*-scenarios.md 抓的，dev/omen-terms.json 是各主題的陣營、屬性、關鍵物名稱。
# 這份清單不能直接匯入：改好之後要對照代號，手動改回 src/rules.js、src/omen/parts.js、src/omen/view.js。
import re, glob, json, subprocess
out = ["異變奇談：規則與介面文字（所有主題共用）", "",
 "這份是遊戲本身的說明文字，不分主題。修稿規則：",
 "1. 每一段的第一行是「### 代號」，這一行不要改；只改它下面的文字。",
 "2. 「〇」代表遊戲會自動填進去的名稱，N 代表會自動填進去的數字，〔陣營〕〔屬性〕〔關鍵物〕代表各主題自己的說法（例如探險隊、背叛者；力量、膽識；陪葬品）。這些記號要保留，位置可以調整。",
 "3. 這份改完之後由 Claude 對照代號改回程式裡，所以也可以只改覺得生硬的段落，其他不動。", "", ""]
# A. 規則頁
src = open("src/rules.js", encoding="utf8").read()
i = src.index("    omen: {"); j = src.index("\n    },", i)
blk = src[i:j]
def arr(name):
    m = re.search(name + r': \[(.*?)\],?[ ]*(?:\n|$)', blk, re.S); return re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1))
out.append("######## 一、規則頁（遊戲裡按「規則」看到的內容） ########\n")
out.append("### rule.intro\n" + re.search(r'intro: "((?:[^"\\]|\\.)*)"', blk).group(1) + "\n")
for k, label in (("how", "玩法"), ("win", "勝利"), ("tips", "提示")):
    for n, t in enumerate(arr(k), 1): out.append("### rule.%s.%d\n%s\n" % (k, n, t))
# B. 規則句型：從全部劇本的總表抓目標和特殊規則，把名稱和數字換成記號後去掉重複
seen = {}
TERMS = json.load(open("dev/omen-terms.json")); TERMS["sides"].sort(key=len, reverse=True); TERMS["stats"].sort(key=len, reverse=True)
for f in sorted(glob.glob("dev/omen-*-scenarios.md")):
    for line in open(f, encoding="utf8"):
        m = re.match(r"- (.+?的目標|特殊規則|.+?的加成)：(.*)", line.strip())
        if not m: continue
        body = m.group(2)
        # 「完成以下任一項／全部：（1）…（2）…」「先完成：…之後：…」拆成小句
        parts = re.split(r"（\d）|完成以下任一項：|完成以下全部：|先完成：|之後：", body)
        for p in parts:
            p = p.strip()
            if len(p) < 6: continue
            key = re.sub(r"「[^」]*」(?:、「[^」]*」)*", "「〇」", p); key = re.sub(r"\d+", "N", key)
            key = re.sub(r"^「〇」：", "", key)
            for w in TERMS["sides"]: key = key.replace(w, "〔陣營〕")
            for w in TERMS["stats"]: key = key.replace(w + "檢定", "〔屬性〕檢定").replace(w + " +", "〔屬性〕 +").replace(w + "最", "〔屬性〕最")
            for w in TERMS["omens"]: key = key.replace(w + "最多", "〔關鍵物〕最多")
            key = re.sub(r"(〔屬性〕 \+N、?)+", "〔屬性〕 +N", key)
            key = re.sub(r"進行[^：「」]{1,30}：通過", "進行〇：通過", key)
            key = re.sub(r"」的[^（「」]{1,20}（〔屬性〕檢定", "」的〇（〔屬性〕檢定", key)
            key = re.sub(r"進行「〇」的時候", "進行〇的時候", key)
            if key not in seen: seen[key] = 1
keys = sorted(seen, key=lambda k: (len(k) > 60, k))
out.append("\n######## 二、劇本的目標和特殊規則的句型（%d 種） ########\n" % len(keys))
for n, k in enumerate(keys, 1): out.append("### tpl.%03d\n%s\n" % (n, k))
# C. 畫面上的文字：按鈕、標題、提示
v = open("src/omen/view.js", encoding="utf8").read()
lits = re.findall(r'"((?:[^"\\\n]|\\.)*)"', v) + re.findall(r"'((?:[^'\\\n]|\\.)*)'", v)
ui = []
for s in lits:
    t = re.sub(r"<[^>]*>", "", s).strip()
    cj = len(re.findall(r"[\u4e00-\u9fff]", t))
    if cj < 3 or t in ui: continue
    if re.match(r"^[」）、，。；：]", t) and cj < 6: continue
    ui.append(t)
out.append("\n######## 三、畫面上的文字（按鈕、標題、提示；有些是句子的前半或後半，中間會接上名稱或數字） ########\n")
for n, t in enumerate(ui, 1): out.append("### ui.%03d\n%s\n" % (n, t))
open("dev/omen-ui-text.txt", "w", encoding="utf8").write("\n".join(out))
print(len(keys), len(ui))
