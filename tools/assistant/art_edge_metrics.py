"""助手の絵の「縁」を原本と比べて数える(助手部ナカヨシ・2026-11-28 r1126-095 追記2)。

社長「助手の画質悪い。ソラシド探偵の顔周り」「全体的に際が荒い」「新着替えでまた同じ現象。実装の仕方が悪い」。
#8044 の作り直しで、縁の掃除(透けをぼかす・縁の色を内側の色で塗り直す)が外の黒い線を肌色で塗りつぶし、
頬〜あごに白い縁取り・外の線の消え・髪先のガタガタを作っていた。それまでの検査は「縁に半透明が多いか」だけを見ていて、
原本と比べていなかったので、ぼかすほど通っていた。ここでは原本と出来上がりを同じ物差しで測り、原本より悪ければ落とす。

測る物(どれも「体の外周の帯」= 不透明(アルファ 128 以上)のうち、透明から原本の 2 画素ぶん以内の画素で測る):
  rim_lift  … 白い縁取り: 帯の明るさ(0〜255 の平均)の、原本からの浮き。原本の外の黒い線が肌色・白に塗られると上がる
  line_loss … 外の線の消え: 帯の中の暗い画素(明るさ 80 未満)の割合の、原本からの減り
  jaggy     … 縁のギザギザ: 体の輪郭の長さ(原本の画素に直した値)の、原本に対する比。髪先がちぎれる・段になると伸びる
  parts_lost … 記号の消え: 原本の体から離れた塊(怒りマーク・びっくりの線・涙・小物)のうち、出来上がりの同じ場所に残っていない物の数。1つでもあれば落ちる
  blur      … ぼやけ: 縁の半透明(16〜239)の幅(原本の画素に直した値)の、原本に対する比。ぼかすと広がる
              (幅の増えが原本の 0.4 画素以下なら落とさない。原本の縁が2値の絵で、Lanczos のわずかな半透明を落とさないため)
倍率は体の高さ(アルファ 24 より濃い所の縦の長さ)の比で決め、原本はその倍率へ Lanczos で広げた物を基準にする。出来上がりが原本の一部を切った物(立ち絵・顔)は比べない。
"""
import numpy as np
from PIL import Image

# 落とす線(2026-11-28 に、原本・原本を Lanczos で2倍にした物・AI 拡大の中間・#8044 の配信の絵で決めた。
#   原本の Lanczos 2倍・AI 拡大の中間はどれも余裕で通り、#8044 の配信の絵はソラシドの顔周りなどで落ちる)
LIMITS = {'rim_lift': 10.0, 'line_loss': 0.06, 'jaggy': 1.10, 'blur': 1.20, 'parts_lost': 0.5}
LABEL = {'rim_lift': '白い縁取り', 'line_loss': '外の線の消え', 'jaggy': 'ギザギザ', 'blur': 'ぼやけ', 'parts_lost': '記号の消え'}


def load(path_or_arr):
    if isinstance(path_or_arr, np.ndarray):
        return path_or_arr
    return np.array(Image.open(path_or_arr).convert('RGBA'))


def _dil(m, r):
    """まわり r 画素の四角へ太らせる(3×3 を r 回と同じ答え)。縦・横に分け、広げた物をさらにずらして重ねるので、回数が少なくて済む"""
    if r < 1:
        return m.copy()
    h, w = m.shape
    out = np.zeros((h + 2 * r, w + 2 * r), bool)
    out[r:r + h, r:r + w] = m
    c = 0
    while c < r:
        k = min(2 * c + 1, r - c)  # いまの幅 ±c とすき間なくつながる、いちばん大きいずらし
        for ax in (0, 1):
            n = out.copy()
            if ax == 0:
                n[k:] |= out[:-k]
                n[:-k] |= out[k:]
            else:
                n[:, k:] |= out[:, :-k]
                n[:, :-k] |= out[:, k:]
            out = n
        c += k
    return out[r:r + h, r:r + w]


def body_height(a):
    ys = np.nonzero((a[..., 3] > 24).any(axis=1))[0]
    return float(ys.max() - ys.min() + 1) if len(ys) else 0.0


def _comps(sm):
    """上下左右につながった塊ごとの (行, 列) の一覧。横に続く画素をひとまとまりにして、上の段と重なる物をつなぐ"""
    d = np.diff(np.pad(sm.astype(np.int8), ((0, 0), (1, 1))), axis=1)
    ys, x0 = np.nonzero(d == 1)
    x1 = np.nonzero(d == -1)[1]
    n = len(ys)
    root = list(range(n))

    def find(i):
        while root[i] != i:
            root[i] = root[root[i]]
            i = root[i]
        return i

    first = np.searchsorted(ys, np.arange(sm.shape[0] + 1)).tolist()
    a, b = x0.tolist(), x1.tolist()
    for y in range(1, sm.shape[0]):
        i, iend, j, jend = first[y - 1], first[y], first[y], first[y + 1]
        while i < iend and j < jend:
            if a[i] < b[j] and a[j] < b[i]:
                p, q = find(i), find(j)
                root[max(p, q)] = min(p, q)
            if b[i] < b[j]:
                i += 1
            else:
                j += 1
    groups = {}
    for i in range(n):
        groups.setdefault(find(i), []).append(i)
    return [np.concatenate([np.column_stack((np.full(b[i] - a[i], ys[i]), np.arange(a[i], b[i]))) for i in g]) for g in groups.values()]


