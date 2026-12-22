#!/usr/bin/env python3
"""曲を楽器ごと(ドラム・ベース・歌・そのほか)に分け、パートごとの「鳴った音」を書き出す(2026-12-22・譜面生成ツールの作り替え)。

  stems.py --audio <mp3> --out <曲>-v4-stems.json [--work <分けた音を置く場所>]

いまの解析(rhythm-audio-analyze-v3.js)は混ざった音のまま頭を拾うので、「どの楽器の音か」「旋律の高さ」が当たりにくい。
ここは分けてから拾う。音は手元で処理し、外へは送らない。分けた音(wav)はリポジトリに置かない。
用意は bash tools/programs/install.sh stems(1回だけ)。書き出しは小さい JSON だけで、生成器はこれを読む。既存の解析ファイルには触らない。
"""
import argparse, json, os, subprocess, sys, time
import numpy as np
from scipy.ndimage import maximum_filter1d, median_filter
from scipy.signal import resample_poly

SR = 44100
HOP = 220            # 約5ms
FFT = 2048
DRUM_LAG = 17         # 太鼓の時刻のくせ(作り物の音で測ると 17ms 早く出る。窓の広さのぶん)
PARTS = ['drums', 'bass', 'other', 'vocals']


def read_pcm(path, sr=SR, channels=2):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', str(channels), '-ar', str(sr), '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, channels).T.copy()


def separate(audio, work):
    """分けた音を返す。work にあれば使い回す(同じ曲で作り直すときに待たない)"""
    files = {p: os.path.join(work, p + '.wav') for p in PARTS}
    if all(os.path.exists(f) for f in files.values()):
        return {p: read_pcm(f).mean(0) for p, f in files.items()}
    import torch, soundfile as sf
    from demucs.pretrained import get_model
    from demucs.apply import apply_model
    model = get_model('htdemucs')
    model.eval()
    x = torch.from_numpy(read_pcm(audio))
    ref = x.mean(0)
    mu, sd = ref.mean(), ref.std()
    with torch.no_grad():  # shifts=0 … 乱数を使わない(同じ曲は毎回同じ結果)
        y = apply_model(model, ((x - mu) / sd)[None], shifts=0, overlap=.1, device='cpu')[0] * sd + mu
    os.makedirs(work, exist_ok=True)
    out = {}
    for name, z in zip(model.sources, y):
        z = z.numpy()
        sf.write(files[name], z.T, SR, subtype='PCM_16')
        out[name] = z.mean(0)
    return out


