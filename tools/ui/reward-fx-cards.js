#!/usr/bin/env node
// もらう・達成の演出のうち、短い石の札と窓を1回の起動でまとめて撮る(縦390)。node tools/ui/reward-fx-cards.js <出すフォルダ>
//   ログインボーナスは本物の起動時の窓。札は本物の部品を例の値で出す(文と品物は、呼ぶ所に書いてある物と同じ)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), out = path.resolve(process.argv[2]);
const { openSession } = require('../playbot/lib/session'); const { prepareVeteran } = require('../playbot/lib/seeds');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const CARDS = {
  weekly: ['週間報酬を受け取りました', [{ name: 'ビートP', amount: '×500' }]], tour: ['大会のごほうびを受け取りました', [{ name: 'ビートP', amount: '×3,000' }]],
  raid: ['ギフトに届きました', [{ name: '黒いサンタ・咎の報酬', amount: '3件', mark: 'gift' }]], record: ['自己ベスト更新', [{ name: 'スコア', amount: '1,284,560', mark: 'cup' }]],
  friend: ['フレンドになりました', [{ name: 'フレンドの一覧に加わりました', amount: '', mark: 'friend' }]],
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r)); const port = server.address().port;
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: require('playwright'), pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => 0.4, persona: 'reward-cards', report });
  await s.page.addInitScript(() => { try { localStorage.setItem('mh_home_refresh_preview_proto', '1'); } catch (e) { /* 今の見た目 */ } });
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    // きのう受け取ったことにして開き直すと、本物のログインボーナスの窓が出る(ボットのまっさらなブラウザの中だけ)
    await s.page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_login_bonus') || '{}'); localStorage.setItem('mh_login_bonus', JSON.stringify({ ...v, currentDay: 3, lastGrantedPeriod: '2026-01-01' })); localStorage.setItem('mh_gifts', JSON.stringify((JSON.parse(localStorage.getItem('mh_gifts') || '[]')).filter((g) => g.source !== 'loginBonus'))); });
    await s.page.reload();
    for (let i = 0; i < 20 && !(await s.page.locator('[data-login-bonus-popup]').count()); i += 1) { await s.wait(1200); if (process.env.PEEK && i % 5 === 4) await s.page.screenshot({ path: path.join(out, `peek${i}.png`) }); await s.page.mouse.click(195, 785); }
    if (await s.page.waitForSelector('[data-login-bonus-popup]', { timeout: 1000 }).catch(() => null)) { await s.wait(900); await s.page.screenshot({ path: path.join(out, 'login.png') }); } else console.log('ログインボーナスの窓が出なかった');
    await s.backHome(); await s.dismissOverlays(10);
    for (const [id, [title, rows]] of Object.entries(CARDS)) { await s.page.evaluate(([t, r]) => rewardFxCard({ title: t, rows: r }), [title, rows]); await s.wait(700); await s.page.screenshot({ path: path.join(out, `${id}.png`) }); await s.page.evaluate(() => document.querySelector('.rwf-slab')?.click()); await s.wait(500); }
    await s.page.evaluate(() => { const m = ALL_PLAYER_MONSTERS.Mocchi; rewardFxCard({ title: 'マスモンに登録しました', rows: [{ name: 'もっちん', amount: '', pic: React.createElement('img', { src: m.imgUrl, alt: '' }) }] }); }); await s.wait(700); await s.page.screenshot({ path: path.join(out, 'register.png') });
    await s.page.evaluate(() => { document.querySelector('.rwf-slab')?.click(); const el = document.createElement('div'); document.body.appendChild(el); const who = ASSISTANT_LIST.find((a) => a.id === 'kiki') || ASSISTANT_LIST[1]; ReactDOM.createRoot(el).render(React.createElement(AssistantPartnerUnlockFx, { who, cardName: '助手のカード', line: 'これからよろしくね', effects: ['ホームで話せる', '一緒に演奏できる'], onChoose() {}, onLater() {} })); });
    await s.wait(600); for (let i = 0; i < 2; i += 1) { await s.page.evaluate(() => document.querySelector('[data-assistant-partner-fx]').click()); await s.wait(800); } await s.page.screenshot({ path: path.join(out, 'partner.png') });
  } finally { await s.close(); server.close(); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
