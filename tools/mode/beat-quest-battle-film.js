#!/usr/bin/env node
// ビートクエスト: 戦いの1手の演出を、30コマ/秒で1コマずつ撮って、音つきの動画にする(時計を止めて1コマずつ進めるので、検査機の描く速さに左右されない)。
//   node tools/mode/beat-quest-battle-film.js --out <フォルダ> [--size 390x844] [--scenes foe1,foeall] [--rotate] [--ep 5] [--tag now] [--reduce] [--len short|none] [--rate 0.55] [--pale]
//   --first-volume … --bgm の曲を、最初の音量(曲38・効果音34)の比べで入れる(--real と一緒に使うと、遊ぶ人が最初に聞く大きさ)
//   --rate … foe1・foeall の成績(0.95 = 金色のシールドと「GREAT GUARD!」・0.7 = 水色・0.3 = 割れる)
//   場面: foe1 1体が受ける / foeall 全員が受ける / fall1・fallall・falllose 仲間が1体・2体・全員倒れる / brace 大技を受け止める(--ep 7) / idle 何もしない(敵の番)/ rest ガッツをためる / heal 回復のわざ / hit 味方の攻撃 / win 手下をたおす / boss ボスをたおす / burn 敵の番の終わりに倒れる
//         cutfirst 物語 → はじめての戦い(第1話)/ cutstory 物語 → 戦い(--ep の話)/ cutnext 次の戦い / cutboss ボス戦へ / cutquick 周回の始まり / cutslow 用意に3秒かかる時
//         lvup1 ボスをたおす → 1体だけレベルアップ → 結果 / lvup3 同じく3体 / lvup0 だれも上がらない / lvshare0 共有経験値で上がらない時の形(いまの画面は、必ず1つ以上上がる量しか選べないので、場面だけを出す)/ lvshare 共有経験値を分けてレベルアップ(--scenes の最後に置く)
//   出す物: <tag>-<場面>-<大きさ>.mp4 とコマの並び(<同じ名前>/f0000.jpg・音と体力の記録 log.json)。保存は撮るブラウザの中だけ
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.resolve(__dirname, '../..'), G = path.join(ROOT, 'monster-hero');
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, has, coach, fresh, until, argOf, W, H }) => {
  // --live-css … 札の見た目(39-beat-quest-life-plate.jsx の CSS)だけを、組み立て直さずに今の編集元の物へ差し替えて撮る
  const flag = (k) => process.argv.includes(k), OUT = path.resolve(argOf('--out', 'battle-film')), SC = argOf('--scenes', 'foe1').split(','), TAG = argOf('--tag', 'now'), EP = Number(argOf('--ep', 5)), FPS = 30, ROT = flag('--rotate'), LEN = argOf('--len', ''); fs.mkdirSync(OUT, { recursive: true });
  if (flag('--live-css')) await ev((css) => { const put = () => document.querySelectorAll('style').forEach((x) => { if (x.textContent.includes(BEAT_QUEST_LIFE_CSS)) x.textContent = x.textContent.replace(BEAT_QUEST_LIFE_CSS, () => css); }); new MutationObserver(put).observe(document.body, { childList: true, subtree: true }); put(); }, fs.readFileSync(path.join(G, 'src/parts/39-beat-quest-life-plate.jsx'), 'utf8').split('const BEAT_QUEST_LIFE_CSS = `')[1].split('`;')[0]);
  if (flag('--reduce')) await page.emulateMedia({ reducedMotion: 'reduce' });
  if (LEN) await ev((v) => { BEAT_QUEST_FX_LEN.pick = () => v; }, LEN);
  if (flag('--pale')) await ev(() => Object.defineProperty(BEAT_QUEST_PALE, 'now', { get: () => { const b = BEAT_QUEST_STORE.get().battle; return !(b && b.over === 'win'); }, set: () => {} })); // 第2話をまだ終えていない形(--ep 2)
  await ev(() => {
    const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), F = window.__film = { on: false, t: 0, q: [], se: [], bgm: [], seen: new Map(), timers: [] };
    performance.now = () => (F.on ? F.t : real()); window.requestAnimationFrame = (f) => (F.on ? F.q.push(f) : raf(f)); const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window); F.real = (ms) => new Promise((r) => st(r, ms));
    window.setTimeout = (f, ms = 0, ...a) => { if (!F.on || ms < 30 || typeof f !== 'function') return st(f, ms, ...a); const id = st(() => {}, 1e8); F.timers.push({ at: F.t + ms, f, a, id }); return id; };
    window.clearTimeout = (id) => { F.timers = F.timers.filter((x) => x.id !== id); ct(id); };
    const play = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (src, o = {}) => { if (!F.on) return play(src, o); const row = [Math.round(F.t - F.t0), String(src).split('?')[0], o.db || 0, o.rate || 1, 0]; F.se.push(row); return Promise.resolve({ stop: () => { row[4] = Math.round(F.t - F.t0); } }); };
    // 曲の切り替わり [時刻, 種類, 曲]。戦いの間の曲は、本当は叩いた曲の続き(動画では手下戦の曲で代わりにする)
    for (const k of ['playBGM', 'fadeToBGM', 'fadeOutBGM', 'stopBGM']) { const f = Audio_[k]; Audio_[k] = (...a) => { if (F.on) F.bgm.push([Math.round(F.t - F.t0), k, k === 'fadeOutBGM' ? a[0] : a[0] || '']); return F.on && k === 'fadeOutBGM' ? Promise.resolve() : f(...a); }; }
    F.begin = () => { F.t = real(); F.t0 = F.t; F.bgm = []; F.se = []; F.seen.clear(); F.on = true; F.hold(); };
    F.hold = () => { for (const a of document.getAnimations()) if (!F.seen.has(a)) { let c = 0; try { c = Number(a.currentTime) || 0; a.pause(); } catch (e) { continue; } F.seen.set(a, { t: F.t, c }); } };
    // 速さ(playbackRate)を途中で変える動きがあるので、1コマごとに足していく
    F.step = async (ms) => { F.t += ms; F.hold(); for (const [a, s] of F.seen) { try { s.c += (F.t - s.t) * (a.playbackRate || 1); s.t = F.t; const e = a.effect && a.effect.getComputedTiming().endTime; if (Number.isFinite(e) && s.c >= e) { F.seen.delete(a); a.finish(); } else a.currentTime = s.c; } catch (e) { F.seen.delete(a); } }
      const due = F.timers.filter((x) => x.at <= F.t); F.timers = F.timers.filter((x) => x.at > F.t); due.sort((x, y) => x.at - y.at).forEach((x) => { try { x.f(...x.a); } catch (e) { console.error(e); } }); const q = F.q; F.q = []; q.forEach((f) => f(F.t)); await F.real(0); await F.real(0); F.hold(); };
    F.end = () => { F.on = false; for (const a of F.seen.keys()) { try { a.play(); } catch (e) { /* 終わった動き */ } } const q = F.q; F.q = []; q.forEach((f) => raf(f)); F.timers.forEach((x) => st(x.f, Math.max(0, x.at - F.t), ...x.a)); F.timers = []; };
  });
  const SCN = '[data-beat-quest-cut],[data-beat-quest-scene],[data-bq-plain],[data-beat-quest-quick],[data-beat-quest-charge],[data-beat-quest-grow]';
  const film = async (name, act, max = 6, lead = 0.4, tail = 0.8, each = null) => {
    const id = `${TAG}-${name}-${W}x${H}${ROT ? '-kaiten' : ''}`, d = path.join(OUT, id); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
    const hp0 = await ev(() => (BEAT_QUEST_STORE.get().battle || { members: [] }).members.map((m) => m.hp)); await ev(() => window.__film.begin());
    const go = Math.round(lead * FPS), rows = []; let seen = 0, stop = Math.round(max * FPS), i = 0;
    for (; i < stop; i++) {
      if (i === go) await act(); else if (i > go && each) await each(); if (i >= go) for (let k = 0; k < 150; k++) { await page.waitForTimeout(i < go + 3 ? 40 : 0); const w = await ev(() => { window.__film.hold(); const b = BEAT_QUEST_STORE.get().battle, on = document.querySelector('[data-beat-quest-scene],.mhqs'); return !!(b && on && !document.querySelector('[data-bq-plain],[data-beat-quest-quick],[data-beat-quest-charge]') && BEAT_QUEST_BOUT.of(b) && ['wait'].includes(BEAT_QUEST_BOUT.state(b))); }); if (!w) break; await page.waitForTimeout(60); } // 絵の用意は本当の時間で待つ
      await ev((ms) => window.__film.step(ms), 1000 / FPS);
      const r = await ev((q) => { const e = document.querySelector(q); return e ? 1 : 0; }, SCN); rows.push(r); if (r) seen = i; if (seen && !r && stop > i + tail * FPS) stop = Math.min(stop, Math.round(i + tail * FPS));
      await page.screenshot({ path: path.join(d, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 88 });
    }
    const se = await ev(() => window.__film.se), bgm = await ev(() => window.__film.bgm), b = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; window.__film.end(); return b ? { log: b.log[b.log.length - 1], hp: b.members.map((m) => m.hp), over: b.over } : null; });
    fs.writeFileSync(path.join(d, 'log.json'), JSON.stringify({ hp0, ...b, se, bgm, rows }, null, 1));
    const ok = se.filter((x) => fs.existsSync(path.join(G, x[1]))), a = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(d, 'f%04d.jpg')]; ok.forEach((x) => a.push('-i', path.join(G, x[1])));
    const fl = ok.map((x, k) => `[${k + 1}:a]aresample=44100,aformat=channel_layouts=stereo,${x[3] !== 1 ? `asetrate=${Math.round(44100 * x[3])},aresample=44100,` : ''}${x[4] ? `atrim=0:${Math.max(0.03, (x[4] - x[0]) / 1000)},` : ''}volume=${x[2]}dB,adelay=${x[0]}:all=1[a${k}]`); fl.push(ok.length ? ok.map((_, k) => `[a${k}]`).join('') + `amix=inputs=${ok.length}:normalize=0:dropout_transition=0,alimiter=limit=0.9,apad[a]` : 'anullsrc=r=44100:cl=stereo[a]');
    if (flag('--bgm')) { const LV = name.startsWith('lv') || flag('--first-volume'); // レベルアップは、最初の音量(曲38・効果音34)の比べのまま(曲は効果音より10.7dB 小さい)
      // 曲も入れる: 戦いの曲 → 消える → 勝ちの曲。大きさは耳で確かめるための目安
      const url = await ev(() => ['senjou_no_shippuu', 'original_boss', 'monsuc_win'].map((k) => String((Audio_.audioUrl && Audio_.audioUrl(k)) || ''))), file = (u) => { try { return path.join(G, decodeURIComponent(new URL(u, 'http://x/monster-hero/').pathname).replace(/^\/monster-hero\//, '')); } catch (e) { return ''; } };
      const out = bgm.find((x) => x[1] === 'fadeOutBGM'), win = bgm.find((x) => x[2] === 'monsuc_win'), A = file(url[name.includes('boss') ? 1 : 0]), B = file(url[2]), cut = out || win; let k = ok.length;
      const add = (f, chain) => { if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return; a.push('-i', f); k += 1; fl.push(`[${k}:a]aresample=44100,aformat=channel_layouts=stereo,${chain}[b${k}]`); extra.push(`[b${k}]`); }, extra = [];
      add(A, `atrim=40:60,asetpts=PTS-STARTPTS,volume=${LV ? -10.7 : -15}dB${cut ? `,afade=t=out:st=${cut[0] / 1000}:d=${(out ? out[2] : 300) / 1000}` : ''}`); if (win) add(B, `atrim=0:20,volume=${LV ? -10.7 : -9}dB,adelay=${win[0]}:all=1`);
      if (extra.length) { const last = fl.findIndex((x) => /\[a\]$/.test(x)); fl[last] = fl[last].replace(/\[a\]$/, '[s]'); fl.push(`[s]${extra.join('')}amix=inputs=${extra.length + 1}:normalize=0:duration=longest,alimiter=limit=0.9,apad[a]`); }
    }
    // --real … 音を持ち上げず、最初の設定(効果音34・曲38)で本当に出る大きさにする(効果音の口は 0.34 の3乗 = -28.1dB)。小さいのが正しい
    if (flag('--real')) { const last = fl.findIndex((x) => /\[a\]$/.test(x)); fl[last] = fl[last].replace(/\[a\]$/, '[r]'); fl.push('[r]volume=-28.1dB[a]'); }
    const mp4 = path.join(OUT, `${id}.mp4`); execFileSync('ffmpeg', [...a, '-filter_complex', fl.join(';'), '-map', '0:v', '-map', '[a]', '-t', String(i / FPS), '-vf', `${ROT ? 'transpose=2,' : ''}scale='trunc(iw/2)*2':'trunc(ih/2)*2'`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'fast', '-c:a', 'aac', '-movflags', '+faststart', mp4]);
    must(rows.some(Boolean), `${id}: 場面が ${(rows.filter(Boolean).length / FPS).toFixed(2)}秒 出た・音 ${ok.length}個・曲 ${JSON.stringify(bgm)}・体力 ${hp0} → ${b ? b.hp : '-'}`);
  };
  const quiet = async () => { for (let i = 0; i < 100 && await has(SCN); i++) { await ev((q) => document.querySelector(q)?.click(), SCN); await page.waitForTimeout(100); } await coach(); await page.waitForTimeout(500); };
  const start = async () => { await fresh(EP); if (ROT) await ev(() => RHYTHM_VIEW_ROTATION.set(RHYTHM_VIEW_ROTATION.preferredAngle())); await quiet(); };
  const done = (rate, x = {}) => ev(async ([r, y]) => { const n = 40, g = Math.round(n * r); await beatQuestTurnDone({ judgments: { MARVELOUS: g, MISS: n - g }, fullCombo: g === n, cleared: true, precise: g, maxCombo: g }, { turn: true, techId: null, ...y }); }, [rate, x]);
  const foeTurn = async (all) => { for (let i = 0; i < 24; i++) { await until('foe'); await quiet(); const t = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return beatQuestTechTarget(beatQuestFoeTechNow(b)) === 'all'; }); if (t === all) return true; await done(1); await page.waitForTimeout(200); await quiet(); } return false; };
  const full = (k) => ev((v) => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, hp: Math.round(m.hpMax * v), guts: 40 })) } })), k);
  await start();
  for (const s of SC) {
    if (s.startsWith('cut')) { // 画面の切り替え(39-beat-quest-cut.jsx)
      const last = (n) => ev((k) => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, over: 'win', foe: { ...x.battle.foe, hp: 0 }, run: { ...x.battle.run, step: k < 0 ? x.battle.run.foes.length + k : k, dropTaken: 'x', drop: [] } } })), n);
      if (s === 'cutfirst' || s === 'cutstory') { // cutfirst は第1話(初めての戦いの、長い切り替え)・cutstory は --ep の話
        const no = s === 'cutfirst' ? 1 : EP, KEY = 'mh_beat_quest_open_story_v2', old = await ev(([k, one]) => { const v = localStorage.getItem(k); if (one) localStorage.setItem(k, JSON.stringify({ v: 1, started: [], cleared: [] })); return v; }, [KEY, no === 1]);
        await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(600); await ev((n) => { void beatQuestStoryBegin(n, 2); }, no); for (let k = 0; k < 120 && !(await ev(() => !!document.querySelector('[data-event-story]'))); k++) await page.waitForTimeout(100); await page.waitForTimeout(2500);
        // お話は1回押しただけでは終わらない事がある(確かめの窓・次のお話)。閉じるまで、1コマごとに押す
        const push = () => ev(() => { const e = document.querySelector('[data-event-story]:not([data-beat-quest-cut-hold] *)'); if (!e || document.querySelector('[data-beat-quest-cut]')) return; ([...e.querySelectorAll('button')].find((x) => /^スキップ/.test((x.innerText || '').trim())) || e).click(); });
        await film(s, push, 9, 0.5, 0.7, push); await ev(([k, v]) => { if (v) localStorage.setItem(k, v); }, [KEY, old]);
      }
      else if (s === 'cutquick') { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(600); await film(s, () => ev(() => { void beatQuestLapBegin(1, 2); }), 4, 0.4, 0.7); }
      else { await last(s === 'cutboss' ? -2 : 0); await page.waitForTimeout(600); if (s === 'cutslow') await ev(() => { const f = BEAT_QUEST_STORE.update, F = window.__film; BEAT_QUEST_STORE.update = async (g) => { BEAT_QUEST_STORE.update = f; await new Promise((ok) => setTimeout(ok, 3000)); return f(g); }; }).catch(() => {}); await film(s, () => ev(() => { void beatQuestRunAdvance(); }), 7, 0.4, 0.7); }
      await page.waitForTimeout(800); await start(); continue;
    }
    if (s === 'lvshare') { // 共有経験値を分ける画面から
      await ev(() => BEAT_QUEST_STORE.update((x) => ({ battle: null, party: { ...x.party, members: x.party.members.map((m, i) => ({ ...m, exp: beatQuestExpAtLv(i ? 10 + i : 7) + 20 })) }, farmOk: true, farm: { ...x.farm, exp: 5200, raw: { ...(x.farm.raw || {}), exp: 5200 } } }))); await page.waitForTimeout(900);
      const push = async (what, f, a) => { for (let k = 0; k < 40; k++) { await coach(); if (await ev(f, a)) { await page.waitForTimeout(500); return; } await page.waitForTimeout(150); } if (argOf('--shots', '')) await page.screenshot({ path: path.join(OUT, 'stuck.jpg'), type: 'jpeg' }); throw new Error(`${what} が出ない`); }, tap = (q) => push(q, (v) => { const e = document.querySelector(v); if (e) e.click(); return !!e; }, q);
      await push('地図の「クエストへ」', () => { const e = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /クエストへ/.test(x.textContent + (x.getAttribute('aria-label') || ''))); if (e) e.click(); return !!e; }); await push('装備工房', () => { const e = [...document.querySelectorAll('[data-rhythm-hub] button')].find((x) => /ステータス/.test(x.textContent)); if (e) e.click(); return !!e; });
      await tap('[data-beat-quest-share-open]'); const lv = Number(argOf('--to', 10)); for (let k = 0; k < 9 && !(await ev((n) => new RegExp(`→ ${n}$`).test(document.querySelector('[data-beat-quest-gear="share"] .big b')?.textContent || ''), lv)); k++) { await ev(() => document.querySelector('[data-beat-quest-share-up]')?.click()); await page.waitForTimeout(150); }
      await tap('[data-beat-quest-share-go]'); await film(s, () => ev(() => document.querySelector('[data-beat-quest-share-yes]')?.click()), 7, 0.6, 1.2); return;
    }
    if (s === 'lvshare0') { await ev(() => { const st = BEAT_QUEST_STORE.get(), m = st.party.members[0], a = { ...m, exp: beatQuestExpAtLv(7) + 40 }, z = { ...m, exp: a.exp + 90 }, h = document.createElement('div'); h.id = 'lvs0'; document.body.append(h); window.__lvs0 = () => { const r = ReactDOM.createRoot(h); r.render(React.createElement(BeatQuestGrow, { grow: beatQuestGrowOf(st, [[a, z]], { exp: 90, use: true }), onDone: () => r.unmount() })); }; }); await film(s, () => ev(() => window.__lvs0()), 5, 0.4, 0.6); continue; }
    if (/^lvup[013]$/.test(s)) { // 最後の相手を倒す → レベルアップ → 結果
      await ev((all) => BEAT_QUEST_STORE.update((x) => { const b = x.battle, F = b.run.foes; return { party: { ...x.party, members: x.party.members.map((m, i) => ({ ...m, exp: all === 3 || (all && !i) ? beatQuestExpAtLv([4, 9, 8][i]) - 6 : beatQuestExpAtLv(8 + i) + 40 })) }, battle: { ...b, foe: { ...b.foe, ...F[F.length - 1], hp: 5, hpMax: 900, techs: b.foe.techs }, run: { ...b.run, step: F.length - 1 } } }; }), Number(s[4]));
      await until('ally'); await ev(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, foe: { ...x.battle.foe, hp: 5, hpMax: 900 } } }))); await full(0.8); await quiet();
      const id = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return b.members[beatQuestTurnNow(b).i].techs[0]; }); await film(s, () => done(0.8, { techId: id }), 16, 0.3, 3); must(await ev(() => !!document.querySelector('[data-beat-quest-run-result]')), `${s}: 場面の後に結果の画面が出る`); await start(); continue;
    }
    if (s === 'fall1' || s === 'fallall' || s === 'falllose') { // 仲間が倒れる: 1体を狙う技 / 全員の技で2体 / 全員
      const all = s !== 'fall1'; must(await foeTurn(all), `${s} の番が来た`); await ev((k) => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, members: x.battle.members.map((m, i) => ({ ...m, hp: k === 'fallall' && i === 1 ? m.hpMax : 5 })) } })), s); await quiet(); await film(s, () => done(0.2), 8, 0.4, 1); await start();
    }
    if (s === 'foe1' || s === 'foeall') { await page.evaluate(() => { window.__gg = 0; new MutationObserver(() => { if (document.querySelector('[data-beat-quest-great-guard]')) window.__gg++; }).observe(document.body, { childList: true, subtree: true }); }); must(await foeTurn(s === 'foeall'), `${s} の番が来た`); await full(0.85); await quiet(); await film(s, () => done(Number(argOf('--rate', 0.55)))); console.log(`「GREAT GUARD!」の字: ${(await ev(() => window.__gg)) ? '出た' : '出ない'}`); }
    else if (s === 'brace') { // 大技を受け止める: その話のボスとの戦いを、決め技が来る4ラウンド目の敵の番にして、敵の攻撃を下げておく(受け止めたかは本体の計算)
      await until('foe'); await ev((no) => BEAT_QUEST_STORE.update((x) => { const b = x.battle, n = beatQuestTurnStart({ party: x.party, boss: beatQuestStoryBossOf(no), tier: 2, equip: null, progression: true, ch: 1 }); return { battle: { ...n, armed: true, run: { ...b.run, step: b.run.foes.length - 1 }, members: b.members, queue: [{ who: 'foe', i: 0 }, ...b.queue.filter((q) => q.who !== 'foe')], round: 4, aw: 1, foe: { ...n.foe, quirks: beatQuestQuirksOf(n.bossId, 'boss'), acts: 3, actAt: 3 } } }; }), EP);
      await full(0.85); await page.waitForTimeout(1500); await quiet(); must(await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return beatQuestBraceNow(b) && beatQuestBraceReady(b); }), '大技の番で、受け止める用意ができている'); await film(s, () => done(Number(argOf('--rate', 0.95))), 7);
      const got = await ev(() => { const l = BEAT_QUEST_STORE.get().battle.log.slice(-1)[0]; return { quirk: l.quirk || [], rate: l.rate, gold: beatQuestFoeGuardLv(l) }; }); must(got.quirk.includes('brace') && got.gold === 2, `受け止めた・金色のシールド ${JSON.stringify(got)}`);
    }
    else if (s === 'cover' || s === 'long') { // かばう(2体が受ける)/ 長い名前と4けたのライフ。記録の1行だけ作って場面を出す(計算は通さない)
      await until('foe'); await full(0.9); if (s === 'long') await ev(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, members: x.battle.members.map((m, i) => ({ ...m, name: ['ミケランジェロ', 'さくらもち丸', 'ポチ'][i], hp: 2345, hpMax: 2880 })) } }))); await quiet();
      await film(s, () => ev((all) => BEAT_QUEST_STORE.update((x) => { const b = x.battle, h0 = b.members.map((m) => m.hp), vs = all ? [1105, 96, 1210] : [40, 130, 0], h1 = h0.map((v, i) => Math.max(0, v - vs[i])), t = beatQuestFoeTechNow(b); return { battle: { ...b, members: b.members.map((m, i) => ({ ...m, hp: h1[i] })), log: [...b.log, { k: 'foe', tech: t.name, target: all ? 'all' : 'one', aim: all ? -1 : 0, rate: 40, q: 40, v: vs.reduce((n, v) => n + v, 0), h0, h1, vs }] } }; }), s === 'long'));
    }
    else if (s === 'heal') {
      await until('ally'); await full(0.5); await quiet();
      await film(s, () => ev(() => BEAT_QUEST_STORE.update((x) => { const b = x.battle, h0 = b.members.map((m) => m.hp), h1 = b.members.map((m, i) => (i < 2 ? Math.min(m.hpMax, m.hp + 120) : m.hp)), i = beatQuestTurnNow(b).i; return { battle: { ...b, members: b.members.map((m, k) => ({ ...m, hp: h1[k] })), log: [...b.log, { k: 'heal', sup: 'heal', i, tech: '癒しの歌', id: '', rate: 90, v: 240, h0, h1 }] } }; })));
    }
    else if (s === 'help' || s === 'helpheal') { // 味方だけを助ける技(毎ラウンド回復 / その場の回復)。記録は攻撃と同じ k: 'ally' で、help が付く
      await until('ally'); await full(0.5); await quiet();
      await film(s, () => ev((heal) => BEAT_QUEST_STORE.update((x) => { const b = x.battle, i = beatQuestTurnNow(b).i, t = { id: 'wa:film', from: 'arm', form: 'bell', name: heal ? '毛づくろい' : '癒しの遠吠え', help: heal ? 'ライフ12%回復' : '毎ラウンド ライフ5%回復', power: 0, guts: 16, armRole: heal ? { heal: 0.12, turns: 0 } : { regen: 0.05, turns: 3 } }, h0 = b.members.map((m) => m.hp), h1 = heal ? b.members.map((m) => Math.min(m.hpMax, m.hp + 90)) : h0, hl = h1.reduce((n, v, k) => n + v - h0[k], 0); return { battle: { ...b, members: b.members.map((m, k) => ({ ...m, hp: h1[k], ...(k === i ? { wt: { ...(m.wt || {}), [t.id]: t } } : {}) })), log: [...b.log, { k: 'ally', help: true, i, tech: t.name, id: t.id, rate: 90, v: 0, fx: [heal ? 'heal' : 'regen'], h0, h1, ...(hl ? { hl } : {}) }] } }; }), s === 'helpheal'));
    }
    else if (s === 'idle') { await foeTurn(false); await full(0.5); await quiet(); await film(s, () => ev(() => { void beatQuestTurnIdle(); }), 7); }
    else if (s === 'rest') { await until('ally'); await full(0.8); await quiet(); await film(s, () => ev(() => { void beatQuestTurnRest(); }), 3); }
    else if (s === 'hit' || s === 'win' || s === 'boss' || s === 'burn') {
      if (argOf('--an', '')) await ev((v) => { window.__mhBqVanish = v; }, argOf('--an', ''));
      if (s === 'burn') { // 敵の番の終わりに、やけどで倒れた形(記録の1行だけ作る)
        await until('foe'); await full(0.9); await quiet(); await film(s, () => ev(() => BEAT_QUEST_STORE.update((x) => { const b = x.battle, h0 = b.members.map((m) => m.hp), t = beatQuestFoeTechNow(b); return { battle: { ...b, foe: { ...b.foe, hp: 0 }, killed: true, over: 'win', members: b.members.map((m, i) => (i ? m : { ...m, hp: m.hp - 40 })), log: [...b.log, { k: 'foe', tech: t.name, target: 'one', aim: 0, rate: 60, q: 60, v: 40, h0, h1: h0.map((v, i) => (i ? v : v - 40)), vs: [40, 0, 0], burn: 30 }] } }; })), 9, 0.4, 1.2); await start(); continue;
      }
      if (s === 'boss') await ev(() => BEAT_QUEST_STORE.update((x) => { const b = x.battle, F = b.run.foes; return { battle: { ...b, foe: { ...b.foe, ...F[F.length - 1], hp: 40, hpMax: 900, techs: b.foe.techs }, run: { ...b.run, step: F.length - 1 } } }; }));
      await until('ally'); if (s !== 'hit') await ev(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, foe: { ...x.battle.foe, hp: 5, hpMax: 900 } } }))); await full(0.8); await quiet();
      const id = await ev(() => { const b = BEAT_QUEST_STORE.get().battle, m = b.members[beatQuestTurnNow(b).i]; return m.techs[0]; }); await film(s, () => done(0.8, { techId: id }), 9, 0.4, 2.5); if (s !== 'hit') await start();
    }
    await quiet();
  }
});
