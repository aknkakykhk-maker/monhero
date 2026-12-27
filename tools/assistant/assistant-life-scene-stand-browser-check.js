// 助手ライフの場面(見守る・ようすを見る・贈る)の立ち絵の大きさと置き方を、実際に見えている体で確かめる
//   (2026-11-08 社長「助手の立ち絵サイズのバランスや配置の仕方があんまりよくない」「絵の余白の違いだと絵のサイズで変わるから実際の見た目ではかって」)
//   node tools/assistant/assistant-life-scene-stand-browser-check.js           検査
//   node tools/assistant/assistant-life-scene-stand-browser-check.js --shots   止め絵も撮る(docs/progress/assistant-peer/gifts/stagec/stand/)
//   大きさは、絵の寸法ではなく透けていない画素の範囲(見えている体)と、その中の目・顎の高さ(ASSISTANT_LIFE_STAND_FACE)で測る
//   ① 2人の顔の大きさが同じ(差 5% まで。顔の大きさ m は「目の線から顎の先」と「頬の幅」の平均・手で測った表。2026-11-08 社長「顔のサイズで合わせて頭のてっぺんをあわせた縮尺と位置に」)
//   ② 2人の見えている体が左右に分かれる(重なりは細いほうの幅の 3割まで)・画面からはみ出さない
//      2026-11-15 r1115-023「左右を切らない・手や羽がとなりと少し重なってよい」: 両手を広げた全身画(ももすけ)は画面の端から出ないよう内側へ寄せるので、2割から3割にした
//   ③ 顔(見えている体の上から顎まで)が、上の見出し・下の台詞の箱に隠れない
//   ⑤ 下の切れ目(顔の何個ぶんで切る所)がそろう(差 3px まで。社長「上下で切る位置決めれば」)
//   ④ 頭のてっぺん(髪の上端・飾りは除く)の高さがそろい、目が場面の上から2割5分〜5割5分に来る(社長「画面の下に小さく固まり、上半分が空いている」)
//   新しい見た目の場面(2026-12-23 公開・42-refresh-h.jsx の rflSceneLay)は、④だけ決まりが違う: 足もとまで大きく立つので、背の高い人は頭が少し上。
//      上がる量が「体の長さの差 × 0.12(顔の長さの半分まで)」と 3px 以内で合うかを見る(背の低い方が上に出る崩れ・決まりから外れたずれを通さない)。
//      画面が低いほど頭が上へ来るので目の上の限りは 2割。その代わり、頭のてっぺんが見出しの下にあることを③に足す。顔だけの絵(ドラ)は台の 10px 上(上下とも 3px まで)
//      3人・4人は横幅いっぱいまで並ぶと、それ以上大きくできないので、その時だけ目の下の限り(5割5分)を外す
//      町の場所(カフェ)と 3人・4人の組も、同じ決まりで見る
//   縦 390・横 844・🔄横 667・小さい縦 375×667 で、4組(みゅあ・ももすけ/きき・ドラ/あつ・ソラシド/きゅうこ・えるびん)
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..'), PORT = 9259;
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const { MIME, STORY_IDS, seed, toHome, waitFaces, finishTalk, pressLife, talkStands, talkStandProblems } = require(path.resolve(__dirname, 'life-browser-shared'));
const SHOTS = process.argv.includes('--shots');
const shotDir = path.join(root, 'docs/progress/assistant-peer/gifts/stagec/stand');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TOWN = [[['mua', 'kiki'], 'cafe'], [['mua', 'kiki', 'dra'], 'cafe'], [['momosuke', 'atsu', 'kyuko', 'erubin'], 'cafe']];
const PAIRS = [['mua', 'momosuke'], ['kiki', 'dra'], ['atsu', 'sorashido'], ['kyuko', 'erubin']];

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  if (SHOTS) fs.mkdirSync(shotDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const open = async (w, h) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: SHOTS ? 2 : 1 });
    page.on('pageerror', e => errors.push(`${w}x${h}: ${e}`));
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(oneTimeNoticeSeed());
    await page.addInitScript(seed, { storyIds: STORY_IDS, life: true, intro: false, bondAll: 130 });
    await page.addInitScript((pairs) => {
      if (localStorage.getItem('mh_check_stand') !== null) return;
      localStorage.setItem('mh_check_stand', '1');
      const v = JSON.parse(localStorage.getItem('mh_assistant_life_v1') || 'null');
      if (!v) return;
      localStorage.setItem('mh_assistant_life_v1', JSON.stringify({ ...v, groups: pairs.map(ids => ({ ids, doing: 'snack', place: 'home' })), solo: {} }));
    }, PAIRS);
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`${process.env.LIFE_BASE ? process.env.LIFE_BASE.replace(/\/?$/, '/') : `http://localhost:${PORT}/`}monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toHome(page); await waitFaces(page);
    await pressLife(page);
    await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 6000 }).catch(() => {}); await page.waitForTimeout(600);
    return page;
  };
  // 場面の立ち絵を測る(見えている体・目・顎は表から)
  const measure = (page) => page.evaluate(async () => {
    const sc = document.querySelector('[data-assistant-life-scene]'); if (!sc) return null;
    const S = sc.getBoundingClientRect();
    // 新しい見た目(2026-12-23 公開)の場面は、枠(span)の中に縮めた写しを敷き、足もとは手前の台で隠す。写しの住所からは元の絵が分からないので、画面と同じ rflSceneItem から元の絵を引く
    const counter = sc.querySelector('.rfl-scene .counter'), deskTop = counter ? counter.getBoundingClientRect().top : null;
    const stands = await Promise.all([...sc.querySelectorAll('[data-assistant-life-scene-stand]')].map(async (img) => {
      if (img.tagName !== 'IMG') {
        const id = img.getAttribute('data-assistant-life-scene-stand'), r = img.getBoundingClientRect(), x = rflSceneItem(id, img.getAttribute('data-assistant-life-scene-sleep') === '1');
        const pic = img.querySelector('img'), len = ASSISTANT_LIFE_STAND_FACE_LEN; // 頭のてっぺん〜顎(目〜顎 = 1)
        if (!x || !pic || !pic.naturalWidth || deskTop == null) return { id, missing: true };
        const cutBottom = Math.min(pic.getBoundingClientRect().bottom, deskTop);
        if (x.full) { const face = r.height / x.full.h, topY = r.top + x.full.top * r.height; return { id, head: false, frameTop: r.top, cutBottom, vt: r.top, vb: r.bottom, vl: r.left, vr: r.right, face, topY, eyeY: topY + (len - 1) * face, chinY: topY + len * face, len }; }
        const box = await assistantLifeStandBox(x.src), f = x.face; if (!box) return { id, missing: true };
        const vt = r.top + box.t * r.height, vb = r.top + box.b * r.height, vh = vb - vt;
        return { id, head: !!f.head, frameTop: r.top, cutBottom, vt, vb, vl: r.left + box.l * r.width, vr: r.left + box.r * r.width, face: vh / assistantLifeStandVisH(f, 1), topY: vt + (f.top || 0) * vh, eyeY: vt + (f.eye || 0.4) * vh, chinY: f.head ? vb : vt + f.chin * vh, len };
      }
      const id = img.getAttribute('data-assistant-life-scene-stand'), r = img.getBoundingClientRect(), box = ASSISTANT_LIFE_STAND_BOX.get(img.getAttribute('src'));
      const f = assistantLifeStandFace(id, img.getAttribute('src'));
      if (!box) return { id, missing: true };
      const vt = r.top + box.t * r.height, vb = r.top + box.b * r.height, vl = r.left + box.l * r.width, vr = r.left + box.r * r.width;
      const vh = vb - vt;
      const nums = ((img.style.clipPath || '').match(/inset\(([^)]*)\)/) || [, ''])[1].split(/\s+/).map(v => parseFloat(v) || 0);
      const cb = nums.length >= 3 ? nums[2] : nums[0] || 0; // inset(上 横 下 …)。ブラウザが 0 を 0px に書き直しても読めるように
      return { id, head: !!f.head, cutBottom: r.bottom - cb, vt, vb, vl, vr, face: vh * ASSISTANT_LIFE_STAND_EC * (f.m || 1) / (f.fit || 1), topY: vt + (f.top || 0) * vh, eyeY: vt + (f.eye || 0.4) * vh, chinY: f.head ? vb : vt + f.chin * vh };
    }));
    const title = sc.querySelector('[data-assistant-life-scene-title]'), talk = document.querySelector('[data-assistant-peer-talk] > div, [data-assistant-peer-talk]');
    const tb = title ? title.getBoundingClientRect().bottom : S.top;
    const talkBox = [...document.querySelectorAll('[data-assistant-peer-talk] *')].filter(e => e.getClientRects().length && getComputedStyle(e).borderTopWidth !== '0px' && e.getBoundingClientRect().width > S.width * 0.6).map(e => e.getBoundingClientRect().top);
    const win = deskTop != null ? document.querySelector('[data-assistant-peer-talk]') : null; // 新しい場面は、目印の付いた箱そのものが台詞の窓
    if (win) talkBox.splice(0, talkBox.length, win.getBoundingClientRect().top);
    return { S: { l: S.left, r: S.right, t: S.top, b: S.bottom }, deskTop, hasTitle: !!title, hasTalk: talkBox.length > 0, stands, titleBottom: tb, talkTop: talkBox.length ? Math.min(...talkBox) : S.bottom };
  });
  const views = [[390, 844, '縦 390', 'tate'], [844, 390, '横 844', 'yoko'], [667, 375, '🔄横 667', 'yoko667'], [375, 667, '小さい縦 375', 'small']];
  // 新しい場面(何人でも)。①②③⑤は前の場面と同じ線、④は場面の決まりとの差で見る
  const judgeNew = (m, label, place) => {
    const st = m.stands, list = (f) => st.map(f).join(' / '), R = Math.round, body = st.filter(x => !x.head), heads = st.filter(x => x.head);
    const F = Math.max(...st.map(x => x.face)), U = F * st[0].len;
    check(`① ${label}: 顔の大きさ(目から顎・頬の幅)が同じ`, st.every(x => F - x.face <= F * 0.05), list(x => R(x.face)));
    const row = [...st].sort((a, b) => (a.vl + a.vr) - (b.vl + b.vr)), laps = row.slice(1).map((x, i) => { const a = row[i]; return [Math.max(0, Math.min(a.vr, x.vr) - Math.max(a.vl, x.vl)), Math.min(a.vr - a.vl, x.vr - x.vl)]; });
    check(`② ${label}: 左右に分かれる・はみ出さない`, laps.every(([ov, w]) => ov <= w * 0.3 + 1) /* 設計がちょうど3割なので、端数の 1px */ && st.every(x => x.vl >= m.S.l - 2 && x.vr <= m.S.r + 2), `重なり ${laps.map(([ov, w]) => `${R(ov / w * 100)}%`).join(' / ')}・左端 ${list(x => R(x.vl - m.S.l))}・右の余り ${list(x => R(m.S.r - x.vr))}`);
    check(`③ ${label}: 頭・顔が見出し・台詞の箱に隠れない`, m.hasTitle && m.hasTalk && st.every(x => x.topY >= m.titleBottom && x.eyeY >= m.titleBottom + 2 && x.chinY <= m.talkTop + 2), `頭 ${list(x => R(x.topY))}・顎 ${list(x => R(x.chinY))}・見出し下 ${R(m.titleBottom)}・台詞上 ${R(m.talkTop)}`);
    // 頭のてっぺんの決まり: いちばん体の短い人の高さ T から、体の長さの差 × 0.12(顔の長さの半分まで)だけ上げる。絵の枠が上の帯(横 50px・縦 88px)の 4px 下に着いたら、そこで止まる
    const low = Math.min(...body.map(x => x.vb - x.topY)), stop = m.S.t + (m.S.r - m.S.l > m.S.b - m.S.t ? 50 : 88) + 4;
    const lifts = body.map(x => ({ y: x.topY, up: Math.min(U * 0.5, (x.vb - x.topY - low) * 0.12), room: x.frameTop - stop })), base = lifts.find(x => x.up === 0), T = base ? base.y : 0;
    const off = body.length ? Math.max(...lifts.map(x => Math.abs(x.y - (T - Math.min(x.up, Math.max(0, T - (x.y - x.room))))))) : 0;
    const held = (x) => x.frameTop - stop <= 1; // 上の帯で止まっている人は、背が高くてもそれ以上は上げられない
    const order = body.every(a => body.every(b => (a.vb - a.topY) - (b.vb - b.topY) <= 3 || a.topY <= b.topY + 1 || held(a))) && lifts.every(x => x.room >= -1);
    const wide = (Math.max(...st.map(x => x.vr)) - Math.min(...st.map(x => x.vl))) / (m.S.r - m.S.l); // 3人・4人は、横幅いっぱい(8割以上)まで並んでいれば、これより大きくできない(目が5割5分より下でもよい)
    const eye = body.map(x => (x.eyeY - m.S.t) / (m.S.b - m.S.t)), desk = heads.map(x => m.deskTop - x.vb);
    check(`④ ${label}: 背の高い人ほど頭が上で、上がる量が決まりどおり・目が上から2割〜5割5分・顔だけの人は台の 10px 上`, order && off <= 3 && eye.every(r => r >= 0.2 && (r <= 0.55 || (st.length > 2 && wide >= 0.8))) && desk.every(d => Math.abs(d - 10) <= 3), `頭 ${body.map(x => R(x.topY)).join(' / ')}・体の長さ ${body.map(x => R(x.vb - x.topY)).join(' / ')}・決まりとのずれ ${off.toFixed(1)}px・目 ${eye.map(r => `${R(r * 100)}%`).join(' / ')}・横幅 ${R(wide * 100)}%・台まで ${desk.map(R).join(' / ') || '—'}`);
    const cuts = body.map(x => x.cutBottom);
    check(`⑤ ${label}: 下の切れ目がそろう`, cuts.every(c => Math.abs(c - m.deskTop) <= 3), `${cuts.map(R).join(' / ')}・台の上 ${R(m.deskTop)}`);
  };
  try {
    await eachPage(views, async ([w, h, tag, file]) => {
      const page = await open(w, h);
      const pairs2 = await page.evaluate(() => typeof homeRefreshOn === 'function' && homeRefreshOn()) ? TOWN : [];
      for (const [pair, place] of [...PAIRS.map(ids => [ids, 'home']), ...pairs2]) {
        if (place !== 'home') { await page.evaluate(([ids, place]) => { const l = ASSISTANT_LIFE_STORE.state.life; ASSISTANT_LIFE_STORE.set({ life: { ...l, groups: [{ ids, doing: 'snack', place }], solo: Object.fromEntries(Object.keys(ASSISTANT_LIFE_PREFS).filter(i => !ids.includes(i)).map(i => [i, { doing: 'idle', place: 'home' }])), watched: [] } }); }, [pair, place]); await page.waitForTimeout(300); }
        const host = place === 'home' ? await page.evaluate((ids) => assistantLifeHostOf(ids), pair) : pair[0];
        await page.locator(`[data-assistant-life-room="${host}"]`).click(); await page.waitForTimeout(350);
        const watch = page.locator('[data-assistant-life-room-act="watch"]');
        if (!(await watch.count()) || await watch.isDisabled()) { check(`${tag} ${pair.join('・')}: 見守るで場面を開ける`, false); await page.mouse.click(20, 60); continue; }
        await watch.click();
        // 混んだ台では、1.2秒たっても絵が届いていない事がある(2026-12-26 手元の4組同時で「2人とも missing」)。人数ぶんの絵が届くまで待ってから、出てくる動きが止まるのを待つ。届かなければ下の「立ち絵」が NG になる
        await page.waitForFunction((n) => { const l = [...document.querySelectorAll('[data-assistant-life-scene] [data-assistant-life-scene-stand]')].map(e => (e.tagName === 'IMG' ? e : e.querySelector('img'))); return l.length === n && l.every(i => i && i.complete && i.naturalWidth > 0); }, pair.length, { timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(1200);
        // 新しい会話の場面(56-assistant-life-now-talk.jsx・r1226-180)は、絵の中の札の形が違うので、共通の測り(talkStands)で見る
        if (await page.locator('[data-assistant-life-scene].lft').count()) {
          const t = await page.evaluate(talkStands), bad = talkStandProblems(t, pair), label = `${tag}${place === 'home' ? '' : ' 町'} ${pair.join('・')}`;
          check(`${label}: ${pair.length}人の顔の大きさがそろい、札にも画面の端にも、ほかの人の顔にも隠れない`, !bad.length, bad.length ? bad.join(' / ') : `顔 ${t.people.map(x => x.F).join('・')}`);
          if (SHOTS) await page.screenshot({ path: path.join(shotDir, `${file}-${place === 'home' ? '' : 'machi-'}${pair.join('-')}.png`) });
          await finishTalk(page); await page.locator('[data-assistant-life-scene-back]').click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(350); continue;
        }
        const m = await measure(page);
        if (!m || m.stands.length !== pair.length || m.stands.some(x => x.missing)) { check(`${tag} ${pair.join('・')}: ${place === 'home' ? '' : '町の'}場面に${pair.length}人の立ち絵`, false, JSON.stringify(m && m.stands)); }
        else {
          if (m.deskTop != null) { judgeNew(m, `${tag}${place === 'home' ? '' : ' 町'} ${pair.join('・')}`, place); if (SHOTS) await page.screenshot({ path: path.join(shotDir, `${file}-${place === 'home' ? '' : 'machi-'}${pair.join('-')}.png`) }); await finishTalk(page); await page.locator('[data-assistant-life-scene-back]').click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(350); continue; }
          const [a, b] = m.stands, label = `${tag} ${a.id}・${b.id}`;
          const faces = m.stands.filter(x => x.face != null).map(x => x.face);
          if (faces.length === 2) check(`① ${label}: 顔の大きさ(目から顎・頬の幅)が同じ`, Math.abs(faces[0] - faces[1]) <= Math.max(faces[0], faces[1]) * 0.05, faces.map(Math.round).join(' / '));
          const ov = Math.max(0, Math.min(a.vr, b.vr) - Math.max(a.vl, b.vl)), narrow = Math.min(a.vr - a.vl, b.vr - b.vl);
          check(`② ${label}: 左右に分かれる(重なり ${Math.round(ov / narrow * 100)}%)・はみ出さない`, ov <= narrow * 0.3 && m.stands.every(x => x.vl >= m.S.l - 2 && x.vr <= m.S.r + 2), m.stands.filter(x => x.vl < m.S.l - 2 || x.vr > m.S.r + 2).map(x => `${x.id} はみ出し 左 ${Math.round(x.vl - m.S.l)}・右 ${Math.round(m.S.r - x.vr)}`).join(' / '));
          const eyeOf = (x) => x.eyeY;
          const hidden = m.stands.filter(x => eyeOf(x) < m.titleBottom + 2 || x.chinY > m.talkTop + 2);
          check(`③ ${label}: 顔が見出し・台詞の箱に隠れない`, hidden.length === 0, hidden.map(x => `${x.id} 目 ${Math.round(eyeOf(x))}・顎 ${Math.round(x.chinY)}・上 ${Math.round(x.vt)}〜${Math.round(x.chinY)} 見出し下 ${Math.round(m.titleBottom)} 台詞上 ${Math.round(m.talkTop)}`).join(' / '));
          const hh = m.S.b - m.S.t, rel = m.stands.map(x => (x.eyeY - m.S.t) / hh);
          check(`④ ${label}: 頭のてっぺんがそろい、目が上から2割5分〜5割5分`, Math.abs(m.stands[0].topY - m.stands[1].topY) <= 3 && rel.every(r => r >= 0.25 && r <= 0.55), `てっぺん ${m.stands.map(x => Math.round(x.topY)).join(' / ')}・目 ${rel.map(r => `${Math.round(r * 100)}%`).join(' / ')}`);
          const cuts = m.stands.filter(x => !x.head).map(x => x.cutBottom);
          if (cuts.length === 2) check(`⑤ ${label}: 下の切れ目がそろう`, Math.abs(cuts[0] - cuts[1]) <= 3, cuts.map(Math.round).join(' / '));
          if (SHOTS) await page.screenshot({ path: path.join(shotDir, `${file}-${a.id}-${b.id}.png`) });
        }
        await finishTalk(page); await page.locator('[data-assistant-life-scene-back]').click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(350);
      }
      await page.close();
    });
    check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) { console.log('NG: 途中で止まった —', e.message.split('\n').slice(0, 3).join(' ')); failed++; }
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed}件` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
