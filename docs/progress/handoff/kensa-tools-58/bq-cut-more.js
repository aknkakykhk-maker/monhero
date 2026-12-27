// bq-cut-more.js(58): 戦いの切り替え・ガッツの演出の追加の点検。写しの tools/mode/ に置いて node tools/mode/zz-cut.js --part guts|cut|boss|lap で回す
//   guts … ガッツの演出を途中で押して飛ばした後、札の数字と帯が記録と合うか / cut … 二重に呼ぶ・演出が作れない・途中で壊れる・保存が遅い時に、戦いを作る回数と返す値
//   boss … 演出の長さごとに、ボスの登場が出るか / lap … 最後の場面の後に結果が出るか(周回を続けて)
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, fresh, until, coach, argOf }) => {
  const PART = argOf('--part', 'guts'), W = (ms) => page.waitForTimeout(ms), EP = Number(argOf('--ep', '5')), LEN = argOf('--len', '');
  if (process.argv.includes('--reduce')) await page.emulateMedia({ reducedMotion: 'reduce' }); // 端末の「動きを減らす」
  if (LEN) await ev((v) => { BEAT_QUEST_FX_LEN.pick = () => v; }, LEN);
  await fresh(EP);
  const Q = '[data-beat-quest-cut],[data-beat-quest-scene],[data-bq-plain],[data-beat-quest-quick],[data-beat-quest-charge]';
  const quiet = async () => { for (let i = 0; i < 120 && await page.$(Q); i++) { await ev((q) => document.querySelector(q)?.click(), Q); await W(100); } await coach(); await W(400); };
  const last = (n) => ev((k) => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, over: 'win', foe: { ...x.battle.foe, hp: 0 }, run: { ...x.battle.run, step: k < 0 ? x.battle.run.foes.length + k : k, dropTaken: 'x', drop: [] } } })), n);
  if (PART === 'guts') {
    for (const mode of ['rest', 'idle']) for (const at of [0, 60, 200, 380, 520, 700]) {
      await until(mode === 'rest' ? 'ally' : 'foe'); await quiet();
      await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: null, foe: { ...s.battle.foe, hp: 999999, hpMax: 999999 }, members: s.battle.members.map((m) => ({ ...m, guts: 20, hp: Math.round(m.hpMax * 0.6) })) } }))); await W(400);
      const r = await ev(async ([mode, at]) => { const nap = (ms) => new Promise((z) => setTimeout(z, ms)); void (mode === 'rest' ? beatQuestTurnRest() : beatQuestTurnIdle()); let c = null; for (let i = 0; i < 200 && !(c = document.querySelector('[data-beat-quest-charge]')); i++) await nap(10); if (!c) return { none: 1 }; if (at) { await nap(at); document.querySelector('[data-beat-quest-charge]')?.click(); } for (let i = 0; i < 100 && document.querySelector('[data-beat-quest-charge]'); i++) await nap(30); return { seen: 1 }; }, [mode, at]);
      await quiet(); await W(500);
      const z = await ev(() => { const b = BEAT_QUEST_STORE.get().battle, m = [...document.querySelectorAll('[data-beat-quest-mem]')]; return m.map((e, i) => ({ g: e.querySelector('.gt b')?.textContent, G: b.members[i].guts, h: e.querySelector('.lf b')?.textContent, H: b.members[i].hp, w: e.querySelector('.gt .bqv-bar i')?.style.width })); });
      must(r.seen && z.length && z.every((x) => Number(x.g) === x.G && Number(x.h) === x.H), `${mode} ${at ? at + 'ms で飛ばす' : '最後まで見る'}: ${z.map((x) => `ガッツ ${x.g}/${x.G} ライフ ${x.h}/${x.H}`).join(' | ')}${r.none ? '(演出なし)' : ''}`);
    }
  }
  if (PART === 'cut') {
    const run = async (name, breakIt) => {
      await fresh(EP); await quiet(); await last(0); await W(500);
      const r = await ev(async (k) => { const u = BEAT_QUEST_STORE.update, c = HTMLCanvasElement.prototype.getContext, a = Element.prototype.animate, id0 = BEAT_QUEST_STORE.get().battle.run.step; let n = 0, on = true; BEAT_QUEST_STORE.update = async (f) => { n++; if (k === 'slow') await new Promise((z) => setTimeout(z, 6000)); if (k === 'fail') throw Error('保存できない'); return u(f); };
        if (k === 'canvas') HTMLCanvasElement.prototype.getContext = function (...x) { return on ? null : c.apply(this, x); }; if (k === 'animate') Element.prototype.animate = function (...x) { if (on && this.closest && this.closest('[data-beat-quest-cut]')) throw Error('動きが作れない'); return a.apply(this, x); };
        const t = performance.now(), jobs = [beatQuestRunAdvance()]; if (k === 'twice') jobs.push(beatQuestRunAdvance()); const v = await Promise.all(jobs.map((j) => j.catch((e) => 'throw ' + e.message))); const ms = Math.round(performance.now() - t); const left = document.querySelectorAll('[data-beat-quest-cut]').length; await new Promise((z) => setTimeout(z, k === 'slow' ? 4000 : 500)); on = false; BEAT_QUEST_STORE.update = u; HTMLCanvasElement.prototype.getContext = c; Element.prototype.animate = a; const b = BEAT_QUEST_STORE.get().battle; return { n, v: v.map((x) => (x && typeof x === 'object' ? 'obj' : String(x))), ms, left, on: !!BEAT_QUEST_CUT.on, step: `${id0}→${b.run.step}`, over: String(b.over) }; }, breakIt);
      const okStep = breakIt === 'fail' ? '0→0' : '0→1'; must(r.step === okStep && !r.left && !r.on, `${name}: ${JSON.stringify(r)}`);
    };
    await run('ふつう', ''); await run('続けて2回', 'twice'); await run('絵の面が作れない', 'canvas'); await run('途中で壊れる', 'animate'); await run('保存に6秒', 'slow'); await run('保存できない', 'fail');
  }
  if (PART === 'boss') {
    for (const len of ['full', 'short', 'none']) { await ev((v) => { BEAT_QUEST_FX_LEN.pick = () => v; }, len); await fresh(EP); await quiet(); await last(-2); await W(500);
      const r = await ev(async () => { const seen = { cut: '', intro: 0, name: 0 }; BEAT_QUEST_BOSS_SEEN.key = ''; void beatQuestRunAdvance(); const t = performance.now(); while (performance.now() - t < 5000) { const c = document.querySelector('[data-beat-quest-cut]'); if (c) { seen.cut = c.dataset.beatQuestCut; if (c.querySelector('.nm b')) seen.name = 1; } if (document.querySelector('[data-beat-quest-boss-intro],[data-beat-quest-foe-entrance]')) seen.intro = 1; await new Promise((z) => setTimeout(z, 25)); } const b = BEAT_QUEST_STORE.get().battle; return { ...seen, foe: b.foe.kind, name2: b.foe.name }; });
      must(r.foe === 'boss' && (r.name || r.intro), `演出 ${len}: 切り替え ${r.cut}・名前 ${r.name}・登場 ${r.intro}(${r.name2})`); }
  }
  if (PART === 'lap') {
    for (let k = 0; k < 3; k++) {
      await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await W(500); const ok = await ev(() => beatQuestLapBegin(1, 2).then((x) => !!x, (e) => String(e))); await quiet();
      for (let i = 0; i < 40; i++) { const st = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return b ? { over: b.over, ended: !!b.run.ended, step: b.run.step } : null; }); if (!st || st.ended) break; await quiet(); await ev(async () => { const b = BEAT_QUEST_STORE.get().battle; if (b.over) { await beatQuestLapGo(); return; } await BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: Math.min(s.battle.foe.hp, 1) }, members: s.battle.members.map((m) => ({ ...m, hp: m.hpMax, guts: 99 })) } })); await beatQuestAutoDo(); }); await W(300); }
      await W(6500); const z = await ev(() => ({ scene: !!document.querySelector('[data-beat-quest-scene]'), battle: !!document.querySelector('[data-beat-quest-battle]'), cut: document.querySelectorAll('[data-beat-quest-cut]').length, ended: !!BEAT_QUEST_STORE.get().battle?.run?.ended, text: (document.querySelector('[data-beat-quest]')?.innerText || '').replace(/\s+/g, ' ').slice(0, 90) }));
      must(ok === true && z.ended && !z.battle && !z.cut, `周回 ${k + 1}回目: ${JSON.stringify(z)}`);
    }
  }
});
