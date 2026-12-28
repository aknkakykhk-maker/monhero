#!/usr/bin/env node
// ビートクエストの画面が、「本当に横に持った時」と「縦持ちのまま『横画面』で回した時」で同じ形か(社長 r1226-245「縦横ボタンの表示画面ひどすぎる」)。
//   node tools/mode/beat-quest-turned-same-check.js [--only map,hub,lab,fight,end,perk …] [--size 844x390,667x331,568x320] [--shots <フォルダ>] [--list] [--part a|b]
// 同じ画面を開いたまま、端末の大きさだけを 844×390(本当の横)→ 390×844 + 回転 に替え、見えている部品1つずつの場所と大きさを比べる。
//   3px より大きくずれた部品・片方だけに出る部品があれば NG。--list で、ずれた部品を全部出す
'use strict';
const { spawn } = require('child_process');
const arg = (k, d = '') => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const put = (over, extra) => `(async()=>{const s=BEAT_QUEST_STORE.get(),b=s.battle,last=b.run.foes.length-1;const nb={...b,over:'${over}',foe:{...b.foe,hp:0},run:{...b.run,...(${extra})}};BEAT_QUEST_SCENE_SEEN.key=beatQuestSceneKey(nb);await BEAT_QUEST_STORE.update(()=>({battle:nb,last:{won:${over === 'win'},dealt:2345,exp:120}}));})()`;
// 案内を、ids の段だけまだ見ていない事にして動かし直す
const guide = (ids) => `(async()=>{const all=BEAT_QUEST_TUTORIAL_STEPS.map((x)=>x.id);await beatQuestGuideRestart();beatQuestTutorialCache.seen.push(...all.filter((x)=>!${ids}.includes(x)));})()`;
const END = `step:last,settled:last,ended:true`;
// 窓は、向きを替えるたびに閉じて開き直す(向きのボタンは窓の下にあり、開けたまま回す事は無い)。3つ目が、閉じる手(1 は「閉じる」)・4つ目が、開き直す手(無ければ2つ目と同じ)・5つ目が、出ていないと比べた事にならない物
// 画面の名前と、そこへ行く手(選ぶ印・「t:」は字・「js:」は画面の中で走らせる物)
const GROUPS = {
  map: [['地図', ''], ['技セットの窓', '[data-beat-quest-map-techs-open]', 1], ['地図に戻る', 't:閉じる'], ['落ちる物の窓', 't:落ちる物', 1], ['修行の場', ['t:閉じる', '[data-beat-quest-train="c1_wheat"]']], ['クリアした話', ['js:[...document.querySelectorAll("button")].find(b=>b.innerText.trim()==="9").click()']], ['確率の窓', '[data-beat-quest-farm-odds]', 1]],
  hub: [['入口', 't:クエストへ'], ['酒場', '[data-rhythm-hub-masmon]', 1]],
  hub2: [['ステータス', ['t:クエストへ', '[data-rhythm-hub-status]']]],
  hub3: [['遊び方', ['t:クエストへ', '[data-beat-quest-howto-open]'], 1, '[data-beat-quest-howto-open]']],
  look: [['名前の窓', ['t:クエストへ', '[data-rhythm-hub-masmon]', '[data-beat-quest-look-open=name]'], '[data-beat-quest-look-skip]', ['[data-rhythm-hub-masmon]', '[data-beat-quest-look-open=name]']], ['染める窓', ['[data-beat-quest-look-skip]', '[data-rhythm-hub-masmon]', '[data-beat-quest-look-open=dye]'], '[data-beat-quest-look-skip]', ['[data-rhythm-hub-masmon]', '[data-beat-quest-look-open=dye]']]],
  lab: [['研究所', ['t:クエストへ', '[data-rhythm-hub-gear]']], ['防具を選ぶ', '[data-beat-quest-board-slot=armor]'], ['防具を替える', '[data-beat-quest-board-change]'], ['持ち物', ['[data-beat-quest-board-back]', '[data-beat-quest-gear-inv-open]']]],
  board: [['武器を選ぶ', ['t:クエストへ', '[data-rhythm-hub-gear]', '[data-beat-quest-board-change]']]],
  lab2: [['合体技の一覧', ['js:BEAT_QUEST_STORE.update((s)=>({combo:{...s.combo,found:[beatQuestComboShown()[0].id]}}))', 't:クエストへ', '[data-rhythm-hub-status]', '[data-beat-quest-combo-open]']]],
  lab3: [['育てる', ['t:クエストへ', '[data-rhythm-hub-gear]', '[data-beat-quest-farm-open]']]],
  coach: [['案内 地図', [`js:${guide("['lap']")}`], 0, undefined, '[data-beat-quest-coach]'], ['案内 戦利品', ['fresh:1', `js:${guide("['drops']")}`, `js:${put('win', `{${END},got:[],drop:['traveler_scarf','heal_flower','mu_horn'],dropTaken:''}`)}`], 0, undefined, '[data-beat-quest-coach]']],
  fight: [['戦い 味方の番', 'fresh:5'], ['戦い 効果の窓', '[data-bq-battle-effect]', 1], ['戦い 守る番', ['t:閉じる', 'js:beatQuestTurnRest()']], ['戦利品 3つ', `js:${put('win', "{drop:['kiki_ribbon_n','heal_flower','mu_horn'],dropTaken:''}")}`]],
  end: [['勝ち 選ぶ物3', ['fresh:1', `js:${put('win', `{${END},got:['bell_charm'],drop:['traveler_scarf','heal_flower','mu_horn'],dropTaken:''}`)}`]], ['勝ち 受け取った後', `js:${put('win', `{${END},got:['bell_charm','mu_horn'],drop:[],dropTaken:'mu_horn'}`)}`], ['負け', ['fresh:4', `js:${put('lose', `{${END},drop:[],dropTaken:''}`)}`]]],
  perk: [['アビリティ', 't:アビリティ']],
  talk: [['お話 題の帯', 'js:void beatQuestPlayStory("bq_ch1_ep5_start",null)'], ['お話 台詞', ['t:次へ', 't:次へ', 't:次へ']]],
};
// 1本で5分を超えると、落ちた時の回し直しがされないので、CI では2つに分ける(--part a / b。付けなければ全部)
const PARTS = { a: ['map', 'hub', 'hub2', 'hub3', 'look', 'coach', 'talk'], b: Object.keys(GROUPS).filter((g) => !['map', 'hub', 'hub2', 'hub3', 'look', 'coach', 'talk'].includes(g)) };
if (!process.env.BQ_SAME_GROUP) {
  // 組ごとに別のブラウザで同時に(4つまで)
  const names = (arg('--only') || require('../ci/parts').pick(['a', 'b']).flatMap((k) => PARTS[k]).join(',')).split(','); let bad = 0, at = 0;
  const one = () => new Promise((ok) => { const g = names[at++]; if (!g) return ok(false); let out = '';
    const p = spawn(process.execPath, [__filename, ...process.argv.slice(2).filter((x, i, l) => !['--size', '--part'].includes(x) && !['--size', '--part'].includes(l[i - 1])), '--size', '844x390'], { env: { ...process.env, BQ_SAME_GROUP: g, BQ_SAME_SIZES: arg('--size', '844x390,667x331,568x320') } });
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
    p.on('close', (c) => { if (c) bad++; console.log(`■ ${g}\n${out.replace(/^すべて OK\n?/m, '').trimEnd()}`); ok(true); }); });
  Promise.all([0, 1, 2, 3].map(async () => { while (await one()) { /* 次の組 */ } })).then(() => { console.log(bad ? `NG ${bad}組` : 'すべて OK'); process.exit(bad ? 1 : 0); });
} else require('./lib/beat-quest-battle-page')(async ({ page, ev, fresh, must, SHOTS }) => {
  const group = process.env.BQ_SAME_GROUP, sizes = process.env.BQ_SAME_SIZES.split(',').map((s) => s.split('x').map(Number)), list = process.argv.includes('--list');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const turn = async (w, h, rot) => { if (!rot) await ev(() => releaseScreenOrientation()); await page.setViewportSize(rot ? { width: h, height: w } : { width: w, height: h }); if (rot) await ev(() => { applyForcedRotation(true); }); await page.waitForTimeout(1000); };
  // 見えている部品の場所(器の中の座標)。動きは止めて、終わりの形で比べる
  const measure = () => ev(() => {
    document.getAnimations().forEach((a) => { try { const t = a.effect.getComputedTiming(); if (t.iterations === Infinity) { a.pause(); a.currentTime = 0; } else a.finish(); } catch (e) { /* 終わりの無い動き */ } });
    const R = RHYTHM_VIEW_ROTATION, turned = R.active(), W = turned ? innerHeight : innerWidth, H = turned ? innerWidth : innerHeight, out = [], seen = new Map();
    const roots = [...document.querySelectorAll('[data-mh-screen],[data-beat-quest-map],[role="dialog"],[data-event-story],[data-beat-quest-coach]')].filter((e) => !e.parentElement.closest('[data-mh-screen],[data-beat-quest-map],[role="dialog"],[data-event-story]'));
    for (const root of roots) for (const e of [root, ...root.querySelectorAll('*')]) {
      if (/^(STYLE|SCRIPT|WBR|BR|path|circle|g|line|polyline|rect)$/.test(e.tagName) || e.closest('svg') !== null && e.tagName !== 'svg' || e.closest('.road-world .rt') /* 地図の道の絵は、これまでで一番高い時の大きさを持ち続ける作り(焼き直さない) */ || e.closest('[data-rhythm-orientation-toggle],[data-rhythm-orientation-note]')) continue;
      const q = R.rectOf(e); if (!q || q.width < 2 || q.height < 2 || getComputedStyle(e).visibility === 'hidden') continue;
      const mark = [...e.attributes].find((a) => /^data-(?!mh-|open|more)/.test(a.name)), name = `${e.tagName.toLowerCase()}${mark ? `[${mark.name}]` : ''}.${String(e.className.baseVal ?? e.className).split(' ').slice(0, 2).join('.')}「${(e.children.length ? '' : e.textContent).trim().slice(0, 14)}」`;
      const n = seen.get(name) || 0; seen.set(name, n + 1);
      if (q.right < 0 || q.bottom < 0 || q.left > W || q.top > H) continue;
      out.push([`${name}#${n}`, Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height), e.__bqMore ? e.hasAttribute('data-more') : null, e.__bqMore ? `中身 ${e.scrollHeight}・見える所 ${e.clientHeight}・送り ${Math.round(e.scrollTop)}・段 ${[...e.children].map((c) => c.offsetHeight).join(',')}` : '', !!e.__bqMore && (e.scrollHeight - e.clientHeight - e.scrollTop > 6) !== e.hasAttribute('data-more')]);
    }
    return out;
  });
  // 立ち絵は、武器を持った絵が焼き上がると差し替わる(大きさも変わる)。焼く列が空になるまで待つ。遅い台では、差し替わる前の絵を片方の向きだけで測って、ずれに見えていた
  const baked = () => Promise.race([page.waitForTimeout(20000), ev(async () => { for (;;) { const q = beatQuestArtQueue; await q; await new Promise((ok) => setTimeout(ok, 60)); if (q === beatQuestArtQueue) return; } })]);
  // 画面が出て、見えている絵が全部読めて、3回続けて同じ形になるまで待って測る(敵の置き場所は、絵を読んだ後に決まる。その前に測ると、ずれに見える)
  const settled = async () => {
    await page.waitForFunction(() => [...document.images].every((i) => i.complete || !i.getClientRects().length), null, { timeout: 15000 }).catch(() => {});
    await baked(); let p = await measure(), same = 0; for (let i = 0; i < 40 && (same < 2 || !p.length); i++) { await page.waitForTimeout(300); await baked(); const q = await measure(); same = JSON.stringify(q) === JSON.stringify(p) ? same + 1 : 0; p = q; } return p;
  };
  const walk = async (name, go) => {
    for (const s of [].concat(go)) { if (!s) continue;
      if (s.startsWith('fresh:')) await fresh(Number(s.slice(6)));
      else if (s.startsWith('js:')) await page.evaluate(s.slice(3)).catch((e) => must(false, `${name}: ${String(e.message).slice(0, 160)}`));
      else { let hit = false; for (let i = 0; i < 40 && !hit; i++) { if (i) await page.waitForTimeout(250); hit = await ev((q) => { /* 重い台では、押す物が遅れて出る */ const b = q.startsWith('t:') ? [...document.querySelectorAll('button,[role="button"]')].reverse().find((x) => x.getClientRects().length && x.innerText.includes(q.slice(2))) : document.querySelector(q); if (b) b.click(); return !!b; }, s); } if (!hit) must(false, `${name}: 「${s}」が無い(画面の道が変わったら GROUPS を直す)`); }
      await page.waitForTimeout(500); }
  };
  let no = 0;
  for (const [name, go, win, again = go, need] of GROUPS[group]) {
    await walk(name, go);
    for (const [w, h] of sizes) {
      await turn(w, h, false); if (win) await walk(name, [win === 1 ? 't:閉じる' : win, again].flat()); const a = await settled(), f = `${SHOTS}/${group}-${++no}-${w}x${h}`;
      if (SHOTS) { require('fs').mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${f}-yoko.png` }); }
      await turn(w, h, true); if (win) await walk(name, [win === 1 ? 't:閉じる' : win, again].flat()); const b = await settled(); if (SHOTS) await page.screenshot({ path: `${f}-rot.png` });
      const B = new Map(b.map((x) => [x[0], x])), A = new Map(a.map((x) => [x[0], x])), diff = [];
      for (const x of a) { const y = B.get(x[0]); if (!y) diff.push(`${x[0]} 回すと無い`); else { const d = Math.max(...[1, 2, 3, 4].map((i) => Math.abs(x[i] - y[i]))); if (d > 3) diff.push(`${x[0]} ${x.slice(1, 5)} → ${y.slice(1, 5)}`); if (x[5] !== y[5]) diff.push(`${x[0]} 「下に続き」の印 ${x[5] ? '有り' : '無し'}(${x[6]}) → ${y[5] ? '有り' : '無し'}(${y[6]})`); } }
      for (const y of b) if (!A.has(y[0])) diff.push(`${y[0]} 回した時だけ出る`);
      for (const [l, dir] of [[a, '本当の横'], [b, '回した横']]) for (const x of l) if (x[7]) diff.push(`${x[0]} ${dir}で「下に続き」の印が中身と合わない(${x[6]})`);
      if (need) must([a, b].every((l) => l.some((x) => x[0].includes(need.slice(1, -1)))), `${name} ${w}×${h}: ${need} が、どちらの向きでも出ている`);
      must(!diff.length, `${name} ${w}×${h}: 部品 ${a.length} のうち、ずれた物 ${diff.length}${diff.length ? (list ? '\n    ' : ' — ') + diff.slice(0, list ? 400 : 4).join(list ? '\n    ' : ' / ') : ''}`);
    }
    await turn(sizes[0][0], sizes[0][1], false); if (win) await walk(name, [win === 1 ? 't:閉じる' : win, again].flat());
  }
});
