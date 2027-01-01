// ── ビートクエスト: 武器の熟練(保存・熟練値・Lv.) ── 中身の表は 39-beat-quest-jukuren-kinds.jsx・戦いの中の働きは -fight.jsx・画面は -ui.jsx
//   モンスター1体 × 武器の種類ごとに育つ。武器のランク・レア度・強化は見ない。上限なし(社長 r1226-816・818・831・833・834)
//   保存: mh_beat_quest_open_jukuren_v1(新しいキー・データ1〜3ごと)。経験値と同じ1回のまとめ書きに入れる(二重に入らない・片方だけ消えない)
//     { v:1, exp:{ '<隊員の鍵>':{ '<武器の種類>':合計の熟練値 } }, won:{ '<隊員の鍵>':{ '<武器の種類>':勝った試練のいちばん上の Lv.(30・50・100) } } }
//     Lv. は保存しない(合計から毎回出す)。壊れた値は0。知らない種類・知らない項目は、消さずに書き戻す。読めない・この版より新しい時は使わず、書かない
const BEAT_QUEST_JUKUREN_ON = false; // 公開の印(社長の合図まで切)。切の間は、保存を読まない・書かない・戦いの数字も画面も変えない
const beatQuestJukurenOn = () => BEAT_QUEST_JUKUREN_ON === true;
const BEAT_QUEST_JUKUREN_KEY = 'mh_beat_quest_open_jukuren_v1';
if (BEAT_QUEST_JUKUREN_ON && typeof BEAT_QUEST_SLOT_PRIVATE !== 'undefined') BEAT_QUEST_SLOT_PRIVATE.add(BEAT_QUEST_JUKUREN_KEY); // 印を入れる時は、tools/mode/lib/beat-quest-slots.js の名簿と tools/boot/saved-value-lock.json にも足す

// 熟練で強くなった分を、敵には足さない(社長 r1226-853「敵は強くしなくていいよ」)

