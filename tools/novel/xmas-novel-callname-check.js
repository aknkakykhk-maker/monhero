#!/usr/bin/env node
// 事件簿の台本の「助手どうしの呼び方」の見張り(2026-12-02 社長「ももすけのみゅあの呼び方がちがう」)。
//   正本は monster-hero/data/assistants.js の ASSISTANT_PEER_CALLS(だれ → だれ)。
//   台本(docs/progress/event-xmas-2026/SCRIPT.md と arcs/*.md。亡霊ルートも含む)の表の行
//   「| 行id | 話し手 | 顔 | 台詞 |」のうち、話し手が助手8人の行と帯の独白(主役の思い)で、台詞に出る別の助手の呼び方を表と照らし合わせ、
//   表と違う呼び方を出す。正しい例外(別人のふり・過去編の幼いころの呼び方・ほかの人の言葉を引いている所など)は
//   tools/novel/xmas-novel-callname-allow.json に「行id・呼び方・理由」で書く。
//
//   node tools/novel/xmas-novel-callname-check.js          NG を出す(1件でもあれば終了コード1)
//   node tools/novel/xmas-novel-callname-check.js --all    除外した所も理由つきで出す
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const DIR = path.join(ROOT, 'docs/progress/event-xmas-2026');
const ALLOW = path.join(__dirname, 'xmas-novel-callname-allow.json');
const showAll = process.argv.includes('--all');

// 正本の表を読む(assistants.js の Object.freeze({...}) をそのまま評価する)
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/data/assistants.js'), 'utf8');
const m = src.match(/const ASSISTANT_PEER_CALLS = Object\.freeze\((\{[\s\S]*?\n\})\);/);
if (!m) { console.error('NG: assistants.js に ASSISTANT_PEER_CALLS が見つからない'); process.exit(1); }
const CALLS = vm.runInNewContext(`(${m[1]})`);

// 台本の話し手の名前 → id
const SPEAKER = { 'みゅあ': 'mua', 'きき': 'kiki', 'ももすけ': 'momosuke', 'ドラ': 'dra', 'あつ': 'atsu', 'きゅうこ': 'kyuko', 'ソラシド': 'sorashido', 'えるびん': 'erubin' };

