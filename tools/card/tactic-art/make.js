#!/usr/bin/env node
'use strict';
// 戦術カードのアイコン: 部品と組み合わせの表(icons.js)から、一覧・ぽっけへの頼み文・ゲーム側の対応表を作る。
//   node tools/card/tactic-art/make.js          … 作り直す
//   node tools/card/tactic-art/make.js --check  … 表の抜け・重なりと、作り直し忘れを見る(書かない)
const fs = require('fs'), path = require('path');
const { PARTS, RECIPES, STYLES, CUSTOM, SPARE, cards, recipeOf } = require('./icons.js');
const ROOT = path.resolve(__dirname, '../../..');
const DOC = path.join(ROOT, 'docs/progress/card-tactic-art-2026-12-22');
const PART = path.join(ROOT, 'monster-hero/src/parts/82-card-tactics-art.jsx');
const RECEIVED = 'tools/art-sources/card-tactics/received/';
const CHECK = process.argv.includes('--check');
const IMG = 'https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/';
const LOOK = ['beat-quest-armor/chest-shield-N.webp', 'beat-quest-armor/charm-horn-N.webp', 'beat-quest-armor/inst-drum-N.webp', 'disc-icons/disc-stone-base.PNG'];
const BACK = 'card-battle/l/back.jpg';
const SHEETS = [0, 1, 2].map((k) => ({ name: `tactic-icons-${k + 1}`, parts: PARTS.slice(k * 25, k * 25 + 25) }));
const prompt = (sh, first) => `スマホのカードバトルゲーム「モンスターヒーロー」の、小さなアイコンを25個まとめた画像を1枚作ってください。背景は透明(透過 PNG)です。あとで私のほうで1個ずつ切り分けて、ゲームのカードに使います。

■まず手本を開いて見る(リポジトリ aknkakykhk-maker/monhero)
- いちばん大事な手本。このゲームにもうある道具の絵:
${LOOK.map((f, i) => `  ${['木と鉄の盾', '骨と革の角笛', '木と皮と縄の太鼓', '石の円盤'][i]}: ${IMG}${f}`).join('\n')}
  見る所: 木目・縫い目・鉄のくもり・石のみがき残し。線の太さと影の付け方
- 合格の条件: 25個のどれを、この手本の4つの中に混ぜても、1つだけ浮いて見えない
${first ? '' : `- 1枚目の25個(同じ職人が作り、同じ人が描いたように見えること): https://github.com/aknkakykhk-maker/monhero/blob/main/${RECEIVED}tactic-icons-1.png\n`}${sh.parts.some((p) => /裏向き/.test(p.draw)) ? `- 裏向きのカードの裏面の色(細かい字と絵は描かず、青い空の色と白い縁だけ): ${IMG}${BACK}\n` : ''}- 開けなかったら、作り始めずにそう言う

■画像の形
- 正方形の画像1枚。できるだけ大きい寸法で(1254×1254 より大きくできるなら大きく)
- 横5個・縦5個の25個を、同じ間隔でまっすぐ並べる
- 背景は透明(透過 PNG)。白や単色で塗らない。マス目の線・枠・下の影も描かない
- 1個ずつの間を広く空ける。アイコンは、割り当ての正方形の真ん中の7割に収める。となりと絶対に重ねない・つなげない
- はね上がるかけらや火の粉も、7割の中に収める

■世界と素材
- モンスターとくらす世界の、村の職人が手で作って、長く使い込んだ道具。どこの国のゲームにもある新品の剣や盾にしない
- 素材は、石・骨・牙・革・木・縄・布・古い金属・宝石のかけら だけ
- 色は素材の色が中心で、少しくすませる。あざやかな色は、宝石・火・布など、1個に1か所まで

■描き方
- 手で描いた絵に見えること。左右ぴったり同じ形・定規で引いたような線・完ぺきな丸にしない
- 欠け・傷・縫い目・ゆがみ・すり減りを、1個ずつちがう場所に、ちがう形で入れる
- 輪郭は暗いこげ茶。太さに強弱を付ける(影の側は太く、光の側は細く、所々とぎれてもよい)
- 影は2段くらいの、はっきりした塗り分け。光は左上から。つやは、素材に合わせて変える(革はにぶく、鉄は少し、石はほとんど無し)
- 見た目の大きさをそろえる(細長い物も、割り当ての7割いっぱいに)
- 幅40pxに縮めても、何の道具か分かる、はっきりした外の形にする

