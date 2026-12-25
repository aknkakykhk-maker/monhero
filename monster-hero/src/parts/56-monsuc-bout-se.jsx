// ==================================================
// モンサクの新しい試合の音(2026-12-23 社長「この形で広げる」「(43の技を聞いて)このまま」)
//   ★公開の印 RELEASE_FLAGS.monsucBoutNew の後ろ。偽のあいだは何も鳴らさず、何も読まない。公開中の試合の音(56-monsuc-btfx.jsx の MSB_SE)には触らない
//   技の名前 → 音・ずらす時刻・大きさの表は data/monsuc-bout-se.json(起動時には読まない。新しい試合を開いた時に open で読む)
//   表と音の作り方: tools/art-sources/battle-se/README.md(枝 claude/battle-se-layers)
//   表の1行 = [合わせる所, 音, ずらす ms, 大きさ dB, 高さの倍率, 続けて鳴る時に1回ごとに掛ける倍率]。後ろの2つは無ければ 1。合わせる所は「hits#1-3」のように、続く時刻の何番目か(0から)を選べる
//   読み終わらず LATE_MS より遅れた音は鳴らさない(絵とずれて後から鳴るのを防ぐ)。同時に鳴らすのは MAX_VOICES 本まで(超えたら、いちばん終わりに近い音を小さくして止める)
//   音は SuccessSound.seFileHandle(表の画面の音。音量・消音の設定がそのまま効く)で鳴らす。絵に合わせるので now:true
//
//   MonsucBoutSe.open(['もちき', …]).then(…)   試合を開いた時。出る技の分だけ音を先に読む
//   const h = MonsucBoutSe.move(q)              1行の始まりに1回。q は sound-times.json の1行と同じ形(行の始まりからの ms・画面の速さを掛けた後の値)
//       { name, gather, release, hit, multi:[…], sustainEnd, blast, down, stick:[…], cut, res:'hit'|'guard'|'evade', crit, fin, big, body:'rock'|'soft'(とどめで落ちる側の体), fam:'tiger'(攻め手の種類。絵の側の MSX_FX_FAMILY の値), 作り込んだ技はその瞬間の名前も(stance: 170、何回も起きる物は run: [180, 400]) }
//     2つ目に「行が始まってから何ミリ秒たったか」を渡せる(描き始めが遅れた分だけ前へつめる。もう過ぎた音は鳴らさない)
//     h.stop() … 押してとばした・画面を離れた時。鳴っている音と、これから鳴る音を止める
//   MonsucBoutSe.etc('hop')                     技のほかの音(step-mochi step-rock fight hop land guardSet blow fall charge ko win …。表の etc の名前)
//   MonsucBoutSe.row({ e, q, late, pos, ended, win, rock:{A,B} })   試合の画面から: 記録の1行の始まりに1回。技なら move、ほかの行なら etc を時刻どおりに鳴らす(MsxBoutStage が呼ぶ)
//   MonsucBoutSe.takes(e)                       その行の音をこちらが受け持つか(受け持つ行では、前からの合成の音 useMsaSfx を鳴らさない)
//   MonsucBoutSe.crowd(true / false)            観客のざわめきを敷く / 止める
//   MonsucBoutSe.close()                        試合を閉じた時。全部止める
// ==================================================
const MonsucBoutSe = (() => {
  const TABLE_URL = 'data/monsuc-bout-se.json';
  const BED_MS = 9960, BED_DB = -17;   // ざわめきは10秒で頭と終わりがつながる音。敷く大きさは見本と同じ釣り合い
  const LATE_MS = 120, MAX_VOICES = 12;
  const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  let voices = [];                     // いま鳴っている音 { x, end }
  const live = new Set();              // 止められるように控える(鳴り終わっても止めて害はない)
  const turn = new Map();              // {n} の音は、鳴らすたびに 1・2 を替える
  let table = null, loading = null, bedOn = false, bed = null;
  const on = () => { try { return typeof msxBoutOn === 'function' ? msxBoutOn() : typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monsucBoutNew === true; } catch (_) { return false; } };
  const src = (name) => { const [a, b] = String(name).split(':'); return `audio/se-${b ? `${a}-${b}` : `mb-${a}`}.mp3`; };
  const num = (v) => (Number.isFinite(v) ? v : null);
  const load = () => {
    if (table) return Promise.resolve(table);
    if (!loading) loading = fetch(TABLE_URL).then((r) => { if (!r.ok) throw Error(); return r.json(); }).then((t) => { if (!t || !Array.isArray(t.rows) || !t.tech) throw Error(); table = t; return t; }).catch(() => { loading = null; return null; });   // 読めなければ音なしで進む。次に開いた時にまた読む
    return loading;
  };
  // 同じ名前の技を、ちがう種類の子が持つ時は「種類/名前」の行がある(tiger/体当たり)。無ければ名前だけで引く
  const rowOf = (name, fam) => { const x = table && ((fam && table.tech[`${fam}/${name}`]) || table.tech[name]); return x ? { go: table.rows[x[0]][0], land: table.rows[x[0]][1], db: x[1] || 0, crit: Number.isFinite(x[2]) ? x[2] : table.critLandDb, fin: Number.isFinite(x[3]) ? x[3] : table.finLandDb } : null; };
  // 1本鳴らす。at … 今から何ミリ秒あと / until … ここで止める(溜めは放つ時・光線は消える時)
  const room = (x, name, rate) => {
    const t = now(), len = table && table.len && table.len[name]; voices = voices.filter((v) => v.end > t && !v.x.dead);
    while (voices.length >= MAX_VOICES) { let k = -1; voices.forEach((v, i) => { if (v.x.name !== 'crowd-bed' && (k < 0 || v.end < voices[k].end)) k = i; }); if (k < 0) break; voices.splice(k, 1)[0].x.stop(0.03); }
    voices.push({ x, end: t + (len || 1000) / rate });
  };
  const one = (h, name, at, db, until, rate = 1, fade = 0.03) => {
    const x = { name, dead: false, timers: [], player: null };
    x.stop = (sec) => { if (x.dead) return; x.dead = true; x.timers.forEach(clearTimeout); h.delete(x); if (x.player) { try { x.player.stop(sec); } catch (_) { /* もう終わっている */ } } };
    const start = () => {
      if (x.dead || typeof SuccessSound === 'undefined' || !SuccessSound || !SuccessSound.seFileHandle) return;
      const due = now(), opts = { db, now: true, wanted: () => { if (x.dead || now() - due > LATE_MS) return false; room(x, name, rate); return true; } };
      if (rate !== 1) opts.rate = rate;
      SuccessSound.seFileHandle(src(name), opts).then((p) => { if (!p) return; if (x.dead) p.stop(0); else x.player = p; });
    };
    h.add(x);
    if (at > 0) x.timers.push(setTimeout(start, at)); else start();
    if (until != null) x.timers.push(setTimeout(() => x.stop(fade), Math.max(0, until)));
    else x.timers.push(setTimeout(() => h.delete(x), Math.max(0, at) + 6000));
    return x;
  };
  const named = (name, i) => {
    if (name.includes('{m}')) return name.replace('{m}', String((i % 3) + 1));
    if (!name.includes('{n}')) return name;
    const c = turn.get(name) || 0; turn.set(name, c + 1); return name.replace('{n}', String((c % 2) + 1));
  };
  // 表の行を、この1手の時刻へ置く
  //   quiet … 「しん」と静まる瞬間(絵の hush)で、それより前から鳴っている音をすっと消す。hush に置いた音と、直前に鳴り出した音は残す
  const lay = (h, q, rows, db, late = 0, quiet = false) => (rows || []).forEach(([key, name, off, d, rate, step]) => {
    const [at, pick] = String(key).split('#');
    const hit = num(q.hit), multi = hit == null ? [] : (Array.isArray(q.multi) && q.multi.length ? q.multi : [0]).map((v) => hit + v);
    // 作り込んだ技の瞬間は、1手の行に「名前: 時刻」でそのまま入ってくる(stance: 170, roll1: 1264)。marks: { 名前: 当たりを 0 とした ms } でもよい。◯◯End があれば、そこで音を止める
    const marks = hit != null && q.marks && typeof q.marks === 'object' ? q.marks : {}, own = !quiet || ['hit', 'multi', 'mid', 'last'].includes(at) ? [] : [].concat(marks[at] == null ? [] : marks[at]).filter((v) => Number.isFinite(v)).map((v) => hit + v), end = quiet && num(marks[`${at}End`]) != null ? hit + marks[`${at}End`] : num(q[`${at}End`]);
    const times = own.length ? own : at === 'multi' ? multi : at === 'mid' ? multi.slice(0, -1) : at === 'last' ? multi.slice(-1)
      : at === 'stick' ? (q.stick || []).filter((_, i) => i === 0 || i === 2)
      : at === 'down' && num(q.down) == null ? (hit == null ? [] : [hit + 800]) : [].concat(q[at]).filter((v) => Number.isFinite(v));
    const hush = !quiet || at === 'hush' ? null : hit != null && num(marks.hush) != null ? hit + marks.hush : num([].concat(q.hush)[0]);
    const [from, to] = pick == null ? [0, 99] : pick.includes('-') ? pick.split('-').map((v, i) => (v === '' ? 99 * i : Number(v))) : [Number(pick), Number(pick)];
    times.slice(from, to + 1).forEach((t, i) => {
      const until = at === 'gather' && !own.length ? num(q.release) : name.startsWith('cannon-fire') && num(q.sustainEnd) != null ? q.sustainEnd + 60 : end;
      if (late > 0 && t + off - late < -LATE_MS) return;
      const still = hush != null && t + off < hush - 120 && (until == null || until > hush), stop = still ? hush : until;
      one(h, named(name, i), t + off - late, db + d - (at === 'stick' ? 5 * i : 0), stop == null ? null : stop - late, (rate || 1) * (step ? Math.pow(step, i) : 1), still ? 0.09 : 0.03);
    });
  });
  const stopAll = (h, sec) => [...h].forEach((x) => x.stop(sec));
  const bedStart = (at) => { if (bed) bed.stop(0.05); bed = one(live, 'crowd-bed', at || 0, BED_DB, null); bed.timers.push(setTimeout(() => { if (bedOn) bedStart(0); }, (at || 0) + BED_MS)); };
  const crowd = (v) => { if (!!v === bedOn) return; bedOn = !!v && on(); if (bedOn) bedStart(0); else if (bed) { bed.stop(0.4); bed = null; } };
  const move = (q, late = 0, trim = 0, land = 0) => { // trim … 全体の大きさのずらし(dB)。ビートクエストが、低い音を重ねて割れる技だけ下げる / land … 当たりの音だけのずらし(dB)。ビートクエストが、前に出す当たりの音(39-beat-quest-fx-se.jsx の BEAT_QUEST_HIT_SE)の後ろへ下げる
    const h = new Set(), handle = { stop: (sec = 0.12) => { stopAll(h, sec); live.delete(handle); } };
    const row = on() && q ? rowOf(q.name, q.fam) : null;
    if (!row) return handle;
    live.add(handle);
    const base = table.master + trim, fin = q.fin ? (row.go.some((r) => r[1].startsWith('cannon-charge')) && table.fin.mochiTechs.includes(q.name) ? 'mochi' : 'any') : '';
    lay(h, q, row.go, base + row.db, late, true);
    if (q.big) lay(h, q, table.big, base, late);
    if (q.res === 'guard' || q.res === 'evade') { lay(h, q, table[q.res], base, late); return handle; }
    lay(h, q, row.land, base + row.db + land + (fin === 'any' ? row.fin : fin || q.crit ? row.crit : 0), late, true);
    if (fin) { lay(h, q, table.fin[fin], base, late); lay(h, q, table.fin.down[q.body === 'rock' ? 'rock' : 'soft'], base, late); }
    else if (q.crit) lay(h, q, table.crit, base, late, true);
    // 会心ととどめは、放つ直前から当たりまで、ざわめきだけを引く
    if (bedOn && (q.crit || fin) && num(q.release) != null && num(q.hit) != null) { const x = { timers: [setTimeout(() => { if (bed) bed.stop(0.05); }, Math.max(0, q.release - 90 - late)), setTimeout(() => { if (bedOn) bedStart(0); }, Math.max(0, q.hit + 60 - late))] }; x.stop = () => { x.timers.forEach(clearTimeout); h.delete(x); }; h.add(x); }
    return handle;
  };
  const etc = (key, at = 0) => { const e = on() && table ? table.etc[key] : null; return e ? one(live, named(e[0], 0), at, table.master + e[1], null) : null; };
  // 記録の1行ぶん。時刻は絵(56-monsuc-boutfx-stage.jsx)と同じ: 登場の足音・字・踏み切りと着地・吹き飛んで落ちる・K.O.
  const TAKES = ['start', 'tech', 'move', 'guard', 'charge', 'blow', 'ko'];
  const takes = (e) => on() && !!e && TAKES.includes(e.ev) && !(e.ev === 'charge' && e.why === 'sulk');
  let turnH = null, turnPos = -1;
  const row = ({ e, q, late = 0, pos = 0, ended = false, win = null, rock = {} }) => {
    const skip = pos !== turnPos + 1 && turnPos >= 0, back = pos < turnPos; if (turnH && skip) turnH.stop(); if (skip) turnH = null; turnPos = pos;
    if (!on() || !table || back) return;
    const say = (key, at) => { if (at - late >= -LATE_MS) etc(key, Math.max(0, at - late)); };
    if (ended) { if (win === 'A') say('win', 0); return; }
    if (!takes(e)) return;
    if (e.ev === 'tech') { if (q) turnH = move(q, late); return; }
    if (e.ev === 'start') { [['A', 60], ['B', 280]].forEach(([k, s]) => { const n = rock[k] ? 2 : 3, d = rock[k] ? 700 : 460; for (let i = 1; i <= n; i++) say(rock[k] ? 'step-rock' : 'step-mochi', s + d * i / n); }); say('fight', 1780); say('fight2', 1780); say('fightCrowd', 1900); return; }
    if (e.ev === 'move') { if (e.why === 'blown') { say('blowSpin', 0); say('fall', 430); } else { say('hop', 0); say('land', 470); } return; }
    if (e.ev === 'guard') say('guardSet', 0); else if (e.ev === 'charge') say('charge', 0);
    else if (e.ev === 'blow') { say('blow', 40); say('blowHit', 230); } else if (e.ev === 'ko') { say('ko', 90); say('koCrowd', 300); }
  };
  // names の技に要る音の名前(重なりなし)。どの試合でも使う物も含む。名前は「種類/技」でもよい。
  //   解いた音の置き場は上限があり、先に読んだ物から手放すので、めったに鳴らない物(決着など)を先・技と観客を後に並べる
  //   tech … 技と守りの音だけでよい時(ビートクエスト)。足音・観客・会心・決着などは入れない
  const needOf = (names, tech = false) => {
    const out = new Set(), add = (n) => { const k = n.includes('{m}') ? ['1', '2', '3'] : n.includes('{n}') ? ['1', '2'] : ['']; k.forEach((v) => out.add(n.replace(/\{[nm]\}/, v))); };
    const rows = (l) => l.forEach((r) => add(r[1]));
    if (!table) return [];
    rows(table.guard);
    if (!tech) {
      Object.values(table.etc).forEach((e) => add(e[0]));
      ['evade', 'crit', 'big'].forEach((k) => rows(table[k]));
      rows(table.fin.any); rows(table.fin.down.rock); rows(table.fin.down.soft); if (names.some((n) => table.fin.mochiTechs.includes(n.split('/').pop()))) rows(table.fin.mochi);
    }
    names.forEach((n) => (n.includes('/') ? [table.tech[n] ? n : n.split('/').pop()] : [n, ...Object.keys(table.tech).filter((k) => k.endsWith(`/${n}`))]).forEach((k) => { const r = rowOf(k); if (r) { rows(r.go); rows(r.land); } }));
    if (!tech) out.add('crowd-bed'); // 観客は、めったに鳴らない物と技の後に読む(先に手放されないように)
    return [...out];
  };
  const open = async (names, tech = false) => { if (!on()) return false; const t = await load(); if (!t) return false; if (typeof SuccessSound !== 'undefined' && SuccessSound && SuccessSound.preloadFiles) SuccessSound.preloadFiles(needOf(Array.isArray(names) ? names : [], tech).map(src)); return true; };
  const close = () => { bedOn = false; bed = null; [...live].forEach((x) => x.stop(0.12)); live.clear(); turn.clear(); voices = []; turnH = null; turnPos = -1; };
  return { on, open, move, row, takes, etc, crowd, close, needOf, src, live: () => live.size, voices: () => voices.length };
})();