// ── 熟練値 ── 1戦に入る量 = 敵の分 ×(持っているだけで0.5 + その種類の技1回ごとに0.25 × 成績)。負けは4割
const BEAT_QUEST_JUKUREN_GAIN = Object.freeze({
  foe: (lv, boss) => (20 + 4 * lv) * (boss ? 2 : 1), hold: 0.5, use: 0.25, useMax: 8, lose: 0.4,
  rate: Object.freeze([[0.95, 1.5], [0.8, 1.2], [0.6, 1], [0, 0.7]]), auto: 1, // 演奏の成績の上乗せ。オートは上乗せなし
  sim: Object.freeze({ minion: 2, boss: 4 }), // 戦いを1回ずつ回さない遊び(ビートラッシュ・ビートアタック・山場だけの再戦の道中)で使ったとみなす技の数
});
// 熟練の技の名前(1行 = 武器の種類と、技ランク1〜5)。社長が見るまで仮。決まり: その種族とその武器が見える・9字まで・ほかの技と同じ名前を使わない(tools/mode/beat-quest-jukuren-names-check.js が見る)。表に無い種族は「刀の技 ランク1」の形で出す
const BEAT_QUEST_JUKUREN_NAMES = Object.freeze(Object.fromEntries(Object.entries({
  Mocchi: `stick ばちでもちもち|ぽんぽこ腹太鼓|おもち太鼓合戦|花見やぐら太鼓|天下もち祭り太鼓
hammer もちこづちポン|よもぎもち槌打ち|まわる大槌もち|もち蔵やぶり槌|満月もちつき大槌
bell もちもち風鈴|すずなりだんご|かしわもち鈴踊り|桜の鈴しぐれ|春いちばんの大鈴
gauntlet 手甲でもちっ|あんこ入り手甲|手甲で重ねもち|もち俵かつぎ手甲|福もち大手甲打ち
axe まき割りモッチ|ころがりもち斧|かきもち割り斧|桜のきこり斧|鬼もち大斧落とし
sword もち切り剣さばき|ひしもち重ね剣|さくら剣ぐるり|ほっぺを守る剣|花まるもち剣法
chakram まるもち投げ輪|もちドーナツ輪|きなこの輪まわし|花かんむりの輪|お日さまもち輪
flute もち笛ぴいひょろ|ほっぺでふく笛|つくしんぼ草笛|お花見だんご笛|春をよぶもち笛
spear もちさし一本槍|三色だんご槍|たけのこもち槍|いの一番もち槍|春らんまん大槍
greatsword もちのばし大剣|はらぺこ大剣|米だわら割り大剣|もち底力の大剣|千石もち大剣落とし
cannon あんこだま砲|いちご大福砲|桜前線大砲|おしくらもち砲|もちまき大砲
knuckle まるめもち拳|草もちげんこつ|すあまの二つ拳|大福げんこつ|もち千発こぶし`,
  Tiger: `claw 霜裂き爪|うずく狼爪|月裂き爪|青雷連爪|狼王氷爪
katana 狼の初太刀|返し牙の太刀|霜走り居合|遠雷抜刀|氷狼一刀
spear 角槍突き|雪割り槍|群れ先駆け槍|雷光一番槍|双角雷槍
chakram 霜ふる輪|尾はじき輪|凍月輪|雷雲輪|月追い狼輪
dagger 牙隠しの短剣|短剣牙研ぎ|つらら短剣|狼の懐刀|稲妻牙の短剣
sword 遠駆けの狼剣|子狼を守る剣|吹雪払い剣|雷まとう剣|群れ長の剣
greatsword 飢えた大剣|手負い狼の大剣|雪原断ち大剣|落雷大剣|一匹狼の大剣
gauntlet 冬毛手甲当て|角受け手甲|凍土割り手甲|雷はじく手甲|狼砦の手甲
scythe 草むらの狼鎌|獲物追いの鎌|新月刈り鎌|氷雨の大鎌|月噛み大鎌
axe 牙折り斧|骨かみ斧|流氷割り斧|雷鳴落とし斧|群狼大斧
bell 雪狼の鈴|毛皮でくるむ鈴|霜夜の遠吠え鈴|月夜の群れ鈴|夜明けの狼鈴
knuckle 霜の拳|噛みつく拳|角突き拳|迅雷の拳|吼える狼拳
flag 狼旗あげ|雪原なびく旗|雷紋の旗|群れ束ねる旗|遠吠えの大旗`,
  Suezo: `whip ベロ鞭ぺちん|だまし目の鞭|仕返しベロ鞭|上目づかいの鞭|千里眼の大鞭
tome 三行であきる本|ベロでめくる本|目で読む魔導書|目玉文字の魔導書|全部見ぬく魔導書
staff 目玉のせた杖|ベロ巻き杖回し|色めがねの杖|七色ひとみの杖|大目玉の魔杖
baton 流し目タクト|ベロふりタクト|ひいき目タクト|目玉かがやく指揮|一つ目マエストロ
flute ベロ笛ぷーぷー|横目でふく横笛|しっぽでふく笛|うるうる目玉笛|目玉おどる笛
bell ベロ鈴ちりん|まばたきの鈴|半目でゆらす鈴|夢見る目玉の鈴|一晩中見てる鈴
fan ベロあおぎの扇|目移りの扇|しっぽ風の扇|よそ見させる扇|一つ目大うちわ
spear ベロ槍ちょんちょん|目のつけどころ槍|抜け目ない槍|目から火が出る槍|一番乗りベロ槍
dagger ぺろり短剣|目ざとい短剣|ウインク短剣|目にしみる短剣|二枚舌の短剣
chakram 目玉まわしの輪|ベロの輪まわし|しっぽ投げの輪|片目でねらう輪|目が回る大車輪
sword ベロでにぎる剣|白目むき剣ふり|目を光らせる剣|お目付け役の剣|目玉英雄の剣
hammer 目から星の槌|ベロふり大槌|目玉焼きの大槌|お目玉の大槌|空から目玉大槌
cannon 目薬砲|まつげ砲|にらみの大砲|目が飛び出る砲|目玉流星砲
mirror 目玉うつし鏡|あっかんべー鏡|鏡でものまね目|にらめっこ鏡|百の目玉の鏡`,
}).map(([sp, l]) => [sp, Object.freeze(Object.fromEntries(l.split('\n').map((x) => { const at = x.indexOf(' '); return [x.slice(0, at), Object.freeze(x.slice(at + 1).split('|'))]; })))])));
const BEAT_QUEST_JUKUREN_MAX = 1e9, BEAT_QUEST_JUKUREN_TRIALS = Object.freeze([30, 50, 100]);
const beatQuestJukurenRate = (q) => BEAT_QUEST_JUKUREN_GAIN.rate.find(([at]) => q + 1e-9 >= at)?.[1] ?? 0.7;
const beatQuestJukurenAmount = ({ lv, boss = false, uses = [], win = true, up = 0 }) => {
  const G = BEAT_QUEST_JUKUREN_GAIN, n = uses.slice(0, G.useMax).reduce((a, x) => a + x, 0);
  return Math.max(0, Math.round(G.foe(Math.max(1, Number(lv) || 1), boss) * (G.hold + G.use * n) * (1 + up) * (win ? 1 : G.lose)));
};
const beatQuestJukurenNeed = (lv) => Math.round(40 + 6 * Math.pow(lv, 1.9)); // その Lv. から次の Lv. に要る量
// 合計の熟練値 → { lv, into … その Lv. に入ってからの分, need … 次の Lv. に要る量 }
const beatQuestJukurenAt = (total) => {
  let lv = 1, into = Number.isFinite(total) && total > 0 ? Math.min(BEAT_QUEST_JUKUREN_MAX, Math.floor(total)) : 0, need = beatQuestJukurenNeed(1);
  while (into >= need) { into -= need; lv++; need = beatQuestJukurenNeed(lv); }
  return { lv, into, need };
};
const beatQuestJukurenTotal = (lv) => { let n = 0; for (let l = 1; l < lv; l++) n += beatQuestJukurenNeed(l); return n; }; // その Lv. になる合計

