"""把 data/bank.txt（歌單）與 data/previews.json（Apple 試聽連結）轉成遊戲讀取的 bank.json。"""
import json, pathlib, sys

D = pathlib.Path(__file__).parent


def fnv(s):
    h = 0x811C9DC5
    for b in s.encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    return h


def build():
    pre = json.loads((D / "previews.json").read_text(encoding="utf-8"))
    P, prefix = pre["p"], pre.get("pre", {})
    out, cat, missing = [], None, 0
    for line in (D / "bank.txt").read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("@"):
            cat = line[1:].split()[0]
            continue
        f = line.split("|")
        titles = [t.strip() for t in f[0].split("/") if t.strip()]
        artist = f[1].strip()
        e = P.get(titles[0] + "|" + artist)
        if not e or not e[0]:
            missing += 1
            continue
        h = fnv(titles[0] + "|" + artist)
        out.append({
            "t": titles[0],
            **({"x": titles[1:]} if len(titles) > 1 else {}),
            "a": artist,
            "y": int(f[2]) if len(f) > 2 and f[2].strip().isdigit() else 0,
            "c": cat,
            **({"g": f[3].strip()} if len(f) > 3 and f[3].strip() else {}),
            **({"s": f[4].strip()} if len(f) > 4 and f[4].strip() else {}),
            "p": e[0],
            "r": e[1] or "",
            "k": "b" + format(h, "x"),
        })
    # 補充歌單：已有的歌補標籤，新的歌留下搜尋資料，讓遊戲到 Apple 查試聽
    by_title = {}
    for x in out:
        for t in [x["t"]] + x.get("x", []):
            by_title.setdefault(t, []).append(x)
    extra = D / "extra.txt"
    if extra.exists():
        cat, store = None, ""
        for line in extra.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("@"):
                parts = line[1:].split()
                cat = parts[0]
                store = parts[1].upper() if len(parts) > 1 else ""
                continue
            f = [c.strip() for c in line.split("|")]
            titles = [t.strip() for t in f[0].split("/") if t.strip()]
            artist = f[1]
            tags = [t for t in (f[3].split(",") if len(f) > 3 else []) if t]
            # 同語言、同歌名、同歌手才算同一首（避免台語兒歌「天黑黑」併到孫燕姿的〈天黑黑〉，
            # 也避免薛之謙的〈曖昧〉併到楊丞琳的〈曖昧〉）；合唱的歌只要有一位歌手相同就算
            mine = set(p.strip().lower() for p in artist.split("、") if p.strip())
            hits = [x for t in titles for x in by_title.get(t, []) if x["c"] == cat
                    and mine & set(p.strip().lower() for p in x["a"].split("、") if p.strip())]
            if hits:
                x = hits[0]
                have = [t for t in x.get("g", "").split(",") if t]
                x["g"] = ",".join(have + [t for t in tags if t not in have])
                continue
            h = fnv(titles[0] + "|" + artist)
            e = P.get(titles[0] + "|" + artist)  # tools/find_previews.js 已經查好的
            out.append({
                "t": titles[0], **({"x": titles[1:]} if len(titles) > 1 else {}), "a": artist,
                "y": int(f[2]) if len(f) > 2 and f[2].isdigit() else 0, "c": cat,
                **({"g": ",".join(tags)} if tags else {}),
                **({"s": f[4]} if len(f) > 4 and f[4] else {}),
                **({"p": e[0], "r": e[1] or ""} if e and e[0] else {}),
                "q": f[5] if len(f) > 5 else "",
                **({"st": store} if store else {}),
                "k": "b" + format(h, "x"),
            })
    # 專屬歌單：自家音檔（data/own/<歌單>/），不到 Apple 查
    own = D / "own.txt"
    if own.exists():
        cat, lst = None, None
        for line in own.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("@"):
                cat, lst = line[1:].split()[:2]
                continue
            f = [c.strip() for c in line.split("|")]
            titles = [t.strip() for t in f[0].split("/") if t.strip()]
            files = [x.strip() for x in f[5].split(",") if x.strip()]  # 可以有好幾段片段，遊戲每局隨機挑一段
            files = [x for x in files if (D / "own" / lst / x).exists()]
            if not files:
                missing += 1
                continue
            tags = [lst, "x"] + [t for t in (f[3].split(",") if f[3] else []) if t not in (lst, "x")]
            cover = D / "own" / lst / "cover.svg"
            out.append({
                "t": titles[0], **({"x": titles[1:]} if len(titles) > 1 else {}), "a": f[1],
                "y": int(f[2]) if f[2].isdigit() else 0, "c": cat, "g": ",".join(tags),
                **({"s": f[4]} if f[4] else {}),
                "p": "own/" + lst + "/" + files[0], "o": 1,
                **({"v": ["own/" + lst + "/" + x for x in files[1:]]} if len(files) > 1 else {}),
                **({"r": "own/" + lst + "/cover.svg"} if cover.exists() else {}),
                "k": "b" + format(fnv(titles[0] + "|" + f[1] + "|" + lst), "x"),
            })
    return {"pre": prefix, "songs": out}, missing


if __name__ == "__main__":
    bank, missing = build()
    print(len(bank["songs"]), "首有試聽，", missing, "首沒有", file=sys.stderr)
    print(json.dumps(bank, ensure_ascii=False, separators=(",", ":")))
