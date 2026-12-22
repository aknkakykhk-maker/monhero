#!/bin/bash
# 新しい会話の始まりの準備(2026-12-09 r1209-005 ④)。
# クラウドの環境の「setup script」から呼ぶ。会話が始まる前に1回だけ走り、依存の入れ直しなどを済ませる。
#
# 環境に登録する本文(リポジトリの並ぶ場所で走るので、相対の道で呼ぶ):
#   if [ -f monhero/tools/repo/session-setup.sh ]; then bash monhero/tools/repo/session-setup.sh || true; fi
#
# 決まり:
#   ・失敗しても会話は始められるように、最後は必ず 0 で終わる(準備が失敗すると会話そのものが始まらない)
#   ・何度走っても同じ結果になる。秘密の値・聞き返しを入れない
#   ・手で打つなら: bash tools/repo/session-setup.sh
set -u
cd "$(dirname "$0")/../.." || exit 0
log() { echo "[準備] $*"; }
start=$(date +%s)

# ① 道具の依存(検査・ビルドが使う)。前は会話のたびに (cd tools && npm ci) を手で打っていた
if [ -f tools/package-lock.json ]; then
  if (cd tools && timeout 600 npm ci --no-audit --no-fund >/tmp/monhero-npm-ci.log 2>&1); then
    log "道具の依存を入れた"
  else
    log "道具の依存を入れられなかった(会話の中で打ち直す: cd tools && npm ci --no-audit --no-fund。記録 /tmp/monhero-npm-ci.log)"
  fi
fi

# ② main の最新の位置を取っておく(run-checks.js --changed と merge-main.js が origin/main と比べる)
if timeout 120 git fetch -q --depth 50 origin main 2>/dev/null; then
  log "origin/main を取った: $(git rev-parse --short origin/main 2>/dev/null)"
else
  log "origin/main を取れなかった(会話の中で: git fetch origin main)"
fi

# ③ 大きい生成物3つ(game-system.jsx・game-system.compiled.js・tailwind.css)が無い・古いときだけ作る。版の印は進めない
if [ -d tools/node_modules ]; then
  timeout 300 node tools/build.js --materialize >/tmp/monhero-build.log 2>&1 && log "生成物: $(tail -1 /tmp/monhero-build.log)" \
    || log "生成物を作れなかった(会話の中で: node tools/build.js --materialize。記録 /tmp/monhero-build.log)"
fi

# ④ 全員に要る軽いプログラム(一覧と効き目は tools/programs/README.md)。重い物はここに入れず、要る担当が install.sh で入れる
timeout 60 bash tools/programs/install.sh ast-grep >/tmp/monhero-programs.log 2>&1 && log "ast-grep を入れた" \
  || log "ast-grep を入れられなかった(会話の中で: bash tools/programs/install.sh ast-grep。記録 /tmp/monhero-programs.log)"

log "終わり($(( $(date +%s) - start ))秒)"
exit 0