// ── 30個の並び ── kind … 'toku' 特性 / 'nou' 能力(いつも効く) / 'waza' 技 / 'sodachi' 育ち。trial … 節目の試練に勝つと覚える
const BEAT_QUEST_JUKUREN_STAT = Object.freeze({ atk: '攻撃', def: '防御', hp: 'ライフ', spd: '素早さ' });
const BEAT_QUEST_JUKUREN_STAT_LV = Object.freeze([3, 20, 37]), BEAT_QUEST_JUKUREN_TECH_LV = Object.freeze([5, 15, 30, 50, 100]);
const BEAT_QUEST_JUKUREN_ROWS = {};
const beatQuestJukurenRows = (form) => {
  const K = Object.hasOwn(BEAT_QUEST_JUKUREN_KINDS, form) ? BEAT_QUEST_JUKUREN_KINDS[form] : null; if (!K) return [];
  if (BEAT_QUEST_JUKUREN_ROWS[form]) return BEAT_QUEST_JUKUREN_ROWS[form];
  const sys = { '': 'toku', s: 'toku', w: 'waza', g: 'sodachi' }, order = (x) => (x.rank ? 0 : x.all ? 1 : 2);
  const rows = [...K.list.map(([lv, name, say, mark = '', v = null]) => ({ lv, name, say, sys: sys[mark], ...(mark === 's' ? { trial: true } : {}), ...(v ? { v } : {}) })),
    ...K.stat.map(([id, v], i) => ({ lv: BEAT_QUEST_JUKUREN_STAT_LV[i], sys: 'nou', name: `${BEAT_QUEST_JUKUREN_STAT[id]} +${v}`, stat: [id, v] })),
    ...K.ranks.map((_, i) => ({ lv: BEAT_QUEST_JUKUREN_TECH_LV[i], sys: 'waza', rank: i + 1, ...(i >= 2 ? { trial: true } : {}) })),
    { lv: 30, sys: 'sodachi', name: '技の極め', say: '熟練の技：どの武器でも使える', trial: true, all: true }].sort((a, b) => a.lv - b.lv || order(a) - order(b));
  return (BEAT_QUEST_JUKUREN_ROWS[form] = Object.freeze(rows.map((x) => Object.freeze(x))));
};
// いつも効く分の合計 { atk, def, hp, spd }
const beatQuestJukurenStats = (form, lv) => { const o = { atk: 0, def: 0, hp: 0, spd: 0 }; for (const x of beatQuestJukurenRows(form)) if (x.stat && x.lv <= lv) o[x.stat[0]] += x.stat[1]; return o; };
// 熟練の技。威力は熟練Lv. だけで伸びる(Lv.100 で止まる。武器の強化・重ね・ランクは見ない)
const beatQuestJukurenGrow = (lv) => 1 + 0.11 * Math.sqrt(Math.max(0, Math.min(100, lv)));
const beatQuestJukurenTech = (sp, form, rank, lv = BEAT_QUEST_JUKUREN_TECH_LV[rank - 1]) => {
  const K = BEAT_QUEST_JUKUREN_KINDS[form], [base, guts, v, e = 0] = K.ranks[rank - 1], names = (BEAT_QUEST_JUKUREN_NAMES[sp] || {})[form];
  return { name: (names && names[rank - 1]) || `${K.name}の技 ランク${rank}`, rank, power: Math.round(base * beatQuestJukurenGrow(lv)), guts, v, e, say: K.fx(v, e) };
};
// その行を覚えているか。節目の行は、Lv. が届いて、その Lv. の試練に勝ってから
const beatQuestJukurenHas = (row, lv, won) => lv >= row.lv && (!row.trial || won >= row.lv);

