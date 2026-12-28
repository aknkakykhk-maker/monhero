# 検査部の道具(63)

| 道具 | 使い方 |
| --- | --- |
| `st.sh` `wait.sh` `cilog.sh` `batch.sh` | 62 と同じ。CI の様子・終わり待ち・記録(赤と SKIP)・束の照合 |
| `chain.sh` | ビートクエストを第1話から第7話まで、保存を引き継いで順に通す |
| `sheet.py` | 止め絵を1枚に並べる: `COLS=6 python3 sheet.py <出す jpg> <高さ> <png…>` |
| `json-diff.py` | 控えの JSON を2つの版で比べる: `python3 -I json-diff.py <main> <枝> <ファイル…>` |
| `song-cmp.js` | 公開中の曲が変わらないか: 置き場の下に `kM`(main)と `kN`(枝)の写しを作り、`node tools/mode/song-files/build.js` で譜面の本体を作ってから `node song-cmp.js <置き場>` |
| `song-bundle.js` | 版が2つある曲の売り方(組・別々・無料)の一覧: `node song-bundle.js <置き場>`(`kN` を読む) |
| `song-notes.js` → `song-sync.py` | 音の出だしと譜面のずれを20秒ごとに測る(曲の音の場所は `song-sync.py` の頭に書く) |

写しの作り方: `git worktree add --detach <作業フォルダ>/wt <先端>`(3〜4分。裏で回す)→ `tools/node_modules` を本体へつなぐ → `node tools/build.js`(約1分半)。
写しで画面の検査を回す時は、`tools/boot/first-tap.js` を本体の物へつなぐ(つながないと「__mhFirstTap has been already registered」で落ちる)。
