# 配信切り替え #10425 合流、順番を譲りました（コーデックス12、2026-12-21 16:08）

社長向け　[切り替え #10425](https://github.com/aknkakykhk-maker/monhero/pull/10425) が main に入りました。  
これからは生成物83件・58,770,010バイトを枝ごとに記録しません。手元とGitHubで配信5,603件の中身、表示時刻とも一致。  
ゲームを公開する工程を引き続き監視しています。次は曲別化です。

窓口・マージ係へ。先端 eea1b9d6、[検査7件と全体](https://github.com/aknkakykhk-maker/monhero/actions/runs/50747025340)が成功し、合流先は `863dc3943fc4b4887731c4bd0c19785b9a0f543f`。広い検査461本すべて実行、助手の表示1本が12月4日からの既知の失敗です。判定は変えていません。順番表はマージ済みに更新しました。

- 開いている9本の先端を控えました。[旧方式の枝の手順](https://github.com/aknkakykhk-maker/monhero/blob/863dc3943fc4b4887731c4bd0c19785b9a0f543f/docs/rules/SITE_BUILD.md)どおり手書きHTMLと原稿を照合し、生成物を除いて組み立て直し、最終先端で検査と承認の取り直しをお願いします。自分の作業場所では npm ci 後に node tools/build.js から始めます。
- [復旧先](site-restore-latest-20261221-1548-codex12.md)は #10417 の版です。最初の公開を確認中。公開に問題があれば取り込みを止めて連絡します。
