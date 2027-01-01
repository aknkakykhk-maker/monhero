// 宝箱の島(第3章)。港と同じ土台(foe.port)で戦う。譜面と曲は元の種族から取る。
// 次の技は戦況のくじで決め、必ず予告する。決まった順番では動かさない。
// 掛かっている割合は、全部、敵の札(beatQuestIslandMarks)と予告(beatQuestIslandNotice)に数字で出す。見えない補正は作らない。
// 第23・24・27話は、単体の1発が重すぎたので技の威力を下げ、その分ライフを上げた(勝てる割合は前と同じ・社長 r1226-761)。数は docs/progress/beat-quest-ch3-2027-01-01/tools/ボスの1発を軽くする.js で測る
const BEAT_QUEST_ISLAND_FOES = Object.freeze({
  21: beatQuestPortFoe(720, beatQuestPortMove('砂つぶて', 14),
    beatQuestPortMove('横ばさみ', 22), beatQuestPortMove('泡しぶき', 30, 'all'), beatQuestPortMove('砂浜返し', 27)),
  22: beatQuestPortFoe(720, beatQuestPortMove('枝打ち', 14),
    beatQuestPortMove('歯鳴らし', 22), beatQuestPortMove('舌巻き', 22), beatQuestPortMove('巻き舌がぶり', 27)),
  23: beatQuestPortFoe(720, beatQuestPortMove('羽根吹雪', 19, 'all'),
    beatQuestPortMove('巣づくろい', 30, 'all'), beatQuestPortMove('くちばし突き', 19), beatQuestPortMove('ふとん羽ばたき', 17, 'all')),
  24: beatQuestPortFoe(720, beatQuestPortMove('跳ね石', 15),
    beatQuestPortMove('砂蹴り', 16), beatQuestPortMove('波渡り', 30, 'all'), beatQuestPortMove('八段跳び', 17)),
  25: beatQuestPortFoe(720, beatQuestPortMove('草笛の風', 21, 'all'),
    beatQuestPortMove('木の葉舞い', 30, 'all'), beatQuestPortMove('かご回し', 22), beatQuestPortMove('坂道つむじ風', 34, 'all')),
  26: beatQuestPortFoe(720, beatQuestPortMove('綱はじき', 16),
    beatQuestPortMove('はさみ突き', 22), beatQuestPortMove('桟橋揺らし', 30, 'all'), beatQuestPortMove('岩殻突進', 34)),
  27: beatQuestPortFoe(720, beatQuestPortMove('紙吹き矢', 16),
    beatQuestPortMove('紙吹雪', 30, 'all'), beatQuestPortMove('とぐろ巻き', 12.5), beatQuestPortMove('鈴しぐれ', 36, 'all')),
  28: beatQuestPortFoe(720, beatQuestPortMove('荷車突進', 22, 'all'),
    beatQuestPortMove('弓払い', 22), beatQuestPortMove('糸巻き', 30, 'all'), beatQuestPortMove('黒糸の重奏', 36, 'all')),
  29: beatQuestPortFoe(720, beatQuestPortMove('箱押し', 16),
    beatQuestPortMove('肩当て', 22), beatQuestPortMove('地響き', 30, 'all'), beatQuestPortMove('砂浜の地割り', 27)),
  30: beatQuestPortFoe(720, beatQuestPortMove('潮騒', 22, 'all'),
    beatQuestPortMove('鈴弾き', 22), beatQuestPortMove('さざ波', 30, 'all'), beatQuestPortMove('八音の大波', 34, 'all')),
});
// 修行のボス。Lv1つごとのライフと、種族ごとの攻撃の割合(港の修行と同じ手ごたえに合わせる)
const BEAT_QUEST_ISLAND_TRAIN = Object.freeze({ hp: 130, atk: Object.freeze({ Undine: 12.6, BqMimic: 11, Plant: 10.2, Monol: 14.6 }) });
// 周回のボスのライフと攻撃(第28〜30話は社長 r1226-190)
const beatQuestIslandLapBoss = (no) => (no < 28 ? { hp: 0.8, atk: 0.6 } : { hp: 0.7, atk: 0.45 });
// ── ボスの特徴。sh … 構えている間 / op … 隙の間に、敵が受けるダメージの割合 / twice … 1ラウンドに2回動く(1発を軽くする代わり) ──
const BEAT_QUEST_ISLAND_TRAIT = Object.freeze({
  21: Object.freeze({ twice: true, sh: 0.8, op: 1.6 }),                       // 砂の壁を崩した、次の1撃が効く
  22: Object.freeze({ twice: true, sh: 0.85, op: 1.6, cost: 6 }),                // ふたが閉じている間に最後に見た技を、開いた時にまねる(ガッツ増)
  23: Object.freeze({ sh: 0.9, op: 1.7, futon: 2 }),               // 布団を全部おろすと、全体の羽ばたきが1体に変わる
  24: Object.freeze({ sh: 0.9, op: 1.6, steps: 2, ease: 5 }),    // 支援とためるで助走。着地の後、最初の攻撃のガッツが減る
  25: Object.freeze({ sh: 1, op: 1.8, blow: 8, cage: 20 }),        // 飛ばされたガッツが、風やみで、いちばん少ない味方へ届く
  26: Object.freeze({ twice: true, sh: 1, op: 2, weak: 0.5 }),            // はさみが開く間に、ちからとかしこさの両方の技を当てると突進が弱まる
  27: Object.freeze({ sh: 1.1, op: 1.6, pin: 0.5, back: 10 }),        // しっぽの荷札を攻撃で押さえると鈴しぐれが弱まり、押さえた味方へガッツが戻る
  28: Object.freeze({ twice: true, sh: 1, op: 1.15, cut: 0.1, threads: 3, loose: 0.65 }), // 強い1撃か、違う技で糸を3本切ると、弓がゆるむ
  29: Object.freeze({ twice: true, sh: 1.4, op: 2.1, rush: 1.1 }),            // 残り半分で荷がくずれる。1手だけ立て直せる
  30: Object.freeze({ sh: 1.15, op: 2.2, notes: 8, wave: 0.4 }),    // 攻撃と回復で音をほどくほど、大波が弱まる
});
const beatQuestIslandEpisode = (no) => Number.isInteger(no) && no >= 21 && no <= 30;
const beatQuestIslandBoss = (st) => { const p = beatQuestPortBoss(st); return p && beatQuestIslandEpisode(p.no) ? p : null; };
const beatQuestIslandOn = (b) => beatQuestIslandEpisode(b?.foe?.port?.no); // 道中も含めて、島の戦いか
const beatQuestIslandRound10 = (v) => Math.max(10, Math.round(v / 10) * 10);
const beatQuestIslandCut = (f) => beatQuestIslandRound10(f.hpMax * BEAT_QUEST_ISLAND_TRAIT[28].cut); // 弓がゆるむ1撃(画面に出す数)
const beatQuestIslandUp = (st) => st.members.filter((m) => m.hp > 0);
// いま隙か(受けるダメージが op になる間)
const beatQuestIslandOpen = (f) => {
  const p = f.port;
  switch (p.no) {
    case 21: return !p.sand;
    case 22: return !!p.lid;
    case 26: case 27: return p.next === 2;
    case 28: return !!p.loose;
    case 29: return !!p.heavy;
    default: return !!p.land;
  }
};
// 状態が変わるたびに、受けるダメージの割合と、技のガッツの増減を付け直す。技もEXも同じ割合を読む
const beatQuestIslandSync = (st) => {
  const f = st.foe, p = f.port, r = BEAT_QUEST_ISLAND_TRAIT[p.no];
  f.adventureTaken = beatQuestIslandOpen(f) ? r.op : r.sh;
  for (const m of st.members) {
    delete m.cost;
    if (p.no === 22 && p.lid && p.copy && m.techs.includes(p.copy.id)) m.cost = { [p.copy.id]: r.cost };
    if (p.no === 24 && p.land && p.steps > 0) m.cost = { '*': -r.ease * p.steps };
  }
};
const beatQuestIslandBegin = (st, lap = false) => {
  const p = st.foe.port, r = BEAT_QUEST_ISLAND_TRAIT[p.no];
  if (r.twice && !lap) p.twice = true; // 周回は1回だけ(オートが多いため)
  if (p.no === 21) p.sand = true;
  if (p.no === 23) p.futon = r.futon;
  if (p.no === 24) p.steps = 0;
  if (p.no === 25) p.cage = 0;
  if (p.no === 28) p.thread = r.threads;
  if (p.no === 30) p.left = r.notes;
  // 地図と台詞ではチェレ。戦いの相手は手前の大波だけ
  if (p.no === 30) st.foe.name = '八音の大波';
  beatQuestIslandSync(st);
};
// 1ラウンドに2回動くボスか(ラウンドの終わりに、もう1回)
const beatQuestIslandTwice = (st) => { const p = beatQuestIslandBoss(st); return !!p && p.twice === true; };
// この手の後、敵の次の番までに、味方の番が1つでもあるか。無ければ決め技を予告しない(予告に手を打てないため)
const beatQuestIslandHeard = (st) => {
  const rest = st.queue.slice(1), at = rest.findIndex((q) => q.who === 'foe');
  return at >= 0 ? at > 0 : rest.length > 0 || beatQuestIslandUp(st).some((m) => (Number(m.speed) || 0) >= (Number(st.foe.speed) || 0));
};
// 次の技のくじ [1つ目, 2つ目, 決め技]。決め技は開幕と連続では出さず、出ない番が続くほど来やすい。3回続けば必ず来る
const beatQuestIslandWeights = (st, used) => {
  const p = st.foe.port, row = BEAT_QUEST_ISLAND_FOES[p.no], up = beatQuestIslandUp(st);
  p.since = used === null || used === 2 ? 0 : (p.since || 0) + 1;
  const best = beatQuestIslandHeard(st) ? [0, 35, 65, 100][Math.min(3, p.since)] : 0;
  const weak = up.some((m) => 2 * m.hp <= m.hpMax), well = up.length === st.members.length && up.every((m) => m.hp * 10 >= m.hpMax * 7);
  const one = weak ? 0.7 : well ? 0.35 : 0.5, kinds = [0, 1].map((i) => row.skills[i].target);
  const first = kinds[0] === kinds[1] ? 0.5 : kinds[0] === 'one' ? one : 1 - one;
  return [(100 - best) * first, (100 - best) * (1 - first), best];
};
// 敵の次の攻撃に掛かる割合(予告中の技の分も)
const beatQuestIslandMul = (st) => {
  const p = beatQuestIslandBoss(st); if (!p) return 1;
  const r = BEAT_QUEST_ISLAND_TRAIT[p.no], best = p.next === 2;
  switch (p.no) {
    case 26: return best && p.pow && p.wise ? r.weak : 1;
    case 27: return best && Number.isInteger(p.pin) ? r.pin : 1;
    case 28: return p.loose ? r.loose : 1;
    case 29: return p.heavy && !p.wait && !p.steady ? r.rush : 1;
    case 30: return best ? 1 + r.wave * p.left / r.notes : 1;
    default: return 1;
  }
};
// 布団が残っていなければ、羽ばたきは1体だけ
const beatQuestIslandTarget = (p, i, target) => (p.no === 23 && i === 2 && !p.futon ? 'one' : target);
// 味方の1手の後。attack … 直接の攻撃 / dealt … 当たったダメージ / id・kind … 技 / heal … ライフが実際に増えた
const beatQuestIslandPlay = (st, { i, attack, dealt, id = '', name = '', kind = '', heal = false, help = false }) => {
  const f = st.foe, p = f.port, r = BEAT_QUEST_ISLAND_TRAIT[p.no], hit = attack && dealt > 0, log = st.log[st.log.length - 1];
  switch (p.no) {
    case 21: if (hit) { p.sand = !p.sand; if (!p.sand) log.port = 'sand'; } break;
    case 22:
      if (!hit) break;
      if (!p.lid) { if (id) p.copy = { id, name }; } else if (p.copy?.id === id) p.copy = null;
      break;
    case 23: if (!p.land && p.futon > 0 && (hit || help)) { p.futon -= 1; if (!p.futon) log.port = 'futon'; } break;
    case 24:
      if (p.land) { if (hit) p.steps = 0; } else if (help) p.steps = Math.min(r.steps, p.steps + 1);
      break;
    case 26: if (hit && p.next === 2) { const had = p.pow && p.wise; for (const k of [].concat(kind)) if (k === 'pow' || k === 'wise') p[k] = true; if (!had && p.pow && p.wise) log.port = 'shell'; } break;
    case 27: if (hit && p.next === 2 && !Number.isInteger(p.pin)) { p.pin = i; log.port = 'pin'; } break;
    case 28:
      if (!hit || p.loose) break;
      if (dealt >= beatQuestIslandCut(f)) p.thread = 0; else if (id !== p.seen) p.thread -= 1;
      p.seen = id;
      if (p.thread <= 0) { p.loose = true; log.port = 'loose'; }
      break;
    case 29:
      if (p.heavy) { if (p.wait) { p.wait = 0; if (!hit) { p.steady = 1; log.port = 'steady'; } } } else if (f.hp > 0 && 2 * f.hp <= f.hpMax) { p.heavy = true; p.wait = 1; log.port = 'heavy'; }
      break;
    case 30: if (!p.land) p.left = Math.max(0, p.left - (heal ? 2 : hit ? 1 : 0)); break;
  }
  beatQuestIslandSync(st);
};
const beatQuestIslandAfterAlly = (st, i, t) => {
  const log = st.log[st.log.length - 1], attack = log.k === 'ally' && beatQuestPortAttack(t), dealt = log.k === 'ally' ? log.v || 0 : 0;
  const heal = Number(log.hl) > 0 || (log.k === 'heal' && (log.sup === 'heal' || log.sup === 'mend') && log.v > 0);
  beatQuestIslandPlay(st, { i, attack, dealt, id: t ? t.id : '', name: t ? t.name : '', kind: t ? beatQuestKindOf(t) : '', heal, help: !attack });
};
// EXの確定記録を読む。攻撃の部品を持つ分だけが、砂・布団・荷札・弓などに届く。1回の発動で1手と数える
const beatQuestIslandEx = (st) => {
  const p = beatQuestIslandBoss(st), log = st.log[st.log.length - 1];
  if (!p || log?.k !== 'ex') return;
  const { hit, team, of } = beatQuestExPartsOf(st, log.list.map((x) => x.i)), attacks = (parts) => (parts || []).some(([id]) => id === 'hit');
  const own = log.list.filter((x) => attacks(of(x.i)) && x.v > 0), shared = hit && attacks(hit.c.parts) && log.cv > 0;
  const dealt = Math.max(shared ? log.cv : 0, ...own.map((x) => x.v), 0), heal = [...log.list.flatMap((x) => of(x.i)), ...(hit ? hit.c.parts : [])].some(([id]) => id === 'heal');
  if (!(dealt > 0) && !heal) return;
  const i = own.length ? own[0].i : shared ? Math.min(...team) : log.list[0].i;
  beatQuestIslandPlay(st, { i, attack: dealt > 0, dealt, id: 'ex', name: 'EX', kind: own.map((x) => (st.members[x.i].pow >= st.members[x.i].wise ? 'pow' : 'wise')), heal });
};
// 敵の1手の後。次の技のくじを引く前に、状態を進める
const beatQuestIslandAfterFoe = (st, log, used) => {
  const p = st.foe.port, r = BEAT_QUEST_ISLAND_TRAIT[p.no], best = used === 2, up = beatQuestIslandUp(st);
  const least = (val) => up.length ? up.reduce((a, b) => (val(b) < val(a) ? b : a)) : null;
  const give = (m, v, port) => { if (!m || !(v > 0)) return; const g = m.guts; m.guts = Math.min(beatQuestGutsMaxOf(m), g + v); log.port = port; log.back = { i: st.members.indexOf(m), v: m.guts - g }; };
  switch (p.no) {
    case 23: p.land = best; p.futon = best ? 0 : p.futon; if (!best && !p.futon) p.futon = r.futon; break;
    case 24: if (p.land) p.steps = 0; p.land = best; break;
    case 25: p.land = best; if (best) { give(least((m) => m.guts), p.cage, 'cage'); p.cage = 0; } break;
    case 26: if (best) p.pow = p.wise = false; break;
    case 27: if (best && Number.isInteger(p.pin)) { const m = st.members[p.pin]; give(m.hp > 0 ? m : least((x) => x.hp / x.hpMax), r.back, 'tag'); } if (best) p.pin = null; break;
    case 28: if (best && !p.loose) p.thread = Math.min(r.threads, p.thread + 1); break;
    case 29: p.steady = 0; break;
    case 30: p.land = best; if (best) p.left = r.notes; break;
  }
  if (best && p.land) log.port = log.port || { 25: 'calm', 30: 'ebb' }[p.no] || 'land';
};
const beatQuestIslandRoundEnd = (st) => {
  const p = st.foe.port;
  if (p.no === 22) { p.lid = !p.lid; if (!p.lid) p.copy = null; st.log[st.log.length - 1].lid = p.lid ? 'open' : 'shut'; beatQuestIslandSync(st); } // ふたは1ラウンドごと
  if (p.no !== 25 || p.land) return;
  const r = BEAT_QUEST_ISLAND_TRAIT[25]; let took = 0;
  for (const m of beatQuestIslandUp(st)) { const g = Math.min(r.blow, Number(m.guts) || 0); m.guts -= g; took += g; }
  p.cage = Math.min(r.cage, p.cage + took);
  if (took > 0) st.log[st.log.length - 1].drain = { guts: took, cage: p.cage };
};
const beatQuestIslandEnd = (st) => { for (const m of st.members) delete m.cost; };
// 敵の札に出す、いま掛かっている割合
const beatQuestIslandMarks = (st) => {
  const p = beatQuestIslandBoss(st), out = []; if (!p || st.over) return out;
  const pc = (v) => `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`, take = st.foe.adventureTaken, mul = beatQuestIslandMul(st);
  if (take !== 1) out.push({ k: take > 1 ? 'open' : 'shield', t: `被ダメージ ${pc(take)}` });
  if (mul !== 1) out.push({ k: mul > 1 ? 'up' : 'down', t: `攻撃 ${pc(mul)}` });
  return out;
};
// 今の手番で、その技が仕掛けに届くか
const beatQuestIslandTechMark = (b, m, tech) => {
  const p = beatQuestIslandBoss(b);
  if (!p || b.over || !m || m.hp <= 0) return undefined;
  const attack = beatQuestPortAttack(tech);
  switch (p.no) {
    case 21: return attack && p.sand ? '砂' : undefined;
    case 22: return p.lid && p.copy?.id === tech.id ? 'まね' : undefined;
    case 23: return !p.land && p.futon > 0 ? '布団' : undefined;
    case 24: return p.land ? (attack && p.steps ? '助走' : undefined) : !attack && p.steps < BEAT_QUEST_ISLAND_TRAIT[24].steps ? '助走' : undefined;
    case 26: return attack && p.next === 2 && !p[beatQuestKindOf(tech)] ? 'はさみ' : undefined;
    case 27: return attack && p.next === 2 && !Number.isInteger(p.pin) ? '荷札' : undefined;
    case 28: return attack && !p.loose && tech.id !== p.seen ? '糸' : undefined;
    case 29: return p.wait && !attack ? '荷' : undefined;
    case 30: return !p.land && p.left > 0 && attack ? '音' : undefined;
    default: return undefined;
  }
};
// 予告。{ name: 次の技, who: 全体か単体, text: いまの仕掛けと手, hot: 目立たせる }。くわしい決まりは「効果」の窓(beatQuestIslandRule)
//   text は全角9.7字分まで(縦320の1行)。who は幅が380以上の時だけ前に付く
const beatQuestIslandNotice = (st) => {
  const f = st.foe, p = f.port, r = BEAT_QUEST_ISLAND_TRAIT[p.no], i = beatQuestPortIndex(f), best = i === 2, skill = BEAT_QUEST_ISLAND_FOES[p.no].skills[i];
  const who = beatQuestIslandTarget(p, i, skill.target) === 'all' ? '全体' : '単体', cue = (text, hot = best) => ({ name: '次は' + skill.name, who, text, hot });
  switch (p.no) {
    case 21: return p.sand ? cue('攻撃で砂の壁崩し') : cue('次の1撃が有効', true);
    case 22: return p.lid ? cue(p.copy ? `記憶技ガッツ +${r.cost}` : 'ふた開き・好機', true) : cue(p.copy ? 'ふた閉じ・記憶中' : 'ふた閉じ');
    case 23: return p.land ? cue('着地・攻撃の好機', true) : cue(p.futon ? `行動で布団おろし ${p.futon}` : '布団なし・弱体中');
    case 24: return p.land ? cue(p.steps ? `着地・ガッツ −${r.ease * p.steps}` : '着地・攻撃の好機', true) : cue(`攻撃以外で助走 ${p.steps}/${r.steps}`);
    case 25: return p.land ? cue('風やみ・攻撃の好機', true) : cue(`風で全員ガッツ −${r.blow}`);
    case 26: return best ? (p.pow && p.wise ? cue('突進の弱体に成功') : cue('力と賢さの技で弱体')) : cue('はさみの開き待ち');
    case 27: return best ? (Number.isInteger(p.pin) ? cue('荷札固定・軽減') : cue('荷札に攻撃で軽減')) : cue('荷札の着地待ち');
    case 28: return p.loose ? cue('弓のゆるみ') : cue(`違う技で糸切り 残${p.thread}`);
    case 29: return !p.heavy ? cue('残り半分で荷くずれ') : p.wait ? cue('攻撃以外で立て直し', true) : cue(p.steady ? '立て直し' : '荷くずれ', true);
    case 30: return p.land ? cue('波引き・攻撃の好機', true) : cue(p.left ? `攻撃か回復で残り${p.left}音` : '八音を全部解除');
    default: return null;
  }
};
// 「効果」の窓に出す、このボスの決まり。数字は全部、上の表から
const beatQuestIslandRule = (st) => {
  const p = beatQuestIslandBoss(st); if (!p) return [];
  const r = BEAT_QUEST_ISLAND_TRAIT[p.no], pc = (v) => `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`, sh = pc(r.sh), op = pc(r.op);
  switch (p.no) {
    case 21: return [`砂の壁がある間は、敵の被ダメージ ${sh}。`, `攻撃を1回当てると壁が崩れ、次の攻撃だけ被ダメージ ${op}。その後、壁は戻ります。`];
    case 22: return [`ふたは1ラウンドごとに開閉します。閉じている間は敵の被ダメージ ${sh}、開いている間は ${op}。`, `閉じている間に最後に当てた技を覚え、開いている間はその技のガッツが ${r.cost} 増えます。${p.copy ? `記憶中：「${p.copy.name}」` : ''}`];
    case 23: return [`布団がある間、「ふとん羽ばたき」は全体攻撃です。味方が行動するたびに1枚おりて、0枚なら単体攻撃に変わります。`, `羽ばたきの後は着地して、敵の被ダメージ ${op}。それ以外は ${sh}。`];
    case 24: return [`支援の技か「ガッツをためる」で、助走が ${r.steps} まで増えます。`, `「八段跳び」の後は着地して、敵の被ダメージ ${op}。最初の攻撃のガッツが、助走1つにつき ${r.ease} 減ります。それ以外は ${sh}。`];
    case 25: return [`ラウンドの終わりに、味方全員のガッツが ${r.blow} 減り、敵のかごに ${r.cage} までたまります。`, `「坂道つむじ風」の後は風がやみ、敵の被ダメージ ${op}。かごのガッツは、残りがいちばん少ない味方に戻ります。`];
    case 26: return [`「岩殻突進」の予告の間は、はさみが開いて敵の被ダメージ ${op}。`, `その間に、ちからの技とかしこさの技を両方当てると、突進の攻撃 ${pc(r.weak)}。`];
    case 27: return [`「鈴しぐれ」の予告の間は、荷札がおりて敵の被ダメージ ${op}。それ以外は ${sh}。`, `予告の間に最初に攻撃を当てた味方が荷札を押さえ、鈴しぐれの攻撃 ${pc(r.pin)}。その後、押さえた味方のガッツが ${r.back} 戻ります。`];
    case 28: return [`弓の糸は ${r.threads} 本。1つ前と違う技を当てるたびに1本切れます。1回で ${beatQuestIslandCut(st.foe).toLocaleString()} 以上のダメージなら、全部切れます。`, `全部切れると弓がゆるみ、敵の攻撃 ${pc(r.loose)}・被ダメージ ${op}。`];
    case 29: return [`敵の被ダメージは、ふだんから ${sh}。ライフが半分になると荷がくずれ、被ダメージ ${op}・攻撃 ${pc(r.rush)}。`, `くずれた直後の味方の番に、支援の技か「ガッツをためる」を使うと、次の攻撃の上昇がなくなります。`];
    case 30: return [`大波は ${r.notes} つの音でできています。攻撃を当てると1つ、ライフを回復すると2つ減り、残り1つにつき「八音の大波」の攻撃 +${Math.round(100 * r.wave / r.notes)}%。`, `大波の後は波が引いて、敵の被ダメージ ${op}。それ以外は ${sh}。`];
    default: return [];
  }
};

// 島の材料も既存の素材袋に収める。第28・29話での鼓石は、指定した周回だけ太鼓の皮と入れ替える。
const beatQuestIslandRock = (no, target) => (no === 28 || no === 29) && target === 'rock';
const beatQuestIslandMats = (no, target = '') => !beatQuestIslandEpisode(no) ? null
  : no === 30 || beatQuestIslandRock(no, target) ? ['stone', 'rock'] : BEAT_QUEST_MAT_SETS[no < 24 ? 'gate' : no < 27 ? 'windmill' : 'cave'];
const BEAT_QUEST_ISLAND_COST = Object.freeze({ loot: 40, mat: 60, shard: 300, rate: 0.005 });
const BEAT_QUEST_ISLAND_LEGEND = Object.freeze({ ep: 30, uniq: 'island_spear', form: 'spear', name: 'グラビティ・プレッシャー', move: '烈火舞槍',
  power: 14, rank: 4, guts: 32, say: '追い打ち・敵技の軽減・全員の攻撃上昇の順' });
