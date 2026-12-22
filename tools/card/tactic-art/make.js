#!/usr/bin/env node
'use strict';
// 戦術カードの絵: 割り当て表(plan.js)から、一覧・ぽっけへの頼み文・ゲーム側の対応表を作る。
//   node tools/card/tactic-art/make.js          … 作り直す
//   node tools/card/tactic-art/make.js --check  … 表の抜け・重なりと、作り直し忘れを見る(書かない)
const fs = require('fs'), path = require('path');
const { ARTS, SHEETS, cards, artOf, sheets } = require('./plan.js');
const ROOT = path.resolve(__dirname, '../../..');
const DOC = path.join(ROOT, 'docs/progress/card-tactic-art-2026-12-22');
const PART = path.join(ROOT, 'monster-hero/src/parts/82-card-tactics-art.jsx');
const RECEIVED = 'tools/art-sources/card-tactics/received/';
const CHECK = process.argv.includes('--check');
const LINK = 'https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/';
// 主役と、文の中に出てくる名前 → 公式の絵
const REF = {
  みゅあ: 'assistant/fullbody/mua.webp', きき: 'assistant/fullbody/kiki.webp', ももすけ: 'assistant/fullbody/momosuke.webp', あつ: 'assistant/fullbody/atsu.webp',
  きゅうこ: 'assistant/fullbody/kyuko.webp', ソラシド: 'assistant/fullbody/sorashido.webp', えるびん: 'assistant/fullbody/erubin.webp', ドラ: 'assistant/dra_normal.webp',
  モッチー: 'monsters/mocchi.png', スエゾー: 'monsters/suezo.png', ゴーレム: 'monsters/golem.png', ライガー: 'monsters/tiger.png', ハム: 'monsters/ham.png', ピクシー: 'monsters/pixie.png',
  モノリス: 'monsters/monol.png', オボロゲソウ: 'monsters/oboro.png', プラント: 'monsters/plant.PNG', ミタラシ: 'monsters/mitarashi.png', ウンディーネ: 'monsters/undine.PNG', ゴースト: 'monsters/ghost.png',
  キュービ: 'monsters/kyubi.png', ドラゴン: 'monsters/dragon.png', ディノ: 'monsters/dino.png', ナーガ: 'monsters/naga.png', ヒノトリ: 'monsters/phoenix.png', ゲル: 'monsters/jell.png', ヘンガー: 'monsters/henger.png',
  ニャー: 'monsters/mew.png', ワーム: 'monsters/worm.png', グジラ: 'monsters/zilla.png', メタルナー: 'monsters/metalner.png', ジョーカー: 'monsters/joker.png', アローヘッド: 'monsters/arrowhead.png',
  ケンタウロス: 'monsters/centaur.png', デュラハン: 'monsters/durahan.png', ガリ: 'monsters/gali.png',
};
const PEOPLE = ['みゅあ', 'きき', 'ももすけ', 'あつ', 'きゅうこ', 'ソラシド', 'えるびん', 'ドラ'];
// 文に出てくる名前(「ドラ」は「ドラゴン」の中に入っているので、長い名前から順に取り除きながら探す)
const namesIn = (a) => { let s = `${a.who} ${a.scene}`; const out = []; Object.keys(REF).sort((x, y) => y.length - x.length).forEach((n) => { if (s.includes(n)) { out.push(n); s = s.split(n).join(' '); } }); return out; };
const POS = { 2: ['左上', '右上', '左下', '右下'], 3: ['上の段の左', '上の段の真ん中', '上の段の右', '真ん中の段の左', '真ん中の段の真ん中', '真ん中の段の右', '下の段の左', '下の段の真ん中', '下の段の右'] };
const KAN = { 2: '2×2 の4マス', 3: '3×3 の9マス' };
const prompt = (sh) => {
  const names = [...new Set(sh.arts.flatMap(namesIn))].sort((a, b) => PEOPLE.includes(b) - PEOPLE.includes(a));
  const file = `${sh.name}.png`;
  return `スマホのカードバトルゲーム「モンスターヒーロー」の、カードの絵をまとめた画像を1枚作ってください。1枚の画像の中を ${KAN[sh.cols]} にきっちり分けて、マスごとに別の場面を描きます。あとで私のほうで1マスずつ切り分けて、別々のカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero の main)
- カードの絵の雰囲気(背景に勢いがあり、色が濃く、主役が大きい): ${LINK}card-battle/l/001.jpg と ${LINK}card-battle/l/${KYUBI}.jpg
  見るのは「絵の勢いと色」だけ。まわりの枠・字・数字はまねしない
- 出てくる人物とモンスターの公式の絵(顔・髪・服・体の色と形を、このとおりに描く):
${names.map((n) => `  ${n}: ${LINK}${REF[n]}`).join('\n')}${sh.arts.some((a) => a.scene.includes('カード')) ? `\n- 裏向きのカードを描く時の裏面の形と色(細かい字は描かない): ${LINK}card-battle/l/back.jpg` : ''}
- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 縦${sh.cols}・横${sh.cols}の${sh.arts.length}マス。全部同じ大きさの正方形
- マスとマスのあいだと、画像のいちばん外側に、まっすぐな帯を入れる。帯は幅20px以上で、どこも同じ幅。色は明るい赤紫(#FF00FF)の一色。帯に影・模様・グラデーションを付けない
- 絵はマスの中だけに描く。となりのマスや帯へ1pxもはみ出さない
- マスの中は、背景まで端から端までしっかり描く(白く空けない・丸く切らない・枠線を付けない)
- 顔や手などの大事な物は、マスの真ん中の7割に入れる。上下の端はカードにする時に少し切れる。左上と右下の角には、あとで小さな印を重ねるので、顔を置かない

■何を描くか(左上から右へ、上の段から順に)
${sh.arts.map((a, i) => `${i + 1}. ${POS[sh.cols][i]}: ${a.scene}`).join('\n')}

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サイン・カードの枠は、どこにも描かない
- 人物とモンスターは公式の絵と同じ見た目にする。色を変えない・服を変えない・別の生き物にしない${names.includes('ドラ') ? '\n- ドラは、手本の落書きのような丸い顔だけの人物。ふつうの人間やかっこいい顔に直さない。体は足さず、顔だけで描く' : ''}
- 小さくしても何の場面か分かるように、1マスに主役は1つ。主役はマスの高さの6割以上に大きく
- ${sh.arts.length}マスは、角度・主役の大きさ・背景の色をそれぞれ変える。同じ構図を並べない
- 金色の炎の玉は「ガッツ(力)」のしるし。どのマスでも同じ見た目にする
- カードが出てくるマスでは、裏向きか、白く光るだけのカードにする。表の絵や字は描かない
- 血・けがの生々しい絵は描かない
- 見せる前に「マスの大きさがそろっているか」「はみ出しが無いか」「顔・手・指がくずれていないか」「公式の絵と同じ見た目か」を自分で確かめて、一言そえる。くずれたマスがあれば、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: ${RECEIVED}
ファイル名: ${file}(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードの絵 ${sh.name}(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードの絵「${sh.name}」(${sh.arts.length}マス)を置きました。
置き場所: ${RECEIVED}${file}
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、マスごとに切り分けて戦術カードに入れてください。左上から順に ${sh.arts.map((a) => a.title).join(' / ')}。
気になる所: (くずれているマス・手本と違う所があれば書く。無ければ「なし」)
---`;
};
const KYUBI = process.env.KYUBI || '905';
const cs = cards();
const bad = [];
cs.forEach((c) => { if (!artOf(c)) bad.push(`絵が決まっていないカード: ${c.id}`); });
const known = new Set(cs.flatMap((c) => [c.id, c.g]));
ARTS.forEach((a, i) => {
  a.cards.forEach((k) => { if (!known.has(k)) bad.push(`知らないカード ${k}(${a.id})`); });
  if (!cs.some((c) => artOf(c) === a)) bad.push(`どのカードにも使わない絵: ${a.id}`);
  if (ARTS.findIndex((b) => b.id === a.id) !== i) bad.push(`絵の id の重なり: ${a.id}`);
  if (a.alt) { const t = ARTS.find((b) => b.id === a.alt); if (!t || t.alt) bad.push(`少なくまとめる時の代わりが正しくない: ${a.id} → ${a.alt}`); }
  if (!REF[a.who]) bad.push(`公式の絵が分からない主役: ${a.who}(${a.id})`);
  if (!a.scene.includes(a.who)) bad.push(`場面の文に主役の名前が無い: ${a.id}`);
});
Object.entries(REF).concat([['カード', 'card-battle/l/001.jpg'], ['カード', `card-battle/l/${KYUBI}.jpg`]]).forEach(([n, f]) => { if (!fs.existsSync(path.join(ROOT, 'monster-hero/images', f))) bad.push(`手本の絵が無い: ${n} ${f}`); });
SHEETS.forEach((x) => { if (x.arts.length !== x.cols * x.cols) bad.push(`マスが余る画像: ${x.name}(${x.arts.length}つ)`); });
const CAT = { cond: '条件', base: '基本', breeder: 'ブリーダー', monster: 'モンスター' };
const few = ARTS.filter((a) => !a.alt), fewSheets = [...sheets(few, 'big'), ...sheets(few, 'small')];
const count = (s, z) => s.filter((x) => x.size === z).length;
const listMd = () => `# 戦術カードの絵の一覧(246枚 → ${ARTS.length}の絵)

<!-- tools/card/tactic-art/plan.js から作っている。作り直し: node tools/card/tactic-art/make.js -->

| まとめ方 | 絵の数 | 4つの画像 | 9つの画像 | 画像の合計 |
| --- | --- | --- | --- | --- |
| **ア 意味ごとに1つ(社長の決め・12/22)** | ${ARTS.length} | ${count(SHEETS, 'big')}枚 | ${count(SHEETS, 'small')}枚 | **${SHEETS.length}枚** |
| イ 近い意味は同じ絵 | ${few.length} | ${count(fewSheets, 'big')}枚 | ${count(fewSheets, 'small')}枚 | **${fewSheets.length}枚** |

- 段違い(ライフ1割〜9割など)は、どちらの案でも同じ絵。段の数字は枠のほうで大きく出す
- イは、「自分の手札が多い」と「相手の手札が多い」のような組が同じ絵になる(下の表の「イで使う絵」)
- 4つの画像に入れる物: SR の14枚・助手が主役の基本カード5枚・最初に配る「いつでも」

${SHEETS.map((sh) => `## ${sh.name}(1枚に${sh.cols * sh.cols}つ)

