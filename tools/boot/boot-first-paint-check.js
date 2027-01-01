#!/usr/bin/env node
// 起動の読み込み画面を、開いてすぐ出すための仕掛けが index.html から消えていないかを見る(2026-12-12 r1211-031 続き)。
//
//   node tools/boot/boot-first-paint-check.js
//
// 【なぜ】12/10 に入れた「CSS が表示を止めない読み方(media="print")」が、ほかの公開の取り込みで古い1行に上書きされて消え、
// 社長の iPhone で「開いて暗いままが長い」に戻っていた(公開のたびに CSS 約320KB を受け取って解析し終わるまで、何も描かれない)。
// どれも見た目には出ないので、消えても気づけない。ここで機械で見張る。直すときは docs/spec/ASSET_PREFETCH.md と index.html のコメントを読む
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'index.html'), 'utf8');
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ' — ' + detail : ''}`); };
const link = (html.match(/<link rel="stylesheet" href="tailwind\.css\?v=[^>]*>/) || [''])[0];
check('見た目の CSS(tailwind.css)は表示を止めない読み方(media="print" → 読めたら all)', /media="print"/.test(link) && /this\.media='all'/.test(link), link.slice(0, 160));
check('CSS は優先して取る(fetchpriority="high")', /fetchpriority="high"/.test(link));
check('本体を動かす前に CSS が届くのを待つ(whenStyled)', /function whenStyled\(go\)/.test(html));
const loadingAt = html.indexOf('<div id="loading"'), reactAt = html.indexOf('<script src="vendor/react.production.min.js');
check('React の2本は起動の読み込み画面(#loading)より後ろで読む', loadingAt > 0 && reactAt > loadingAt);
const headEnd = html.indexOf('</head>');
const headBlocking = [...html.slice(0, headEnd).matchAll(/^<script src="[^"]+"(?![^>]*\b(?:async|defer)\b)[^>]*>/gm)].map((m) => m[0].slice(0, 60));
check('<head> に、表示を止める外部スクリプトが無い', headBlocking.length === 0, headBlocking.join(' / '));
check('背景のぼかし版を <img> で出す(iPhone の Safari が描き始める)', /<img id="mhb-thumb" class="mhb-thumb"/.test(html) && /var TITLE_THUMBS = \{"/.test(html));
check('歩くモッチーの絵を先頭で優先して取る(BOOT_MOCCHI_WALK)', /var BOOT_MOCCHI_WALK = "images\/ui\/boot-mocchi-walk\.webp\?v=[0-9a-f]+"/.test(html));
check('本体は URL の決まった <script src="game-system.compiled.js?v=…"> で読む(Blob にしない)', /runGame\('game-system\.compiled\.js\?v=' \+ GAME_BUILD\)/.test(html) && !/createObjectURL/.test(html));
// HTML が全部届く前に起動の画面を描く仕掛け(2027-01-01 社長「最初はなにもうつってない」)。見た目の正本(大きい <style>)は #loading の後ろ、最初に描く分の写しだけを前に置く
const first = require('./boot-first-css'), firstAt = html.indexOf('<style id="mh-boot-first-css">'), bigAt = html.indexOf('\n<style>\n'), cssAt = html.indexOf('<link rel="stylesheet" href="tailwind.css');
check('最初に描く分の見た目が #loading の前にあり、正本と同じ(tools/boot/boot-first-css.js --write)', firstAt > 0 && firstAt < loadingAt && first.check(html));
check('tailwind.css は、最初に描く分より前(head)に置く', cssAt > 0 && cssAt < firstAt);
check('大きい <style> は #loading の後ろ・React の前で受け取り、すぐ head の最後へ移す(ゲームが後から head に足す見た目より前に保つ)', bigAt > loadingAt && reactAt > bigAt && /<\/style>\n<script>document\.head\.appendChild\(document\.currentScript\.previousElementSibling\)<\/script>\n/.test(html));
const shownAt = html.indexOf("removeAttribute('data-hold')"), head = require('zlib').gzipSync(html.slice(0, shownAt), { level: 6 }).length;
check('起動の画面を描けるまでの HTML が、圧縮して 42KB まで(つながりはじめの往復2回で届く大きさ)', shownAt > loadingAt && head <= 42 * 1024, `${(head / 1024).toFixed(1)}KB`);
check('本体の切れ端の一覧は #loading の後ろにあり、届いた所で本体を取り始める', html.indexOf('\nvar GAME_CHUNKS = [') > loadingAt && /if \(window\.__mhBootStartWant\) window\.__mhBootStartGame\(\);/.test(html));
check('ホーム画面から開いた時の最初の絵(apple-touch-startup-image)がある', require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'startup-images.js'), '--check']).status === 0);
const ng = results.filter((x) => !x).length;
console.log(ng ? `NG: ${ng} 件` : `OK: 起動の読み込み画面の仕掛け ${results.length} 件`);
process.exit(ng ? 1 : 0);
