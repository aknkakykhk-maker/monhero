#!/usr/bin/env node
// ビートクエストの持ち物が「受け取ってよい数」より多い記録を開いて、さわって、開き直しても、1つも消えない事を確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-bag-over-check.js   … 先に node tools/build.js
// データ3は、防具を作る・落とす仕組みの公開の印(BEAT_QUEST_GC_ON)を入れた形で回す(今の公開の形は1・2)
// 見る物: 防具とアクセ(段の控えつき)330・今の武器330・前の武器330(受け取ってよい数は 300・300・120)。データ1と、2・3(2・3で装備中の品も)。まとめ書きの途中で落ちた後も。
'use strict';
const assert = require('node:assert/strict'), http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
let pw; try { pw = require('playwright'); } catch (_) { try { pw = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch (_e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const N = 330, P = 'mh_beat_quest_open_';
const GC_OFF = /(BEAT_QUEST_GC_ON\s*=\s*)(?:false|!1)/;
const upto = (n) => Array.from({ length: n }, (_, i) => i + 1);

// ページの中で動く道具。記録は、本体の部品で作った形をそのまま置く
const inPage = () => {
  const get = (k) => JSON.parse(localStorage.getItem(k)), put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const P = 'mh_beat_quest_open_', BAG = P + 'bag_v2', META = P + 'bag_armor_v2', ARMS = P + 'weapons_v3', OLD = P + 'weapons_v2', FARM = P + 'farm_v1';
  window.Q = {
    get, put, BAG, META, ARMS, OLD,
    // 防具とアクセ n 個(3つに1つは段のない前の品)・武器 n 本・前の武器 n 本
    fill(n) {
      const names = beatQuestGcList('armor').concat(beatQuestGcList('acc')), gear = [], R = ['N', 'U', 'R', 'L'];
      for (let i = 0; i < n; i++) {
        const made = i % 3 === 2 ? { uid: `old${i}`, base: 'wood_shield', rarity: 'N' } : beatQuestGcMake(names[i % names.length], R[i % 4], 1 + (i % 3), `bqa-t${String(i).padStart(4, '0')}`, () => 0.5);
        if (!made) throw Error(`作れない ${i}`);
        gear.push({ ...made, from: 'quest' });
      }
      const plan = beatGearArmorPlan({ gear: { items: gear, mats: { shard: 500, stone: 5, soul: 5, keeper: 5 } }, loadout: {}, codex: {} }, BEAT_GEAR_ARMOR_EMPTY, 'seed-1', '');
      put(BAG, plan.gear); put(META, plan.final); const { gearMore: _m, ...farm } = get(FARM); put(FARM, farm);
      const forms = ['sword', 'axe', 'bell', 'spear', 'bow'];
      put(ARMS, { v: 3, items: Array.from({ length: n }, (_, i) => ({ uid: `a${i}`, form: forms[i % forms.length], rarity: R[i % 4], tier: 1, plus: i % 3, dup: 0 })) });
      const one = beatQuestNormalizeWeapon({ uid: 'w0', sp: 'Mocchi', form: Object.keys(BEAT_QUEST_WEAPON_FORM_BY_ID)[0], rarity: 'N' });
      put(OLD, { v: 1, items: Array.from({ length: n }, (_, i) => ({ ...one, uid: `w${i}` })), scores: {}, plain: {} });
    },
    // 置いてある記録にある品の名前と、段の控え・画面に見えている品
    see() {
      const s = BEAT_QUEST_STORE.get(), ids = (l) => l.map((x) => x.uid).sort(), c = BEAT_QUEST_GEAR_BAG.get(), more = (get(FARM).gearMore || []).map((r) => r.it); // more … 袋に入りきらず、周回の記録の側にある品
      return { ready: s.entryRead, armor: BEAT_QUEST_GEAR_BAG.armorState(),
        main: get(BAG).items.length, disk: { gear: ids([...get(BAG).items, ...more]), meta: ids([...get(META).current.items, ...more.filter((x) => x.armorTier)]), arms: ids(get(ARMS).items), old: ids(get(OLD).items) },
        show: { gear: ids(s.gear.items), arms: ids(s.arms.items), old: ids(s.weapons.items) },
        tiers: s.gear.items.filter((x) => x.armorTier).length, wield: s.armWield, worn: c && c.loadout.quest, story: s.storyEquipRaw };
    },
  };
};

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${srv.address().port}/monster-hero/index.html`, origin = new URL(url).origin;
  const browser = await pw.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  // slot … 開くデータの番号。2・3 は、隊や持ち方の記録に番号が付く
  const world = async (slot = 1) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 664 }, serviceWorkers: 'block' });
    await c.route('**/*', async (r) => {
      const u = new URL(r.request().url()); if (u.origin !== origin) return r.abort();
      if (slot !== 3 || !u.pathname.endsWith('.js')) return r.continue();
      const text = fs.readFileSync(path.join(ROOT, decodeURIComponent(u.pathname)), 'utf8'); return GC_OFF.test(text) ? r.fulfill({ contentType: 'text/javascript', body: text.replace(GC_OFF, '$1true') }) : r.continue();
    });
    const own = slot === 1 ? P : `${P}slot${slot}_`;
    const seed = { mh_onboarded: true, mh_beat_quest_preview_proto: 1, ...(slot === 1 ? {} : { [P + 'slot_v1']: { n: slot, rev: 1 } }),
      [own + 'starter_v2']: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, [own + 'party_v2']: { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 500 })) },
      [own + 'story_v2']: { v: 1, started: upto(10), cleared: upto(10) }, [P + 'farm_v1']: { v: 1, shard: 500, owed: [] },
      [own + 'wield_v3']: { Mocchi: ['a250', null, null, null] } };
    await c.addInitScript((rows) => { if (window !== window.top || localStorage.getItem('over-seeded')) return; localStorage.setItem('over-seeded', '1'); for (const [k, v] of Object.entries(rows)) localStorage.setItem(k, JSON.stringify(v)); }, seed);
    const open = async () => {
      const p = await c.newPage(); await p.goto(url, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof beatQuestTurnResolve === 'function', null, { timeout: 40000 });
      await p.evaluate(inPage); return p;
    };
    const first = await open(); await first.evaluate((n) => Q.fill(n), N);
    // 開き直す(前の窓を閉じて、新しい窓で読む)
    let now = first; const again = async () => { await now.close(); now = await open(); await now.evaluate(() => BEAT_QUEST_STORE.load()); return now; };
    return { c, again };
  };
  let bad = 0; const test = async (name, fn) => { const ng = []; const want = (cond, what) => { if (!cond) ng.push(what); }; try { await fn(want); } catch (e) { ng.push(String(e.message).split('\n').slice(0, 4).join(' ')); } if (ng.length) bad++; console.log(`${ng.length ? 'NG' : 'OK'} ${name}${ng.length ? '\n   ' + ng.join('\n   ') : ''}`); };
  const full = (want, z, at, less = {}) => {
    want(z.ready === 'ready', `${at}: 読めていない(${z.ready})`); want(z.armor === 'ok', `${at}: 防具の段の控えが ${z.armor}`);
    for (const k of ['gear', 'arms', 'old']) {
      const n = N - (less[k] || 0); want(z.disk[k].length === n, `${at}: 記録の ${k} が ${z.disk[k].length}/${n}`); want(z.show[k].length === n, `${at}: 見えている ${k} が ${z.show[k].length}/${n}`);
    }
    want(z.disk.meta.length === z.tiers, `${at}: 段の控え ${z.disk.meta.length}・段の見える品 ${z.tiers}`);
  };

  try {
    await Promise.all([
      ...[1, 2, 3].map((slot) => test(`データ${slot}: 330ずつの記録を、読む → 受け取ろうとする → 分解・強化・鍵・持ち替え → 開き直す`, async (want) => {
        const w = await world(slot); let p = await w.again(); full(want, await p.evaluate(() => Q.see()), '開いた時');
        want((await p.evaluate(() => Q.see())).wield.Mocchi?.[0] === 'a250', '後ろの方の武器を持ったまま');
        // 受け取りは断る(1つも増えず、1つも減らない)
        const take = await p.evaluate(() => { const s = BEAT_QUEST_STORE.get(), r = beatQuestFarmPut(s, s.farm, [{ form: 'sword', rarity: 'N', tier: 1 }]); return [r.arms, r.melt > 0]; });
        want(take[0] === null && take[1], 'いっぱいの時に落ちた武器は、かけらになる');
        want(await p.evaluate(async () => { await BEAT_QUEST_STORE.update(() => ({ battle: { over: 'win', run: { drop: ['plain_charm'], dropTaken: '' } } })); return beatQuestTakeDrop('plain_charm'); }) === false, 'いっぱいの時は、戦利品を受け取れない');
        want(await p.evaluate(() => beatQuestGcOn()) === (slot === 3), '防具を作る仕組みの印');
        if (slot === 3) {
          want(await p.evaluate(() => beatQuestGcCraft(BEAT_QUEST_STORE.get(), beatQuestGcList('armor')[0], 'N', 'bqa-new', {}) === null), 'いっぱいの時は、防具を作れない');
          const gc = await p.evaluate(() => { const s = BEAT_QUEST_STORE.get(), x = beatQuestGcMake(beatQuestGcList('armor')[0], 'N', 1, 'bqa-drop', () => 0.5), r = beatQuestGcPut(s, s.farm, [x]); return [!r.gear, r.melt > 0]; });
          want(gc[0] && gc[1], 'いっぱいの時に落ちた防具は、かけらになる');
        }
        // 装備を着ける(後ろの方の段の品)
        await p.evaluate(async () => { const s = BEAT_QUEST_STORE.get(), key = beatQuestMemberKey(s.party.members[0]), it = s.gear.items.filter((x) => x.armorTier && beatQuestGcKind(x) === 'armor').at(-1); window.WORN = it.uid; window.WORE = await BEAT_QUEST_STORE.equipStory(key, 'armor', it.uid); });
        const wore = await p.evaluate(() => ({ r: window.WORE, uid: window.WORN })); want(wore.r && wore.r.ok, `後ろの方の防具を着ける(${JSON.stringify(wore.r)})`);
        want(await p.evaluate(() => beatQuestSalvageGear(['old2', 'bqa-t0000'])), '防具を2つ分解'); want(await p.evaluate(() => beatQuestSetGearLock('bqa-t0100', true)), '鍵');
        want(await p.evaluate(() => beatQuestArmMelt('a10')), '武器を1本分解'); want(await p.evaluate(() => beatQuestArmLock('a200', true)), '武器の鍵');
        want(await p.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ weapons: { ...s.weapons, items: s.weapons.items.filter((x) => x.uid !== 'w5') } }))), '前の武器を1本減らす');
        const less = { gear: 2, arms: 1, old: 1 }; full(want, await p.evaluate(() => Q.see()), 'さわった後', less); want((await p.evaluate(() => Q.see())).main <= 120, '袋は、前の版が落とさずに読める120個まで');
        p = await w.again(); let z = await p.evaluate(() => Q.see()); full(want, z, '開き直した後', less);
        want(!z.disk.gear.includes('old2') && !z.disk.arms.includes('a10') && !z.disk.old.includes('w5'), '減らした品だけが無い');
        want(JSON.stringify(z.story).includes(wore.uid), '着けた防具が残る'); want(z.wield.Mocchi?.[0] === 'a250', '持っている武器が残る');
        // もう一度さわっても、少しずつ減っていかない
        for (let i = 0; i < 4; i++) await p.evaluate((j) => beatQuestSetGearLock('bqa-t0100', j % 2 === 1), i);
        p = await w.again(); full(want, await p.evaluate(() => Q.see()), '4回さわって開き直した後', less);
        // 空きがあれば、同じ戦利品を受け取れる(上の「受け取れない」が、いっぱいだからである事の裏取り)
        await p.evaluate(() => Q.fill(50)); p = await w.again();
        want(await p.evaluate(async () => { await BEAT_QUEST_STORE.update(() => ({ battle: { over: 'win', run: { drop: ['plain_charm'], dropTaken: '' } } })); return beatQuestTakeDrop('plain_charm'); }) === true, '50個の時は、戦利品を受け取れる');
        want((await p.evaluate(() => Q.see())).disk.gear.length === 51, '受け取った分だけ増える'); await w.c.close();
      })),
      test('ほかのデータで着けている品は、330個の後ろの方でも分解できず、残る', async (want) => {
        const w = await world(1); let p = await w.again();
        await p.evaluate(() => { Q.put(beatQuestSlotKey(BEAT_QUEST_STORY_EQUIP_KEY, 2), { v: 1, importedFrom: 'bag_loadout_v2', members: { Mocchi: { armor: 'bqa-t0297', acc: [null, null, null] } } }); Q.put(beatQuestSlotKey(BEAT_QUEST_ARM_WIELD_KEY, 3), { Tiger: ['a299', null, null, null] }); });
        p = await w.again();
        want(await p.evaluate(() => beatQuestSalvageGear(['bqa-t0297'])) === false, 'データ2の防具は分解できない'); want(!(await p.evaluate(() => beatQuestArmMelt('a299'))), 'データ3の武器は分解できない');
        full(want, await p.evaluate(() => Q.see()), '断った後');
        want(await p.evaluate(() => beatQuestSetGearLock('bqa-t0001', true)), '鍵'); want(await p.evaluate(() => Q.get(Q.BAG).items.length === 120 && Q.get(Q.BAG).items.some((x) => x.uid === 'bqa-t0297')), 'ほかのデータで着けている品は、袋の側に残る'); await w.c.close();
      }),
      test('保存がほぼ満杯: 空きが足りなければ断って1つも変えず、6万字の空きがあれば分解と鍵ができる', async (want) => {
        const w = await world(1); let p = await w.again(); await p.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ gear: s.gear }))); const was = await p.evaluate(() => Q.see());
        // 空きを room 字だけ残して、端末の入れ物を埋める
        const fill = (room) => p.evaluate((left) => { localStorage.removeItem('zz_fill'); let n = 0; for (let step = 1 << 23; step >= 1; step >>= 1) { try { localStorage.setItem('zz_fill', 'x'.repeat(n + step)); n += step; } catch (_) { /* 入らない */ } } localStorage.setItem('zz_fill', 'x'.repeat(Math.max(0, n - left))); return n; }, room);
        want((await fill(3000)) > 100000, '埋められた'); want(await p.evaluate(() => beatQuestSalvageGear(['bqa-t0001', 'bqa-t0321'], ['a7'])) === false, '空き3千字では、分解を断る'); let z = await p.evaluate(() => Q.see()); want(JSON.stringify(z) === JSON.stringify(was), '断った後、見える物も記録も前のまま');
        await p.evaluate(() => localStorage.removeItem('zz_fill')); await fill(60000); want(await p.evaluate(() => beatQuestSetGearLock('bqa-t0322', true)), '空き6万字で、鍵'); want(await p.evaluate(() => beatQuestSalvageGear(['bqa-t0001', 'bqa-t0321'], ['a7'])), '空き6万字で、まとめて分解');
        await p.evaluate(() => localStorage.removeItem('zz_fill')); p = await w.again(); z = await p.evaluate(() => Q.see()); full(want, z, '開き直した後', { gear: 2, arms: 1 }); await w.c.close();
      }),
      test('分解のまとめ書きが、どの書き込みの後で落ちても、開き直せば「する前」か「した後」にそろう', async (want) => {
        const w = await world(1); let p = await w.again(); const base = await p.evaluate(() => ({ ...localStorage }));
        // 書き込みの回数を数えてから、その全部の位置で、書いた直後に落とす
        const run = (stop) => p.evaluate(async ([rows, at]) => {
          const set = Storage.prototype.setItem; localStorage.clear(); for (const [k, v] of Object.entries(rows)) set.call(localStorage, k, v); await BEAT_QUEST_STORE.load();
          let n = 0, dead = false; Storage.prototype.setItem = function (k, v) { if (!String(k).startsWith('mh_beat_quest')) return set.call(this, k, v); if (dead) throw Error('落ちた'); set.call(this, k, v); if (++n === at) dead = true; };
          try { await beatQuestSalvageGear(['bqa-t0000', 'old2']); } finally { Storage.prototype.setItem = set; } return n;
        }, [base, stop]);
        const all = await run(0); want(all >= 3, `書き込み ${all} 回`);
        for (let at = 1; at <= all; at++) { await run(at); const q = await w.again(); p = q; const z = await q.evaluate(() => Q.see()), gone = z.disk.gear.length === N - 2; full(want, z, `${at}回目で落ちた後`, gone ? { gear: 2 } : {}); }
        await w.c.close();
      }),
    ]);
  } finally { await browser.close(); srv.close(); }
  process.exit(bad ? 1 : 0);
})();
