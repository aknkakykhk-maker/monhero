#!/usr/bin/env python3
"""軽い写し(batch.git・中身は必要な分だけ)の中で、main に複数の PR の枝を順に重ねる。
ぶつかりは更新履歴(data/changelog.js)だけを解く(両方の項目を残して新しい順。tools/merge-main.js と同じ考え方)。
ほかがぶつかったら止まる。push はしない。
使い方: build_batch.py <組の名前> <番号:枝:先端SHA> ...
"""
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
GIT_DIR = os.path.join(HERE, "batch.git")
CL = "monster-hero/data/changelog.js"
TRAILER = ("\n\nCo-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>\n"
           "Claude-Session: https://claude.ai/code/session_0113GBaAuHG7yJBH2zGVVGKb\n")


def git(*a, data=None, env=None, check=True):
    r = subprocess.run(["git", "--git-dir", GIT_DIR, *a], input=data, capture_output=True, timeout=200, env=env)
    if check and r.returncode:
        sys.exit("git %s 失敗: %s" % (a[0], r.stderr.decode()))
    return r


def out(*a, **k):
    return git(*a, **k).stdout.decode().strip()


def show(rev):
    return git("cat-file", "blob", f"{rev}:{CL}").stdout.decode()


UNION = "tools/README.md"


def with_blobs(tree, blobs):
    env = dict(os.environ, GIT_INDEX_FILE=os.path.join(GIT_DIR, "batch.index"))
    git("read-tree", tree, env=env)
    for path, blob in blobs.items():
        git("update-index", "--cacheinfo", f"100644,{blob},{path}", env=env)
    return out("write-tree", "--missing-ok", env=env)


def split_head(text):
    m = re.search(r"const CHANGELOG = \[\n", text)
    if not m:
        sys.exit("更新履歴の先頭が見つからない")
    at, entries = m.end(), []
    start = at
    # 項目の間のコメントは、次の項目の頭に付けて扱う
    for e in re.compile(r"^  \{\n.*?^  \},\n", re.M | re.S).finditer(text, start):
        entries.append(text[at:e.end()])
        at = e.end()
    return text[:start], entries, text[at:]


def date_of(e):
    m = re.search(r'date:\s*"([^"]+)"', e)
    return m.group(1) if m else ""


def resolve(base, ours, theirs):
    """ours = これまで重ねた側の並び。theirs = 足す PR。PR が足した先頭の項目だけを ours へ差し込む。"""
    Bb, Be, Ba = split_head(base)
    Ob, Oe, Oa = split_head(ours)
    Tb, Te, Ta = split_head(theirs)
    if Tb != Bb or Ta != Ba:
        sys.exit("足す PR が配列の外側も書き換えている。手で確かめる")
    bset, tset = set(Be), set(Te)
    key = lambda e: (date_of(e), (re.search(r"title:\s*'([^']*)'|title:\s*\"([^\"]*)\"", e) or [None])[0])
    gone = [e for e in Be if e not in tset]
    added, changed = [], []
    for e in Te:
        if e in bset:
            continue
        old = next((g for g in gone if key(g) == key(e)), None)
        if old is None:
            added.append(e)
        else:
            gone.remove(old)
            changed.append((old, e))
    newmap = {e: old for old, e in changed}
    if [newmap.get(e, e) for e in Te if e not in added] != [e for e in Be if e not in gone]:
        sys.exit("足す PR が項目の並びを変えている。手で確かめる")
    merged = list(Oe)
    # PR が消した項目(書き直してまとめた物)は、重ねた側が触っていなければ同じように消す
    for g in gone:
        if g not in merged:
            sys.exit("消される項目を重ねた側も書き換えている。手で確かめる: " + str(key(g)))
        merged.remove(g)
        print(f"  PR が消した項目も消した(書き直し): {key(g)}")
    for old, new in changed:
        if old not in merged:
            sys.exit("同じ項目を重ねた側も書き換えている。手で確かめる: " + str(key(old)))
        merged[merged.index(old)] = new
        print(f"  既存の項目の直しも入れた: {key(old)[0]}")
    for e in added:
        if e in merged:
            continue
        at = next((i for i, x in enumerate(merged) if date_of(x) and date_of(x) < date_of(e)), len(merged))
        merged.insert(at, e)
    return Ob + "".join(merged) + Oa, [date_of(e) for e in added]


def main():
    name, items = sys.argv[1], [a.split(":") for a in sys.argv[2:]]
    prev = os.environ.get("BASE") or out("rev-parse", "origin/main")
    for num, ref, sha in items:
        head = out("rev-parse", f"origin/{ref}")
        if head != sha and not head.startswith(sha):
            sys.exit(f"#{num} の先端が違う: {head[:10]} != {sha[:10]}")
        base = out("merge-base", prev, head)
        r = git("merge-tree", "--write-tree", "--name-only", "--no-messages", prev, head, check=False)
        lines = r.stdout.decode().split("\n")
        tree = lines[0]
        conflicted = [l for l in lines[1:] if l]
        unions = {}
        if r.returncode and UNION in conflicted:
            # tools/README.md の説明の行を両側が同じ所へ足しただけのときは、両方残す
            files = []
            for n, rev in enumerate((prev, base, head)):
                fp = os.path.join(HERE, f"union.{n}")
                with open(fp, "wb") as f:
                    f.write(git("cat-file", "blob", f"{rev}:{UNION}").stdout)
                files.append(fp)
            subprocess.run(["git", "merge-file", "--union", *files], check=True, timeout=60)
            unions[UNION] = out("hash-object", "-w", files[0])
            conflicted = [c for c in conflicted if c != UNION]
        if r.returncode and CL not in conflicted and not conflicted:
            tree = with_blobs(tree, unions)
            note = "tools/README.md の足した行を両方残した"
        elif r.returncode:
            if conflicted != [CL]:
                sys.exit(f"#{num}: 更新履歴のほかもぶつかった: {conflicted}")
            text, dates = resolve(show(base), show(prev), show(head))
            path = os.path.join(HERE, "changelog.merged.js")
            with open(path, "w", encoding="utf-8") as f:
                f.write(text)
            ok = subprocess.run(["node", "-e",
                "const vm=require('vm'),fs=require('fs');"
                f"vm.runInNewContext(fs.readFileSync({path!r},'utf8')+';CHANGELOG.length',{{}},{{timeout:8000}})"],
                capture_output=True, timeout=60)
            if ok.returncode:
                sys.exit(f"#{num}: 解いた更新履歴が読めない: {ok.stderr.decode()[-500:]}")
            blob = out("hash-object", "-w", path)
            tree = with_blobs(tree, {**unions, CL: blob})
            note = f"更新履歴を両方残して解いた({'・'.join(dates)})"
        else:
            note = "ぶつかりなし"
        label = f"#{num}" if num.isdigit() else num
        msg = f"まとめ({name}): {label} を取り込む({ref})" + TRAILER
        prev = out("commit-tree", tree, "-p", prev, "-p", head, data=msg.encode())
        print(f"{label} → {prev[:8]} {note}")
    print("HEAD", prev)


if __name__ == "__main__":
    main()
