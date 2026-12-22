#!/usr/bin/env node
// 総点検 2026-12-22 の採点を、分析の入り口(tools/analysis/gateway-client.js)のバッチで送る・受け取る。見るだけでゲームは変えない。
//   node score.js send <items.json> <置き場> [--only id,id] [--per 6] [--max-tokens 16000] [--max-usd 5] [--dry]
//   node score.js get  <置き場>            全部のバッチの結果を受け取り、scores.json にまとめる
// items.json: [{ id, name, area, kind:'screen'|'fx', note, files:[{ tag, path }] }]  ANALYSIS_GATEWAY_TOKEN=proxy で動かす
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../../..');
const gw = require(path.join(ROOT, 'tools/analysis/gateway-client'));
const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf(n); return i < 0 ? d : a[i + 1]; };
const read = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const save = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1));
const system = fs.readFileSync(path.join(__dirname, '..', 'system-prompt.md'), 'utf8');
(async () => {
  if (!a.includes('--dry')) gw.ensureProxyEnv();
  if (a[0] === 'send') {
    const out = a[2]; fs.mkdirSync(out, { recursive: true });
    const only = opt('--only', '').split(',').filter(Boolean), per = Number(opt('--per', 6));
    const items = read(a[1]).filter((x) => !only.length || only.includes(x.id));
    const groups = []; // 同じ区分どうしで束ねる(比べやすい)。1本は per 件・絵18枚まで
    for (const it of items) { const g = groups[groups.length - 1]; if (g && g.area === it.area && g.kind === it.kind && g.items.length < per && g.n + it.files.length <= 18) { g.items.push(it); g.n += it.files.length; } else groups.push({ area: it.area, kind: it.kind, items: [it], n: it.files.length }); }
    const reqs = []; let est = 0; const stamp = Date.now().toString(36);
    for (const [i, g] of groups.entries()) {
      const content = [];
      for (const it of g.items) for (const f of it.files) {
        content.push({ type: 'text', text: `${it.id}@${f.tag} … ${it.area} / ${it.name}${it.kind === 'fx' ? '(fx=演出の連続コマ)' : ''}${it.note ? ` 注: ${it.note}` : ''}` });
        const b = await sharp(f.path).resize({ width: 1688, height: 1688, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 86, chromaSubsampling: '4:4:4' }).toBuffer();
        content.push({ type: 'image', media_type: 'image/jpeg', data: b.toString('base64') });
      }
      content.push({ type: 'text', text: `上の ${g.items.length}件(${g.items.map((x) => x.id).join('・')})を採点してください。JSON の配列だけを返す。` });
      const request = { system, cache_system: true, messages: [{ role: 'user', content }], max_tokens: Number(opt('--max-tokens', 16000)), effort: opt('--effort', 'high') };
      const e = await gw.estimate(request, { batch: true }); if (!e.ok) throw new Error(`形が違う: ${e.error}`);
      est += e.usd_est; reqs.push({ custom_id: `${stamp}-${i}`, request });
    }
    console.log(`${items.length}件・${items.reduce((n, x) => n + x.files.length, 0)}枚・${reqs.length}本 / 多めの見積り $${est.toFixed(2)}(出力を上限まで使った額)`);
    if (a.includes('--dry')) return;
    if (est > Number(opt('--max-usd', 5))) { console.log('見積りが --max-usd を超えるので送らない'); process.exit(2); }
    const bf = path.join(out, 'batches.json'), list = read(bf, []);
    let part = [], size = 0;
    const flush = async () => { if (!part.length) return; const r = await gw.send({ action: 'batch_submit', kind: 'ui-check', label: 'overall-2026-12-22', requests: part }); if (!r.json?.ok) { console.log('断られた', r.status, JSON.stringify(r.json)); process.exit(1); } list.push({ id: r.json.batch_id, est: r.json.usd_est, n: part.length }); save(bf, list); console.log('送った', part.length, '本 見積り $' + r.json.usd_est); part = []; size = 0; };
    for (const q of reqs) { const n = JSON.stringify(q).length; if (size + n > 12e6) await flush(); part.push(q); size += n; }
    await flush();
  } else if (a[0] === 'get') {
    const bf = path.join(a[1], 'batches.json'), list = read(bf, []); let wait = 0; const bad = [];
    for (const b of list) { if (b.done) continue; const r = await gw.send({ action: 'batch_get', batch_id: b.id }); if (!r.json?.results) { wait += 1; if (!r.json?.ok) console.log(r.status, JSON.stringify(r.json)); continue; } b.done = true; b.usd = r.json.usd; b.usage = r.json.usage; b.results = r.json.results; }
    save(bf, list);
    const scores = {};
    for (const b of list) for (const r of b.results || []) { try { for (const x of JSON.parse(r.text.replace(/^[^[]*/, '').replace(/[^\]]*$/, ''))) (scores[x.id] = scores[x.id] || []).push(x); } catch (e) { bad.push(`${r.custom_id} ${r.type} ${r.stop_reason}`); } }
    save(path.join(a[1], 'scores.json'), scores);
    console.log(`待ち ${wait}・採点 ${Object.keys(scores).length}件・使った額 $${list.reduce((n, b) => n + (b.usd || 0), 0).toFixed(4)}${bad.length ? `・読めない返事 ${bad.join(' / ')}` : ''}`);
  }
})().catch((e) => { console.log('NG', e.message); process.exit(1); });
