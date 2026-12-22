#!/bin/sh
# 楽器を分ける道具の用意(1回だけ・約1GB)。使い方: sh tools/mode/stems/setup.sh <置く場所>
# 学習済みの重みはここへ落とすだけで、リポジトリには入れない・配らない。曲の音も外へは送らない。
set -e
D=${1:?置く場所を書く}; mkdir -p "$D"; cd "$D"
python3 -m venv --system-site-packages venv; . venv/bin/activate
pip install -q numpy scipy torch torchaudio --index-url https://download.pytorch.org/whl/cpu --extra-index-url https://pypi.org/simple
pip install -q --no-deps demucs==4.1.0
pip install -q soundfile einops julius dora-search openunmix pyyaml tqdm lameenc onnxruntime safetensors sphn
pip download -q --no-deps basic-pitch==0.4.0 -d bp && (cd bp && unzip -q -o basic_pitch-*.whl)
ls bp/basic_pitch/saved_models/icassp_2022/nmp.onnx
