// モンヒロバトルの技・EXスキル・敵の必殺技を、本物の戦いの画面で1コマずつ撮る。
//   node battle.js <版> <出す先> <場面,場面…> [--sys classic|tactics]
// 差し替えるのは、このブラウザの中の「出ている味方・敵・使う技」だけ(tools/battle/battle-fx-boost-stage.js と同じ手)。ダメージ・動き・光は本物の処理
const fs = require('fs'), path = require('path'); const { open } = require('./cap'), seed = require('./seed');
const [root, out, list] = process.argv.slice(2), sys = (process.argv.indexOf('--sys') > 0 && process.argv[process.argv.indexOf('--sys') + 1]) || 'classic';
const src = fs.readFileSync(path.join(root, 'tools/battle/battle-fx-boost-stage.js'), 'utf8').match(/const inPage = (\(\) => \{[\s\S]*?\n\});/)[1];
const team = (a) => a.map((mon, slot) => ({ slot, mon })), T4 = team(['Tiger', 'Eiki', 'Pandora', 'KenshiMocchi']);
const u = (mon, name, sec, slot = 0) => ({ team: team([mon]).map((x) => ({ ...x, slot })), list: [{ slot, mon, name, unique: true, crit: true }], sec });
const S = {
  tiger: u('Tiger', '氷雷突殺', 3), eiki: u('Eiki', '絶華緋閃・零桜', 3), pandora: u('Pandora', 'ダイスキライライ', 3), golem: u('Golem', '銀河破壊', 3), kenshi: u('KenshiMocchi', 'スターバースト・ストリーム', 3.4), floriel: u('Floriel', '幽幻なる氷華の大輪', 3),
  mia: u('Mia', 'ノヴァ・フィナーレ', 3), pixie: u('Pixie', 'ドラゴ・ノヴァ', 3), undine: u('Undine', 'オーシャンノヴァ', 3), ygg: u('Yggdrasil', 'コスモフルーツ', 3),
  'ex-tiger': { ex: 'Tiger', sec: 2.2 }, 'ex-eiki': { ex: 'Eiki', sec: 2.2 }, 'ex-pandora': { ex: 'Pandora', sec: 2.2 }, 'ex-floriel': { ex: 'Floriel', sec: 2.2 }, 'ex-kenshi': { ex: 'KenshiMocchi', sec: 2.2 },
  // タクティクス: 3体が続けて打つ1ターン
  'tac-turn': { full: true, natural: true, team: T4, list: [{ slot: 0, mon: 'Tiger', name: '雷撃', unique: true, crit: true }, { slot: 1, mon: 'Eiki', name: '華影緋閃', unique: true }, { slot: 2, mon: 'Pandora', name: 'デュアルバン', unique: true }], sec: 9 },
  // タクティクスの見せ場(社長 12/23 r1223-142)。相手は覚醒ムー。FOE=AwakenedMoo を付けて撮る
  'tb-open': { team: team(['Tiger', 'Eiki', 'Pandora', 'Floriel']), full: true, foe: { id: 'AwakenedMoo', act: 'special' }, idle: true, sec: 3.5 },
  'tb-foe': { team: team(['Tiger', 'Eiki', 'Pandora', 'Floriel']), full: true, foe: { id: 'AwakenedMoo', act: 'special' }, list: [{ slot: 0, mon: 'Tiger', name: '雷撃', unique: true }], sec: 10 },
  'tb-chain': { team: team(['Tiger', 'Eiki', 'Pandora', 'Floriel']), full: true, foe: { id: 'AwakenedMoo', act: 'allout' }, list: [{ slot: 0, mon: 'Tiger', name: '氷雷突殺', unique: true, crit: true }, { slot: 1, mon: 'Eiki', name: '絶華緋閃・零桜', unique: true, crit: true }, { slot: 2, mon: 'Pandora', name: 'ダイスキライライ', unique: true, crit: true }], sec: 11 },
  moo: { foe: { id: 'AwakenedMoo', act: 'special' }, team: T4, list: [{ slot: 0, mon: 'Tiger', name: '雷撃' }], sec: 14 },
};
(async () => {
  const s = await open({ root, out, heroes: seed.heroes, storage: seed.storage() });
  await s.boot(); await s.dismissOverlays(8);
  const ok = sys === 'classic' ? await s.scenes['battle-play'].go(s) : await s.startTactics({ prefer: ['ライガー', 'エイキ', 'パンドラ', '剣士モッチー'] }); await s.wait(1500); await s.dismissOverlays(4); await s.shot('0-start'); if (!ok) throw new Error('戦いへ入れない');
  // 相手を覚醒ムーに差し替える撮影では、始めの蛙の時の「WAVE 1」の字だけ隠す(覚醒ムーは最後の敵なので、食い違って見える)。並びの案内は × で閉じる
  if (process.env.FOE) { await s.js(() => { const e = document.createElement('style'); e.textContent = '[data-promo-wave]{visibility:hidden!important}'; document.head.append(e); const old = window.__promoHide = () => { for (const b of document.querySelectorAll('button')) if (/^WAVE/.test((b.innerText || '').trim())) b.setAttribute('data-promo-wave', '1'); for (const x of document.querySelectorAll('*')) { if (x.children.length) continue; const t = (x.textContent || '').trim(); if (/^(WAVE \d|BATTLE START|VS )/.test(t)) x.setAttribute('data-promo-wave', '1'); if (/EX」|使える印|並びが新しくなった|押してね|左から零/.test((x.closest('div') || x).textContent || '') && x.getBoundingClientRect().width && x.getBoundingClientRect().top < 300 && x.getBoundingClientRect().top > 200 && x.getBoundingClientRect().top < 278) { if (/攻撃|アポカリプス/.test((x.closest('div') || x).textContent || '') || x.closest('[data-enemy-intent]')) continue; let e = x; while (e.parentElement && e.parentElement.getBoundingClientRect().width < 310 && e.parentElement.getBoundingClientRect().height < 60) e = e.parentElement; e.setAttribute('data-promo-wave', '1'); e.querySelectorAll('*').forEach((c) => c.setAttribute('data-promo-wave', '1')); } } }; const cl = window.__cap.clean; window.__cap.clean = () => { cl(); old(); }; setInterval(old, 50); const c = [...document.querySelectorAll('button')].find((b) => /^[×✕✖]$/.test((b.innerText || '').trim()) || /閉じる/.test(b.getAttribute('aria-label') || '')); if (c) c.click(); }); }
  await s.js(`(${src})()`); const idle = () => s.page.waitForFunction(() => { const P = window.__bt.props(); return P && !P.isBusy && P.hand.length; }, null, { timeout: 40000 }).catch(() => {});
  // 4つの枠を先に埋める(同じ並びのまま、場面の1体だけを入れ替える)
  const four = (mon) => team([mon, ...['Tiger', 'Eiki', 'Pandora', 'KenshiMocchi'].filter((m) => m !== mon)].slice(0, 4));
  for (const k of list.split(',')) { const c = S[k]; if (!c) { console.log('場面が無い', k); continue; }
    try { await idle();
      if (c.ex) { await s.js((m) => window.__bt.setup({ team: m, hp: 90000 }), four(c.ex)); if (process.env.FOE) await s.js((id) => window.__bt.foe({ id, act: 'special' }), process.env.FOE); await s.wait(500); const r = await s.film(k, c.sec, { at: { 0.1: () => s.js(() => { const P = window.__bt.props(); return String(P.activateTacticsEx(0)).slice(0, 40); }) } }); continue; }
      await s.js((x) => { const P = window.__bt.props(); x.team.forEach(({ slot }) => { if (!P.slots[slot]) P.slots[slot] = null; }); window.__bt.setup({ team: x.team, hp: 9000000 }); }, { ...c, team: c.full || k === 'moo' ? c.team : four(c.team[0].mon) }); if (!c.foe && process.env.FOE) c.foe = { id: process.env.FOE, act: 'special' }; if (c.foe) console.log(k, JSON.stringify(await s.js((f) => window.__bt.foe(f), c.foe)).slice(0, 200)); await s.wait(500);
      // 配られた手札のまま打つ。1体に1枚ずつ・消費は0(ガッツが足りないか、同じ子に2枚だと、ターンが始まらない)
      if (c.idle) { await s.wait(1200); await s.film(k, c.sec); continue; }
      if (c.natural) { await s.film(k, c.sec, { at: { 1.4: () => s.js(() => { const P = window.__bt.props(), used = new Set(), L = []; const put = (card, handIndex, slotIdx) => { if (L.length < 3 && slotIdx >= 0 && !used.has(slotIdx)) { used.add(slotIdx); card.guts = 0; card.baseGuts = 0; L.push({ card, handIndex, slotIdx }); } };
        P.hand.forEach((h, i) => { if (h.type === 'unique') put(h, i, P.slots.findIndex((x) => x && x.id === h.monId)); }); P.hand.forEach((h, i) => { if (/atk/.test(h.type) && h.name !== '零距離撃') put(h, i, [0, 1, 2, 3].find((n) => !used.has(n))); }); P.processTurn(L); return L.map((x) => x.card.name + x.slotIdx).join(); }) } }); continue; }
      await s.js((l) => window.__bt.cards(l), c.list); await s.wait(300);
      await s.film(k, c.sec, { at: { 0.1: () => s.js((l) => { window.__bt.fire(l); return 1; }, c.list) } });
    } catch (e) { console.log('ERR', k, e.message.slice(0, 200)); await s.thaw().catch(() => {}); } }
  await s.close(); process.exit(0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 500)); process.exit(1); });
