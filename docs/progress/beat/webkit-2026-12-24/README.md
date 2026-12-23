# WebKit の実物で、iPhone の Safari と同じ並べ方を見る道具

2026-12-24 ダンくん(ビート部)。新しい見た目は Chromium だけで作っていたので、iPhone だけの崩れ(モード選びの絵が左半分に縮む)を見落とした。
Ubuntu の WebKitGTK(2.52.6)を WebDriver で動かして、手元で見る。

## ★守ること

**外の網を切った囲い(`offline.sh`)の中でだけ動かす。** この環境は proxy が無くても外へ出られるので、囲いの外で開いたゲームは本番の Supabase へ届く。
`wk.js` は、外の網につながっていると始まらないようにしてある。この止めを外さない。

- ゲームは `navigator.webdriver` が真なら自分で書き込みを止める。`window.__mhSupabaseStubbed = true` を入れると、この仕組みが切れる
- Service Worker が入ったページの通信は、撮影の道具の差し替え(`route`)を通らない。`site.js` は `sw.js` を返さないので、入らない

## 用意(約30秒)

```
apt-get update && apt-get install -y --no-install-recommends webkit2gtk-driver xvfb
```

## 使い方

```js
// look.js
const { serve } = require('./site'), { openGame } = require('./wk-game');
(async () => {
  const s = await serve({ dir: '/…/組み立て済みの作業場所', insets: { top: 47, bottom: 34 }, shiftHours: -3 });
  const g = await openGame({ base: s.base, w: 390, h: 844, assistant: 'mua' });
  try {
    await g.ev(() => document.querySelector('[data-home-fac="rhythm"]').click());   // ゲームの中で動かす
    await g.wait(() => !!document.querySelector('[data-rhythm-mode-select]'));
    await g.shot('/tmp/mode.png');
  } finally { await g.close(); s.close(); }
})();
```

```
./offline.sh node look.js
```

いまの本番を見る時だけ、囲いの**外**で中継を立ててから、`serve({ sock: '/tmp/prod.sock', … })` にする。中継は本番の頁のファイルを GET で取るだけ。

```
node prod-outside.js /tmp/prod.sock &
```

## できない事

- 重さ・滑らかさ・メモリの上限(落ちるかどうか)は iPhone と違う。見られるのは、並べ方・字の折れ・効いている値
- 端末の傾け・アドレスバーの伸び縮み・ホーム画面に追加した時だけの動き

## 見つけた決まり

Safari は `display:block`(`inline-block`)の `button` でも、`flex-direction` と `align-items` を中身に使う。縦並び + 左寄せ・中央寄せが残っていると、中身が字の幅まで縮む。
Chromium でも値で見つけられる: `tools/mode/lib/safari-button.js`(枝 `claude/beat-mode-top-fix-1223`)。直し方は `align-items:stretch!important`。
