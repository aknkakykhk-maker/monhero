"""音を合成して、配布する MP3 から測定表・波形・試聴動画を作る。"""
from pathlib import Path
import re
import argparse
import json
from concurrent.futures import ThreadPoolExecutor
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
    ('se-x-maze-stairs', 1.46, '階段を下りる', '少しずつ遠くなる靴底と砂の擦れ'),
    ('se-x-maze-gate', 2.14, '番人の門が開く', '鎖の巻き上げと落とし格子の停止'),
    ('se-x-maze-keeper', 1.95, '番人が現れる', '低い震えに金属の倍音と足踏みを重ねる'),
    ('se-x-maze-bag', .91, '袋に入れて持ち帰る', '布の揺れ、小物の落下、ひもを締める音'),
    ('se-x-beat-boss', 2.31, '大ボスの登場', '二重の大太鼓、広がる金属板と空気の震え'),
    ('se-x-beat-count', .72, '総ダメージの数字が回る', '桁が繰り上がる高速の歯と細い電子音'),
    ('se-x-beat-stop', .48, '総ダメージの確定', '桁が一斉に固定される二連の留め具と短い共鳴'),
    ('se-x-beat-wood', .48, '点の段・木', '木の胴と短い板の振動'),
    ('se-x-beat-copper', .65, '点の段・銅', '木の胴に銅の余韻を重ねる'),
    ('se-x-beat-silver', .88, '点の段・銀', '硬い二重の響きと銀の粒'),
    ('se-x-beat-gold', 1.19, '点の段・金', '低い支えと三層の金属の響き'),
    ('se-x-beat-rainbow', 1.63, '点の段・虹', '五層の共鳴に散る光と長い残響'),
    ('se-x-beat-chest', 1.48, '宝箱が開く', '錠の解除、ふたと中の宝のきらめき'),
    ('se-x-forge-light', .57, 'つち・軽く打つ', '小さな金床と短い高音'),
    ('se-x-forge-medium', .71, 'つち・打ち込む', '中域の金属共鳴と跳ね返り'),
    ('se-x-forge-heavy', .93, 'つち・重く打つ', '低い台座の振動と厚い金属の響き'),
    ('se-x-forge-heat', 1.21, '火に入れる', '炉の膨らみと飛び散る火の粉'),
    ('se-x-forge-quench', 1.41, '冷やす', '水に沈む気泡と蒸気の減衰'),
    ('se-x-forge-done', .88, 'できた・ふつう', '金床の返りと澄んだ共鳴'),
    ('se-x-forge-special', 1.74, 'できた・特別', '金床、浮き上がる高調波と光の粒'),
    ('se-x-forge-engrave', .97, '刻印を彫る', '三画の切削と刃先の振動'),
    ('se-x-weapon-cannon', 1.69, '大砲の装てんと発射', '砲弾の転がり、閉鎖、爆圧と砲身の鳴り'),
    ('se-x-weapon-combo', .91, '拳当ての連打', '間隔を縮める革の風切りと拳当ての金具'),
    ('se-x-weapon-mirror', .98, '鏡の反射', '上下に折り返す光とガラスの振動'),
    ('se-x-weapon-flag', 1.06, '旗を振る', '大きな布の返しと端のはためき'),
    ('se-x-weapon-whip', .69, '鞭のしなり', '革を引き戻す風と先端が返る瞬間の破裂'),
    ('se-x-weapon-fan', .47, '扇を開く', '扇骨の連続音と紙の張り'),
    ('se-x-weapon-bow', 1.12, '弓を引く', '弓幹のきしみと張力が増す弦の振動'),
    ('se-x-weapon-tome', .94, '魔導書をめくる', '厚い紙の擦れと魔力の余韻'),
    ('se-x-festival-scoop', .79, '金魚すくいの水', '浅い水のかき分けとすくい上げた滴'),
    ('se-x-festival-tear', .49, '紙がやぶれる', '濡れた繊維が順に切れる短い雑音'),
    ('se-x-festival-launch', 1.34, '花火が上がる', '筒の反動と上昇する笛、尾の火花'),
    ('se-x-festival-burst', 1.77, '花火が開く', '空中の破裂と遅れて散る火の粉'),
    ('se-x-festival-mochi', .65, 'もちをつく', '臼の共鳴と粘りが離れる音'),
    ('se-x-festival-top', 1.91, 'こまが回る', '回転が落ちる軸と床の擦れ'),
    ('se-x-festival-sled', 1.50, 'そりがすべる', '雪面の粒とそりの振動'),
    ('se-x-festival-snowball', .52, '雪玉が当たる', '圧縮される雪と散る粉'),
    ('se-x-festival-trim', .88, '木のかざりを付ける', '枝の揺れ、金具と小さな鈴'),
    ('se-x-festival-scroll', .96, '技の巻物が開く', '木の軸と広がる紙のひだ'),
    ('se-x-festival-learn', 1.21, '覚えた！', '上向きの光と重なる高い共鳴'),
    ('se-x-festival-shelf', .61, '棚に品を飾る', '木の棚の共鳴、品の揺れと静止'),
    ('amb-harbor', 36, '昼の港', 'うねり、泡、音高の曲線が異なるカモメと係留具'),
    ('amb-hall', 36, '石の回廊', '空洞の共鳴、石粒の散乱と壁の反射'),
    ('amb-lighthouse', 36, '夜の海と灯台', '長い波、霧笛の近接した倍音'),
    ('amb-abyss', 36, '海の底', '低い水圧音と浮上する泡の群れ'),
    ('amb-island', 36, '宝箱の島の波打ちぎわ', '砕ける短い波、細かい泡と砂粒'),
    ('amb-forest', 36, '昼の森', '樹冠を渡る風と、長さや高さの違う鳥のさえずり'),
    ('amb-insects', 36, '夜の虫', '三方向の羽音を違う間隔で振幅変調'),
    ('amb-brook', 36, '小川', '速い流れと小さな気泡の重なり'),
    ('amb-square', 36, '町の広場', '帯域雑音のざわめき、横切る足音と食器'),
    ('amb-matsuri', 36, '夏祭りの夜', '遠い太鼓の皮鳴りと雑音による人混み'),
    ('amb-snow', 36, '雪の夜', '高域を抑えた空気と枝から落ちる粉雪'),
    ('amb-canal', 36, '地下の水路', '水の流れと壁を往復する泡の反響'),
    ('amb-cavern', 36, '光る石の洞', 'わずかにずれた鈴の振動と長い残響'),
    ('amb-clock', 36, '大時計の間', '間隔が伸びて止まりかける振り子と歯車'),
    ('amb-stars', 36, '星空の底', '左右で干渉する低い持続音と非整数倍音'),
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


