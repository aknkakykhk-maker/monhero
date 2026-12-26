#!/usr/bin/env python3
"""出来上がった動画の「近日公開」(出だしと最後のポスター)だけを、日付などの字へ差し替える。撮り直しは要らない。

リポジトリの根元で:  python3 kit/soon.py trailer-v.mp4 新しい動画.mp4 "1月10日 公開"
場面の切れ目(cuts.json)で動画を分け、字のある2か所だけ描き直してつなぐ。ほかの絵と音は、そのまま写す。
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

KIT = Path(__file__).resolve().parent
FF = ['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-y']


def main(src, dst, words):
    cuts = json.loads((KIT / 'cuts.json').read_text())
    marks, total = [], 0
    for c in cuts:
        total += c['n']
        marks.append(total)
    frames = int(json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries',
                 'stream=nb_frames', '-of', 'json', str(src)]))['streams'][0]['nb_frames'])
    if frames != total:
        raise SystemExit(f'cuts.json({total}コマ)と動画({frames}コマ)が合いません')
    with tempfile.TemporaryDirectory(dir=os.getenv('W')) as tmp:
        tmp = Path(tmp)
        os.environ.update(SOON_TEXT=words, OUT=str(tmp / 'out'))
        os.environ.setdefault('SITE', str(KIT.parents[3]))          # 絵の原画だけを使う
        (tmp / 'out/o/intro').mkdir(parents=True)
        sys.path.insert(0, str(KIT))
        import encode
        import intro
        subprocess.run(FF + ['-i', str(src), '-map', '0:v', '-c', 'copy', '-f', 'segment', '-segment_frames',
                             ','.join(map(str, marks[:-1])), '-reset_timestamps', '1', '-segment_time_delta', '0.004',
                             '-segment_format_options', 'video_track_timescale=60000', str(tmp / 'p%03d.mp4')], check=True)
        parts = sorted(tmp.glob('p*.mp4'))
        if len(parts) != len(cuts):
            raise SystemExit(f'場面 {len(cuts)} に対して {len(parts)} に分かれました')
        for i, c in enumerate(cuts):
            if c['src'] == 'poster' or (c['src'] == 'o/intro' and c['in'] == intro.TRIAL):
                if c['src'] != 'poster':
                    subprocess.run([sys.executable, str(KIT / 'intro.py'), 'frames', str(c['in']), str(c['in'] + c['n'])], check=True)
                parts[i] = encode.draw(c, 'v')['v']
        (tmp / 'list.txt').write_text(''.join(f"file '{p}'\n" for p in parts))
        subprocess.run(FF + ['-f', 'concat', '-safe', '0', '-i', str(tmp / 'list.txt'), '-i', str(src), '-map', '0:v', '-map', '1:a',
                             '-c', 'copy', '-movflags', '+faststart', str(dst)], check=True)
    print(dst, Path(dst).stat().st_size)


if __name__ == '__main__':
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), sys.argv[3])
