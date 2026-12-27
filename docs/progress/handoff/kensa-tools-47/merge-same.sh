#!/bin/bash
# merge-same.sh <取り込みのコミット> <共通の元>: 取り込みが、機械で合わせた結果と1字も違わないかを見る(同じ番号が2つ出れば、手で直した所は無い)
# 先に4つ(取り込み・2つの親・元)を fetch.sh で取っておく。元は gh api repos/<持ち主>/<名>/compare/<親1>...<親2> の merge_base_commit.sha
# 枝が main に入った別の枝を丸ごと含む時は、元が2つある。片方だけで合わせると、偽のぶつかりが出る。先に2つの元どうしを合わせて、それを元にする(git commit-tree)
cd /home/user/monhero; read -r a b <<< "$(git cat-file -p "$1" | awk '/^parent/{printf "%s ",$2}')"
git merge-tree --write-tree --merge-base="$2" "$a" "$b" | head -5; git rev-parse "$1^{tree}"
