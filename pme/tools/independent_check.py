#!/usr/bin/env python3
"""獨立複核：依規格書從頭重寫世界枚舉、條件判定與子集枚舉，不引用引擎的任何程式碼。

用法：
  python3 tools/independent_check.py out/official/cases.private.jsonl [...]
  python3 tools/independent_check.py --bounds      # 重新求各真實世界的最少張數下界（規則 v1）
  python3 tools/independent_check.py --tables out/tables.jsonl   # 交換線索的發牌結果（tools/export-tables.ts 產生）
依案件的 rulesetVersion 選用規則：v1 有 576 個世界；v2（物件也在房間裡）和 v3（再加證詞）有 4,608 個；
v4（五節車廂、一節是空的）和 v5（再加證詞）有 23,040 個。
v6–v9 依序是 v2–v5 加上共犯：可能有一名共犯，他和兇手有同一個動機，而且就在案發地點隔壁。
五人測試世界（five-test*）：五個人、五個房間排成一列，每間一人、一件物件；v2、v3 有 144,000 個世界，v6、v7 有 236,160 個。
五人的牌組是 10–16 張。
郵輪謎案（cruise*）：四人、五處場所圍成一圈，一處是空的（v4、v5、v8、v9）。
靜僻孤島（island*）：五人、五處地點，山莊在中間連到另外四處（v2、v3、v6、v7）。
相鄰關係一律照各場景列出的相鄰清單判斷，不假設排成一列。
"""
import itertools, json, sys
from collections import Counter

PEOPLE = {"A": ["debt", "inheritance"], "B": ["reputation", "debt"], "C": ["reputation", "rivalry"], "D": ["inheritance", "rivalry"]}
ROOMS = "LHSG"                       # 一直線：圖書室—大廳—書房—溫室
WEAPONS = ["W1", "W2", "W3"]
OBJECTS = ["O1", "O2", "O3", "O4"]
PAIRS = [(p, m) for p in PEOPLE for m in PEOPLE[p]]


# 夜行列車：人物、車廂、物件都和霧港宅邸不同
TRAIN_PEOPLE = {"P1": ["debt", "blackmail"], "P2": ["jealousy", "blackmail"], "P3": ["grudge", "debt"], "P4": ["jealousy", "grudge"]}
CARS = ["T1", "T2", "T3", "T4", "T5"]   # 一直線：頭等車—餐車—臥鋪車—行李車—觀景車
LUGGAGE = ["Q1", "Q2", "Q3", "Q4"]
# 五人測試世界
FIVE_PEOPLE = {"F1": ["debt", "blackmail"], "F2": ["jealousy", "blackmail"], "F3": ["grudge", "debt"], "F4": ["jealousy", "grudge"], "F5": ["blackmail", "grudge"]}
FIVE_ROOMS = ["R1", "R2", "R3", "R4", "R5"]   # 一直線
FIVE_OBJECTS = ["X1", "X2", "X3", "X4", "X5"]
# 郵輪謎案、靜僻孤島
CRUISE_PEOPLE = {"K1": ["insurance", "blackmail"], "K2": ["insurance", "romance"], "K3": ["romance", "gambling"], "K4": ["gambling", "blackmail"]}
CRUISE_PLACES = ["C1", "C2", "C3", "C4", "C5"]; CRUISE_OBJECTS = ["V1", "V2", "V3", "V4"]
ISLAND_PEOPLE = {"N1": ["inheritance", "betrayal"], "N2": ["betrayal", "grudge"], "N3": ["grudge", "blackmail"], "N4": ["blackmail", "jealousy"], "N5": ["jealousy", "inheritance"]}
ISLAND_PLACES = ["I1", "I2", "I3", "I4", "I5"]; ISLAND_OBJECTS = ["Y1", "Y2", "Y3", "Y4", "Y5"]
line = lambda xs: [(a, b) for a, b in zip(xs, xs[1:])]
ADJ = {frozenset(e) for e in line(ROOMS) + line(CARS) + line(FIVE_ROOMS) + line(CRUISE_PLACES) + [("C5", "C1")] + [("I1", x) for x in ISLAND_PLACES[1:]]}
def adjacent(a, b): return frozenset((a, b)) in ADJ


