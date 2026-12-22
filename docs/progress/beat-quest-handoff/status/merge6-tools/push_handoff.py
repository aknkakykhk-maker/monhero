#!/usr/bin/env python3
"""引き継ぎの枝(chappy/beat-quest-handoff)へ、ファイルを足して早送り push する。worktree は作らない。
使い方: push_handoff.py "<コミットの題>" <手元のファイル>:<枝の中の置き場> ...
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
GIT_DIR = os.path.join(HERE, "handoff.git")
BRANCH = "chappy/beat-quest-handoff"
TRAILER = ("\n\nCo-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>\n"
           "Claude-Session: https://claude.ai/code/session_0113GBaD5sogkhzhgfuReL82\n")


def git(*args, data=None, env=None, check=True):
    res = subprocess.run(["git", "--git-dir", GIT_DIR, *args], input=data, capture_output=True, timeout=110, env=env)
    if check and res.returncode != 0:
        sys.exit("git " + " ".join(args[:2]) + " 失敗: " + res.stderr.decode("utf-8", "replace"))
    return res


def out(*args, **kw):
    return git(*args, **kw).stdout.decode("utf-8").strip()


def main():
    msg, pairs = sys.argv[1], [a.split(":", 1) for a in sys.argv[2:]]
    for attempt in range(3):
        git("fetch", "-q", "--depth=1", "origin", BRANCH)
        base = out("rev-parse", "FETCH_HEAD")
        env = dict(os.environ, GIT_INDEX_FILE=os.path.join(GIT_DIR, "handoff.index"))
        git("read-tree", base, env=env)
        for src, dst in pairs:
            with open(src, "rb") as f:
                blob = out("hash-object", "-w", "--stdin", data=f.read())
            mode = "100755" if src.endswith((".sh", ".py")) else "100644"
            git("update-index", "--add", "--cacheinfo", f"{mode},{blob},{dst}", env=env)
        tree = out("write-tree", "--missing-ok", env=env)
        commit = out("commit-tree", tree, "-p", base, data=(msg + TRAILER).encode("utf-8"))
        changed = out("diff-tree", "-r", "--name-only", "--no-renames", base, commit).split("\n")
        if not set(changed) <= {d for _, d in pairs}:
            sys.exit("指定以外が変わっている: " + ", ".join(changed))
        res = git("push", "origin", f"{commit}:refs/heads/{BRANCH}", check=False)
        if res.returncode == 0:
            print(f"push した: {commit[:8]} ({len(changed)}件)")
            return
        print("断られたので取り寄せ直し: " + res.stderr.decode("utf-8", "replace")[-300:])
    sys.exit("3回とも push できなかった")


if __name__ == "__main__":
    main()