■やらない事(1つでもあると使えない)
- つるつるのプラスチックやガラスのような光沢。全部に同じ形のハイライト
- 虹色、ネオンの光、まわりにぼんやり広がる光のもや、きらきらの粒や星
- 絵文字やスマホのアプリのアイコンのような、丸っこくて記号のような形
- どれも同じ太さの、ぐるりと一周する輪郭
- 意味のない細かい飾り、うずまき模様、どれにも同じ宝石やびょう
- 25個とも同じ向き・同じ構図

■何を描くか(左上から右へ、上の段から順に。1段に5個)
${sh.parts.map((p, i) => `${i + 1}. ${p.name}: ${p.draw}`).join('\n')}

■絶対に守ること(1つでも外れたら作り直す)
- 文字・数字・ロゴ・サインは、どこにも描かない
- 人物・モンスター・顔は描かない
- 順番と数を変えない(5×5の25個ちょうど)
- 見せる前に「25個あるか」「順番が合っているか」「背景が透明か」「となりと重なっていないか」「やらない事が1つも入っていないか」「手本の4つに混ぜて浮かないか」を自分で確かめて、一言そえる。外れていたら、画像ごと描き直す

■GitHubへ置く
描き直さず・縮めず・切り分けず、PNG で、リポジトリ aknkakykhk-maker/monhero の art/inbox ブランチへ追加してコミットしてください。main や、ほかのブランチへは入れない。
置き場所: ${RECEIVED}
ファイル名: ${sh.name}.png(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない)
コミットメッセージ: 素材: 戦術カードのアイコン ${sh.name}(ぽっけで作成・加工なし)
終わったら、コミットのリンクを見せる。置けなかったときだけ、ZIP にして渡す。

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。戦術カードのアイコン「${sh.name}」(25個)を置きました。
置き場所: ${RECEIVED}${sh.name}.png
コミット: (コミットのリンク)
お願い: カード部で python3 tools/card/tactic-art/split.py の確かめを通し、1個ずつに切り分けて戦術カードに入れてください。
気になる所: (形が分かりにくい物・手本と違う所があれば書く。無ければ「なし」)
---`;
const cs = cards(), bad = [], ids = new Set(PARTS.map((p) => p.id));
if (PARTS.length !== 75 || ids.size !== 75) bad.push(`部品が75個ちょうどでない(${PARTS.length}個・id ${ids.size}種)`);
cs.forEach((c) => { if (!recipeOf(c)) bad.push(`アイコンが決まっていないカード: ${c.id}`); });
const known = new Set(cs.flatMap((c) => [c.id, c.g])), seen = {};
RECIPES.forEach((r) => {
  if (!known.has(r.key)) bad.push(`知らないカード: ${r.key}`);
  if (!cs.some((c) => recipeOf(c) === r)) bad.push(`どのカードにも使わない意味: ${r.key}`);
  if (!ids.has(r.main) || (r.sub && !ids.has(r.sub))) bad.push(`読めない組み合わせ: ${r.key} = ${r.recipe}`);
  const sig = [r.main, r.mod, r.n, r.sub, r.side].join();
  if (seen[sig]) bad.push(`同じ組み合わせ: 「${seen[sig]}」と「${r.title}」(${r.recipe})`);
  seen[sig] = r.title;
});
{ const sig = [CUSTOM.main, CUSTOM.mod, CUSTOM.n, CUSTOM.sub, CUSTOM.side].join(); if (seen[sig]) bad.push(`同じ組み合わせ: 「${seen[sig]}」と「${CUSTOM.title}」`); }
const used = new Set(RECIPES.flatMap((r) => [r.main, r.sub, r.side, { '^': 'up', v: 'down', '!': 'ban' }[r.mod]]));
PARTS.forEach((p) => { if (!used.has(p.id) && !SPARE[p.id]) bad.push(`使わない部品: ${p.id}`); });
[...LOOK, BACK].forEach((f) => { if (!fs.existsSync(path.join(ROOT, 'monster-hero/images', f))) bad.push(`手本の絵が無い: ${f}`); });
const CAT = { cond: '条件', base: '基本', breeder: 'ブリーダー', monster: 'モンスター' }, SIDE = { me: '自分の印', foe: '相手の印', self: '円盤石(このモンスター)' };
const nameOf = (id) => PARTS.find((p) => p.id === id).name;
const words = (r) => [`${nameOf(r.main)}${r.n > 1 ? `を${r.n}つ` : ''}`, r.sub && `小さい${nameOf(r.sub)}`, { '^': '上向きの矢印', v: '下向きの矢印', '!': 'ばつの棒' }[r.mod], SIDE[r.side]].filter(Boolean).join(' + ');
const listMd = () => `# 戦術カードのアイコン(246枚 → ${RECIPES.length}の意味 → 部品${PARTS.length}個 = 画像${SHEETS.length}枚)

