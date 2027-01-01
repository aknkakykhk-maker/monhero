// お話の全ページを「地の文・台詞と、立つ人の顔」の表にする。node <これ> [最初の話] [最後の話]   先に node tools/build.js
//   顔の前の * は、直す前の決め方(前の台詞の顔が残る)と違う所
'use strict';
const path = require('node:path'), T = path.resolve(__dirname, '../../../../tools');
const { chromium } = require(require.resolve('playwright', { paths: [T, '/opt/node22/lib/node_modules'] }));
const { openQuest, chrome } = require(path.join(T, 'mode/beat-quest-port-browser'));
const [from, to] = [Number(process.argv[2]) || 1, Number(process.argv[3]) || 20];
(async () => {
  const browser = await chromium.launch({ executablePath: chrome }), { page, errors } = await openQuest(browser, { island: to > 20 });
  const rows = await page.evaluate(([from, to]) => {
    const out = [];
    for (let no = from; no <= to; no++) {
      const port = no > 10, ch = Math.ceil(no / 10), ep = no - (ch - 1) * 10;
      for (const k of ['parcel', 'pre', 'post', 'start', 'mid', 'gift', 'boss', 'end', 'end1', 'end2', 'plaza']) {
        const s = beatQuestLiveStoryOf(`bq_ch${ch}_ep${ep}_${k}`); if (!s) continue;
        out.push(`## 第${no}話 ${k}`);
        s.script.forEach((l, i) => {
          if (!l) return;
          const old = (id) => { for (let j = i; j >= 0; j--) { if (storyBaseWho(s.script[j]?.who) === id) return s.script[j].e || 'normal'; if (port && s.script[j]?.bg) break; } return 'normal'; };
          const faces = beatQuestStandAt(s.script, i).map((id) => { if (/^(mon|foe):/.test(id)) return id; const e = beatQuestStandSaid(s.script, i, id, port).e; return `${old(id) === e ? '' : '*'}${id}:${e}`; });
          out.push(`${i + 1} ${l.band ? '地' : l.who + '(' + (l.e || '') + ')'}${l.memory ? '[回想]' : ''}${l.big ? '[大]' : ''}${l.bg ? ' <' + l.bg + '>' : ''} | ${String(l.t || l.fxText || l.bandArt || '').replace(/\n/g, ' ')} | ${faces.join(' ')}`);
        });
      }
    }
    return out;
  }, [from, to]);
  console.log(rows.join('\n')); if (errors.length) console.log('画面のエラー', errors);
  await browser.close();
})();