class Rules:
    """一個規則版本的全部可能世界。世界＝(兇手, 動機, 使用物件, 人物位置, 物件位置, 共犯)；沒有共犯規則時，共犯是 None。"""
    def __init__(self, worlds, size, answers):
        self.worlds = worlds; assert len(worlds) == size
        self.answer = [(p, m, w, pos[p], h) for p, m, w, pos, _, h in worlds]
        self.count = len(set(self.answer)); assert self.count == answers
        self.full = (1 << size) - 1; self.bits_of = {}; self.cache = {}
        for i, x in enumerate(self.answer): self.bits_of[x] = self.bits_of.get(x, 0) | 1 << i

    def bits(self, q):
        k = json.dumps(q, sort_keys=True)
        if k not in self.cache: self.cache[k] = sum(1 << i for i, w in enumerate(self.worlds) if holds(q, w))
        return self.cache[k]

    def unique(self, left):
        if left == 0: return None
        a = self.answer[(left & -left).bit_length() - 1]
        return a if left & ~self.bits_of[a] == 0 else None


def v2_worlds():
    for perm in itertools.permutations(ROOMS):
        pos = dict(zip(PEOPLE, perm))
        for perm2 in itertools.permutations(ROOMS):
            put = dict(zip(OBJECTS, perm2)); inside = {r: o for o, r in put.items()}
            for p, m in PAIRS: yield p, m, inside[pos[p]], pos, put, None      # 使用的物件＝案發房間裡的那一件


def train_worlds():
    for empty in CARS:
        used = [r for r in CARS if r != empty]
        for perm in itertools.permutations(used):
            pos = dict(zip(TRAIN_PEOPLE, perm))
            for perm2 in itertools.permutations(used):
                put = dict(zip(LUGGAGE, perm2)); inside = {r: o for o, r in put.items()}
                for p in TRAIN_PEOPLE:
                    for m in TRAIN_PEOPLE[p]: yield p, m, inside[pos[p]], pos, put, None


def five_worlds():
    pairs = [(p, m) for p in FIVE_PEOPLE for m in FIVE_PEOPLE[p]]
    for perm in itertools.permutations(FIVE_ROOMS):
        pos = dict(zip(FIVE_PEOPLE, perm))
        for perm2 in itertools.permutations(FIVE_ROOMS):
            put = dict(zip(FIVE_OBJECTS, perm2)); inside = {r: o for o, r in put.items()}
            for p, m in pairs: yield p, m, inside[pos[p]], pos, put, None


def placed_worlds(people, places, objects):
    """每人在不同的地點；有人的地點各放一件物件；地點比人多一處時，空的那處沒有物件。"""
    pairs = [(p, m) for p in people for m in people[p]]
    for used in itertools.combinations(places, len(people)):
        for perm in itertools.permutations(used):
            pos = dict(zip(people, perm))
            for perm2 in itertools.permutations(used):
                put = dict(zip(objects, perm2)); inside = {r: o for o, r in put.items()}
                for p, m in pairs: yield p, m, inside[pos[p]], pos, put, None


def with_helper(worlds, people):
    """每個世界都展開成「沒有共犯」和「共犯是某人」：有同樣動機、在隔壁的另一個人。"""
    for p, m, w, pos, put, _ in worlds:
        yield p, m, w, pos, put, "none"
        for q in people:
            if q != p and m in people[q] and adjacent(pos[p], pos[q]): yield p, m, w, pos, put, q


