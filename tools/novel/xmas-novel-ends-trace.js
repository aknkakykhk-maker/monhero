#!/usr/bin/env node
// クリスマスのミステリーノベル: r1126-062 で足したエンド(名指し5つ・強制バッド X4/X5・おまけ)を、両方の派でたどる。
//   画面と同じ手順(xmasNovelSettle / Step / Answer)で、決めた選び方の道を1本ずつ進め、
//   分かれ目の選択からエンドまでに出る行を書き出す(行ID・話し手・台詞)。最後にパネルの状態も確かめる
//   ほかの問いは一発で正解。行動の選択は安全な方(道で決めた所だけ危ない方)
// 使い方: node tools/novel/xmas-novel-ends-trace.js [--out <ディレクトリ>]
//         → <out>/route-ends-atsu.md・route-ends-sorashido.md と、最後に OK / NG の要約だけを出す
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const outArg = process.argv.indexOf('--out');
const OUT = outArg > 0 ? path.resolve(process.argv[outArg + 1]) : null;

const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelFreshCur, xmasNovelSettle, xmasNovelStep, xmasNovelAnswer, xmasNovelApplyRow, xmasNovelJump, xmasNovelOptionsOf, xmasNovelCtx, xmasNovelCastOf };`, ctx);
const E = ctx.E;
const S = E.XMAS_NOVEL_SCRIPT;
// 危ない方: 強制バッドの場面へ飛ぶ選択肢と、遅れて効く危ないフラグ(f_late_*=1)を立てる選択肢(2026-11-29 強制バッドの入口を散らす)
const isDanger = (o) => !!((o.to && /-[XY]$/.test(o.to)) || (Array.isArray(o.set) && o.set.some((s) => /^f_late_/.test(s.k) && s.v === 1)));

// 道: { name, want(着くはずのエンド), from(書き出しを始める問い), picks: {問いID: 選ぶ物}, seen(見たエンディング) , panel(終わりのパネルの確かめ) }
//   picks の値: 'danger' … 危ない方 / 'opt:2' … 選択肢の番号 / 'P' 'Q' … 主役・相手 / ほかは人のID
const ROUTES = [
  { name: '予告の手紙に、返事の紙を残す(1場面あとに効く)', want: 'END-X4', from: 'A2b', picks: { A2b: 'danger' } },
  { name: '後半、一人で屋根裏の声を確かめる', want: 'END-X5', from: 'A10', picks: { Q7a: 'miyu', A10: 'danger' } },
  { name: 'ももすけを名指し', want: 'END-M1', from: 'Q7a', picks: { Q7a: 'momosuke' }, panel: { momosuke: 'missing' } },
  { name: 'もちまるを名指し', want: 'END-M2', from: 'Q7a', picks: { Q7a: 'mochimaru' }, panel: { mochimaru: 'dead' } },
  { name: '黒羽を名指し', want: 'END-M3', from: 'Q7a', picks: { Q7a: 'kuroba' }, panel: { erubin: 'missing' } },
  { name: '白瀬を名指し', want: 'END-M3', from: 'Q7a', picks: { Q7a: 'shirase' }, panel: { erubin: 'missing' }, short: true },
  { name: '主役を名指し', want: 'END-M4', from: 'Q7a', picks: { Q7a: 'P' }, panel: { erubin: 'dead', momosuke: 'dead', mochimaru: 'dead' } },
  { name: '相手(主役でない方)を名指し', want: 'END-M5', from: 'Q7a', picks: { Q7a: 'Q' }, panel: { Q: 'dead' } },
  { name: '真グッドのあと、A1 で「推理はお休み」', want: 'END-O', from: 'A1', picks: { A1: 'opt:2' }, seen: ['END-G'] },
  // r1126-077 眠りのドラ: ソラシド派の第7章 A7 で②(ワトソンくんの奥の手)。あつ派には A7 が出ない(noQ で確かめる)
  { name: '第7章 A7 で「ワトソンくんの奥の手」', want: 'END-O2', from: 'A7', picks: { A7: 'opt:1' }, only: 'sorashido' },
  { name: '第7章 A7 は出ない(あつ派)', want: 'END-M4', from: 'Q7a', picks: { Q7a: 'P' }, only: 'atsu', noQ: 'A7', short: true },
  // r1126-108 第1弾: 名指しのあとの「閉じこめる」・動機ちがいの「探しに行く」・後半の迷宮入り2つ。①(もっと考える・任せる・今夜決める)は今の道のまま
  { name: 'みゅあを名指しして閉じこめる', want: 'END-M6', from: 'Q7a', picks: { Q7a: 'myua', A7c: 'go:C7-R1' }, panel: { momosuke: 'dead' } },
  { name: 'ききを名指しして閉じこめる', want: 'END-M7', from: 'Q7a', picks: { Q7a: 'kiki', A7d: 'go:C7-R2' }, panel: { erubin: 'dead' } },
  { name: 'えるびんを名指しして閉じこめる', want: 'END-M8', from: 'Q7a', picks: { Q7a: 'erubin', A7e: 'go:C7-R3' }, panel: { erubin: 'dead' } },
  { name: 'イチーカを名指しして開かずの部屋へ', want: 'END-M9', from: 'Q7a', picks: { Q7a: 'ichika', A7f: 'go:C7-R4' }, panel: { mochimaru: 'dead' } },
  { name: 'きゅうこ+動機ちがいで探しに行く', want: 'END-K1', from: 'Q7m', picks: { Q7a: 'kyuko', Q7m: 'opt:0', A7k: 'go:C7-K1' }, panel: { erubin: 'missing', momosuke: 'missing' } },
  { name: '名指しのあと「もっと考える」で後半へ(みゅあ)', want: 'END-N', from: 'A7c', picks: { Q7a: 'myua', A7c: 'go:C7-B', Q11a: 'kyuko' }, short: true },
  { name: '後半、もちまるの見回りについていく', want: 'END-L2', from: 'A10b', picks: { Q7a: 'kiki', A10b: 'go:C10-L' }, panel: { mochimaru: undefined } },
  { name: '後半、山道があくまで誰も選ばない', want: 'END-L1', from: 'A11', picks: { Q7a: 'ichika', A11: 'go:C11-L' } },
  // r1126-108 第2弾: 前半の行動の選択(①は今までの道のまま)
  { name: '第1章の夜、廊下の影に声をかける', want: 'END-X6', from: 'A1b', picks: { A1b: 'danger' } },
  { name: '第3章、助けを呼ぶために切れた電話の線をつなぎに出る', want: 'END-X8', from: 'A3', picks: { A3: 'danger' } },
  { name: '第3章、ドラを部屋に閉じこめる', want: 'END-A2', from: 'A3b', picks: { A3b: 'go:C3-D' }, panel: { shirase: 'missing' } },
  { name: '第4章の夜、早く鳴った鐘で見回りに合流しに行く', want: 'END-X7', from: 'A4', picks: { A4: 'danger' } },
  // r1126-115 追記20: 本編に足した強制バッド6つ(選択の無い場面の最後に足した選択・①が今までの道)
  { name: '第2章、楽譜の切れ端をポケットにしまう(1場面あとに効く)', want: 'END-X9', from: 'A2c', picks: { A2c: 'danger' } },
  { name: '第2章、切れ端と返事の両方 → 先に効く切れ端の方', want: 'END-X9', from: 'A2c', picks: { A2c: 'danger', A2b: 'danger' } },
  { name: '第4章、開かずの部屋の窓を開ける', want: 'END-X10', from: 'A4b', picks: { A4b: 'go:XB-10-1' } },
  { name: '第5章、写真のことを話してから、鏡の裏の奥を調べる(組み合わせ)', want: 'END-X11', from: 'A5', picks: { A5: 'danger', A5b: 'go:XB-11-1' } },
  { name: '第5章、写真のことを話して、みんなと戻る(2場面あとに効く)', want: 'END-X2', from: 'A5', picks: { A5: 'danger' } },
  { name: '第5章、写真のことを話さずに奥を調べる → 生きて戻る', want: 'END-X3', from: 'A5b', picks: { A5b: 'go:XB-11-S', A6: 'danger' } },
  { name: '第6章、黒い服を暖炉で燃やす', want: 'END-X12', from: 'A6b', picks: { A6b: 'go:XB-12-1' } },
  { name: '第6章、夕方の柱時計の振り子を手で止める', want: 'END-X13', from: 'A6c', picks: { A6c: 'go:XB-13-1' } },
  { name: '後半、消えた箱の所に手を入れる', want: 'END-X14', from: 'A10c', picks: { Q7a: 'miyu', A10c: 'go:XB-14-1' } },
  // r1126-108 第3弾: 真ルートの終章の選びまちがい(真相のその先)・おまけ2つ・寄り道3つ(どれも①が今までの道)
  { name: '終章、走って追いかけて腕をつかむ', want: 'END-G2', from: 'A9', picks: { Q7a: 'kyuko', A9: 'danger' } },
  { name: '終章、名前を大声で呼び続ける', want: 'END-G2', from: 'A9', picks: { Q7a: 'kyuko', A9: 'go:C9-Y' }, short: true },
  { name: '第7章 A7b で「みゅあの助手の勘」', want: 'END-O3', from: 'A7b', picks: { A7b: 'opt:1' }, only: 'atsu' },
  { name: '第7章 A7b は出ない(ソラシド派)', want: 'END-M4', from: 'Q7a', picks: { Q7a: 'P' }, only: 'sorashido', noQ: 'A7b', short: true },
  { name: '真グッドのあと、A1 で「今日はゲームをやめて」', want: 'END-O4', from: 'A1', picks: { A1: 'opt:3' }, seen: ['END-G'] },
  // r1126-115 もしもの話 ① 仮面のワルツ: 紅のしおり(真グッド+名指しエンド5つ)を持っている人だけ、A1b に③が出る
  { name: 'もしも 仮面のワルツ、灰谷に耳打ちする', want: 'END-R1', from: 'A1b', picks: { A1b: 'go:RW-1', AR1: 'opt:0' }, seen: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'] },
  { name: 'もしも 仮面のワルツ、黒羽を引き止める', want: 'END-R2', from: 'AR1', picks: { A1b: 'go:RW-1', AR1: 'opt:1' }, seen: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], short: true },
  { name: 'もしも 仮面のワルツ、見守る', want: 'END-R3', from: 'AR1', picks: { A1b: 'go:RW-1', AR1: 'opt:2' }, seen: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'], short: true },
  // r1126-115 視点の編 ドラの編(真グッドのあと、第2章 A2 に③)
  { name: '視点の編 ドラ、黙って見送る', want: 'END-PD1', from: 'A2', picks: { A2: 'go:PD-1', APD1: 'opt:0' }, seen: ['END-G'] },
  { name: '視点の編 ドラ、名前を呼ぶ(もしも)', want: 'END-PD2', from: 'APD1', picks: { A2: 'go:PD-1', APD1: 'go:PD-Y' }, seen: ['END-G'], short: true },
  { name: '視点の編 えるびん、カメラを離さない', want: 'END-PE1', from: 'APE0', picks: { APE0: 'go:PE-1', APE1: 'opt:0' }, seen: ['END-G'] },
  { name: '視点の編 えるびん、カメラを差し出す(もしも)', want: 'END-PE2', from: 'APE1', picks: { APE0: 'go:PE-1', APE1: 'go:PE-Y' }, seen: ['END-G'], short: true },
  // r1202-013 カノンの亡霊(雪の栞=真エンドのあと・閉じこもりの夜の終わりに AKG0)。外した道へは Q7a でみゅあを選ぶ
  { name: 'もしも カノンの亡霊、きゅうこが母を眠らせる', want: 'END-KG1', from: 'AKG0', picks: { Q7a: 'myua', A10q: 'go:C10-Q1', AKG0: 'go:KG-1', AKG1: 'go:KG-3', AKG2: 'go:KG-4', AKG3: 'opt:0' }, seen: ['END-G'], panel: { ichika: 'dead', kiki: 'dead' } },
  { name: 'もしも カノンの亡霊、暖炉のそばで朝を待つ(皆殺し)', want: 'END-KG2', from: 'AKG1', picks: { Q7a: 'myua', A10q: 'go:C10-Q1', AKG0: 'go:KG-1', AKG1: 'go:KG-X1' }, seen: ['END-G'], panel: { myua: 'dead', dra: 'dead', Q: 'dead', P: 'dead' }, short: true },
  { name: 'もしも カノンの亡霊、母と一緒に行く', want: 'END-KG3', from: 'AKG3', picks: { Q7a: 'myua', A10q: 'go:C10-Q1', AKG0: 'go:KG-1', AKG1: 'go:KG-3', AKG2: 'go:KG-4', AKG3: 'go:END-KG3' }, seen: ['END-G'], short: true },
  { name: 'もしも カノンの亡霊、問いを3つとも外して「どうして」(誰も残らない)', want: 'END-KG4', from: 'QKG1', picks: { Q7a: 'myua', A10q: 'go:C10-Q1', AKG0: 'go:KG-1', AKG1: 'go:KG-3', AKG2: 'go:KG-4', QKG1: 'miss', QKG2: 'miss', QKG3: 'miss', AKG3: 'go:KG-13', AKG4: 'go:END-KG4' }, seen: ['END-G'], panel: { myua: 'dead', dra: 'dead', Q: 'dead', P: 'dead' } },
  { name: '雪の栞が無い周は AKG0 が出ずに閉じこもりの朝へ', want: 'END-NK', from: 'A10q', picks: { Q7a: 'myua', A10q: 'go:C10-Q1', Q11k: 'kyuko' }, noQ: 'AKG0', short: true },
  { name: '真グッドの前は C6-4 にえるびんの編は出ない', want: 'END-X3', from: 'A6', picks: { A6: 'danger' }, noOpt: { APE0: 'PE-1' }, short: true },
  // r1126-115 視点の編 ききの編(真グッドのあと、第5章 C5-1 の最後に新しい選択 APK0)
  { name: '視点の編 きき、みんなと冷たい空気をたどる', want: 'END-PK1', from: 'APK0', picks: { APK0: 'go:PK-1', APK1: 'opt:0' }, seen: ['END-G'] },
  { name: '視点の編 きき、1人で2階へ(もしも)', want: 'END-PK2', from: 'APK1', picks: { APK0: 'go:PK-1', APK1: 'go:PK-Y' }, seen: ['END-G'], short: true },
  { name: '視点の編 みゅあ、毛糸を隠す', want: 'END-PM1', from: 'APM0', picks: { APM0: 'go:PM-1', APM1: 'opt:0' }, seen: ['END-G'] },
  { name: '視点の編 みゅあ、ドラに見せる(もしも)', want: 'END-PM2', from: 'APM1', picks: { APM0: 'go:PM-1', APM1: 'go:PM-Y' }, seen: ['END-G'], short: true },
  { name: '真グッドの前は A2 にドラの編は出ない', want: 'END-X1', from: 'A2', picks: { A2: 'danger' }, noOpt: { A2: 'PD-1' }, short: true },
  { name: 'しおりが無いと A1b に③は出ない', want: 'END-X6', from: 'A1b', picks: { A1b: 'danger' }, seen: ['END-G'], noOpt: { A1b: 'RW-1' }, short: true },
  // r1126-115 視点の編 ももすけの編(真グッドのあと、第3章 C3-1 の最後に新しい選択 APO0)
  { name: '視点の編 ももすけ、窓の影をしまっておく', want: 'END-PO1', from: 'APO0', picks: { APO0: 'go:PO-1', APO1: 'opt:0' }, seen: ['END-G'] },
  { name: '視点の編 ももすけ、ドラにだけ話す', want: 'END-PO2', from: 'APO1', picks: { APO0: 'go:PO-1', APO1: 'go:PO-6' }, seen: ['END-G'], short: true },
  { name: '真グッドの前は C3-1 に APO0 は出ない', want: 'END-X8', from: 'A3', picks: { A3: 'danger' }, noQ: 'APO0', short: true },
  // r1126-115 視点の編 きゅうこの編(真グッド+5つの視点の編を全部見たあと、終章 A9 に④)
  { name: '視点の編 きゅうこ、かんぬきを下ろす', want: 'END-PQ1', from: 'A9', picks: { A9: 'go:PQ-1', APQ1: 'opt:0' }, seen: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'] },
  { name: '視点の編 きゅうこ、かんぬきを下ろせない(もしも)', want: 'END-PQ2', from: 'APQ1', picks: { A9: 'go:PQ-1', APQ1: 'go:PQ-Y' }, seen: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1', 'END-PO1'], short: true },
  { name: '視点の編が1つ欠けると A9 に④は出ない', want: 'END-G', from: 'A9', picks: { A9: 'opt:0' }, seen: ['END-G', 'END-PD1', 'END-PM1', 'END-PK1', 'END-PE1'], noOpt: { A9: 'PQ-1' }, short: true },
  // r1126-115 追記32 N12 別の犯人の道「十三人目の黒いサンタ」: 真グッドときゅうこの編(END-PQ1)のあと、第1章の幕間 C1-M の最後に AJ0
  { name: 'もしも 十三人目の黒いサンタ、イチーカを当てる', want: 'END-J1', from: 'AJ0', picks: { AJ0: 'go:JS-1', AJ3: 'opt:0', AJ1: 'go:JS-6a', AJ2: 'opt:0' }, seen: ['END-G', 'END-PQ1'] },
  { name: 'もしも 十三人目の黒いサンタ、当てられない(惨殺編)', want: 'END-J2', from: 'AJ1', picks: { AJ0: 'go:JS-1', AJ3: 'opt:0', AJ1: 'opt:0' }, seen: ['END-G', 'END-PQ1'], short: true },
  { name: 'もしも 十三人目の黒いサンタ、イチーカの目で読む(犯人編)', want: 'END-J3', from: 'AJ2', picks: { AJ0: 'go:JS-1', AJ3: 'opt:0', AJ1: 'go:JS-6a', AJ2: 'go:JS-P1' }, seen: ['END-G', 'END-PQ1'], short: true },
  { name: 'もしも 十三人目の黒いサンタ、1人で開かずの部屋へ', want: 'END-J4', from: 'AJ3', picks: { AJ0: 'go:JS-1', AJ3: 'danger' }, seen: ['END-G', 'END-PQ1'] },
  { name: 'きゅうこの編を見ていないと C1-M に選択は出ない', want: 'END-G', from: 'A1b', picks: { A1b: 'opt:0' }, seen: ['END-G'], noQ: 'AJ0', short: true },
  // r1126-115 もしもの話 ② 十三番目の客: 灰のしおり(真グッド+強制バッド X1〜X8 を全部)を持っている人だけ、A4 に③が出る
  { name: 'もしも 十三番目の客、朝まで数え続ける', want: 'END-H1', from: 'A4', picks: { A4: 'go:HJ-1', AH1: 'opt:0' }, seen: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'] },
  { name: 'もしも 十三番目の客、13行目を読む', want: 'END-H2', from: 'AH1', picks: { A4: 'go:HJ-1', AH1: 'opt:1' }, seen: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], short: true },
  { name: 'もしも 十三番目の客、宿帳を閉じる', want: 'END-H3', from: 'AH1', picks: { A4: 'go:HJ-1', AH1: 'opt:2' }, seen: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'], short: true },
  { name: '灰のしおりが無いと A4 に③は出ない', want: 'END-X7', from: 'A4', picks: { A4: 'danger' }, seen: ['END-G'], noOpt: { A4: 'HJ-1' }, short: true },
  // r1126-115 もしもの話 ③ 壁の中の宝の地図: 緑のしおり(おまけのエンドを全部)を持っている人だけ、第6章 A6y に③が出る
  { name: 'もしも 宝の地図、オルゴールを最後まで聞く', want: 'END-T1', from: 'A6y', picks: { A6y: 'go:TK-1', AT1: 'opt:0', AT2: 'opt:0' }, seen: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'] },
  { name: 'もしも 宝の地図、くすぐってから台所へ', want: 'END-T2', from: 'AT1', picks: { A6y: 'go:TK-1', AT1: 'opt:1', AT2: 'opt:1' }, seen: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'], short: true },
  { name: '緑のしおりが無いと A6y に③は出ない', want: 'END-G', from: 'A6y', picks: { A6y: 'opt:0', Q7a: 'kyuko' }, seen: ['END-G'], noOpt: { A6y: 'TK-1' }, short: true },
  // r1126-115 外側の短い話 ⑤ 次の頁(白紙のしおり=4枚そろう)
  { name: '外側 次の頁、4本のリボンで本を閉じる', want: 'END-W1', from: 'A1', picks: { A1: 'go:WP-1' }, seen: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8', 'END-O', 'END-O2', 'END-O3', 'END-O4', 'END-G2', 'END-L1', 'END-L2'] },
  { name: '白紙のしおりが無いと A1 に⑤は出ない', want: 'END-O4', from: 'A1', picks: { A1: 'go:C1-O4' }, seen: ['END-G', 'END-G2', 'END-L1', 'END-L2'], noOpt: { A1: 'WP-1' }, short: true },
  // r1126-115 もしもの話 ④ 鳴りやまない鐘(銀のしおり)
  { name: 'もしも 鳴りやまない鐘、振り子を止める', want: 'END-Y1', from: 'A2b', picks: { A2b: 'go:YL-1', AY1: 'opt:0' }, seen: ['END-G', 'END-G2', 'END-L1', 'END-L2'] },
  { name: 'もしも 鳴りやまない鐘、もう一度やり直す', want: 'END-Y2', from: 'AY1', picks: { A2b: 'go:YL-1', AY1: 'opt:1' }, seen: ['END-G', 'END-G2', 'END-L1', 'END-L2'], short: true },
  { name: 'もしも 鳴りやまない鐘、鐘の槌をつかむ', want: 'END-Y3', from: 'AY1', picks: { A2b: 'go:YL-1', AY1: 'opt:2' }, seen: ['END-G', 'END-G2', 'END-L1', 'END-L2'], short: true },
  { name: '銀のしおりが無いと A2b に④は出ない', want: 'END-X4', from: 'A2b', picks: { A2b: 'danger' }, seen: ['END-G'], noOpt: { A2b: 'YL-1' }, short: true },
  // r1126-115 追記33 ワトソンくんの道「十二の灯り」(真グッドのあと・第2章 A2 に⑤。読み物・どちらも全滅)
  { name: 'もしも 十二の灯り(ワトソンくん)、ソラシドが画面の前に座る', want: 'END-Z1', from: 'A2', picks: { A2: 'go:WZ-1', AWZ1: 'opt:0' }, seen: ['END-G'] },
  { name: 'もしも 十二の灯り(ワトソンくん)、きゅうこが吹雪へ走る', want: 'END-Z2', from: 'AWZ1', picks: { A2: 'go:WZ-1', AWZ1: 'opt:1' }, seen: ['END-G'], short: true },
  { name: '真グッドの前は A2 に⑤は出ない', want: 'END-X1', from: 'A2', picks: { A2: 'danger' }, noOpt: { A2: 'WZ-1' }, short: true },
  // r1126-108 第4弾 もしもの道(真グッドのあとだけ・金の選択肢)。I3 は I1・I2 を両方見たあとだけ A2b に出る。I2 は過去編(C12-1)から読む
  { name: 'もしも 白瀬のそばを離れない', want: 'END-I1', from: 'A5i', picks: { A5i: 'go:IF1-1' }, seen: ['END-G'] },
  { name: 'もしも 過去編、主人がもう一度裏口を開けに行く', want: 'END-I2', from: 'A12i', start: 'C12-1', picks: { A12i: 'go:IF2-1' }, seen: ['END-G'] },
  { name: 'もしも 柱時計の針を13分戻す', want: 'END-I3', from: 'A2b', picks: { A2b: 'go:IF3-1' }, seen: ['END-G', 'END-I1', 'END-I2'] },
  { name: 'I2 を見ていないと A2b に③は出ない', want: 'END-X4', from: 'A2b', picks: { A2b: 'danger' }, seen: ['END-G', 'END-I1'], noOpt: { A2b: 'IF3-1' }, short: true },
  // r1126-115 追記32 案 N13 上書きの聖夜(過去編 C12-7 のあと・白紙のしおりと I2 を見た人だけ)。上書きできるのは1か所だけ
  { name: 'もしも 上書きの聖夜、柱時計を見張る', want: 'END-U1', from: 'AU0', start: 'C12-1', picks: { A12i: 'opt:0', AU0: 'go:UW-1', AU1: 'go:UW-4' }, seen: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8', 'END-O', 'END-O2', 'END-O3', 'END-O4', 'END-G2', 'END-L1', 'END-L2', 'END-I2'] },
  { name: 'もしも 上書きの聖夜、ふもとの薬屋へ行く', want: 'END-U2', from: 'AU1', start: 'C12-1', picks: { A12i: 'opt:0', AU0: 'go:UW-1', AU1: 'go:UW-6' }, seen: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8', 'END-O', 'END-O2', 'END-O3', 'END-O4', 'END-G2', 'END-L1', 'END-L2', 'END-I2'], short: true },
  { name: 'もしも 上書きの聖夜、小さなももすけのそばにいる', want: 'END-U3', from: 'AU1', start: 'C12-1', picks: { A12i: 'opt:0', AU0: 'go:UW-1', AU1: 'go:UW-8' }, seen: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8', 'END-O', 'END-O2', 'END-O3', 'END-O4', 'END-G2', 'END-L1', 'END-L2', 'END-I2'], short: true },
  { name: 'I2 を見ていないと C12-7 に上書きは出ない', want: null, from: 'AU0', start: 'C12-1', picks: { A12i: 'opt:0' }, seen: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8', 'END-O', 'END-O2', 'END-O3', 'END-O4', 'END-G2', 'END-L1', 'END-L2'], noOpt: { AU0: 'UW-1' }, short: true },
  { name: '真グッドの前は C5-2 の最後に選択が出ない', want: 'END-G', from: 'Q7a', picks: { Q7a: 'kyuko' }, short: true, noQ: 'A5i' },
  { name: '寄り道の2つめ(イチーカ・こっそり・ドラの声)を通って真グッドへ', want: 'END-G', from: 'A4y', picks: { A4y: 'opt:1', A6y: 'opt:1', A8y: 'go:C8-Z', Q7a: 'kyuko' }, short: true },
  // r1126-115 追記16 第1章 A1 で、ほかの助手の推理を手伝う道(みゅあ → あつ派・きき → ソラシド派・えるびん → 話す相手で決まる)。C1-6 へ戻って真グッドまで通る
  { name: 'A1 でみゅあを手伝い、主役の探偵 みゅあで真相へ', want: 'END-DM1', from: 'A1', picks: { A1: 'go:C1-JM1', Q7a: 'kyuko' }, only: 'atsu', side1: 1 },
  // r1126-115 追記19・20 みゅあが解く道の失敗と、途中でみゅあが引き継ぐ道(M2 見回り・M3 託す夜・M5 手が挙がる)
  { name: 'みゅあが解く道、第7章でドラのないしょをほどく', want: 'END-DM2', from: 'ADM1', picks: { A1: 'go:C1-JM1', ADM1: 'go:DM-7-X' }, only: 'atsu', short: true, side1: 1 },
  { name: 'みゅあが解く道、終章できゅうこへ駆けよる', want: 'END-DM3', from: 'ADM2', picks: { A1: 'go:C1-JM1', Q7a: 'kyuko', ADM2: 'go:DM-9-X' }, only: 'atsu', short: true, side1: 1 },
  { name: 'M2 見回りでみゅあと組み、みゅあの解決へ', want: 'END-DM1', from: 'ADX20', picks: { ADX20: 'go:DM-3-1', Q7a: 'kyuko' } },
  { name: 'M2 見回りでみゅあと二手に分かれる', want: 'END-X16', from: 'ADX22', picks: { ADX20: 'go:DM-3-1', ADX22: 'go:DM-3-X' }, short: true },
  { name: 'M3 第4章でみゅあに託し、みゅあの解決へ', want: 'END-DM1', from: 'ADX30', picks: { ADX30: 'go:DM-4-1', Q7a: 'kyuko' }, seen: ['END-G'] },
  { name: 'M3 柱時計の前で見張る', want: 'END-X17', from: 'ADX31', picks: { ADX30: 'go:DM-4-1', ADX31: 'go:DM-4-X' }, seen: ['END-G'], short: true },
  { name: 'M5 第7章でみゅあが手を挙げ、みゅあの解決へ', want: 'END-DM1', from: 'A7', picks: { A7: 'go:DM-7-5', A7b: 'go:DM-7-5', Q7a: 'kyuko' }, seen: ['END-G'] },
  { name: 'M5 手を挙げたみゅあが、ドラのないしょをほどく', want: 'END-DM2', from: 'ADX51', picks: { A7: 'go:DM-7-5', A7b: 'go:DM-7-5', ADX51: 'go:DM-7-X' }, seen: ['END-G'], short: true },
  { name: 'M7 後半でみゅあが灯りを集め、みゅあのノーマルグッドへ', want: 'END-DMN1', from: 'A11', picks: { Q7a: 'ichika', A11: 'go:DM-10-7', Q11a: 'kyuko' } },
  { name: 'A1 でみゅあを手伝い、後半でみゅあが2回目の推理を当てる', want: 'END-DMN1', from: 'Q11a', picks: { A1: 'go:C1-JM1', Q7a: 'ichika', Q11a: 'kyuko' }, only: 'atsu', short: true, side1: 1 },
  { name: 'M7 みゅあが灯りを集め、2回目の推理でドラを選ぶ', want: 'END-A', from: 'Q11a', picks: { Q7a: 'ichika', A11: 'go:DM-10-7', Q11a: 'dra' }, short: true },
  { name: '真グッドの前は C4-4 に ADX30 は出ない', want: 'END-X7', from: 'A4', picks: { A4: 'danger' }, noQ: 'ADX30', short: true },
  { name: 'A1 でききを手伝い、ソラシドのチームで主役の探偵きき、真相へ', want: 'END-DK1', from: 'A1', picks: { A1: 'go:C1-JK1', Q7a: 'kyuko' }, only: 'sorashido', short: true, side1: 2 },
  // r1126-115 追記19・20 助手が謎を解く道 ききの道(f_DET=2)。失敗のエンド・途中で主役が変わる分かれ道(M1・M2・M5・M6)
  { name: 'おまけ ききが4つめの扉を開ける(イッサ博士の影)', want: 'END-O5', from: 'ADK0', picks: { A1: 'go:C1-JK1', ADK0: 'go:DK-1-Y' }, only: 'sorashido', short: true },
  { name: 'おまけ 4つめの扉の下で、博士が倒れている(END-O5 のあと)', want: 'END-O6', from: 'ADK0', picks: { A1: 'go:C1-JK1', ADK0: 'go:DK-1-Z' }, only: 'sorashido', seen: ['END-O5'], short: true },
  // r1126-115 追記32: 次の案から足した小さな結末3つ(arcs/N-small-r1126-115-32.md)
  { name: 'おまけ 第4章、救助隊の博士(END-O6 のあと)', want: 'END-O7', from: 'A4y', picks: { A4y: 'go:IH-3-1' }, seen: ['END-G', 'END-O5', 'END-O6'] },
  { name: '真相のその先 序章、出発を見送る(真エンドのあと)', want: 'END-G3', from: 'AN20', picks: { AN20: 'go:GH-0-1' }, seen: ['END-G'], short: true },
  { name: 'バッド 真ルート、本当のことを言わないと決める(真エンドのあと)', want: 'END-B2', from: 'AN110', picks: { Q7a: 'kyuko', AN110: 'go:KB-8-1' }, seen: ['END-G'] },
  { name: 'END-O5 を見る前は ADK0 に③が出ない', want: 'END-O5', from: 'ADK0', picks: { A1: 'go:C1-JK1', ADK0: 'go:DK-1-Y' }, only: 'sorashido', noOpt: { ADK0: 'DK-1-Z' }, short: true },
  { name: 'ききの道 合わない数を書きまちがいにする(名指し)', want: 'END-DK2', from: 'ADK1', picks: { A1: 'go:C1-JK1', ADK1: 'go:DK-7-X' }, only: 'sorashido', short: true },
  { name: 'ききの道 1人で柱時計を数え直す(強制バッド)', want: 'END-DK3', from: 'ADK2', picks: { A1: 'go:C1-JK1', Q7a: 'kyuko', ADK2: 'go:DK-8-X' }, only: 'sorashido', short: true },
  { name: 'M1 停電の暗闇で、ききの声のほうへ', want: 'END-DK1', from: 'A2', picks: { A2: 'go:DK-2-1', ADX10: 'opt:0', Q7a: 'kyuko' }, seen: ['END-G'] },
  { name: 'M1 扉の外の声をのぞく(強制バッド)', want: 'END-X15', from: 'ADX10', picks: { A2: 'go:DK-2-1', ADX10: 'go:DK-2-X' }, seen: ['END-G'], short: true },
  { name: 'M2 見回りをききと組む', want: 'END-DK1', from: 'ADX20', picks: { ADX20: 'go:DK-3-1', ADX21: 'opt:0', Q7a: 'kyuko' } },
  { name: 'M2 見回りを二手に分かれる(強制バッド)', want: 'END-X16', from: 'ADX21', picks: { ADX20: 'go:DK-3-1', ADX21: 'go:DK-3-X' }, short: true },
  { name: 'M5 名指しの前に、ききが手を挙げる(ソラシド派)', want: 'END-DK1', from: 'A7', picks: { A7: 'go:DK-7-M', ADX50: 'opt:0', Q7a: 'kyuko' }, only: 'sorashido', seen: ['END-G'] },
  { name: 'M5 名指しの前に、ききが手を挙げる(あつ派)', want: 'END-DK1', from: 'A7b', picks: { A7b: 'go:DK-7-M', ADX50: 'opt:0', Q7a: 'kyuko' }, only: 'atsu', seen: ['END-G'] },
  { name: 'M5 手を挙げたききが引っこめる(名指し)', want: 'END-DK2', from: 'ADX50', picks: { A7: 'go:DK-7-M', ADX50: 'go:DK-7-X' }, only: 'sorashido', seen: ['END-G'], short: true },
  { name: 'M6 ワトソンくんが休み、ききのノートで', want: 'END-DK1', from: 'ADX60', picks: { ADX60: 'go:DK-5-1', ADX61: 'opt:0', Q7a: 'kyuko' }, only: 'sorashido', seen: ['END-G'] },
  { name: 'M7 後半、ききがノートを開く', want: 'END-DKN1', from: 'A11', picks: { Q7a: 'undecided', A11: 'go:DK-11-1', Q11a: 'kyuko' } },
  { name: 'M7 後半、ききの周で2回目にドラ(偽り)', want: 'END-A', from: 'Q11a', picks: { Q7a: 'undecided', A11: 'go:DK-11-1', Q11a: 'dra' }, short: true },
  { name: 'M6 消えかけた画面で1人廊下へ(強制バッド)', want: 'END-X19', from: 'ADX61', picks: { ADX60: 'go:DK-5-1', ADX61: 'go:DK-5-X' }, only: 'sorashido', seen: ['END-G'], short: true },
  // r1126-115 追記19 主役の探偵 えるびん(f_DET=3): 話した方のチームのまま、第7章から版の場面でえるびんが推理を引っ張り、END-DE1 へ(DE-erubin.md)
  { name: '主役の探偵 えるびん、あつに話して真相へ', want: 'END-DE1', from: 'A1', picks: { A1: 'go:C1-JE1', A1j: 'opt:0', Q7a: 'kyuko' }, only: 'atsu', short: true, side1: 1 },
  { name: '主役の探偵 えるびん、ソラシドに話して真相へ', want: 'END-DE1', from: 'A1', picks: { A1: 'go:C1-JE1', A1j: 'opt:1', Q7a: 'kyuko' }, only: 'sorashido', short: true, side1: 2 },
  { name: '主役の探偵 えるびん、第7章でイチーカを指す', want: 'END-DE2', from: 'ADE1', picks: { A1: 'go:C1-JE1', A1j: 'opt:0', ADE1: 'go:DE-7-X' }, only: 'atsu', short: true },
  { name: '主役の探偵 えるびん、はしごを自分で上る', want: 'END-DE3', from: 'ADE2', picks: { A1: 'go:C1-JE1', A1j: 'opt:1', Q7a: 'kyuko', ADE2: 'go:DE-8-X' }, only: 'sorashido', short: true },
  // 途中で主役が変わる分かれ道 えるびんの分(M2 見回り・M4 ベッドの横・M5 手が挙がる)と、その失敗
  { name: 'M2 見回りでえるびんと組み、えるびんが真相へ', want: 'END-DE1', from: 'ADX20', picks: { ADX20: 'go:DE-3-M2', ADE6: 'opt:0', Q7a: 'kyuko' }, short: true },
  { name: 'M2 えるびんとドラが二手に分かれる', want: 'END-X16', from: 'ADE6', picks: { ADX20: 'go:DE-3-M2', ADE6: 'go:DE-3-X' }, short: true },
  { name: 'M4 えるびんの話を聞き、えるびんが真相へ', want: 'END-DE1', from: 'ADX40', picks: { ADX40: 'go:DE-6-M4', ADE4: 'opt:0', Q7a: 'kyuko' }, seen: ['END-G'], short: true },
  { name: 'M4 えるびんの代わりに一人で鏡の廊下へ', want: 'END-X18', from: 'ADE4', picks: { ADX40: 'go:DE-6-M4', ADE4: 'go:DE-6-X18' }, seen: ['END-G'], short: true },
  { name: 'M4 は真グッドの前は出ない', want: 'END-G', from: 'Q7a', picks: { Q7a: 'kyuko' }, short: true, noQ: 'ADX40' },
  { name: 'M5 えるびんが手を挙げて真相へ(ソラシド派)', want: 'END-DE1', from: 'A7', picks: { A7: 'go:DE-7-M5', Q7a: 'kyuko' }, seen: ['END-G'], only: 'sorashido', short: true },
  { name: 'M5 えるびんが手を挙げて真相へ(あつ派)', want: 'END-DE1', from: 'A7b', picks: { A7b: 'go:DE-7-M5', Q7a: 'kyuko' }, seen: ['END-G'], only: 'atsu', short: true },
  { name: 'M5 手を挙げたえるびんがイチーカを指す', want: 'END-DE2', from: 'ADE5', picks: { A7b: 'go:DE-7-M5', ADE5: 'go:DE-7-X' }, seen: ['END-G'], only: 'atsu', short: true },
];

const run = (side, route) => {
  const P1 = side === 'atsu' ? 'atsu' : 'sorashido';
  const Q1 = side === 'atsu' ? 'sorashido' : 'atsu';
  const who = (v) => (v === 'P' ? P1 : v === 'Q' ? Q1 : v);
  const seen = route.seen || [];
  const lines = [];
  const asked = [];
  const offered = {};
  let rec = false;
  const SEEN = { endings: seen, read: [] }; // 行・場面の条件(end_G など)にも、見たエンドを渡す(画面と同じ・r1126-115)
  // start … その場面から読み始める(過去編など、並びでは入らない章・r1126-108 第4弾)
  let st = route.start ? E.xmasNovelSettle(S, E.xmasNovelJump(S, E.xmasNovelFreshCur(S), route.start, SEEN), SEEN) : E.xmasNovelSettle(S, E.xmasNovelFreshCur(S), SEEN);
  const deaths = []; // 道の上で亡くなった人(〔遺体〕〔死〕の印・r1129 死の印の突き合わせ)
  const push = (r, scene) => { if (r.body || r.death) deaths.push({ w: r.body || r.death.w || r.death.n, body: !!r.body }); if (rec) lines.push({ id: r.id, scene, t: r.t, w: r.w || null, n: r.n || null, e: r.e || null, x: r.x || '' }); };
  const missed = new Set();
  for (let steps = 0; steps < 8000; steps += 1) {
    if (!st.row) {
      if (st.ending) lines.push({ t: 'ending', id: st.ending.id, x: st.ending.name || st.ending.id });
      return { deaths, lines, asked, offered, end: st.ending ? st.ending.id : null, panel: (st.cur && st.cur.panel) || {}, side1: st.cur && st.cur.flags ? st.cur.flags.f_A1 : undefined };
    }
    const row = st.row;
    if (row.t !== 'q') { push(row, st.cur.scene); st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, row), SEEN); continue; }
    asked.push(row.id);
    if (row.id === route.from) rec = true;
    const want = route.picks[row.id];
    let pick;
    let label = '';
    if (row.kind === 'action') {
      const opts = E.xmasNovelOptionsOf(row, E.xmasNovelCtx(S, st.cur, seen));
      offered[row.id] = opts.map((x) => x.to);
      let o;
      if (want && /^opt:\d+$/.test(want)) o = opts.find((x) => x.i === Number(want.slice(4)));
      else if (want && /^go:/.test(want)) o = opts.find((x) => x.to === want.slice(3)); // 行き先の場面で選ぶ(派ごとに番号の違う選択肢・r1126-108)
      else if (row.id === 'A1') o = opts[side === 'atsu' ? 0 : 1];
      else if (Array.isArray(row.answer) && row.answer.length) o = opts.find((x) => x.i === row.answer[0]);
      else if (want === 'danger') o = opts.find(isDanger);
      else o = opts.find((x) => !isDanger(x));
      if (!o) return { lines, end: null, err: `${row.id}: 選ぶ選択肢が無い` };
      pick = o.i; label = o.x;
    } else if (row.kind === 'person' && want) { pick = who(want); label = pick; }
    // 'miss' … 突きつけの問いを、1回だけわざとまちがえてから当てる(一発目で決まるフラグを0にする・r1202-013 亡霊ルートの死の数)
    else if (want === 'miss' && !missed.has(row.id)) { missed.add(row.id); pick = '(まちがい)'; label = pick; }
    else { pick = row.answer[0]; label = String(pick); }
    if (rec) lines.push({ t: 'choice', id: row.id, x: `${row.x} → 「${label}」` });
    const res = E.xmasNovelAnswer(S, st.cur, row, pick, seen);
    let c = res.cur; (res.replies || []).forEach((r) => { push(r, st.cur.scene); c = E.xmasNovelApplyRow(c, r); });
    if (res.then === 'retry') { st = E.xmasNovelSettle(S, c, SEEN); continue; }
    if (res.then && res.then.to) st = E.xmasNovelSettle(S, E.xmasNovelJump(S, c, res.then.to, SEEN), SEEN);
    else st = E.xmasNovelStep(S, { ...c }, SEEN);
  }
  return { lines, end: null, err: '長すぎて止めた' };
};

// 「選択を足す」(場面の最後に足した、行の条件つきの選択)が、真グッドのあとだけ出るか(r1126-115: 行の条件に見たエンドが渡っていなかった)
//   台本の写しの第1章 C1-1 の最後に [end_G=1] の選択を足して、見たエンドあり・なしで C1-1 の終わりから進める
const rowCondCheck = () => {
  const bad = [];
  const T = JSON.parse(JSON.stringify(S));
  const sc = T.scenes.find((x) => x.id === 'C1-1');
  if (!sc) return ['C1-1 が無い'];
  sc.rows.push({ t: 'q', id: 'AZZ0', kind: 'action', x: 'ためし', c: { any: [{ all: [{ k: 'end_G', op: '=', v: 1 }] }] }, options: [{ x: '今までどおり', to: sc.next }] });
  const at = { ...E.xmasNovelFreshCur(T), scene: 'C1-1', idx: sc.rows.length - 2 };
  const a = E.xmasNovelStep(T, at, { endings: ['END-G'], read: [] });
  const b = E.xmasNovelStep(T, at, { endings: [], read: [] });
  const c = E.xmasNovelStep(T, at);
  if (!a.row || a.row.id !== 'AZZ0') bad.push('真グッドのあとなのに、C1-1 の最後に足した選択が出ない');
  if (b.row && b.row.id === 'AZZ0') bad.push('真グッドの前なのに、C1-1 の最後に足した選択が出た');
  if (c.row && c.row.id === 'AZZ0') bad.push('見たエンドを渡さないのに、足した選択が出た(今までどおりの動きのはず)');
  // 選択肢の行き先(to)に、場面の条件つきの場面を置いたとき(xmasNovelJump)。条件を満たしていれば、その場面へ飛ぶ
  //   分かれた兄弟(C98-1a は真グッドのあと・C98-1b はそれ以外)へ飛ぶとき、条件を満たせば C98-1a、満たさなければ C98-1b
  T.scenes.push({ id: 'C98-1a', chapter: 'END', title: 'ためし', cond: { any: [{ all: [{ k: 'end_G', op: '=', v: 1 }] }] }, bg: null, next: null, rows: [{ id: 'C98-1a-1', t: 'band', x: 'ためし' }] });
  T.scenes.push({ id: 'C98-1b', chapter: 'END', title: 'ためし', cond: { any: [{ all: [{ k: 'end_G', op: '=', v: 0 }] }] }, bg: null, next: null, rows: [{ id: 'C98-1b-1', t: 'band', x: 'ためし' }] });
  const j1 = E.xmasNovelJump(T, at, 'C98-1a', { endings: ['END-G'], read: [] });
  const j2 = E.xmasNovelJump(T, at, 'C98-1a');
  if (j1.scene !== 'C98-1a') bad.push(`真グッドのあとなのに、条件つきの飛び先の場面 C98-1a へ飛ばない(${j1.scene})`);
  if (j2.scene !== 'C98-1b') bad.push(`見たエンドを渡さないときは、今までどおり C98-1b のはず(${j2.scene})`);
  return bad;
};
const NAME = { atsu: 'あつ派', sorashido: 'ソラシド派' };
const FACE = { normal: 'ふつう', happy: '笑顔', wink: 'ウインク', surprise: '驚き', troubled: '困り顔', angry: 'むくれ顔', crying: '泣き顔', excited: 'わくわく', sleep: '寝顔' };
const ng = [];
// 死の印の突き合わせ(r1129 社長「ワトソンルートで最後の登場人物全員がばつにならない」):
//   道の上で〔遺体:◯◯〕〔死:◯◯〕の印が付いた人(=文で亡くなる人)は、エンドのときの登場人物の窓(パネル)で「亡くなった」になっているはず。
//   パネルの12人だけを見る(ワトソンくん・博士・12年前の人などは窓にいない)。パネルだけ暗い人(きゅうこの見せかけ・本編の前の章で亡くなった人)は見ない。
//   ずれたら NG(並びの行に名前を書き忘れた等)。強制バッドなど結末の場面で亡くなる人は、締めの1行の直前に並びの行(番号 ◯-1-98、主役は -98a / -98s)を置く。
//   KNOWN は、どうしても直せない「エンド:人」を一時的に置く所(2026-11-29 に46件を直して空にした)。置いたら必ず窓口へ知らせる
const DEATH_PANEL_KNOWN = new Set([]);
const PANEL_CAST = /^(atsu|myua|kiki|momosuke|dra|kyuko|sorashido|erubin|ichika|mochimaru|kuroba|shirase)$/;
let deathKnownLeft = 0;
// 文の中で、亡くなった人が分かるか: 〔遺体〕〔死〕の行か、その場面の前後3行に、その人の名前(呼び名も)があるか。結末の場面の締めの1行(〔死〕だけ・遺体なし)は見ない
const DEATH_NAME = { atsu: ['あつ', 'あっくん'], sorashido: ['ソラシド', 'ばこ'], erubin: ['えるびん', 'るび', 'エル'], momosuke: ['ももすけ', 'もも'], kiki: ['きき', 'ひめ'], mochimaru: ['もちまる', 'もち', 'もっちゃん'], kuroba: ['黒羽'], shirase: ['白瀬'], kyuko: ['きゅうこ', 'きゅう'], dra: ['ドラ'], myua: ['みゅあ'], ichika: ['イチーカ'] };
S.scenes.forEach((sc) => sc.rows.forEach((r, i) => {
  if (!r.body && !r.death) return;
  if (!r.body && sc.ending) return;
  const w = r.body || r.death.w;
  if (r.body && r.death && r.death.w && r.body !== r.death.w && !/lead|partner/.test(`${r.body}${r.death.w}`)) ng.push(`${r.id}: 〔遺体:${r.body}〕と〔死:${r.death.w}〕の人が違う`);
  if (!DEATH_NAME[w]) return;
  const near = sc.rows.slice(Math.max(0, i - 3), i + 4).map((q) => q.x || '').join(' ');
  if (!DEATH_NAME[w].some((a) => near.includes(a))) ng.push(`${r.id}: 亡くなった人(${DEATH_NAME[w][0]})が、文の前後3行で分からない`);
}));
const summary = [];
// どのエンディングも、「次」は無いか・選択の行(やり直し)か・外側(OUT-*)の場面だけ(r1126-108)
rowCondCheck().forEach((m) => ng.push(`選択を足す(行の条件): ${m}`));
summary.push(`選択を足す(行の条件つき)が真グッドのあとだけ出る → ${rowCondCheck().length ? 'NG' : 'OK'}`);
S.scenes.filter((sc) => sc.ending).forEach((sc) => {
  const nx = sc.next;
  if (nx && !/^OUT-/.test(nx) && S.scenes.some((x) => x.id === nx)) ng.push(`${sc.ending.id}: エンディングのあとに場面 ${nx} が続く(外側の場面だけのはず)`);
});
['atsu', 'sorashido'].forEach((side) => {
  const md = [`# 事件簿 足したエンドの通し読み(${NAME[side]}・r1126-062)`, '',
    '`node tools/novel/xmas-novel-ends-trace.js --out docs/progress/event-xmas-2026` で作った一覧(手で直さない)。画面と同じ手順で、生成物の台本をたどった順。分かれ目の選択からエンドまで。', ''];
  ROUTES.forEach((r) => {
    if (r.only && r.only !== side) return;
    const res = run(side, r);
    const pq = { P: side === 'atsu' ? 'atsu' : 'sorashido', Q: side === 'atsu' ? 'sorashido' : 'atsu' };
    const bad = [];
    if (res.err) bad.push(res.err);
    if (r.noQ && (res.asked || []).includes(r.noQ)) bad.push(`${r.noQ} が出た(出ないはず)`);
    Object.entries(r.noOpt || {}).forEach(([q, to]) => { if ((res.offered || {})[q] && res.offered[q].includes(to)) bad.push(`${q} に ${to} への選択肢が出た(出ないはず)`); });
    if (res.end !== r.want) bad.push(`着いたのは ${res.end || '(なし)'}(${r.want} のはず)`);
    // エンディングの場面に入ったあとに出てよいのは、そのエンディングと外側(OUT-*)の場面の行だけ(r1126-108: END-K1 のあとに C10-L が流れていた)
    const endAt = res.lines.findIndex((l) => l.scene && /^END-/.test(l.scene));
    if (endAt >= 0) res.lines.slice(endAt).filter((l) => l.scene && !/^END-/.test(l.scene) && !/^OUT-/.test(l.scene)).slice(0, 1).forEach((l) => bad.push(`エンディングのあとに ${l.scene} の行 ${l.id} が出た(外側の場面だけのはず)`));
    // side1 … ほかの助手の道から合流したあとの派(f_A1)。合流の印が効いているか(r1126-115 追記16)
    // 〔遺体〕の人は「亡くなった」、〔死〕だけの人(姿を消す)は「亡くなった」か「行方不明」(文で遺体が見つからない道)
    const bodySeen = new Set((res.deaths || []).filter((d) => d.body).map((d) => (d.w === 'lead' ? pq.P : d.w === 'partner' ? pq.Q : d.w)));
    (res.deaths || []).map((d) => (d.w === 'lead' ? pq.P : d.w === 'partner' ? pq.Q : d.w)).filter((d, j, a) => PANEL_CAST.test(d) && a.indexOf(d) === j).forEach((d) => {
      const st = (res.panel || {})[d];
      if (st === 'dead' || (st === 'missing' && !bodySeen.has(d))) return;
      if (DEATH_PANEL_KNOWN.has(`${res.end}:${d}`)) { deathKnownLeft += 1; return; }
      bad.push(`${d} は文と死の印で亡くなる(消える)のに、エンドの登場人物の窓で「${bodySeen.has(d) ? '亡くなった' : '亡くなった・行方不明'}」になっていない(並びの行に名前を)`);
    });
    if (r.side1 && res.side1 !== r.side1) bad.push(`合流のあとの f_A1 が ${res.side1}(${r.side1} のはず)`);
    Object.entries(r.panel || {}).forEach(([k, v]) => { const id = pq[k] || k; if ((res.panel || {})[id] !== v) bad.push(`パネル ${id} が ${(res.panel || {})[id] || 'ふつう'}(${v} のはず)`); });
    // 派の行: 相手の派の行(末尾 a / s)が混ざっていないか
    const other = side === 'atsu' ? /\d s$/ : /\d a$/;
    res.lines.filter((l) => l.id && l.t !== 'choice' && l.t !== 'ending' && other.test(l.id.replace(/(\d)([as])$/, '$1 $2'))).forEach((l) => bad.push(`ほかの派の行 ${l.id} が出た`));
    bad.forEach((b) => ng.push(`${NAME[side]} ${r.name}: ${b}`));
    summary.push(`${NAME[side]} ${r.name} → ${res.end || '-'} ${bad.length ? 'NG' : 'OK'}`);
    if (r.short) return;
    md.push(`## ${r.name} → ${r.want}`, '', '| 番号 | 話し手 | 台詞・帯 |', '| --- | --- | --- |');
    res.lines.forEach((l) => {
      const w = l.t === 'band' ? '帯' : l.t === 'clue' ? '手がかり' : l.t === 'panel' ? '並び' : l.t === 'choice' ? '**選択**' : l.t === 'ending' ? '**エンド**' : `${l.n || ((E.xmasNovelCastOf(l.w) || {}).name) || l.w || ''}${l.e ? `(${FACE[l.e] || l.e})` : ''}`;
      const text = String(l.x || '').replace(/\|/g, '／').replace(/\{name\}/g, '(プレイヤー)');
      md.push(`| ${l.id || ''} | ${w} | ${l.t === 'ending' ? `**${text}**` : text} |`);
    });
    md.push('');
  });
  if (OUT) fs.writeFileSync(path.join(OUT, `route-ends-${side}.md`), `${md.join('\n')}\n`);
});
summary.forEach((s) => console.log(s));
if (ng.length) { console.log(`NG ${ng.length} 件`); ng.slice(0, 20).forEach((s) => console.log(`  - ${s}`)); process.exit(1); }
console.log(`OK: 死の印と登場人物の窓が合っている(既知のずれ ${DEATH_PANEL_KNOWN.size} 件)`);
console.log('OK: 足したエンドは両方の派で全部通しで読める');
