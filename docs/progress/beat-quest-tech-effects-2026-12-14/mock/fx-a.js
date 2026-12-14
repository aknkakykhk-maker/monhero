const V = 'A';
(async () => {
  // 下書きの止め絵だけの差し込み(ゲームの中身は変えない)。V … 'A'(札に効果の印)/ 'B'(札は数だけ)
  const D = await (await fetch('/docs/progress/beat-quest-tech-effects-2026-12-14/effects.json')).json();
  const s0 = BEAT_QUEST_STORE.get(), m0 = s0.party.members[0], sp = m0.sp;
  const items = (s0.weapons && s0.weapons.items) || [];
  const rOf = (uid) => { const w = items.find((x) => x.uid === uid); return w ? w.rarity : 'N'; };
  const root = document.querySelector('[data-beat-quest-tech-sheet]');
  root.querySelectorAll('[data-mock-fx]').forEach((x) => x.remove());
  const cards = [...root.querySelectorAll('.mhqb-tech')];
  const infoOf = (card) => { const em = card.querySelector('b em.wp'); const name = (card.querySelector('b').firstChild || {}).textContent || ''; const from = em ? (em.textContent === 'サブ' ? 'shotsub' : 'shotmain') : ''; const rar = from ? rOf(from) : ''; const list = (D.bySp[sp] || {})[name.trim()] || []; const n = rar ? D.rarity[rar].n : 1; return { name: name.trim(), rar, fx: list.slice(0, n), mul: rar ? D.rarity[rar].mul : 1 }; };
  // 伝説(なければ武器)のわざを選んで詳しい欄に出す
  if (!root.dataset.mockFocused) { const c = cards.find((x) => x.querySelector('b em.wp') && infoOf(x).fx.length >= 2 && /砲|ビーム|レイ|サンダー/.test(infoOf(x).name)) || cards.find((x) => x.querySelector('b em.wp')); if (c) { c.click(); root.dataset.mockFocused = '1'; await new Promise((r) => setTimeout(r, 350)); } }
  const col = (f) => (D.fx[f].side === 'foe' ? ['#c4b5fd', '#2e1065'] : ['#6ee7b7', '#064e3b']);
  const chip = (f) => { const [bg, fg] = col(f); return `<i style="font-style:normal;font-size:10px;font-weight:900;line-height:15px;padding:0 4px;border-radius:4px;background:${bg};color:${fg};white-space:nowrap">${D.fx[f].s}</i>`; };
  for (const card of root.querySelectorAll('.mhqb-tech')) {
    const it = infoOf(card); if (!it.fx.length) continue;
    const row = document.createElement('span'); row.dataset.mockFx = '1';
    row.style.cssText = 'display:flex;gap:3px;flex-wrap:nowrap;overflow:hidden;margin-top:1px';
    row.innerHTML = V === 'A' ? it.fx.map(chip).join('') : `<i style="font-style:normal;font-size:10px;font-weight:800;color:#cbd5e1">効果 </i>${it.fx.map((f) => `<i style="width:7px;height:7px;margin-top:4px;border-radius:50%;background:${col(f)[0]}"></i>`).join('')}`;
    card.appendChild(row);
  }
  const look = root.querySelector('.mhqb-tech.look'); const dl = root.querySelector('[data-beat-quest-tech-info] dl');
  if (look && dl) {
    const it = infoOf(look); const ms = 2; // 見本: 熟練2
    const val = (f) => { const F = D.fx[f]; const v = Math.round((F.v[0] + ((F.v[1] - F.v[0]) * ms) / 5) * it.mul); return `${F.side === 'foe' && /ダウン/.test(F.name) ? '' : ''}${v}${F.u}`; };
    const dots = '●'.repeat(ms) + '○'.repeat(5 - ms);
    const rows = it.fx.map((f, k) => `<dt data-mock-fx>${k === 0 ? `効果${it.rar ? `(${D.rarity[it.rar].name})` : ''}` : ''}</dt><dd data-mock-fx>${chip(f)} <b style="margin-left:4px">${val(f)}</b>${D.fx[f].turns ? `${D.fx[f].turns}ラウンド・` : ''}${D.fx[f].text}</dd>`).join('');
    const tail = `<dt data-mock-fx>熟練</dt><dd data-mock-fx><b style="letter-spacing:1px;color:#fde047">${dots}</b>うまく叩くと効果が強くなる</dd>`;
    const anchor = [...dl.querySelectorAll('dt')].find((x) => x.textContent === 'ガッツ');
    const tmp = document.createElement('div'); tmp.innerHTML = rows + tail;
    const after = anchor ? anchor.nextElementSibling.nextSibling : null;
    [...tmp.childNodes].forEach((n) => dl.insertBefore(n, after));
  }
})()
