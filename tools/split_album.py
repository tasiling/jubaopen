"""把一整段合輯音檔切成一首一首，每首取一段副歌左右的片段，做成專屬歌單。

用法：
  python3 tools/split_album.py --in 合輯.mp3 --list 歌單.txt --name mermaid --cat jp [--clip 30] [--dry]

歌單.txt 一行一首，照播放順序：
  [開始時間] 歌名/異寫|歌手|年份|標籤|出處|副歌起點
  - 開始時間（選填）：0:00、3:41、1:02:15。每一行都有時間，就照時間切；沒有就找歌和歌之間的停頓。
  - 副歌起點（選填）：這首歌裡面的時間（例如 0:58），想指定片段從哪裡開始時才填。
  - 加 --variants 3：每首切三段（副歌、開頭、後段），遊戲每局隨機挑一段播。
  - 年份、標籤、出處都可以空著，例如：  0:00 Legend of Mermaid|中田あすみ、寺門仁美、浅野まゆみ|2003||動畫:真珠美人魚

產出：data/own/<name>/m01.m4a…（每首 --clip 秒，淡入淡出、音量拉齊），並把歌名寫進 data/own.txt 的 @<cat> <name> 段。
"""
import argparse, pathlib, re, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR, HOP = 8000, 0.05  # 分析用：8 kHz 單聲道，每 50 毫秒一格


def tsec(t):
    parts = [float(x) for x in t.split(":")]
    v = 0.0
    for x in parts:
        v = v * 60 + x
    return v


def fmt(s):
    s = int(round(s))
    return (f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}")


