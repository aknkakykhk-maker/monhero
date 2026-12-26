"""第3章の仮案。Python 3.9以上、追加パッケージ・通信不要。
通常は表示だけ。--csv で同じ場所の per-win.csv を再作成する。
"""
import csv
import math
import sys
from collections import defaultdict
from pathlib import Path

NORMAL = (2, 3) * 5
HALF = (1, 2, 1, 1, 1, 2, 1, 1, 1, 2)
ITEMS = ("草", "音符", "弦", "羽根", "石", "皮", "鼓石")
PAIRS = [("草", "音符")] * 3 + [("弦", "羽根")] * 3 + [("石", "皮")] * 3 + [("石", "鼓石")]
# 素材の割当は前章と同じ。前章の提案が変わったらこの表、周回配分、費用を再確認する。
PRICE = (80, 60, 300)  # 伝説のボス素材・手下素材・かけら
DAYS_LAPS = 5
RATE = 0.6
BASE_DROP = 0.005


def rounded(x):
    return math.floor(x + 0.5)


def lap(i):
    """その日の通算 i 周目。素材ごと・敵ごとの平均値、かけら、通常武器、修行チケット。"""
    mul = [1 + min(25, 4 * (i - 1) + k) * 0.02 for k in range(4)]
    a, b = [m * 0.5 for m in mul[:3]], [mul[3]]
    return a, b, 2 * sum(mul[:3]) + 8 * mul[3], 0.12 * sum(mul[:3]) + 0.5 * mul[3], 0.05 * mul[3]


def xp(ep, i):
    base = 29 * (ep + 1)
    if not i:
        return rounded(base * (RATE / 0.8))
    # 演奏・平均Lvの超過なし。1戦ごとに本体と同じ順で丸める。
    return sum(rounded(base * 0.25 * w / 13 * RATE / 0.8 *
                       (1 + min(25, 4 * (i - 1) + k) * 0.02))
               for k, w in enumerate((1, 1, 1, 10)))


def route(label, counts, report=True):
    stock = defaultdict(list)
    rows = []
    miss = 1.0
    for ep, count in enumerate(counts, 21):
        if ep % 2:
            n = 0
        day = (ep - 19) // 2
        a, b = PAIRS[ep - 21]
        for local in range(count + 1):
            if local:
                n += 1
                sub, boss, shards, arms, ticket = lap(n)
            else:
                # 物語の平均。2戦目が手下なら12、エリートかミミックなら18。
                sub, boss, shards, arms, ticket = [2], [1], 15, 2.25, 0
            stock[a] += sub
            stock[b] += boss
            exp = xp(ep, n if local else 0)
            draw = BASE_DROP * boss[0] if ep == 30 and local else 0
            miss *= 1 - draw
            rows.append((label, day, ep, local or "初勝利", n if local else "対象外",
                         a, sum(sub), b, sum(boss), shards, arms, ticket, exp,
                         exp if local else 0, round(draw * 100, 4)))
        if report:
            print(ep, "／".join(str(row[12]) for row in rows[-count - 1:]),
                  "素材累計", *(round(sum(stock[k]), 2) for k in ITEMS))
    if report:
        print(label, "かけら・武器・チケット・経験値・共通", *(round(sum(r[i] for r in rows), 4)
              for i in range(9, 14)), "直に入手", f"{1 - miss:.4%}")
    stock["最低かけら"] = [120 + 14 * sum(counts)]
    return rows, stock, miss


def distribution(values, initial=None):
    """端数は独立の抽選。配列の添字が個数、値がその確率。"""
    p = [1.0] if initial is None else initial
    for value in values:
        n = math.floor(value + 1e-9)
        frac = max(0.0, value - n)
        p = [0.0] * n + [x * (1 - frac) + y * frac
                         for x, y in zip(p + [0.0], [0.0] + p)]
    assert abs(sum(p) - 1) < 1e-10
    return p


def target(stock, no_drop, boss, sub=None, carry=None, price=PRICE, spent=0):
    """第3章後1日5周。各行で1本に集中。追加で同じ素材を集める。
    かけらは所持0でも追加8周で100、22周で300。そろう前にボス素材が届かないことも検査。
    carry は前章で同名素材を未消費のまま持ち越した場合の独立な分布。
    """
    def start(k):
        return distribution(stock[k] + (carry[k] if carry else []))
    main = start(boss)
    side = start(sub) if sub else [1.0]
    goal = (price[0] if sub else 30) + spent
    second, shards = (price[1], price[2]) if sub else (0, 100)
    # 前章の素材を足す場合も、かけらは物語・周回分の最低量だけで足りる。
    min_shards = sum(stock["最低かけら"])
    if spent:
        min_shards -= 100
    craft, either = [], []
    cuts = (0.1, 0.5, 0.9)
    for count in range(161):
        made = sum(main[goal:]) * sum(side[second:])
        assert not made or min_shards >= shards
        got = 1 - no_drop * (1 - made)
        for p, result in [(made, craft), (got, either)]:
            while len(result) < 3 and p >= cuts[len(result)]:
                result.append(count)
        if len(craft) == 3:
            break
        a, b, *_ = lap(count % DAYS_LAPS + 1)
        main = distribution(b, main)
        if sub:
            side = distribution(a, side)
            no_drop *= 1 - BASE_DROP * b[0]
        min_shards += 14
    assert len(craft) == len(either) == 3
    return craft, either


def main():
    print("周・手下・ボス・かけら・武器・チケット")
    for i in range(1, 9):
        a, b, *rest = lap(i)
        print(i, *(round(x, 4) for x in (sum(a), sum(b), *rest)))
    rows = []
    for label, counts in [("目安", NORMAL), ("半分", HALF), ("物語のみ", (0,) * 10)]:
        print("話・初勝利から順の経験値・素材累計", *ITEMS)
        data, bag, no_drop = route(label, counts)
        if label == "目安":
            assert [round(sum(bag[k]), 2) for k in ITEMS] == [18.03, 11.3, 20.52, 13, 25.70, 11.3, 4.9]
            assert target(bag, no_drop, "鼓石", "石")[0] == [59, 62, 65]
            assert target(bag, 1, "羽根", "弦")[0] == [52, 55, 59]
        if label == "半分":
            assert round(sum(r[9] for r in data), 2) == 352.12
        if label != "物語のみ":
            rows.extend(data)
        for key in ("音符", "羽根", "皮", "鼓石"):
            print("専用", key, target(bag, 1, key)[0])
        print("伝説（作製・直接入手込み）", target(bag, no_drop, "鼓石", "石"))
        print("前章同条件・全て持越し", target(bag, no_drop, "鼓石", "石", carry=bag))
        print("第30話の専用を先に作る", target(bag, no_drop, "鼓石", "石", spent=30))
        print("伝説の費用を仮に60・60・300へ", target(bag, no_drop, "鼓石", "石", price=(60, 60, 300)))
    if "--csv" in sys.argv:
        with Path(__file__).with_name("per-win.csv").open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f, lineterminator="\n")
            w.writerow("配分 日 話 話内の周 当日通算周 手下素材 手下の個数 ボス素材 ボスの個数 かけら 通常武器本数 修行チケット枚数 1体の経験値 共通経験値 伝説の槍の抽選％".split())
            for row in rows:
                w.writerow([round(x, 5) if isinstance(x, float) else x for x in row])


if __name__ == "__main__":
    main()
