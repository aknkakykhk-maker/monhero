# モンサクの行事の結果で、体力が回復する時の音(その場の合成。外の音は使わない)。 python3 tools/success/season-props/sound_care.py <出す先>  … se-sea-heal.mp3
from synth import *
rng = np.random.default_rng(101); import synth; synth.rng = rng
b = new(1.5); t = T(.9); put(b, np.sin(2 * np.pi * np.cumsum(260 + 420 * (t / .9) ** 1.4) / SR) * np.sin(np.pi * t / .9) ** 1.2, 0, .28)  # ふわっと上がる
put(b, noise(.8, 1800, 8000, lambda t: np.sin(np.pi * np.minimum(1, t / .8)) ** 2), 0, .16)
for i, m in enumerate((72, 76, 79, 84, 88)): put(b, bell(m, 1.0, .6), .08 + .085 * i, .34, -.4 + .2 * i)
for m in (84, 91): put(b, bell(m, .9, .8), .56, .36)
save('se-sea-heal', room(b, .26), -5)
