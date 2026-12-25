# フレンドに「声をかける」(r1223-595・604・606・821・2026-12-25)

担当: トモくん(フレンド画面)。形・言葉・知らせ方は社長の OK(r1223-821)。**公開の印 `FRIEND_VOICE_RELEASE` は入(r1223-831)。**

- 本物の画面の写真(作り物の人・偽のサーバー): [`jissou-390.jpg`](jissou-390.jpg)・[`jissou-320.jpg`](jissou-320.jpg)・[`jissou-844.jpg`](jissou-844.jpg)
- 撮り直し: `OUT=<出す所> node tools/friends/friend-voice-screen-check.js`
- 作る前の見本: 枝 `claude/friend-voice-mihon-1225`
- 決まりと作り: `docs/spec/FRIENDS.md` §5-11

## 公開の手順

1. この PR を、印を切のまま入れる
2. 社長が写真を見て OK を出したら、`17-release-changelog-login-missions.jsx` の `FRIEND_VOICE_RELEASE` を真にし、更新履歴の日時を実時刻にして PR を出す
