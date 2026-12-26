#!/usr/bin/env python3
"""編集表の1コマを800サンプルとして扱い、音を通しで組む。

python3 music.py OUT SITE edit.json mix.wav [完成品.mp4 ...]
mp4指定時は再出力せず、完成品をデコードして同期を測る。
元の撮影キットの pack.py / kumu.py / oto-check.py を参考にした60fps版。
"""
import argparse
from functools import lru_cache
import json
from pathlib import Path
import re
import subprocess

import numpy as np

SR = 48000
FRAME = SR // 60
BGM = 'audio/bgm-brand-new-sky.mp3'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def ff(*args, data=None):
    return subprocess.run(['ffmpeg', '-nostdin', '-nostats', '-hide_banner', *args],
                          check=True, input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


@lru_cache(maxsize=20)
def load(file):
    raw = ff('-i', str(file), '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-').stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def mono(a):
    return a.mean(axis=1)


def width(x):
    return round(SR * x)


def fade(a, head, tail):
    for n, x in [(head, a), (tail, a[::-1])]:
        k = min(n, len(x))
        if k:
            x[:k] *= np.sin(np.linspace(0, np.pi / 2, k))[:, None]
    return a


def place(track, i, a, gain):
    start, end = max(i, 0), min(i + len(a), len(track))
    if end > start:
        track[start:end] += gain * a[start - i:end - i]


def respeed(a, rate):
    if abs(rate - 1) < .0001 or not len(a):
        return a
    x, j = np.arange(0, len(a), rate), np.arange(len(a))
    return np.stack([np.interp(x, j, c) for c in a.T], axis=1).astype(np.float32)


def effects(src, log, game, start, n):
    """押した音と Audio_ の効果音をゲームの時刻に復元。合成ノイズのループとBGMは除く。"""
    tap = np.zeros((n, 2), np.float32)
    se = np.zeros_like(tap)
    for e in log['log']:
        if e['len'] > 5 or not e['gain'] or (e['loop'] and e['gain'] >= 1):
            continue
        a = load(src.parent / f"buf-{src.name}/{e['buf']}.wav")[width(e['offset']):]
        a = respeed(a, e['rate'])
        if e['len'] < .12 and len(a) > 800 and rms(a[-len(a)//8:]) > .5 * rms(a[:len(a)//8]):
            # ゲームが音量の側で消している短い雑音。控えには音量の動きが残らないので、消え方をここで付ける
            a = a * np.exp(-np.arange(len(a)) / (len(a) * .22))[:, None].astype(np.float32)
            a[-240:] *= np.linspace(1, 0, 240)[:, None].astype(np.float32)
        limits = []
        if e.get('dur') is not None:
            limits.append(e['dur'])
        if e.get('stop') is not None:
            limits.append(e['stop'] - e['t'])
        if limits:
            k = max(0, width(min(limits)))
            if e['loop'] and len(a):
                a = np.tile(a, (k // len(a) + 1, 1))
            a = fade(a[:k].copy(), 0, 480)
        place(tap, width(e['t']) - start, a, e['gain'])
    for e in log.get('files', []):
        i = width(e['t']) - start
        if i >= n or e['t'] < -.3:
            continue
        a = load(game / e['src'].lstrip('/'))[width(e['from']):]
        a = respeed(a, e['rate'])
        if e['src'].endswith('se-bq-rise.mp3'):
            # 当たる直前に上がる音は、終わりが急に切れる。曲を下げた静かな所で目立つので、最後だけ丸める
            a = a[:width(.575)].copy()
            fade(a, 0, width(.10))
        if 'stop' in e:
            k = max(0, width(e['stop'] - e['t']))
            a = a[:k + max(240, width(e['fade']))].copy()
            fade(a, 0, max(0, len(a) - k))
        place(se, i, a, .7 * 10 ** (e['db'] / 20))
    return tap, se


def add_link(z, song, first, hold=0):
    """演奏の線から光が走って技の場面が開く時の、短い風切りと低い音"""
    import intro_sound as S
    at = next(i for i, x in enumerate(song) if x[2]) - first + hold
    whoosh = S.swell(.27, 500, 5200, 41, 2.2)[:, :] * .10
    place(z, at * FRAME - len(whoosh), whoosh.astype(np.float32), 1)
    hit = S.taiko(42)[:SR // 2]
    place(z, at * FRAME, np.repeat(hit[:, None], 2, 1).astype(np.float32), .16)
    # 曲が下がった後は、技の音の下に低い響きを薄く敷く
    quiet = len(z) / SR - at / 60 + .25
    if quiet > .6:
        place(z, at * FRAME - width(.25), S.hum(quiet).astype(np.float32), .05)


def held(log, first, hold):
    """ALL MARVELOUS で止めて待つ分だけ、その後の音を後ろへずらす"""
    if not hold:
        return log
    at, n = hold
    cut = (first + at) / 60
    for e in log['log'] + log['files']:
        if e['t'] >= cut:
            e['t'] += n / 60
            if e.get('stop') is not None:
                e['stop'] += n / 60
    return log


def play(src):
    """時計はコマを写して1回進めた後に記録される。コマの時刻を引いて曲の頭を得る。"""
    take = read(src.with_suffix('.take.json'))
    samples = read(src.with_suffix('.song.json'))
    offsets = np.array([ms / 1000 - (i + 1) / 60 for i, (t, ms, _) in enumerate(samples)
                        if ms is not None])
    clock = np.median(offsets)
    drift = np.percentile(abs(offsets - clock), 95)
    if not np.isfinite(drift) or drift > .005:
        raise ValueError(f'{src} 曲の時計の揺れ {1000 * drift:.1f}ms')
    return take, width(clock)


def lag(big, offset, small, span):
    """前後spanサンプルを探索し、音の立ち上がりを相互相関で比較。"""
    x = np.zeros(len(small) + 2 * span)
    i = offset - span
    lo, hi = max(0, i), min(len(big), i + len(x))
    x[lo-i:hi-i] = big[lo:hi]
    x, y = np.diff(x), np.diff(small)
    n = 1 << (len(x) - 1).bit_length()
    cc = np.fft.irfft(np.fft.rfft(x, n) * np.conj(np.fft.rfft(y, n)), n)[:2*span+1]
    k = int(np.argmax(cc))
    corr = cc[k] / np.sqrt((y*y).sum() * (x[k:k+len(y)]**2).sum() + 1e-14)
    return (k - span) * 1000 / SR, corr


def check_clip(src, log, song, clock):
    """撮影時の曲の断片と原曲を照合。出力の遅延補正前の時刻差も確かめる。"""
    e = next(item for item in log['log'] if 5 < item['len'] < 12)
    chunk = load(src.parent / f"buf-{src.name}/{e['buf']}.wav")
    expected = clock + width(e['t'] - e['offset'])
    # デコード直後と末尾のパディングは使わない
    d, corr = lag(mono(song[expected:expected+4*SR]), SR,
                  mono(chunk[SR:3*SR]), width(.15))
    print(f'{src.name} 曲の断片と原曲の相関 {corr:.3f} 出力遅延補正分 {d:+.2f}ms')
    if corr < .9 or abs(d) > 80:
        raise ValueError(f'{src} 曲の断片を照合できません')


def check_play(src, log, take, at, tap, se, song, clock, track, full):
    """押す音を単独で確認後、完成品で原曲と効果音をそれぞれ探す。"""
    n = len(tap)
    notes = [width(ms / 1000) - clock for ms, *_ in take['all']]
    notes = [i for i in notes if 0 <= i < n]
    if not notes:
        return
    triggers = [e for e in log['log'] if e['len'] < 4 and e['gain'] and not e['loop']]
    event_times = np.array([width(e['t']) - at for e in triggers])
    taps = []
    pulse = mono(tap)
    for i in sorted(set(notes)):
        j = np.argmin(abs(event_times - i))
        e = triggers[j]
        p = src.parent / f"buf-{src.name}/{e['buf']}.wav"
        a = respeed(load(p)[width(e['offset']):], e['rate'])
        shape = mono(a[:min(width(.045), n-i)])
        d, r = lag(pulse, i, shape, width(.025))
        taps.append((max(abs(d), abs(event_times[j] - i) * 1000 / SR), r))
    tap_err = max(d for d, _ in taps)
    tap_r = min(r for _, r in taps)
    # 始めと終わりを含む約1秒ごとの窓で、曲に対するドリフトも見る
    win = min(n, SR)
    n = min(n, full)                                  # 曲を下げ始める前まで
    checks = [lag(track, i, mono(song[i:i+win]), width(.15))
              for i in sorted({*range(0, n-win+1, SR), n-win})]
    song_err = max(abs(d) for d, _ in checks)
    song_r = min(r for _, r in checks)
    se_err, se_r = lag(track, 0, mono(se), width(.35))
    print(f'{src.name} 音符{len(notes)}個  最大差(ms) 叩く音 {tap_err:.2f} '
          f'曲 {song_err:.2f} 効果音全体 {abs(se_err):.2f}  '
          f'相関 {tap_r:.2f} / {song_r:.2f} / {se_r:.2f}')
    return (tap_err > 20 or tap_r < .5 or song_err > 10 or song_r < .25
            or abs(se_err) > 5 or se_r < .03)


def rms(x):
    return np.sqrt(np.mean(x**2) + 1e-14)


def lay_music(music, cues):
    """次の曲を少し先に入れて等パワーでつなぐ。演奏ではクロックを動かさない。"""
    for index, (dest, n, file, src, fall, sharp) in enumerate(cues):
        pre = min(width(.004 if sharp or not index else .105), src, dest)
        if index:
            pre = min(pre, cues[index-1][1] // 2)
        song = load(file)
        end = dest + n
        if src + n > len(song):
            raise ValueError(f'{file} の長さが {(src+n-len(song))/SR:.3f}秒足りません')
        if pre:
            fade(music[dest-pre:dest], 0, pre)
        level = 10**(-17 / 20) / rms(song[src:src+n])
        a = song[src-pre:src+n].copy()
        fade(a, pre or width(.003), 0)
        if fall:
            # 自然に下げる。段が付かないよう、始まりも終わりも傾き0の曲線を1本だけ掛ける
            u = np.linspace(0, 1, fall)
            a[-fall:] *= ((.5 + .5 * np.cos(np.pi * u))**1.5)[:, None]
            import intro_sound
            tail = np.zeros((fall + width(1.1), 2))
            tail[:fall] = a[-fall:]
            wet = (intro_sound.room(tail, 31, 1.) - tail) * .16
            wet[-width(.3):] *= np.linspace(1, 0, width(.3))[:, None]
            i = end - fall
            k = min(len(wet), len(music) - i)
            music[i:i+k] += (wet[:k] * level).astype(np.float32)
        music[dest-pre:end] += a * level
        print(f'曲 {dest / SR:7.3f}〜{end / SR:7.3f} {file.name} ({src / SR:.4f}秒から)')


def loudness(a):
    result = ff('-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                '-af', 'ebur128=peak=true', '-f', 'null', '-', data=a.tobytes())
    report = result.stderr.decode().split('Summary:')[-1]
    levels = [float(re.search(k + r':\s*([-\d.]+)', report)[1]) for k in ('I', 'Peak')]
    print(f'ラウドネス {levels[0]} LUFS  ピーク {levels[1]} dBTP')
    return levels[0]


def master(music, se, dest):
    # 60 fps では3の倍数以外のコマ数で、最後の1ミリ秒に端数が出る。
    window = SR // 1000
    envelope = np.pad(np.max(abs(se), axis=1), (0, -len(se) % window))
    env = envelope.reshape(-1, window).mean(axis=1)
    # 技の音が大きい間だけ曲を最大約3dB引く
    env = np.convolve(env, np.ones(120) / 120, mode='same')
    duck = 1 - .29 * np.clip(env / .11, 0, 1)
    music *= np.repeat(duck, window)[:len(music), None]
    music += se
    fade(music, 80, min(len(music)//12, width(.45)))
    gain = -14 - loudness(music)
    # 4倍オーバーサンプリング。リミッターの先読み分を戻してから48kHzにする
    fx = (f'volume={gain}dB,aresample=192000,'
          f'alimiter=limit=0.8:attack=3:release=60:level=0:latency=1,'
          f'aresample={SR},apad=whole_len={len(music)},atrim=end_sample={len(music)}')
    ff('-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', fx,
       '-c:a', 'pcm_s24le', str(dest), data=music.tobytes())
    a = load(dest)
    if len(a) != len(music):
        raise ValueError('音声の長さが編集表と一致しません')
    loudness(a)


@lru_cache(maxsize=4)
def made_sound(out, game, name):
    """出だし・比べ・最後の字の音"""
    import extra
    import intro_sound

    def get(src, first, count):
        p = out / src
        log = read(p.with_suffix('.sound.json'))
        # 60より細かい刻みで撮った演奏は、その分だけ音の時刻も延ばす(音の高さは変えない)
        take = p.with_suffix('.take.json')
        k = read(take).get('fps', 60) / 60 if src.startswith('t/') and take.exists() else 1
        if k != 1:
            for e in log['log'] + log['files']:
                e['t'] *= k
                if e.get('stop') is not None:
                    e['stop'] *= k
        return effects(p, log, game, first * FRAME, count * FRAME)
    if name != 'intro':
        return extra.sound(name, get)
    a, marks = intro_sound.build(get)
    print('出だしの太鼓(拍, 秒)', [(k, round(t, 4)) for k, t in marks])
    return a


def render(args, movie=None):
    game = args.site / 'monster-hero'
    cuts = read(args.edit)
    length = sum(c['n'] for c in cuts) * FRAME
    music = np.zeros((length, 2), np.float32)
    se = np.zeros_like(music)
    cues = []
    track = None
    if movie:
        print('検査', movie)
        decoded = load(movie)
        if abs(len(decoded) - length) > 1024:
            raise ValueError('音声の長さが編集表と一致しません')
        loudness(decoded)
        track = mono(decoded)
    dest = 0
    failed = False
    for c in cuts:
        src = args.out / c['src']
        start, n = c.get('in', 0) * FRAME, c['n'] * FRAME
        take = None
        if c.get('mute'):
            file = None
        elif c.get('ahead'):
            # 次の演奏の曲を先に立ち上げ、そのまま続ける
            t, at = play(args.out / c['ahead'])
            file, offset = game / t['url'].split('?')[0].lstrip('/'), at + c['song_at'] * FRAME
        elif c.get('bg') is not None:
            file, offset = game / BGM, c['bg'] * FRAME
        else:
            take, clock = play(src)
            file = game / take['url'].split('?')[0].lstrip('/')
            offset = clock + start
        m = n
        fall = c.get('fall', 0) * FRAME
        if c.get('fall_at') is not None:
            m = min(n, c['fall_at'] * FRAME + fall)
        if file is None:
            pass
        elif cues and file == cues[-1][2] and offset == cues[-1][3] + cues[-1][1]:
            cues[-1][1] += m
            cues[-1][4] = fall
        else:
            cues.append([dest, m, file, offset, fall, c.get('sharp')])
        if c['src'].startswith('o/'):
            if track is None:
                se[dest:dest+n] = made_sound(args.out, game, src.name)[start:start+n]
        elif c['src'] != 'poster' and (take or track is None):
            log = held(read(src.with_suffix('.sound.json')), c['in'], c.get('hold'))
            if take and track is None:
                check_clip(src, log, load(file), clock)
            tap, hits = effects(src, log, game, start, n)
            z = tap * .55 + hits * 1.5
            if take:
                add_link(z, read(src.with_suffix('.song.json')), c['in'], c['hold'][1] if c.get('hold') else 0)
            fade(z, width(.003), width(.042))
            se[dest:dest+n] = z
            print(f'{src.name} 効果音 RMS {rms(z):.3f} (打 {rms(tap):.3f}, 技 {rms(hits):.3f})')
            if track is not None:
                failed |= bool(check_play(src, log, take, start, tap, z,
                                          load(file)[offset:offset+n], offset,
                                          track[dest:dest+n], c.get('fall_at', c['n']) * FRAME))
        dest += n
    if track is None:
        lay_music(music, cues)
        master(music, se, args.wav)
    elif failed:
        raise ValueError('同期の測定値を確認してください')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    for name in ('out', 'site', 'edit', 'wav'):
        ap.add_argument(name, type=Path)
    ap.add_argument('movies', type=Path, nargs='*')
    opts = ap.parse_args()
    for movie in opts.movies or [None]:
        render(opts, movie)
