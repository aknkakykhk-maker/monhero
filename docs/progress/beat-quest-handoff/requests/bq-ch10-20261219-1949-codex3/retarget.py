#!/usr/bin/env python3
"""第6・9章や第12章が先に入った場合に、同じフォルダの章差分の追加先だけを合わせる。
リポジトリ直下から実行する。編集元を書き換えず、取り込み用の差分を標準出力へ書く。
"""
import difflib
import json
import re
import sys
from pathlib import Path

def once(text, key, new):
    if text.count(key) != 1:
        raise ValueError('追加先が一つに決まりません ' + key[:70])
    return text.replace(key, new)

def last(text, pattern):
    found = list(re.finditer(pattern, text, re.M))
    if not found:
        raise ValueError('追加先が見つかりません ' + pattern)
    return found[-1].group()

def after(text, pattern, extra):
    line = last(text, pattern)
    return once(text, line, line + extra)

def before(text, key, extra):
    return once(text, key, extra + key)

def insert(file, src, chunks, n):
    if file == 'monster-hero/data/assistants.js':
        actors, story, mood, bgs, bg, _, chapters, replay = chunks
        if f'const BEAT_QUEST_STORY_CH{n} =' in src or f"'bq_ch{n}_ep1'" in src:
            raise ValueError('この章は登録済みです')
        if n == 11 and 'const BEAT_QUEST_STORY_CH10 =' not in src:
            raise ValueError('第10章が先です')
        for guest in re.findall(r"\bid: '(npc_\w+)'", actors):
            if f"id: '{guest}'" in src:
                raise ValueError('話者が登録済みです ' + guest)
        src = before(src, "  { id: 'mochimaru', name: 'もちまる', role: 'ゲスト',", actors)
        src = after(src, r'^// </beat-quest-story-ch\d+>\n', story)
        mark = ' });\nconst BEAT_QUEST_STORY_PART_MOOD ='
        src = once(src, mark, ',\n' + mood.splitlines()[-1] + '\nconst BEAT_QUEST_STORY_PART_MOOD =')
        src = before(src, 'const BEAT_QUEST_STORY_BG = Object.freeze({', bgs)
        src = after(src, r'^  \.\.\.BEAT_QUEST_STORY_BG_CH\d+,\n', bg)
        row = last(src, r'^const BEAT_QUEST_STORY_BG_STANDIN = .*\]\);$')
        src = once(src, row, row[:-3] + f', ...Object.keys(BEAT_QUEST_STORY_BG_CH{n})]);')
        for row in chapters.splitlines(True):
            num = int(re.search(r'CH(\d+) ', row).group(1))
            if f'typeof BEAT_QUEST_STORY_CH{num} ' not in src:
                src = after(src, r'^    typeof BEAT_QUEST_STORY_CH%d .*\n' % (num-1), row)
        return after(src, r"^  \{ id: 'bq_ch\d+_ep10',.*\n", replay)
    if file == 'monster-hero/src/parts/39-beat-quest-turn.jsx':
        for key in re.findall(r'^  (\w+): Object.freeze', chunks[0], re.M):
            if f"  {key}: Object.freeze({{ id: '{key}'" in src:
                raise ValueError('絵が登録済みです ' + key)
        return before(src, "  Jack: Object.freeze({ id: 'Jack', name: 'ジャック'", chunks[0])
    if file == 'monster-hero/src/parts/70-bootstrap.jsx':
        return before(src, '    }\n    /* 第0章だけの構図。', chunks[0])
    if file == 'monster-hero/src/parts/80-screen-rhythm-quest.jsx':
        if f'const BEAT_QUEST_MAP_CH{n} =' in src or f"id: 'c{n}_" in src:
            raise ValueError('地図か修行が登録済みです')
        training, coords, entry = chunks
        src = before(src, '});\nconst beatQuestTrainSpot =', training)
        row = last(src, r'^const BEAT_QUEST_MAP_STANDIN = .*\]\);$')
        src = once(src, row, coords.split('const BEAT_QUEST_MAP_STANDIN')[0] + row[:-3] + f', {n}]);')
        return before(src, '});\nconst beatQuestMapOf =', entry)
    if file == 'tools/mode/beat-quest-train-check.js':
        row = last(src, r'^const ranges = \[.*\];$')
        parse = lambda s: json.loads(s.strip().removeprefix('const ranges = ').removesuffix(';'))
        ranges = parse(row)
        extra = parse(chunks[0])[-4:]
        if any(start == pair[0] for start, end in extra for pair in ranges):
            raise ValueError('修行の検査が登録済みです')
        merged = sorted(ranges + extra)
        return once(src, row, 'const ranges = ' + json.dumps(merged, separators=(',', ':')) + ';')
    raise ValueError('想定外のファイル ' + file)

folder = Path(__file__).parent
candidates = [(n, folder/name) for n, name in [(10, '10-night.patch'), (11, '11-overture.patch')] if (folder/name).is_file()]
if len(candidates) != 1:
    raise ValueError('対象の章の差分だけを同じフォルダに置いてください')
n, patch = candidates[0]
parts = re.split(r'(?=^diff --git a/)', patch.read_text(encoding='utf-8'), flags=re.M)[1:]
if len(parts) != 5:
    raise ValueError('5ファイル分の差分が必要です')
out = []
for part in parts:
    filename = part.splitlines()[0].split()[2][2:]
    hunks = re.split(r'^@@ [^\n]+\n', part, flags=re.M)[1:]
    additions = [''.join(line[1:] for line in h.splitlines(True) if line.startswith('+')) for h in hunks]
    if filename not in ['monster-hero/data/assistants.js', 'tools/mode/beat-quest-train-check.js',
                         'monster-hero/src/parts/39-beat-quest-turn.jsx', 'monster-hero/src/parts/70-bootstrap.jsx',
                         'monster-hero/src/parts/80-screen-rhythm-quest.jsx']:
        raise ValueError(filename)
    old = Path(filename).read_text(encoding='utf-8')
    new = insert(filename, old, additions, n)
    out.append('diff --git a/' + filename + ' b/' + filename + '\n')
    out.extend(difflib.unified_diff(old.splitlines(True), new.splitlines(True), 'a/'+filename, 'b/'+filename, n=2))
sys.stdout.buffer.write(''.join(out).encode('utf-8'))
