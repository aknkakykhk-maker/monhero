// 助手ライフの画面の検査で使う下ごしらえ(種・HOME へ進む・掛け合いを流し切る・HOME の顔の列の見張り)。
//   assistant-life-browser-check.js と assistant-life-home-layout-check.js が使う
const path = require("path"), fs = require("fs");
const root = path.resolve(__dirname, "..", "..");
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
// お話・紹介の既読は、本体から読む共通の種(quiet-boot-seed.js)と同じものを入れる。手で書き写すと、新しいお話が増えたときに先に流れて落ちる
const { eventStoryIds, introStoryKeys } = require('../boot/quiet-boot-seed');
const STORY_IDS = eventStoryIds();
const INTRO_KEYS = introStoryKeys();
const seed = ({ storyIds, introKeys = [], life, intro = false, bondAll = null }) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  // 助手ライフの画面: 新UIが既定(2026-11-11)。ここを使う検査は前の画面(旧UI)を前提にしているので、決めていなければ前の画面で見る。
  //   新UIを見る検査(assistant-life-ux-check・ux3-check・life-walkthrough)は、先に true を入れる(保存なしを見るときは window.__mhLifeUiNoSeed)
  if (localStorage.getItem('mh_assistant_life_ui_v2') === null && !window.__mhLifeUiNoSeed) { localStorage.setItem('mh_assistant_life_ui_v2', 'false'); localStorage.setItem('mh_assistant_life_ui_v2_default_v1', 'true'); }
  if (localStorage.getItem('mh_breeder_name') === null) {
    put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
    for (const k of ['mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_rhythm_tutorial_seen_v1','mh_masu_migrated','mh_kiki_intro_seen_v1','mh_momosuke_intro_seen_v1','mh_tactics_intro_seen_v1','mh_rhythm_hell_story_seen_v1','mh_story_assistant_chat_seen_v1','mh_story_tactics_types_seen_v1','mh_story_card_battle_seen_v1','mh_inherited_unique_level_compensation_v1']) put(k, true);
    put('mh_inherited_unique_level_compensation_pending_v1', false);
    put('mh_assistant_selected_v1', 'mua'); put('mh_rhythm_event_story_v1', storyIds);
    for (const k of introKeys) localStorage.setItem(k, 'true');
    const d = new Date(), pad = (n) => String(n).padStart(2, '0');
    put('mh_daily_masu_advice_date_v1', `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    put('mh_login_bonus_last_v1', `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    // 友情Lv をいろいろに(Lv3 友だち・Lv4 いい友だち・Lv5 名コンビ…)
    put('mh_assistant_peer_bond_v1', { 'kiki-mua': 460, 'dra-momosuke': 260, 'atsu-sorashido': 130, 'erubin-kyuko': 130, 'kiki-kyuko': 60, 'dra-mua': 720 });
    // にぎわい「にぎやか」(朝4時区切りの今日)
    const day = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
    put('mh_assistant_life_play_v1', { day, points: 70, counts: { rhythm: 40, card: 30 }, lastDay: null, streak: 1 });
    // 2人にあげる道具(差し入れ2・友情のしるし1)。はじめての案内は intro のときだけ出す
    let owned = {}; try { owned = JSON.parse(localStorage.getItem('mh_owned_items')) || {}; } catch {}
    put('mh_owned_items', { ...owned, peer_gift: 2, peer_token: 1 });
    if (!intro) put('mh_assistant_life_item_intro_v1', true);
    if (!intro) put('mh_assistant_life_guide_seen_v1', true); // 初めて開いた人への1枚(intro のときだけ出す)
  }
  // 公開の印はページの中だけで切り替える(本体は 2026-11-07 から真)。偽の確かめのときは偽に戻す
  { const t = setInterval(() => { try { if (typeof RELEASE_FLAGS !== 'undefined') { RELEASE_FLAGS.assistantLife = !!life; clearInterval(t); } } catch {} }, 2); }
  // いまの時間の様子を決めて入れておく(様子は時間帯と種で変わり、組やひとりの助手ができないことがあるため。印が偽の確かめでは入れない)
  if (life && localStorage.getItem('mh_check_life_seeded') === null) {
    localStorage.setItem('mh_check_life_seeded', '1');
    const t = Date.now() + 9 * 3600000, h = new Date(t).getUTCHours();
    const i = [0, 5, 10, 14, 18, 21].filter(x => h >= x).length - 1, ids = ['late', 'morning', 'noon', 'afternoon', 'evening', 'night'];
    const base = { v: 2, salt: 'check', abs: Math.floor(t / 86400000) * 12 + Math.floor(h / 2), slot: ids[i], recent: [], nudges: { invite: [], introduce: [] }, watched: [] };
    put('mh_assistant_life_v1', bondAll != null
      ? { ...base, moods: {}, solo: {}, groups: [{ ids: ['kiki', 'mua'], doing: 'snack', place: 'cafe' }, { ids: ['dra', 'momosuke'], doing: 'walk', place: 'plaza' }, { ids: ['atsu', 'kyuko'], doing: 'cards', place: 'library' }, { ids: ['erubin', 'sorashido'], doing: 'cards', place: 'cardroom' }] }
      : { ...base, moods: { atsu: 'lonely', kyuko: 'happy', momosuke: 'lonely' },
        groups: [{ ids: ['kiki', 'mua'], doing: 'snack', place: 'cafe' }, { ids: ['dra', 'erubin', 'sorashido'], doing: 'cards', place: 'cardroom' }],
        solo: { atsu: { doing: 'idle', place: 'home', reason: 'lonely' }, kyuko: { doing: 'read', place: 'library', reason: 'mypace' }, momosuke: { doing: 'practice', place: 'studio', reason: 'lonely' } } });
  }
  if (bondAll != null && localStorage.getItem('mh_check_bond_all') === null) { localStorage.setItem('mh_check_bond_all', '1'); const b = {}; const ids = ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) b[[ids[i], ids[j]].sort().join('-')] = bondAll; put('mh_assistant_peer_bond_v1', b); }
};
const toHome = async (page) => {
  for (let i = 0; i < 60; i++) {
    if (await page.locator('.mh-home-player').count()) break;
    await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
    await page.waitForTimeout(500);
  }
  for (let i = 0; i < 12; i++) { const c = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && /^(受け取る|閉じる|OK|(?:分|わ)かった！?|とじる)$/.test((x.innerText || '').trim())); if (b) { b.click(); return true; } return false; }); if (!c) break; await page.waitForTimeout(400); }
  // 部屋の「できること」は、話す・贈る・誘う のほかを「もっと見る」に畳んだ(2026-11-20 総点検 F-5)。
  //   畳んだ行を押す検査が多いので、ここで開いた状態にしておく(ページの中の値だけ・保存しない)。見た目を撮る道具は window.__mhKeepRoomFold で閉じたまま
  await page.evaluate(() => { try { if (!window.__mhKeepRoomFold && typeof ASSISTANT_LIFE_ROOM_MORE === 'object') ASSISTANT_LIFE_ROOM_MORE.open = true; } catch (_) {} }).catch(() => {});
};
const finishTalk = async (page) => { for (let i = 0; i < 24; i++) { const n = await page.locator('[data-assistant-peer-talk]').count(); if (!n) break; await page.locator('[data-assistant-peer-talk]').first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(250); } };
// HOME のドックと顔バッジの見張り(2026-11-17 ホーム一新で、旧 homeFacesProblems=「札の下の顔の列」から置き換え)。
//   見るもの: ドックのボタンが画面の中にあり・ボタンどうしが重ならない／顔バッジがその施設のボタンの右上にあり・
//   画面の外に出ない・隣のボタンの真ん中を隠さない・顔がバッジからはみ出さない／期間ものの細バナー・右端スタック・
//   吹き出し・上の帯がドックや互いに重ならない。🔄横では器の中の向きで測る(RHYTHM_VIEW_ROTATION.rectOf)。
//   homeFacesProblems の名前で呼ぶ検査が残っているため、旧名はこの関数の別名として残す
const homeDockProblems = (page) => page.evaluate(() => {
  const rot = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.active();
  const R = (el) => (rot ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect());
  const W = rot ? window.innerHeight : window.innerWidth, H = rot ? window.innerWidth : window.innerHeight;
  const vis = (e) => !!e && !!e.offsetParent;
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const ng = [];
  const btns = [...document.querySelectorAll('[data-home-fac],[data-home-monhero-success]')].filter(vis)
    .map(e => ({ el: e, k: e.getAttribute('data-home-fac') || 'success', r: R(e) }));
  for (const b of btns) {
    if (b.r.left < -1 || b.r.right > W + 1 || b.r.top < -1 || b.r.bottom > H + 1) ng.push(`${b.k}: ドックのボタンが画面の外`);
    if (b.r.width < 30 || b.r.height < 24) ng.push(`${b.k}: ドックのボタンが小さすぎる(${Math.round(b.r.width)}×${Math.round(b.r.height)})`);
  }
  for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) if (hit(btns[i].r, btns[j].r)) ng.push(`ドックのボタンが重なる: ${btns[i].k} × ${btns[j].k}`);
  const dock = document.querySelector('.mh-home-dock');
  const dockR = vis(dock) ? R(dock) : null;
  if (!dockR) ng.push('ドックが無い'); else if (dockR.bottom > H + 1 || dockR.left < -1 || dockR.right > W + 1) ng.push('ドックが画面の外');
  for (const box of document.querySelectorAll('[data-assistant-life-home-faces]')) {
    const k = box.getAttribute('data-assistant-life-home-faces');
    const btn = btns.find(b => b.k === k);
    const f = R(box);
    if (!btn) { ng.push(`${k}: バッジの施設のボタンが無い`); continue; }
    const r = btn.r;
    // 2026-11-29: 下の段の丸いボタンは、顔を絵の横の空き(縦に重ねる)へ出す(data-assistant-life-home-faces-side)。右上の決まりは上の段の札だけ
    const side = box.getAttribute('data-assistant-life-home-faces-side');
    if (side) { if (f.left < r.left - 24 || f.right > r.right + 24) ng.push(`${k}: 横の顔がボタンの横から離れている`); if (f.top < r.top - 4 || f.top > r.top + r.height * 0.6) ng.push(`${k}: 横の顔がボタンの上の方にない`); }
    else if (f.right < r.right - 34 || f.right > r.right + 10) ng.push(`${k}: バッジがボタンの右上にない(ボタンの右 ${Math.round(r.right)}・バッジの右 ${Math.round(f.right)})`);
    const cy = (f.top + f.bottom) / 2;
    if (!side && (cy < r.top - 14 || cy > r.top + r.height * 0.6)) ng.push(`${k}: バッジがボタンの上の方にない`);
    if (f.left < -10 || f.right > W + 10 || f.top < -10 || f.bottom > H + 1) ng.push(`${k}: バッジが画面の外`);
    for (const o of btns) { if (o.k === k) continue; const cx = (o.r.left + o.r.right) / 2, cyy = (o.r.top + o.r.bottom) / 2; if (cx > f.left && cx < f.right && cyy > f.top && cyy < f.bottom) ng.push(`${k}のバッジ×${o.k}のボタンの真ん中`); }
    // 2026-11-27 r1126-073(HOME の作り直し): 顔は並べず、赤い点1つ(data-assistant-life-home-dot)。点がバッジの中にあり、見える大きさか
    const dot = box.querySelector('[data-assistant-life-home-dot]');
    if (!dot) ng.push(`${k}: 赤い点が無い`);
    else { const fr = R(dot); if (fr.left < f.left - 2 || fr.right > f.right + 2 || fr.top < f.top - 2 || fr.bottom > f.bottom + 2) ng.push(`${k}の点: バッジからはみ出す`); if (fr.width < 10 || fr.width > 70) ng.push(`${k}の点: 大きさがおかしい(${Math.round(fr.width)})`); }
  }
  const parts = [];
  const strip = document.querySelector('.mh-home-event-strip'); if (vis(strip)) parts.push({ c: '細バナー', r: R(strip) });
  // 2026-11-27 r1126-073: ミッション・ギフトなどはメニュー☰の中。閉じているメニューの中(目に見えない・読み上げだけに残す)は数えない
  for (const e of document.querySelectorAll('.mh-home-side-btn')) if (vis(e) && !e.closest('.mh-home-menu:not(.is-open)')) parts.push({ c: 'メニューの中のボタン', r: R(e) });
  const band = document.querySelector('.mh-home-band'); if (vis(band)) parts.push({ c: 'イベントの帯', r: R(band) });
  const menuBtn = document.querySelector('.mh-home-menu-btn'); if (vis(menuBtn)) parts.push({ c: 'メニュー', r: R(menuBtn) });
  const fold = document.querySelector('.mh-home-assistant-fold'); if (vis(fold)) parts.push({ c: '助手の顔', r: R(fold) });
  const bubble = document.querySelector('.mh-home-assistant'); if (vis(bubble)) parts.push({ c: '吹き出し', r: R(bubble) });
  const player = document.querySelector('.mh-home-player'); if (vis(player)) parts.push({ c: '上の帯', r: R(player) });
  for (const p of parts) {
    if (p.r.left < -1 || p.r.right > W + 1 || p.r.top < -1 || p.r.bottom > H + 1) ng.push(`${p.c}が画面の外`);
    if (dockR && hit(p.r, dockR)) ng.push(`${p.c}×ドック`);
  }
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (hit(parts[i].r, parts[j].r)) ng.push(`${parts[i].c}×${parts[j].c}`);
  // 吹き出しと、イベントのときだけ HOME に出る部品(ジャック・食事・案内の帯)も重ならない(2026-11-20 assistant-check の静的な位置の確かめを、ここで測る形にした)
  if (vis(bubble)) for (const [sel, c] of [['.mh-home-raid-jack-img', 'ジャック'], ['.mh-home-meal', '食事'], ['.mh-home-tour-banner', '案内の帯']]) for (const e of document.querySelectorAll(sel)) if (vis(e) && hit(R(bubble), R(e))) ng.push(`吹き出し×${c}`);
  for (const box of document.querySelectorAll('[data-assistant-life-home-faces]')) {
    const k = box.getAttribute('data-assistant-life-home-faces'); const f = R(box);
    for (const p of parts) if (hit(f, p.r)) ng.push(`${k}のバッジ×${p.c}`);
  }
  return ng;
});
const homeFacesProblems = homeDockProblems;
const waitFaces = async (page) => { for (let i = 0; i < 60 && !(await page.locator('[data-assistant-life-home-dot]').count()); i++) { await finishTalk(page); await page.waitForTimeout(500); } };