V1 = Rules([(p, m, w, dict(zip(PEOPLE, perm)), None, None) for perm in itertools.permutations(ROOMS) for p, m in PAIRS for w in WEAPONS], 576, 96)
V2 = Rules(list(v2_worlds()), 4608, 128)
TRAIN = Rules(list(train_worlds()), 23040, 160)
V2_HELPER = Rules(list(with_helper(V2.worlds, PEOPLE)), 6912, 256)
TRAIN_HELPER = Rules(list(with_helper(TRAIN.worlds, TRAIN_PEOPLE)), 32256, 320)
RULES = {"v1": V1, "v2": V2, "v3": V2, "v4": TRAIN, "v5": TRAIN, "v6": V2_HELPER, "v7": V2_HELPER, "v8": TRAIN_HELPER, "v9": TRAIN_HELPER}
TESTIMONY = {"v3", "v5", "v7", "v9"}
_five = {}
SCENES = {"cruise": (CRUISE_PEOPLE, CRUISE_PLACES, CRUISE_OBJECTS, 23040, 160, 34560, 320), "island": (ISLAND_PEOPLE, ISLAND_PLACES, ISLAND_OBJECTS, 144000, 250, 201600, 500)}
def rules_of(c):
    """五人測試世界、郵輪、孤島要的時候才建，平常不佔記憶體"""
    scene = c.get("packId", "").split("-")[0]
    if scene in SCENES:
        people, places, objects, n, a, nh, ah = SCENES[scene]; helper = featureless_helper(c["rulesetVersion"])
        if scene not in _five: _five[scene] = Rules(list(placed_worlds(people, places, objects)), n, a)
        if helper and scene + "+h" not in _five: _five[scene + "+h"] = Rules(list(with_helper(_five[scene].worlds, people)), nh, ah)
        return _five[scene + "+h" if helper else scene]
    if not c.get("packId", "").startswith("five-test"): return RULES[c["rulesetVersion"]]
    if "plain" not in _five: _five["plain"] = Rules(list(five_worlds()), 144000, 250)
    if c["rulesetVersion"] in ("v6", "v7") and "helper" not in _five: _five["helper"] = Rules(list(with_helper(_five["plain"].worlds, FIVE_PEOPLE)), 236160, 650)
    return _five["helper" if c["rulesetVersion"] in ("v6", "v7") else "plain"]
def featureless_helper(rs): return rs in ("v6", "v7", "v8", "v9")
def five(c): return c.get("packId", "").startswith(("five-test", "island"))
def places_of(t): return {"cruise": CRUISE_PLACES, "island": ISLAND_PLACES}.get(t.get("packId", "").split("-")[0])
WORLDS, ANSWER, FULL, ANSWER_BITS, bits = V1.worlds, V1.answer, V1.full, V1.bits_of, V1.bits
LEVELS = {"easy": (3, 4), "normal": (5, 6), "hard": (7, 12)}


def holds(q, world):
    p, m, w, pos, put, helper = world
    op = q["op"]
    if op == "CULPRIT_IS": return p == q["person"]
    if op == "WEAPON_IS": return w == q["weapon"]
    if op == "CRIME_ROOM_IS": return pos[p] == q["room"]
    if op == "PAIR_IS": return (p, m) == (q["person"], q["motive"])
    if op == "AT": return pos[q["person"]] == q["room"]
    if op == "ADJACENT": return adjacent(pos[q["a"]], pos[q["b"]])
    if op == "OBJECT_AT": return put[q["weapon"]] == q["room"]
    if op == "WITH": return pos[q["person"]] == put[q["weapon"]]
    if op == "EMPTY": return q["room"] not in pos.values()
    if op == "HAS_ACCOMPLICE": return helper != "none"
    if op == "ACCOMPLICE_IS": return helper == q["person"]
    if op == "SAID": return not holds(q["claim"], world) if q["person"] in (p, helper) else holds(q["claim"], world)   # 兇手和共犯說假話，其他人說真話
    if op == "NOT": return not holds(q["child"], world)
    if op == "AND": return all(holds(c, world) for c in q["children"])
    if op == "OR": return any(holds(c, world) for c in q["children"])
    raise ValueError(op)


