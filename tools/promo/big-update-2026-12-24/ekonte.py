# 絵コンテ。前半の切り替えは、主題曲「Monster Hero」(173.153拍/分・1小節目の頭 0.206秒)の小節と拍に合わせる。v(小節, 拍) が動画の秒。
#   主題曲は、頭から SINGULARITY の直前まで1度も切らずに流す(社長 12/23)。動画の秒と曲の秒は、いつも HEAD だけ違う
#   2曲目: せり上がり → 0.65秒の無音と真っ暗 → 綺季一閃の 111小節目(静かな所の後の1音目)。k(小節) が動画の秒。120小節目がいちばん開く所で、演奏はそこから入る
BEAT = .346515; BAR = BEAT * 4; HEAD = .206
KB = .38707; KBAR = KB * 4; KZ = .1884
F = dict(frame='stone'); FW = dict(frame='wood'); SG0, MH0 = 185.0, 86.0   # 演奏のコマの始まり(曲の秒)
CC = (.48, .5)   # 横画面の寄り: 左の点数と右のコンボが、半端に切れずに外れる位置
def build(bout):
    S, T, off = [], [], [0]
    v = lambda bar, beat=0: (bar + off[0]) * BAR + beat * BEAT
    v0 = lambda bar, beat=0: bar * BAR + beat * BEAT
    def shot(at, src, frm, **o): S.append([at, 0, src, frm, o])
    def text(at, ln, name, y, how): T.append([at, ln, name, y, how])
    # 0–11 ゲームのタイトル画面を見せ場に(社長 12/23): 光が走る → ロゴ → 「大型」「アップデート」 → 円盤石が光を溜める → 5小節目の頭で扉が割れてホームへ(titlescene.py)
    shot(0, 'py:titleseq', 0); text(v(5, 2), 2.2, 'door', 440, 'wipe'); off[0] = -2
    for i, h in enumerate((12, 17, 20)): shot(v(10 + i), f'hm/home{h}', .5 + i, tr=('left', 'dissolve', 'dissolve')[i], trd=(.3, .55, .55)[i], **F)
    text(v(10, 1), 3.75, 'home', 66, 'rise')
    for i, (at, d, y) in enumerate(((0, 'shop', 'up'), (4, 'market', 'left'), (8, 'dex', 'slash'), (12, 'master', 'down'), (16, 'settings', 'slashr'))):
        shot(v(13, at), 'ui/' + d, .1, tr=y, **F); text(v(13, at) + .12, 4 * BEAT - .12, f'u{i + 1}', 210, 'side')
    text(v(13) + .1, 5 * BAR - .15, 'all', 70, 'wipe'); off[0] = -4
    # 20–39 モンヒロサクセス
    shot(v(20), 'mo2/start', .2, tr='disc', trd=.4, zoom=(1.0, 1.04))
    # 庭は、セリフが1行で、モンスターの全身が見える月だけを使う(社長 r1223-143。特別な力の帯+2行のセリフだと、頭が切れて字が重なる)
    for i, d in enumerate(('mo2/garden-mua10', 'mo2/garden-mua11', 'mo2/garden-mua14')): shot(v(21, 2 + i * 4 - (i > 1) * 1), d, .4, tr=('zoomin', 'dissolve', 'dissolve')[i], trd=.35, **FW)
    text(v(21, 2) + .15, 10 * BEAT - .2, 'garden', 66, 'open')
    # 助手: まず「選べる」を見せる(前からいる みゅあ・あつ・きき → 新しい3人) → 1人ずつの特別な力
    shot(v(24), 'ms/tour', .2, tr='up', bg='wood', cut=(0, 195, 1080, 1385), cw=1040, cy=560); text(v(24) + .1, 8 * BEAT - .12, 'sel', 190, 'wipe'); text(v(24, 8) + .03, 7 * BEAT - .06, 'new3', 230, 'stamp')
    for i, (who, st) in enumerate((('sorashido', 1.72), ('kyuko', 2.75), ('erubin', 1.7))):
        a = v(24, 15 + i * 9); shot(a, f'mo/aid-{who}', st, tr=('slash', 'left', 'down')[i], bg='wood', cw=1000, cut=((0, 184, 1080, 1736), (0, 282, 1080, 1636), (0, 452, 1080, 1474))[i], cy=(385, 400, 450)[i]); text(a + .08, 9 * BEAT - .12, f'p{i + 1}', 20, ('open', 'side', 'rise')[i])
    shot(v(34, 2), 'mo2/fuse', .3, tr='flash', trd=.35); text(v(34, 2) + .5, 3.2, 'fuse', 1450, 'rise')
    if bout:
        # 39–47 差し替え: 試合の新しい技
        C = dict(bg='wood', cut=(0, 152, 1080, 1262), cw=1040, cy=470)   # 上の体力の数字は入れない
        for at, d, st, tr in ((0, 'rising', .45, 'flash'), (8, 'star', 1.45, 'cut'), (14, 'eclipse', 1.35, 'slash'), (20, 'daisuki', 1.15, 'cut'), (26, 'bloom', 1.6, 'cut')): shot(v(39, at), 'bo/' + d, st, tr=tr, **C)
        text(v(39) + .15, 8 * BAR - .3, 'bout', 110, 'stamp')
    else: off[0] = -12
    # 47–59 タクティクスバトル(社長 12/23 r1223-142)。相手は覚醒ムー。狙いの予告 → 連続の攻撃 → 必殺技が来る → EXスキルで反撃 → 大技で決める、と右肩上がりに。技の強化もこの流れの中で見せる
    TB = lambda at, d, st, sp, tr, z, c, trd=.18, pn=.08: shot(v(47, at), 'tb/' + d, st, speed=sp, tr=tr, trd=trd, zoom=z, c=c, punch=pn)
    TB(0, 'tb-open', .1, 1, 'slash', (1.0, 1.06), (.5, .45), .25, .05); TB(4, 'tb-open', 1.6, 1, 'cut', (1.12, 1.2), (.5, .12))
    TB(7, 'tb-chain', 2.5, 1, 'cut', (1.6, 1.72), (.5, .345)); TB(10, 'tb-chain', 4.22, 1, 'slashr', (1.6, 1.74), (.5, .345))
    for at, st, tr in ((13, 4.30, 'flash'), (16, 5.68, 'cut'), (19, 7.72, 'cut'), (21, 8.72, 'cut')): TB(at, 'tb-foe', st, 1, tr, (1.0, 1.07), (.5, .42))
    for at, d, z0, c in ((23, 'tiger', 1.42, (.46, .38)), (26, 'eiki', 1.42, (.52, .38)), (29, 'pandora', 1.08, (.5, .42))): TB(at, 'ex-' + d, .38, 1, 'slash' if at != 26 else 'slashr', (z0, z0 + .08), c, pn=.10)
    for at, d, st, sp, z, c in ((32, 'floriel', 1.14, .36, (1.5, 1.62), (.42, .53)), (35, 'floriel', 2.2, .42, (1.5, 1.62), (.5, .2)), (39, 'undine', 1.14, .68, (1.35, 1.5), (.5, .2)), (42, 'pandora', 1.30, .55, (1.2, 1.26), (.5, .3)), (45, 'pandora', 2.05, .5, (1.4, 1.62), (.5, .22))): TB(at, d, st, sp, 'cut', z, c, pn=.10)
    [q[4].update(shade=(1300, 1440, .88)) for q in S if q[2] == 'tb/tb-open']; text(v(47) + .2, 7 * BEAT - .25, 'tac', 1420, 'stamp'); text(v(47, 23) + .1, 9 * BEAT - .15, 'tacex', 60, 'open'); [q[4].update(shade=(1440, 1620, .8)) for q in S if q[2] in ('tb/undine', 'tb/pandora')]; text(v(47, 39) + .05, 9 * BEAT - .1, 'tacfx', 1610, 'stamp')
    # 染色: 3体を「元の色 → 染めた色」の1回ずつ。筋が通り抜けて色が替わる所を大きく、最後の3拍は引いて、使った色が並ぶ札まで見せる
    # 決めはエイキ(社長 12/23 確定)。最後に置いて長く見せる: 7拍・7拍・10拍
    for i, (k, at, big) in enumerate((('pandora', 0, 5), ('undine', 7, 5), ('eiki', 14, 6))):
        shot(v(59, at), 'dp/' + k, .36, tr=('up', 'slash', 'slashr')[i], trd=.22, zoom=(1.42, 1.48), c=(.5, .39)); shot(v(59, at + big), 'dp/' + k, .36 + big * BEAT, zoom=(1.09, 1.09), c=(.5, .455), punch=.12)
    text(v(59) + .2, 6 * BAR - .3, 'dye', 60, 'wipe')
    shot(v(65), 'ex/soul', 1.12, tr='flash', trd=.4); text(v(65) + .4, 2.9, 'temple', 1500, 'fade')
    for i, (at, d) in enumerate(((0, 'sorashido'), (3, 'dra'), (6, 'kyuko'))): shot(v(69, at), 'rm/' + d, .4, tr=('down', 'left', 'dissolve')[i], **F)
    text(v(69) + .15, 10 * BEAT - .2, 'room', 66, 'rise')
    shot(v(71, 2), 'cd/vs', .42, tr='slash', **F); text(v(71, 2) + .12, 7 * BEAT - .15, 'card', 66, 'stamp'); shot(v(73, 1), 'cd/pack', 5.55, speed=1.06, tr='zoomin', trd=.3)
    # モンヒロビート(横画面)。主題曲そのものの演奏。動画の曲と、演奏の曲の位置を合わせる
    song = lambda t: HEAD + t   # 動画の秒 → 主題曲の秒(頭から1度も切らない)
    # 横長のまま、SINGULARITY と同じ組み方(背景の絵と字)で。主題曲の79小節目の頭まで
    m0 = v(75, 2); m1 = 79 * BAR; mh = lambda t: song(t) - MH0; MT = (0, BEAT, ())
    shot(m0, 'mhf/film', mh(m0), tr='slashr', stage=MT)
    text(m0 + .3, m1 - m0 - .3, 'bt1', 210, 'wipe'); text(m0 + .6, 3 * BAR - .65, 'bt2', 1420, 'rise'); text(79 * BAR - 4.5 * BAR, 4.5 * BAR, 'bt3', 1390, 'stamp')
    # SINGULARITY。無音 → 札が下から積み上がる → 割れて現れる → 題字 → 曲名 → 何がすごいか → 止め絵 → いちばん開く所から演奏
    E1 = 81 * BAR; T0 = E1 + 4 * KB; k = lambda n, b=0: T0 + (n - 111) * KBAR + b * KB; sg = lambda t: KZ + 111 * KBAR + (t - T0) - SG0
    # 社長 12/23(r1223-141): 札は主題曲の拍で上がる → 81小節目の一打で割れ、曲はそこで終わる → 4拍で吸いこまれて無音 → 次の曲の入りと同時に、画面いっぱいの SINGULARITY → 輪(1小節半) → 「音が、」
    shot(m1, 'py:climb', 0, tr='flash', trd=.2); shot(T0, 'py:reveal', 0); shot(k(113, 1), 'pick/pick', 3.4, speed=1.15, tr='disc', trd=.4, zoom=(1.0, 1.06))
    # 演奏は横長のまま、端まで全部を幅いっぱいに(社長 12/23)。上下は演奏の背景の絵を、演奏の色で染めて敷く
    ST = lambda *q: (T0, KB, q)
    for i, (d, st) in enumerate((('fw-spin', .5), ('fw-split', .4), ('fw-flip', .3))): shot(k(115 + i), d + '/film', st, stage=ST((k(115 + i), .9), (k(115 + i, 2), .5)), tr=('flash', 'cut', 'slashr')[i], trd=.2); text(k(115 + i) + .04, KBAR - .04, f'w{i + 1}', 1400, ('stamp', 'open', 'stamp')[i])
    shot(k(118), 'py:warptitle', 0)   # 題字 → 中心へ吸いこまれる → 真っ暗な一瞬 → 割れて演奏へ
    g0 = k(120); g1 = k(131); shot(g0, 'fsg/film', sg(g0), breakin=.75, stage=ST(*[(k(n), a) for n, a in ((120, 1), (122, .5), (124, 1), (126, .6), (128, 1.1), (129, .7), (130, 1.2))]))
    text(g0 + .3, g1 - g0 - .3, 'sgt', 190, 'keep'); text(g0 + .3, g1 - g0 - .3, 'psong', 410, 'keep'); text(k(121), 7 * KBAR - .05, 'l1', 1390, 'stamp'); text(k(122), 6 * KBAR - .05, 'l2', 1580, 'stamp'); text(k(128), g1 - k(128), 'l1', 1390, 'stamp'); text(k(128), g1 - k(128), 'l2', 1580, 'stamp')
    # 締め(日付を重ねられる空き: y 110〜380)
    shot(g1, 'coin', 0, speed=0, dim=.2, tr='flash', trd=.55, zoom=(1.04, 1.0)); end = g1 + 6.9
    text(g1 + .02, 6.88, 'logo', 617, 'stamp'); text(g1 + 1.0, 5.9, 'e1', 1430, 'keep'); text(g1 + 1.7, 5.2, 'url', 1680, 'keep')
    S.sort(key=lambda s: s[0])
    for i, s in enumerate(S): s[1] = (S[i + 1][0] if i + 1 < len(S) else end) - s[0]
    S[-1][4]['fadeout'] = .5
    th = 'wt/beat/monster-hero/audio/bgm-monster-hero-theme.mp3'
    A = [dict(src='theme.wav', len=T0, at=0, fin=.01), dict(src='bridge.wav', len=T0 + 3, at=0),   # 主題曲(頭から81小節目の一打まで)と、つなぎの音(bridge.py)
         dict(src='mhf-taps.wav', ss=song(m0) - 86.0, len=m1 - m0, at=m0, fin=.3, gain=-5), dict(src='rev.wav', len=1.3, at=g0 - .16 - 1.3, gain=-6),
         dict(src='kk.wav', len=min(45.9, end - T0), at=T0, fout=5.0, gain=1.0), dict(src='fsg-taps.wav', ss=sg(g0) + SG0 - 185.0, len=g1 - g0, at=g0, fin=.02, fout=.1, gain=-3)]
    # タイトルの見せ場の音(曲は切らずに重ねる)
    A += [dict(src=f + '.mp3', len=n, at=v0(0, q) + e, gain=g, fout=.3) for q, f, n, g, e in ((4, 'se-ms-big-boom', 2, -9, -.01), (6, 'se-pk-cut', 1, -6, -.02), (8, 'se-pk-cut', 1, -4, -.02), (8, 'se-ms-big-boom', 1.5, -13, -.01), (11.7, 'se-pk-kira-charge', 1.35, -8, 0), (14.2, 'se-ms-slash-l', 1.2, -9, 0), (16, 'se-pk-kira-open', 2.2, -5, -.02), (16, 'se-ms-big-boom', 2, -8, -.01))]
    for at, f, g in [(k(112), 'se-ms-big-boom', -6), (k(112), 'se-pk-cut', -4), (k(113, 1) - .05, 'se-ms-slash-l', -7), (k(118), 'se-ms-slash-l', -5), (g0, 'se-pk-kira-open', -9), (g0, 'se-ms-big-boom', -8), (g1, 'se-ms-big-boom', -7)]: A.append(dict(src=f + '.mp3', len=2.2, at=at, gain=g, fout=.3))
    # ゲームの効果音(カードの VS と、キラが割れて出る所)
    # タクティクスの音: 当たり・必殺技のカットイン・EXスキル・大技(どれもゲームの効果音)
    A += [dict(src=f + '.mp3', len=n, at=v(47, q) + e, gain=g, fout=.25) for q, f, n, g, e in ((0, 'se-ms-slash-l', 1.2, -9, 0), (7, 'se-ms-thunder', 1.0, -9, .05), (10, 'se-ms-slash-l', 1.0, -8, .05), (13, 'se-raid-dark', 1.4, -5, 0), (16, 'se-raid-charge', 1.2, -7, 0), (19, 'se-ms-big-boom', 1.5, -5, 0), (21, 'se-pk-kira-open', 1.2, -8, 0), (23, 'se-ms-thunder', 1.0, -8, 0), (26, 'se-ms-slash-l', 1.0, -8, 0), (29, 'se-ms-dark', .9, -7, 0), (35, 'se-ms-magic-l', 1.2, -7, 0), (39, 'se-bt-water-hit', 1.0, -7, 0), (45, 'se-ms-thunder', 1.0, -7, .05), (45, 'se-ms-big-boom', 1.6, -7, .25))]
    vs, pk = v(71, 2), v(73, 1); A += [dict(src='se-cb-vs.mp3', len=2.4, at=vs + .1, gain=-7, fout=.4), dict(src='se-pk-kira-charge.mp3', len=1.35, at=pk + .05, gain=-8, fin=.05, fout=.1), dict(src='se-pk-kira-open.mp3', len=2.2, at=pk + 1.36, gain=-6, fout=.6)]
    return dict(shots=S, texts=T, length=end, audio=A)
if __name__ == '__main__':
    for x in (True, False):
        r = build(x); print('技あり' if x else '技なし', round(r['length'], 2), '秒 /', len(r['shots']), '場面')
        if x:
            for s in r['shots']: print(f'{s[0]:7.2f} {s[1]:5.2f} {s[2]} {s[3]:.2f}')