// HOME の施設ごとの顔バッジを、今の決まりで数える(2026-11-29 社長「各コンテンツにいる助手の数がわからない」:
//   3人までは顔を全員、4人以上は顔2つ+「+N」)。見える顔は data-assistant-life-home-dot-face(下の丸いボタンは顔の点だけ・
//   上の札は点+見えない data-assistant-life-home-face)なので、点の顔を数える。
//   返り値: ids 居場所の記録(全員ぶん)/ faces 見える顔の数 / extras 「+N」の N の合計 / by 施設ごと / bad 決まりと合わない施設
const homeBadgeCounts = (page) => page.evaluate(() => {
  const out = { ids: [], faces: 0, extras: 0, by: {}, bad: [] };
  for (const el of document.querySelectorAll('[data-assistant-life-home-faces-ids]')) {
    const f = el.getAttribute('data-assistant-life-home-faces'), ids = (el.getAttribute('data-assistant-life-home-faces-ids') || '').split(',').filter(Boolean);
    const faces = [...el.querySelectorAll('[data-assistant-life-home-dot-face]')].map(e => e.getAttribute('data-assistant-life-home-dot-face'));
    const ex = el.querySelector('[data-assistant-life-home-dot-extra], [data-assistant-life-home-faces-extra]');
    const extra = ex ? Number(ex.getAttribute('data-assistant-life-home-dot-extra') || ex.getAttribute('data-assistant-life-home-faces-extra')) : 0;
    // 3人までは顔で全員。4人以上は、HOME の入口(絵の外の小さい印・2026-12-22 窓口)では人数だけ「+N」= 全員の数。前の形は顔2つ+残りの数
    const wantFaces = ids.length <= 3 ? ids.length : faces.length ? 2 : 0;
    out.ids.push(...ids); out.faces += faces.length; out.extras += extra; out.by[f] = { ids, faces, extra };
    if (faces.length !== wantFaces || extra !== ids.length - wantFaces || faces.some(id => !ids.includes(id))) out.bad.push(`${f}: ${ids.length}人 → 顔 ${faces.length}・+${extra}`);
  }
  return out;
});