def parse_list(path):
    rows = []
    for line in pathlib.Path(path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        m = re.match(r"^((?:\d+:)?\d{1,2}:\d{2})\s+(.*)$", line)
        start = tsec(m.group(1)) if m else None
        body = m.group(2) if m else line
        f = [c.strip() for c in body.split("|")] + [""] * 6
        rows.append({"start": start, "title": f[0], "artist": f[1], "year": f[2], "tags": f[3], "src": f[4],
                     "chorus": tsec(f[5]) if re.match(r"^(?:\d+:)?\d{1,2}:\d{2}$", f[5]) else None})
    return rows


def load_rms(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    n = int(SR * HOP)
    k = len(x) // n
    rms = np.sqrt((x[: k * n].reshape(k, n) ** 2).mean(axis=1) + 1e-10)
    return 20 * np.log10(rms), len(x) / SR


def find_gaps(db, total, count):
    """找出 count 個歌與歌之間的停頓（很安靜、夠長的地方），回傳停頓中點的秒數。"""
    med = float(np.median(db))
    best = None
    # 從最嚴格（最安靜）的門檻開始試，找到夠用的停頓就停；門檻不會高過整體音量的中位數減 18 dB
    for thr in sorted(t for t in {-65, -58, -52, -46, -40, -35, med - 32, med - 26, med - 20} if t <= med - 18):
        quiet = db < thr
        runs, i = [], 0
        while i < len(quiet):
            if quiet[i]:
                j = i
                while j < len(quiet) and quiet[j]:
                    j += 1
                if (j - i) * HOP >= 0.6:
                    runs.append(((i + j) / 2 * HOP, (j - i) * HOP, float(db[i:j].mean())))
                i = j
            else:
                i += 1
        runs = [r for r in runs if 20 < r[0] < total - 20]  # 頭尾的安靜不算
        if len(runs) >= count:
            # 越長、越安靜的停頓越像歌和歌之間；再確保每首至少 45 秒
            runs.sort(key=lambda r: (-r[1], r[2]))
            pick = []
            for r in runs:
                if all(abs(r[0] - p) >= 45 for p in pick):
                    pick.append(r[0])
                if len(pick) == count:
                    break
            if len(pick) == count:
                best = sorted(pick)
                break
    return best


def pick_clip(db, a, b, clip):
    """在一首歌裡挑最飽滿的一段（通常是副歌），避開前奏和結尾。"""
    length = b - a
    if length <= clip + 4:
        return a + max(0.0, (length - clip) / 2)
    lo = a + min(max(12.0, length * 0.18), length - clip - 2)
    hi = max(lo, min(a + length * 0.62, b - clip - 3))
    w = int(clip / HOP)
    e = 10 ** (db / 10)
    cs = np.concatenate([[0], np.cumsum(e)])
    best, bs = lo, -1
    t = lo
    while t <= hi:
        i = int(t / HOP)
        v = (cs[min(i + w, len(e))] - cs[i]) / w
        if v > bs:
            bs, best = v, t
        t += 0.5
    return best


def clip_set(db, a, b, clip, n, first=None):
    """一首歌挑 n 段：副歌（最飽滿的一段）、開頭（前奏進主歌）、後段（最後一次副歌左右）。
    三段彼此重疊不超過 8 秒；歌太短排不下就少給幾段。回傳 [(開始秒數, 代號)]，第一個是主要片段。"""
    main = first if first is not None else pick_clip(db, a, b, clip)
    out = [(main, "")]
    if n < 2:
        return out
    def free(t):
        return all(abs(t - x) >= clip - 8 for x, _ in out)
    # 開頭：跳過最前面的空白
    med = float(np.median(db[int(a / HOP):int(b / HOP)]))
    i = int(a / HOP)
    while i < int(b / HOP) and db[i] < med - 22:
        i += 1
    op = max(a, i * HOP - 0.3)
    if op + clip <= b and free(op):
        out.append((op, "b"))
    if n >= 3:
        # 後段：主要片段之後最飽滿的一段，盡量不碰到結尾
        lo = max(main + clip - 6, a + (b - a) * 0.5)
        best, bs = None, -1
        w = int(clip / HOP)
        e = 10 ** (db / 10)
        cs = np.concatenate([[0], np.cumsum(e)])
        t = lo
        while t <= b - clip - min(8.0, (b - a) * 0.05):  # 避開最後的淡出
            if free(t):
                k = int(t / HOP)
                v = (cs[min(k + w, len(e))] - cs[k]) / w
                if v > bs:
                    bs, best = v, t
            t += 0.5
        if best is not None:
            out.append((best, "c"))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="inp", required=True)
    ap.add_argument("--list", required=True)
    ap.add_argument("--name", required=True)
    ap.add_argument("--cat", default="jp")
    ap.add_argument("--clip", type=float, default=30)
    ap.add_argument("--variants", type=int, default=1, help="每首切幾段（1～3：副歌、開頭、後段），遊戲每局隨機挑一段")
    ap.add_argument("--dry", action="store_true", help="只列出切點，不產生音檔")
    a = ap.parse_args()

    rows = parse_list(a.list)
    db, total = load_rms(a.inp)
    print(f"音檔長度 {fmt(total)}，歌單 {len(rows)} 首", file=sys.stderr)
    if all(r["start"] is not None for r in rows):
        starts = [r["start"] for r in rows]
        how = "照歌單上的時間"
    else:
        gaps = find_gaps(db, total, len(rows) - 1) if len(rows) > 1 else []
        if gaps is None:
            sys.exit("找不到足夠的停頓來切成 %d 首：這份合輯可能是一首接一首，需要每首的開始時間。" % len(rows))
        starts = [0.0] + gaps
        how = "找歌和歌之間的停頓"
    ends = starts[1:] + [total]
    print("切法：" + how, file=sys.stderr)

    out_dir = ROOT / "data" / "own" / a.name
    if not a.dry:
        out_dir.mkdir(parents=True, exist_ok=True)
    lines = []
    names = {"": "副歌", "b": "開頭", "c": "後段"}
    for n, (r, s, e) in enumerate(zip(rows, starts, ends), 1):
        c0 = s + r["chorus"] if r["chorus"] is not None else None
        if c0 is not None:
            c0 = min(max(c0, s), max(s, e - a.clip))
        clips = clip_set(db, s, e, a.clip, max(1, min(3, a.variants)), c0)
        files = []
        print(f"{n:2d}. {fmt(s)}–{fmt(e)}（{fmt(e - s)}）  {r['title']}", file=sys.stderr)
        for c, tag in clips:
            c = min(max(c, s), max(s, e - a.clip))
            fn = f"m{n:02d}{tag}.m4a"
            files.append(fn)
            print(f"      {names[tag]}：歌裡第 {fmt(c - s)} 起", file=sys.stderr)
            if not a.dry:
                dur = min(a.clip, e - c)
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{c:.2f}", "-t", f"{dur:.2f}", "-i", a.inp, "-vn",
                                "-af", f"afade=t=in:d=0.6,afade=t=out:st={max(0, dur - 1.8):.2f}:d=1.8,loudnorm=I=-16:TP=-1.5:LRA=11",
                                "-ar", "44100", "-ac", "2", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart",
                                str(out_dir / fn)], check=True)
        lines.append("|".join([r["title"], r["artist"], r["year"], r["tags"], r["src"], ",".join(files)]))
    if a.dry:
        return
    own = ROOT / "data" / "own.txt"
    head = ("# 專屬歌單：音檔放在 data/own/<歌單>/，由 tools/split_album.py 產生。\n"
            "# 格式：歌名/異寫|歌手|年份|標籤|出處|音檔檔名；段落標題「@語言 歌單名」\n")
    text = own.read_text(encoding="utf-8") if own.exists() else head
    # 換掉同名歌單的舊段落
    text = re.sub(r"(?ms)^@\S+ " + re.escape(a.name) + r"\n.*?(?=^@|\Z)", "", text).rstrip("\n") + "\n"
    text += f"@{a.cat} {a.name}\n" + "\n".join(lines) + "\n"
    own.write_text(text, encoding="utf-8")
    print(f"完成：{len(lines)} 首寫進 data/own.txt，音檔在 data/own/{a.name}/", file=sys.stderr)


if __name__ == "__main__":
    main()
