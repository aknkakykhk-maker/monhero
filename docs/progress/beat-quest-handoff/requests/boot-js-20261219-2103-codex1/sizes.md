# 初めのスタートボタンまでに要求したファイル

WebKitでローカルHTTPサーバーが受けたJSの要求。同一パスは1本として集計。0回は初期の要求なし。gzip はファイルごとにレベル6で圧縮した参考値で、時間の測定は圧縮なし。本体は先読みと実行の2要求がある。ゲーム本体の分割片 game/*.js を重ねて足していない。

| パス | 要求数（390・現状1回目） | 元のバイト | gzip参考バイト |
|---|---:|---:|---:|
| `game-system.compiled.js` | 2 | 17,940,917 | 4,128,239 |
| `data/rhythm-mode.js` | 1 | 8,468,440 | 2,374,511 |
| `data/assistants.js` | 1 | 2,621,981 | 587,420 |
| `data/changelog.js` | 1 | 2,305,638 | 570,933 |
| `data/help.js` | 1 | 1,140,340 | 287,386 |
| `data/assistant-life-rel-talks.js` | 1 | 225,977 | 42,883 |
| `data/breeder.js` | 1 | 169,978 | 47,342 |
| `data/images/images-ally.js` | 1 | 134,568 | 27,571 |
| `vendor/react-dom.production.min.js` | 1 | 131,835 | 43,000 |
| `data/card-battle-cards.js` | 1 | 124,624 | 20,471 |
| `data/assistant-masmon-techs.js` | 1 | 122,170 | 15,731 |
| `data/rhythm-event.js` | 1 | 110,426 | 31,520 |
| `data/ally-monsters.js` | 1 | 62,443 | 16,795 |
| `data/rhythm-lyrics.js` | 1 | 42,851 | 15,659 |
| `data/lineages.js` | 1 | 26,919 | 10,339 |
| `data/success-sounds.js` | 1 | 19,367 | 6,004 |
| `data/mhsave-backup.js` | 1 | 16,120 | 5,998 |
| `data/rhythm-geometry-calibration.js` | 1 | 15,552 | 5,353 |
| `data/rhythm-lane-svg.js` | 1 | 13,321 | 5,047 |
| `vendor/react.production.min.js` | 1 | 10,751 | 4,263 |
| `data/rhythm-step3-release.js` | 1 | 8,517 | 3,447 |
| `data/enemy-monsters.js` | 1 | 7,879 | 3,420 |
| `data/images/images-enemy.js` | 1 | 7,218 | 3,158 |
| `data/rhythm-result-replay-remount.js` | 1 | 5,743 | 2,307 |
| `data/skills.js` | 1 | 4,375 | 1,567 |
| `data/monhero-success.js` | 0 | 283,826 | 95,726 |
| `data/monhero-success-script-sorashido.js` | 0 | 134,850 | 18,185 |
| `data/monhero-success-script-mua.js` | 0 | 134,814 | 26,284 |
| `data/assistant-masmon-battle.js` | 0 | 95,157 | 31,751 |
| `data/monhero-success-script-common.js` | 0 | 87,151 | 20,141 |
| `data/monhero-success-script-atsu.js` | 0 | 74,970 | 17,181 |
| `data/monhero-success-script-kiki.js` | 0 | 56,512 | 13,172 |
| `data/monhero-success-events.js` | 0 | 53,785 | 17,049 |
| `data/monhero-success-assist.js` | 0 | 43,001 | 12,490 |
| `data/monhero-success-script-momosuke.js` | 0 | 38,866 | 9,637 |
| `data/monhero-success-script-erubin.js` | 0 | 38,586 | 9,081 |
| `data/monhero-success-script-kyuko.js` | 0 | 38,063 | 9,893 |
| `data/monhero-success-script-dra.js` | 0 | 37,929 | 9,930 |
| `data/monhero-success-regulars.js` | 0 | 17,056 | 5,686 |
| `data/monhero-success-titles.js` | 0 | 14,579 | 5,188 |
| `data/monhero-success-script-engine.js` | 0 | 14,299 | 6,110 |
| `data/rhythm-authoring.js` | 0 | 9,412 | 3,585 |
| `data/success-scenes.js` | 0 | 6,252 | 2,246 |
| `data/success-items.js` | 0 | 6,069 | 2,420 |
| `data/monhero-success-record.js` | 0 | 5,103 | 2,502 |
| `data/monhero-success-arc.js` | 0 | 3,202 | 1,665 |
| `data/rhythm-timing.js` | 0 | 3,040 | 1,356 |
