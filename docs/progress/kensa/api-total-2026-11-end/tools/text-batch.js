// 月末の API 総点検(r1119-118 追記・2026-11-29)の「文字だけの頼み」をバッチで送る共通の口(読むだけ・ゲームは変えない)。
//   使う側: const tb = require('./text-batch'); tb.run({ out, label, reqs, maxUsd }) / reqs = [{ custom_id, area, request }]
//   --send で送る(無ければ見積りだけ)・--fetch で受け取る。生の返事は <out>/batch-results.json に残す
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');
const gw = require(path.join(ROOT, 'tools/analysis/gateway-client'));
const has = (n) => process.argv.includes(n);

const parseJson = (text) => {
  const t = String(text || '').replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  try { return JSON.parse(t); } catch (e) { /* 下で拾う */ }
  const s = t.search(/[[{]/);
  for (let k = t.length; s >= 0 && k > s; k = Math.max(t.lastIndexOf('}', k - 1), t.lastIndexOf(']', k - 1))) {
    try { return JSON.parse(t.slice(s, k + 1)); } catch (e) { /* 次 */ }
    if (k <= 0) break;
  }
  return null;
};

async function run({ out, label, reqs, maxUsd = 10, per = 4, onResults }) {
  fs.mkdirSync(out, { recursive: true });
  if ((has('--send') || has('--fetch')) && gw.ensureProxyEnv()) return;
  if (has('--fetch')) {
    const b = JSON.parse(fs.readFileSync(path.join(out, 'batch.json'), 'utf8'));
    const results = []; let usd = 0, waiting = 0;
    for (const x of b.batches) {
      const r = await gw.send({ action: 'batch_get', batch_id: x.batch_id });
      if (!r.json?.ok) { console.log('受け取れない', JSON.stringify(r.json).slice(0, 200)); process.exit(1); }
      if (!r.json.results) { waiting++; continue; }
      results.push(...r.json.results); usd += Number(r.json.usd) || 0;
    }
    if (waiting) { console.log(`まだ ${waiting}本`); process.exit(3); }
    fs.writeFileSync(path.join(out, 'batch-results.json'), JSON.stringify({ usd: Math.round(usd * 10000) / 10000, results }, null, 1));
    const man = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
    const parsed = results.map((r) => ({ custom_id: r.custom_id, meta: man.requests.find((q) => q.custom_id === r.custom_id) || {}, json: r.type === 'succeeded' ? parseJson(r.text) : null, stop: r.stop_reason, type: r.type }));
    const bad = parsed.filter((p) => !p.json).map((p) => `${p.custom_id}(${p.type}・${p.stop || ''})`);
    console.log(`受け取った ${results.length}本 / $${usd.toFixed(4)} / 読めない ${bad.join(',') || 'なし'}`);
    if (onResults) onResults(parsed, Math.round(usd * 10000) / 10000);
    return;
  }
  let usd = 0;
  for (const q of reqs) { const e = await gw.estimate(q.request, { batch: true }); if (!e.ok) { console.log(q.custom_id, e.error); process.exit(1); } q.usd_est = e.usd_est; usd += e.usd_est; }
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({ at: new Date().toISOString(), usd_est: Math.round(usd * 100) / 100, requests: reqs.map(({ request, ...r }) => r) }, null, 1));
  console.log(`頼み ${reqs.length}本 / 多めの見積り $${usd.toFixed(2)}`);
  if (!has('--send')) return;
  if (usd > maxUsd) { console.log(`$${maxUsd} 超え。送らない`); process.exit(2); }
  const sent = [];
  for (let i = 0; i < reqs.length; i += per) {
    const part = reqs.slice(i, i + per);
    const r = await gw.send({ action: 'batch_submit', kind: 'ui-check', label: `${label}-${part[0].custom_id}`, requests: part.map((q) => ({ custom_id: q.custom_id, request: q.request })) });
    if (!r.json?.ok) { console.log('断られた', JSON.stringify(r.json).slice(0, 300)); break; }
    sent.push({ batch_id: r.json.batch_id, custom_ids: part.map((q) => q.custom_id) });
    fs.writeFileSync(path.join(out, 'batch.json'), JSON.stringify({ batches: sent }, null, 1));
  }
  console.log(`バッチ ${sent.length}本 頼んだ`);
}

module.exports = { run, parseJson, ROOT };