def _quarter(a):
    m = a[..., 3] >= 64
    h, w = m.shape
    m = np.pad(m, ((0, (-h) % 4), (0, (-w) % 4)))
    return m.reshape(m.shape[0] // 4, 4, m.shape[1] // 4, 4).any(axis=(1, 3))


def _box(a):
    ys, xs = np.nonzero(a[..., 3] > 24)
    return xs.min(), ys.min()


def parts_lost(A, B, s):
    """記号の消え: 原本の、体から離れた塊(怒りマーク・びっくりの線・涙・小物。原本で 12 画素四方の倍より大きい物)のうち、
    出来上がりの同じ場所(体の箱の左上でそろえ、倍率 s で移す)に半分も残っていない物の数。
    (2026-11-29: ごみ取りで怒りマーク・びっくりの線が消えた。数だけで比べると、体とつながっただけの涙を「消えた」と数えたので場所で見る)"""
    comps = _comps(_quarter(A))
    if len(comps) < 2:
        return 0.0
    big = max(len(P) for P in comps)
    ax, ay = _box(A)
    bx, by = _box(B)
    mb = B[..., 3] >= 64
    r = max(2, int(round(3 * s)))
    p = np.pad(mb, r)
    near = np.zeros_like(mb)
    for dy in range(-r, r + 1, max(1, r // 2)):
        for dx in range(-r, r + 1, max(1, r // 2)):
            near |= p[r + dy:r + dy + mb.shape[0], r + dx:r + dx + mb.shape[1]]
    lost = 0
    for P in comps:
        if len(P) == big or len(P) * 16 < 2 * 144:
            continue
        ys = ((P[:, 0] * 4 + 2 - ay) * s + by).astype(int)
        xs = ((P[:, 1] * 4 + 2 - ax) * s + bx).astype(int)
        ok = (ys >= 0) & (ys < mb.shape[0]) & (xs >= 0) & (xs < mb.shape[1])
        cov = near[ys[ok], xs[ok]].mean() if ok.any() else 0.0
        if cov < 0.5:
            lost += 1
    return float(lost)


def measure(a, s=1.0):
    """1枚の縁の数(s = 原本の1画素がこの絵の何画素か)"""
    al = a[..., 3]
    solid = al >= 128
    r = max(1, int(round(2 * s)))
    band = solid & _dil(~solid, r)
    n = int(band.sum())
    # 明るさは 64 行ずつ求めて、帯の画素だけ残す(絵の全部を一度に小数にすると、1枚で数百MB使う)
    w3 = np.array([0.299, 0.587, 0.114], np.float32)
    lum = np.concatenate([(a[y:y + 64, :, :3].astype(np.float32) @ w3)[band[y:y + 64]] for y in range(0, a.shape[0], 64)])
    # 輪郭の長さ: 縦横のとなりで solid が変わる所の数
    per = int((solid[1:, :] != solid[:-1, :]).sum() + (solid[:, 1:] != solid[:, :-1]).sum())
    # 縁の半透明: 輪郭から原本の3画素以内だけ数える(体から離れた光・もやは縁の幅に入れない)
    rz = max(1, int(round(3 * s)))
    zone = _dil(solid, rz) & _dil(~solid, rz)
    semi = int(((al > 16) & (al < 240) & zone).sum())
    return {
        'lum': float(lum.mean()) if n else 0.0,
        'dark': float((lum < 80).mean()) if n else 0.0,
        'per': per / s,
        'width': (semi / max(per, 1)) / s,
    }


def compare(src, out, s=None):
    """原本と出来上がりを比べる。返すのは ({rim_lift, line_loss, jaggy, blur}, 倍率)"""
    A, B = load(src), load(out)
    if s is None:
        s = body_height(B) / max(body_height(A), 1.0)
    # 基準は「原本を同じ倍率へ Lanczos で広げた物」(art_edge.compose の透けと同じ作り方)。原本の大きさのままと比べると、
    #   2値に近い縁を広げたときの補間そのものを「ぼやけ」と数えてしまう(きゅうこの冬服で ×1.48 になった)
    A0 = A
    if abs(s - 1.0) > 0.05:
        im = Image.fromarray(A)
        A = np.array(im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS))
        m0 = measure(A, s)
    else:
        m0 = measure(A, 1.0)
    m1 = measure(B, s)
    return {
        'rim_lift': m1['lum'] - m0['lum'],
        'line_loss': m0['dark'] - m1['dark'],
        'jaggy': m1['per'] / max(m0['per'], 1e-6),
        'blur': m1['width'] / max(m0['width'], 1e-6),
        'blur_px': m1['width'] - m0['width'],
        'parts_lost': parts_lost(A0, B, s),
    }, s


# ぼやけは比と幅の両方で見る(原本の縁が2値=幅ほぼ0の絵は、比だけだと 1 画素の半透明でも何倍にもなる)
BLUR_PX = 0.4  # 縁の半透明の幅の増え(原本の画素)


def failures(d):
    return [k for k, lim in LIMITS.items() if d[k] > lim and (k != 'blur' or d.get('blur_px', 9) > BLUR_PX)]


def fmt(d):
    return ' '.join('%s %d' % (LABEL[k], d[k]) if k == 'parts_lost' else '%s %+.1f' % (LABEL[k], d[k]) if k == 'rim_lift' else
                    ('%s %+.3f' % (LABEL[k], d[k]) if k == 'line_loss' else '%s ×%.2f' % (LABEL[k], d[k])) for k in LIMITS)