def check(case):
    R = rules_of(case); t = case["truth"]; truth = (t["culpritId"], t["motiveId"], t["weaponId"], t["crimeRoomId"], t.get("accompliceId"))
    world = (truth[0], truth[1], truth[2], case["world"]["positions"], case["world"].get("objects"), truth[4])
    assert world in R.worlds and world[3][truth[0]] == truth[3], "真實世界不符公開規則"
    deck = case["deck"]; n = len(deck)
    assert (10 <= n <= 16) if five(case) else (8 <= n <= 12), "張數"
    masks = [R.bits(c["predicate"]) for c in deck]
    assert all(holds(c["predicate"], world) for c in deck), "有假線索"
    assert all(0 < bin(m).count("1") < len(R.worlds) for m in masks) and len(set(masks)) == n, "永真或重複"
    speakers = sorted(c["predicate"]["person"] for c in deck if c["predicate"]["op"] == "SAID")
    people = sorted({w[0] for w in R.worlds})
    assert speakers == (people if case["rulesetVersion"] in TESTIMONY else []), "證詞應為每人一句"
    if speakers:
        rest = R.full
        for c, m in zip(deck, masks):
            if c["predicate"]["op"] != "SAID": rest &= m
        assert len({R.worlds[i][0] for i in range(len(R.worlds)) if rest >> i & 1}) > 1, "沒有證詞也能確定兇手"
    count_min = cost_min = 99
    if n <= 12:
        table = [R.full] * (1 << n); cost = [0] * (1 << n)
        for s in range(1 << n):
            if s:
                low = (s & -s).bit_length() - 1
                table[s] = table[s & (s - 1)] & masks[low]; cost[s] = cost[s & (s - 1)] + deck[low]["cost"]
            if R.unique(table[s]):
                count_min = min(count_min, bin(s).count("1")); cost_min = min(cost_min, cost[s])
        everything = table[-1]
    else:
        # 張數多時不存全部子集：逐張決定拿不拿，一路往下算交集，全部 2^n 種組合都會走到
        def walk(i, left, k, c):
            nonlocal count_min, cost_min
            if i == n:
                if R.unique(left): count_min = min(count_min, k); cost_min = min(cost_min, c)
                return
            walk(i + 1, left, k, c); walk(i + 1, left & masks[i], k + 1, c + deck[i]["cost"])
        walk(0, R.full, 0, 0)
        everything = R.full
        for m in masks: everything &= m
    assert R.unique(everything) == truth, "唯一解與真相不同"
    r = case["report"]["minimum"]
    assert (r["minClueCount"], r["minCost"]) == (count_min, cost_min), "最小證明不同"
    lo, hi = LEVELS[case["difficulty"]]
    if five(case) and case["difficulty"] == "hard": hi = 16
    assert lo <= count_min <= hi, "難度門檻"
    assert case["budget"] == sum(c["cost"] for c in deck), "預算"
    assert case["targetCost"] == min(cost_min + 3, case["budget"]), "目標費用"
    return case["difficulty"], truth, tuple(sorted(masks))


def catalog(weapon_is, same_person_pairs):
    at = lambda p, r: {"op": "AT", "person": p, "room": r}
    no = lambda q: {"op": "NOT", "child": q}
    either = lambda a, b: {"op": "OR", "children": [a, b]}
    pair = lambda x: {"op": "PAIR_IS", "person": x[0], "motive": x[1]}
    weapon = lambda w: {"op": "WEAPON_IS", "weapon": w}
    two = lambda xs: itertools.combinations(xs, 2)
    out = [no({"op": "CULPRIT_IS", "person": p}) for p in PEOPLE]
    out += [no(weapon(w)) for w in WEAPONS] + [either(weapon(a), weapon(b)) for a, b in two(WEAPONS)]
    if weapon_is: out += [weapon(w) for w in WEAPONS]
    out += [{"op": "CRIME_ROOM_IS", "room": r} for r in ROOMS] + [no({"op": "CRIME_ROOM_IS", "room": r}) for r in ROOMS]
    out += [no(pair(x)) for x in PAIRS] + [either(pair(x), pair(y)) for x, y in two(PAIRS) if same_person_pairs or x[0] != y[0]]
    out += [at(p, r) for p in PEOPLE for r in ROOMS] + [no(at(p, r)) for p in PEOPLE for r in ROOMS]
    out += [either(at(p, a), at(p, b)) for p in PEOPLE for a, b in two(ROOMS)]
    adj = [{"op": "ADJACENT", "a": a, "b": b} for a, b in two(PEOPLE)]
    return {bits(q) for q in out + adj + [no(q) for q in adj]}


def minimum(order, wrong, room):
    """order：錯誤世界與能排除它的卡，依「可用卡最少」排序；回傳能否用 room 張卡排除全部錯誤世界。"""
    if wrong == 0: return True
    if room == 0: return False
    excluders = next(ms for i, ms in order if wrong >> i & 1)
    return any(minimum(order, wrong & m, room - 1) for m in excluders)


