#!/usr/bin/env python3
"""ペザンテの7技、または大きなハムの11技の守り2通りを、舞台の指定した効果音とともに1本にまとめる。"""

import argparse
import json
import math
from pathlib import Path
import subprocess
import tempfile

GAME = Path(__file__).resolve().parents[4] / 'monster-hero'
AUDIO = (GAME / 'audio').resolve()
MOVES = ('でこぴん', '大ビンタ', 'ハエたたき', '竜巻アタック', 'ぐるぐるアタック', '掌打', '大でこぴん')
HAM_MOVES = ('丘越えワン・ツー', '大耳後ろ蹴り', '大耳バックナックル', '横綱回し蹴り', '横綱バックナックル', '飛び蹴り', '地下のおなら', '腹鼓大砲屁', '丘越え飛び蹴り', 'どすこい瞬撃', 'ドラゴンキック')
FPS = 30


def inspect_shot(directory, name, guard, ham=False):
    info = json.loads((directory / 'info.json').read_text(encoding='utf-8'))
    if ham and (info['chapter'] != (name in HAM_MOVES[:5]) or info['fx'] != 'full'):
        raise ValueError(f'技の組か演出の長さが不正です。{directory}')
    if (info['mv'] != name or info['guard'] != guard or info['lack']
            or not info['bout'] or not 0 < info['hit'] < info['end']):
        raise ValueError(f'技、守り、舞台のいずれかが不正です。{directory}')
    frames = math.floor(info['end'] * FPS / 1000)
    if ('drawArrays' in info or info['frames'] != frames
            or info['times'] != [round(i * 1000 / FPS) for i in range(frames)]):
        raise ValueError(f'毎秒30コマの撮影結果が必要です。{directory}')
    files = sorted(directory.glob('*.jpg'))
    if len(files) != frames or any(
            p.name != f'{i:05}.jpg' or not p.is_file() or not p.stat().st_size
            for i, p in enumerate(files)):
        raise ValueError(f'連番の画像が不足または重複しています。{directory}')
    return info


def run(*args):
    subprocess.run(['ffmpeg', '-nostdin', '-n', '-v', 'error', '-xerror', '-threads', '1',
                    '-filter_complex_threads', '1', *map(str, args)], check=True)


def clip(directory, info, output):
    inputs, filters, tracks = [], [], []
    duration = info['frames'] / FPS
    for ms, file, db, speed in info['se']:
        audio = (GAME / file).resolve()
        if not audio.is_relative_to(AUDIO) or audio.suffix != '.mp3' or not audio.is_file():
            raise ValueError(f'手元の効果音を確認できません。{file}')
        if speed is None:
            speed = 1
        if not all(math.isfinite(n) for n in (ms, db, speed)) or speed <= 0:
            raise ValueError(f'効果音の指定に誤りがあります。{file}')
        if ms > duration * 1000:
            continue
        inputs.extend(['-i', audio])
        i = len(tracks) + 1
        filters.append(
            f'[{i}:a]aresample=48000,asetrate={round(48000 * speed)},aresample=48000,'
            f'volume={db}dB,adelay={max(0, round(ms))}:all=1[a{i}]')
        tracks.append(f'[a{i}]')
    if not tracks:
        raise ValueError(f'効果音がありません。{directory}')
    filters.append(''.join(tracks) + f'amix=inputs={len(tracks)}:normalize=0,'
                   'alimiter=limit=0.94:level=false:latency=true,apad[o]')
    run('-framerate', FPS, '-i', directory / '%05d.jpg', *inputs, '-filter_complex', ';'.join(filters),
        '-map', '0:v', '-map', '[o]', '-t', duration, '-pix_fmt', 'yuv420p', '-c:v', 'libx264',
        '-threads', '2', '-preset', 'veryfast', '-crf', '21', '-c:a', 'pcm_s16le', '-ac', '2', '-ar', '48000', output)


def verify(movie, size, expected):
    streams = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-of', 'json', str(movie)]))['streams']
    video, audio = streams
    if (video['codec_name'] != 'h264' or audio['codec_name'] != 'aac'
            or f"{video['width']}x{video['height']}" != size or int(video['nb_frames']) != expected
            or abs(float(video['duration']) - float(audio['duration'])) >= 0.050):
        raise ValueError('動画の寸法、コマ数、映像と音声の長さを確認してください。')
    # 画面上下の技名・ライフが残っていても、舞台だけが単色になったコマを検出する。
    inner = '810:270:16:54' if size == '844x390' else 'iw-32:ih-200:16:100'
    stats = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-nostdin', '-xerror', '-threads', '1', '-i', str(movie),
        '-filter_threads', '1', '-vf', f'crop={inner},signalstats,metadata=print:file=-',
        '-f', 'null', '-'
    ], text=True)
    frames = []
    for row in stats.splitlines():
        if row.startswith('frame:'):
            frames.append({})
        elif row.startswith(('lavfi.signalstats.YMIN=', 'lavfi.signalstats.YMAX=')):
            key, val = row.split('=', 1)
            frames[-1][key.rsplit('.', 1)[1]] = float(val)
    if len(frames) != expected:
        raise ValueError(f'終端まで映像を読めませんでした。{len(frames)}/{expected}')
    flat = [i for i, frame in enumerate(frames) if frame['YMAX'] - frame['YMIN'] < 2]
    if flat:
        raise ValueError(f'舞台が単色のコマがあります（先頭は0）。{flat}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('prefix', type=Path, help='capture.cjs の --out に渡した値')
    parser.add_argument('output', type=Path, help='書き出す新しい mp4 ファイル')
    parser.add_argument('--size', choices=('844x390', '390x844', '320x693'), default='844x390')
    parser.add_argument('--ham', action='store_true', help='大きなハムの残り11技を連結する')
    args = parser.parse_args()
    output = args.output.absolute()
    if output.suffix.lower() != '.mp4' or output.exists() or output.is_symlink():
        parser.error('書き出し先には既存のファイルと重ならない .mp4 を指定してください。')

    shots = []
    episode = 1 if args.ham else 10
    for name in (HAM_MOVES if args.ham else MOVES):
        for judge, guard in [('bad', 0), ('good', 2)]:
            directory = Path(f'{args.prefix.absolute()}-{judge}-{args.size}') / f'{episode}-{name}'
            shots.append((directory, inspect_shot(directory, name, guard, args.ham)))
    total = sum(info['frames'] for _, info in shots)
    output.parent.mkdir(parents=True, exist_ok=True)
    # 入力の写真をそのまま残す。連結用の一覧には一時フォルダ内の連番だけを書く。
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        folder = Path(tmp)
        entries = []
        for i, (directory, info) in enumerate(shots):
            # 技ごとのAACの先頭に入る余分な時間を避け、連結まで音は非圧縮のままにする。
            part = folder / f'{i:02}.mov'
            clip(directory, info, part)
            entries.append(f'file {part.name}\n')
            print(info['tech'], info['guard'], info['frames'], flush=True)
        order = folder / 'order.txt'
        order.write_text(''.join(entries), encoding='ascii')
        movie = folder / 'sample.mp4'
        run('-f', 'concat', '-safe', '1', '-i', order, '-c:v', 'copy',
            '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', movie)
        verify(movie, args.size, total)
        movie.rename(output)
    print(f'{len(shots)}本、全{total}コマ。{output}')


if __name__ == '__main__':
    main()
