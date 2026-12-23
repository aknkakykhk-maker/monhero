// 助手の部屋で助手を押した時のひとこと(56-assistant-life-poke.jsx)の決まりを見張る。
//   本数・表情・長さ・口調・言ってはいけない言葉・続けて同じ文が出ないこと・保存も通信もしないこと
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..');
const src = fs.readFileSync(path.join(root, 'monster-hero/src/parts/56-assistant-life-poke.jsx'), 'utf8');
const head = src.slice(0, src.indexOf('// 部屋で使う口'));
const { L, pick, last } = new Function(`${head}\nreturn { L: ASSISTANT_LIFE_POKE_LINES, pick: assistantLifePokePick, last: assistantLifePokeLast };`)();
const ng = []; const check = (name, ok, more = '') => { if (!ok) ng.push(name); console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok ? '' : ` — ${more}`}`); };
const IDS = ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'], KINDS = ['day', 'night', 'sleep', 'more'];
const FACES = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
const all = IDS.flatMap(id => KINDS.flatMap(k => ((L[id] || {})[k] || []).map(([e, t]) => ({ id, k, e, t }))));
const bad = (f) => all.filter(f).map(x => `${x.id}/${x.k}「${x.t}」`).join(' ');
const none = (name, f) => { const b = bad(f); check(name, !b, b); };
check('8人とも、4つの場面に2本以上・合わせて10〜12本', IDS.every(id => KINDS.every(k => L[id] && L[id][k] && L[id][k].length >= 2) && all.filter(x => x.id === id).length >= 10 && all.filter(x => x.id === id).length <= 12));
none('表情は今ある8つだけ', x => !FACES.includes(x.e));
none('短いひとこと(22字まで)', x => [...x.t.replace('{name}', 'ブリーダー')].length > 22);
check('同じ文が2つ無い', new Set(all.map(x => x.t)).size === all.length);
// 口調(正本は data/assistants.js と docs/progress/assistant-peer/VOICE.md)
none('みゅあ: じゃん→ぢゃん・まじ→まぢ・自分を名前で呼ばない', x => x.id === 'mua' && /じゃん|まじ|みゅあ|私|俺/.test(x.t));
none('きき: くずすのは です→でつ・ます→まつ だけ', x => x.id === 'kiki' && /まつた|まつせん|まつしょう|でつた|でつしょう|だよ|だね|してよ|きき/.test(x.t));
none('ももすけ: 自分は「もも」', x => x.id === 'momosuke' && /私|あたし|俺/.test(x.t));
none('ドラ: 関西弁・ほかの一人称を使わない', x => x.id === 'dra' && /ほんま|やで|やな|へん|とる|なんよ|んよ|俺|僕/.test(x.t));
none('あつ: 文の終わりは 笑 か記号', x => x.id === 'atsu' && !/[笑！？…]$/.test(x.t));
none('きゅうこ・えるびん: 笑 と w を1つの文に両方付けない', x => /笑/.test(x.t) && /w/.test(x.t));
none('ソラシド: w を使わない・一人称を書かない(仲良し度で変わる)', x => x.id === 'sorashido' && /w|俺|自分|ぜ・|だぜ/.test(x.t));
none('遊ぶ人の性別・モンスターを「子」・恋人の意味の言葉が無い', x => /お兄|お姉|兄ちゃん|姉ちゃん|彼氏|彼女|旦那|奥さん|この子|その子|デート|付き合|愛して/.test(x.t));
none('仲良し度やごほうびがもらえるように読めない', x => /仲良し度|ごほうび|ダイヤ|チケット/.test(x.t));
none('寝言は「…」か「・・・」で始まる(起きない)', x => x.k === 'sleep' && !/^(…|・・・)/.test(x.t));
// 続けて同じ文を言わない(乱数がいつも同じでも)
let same = 0; for (const id of IDS) for (const k of KINDS) { last.clear(); let p = null; for (let i = 0; i < 40; i++) { const x = pick(id, k, i % 2 ? Math.random : () => 0); if (p === x.t) same++; p = x.t; } }
check('続けて同じ文が出ない', same === 0, `${same}回`);
check('保存も通信もしない', !/storeSet|localStorage|fetch\(|bond|Bond|supabase/.test(src.replace(/^\s*\/\/.*$/gm, '')));
console.log(ng.length ? `\nNG: ${ng.length} 件` : '\nすべてOK'); process.exit(ng.length ? 1 : 0);
