#!/usr/bin/env python3
"""ビートクエスト体験版の公開の時に入れる物を、一度で入れる(印4つ・お知らせの日時と絵・告知のお話の絵・記録のキーの新しい名前)。
  python3 docs/progress/beat-quest-trial-release-2026-12-25/kokai.py --aizu <台帳の番号> [--pin 2027-01-06]
社長の合図が窓口から来るまで動かさない。--aizu(合図の台帳の番号。例 r1226-001)が無いと、何も書かずに止まる。
この後: node tools/build.js → beat-quest-release-flags-check.js・beat-quest-release-flip-check.js・beat-quest-trial-check.js・player-words-check.js・image-asset-check.js
止める時は、公開の PR を取り消す PR を出す(印の4つと、下の検査3本の値が一緒に戻る。遊んだ人の保存は消えない)。"""
import sys, re, hashlib, shutil, os, datetime
A = sys.argv[1:]
opt = lambda k, d='': A[A.index(k) + 1] if k in A and A.index(k) + 1 < len(A) else d
aizu = opt('--aizu')
if not re.fullmatch(r'r\d{4}-\d{3}', aizu): sys.exit('止めました: 社長の合図の台帳の番号(--aizu r1226-001 の形)が要ります。何も書いていません')
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(os.path.join(H, '..', '..', '..')); M = os.path.join(R, 'monster-hero')
edits = {}
def once(p, a, b):
    s = edits.get(p) or open(os.path.join(M, p), encoding='utf8').read()
    if s.count(a) != 1: sys.exit(f'止めました: {p} に「{a[:60]}」が {s.count(a)} か所。何も書いていません')
    edits[p] = s.replace(a, b)
# 1. 印4つ(必ず一緒)
once('src/parts/39-beat-quest.jsx', 'const BEAT_QUEST_RELEASE = false;', 'const BEAT_QUEST_RELEASE = true;')
once('src/parts/10-core.jsx', 'const BEAT_QUEST_TRIAL_NOTICE_RELEASE = false;', 'const BEAT_QUEST_TRIAL_NOTICE_RELEASE = true;')
once('src/parts/39-beat-quest-perk-ui.jsx', 'const BEAT_QUEST_PERK_ON = false;', 'const BEAT_QUEST_PERK_ON = true;')
once('src/parts/39-beat-quest-wield.jsx', 'const BEAT_QUEST_WIELD_RELEASE = false;', 'const BEAT_QUEST_WIELD_RELEASE = true;')
# 印が切の間だけの検査3本(3か所と1か所と1か所)も、公開の形の値に替える(間違って入れた時に気づくための見張りなので、消さない)
once('../tools/mode/beat-quest-equip-flat-check.js', "assert.equal(Q.BEAT_QUEST_RELEASE, false, 'ビートクエストの公開状態を変えない');", "assert.equal(Q.BEAT_QUEST_RELEASE, true, 'ビートクエストの公開状態を変えない');")
once('../tools/mode/beat-quest-check.js', "ok('公開の印は偽(不具合でいったん取り下げ・社長 12/15 18時)', Q.BEAT_QUEST_RELEASE === false);", "ok('公開の印は真(体験版の再開)', Q.BEAT_QUEST_RELEASE === true);")
once('../tools/mode/beat-quest-check.js', "ok('公開の印が偽なら、見る印が無い端末では開かない(取り下げ中)', Q.beatQuestOpen() === false);", "ok('公開の印が真なら、見る印が無い端末でも開く', Q.beatQuestOpen() === true);")
once('../tools/mode/beat-quest-check.js', "return \\{ ok: false, reason: 'off' \\};/.test(screen) && Q.BEAT_QUEST_RELEASE === false);", "return \\{ ok: false, reason: 'off' \\};/.test(screen) && /^const BEAT_QUEST_TRIAL = true;/m.test(src));")
once('../tools/mode/beat-quest-armor-tier-check.js', "assert.equal(off.beatQuestArmorNewDropsOn(),false,'ふつうの端末には渡さない');", "assert.equal(off.beatQuestArmorNewDropsOn(),true,'公開した後は、どの端末にも渡す');")
# 2. ポスター(「体験版 公開中」)。12/15 の絵は残し、新しい名前で足す
key = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:12]
P = {k: (os.path.join(H, f'poster-{k}.jpg'), f'images/events/{n}') for k, n in (('square', 'beat-quest-trial-open.jpg'), ('wide', 'beat-quest-trial-open-wide.jpg'))}
url = {k: f'{to}?v={key(fr)}' for k, (fr, to) in P.items()}
old = [] # お話が今まで使っていた絵
for k, name in (('wide', 'STORY_STILL_BQ_TRIAL_NOTICE'), ('square', 'STORY_STILL_BQ_TRIAL_NOTICE_TATE')):
    m = re.search(rf'^const {name} = "[^"]+";', open(os.path.join(M, 'data/breeder.js'), encoding='utf8').read(), re.M)
    if not m: sys.exit(f'止めました: data/breeder.js に {name} が無い。何も書いていません')
    once('data/breeder.js', m.group(0), f'const {name} = "{url[k]}";')
    old.append(re.search(r'"([^"?]+)', m.group(0)).group(1))
