#!/usr/bin/env python3
"""長い曲を、小節の頭のきりのいい所で切ってつなぐ(手順と決まりは .claude/skills/song-short-cut/SKILL.md)。

  python3 song-cut.py look  曲.mp3                              長さ・無音・音量
  python3 song-cut.py find  曲.mp3 --work 作業 [--vocals 歌.wav]   拍の格子・小節の表・つなぐ所の候補
  python3 song-cut.py make  曲.mp3 --work 作業 --pick 1 --out cut.wav   候補の番号で切ってつなぐ
  python3 song-cut.py make  曲.mp3 --work 作業 --from-bar 0 --to-bar 48 --fade 2.4 --out cut.wav   つながずに、小節の頭で消す
  python3 song-cut.py prove cut.wav --work 作業                  つなぎ目のスペクトル図・測った数字・聴いてもらう2本

元の音源は書き換えない。小節の番号は find の表の番号(0から)。
要る物: ffmpeg と numpy・scipy・soundfile・librosa・matplotlib(入れ方はスキル)。
"""
import argparse, json, os, subprocess, sys
import numpy as np

XFADE, LEAD = .05, .085          # 重ねる長さ・小節の頭より手前でつなぐ量(秒)。拍の測り方は音の頭より約30ミリ秒遅く出るので、太鼓が鳴る前に重ね終わる値
QUIET_VOCAL = 24                 # 歌の大きさ(大きい方から2割の所)より、これだけ小さければ「歌なし」(dB)
db = lambda x: 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-7) if len(x) else -140.


def load(path):
    """ffmpeg で読む(mp3・m4a・mp4・wav)。元のサンプルレートのまま。"""
    import soundfile as sf, tempfile
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, 'a.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-vn', '-c:a', 'pcm_f32le', f], check=True)
        return sf.read(f, always_2d=True)


def clock(t):
    return f'{int(t // 60)}:{t % 60:05.2f}'


def look(a):
    x, sr = load(a.src)
    loud = np.flatnonzero(np.abs(x).max(1) > .003)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', a.src, '-vn', '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    m = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
    print(f'長さ {clock(len(x) / sr)}({len(x) / sr:.2f}秒)・{sr}Hz・{x.shape[1]}ch')
    print(f'鳴り始め {loud[0] / sr:.2f}秒・鳴り終わり {clock(loud[-1] / sr)}・大きさ {m["input_i"]} LUFS・真のピーク {m["input_tp"]} dBTP')


