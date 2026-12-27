// run-checks-timeout: 900  (画面を何度も開くので、ふつうの上限では足りない。2026-11-11 クラフトくんの切り分け)
// 助手ライフ(助手たちの家・段階1 2026-11-07)の画面と HOME の施設の顔を、実際に開いて確かめる。公開の印 assistantLife はページの中でだけ立てる(本体の印は偽のまま)。
//   node tools/assistant/assistant-life-browser-check.js            検査
//   LIFE_BASE=https://aknkakykhk-maker.github.io/monhero/ で本番の版を見る(公開後の確かめ)
//   node tools/assistant/assistant-life-browser-check.js --shots    止め絵も撮る(docs/progress/assistant-peer/shots/life-*.png)
//   ① HOME の施設の横に、会った助手の顔が全部出る(帯は出ない)/ 施設「🏡 助手ライフ」を押すと家が開く / 縦 390・横 844×390 ではみ出さない
//   ⑩ 家: 8人の部屋・いる部屋は顔・出かけた部屋は行き先の札・部屋を押すとその助手のこと・場面・みんなの居場所(地図と一覧)・入場の演出
//   一覧(組・ひとり・誘う・引き合わせる・見守る・渡す)は家の「📋 居場所」の中。掛け合いは家を閉じずに場面で流れる
//   ⑫ 文字が切れない・名前の途中で折れない・地図の札が重ならない ⑬ 寝ている助手は寝言・起こされた反応
//   ⑪ 声をかける: その助手だけが {name} へ話す(ほかの助手の台本を流さない)・ひとりの助手の場面に、いない助手が出ない(2026-11-07 社長の指摘)
//   ② 見守る: 掛け合いが流れ、見守った数・にぎわい・友情Lv が増える / 同じ時間に同じ組は2度見守れない
//   ③ 誘う・引き合わせる: 次の時間の声かけとして残る
//   ④ 関係とアルバム: 名前は「友情Lv」「友だち」。今日のペアは出ない
//   ⑤ 帯は HOME だけ(モンヒロビートの画面へ行くと消える)。画面を閉じているあいだは様子を書き換えない
//   ⑥ 印が偽のときは帯も入口も出ない
//   ⑧ 2人に贈る道具(10種類・好み): 道具の欄(持っている数・起きること)/「贈る」で好みと上がる量が分かる確かめ → 渡すと2人のひとこと・持ち物が1つ減る・2回目は理由が出る/
//      はじめて手に入れたときの案内は HOME で1回だけ(止め絵 life-8-give・life-9-intro)
//   ⑨ 演出(44-growth-fx.jsx): 渡すと品物の演出/見守って友情Lv が上がると Lv アップの演出(トーストは重ねない)。止め絵 life-10・life-11
//   ⑭ カード部とのつなぎ口: カード部屋にいる助手を読むだけ・対戦の知らせで今日あったことに1件
//   ⑮ 読みやすさ: 朝・昼・夕・夜で、居場所・友情・道具の字が濃い面の上にあり、明るさの差が足りている
//   ⑯ 地図は HOME にそろえる → 2026-11-08 案A で HOME の画面そのものを地図にした。HOME と札が1対1かは assistant-life-map-check.js ②
//   ⑰ 場面の立ち絵: 2人・3人・4人で頭の高さと大きさがそろう・見出しのアイコンが字の塗りの外に出る
//   ⑦ 段階3: 見守ると組の中の人だけが話す様子の台本が流れる(穴が残らない)/ひとりの助手の「ようすを見る」で、その人のひとりごとが流れる
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..'), PORT = Number(process.env.LIFE_PORT || 9231);
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const SHOTS = process.argv.includes('--shots');
const shotDir = path.join(root, 'docs/progress/assistant-peer/shots');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, finishTalk, homeFacesProblems, waitFaces, homeBadgeCounts, talkStands, talkStandProblems } = require(path.resolve(__dirname, "life-browser-shared"));
// 家を開く(施設「🏡 助手ライフ」)→ 入場の演出が終わるのを待つ → 「📋 居場所」の一覧へ
const openHouse = async (page) => { await page.locator('[data-home-assistant-life]').click({ timeout: 20000 }).catch(() => {}); await page.locator('[data-assistant-life-screen]').waitFor({ timeout: 5000 }).catch(() => {}); await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); };
const toWhere = async (page) => { await page.locator('[data-assistant-life-icon="where"]').click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(250); };
const reopen = async (page) => { if (!(await page.locator('[data-assistant-life-screen]').count())) await openHouse(page); await toWhere(page); };
// 場面の掛け合いを最後まで進めて、家へ戻る
const endScene = async (page) => { await finishTalk(page); await page.locator('[data-assistant-life-scene-back]').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(250); };
const talkInfo = (page) => page.evaluate(() => { const el = document.querySelector('[data-assistant-peer-talk]'); if (!el) return null; return { id: el.getAttribute('data-assistant-peer-talk'), faces: [...el.querySelectorAll('[data-assistant-peer-face]')].map(x => x.getAttribute('data-assistant-peer-face')), line: (el.querySelector('[data-assistant-peer-line]') || {}).innerText || '' }; });
const ls = (page, k) => page.evaluate((key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }, k);
// 掲示板に長い1行を入れ、ひとりの助手をさみしそうにする(ミハリ 残り①③: 「カード研/究」「ド/ラ」・「ソラシドがさみし…」)
const LONG_DIARY = '朝: あつ・ソラシド 図書室でカード研究 / ドラ・えるびん ひなたの丘で散歩 / ももすけ・きゅうこ おやつ屋さんでおやつ';
const seedBoard = (page) => page.evaluate((text) => {
  const st = ASSISTANT_LIFE_DIARY.state; ASSISTANT_LIFE_DIARY.state = { ...st, day: assistantLifeDayKey(), items: [...(st.items || []), { t: '07:30', text, ids: [], kind: 'slot' }] }; ASSISTANT_LIFE_DIARY.emit();
  const l = ASSISTANT_LIFE_STORE.state.life; ASSISTANT_LIFE_STORE.set({ life: { ...l, solo: { ...l.solo, sorashido: { doing: 'idle', place: 'home', reason: 'lonely' } } } });
}, LONG_DIARY);
// 掲示板のまとまり(名前・場所・していること)が行をまたがない/今日やれることの小さい字が切れない
const boardProblems = (page) => page.evaluate(() => {
  const ng = [];
  for (const c of document.querySelectorAll('[data-assistant-life-board-item] [data-assistant-life-chunk]')) if (c.getClientRects().length > 1) ng.push(`掲示板の言葉が途中で折れる: ${c.textContent}`);
  if (!document.querySelector('[data-assistant-life-board-item] [data-assistant-life-chunk]')) ng.push('掲示板に言葉が無い(検査の前提)');
  // 掲示板の件は、全部見えるか・まったく見えないか(縦 390 で2件目が半分切れていた。2026-11-08 ナカヨシ8)
  { const bd = document.querySelector('[data-assistant-life-board]');
    if (bd) { const br = bd.getBoundingClientRect(), cs = getComputedStyle(bd), bt = br.top + parseFloat(cs.borderTopWidth), bb = br.bottom - parseFloat(cs.borderBottomWidth), bl = br.left, brr = br.right;
      for (const p of bd.querySelectorAll('[data-assistant-life-board-item]')) { const r = p.getBoundingClientRect(); const inX = r.left < brr - 1 && r.right > bl + 1; const inY = r.top < bb - 1 && r.bottom > bt + 1;
        if (inX && inY && (r.bottom > bb + 0.5 || r.top < bt - 0.5)) ng.push(`掲示板の件が半分切れる: ${p.textContent}`); } } }
  // 出かけ札は床の帯にかけない(部屋の上から 縦36px・横37px まで。助手のマスモンが床を歩く。2026-11-08 社長・キズナ2)・名札を隠さない・字が「…」で切れない
  { const land = !!document.querySelector('[data-assistant-life-land="1"]');
    for (const tag of document.querySelectorAll('[data-assistant-life-room-away]')) { const room = tag.closest('[data-assistant-life-room]'), R = room.getBoundingClientRect(), T = tag.getBoundingClientRect(), id = room.dataset.assistantLifeRoom;
      if (T.bottom - R.top > (land ? 37 : 36) + 0.5) ng.push(`出かけ札が床にかかる ${id} 下端${Math.round(T.bottom - R.top)}px`);
      const pl = room.querySelector('.pl'); if (pl) { const p = pl.getBoundingClientRect(); const top = document.elementFromPoint(p.left + p.width / 2, p.top + p.height / 2); if (!top || !(top === pl || pl.contains(top))) ng.push(`出かけ札が名札を隠す ${id}`); }
      for (const t of tag.querySelectorAll('b,small')) if (t.getClientRects().length && t.scrollWidth > t.clientWidth + 1) ng.push(`出かけ札の字が切れる ${id}: ${t.textContent}`); } }
  // 見出しの「ほか◯件」= 今日あったことの全部 − 掲示板に見えている件(押すと全部読めると分かる。2026-11-08 社長)
  { const bd = document.querySelector('[data-assistant-life-board]'); const more = bd && bd.querySelector('[data-assistant-life-board-more]');
    const total = (typeof ASSISTANT_LIFE_DIARY !== 'undefined' && (ASSISTANT_LIFE_DIARY.state.items || []).length) || 0;
    if (bd && total > 0) { if (!more) ng.push('掲示板に「ほか◯件／全部 ›」が無い');
      else { const w = bd.clientWidth; const seen = [...bd.querySelectorAll('[data-assistant-life-board-item]')].filter(p => p.offsetLeft + 1 < w).length;
        if (seen < 1) ng.push(`掲示板に件が1つも見えない(全${total}件・2026-11-08 ミハリ 横)`);
        if (Number(more.getAttribute('data-assistant-life-board-more')) !== total - seen) ng.push(`「ほか◯件」の数が合わない: ${more.textContent} 全${total}・見えている${seen}`);
        const mr = more.getBoundingClientRect(), br = bd.getBoundingClientRect(); if (mr.right > br.right + 0.5 || more.scrollWidth > more.clientWidth + 1) ng.push(`「${more.textContent}」が掲示板からはみ出す`); } } }
  for (const sm of document.querySelectorAll('[data-assistant-life-today] small')) if (sm.scrollWidth > sm.clientWidth + 1) ng.push(`今日やれることの字が切れる: ${sm.textContent}`);
  // 部屋の吹き出し(「💭 だれか来ないかな…」)が部屋の幅で切れない・まとまりの途中で折れない(2026-11-08 ミハリ: 横で「だれか来ない…」)
  for (const b of document.querySelectorAll('[data-assistant-life-room-bub]')) { if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) ng.push(`部屋の吹き出しが切れる: ${b.textContent}`); for (const c of b.querySelectorAll('[data-assistant-life-chunk]')) if (c.getClientRects().length > 1) ng.push(`吹き出しが途中で折れる: ${c.textContent}`); }
  if (!document.querySelector('[data-assistant-life-room-bub]')) ng.push('部屋の吹き出しが無い(検査の前提)');
  // 吹き出しは1行で収まり、名札に重ならない(字の幅が端末で1割ちがっても)
  for (const b of document.querySelectorAll('[data-assistant-life-room-bub]')) { const room = b.closest('.mhl-room'), pl = room && room.querySelector('.pl'); const r = b.getBoundingClientRect(); if (b.getClientRects().length && [...b.querySelectorAll('[data-assistant-life-chunk]')].some((c, i, a) => i && Math.abs(c.getBoundingClientRect().top - a[0].getBoundingClientRect().top) > 2)) ng.push(`部屋の吹き出しが2行になる: ${b.textContent}`); if (r.width * 1.1 > room.clientWidth * 0.88 + 1) ng.push(`部屋の吹き出しが字の幅しだいで切れる: ${b.textContent} ${Math.round(r.width)}/${Math.round(room.clientWidth)}`); if (pl) { const q = pl.getBoundingClientRect(); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) ng.push(`部屋の吹き出しが名札に重なる: ${b.textContent}`); } }
  // 屋根の札「🏡 助手の家」が家の枠に隠れない(縦で下半分が枠の下にあった)
  const hn = document.querySelector('[data-assistant-life-hname]'); if (hn) { const r = hn.getBoundingClientRect(); for (const y of [r.top + 3, r.bottom - 3]) { const e = document.elementFromPoint(r.left + r.width / 2, y); if (!e || !hn.contains(e)) ng.push('屋根の札「助手の家」が枠に隠れる'); } }
  const sub = document.querySelector('[data-assistant-life-today-sub]'); if (!sub || !/^💭 \S+/.test(sub.textContent)) ng.push(`声をかけるにさみしそうな助手の名前が無い: ${sub && sub.textContent}`);
  return ng;
});
// ⑰ 場面の立ち絵の釣り合い(2026-11-08 社長「サイズバランスが悪いのはわざと？」)と見出しのアイコン。
//   組を作って「居場所」から見守り、場面の立ち絵の見た目の頭の高さの差(場面の高さの 3% 以内)と、大きさの比(1.08 倍以内)を測る
//   2026-11-08 社長「顔のサイズで合わせて頭のてっぺんをあわせた縮尺と位置に」(オクリモノ3・STAND-MEASURE.md): 頭の高さは手で測った頭のてっぺん(髪の上端・飾りは除く)、
//   大きさは体の高さではなく顔の大きさ(assistantLifeStandFace の m・fit)で比べる。顔が隠れないかは目の線で見る
const standProblems = async (page, combos, label) => {
  const ng = []; let n = 0;
  for (const ids of combos) {
    const key = await page.evaluate((ids) => {
      const l = ASSISTANT_LIFE_STORE.state.life; const solo = { ...l.solo }; for (const k of Object.keys(solo)) if (ids.includes(k)) delete solo[k];
      const rest = (l.groups || []).map(g => ({ ...g, ids: g.ids.filter(x => !ids.includes(x)) })), groups = rest.filter(g => g.ids.length >= 2);
      // 相手がいなくなった1人は「ひとり」へ移す。消すと住人の数が合わず、60秒ごとの見直し(assistantLifeNow)が「顔ぶれが変わった」と見て様子を作り直し、
      //   押す前に、ここで作った組が消えることがあった(CI で「場面が開かない」・2026-12-23)
      for (const g of rest) if (g.ids.length === 1) solo[g.ids[0]] = { doing: g.doing, place: g.place };
      const g = { ids, doing: 'cards', place: 'cardroom' }; const pl = ASSISTANT_LIFE_STORE.state.play || {};
      ASSISTANT_LIFE_STORE.set({ play: { ...pl, counts: { ...(pl.counts || {}), watch: 0 } }, life: { ...l, solo, watched: [], groups: [...groups, g] } });
      return assistantLifeGroupKey(g);
    }, ids);
    await page.waitForTimeout(150);
    // 場面が出るまで待ってから測る(決まった 0.7秒だけだと、混んだ CI の台で開く前に測って「開かない」になった・2026-12-23)。10秒待っても出なければ、本当に開かないとして落とす
    await page.locator(`[data-assistant-life-watch="${key}"]`).click({ timeout: 10000 }).catch(() => {});
    await page.waitForSelector('[data-assistant-life-scene]', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(700);
    // 新しい会話の場面(56-assistant-life-now-talk.jsx・r1226-180): 絵がそろうのを待って、どの2人・3人・4人でも、顔の大きさがそろい、顔が札にも、ほかの人の顔にも隠れないかを見る
    if (await page.locator('[data-assistant-life-scene].lft').count()) {
      await page.waitForFunction((n) => { const l = [...document.querySelectorAll('[data-lft-who] [data-assistant-life-scene-stand] img')]; return l.length === n && l.every(i => i.complete && i.src); }, ids.length, { timeout: 10000 }).catch(() => {});
      n++; for (const x of talkStandProblems(await page.evaluate(talkStands), ids)) ng.push(`${ids.join('・')}: ${x}`);
      await finishTalk(page); await page.locator('[data-assistant-life-scene-back]').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(200); continue;
    }
    const m = await page.evaluate(() => {
      const sc = document.querySelector('[data-assistant-life-scene]'); if (!sc) return null; const H = sc.getBoundingClientRect().height;
      // 新しい見た目(RfLifeSceneStage): 顔の大きさは全員同じ F で置き、背の高い人だけ少し頭が上。見出しのアイコンは出さず、場所の名前だけ
      if (sc.querySelector('.rfl-scene')) {
        const tw = document.querySelector('[data-assistant-peer-talk]'), twTop = tw ? tw.getBoundingClientRect().top : Infinity;
        const st = [...sc.querySelectorAll('.rfl-scene [data-assistant-life-scene-stand]')].map((e) => { const id = e.getAttribute('data-assistant-life-scene-stand'), it = rflSceneItem(id, e.getAttribute('data-assistant-life-scene-sleep') === '1'), q = e.getBoundingClientRect(), pic = e.querySelector('img,canvas');
          const b = it && !it.full ? ASSISTANT_LIFE_STAND_BOX.get(it.src) : null; if (!it || !(it.full || b) || !pic || !(pic.getBoundingClientRect().height > 20)) return null;
          const at = (v) => q.top + (it.full ? v : b.t + v * (b.b - b.t)) * q.height, f = it.full || it.face;
          return { id, head: !!(it.face && it.face.head), top: at(f.top || 0), eye: at(f.eye || 0.4), F: Number(e.getAttribute('data-assistant-life-scene-face')), in: q.left + q.width / 2 > 0 && q.left + q.width / 2 < innerWidth }; });
        const ti = sc.querySelector('.mhl-ti');
        return { rf: true, H, lim: (Math.max(0, ...st.map((x) => (x ? x.F : 0))) * ASSISTANT_LIFE_STAND_FACE_LEN * 0.5 + 2) / H /* 背の高い人の頭が上に出てよい分(rflSceneLay の決まりと同じ・顔の長さの半分) */, st, hidden: st.filter((x) => x && (x.eye > twTop || x.eye < 0 || !x.in)).map((x) => x.id), icon: !!ti && !!ti.textContent.trim() && ti.getBoundingClientRect().width > 4 };
      }
      const faceOf = (e) => (typeof assistantLifeStandFace === 'function' ? assistantLifeStandFace(e.getAttribute('data-assistant-life-scene-stand'), e.getAttribute('src')) : { top: 0, eye: 0.4, m: 1 });
      const EC = typeof ASSISTANT_LIFE_STAND_EC !== 'undefined' ? ASSISTANT_LIFE_STAND_EC : 1;
      const st = [...sc.querySelectorAll('[data-assistant-life-scene-stand]')].map(e => { const r = e.getBoundingClientRect(), b = ASSISTANT_LIFE_STAND_BOX.get(e.getAttribute('src')), f = faceOf(e); if (!b) return null;
        const vh = (b.b - b.t) * r.height; return { top: r.top + b.t * r.height + (f.top || 0) * vh, fh: vh * EC * (f.m || 1) / (f.fit || 1) }; });
      const ic = sc.querySelector('[data-assistant-life-scene-icon]');
      // 顔(見た目の上から4割)が台詞の窓に隠れていないか(2026-11-08 ミハリ: 横で窓の裏に隠れた)
      const tw = document.querySelector('[data-assistant-peer-talk]'); const twTop = tw ? tw.getBoundingClientRect().top : Infinity;
      const hidden = [...sc.querySelectorAll('[data-assistant-life-scene-stand]')].filter(e => { const r = e.getBoundingClientRect(), b = ASSISTANT_LIFE_STAND_BOX.get(e.getAttribute('src')), f = faceOf(e); return b && r.top + (b.t + (f.eye || 0.4) * (b.b - b.t)) * r.height > twTop; }).map(e => e.getAttribute('data-assistant-life-scene-stand'));
      return { H, st, hidden, icon: !!ic && !ic.closest('.mhl-ti') && ic.getBoundingClientRect().width > 4 };
    });
    if (!m) { ng.push(`${ids.join('・')}: 場面が開かない`); continue; }
    n++;
    if (m.st.length !== ids.length || m.st.some(x => !x)) ng.push(`${ids.join('・')}: 立ち絵が測れない`);
    else if (m.rf) { const t = m.st.filter((x) => !x.head).map((x) => x.top), f = m.st.map((x) => x.F), d = t.length ? (Math.max(...t) - Math.min(...t)) / m.H : 0; if (d > m.lim || !f.every((v) => v > 0 && v === f[0])) ng.push(`${ids.join('・')}: 頭の高さの差 ${(d * 100).toFixed(1)}%・顔の大きさ ${f.join('/')}`); }
    else { const t = m.st.map(x => x.top), f = m.st.map(x => x.fh); const d = (Math.max(...t) - Math.min(...t)) / m.H, r = Math.max(...f) / Math.min(...f); if (d > 0.03 || r > 1.08) ng.push(`${ids.join('・')}: 頭の高さの差 ${(d * 100).toFixed(1)}%・大きさの比 ${r.toFixed(2)}`); }
    if (!m.icon) ng.push(`${ids.join('・')}: 見出しのアイコンが出ていない`);
    if (m.hidden && m.hidden.length) ng.push(`${ids.join('・')}: 顔が台詞の窓に隠れる(${m.hidden.join(',')})`);
    await page.locator('[data-assistant-life-scene-back]').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(200);
  }
  check(`⑰ 場面の立ち絵の頭の高さ・大きさがそろい、顔が台詞の窓に隠れず、見出しのアイコンが出る(${label}・${n}場面)`, ng.length === 0 && n === combos.length, ng.slice(0, 4).join(' / '));
};
const LIFE_IDS = ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'];
const STAND_COMBOS = [...LIFE_IDS.flatMap((a, i) => LIFE_IDS.slice(i + 1).map(b => [a, b])), ['mua', 'kiki', 'kyuko'], ['dra', 'sorashido', 'erubin'], ['momosuke', 'atsu', 'kiki'], ['kiki', 'dra', 'kyuko', 'mua'], ['atsu', 'kyuko', 'sorashido', 'erubin']];
const overflowX = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return r.left < -1 || r.right > window.innerWidth + 1; }, sel);

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async ({ w, h, life = true, intro = false, bondAll = null, at = null }) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: SHOTS ? 2 : 1 });
    // 時刻を決めないと、助手の過ごし方(カード部屋の組・寝ている助手)が回した時間帯で変わり、夜に回すと落ちた(2026-12-08)。
    //   決めていない回は、今日(日本時間)の 12:30 から時計を進める(日付は今日のまま。開催中のイベントは変わらない)
    const at0 = at || `${new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)}T12:30:00+09:00`;
    await page.clock.install({ time: new Date(at0) });
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    await page.addInitScript(quietBootSeed());
    await page.addInitScript(updateNoticeSeed());
    await page.addInitScript(oneTimeNoticeSeed());
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life, intro, bondAll });
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`${process.env.LIFE_BASE ? process.env.LIFE_BASE.replace(/\/?$/, '/') : `http://localhost:${PORT}/`}monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toHome(page);
    return { page, errors };
  };
  try {
    // 縦 390
    const { page, errors } = await open({ w: 390, h: 844 });
    // 流れてくる掛け合いが終わるのを待ってから顔を見る(掛け合いのあいだは出ない)
    await waitFaces(page);
    // 見える顔は顔の点(data-assistant-life-home-dot-face)。3人までは全員・4人以上は顔2つ+「+N」(2026-11-29 社長「各コンテンツにいる助手の数がわからない」)
    const bc = await homeBadgeCounts(page);
    check('① HOME の施設のボタンの顔バッジに、会った助手8人が全部出る(顔は3人まで全員・4人以上は顔2つ+「+n」。居場所の記録は全員ぶん)', bc.ids.length === 8 && new Set(bc.ids).size === 8 && bc.faces + bc.extras === 8 && bc.bad.length === 0, `記録 ${bc.ids.join(',')} / 顔 ${bc.faces}枚 / +n ${bc.extras}人${bc.bad.length ? ' / ' + bc.bad.join(' / ') : ''}`);
    check('① 練習中の助手はモンヒロビート、カード研究の組は MFバトルカードのバッジ', JSON.stringify((bc.by.rhythm || {}).faces) === '["momosuke"]' && ((bc.by.card || {}).faces || []).length === 3, JSON.stringify(bc.by));
    // 新しい見た目の下のタブは、4人以上なら人数だけ(「+4」)
    const newHome = await page.evaluate(() => typeof homeRefreshOn === 'function' && homeRefreshOn());
    check(`① 家と町にいる助手は施設「ライフ」のバッジ(4人は${newHome ? '「+4」' : '顔2人+「+2」'})`, ((bc.by.life || {}).ids || []).length === 4 && ((bc.by.life || {}).faces || []).length === (newHome ? 0 : 2) && (bc.by.life || {}).extra === (newHome ? 4 : 2), JSON.stringify(bc.by.life || null));
    check('① 帯は出ない', (await page.locator('[data-assistant-life-band]').count()) === 0);
    { const ng = await homeFacesProblems(page); check('① 顔バッジは、どのボタンでも右上にあり、何にも重ならない(縦 390×844)', ng.length === 0, ng.join(' / ')); }
    check('① 顔バッジははみ出さない(縦 390)', await page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-home-faces]')].every(el => { const r = el.getBoundingClientRect(); return r.left >= -10 && r.right <= window.innerWidth + 10; })));
    if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-1-home-faces.png') });
    // ⑯ 地図のボタンと HOME の施設の対応は assistant-life-map-check.js が見る(2026-11-08 地図 案A)
    // 入場の演出(その日の最初は長い)・家
    // 入場の演出は1.2秒だけ出る。開いた直後はページが重く、確かめる側が遅れて見逃すことがあるので、押す前から「出たか」を記録しておく(2026-11-08)
    await page.evaluate(() => { window.__mhIntroSeen = []; const mo = new MutationObserver(() => { const e = document.querySelector('[data-assistant-life-intro]'); if (e) { const k = e.getAttribute('data-assistant-life-intro'); if (!window.__mhIntroSeen.includes(k)) window.__mhIntroSeen.push(k); } }); mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-assistant-life-intro'] }); window.__mhIntroMo = mo; });
    await page.locator('[data-home-assistant-life]').click();
    await page.locator('[data-assistant-life-screen]').waitFor({ timeout: 5000 });
    await page.waitForFunction(() => (window.__mhIntroSeen || []).length > 0, null, { timeout: 6000 }).catch(() => {});
    check('⑩ 入場の演出が出る(その日の最初は長い)', await page.evaluate(() => { try { window.__mhIntroMo.disconnect(); } catch (_) {} return (window.__mhIntroSeen || [])[0] === 'long'; }));
    check('⑩ 入場を見た日を新しいキーに残す', /^\d{4}-\d{2}-\d{2}$/.test(String(await ls(page, 'mh_assistant_life_intro_v1'))));
    await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 4000 }).catch(() => {});
    check('⑩ 家に8人の部屋が出る', (await page.locator('[data-assistant-life-room]').count()) === 8);
    check('⑩ 家にいる助手は部屋に顔(あつ・さみしそう)', (await page.locator('[data-assistant-life-room="atsu"] [data-assistant-life-room-face="atsu"]').count()) === 1);
    check('⑩ 出かけている助手の部屋には行き先の札(みゅあ → おやつ屋さん)', /おやつ屋さん(へ|で)/.test(await page.locator('[data-assistant-life-room-away="mua"]').innerText().catch(() => '')));
    check('⑩ 居間に「今日あったこと」の掲示板', (await page.locator('[data-assistant-life-board]').count()) === 1);
    check('⑩ 家ははみ出さない(縦 390)', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-12-house.png') });
    await seedBoard(page); await page.waitForTimeout(250);
    { const ng = await boardProblems(page); check('⑫ 掲示板の言葉(名前・場所・していること)が途中で折れない・今日やれることの字が切れない・屋根の札が隠れない(縦)', ng.length === 0, ng.join(' / ')); }
    if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-16-board.png') });
    // カード部とのつなぎ口(読むだけ・2026-11-07 社長「カード部屋にいる助手と対戦すると 1.5倍」): カード部屋でカード研究の組の全員/図書室のカード研究は入れない/対戦の知らせで今日あったことに1件
    {
      const r = await page.evaluate(() => {
        const l = ASSISTANT_LIFE_STORE.state.life;
        const card = (l.groups || []).find(g => g.doing === 'cards' && g.place === 'cardroom');
        const ids = assistantLifeCardIds();
        const lib = ASSISTANT_LIFE_STORE.state.life;
        ASSISTANT_LIFE_STORE.set({ life: { ...lib, groups: (lib.groups || []).map(g => g === card ? { ...g, place: 'library' } : g) } });
        const libIds = assistantLifeCardIds();
        ASSISTANT_LIFE_STORE.set({ life: l });
        const n0 = ASSISTANT_LIFE_DIARY.state.items.length;
        assistantLifeOnCardMatch({ assistantId: card ? card.ids[0] : 'dra', won: true, at: Date.now() });
        return { want: card ? [...card.ids].sort().join(',') : null, got: [...ids].sort().join(','), libIds: libIds.length, atOne: card ? assistantLifeAtCard(card.ids[0]) : false, n0 };
      });
      await page.waitForTimeout(300);
      const last = await page.evaluate(() => (ASSISTANT_LIFE_DIARY.state.items.slice(-1)[0] || {}).text || '');
      check('⑭ カード部屋にいる助手(assistantLifeAtCard・assistantLifeCardIds): 組の全員・図書室のカード研究は入れない・対戦の知らせで今日あったことに1件', !!r.want && r.want === r.got && r.atOne && r.libIds === 0 && /MFバトルカードで対戦して勝った/.test(last), `${r.got} / 図書室 ${r.libIds} / ${last}`);
    }
    // ⑫ 文字(2026-11-07 社長「文字列も気をつけて」): 題が切れない・助手の名前の途中で折れない・掲示板は2行で読める
    const textOk = await page.evaluate(() => {
      const ng = [];
      const ti = document.querySelector('[data-assistant-life-title] .mhl-ti');
      if (!ti || ti.scrollWidth > ti.clientWidth + 1) ng.push('題が切れる');
      const clk = document.querySelector('[data-assistant-life-title]'); const tc = [...document.querySelectorAll('.mhl-hdr *')].find(e => /\d{1,2}:\d{2}/.test(e.textContent || '') && e.children.length === 0);
      if (clk && tc) { const a = clk.getBoundingClientRect(), b = tc.getBoundingClientRect(); if (a.right > b.left + 1 && a.top < b.bottom && b.top < a.bottom) ng.push('題と時刻の札が重なる'); }
      for (const n of document.querySelectorAll('[data-assistant-life-name]')) if (n.getClientRects().length > 1) ng.push(`名前の途中で折れる: ${n.textContent}`);
      const cut = (b) => { if (!b.getClientRects().length) return false; const rg = document.createRange(); rg.selectNodeContents(b); const tw = rg.getBoundingClientRect().width; return tw * 1.1 > b.clientWidth; }; /* 札は部屋の幅いっぱいの箱(2026-11-08 ナカヨシ8)。字の幅に1割を足しても、その行の幅に収まるか */ /* 「何をしているか」の札(2026-11-15 r1115-136)は字の大きさを文に合わせるので、自分の文の塊が札の幅に収まるかを見る */ for (const b of document.querySelectorAll('[data-assistant-life-room-say-text]')) { if (!b.getClientRects().length) continue; const br = b.getBoundingClientRect(); if (b.scrollWidth > b.clientWidth + 1 || [...b.querySelectorAll('[data-assistant-life-say-chunk]')].some(c => { const r = c.getBoundingClientRect(); return r.right > br.right + 1 || r.left < br.left - 1; })) ng.push(`札が切れる: ${b.textContent}`); } for (const b of document.querySelectorAll('[data-assistant-life-room-away] b:not([data-assistant-life-room-say-text])')) { const own = b.textContent, mark = own.split(' ')[0]; for (const name of Object.keys(ASSISTANT_LIFE_PLACES).map(assistantLifePlaceShow)) { b.textContent = `${mark} ${name}へ`; if (cut(b)) ng.push(`札が切れる: ${b.textContent}`); } b.textContent = own; } for (const b of document.querySelectorAll('[data-assistant-life-room-away] small')) if (cut(b)) ng.push(`札が切れる: ${b.textContent}`);
      for (const p of document.querySelectorAll('[data-assistant-life-board-item]')) if (p.scrollHeight > p.clientHeight + 2) ng.push(`掲示板が切れる: ${p.textContent}`);
      // ミハリ L8・L10: 時間帯の言葉は HOME の札と同じ(r1119-044 から 朝・昼・夕方・夜・深夜)。内側の区切りの名前(午後)・略称「モンビー」を画面に出さない
      const scr = document.querySelector('[data-assistant-life-screen]'); const all = scr ? scr.innerText : '';
      const ck = document.querySelector('[data-assistant-life-clock]');
      if (!ck || !ck.textContent.startsWith(timeOfDayLabelAt())) ng.push(`見出しの時間帯が HOME とちがう: ${ck && ck.textContent}`);
      for (const w of ['午後', 'モンビー']) if (all.includes(w)) ng.push(`画面に「${w}」`);
      return ng;
    });
    check('⑫ 家の文字が切れない・助手の名前の途中で折れない・時間帯の言葉が HOME と同じ・区切りの名前と略称を出さない(縦)', textOk.length === 0, textOk.slice(0, 3).join(' / '));
    await page.locator('[data-assistant-life-room="atsu"]').click(); await page.waitForTimeout(300);
    const sheetText = await page.locator('[data-assistant-life-room-sheet="atsu"]').innerText().catch(() => '');
    check('⑩ 部屋を押すと、その助手のこと(いまどこ・仲良し度・友情Lv・セッション・今日あったこと)', ['あつの部屋', '仲良し度', '友情Lv', 'セッション', '今日あったこと'].every(w => sheetText.includes(w)), sheetText.replace(/\s+/g, ' ').slice(0, 80));
    // 助手1人に贈る(印 assistantLifeSolo・2026-11-08)が開いていれば、1人用の4種類も並んで14種類(❹A)
    const likeWant = (await page.evaluate(() => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeSolo === true)) ? 14 : 10;
    check('⑩ 部屋を押すと「🎁 贈り物の好み」(10種類・1人に贈るが開いていれば14種類・分かっていない物は ?)', /贈り物の好み/.test(sheetText) && (await page.locator('[data-assistant-life-room-sheet="atsu"] [data-assistant-life-gift-like]').count()) === likeWant
      && (await page.locator('[data-assistant-life-room-sheet="atsu"] [data-assistant-life-gift-like$=":unknown"]').count()) === likeWant);
    if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-13-room.png') });
    // ⑪ 声をかける(2026-11-07 社長「声をかけにいったら俺とじゃなくて別の助手と喋ってる」): その助手だけが {name} に話す・場面にいない助手が出ない
    await page.locator('[data-assistant-life-room-sheet="atsu"] [data-assistant-life-room-act="invite"]').click().catch(() => {});
    await page.waitForTimeout(800);
    {
      const info = await talkInfo(page);
      const speakers = await page.evaluate(() => [...document.querySelectorAll('[data-assistant-peer-face]')].map(e => e.getAttribute('data-assistant-peer-face')));
      const stands = await page.locator('[data-assistant-life-scene] :is(img.st, .rfl-scene .who, .lft-who)').count();
      check('⑪ 声をかけると、選んだ助手だけがプレイヤーへ話す(ほかの助手の顔・台詞が出ない)', !!info && info.faces.every(id => id === 'atsu') && speakers.every(id => id === 'atsu') && /^life-breeder-atsu/.test(info.id), info ? `${info.id}・${info.faces.join(',')}` : 'なし');
      check('⑪ ひとりの助手の場面には、その助手の立ち絵だけ', stands === 1, `${stands}`);
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-15-call.png') });
      await endScene(page);
    }
    await page.locator('[data-assistant-life-room-sheet] > button').first().click({ position: { x: 10, y: 10 } }).catch(() => {});
    // ⑬ 寝ている助手(2026-11-07 社長「寝てるのに話したら普通に会話した」): 声をかけると寝言か起こされた反応・場面は寝ている見せ方
    await page.evaluate(() => { const l = ASSISTANT_LIFE_STORE.state.life; ASSISTANT_LIFE_STORE.set({ life: { ...l, solo: { ...l.solo, kyuko: { doing: 'sleep', place: 'home', reason: 'mypace' } } } }); });
    await page.waitForTimeout(300);
    check('⑬ 寝ている部屋には「💤 おやすみ中」', /おやすみ中/.test(await page.locator('[data-assistant-life-room="kyuko"]').innerText().catch(() => '')));
    await page.locator('[data-assistant-life-room="kyuko"]').click().catch(() => {}); await page.waitForTimeout(300);
    {
      // ミハリ L1・L2・L12: 寝ている助手の部屋に、ふつうの「声をかける」・さみしそう・起きている気分を出さない
      const t = await page.locator('[data-assistant-life-room-sheet="kyuko"]').innerText().catch(() => '');
      const inv = await page.locator('[data-assistant-life-room-sheet="kyuko"] [data-assistant-life-room-act="invite"]').innerText().catch(() => '');
      const beat = await page.locator('[data-assistant-life-room-sheet="kyuko"] [data-assistant-life-room-act="beat"]').innerText().catch(() => null);
      check('⑬ 寝ている助手の部屋は「💤 ぐっすり寝ている」・「💤 そっと声をかける」(さみしそう・気分・ふつうの誘いを出さない)', /ぐっすり寝ている/.test(t) && /そっと声をかける/.test(inv) && !/さみしそう|気分:/.test(t) && (beat == null || /起こして/.test(beat)), `${inv} / ${beat}`);
    }
    await page.locator('[data-assistant-life-room-sheet="kyuko"] [data-assistant-life-room-act="invite"]').click().catch(() => {});
    await page.waitForTimeout(800);
    {
      const info = await talkInfo(page);
      check('⑬ 寝ている助手に声をかけると、寝言か起こされた反応(その助手だけ)', !!info && /^life-sleep-kyuko/.test(info.id) && info.faces.every(id => id === 'kyuko'), info ? `${info.id}・${info.line}` : 'なし');
      check('⑬ 寝ている助手の場面は、寝ている見せ方(暗い立ち絵と💤)', (await page.locator('[data-assistant-life-scene-stand="kyuko"][data-assistant-life-scene-sleep="1"]').count()) === 1);
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-16-sleep.png') });
      await endScene(page);
    }
    await page.locator('[data-assistant-life-room-sheet] > button').first().click({ position: { x: 10, y: 10 } }).catch(() => {});
    {
      // ミハリ L13: 声をかけたあとの一言は、別の部屋を開いたら消える
      //   一言は、次にどこかを押すと消える(2026-11-19 r1119-013 ⑥ A-1)。押すと部屋の切り替えより先に消えて見分けられないので、
      //   声をかけるのはキーで押し(pointerdown を出さない)、別の部屋はお知らせと同じ口(ASSISTANT_LIFE_STORE の focus)で開く
      await page.locator('[data-assistant-life-room="kyuko"]').click().catch(() => {}); await page.waitForTimeout(300);
      await page.locator('[data-assistant-life-room-sheet="kyuko"] [data-assistant-life-room-act="invite"]').press('Enter').catch(() => {}); await page.waitForTimeout(600);
      const before = await page.locator('[data-assistant-life-note]').count();
      await page.evaluate(() => ASSISTANT_LIFE_STORE.set({ focus: 'atsu' })); await page.waitForTimeout(400);
      const after = await page.locator('[data-assistant-life-note]').count();
      await endScene(page);
      check('⑬ 声をかけたあとの一言は、別の部屋を開くと消える(前の一言が残らない)', before >= 1 && after === 0, `${before}→${after}`);
      await page.locator('[data-assistant-life-room-sheet] > button').first().click({ position: { x: 10, y: 10 } }).catch(() => {});
    }
    // 地図のふち(丘は上・家は左)にも顔が出るようにする(ミハリ L7①)
    await page.evaluate(() => { const l = ASSISTANT_LIFE_STORE.state.life; const gs = l.groups || []; const k = gs.findIndex(x => x.place !== 'cafe'); if (k >= 0) ASSISTANT_LIFE_STORE.set({ life: { ...l, groups: gs.map((x, i) => i === k ? { ...x, doing: 'walk', place: 'hill' } : x) } }); });
    await toWhere(page);
    check('⑩ みんなの居場所に町の地図(場所に全身)', (await page.locator('[data-assistant-life-map] [data-assistant-life-map-crowd="cafe"] [data-assistant-life-map-who]').count()) === 2);
    // 地図の札・人の並びの重なり・時間帯の色・1対1は assistant-life-map-check.js(案A・2026-11-08)。ここでは丘・家に人がいて地図の中に出るかだけ
    const mapOk = await page.evaluate(() => {
      const map = document.querySelector('[data-assistant-life-map]'); if (!map) return ['地図が無い'];
      const m = map.getBoundingClientRect(); const ng = [];
      for (const c of map.querySelectorAll('[data-assistant-life-map-crowd]')) { const r = c.getBoundingClientRect(); if (r.left < m.left - 1 || r.right > m.right + 1 || r.top < m.top - 1 || r.bottom > m.bottom + 1) ng.push(`人が地図のふちで切れる: ${c.getAttribute('data-assistant-life-map-crowd')}`); }
      if (!map.querySelector('[data-assistant-life-map-crowd="hill"]') || !map.querySelector('[data-assistant-life-map-crowd="home"]')) ng.push('丘・家に人が無い(検査の前提)');
      return ng;
    });
    check('⑫ 地図の人の並びは地図の中(丘・家も)', mapOk.length === 0, mapOk.join(' / '));
    if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-17-map-garden.png') });
    const groups = await page.locator('[data-assistant-life-group]').count();
    const solos = await page.locator('[data-assistant-life-solo]').count();
    check('① 画面が開き、組とひとりの助手が出る(8人ぶん)', groups + solos >= 3, `組 ${groups}・ひとり ${solos}`);
    check('① にぎわいは「にぎやか」(×1.5・上限45)', /にぎやか/.test(await page.locator('[data-assistant-life-tier]').innerText()) && /×1\.5/.test(await page.locator('[data-assistant-life-tier]').innerText()));
    check('① 画面ははみ出さない(縦 390)', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-2-where.png') });
    // ③ 誘う
    const inv = page.locator('[data-assistant-life-invite]:not([disabled])').first();
    if (await inv.count()) {
      const who = await inv.getAttribute('data-assistant-life-invite');
      await inv.click(); await page.waitForTimeout(300);
      const life = await ls(page, 'mh_assistant_life_v1');
      check('③ 誘うと、次の時間の声かけとして残る', life && life.nudges && life.nudges.invite.some(n => n.id === who && n.abs === life.abs + 1));
      // 声をかけに行く台本があれば場面で流れる → 最後まで進めて家へ戻る
      if (await page.locator('[data-assistant-life-scene]').count()) await endScene(page);
    } else check('③ 誘えるひとりの助手がいる', false);
    // 引き合わせる
    await page.locator('[data-assistant-life-pick="kyuko"]').click(); await page.locator('[data-assistant-life-pick="dra"]').click();
    await page.locator('[data-assistant-life-introduce-go]').click(); await page.waitForTimeout(300);
    const life2 = await ls(page, 'mh_assistant_life_v1');
    check('③ 引き合わせると、2人が次の時間の声かけとして残る', life2 && life2.nudges.introduce.some(n => n.pair === 'dra-kyuko' && n.abs === life2.abs + 1));
    // ② 見守る
    const bondBefore = await ls(page, 'mh_assistant_peer_bond_v1');
    const playBefore = await ls(page, 'mh_assistant_life_play_v1');
    const wbtn = page.locator('[data-assistant-life-watch]:not([disabled])').first();
    let watched = null;
    if (await wbtn.count()) {
      watched = await wbtn.getAttribute('data-assistant-life-watch');
      // 言い合いの台本が選ばれると友情Lv は上がらない(運で落ちないよう、選ぶあいだだけ乱数を固定する)
      await page.evaluate(() => { window.__mhRandom = Math.random; Math.random = () => 0.99; });
      await wbtn.click();
      await page.waitForTimeout(300);
      await page.evaluate(() => { if (window.__mhRandom) Math.random = window.__mhRandom; });
      await page.waitForTimeout(800);
      const talking = await page.locator('[data-assistant-peer-talk], [data-assistant-peer-line]').count();
      check('② 見守ると、家を閉じずに場面でその組の掛け合いが流れる', (await page.locator('[data-assistant-life-screen]').count()) === 1 && (await page.locator('[data-assistant-life-scene]').count()) === 1 && talking > 0, `${talking}`);
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-3-watch.png') });
      const info = await talkInfo(page);
      check('⑦ 見守ると、その組の中の人だけが話す台本が流れる(穴が残らない)', info && info.faces.every(id => watched.split('+').includes(id)) && !/[{}]/.test(info.line), info ? `${info.id}・${info.faces.join(',')}` : 'なし');
      const playAfter = await ls(page, 'mh_assistant_life_play_v1');
      const bondAfter = await ls(page, 'mh_assistant_peer_bond_v1');
      const ids = watched.split('+');
      const up = ids.some((a, i) => ids.slice(i + 1).some(b => ((bondAfter || {})[[a, b].sort().join('-')] || 0) > ((bondBefore || {})[[a, b].sort().join('-')] || 0)));
      check('② 見守った数・にぎわいが増え、組の友情Lv の点が上がる', playAfter.counts.watch === 1 && playAfter.points > playBefore.points && up, JSON.stringify(playAfter.counts));
      // 掛け合いを最後まで進める
      for (let i = 0; i < 20; i++) { const n = await page.locator('[data-assistant-peer-talk], [data-assistant-peer-line]').count(); if (!n) break; await page.locator('[data-assistant-peer-talk], [data-assistant-peer-line]').first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(250); }
      await page.locator('[data-assistant-life-scene-back]').click({ timeout: 2000 }).catch(() => {});
      await reopen(page);
      check('② 同じ時間に同じ組は2度見守れない', await page.locator(`[data-assistant-life-watch="${watched}"]`).isDisabled().catch(() => false));
    } else check('② 見守れる組がある', false);
    // ⑦ ひとりの助手の様子を見る
    const peekBtn = page.locator('[data-assistant-life-peek]:not([disabled])').first();
    if (await peekBtn.count()) {
      const who = await peekBtn.getAttribute('data-assistant-life-peek');
      await peekBtn.click(); await page.waitForTimeout(800);
      const info = await talkInfo(page);
      check('⑦ ようすを見ると、その助手のひとりごとが流れる(顔はその助手だけ・穴が残らない)', info && (/^life-solo/.test(info.id) ? info.faces.join() === who : info.faces.includes(who)) && !/[{}]/.test(info.line), info ? `${info.id}・${info.faces.join(',')}・${info.line.slice(0, 30)}` : 'なし');
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-7-solo.png') });
      await endScene(page); await reopen(page);
      check('⑦ 同じ時間に同じ助手は1回だけ', await page.locator(`[data-assistant-life-peek="${who}"]`).isDisabled().catch(() => false));
    } else check('⑦ ようすを見られるひとりの助手がいる', false);
    // ⑧ 2人にあげる道具(家の「🎒 道具」)
    await page.locator('[data-assistant-life-icon="items"]').click().catch(() => {}); await page.waitForTimeout(250);
    const itemsText = await page.locator('[data-assistant-life-items]').innerText().catch(() => '');
    check('⑧ 道具の欄の「仲良し度」「友情Lv」が言葉の途中で折れず、「ふつう」のときの数で出る(2026-11-08 ミハリ・2026-11-11 社長 案3 A)', await page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-items] .whitespace-nowrap')].filter(x => /仲良し度|友情 \+/.test(x.textContent)).every(x => x.getBoundingClientRect().height <= parseFloat(getComputedStyle(x).fontSize) * 1.9)) && /仲良し度 \+30/.test(itemsText) && /ふつう/.test(itemsText), itemsText.replace(/\s+/g, ' ').slice(0, 120));
    check('⑧ 道具の欄に、持っている数・起きること・手に入れる所が出る', /持ち 2/.test(itemsText) && /友情 \+15/.test(itemsText) && !/友情Lv \+/.test(itemsText) && /仲良し度 \+\d+/.test(itemsText) && /ビートP交換所/.test(itemsText), itemsText.replace(/\s+/g, ' ').slice(0, 80));
    await toWhere(page);
    const giveBtn = page.locator('[data-assistant-life-give]').first();
    if (await giveBtn.count()) {
      await giveBtn.click(); await page.waitForTimeout(300);
      const sheet = await page.locator('[data-assistant-life-give-sheet]').innerText().catch(() => '');
      check('⑧ 「贈る」で、道具の名前と中身・2人の好み・上がる量・回数・手に入れる所が1枚で出る(2026-11-08 10種類)', ['仲良し度', '2人の友情 +', '好み', '同じ道具は1日1回', 'ビートP交換所'].every(w => sheet.replace(/\u2060/g, '').includes(w)) && (await page.locator('[data-assistant-life-give-kind]').count()) === 10, sheet.replace(/\s+/g, ' ').slice(0, 80));
      check('⑧ 贈るシートの道具の名前が、枠からはみ出さない', await page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-give-kind]')].every(b => b.scrollWidth <= b.clientWidth + 1)));
      check('⑧ 確かめの1枚もはみ出さない(縦 390)', await page.evaluate(() => { const el = document.querySelector('[data-assistant-life-give-sheet] > div'); const r = el && el.getBoundingClientRect(); return !!r && r.left >= -1 && r.right <= window.innerWidth + 1 && r.top >= -1; }));
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-8-give.png') });
      // 品物の演出は数秒で自分から閉じる(44-growth-fx.jsx の GROWTH_FX_ITEM_MS)。遅い台では読む前に閉じるので、出ている間の字をページの中で控え続ける(2026-12-26)
      await page.evaluate(() => { window.__mhItemFx = ''; clearInterval(window.__mhItemFxT); window.__mhItemFxT = setInterval(() => { const el = document.querySelector('[data-growth-fx-sheet="item"]'); if (el && el.innerText.trim()) window.__mhItemFx = el.innerText; }, 50); });
      await page.locator('[data-assistant-life-give-go]').click(); await page.waitForTimeout(800);
      const owned = await ls(page, 'mh_owned_items');
      const info = await talkInfo(page);
      check('⑧ 贈ったとき、仲良し度の小さな札は重ねない(道具の演出の中に2人それぞれの量が出る・2026-11-08 窓口)', (await page.locator('.mh-gfx-chip').count()) === 0);
      check('⑧ 贈ると、2人のひとことが流れておやつバスケットが1つ減る', owned && owned.peer_gift === 1 && !!info, info ? info.id : 'なし');
      const likesSaved = await ls(page, 'mh_assistant_life_likes_v1');
      check('⑧ 贈った2人の好みが分かり、新しいキーに残る(mh_assistant_life_likes_v1)', !!(likesSaved && likesSaved.known && likesSaved.known.kiki && likesSaved.known.kiki.basket && likesSaved.known.mua && likesSaved.known.mua.basket));
      // 品物を渡した演出(44-growth-fx.jsx)。演出は1つずつ出るので、前の札が出ていればその後に出る(数秒で閉じる)
      const fxSeen = await page.waitForFunction(() => window.__mhItemFx, null, { timeout: 10000 }).then(() => true, () => false);
      check('⑨ 渡すと、品物の演出(2人の友情Lv・仲良し度)が出る', fxSeen);
      // 数字は数え上がるので、止まってから見る(閉じた後なら、閉じる直前の字)
      await page.waitForTimeout(1800);
      const fxText = await page.evaluate(() => { clearInterval(window.__mhItemFxT); return window.__mhItemFx || ''; });
      check('⑨ 品物の演出の数字が、渡した量と合う(友情Lv +15・仲良し度 +30)', /\+15/.test(fxText) && /\+30/.test(fxText), fxText.replace(/\s+/g, ' ').slice(0, 90));
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-10-item-fx.png') });
      await endScene(page);
      for (let i = 0; i < 10 && (await page.locator('[data-growth-fx-sheet]').count()); i++) { await page.locator('[data-growth-fx-sheet]').first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(600); }
      await reopen(page);
      await page.locator('[data-assistant-life-give]').first().click(); await page.waitForTimeout(300);
      await page.locator('[data-assistant-life-give-kind="gift"]').click().catch(() => {});
      const reason = await page.locator('[data-assistant-life-give-reason]').innerText().catch(() => '');
      check('⑧ 同じ道具を同じ日に2回目は、理由が出て贈れない', /今日はもうこの道具を贈りました/.test(reason) && await page.locator('[data-assistant-life-give-go]').isDisabled(), reason);
      await page.locator('[data-assistant-life-give-cancel]').click();
    } else check('⑧ 渡せる組がある', false);
    // ④ 関係とアルバム
    await page.locator('[data-assistant-life-icon="friends"]').click(); await page.waitForTimeout(300);
    const mapText = await page.locator('[data-assistant-peer-map]').innerText().catch(() => '');
    check('④ 関係図の名前は「友情Lv」で、Lv3 は「友だち」・Lv4 は「いい友だち」', /友情Lv3/.test(mapText) && /友だち/.test(mapText) && /いい友だち/.test(mapText) && !/仲良し度 Lv/.test(mapText) && !/なかよし/.test(mapText));
    check('④ 今日のペアは出ない', (await page.locator('[data-assistant-peer-daily]').count()) === 0);
    if (SHOTS) await page.screenshot({ path: path.join(shotDir, 'life-4-map.png') });
    await page.locator('[data-assistant-peer-row="kiki-mua"]').click(); await page.waitForTimeout(300);
    const album = await page.locator('[data-assistant-peer-album]').innerText().catch(() => '');
    check('④ アルバムも「友情Lv」・写真の題は「友だちの1枚」', /友情Lv5/.test(album) && /友だちの1枚/.test(album));
    await page.locator('[data-assistant-peer-album-close]').click().catch(() => {});
    await page.locator('[data-assistant-life-close]').click(); await page.waitForTimeout(300);
    // ⑤ 帯は HOME だけ・閉じているあいだは様子を書き換えない
    const lifeBefore = await page.evaluate(() => localStorage.getItem('mh_assistant_life_v1'));
    await page.getByRole('button', { name: /モンヒロビート/ }).first().click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const gs = await page.evaluate(() => document.querySelector('.mh-home-player') ? 'HOME' : 'other');
    check('⑤ HOME を離れると顔は出ない', gs === 'HOME' || (await page.locator('[data-assistant-life-home-face], [data-assistant-life-home-dot-face]').count()) === 0, gs);
    await page.waitForTimeout(2000);
    check('⑤ HOME の外にいるあいだは、様子を書き換えない', (await page.evaluate(() => localStorage.getItem('mh_assistant_life_v1'))) === lifeBefore);
    check('① 画面の出し入れでエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
    await page.close();

    // 横 844×390
    { const P = await open({ w: 390, h: 844, at: '2026-11-08T12:30:00+09:00' }); await P.page.clock.resume(); await finishTalk(P.page); await reopen(P.page); await standProblems(P.page, STAND_COMBOS, '縦'); if (SHOTS) await P.page.screenshot({ path: path.join(shotDir, 'life-18-scene-after.png') }); await P.page.close(); }
    const L = await open({ w: 844, h: 390 });
    await waitFaces(L.page);
    check('① 横 844×390 でも顔バッジが全部出て、はみ出さない', await (async () => { const c = await homeBadgeCounts(L.page); return c.faces + c.extras === 8 && c.bad.length === 0; })() && await L.page.evaluate(() => { const ids = [...document.querySelectorAll('[data-assistant-life-home-faces-ids]')].flatMap(e => (e.getAttribute('data-assistant-life-home-faces-ids') || '').split(',').filter(Boolean)); return ids.length === 8 && [...document.querySelectorAll('[data-assistant-life-home-faces]')].every(el => { const r = el.getBoundingClientRect(); return r.left >= -10 && r.right <= window.innerWidth + 10; }); }));
    check('① 横: 施設「ライフ」はドック下段の右端(画面の右半分・ほかのボタンに重ならない)', await L.page.evaluate(() => { const el = document.querySelector('[data-home-assistant-life]'); if (!el) return false; const r = el.getBoundingClientRect(); const others = [...document.querySelectorAll('[data-home-fac]:not([data-home-fac="life"]),[data-home-monhero-success],.mh-home-side-btn')].filter(x => x.offsetParent).map(x => x.getBoundingClientRect()); return r.left > window.innerWidth / 2 && r.width < 220 && others.every(o => o.right <= r.left || o.left >= r.right || o.bottom <= r.top || o.top >= r.bottom); }));
    { const ng = await homeFacesProblems(L.page); check('① 横でも顔バッジはボタンの右上にあり、何にも重ならない', ng.length === 0, ng.join(' / ')); }
    if (SHOTS) await L.page.screenshot({ path: path.join(shotDir, 'life-5-home-faces-land.png') });
    // iPhone の Safari に近い高さ(縦 390×664)。本番で顔が施設の横に逃げていた(2026-11-07)
    {
      const P = await open({ w: 390, h: 664 });
      await waitFaces(P.page); await finishTalk(P.page); await P.page.waitForTimeout(800);
      const ng = await homeFacesProblems(P.page);
      check('① 縦 390×664 でも顔バッジはボタンの右上にあり、何にも重ならない', await (async () => { const c = await homeBadgeCounts(P.page); return c.faces + c.extras === 8 && c.bad.length === 0; })() && ng.length === 0, ng.join(' / '));
      if (SHOTS) await P.page.screenshot({ path: path.join(shotDir, 'life-1-home-faces-664.png') });
      await openHouse(P.page);
      const t = await P.page.evaluate(() => { const ti = document.querySelector('[data-assistant-life-title] .mhl-ti'); return ti && ti.scrollWidth <= ti.clientWidth + 1; });
      check('⑫ 縦 390×664 でも見出しの題が切れない', t === true);
      if (SHOTS) await P.page.screenshot({ path: path.join(shotDir, 'life-12-house-664.png') });
      await P.page.close();
    }
    await openHouse(L.page);
    check('① 横 844×390 でも画面がはみ出さない(家は左・右の列に今日やれること)', await L.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1) && (await L.page.locator('[data-assistant-life-screen][data-assistant-life-land="1"]').count()) === 1 && (await L.page.locator('[data-assistant-life-room]').count()) === 8);
    if (SHOTS) await L.page.screenshot({ path: path.join(shotDir, 'life-6-house-land.png') });
    // 札の字は、端末の字体で幅が変わる(この検査のブラウザと既定のブラウザでかなの幅が1割ちがった)。字の幅に1割を足しても札に収まるかを見る。行き先はすべての場所の名前を入れて測る(2026-11-07 本番の横で「おやつ屋さ…」)
    const textL = await L.page.evaluate(() => { const ng = []; const ti = document.querySelector('[data-assistant-life-title] .mhl-ti'); if (!ti || ti.scrollWidth > ti.clientWidth + 1) ng.push('題が切れる'); const cut = (b) => { if (!b.getClientRects().length) return false; const rg = document.createRange(); rg.selectNodeContents(b); const tw = rg.getBoundingClientRect().width; return tw * 1.1 > b.clientWidth; }; /* 札は部屋の幅いっぱいの箱(2026-11-08 ナカヨシ8)。字の幅に1割を足しても、その行の幅に収まるか */ /* 「何をしているか」の札(2026-11-15 r1115-136)は字の大きさを文に合わせるので、自分の文の塊が札の幅に収まるかを見る */ for (const b of document.querySelectorAll('[data-assistant-life-room-say-text]')) { if (!b.getClientRects().length) continue; const br = b.getBoundingClientRect(); if (b.scrollWidth > b.clientWidth + 1 || [...b.querySelectorAll('[data-assistant-life-say-chunk]')].some(c => { const r = c.getBoundingClientRect(); return r.right > br.right + 1 || r.left < br.left - 1; })) ng.push(`札が切れる: ${b.textContent}`); } for (const b of document.querySelectorAll('[data-assistant-life-room-away] b:not([data-assistant-life-room-say-text])')) { const own = b.textContent, mark = own.split(' ')[0]; for (const name of Object.keys(ASSISTANT_LIFE_PLACES).map(assistantLifePlaceShow)) { b.textContent = `${mark} ${name}へ`; if (cut(b)) ng.push(`札が切れる: ${b.textContent}`); } b.textContent = own; } for (const b of document.querySelectorAll('[data-assistant-life-room-away] small')) if (cut(b)) ng.push(`札が切れる: ${b.textContent}`); for (const n of document.querySelectorAll('[data-assistant-life-name]')) if (n.getClientRects().length > 1) ng.push(`名前の途中で折れる: ${n.textContent}`); for (const bt of document.querySelectorAll('[data-assistant-life-screen] button')) if (/モンビー/.test(bt.textContent)) ng.push(`ボタンが略称: ${bt.textContent}`); for (const bt of document.querySelectorAll('[data-assistant-life-screen] button b')) if (bt.scrollWidth > bt.clientWidth + 1) ng.push(`ボタンの字が切れる: ${bt.textContent}`); return ng; });
    await seedBoard(L.page); await L.page.waitForTimeout(250);
    { const ng = await boardProblems(L.page); check('⑫ 横でも掲示板の言葉が途中で折れない・今日やれることの字が切れない', ng.length === 0, ng.join(' / ')); }
    if (SHOTS) await L.page.screenshot({ path: path.join(shotDir, 'life-16-board-land.png') });
    check('⑫ 横でも家の文字(題・部屋の札・ボタン)が切れない・名前の途中で折れない・ボタンは正式名称(モンヒロビート)', textL.length === 0, textL.join(' / '));
    await toWhere(L.page); await standProblems(L.page, STAND_COMBOS.slice(0, 8).concat(STAND_COMBOS.slice(-5)), '横'); await L.page.locator('[data-assistant-life-icon="house"]').click().catch(() => {}); await L.page.waitForTimeout(250);
    // 好きな物を教えてくれた知らせ(いちばん長いひとこと)を入れてから開く(2026-11-08 窓口: 横で「…」と切れていた)
    await L.page.evaluate(async () => { await ASSISTANT_LIFE_GIFT_STORE.load(); const st = ASSISTANT_LIFE_GIFT_STORE.state; ASSISTANT_LIFE_GIFT_STORE.set({ likes: { ...st.likes, told: [{ who: 'atsu', key: 'misanga', day: '2026-11-08' }] } }); });
    await L.page.locator('[data-assistant-life-room="atsu"]').click().catch(() => {}); await L.page.waitForTimeout(300);
    check('⑧ 横: 教えてくれた知らせは「…」で切らずに全文が見える(届いた台詞の全文と同じ)', await L.page.evaluate(() => { const b = document.querySelector('[data-assistant-life-gift-told]'); return !!b && b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1 && getComputedStyle(b).textOverflow !== 'ellipsis' && b.innerText.replace(/\s+/g, '').includes(String(assistantLifeGiftHintLine('atsu', 'misanga').t).replace(/\s+/g, '')); }), await L.page.evaluate(() => { const b = document.querySelector('[data-assistant-life-gift-told]'); return b ? `${b.scrollWidth}/${b.clientWidth} ${b.scrollHeight}/${b.clientHeight} ${b.innerText}` : 'なし'; }));
    check('⑩ 横: 部屋のシートの下のボタンは、いつも全部見える(画面の下で切れない)', await L.page.evaluate(() => { const bs = [...document.querySelectorAll('[data-assistant-life-room-sheet] [data-assistant-life-room-act]')]; return bs.length > 0 && bs.every(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 0.5; }); }));
    check('⑩ 横: 部屋を押すと右にその助手のこと(はみ出さない)', await L.page.evaluate(() => { const el = document.querySelector('[data-assistant-life-room-sheet] .mhl-sheet'); const r = el && el.getBoundingClientRect(); return !!r && r.left > window.innerWidth / 2 - 1 && r.right <= window.innerWidth + 1; }));
    if (SHOTS) await L.page.screenshot({ path: path.join(shotDir, 'life-14-room-land.png') });
    await L.page.close();
    // ⑮ 読みやすさ(2026-11-08 社長「ここみづらい」: 朝の明るい背景に半透明の札・枠・説明が溶けていた)。
    //   朝・昼・夕・夜 × 縦・横で、居場所・友情・道具のタブの字が、濃い面の上にあり、面との明るさの差が足りているか(WCAG の比 4.5、太字14px以上は 3)
    await eachPage(([['朝', '07:52'], ['昼', '12:30'], ['夕', '17:30'], ['夜', '21:30']]).flatMap((outerItem) => ([[390, 844], [844, 390]]).map((innerItem) => [outerItem, innerItem])), async ([[tod, hm], [vw, vh]]) => {
      const P = await open({ w: vw, h: vh, at: `2026-11-08T${hm}:00+09:00` });
      await P.page.clock.resume();
      await finishTalk(P.page); await openHouse(P.page);
      const ng = [];
      for (const tab of ['where', 'friends', 'items']) {
        await P.page.locator(`[data-assistant-life-icon="${tab}"]`).click().catch(() => {}); await P.page.waitForTimeout(350);
        ng.push(...await P.page.evaluate((tab) => {
          const rgba = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
          const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
          const scr = document.querySelector('[data-assistant-life-screen]');
          const root = tab === 'where' ? scr.querySelector('[data-assistant-life-where]') : tab === 'items' ? scr.querySelector('[data-assistant-life-items]') : scr.querySelector('[data-assistant-peer-map],[data-assistant-life-friends]') || scr;
          if (!root) return [`${tab}: 中身が無い`];
          const out = [];
          for (const el of root.querySelectorAll('p,span,b,button,small')) {
            const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
            if (el.closest('[data-assistant-life-map]')) continue; // 地図の札は別に見ている(⑫)
            if (el.closest('.mhl-hdr')) continue; // 見出し(題の字の塗り)は家のタブで見る。居場所では地図の下の一覧に入る(2026-11-08 地図 案A)
            const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
            const cs = getComputedStyle(el); const fg = rgba(cs.color); if (!fg) continue;
            let bg = null; for (let e = el; e && e !== document.body; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c && c.a >= 0.75) { bg = c; break; } if (e === root) break; } // 面はタブの中身の中で探す(外の画面の地の色は、背景の絵に隠れている)
            const txt = el.textContent.trim().slice(0, 16);
            if (!bg) { out.push(`${tab}: 濃い面の上にない「${txt}」`); continue; }
            const op = parseFloat(cs.opacity) || 1; const f2 = { r: fg.r * fg.a * op + bg.r * (1 - fg.a * op), g: fg.g * fg.a * op + bg.g * (1 - fg.a * op), b: fg.b * fg.a * op + bg.b * (1 - fg.a * op) };
            const L1 = lum(f2), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
            const big = parseFloat(cs.fontSize) >= 14 && parseInt(cs.fontWeight, 10) >= 700;
            if (ratio < (big ? 3 : 4.5)) out.push(`${tab}: 明るさの差が足りない「${txt}」${ratio.toFixed(1)}`);
          }
          return out;
        }, tab));
      }
      check(`⑮ 助手ライフの居場所・友情・道具の字が、${tod}(${vw}×${vh})でも濃い面の上で読める`, ng.length === 0, [...new Set(ng)].slice(0, 4).join(' / '));
      await P.page.close();
    });

    // ⑨ 友情Lv が上がった演出: みんなの友情Lv を Lv3 の手前(118)にして見守る → 上がると画面いっぱいの祝い(トーストは出さない)
    {
      // 様子は端末ごとの種で決まるので、組ができていなければ開き直す(新しい端末として)
      let V = null, wb = null;
      for (let tries = 0; tries < 4; tries++) {
        V = await open({ w: 390, h: 844, bondAll: 118 });
        await waitFaces(V.page);
        await reopen(V.page);
        wb = V.page.locator('[data-assistant-life-watch]:not([disabled])').first();
        if (await wb.count()) break;
        if (tries < 3) await V.page.close(); // 最後の1枚は閉じない(閉じたページを触って落ちないように)
      }
      if (await wb.count()) {
        // 見守ったときに言い合いの台本が選ばれると友情Lv は上がらない(運で落ちないよう、選ぶあいだだけ乱数を高い値に固定する。2026-11-07 統括)
        await V.page.evaluate(() => { window.__mhRandom = Math.random; Math.random = () => 0.99; });
        await wb.click(); await V.page.waitForTimeout(500);
        await V.page.evaluate(() => { if (window.__mhRandom) Math.random = window.__mhRandom; });
        check('⑨ 見守った掛け合いは言い合いではない(友情Lv が上がる掛け合い)', (await V.page.locator('[data-assistant-peer-kind="quarrel"]').count()) === 0);
        // 新しい見た目の演出は3秒でひとりでに閉じる。掛け合いを送っている間に出て消えるので、送り始める前から見張る
        await V.page.evaluate(() => { const w = window.__lvSeen = { fx: '', toast: 0 }; const look = () => { const e = document.querySelector('[data-growth-fx-sheet="level"]'); if (e && !w.fx) w.fx = (e.innerText || '').replace(/\s+/g, ' ').trim() || '(字なし)'; if (document.querySelector('[data-assistant-peer-toast="level"]')) w.toast++; }; look(); new MutationObserver(look).observe(document.body, { childList: true, subtree: true }); });
        await finishTalk(V.page);
        await V.page.waitForFunction(() => !!window.__lvSeen.fx, null, { timeout: 8000 }).catch(() => {});
        const lvSeen = await V.page.evaluate(() => window.__lvSeen);
        check('⑨ 見守って友情Lv が上がると、Lv アップの演出が出る', /友情/.test(lvSeen.fx) && /3/.test(lvSeen.fx), lvSeen.fx.slice(0, 60));
        check('⑨ 友情Lv のトーストは重ねて出さない', lvSeen.toast === 0 && (await V.page.locator('[data-assistant-peer-toast="level"]').count()) === 0);
        if (SHOTS) await V.page.screenshot({ path: path.join(shotDir, 'life-11-level-fx.png') });
      } else check('⑨ 見守れる組がある', false);
      check('⑨ 演出のあいだもエラーが出ない', V.errors.length === 0, V.errors.slice(0, 2).join(' / '));
      await V.page.close();
    }
    // ⑧ はじめての案内
    const I = await open({ w: 390, h: 844, intro: true });
    // 掛け合いが流れているあいだは案内を出さない(重ねない)。流れていたら最後まで進めてから見る
    for (let i = 0; i < 40 && !(await I.page.locator('[data-assistant-life-item-intro]').count()); i++) { await finishTalk(I.page); await I.page.waitForTimeout(500); }
    check('⑧ 案内は掛け合いと重ならない', !((await I.page.locator('[data-assistant-life-item-intro]').count()) && (await I.page.locator('[data-assistant-peer-talk]').count())));
    // 2026-11-20 総点検 F-1: HOME では出さない。助手ライフで初めて「🎁 贈る」を押したときに1回だけ出す
    check('⑧ はじめて道具を持っていても、HOME では案内が出ない', (await I.page.locator('[data-assistant-life-item-intro]').count()) === 0);
    await I.page.locator('[data-home-assistant-life]').click().catch(() => {}); await I.page.waitForTimeout(800);
    for (let i = 0; i < 20 && (await I.page.locator('[data-assistant-peer-talk]').count()); i++) { await finishTalk(I.page); await I.page.waitForTimeout(300); }
    check('⑧ 助手ライフを開いただけでは案内が出ない', (await I.page.locator('[data-assistant-life-item-intro]').count()) === 0);
    await I.page.locator('[data-assistant-life-today-act="give"]').dispatchEvent('click').catch(() => {}); await I.page.waitForTimeout(500);
    check('⑧ 初めて「贈る」を押すと案内が出る', (await I.page.locator('[data-assistant-life-item-intro]').count()) === 1);
    if (SHOTS) await I.page.screenshot({ path: path.join(shotDir, 'life-9-intro.png') });
    await I.page.locator('[data-assistant-life-item-intro-close]').click().catch(() => {});
    await I.page.waitForTimeout(400);
    check('⑧ 「分かった」で閉じ、2度出ない印が残る', (await I.page.locator('[data-assistant-life-item-intro]').count()) === 0 && (await ls(I.page, 'mh_assistant_life_item_intro_v1')) === true);
    await I.page.close();

    // ⑥ 印が偽
    const F = await open({ w: 390, h: 844, life: false });
    await F.page.waitForTimeout(3000);
    // 新しい見た目の下のタブは5つとも決まった並びで残る(助手ライフは公開済み)。そこでも顔とバッジは出さない
    const tabStays = await F.page.evaluate(() => typeof homeRefreshOn === 'function' && homeRefreshOn());
    check(`⑥ 印が偽なら顔も${tabStays ? 'バッジ' : '施設「🏡 助手ライフ」'}も出ない`, (await F.page.locator('[data-assistant-life-home-face], [data-assistant-life-home-dot-face]').count()) === 0 && (await F.page.locator(tabStays ? '[data-assistant-life-home-faces]' : '[data-home-assistant-life]').count()) === 0);
    check('⑥ 印が偽なら様子を保存しない', (await ls(F.page, 'mh_assistant_life_v1')) === null);
    await F.page.close();
  } finally {
    await browser.close(); server.close();
  }
  console.log(failed ? `\n${failed} 件 NG` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})();