// ── 保存の形 ──
const BEAT_QUEST_JUKUREN_FORM = /^[a-z]{2,16}$/;
const beatQuestJukurenNum = (v) => (Number.isFinite(v) && v > 0 && v <= BEAT_QUEST_JUKUREN_MAX ? Math.floor(v) : 0);
const beatQuestJukurenBox = (raw, read) => Object.fromEntries(Object.entries(beatQuestArmBox(raw) ? raw : {}).filter(([k, x]) => k && k !== '__proto__' && beatQuestArmBox(x)).map(([k, x]) => [k, Object.fromEntries(Object.entries(x).filter(([f, v]) => BEAT_QUEST_JUKUREN_FORM.test(f) && read(v)).map(([f, v]) => [f, read(v)]))]).filter(([, x]) => Object.keys(x).length));
const beatQuestNormalizeJukuren = (raw) => { const r = beatQuestArmBox(raw) ? raw : {}; return { exp: beatQuestJukurenBox(r.exp, beatQuestJukurenNum), won: beatQuestJukurenBox(r.won, (v) => (BEAT_QUEST_JUKUREN_TRIALS.includes(v) ? v : 0)), raw: r }; };
const beatQuestJukurenState = (raw, readOk = true) => { const none = raw === null || raw === undefined, ok = readOk === true && (none || (beatQuestArmBox(raw) && raw.v === 1)); return { jukurenOk: ok, jukuren: beatQuestNormalizeJukuren(ok ? raw : null) }; };
const beatQuestJukurenMerge = (raw, now) => { const r = beatQuestArmBox(raw) ? raw : {}; return { ...r, ...Object.fromEntries(Object.entries(now).map(([k, x]) => [k, { ...(Object.hasOwn(r, k) && beatQuestArmBox(r[k]) ? r[k] : {}), ...x }])) }; };
const beatQuestJukurenForSave = (j) => ({ ...j.raw, v: 1, exp: beatQuestJukurenMerge(j.raw.exp, j.exp), won: beatQuestJukurenMerge(j.raw.won, j.won) });
const beatQuestJukurenReady = (s) => beatQuestJukurenOn() && !!(s && s.jukurenOk && s.jukuren);
const beatQuestJukurenPick = (box, key, form) => (box && Object.hasOwn(box, key) && Object.hasOwn(box[key], form) ? box[key][form] : 0);
// 1体 × 1種類の今: { lv, into, need, total, won }
const beatQuestJukurenOf = (j, key, form) => { const total = beatQuestJukurenPick(j && j.exp, key, form); return { ...beatQuestJukurenAt(total), total, won: beatQuestJukurenPick(j && j.won, key, form) }; };

