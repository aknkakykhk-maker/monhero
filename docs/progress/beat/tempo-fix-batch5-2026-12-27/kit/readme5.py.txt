import re,sys
S='/tmp/claude-0/s/668583590707/scratchpad/';D=S+'b5/docs/progress/beat/tempo-fix-batch5-2026-12-27/'
N={'monster_hero_another':'Monster Hero -Another-','brand_new_sky':'BRAND NEW SKY','seasons_of_a_little_plaza':'僕たちのページは晴れ模様','against_my_own_shadow':'Against My Own Shadow'}
R={}
for l in open(S+'chk5.txt'):
    m=re.match(r'(\S+) (\S+) 今 (.*) \| 後 (.*)',l)
    if not m or m[2]=='HELL':continue
    g=lambda s:(lambda q:f'{q[1]} / {q[2]} / {q[3]}・{q[4]} / {q[5]}倍')(re.match(r'Lv(\d+) (\d+)ノーツ 初\d+ ずれ(\S+) (\S+) \S+ 重なり(\S+)',s))
    R.setdefault(m[1],[]).append(f'| {m[2]} | {g(m[3])} | {g(m[4])} |')
t='''# 音とずれた譜面の直し・5回目の束(4曲)の見本(2026-12-27)

**まだ公開していない。社長が動画を見て決める。** 記録と自己ベストはそのまま残す(r1226-116)。
耳で聞いた結果ではなく、波形と数字で確かめた。

## 見本の動画(音つき・1本60秒)

左が今・右が直した後。MASTER の2か所(14秒と16秒)を、1回目は**今の拍**、2回目は**直した後の拍**に小さな音を重ねて流す。枠が光っている側の拍が鳴っている。小節の頭は高い音。

| 曲 | 動画 | 場所 | 拍の速さ(今 → 直した後) |
| --- | --- | --- | --- |
| Monster Hero -Another- | [`monster-hero-another-now-vs-fixed.mp4`](monster-hero-another-now-vs-fixed.mp4) | 17秒〜・1分17秒〜 | 171 → 169.6〜171.7(曲の中で上がる) |
| BRAND NEW SKY | [`brand-new-sky-now-vs-fixed.mp4`](brand-new-sky-now-vs-fixed.mp4) | 20秒〜・1分17秒〜 | 146 → 144.5〜146.3(曲の中で上がる) |
| 僕たちのページは晴れ模様 | [`seasons-of-a-little-plaza-now-vs-fixed.mp4`](seasons-of-a-little-plaza-now-vs-fixed.mp4) | 59秒〜・2分02秒〜 | 169.5 → 169〜170.5(曲の中で上がる) |
| Against My Own Shadow | [`against-my-own-shadow-now-vs-fixed.mp4`](against-my-own-shadow-now-vs-fixed.mp4) | 26秒〜・1分29秒〜 | 143 → 142.7〜144(曲の中で上がる) |

@VC@絵は1秒15コマなので、**ずれは絵でなく音で聞き分ける**。

## 今と直した後(EASY〜MASTER)

「ずれ」は、いちばん近い打点までの差の真ん中の値・25msを超えるノーツの割合。「重なり」は、ノーツの所の音の強さが曲の平均の何倍か。
'''
for k in N:t+=f'\n### {N[k]}\n\n| 難易度 | 今 Lv. / ノーツ / ずれ / 重なり | 直した後 Lv. / ノーツ / ずれ / 重なり |\n| --- | --- | --- |\n'+'\n'.join(R[k])+'\n'
t+='''
- Lv. は、どれも今との差が2以内
- 押せない所はどれも0(EASY〜MASTER)・最初のノーツは2秒より後
- Monster Hero -Another- の1分38秒〜2分17秒は静かで、拍を前後の速さ(171.6)からつないだ
- Against My Own Shadow は「押さえている帯の中にノーツを置かない」決まりより前の曲だったので、今の決まりで作った(帯の中 0)

## まだ終わっていない事

1. HELL と SINGULARITY(今の譜面のまま)
2. お知らせ・助手のセリフ・全部の検査
'''
open(D+'README.md','w').write(t.replace('@VC@',sys.argv[1] if len(sys.argv)>1 else ''));print(t[-3800:])
