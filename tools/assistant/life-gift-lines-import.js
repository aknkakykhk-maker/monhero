// 道具を贈ったときの台詞(コトバ・ツムギ)を data/assistants.js へ取り込む(2026-11-08 オクリモノ・lines/ORDER-GIFT.md)
//   node tools/assistant/life-gift-lines-import.js          取り込む(ASSISTANT_LIFE_GIFT_LINES・ASSISTANT_LIFE_GIFT_HINT_LINES の1行を書き直す)
//   node tools/assistant/life-gift-lines-import.js --check  書き直さずに、ファイルと assistants.js がそろっているかだけ見る
// 読むファイル: docs/progress/assistant-peer/lines/kotoba-gift.txt・tsumugi-gift.txt・kotoba-solo.txt・tsumugi-solo.txt(無いものは飛ばす)
//   solo <人> item=<key> like=… | <表情> <セリフ>  … 助手1人に贈ったとき(2026-11-08 社長 SOLO-GIFT-PLAN.md。10種類+1人用4種類。{c} は使わない)
//   gift <人> item=<key> like=<like|mid|bad> | <表情> <セリフ>   … 好みの表(ASSISTANT_LIFE_GIFT_LIKES)と合わない行は取り込まない(NG で知らせる)
//   hint <人> item=<key> | <表情> <セリフ>                       … 好きな物だけ(道具も家具も)
//   furn <人> item=<家具> like=… | <表情> <セリフ> … 家具をもらったとき(2026-11-08 段階B)
//   furnuse <人> item=<家具> | <ひとこと>          … 好きな家具を置いた部屋にいるときの吹き出し(段階C・表情なし・20字まで)
//   visitfurn <来た人> <部屋の主> item=<家具> | <人> <表情> <セリフ> | …  … 遊びに来た助手が部屋の主の家具に触れる2〜3行(段階C)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const DATA = path.join(root, 'monster-hero/data/assistants.js');
const FILES = ['kotoba-gift.txt', 'tsumugi-gift.txt', 'kotoba-solo.txt', 'tsumugi-solo.txt'].map(f => path.join(root, 'docs/progress/assistant-peer/lines', f)).filter(f => fs.existsSync(f));
const EXPR = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
const src = fs.readFileSync(DATA, 'utf8');
const ctx = vm.createContext({});
vm.runInContext(src.slice(src.indexOf('const ASSISTANT_LIFE_GIFTS = '), src.indexOf('// 好みで変わる量')), ctx);
{ const i = src.indexOf('const ASSISTANT_LIFE_FURNITURE = '); vm.runInContext(src.slice(i, src.indexOf('\n]);', i) + 4), ctx); } // 家具の一覧は仲良し度の表の前にある
vm.runInContext(src.slice(src.indexOf('const ASSISTANT_LIFE_FURN_LIKES = '), src.indexOf('const ASSISTANT_LIFE_FURN_PLAYER')), ctx);
vm.runInContext(src.slice(src.indexOf('const ASSISTANT_LIFE_SOLO_GIFTS = '), src.indexOf('// 1人に贈れる回数')), ctx);
const GIFTS = vm.runInContext('ASSISTANT_LIFE_GIFTS', ctx), LIKES = vm.runInContext('ASSISTANT_LIFE_GIFT_LIKES', ctx);
const SOLOS = vm.runInContext('ASSISTANT_LIFE_SOLO_GIFTS', ctx), SLIKES = vm.runInContext('ASSISTANT_LIFE_SOLO_LIKES', ctx);
const skeys = new Set(SOLOS.map(g => g.key));
const FURNS = vm.runInContext('ASSISTANT_LIFE_FURNITURE', ctx), FLIKES = vm.runInContext('ASSISTANT_LIFE_FURN_LIKES', ctx);
const fkeys = new Set(FURNS.map(f => f.key));
const likeOf = (who, key) => { const t = fkeys.has(key) ? FLIKES[who] : skeys.has(key) ? SLIKES[who] : LIKES[who]; return t.like.includes(key) ? 'like' : t.bad.includes(key) ? 'bad' : 'mid'; };
const keys = new Set(GIFTS.map(g => g.key));
const lines = {}, hints = {}, furn = {}, solo = {}, furnuse = {}, visitfurn = [], ng = [];
for (const f of FILES) {
  fs.readFileSync(f, 'utf8').split('\n').forEach((raw, i) => {
    const l = raw.trim();
    // 段階C(2026-11-08 社長 ❶A ❷A)
    const mu = l.match(/^furnuse (\w+) item=(\w+) \| (.+)$/);
    if (mu) {
      const [, who, key, t] = mu, at = `${path.basename(f)}:${i + 1}`;
      if (!FLIKES[who] || !fkeys.has(key)) { ng.push(`${at} 知らない助手か家具`); return; }
      if (likeOf(who, key) !== 'like') { ng.push(`${at} 好きな家具ではない`); return; }
      if (t.trim().length > 20) { ng.push(`${at} 20字超え`); return; }
      (furnuse[who] = furnuse[who] || {})[key] = t.trim();
      return;
    }
    const mv = l.match(/^visitfurn (\w+) (\w+) item=(\w+) \| (.+)$/);
    if (mv) {
      const [, guest, host, key, rest] = mv, at = `${path.basename(f)}:${i + 1}`;
      if (!FLIKES[guest] || !FLIKES[host] || guest === host || !fkeys.has(key)) { ng.push(`${at} 知らない助手か家具`); return; }
      const segs = rest.split(' | ').map(x => { const mm = x.trim().match(/^(\w+) (\w+) (.+)$/); return mm ? { who: mm[1], e: mm[2], t: mm[3] } : null; });
      if (segs.some(x => !x) || segs.length < 2 || segs.length > 3 || segs.some(x => x.who !== guest && x.who !== host)) { ng.push(`${at} 形が違う`); return; }
      if (segs.some(x => !EXPR.includes(x.e))) { ng.push(`${at} 表情`); return; }
      if (segs.some(x => x.t.length > 60 || /ブリーダー|(この|あの|その)子(?![供ど])/.test(x.t))) { ng.push(`${at} 60字超えか「ブリーダー」「子」`); return; }
      visitfurn.push({ guest, host, item: key, lines: segs });
      return;
    }
    const m = l.match(/^(gift|hint|furn|solo) (\w+) item=(\w+)(?: like=(\w+))? \| (.+)$/);
    if (!m) return;
    const [, kind, who, key, like, rest] = m;
    const at = `${path.basename(f)}:${i + 1}`;
    if (!LIKES[who] || !(keys.has(key) || fkeys.has(key) || skeys.has(key)) || (kind === 'gift' && !keys.has(key)) || (kind === 'furn' && !fkeys.has(key)) || (kind === 'solo' && !keys.has(key) && !skeys.has(key))) { ng.push(`${at} 知らない助手か道具・家具`); return; }
    if (kind === 'solo' && /\{c\}/.test(rest)) { ng.push(`${at} 1人に贈る台詞に {c}(相手)がある`); return; }
    // 1行に「| 表情 セリフ」が1つ(gift・hint)か2つまで(furn)
    const segs = rest.split(' | ').map(x => { const mm = x.trim().match(/^(\w+) (.+)$/); return mm ? { e: mm[1], t: mm[2] } : null; });
    if (segs.some(x => !x) || segs.length > (kind === 'furn' ? 2 : 1)) { ng.push(`${at} 形が違う`); return; }
    if (segs.some(x => !EXPR.includes(x.e))) { ng.push(`${at} 表情`); return; }
    if (segs.some(x => x.t.length > 60 || /ブリーダー|(この|あの|その)子(?![供ど])/.test(x.t))) { ng.push(`${at} 60字超えか「ブリーダー」「子」`); return; }
    if (kind === 'gift' || kind === 'furn' || kind === 'solo') {
      if (like !== likeOf(who, key)) { ng.push(`${at} 好みが表と違う(${like}・表は ${likeOf(who, key)})`); return; }
      if (kind === 'gift') ((lines[who] = lines[who] || {})[key] = lines[who][key] || []).push({ like, ...segs[0] });
      else if (kind === 'solo') ((solo[who] = solo[who] || {})[key] = solo[who][key] || []).push({ like, ...segs[0] });
      else ((furn[who] = furn[who] || {})[key] = furn[who][key] || []).push({ like, lines: segs });
    } else {
      if (likeOf(who, key) !== 'like') { ng.push(`${at} 好きな物ではない`); return; }
      (hints[who] = hints[who] || {})[key] = segs[0];
    }
  });
}
const sortObj = (o) => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
const lineL = `const ASSISTANT_LIFE_GIFT_LINES = Object.freeze(${JSON.stringify(sortObj(lines))});`;
const lineH = `const ASSISTANT_LIFE_GIFT_HINT_LINES = Object.freeze(${JSON.stringify(sortObj(hints))});`;
const lineF = `const ASSISTANT_LIFE_FURN_LINES = Object.freeze(${JSON.stringify(sortObj(furn))});`;
const reF = /^const ASSISTANT_LIFE_FURN_LINES = Object\.freeze\(.*\);$/m;
const lineS = `const ASSISTANT_LIFE_SOLO_LINES = Object.freeze(${JSON.stringify(sortObj(solo))});`;
const reS = /^const ASSISTANT_LIFE_SOLO_LINES = Object\.freeze\(.*\);$/m;
const lineU = `const ASSISTANT_LIFE_FURNUSE_LINES = Object.freeze(${JSON.stringify(sortObj(furnuse))});`;
const reU = /^const ASSISTANT_LIFE_FURNUSE_LINES = Object\.freeze\(.*\);$/m;
const lineV = `const ASSISTANT_LIFE_VISITFURN_LINES = Object.freeze(${JSON.stringify(visitfurn)});`;
const reV = /^const ASSISTANT_LIFE_VISITFURN_LINES = Object\.freeze\(.*\);$/m;
const reL = /^const ASSISTANT_LIFE_GIFT_LINES = Object\.freeze\(.*\);$/m, reH = /^const ASSISTANT_LIFE_GIFT_HINT_LINES = Object\.freeze\(.*\);$/m;
const n = Object.values(lines).reduce((s, o) => s + Object.values(o).reduce((a, b) => a + b.length, 0), 0);
const nh = Object.values(hints).reduce((s, o) => s + Object.keys(o).length, 0);
const nf = Object.values(furn).reduce((s, o) => s + Object.values(o).reduce((a, b) => a + b.length, 0), 0);
const ns = Object.values(solo).reduce((s, o) => s + Object.values(o).reduce((a, b) => a + b.length, 0), 0);
const nu = Object.values(furnuse).reduce((s, o) => s + Object.keys(o).length, 0);
console.log(`gift ${n}本(${Object.keys(lines).join(' ')})・hint ${nh}本・furn ${nf}本・solo ${ns}本・furnuse ${nu}本・visitfurn ${visitfurn.length}本 ・ 取り込まなかった行 ${ng.length}`);
ng.forEach(x => console.log(`NG: ${x}`));
if (process.argv.includes('--check')) {
  const same = (src.match(reL) || [''])[0] === lineL && (src.match(reH) || [''])[0] === lineH && (src.match(reF) || [''])[0] === lineF && (src.match(reS) || [''])[0] === lineS && (src.match(reU) || [''])[0] === lineU && (src.match(reV) || [''])[0] === lineV;
  console.log(same && !ng.length ? 'OK: 台詞ファイルと assistants.js がそろっている' : 'NG: 台詞ファイルと assistants.js がずれている(取り込み直す)');
  process.exit(same && !ng.length ? 0 : 1);
}
// 段階Cの2行は、まだ無ければ家具の台詞の行のすぐ下に足す
let out = src.replace(reL, lineL).replace(reH, lineH).replace(reF, lineF).replace(reS, lineS);
out = reU.test(out) ? out.replace(reU, lineU) : out.replace(lineF, `${lineF}\n// 好きな家具を置いた部屋にいるときの吹き出し(段階C・2026-11-08 社長 ❶A。ツムギ)。{ [助手]: { [家具]: ひとこと } }\n${lineU}`);
out = reV.test(out) ? out.replace(reV, lineV) : out.replace(lineU, `${lineU}\n// 遊びに来た助手が部屋の主の家具に触れる掛け合い(段階C・2026-11-08 社長 ❷A。ツムギ)。[{ guest, host, item, lines: [{ who, e, t }] }]\n${lineV}`);
fs.writeFileSync(DATA, out);
console.log('assistants.js を書き直しました');