def strip_tags(path):
    # 再圧縮せずにタグを除去。Info ヘッダーの遅延・詰め物の記録は保つ。
    with tempfile.TemporaryDirectory() as folder:
        dest = Path(folder)/path.name
        run('-i', str(path), '-map', '0:a', '-c', 'copy', '-map_metadata', '-1',
            '-id3v2_version', '0', str(dest))
        path.write_bytes(dest.read_bytes())


def export(path, x, loop):
    src = RAW + ['-ac', str(x.shape[1]), '-i', '-']
    loud, peak = measure(src, loop, x.astype('<f4').tobytes())
    target = -30 if loop else -16
    gain = min(target-loud, -3.6-peak)
    for _ in range(3):
        run(*src, '-map', '0:a', '-c:a', 'libmp3lame', '-b:a', '128k' if loop else '160k',
            '-map_metadata', '-1', '-id3v2_version', '0', str(path),
            data=(x * 10**(gain/20)).astype('<f4').tobytes())
        strip_tags(path)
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


def verify(path, loop, duration):
    info = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(path)]))
    stream, = info['streams']
    assert not info['format'].get('tags'), path
    # FFmpeg がステレオの Info ヘッダーをストリーム情報としても表示する。
    assert stream.get('tags', {}) in ({}, {'encoder': 'Lavf'}), path
    raw = path.read_bytes()
    assert raw[:2] == b'\xff\xfb' and raw[-128:-125] != b'TAG', path
    offset = 36 if loop else 21
    assert raw[offset:offset+4] == b'Info' and raw[offset+120:offset+129] == b'Lavf'+bytes(5), path
    assert stream['codec_name'] == 'mp3' and int(stream['sample_rate']) == RATE, path
    assert int(stream['bit_rate']) == (128000 if loop else 160000), path
    assert stream['channels'] == (2 if loop else 1), path
    x = np.frombuffer(run('-i', str(path), *RAW, '-'), '<f4').reshape(-1, stream['channels'])
    assert len(x) == round(duration*RATE), path
    if loop:
        # 境界の段差を、前後各 2 秒の通常の標本間変化と比べる
        local = np.concatenate([np.diff(side, axis=0) for side in (x[:2*RATE], x[-2*RATE:])])
        assert np.all(abs(x[0]-x[-1]) <= np.max(abs(local), axis=0)), path
        assert not np.array_equal(x[:, 0], x[:, 1]), path
        return x, '—'
    onset = np.flatnonzero(abs(x[:, 0]) > .003)[0] / RATE * 1000
    band = sosfilt(butter(4, [300, 4000], fs=RATE, btype='band', output='sos'), x[:, 0])
    assert onset < 10 and np.mean(band**2) > .04*np.mean(x**2), path
    assert abs(x[-44:]).max() < .003, path
    return x, f'{onset:.2f}'


