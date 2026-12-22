#!/bin/bash
# 開発に使うプログラムを、版と照合値を固定して入れる(一覧と効き目は README.md)。リポジトリにもゲームにも入らない。
#   bash tools/programs/install.sh ast-grep            … 形で探す(軽い。会話の始まりの支度でも入る)
#   bash tools/programs/install.sh stems [置く場所]     … 楽器を分ける・音の高さを拾う(約1.2GB。要る担当だけ)
#   bash tools/programs/install.sh blender [置く場所]   … 立体の絵を描く Blender(約1.1GB。描く担当だけ)
# もう入っていれば何もしない。最後の行に使い方を出す。
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
NAME="${1:-}"
DEST="${2:-$HOME/.cache/monhero-programs/$NAME}"
# 固定した版が変わったら入れ直す
same() { [ -f "$DEST/.done" ] && [ "$(cat "$DEST/.done")" = "$1" ]; }
case "$NAME" in
  ast-grep)
    WANT="$(sha256sum "$HERE/ast-grep/package-lock.json" | cut -c1-64)"
    if ! same "$WANT"; then
      mkdir -p "$DEST"; rm -f "$DEST/.done"
      cp "$HERE/ast-grep/package.json" "$HERE/ast-grep/package-lock.json" "$DEST/"
      (cd "$DEST" && npm ci --no-audit --no-fund --silent)
      "$DEST/node_modules/.bin/ast-grep" --version >/dev/null
      echo "$WANT" > "$DEST/.done"
    fi
    # sg は別の命令(グループの切り替え)と名前がぶつかるので、ast-grep の名前だけを通す
    ln -sf "$DEST/node_modules/.bin/ast-grep" /usr/local/bin/ast-grep 2>/dev/null || echo "(/usr/local/bin に置けない。$DEST/node_modules/.bin/ast-grep で使う)"
    echo "使い方: ast-grep run -l jsx -p 'localStorage.setItem(\$K, \$V)' monster-hero/src/parts"
    ;;
  stems)
    # 重みは作者の配布元から取り、中身を確かめる。曲の音は外へ送らない。重みと分けた音はリポジトリにもゲームにも入れない
    MODEL_SHA=d9fa14133cfcc034a6758923bb3a8ca9f8dfd0b582134643bbf83f72c17576dd
    WANT="$(sha256sum "$HERE/stems.lock" | cut -c1-64) $MODEL_SHA"
    if ! same "$WANT"; then
      [ "$(python3 -c 'import sys;print(sys.version_info[:2]==(3,13))')" = True ] || { echo "NG: Python 3.13 が要る(stems.lock は 3.13 の版)"; exit 1; }
      mkdir -p "$DEST"; rm -f "$DEST/.done"
      python3 -m venv "$DEST/venv"
      "$DEST/venv/bin/pip" install -q --disable-pip-version-check --no-deps --require-hashes -r "$HERE/stems.lock"
      HF_HOME="$DEST/weights" "$DEST/venv/bin/python" -c "from demucs.pretrained import get_model; get_model('htdemucs')"
      find "$DEST/weights" -type f -size +10M -exec sha256sum {} + | grep -q "^$MODEL_SHA " || { echo "NG: 重みの中身が固定した物と違う"; exit 1; }
      echo "$WANT" > "$DEST/.done"
    fi
    echo "使い方: HF_HOME=$DEST/weights HF_HUB_OFFLINE=1 $DEST/venv/bin/python -m demucs -n htdemucs -o <出す場所> <曲.mp3>"
    ;;
  blender)
    WANT="$(sha256sum "$HERE/blender.lock" | cut -c1-64)"
    if ! same "$WANT"; then
      PY="$(command -v python3.11)" || { echo "NG: Python 3.11 が要る(blender.lock は 3.11 の版)"; exit 1; }
      mkdir -p "$DEST"; rm -f "$DEST/.done"
      "$PY" -m venv "$DEST/venv"
      "$DEST/venv/bin/pip" install -q --disable-pip-version-check --no-deps --require-hashes -r "$HERE/blender.lock"
      # 動く所まで確かめてから「済み」にする
      "$DEST/venv/bin/python" -c "import bpy, cv2, numpy, PIL; assert bpy.app.version_string.startswith('5.0.1'), bpy.app.version_string"
      echo "$WANT" > "$DEST/.done"
    fi
    echo "使い方: $DEST/venv/bin/python <描く道具.py>(中で import bpy)"
    ;;
  *) echo "NG: 入れる物を書いてください(ast-grep / stems / blender)"; exit 1 ;;
esac
