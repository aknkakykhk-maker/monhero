#!/usr/bin/env python3
"""第6、9〜11章が先に入った時用。12-sky.patch の挿入先だけ合わせて標準出力に書く。"""
import difflib
import re
import sys
from pathlib import Path

def once(src, key, value):
    if src.count(key) != 1:
        raise ValueError('一意に決まらないので中止 ' + key[:56])
    return src.replace(key, value)

def last(src, pattern):
    hits = list(re.finditer(pattern, src, re.M))
    if not hits:
        raise ValueError('該当なし ' + pattern[:56])
    return hits[-1].group()

def append(src, pattern, added):
    line = last(src, pattern)
    return once(src, line, line + added)

def text(file):
    return Path(file).read_text(encoding='utf-8')

patch = text(Path(__file__).with_name('12-sky.patch'))
out = []
for part in re.split(r'(?=^diff --git a/)', patch, flags=re.M)[1:]:
    file = part.splitlines()[0].split()[2][2:]
    if file in ('monster-hero/src/parts/39-beat-quest-battle.jsx',
                'monster-hero/src/parts/39-beat-quest-turn.jsx',
                'monster-hero/src/parts/60-app.jsx'):
        out.append(part)
        continue
    if file not in ('monster-hero/data/assistants.js', 'monster-hero/src/parts/70-bootstrap.jsx',
                    'monster-hero/src/parts/80-screen-rhythm-quest.jsx', 'tools/mode/beat-quest-train-check.js'):
        raise ValueError(file)
    src = orig = text(file)
    chunks = re.split(r'^@@ [^\n]+\n', part, flags=re.M)[1:]
    def lines(chunk, prefix):
        return ''.join(line[1:] for line in chunk.splitlines(True) if line.startswith(prefix))
    plus = [lines(chunk, '+') for chunk in chunks]
    if file.endswith('assistants.js'):
        actor, chapter, mood, bgs, bg, _, chapters, battle, replay = plus
        if 'BEAT_QUEST_STORY_CH12' in src or 'npc_mu_home' in src:
            raise ValueError('第12章の登録あり')
        mark = "  { id: 'npc_clockkeeper',"
        src = once(src, mark, actor + mark)
        src = append(src, r'^// </beat-quest-story-ch(?:8|9|10|11)>\n', chapter)
        mark = ' });\nconst BEAT_QUEST_STORY_PART_MOOD ='
        src = once(src, mark, ',\n' + mood.splitlines()[-1] + '\nconst BEAT_QUEST_STORY_PART_MOOD =')
        mark = 'const BEAT_QUEST_STORY_BG = Object.freeze({'
        src = once(src, mark, bgs + mark)
        src = append(src, r'^  \.\.\.BEAT_QUEST_STORY_BG_CH\d+,\n', bg)
        line = last(src, r'^const BEAT_QUEST_STORY_BG_STANDIN = .*\]\);$')
        src = once(src, line, line[:-3] + ', ...Object.keys(BEAT_QUEST_STORY_BG_CH12)]);')
        for n, line in enumerate(chapters.splitlines(True), 9):
            if 'typeof BEAT_QUEST_STORY_CH%d ' % n not in src:
                src = append(src, r'^    typeof BEAT_QUEST_STORY_CH%d .*\n' % (n-1), line)
        mark = "    seg(pick('end'), mEnd);"
        src = once(src, mark, battle + mark)
        src = append(src, r"^  \{ id: 'bq_ch\d+_ep10',.*\n", replay)
    elif file.endswith('70-bootstrap.jsx'):
        mark = '    }\n    /* 第0章だけの構図。'
        src = once(src, mark, plus[0] + mark)
    elif file.endswith('80-screen-rhythm-quest.jsx'):
        if 'BEAT_QUEST_MAP_CH12' in src or 'c12_stair' in src:
            raise ValueError('第12章の地図か修行あり')
        for chunk in chunks[:2]:
            for before, after in zip(lines(chunk, '-').splitlines(), lines(chunk, '+').splitlines()):
                src = once(src, before, after)
        mark = '});\nconst beatQuestTrainSpot ='
        src = once(src, mark, plus[2] + mark)
        line = last(src, r'^const BEAT_QUEST_MAP_STANDIN = .*\]\);$')
        src = once(src, line, plus[3].split('const BEAT_QUEST_MAP_STANDIN')[0] + line[:-3] + ', 12]);')
        mark = '});\nconst beatQuestMapOf ='
        src = once(src, mark, plus[4] + mark)
        mark = '.mhbq-map-toolbar .chs button[aria-pressed="true"]{'
        src = once(src, mark, plus[5] + mark)
    else:
        line = last(src, r'^const ranges = \[.*\];$')
        if '[112,120]' in line:
            raise ValueError('第12章の範囲あり')
        src = once(src, line, line[:-2] + ',[112,120],[114,122],[116,124],[118,126]];')
    out.append('diff --git a/' + file + ' b/' + file + '\n')
    out.extend(difflib.unified_diff(orig.splitlines(True), src.splitlines(True), 'a/'+file, 'b/'+file, n=2))
sys.stdout.buffer.write(''.join(out).encode('utf-8'))