// HOME の「助手ライフ」を押して家を開く。おしゃべりの帯が出ていると押せないので、先に帯を閉じる。
//   もう開いていたら押さない(2026-12-25): 混んだ台では、押せて家が開いた後に click が時間切れを返す。前はそこで、家の下に隠れたボタンを押し直して止まっていた。
//   家が開いたかは画面の印で見るので、押しても開かない時は今までどおり5回で落ちる
const pressLife = async (page) => {
  const opened = async () => (await page.locator('[data-assistant-life-screen]').count()) > 0;
  for (let i = 0; i < 5 && !(await opened()); i++) {
    const pc = page.locator('[data-assistant-peer-close]');
    if (await pc.count()) await pc.first().click({ timeout: 2000 }).catch(() => {});
    try { await page.locator('[data-home-assistant-life]').click({ timeout: 4000 }); break; }
    catch (e) { if (await opened()) break; if (i === 4) throw e; await page.waitForTimeout(800); }
  }
};

// 8人の部屋が並ぶ家の断面図を出す。新しい家「今のふたり」(56-assistant-life-now.jsx・r1226-160)では「みんなの部屋」の中にあるので、遊ぶ人と同じく押して入る。
//   前の家(前の画面・印が切)では最初から出ているので、何もしない。もう「みんなの部屋」にいる時も押さない。押しても部屋が出なければ、その場で落ちる
const openRooms = async (page) => {
  const rooms = page.locator('[data-lfn="now"] [data-lfn-rooms]:visible, [data-lfn="now"] [data-assistant-life-today-act="rooms"]:visible').first();
  if (!(await rooms.count())) return;
  await rooms.click({ timeout: 8000 }); await page.locator('[data-lfn="rooms"] [data-assistant-life-room]').first().waitFor({ timeout: 8000 });
};
// 「みんなの部屋」から、最初の画面(今のふたり)へ戻る。前の家では何もしない
const backToNow = async (page) => { const b = page.locator('[data-lfn-rooms-back]:visible').first(); if (await b.count()) { await b.click({ timeout: 8000 }); await page.locator('[data-lfn="now"]').waitFor({ timeout: 8000 }); } };

