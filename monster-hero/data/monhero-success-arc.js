// モンヒロサクセスの「助手1人分のストーリー」の表(2026-11-13 開発部・設計 docs/progress/player-raise/STORY-ARC.md)
// 社長「モンサクをβ版で公開したいから助手1つ分のストーリーは1連で完成させて」。第1弾は みゅあ。
//
// ★次の助手を足すときは、この表に1つ足し、台本(docs/progress/player-raise/script/arc-<助手>.js)に文を足すだけ。
//   計算は芯(monhero-success.js)とランダムイベントの部品(monhero-success-events.js)がこの表を読んで動く。
// ★React・window・localStorage・Date・Math.random を使わない(芯と同じ)。数は EVENTS §3 の物差し(能力は「トレーニング1回ぶん」の倍数)。
//
// uniq   … 固有イベント(その助手だけの出来事・title は画面の見出し)。from〜to のターンのどこかで1回(毎ターン rate の率・to のターンで必ず)。
//          id が台本の場面 id(scn.<助手>.uq.<名前>)。ch の書き方はランダムイベント(monhero-success-events.js の頭)と同じ
// summit … ヒーローズファイナルの3戦で、助手が選ぶ相手。pop = 人気のいちばん高い常連 / rival = この育成で出会ったライバル(いなければ強い常連)/
//          champ = 王者 / reg = 常連(ふつう)。台本は scn.<助手>.summit.r<1〜3>.(pick|win|lose)
// title  … 超グッドエンディング(特別演出つき)の称号
(function (root) {
  'use strict';

  const M = 1;
  const ARC = Object.freeze({
    mua: Object.freeze({
      uniq: Object.freeze([
        // ジュニア期(6〜17ターン): 写真とろ！
        { id: 'scn.mua.uq.photo', title: '写真とろ！', from: 7, to: 12, rate: 0.35, ch: { a: { fx: [['pop', 3], ['bond', 'aid', 5]] }, b: { fx: [['st', 'eva', M]] } } },
        // ジュニア期の後半〜ミドル期の前半: おやつ作戦会議
        { id: 'scn.mua.uq.snack', title: 'おやつ作戦会議', from: 14, to: 21, rate: 0.35, ch: { a: { fx: [['hp', 10], ['str', -20]] }, b: { fx: [['buff', 'yaruki']] } } },
        // ミドル期(18〜29ターン): 夜の電話
        { id: 'scn.mua.uq.call', title: '夜の電話', from: 22, to: 28, rate: 0.35, ch: { a: { fx: [['bond', 'aid', 10], ['str', -10]] }, b: { fx: [['hp', 10], ['loy', 3]] } } },
        // プロ期(30〜41ターン): 応援うちわ作り
        { id: 'scn.mua.uq.uchiwa', title: '応援うちわ作り', from: 32, to: 40, rate: 0.35, ch: { a: { fx: [['pop', 6], ['bond', 'aid', 5]] }, b: { fx: [['st', 'main', M]] } } },
      ]),
      summit: Object.freeze(['pop', 'rival', 'champ']),
      title: 'みゅあの最高のチーム',
    }),
    // あつ・きき(台本は 2026-12-04 の arc-atsu.js・arc-kiki.js。表に入っていなかったのを 2026-12-22 につなぐ・社長「大型アプデで一緒に」)
    //   since: 4 … β4 で始めた育成だけ(強さが少し変わるので、前の版の途中の育成には出さない)
    atsu: Object.freeze({
      since: 4,
      uniq: Object.freeze([
        { id: 'scn.atsu.uq.morning', title: '朝練の約束', from: 7, to: 12, rate: 0.35, ch: { a: { fx: [['bond', 'aid', 10], ['str', -10]] }, b: { fx: [['hp', 10], ['loy', 3]] } } },
        { id: 'scn.atsu.uq.kohai', title: '後輩たちの先生', from: 14, to: 21, rate: 0.35, ch: { a: { fx: [['pop', 6], ['bond', 'aid', 5]] }, b: { fx: [['st', 'main', M]] } } },
        { id: 'scn.atsu.uq.notes', title: '夜の研究ノート', from: 22, to: 28, rate: 0.35, ch: { a: { fx: [['st', 'wise', M]] }, b: { fx: [['hp', 10], ['str', -20]] } } },
        { id: 'scn.atsu.uq.towel', title: '古いタオル', from: 32, to: 40, rate: 0.35, ch: { a: { fx: [['bond', 'aid', 10], ['str', -10]] }, b: { fx: [['st', 'main', M]] } } },
      ]),
      summit: Object.freeze(['pop', 'rival', 'champ']),
      title: 'あつの自慢のチーム',
    }),
    kiki: Object.freeze({
      since: 4,
      uniq: Object.freeze([
        { id: 'scn.kiki.uq.firewood', title: '薪割りのお手伝い', from: 7, to: 12, rate: 0.35, ch: { a: { fx: [['st', 'pow', M]] }, b: { fx: [['st', 'tough', M]] } } },
        { id: 'scn.kiki.uq.armwrestle', title: '腕相撲大会', from: 14, to: 21, rate: 0.35, ch: { a: { fx: [['pop', 6], ['bond', 'aid', 5]] }, b: { fx: [['st', 'pow', M]] } } },
        { id: 'scn.kiki.uq.library', title: '静かな図書館', from: 22, to: 28, rate: 0.35, ch: { a: { fx: [['st', 'wise', M]] }, b: { fx: [['hp', 10], ['str', -20]] } } },
        { id: 'scn.kiki.uq.rock', title: '岩場ふたたび', from: 32, to: 40, rate: 0.35, ch: { a: { fx: [['st', 'main', M]] }, b: { fx: [['bond', 'aid', 10], ['str', -10]] } } },
      ]),
      summit: Object.freeze(['pop', 'rival', 'champ']),
      title: 'ききの迷わない一撃',
    }),
    // 2026-12-22 サクセス部(台本 arc-sorashido.js・arc-kyuko.js・arc-erubin.js・社長が全文を決めた)。まだ選べない助手(公開の印は切)
    //   ep … その話を見たあとにだけ出る(前の話を前提にした出来事)。見ないまま終われば出ない
    sorashido: Object.freeze({
      uniq: Object.freeze([
        { id: 'scn.sorashido.uq.hanko', title: '足あとのはんこ', from: 7, to: 12, rate: 0.35, ch: { a: { fx: [['st', 'wise', M]] }, b: { fx: [['bond', 'aid', 10], ['str', -10]] } } },
        { id: 'scn.sorashido.uq.sanshin', title: '三線のお知らせ', from: 14, to: 21, rate: 0.35, ch: { a: { fx: [['hp', 10], ['str', -20]] }, b: { fx: [['st', 'eva', M]] } } },
        { id: 'scn.sorashido.uq.keisan', title: '合わない計算', from: 22, to: 28, rate: 0.35, ch: { a: { fx: [['st', 'wise', M]] }, b: { fx: [['bond', 'aid', 10], ['str', -10]] } } },
        { id: 'scn.sorashido.uq.arashi', title: '呼んでいない日', from: 32, to: 40, rate: 0.35, ch: { a: { fx: [['pop', 6], ['bond', 'aid', 5]] }, b: { fx: [['st', 'main', M]] } } },
      ]),
      summit: Object.freeze(['pop', 'rival', 'champ']),
      title: 'ソラシドの集まる予定表',
    }),
    kyuko: Object.freeze({
      uniq: Object.freeze([
        { id: 'scn.kyuko.uq.sante', title: '三手で終わる', from: 7, to: 12, rate: 0.35, ch: { a: { fx: [['st', 'wise', M]] }, b: { fx: [['bond', 'aid', 10], ['str', -10]] } } },
        { id: 'scn.kyuko.uq.janken', title: 'じゃんけん百番', from: 14, to: 21, rate: 0.35, ch: { a: { fx: [['hp', 10], ['str', -20]] }, b: { fx: [['st', 'eva', M]] } } },
        { id: 'scn.kyuko.uq.hazushita', title: '外した子', from: 25, to: 28, rate: 0.35, ep: 3, ch: { a: { fx: [['bond', 'aid', 10], ['str', -10]] }, b: { fx: [['hp', 10], ['loy', 3]] } } },
        { id: 'scn.kyuko.uq.hana', title: '読めなかった', from: 32, to: 40, rate: 0.35, ch: { a: { fx: [['pop', 6], ['bond', 'aid', 5]] }, b: { fx: [['st', 'main', M]] } } },
      ]),
      summit: Object.freeze(['pop', 'rival', 'champ']),
      title: 'きゅうこの四手目',
    }),
    erubin: Object.freeze({
      uniq: Object.freeze([
        { id: 'scn.erubin.uq.kasa', title: '1本の傘', from: 7, to: 12, rate: 0.35, ch: { a: { fx: [['bond', 'aid', 10], ['str', -10]] }, b: { fx: [['hp', 10], ['loy', 3]] } } },
        { id: 'scn.erubin.uq.kenka', title: 'けんかのあと', from: 14, to: 21, rate: 0.35, ch: { a: { fx: [['hp', 10], ['str', -20]] }, b: { fx: [['st', 'tough', M]] } } },
        { id: 'scn.erubin.uq.netsu', title: '休めない人', from: 22, to: 28, rate: 0.35, ch: { a: { fx: [['bond', 'aid', 10], ['str', -10]] }, b: { fx: [['st', 'life', M]] } } },
        { id: 'scn.erubin.uq.akari', title: '帰り道の灯り', from: 32, to: 40, rate: 0.35, ep: 3, ch: { a: { fx: [['pop', 6], ['bond', 'aid', 5]] }, b: { fx: [['st', 'main', M]] } } },
      ]),
      summit: Object.freeze(['pop', 'rival', 'champ']),
      title: 'えるびんの帰る場所',
    }),
  });

  // エンディングのお祝い(全助手共通・社長の目安 2026-11-13)。1回ごとに全能力 +n
  const PARTY = Object.freeze({ bad: Object.freeze([5]), good: Object.freeze([10, 10, 10]), super: Object.freeze([15, 17, 20]) });

  const api = Object.freeze({ ARC, PARTY, VERSION: 1 });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MONHERO_SUCCESS_ARC = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
