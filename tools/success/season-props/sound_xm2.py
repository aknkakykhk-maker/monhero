# モンヒロサクセスのクリスマス2年目「プレゼントつかみどり」の、つかみ棒の音(その場の合成。外の音は使わない)。ほかの音は1年目の sound.py と同じ物を使う
#   python3 tools/success/season-props/sound_xm2.py <出す先>    … se-xm-crane.mp3・se-xm-grab.mp3
from synth import *
rng = np.random.default_rng(1229); import synth; synth.rng = rng
b = new(.24); t = T(.2); put(b, (np.sin(2 * np.pi * 196 * t) + .5 * np.sin(2 * np.pi * 392 * t + 1) + .3 * np.sin(2 * np.pi * 588 * t)) * np.sin(np.pi * t / .2) ** .6 * (.6 + .4 * np.sin(2 * np.pi * 31 * t)), 0, .5); put(b, bell(96, .18, .3), 0, .22); save('se-xm-crane', b, -13)  # 棒が動く(歯車の回る音)
b = new(.6); put(b, thud(170, .16, 26), 0, .7); [put(b, bell(m, .3, 1.2), .03 + .05 * i, .4, -.2 + .4 * i) for i, m in enumerate((91, 98))]; put(b, noise(.18, 1200, 6000, lambda t: np.exp(-t * 26)), .02, .35); save('se-xm-grab', room(b, .12), -7)  # つかむ(カチャッ・包み紙)
