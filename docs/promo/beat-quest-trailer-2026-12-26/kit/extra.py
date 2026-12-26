"""途中の比べ2つと、最後の近日公開の前の「音で、戦え。」。

python3 extra.py frames|still <cmp1|cmp3|last> <先頭> <コマ>...   絵は OUT/o/<名前>/f%05d.jpg
比べの上下は、同じ曲・同じ譜面を実際に演奏した結果(kit/shoot.py の slip1・slip3 と play1・play3)。
"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import intro as I
from intro import W, H, CX, OUT, FPS

GOTHIC = os.getenv('GOTHIC', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
# 名前: 字, 叩きそこねた方(素材, 数字が出るコマ, 技の場面の最後のコマ), ぜんぶ叩けた方(同じ), 背景
CMP = {
    'cmp1': ('きれいに叩くほど、強い！', ('c/slip1', 67, 133), ('t/play1', 451, 531), 'story-bg/bq_op_02_windmill.jpg'),
    'cmp3': ('きれいに防ぐほど、痛くない！', ('c/slip3', 120, 143), ('t/play3', 423, 458), 'story-bg/bq_op_05_night.jpg'),
}
UP, DOWN, LEN = 24, 66, 140          # 上の数字・下の数字が出るコマ、全体の長さ
# 最後: 曲の 142.264秒・142.675秒の打点に字を落とし、143.496秒でポスターへ替わる
LAST_BG = 8523
LAST = [142.264 - LAST_BG / 60, 142.675 - LAST_BG / 60]
LAST_N = 87
SIZES = dict(cmp1=LEN, cmp3=LEN, last=LAST_N)
PW, PH = 972, 547
YA, YB = 512, 1130


def label(s, on):
    f = ImageFont.truetype(GOTHIC, 44)
    w = int(f.getlength(s)) + 64
    im = Image.new('RGBA', (w, 68))
    d = ImageDraw.Draw(im)
    d.polygon([(18, 0), (w, 0), (w - 18, 67), (0, 67)], fill='#7d4a12' if on else '#26305a')
    d.polygon([(21, 4), (w - 5, 4), (w - 21, 63), (5, 63)], fill='#ffd76a' if on else '#3c4a80')
    d.text((w / 2, 33), s, font=f, fill='#3a1d05' if on else '#dfe6ff', anchor='mm')
    a = np.asarray(im)
    return a[..., [2, 1, 0, 3]].copy()


def panel(dst, src, i, y, on, t):
    """t … 数字が出てからのコマ"""
    a = cv2.resize(I.game(src, i), (PW, PH), interpolation=cv2.INTER_AREA).astype(np.float32)
    x = (W - PW) // 2
    if not on:
        a = a * .86
    dst[y:y + PH, x:x + PW] = a
    c = np.array((96, 200, 255) if on else (150, 120, 105), np.float32)
    k = 1 + (1.0 * np.exp(-t / 9) if on and t >= 0 else 0)
    cv2.rectangle(dst, (x - 4, y - 4), (x + PW + 3, y + PH + 3), tuple(float(min(255, v * k)) for v in c), 8 if on else 5)


def compare(name, f):
    s, (sa, na, ea), (sb, nb, eb), bg = CMP[name]
    dst = I.cover(I.art(bg), 1.05 + .03 * f / LEN, .5, .4).astype(np.float32) * .42
    dst *= np.array([1.15, .95, .9], np.float32)
    ta, tb = f - UP, f - DOWN
    # 下は、上の結果が見えてから入る
    slide = np.clip((f - 28) / 9, 0, 1)
    slide = 1 - (1 - slide)**3
    panel(dst, sa, min(ea, na + ta), YA, False, ta)
    I.over(dst, label('叩きそこねた時', False), 54 + 170, YA - 30)
    if slide > 0:
        lay = dst.copy()
        panel(lay, sb, min(eb, nb + tb), YB, True, tb)
        I.over(lay, label('ぜんぶ叩けた時', True), 54 + 170, YB - 30)
        y0 = YB - 66
        sh = int((1 - slide) * W)
        dst[y0:YB + PH + 8, sh:] = lay[y0:YB + PH + 8, :W - sh]
    if tb >= 0:
        I.ring(dst, tb, CX + 230, YB + 380, 900, 22, k=.55)
        I.sparks(dst, tb, CX + 230, YB + 380, 51, 90)
    # 前半の字は始めから、後半は下の数字と同時に
    I.words(dst, s, f - 2, tb, 330, 940)
    d = np.clip(dst, 0, 255).astype(np.uint8)
    if 0 <= tb < 28:
        e = 16 * np.exp(-tb / 6)
        m = np.array([[1 + .0016 * e, 0, e * np.sin(tb * 2.4) - W / 2 * .0016 * e], [0, 1 + .0016 * e, e * np.cos(tb * 2.1) - H / 2 * .0016 * e]], np.float32)
        d = cv2.warpAffine(d, m, (W, H), borderMode=cv2.BORDER_REFLECT)
    return d


def last(f):
    a, b = (int(round(v * FPS)) for v in LAST)
    # 奥は演奏の道。字が落ちると、ノーツを叩いた光が広がる
    dst = I.highway('t/near2', 60 + f).copy()
    dst *= (.40 + .35 * np.exp(-max(0, f - b) / 9) * (f >= b))
    dst *= (.6 + .6 * I.radial(CX, 860, 900))[..., None]
    one, two = I.SLOGAN
    I.ring(dst, f - a, CX, 640, 1100, 22, (255, 210, 170), .5)
    I.ring(dst, f - b, CX, 1100, 1300, 24, k=.7)
    I.sparks(dst, f - b, CX, 1100, 61, 170)
    I.slam(f - a, I.fit(one, 900, tone='silver'), CX, 640, dst, big=2.2)
    I.slam(f - b, I.sheen(I.fit(two, 960), f - b - 14), CX, 1100, dst, big=2.4)
    out = np.clip((f - LAST_N + 8) / 8, 0, 1)
    if out:
        I.add(dst, np.ones((1, 1, 3), np.float32) * np.float32([190, 225, 255]), .55 * out**2)
    d = np.clip(dst, 0, 255).astype(np.uint8)
    x = y = 0.
    for at, p in ((a, 20), (b, 32)):
        t = f - at
        if 0 <= t < 30:
            e = p * np.exp(-t / 6.5)
            x += e * np.sin(t * 2.45)
            y += e * np.cos(t * 2.05)
    if x or y:
        d = cv2.warpAffine(d, np.array([[1, 0, x], [0, 1, y]], np.float32), (W, H), borderMode=cv2.BORDER_REFLECT)
    return d


def frame(name, f):
    return last(f) if name == 'last' else compare(name, f)


def save(job):
    name, f = job
    cv2.imwrite(str(OUT / 'o' / name / f'f{f:05d}.jpg'), frame(name, f), [cv2.IMWRITE_JPEG_QUALITY, 95])


def sound(name, effects):
    import intro_sound as S
    n = SIZES[name] * 800
    dry = np.zeros((n, 2))

    def put(a, at, g):
        i = int(round(at * S.SR))
        a = a if a.ndim > 1 else np.repeat(a[:, None], 2, 1)
        a = a[:max(0, n - i)]
        dry[i:i + len(a)] += g * a
    if name == 'last':
        put(S.taiko(71), LAST[0], .8)
        put(S.taiko(72, 1.12), LAST[1], .98)
        put(S.stone(73, .6), LAST[1] + .01, .14)
        return S.room(dry).astype(np.float32)
    _, (sa, na, _), (sb, nb, _), _ = CMP[name]
    put(S.taiko(74, 1.1), DOWN / 60, .55)
    out = S.room(dry)
    for src, num, hit, start, end, g in ((sa, na, UP, 0, DOWN - 6, .9), (sb, nb, DOWN, 28, LEN, 1.4)):
        tap, z = effects(src, num - hit + start, end - start)
        z = z * g
        z[:480] *= np.linspace(0, 1, 480)[:, None]
        z[-2400:] *= np.linspace(1, 0, 2400)[:, None]
        out[start * 800:end * 800] += z
    return out.astype(np.float32)


if __name__ == '__main__':
    mode, name = sys.argv[1:3]
    if mode == 'still':
        for v in sys.argv[4:]:
            cv2.imwrite(f'{sys.argv[3]}-{name}-{int(v):04d}.jpg', frame(name, int(v)), [cv2.IMWRITE_JPEG_QUALITY, 93])
    else:
        for name in sys.argv[2:]:
            (OUT / 'o' / name).mkdir(parents=True, exist_ok=True)
            with ProcessPoolExecutor(int(os.getenv('JOBS', '4'))) as pool:
                print(name, len(list(pool.map(save, [(name, f) for f in range(SIZES[name])], chunksize=8))))
