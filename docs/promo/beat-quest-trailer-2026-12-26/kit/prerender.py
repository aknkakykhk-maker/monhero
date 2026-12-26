"""編集表の場面を並べて先に書き出す(encode.py が同じ書き出しを使い回す)。python3 prerender.py edit.json [v]"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
import encode
def job(c):
    encode.draw(c, sys.argv[2] if len(sys.argv) > 2 else 'v')
if __name__ == '__main__':
    cuts = [c for c in json.load(open(sys.argv[1])) if c['src'] == 'poster' or (encode.out / c['src'] / f"f{encode.source_frame(c, c['n'] - 1):05d}.jpg").exists()]
    with ProcessPoolExecutor(int(os.getenv('JOBS', '3'))) as pool:
        list(pool.map(job, cuts))
