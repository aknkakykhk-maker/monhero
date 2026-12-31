"""音を合成して、配布する MP3 から測定表・波形・試聴動画を作る。"""
from pathlib import Path
import re
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.signal import butter, sosfilt

import synth
from synth import RATE, Scene

ROOT = Path(__file__).resolve().parents[3]
AUDIO = ROOT / 'monster-hero/audio'
DOC = ROOT / 'docs/progress/se-amb-1231'
TRACKS = [
    ('se-x-maze-iron', 1.68, '武器の重い扉', '鉄の掛け金、減速する歯車、戸当たり'),
    ('se-x-maze-crystal', 1.89, '石と結晶の扉', '低い摩擦、石粒と結晶の共鳴'),
    ('se-x-maze-leaves', 1.16, '木の葉の扉', '枝の弾みと細かな葉擦れ'),
    ('se-x-maze-black', 2.16, '黒い門', '下降するうなりと吸い込み、低い衝撃'),
    ('se-x-maze-shop', 1.42, '木の店の扉', '木の掛け金、蝶番のきしみと二重の鈴'),
    ('amb-harbor', 36, '昼の港', 'うねり、泡、音高の曲線が異なるカモメと係留具'),
    ('amb-hall', 36, '石の回廊', '空洞の共鳴、石粒の散乱と壁の反射'),
]
GROUP = {'maze': '無限回廊', 'beat': 'ビートアタック', 'forge': '作る・鍛える',
         'weapon': '武器', 'festival': 'モンサク'}
FF = ['ffmpeg', '-nostdin', '-hide_banner', '-y']
RAW = ['-f', 'f32le', '-ar', str(RATE)]


def run(*args, data=None):
    return subprocess.check_output(FF + ['-loglevel', 'error', *args], input=data)


def measure(source, loop, data=None):
    filters = ('' if loop else 'apad=pad_dur=0.4,') + 'ebur128=peak=true:framelog=verbose'
    result = subprocess.run(FF + source + ['-af', filters, '-f', 'null', '-'],
                            input=data, stderr=subprocess.PIPE, check=True).stderr.decode()
    return tuple(float(re.search(label + r'\s+([-\d.]+)', result)[1]) for label in ('I:', 'Peak:'))


def export(path, x, loop):
    src = RAW + ['-ac', str(x.shape[1]), '-i', '-']
    loud, peak = measure(src, loop, x.astype('<f4').tobytes())
    target = -30 if loop else -16
    gain = min(target-loud, -3.6-peak)
    for _ in range(3):
        run(*src, '-map', '0:a', '-c:a', 'libmp3lame', '-b:a', '128k' if loop else '160k',
            '-map_metadata', '-1', '-id3v2_version', '0', str(path),
            data=(x * 10**(gain/20)).astype('<f4').tobytes())
        loud, peak = measure(['-i', str(path)], loop)
        if peak <= -3.1 and (abs(loud-target) <= .2 or peak >= -3.7):
            return loud, peak
        gain += min(target-loud, -3.4-peak)
    raise ValueError((path, loud, peak))


def font(size):
    return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', size, index=0)


def wave(draw, samples, y, height, color, scale):
    for i, section in enumerate(np.array_split(samples, 800)):
        draw.line((80+i, y-round(section.max()*height/scale), 80+i,
                   y-round(section.min()*height/scale)), fill=color)


def plot(name, label, x):
    img = Image.new('RGB', (960, 276), '#101d32')
    draw = ImageDraw.Draw(img)
    draw.text((36, 12), label+'   /   '+name, font=font(22), fill='white')
    window = np.concatenate([x[-2*RATE:], x[:2*RATE]])
    for ch, color in enumerate(('#66e6d1', '#8aaaff')):
        y = 94 + ch*92
        draw.text((36, y-16), 'LR'[ch], font=font(21), fill=color)
        wave(draw, window[:, ch], y, 43, color, abs(window).max())
    draw.line((480, 52, 480, 228), '#ffcc73', 2)
    for i, tick in enumerate(['−2 s', '−1 s', '0', '+1 s', '+2 s']):
        draw.text((80+200*i, 247), tick, font=font(17), anchor='mm')
    img.save(DOC / (name+'.png'))


