# 音の動画を作る道具(使う時は末尾の .txt を外す)

1. 本体を組み立てる: `node tools/build.js`(exit 0 を必ず見る)
2. 撮る: `SITE=/home/user/monhero node toru.js --out <出す先> --eps 10 --tech 掌打 --size 844x390 --steps`
   - `--nohit` = 種類ごとの当たりの音の無い「前」 / `--judge bad` = 守りが割れた時 / `--fx short` = 短い演出 / 味方の武器は `--ally Suezo --arm dagger:かみつき`
   - 元は102の道具(枝 `claude/beat-quest-102-kit-20261225`)で、`--nohit` だけを足した
3. 鳴った音の一覧(当たりからの ms・dB・高さ): `info.sh <コマのフォルダ>`
4. コマを並べて見る: `python3 -I sheet.py <コマのフォルダ> <出す jpg> -400 0 400 …`(札の時刻は、絵より1〜2コマ早い)
5. 音つきの動画: `python3 -I mov.py <出す mp4> "前=<フォルダ>" "後=<フォルダ>"`(音は、鳴った並びを混ぜて作る。山と大きさも出る)
6. 音1本の、時間と高さごとの大きさ: `python3 -I env.py <mp3>…`
