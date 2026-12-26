#!/usr/bin/env python3
"""公開中の譜面のノーツが、曲の音の立ち上がりとそろっているかを測る(読むだけ。何も書き換えない)。

  python3 tools/mode/rhythm-chart-timing-measure.py departure kiss_mystery     曲の id を並べる(書かなければ全曲)
    --json 出力.json   数字を残す      --bpm 176   登録の速さのほかに、この速さの格子でも比べる

要る物: node・ffmpeg と numpy・librosa(python3 -m venv で別に入れる。リポジトリの依存には足さない)。先に node tools/build.js。
見る数字:
  速さ      強い打点が、登録の速さの8分の格子(±15ms)に集まる割合が、偶然の何倍か。合っていれば4倍以上・ほぼ1倍なら速さか拍の頭が違う見込み
  いちばん合う速さ  60〜220 BPM を通しで試した答え。倍・半分は同じ速さと見る
  ずれ      いちばん近い打点までの差(曲ごとの癖=中央値を引いた値)。真ん中の値と、25ms を超えるノーツの割合
速さが少しずつ変わる曲(曲の拍の表に曲線・つなぎ目がある曲)は、1つの格子に乗らないので「速さ」は低く出る。その曲は「ずれ」だけを見る。
"""
import argparse, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
HOP, SR = 64, 22050
NODE = r'''
const fs=require("fs"),vm=require("vm"),R=process.argv[1];
const c=vm.runInNewContext(fs.readFileSync(R+"/monster-hero/data/rhythm-mode.js","utf8")+"\n;({m:RHYTHM_SONGS,h:RHYTHM_HELL_CHARTS,b:RHYTHM_SONG_BEATS,d:RHYTHM_DEMO_SONG_IDS})",{});
const reg=JSON.parse(fs.readFileSync(R+"/tools/mode/authoring/rhythm-song-registry.json","utf8")).songs,tr=require(R+"/tools/mode/rhythm-runtime-notes.js").RELEASED_TRACKS,o={};
for(const id of c.d){const q=c.m.find(x=>x.songId===id),e=reg[tr[id]];if(!q||!e)continue;const n={};
  for(const d of ["EASY","NORMAL","HARD","EXPERT","MASTER"])if(q.difficulties[d])n[d]=q.difficulties[d].notes.map(x=>x.timeMs);if(c.h[id])n.HELL=c.h[id].notes.map(x=>x.timeMs);
  o[id]={name:q.displayName,audio:e.audio,beats:c.b[id],notes:n};}
console.log(JSON.stringify(o));'''


def onsets(path):
    import librosa
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32)
    L = librosa.power_to_db(librosa.feature.melspectrogram(y=y, sr=SR, n_fft=512, hop_length=HOP, n_mels=48) + 1e-7)
    lag = 6
    f = np.r_[np.zeros(lag), np.maximum(0, L[:, lag:] - L[:, :-lag]).mean(0)]
    pk = librosa.util.peak_pick(f, pre_max=12, post_max=12, pre_avg=40, post_avg=40, delta=2.0, wait=16)
    return (np.arange(len(f)) * HOP / SR - lag * HOP / SR / 2)[pk] * 1000, f[pk]


def near(n, o):
    i = np.clip(np.searchsorted(o, n), 1, len(o) - 1)
    return np.where(abs(o[i] - n) < abs(o[i - 1] - n), o[i], o[i - 1]) - n


def grid(strong, bpm, step=3.):
    """8分の格子(±15ms)に集まる割合が、偶然の何倍か。"""
    g = 30000 / bpm
    ph = np.arange(0, g, step)[:, None]
    return float((abs((strong - ph + g / 2) % g - g / 2) <= 15).mean(1).max() / (30 / g))


def measure(job):
    id, s, extra = job
    o, w = onsets(os.path.join(ROOT, s['audio']))
    strong = o[w >= np.median(w)]
    bpm = 60000 / s['beats'][0]
    # 拍の表の4つ目(つなぎ目)・5つ目(曲線)があれば、速さが変わる曲
    r = dict(id=id, name=s['name'], bpm=round(bpm, 3), steady=not any(len(x) for x in s['beats'][3:] if isinstance(x, list)), fit=round(grid(strong, bpm), 2))
    tries = [(grid(strong, b, 6), b) for b in np.arange(60, 220, .05)]
    top = max(tries)[1]
    best = max((grid(strong, b), b) for b in np.arange(top - .05, top + .051, .01))
    r['best'], r['bestFit'] = round(best[1], 2), round(best[0], 2)
    r['extra'] = {b: round(grid(strong, b), 2) for b in extra}
    r['charts'] = {}
    for d, n in s['notes'].items():
        e = near(np.array(n, float), o)
        e = e[abs(e) <= 70]
        a = abs(e - np.median(e))
        r['charts'][d] = dict(notes=len(n), mid=round(float(np.median(a)), 1), over25=round(float((a > 25).mean() * 100)), over40=round(float((a > 40).mean() * 100)))
    return r


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('songs', nargs='*')
    p.add_argument('--json')
    p.add_argument('--bpm', type=float, action='append', default=[])
    a = p.parse_args()
    r = subprocess.run(['node', '-e', NODE, ROOT], capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-600:])
    data = json.loads(r.stdout)
    bad = [x for x in a.songs if x not in data]
    if bad:
        sys.exit('公開中の曲に無い: ' + ' '.join(bad))
    out = []
    with ProcessPoolExecutor(3) as ex:
        for r in ex.map(measure, [(k, data[k], a.bpm) for k in (a.songs or data)]):
            out.append(r)
            m = r['charts'].get('MASTER') or next(iter(r['charts'].values()))
            ratio = r['best'] / r['bpm']
            same = min(abs(ratio / k - 1) for k in (.25, .5, 1, 2, 4)) < .002
            mark = '★' if m['mid'] >= 12 or m['over25'] >= 25 else '　'
            print(f"{mark}{r['id']}: 登録 {r['bpm']} BPM({r['fit']}倍){'' if r['steady'] else '・速さが変わる曲'} / いちばん合う {r['best']}({r['bestFit']}倍){'' if same else ' ←違う'}"
                  f" / MASTER のずれ 真ん中{m['mid']}ms・25ms超 {m['over25']}%" + ''.join(f' / {b} BPM {v}倍' for b, v in r['extra'].items()), flush=True)
    if a.json:
        json.dump(out, open(a.json, 'w'), ensure_ascii=False, indent=1)
