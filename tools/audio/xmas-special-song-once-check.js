// 特別編の「1回だけ流す歌」(14-audio.jsx の playSceneOnce・第7話の歌の本番・2026-12-25 r1223-696)を、実ブラウザで鳴らして確かめる。
//
//   node tools/audio/xmas-special-song-once-check.js      (約40秒)
//
//  ① 決めた秒から始まり、決めた秒で静かに終わる。終わったら頭へ戻らず、もう一度頼まれても鳴り出さない(ゆっくり読む人)
//  ② 早く読み終えたら、決めた長さで小さくなって消える。消える途中で戻ると、続きがそのまま鳴る
//  ③ 画面を隠して戻ると続きから。重ねて頼まれても、いつも1つだけ鳴る
//  ④ 特別編を閉じたあとは、同じ曲がいつもの輪で鳴る
//  ⑤ 本物の決め(xmasSpecialBgmTune)で、出だしが上がり、大きくなる所で元に戻る
const path = require('path'), fs = require('fs'), http = require('http');
const { passBoot } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let bad = 0;
const check = (name, ok, detail) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
    await ctx.addInitScript(quietBootSeed());
    await ctx.addInitScript(() => {
      // 長い音(曲)だけを数える: いま鳴っている物・始めた所(秒)。長い曲の続きの区切りは先に予約されるので、始まる時刻が先の物は数えない。出口の大きさは、口の手前に置いた計器で見る
      window.__starts = []; window.__live = new Map(); window.__on = () => [...window.__live].filter(([x, at]) => at <= x.context.currentTime).length;
      const P = AudioBufferSourceNode.prototype, start = P.start, stop = P.stop, connect = AudioNode.prototype.connect;
      P.start = function (when, offset) { if (this.buffer && this.buffer.duration > 5) { if ((when || 0) - this.context.currentTime < 1) window.__starts.push(offset || 0); window.__live.set(this, when || 0); this.addEventListener('ended', () => window.__live.delete(this)); } return start.apply(this, arguments); };
      P.stop = function (when) { if (!when) window.__live.delete(this); return stop.apply(this, arguments); };
      AudioNode.prototype.connect = function (to, ...rest) {
        if (to instanceof AudioDestinationNode && !(to.context instanceof OfflineAudioContext)) { const c = to.context; if (!c.__meter) { c.__meter = c.createAnalyser(); c.__meter.fftSize = 8192; connect.call(c.__meter, to); window.__meters = [...(window.__meters || []), c.__meter]; } return connect.call(this, c.__meter, ...rest); }
        return connect.call(this, to, ...rest);
      };
      window.__db = () => Math.max(...window.__meters.map((m) => { const b = new Float32Array(m.fftSize); m.getFloatTimeDomainData(b); return 20 * Math.log10(Math.sqrt(b.reduce((p, x) => p + x * x, 0) / b.length) + 1e-9); }));
    });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
    await passBoot(page, { timeout: 90000 }); await page.waitForTimeout(1500);
    const r = await page.evaluate(async () => {
      const wait = (ms) => new Promise((f) => setTimeout(f, ms)), KEY = 'melo_dear_santa_short', out = {};
      const real = xmasSpecialBgmTune[KEY], live = () => window.__on();
      // 大きい所(12秒から)で短く終わる、試し用の決め
      const short = { ...xmasSpecialBgmTune, [KEY]: [real[0], 12.5, { end: 17.5, fade: 1, out: 2 }] };
      const begin = async () => { for (let i = 0; i < 100 && !live(); i++) await wait(50); };
      Audio_.setBgmVolume(100); Audio_.stopBGM(); await wait(200);
      // ① 終わりまで
      Audio_.setBgmScene(short); window.__starts.length = 0; void Audio_.fadeToBGM(KEY, 1200); await begin(); await wait(1500);
      out.from = window.__starts[0]; out.loud = window.__db(); out.one = live();
      await wait(4200); out.endLive = live(); out.endDb = window.__db(); const n = window.__starts.length;
      void Audio_.playBGM(KEY); Audio_.ensurePlaying(KEY); void Audio_.resumeIfNeeded(); Audio_.setPageHidden(true); Audio_.setPageHidden(false); await wait(1500);
      out.again = [window.__starts.length - n, live(), Audio_.currentBgmKey()];
      // ② 早く読み終えた時
      Audio_.stopBGM(); window.__starts.length = 0; void Audio_.playBGM(KEY); await begin(); await wait(700);
      out.rewind = window.__starts[0]; // 場面を出て戻ると、もう一度頭から
      void Audio_.fadeOutBGM(1200); await wait(1300); out.fading = [live(), Audio_.novelOutLevels().node.bgm / Audio_.novelOutLevels().want.bgm];
      void Audio_.fadeToBGM(KEY, 1200); await wait(500); out.back = [window.__starts.length, live(), Audio_.novelOutLevels().node.bgm / Audio_.novelOutLevels().want.bgm];
      void Audio_.fadeOutBGM(1200); await wait(2300); out.gone = [live(), window.__db()];
      // ③ 隠して戻る・重ねて頼む
      window.__starts.length = 0; void Audio_.playBGM(KEY); void Audio_.playBGM(KEY); void Audio_.fadeToBGM(KEY, 1200); await begin(); const t = performance.now(); await wait(1500);
      Audio_.setPageHidden(true); const ran = (performance.now() - t) / 1000; out.hidden = live(); await wait(600); Audio_.setPageHidden(false); void Audio_.playBGM(KEY); await wait(200); await begin(); await wait(200);
      out.resume = [window.__starts.at(-1) - 12.5 - ran, live(), window.__starts.length];
      // ④ 閉じたあと
      Audio_.setBgmScene(null); window.__starts.length = 0; void Audio_.playBGM(KEY); await begin(); out.usual = [live(), window.__starts[0]];
      Audio_.stopBGM(); await wait(200);
      // ⑤ 本物の決め
      Audio_.setBgmScene(xmasSpecialBgmTune); window.__starts.length = 0; void Audio_.playBGM(KEY); await begin(); out.realFrom = window.__starts[0]; out.real = real; out.intro = []; out.main = [];
      const t1 = performance.now(); for (let sec = 0; sec < 13;) { await wait(100); sec = (performance.now() - t1) / 1000; (sec < 8 ? out.intro : sec > 10.3 ? out.main : []).push(window.__db()); }
      Audio_.stopBGM(); Audio_.setBgmScene(null);
      return out;
    });
    const mean = (a) => 10 * Math.log10(a.reduce((p, x) => p + 10 ** (x / 10), 0) / a.length);
    check('決めた秒から、1つだけ鳴り始める', Math.abs(r.from - 12.5) < 0.01 && r.one === 1 && r.loud > -40, [r.from, r.one, r.loud]);
    check('決めた秒で終わり、無音になる', r.endLive === 0 && r.endDb < -80, [r.endLive, r.endDb]);
    check('終わったあと、もう一度頼まれても・画面を隠して戻っても、頭へ戻らない', r.again[0] === 0 && r.again[1] === 0 && r.again[2] === 'melo_dear_santa_short', r.again);
    check('場面を出て戻ると、もう一度頭から', Math.abs(r.rewind - 12.5) < 0.01, r.rewind);
    check('早く読み終えると、2秒かけて小さくなる(1.3秒ではまだ鳴っている)', r.fading[0] === 1 && r.fading[1] > 0.02 && r.fading[1] < 0.4, r.fading);
    check('小さくしている途中で戻ると、鳴らし直さず元の大きさで続く', r.back[0] === 1 && r.back[1] === 1 && Math.abs(r.back[2] / 10 ** (r.real[0] / 20) - 1) < 0.05, r.back);
    check('小さくなりきると止まる', r.gone[0] === 0 && r.gone[1] < -80, r.gone);
    check('画面を隠すと止まり、戻ると続きから1つだけ鳴る', r.hidden === 0 && Math.abs(r.resume[0]) < 0.4 && r.resume[1] === 1 && r.resume[2] === 2, [r.hidden, r.resume]);
    check('特別編を閉じたあとは、同じ曲がいつもどおり頭から鳴る', r.usual[0] === 1 && r.usual[1] !== 12.5, r.usual);
    check('本物の決め: 2.2秒から始まる', Math.abs(r.realFrom - r.real[1]) < 0.01, r.realFrom);
    const intro = mean(r.intro), main = mean(r.main);
    check(`本物の決め: 静かな出だしと歌の所の差が 12dB まで(いま ${(main - intro).toFixed(1)}dB)`, main - intro > 1 && main - intro < 12, [intro, main]);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
  console.log(bad ? `NG: ${bad}件` : 'OK: 特別編の1回だけ流す歌'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('NG:', e.message); process.exit(1); });
