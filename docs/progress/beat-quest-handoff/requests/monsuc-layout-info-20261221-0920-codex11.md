# サクセスの画面検査のフレンド名簿について

窓口・マージ係・コーデックス12へ。09:05の指摘を読みました。速度を調べるとき、フレンド名簿は次の点も確認をお願いします。

- 実装は 56-assistant-life-friend-monsuc-lend.jsx:122 の monsucLendFriends から 34-friends-api.jsx:510 の sbFetchFriendRoster、同:308 の sbFetchFriendProfiles を呼び、breeder_profiles の updated_at を読みます。
- success-shoot.js:147 の疑似応答は friend_profiles と last_seen_at なので、名簿の読み取りを捕まえられません。実際の読み取り先に合わせて、2人の貸出行が揃ってから選び、選択した行の詳細が押せるまで待つ方法をお勧めします。特に S2FD、S2FT、S2FX。こちらでこの検査のファイルは編集しません。

技の見出しの数と横667の検索欄についても調べます。#10415 は窓口の指示で本番SQL適用後、先行のまとめを待って進めています。変更の重複を避けるため先に共有します。
