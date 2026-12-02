#!/usr/bin/env node
// 事件簿の台本の「人物ごとの口調」の見張り(2026-12-02 社長「新しいストーリーは口調や呼び方がだいぶ手抜きだね」)。
//   正本: 助手は monster-hero/data/assistants.js(firstPerson・口調の決まり)、事件簿の口調の表は SCRIPT.md 冒頭の「口調と呼び方」。
//   台本(docs/progress/event-xmas-2026/SCRIPT.md と arcs/*.md。亡霊ルートも含む)を見る。
//
//   ① 一人称: 人物ごとに使わない一人称(きゅうこの「私」・ソラシドの「わたし」・ドラの「俺」など)
//   ② 性別に合わない語尾: 男の人物(ドラ・あつ・きゅうこ・ソラシド・えるびん・もちまる)の「〜のよ」「〜かしら」「〜わよ」「〜わね」「〜だわ」
//   ③ 地の文(帯)に人物の呼び方・口ぐせ: 「おっちゃん」「ニキ」「ひめちん」「ドラケン」、名前に「ちゃん/さん/くん」など
//      (帯の中の「」『』の台詞・〔字:独白〕・(心の中で)は人物の言葉なので除く)
//   ⑤ 台本の印が画面の文に残る(「(あつ派)(帯)」のように派の注の後ろに印。派は行idの a/s で分ける)
//   ④ 表情: きゅうこの crying は口を開けて笑う泣き笑いの絵なので、ほどける・迎えられる場面(EXCEPT に理由)のほかは当てない(悲しい・おびえは troubled・surprise)
//   帯の独白(〔字:独白〕・(心の中で))は、行idの末尾 a/s で主役(あつ/ソラシド)の言葉として①を見る。
//   正しい例外は EXCEPT に「行id → 理由」で書く(別人のふり・引いた言葉など)。
//
//   node tools/novel/xmas-novel-voice-check.js
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '../../docs/progress/event-xmas-2026');
const EXCEPT = {
  'G-6': '白瀬の手紙を読んで、母の曲を名前に戻すと約束する前向きな場面。泣き笑いの顔が合う',
  'N-13c': '別れぎわに1度だけ振り返る、笑って見送る場面。泣き笑いの顔が合う',
  'KG1-10': '母を「おかえり」と迎える和解の場面。泣き笑いの顔が合う',
  'PQ1-11': '抱きしめられて「あったかい」と気づく場面。泣き笑いの顔が合う',
  'Y1-3b': '「ありがと。……ごめんね」と、救われた礼を言う場面。泣き笑いの顔が合う',
  'KG1-24': 'ドラのクッキーを受け取って「……ほい。ありがと」と言う朝の場面。泣き笑いの顔が合う',
  '8-Z-5': '「ずるいよ、ドラちゃん」と、呼ばれてほどける場面。泣き笑いの顔が合う',
  '8-Z-13': 'ドラが持っていてくれたと知る場面。泣き笑いの顔が合う',
  '8-4-7': '「ドラちゃん。ほんと、ずるい」と、ほどける場面。泣き笑いの顔が合う',
  '9-2-28': '「……ただいま」と迎えられる場面。泣き笑いの顔が合う',
};

// 使わない一人称(前後が別の言葉の一部でないときだけ。「自分で」「自分の」のような再帰の「自分」は見ない)
const NOT_I = {
  'みゅあ': ['私', 'わたし', '俺', '僕', 'おで'],
  'きき': ['あたし', '俺', '僕', 'おで'],
  'ももすけ': ['私', 'わたし', 'あたし', '俺', '僕', 'おで'],
  'ドラ': ['俺', '僕', '私', 'わたし', 'あたし'],
  'あつ': ['僕', '私', 'わたし', 'あたし', 'おで'],
  'きゅうこ': ['私', 'わたし', '僕', 'あたし', 'おで'],
  'ソラシド': ['僕', '私', 'わたし', 'あたし', 'おで', '俺'],
  'えるびん': ['僕', 'あたし', 'おで'],
  'もちまる': ['俺', '私', 'わたし', 'あたし', 'おで'],
  'ワトソンくん': ['俺', '僕', 'あたし', 'おで'],
  'イチーカ': ['俺', '僕', 'おで'],
};
const MALE = new Set(['ドラ', 'あつ', 'きゅうこ', 'ソラシド', 'えるびん', 'もちまる']);
const FEM_END = /のよ(?![うりく])|かしら|わよ(?!う)|(?<![こかさいまあ])わね|(?<![こかさいまあ])だわ(?=[。！？…」]|$)/;
// 地の文に出たら人物の口ぶりになっている呼び方
const NAMES = 'みゅあ|きき|ももすけ|もも|ドラ|あつ|きゅうこ|ソラシド|えるびん|もちまる|イチーカ|黒羽|白瀬|カノン';
const NARR = new RegExp(`おっちゃん|ニキ|ひめちん|ドラケン|靴下さん|ばこ(?:っ)?ちゃん|るびちん|きゅきゅ|どれみふぁ|(?:${NAMES})(?:ちゃん|さん|くん|ちん|ねぇ)`);

