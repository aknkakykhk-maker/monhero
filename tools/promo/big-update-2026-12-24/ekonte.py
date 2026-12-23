# 絵コンテ。前半の切り替えは、主題曲「Monster Hero」(173.153拍/分・1小節目の頭 0.206秒)の小節と拍に合わせる。v(小節, 拍) が動画の秒。
#   曲の始まり方: 冒頭は曲の頭を約5秒 → せり上がりと一瞬の無音 → 題字と同時に、曲の新しい区切り(33小節目・技なしは41小節目)から「始まる」。終わりは曲の終わりそのまま
#   2曲目: せり上がり → 0.65秒の無音と真っ暗 → 綺季一閃の 111小節目(静かな所の後の1音目)。k(小節) が動画の秒。120小節目がいちばん開く所で、演奏はそこから入る
BEAT = .346515; BAR = BEAT * 4; HEAD = .206
KB = .38707; KBAR = KB * 4; KZ = .1884
F = dict(frame='stone'); FW = dict(frame='wood'); SG0, MH0 = 185.0, 142.0   # 演奏のコマの始まり(曲の秒)
CC = (.48, .5)   # 横画面の寄り: 左の点数と右のコンボが、半端に切れずに外れる位置
def build(bout):
    S, T, off = [], [], [0]
    v = lambda bar, beat=0: (bar + off[0]) * BAR + beat * BEAT
    v0 = lambda bar, beat=0: bar * BAR + beat * BEAT
    def shot(at, src, frm, **o): S.append([at, 0, src, frm, o])
    def text(at, ln, name, y, how): T.append([at, ln, name, y, how])
    # 0–6 いちばん派手な画 → 題字
    shot(v(0), 'sgw/film', 200.0 - SG0, w=(.58, .5)); shot(v(0, 2), 'nx/ex-eiki', .55, punch=.10, zoom=(1.42, 1.5), c=(.52, .38)); shot(v(1), 'nx/ex-pandora', .75, punch=.10, zoom=(1.08, 1.12), c=(.5, .42)); shot(v(1, 2), 'nb/floriel', 2.1, speed=.6, punch=.08, zoom=(1.5, 1.58), c=(.5, .2))
    shot(v(2), 'nx/ex-tiger', .5, punch=.10, zoom=(1.42, 1.5), c=(.46, .38)); shot(v(2, 2), 'w-split/film', .78, w=(.72, .54)); shot(v(3), 'cd/pack', 6.9, zoom=(1, 1.08)); shot(v(3, 3.2), 'black', 0)
    shot(v(4), 'coin', 0, speed=0, dim=.2, tr='flash', trd=.4, zoom=(1.04, 1.0)); text(v(4) + .05, 2.72, 'logo', 617, 'stamp'); text(v(4, 2), 2.08, 'big', 1430, 'open')
    # 6–20 新しい見た目
    shot(v(6), 'bt/door', .75, tr='dissolve', trd=.3); text(v(6, 1), 2.0, 'door', 150, 'wipe')
    for i, h in enumerate((12, 17, 20)): shot(v(10 + i), f'hm/home{h}', .5 + i, tr=('left', 'dissolve', 'dissolve')[i], trd=(.3, .55, .55)[i], **F)
    text(v(10, 1), 3.75, 'home', 66, 'rise')
    for i, (at, d, y) in enumerate(((0, 'shop', 'up'), (4, 'market', 'left'), (8, 'dex', 'slash'), (12, 'master', 'down'), (16, 'settings', 'slashr'))):
        shot(v(13, at), 'ui/' + d, .1, tr=y, **F); text(v(13, at) + .12, 4 * BEAT - .12, f'u{i + 1}', 210, 'side')
    text(v(13) + .1, 5 * BAR - .15, 'all', 70, 'wipe'); off[0] = -2
    # 20–39 モンヒロサクセス
    shot(v(20), 'mo2/start', .2, tr='disc', trd=.4, zoom=(1.0, 1.04))
    for i, d in enumerate(('mo2/garden-mua10', 'mo/garden-kyuko', 'mo2/garden-mua16')): shot(v(21, 2 + i * 4 - (i > 1) * 1), d, .4, tr=('zoomin', 'dissolve', 'dissolve')[i], trd=.35, **FW)
    text(v(21, 2) + .15, 10 * BEAT - .2, 'garden', 66, 'open')
    # 助手: まず「選べる」を見せる(前からいる みゅあ・あつ・きき → 新しい3人) → 1人ずつの特別な力
    shot(v(24), 'ms/tour', .2, tr='up', bg='wood', cut=(0, 195, 1080, 1385), cw=1040, cy=560); text(v(24) + .1, 8 * BEAT - .12, 'sel', 190, 'wipe'); text(v(24, 8) + .03, 7 * BEAT - .06, 'new3', 230, 'stamp')
    for i, (who, st) in enumerate((('sorashido', 2.35), ('kyuko', 2.75), ('erubin', 1.7))):
        a = v(24, 15 + i * 9); shot(a, f'mo/aid-{who}', st, tr=('slash', 'left', 'down')[i], **FW); text(a + .08, 9 * BEAT - .12, f'p{i + 1}', 20, ('open', 'side', 'rise')[i])
    shot(v(34, 2), 'mo2/fuse', .3, tr='flash', trd=.35); text(v(34, 2) + .5, 3.2, 'fuse', 1450, 'rise')
    if bout:
        # 39–47 差し替え: 試合の新しい技
        C = dict(bg='wood', cut=(0, 152, 1080, 1262), cw=1040, cy=470)   # 上の体力の数字は入れない
        for at, d, st, tr in ((0, 'rising', .45, 'flash'), (8, 'star', 1.45, 'cut'), (14, 'eclipse', 1.35, 'slash'), (20, 'daisuki', 1.15, 'cut'), (26, 'bloom', 1.6, 'cut')): shot(v(39, at), 'bo/' + d, st, tr=tr, **C)
        text(v(39) + .15, 8 * BAR - .3, 'bout', 110, 'stamp')
    else: off[0] = -10
    # 47–61 モンヒロバトル・タクティクスバトル
    # 戦いの画面は、公開の印で新しい見た目になるタクティクスバトルで撮る(クラシックの戦いの画面は、一新の対象外)
    # 必殺技: 子が大きく写るカットインと、技が咲く・落ちる瞬間だけを、寄って短い拍で重ねる(白く飛ぶ所・敵だけの所は使わない)
    for at, d, st, sp, tr, z, c in ((0, 'nx/ex-tiger', .38, .78, 'slash', (1.42, 1.5), (.46, .38)), (4, 'nx/ex-eiki', .38, .78, 'slashr', (1.42, 1.5), (.52, .38)),
                                    (8, 'nb/floriel', 1.14, .6, 'cut', (1.65, 1.78), (.5, .53)), (11, 'nb/floriel', 1.96, .55, 'cut', (1.5, 1.62), (.5, .2)), (15, 'nb/undine', 1.14, .68, 'cut', (1.35, 1.5), (.5, .2)),
                                    (18, 'nx/ex-pandora', .38, .78, 'slash', (1.08, 1.12), (.5, .42)), (22, 'nb/pandora', 1.12, .5, 'cut', (1.2, 1.26), (.5, .3)), (25, 'nb/pandora', 2.36, .45, 'cut', (1.4, 1.6), (.5, .22))):
        shot(v(47, at), d, st, speed=sp, tr=tr, trd=.18, zoom=z, c=c, punch=.10)
    text(v(47) + .25, 2.35, 'battle', 80, 'open')
    shot(v(54), 'tc/tac-turn', 1.3, tr='left', trd=.3, **F); text(v(54) + .2, 5 * BAR - .3, 'tac', 66, 'side')
    # 61–75.5 染色・神殿・助手の部屋・カード
    # 染色: 3体を「元の色 → 染めた色」の1回ずつ。筋が通り抜けて色が替わる所を大きく、最後の3拍は引いて、使った色が並ぶ札まで見せる
    # 決めはエイキ(社長 12/23 確定)。最後に置いて長く見せる: 7拍・7拍・10拍
    for i, (k, at, big) in enumerate((('pandora', 0, 5), ('undine', 7, 5), ('eiki', 14, 6))):
        shot(v(59, at), 'dp/' + k, .36, tr=('up', 'slash', 'slashr')[i], trd=.22, zoom=(1.42, 1.48), c=(.5, .39)); shot(v(59, at + big), 'dp/' + k, .36 + big * BEAT, zoom=(1.09, 1.09), c=(.5, .455), punch=.12)
    text(v(59) + .2, 6 * BAR - .3, 'dye', 60, 'wipe')
    shot(v(65), 'ex/soul', 1.12, tr='flash', trd=.4); text(v(65) + .4, 2.9, 'temple', 1500, 'fade')
    for i, (at, d) in enumerate(((0, 'sorashido'), (3, 'dra'), (6, 'mua'))): shot(v(69, at), 'rm/' + d, .4, tr=('down', 'left', 'dissolve')[i], **F)
    text(v(69) + .15, 10 * BEAT - .2, 'room', 66, 'rise')
    shot(v(71, 2), 'cd/vs', .42, tr='slash', **F); text(v(71, 2) + .12, 7 * BEAT - .15, 'card', 66, 'stamp'); shot(v(73, 1), 'cd/pack', 5.55, speed=1.06, tr='zoomin', trd=.3)
    # モンヒロビート(横画面)。主題曲そのものの演奏。動画の曲と、演奏の曲の位置を合わせる
    k0 = 29 if bout else 37; song = lambda t: HEAD + (t / BAR + k0) * BAR   # 動画の秒 → 主題曲の秒
    m0 = v(75, 2); mh = lambda t: song(t) - MH0; m1 = v(83) - .1
    shot(m0, 'mhw/film', mh(m0), tr='slashr', w=(1, 1)); a = m0 + 2 * BAR; shot(a, 'mhw/film', mh(a), w=(1, .57), c=CC); a = m0 + 5 * BAR + 2 * BEAT; shot(a, 'mhw/film', mh(a), w=(.57, 1)); S[-1][4]['fadeout'] = .3
    text(m0 + .3, 3.4, 'beat', 210, 'wipe'); text(m0 + 3 * BAR, 3 * BAR, 'both', 1450, 'rise')
    # SINGULARITY。無音 → 札が下から積み上がる → 割れて現れる → 題字 → 曲名 → 何がすごいか → 止め絵 → いちばん開く所から演奏
    T0 = m1 + .65; k = lambda n, b=0: T0 + (n - 111) * KBAR + b * KB; sg = lambda t: KZ + 111 * KBAR + (t - T0) - SG0
    shot(m1, 'black', 0); shot(T0, 'py:ladder', 0, unit=KB); shot(k(114), 'pick/pick', 3.45, tr='slash', zoom=(1.0, 1.05))
    for i, (d, st) in enumerate((('w-spin', .5), ('w-split', .4), ('w-flip', .3))): shot(k(115 + i), d + '/film', st, w=(.57, .52), wd=1.2, c=CC, tr=('flash', 'cut', 'slashr')[i], trd=.2); text(k(115 + i) + .04, KBAR - .04, f'w{i + 1}', 150, ('stamp', 'open', 'side')[i])
    shot(k(118), 'py:warptitle', 0)   # 題字 → 中心へ吸いこまれる → 真っ暗な一瞬 → 割れて演奏へ
    g0 = k(120); hold = [(k(n, .6), k(n, 1.15)) for n in (128, 130)]; P = [(120, (1.0, .57)), (124, (.5, .57)), (126, (.57, .57)), (128, (.72, .57)), (129, (.68, .53)), (130, (.62, .46))]
    for i, (n, w) in enumerate(P): shot(k(n), 'sgw/film', sg(k(n)), w=w, wd=1.1 if n == 120 else .3, hold=hold, c=CC, **({'breakin': .75} if n == 120 else {'tr': 'flash', 'trd': .3} if n == 130 else {}))
    g1 = k(131); text(g0 + .15, g1 - g0 - .15, 'psong', 170, 'keep'); text(g0 + .15, g1 - g0 - .15, 'plv', 1500, 'keep'); text(g0 + 1.0, 4 * KBAR - 1.0, 'line', 1640, 'fade')
    # 締め(日付を重ねられる空き: y 110〜380)
    shot(g1, 'coin', 0, speed=0, dim=.2, tr='flash', trd=.55, zoom=(1.04, 1.0)); end = g1 + 6.9
    text(g1 + .02, 6.88, 'logo', 617, 'stamp'); text(g1 + 1.0, 5.9, 'e1', 1430, 'keep'); text(g1 + 1.7, 5.2, 'url', 1680, 'keep')
    S.sort(key=lambda s: s[0])
    for i, s in enumerate(S): s[1] = (S[i + 1][0] if i + 1 < len(S) else end) - s[0]
    S[-1][4]['fadeout'] = .5
    th = 'wt/beat/monster-hero/audio/bgm-monster-hero-theme.mp3'; q = v0(3, 3.2); t4 = v0(4)
    A = [dict(src=th, ss=HEAD, len=q, at=0, fout=.05), dict(src='rev.wav', len=1.3, at=q - 1.3, gain=-5), dict(src='se-ms-big-boom.mp3', ss=.03, len=2.2, at=t4 - .01, gain=-3, fout=.5), dict(src=th, ss=song(t4) - .008, len=152.76 - song(t4), at=t4 - .008, fin=.008),
         dict(src='mhw-taps.wav', ss=song(m0) - 137.5, len=152.4 - song(m0), at=m0, fin=.3, gain=-5), dict(src='rev.wav', len=1.3, at=m1 - 1.3, gain=-7), dict(src='rev.wav', len=1.3, at=g0 - .16 - 1.3, gain=-6),
         dict(src='kk.wav', len=min(45.9, end - T0), at=T0, fout=5.0, gain=1.0), dict(src='sgw-taps.wav', ss=sg(g0) + SG0 - 185.0, len=g1 - g0, at=g0, fin=.02, fout=.1, gain=-3)]
    for at, f, g in [(T0, 'se-ms-big-boom', -10)] + [(k(111, b), 'se-bt-card-play', -9) for b in (0, 2, 4, 5, 6, 7)] + [(k(111, 8), 'se-pk-cut', -6), (k(111, 9), 'se-pk-cut', -4), (k(111, 10), 'se-pk-kira-open', -7), (k(118), 'se-ms-slash-l', -5), (g0, 'se-pk-kira-open', -9), (g0, 'se-ms-big-boom', -8), (g1, 'se-ms-big-boom', -7)]: A.append(dict(src=f + '.mp3', len=2.2, at=at, gain=g, fout=.3))
    # ゲームの効果音(カードの VS と、キラが割れて出る所)
    vs, pk = v(71, 2), v(73, 1); A += [dict(src='se-cb-vs.mp3', len=2.4, at=vs + .1, gain=-7, fout=.4), dict(src='se-pk-kira-charge.mp3', len=1.35, at=pk + .05, gain=-8, fin=.05, fout=.1), dict(src='se-pk-kira-open.mp3', len=2.2, at=pk + 1.36, gain=-6, fout=.6)]
    return dict(shots=S, texts=T, length=end, audio=A)
if __name__ == '__main__':
    for x in (True, False):
        r = build(x); print('技あり' if x else '技なし', round(r['length'], 2), '秒 /', len(r['shots']), '場面')
        if x:
            for s in r['shots']: print(f'{s[0]:7.2f} {s[1]:5.2f} {s[2]} {s[3]:.2f}')