def grid(y, sr, beats, bpm=None):
    """拍の格子。1つの速さで通せるかも測る。"""
    import librosa
    hop = 256
    on = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
    ft = librosa.times_like(on, sr=sr, hop_length=hop)
    end = ft[-1]
    fit = lambda p, ph, lo=0., hi=None: np.interp(np.arange(ph + np.ceil(max(0, lo - ph) / p) * p, hi or end, p), ft, on).mean()
    best_phase = lambda p, lo=0., hi=None: max((fit(p, ph, lo, hi), ph) for ph in np.arange(0, p, .008))
    if bpm:
        b0 = bpm
    else:
        # 60〜200 BPM のどれにも通しで合わせ、拍とその倍・半分に音がそろう速さを選ぶ
        z = on - on.mean()
        n = 1 << 19
        F, fr = np.abs(np.fft.rfft(z, n)), np.fft.rfftfreq(n, hop / sr) * 60
        pw = lambda b: np.interp(b, fr, F)
        bs = np.arange(60, 200, .02)
        sc = (pw(bs) + pw(bs * 2) + .5 * pw(bs * 4) + .5 * pw(bs / 2)) * np.exp(-.5 * (np.log2(bs / 115) / .9) ** 2)
        order = []
        for k in np.argsort(-sc):
            if all(abs(bs[k] - o) > 1.5 for o in order):
                order.append(bs[k])
            if len(order) == 4:
                break
        print('速さの候補: ' + ' / '.join(f'{b:.2f}' for b in order) + ' BPM(先頭を使った。違えば --bpm)')
        b0 = order[0]
    for step, half in ((.02, .1), (.002, .02)):
        b0 = max((best_phase(60 / b)[0], b) for b in np.arange(b0 - half, b0 + half + step / 2, step))[1]
    if abs(b0 - round(b0)) < .004:
        b0 = float(round(b0))
    p = 60 / b0
    ph = best_phase(p)[1]
    # 速さがゆれていないか: 20秒ごとに、格子が前後どちらへずれるか
    drift = []
    for lo in np.arange(0, end - 20, 20):
        d = np.arange(-min(.07, p / 8), min(.07, p / 8), .004)
        v = [fit(p, ph + e, lo, lo + 20) for e in d]
        if max(v) > 1.15 * np.mean(v):
            drift.append((lo, d[int(np.argmax(v))] * 1000))
    # 小節の頭: 和音の変わり目と低い音
    C = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=512)
    bt = np.arange(ph, end - p, p)
    Cb = np.stack([C[:, int(t * sr / 512):max(int(t * sr / 512) + 1, int((t + p) * sr / 512))].mean(1) for t in bt])
    Cb /= np.linalg.norm(Cb, axis=1, keepdims=True) + 1e-9
    turn = np.r_[0, 1 - (Cb[1:] * Cb[:-1]).sum(1)]
    low = librosa.feature.melspectrogram(y=y, sr=sr, hop_length=hop, fmax=150, n_mels=8).sum(0)
    lowb = np.interp(bt + .03, ft, low)
    s = np.array([turn[i::beats].mean() / turn.mean() + .5 * lowb[i::beats].mean() / lowb.mean() for i in range(beats)])
    i0 = int(np.argmax(s))
    n = (len(bt) - i0) // beats
    B = np.stack([Cb[i0 + beats * k:i0 + beats * (k + 1)].ravel() for k in range(n)])
    B /= np.linalg.norm(B, axis=1, keepdims=True)
    return b0, bt[i0], n, B @ B.T, drift, np.sort(s)[::-1]


def similar_shift(m, sr, ta, tb, length, reach=.06):
    """2か所の波形が、いちばん合うずれ(サンプル)と合い方(-1〜1)。"""
    from scipy.signal import fftconvolve
    w, n = int(reach * sr), int(length * sr)
    ia, ib = int(ta * sr), int(tb * sr)
    if ia < 0 or ib - w < 0 or ib + n + w > len(m) or ia + n > len(m):
        return -1., 0
    a, c = m[ia:ia + n], m[ib - w:ib + n + w]
    cs = np.r_[0, np.cumsum(c ** 2)]
    e = cs[n:] - cs[:-n]
    r = fftconvolve(c, a[::-1], 'valid') / np.sqrt((a @ a) * e + 1e-9)
    k = int(np.argmax(r))
    return float(r[k]), k - w