// ── 戦いの後に足す ──
const beatQuestJukurenForms = (m) => [...new Set(Object.values((m && m.wt) || {}).filter((t) => t && t.from === 'arm' && !t.jkt && Object.hasOwn(BEAT_QUEST_JUKUREN_KINDS, t.form)).map((t) => t.form))]; // 持って出た武器の種類
const beatQuestJukurenSum = (a, b) => (b || []).map((x, i) => { const o = { ...((a && a[i]) || {}) }; for (const [f, v] of Object.entries(x)) o[f] = (o[f] || 0) + v; return o; });
// 1戦の分。[{ 種類: 量 }](隊員の並び)。同じ技を、手で演奏した番とオートの番で分けて数える
const beatQuestJukurenFight = (st) => {
  const run = st.run || {}, log = [...(run.phaseLog || []), ...(st.log || [])], win = st.over === 'win' || (st.over === 'time' && !!run.cond && !run.story && !run.train), boss = st.foe.kind === 'boss', G = BEAT_QUEST_JUKUREN_GAIN, lv = beatQuestAdventureRewardLv(run) || st.foe.lv; // 敵の Lv. は、経験値と同じ話の番号・修行の Lv・階の深さで数える(手下の lv は攻撃からの逆算で、話より低い)
  const road = run.replayPlan && win ? run.replayPlan.filter((f) => f.kind !== 'boss') : []; // 山場だけの再戦は、道中の分も入る(経験値と同じ)
  return st.members.map((m, i) => Object.fromEntries(beatQuestJukurenForms(m).map((form) => {
    const uses = log.filter((x) => (x.k === 'ally' || x.k === 'heal') && x.i === i && x.id && m.wt[x.id] && m.wt[x.id].form === form).map((x) => (x.jkAuto ? G.auto : beatQuestJukurenRate((Number(x.rate) || 0) / 100)));
    const up = beatQuestJukurenBonus(st, i, form, win); // 育ちの「熟練値 +◯%」(39-beat-quest-jukuren-fight.jsx)
    return [form, road.reduce((n) => n + beatQuestJukurenAmount({ lv, uses: uses.slice(0, G.sim.minion), up }), beatQuestJukurenAmount({ lv, boss, uses, win, up }))];
  })));
};
// オートで打った番に印を付ける(成績の上乗せを付けないため)
const beatQuestJukurenAuto = (before, next) => (!beatQuestJukurenOn() || !next || next.log.length <= before.log.length ? next : { ...next, log: next.log.map((x, n) => (n >= before.log.length && (x.k === 'ally' || x.k === 'heal') && x.id ? { ...x, jkAuto: 1 } : x)) });
// 戦いの精算(beatQuestRunSettle の後)。jkNow … いまの1戦の分 / jk … 話の始めからの合計(話は終わりにまとめて受け取るため)
const beatQuestJukurenSettle = (before, after) => {
  if (!beatQuestJukurenOn() || after === before || !after.armed || !after.run || after.run.trial || after.run.nextPhase || (before.run && before.run.settled === after.run.step)) return after;
  const now = beatQuestJukurenFight({ ...after, run: { ...after.run, replayPlan: before.run.replayPlan } });
  return { ...after, run: { ...after.run, jkNow: now, jk: beatQuestJukurenSum(after.run.jk, now) } };
};
// 熟練値を足す。rows … 結果の画面に出す行(その子 × その種類の、足す前と足した後)
const beatQuestJukurenAdd = (j, keys, gains) => {
  const exp = { ...j.exp }, rows = [];
  keys.forEach((key, i) => { for (const [form, v] of Object.entries((gains && gains[i]) || {})) {
    if (!key || !(v > 0)) continue; const from = beatQuestJukurenPick(exp, key, form), to = Math.min(BEAT_QUEST_JUKUREN_MAX, from + Math.round(v));
    exp[key] = { ...(Object.hasOwn(exp, key) ? exp[key] : {}), [form]: to }; rows.push({ key, form, from, to });
  } });
  return { jukuren: { ...j, exp }, rows };
};
// 経験値を渡す更新(patch)に、熟練値も入れる。経験値を渡さない更新では何もしない
const beatQuestJukurenResolve = (s, battle, patch) => {
  const run = battle && battle.run, next = patch && patch.battle; if (!beatQuestJukurenReady(s) || !battle.over || !run || !next || !next.run || next.run.jkGot) return patch;
  const lap = !!run.lap, pay = lap ? next.run.lapDone === run.step && run.lapDone !== run.step : !!run.ended && !!patch.party; if (!pay) return patch;
  if (!lap && run.story && run.firstClear === true && s.storyOk && s.story.cleared.includes(run.story)) return patch; // よその窓でもう済んだ話(経験値も0)
  const { jukuren, rows } = beatQuestJukurenAdd(s.jukuren, battle.members.map(beatQuestMemberKey), lap || run.mugen ? run.jkNow : run.jk);
  if (!rows.length) return patch;
  const sum = lap ? [...((run.sum && run.sum.jk) || []).filter((r) => !rows.some((x) => x.key === r.key && x.form === r.form)), ...rows.map((x) => { const was = ((run.sum && run.sum.jk) || []).find((r) => r.key === x.key && r.form === x.form); return was ? { ...x, from: was.from } : x; })] : null;
  return { ...patch, jukuren, battle: { ...next, run: { ...next.run, jkGot: rows, ...(lap ? { sum: { ...next.run.sum, jk: sum } } : {}) } } };
};
// 戦いを1回ずつ回さない遊びの分。list … [{ lv, boss }]・rate … 成績(null はオート扱い)・mul … その遊びの報酬の倍率。技の数は、持っている種類で等分する
const beatQuestJukurenSim = (s, list, rate, mul = 1) => {
  if (!beatQuestJukurenReady(s) || !s.armOk || !list.length || !(mul > 0)) return null;
  const G = BEAT_QUEST_JUKUREN_GAIN, r = rate === null ? G.auto : beatQuestJukurenRate(rate), members = beatQuestFieldParty(s.party, s.starter).members, slots = beatQuestArmSlotsAt(beatQuestArmReachNow);
  const gains = members.map((m) => { const forms = [...new Set(beatQuestArmsOf(s.armWield, s.arms, beatQuestMemberKey(m), slots).map((w) => w.form).filter((f) => Object.hasOwn(BEAT_QUEST_JUKUREN_KINDS, f)))];
    return Object.fromEntries(forms.map((f) => [f, Math.round(mul * list.reduce((n, x) => n + G.foe(Math.max(1, x.lv), x.boss) * (G.hold + G.use * r * (x.boss ? G.sim.boss : G.sim.minion) / forms.length), 0))])); });
  const got = beatQuestJukurenAdd(s.jukuren, members.map(beatQuestMemberKey), gains); return got.rows.length ? got : null;
};
// 途中で閉じた話の続き(39-beat-quest-resume.jsx)に持たせる、まだ渡していない1体ぶん。変な値は外す
// 前の戦いから残る物(剣気・魂など)。途中の続きと無限回廊の記録に、{ 種類: { 名前: 数 } } の形で持たせる
const beatQuestJukurenLeft = (x) => {
  const o = {}; if (!beatQuestJukurenOn() || !beatQuestArmBox(x)) return o;
  for (const [f, v] of Object.entries(x)) { const n = BEAT_QUEST_JUKUREN_FORM.test(f) && beatQuestArmBox(v) ? Object.entries(v).filter(([k, y]) => /^[a-z]{1,8}$/.test(k) && beatQuestJukurenNum(y)).map(([k, y]) => [k, beatQuestJukurenNum(y)]) : []; if (n.length) o[f] = Object.fromEntries(n); }
  return Object.keys(o).length ? { jc: o } : o;
};
const beatQuestJukurenHeld = (x) => { const o = beatQuestJukurenOn() && beatQuestArmBox(x) ? Object.fromEntries(Object.entries(x).filter(([f, v]) => BEAT_QUEST_JUKUREN_FORM.test(f) && beatQuestJukurenNum(v)).map(([f, v]) => [f, beatQuestJukurenNum(v)])) : {}; return Object.keys(o).length ? { jk: o } : {}; };
