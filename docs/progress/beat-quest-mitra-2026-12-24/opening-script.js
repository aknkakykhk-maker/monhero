#!/usr/bin/env node
// 最初のお話の書き直し(全文)を作る。元の行は data/assistants.js から番号で引く(写し間違いをしないため)。node opening-script.js > OPENING-SCRIPT.md
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const s = fs.readFileSync(path.join(__dirname, '../../../monster-hero/data/assistants.js'), 'utf8');
const lit = (name) => { const i = s.indexOf(`const ${name} =`), e = s.indexOf('\n]);', i), f = s.indexOf('\n});', i); const end = name.endsWith('CH1') ? f : e;
  return vm.runInNewContext(`(${s.slice(s.indexOf('Object.freeze(', i) + 14, end + 2)})`, { BEAT_QUEST_LOGO_ART: 'LOGO' }); };
const P = lit('BEAT_QUEST_STORY_PROLOGUE'), C = lit('BEAT_QUEST_STORY_CH1'), E1 = C.episodes[0];
const SRC = { P, O: C.out0, S: E1.start, D: E1.side, B: E1.boss, E: E1.end };
const WHO = { mua: 'みゅあ', npc_king: '王様', takt: 'タクト', dra: 'ドラ', kiki: 'きき', atsu: 'あつ', sorashido: 'そらしど', momosuke: 'ももすけ', mochimaru: 'もちまる' };
const used = new Set();
const old = (id, set = {}) => { const [, k, n] = /^([A-Z])(\d+)$/.exec(id), l = SRC[k][+n]; if (!l) throw new Error(id); used.add(id); return { id, who: l.who, t: l.t, fx: l.fxText, ...set, was: Object.keys(set).some((x) => x !== 'who') ? [l.fxText, l.t].filter(Boolean).join(' / ') : '' }; };
const nu = (who, t, fx) => ({ who, t, fx, isNew: true });
const R = [
  ['A. 届いたソフト', '広場の昼。小包のふたが開くと夕方の光に変わり、画面の中へ吸いこまれて題字', [
    old('O0', { fx: '12月のある日。モンヒロの広場。ベンチの上に、差出人の書いていない小包' }), old('O3'), old('O5'), old('O8', { fx: '起動すると、画面に「勇者の名前を入れてください」' }), old('O13'), old('O14')]],
  ['B. 王様の長い話', '戸をたたく音で朝へ。城へは、走る足音だけで場面を切りかえる。王様の話が始まると、曲はのんびりした物へ', [
    old('S0'), old('S1'), old('S4'), old('S5'), old('S7')]],
  ['C. 話の途中で事件', '曲がぷつりと止まる。画面が細かく揺れ、シャンデリアだけが大きく振れる。ここから急ぐ曲', [
    nu('', '', '王様の話の途中。足もとが、ぐらりと揺れた。シャンデリアが大きく振れたのに、音はひとつもしない'),
    nu('takt', 'お話の途中に失礼します！ 地下で、歌の残りが食べられています！', '王様の手もとで、木のタクトがぴかぴか光った'),
    nu('mua', 'え、いま棒がしゃべった！？ まぢ！？'),
    nu('takt', 'ごあいさつは後ほど！ 食べつくされたら、もう取りもどせません！'),
    nu('npc_king', '……それでな、わしのひげが……', '王様は目を閉じたまま、気持ちよさそうに続けている'),
    nu('mua', '王様、まだしゃべってるしｗ {name}、行っちゃお！')]],
  ['D. 相棒選び', '中庭へ走りこむ。モンスターたちが、いっせいにこちらを見る。選んだ子が前へ出て、そのまま一緒に走りだす', [
    nu('takt', '地下へは、わたくしたちだけでは心もとないです。中庭のみなさんに、力を借りましょう！', '城の中庭。噴水のまわりで、モンスターたちが鳴らない鐘を見上げている'),
    old('S31'), old('S32', { t: 'いっしょに行く1体を、選んでください！' }), old('S33', { fx: '{pick}は、迷わず{name}のとなりへ走ってきた' }),
    nu('takt', '曲に合わせて叩いてください。うまく叩けた分だけ、{pick}さんの技が強くなります！', '地下の暗がりで、こぼれた音符に小さな影がむらがっている')]],
  ['★ 1戦目', '台詞の終わりから、暗がりが左右に割れて、そのまま戦いへ', []],
  ['E. 小休止: 王様は、まだ話していた', '勝った音が消えると、階段の上から王様の声だけが聞こえる。のんびりした曲が、途中から鳴っている', [
    old('S6', { fx: '1匹追いはらって、階段を上がる。上から、王様の声が聞こえてきた' }), old('S8', { fx: '玉座の間。王様は、誰もいない広間へ向かって話しつづけていた' }),
    nu('mua', 'まだ話してた！？ あたしら、いま一戦してきたんだけど！？ｗ'), old('S10'), old('S11'),
    old('S2'), old('S12'), old('S13'), old('S14'), old('S15'), old('S16'),
    old('S17', { t: 'うむ。では、旅の支度金と、さっきからよくしゃべる、この木のタクトを授けよう' }), old('S18'), old('S19')]],
  ['F. タクトのごあいさつ', '扉がばたんと開いてドラ。走って帰る足音が遠ざかり、静かになった所でタクトが光る', [
    old('S20'), old('S21'), old('S22'),
    old('S24', { t: 'あらためまして。わたくし、このタクトに住んでおります。タクトとお呼びください' }),
    old('S26', { t: '王様のお話が終わるまで、黙っているつもりだったんです。……終わらなかったので' }), old('S27'),
    old('S28', { fx: 'タクトの光が、もう一度、地下への階段を指した', t: 'では、つづきを。地下の奥に、もう少し大きいのが残っています' }), old('S34')]],
  ['★ 2戦目', '階段を下りる足音から、そのまま戦いへ', []],
  ['G. ボスの前', '暗がりの奥。もぐもぐ食べる音だけがする', [old('B0'), old('B1')]],
  ['★ 3戦目(ハム)', '', []],
  ['H. 旅じたくと、出発', 'ハムが逃げると、床の音符がふわりと浮く。道具屋 → 城の門。門が開くと灰色の草原が広がる', [
    old('E0'), old('D0'), old('D1'), old('D2'), old('D3'), old('D4'), old('D5'), old('D6'),
    old('E1', { t: 'さっきの戦い方、覚えておいてください。曲に合わせて叩けば叩くほど、技が強くなります' }), old('E2'), old('E3'), old('E4'), old('E5')]],
  ['I. 回想の入口', '画面の色がゆっくり抜け、曲が止まる。みゅあの手もとだけに色が残り、第0章の題字へ', [
    nu('mua', '……あ。これ、鐘の前に立ったときと、おんなじだ', 'みゅあが、ハムの食べ残した音符を拾った。鳴らないのに、指先がびりびり震えている')]],
];
const line = (l, i) => `| ${i} | ${l.who ? WHO[l.who] || l.who : '(地の文)'} | ${[l.fx && `〔${l.fx}〕`, l.t].filter(Boolean).join(' ').replace(/\n/g, ' ')} | ${l.isNew ? '**新しい**' : l.was ? `直した。前: ${l.was.replace(/\n/g, ' ')}` : `そのまま(${l.id})`} |`;
let n = 0; const o = ['# 最初のお話の書き直し(全文・前と後)', '', '`opening-script.js` が作る。「そのまま」の行は、今の台本と1字も変わらない。〔 〕は地の文。', ''];
const cnt = {}; for (const [t, how, L] of R) { o.push(`## ${t}`, how ? `場面の作り: ${how}` : '', ''); if (L.length) { o.push('| # | 話す人 | 文 | 今の台本との違い |', '|---|---|---|---|', ...L.map((l) => line(l, ++n)), ''); } cnt[t[0]] = L.length; }
const rest = (k) => SRC[k].map((l, i) => [`${k}${i}`, l]).filter(([id]) => !used.has(id));
o.push('## 1戦目の前から外した文', '', '', '| 元の番号 | 話す人 | 文 | 行き先 |', '|---|---|---|---|');
for (const k of ['O', 'S']) for (const [id, l] of rest(k)) o.push(`| ${id} | ${WHO[l.who] || '(地の文)'} | ${[l.fxText && `〔${l.fxText}〕`, l.t].filter(Boolean).join(' ').replace(/\n/g, ' ')} | ${k === 'O' ? (id === 'O7' ? 'A の「名前は…」の行にまとめた' : '広場の幕間(第2話の後)') : ({ S3: 'C の「行っちゃお！」に言いかえた', S9: 'E の「一戦してきたんだけど」に言いかえた', S23: 'C の「タクトがぴかぴか光った」に', S25: 'C の「棒がしゃべった」に', S29: 'D のタクトの台詞に', S30: 'D の地の文に', S35: 'D の終わりの台詞に' })[id]} |`);
fs.writeFileSync(path.join(__dirname, 'OPENING-SCRIPT.md'), o.join('\n').replace(/\n{3,}/g, '\n\n') + '\n');
const find = (x) => P.findIndex((l) => (l.fxText || '').startsWith(x));
console.log('1戦目まで', cnt.A + cnt.B + cnt.C + cnt.D, cnt, '外した', rest('O').map((x) => x[0]).join(), '|', rest('S').map((x) => x[0]).join(), '|', rest('D').length, rest('B').length, rest('E').length, '第0章', P.length, '切れ目', find('病気で'), find('誕生日の前の晩'));
SRC.S.forEach((l, i) => process.argv.includes('--ids') && console.log('S' + i, (l.t || l.fxText).slice(0, 26)));