def check_table(t):
    """發牌結果：線索全部為真、合起來唯一解、起手沒有人能直接破案、最少張數不低於原難度、每個對象至少兩張線索提到。"""
    R = rules_of(t); x = t["truth"]; truth = (x["culpritId"], x["motiveId"], x["weaponId"], x["crimeRoomId"], x.get("accompliceId"))
    world = (truth[0], truth[1], truth[2], t["world"]["positions"], t["world"].get("objects"), truth[4]); assert world in R.worlds
    by = {c["id"]: c for c in t["clues"]}; masks = {i: R.bits(c["predicate"]) for i, c in by.items()}
    assert all(holds(c["predicate"], world) for c in by.values()) and len(set(masks.values())) == len(by), "有假線索或重複線索"
    dealt = [i for h in t["hands"] for i in h] + t["archive"]
    assert sorted(dealt) == sorted(by), "發牌有遺漏或重複"
    def left(ids):
        m = R.full
        for i in ids: m &= masks[i]
        return m
    assert R.unique(left(by)) == truth, "唯一解與真相不同"
    assert all(R.unique(left(h)) is None for h in t["hands"]), "有人一拿到手牌就破案"
    # 比門檻少一張時，不可能排除所有錯誤世界
    wrong = R.full & ~R.bits_of[truth]; order = []
    for w in range(len(R.worlds)):
        if wrong >> w & 1: order.append((w, [m for m in masks.values() if not m >> w & 1]))
    best = {}
    for w, ms in order: best.setdefault(tuple(sorted(ms)), (w, ms))
    order = sorted(best.values(), key=lambda v: len(v[1]))
    assert not minimum(order, wrong, LEVELS[t["difficulty"]][0] - 1), "比原難度更容易"
    said = Counter(s for c in by.values() for s in mentions(c["predicate"]))
    w0 = R.worlds[0]; names = [("p", p) for p in w0[3]] + [("r", r) for r in (places_of(t) or (CARS if R in (TRAIN, TRAIN_HELPER) else FIVE_ROOMS if five(t) else ROOMS))] + [("o", o) for o in w0[4]] + ([("h", "any")] if w0[5] else [])
    assert all(said[n] >= 2 for n in names), "有對象問了會落空"
    return t["difficulty"], len(t["hands"])


def mentions(q):
    if "children" in q: return set().union(*(mentions(c) for c in q["children"]))
    if "child" in q: return mentions(q["child"])
    if "claim" in q: return {("p", q["person"])} | mentions(q["claim"])
    if q["op"] == "HAS_ACCOMPLICE": return {("h", "any")}
    if q["op"] == "ACCOMPLICE_IS": return {("h", "any"), ("p", q["person"])}
    return {("p", q[k]) for k in ("person", "a", "b") if k in q} | ({("r", q["room"])} if "room" in q else set()) | ({("o", q["weapon"])} if "weapon" in q else set())


def bounds():
    for label, args in (("規格十二種模板", (False, False)), ("規格十二種模板，另加「同一人的兩種動機」", (False, True)), ("世界包 1.1.0：加入 weapon_is", (True, False))):
        cards = catalog(*args); result = Counter()
        for i in range(576):
            true = sorted(m for m in cards if m >> i & 1)
            wrong = FULL & ~ANSWER_BITS[ANSWER[i]]
            order = [(w, [m for m in true if not m >> w & 1]) for w in range(576) if wrong >> w & 1]
            order.sort(key=lambda x: len(x[1]))
            result[next(k for k in range(1, 9) if minimum(order, wrong, k))] += 1
        print(f"{label}：最少張數分布 {dict(result)}")


if __name__ == "__main__":
    if "--bounds" in sys.argv: bounds(); sys.exit()
    if "--tables" in sys.argv:
        per = Counter(check_table(json.loads(line)) for line in open(sys.argv[-1], encoding="utf-8"))
        print(f"{sys.argv[-1]}：{sum(per.values())} 局發牌全部通過，每種難度與人數 {min(per.values())} 局以上"); sys.exit()
    for path in sys.argv[1:]:
        seen = set(); per = Counter(); answers = set()
        for line in open(path, encoding="utf-8"):
            case = json.loads(line)["case"]; total = rules_of(case).count; d, truth, sig = check(case)
            per[d] += 1; answers.add(truth); assert (truth, sig) not in seen, "重複案件"; seen.add((truth, sig))
        print(f"{path}：{sum(per.values())} 案全部通過 {dict(per)}，不同案件 {len(seen)}，答案覆蓋 {len(answers)}/{total}")