def prepare(item, review):
    name, duration, label, method = item
    path = AUDIO/(name+'.mp3')
    loop = name.startswith('amb-')
    group = '環境音' if loop else GROUP[name.split('-')[2]]
    if review:
        loud, peak = measure(['-i', str(path)], loop)
    else:
        c = Scene(name, duration)
        if loop:
            getattr(synth, name[4:])(c)
        else:
            synth.effect(c, name)
        loud, peak = export(path, c.finish(), loop)
    assert peak <= -3 and abs(loud-(-30 if loop else -16)) <= (.5 if loop else 3), name
    x, onset = verify(path, loop, duration)
    link = f'[{name}](../../../monster-hero/audio/{name}.mp3)'
    if loop:
        plot(name, label, x)
        link += f' [波形]({name}.png)'
        clip = x[:8*RATE].copy()
        clip[:4410] *= np.linspace(0, 1, 4410)[:, None]
        clip[-4410:] *= np.linspace(1, 0, 4410)[:, None]
    else:
        clip = np.zeros((int(np.ceil((duration+.72)*5))*(RATE//5), 2))
        clip[8820:8820+len(x)] = x
    row = f'|{group}・{label}|{link}|{duration}|{loud}|{peak}|{onset}|{method}|'
    print(name, loud, peak, onset, flush=True)
    return (name, label, group, clip), row, path.stat().st_size


def preview(pair):
    with tempfile.TemporaryDirectory() as folder:
        video(Path(folder), *pair)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--review', action='store_true', help='既存の MP3 を検査し、資料だけ作り直す')
    args = parser.parse_args()
    DOC.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        items, rows, sizes = zip(*pool.map(lambda item: prepare(item, args.review), TRACKS))
        assert sum(sizes) <= 25000000
        se = [item for item in items if item[0].startswith('se-')]
        amb = [item for item in items if item[0].startswith('amb-')]
        list(pool.map(preview, [(items, 'kikikurabe'), (se, 'kikikurabe-se'), (amb, 'kikikurabe-amb')]))
    plots = '\n\n'.join(f'![{label}の末尾2秒と先頭2秒]({name}.png)' for name, label, *_ in amb)
    (DOC/'README.md').write_text(f"""# 番号21　効果音と環境音

[通しで聞く](kikikurabe.mp4) ／ [効果音 {len(se)} 本](kikikurabe-se.mp4) ／ [環境音 {len(amb)} 本・各8秒](kikikurabe-amb.mp4)

MP3 は合計 {sum(sizes):,} バイト。すべて 44.1 kHz。試聴動画の効果音には表示のため前後に間を置き、環境音の抜粋だけ両端を 0.1 秒ずつフェードした。
**聞いて確かめていない。** 扉ごとの材質、スマホでの聞き分け、環境音のつなぎ目は実際の再生で確認してほしい。

依頼表は内訳を優先。ビートアタックは木・銅・銀・金・虹を分けて9本、作る・鍛えるは刻印まで8本。
大砲は装てんから発射まで連続、花火は上昇と開花を別々にした。
既存の命中音や操作音は追加していない。弓は張力の変化、鞭はしなり、数字は総ダメージの桁送りに合わせた専用音。

## 一覧

効果音はモノラル 160 kbps。基準の se-bq-h-cut-l と同じ条件で約 −16 LUFS を目標にし、真のピークの上限を優先。
環境音はステレオ 128 kbps。値は MP3 を復号して FFmpeg の ebur128 で測った。短い効果音も測れるよう測定時だけ末尾に 0.4 秒の無音を追加。
開始は振幅の絶対値が 0.003 を超えるまでの時間。秒数は復号後の標本数から検証した。

|場面|音源|秒|LUFS|dBTP|開始 ms|作り方|
|---|---|---:|---:|---:|---:|---|
""" + '\n'.join(rows) + f"""

## 作り直し

[合成処理](../../../tools/art-sources/se-amb-1231/synth.py) と [書き出し・検査](../../../tools/art-sources/se-amb-1231/make.py) を使用。
外部音源、録音、声、曲は不使用。ファイル名ごとに乱数の種を固定し、正弦波と帯域を絞った雑音で作った。
Python 3、NumPy、SciPy、Pillow、FFmpeg（libmp3lame、libx264）、ffprobe、Noto Sans CJK Bold が必要。
リポジトリの直下で次を実行する。末尾に `--review` を付けると MP3 を変更せず検査と資料生成を行う。

```sh
python3 -B tools/art-sources/se-amb-1231/make.py
```

## 環境音のつなぎ目

背景の雑音は 1 秒分を等電力で交差させ、余韻は先頭へ折り返した。遅延と詰め物を除いて復号できるよう MP3 の長さ情報を保持。ID3 タグは除去済み。FFmpeg では Info ヘッダーの識別子 Lavf がストリーム情報に表示される場合がある。
再生側でも復号後の全区間を隙間なく繰り返す想定。中央の金色の線が境界。上が左、下が右。左右共通の倍率で表示。

{plots}
""", encoding='utf-8')


if __name__ == '__main__':
    main()