def find(a):
    import librosa
    os.makedirs(a.work, exist_ok=True)
    x, sr = load(a.src)
    m = x.mean(1)
    y = librosa.resample(m.astype(np.float32), orig_sr=sr, target_sr=22050)
    bpm, b0, n, S, drift, down = grid(y, 22050, a.beats, a.bpm)
    if a.bar0 is not None:
        n = int((len(m) / sr - a.bar0) / (a.beats * 60 / bpm)); S = None; b0 = a.bar0
    bar = a.beats * 60 / bpm
    at = lambda k: b0 + k * bar
    loud = np.flatnonzero(np.abs(x).max(1) > .003)
    head, tail = loud[0] / sr, loud[-1] / sr
    print(f'速さ {bpm:.3f} BPM・1小節 {bar:.5f}秒・小節の頭 {b0:.3f}秒・{n}小節')
    worst = max((abs(d) for _, d in drift), default=0)
    steady = worst <= 30
    print(f'格子からのずれ(20秒ごと・ミリ秒): {" ".join(f"{d:+.0f}" for _, d in drift)}  → ' + ('速さは通しで同じ' if steady else '★ゆれている所がある。つなぐ前後だけで合うかを見る'))
    if len(down) > 1 and down[0] < 1.08 * down[1]:
        print('★小節の頭に自信がない。--bar0 <秒> で決めた値と聴き比べる')
    voc = None
    if a.vocals:
        v, vr = load(a.vocals)
        v = v.mean(1)
        voc = lambda t0, t1: db(v[max(0, int(t0 * vr)):int(t1 * vr)])
        ref = np.quantile([voc(at(k), at(k + 1)) for k in range(n)], .8)
        sung = lambda t0, t1: max((voc(t, t + .15) for t in np.arange(t0, t1 - .1, .15)), default=-140) > ref - QUIET_VOCAL
    else:
        print('★歌だけの音(--vocals)が無い。つなぐ所に歌が無いかは確かめていない')
        sung = lambda t0, t1: False
    rows = []
    for k in range(n):
        s = [i for i in range(k) if S is not None and S[k, i] > .985]
        rows.append(f'{k:3d} {clock(at(k))} {db(m[max(0, int(at(k) * sr)):int(at(k + 1) * sr)]):6.1f}dB {"歌" if sung(at(k), at(k + 1)) else "—"}' + (f' ={s[0]}' if s else ''))
    print('小節の表(番号・時刻・大きさ・歌・「=番号」は和音の並びが同じ小節)')
    w = 4
    for i in range(0, len(rows), w):
        print('  ' + ' | '.join(f'{r:<32}' for r in rows[i:i + w]))
    # つなぐ所: 前後1小節ずつの波形が合い、つなぎ目のまわりに歌が無い所
    lo, hi = a.min, a.max
    found = []
    calm = [k for k in range(1, n - 1) if not sung(max(0, at(k) - .5), at(k) + .5)]
    whole = tail - head
    for i in calm:
        for j in calm:
            total = whole - (j - i) * bar
            if j <= i or not lo <= total <= hi:
                continue
            if S is not None and i < len(S) and j < len(S) and S[i, j] < .9:
                continue
            r1, d1 = similar_shift(m, sr, at(i) - bar, at(j) - bar, bar)
            r2, d2 = similar_shift(m, sr, at(i), at(j), bar)
            if min(r1, r2) < .2:
                continue
            d = d2 if r2 >= r1 else d1
            found.append(dict(i=i, j=j, r1=r1, r2=r2, shift=d, off=abs(d1 - d2) / sr * 1000, total=total, at=at(i) - head))
    good = lambda f: f['off'] <= 1 and min(f['r1'], f['r2']) >= .5
    found.sort(key=lambda f: (not good(f), -(f['r1'] + f['r2'])))
    # 飛ぶ小節の数が同じ候補は、つなぐ所が違うだけで仕上がりは同じ。いちばん合う1つだけ残す
    best = {}
    for f in found:
        best.setdefault(f['j'] - f['i'], f)
    found = list(best.values())[:a.top]
    song = [sung(at(k), at(k + 1)) for k in range(n)]
    print(f'つなぐ所の候補({clock(lo)}〜{clock(hi)}になる物・合い方は1が同じ音):' + ('' if found else ' 無し → スキルの「つなげない曲」へ'))
    for q, f in enumerate(found, 1):
        print(f'  {q}. {"◎" if good(f) else "△"} 小節{f["i"]}({clock(at(f["i"]))}) → 小節{f["j"]}({clock(at(f["j"]))})・全部で {clock(f["total"])}・つなぎ目 {clock(f["at"])}'
              + (f'・歌 前{sum(song[:f["i"]])}小節 後{sum(song[f["j"]:])}小節' if a.vocals else '') +
              f'・合い方 前{f["r1"]:.2f} 後{f["r2"]:.2f}・前後のずれの差 {f["off"]:.2f}ミリ秒・格子から {f["shift"] / sr * 1000:+.2f}ミリ秒')
    if found and not good(found[0]):
        print('  ★◎が無い。△はつなぎ目が聞こえる見込みが高い → スキルの「つなげない曲」へ')
    json.dump(dict(bpm=bpm, bar=bar, b0=b0, bars=n, head=head, tail=tail, sr=sr, steady=bool(steady), picks=found), open(os.path.join(a.work, 'plan.json'), 'w'), indent=1)


