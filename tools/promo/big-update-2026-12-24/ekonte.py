# 絵コンテ。拍は曲「Monster Hero」(173.153拍/分・頭 0.206秒)に合わせる。b(小節, 拍) が動画の秒
BEAT = .346515; BAR = BEAT * 4
b = lambda bar, beat=0: bar * BAR + beat * BEAT
def build(bout):
    S, T = [], []
    def shot(at, src, frm, **o): S.append([at, 0, src, frm, o])
    shot(b(0), 'sg/film', 24.0, zoom=(1.0, 1.05)); shot(b(0, 2), 'b3/ex-eiki', .55, punch=.10); shot(b(1), 'b1/golem', 1.35, zoom=(1.0, 1.1), c=(.5, .25)); shot(b(1, 2), 'b1/floriel', 1.15, zoom=(1.0, 1.06), c=(.3, .5))
    shot(b(2), 'b2/ex-tiger', .5, punch=.10); shot(b(2, 2), 'sg/film', 7.6 + 2.2); shot(b(3), 'sg/film', 14.0); shot(b(3, 2), 'b1/tiger', 1.55, zoom=(1.0, 1.12), c=(.4, .25))
    shot(b(4), 'bt/door', 2.42, speed=0, dim=.42, tr='flash', trd=.4, zoom=(1.12, 1.0))
    end = b(6)
    T += [[b(4) + .05, 2.72, 'logo', 640, 'open'], [b(4, 2), 2.08, 'big', 770, 'stamp']]
    for i, s in enumerate(S): s[1] = (S[i + 1][0] if i + 1 < len(S) else end) - s[0]
    return dict(shots=S, texts=T, length=end, audio=[dict(src='wt/beat/monster-hero/audio/bgm-monster-hero-theme.mp3', ss=.206, len=end, at=0, fout=.25)])
