#!/usr/bin/env python3
"""納品 MP4 を全コマ検査し、目視用の一覧を作る。音と譜面の照合は music.py で行う。"""
import argparse
import json
import re
import subprocess
from fractions import Fraction
from itertools import accumulate
from pathlib import Path

from PIL import Image, ImageDraw


def inspect_movie(movie, dest, stride, cuts=None):
    meta = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-of', 'json', str(movie)
    ]))['streams']
    v = next(s for s in meta if s['codec_type'] == 'video')
    a = next(s for s in meta if s['codec_type'] == 'audio')
    w, h = v['width'], v['height']
    fps = Fraction(v['avg_frame_rate'])
    size = movie.stat().st_size
    duration = float(v['duration'])
    errors = []
    if sorted([w, h]) != [1080, 1920] or fps != 60 or Fraction(v['r_frame_rate']) != 60:
        errors.append('画面の大きさ・フレームレート')
    if v['codec_name'] != 'h264' or a['codec_name'] != 'aac':
        errors.append('映像・音声形式')
    if size > 90_000_000:
        errors.append('容量')
    if abs(float(a['start_time']) - float(v['start_time'])) > .005:
        errors.append('音声の開始位置')
    if abs(float(a['duration']) - duration) > .025:
        errors.append('音声の長さ')
    tw, th, cols = (320, 180, 6) if w > h else (180, 320, 8)
    total = int(v['nb_frames'])
    selected = set(range(0, total, stride))
    edges = {total - 1}
    if cuts:
        points = list(accumulate(c['n'] for c in json.loads(cuts.read_text(encoding='utf-8'))))
        if points[-1] != total:
            raise ValueError(f'{cuts} の総コマ数が {movie} と違います')
        # 場面の切り替え直前と直後を、同じ一覧で見比べる。
        for p in points[:-1]:
            edges.update([p - 1, p])
    select = f'not(mod(n,{stride}))' + ''.join(f'+eq(n,{k})' for k in sorted(edges - selected))
    frames = sorted(selected | edges)
    # 一覧用にコマ数を間引く前に、全コマを黒味・静止検出に通す。
    vf = (f'scale={tw}:{th}:flags=fast_bilinear,format=yuv420p,'
          'blackdetect=d=0:pix_th=0.06:pic_th=0.97,freezedetect=n=0.002:d=0.4,'
          f"select='{select}'")
    scan = subprocess.run([
        'ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-xerror', '-threads', '1',
        '-filter_threads', '1', '-i', str(movie),
        '-map', '0:v:0', '-vf', vf, '-fps_mode', 'passthrough',
        '-pix_fmt', 'rgb24', '-threads', '1', '-f', 'rawvideo', 'pipe:1',
        '-map', '0:a:0', '-af', 'silencedetect=n=-50dB:d=0.08,volumedetect',
        '-f', 'null', '-'
    ], capture_output=True)
    log = scan.stderr.decode(errors='replace')
    if scan.returncode:
        raise RuntimeError(log[-2000:])
    # 末尾まで止まった時は freeze_end が無いので、開始時刻だけでも報告する。
    findings = [line.split('] ', 1)[-1] for line in log.splitlines()
                if re.search(r'black_start:|freeze_(start|end):|silence_(start|end):', line)]
    peaks = re.findall(r'max_volume: ([-.\d]+) dB', log)
    report = [f"{movie.name}  {w}x{h}  {fps} fps  {v['codec_name']}/{a['codec_name']}  "
              f"{size:,} B  映像 {duration:.3f} 秒  音声 {float(a['duration']):.3f} 秒",
              '規格 ' + ('要確認 ' + '、'.join(errors) if errors else 'OK'),
              '音声ピーク ' + ', '.join(peaks) + ' dBFS',
              '黒味・静止・無音の候補 ' + ('\n' + '\n'.join(findings) if findings else 'なし')]
    dest.mkdir(exist_ok=True, parents=True)
    print('\n'.join(report))
    (dest / 'check.txt').write_text('\n'.join(report) + '\n', encoding='utf-8')
    frame_bytes = tw * th * 3
    n = len(scan.stdout) // frame_bytes
    if n != len(frames):
        raise RuntimeError('一覧のコマ数が一致しません')
    for start in range(0, n, 24):
        count = min(24, n - start)
        sheet = Image.new('RGB', ((tw + 4) * cols, (th + 24) * ((count + cols - 1) // cols)), '#101520')
        draw = ImageDraw.Draw(sheet)
        for i in range(count):
            offset = (start + i) * frame_bytes
            tile = Image.frombytes('RGB', (tw, th), scan.stdout[offset:offset + frame_bytes])
            x, y = (i % cols) * (tw + 4) + 2, (i // cols) * (th + 24)
            sheet.paste(tile, (x, y))
            frame = frames[start + i]
            color = '#ffd160' if frame in edges else '#deefff'
            draw.text((x + 3, y + th + 4), f'{float(frame / fps):07.3f} s   #{frame}', color)
        sheet.save(dest / f'sheet-{start // 24 + 1:03}.jpg', quality=94, subsampling=0)
    return bool(errors)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('movies', type=Path, nargs='+')
    parser.add_argument('--out', type=Path, required=True, help='検査結果を置く作業用フォルダ')
    parser.add_argument('--stride', type=int, default=60, help='一覧の間隔（コマ数、既定 60）')
    parser.add_argument('--cuts', type=Path, help='encode.py に渡した編集表。継ぎ目の前後を一覧に追加する')
    args = parser.parse_args()
    if args.stride < 1:
        parser.error('--stride は正の整数')
    status = [inspect_movie(m, args.out / m.stem, args.stride, args.cuts) for m in args.movies]
    raise SystemExit(int(any(status)))
