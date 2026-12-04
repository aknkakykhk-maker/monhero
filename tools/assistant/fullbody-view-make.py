"""助手の全身画の「画面に出す版」(縮小版)を作る(2026-12-05 r1205-010 案B・社長の選択「両方直す」)。

全身画の原本(images/assistant/fullbody/)は縦 5800〜6400px もあり、画面には縦 600px 前後でしか出さないのに、
iPhone は毎回 1000万画素をほどいていた(画面を切り替えた直後に絵が遅れる原因の1つ。
docs/progress/image-load-delay-2026-12-05/README.md)。原本は消さず・名前も変えず、別の置き場
images/assistant/fullbody-view/ に同じ名前で縮小版を置き、ゲームはそちらを読む(data/assistants.js の ASSISTANT_FULLBODY_VIEW)。

決まり:
  ・縮める比率は服(名前)ごとに1つ。その服の表情の絵でいちばん背の高い物が縦 MAX_H px になる比率を、全部の表情に使う
    (表情を変えても体の大きさが変わらないように。表情どうしの高さの比は原本と同じ)
  ・いちばん背の高い絵が MAX_H 以下の服は作らない(原本のまま出す)
  ・縮め方は Lanczos だけ。縁の掃除・ぼかし・色の塗り直しはしない(assistant-image-registry スキル「縁を原本のままにする」)
  ・書き出しは art_webp.save(WebP 画質90・透明は可逆)

  python3 tools/assistant/fullbody-view-make.py            … 作る物の一覧だけ(書かない)
  python3 tools/assistant/fullbody-view-make.py --write    … 書く(原本より古い・無い物だけ作り直す)。最後に ASSISTANT_FULLBODY_VIEW の中身を出す
  python3 tools/assistant/fullbody-view-make.py --check    … 縮小版が原本とそろっているか(無い・比率違い・余分)を見るだけ
"""
import os
import re
import sys
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import art_webp  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'monster-hero'))
SRC = os.path.join(ROOT, 'images', 'assistant', 'fullbody')
DST = os.path.join(ROOT, 'images', 'assistant', 'fullbody-view')
MAX_H = 1600
NAME_RE = re.compile(r'^(.+?)(?:__[a-z]+)?\.(?:webp|png|PNG)$')


def sets():
    by = {}
    for f in sorted(os.listdir(SRC)):
        m = NAME_RE.match(f)
        if not m:
            continue
        by.setdefault(m.group(1), []).append(f)
    return by


def main():
    write = '--write' in sys.argv
    check = '--check' in sys.argv
    names, ng, made = [], [], 0
    by = sets()
    want = set()
    for name, files in by.items():
        sizes = {f: Image.open(os.path.join(SRC, f)).size for f in files}
        top = max(h for _, h in sizes.values())
        if top <= MAX_H:
            continue
        names.append(name)
        k = MAX_H / top
        for f in files:
            w, h = sizes[f]
            tw, th = max(1, round(w * k)), max(1, round(h * k))
            out = os.path.join(DST, os.path.splitext(f)[0] + '.webp')
            want.add(os.path.basename(out))
            src_path = os.path.join(SRC, f)
            if check:
                if not os.path.exists(out):
                    ng.append(f'無い: {os.path.basename(out)}')
                    continue
                vw, vh = Image.open(out).size
                if abs(vw - tw) > 1 or abs(vh - th) > 1:
                    ng.append(f'大きさ違い: {os.path.basename(out)} {vw}x{vh}(あるべき {tw}x{th})')
                continue
            if write and (not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(src_path)):
                im = Image.open(src_path)
                im.load()
                im = im.convert('RGBA').resize((tw, th), Image.LANCZOS)
                art_webp.save(im, os.path.join(DST, os.path.splitext(f)[0] + '.png'))
                made += 1
    if check:
        extra = sorted(set(os.listdir(DST)) - want) if os.path.isdir(DST) else []
        js = open(os.path.join(ROOT, 'data', 'assistants.js'), encoding='utf-8').read()
        m = re.search(r"const ASSISTANT_FULLBODY_VIEW = new Set\(\[([^\]]*)\]\)", js)
        listed = set(re.findall(r"'([^']+)'", m.group(1))) if m else set()
        if listed != set(names):
            ng.append(f'data/assistants.js の ASSISTANT_FULLBODY_VIEW が縮小版のある服と違う(足りない {sorted(set(names) - listed)}・余分 {sorted(listed - set(names))})')
        ng += [f'余分(原本が無い・縮めなくてよい): {x}' for x in extra]
        for x in ng[:10]:
            print('NG', x)
        print(f'{"NG" if ng else "OK"}: 全身画の縮小版 {len(want)}枚・服 {len(names)}組' + (f'・問題 {len(ng)}件' if ng else ''))
        sys.exit(1 if ng else 0)
    print(f'縮小版を作る服: {len(names)}組' + (f'・書いた {made}枚' if write else '(--write で書く)'))
    print('ASSISTANT_FULLBODY_VIEW = ' + ', '.join(f"'{n}'" for n in names))


main()
