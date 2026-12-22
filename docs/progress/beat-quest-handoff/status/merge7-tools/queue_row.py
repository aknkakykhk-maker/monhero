#!/usr/bin/env python3
"""引き継ぎの枝の順番表の行だけを書き換えて、早送り push する。
小さな写し(scratchpad/handoff.git・履歴1件・中身は必要な分だけ)を使う。worktree は作らない。
使い方:
  queue_row.py set <依頼ID> <状態> [記録の末尾に足す文] [--sha <40桁>]
  queue_row.py add <依頼ID> <担当> <作業枝> <先端SHA> <状態> <PR番号> <記録>
早送りで断られたら、取り寄せ直してやり直す(上書きしない)。"""
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
GIT_DIR = os.path.join(HERE, "handoff.git")
PATH = "docs/progress/beat-quest-handoff/queue/merge.md"
BRANCH = "chappy/beat-quest-handoff"
STATES = ("準備済み", "処理中", "保留", "マージ済み", "取下げ")
TRAILER = ("\n\nCo-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>\n"
           "Claude-Session: https://claude.ai/code/session_0113GBaAuHG7yJBH2zGVVGKb\n")


def git(*args, data=None, env=None, check=True):
    res = subprocess.run(["git", "--git-dir", GIT_DIR, *args], input=data,
                         capture_output=True, timeout=110, env=env)
    if check and res.returncode != 0:
        sys.exit("git " + " ".join(args[:2]) + " 失敗: " + res.stderr.decode("utf-8", "replace"))
    return res


def out(*args, **kw):
    return git(*args, **kw).stdout.decode("utf-8").strip()


def is_row(line):
    return line.startswith("| ") and len(line.split("|")) > 9


def col(line, n):
    return line.split("|")[n].strip()


def edit(lines, mode, a, now):
    if mode == "set":
        req, state, note, sha = a
        hits = [i for i, l in enumerate(lines) if l.startswith(f"| {req} |")]
        if len(hits) != 1:
            sys.exit(f"行が {len(hits)} 件: {req}")
        i = hits[0]
        cols = lines[i].split("|", 9)
        old = cols[7].strip()
        cols[6] = f" {now} "
        cols[7] = f" {state} "
        if sha:
            cols[4] = f" {sha} "
        if note:
            record = cols[9].rstrip()
            if record.endswith("|"):
                record = record[:-1].rstrip()
            cols[9] = f" {record.strip()}【{now[11:]} マージ係7: {note}】 |"
        lines[i] = "|".join(cols)
        msg = f"順番表: {req} を {old} → {state}(マージ係7)"
    else:
        req, owner, branch, sha, state, pr, note = a
        if any(l.startswith(f"| {req} |") for l in lines):
            sys.exit("依頼ID が重複: " + req)
        dup = [l for l in lines if is_row(l) and col(l, 3) == branch
               and col(l, 7) not in ("マージ済み", "取下げ")]
        if dup:
            sys.exit("同じ枝の行がある: " + dup[0][:200])
        link = f"[#{pr}](https://github.com/aknkakykhk-maker/monhero/pull/{pr})" if pr.isdigit() else pr
        row = f"| {req} | {owner} | {branch} | {sha} | {now} | {now} | {state} | {link} | {note} |"
        start = next(i for i, l in enumerate(lines) if l.startswith("| 依頼ID |"))
        end = start
        while end + 1 < len(lines) and lines[end + 1].startswith("|"):
            end += 1
        lines.insert(end + 1, row)
        msg = f"順番表: {req} を追加({state}・マージ係7)"
    if state == "処理中":
        others = [col(l, 1) for l in lines
                  if is_row(l) and col(l, 7) == "処理中" and col(l, 1) != req]
        if others:
            sys.exit("ほかに処理中がある: " + ", ".join(others))
    return msg


def main():
    argv = sys.argv[1:]
    sha = ""
    if "--sha" in argv:
        k = argv.index("--sha")
        sha = argv[k + 1]
        del argv[k:k + 2]
    if not argv or argv[0] not in ("set", "add"):
        sys.exit(__doc__)
    mode, rest = argv[0], argv[1:]
    if mode == "set":
        if len(rest) < 2 or rest[1] not in STATES:
            sys.exit(__doc__)
        a = (rest[0], rest[1], rest[2] if len(rest) > 2 else "", sha)
    else:
        if len(rest) != 7 or rest[4] not in STATES:
            sys.exit(__doc__)
        a = tuple(rest)

    for attempt in range(3):
        git("fetch", "-q", "--depth=1", "origin", BRANCH)
        base = out("rev-parse", "FETCH_HEAD")
        text = git("cat-file", "blob", f"{base}:{PATH}").stdout.decode("utf-8")
        lines = text.split("\n")
        now = datetime.now(timezone(timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")
        msg = edit(lines, mode, a, now)
        blob = out("hash-object", "-w", "--stdin", data="\n".join(lines).encode("utf-8"))
        env = dict(os.environ, GIT_INDEX_FILE=os.path.join(GIT_DIR, "queue.index"))
        git("read-tree", base, env=env)
        git("update-index", "--cacheinfo", f"100644,{blob},{PATH}", env=env)
        tree = out("write-tree", "--missing-ok", env=env)
        commit = out("commit-tree", tree, "-p", base, data=(msg + TRAILER).encode("utf-8"))
        changed = out("diff-tree", "-r", "--name-only", "--no-renames", base, commit)
        if changed != PATH:
            sys.exit("順番表以外が変わっている: " + changed)
        res = git("push", "origin", f"{commit}:refs/heads/{BRANCH}", check=False)
        if res.returncode == 0:
            print(f"{msg} → {commit[:8]}")
            return
        print("push が断られたので取り寄せ直し: " + res.stderr.decode("utf-8", "replace")[-300:])
    sys.exit("3回とも push できなかった")


if __name__ == "__main__":
    main()