def spectrum(x):
    win = np.hanning(FFT).astype(np.float32)
    pad = np.pad(x, FFT // 2)
    n = 1 + (len(pad) - FFT) // HOP
    out = np.empty((n, FFT // 2 + 1), np.float32)
    for a in range(0, n, 2048):
        b = min(n, a + 2048)
        idx = np.arange(a, b)[:, None] * HOP + np.arange(FFT)
        out[a:b] = np.abs(np.fft.rfft(pad[idx] * win, axis=1))
    return out


def bands(mag, lo, hi, per_oct=12):
    f = np.fft.rfftfreq(FFT, 1 / SR)
    edges = lo * 2 ** (np.arange(int(np.log2(hi / lo) * per_oct) + 1) / per_oct)
    cols, prev = [], -1
    for a, b in zip(edges[:-1], edges[1:]):
        i, j = np.searchsorted(f, [a, b])
        j = max(j, i + 1)
        if i == prev:
            continue
        prev = i
        cols.append(mag[:, i:j].mean(1))
    return np.stack(cols, 1)


def flux(mag, lo, hi):
    """ゆれ(ビブラート)では上がらない立ち上がりの強さ。3コマ前(約15ms)の、隣の帯まで含めた最大と比べる"""
    b = np.log10(1 + 100 * bands(mag, lo, hi))
    ref = maximum_filter1d(b, 3, axis=1)
    d = np.zeros(len(b), np.float32)
    d[3:] = np.maximum(0, b[3:] - ref[:-3]).mean(1)
    return d


def pick(env, delta, gap_ms=45, floor=None):
    """山を拾う。時刻は立ち上がりの途中(山の半分の高さに届いた所)。窓の広さのぶん山は遅れるので"""
    r = int(.03 * SR / HOP)
    peak = maximum_filter1d(env, 2 * r + 1) == env
    base = median_filter(env, int(.35 * SR / HOP) | 1)
    thr = base + delta
    if floor is not None:
        thr = np.maximum(thr, floor)
    out, gap = [], gap_ms / 1000 * SR / HOP
    for i in np.flatnonzero(peak & (env > thr)):
        if out and i - out[-1] < gap:
            if env[i] > env[out[-1]]:
                out[-1] = i
            continue
        out.append(i)
    return out, base


def onset_time(env, i):
    half = env[i] * .5
    j = i
    while j > 0 and i - j < 8 and env[j - 1] > half:
        j -= 1
    return j * HOP / SR * 1000


def loudness(x):
    n = len(x) // HOP
    return np.sqrt((x[:n * HOP].reshape(n, HOP) ** 2).mean(1) + 1e-12)


def rank01(v):
    v = np.asarray(v, float)
    if len(v) < 2:
        return np.ones(len(v))
    return np.argsort(np.argsort(v)) / (len(v) - 1)


def drums(x, mix_peak):
    mag = spectrum(x)
    parts = {'kick': (35, 130), 'snare': (180, 5000), 'hat': (7000, 16000)}
    env = {k: flux(mag, *r) for k, r in parts.items()}
    full = flux(mag, 35, 16000)
    peaks, _ = pick(full, .035, floor=.12 * np.percentile(full, 99.5))
    lev = loudness(x)
    ref = {k: np.percentile(e, 99) + 1e-6 for k, e in env.items()}
    out = []
    for i in peaks:
        amp = lev[i:i + 10].max() if i < len(lev) else 0
        if amp < mix_peak * .008:   # 分け残りの小さな音は数えない
            continue
        v = {k: float(e[max(0, i - 4):i + 5].max() / ref[k]) for k, e in env.items()}
        kinds = [k for k in ('kick', 'snare') if v[k] > .38]
        if v['hat'] > .3 or not kinds:
            kinds.append('hat')
        out.append({'t': onset_time(full, i) + DRUM_LAG, 'kinds': kinds, 'amp': float(amp), 'flux': float(full[i])})
    return out


def pitch_activation(x, model):
    """音の高さごとの「鳴り始め」と「鳴っている」の強さ(basic-pitch の学習済みモデル。1コマ 256/22050 秒)"""
    import onnxruntime as ort
    y = resample_poly(x, 1, 2).astype(np.float32)
    win, over = 43844, 30 * 256
    step = win - over
    pad = np.concatenate([np.zeros(over // 2, np.float32), y])
    n = int(np.ceil(len(pad) / step))
    pad = np.pad(pad, (0, n * step + win - len(pad)))
    opt = ort.SessionOptions()
    opt.intra_op_num_threads = int(os.environ.get('STEMS_THREADS', '4'))
    s = ort.InferenceSession(model, opt, providers=['CPUExecutionProvider'])
    names = {o.name: o.shape for o in s.get_outputs()}
    note_name, onset_name = 'StatefulPartitionedCall:1', 'StatefulPartitionedCall:2'
    if note_name not in names:
        raise SystemExit(f'モデルの出力の名前が違う: {names}')
    inp = s.get_inputs()[0].name
    N, O = [], []
    for a in range(0, n, 8):
        batch = np.stack([pad[k * step:k * step + win] for k in range(a, min(n, a + 8))])[..., None]
        no, on = s.run([note_name, onset_name], {inp: batch})
        N.append(no)
        O.append(on)
    N, O = np.concatenate(N), np.concatenate(O)
    # 窓の送り(36164 サンプル)は1コマ(256)で割り切れない。つなぐだけだと1分で0.3秒ずれるので、コマごとに窓と位置を引き直す
    at = np.arange(len(y) // 256) * 256 + over // 2
    w = np.clip((at - over // 2) // step, 0, len(N) - 1)
    f = np.clip(np.round((at - w * step) / 256).astype(int), 0, N.shape[1] - 1)
    return N[w, f], O[w, f]


def notes_of(x, model, mix_peak, lo=21, hi=108, on_thr=.45, hold_thr=.3, min_ms=50):
    N, O = pitch_activation(x, model)
    frame = 256 / 22050 * 1000
    lev = loudness(x)
    mag = np.log10(1e-4 + spectrum(x))
    freqs = np.fft.rfftfreq(FFT, 1 / SR)
    out = []
    for p in range(max(0, lo - 21), min(88, hi - 20)):
        o, n = O[:, p], N[:, p]
        cand = [i for i in range(1, len(o) - 1) if o[i] > on_thr and o[i] >= o[i - 1] and o[i] > o[i + 1]]
        for k, i in enumerate(cand):
            stop = cand[k + 1] if k + 1 < len(cand) else len(n)
            j, low = i + 1, 0
            while j < stop and low < 6:
                low = low + 1 if n[j] < hold_thr else 0
                j += 1
            j -= low
            if (j - i) * frame < min_ms:
                continue
            t = i * frame
            f = int(t / 1000 * SR / HOP)
            amp = float(lev[f:f + 24].max()) if f < len(lev) else 0
            if amp < mix_peak * .012:
                continue
            # 細かい時刻は、その高さと倍音だけの大きさがいちばん急に増えた所で決め直す(モデルは 11.6ms 刻み)
            f0 = 440 * 2 ** ((p + 21 - 69) / 12)
            bins = [int(np.argmin(abs(freqs - f0 * h))) for h in (1, 2, 3, 4) if f0 * h < 9000]
            a, b = max(4, f - 10), min(len(mag) - 4, f + 12)
            sharp = 0
            if b > a:
                m = mag[a - 4:b + 4, bins].mean(1)
                rise = m[8:] - m[:-8]           # 前後20ms の差
                q = int(rise.argmax())
                sharp = float(rise[q])
                if sharp > .15:
                    t = (a + q) * HOP / SR * 1000
            out.append({'t': t, 'end': j * frame, 'midi': p + 21,
                        'conf': float(o[i]), 'amp': amp, 'sharp': sharp, 'body': float(n[i:j].mean())})
    out.sort(key=lambda v: (v['t'], -v['conf']))
    return out


def line_of(notes, prefer_high=.012, gap=35, leap=.02):
    """重なった音符から1本の旋律を選ぶ(同時に鳴る中で、強く・高く・前の音から離れすぎない音)"""
    groups = []
    for n in notes:
        if groups and n['t'] - groups[-1][0]['t'] < gap:
            groups[-1].append(n)
        else:
            groups.append([n])
    if not groups:
        return []
    amps = np.array([n['conf'] * .5 + n['body'] * .5 for n in notes])
    base = np.median(amps)
    score = lambda n: (n['conf'] * .5 + n['body'] * .5 - base) + prefer_high * (n['midi'] - 60) + .0006 * min(400, n['end'] - n['t'])
    prev, back = [(score(n), None) for n in groups[0]], [[None] * len(groups[0])]
    prev = [s for s, _ in prev]
    for a, b in zip(groups[:-1], groups[1:]):
        near = b[0]['t'] - a[0]['t'] < 700
        cur, bk = [], []
        for n in b:
            v = [prev[k] - (leap * max(0, abs(m['midi'] - n['midi']) - 2) if near else 0) for k, m in enumerate(a)]
            k = int(np.argmax(v))
            cur.append(v[k] + score(n))
            bk.append(k)
        prev = cur
        back.append(bk)
    k = int(np.argmax(prev))
    line = []
    for g, bk in zip(groups[::-1], back[::-1]):
        line.append(g[k])
        k = bk[k] if bk[k] is not None else 0
    return line[::-1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--audio', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--work', required=True)
    ap.add_argument('--pitch-model', required=True)
    a = ap.parse_args()
    t0 = time.time()
    x = separate(a.audio, a.work)
    t1 = time.time()
    peak = float(np.percentile(loudness(sum(x.values())), 99))
    d = drums(x['drums'], peak)
    voc = notes_of(x['vocals'], a.pitch_model, peak, 45, 88, on_thr=.35)
    oth = notes_of(x['other'], a.pitch_model, peak, 40, 104)
    bas = notes_of(x['bass'], a.pitch_model, peak, 24, 60, on_thr=.35)
    r = lambda v, k=3: round(float(v), k)
    pack = lambda list_: [[r(n['t'], 1), r(n['end'], 1), n['midi'], r(n['amp'] / peak), r(n['conf'], 2), r(n['sharp'])] for n in list_]
    frames = int(SR / HOP / 10)
    level = {}
    for p in PARTS:   # 0.1秒ごとの大きさ(曲のいちばん大きい所を1)。どのパートが前に出ているかを見る
        l = loudness(x[p])
        l = l[:len(l) // frames * frames].reshape(-1, frames).mean(1) / peak
        level[p] = [r(v, 2) for v in l]
    out = {'schemaVersion': 1, 'analysisType': 'rhythm-audio-stems-v4', 'audio': a.audio,
           'note': '楽器ごとに分けて拾った音。[始まりms, 終わりms, 高さ(MIDI), 大きさ, 確かさ, 立ち上がり]。drums は [ms, 種類, 大きさ, 立ち上がり]',
           'durationMs': r(len(x['drums']) / SR * 1000, 0), 'levelStepMs': 100,
           'drums': [[r(n['t'], 1), '+'.join(n['kinds']), r(n['amp'] / peak), r(n['flux'])] for n in d],
           'vocal': pack(line_of(voc)), 'lead': pack(line_of(oth)), 'bass': pack(line_of(bas, prefer_high=-.004)),
           'chord': [[r(n['t'], 1), n['midi']] for n in oth], 'level': level,
           'seconds': {'separate': r(t1 - t0, 1), 'pick': r(time.time() - t1, 1)}}
    with open(a.out, 'w') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(os.path.basename(a.out), {k: len(out[k]) for k in ('drums', 'vocal', 'lead', 'bass', 'chord')}, out['seconds'], flush=True)


main()