def card(name, label, group, i, count, clip):
    img = Image.new('RGB', (960, 540), '#101d32')
    draw = ImageDraw.Draw(img)
    color = '#66e6d1' if name.startswith('amb') else '#ffcc73'
    draw.text((78, 59), group, font=font(29), fill=color)
    draw.text((880, 59), f'{i:02d}  /  {count:02d}', font=font(26), anchor='rt', fill=color)
    draw.text((76, 135), label, font=font(50), fill='white')
    draw.text((80, 234), name+'.mp3', font=font(26), fill='#afc5dc')
    wave(draw, clip.mean(axis=1), 387, 76, color, abs(clip).max())
    draw.rectangle((0, 530, 960*i/count, 540), fill=color)
    return img


def video(tmp, items, title):
    with (tmp/'mix.raw').open('wb') as mix:
        frames = []
        for i, (name, label, group, clip) in enumerate(items, 1):
            card(name, label, group, i, len(items), clip).save(tmp/f'{i}.png')
            frames.append(len(clip)//(RATE//5))
            mix.write(clip.astype('<f4').tobytes())
    # 各カードの表示時間と音声を同じ 1/5 秒刻みでそろえる
    command = FF + ['-loglevel', 'error', '-f', 'image2pipe', '-framerate', '5',
                    '-vcodec', 'png', '-i', '-', *RAW, '-ac', '2', '-i', str(tmp/'mix.raw'),
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-c:a', 'aac',
                    '-b:a', '160k', '-movflags', '+faststart', str(DOC/(title+'.mp4'))]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as proc:
        for i, n in enumerate(frames, 1):
            proc.stdin.write((tmp/f'{i}.png').read_bytes()*n)
    if proc.returncode:
        raise RuntimeError(title)


def main():
    DOC.mkdir(parents=True, exist_ok=True)
    items = []
    rows = []
    sizes = 0
    for name, duration, label, method in TRACKS:
        c = Scene(name, duration)
        if c.loop:
            getattr(synth, name[4:])(c)
            group = '環境音'
        else:
            group = GROUP[name.split('-')[2]]
            synth.doors(c, name.split('-')[-1])
        path = AUDIO/(name+'.mp3')
        loud, peak = export(path, c.finish(), c.loop)
        sizes += path.stat().st_size
        x = np.frombuffer(run('-i', str(path), *RAW, '-'), '<f4').reshape(c.x.shape)
        if c.loop:
            plot(name, label, x)
            clip = x[:8*RATE].copy()
            clip[:4410] *= np.linspace(0, 1, 4410)[:, None]
            clip[-4410:] *= np.linspace(1, 0, 4410)[:, None]
            onset = '—'
        else:
            onset = np.flatnonzero(abs(x[:, 0]) > .003)[0] / RATE * 1000
            band = sosfilt(butter(4, [300, 4000], fs=RATE, btype='band', output='sos'), x[:, 0])
            assert onset < 10 and np.mean(band**2) > .04*np.mean(x**2), name
            onset = f'{onset:.2f}'
            clip = np.zeros((int(np.ceil((duration+.72)*5))*(RATE//5), 2))
            clip[8820:8820+len(x)] = x
        items.append((name, label, group, clip))
        link = f'[{name}](../../../monster-hero/audio/{name}.mp3)'
        if c.loop:
            link += f' [波形]({name}.png)'
        rows.append(f'|{group}・{label}|{link}|{duration}|{loud}|{peak}|{onset}|{method}|')
        print(name, loud, peak, onset, flush=True)
    assert sizes <= 25000000
    with tempfile.TemporaryDirectory() as folder:
        video(Path(folder), items, 'kikikurabe')
    (DOC/'README.md').write_text(f"""# 効果音と環境音の試聴

[聞き比べ](kikikurabe.mp4)　合計 {sizes:,} バイト（MP3）

すべてプログラムによる合成。聞いて確かめていない。

|場面|音源|秒|LUFS|dBTP|開始 ms|作り方|
|---|---|---:|---:|---:|---:|---|
""" + '\n'.join(rows) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
