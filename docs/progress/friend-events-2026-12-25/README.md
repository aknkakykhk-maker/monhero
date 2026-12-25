# フレンドの「最近のできごと」(r1223-604・2026-12-25)

担当: トモくん5(フレンド)。見本は社長の OK 済み(`docs/progress/friend-now-2026-12-25/kurabe-390.jpg`)。**公開の印 `FRIEND_EVENTS_RELEASE`(17)は切。**

- 前後の写真: [`zengo-390.jpg`](zengo-390.jpg)・[`zengo-320.jpg`](zengo-320.jpg)・[`zengo-844.jpg`](zengo-844.jpg)
- 助手の知らせ: [`shirase-390.jpg`](shirase-390.jpg)・[`shirase-320.jpg`](shirase-320.jpg)・[`shirase-844.jpg`](shirase-844.jpg)
- 撮り直し: `OUT=<出す所> node tools/friends/friend-events-screen-check.js`(前の画面は `FLAG=off`)
- 作りの説明: `docs/spec/FRIENDS.md` §5-10

## 公開する時にすること(印を入にする PR)

1. `FRIEND_EVENTS_RELEASE` を `true` にする
2. 更新履歴に下の1件を貼る(時刻は、その時の実時刻に直す)
3. ヘルプ `friends` の項目に下の2行を足す
4. `node tools/friends/friend-events-check.js` と `friend-events-screen-check.js` を回す

```js
  {
    date: "(実時刻)", type:'update', group:'other', title:'フレンドの「最近のできごと」が見えます', status:'new', releaseFlag:'friendEvents', helpId:'friends',
    assistantNotice:{ id:'update_notice_friend_events_v1', type:'content', onlyWhen:'friendShow', destination:'FRIENDS_SHOW', buttonLabel:'見せる設定を開く' },
    items:[
      'フレンドのプロフィールに、最近のできごとが出ます。曲の初クリアやフルコンボ、モンヒロサクセスの育成完了などです。',
      'あなたのできごとも、フレンドに見えます。新しい5件までで、7日たつと消えます。',
      '見せたくない時は、ここで切れます。場所は、フレンドの「追加」です。',
    ],
  },
```

ヘルプに足す文:

- 「最近のできごと」には、曲の初クリア(HARD以上)・フルコンボ以上の達成・モンヒロサクセスの育成完了・バトルの難易度の初クリア・絆Lvの節目が出ます。1人5件まで、7日で消えます
- 「いまの状態をフレンドに見せる」を切にすると、最近のできごとも見えなくなります。切にしている間のできごとは、入に戻しても出ません
