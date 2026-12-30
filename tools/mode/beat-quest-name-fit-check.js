#!/usr/bin/env node
// 技の名前・武器やアイテムの名前が、「…」で切れたり、名前の途中の変な所で折れたりしないか(社長 2026-12-30「ところどころ文字列が悪い」)。
//   技セット・装備・候補・持ち物・育てる・戦いを開き、出ている名前の所へ、体験版3体の全部の技名と全部の武器の名前を1つずつ入れて測る。保存は見るブラウザの中だけ
//   node tools/mode/beat-quest-name-fit-check.js [--size 390x664] [--part=gear|fight] [--shots <フォルダ>]
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, ev, has, wait, must, shot, fresh, W, H }) => {
  const names = await ev(() => {
    const tech = new Set(), item = new Set(), arms = BEAT_QUEST_STORE.get().arms.items, forms = Object.keys(BEAT_QUEST_WEAPON_TIERS);
    for (const sp of ['Mocchi', 'Tiger', 'Suezo']) for (const form of forms) for (const tier of [1, 5, 9, 13]) for (const rarity of ['N', 'U', 'R', 'L']) { const w = { ...arms[0], uid: 'zz', form, tier, rarity, plus: 0, dup: 0, line: undefined }; try { if (beatQuestArmCanUse(sp, w)) for (const t of beatQuestArmTechs(w, sp)) if (t && t.name) tech.add(t.name); } catch (_) {} }
    for (const form of forms) for (const n of BEAT_QUEST_WEAPON_TIERS[form]) item.add(n.replace('タクト', '指揮棒'));
    for (const w of arms) item.add(beatQuestArmItemName(w));
    for (const m of beatQuestFieldParty(BEAT_QUEST_STORE.get().party, BEAT_QUEST_STORE.get().starter).members) for (const t of beatQuestArmTechSet(beatQuestFieldParty(BEAT_QUEST_STORE.get().party, BEAT_QUEST_STORE.get().starter), beatQuestEquipOf(BEAT_QUEST_STORE.get(), true), 0).list) tech.add(t.name);
    return { tech: [...tech], item: [...item] };
  });
  must(names.tech.length > 60 && names.item.length > 40, `技名 ${names.tech.length}・武器名 ${names.item.length} を集めた`);
  const audit = async (where) => {
    await page.waitForTimeout(500); await shot(where);
    const bad = await ev(async ({ tech, item }) => {
      const T = new Set(tech), I = new Set(item), out = new Map(), spots = [], long = (a) => [...a].sort((x, y) => y.length - x.length);
      const cutHtml = (raw) => raw.split(' ').map((x) => { const c = beatQuestNameCut(x); return c ? x.slice(0, c) + '<wbr>' + x.slice(c) : x; }).join(' ');
      const CUT = '.nm>b,b.nm,.tn>b,.lb>span,.hd>span';
      // <wbr> で分かれた名前は、いったん1つの字へまとめてから探す
      for (const el of document.querySelectorAll(CUT)) if (el.getClientRects().length && el.querySelector('wbr') && [...el.childNodes].every((c) => c.nodeType === 3 || c.nodeName === 'WBR')) { el.__was = [...el.childNodes]; const x = el.textContent; el.replaceChildren(document.createTextNode(x)); }
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) { const s = n.nodeValue.trim(), p = n.parentElement; if (!s || !p || !p.getClientRects().length || p.closest('script,style')) continue;
        const name = T.has(s) ? s : long(I).find((x) => s.includes(x)) || (n.nodeValue.length < 40 && long(T).find((x) => x.length > 2 && s.startsWith(x)) || ''); if (name) spots.push([n, name, T.has(name) && !I.has(name) ? tech : item, n.nodeValue]); }
      const tick = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const look = (n, name) => { const at = n.nodeValue.indexOf(name), r = document.createRange(), tops = []; for (let i = 0; i < name.length; i++) { r.setStart(n, at + i); r.setEnd(n, at + i + 1); const q = r.getBoundingClientRect(); tops.push(q); }
        const cut = tops.findIndex((q, i) => i && q.top > tops[i - 1].top + 4); let hid = false; for (let e = n.parentElement, k = 0; e && k < 5; e = e.parentElement, k++) { const c = getComputedStyle(e); if (c.overflowX === 'hidden' || c.overflowX === 'clip') { const b = e.getBoundingClientRect(); if (tops[tops.length - 1].right > b.right + 1.5 || tops[tops.length - 1].bottom > b.bottom + 4 && c.overflowY !== 'visible' && c.overflowY !== 'auto') hid = true; } }
        const nw = tops[tops.length - 1].right > innerWidth + 1; return { cut, hid: hid || nw }; };
      const lookEl = (el, name) => { const cs = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) for (let i = 0; i < t.length; i++) { const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 1); cs.push([t.nodeValue[i], r.getBoundingClientRect()]); }
        const s = cs.map((c) => c[0]).join(''), at = s.indexOf(name), ok = beatQuestNameCut(name); let cut = -1; for (let i = 1; i < name.length; i++) if (i !== ok && cs[at + i][1].top > cs[at + i - 1][1].top + 4) { cut = i; break; }
        let hid = false; const last = cs[at + name.length - 1][1]; for (let e = el, k = 0; e && k < 5; e = e.parentElement, k++) { const c = getComputedStyle(e); if (/hidden|clip/.test(c.overflowX)) { const b = e.getBoundingClientRect(); if (Math.max(...cs.map((c) => c[1].right)) > b.right + 1.5 || (/hidden|clip/.test(c.overflowY) && last.bottom > b.bottom + 4)) hid = true; } }
        const near = el.closest('section,.bqgb-f'); if (near) for (const b of near.querySelectorAll('button')) { const q = b.getBoundingClientRect(); if (cs.some((c) => c[1].right > q.left + 1 && c[1].left < q.right - 1 && c[1].bottom > q.top + 1 && c[1].top < q.bottom - 1)) hid = true; }
        return { cut, hid: hid || last.right > innerWidth + 1 }; };
      const key = (n) => { let e = n.parentElement, s = []; for (let i = 0; e && i < 3; i++, e = e.parentElement) s.unshift(e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')); return s.join('>'); };
      const seen = new Map();
      for (const [n, name, list, raw] of spots) { const k = key(n); if ((seen.get(k) || 0) >= 2) continue; seen.set(k, (seen.get(k) || 0) + 1);
        for (const x of list) { if (!n.isConnected) break; const el = n.parentElement; let r;
          if (el.matches(CUT) && el.childNodes.length === 1) { const was = n; el.innerHTML = cutHtml(raw.replace(name, x)); r = lookEl(el, x); el.replaceChildren(was); } else { n.nodeValue = raw.replace(name, x); r = look(n, x); } if (r.cut > 0 || r.hid) { const o = out.get(k) || { cut: [], hid: [] }; if (r.hid) o.hid.push(x); else o.cut.push(x.slice(0, r.cut) + '/' + x.slice(r.cut)); out.set(k, o); } }
        n.nodeValue = raw; } await tick(); for (const el of document.querySelectorAll(CUT)) if (el.__was) { el.replaceChildren(...el.__was); delete el.__was; }
      return { spots: [...seen.keys()], bad: [...out].map(([k, o]) => ({ k, hid: o.hid.length, cut: o.cut.length, ex: [...o.hid.slice(0, 3).map((x) => '…' + x), ...o.cut.slice(0, 4)] })) };
    }, names);
    must(!bad.bad.length, `${where}: 名前 ${bad.spots.length}か所`); for (const b of bad.bad) console.log(`   ${b.k} 切れ${b.hid} 折れ${b.cut} ${b.ex.join(' ')}`);
  };
  const tap = async (sel, ms = 700) => { await page.waitForSelector(sel, { timeout: 8000 }); await ev((x) => document.querySelector(x).click(), sel); await page.waitForTimeout(ms); };
  const step = async (name, f) => { try { await f(); await audit(name); } catch (e) { must(false, `${name} を開けない ${String(e.message || e).slice(0, 160)}`); } };
  // 武器を4本持たせる(枠も出す)
  await ev(async () => { const s = BEAT_QUEST_STORE.get(), p = beatQuestFieldParty(s.party, s.starter), m = p.members[0], l = [], f = new Set(); for (const x of s.arms.items) if (l.length < 4 && !f.has(x.form) && beatQuestArmCanUse(m.sp, x)) { l.push(x.uid); f.add(x.form); } await BEAT_QUEST_STORE.update(() => ({ armWield: { [beatQuestMemberKey(m)]: l } })); });
  const PART = (process.argv.find((x) => x.startsWith('--part=')) || '').slice(7), on = (x) => !PART || PART === x, bye = '[data-mh-screen] .mh-screen-head > button[aria-label]';
  await ev(() => document.querySelector('[data-beat-quest-map] .mh-screen-head > button[aria-label]').click()); await wait('[data-rhythm-hub]');
  if (on('gear')) {
    await step('装備', () => tap('[data-rhythm-hub-gear]', 1500));
    await step('候補', async () => { await tap('button[data-beat-quest-board-slot="arm0"]'); if (!(await has('[data-beat-quest-gear="board"][data-pick="1"]'))) await tap('[data-beat-quest-board-change]'); });
    await step('見比べ', async () => { await ev(() => [...document.querySelectorAll('[data-bq-practice-uid]')].filter((x) => x.getAttribute('aria-pressed') !== 'true')[0].click()); });
    await ev(() => [...document.querySelectorAll('[data-beat-quest-gear="board"] button')].find((x) => x.innerText.trim() === '戻る')?.click()); await page.waitForTimeout(500);
    await step('持ち物', () => tap('[data-beat-quest-board-act="bag"]', 1200));
    await step('持ち物の中身', async () => { await ev(() => [...document.querySelectorAll('[data-mh-screen] button')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().width > 60 && b.getBoundingClientRect().width < 120 && b.getBoundingClientRect().height > 60 && b.querySelector('img'))[0].click()); await page.waitForTimeout(900); });
    await ev(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && /^(閉じる|戻る)$/.test(b.innerText.trim())).pop()?.click()); await page.waitForTimeout(500);
    await ev((x) => [...document.querySelectorAll(x)].filter((e) => e.getClientRects().length).pop()?.click(), bye); await page.waitForTimeout(700);
    await step('育てる', () => tap('[data-beat-quest-farm-open]', 1500));
  }
  for (let i = 0; i < 4 && !(await has('[data-rhythm-hub-status]')); i++) { await ev((x) => [...document.querySelectorAll(x)].filter((e) => e.getClientRects().length).pop()?.click(), bye); await page.waitForTimeout(800); }
  if (on('fight')) {
    await step('ステータス', () => tap('[data-rhythm-hub-status]', 1500));
    await step('技セット', async () => { await ev(() => [...document.querySelectorAll('button')].find((b) => /^(付け替える|技の付け替え)$/.test(b.innerText.trim()) || b.matches('[data-beat-quest-techs-open]'))?.click()); await page.waitForTimeout(900); await page.waitForSelector('[data-beat-quest-tech-row]', { timeout: 8000 }); });
    await ev(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && b.innerText.trim() === '閉じる').pop()?.click()); await page.waitForTimeout(500);
    await ev((x) => [...document.querySelectorAll(x)].filter((e) => e.getClientRects().length).pop()?.click(), bye); await tap('[data-rhythm-hub-story]', 1200);
    await step('戦い', async () => { await fresh(5); await wait('[data-beat-quest-techs]'); });
  }
});