const strip = (s) => s.replace(/〔[^〕]*〕/g, '');
const files = ['SCRIPT.md', ...fs.readdirSync(path.join(DIR, 'arcs')).filter((f) => /\.md$/.test(f) && f !== 'README.md').sort().map((f) => `arcs/${f}`)];
const ng = []; const used = new Set(); let lines = 0;
const push = (id, msg) => { if (EXCEPT[id]) { used.add(id); return; } ng.push(msg); };
for (const rel of files) {
  fs.readFileSync(path.join(DIR, rel), 'utf8').split('\n').forEach((line, i) => {
    if (!/^\|/.test(line)) return;
    const c = line.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((x) => x.trim());
    if (c.length < 4) return;
    const [id, who, face] = c; const raw = c.slice(3).join('|');
    const at = `${rel}:${i + 1} [${id}]`;
    // ⑤ 台本の印が画面の文に残る: 派の注のすぐ後ろに「(帯)」「(心の中で)」が続くと、エンジンが印として読めずそのまま出る
    if (/^\s*[(（](?:あつ派|ソラシド派)[)）]\s*[(（](?:帯|心の中で|暗転|効果音)[)）]/.test(raw)) push(id, `NG ${at} ⑤ 台本の印が画面に出る(派の注の後ろに印): ${raw.slice(0, 24)}`);
    let speaker = NOT_I[who] ? who : null;
    let words = null;
    if (who === '帯') {
      lines++;
      const mono = /〔字:独白〕|[(（]心の中で[)）]/.test(raw);
      if (mono) {
        if (/\da(?:\[|$)/.test(id)) speaker = 'あつ'; else if (/\ds(?:\[|$)/.test(id)) speaker = 'ソラシド';
        words = strip(raw).replace(/^\s*(?:[(（][^()（）]*[)）])+/, '');
      } else {
        // ③ 地の文: 「」『』の中(人物の言葉)を除いて見る
        const narr = strip(raw).replace(/「[^「」]*」/g, '').replace(/『[^『』]*』/g, '').replace(/^\s*[(（](?:帯|暗転|効果音)[)）]/g, '');
        const m = narr.match(NARR);
        if (m && !/ワトソンくん/.test(m[0])) push(id, `NG ${at} ③ 地の文に人物の呼び方「${m[0]}」: ${narr.slice(Math.max(0, m.index - 10), m.index + 16)}`);
      }
    } else if (speaker) {
      lines++;
      words = strip(raw).replace(/^\s*(?:[(（](?:あつ派|ソラシド派|心の中で|小声で)[)）])+/, '');
      const quoted = [...words.matchAll(/「([^「」]*)」/g)].map((q) => q[1]);
      if (quoted.length) words = quoted.join('／');
      words = words.replace(/『[^』]*』/g, '').replace(/[(（][^()（）]*[)）]/g, '');
    }
    if (speaker && words) {
      for (const w of NOT_I[speaker]) {
        const re = new RegExp(`(?<![ぁ-んァ-ヶ一-龥])${w}(?=[はがもをにのとだ、。…！？]|たち|ら|$)`);
        const m = words.match(re);
        if (m) push(id, `NG ${at} ① ${speaker}の一人称に「${w}」: ${words.slice(Math.max(0, m.index - 8), m.index + 12)}`);
      }
      if (MALE.has(speaker)) { const m = words.match(FEM_END); if (m) push(id, `NG ${at} ② ${speaker}に女口調の語尾「${m[0]}」: ${words.slice(Math.max(0, m.index - 10), m.index + 4)}`); }
      if (who === 'きゅうこ' && face === 'crying') push(id, `NG ${at} ④ きゅうこに泣き笑いの顔(crying): ${words.slice(0, 30)}`);
    }
  });
}
for (const id of Object.keys(EXCEPT)) if (!used.has(id)) ng.push(`NG 例外の表に、もう当たらない行がある: [${id}]`);
for (const n of ng) console.log(n);
console.log(`事件簿の人物の口調: ${lines} 行 → ${ng.length ? `NG ${ng.length} 件` : 'OK(一人称・語尾・地の文の呼び方・きゅうこの表情)'}`);
process.exit(ng.length ? 1 : 0);
