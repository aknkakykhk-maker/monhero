// 前(いまのゲームの台本)と後(new-lines.js)を並べる。使い方: リポジトリの根で node docs/progress/beat-quest-nakama-why-2026-12-28/page-gen.js
//   → SCRIPT.md(全部の出し分け) と page.html(相棒を押すと、その相棒の時の文になる)
const fs = require('fs'), path = require('path'), vm = require('vm'), N = require('./new-lines.js');
const src = fs.readFileSync('monster-hero/data/assistants.js', 'utf8'), grab = (name) => { const at = src.indexOf(`const ${name} = Object.freeze(`), end = src.indexOf('\n});\n', at); if (at < 0 || end < 0) throw new Error(name); return vm.runInNewContext(src.slice(at, end + 5).replace(`const ${name} =`, 'globalThis.X =') + ';X'); };
const CH = grab('BEAT_QUEST_STORY_CH1'), GIFT = grab('BEAT_QUEST_ARM_GIFT_LINES');
const W = { mua: 'みゅあ', takt: 'タクト', kiki: 'きき', npc_king: '王様', npc_chief: '村長', atsu: 'あつ', dra: 'ドラ', mochimaru: 'もちまる' };
const M = { Mocchi: 'モッチー', Tiger: 'ライガー', Suezo: 'スエゾー' }, ORDER = ['Tiger', 'Suezo', 'Mocchi'];
const old = (l) => ({ who: l.who || '', fx: l.fxText || '', t: l.t || '', mon: l.mon, look: l.lookHere, skip: l.need === 'noPick', note: l.second === 'foe' ? '相手が手下の時' : l.second === 'mimic' ? '相手が宝箱の時' : '' });
const scenes = N.map((s) => ({ no: s.no, title: s.title, after: s.lines, before: (s.gift ? GIFT[s.gift].map(([who, , t, fx]) => ({ who, fx, t })) : CH.episodes[s.from[0] - 1][s.from[1]].slice(s.from[2], s.from[3]).map(old)).filter((l) => !l.skip) }));
// 「今のまま」と書いた行が、本当に今の台本にあるか
const all = JSON.stringify([CH, GIFT]); let bad = 0;
N.forEach((s) => s.lines.forEach((l) => { if (l.same && !(all.includes(JSON.stringify(l.t)) && (!l.fx || all.includes(JSON.stringify(l.fx))))) { bad++; console.log('今のままではない行:', s.no, l.t); } if (/子(?!ど)/.test(((l.fx || '') + (l.t || '')).replace(/様子/g, ''))) { bad++; console.log('「子」:', l.fx, l.t); } }));
const tag = (l) => [l.mon && `${l.mon.startsWith('j1') ? '1体目' : l.mon.startsWith('j2') ? '2体目' : '相棒'}が${M[l.mon.split(':')[1]] || 'ほか'}の時`, l.note, l.look && 'このあと名前と色', l.same && '今のまま', l.add && '1行足す'].filter(Boolean).join('・');
const ln = (l) => (l.gap ? `- (${l.gap})` : `- ${W[l.who] || '場面'}: ${l.fx ? `〔${l.fx}〕` : ''}${l.t}${tag(l) ? ` 〈${tag(l)}〉` : ''}`);
fs.writeFileSync(path.join(__dirname, 'SCRIPT.md'), '# 第1〜5話「なぜ仲間になるのか」の台本(前と後)\n\n`page-gen.js` が作る(手で直さない。直すのは `new-lines.js`)。社長の OK まで、ゲームには入れない(r1226-347・348)。\n' + scenes.map((s) => `\n## 第${s.no}話 ${s.title}\n\n**前**\n\n${s.before.map(ln).join('\n')}\n\n**後**\n\n${s.after.map(ln).join('\n')}\n`).join(''));
const per = Object.keys(M).map((pick) => { const [j1, j2] = ORDER.filter((x) => x !== pick), c = { pick, j1, j2 }, f = (s) => (s || '').replace(/\{(\w+)\}/g, (_, k) => (k === 'rest' ? [j1, j2].map((x) => M[x]).join('と') : k === 'name' ? '勇者' : M[c[k]])), ok = (l) => !l.mon || c[l.mon.split(':')[0]] === l.mon.split(':')[1];
  const row = (l) => (l.gap ? { gap: f(l.gap) } : { who: W[l.who] || '', fx: f(l.fx), t: f(l.t), note: [l.note, l.look && 'このあと名前と色'].filter(Boolean).join('・'), same: !!l.same }); return { pick: M[pick], j1: M[j1], j2: M[j2], scenes: scenes.map((s) => ({ no: s.no, title: s.title, before: s.before.filter(ok).map(row), after: s.after.filter(ok).map(row) })) }; });
fs.writeFileSync(path.join(__dirname, 'page.html'), fs.readFileSync(path.join(__dirname, 'page.tpl.html'), 'utf8').replace('/*DATA*/', () => `const D=${JSON.stringify(per).replace(/</g, '\\u003c')};`));
const len = (l) => [...(l.fx || '')].length; per.forEach((p) => p.scenes.forEach((s) => s.after.forEach((l) => { if (len(l) > 72 || [...(l.t || '')].length > 60) console.log('長い:', p.pick, s.no, l.fx, l.t); })));
console.log(bad ? `NG ${bad}` : 'OK', per.map((p) => `${p.pick}: 前${p.scenes.reduce((a, s) => a + s.before.length, 0)}行 後${p.scenes.reduce((a, s) => a + s.after.filter((l) => !l.gap).length, 0)}行`).join(' / '));