# 3. お知らせの日時(その時の実時刻。3日より古いと NEW が付かない)・絵・一番上に留める期限
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))); pin = opt('--pin', '2027-01-06')
if datetime.date.fromisoformat(pin) <= now.date(): sys.exit(f'止めました: 一番上に留める期限 {pin} が過ぎている(--pin で渡す)。何も書いていません')
s = open(os.path.join(M, 'data/changelog.js'), encoding='utf8').read()
m = re.search(r"^    date: \"[^\"]+\", (type:'update', group:'rhythm', title:'ビートクエスト体験版が、新しくなって戻ってきました', status:'new',) newsPin:'[^']+', (releaseFlag:'beatQuestTrial', helpId:'beat-quest',)$", s, re.M)
if not m: sys.exit('止めました: data/changelog.js の体験版の項目の形が違う。何も書いていません')
once('data/changelog.js', m.group(0), f"    date: \"{now:%Y-%m-%d %H:%M}\", {m.group(1)} newsPin:'{pin}T23:59:59+09:00', {m.group(2)}\n    image:'{url['square']}',")
# 4. 記録のキー27個を、新しい名前(mh_beat_quest_open_*)に替える(社長 r1226-150「公開の時に自動で消す」)。本体・道具・資料の名前を一度に替える。
#    前の名前で残った記録は、本体の beatQuestTriedDrop(39-beat-quest-starter.jsx)が捨てる。★公開の後は、この名前を二度と替えない(替えると、遊んだ人の記録が消えて見える)
names = re.search(r"const BEAT_QUEST_TRIED_NAMES = Object\.freeze\(\[([^\]]+)\]\);", open(os.path.join(M, 'src/parts/39-beat-quest-starter.jsx'), encoding='utf8').read())
names = re.findall(r"'([a-z0-9_]+)'", names.group(1)) if names else []
if len(names) != 27: sys.exit(f'止めました: 捨てる名前が27個ではない({len(names)}個)。何も書いていません')
kagi = re.compile(r'(?:(?<=\bmh_corrupt_)|\b)mh_beat_quest_(?=(?:' + '|'.join(sorted(names, key=len, reverse=True)) + r')(?:_v1)?\b)') # 壊れた時の控え mh_corrupt_<キー>_v1 も
kae = 0
for top in ('monster-hero/src/parts', 'tools', 'docs/spec/BEAT_QUEST_TRIAL.md'):
    top = os.path.join(R, top)
    walk = [(os.path.dirname(top), [], [os.path.basename(top)])] if os.path.isfile(top) else os.walk(top)
    for d, ds, fs in walk:
        ds[:] = [x for x in ds if x not in ('node_modules', 'out')]
        for f in fs:
            p = os.path.join(d, f)
            if not f.endswith(('.js', '.jsx', '.py', '.json', '.md')) or os.path.islink(p): continue
            k = os.path.relpath(p, M); t = edits.get(k)
            if t is None:
                try: t = open(p, encoding='utf8').read()
                except UnicodeDecodeError: continue
            t2, c = kagi.subn('mh_beat_quest_open_', t)
            if c: edits[k] = t2; kae += c
if kae < 300: sys.exit(f'止めました: 替わったキーの名前が {kae} か所だけ。何も書いていません')
for p, t in edits.items(): open(os.path.join(M, p), 'w', encoding='utf8').write(t)
for fr, to in P.values(): shutil.copyfile(fr, os.path.join(M, to))
# どこからも使わなくなった前の絵は消す(残すと image-asset-check.js が落ちる。元の絵は tools/art-sources/beat-quest-trial/received/ にある)
src = ''.join(open(os.path.join(M, d, f), encoding='utf8').read() for d in ('data', 'src/parts') for f in os.listdir(os.path.join(M, d)) if f.endswith(('.js', '.jsx')) and f != 'changelog-list.js')
gone = [o for o in old if o not in src and o not in [to for _, to in P.values()] and os.path.exists(os.path.join(M, o))]
for o in gone: os.remove(os.path.join(M, o))
print(f'入れました(合図 {aizu}・日時 {now:%Y-%m-%d %H:%M}・留める期限 {pin}): ' + ' / '.join(k for k in edits if k.startswith(('src/parts/39-beat-quest', 'src/parts/10-', 'data/'))) + f' / キーの名前 {kae}か所' + (f' / 使わなくなった絵を消した: {", ".join(gone)}' if gone else ''))
if now.month != 12: print('★ 告知のお話の1行目「12月のある朝」を、今の月に直す(data/assistants.js)')
