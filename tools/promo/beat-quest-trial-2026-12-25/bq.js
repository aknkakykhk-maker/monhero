// ビートクエスト体験版の紹介動画: 素材を撮る共通の土台(撮る版は snap.sh の写し。写しの中だけ公開の印が真)
//   SITE=<写し> OUT=<出す先> VIEW=432x768|844x390 node <場面>.js
// 通信は手元のにせの Supabase だけ。保存データは毎回まっさらなブラウザに作る。名前は「モンヒロくん」
const fs = require('fs'), path = require('path'); const { open } = require('./cap');
const [W, H] = (process.env.VIEW || '432x768').split('x').map(Number), DPR = Number(process.env.DPR || (W > H ? 2.5 : 2.5));
const SEEN = ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard', 'train', 'weekly', 'wpn-drop', 'gear-slots', 'gear-sub', 'tech-wpn', 'wpn-up', 'forge', 'ex-full', 'ex-gauge', 'combo'];
const ARMS = (process.env.ARMS || 'Mocchi:sword:R,Tiger:katana:R,Suezo:staff:R').split(',').map((x) => x.split(':')); // 持たせる武器(持たせると EX が使える)
const FLAGS = ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1'];
// done … クリアした話の数。0 なら、まっさら(オープニング・第0章・相棒選びが出る)
const storage = (done = 3, more = {}) => ({ mh_breeder_name: 'モンヒロくん', mh_breeder_icon: 'Mocchi', mh_assistant_selected_v1: 'mua', mh_login_bonus: { currentDay: 1, lastGrantedPeriod: '9999-12-31', totalLoginDays: 1 }, ...Object.fromEntries(FLAGS.map((k) => [k, true])),
  ...(done ? { mh_beat_quest_party_v2: { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: Number(process.env.EXP || 900) })) }, mh_beat_quest_starter_v2: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, mh_beat_quest_story_v2: { v: 1, started: Array.from({ length: done + 1 }, (_, i) => i + 1).slice(0, 10), cleared: Array.from({ length: done }, (_, i) => i + 1) }, mh_beat_quest_tutorial_v2: { v: 1, seen: SEEN }, mh_beat_quest_weapons_v3: { v: 3, items: ARMS.map(([sp, form, rarity], i) => ({ uid: `a${i + 1}`, form, rarity, tier: 1, plus: 0, dup: 0 })) }, mh_beat_quest_wield_v3: Object.fromEntries(ARMS.map(([sp], i) => [sp, [`a${i + 1}`, null, null, null]])) } : {}), ...more });