def make(a):
    import soundfile as sf
    p = json.load(open(os.path.join(a.work, 'plan.json')))
    x, sr = load(a.src)
    at = lambda k: p['b0'] + k * p['bar']
    start = max(0, p['head'] - .02) if a.start is None else a.start
    end = min(len(x) / sr, p['tail'] + .5) if a.end is None else a.end
    fade_out = a.fade
    if a.pick:
        if not 1 <= a.pick <= len(p['picks']):
            sys.exit(f'候補は {len(p["picks"])} 個。--pick の番号が違う')
        f = p['picks'][a.pick - 1]
        T = int((at(f['i']) - LEAD) * sr)
        lag = int(round((f['j'] - f['i']) * p['bar'] * sr)) + f['shift']
        n = int(XFADE * sr)
        l, r = x[int(start * sr):T + n].copy(), x[T + lag:int(end * sr)].copy()
        u = np.linspace(0, 1, n)[:, None]
        q, z = l[-n:], r[:n]
        c = float(np.clip((q * z).sum() / np.sqrt((q ** 2).sum() * (z ** 2).sum() + 1e-12), 0, 1))
        # 同じ音どうしは足すと大きくなり、違う音どうしは小さくなる。合い方に合わせて、重ねる間の大きさを保つ
        g, h = np.cos(u * np.pi / 2), np.sin(u * np.pi / 2)
        mix = (q * g + z * h) / np.sqrt(1 + 2 * c * g * h)
        o = np.vstack([l[:-n], mix, r[n:]])
        splice = T / sr - start
        fade_out = 1.0 if fade_out is None else fade_out
        print(f'つなぎ目 {clock(splice)}({splice:.2f}秒・50ミリ秒で重ねた)・抜いた長さ {clock(lag / sr)}')
    else:
        if a.to_bar is None:
            sys.exit('--pick か --to-bar のどちらかを付ける')
        start = at(a.from_bar) - .045 if a.from_bar else start
        fade_out = p['bar'] if fade_out is None else fade_out
        o = x[int(max(0, start) * sr):int((at(a.to_bar) + fade_out) * sr)].copy()
        splice = None
        print(f'小節{a.to_bar}の頭({clock(at(a.to_bar))})から {fade_out:.2f}秒で消した(つなぎ目は無い)')
    k = int((.02 if splice or not a.from_bar else .005) * sr)
    o[:k] *= np.linspace(0, 1, k)[:, None]
    k = int(fade_out * sr)
    o[-k:] *= (np.cos(np.linspace(0, np.pi / 2, k)) if splice is None else np.linspace(1, 0, k))[:, None]
    sf.write(a.out, o, sr, subtype='FLOAT')
    json.dump(dict(splice=splice, length=len(o) / sr, bpm=p['bpm'], bar=p['bar'], bar_head=(at(0) - start) % p['bar']), open(os.path.join(a.work, 'cut.json'), 'w'), indent=1)
    print(f'長さ {clock(len(o) / sr)}({len(o) / sr:.2f}秒)・初めの小節の頭 {(at(0) - start) % p["bar"]:.3f}秒 → {a.out}')