<!-- tools/card/tactic-art/icons.js から作っている。作り直し: node tools/card/tactic-art/make.js -->

- ぽっけに描いてもらうのは部品${PARTS.length}個だけ。意味は部品の組み合わせで作る。同じ組み合わせは1つも無い(\`make.js --check\` が見る)
- 逆の意味: 多い = 上向きの矢じり(緑の石) / 少ない = 下向きの矢じり(紫の石)。自分 = 青い旗 / 相手 = 角のある赤いかぶと / このモンスター = ゲームの円盤石。しない・無くす = ばつの棒
- 色だけに頼らず、形もちがう。段の数字は、今までどおり枠が出す

## 意味の一覧

| 種類 | 意味 | カード | 組み合わせ |
| --- | --- | --- | --- |
${RECIPES.map((r) => { const mine = cs.filter((c) => recipeOf(c) === r); return `| ${CAT[mine[0].cat]} | ${r.title} | ${mine.length}枚 | ${words(r)} |`; }).join('\n')}

## デッキ登録の「戦い方」

| 戦い方 | アイコン | 組み合わせ |
| --- | --- | --- |
| どんどん攻める | 攻め型と同じ | ${words(RECIPES.find((r) => r.key === 'tAttack'))} |
| 守りを固める | 守り型と同じ | ${words(RECIPES.find((r) => r.key === 'tGuard'))} |
| ためて大技 | 溜め型と同じ | ${words(RECIPES.find((r) => r.key === 'tSave'))} |
| 相手を崩す | 崩し型と同じ | ${words(RECIPES.find((r) => r.key === 'tDisrupt'))} |
| 自分で細かく決める | ここだけの物(札に小刀で刻む) | ${words(CUSTOM)} |

「もし・なら」の組み合わせ(20個)は、新しいアイコンを決めない。その組の条件カードと行動カードのアイコンを並べる。

## 部品の一覧

${SHEETS.map((s) => `### ${s.name}\n\n${s.parts.map((p, i) => `${i + 1}. ${p.name}(\`${p.id}\`・${RECIPES.filter((r) => [r.main, r.sub, r.side, { '^': 'up', v: 'down', '!': 'ban' }[r.mod]].includes(p.id)).length}の意味に使う)`).join('\n')}`).join('\n\n')}
`;
const block = (s, first) => `\`\`\`\n${prompt(s, first)}\n\`\`\``;
const p1 = () => `# 戦術カードのアイコン 第1便(1枚・25個)

<!-- tools/card/tactic-art/icons.js から作っている。作り直し: node tools/card/tactic-art/make.js -->

社長へ: ぽっけの新しい会話に、囲みの中をそのまま貼ってください(絵の添付は要りません)。
前に渡した頼み文(場面の絵の2枚・1つ前のアイコンの文)は使わず、これに差し替えてください。この1枚の質を見てから、残りの2枚を頼みます。

${block(SHEETS[0], true)}
`;
const p2 = () => `# 戦術カードのアイコン 残り2枚(50個)

<!-- tools/card/tactic-art/icons.js から作っている。作り直し: node tools/card/tactic-art/make.js -->

**まだ渡さない。** 第1便の質を見て、頼み方を直してから渡します。

${SHEETS.slice(1).map((s) => `## ${s.name}\n\n${block(s, false)}`).join('\n\n')}
`;
const READY = ['icons.webp', ...PARTS.filter((p) => !SPARE[p.id]).map((p) => `l/${p.id}.webp`)].every((f) => fs.existsSync(path.join(ROOT, 'monster-hero/images/card-tactics', f)));
const partSrc = () => `// ===== 戦術カードのアイコンの対応表 =====
// tools/card/tactic-art/icons.js から作っている(手で直さない)。作り直し: node tools/card/tactic-art/make.js
//   部品は、1つの絵(10×8)に並べた順。絵の場所は、画像が入っている時だけここへ書かれる(無い絵を読みに行かない)
//   組み合わせ: [主役, 印(^ 上 / v 下 / ! 禁止), 数, 小さく添える部品, だれの(me 自分 / foe 相手 / self このモンスター)]
const CARD_TACTIC_ICON_PARTS = Object.freeze(${JSON.stringify(PARTS.map((p) => p.id)).replace(/"/g, "'")});
const CARD_TACTIC_ICON_READY = ${READY}; // ぽっけのアイコンが全部そろって、画像が入っているか
const CARD_TACTIC_ICON_SHEET = ${READY ? "'images/card-tactics/icons.webp'" : "''"}; // 一覧用の1つの絵
const CARD_TACTIC_ICON_BIG = Object.freeze({${READY ? `\n${PARTS.filter((p) => !SPARE[p.id]).map((p) => `  ${p.id}: 'images/card-tactics/l/${p.id}.webp',`).join('\n')}\n` : ''}}); // 大きく見せる時の、部品ごとの絵
const CARD_TACTIC_ICONS = Object.freeze({
${RECIPES.map((r) => `  '${r.key}': ${JSON.stringify([r.main, r.mod, r.n, r.sub, r.side]).replace(/"/g, "'")}, // ${r.title}`).join('\n')}
});
// デッキ登録の「戦い方」のアイコン。同じ意味の基本カードと同じ絵
const CARD_TACTIC_STYLE_ICONS = Object.freeze({
${Object.entries(STYLES).map(([k, v]) => { const r = Array.isArray(v) ? CUSTOM : RECIPES.find((x) => x.key === v); /* 上下の矢じりは付けない: 小さいと木に見える。剣・盾・火の鉢・槌だけで見分けられる */ return `  ${k}: ${JSON.stringify([r.main, '', r.n, r.sub, r.side]).replace(/"/g, "'")}, // ${r.title}`; }).join('\n')}
});
const cardTacticIconOf = (card) => (card ? CARD_TACTIC_ICONS[card.id] || CARD_TACTIC_ICONS[card.g] || null : null);
`;
[[path.join(DOC, 'LIST.md'), listMd()], [path.join(DOC, 'PROMPTS-1.md'), p1()], [path.join(DOC, 'PROMPTS-2.md'), p2()], [PART, partSrc()]].forEach(([f, s]) => {
  if (CHECK) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== s) bad.push(`作り直し忘れ: ${path.relative(ROOT, f)}(node tools/card/tactic-art/make.js)`); } else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); }
});
if (process.argv.includes('--sheets')) console.log(JSON.stringify(SHEETS.map((s) => ({ name: s.name, parts: s.parts.map((p) => p.id), spare: s.parts.filter((p) => SPARE[p.id]).map((p) => p.id) }))));
else if (bad.length) console.log(`NG 戦術カードのアイコンの表 ${bad.length}件\n  ${bad.join('\n  ')}`);
else console.log(`OK 戦術カードのアイコン: カード${cs.length}枚 → 意味${RECIPES.length} → 部品${PARTS.length}個(画像${SHEETS.length}枚)・同じ組み合わせ 0`);
process.exit(bad.length ? 1 : 0);
