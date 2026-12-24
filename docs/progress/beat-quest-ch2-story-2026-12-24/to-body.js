// 台本の案を、本体(data/assistants.js の BEAT_QUEST_STORY_CH2)と同じ形に直して、body-ch2.json と STAGING.md を作る。本体にはつながない。 node to-body.js
'use strict';
const fs = require('fs'), path = require('path'), G = require('./stage.js'), S = [...require('./script-11-13.js'), ...require('./script-14-20.js')];
// 表情は文から決めた仮の物。組み込む人が見直す
const face = (t) => (/！？/.test(t) ? 'surprise' : /💦|ごめん|困り|つらい|^……(?!.*[♪✨笑])/.test(t) ? 'troubled' : /[♪✨👏]|えへへ/.test(t) ? 'happy' : /！$|！笑$/.test(t) ? 'excited' : 'normal');
const row = ([w, t, fx]) => { if (w === '(地の文)' || w === '(知らせ)') return { band: true, fxText: t, holdMs: Math.min(3500, 1200 + t.length * 40) }; if (!G.who[w]) throw Error(`話し手が表に無い: ${w}`); return { who: G.who[w], e: face(t), ...(fx ? { fxText: fx, holdMs: Math.min(3000, 1000 + fx.length * 35) } : {}), t }; };
const out = { episodes: [], gifts: {}, giftLines: {} }, table = [];
for (const e of S) {
  let part = 0; const ep = { no: e.no - 10, title: e.title, start: [], mid: [], boss: [], end: [] }, names = ['start', 'mid', 'boss', 'end'];
  if (e.no > 11) ep.card = [{ band: true, bandBig: true, frame: 'game', fxText: `第2章 港町ミナトーン\n第${e.no - 10}話 ${e.title}`, holdMs: 1500 }];
  for (const s of e.scenes) {
    if (s.fight) { part++; continue; }
    const id = `${e.no}${s.h[0]}`, st = G.scenes[id]; if (!st) throw Error(`背景の表に無い: ${id}`);
    const rows = s.lines.map(row); Object.assign(rows[0], { bg: st[0].replace('!', ''), bgm: st[1] === '(無音)' ? '__silence_bgm__' : st[1] });
    for (const [k, i, o] of G.turns) if (k === id) { if (!rows[i]) throw Error(`${id} の ${i} 行目が無い`); const { big, ...x } = o; Object.assign(rows[i], x, big ? { bandBig: true, frame: 'game' } : {}); }
    const to = id === '11A' ? 'out0' : id === '20G' ? 'outEnd' : names[part]; table.push([e.no, s.h, to, st, s.how]);
    if (to === 'out0' || to === 'outEnd') { out[to] = rows; continue; }
    if (to === 'boss' && G.cut[e.no]) { const n = G.cut[e.no]; ep.boss.push(...rows.slice(0, n)); out.giftLines[e.no] = s.lines.slice(n).map(([w, t, fx]) => (w === '(知らせ)' ? ['', '', '', t] : [G.who[w], face(t), t, fx || ''])); out.gifts[e.no] = [[G.forms[e.no], '', 'before']]; } else ep[to].push(...rows);
  }
  for (const k of names) if (!ep[k].length || (k !== 'start' && !ep[k][0].bg)) throw Error(`第${e.no}話 ${k} の頭に背景が無い`);
  out.episodes.push(ep);
}
// 台詞が1字も変わらず、全部入っているか
const all = JSON.stringify(out); for (const e of S) for (const s of e.scenes) for (const l of s.lines || []) if (!all.includes(JSON.stringify(l[1]).slice(1, -1))) throw Error(`抜けた: ${l[1]}`);
fs.writeFileSync(path.join(__dirname, 'body-ch2.json'), JSON.stringify(out, null, 1));
const T = (h, rows) => [`| ${h.join(' | ')} |`, `|${h.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), ''];
fs.writeFileSync(path.join(__dirname, 'STAGING.md'), ['# 第2章: 本体の形・背景と音・敵の見せ方(下ごしらえ)', '', '`to-body.js` が作る。直す時は `stage.js` を直す。**社長は台本をまだ全部は読んでいない。本体にはつないでいない。**', '',
  '本体の形に直した台本は [`body-ch2.json`](body-ch2.json)(`out0`・`episodes` の `card`/`start`/`mid`/`boss`/`end`・`outEnd`・武器の `gifts` と `giftLines`)。表情は、文から決めた仮の物。寄り道・地図の1行は入れていない。曲は `BEAT_QUEST_STORY_BGM` の鍵の名前なので、入れる時に曲の id へ替える。', '',
  '## 場面ごとの背景・曲・音', '「!」は、合う背景の絵が無く、近い絵で代えている所。「(無音)」は曲を止める。音は案で、今ある音で足りるかは見ていない。', '', ...T(['話', '場面', '置く所', '背景', '曲', '音と動き', '見せ方'], table.map(([no, h, to, s, how]) => [no, h, `\`${to}\``, `\`${s[0]}\``, s[1], s[2], how])),
  '## 足りない背景', '- 岩場(第16話)は、防波堤の明け方の絵で代えている。昼の岩場と、綱が下りる穴の絵があるとよい。', '- 灯台の階段(第12・17話)は、窓辺の絵のまま。階段の絵は無くても話は通る。', '- 第11話のE「霧が薄くなった港」も、霧の橋の絵のまま。', '',
  '## 敵10体の性格と見せ方(r1223-481)', '第1章の10体と同じく、1体ずつ専用の、登場・攻撃・倒れる時を付ける案。どれも、お話の中のその敵の気持ちから決めた。絵は今の物を使う。第2章のボスは「倒す」より「ほっとさせる」終わり方にそろえた。', '', ...T(['話', '敵', '性格', '登場', '攻撃', '倒れる時'], G.foes),
  '手下(1・2戦目)は、毎回くじで決まる今のモンスターなので、専用の見せ方は付けない。第1章と同じ、軽い光だけ。台本の「枕をくわえた手下」などは、場面の文だけで見せる。', ''].join('\n'));
console.log('話', out.episodes.length, '行', out.episodes.map((e) => `${e.no}:${e.start.length}/${e.mid.length}/${e.boss.length}/${e.end.length}`).join(' '), '武器', Object.keys(out.gifts).length);