| # | 絵 | 種類 | カード(枚数・レア) | 主役 | 描く物 | イで使う絵 |
| --- | --- | --- | --- | --- | --- | --- |
${sh.arts.map((a, i) => { const mine = cs.filter((c) => artOf(c) === a); const rs = ['N', 'R', 'SR'].filter((r) => mine.some((c) => c.r === r)).join('・'); return `| ${i + 1} | ${a.title} | ${[...new Set(mine.map((c) => CAT[c.cat]))].join('・')} | ${mine.length === 1 ? mine[0].name : `${mine[0].name} など${mine.length}枚`}(${rs}) | ${a.who} | ${a.scene} | ${a.alt ? ARTS.find((b) => b.id === a.alt).title : '—'} |`; }).join('\n')}`).join('\n\n')}
`;
const promptMd = () => `# 戦術カードの絵 第1便(2枚)

<!-- tools/card/tactic-art/plan.js から作っている。作り直し: node tools/card/tactic-art/make.js -->

社長へ: 1つずつ、ぽっけの新しい会話に、囲みの中をそのまま貼ってください(絵の添付は要りません)。
残りの${SHEETS.length - 2}枚は PROMPTS-2.md。この2枚の質を見て、文を直してから渡します。

## 1. 4つの1枚(大きく見せる絵)

\`\`\`
${prompt(SHEETS.find((s) => s.size === 'big'))}
\`\`\`

## 2. 9つの1枚(ふつうの絵)

\`\`\`
${prompt(SHEETS.find((s) => s.size === 'small'))}
\`\`\`
`;
const READY = ARTS.map((a) => a.id).filter((id) => ['s', 'l'].every((d) => fs.existsSync(path.join(ROOT, 'monster-hero/images/card-tactics', d, `${id}.webp`))));
const REST = SHEETS.filter((x) => x !== SHEETS.find((s) => s.size === 'big') && x !== SHEETS.find((s) => s.size === 'small'));
const restMd = () => `# 戦術カードの絵 残り${REST.length}枚

<!-- tools/card/tactic-art/plan.js から作っている。作り直し: node tools/card/tactic-art/make.js -->

**まだ渡さない。** 第1便の2枚の質を見て、頼み方(tools/card/tactic-art/make.js の prompt)を直してから渡します。直すと、ここの${REST.length}枚の文も全部いっしょに変わります。
渡す時は、1つずつ、ぽっけの新しい会話に、囲みの中をそのまま貼ります(絵の添付は要りません)。

${REST.map((x, i) => `## ${i + 1}. ${x.name}(${x.arts.length}つ・${[...new Set(x.arts.map((a) => a.who))].join('・')})\n\n\`\`\`\n${prompt(x)}\n\`\`\``).join('\n\n')}
`;
// ゲーム側の対応表: 絵の id → 当てはまるカード(種類か、カード1枚)
const partSrc = () => `// ===== 戦術カードの絵の対応表 =====
// tools/card/tactic-art/plan.js から作っている(手で直さない)。作り直し: node tools/card/tactic-art/make.js
//   左が絵の id、右が当てはまるカード(「種類」か「種類.段」)。絵のファイルは images/card-tactics/{s,l}/<絵の id>.webp
const CARD_TACTIC_ART = Object.freeze({
${ARTS.map((a) => `  '${a.id}': ${JSON.stringify(a.cards).replace(/"/g, "'")},`).join('\n')}
});
const CARD_TACTIC_ART_BY_CARD = Object.freeze(Object.fromEntries(Object.entries(CARD_TACTIC_ART).flatMap(([id, cs]) => cs.map((c) => [c, id]))));
// 絵が届いて images/card-tactics/ に入っている物(無い物は、円盤石の絵で出す)
const CARD_TACTIC_ART_READY = Object.freeze(${JSON.stringify(READY)});
const cardTacticArtOf = (card) => (card ? CARD_TACTIC_ART_BY_CARD[card.id] || CARD_TACTIC_ART_BY_CARD[card.g] || null : null);
`;
const outs = [[path.join(DOC, 'LIST.md'), listMd()], [path.join(DOC, 'PROMPTS-1.md'), promptMd()], [path.join(DOC, 'PROMPTS-2.md'), restMd()], [PART, partSrc()]];
outs.forEach(([f, s]) => {
  if (CHECK) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== s) bad.push(`作り直し忘れ: ${path.relative(ROOT, f)}(node tools/card/tactic-art/make.js)`); } else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); }
});
if (process.argv.includes('--sheets')) console.log(JSON.stringify(SHEETS.map((s) => ({ name: s.name, cols: s.cols, arts: s.arts.map((a) => a.id) }))));
else if (bad.length) console.log(`NG 戦術カードの絵の表 ${bad.length}件\n  ${bad.join('\n  ')}`);
else console.log(`OK 戦術カードの絵: カード${cs.length}枚 → 絵${ARTS.length}(画像${SHEETS.length}枚)/ 少なくまとめると 絵${few.length}(画像${fewSheets.length}枚)`);
process.exit(bad.length ? 1 : 0);