def prove(a):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    x, sr = load(a.src)
    m = x.mean(1)
    c = json.load(open(os.path.join(a.work, 'cut.json')))
    mp3 = lambda name, *cut: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.src, *cut, '-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(a.work, name)], check=True)
    mp3('listen-all.mp3')
    print(f'聴いてもらう物: {a.work}/listen-all.mp3(全部)')
    t = c['splice']
    around = t if t is not None else c['length'] - 12.5
    s = max(0, around - 12.5)
    mp3('listen-around.mp3', '-ss', str(s), '-t', '25')
    print(f'  {a.work}/listen-around.mp3({"つなぎ目のまわり" if t is not None else "終わり"}25秒' + (f'・つなぎ目は {t - s:.1f}秒の所)' if t is not None else ')'))
    # 音の表情の変わり方(5ミリ秒ごと)を、つなぎ目と、ほかの小節の頭とで比べる
    if t is not None:
        import librosa
        hop = int(.005 * sr)
        M = np.log(librosa.feature.melspectrogram(y=m.astype(np.float32), sr=sr, hop_length=hop, n_fft=1024, n_mels=64) + 1e-5)
        flux = np.r_[0, np.maximum(0, np.diff(M, axis=1)).mean(0)]
        pk = lambda u: flux[max(0, int((u - .02) / .005)):int((u + .07) / .005)].max()
        others = [pk(t + k * c['bar']) for k in range(-200, 200) if k and 1 < t + k * c['bar'] < c['length'] - 2]
        step = np.abs(np.diff(m))
        j = int(t * sr)
        near, usual = step[j - int(.01 * sr):j + int(.07 * sr)].max(), np.quantile(step, .9999)
        level = [db(m[int((t + o) * sr):int((t + o + .05) * sr)]) for o in np.arange(-.3, .3, .05)]
        rank = float(np.mean(np.array(others) < pk(t)))
        print(f'つなぎ目の音の変わり方は、ほかの小節の同じ所の {rank * 100:.0f}% より大きい({"★目立つ" if rank > .97 else "ふつうの小節と同じくらい"})'
              f'・波形の飛び {near:.3f}(曲の中の大きい飛び {usual:.3f}{"・★ぷつっと鳴る見込み" if near > 1.5 * usual else ""})')
        print('つなぎ目の前後0.3秒の大きさ(50ミリ秒ごと・dB): ' + ' '.join(f'{v:.0f}' for v in level))
    fig, ax = plt.subplots(2, 1, figsize=(12, 9))
    for q, (w, ttl) in enumerate(((around, 4), (around, .6))):
        lo, hi = max(0, w - ttl), min(len(m) / sr, w + ttl)
        seg = m[int(lo * sr):int(hi * sr)]
        ax[q].specgram(seg, NFFT=2048 if q == 0 else 512, Fs=sr, noverlap=1536 if q == 0 else 448, xextent=(lo, hi), cmap='magma', vmin=-140)
        ax[q].set_ylim(0, 12000)
        ax[q].set_xlabel('sec')
        if t is not None:
            for edge in (t, t + XFADE):
                ax[q].axvline(edge, color='cyan', lw=1.2, ymax=.05)
                ax[q].axvline(edge, color='cyan', lw=1.2, ymin=.95)
    plt.tight_layout()
    plt.savefig(os.path.join(a.work, 'splice.png'), dpi=80)
    print(f'スペクトル図: {a.work}/splice.png(上=前後4秒・下=前後0.6秒。水色の印の間が重ねた所)')


if __name__ == '__main__':
    P = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = P.add_subparsers(dest='op', required=True)
    for name in ('look', 'find', 'make', 'prove'):
        q = sub.add_parser(name)
        q.add_argument('src')
        if name != 'look':
            q.add_argument('--work', required=True)
        if name == 'find':
            q.add_argument('--vocals', help='歌だけの音(demucs の vocals.wav)')
            q.add_argument('--bpm', type=float, help='速さを決めて探す(近くの値を細かく合わせる)')
            q.add_argument('--beats', type=int, default=4, help='1小節の拍の数')
            q.add_argument('--bar0', type=float, help='小節の頭の時刻(秒)を決める')
            q.add_argument('--min', type=float, default=90)
            q.add_argument('--max', type=float, default=150)
            q.add_argument('--top', type=int, default=8)
        if name == 'make':
            q.add_argument('--pick', type=int, help='find の候補の番号')
            q.add_argument('--start', type=float, help='始まり(元の音源の秒)')
            q.add_argument('--end', type=float, help='終わり(元の音源の秒)')
            q.add_argument('--from-bar', type=int, default=0)
            q.add_argument('--to-bar', type=int, help='つながずに、この小節の頭から消す')
            q.add_argument('--fade', type=float, help='終わりを消す長さ(秒)')
            q.add_argument('--out', required=True)
    a = P.parse_args()
    globals()[a.op](a)
