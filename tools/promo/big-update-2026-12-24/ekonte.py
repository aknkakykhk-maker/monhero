# 絵コンテ。前半の切り替えは、主題曲「Monster Hero」(173.153拍/分・1小節目の頭 0.206秒)の小節と拍に合わせる。v(小節, 拍) が動画の秒。
#   曲は、冒頭の6小節のあとで小節の頭からつなぎ、曲の終わりがモンヒロビートの場面の終わりに来る。差し替え(試合の技・8小節)が無い版は、つなぐ先を8小節うしろにするだけ
BEAT = .346515; BAR = BEAT * 4; HEAD = .206
SG = 183.0      # SINGULARITY の始まり(曲の秒)。撮った film は 176.0 秒から
F = dict(frame=True)
UP = {}   # SINGULARITY は、評価の文字だけを隠して撮った film を使う(beat.js の HIDE_RANK)
def build(bout):
    S, T, off = [], [], [0]
    v = lambda bar, beat=0: (bar + off[0]) * BAR + beat * BEAT
    def shot(at, src, frm, **o): S.append([at, 0, src, frm, o])
    def text(at, ln, name, y, how): T.append([at, ln, name, y, how])
    # 0–6 いちばん派手な画 → 題字
    shot(v(0), 'sg/film', 24.0, **UP); shot(v(0, 2), 'nx/ex-eiki', .55, punch=.10); shot(v(1), 'nb/golem', 1.4, zoom=(1, 1.1), c=(.5, .25)); shot(v(1, 2), 'nb/floriel', 1.05, zoom=(1, 1.06), c=(.3, .5))
    shot(v(2), 'nx/ex-tiger', .5, punch=.10); shot(v(2, 2), 'sg/film', 9.8, **UP); shot(v(3), 'sg/film', 14.0, **UP); shot(v(3, 2), 'cd/pack', 6.9, zoom=(1, 1.08))
    shot(v(4), 'coin', 0, speed=0, dim=.2, tr='flash', trd=.4, zoom=(1.04, 1.0)); text(v(4) + .05, 2.72, 'logo', 617, 'stamp'); text(v(4, 2), 2.08, 'big', 1430, 'open')
    # 6–20 新しい見た目
    shot(v(6), 'bt/door', .75, tr='dissolve', trd=.3); text(v(6, 1), 2.0, 'door', 150, 'wipe')
    for i, h in enumerate((12, 17, 20)): shot(v(10 + i), f'hm/home{h}', .5 + i, tr=('left', 'dissolve', 'dissolve')[i], trd=(.3, .55, .55)[i], **F)
    text(v(10, 1), 3.75, 'home', 66, 'rise')
    for i, (at, d, y) in enumerate(((0, 'shop', 'up'), (4, 'market', 'left'), (10, 'dex', 'slash'), (16, 'master', 'down'), (22, 'settings', 'slashr'))):
        shot(v(13, at), 'ui/' + d, .1, tr=y, **F); text(v(13, at) + .12, ((4, 6, 6, 6, 6)[i]) * BEAT - .12, f'u{i + 1}', 210, 'side')
    text(v(13) + .1, 7 * BAR - .15, 'all', 70, 'wipe')
    # 20–39 モンヒロサクセス
    shot(v(20), 'mo2/start', .2, tr='disc', trd=.4, zoom=(1.0, 1.04))
    for i, d in enumerate(('mo2/garden-mua10', 'mo/garden-kyuko', 'mo2/garden-mua16')): shot(v(21, 2 + i * 4 - (i > 1) * 1), d, .4, tr=('zoomin', 'dissolve', 'dissolve')[i], trd=.35, **F)
    text(v(21, 2) + .15, 10 * BEAT - .2, 'garden', 66, 'open')
    cut = dict(cut=(22, 436, 1058, 1096), cw=1000, cy=800)
    for i, (who, p, st) in enumerate((('sorashido', .5, 2.35), ('kyuko', 3.0, 2.55), ('erubin', 5.4, 1.65))):
        a = v(24, i * 14); shot(a, 'mo2/picks', p, tr=('up', 'slash', 'left')[i], **cut); text(a + .1, 5 * BEAT - .1, f'a{i + 1}', 330, ('stamp', 'side', 'open')[i])
        shot(a + 5 * BEAT, f'mo/aid-{who}', st, tr=('zoomin', 'down', 'dissolve')[i], **F); text(a + 5 * BEAT + .12, 9 * BEAT - .15, f'p{i + 1}', 66, ('wipe', 'rise', 'fade')[i])
    shot(v(34, 2), 'mo2/fuse', .3, tr='flash', trd=.35); text(v(34, 2) + .5, 3.2, 'fuse', 1500, 'rise')
    if bout:
        # 39–47 差し替え: 試合の新しい技
        C = dict(cut=(0, 152, 1080, 1262), cw=1040, cy=470)   # 上の体力の数字は入れない
        for at, d, st, tr in ((0, 'rising', .45, 'flash'), (8, 'star', 1.45, 'cut'), (14, 'eclipse', 1.35, 'slash'), (20, 'daisuki', 1.15, 'cut'), (26, 'bloom', 1.6, 'cut')): shot(v(39, at), 'bo/' + d, st, tr=tr, **C)
        text(v(39) + .15, 8 * BAR - .3, 'bout', 150, 'stamp')
    else: off[0] = -8
    # 47–61 モンヒロバトル・タクティクスバトル
    # 戦いの画面は、公開の印で新しい見た目になるタクティクスバトルで撮る(クラシックの戦いの画面は、一新の対象外)
    shot(v(47), 'nb/floriel', .6, tr='slash', zoom=(1, 1.05), c=(.4, .5)); shot(v(47, 7), 'nb/golem', .9, zoom=(1, 1.1), c=(.5, .25)); shot(v(47, 13), 'nx/ex-tiger', .1, punch=.08)
    shot(v(47, 19), 'nb/eiki', .8, zoom=(1.02, 1.12), c=(.5, .3)); shot(v(47, 25), 'nx/ex-pandora', .3, punch=.08); shot(v(47, 30), 'nx/ex-eiki', .1, punch=.08)
    text(v(47) + .3, 3.0, 'battle', 1545, 'open')
    shot(v(56), 'tc/tac-turn', .95, tr='left', trd=.3, **F); text(v(56) + .2, 5 * BAR - .3, 'tac', 66, 'side')
    # 61–75.5 染色・神殿・助手の部屋・カード
    Y = dict(cut=(30, 100, 1050, 756), cw=1000, cy=760)
    shot(v(61), 'dy/floriel', .5, tr='up', **Y); shot(v(63, 2), 'dy/tiger', .5, tr='slashr', **Y); text(v(61) + .2, 4 * BAR - .3, 'dye', 360, 'wipe')
    shot(v(65), 'ex/soul', 1.12, tr='flash', trd=.4); text(v(65) + .4, 2.9, 'temple', 1500, 'fade')
    for i, (at, d) in enumerate(((0, 'sorashido'), (3, 'dra'), (6, 'mua'))): shot(v(69, at), 'rm/' + d, .4, tr=('down', 'left', 'dissolve')[i], **F)
    text(v(69) + .15, 10 * BEAT - .2, 'room', 66, 'rise')
    shot(v(71, 2), 'cd/vs', .42, tr='slash', **F); text(v(71, 2) + .12, 7 * BEAT - .15, 'card', 66, 'stamp'); shot(v(73, 1), 'cd/pack', 5.55, speed=1.06, tr='zoomin', trd=.3)
    # 75.5–83 モンヒロビート(主題曲そのものの演奏。動画の曲と、演奏の曲の位置を合わせる)
    k = 27 if bout else 35; song = lambda t: HEAD + (t / BAR + k) * BAR   # 動画の秒 → 主題曲の秒
    m0 = v(75, 2); shot(m0, 'mh/film', song(m0) - 137.0, tr='slashr'); text(m0 + .3, 3.4, 'beat', 1600, 'wipe')
    m1 = v(83) - .1; S[-1][4]['fadeout'] = .35
    # 真っ暗で一拍 → 曲えらび → SINGULARITY
    shot(m1, 'black', 0); p0 = m1 + .95; shot(p0, 'pick/pick', .55, tr='dissolve', trd=.3, cut=(0, 1100, 1080, 1850), cw=1040, cy=720); text(p0 + .15, 2.5, 'diff', 400, 'stamp')
    j0 = p0 + 2.75; shot(j0, 'pick/pick', 3.32, zoom=(1, 1.04)); g0 = j0 + 1.6; shot(g0, 'sg/film', SG - 176.0, tr='flash', trd=.3, **UP)
    text(g0 + .25, 2.5, 'sg', 1600, 'stamp'); text(g0 + 3.1, 2.4, 'sg2', 1610, 'wipe'); text(g0 + 6.0, 2.6, 'sg3', 1650, 'fade'); g1 = g0 + 27.7
    # 締め(日付を重ねられる空き: y 110〜380)
    shot(g1, 'coin', 0, speed=0, dim=.2, tr='dissolve', trd=.7, zoom=(1.0, 1.04)); end = g1 + 7.2
    text(g1 + .5, 6.7, 'logo', 617, 'keep'); text(g1 + 1.2, 6.0, 'e1', 1430, 'keep'); text(g1 + 2.0, 5.2, 'url', 1680, 'keep')
    S.sort(key=lambda s: s[0])
    for i, s in enumerate(S): s[1] = (S[i + 1][0] if i + 1 < len(S) else end) - s[0]
    S[-1][4]['fadeout'] = .5
    th, kk = 'wt/beat/monster-hero/audio/bgm-monster-hero-theme.mp3', 'wt/beat/monster-hero/audio/綺季一閃_～花雪に舞う詠姫～.mp3'; j = v(0) if False else 6 * BAR
    A = [dict(src=th, ss=HEAD, len=j + .03, at=0, fout=.03), dict(src=th, ss=song(j) - .012, len=152.76 - song(j), at=j - .012, fin=.012),
         dict(src='mh-taps.wav', ss=song(m0) - 137.5, len=152.4 - song(m0), at=m0, fin=.3, gain=-5),
         dict(src=kk, ss=SG, len=27.7 + 7.2, at=g0, fin=.06, fout=5.5, gain=1.0), dict(src='sg-taps.wav', ss=SG - 182.0, len=27.7, at=g0, fout=.5, gain=-3)]
    # ゲームの効果音(カードの VS と、キラが割れて出る所)
    vs, pk = v(71, 2), v(73, 1); A += [dict(src='se-cb-vs.mp3', len=2.4, at=vs + .1, gain=-7, fout=.4), dict(src='se-pk-kira-charge.mp3', len=1.35, at=pk + .05, gain=-8, fin=.05, fout=.1), dict(src='se-pk-kira-open.mp3', len=2.2, at=pk + 1.36, gain=-6, fout=.6)]
    return dict(shots=S, texts=T, length=end, audio=A)
if __name__ == '__main__':
    for x in (True, False):
        r = build(x); print('技あり' if x else '技なし', round(r['length'], 2), '秒 /', len(r['shots']), '場面')
        if x:
            for s in r['shots']: print(f'{s[0]:7.2f} {s[1]:5.2f} {s[2]} {s[3]:.2f}')
