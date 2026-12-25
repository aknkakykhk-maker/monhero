#!/usr/bin/env python3
"""演奏の見せ方の動く見本(字と音つき・縦 1080x1920・30コマ)。  python3 kurabe.py <表.json> <出す mp4>
表: {"an":1|2, "head":"見出し", "song":"曲名", "sec":長さ, "root":"ゲームの場所",
     "top":[[始まり秒, 撮った場所, 名前, 素材の秒]…], "bottom":[…同じ…], "crop":{"名前":[左,上,幅,高さ(割合)]},
     "music":{"src":[撮った場所,名前], "from":素材の秒}, "se":[[始まり秒, 終わり秒, 撮った場所, 名前, 素材の秒, 叩く音, 技の音]…], "tap":…, "level":…}
top と bottom は、書いた秒からその素材に切り替わる。案1は top だけ。素材のコマはそのまま置き、足す絵は字とまわりのぼかしだけ。"""
import json, os, subprocess, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pack import load, se_track, file_track, wav, SR
P = json.load(open(sys.argv[1])); OUT = sys.argv[2]; W, H, FPS = 1080, 1920, 30; N = round(P['sec'] * FPS); F = '/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf'
def cell(rows, i):   # i コマ目に見せる素材
    r = [x for x in rows if round(x[0] * FPS) <= i][-1]; return r[1], r[2], round(r[3] * FPS) + i - round(r[0] * FPS)
def pic(d, n, k):
    im = Image.open(f'{d}/{n}/f{k:05d}.jpg').convert('RGB'); c = P.get('crop', {}).get(n)
    if c: im = im.crop((round(c[0] * im.width), round(c[1] * im.height), round((c[0] + c[2]) * im.width), round((c[1] + c[3]) * im.height)))
    return im
fit = lambda im: im.resize((W, 810), Image.LANCZOS)
def bg(im): s = im.resize((round(im.width * 240 / im.height), 240), Image.BILINEAR); x = (s.width - 135) // 2; return ImageEnhance.Brightness(s.crop((x, 0, x + 135, 240)).filter(ImageFilter.GaussianBlur(6)).resize((W, H), Image.BICUBIC)).enhance(0.7)
def words(rows):     # 字は1枚の透明な絵にしておく
    l = Image.new('L', (W, H), 0); d = ImageDraw.Draw(l); t = Image.new('RGBA', (W, H), (10, 12, 40, 0)); e = Image.new('L', (W, H), 0); g = ImageDraw.Draw(e)
    for s, y, z in rows: f = ImageFont.truetype(F, z); d.text((W / 2, y), s, font=f, fill=255, anchor='mm', stroke_width=z // 6); g.text((W / 2, y), s, font=f, fill=255, anchor='mm', stroke_width=max(2, z // 22))
    t.putalpha(l.filter(ImageFilter.GaussianBlur(7))); t.paste((255, 255, 255, 255), (0, 0), e); return t
if P['an'] == 1: a, b = P['head'].split('、'); TXT = words([(a + '、', 210, 128), (b, 365, 128), (P['song'], 1410, 46)])
else: TXT = words([(P['head'], 88, 108), (P['song'], 1862, 44)])
def frame(i):
    t = pic(*cell(P['top'], i))
    c = bg(t)
    if P['an'] == 1: c.paste(fit(t), (0, 520))
    else: c.paste(fit(t), (0, 170)); c.paste((255, 255, 255), (0, 980, W, 990)); c.paste(fit(pic(*cell(P['bottom'], i))), (0, 990))
    c.paste(TXT, (0, 0), TXT); return c.tobytes()
# 音: 曲(撮った切れ端を、もとの曲と重ねて位置を決める)+ 叩く音 + 技の音
d, n = P['music']['src']; j = json.load(open(f'{d}/{n}.sound.json')); e = [x for x in j['log'] if 5 < x['len'] < 12][0]; tk = json.load(open(f'{d}/{n}.take.json'))
c = load(f"{d}/buf-{n}/{e['buf']}.wav").mean(1)[::6]; full = load(os.path.join(P['root'], tk['url'].split('?')[0])); s = full.mean(1)[::6]; m = 1 << int(np.ceil(np.log2(len(s) + len(c))))
x = np.fft.irfft(np.fft.rfft(s, m) * np.conj(np.fft.rfft(c, m)), m)[:len(s)]; k = int(x.argmax()); r = float(x[k] / np.sqrt((c ** 2).sum() * (s[k:k + len(c)] ** 2).sum() + 1e-9)); at = k / (SR / 6) + e['offset'] - e['t'] + P['music']['from']
print('曲', tk['url'], '頭 =', round(at, 3), '秒 重なり', round(r, 3)); assert r > 0.95, '曲の重なりが悪い'
L = int(P['sec'] * SR); mus = full[int(at * SR):int(at * SR) + L].copy(); mus *= 10 ** ((P.get('level', -17) - 20 * np.log10(np.sqrt((mus ** 2).mean()))) / 20)
q = int(0.05 * SR); mus[:q] *= np.linspace(0, 1, q)[:, None]; q = int(0.5 * SR); mus[-q:] *= np.linspace(1, 0, q)[:, None]
se = np.zeros((L + SR, 2), np.float32)
for t0, t1, d, n, f, tap, waza in P['se']:
    a, _ = se_track(d, n, f, f + t1 - t0); b, _ = file_track(d, n, f, f + t1 - t0, P['root']); z = a * tap + b * waza; q = min(len(z), int(0.05 * SR)); z[-q:] *= np.linspace(1, 0, q)[:, None]; i = int(t0 * SR); se[i:i + len(z)] += z[:len(se) - i]
se = se[:L]; env = np.convolve(np.abs(se).max(1), np.ones(5760) / 5760, 'same'); raw = mus * (1 - 0.3 * np.clip(env / 0.15, 0, 1))[:, None] + se; pk = float(np.abs(raw).max()); print('いちばん大きい所', round(pk, 2)); assert pk < 6
T = OUT + '.wav'; wav(T, raw / max(1, pk)); lu = float([l for l in subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', T, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('\n') if l.strip().startswith('I:')][-1].split()[1])
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', T, '-af', f'volume={-14 - lu:.2f}dB,aresample=192000,alimiter=limit=0.8:attack=3:release=60:level=0,aresample={SR}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '12M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', OUT], stdin=subprocess.PIPE)
with ThreadPoolExecutor(3) as ex:
    for i in range(0, N, 12): [p.stdin.write(b) for b in ex.map(frame, range(i, min(N, i + 12)))]
p.stdin.close(); assert p.wait() == 0; os.remove(T); print(OUT, N, 'コマ', round(os.path.getsize(OUT) / 1e6, 1), 'MB')
