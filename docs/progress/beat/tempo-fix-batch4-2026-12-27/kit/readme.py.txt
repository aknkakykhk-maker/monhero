import re,sys
S='/tmp/claude-0/s/668583590707/scratchpad/';D=S+'b4/docs/progress/beat/tempo-fix-batch4-2026-12-27/'
N={'mf_ichika_mix':'MF × ICHIKA MIX','senjou_no_shippuu':'戦場の疾風','kiki_issen':'綺季一閃(全編)','kiki_issen_short':'綺季一閃 short ver.'}
R={}
for l in open(S+'chk.txt'):
    m=re.match(r'(\S+) (\S+) 今 (.*) \| 後 (.*)',l)
    if not m or m[2]=='HELL':continue
    g=lambda s:(lambda q:f'{q[1]} / {q[2]} / {q[3]}・{q[4]} / {q[5]}倍')(re.match(r'Lv(\d+) (\d+)ノーツ 初\d+ ずれ(\S+) (\S+) \S+ 重なり(\S+)',s))
    R.setdefault(m[1],[]).append(f'| {m[2]} | {g(m[3])} | {g(m[4])} |')
t='''# 音とずれた譜面の直し・4回目の束(4曲)の見本(2026-12-27)

**まだ公開していない。社長が動画を見て決める。** 記録と自己ベストはそのまま残す(r1226-116)。
耳で聞いた結果ではなく、波形と数字で確かめた。

## 見本の動画(音つき・1本60秒)

左が今・右が直した後。MASTER の2か所(14秒と16秒)を、1回目は**今の拍**、2回目は**直した後の拍**に小さな音を重ねて流す。枠が光っている側の拍が鳴っている。小節の頭は高い音。

| 曲 | 動画 | 場所 | 拍の速さ(今 → 直した後) |
| --- | --- | --- | --- |
| MF × ICHIKA MIX | [`mf-ichika-mix-now-vs-fixed.mp4`](mf-ichika-mix-now-vs-fixed.mp4) | 1分11秒〜・2分02秒〜 | 169 → 168.6 前後(曲の中で少し揺れる) |
| 戦場の疾風 | [`senjou-no-shippuu-now-vs-fixed.mp4`](senjou-no-shippuu-now-vs-fixed.mp4) | 1分35秒〜・2分51秒〜 | 140 → 139.4〜142(曲の中で上がる) |
| 綺季一閃(全編) | [`kiki-issen-now-vs-fixed.mp4`](kiki-issen-now-vs-fixed.mp4) | 17秒〜・3分53秒〜 | 155 → 153〜155.4(曲の中で上がる) |
| 綺季一閃 short ver. | [`kiki-issen-short-now-vs-fixed.mp4`](kiki-issen-short-now-vs-fixed.mp4) | 17秒〜・2分53秒〜 | 155 → 153〜155.4(曲の中で上がる。1分41秒のつなぎ目で28ms) |

@VC@絵は1秒15コマなので、**ずれは絵でなく音で聞き分ける**。

## 今と直した後(EASY〜MASTER)

「ずれ」は、いちばん近い打点までの差の真ん中の値・25msを超えるノーツの割合。「重なり」は、ノーツの所の音の強さが曲の平均の何倍か。
'''
for k in N:t+=f'\n### {N[k]}\n\n| 難易度 | 今 Lv. / ノーツ / ずれ / 重なり | 直した後 Lv. / ノーツ / ずれ / 重なり |\n| --- | --- | --- |\n'+'\n'.join(R[k])+'\n'
t+='''
- Lv. は、どれも今との差が3以内(いちばん大きいのは 戦場の疾風 の EXPERT 26→23)
- 押せない所はどれも0(EASY〜MASTER)・最初のノーツは2秒より後
- 戦場の疾風 の MASTER は、動画では Lv.30 と出るが、撮ったあとに曲の頭の長押し2本の始まりを1.87秒から2.09秒へ寄せたので Lv.29。動画に写っている所のノーツは変えていない
- EXPERT が MASTER より叩く回数で多くなりすぎないよう、音の弱い単発を抜いた(綺季一閃 全編 7個・戦場の疾風 19個)
- MF × ICHIKA MIX は、曲の前半と後半で小節の頭が2拍ずれる(メドレーのつなぎ)。前半に合わせた

## まだ終わっていない事

1. HELL と SINGULARITY(今の譜面のまま)
2. お知らせ・助手のセリフ・全部の検査
'''
open(D+'README.md','w').write(t.replace('@VC@',sys.argv[1] if len(sys.argv)>1 else ''));print(t[-3800:])