// 相手ごとの「呼び方らしい字の並び」。長いものから当てる。
//   bare: 敬称なしの名前(ふつうの言葉と紛れやすいので、後ろが助詞・句読点・終わりのときだけ呼び方とみなす)
const AFTER = '(?=[、。！？!?…」』）)\\s〜～ーっはがをにのもとへやでよねなかwｗ♡☆♪]|$)';
const TARGETS = {
  mua: ['みゅあねぇ', 'みゅあねえ', 'みゅあねー', 'みゅあ姉', 'みゅあちん', 'みゅあちゃん', 'みゅあさん', 'みゅあくん', 'みゅあっち', { bare: 'みゅあ' }],
  kiki: ['ひめちん', '靴下さん', 'ききちゃん', 'ききさん', 'ききちん', 'ききっち', 'ききねぇ', 'ききくん', { bare: 'きき' }],
  momosuke: ['ももすけ', 'ももさん', 'ももちゃん', 'ももぉ〜', 'ももぉ', 'ももっち', 'ももくん', { bare: 'もも' }],
  dra: ['ドラケン', 'ドラちゃん', 'ドラさん', 'ドラくん', 'ドラっち', { bare: 'ドラ', notAfter: '[ァ-ヴー]' }],
  atsu: ['あっくん', 'あつくん', 'あつニキ', 'あつさん', 'あつちゃん', 'あつっち', { bare: 'あつ' }],
  kyuko: ['きゅうこちゃん', 'きゅうこさん', 'きゅうこくん', 'きゅうちゃん', 'きゅきゅ', { bare: 'きゅうこ' }],
  sorashido: ['どれみふぁソラシド～♪', 'どれみふぁソラシド', 'ばこっちゃん', 'ばこちゃん', 'ソラシドさん', 'ソラシドちゃん', 'ソラシドくん', 'ソラちゃん', 'ソラくん', 'ソラちん', 'ソラさん', { bare: 'ソラシド' }],
  erubin: ['るびちん', 'ビンビン', 'えるびんさん', 'えるびんちゃん', 'えるびんくん', 'えるちゃん', 'えるさん', 'エルちゃん', 'えるニキ', 'えるくん', { bare: 'えるびん' }],
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 表の値「もも(好意が暴走すると「ももぉ〜」)」のような注は、許す呼び方を並べたものとして読む
const allowedOf = (v) => {
  const out = new Set();
  const head = v.replace(/[(（][\s\S]*$/, '').trim();
  if (head) out.add(head);
  for (const q of v.matchAll(/「([^」]+)」/g)) { out.add(q[1]); out.add(q[1].replace(/〜$/, '')); }
  if (head === 'どれみふぁソラシド～♪') out.add('どれみふぁソラシド');
  return out;
};
const finders = Object.fromEntries(Object.entries(TARGETS).map(([id, list]) => {
  const parts = list.map((x) => (typeof x === 'string' ? esc(x) : `${esc(x.bare)}${x.notAfter ? `(?!${x.notAfter})` : ''}${AFTER}`));
  return [id, new RegExp(parts.join('|'), 'g')];
}));

const allow = fs.existsSync(ALLOW) ? JSON.parse(fs.readFileSync(ALLOW, 'utf8')) : [];
const allowKey = new Map(allow.filter((a) => a.call).map((a) => [`${a.id}\u0000${a.call}`, a]));
// 帯の独白が主役以外の人の思いのときは、除外表に { id, speaker, reason } と書く(speaker は助手の id か 'other'=助手以外)
const ownerOf = new Map(allow.filter((a) => a.speaker).map((a) => [a.id, a]));
const usedAllow = new Set();

const files = ['SCRIPT.md', ...fs.readdirSync(path.join(DIR, 'arcs')).filter((f) => /\.md$/.test(f) && f !== 'README.md').sort().map((f) => `arcs/${f}`)];
const ng = []; const skipped = []; let lines = 0;
for (const rel of files) {
  const txt = fs.readFileSync(path.join(DIR, rel), 'utf8').split('\n');
  txt.forEach((line, i) => {
    if (!/^\|/.test(line)) return;
    const cells = line.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
    if (cells.length < 4) return;
    // 話し手の列が助手ならその人。帯の独白(〔字:独白〕・(心の中で))は主役の思い:
    //   (あつ派)(ソラシド派)の注か行idの末尾 a/s があればその主役、無ければ主役2人のどちらの呼び方にも合うかを見る
    //   (2026-12-02 社長の画面から KG-4-13 の漏れ。主役以外の人の最後の思いは除外表に「話し手」を書く)
    const raw = cells.slice(3).join('|');
    let whos = SPEAKER[cells[1]] ? [SPEAKER[cells[1]]] : [];
    let body;
    if (!whos.length && cells[1] === '帯' && /〔字:独白〕|[(（]心の中で[)）]/.test(raw)) {
      whos = /[(（]あつ派[)）]/.test(raw) ? ['atsu'] : /[(（]ソラシド派[)）]/.test(raw) ? ['sorashido']
        : /\da(?:\[|$)/.test(cells[0]) ? ['atsu'] : /\ds(?:\[|$)/.test(cells[0]) ? ['sorashido'] : ['atsu', 'sorashido']; // 行idの末尾 a/s も派の書き分け
      const own = ownerOf.get(cells[0]);
      if (own) { usedAllow.add(own); whos = own.speaker === 'other' ? [] : [own.speaker]; }
      body = raw.replace(/〔[^〕]*〕/g, '').replace(/^(?:\s*[(（][^()（）]*[)）])+/, '');
    }
    if (!whos.length) return;
    lines++;
    // 台詞の「」の中だけを見る(地の文を除く)。「」が無い行は全体
    // 行頭の「(あつ派)」「(「…」を選んだ時)」のような書き分けの注は台詞ではないので先に除く
    if (body === undefined) body = raw.replace(/^(?:\s*[(（][^()（）]*[)）])+/, '');
    const quoted = [...body.matchAll(/「([^「」]*(?:「[^「」]*」[^「」]*)*)」/g)].map((q) => q[1]);
    // 『』は引いた言葉・題名、()（）〔〕はト書きなので除く
    const text = (quoted.length ? quoted.join('／') : body).replace(/『[^』]*』/g, '').replace(/[(（][^()（）]*[)）]/g, '').replace(/〔[^〕]*〕/g, '');
    for (const who of whos) for (const [tid, re] of Object.entries(finders)) {
      if (tid === who) continue; // 自分の名前(一人称の「もも」など)は見ない
      const ok = allowedOf(CALLS[who][tid]);
      re.lastIndex = 0;
      for (const hit of text.matchAll(re)) {
        const call = hit[0];
        if (ok.has(call)) continue;
        // 「ソラシド」の中の「ソラ」など、正しい呼び方の一部として当たったものは除く
        const at = hit.index;
        if ([...ok].some((o) => { const k = text.indexOf(o, Math.max(0, at - o.length)); return k >= 0 && k <= at && k + o.length >= at + call.length; })) continue;
        const spk = SPEAKER[cells[1]] ? cells[1] : `帯の独白(${who})`;
        const rec = { file: rel, line: i + 1, id: cells[0], speaker: spk, target: tid, call, want: CALLS[who][tid], text: raw.slice(0, 70) };
        const a = allowKey.get(`${cells[0]}\u0000${call}`);
        if (a) { usedAllow.add(a); skipped.push({ ...rec, reason: a.reason }); } else ng.push(rec);
      }
    }
  });
}

const stale = allow.filter((a) => !usedAllow.has(a));
if (showAll) for (const s of skipped) console.log(`除外 ${s.file}:${s.line} [${s.id}] ${s.speaker}→${s.target}「${s.call}」… ${s.reason}`);
for (const n of ng) console.log(`NG ${n.file}:${n.line} [${n.id}] ${n.speaker}→${n.target}「${n.call}」(表は「${n.want}」) ${n.text}`);
for (const s of stale) console.log(`NG 除外表に、もう当たらない行がある: [${s.id}]「${s.call}」(台本が直ったなら除外表から消す)`);
console.log(`事件簿の呼び方: 助手の台詞 ${lines} 行を表と照合 → 表と違う ${ng.length} 件・除外 ${skipped.length} 件${stale.length ? `・古い除外 ${stale.length} 件` : ''}`);
process.exit(ng.length || stale.length ? 1 : 0);
