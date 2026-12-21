#!/usr/bin/env node
// 技の演出の一覧(数)。ゲームの本物の関数に全部の技を通して、いまの演出の種類を数える。 node tools/battle/fx-boost/count.js <出す先.md>
//   専用 … その技(その子)のために作った絵か動きがある / 共通 … 属性の組み合わせで作っている / ほぼ無い … 体当たりか共通の光だけ
'use strict';
const fs = require('fs'), path = require('path'); const { openStage, setPort, ROOT } = require('./shoot'); const { serve, loadPlaywright } = require('../lib/tactics-battle-page');
(async () => { const P = 9400 + process.pid % 90; setPort(P); const sv = await serve(ROOT, P), br = await loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const pg = await openStage(br, 1, false);
  await pg.addScriptTag({ url: '/monster-hero/data/assistant-masmon-techs.js' });
  const R = await pg.evaluate(() => { const rows = [], add = (g, id, name, cls, why) => rows.push({ g, id, name, cls, why });
    for (const id of Object.keys(SKILL_MOTION_SETS)) { const m = ALL_PLAYER_MONSTERS[id]; if (!m) continue; for (const [g, names, uq] of [['味方のふつうの技', HERO_ATK_NAMES[id] || [], false], ['味方の必殺技(固有技)', (m.unique && m.unique.names) || [], true]]) names.forEach((n) => {
      const motion = skillAttackMotionOf(id, m.atkMotion, n, uq), zan = motion === 'zanCombo' || motion === 'eikiSakuraCombo', a = zan ? { slotIndex: 0, zanCombo: true, sakura: motion === 'eikiSakuraCombo' } : { slotIndex: 0, motion, twinBlade: motion === 'kenshiTwinBlade', skillName: n, ...(uq ? { charge: false } : {}) }, k = battleFxRenewKindOf(a, id, n);
      if (k && !/^(normal|unique):/.test(k.kind)) add(g, id, n, '専用', k.kind.replace(/:.*/, '')); else if (motion !== 'default') add(g, id, n, '専用', '見せ場の動き ' + motion); else if (k) add(g, id, n, '共通', k.elem); else add(g, id, n, 'ほぼ無い', motion); }); }
    for (const [k, v] of Object.entries(TACTICS_ENEMY_MOTION_SETS)) for (const [s, sp] of Object.entries(v.skills)) add('敵の技(タクティクス・レイド)', k, s, k === 'awakenedMoo' || k === 'santa' ? '専用' : '共通', sp.join('+'));
    for (const [k, e] of Object.entries(ENEMY_DATA)) ['normal', 'special'].forEach((s) => add('敵の技(カードのバトル)', k, e[s] || s, k === 'Moo' ? '専用' : 'ほぼ無い', '')); 
    for (const [k, e] of Object.entries(TACTICS_EX_SKILLS)) (Array.isArray(e) ? e : [e]).forEach((x) => { const own = !!TACTICS_EX_CUTIN_THEME[x.effect]; add('EXスキル', k, x.name, own ? '専用' : 'ほぼ無い', own ? 'カットインの色と形 ' + TACTICS_EX_CUTIN_THEME[x.effect].motif : '共通のカットイン'); });
    const sp = (typeof ASSISTANT_MASMON_TECHS === 'object' && ASSISTANT_MASMON_TECHS.species) || {}; for (const [k, L] of Object.entries(sp)) for (const t of L) { const mk = (() => { try { return monsucMotionKind(k, t); } catch (e) { return null; } })(); add('モンサク・助手やマスモンの戦い', k, t.name, /^Floriel/.test(mk || '') && k === 'Floriel' ? '専用' : '共通', msbKindOf(mk, t.kind, t.name)); }
    let bq = null; try { bq = 0; for (const k of new Set([...Object.keys(sp), ...Object.keys(BEAT_QUEST_MUSIC_TECHS)])) for (const t of beatQuestTechsOf(k)) { bq++; const own = k === 'Floriel' && typeof beatQuestWeaponNamesOf === 'function' || !!BEAT_QUEST_FINISH_BY_TECH[t.id]; add('ビートクエストの技', k, t.name, own ? '専用' : '共通', own ? '' : t.habit); } for (const [k, L] of Object.entries(BEAT_QUEST_FOE_LOOK_TECHS)) for (const t of L) add('ビートクエストの敵だけの技', k, t.name, '共通', t.habit); } catch (e) { bq = String(e); }
    return { rows, bq, cut: Object.keys(TACTICS_EX_CUTIN_THEME).length }; });
  await br.close(); sv.close(); console.log('bq', R.bq);
  const G = {}; for (const r of R.rows) { const g = (G[r.g] = G[r.g] || { 専用: 0, 共通: 0, ほぼ無い: 0 }); g[r.cls]++; } const T = { 専用: 0, 共通: 0, ほぼ無い: 0 };
  let md = '# 技の演出の一覧(数)\n\n`node tools/battle/fx-boost/count.js` がゲームの本物の関数に全部の技を通して数えた物。手では直さない。\n\n| 戦い・技 | 数 | 専用 | 属性などの共通 | ほぼ無い |\n| --- | ---: | ---: | ---: | ---: |\n';
  for (const [g, x] of Object.entries(G)) { md += `| ${g} | ${x.専用 + x.共通 + x.ほぼ無い} | ${x.専用} | ${x.共通} | ${x.ほぼ無い} |\n`; for (const k in T) T[k] += x[k]; } md += `| 合計 | ${T.専用 + T.共通 + T.ほぼ無い} | ${T.専用} | ${T.共通} | ${T.ほぼ無い} |\n`; console.log(md);
  const E = {}; R.rows.filter((r) => /^味方/.test(r.g) && r.cls === '共通').forEach((r) => { E[r.why] = E[r.why] || [0, 0]; E[r.why][r.g.includes('ふつう') ? 0 : 1]++; }); const J = { strike: '打撃', fire: '炎', bolt: '雷', magic: '魔法', slash: '斬撃', dark: '闇', ice: '氷', water: '水', plant: '草', holy: '光' };
  md += '\n## 味方の技のうち、属性の共通の演出の内訳(モンヒロバトル)\n\n| 属性 | ふつうの技 | 必殺技 |\n| --- | ---: | ---: |\n' + Object.entries(E).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).map(([k, v]) => `| ${J[k] || k} | ${v[0]} | ${v[1]} |`).join('\n') + '\n';
  md += '\n## 1つずつ\n\n'; for (const g of Object.keys(G)) { md += `### ${g}\n\n`; const by = {}; R.rows.filter((r) => r.g === g).forEach((r) => { (by[r.id] = by[r.id] || []).push(r); }); for (const [id, L] of Object.entries(by)) md += `- ${id}: ${L.map((r) => `${r.name}(${r.cls}${r.why ? '・' + (J[r.why] || r.why) : ''})`).join(' / ')}\n`; md += '\n'; }
  if (process.argv[2]) fs.writeFileSync(process.argv[2], md); })();
