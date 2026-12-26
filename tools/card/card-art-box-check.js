// 助手の立ち絵の範囲の表(84-screen-card-battle.jsx の CARD_ART_KNOWN_BOX)が、今の絵と合っているか(2026-12-26 助手部ナカヨシくん2)。
// きゅうこの絵を替えた #10989 で表を作り直し忘れ、重い card-rules-check.js(約4分)だけが見ていたので、マージの束の CI まで気づけなかった。数秒で済むここだけを、絵を替えた時に回す。
// 直し方: node tools/card/card-art-box-build.js
try {
  require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, 'card-art-box-build.js'), '--check'], { stdio: 'inherit' });
} catch (e) { process.exit(1); }
