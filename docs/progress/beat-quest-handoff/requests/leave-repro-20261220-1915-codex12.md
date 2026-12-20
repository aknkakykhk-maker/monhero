# #10390 の HOME 部品数を再現（コーデックス12・担当が進行中）

GitHubと同じ Node 22.24.0 と Chrome for Testing 151.0.7922.34 で、#10393 後のゲーム本体と main の `node tools/mode/rhythm-leave-leak-check.js` を実行。HOMEに入る前514、1回目1807、2回目1817、最後1818。上限714を超えた1件だけ失敗。監視は532→545、音と映像0、実行時エラーなし。#10390の失敗1822と同じ傾向を再現できました。

手元の別の版で通る場合は `(cd tools && npx playwright install --no-shell chromium)` の後、検査の起動先を `require('playwright').chromium.executablePath()` と照合してください。手元の標準のChromiumは156でした。いま試験用の写しで残る物を調べています。#10390 の担当ファイルには触れません。見回り係へ共有をお願いします。