// 会話の場面から戻る。返事を選ぶ会話の途中で「戻る」を押すと、上がった分の写真が出る(r1226-180)ので、場面が閉じるまで押す。場面が無ければ何もしない
const leaveScene = async (page) => {
  for (let i = 0; i < 3; i++) { const b = page.locator('[data-assistant-life-scene-back]').first(); if (!(await b.count())) return; await b.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(300); }
};
// 会話の場面(56-assistant-life-now-talk.jsx)に立つ助手を測る(page.evaluate に渡す)。見えている表情の絵の、頭のてっぺん・目・顎・顔の真ん中と、顔の上に重なりうる札の四角
const talkStands = () => {
  const root = document.querySelector('[data-assistant-life-scene].lft .lft-view'); if (!root) return null;
  const S = root.getBoundingClientRect(), box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
  const people = [...root.querySelectorAll('[data-lft-who]')].map((w) => { const s = w.querySelector('[data-assistant-life-scene-stand]'), id = w.dataset.lftWho, sleep = !!s && s.getAttribute('data-assistant-life-scene-sleep') === '1', it = lfnTalkItem(id, sleep), pic = s && s.querySelector('img'), F = Number(w.dataset.lftFace);
    if (!s || !it || !pic || !(pic.getBoundingClientRect().height > 20)) return { id, missing: true };
    const r = s.getBoundingClientRect(), v = w.dataset.lftE === 'happy' ? null : it.of(w.dataset.lftE), b = it.full ? null : ASSISTANT_LIFE_STAND_BOX.get(it.src) || { t: 0, b: 1, l: 0, r: 1 };
    const chin = r.top + (v && v.h ? v.chin : it.full ? it.full.chin : it.face && it.face.head ? b.b : b.t + ((it.face && it.face.chin) || 0.8) * (b.b - b.t)) * r.height, x = r.left + (v && v.h ? v.x : it.full ? it.full.x : (b.l + b.r) / 2) * r.width, len = ASSISTANT_LIFE_STAND_FACE_LEN;
    return { id, e: w.dataset.lftE, head: !!(it.face && it.face.head), full: !!it.full, F, face: { l: x - F, r: x + F, t: Math.max(r.top, chin - F * len), b: chin }, foot: pic.getBoundingClientRect().bottom, x, chin }; });
  return { S: box(root), land: S.width > S.height * 1.15, people, cover: [...document.querySelectorAll('.lft .lft-bar,.lft .lft-bub,.lft .lft-corner,.lft .lft-panel,.lft .lfn-title,.lft [data-alu-top]')].map(box) };
};
// 上の測りから、決まりに合わない所の文を返す(空なら合っている): 全員いる・顔の大きさがそろう・顔が札にも画面の端にも、ほかの人の顔にも隠れない・体の下が浮かない
const talkStandProblems = (m, ids) => {
  if (!m) return ['会話の場面が無い']; const bad = [], hit = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1, P = m.people;
  if (P.length !== ids.length || P.some(p => p.missing)) return [`立ち絵が${ids.length}人そろわない: ${JSON.stringify(P.map(p => [p.id, !!p.missing]))}`];
  const F = Math.max(...P.map(p => p.F)); if (!(F > 0) || P.some(p => F - p.F > F * 0.05)) bad.push(`顔の大きさ ${P.map(p => p.F).join('/')}`);
  const bottom = Math.min(...m.cover.filter(c => c.t > m.S.t + (m.S.b - m.S.t) * 0.4 && c.r - c.l > (m.S.r - m.S.l) * 0.6).map(c => c.t), m.S.b);
  P.forEach((p, i) => { if (p.face.l < m.S.l - 1 || p.face.r > m.S.r + 1 || p.face.t < m.S.t - 1) bad.push(`顔が画面の外 ${p.id}`); if (m.cover.some(c => hit(p.face, c))) bad.push(`顔が札に隠れる ${p.id}`);
    P.slice(i + 1).forEach(q => { const w = Math.min(p.face.r, q.face.r) - Math.max(p.face.l, q.face.l), h = Math.min(p.face.b, q.face.b) - Math.max(p.face.t, q.face.t); if (w > F * 0.3 && h > F * 0.3) bad.push(`顔どうしが重なる ${p.id}・${q.id}`); }); });
  return bad.concat(P.filter(p => p.full && m.land && p.foot < bottom - 2).map(p => `体の下が浮く ${p.id}`));
};

module.exports = { leaveScene, talkStands, talkStandProblems, openRooms, backToNow, MIME, STORY_IDS, INTRO_KEYS, seed, toHome, finishTalk, homeFacesProblems, homeDockProblems, waitFaces, homeBadgeCounts, pressLife };