// GEAR=full … 装備の枠を全部埋める(武器4・防具1・アクセ3)。品は第1章で手に入る物だけ(39-beat-quest-gear-craft.jsx の BEAT_QUEST_GC_SETS)。武器の枠は第8話のクリアで4つ開く
const fullGear = () => {
  const W = { Mocchi: [['sword', 'R', 4], ['hammer', 'U', 3], ['bell', 'U', 2], ['flute', 'N', 4]], Tiger: [['katana', 'R', 6], ['claw', 'U', 4], ['spear', 'N', 3], ['dagger', 'U', 1]], Suezo: [['staff', 'R', 4], ['tome', 'U', 5], ['whip', 'N', 2], ['fan', 'U', 3]] };
  const G = { Mocchi: [['leather_vest', 'U', 4], ['plain_charm', 'N', 5], ['gamble_ring', 'R', 3], ['twin_bell', 'U', 2]], Tiger: [['traveler_scarf', 'U', 3], ['combo_gauntlet', 'U', 6], ['flick_wing', 'U', 2], ['kiki_ribbon_r', 'R', 1]], Suezo: [['heavy_shield', 'R', 5], ['heal_flower', 'R', 2], ['metronome', 'U', 3], ['acorn_charm', 'N', 6]] };
  const arms = [], wield = {}, items = [], members = {}; let a = 0, g = 0;
  for (const sp of Object.keys(W)) { wield[sp] = W[sp].map(([form, rarity, plus]) => { arms.push({ uid: `a${++a}`, form, rarity, tier: 1, plus, dup: 0 }); return `a${a}`; }); const u = G[sp].map(([base, rarity, plus]) => { items.push({ uid: `gs${++g}`, base, from: 'quest', rarity, plus }); return `gs${g}`; }); members[sp] = { armor: u[0], acc: u.slice(1) }; }
  return { mh_beat_quest_weapons_v3: { v: 3, items: arms }, mh_beat_quest_wield_v3: wield, mh_beat_quest_bag_v2: { v: 1, items, mats: { shard: 24, stone: 3 } }, mh_beat_quest_bag_loadout_v2: { dungeon: {}, quest: {} }, mh_beat_quest_bag_book_v2: { seen: {} }, mh_beat_quest_story_equip_v1: { v: 1, importedFrom: 'bag_loadout_v2', members } };
};
async function start({ done = 3, more = {}, out, enter = true } = {}) {
  const s = await open({ root: process.env.SITE, out: out || process.env.OUT, w: W, h: H, dpr: DPR, storage: storage(done, { ...(process.env.GEAR === 'full' ? fullGear() : {}), ...more }), args: ['--autoplay-policy=no-user-gesture-required'] });
  await s.page.addInitScript(require('./snd')); await s.page.addInitScript(() => { window.__mhBeatQuestWield = true; document.addEventListener('DOMContentLoaded', () => { const e = document.createElement('style'); e.textContent = '.hpn,.bqv-num,[data-beat-quest-aim]{visibility:hidden!important}'; document.head.append(e); }); }); // 敵の体力と、次に受けるダメージの数字だけ隠す
  s.hide = (css) => s.page.evaluate((c) => { const e = document.createElement('style'); e.textContent = c; document.head.append(e); }, css);
  await s.boot(); await s.dismissOverlays(8);
  // 技・合体技・お話の効果音は Audio_ の口から鳴る。時計を止めて撮る間は鳴らず控えも残らないので、口の所で「どの音を・いつ・大きさ・高さ」を控える
  await s.js(() => { window.__sef = []; for (const k of ['fgPlaySeFile', 'playSeFileAt', 'playSeFile']) if (typeof Audio_[k] === 'function') Audio_[k] = (src, o) => { if (!src || (o && o.wanted && !o.wanted())) return Promise.resolve(null); const e = { t: performance.now(), src: String(src).split('?')[0], db: (o && o.db) || 0, rate: (o && o.rate) || 1, from: Math.max(0, Number(o && (typeof o.at === 'function' ? o.at() : o.from)) || 0) }; window.__sef.push(e); return Promise.resolve({ stop: (f = 0.25) => { if (e.stop === undefined) { e.stop = performance.now(); e.fade = f; } } }); }; });
  if (!enter) return s;
  await s.click('[data-home-fac="rhythm"]'); await s.wait(1200); await s.dismissOverlays(6);
  await s.click('[data-rhythm-mode-hub]'); await s.wait(1000); await s.click('[data-rhythm-hub-intro-ok]'); await s.wait(400); await s.dismissOverlays(3);
  return s;
}
// 撮った間の音を控える: <名前>/sound.json と、使った効果音の wav(buf/<番号>.wav)
const film = async (s, name, sec, o = {}) => {
  await s.freeze(); const t0 = await s.js(() => performance.now()), from = await s.js(() => window.__snd.log.length); const dir = await s.film(name, sec, { fps: 30, q: 95, ...o });
  const t1 = await s.js(() => performance.now()), all = await s.js(() => window.__snd.log), bd = path.join(path.dirname(dir), 'buf-' + name); fs.rmSync(bd, { recursive: true, force: true }); fs.mkdirSync(bd, { recursive: true });
  const hit = all.map((e, i) => ({ ...e, i })).filter((e) => e.t < t1 && (e.i >= from || e.t + (e.loop ? 1e9 : (e.len - e.offset) * 1000) > t0) && !(e.stop && e.stop <= t0));
  for (const b of new Set(hit.filter((e) => e.len < 60).map((e) => e.buf))) { const r = await s.js((k) => window.__snd.wav(k), b); if (!r) continue; const pcm = Buffer.from(r[1], 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r[0], 24); h.writeUInt32LE(r[0] * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); fs.writeFileSync(path.join(bd, b + '.wav'), Buffer.concat([h, pcm])); }
  fs.writeFileSync(path.join(path.dirname(dir), name + '.sound.json'), JSON.stringify({ sec: (t1 - t0) / 1000, media: await s.js(() => window.__snd.media), files: (await s.js(() => window.__sef)).filter((e) => e.t < t1 && e.t > t0 - 4000 && !(e.stop && e.stop <= t0)).map((e) => ({ ...e, t: (e.t - t0) / 1000, ...(e.stop !== undefined ? { stop: (e.stop - t0) / 1000 } : {}) })), log: hit.map((e) => ({ ...e, t: (e.t - t0) / 1000, ...(e.stop ? { stop: (e.stop - t0) / 1000 } : {}) })) }));
  return dir;
};
// 物語の地図から、その話のボスとの戦いへ(ally … 味方の番から / x … EX ゲージ / foeHp … 敵の体力の残りの割合)
const battle = async (s, { ep = 4, ally = true, x = 0, foeHp = 1, hp = null, wait = 2600, song = '' } = {}) => {
  await s.click('[data-rhythm-hub-story]'); await s.page.waitForSelector('[data-beat-quest-map]', { timeout: 15000 }); await s.wait(800);
  await s.js((o) => BEAT_QUEST_STORE.update((st) => { let boss = beatQuestStoryBossOf(o.ep); if (o.song) { const P = { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }; let hit = null; for (let seed = 1; seed < 400 && !hit; seed++) { const p = beatQuestRunPlan({ party: P, boss, seed }); for (let i = 0; i < 6 && !hit; i++) { const f = p.at(i); if (f && f.kind !== 'boss' && f.songId === o.song) hit = f; } } if (!hit) throw new Error('その曲の敵が、この話に出ない: ' + o.song); boss = hit; } /* song … その話に本当に出る手下のうち、この曲で戦う敵を選ぶ */ const b = beatQuestTurnStart({ party: beatQuestFieldParty(st.party, st.starter), boss, tier: 2, equip: beatQuestEquipOf(st, true), progression: true }); b.run = { step: 0, foes: [boss], exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 7, story: o.ep, ch: 1 };
    if (o.hp) b.foe.hpMax = o.hp; b.foe.hp = Math.round(b.foe.hpMax * o.foeHp); b.members.forEach((m) => { m.x = o.x; m.xq = 0.96; }); b.queue = [...b.queue].sort((p, q) => (o.ally ? 1 : -1) * ((q.who === 'ally') - (p.who === 'ally'))); return { battle: b, last: null }; }), { ep, ally, x, foeHp, hp, song });
  await s.page.waitForSelector('[data-beat-quest-battle]', { timeout: 20000 }); await s.wait(wait); };
module.exports = { battle, start, film, storage, W, H };
