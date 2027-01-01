require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
// プロフィールフレームを、実ブラウザで最初から最後まで通して確かめる。
//
//   python3 -m http.server 8899 でリポジトリのルートを配信した状態で
//   node ranking/profile-frame-browser-check.js
//
// 文字列の検査(profile-frame-check.js)では「開いた瞬間だけ真っ白」「枠が出ていない」
// 「枠が親に切られている」を拾えない。ここでは実際に
//   HOME → プロフィール → フレームを選ぶ → 再読み込み → ランキング
// まで進み、次を見る。
//
//   ① フレームなしのときは、いまと同じ見た目(枠の要素が1つも無い)
//   ② 5種類が選べて、押したその場でHOMEとプロフィールへ反映される
//   ③ 再読み込みしても選んだフレームが残る
//   ④ 未公開の豪華フレームは選択画面に出ない
//   ⑤ ランキングに他プレイヤーのフレームが出る。小さいアイコン(32px)でも潰れない
//   ⑥ 枠が親要素に切られていない / タップを食べない
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');

const fs = require('fs');
const path = require('path');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
// 選択画面に並ぶはずのフレーム名と、**並んではいけない**未公開フレームの名前。
// どちらも data/breeder.js から作る(検査へ名前を書き写すと、増やしたときにここだけ古くなる)
const BREEDER_DATA = fs.readFileSync(path.join(__dirname, '../../monster-hero/data/breeder.js'), 'utf8');
const frameNames = (released) => [...BREEDER_DATA
  .matchAll(/\{\s*id:'[a-z0-9_]+',\s*name:'([^']+)',\s*kind:'(?:none|css|image)',\s*released:(true|false)[^\n]*\n(?:\s*unlock:\{ gift:'([A-Za-z]+)')?/g)]
  .filter(m => (m[2] === 'true') === released && !m[3]).map(m => m[1]);
// プレゼントで届く枠(unlock.gift・2026-10-20 ハロウィン・妖)は、届くまで選択画面に並ばない
const GIFT_FRAMES = [...BREEDER_DATA.matchAll(/\{\s*id:'[a-z0-9_]+',\s*name:'([^']+)',\s*kind:'image',\s*released:true[^\n]*\n\s*unlock:\{ gift:'[A-Za-z]+'/g)].map(m => m[1]);
const EXPECTED_FRAMES = frameNames(true);
const HIDDEN_FRAMES = frameNames(false);
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail ? ' — ' + detail : ''}`); };

// 絆Lv・総合力ランキング用の行(bond_levels テーブル。rankings とは別)。
// 総合力は detail.power を持つ行だけが載る
const bondDetail = (name, power) => ({ v:6, name, bondXp:9000, levelCap:35,
  statPoints:{ hp:3, atk:4, def:1, guts:2 }, power });
const BOND_ROWS = [
  { user_name:'金枠さん', individual_id:'m-1', monster_id:'Mocchi', mon_name:'モッチー',
    bond_level:99, icon:'Mocchi', detail:bondDetail('きんモッチ', 52000), colors:[], profile_frame:'gold' },
  { user_name:'桃枠さん', individual_id:'m-2', monster_id:'Suezo', mon_name:'スエゾー',
    bond_level:80, icon:'Suezo', detail:bondDetail('ももスエ', 30000), colors:[], profile_frame:'pink' },
  { user_name:'枠なしさん', individual_id:'m-3', monster_id:'Golem', mon_name:'ゴーレム',
    bond_level:70, icon:'Golem', detail:bondDetail('わくなしゴレ', 9000), colors:[] },
  { user_name:'未公開さん', individual_id:'m-4', monster_id:'Tiger', mon_name:'ライガー',
    bond_level:60, icon:'Mocchi', detail:bondDetail('みこうかいライ', 8000), colors:[], profile_frame:'frame_unreleased_test' },
];
// ブリーダーLvランキング用の行。フレームを選んでいる人・いない人・知らないidの人を混ぜる
const RANKING_ROWS = [
  { user_name: '金枠さん',   level: 90, icon: 'Mocchi', profile_frame: 'gold' },
  { user_name: '桃枠さん',   level: 80, icon: 'Mocchi', profile_frame: 'pink' },
  { user_name: '枠なしさん', level: 70, icon: 'Mocchi' },
  { user_name: '未公開さん', level: 60, icon: 'Mocchi', profile_frame: 'ornate_not_released_yet' },
];

const seed = () => {
  const put = (key, value) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value)); };
  put('mh_breeder_name', 'テスト');
  put('mh_breeder_icon', 'Mocchi');
  put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true);
  put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_masu_migrated', true);
};

const frameInfo = (page) => page.evaluate(() => [...document.querySelectorAll('.mh-profile-frame')].map(el => {
  const r = el.getBoundingClientRect();
  const parent = el.parentElement.getBoundingClientRect();
  const style = getComputedStyle(el);
  return {
    cls: [...el.classList].find(c => c.startsWith('mh-profile-frame-') && c !== 'mh-profile-frame-ring') || '',
    w: Math.round(r.width), parentW: Math.round(parent.width),
    pointer: style.pointerEvents, visible: r.width > 0 && r.height > 0,
    // 親のどこかで切られていないか(枠は円の外へ出るので、切られると見えなくなる)
    clipped: (() => {
      let n = el.parentElement;
      while (n && n !== document.body) {
        const s = getComputedStyle(n);
        if (s.overflow !== 'visible' && s.overflowX !== 'visible') {
          const b = n.getBoundingClientRect();
          if (r.left < b.left - 0.5 || r.right > b.right + 0.5) return true;
        }
        n = n.parentElement;
      }
      return false;
    })(),
  };
}));

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  // iPhoneの縦画面。小さいアイコンでも判別できるかをこの幅で見る
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(eventStorySeed()); // 期間中のお話・HOME の案内が、押したい所を覆わないように
  const fatal = [];
  page.on('pageerror', e => fatal.push(e.message));
  await page.addInitScript(seed);
  // 通信を差し替えたので、ゲーム側の「自動操作では書き込まない」止めを外す(26-supabase.jsx)
  await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
  await page.evaluate(() => { window.__mhSupabaseStubbed = true; }).catch(() => {});
  // 助手のおしゃべりの中継(Edge Function)も本物へ届けない。差し替えが無いと本物の中継が AI を呼ぶ(2026-10-27)
  await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', async (route) => {
    if (route.request().method() !== 'GET') { await route.fulfill({ status: 201, body: '' }); return; }
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/rankings')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(RANKING_ROWS) });
      return;
    }
    if (url.pathname.endsWith('/bond_levels')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(BOND_ROWS) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });

  const down = (f) => page.evaluate((s) => {
    const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`)
      : [...document.querySelectorAll('button')].find(x => x.textContent.includes(s.text));
    if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return !!b;
  }, f);
  const clickText = (text) => page.evaluate((t) => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes(t));
    if (b) b.click();
    return !!b;
  }, text);

  const boot = async () => {
    await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
    await down({ text: 'TAP TO START' });
    await page.waitForTimeout(2500);
    await waitTitle(page, { timeout: 40000 });
    await passTitle(page, { by: 'pointerdown' });
    await page.waitForTimeout(3000);
    for (let i = 0; i < 8; i++) {
      const closed = await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find(x => /受け取|閉じる|あとで|スキップ/.test(x.textContent));
        if (b) b.click();
        return !!b;
      });
      await page.waitForTimeout(600);
      if (!closed) break;
    }
  };

  await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
  await boot();

  // ① フレームなし = いまと同じ見た目(枠の要素が1つも無い)
  check('HOMEに着く', await page.evaluate(() => !!document.querySelector('button[aria-label="プロフィールを開く"]')));
  check('フレームなしのときは枠を描かない(いまと同じ見た目)', (await frameInfo(page)).length === 0);
  check('HOMEの金色の縁はそのまま残る',
    await page.evaluate(() => {
      const el = document.querySelector('.mh-home-avatar');
      return !!el && !el.classList.contains('is-framed') && getComputedStyle(el).borderTopColor !== 'rgba(0, 0, 0, 0)';
    }));

  // ② プロフィール → フレームを選ぶ
  await page.evaluate(() => document.querySelector('button[aria-label="プロフィールを開く"]')?.click());
  await page.waitForTimeout(1200);
  check('プロフィールが開く', await page.evaluate(() => document.body.innerText.includes('プロフィール')));
  // 2026-12-06 からプロフィールは別ページ。フレームの札は「見た目」の扉の先にある(2026-12-09 夜の全検査)
  await page.evaluate(() => document.querySelector('[data-profile-door="looks"]')?.click());
  await page.waitForTimeout(600);
  check('フレームのボタンがあり、はじめは「フレームなし」',
    // 2026-10-05 からタイルは「フレーム」の見出しの下に名前だけを出す(「フレーム：」の重複をやめた)
    await page.evaluate(() => (document.querySelector('button[data-profile-tile="frame"]')?.textContent || '').includes('フレームなし')));
  await page.evaluate(() => document.querySelector('button[data-profile-tile="frame"]')?.click());
  await page.waitForTimeout(800);

  const options = await page.evaluate(() => [...document.querySelectorAll('button[data-profile-frame-option]')].map(b => b.textContent.trim()));
  // 並ぶ数と名前は data/breeder.js の公開フレームと一致していること(画面側へ書き写さない)
  check('公開フレームが全部並ぶ', options.length === EXPECTED_FRAMES.length,
    `画面 ${options.length}件 / データ ${EXPECTED_FRAMES.length}件`);
  // もらっていない枠には名前の下に条件(「みゅあ Lv2」)も付くので、丸ごと一致ではなく含むかで見る
  check('プレゼントで届く枠は、届くまで並ばない', GIFT_FRAMES.length > 0 && GIFT_FRAMES.every(n => !options.some(o => o.includes(n))), GIFT_FRAMES.join(','));
  check('名前がデータどおり', EXPECTED_FRAMES.every(n => options.some(o => o.includes(n))),
    EXPECTED_FRAMES.filter(n => !options.some(o => o.includes(n))).join(' / ') || `${options.length}件`);
  check('④ 未公開の豪華フレームは出ない',
    // 未公開のフレームが1枚も無い時期(3枚とも売りはじめた2026-10-03以降)は、並ばないことだけ見る
    !options.some(n => HIDDEN_FRAMES.includes(n)),
    `隠すべき ${HIDDEN_FRAMES.length}件: ${HIDDEN_FRAMES.join(' / ') || '(1件も無い)'}`);

  // ゴールドを押す
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button[data-profile-frame-option]')].find(x => x.textContent.trim() === 'ゴールド');
    if (b) b.click();
  });
  await page.waitForTimeout(600);
  const picked = await frameInfo(page);
  check('押したその場でプレビューへ反映される', picked.some(f => f.cls === 'mh-profile-frame-gold'), picked.map(f => f.cls).join(','));
  check('枠はタップを食べない(pointer-events:none)', picked.length > 0 && picked.every(f => f.pointer === 'none'));
  check('枠が親要素に切られていない', picked.length > 0 && picked.every(f => !f.clipped));
  check('枠はアイコンより大きい(外側まで描く)', picked.every(f => f.w > f.parentW), picked.map(f => `${f.w}/${f.parentW}`).join(' '));
  check('保存された', (await page.evaluate(() => localStorage.getItem('mh_profile_frame_v1'))) === '"gold"');

  await clickText('閉じる');
  await page.waitForTimeout(600);
  check('② プロフィールのアイコンに反映される',
    (await frameInfo(page)).some(f => f.cls === 'mh-profile-frame-gold'));

  // HOMEへ戻って反映を見る(「見た目」のページからは、いちどプロフィールのトップへ戻ってから)
  await page.evaluate(() => document.querySelector('button[aria-label="プロフィールへ戻る"]')?.click());
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.querySelector('svg') && x.className.includes('text-slate-400'));
    if (b) b.click();
  });
  await page.waitForTimeout(1200);
  const homeFrames = await frameInfo(page);
  check('② HOMEのプロフィールアイコンに反映される',
    homeFrames.some(f => f.cls === 'mh-profile-frame-gold'), homeFrames.map(f => f.cls).join(','));
  check('フレームを選ぶと、もとの金色の縁は消える(二重にならない)',
    await page.evaluate(() => {
      const el = document.querySelector('.mh-home-avatar');
      return !!el && el.classList.contains('is-framed');
    }));

  // ③ 再読み込みしても残る
  await page.reload({ waitUntil: 'load', timeout: 60000 });
  await boot();
  check('③ 再読み込みしても選んだフレームが残る',
    (await frameInfo(page)).some(f => f.cls === 'mh-profile-frame-gold'));

  // ⑤ ランキング(ブリーダーLv)。他の人のフレームが出る
  await page.evaluate(() => { const b = document.querySelector('button[aria-label="モンヒロバトル"]'); if (b) b.click(); });
  await page.waitForTimeout(600);
  await page.evaluate(() => { const b = document.querySelector('[data-battle-system="systemClassic"]'); if (b) b.click(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    // タブの文字は「🏆ブリーダーLv」(2026-10-08 に 🏆 が付いた)。絵文字に左右されないよう、aria-label(「ブリーダーLvランキング」)で探す
    const b = document.querySelector('button[aria-label="ブリーダーLvランキング"]');
    if (b) b.click();
  });
  await page.waitForTimeout(3500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-ranking-kind="breeder"]')].map(el => ({
    text: el.innerText.replace(/\s+/g, ' '),
    frame: [...el.querySelectorAll('.mh-profile-frame')].map(f => [...f.classList].find(c => c.startsWith('mh-profile-frame-') && c !== 'mh-profile-frame-ring') || '?'),
    iconW: Math.round((el.querySelector('.mh-profile-avatar')?.getBoundingClientRect().width) || 0),
  })));
  check('ランキングの一覧が出る', rows.length >= 3, `${rows.length}件`);
  const byName = (n) => rows.find(r => r.text.includes(n)) || { frame: [] };
  check('⑤ 他プレイヤーのフレームが出る(ゴールド)', byName('金枠さん').frame.includes('mh-profile-frame-gold'), byName('金枠さん').frame.join(','));
  check('⑤ 他プレイヤーのフレームが出る(ピンク)', byName('桃枠さん').frame.includes('mh-profile-frame-pink'), byName('桃枠さん').frame.join(','));
  check('フレームを選んでいない人には出ない', byName('枠なしさん').frame.length === 0);
  check('未公開・知らないidは描かない', byName('未公開さん').frame.length === 0, byName('未公開さん').frame.join(','));
  const rankFrames = await page.evaluate(() => [...document.querySelectorAll('[data-ranking-kind="breeder"] .mh-profile-frame')]
    .map(el => { const r = el.getBoundingClientRect(), p = el.parentElement.getBoundingClientRect();
      const box = el.closest('[data-profile-avatar-box]'), b = box ? box.getBoundingClientRect() : p;
      return { out: +((r.width - p.width) / 2).toFixed(2), parent: Math.round(p.width), box: Math.round(b.width), fits: r.width <= b.width + 0.5 }; }));
  // 2026-09-15にユーザー指摘「太すぎてかっこ悪い」を受けて細くした。細くしすぎて
  // 32pxで消えてしまわないこと(アイコンの外へ出る幅)を、実寸で見張る。
  // 2026-10-21 社長「フレームのサイズ感微妙？」から、一覧の枠は枠ごと外側の四角(32px)に収める(ProfileAvatar の fit)。
  //   中のアイコンが約27pxになるので、輪の出る幅は 1.4px 以上を見る(前は 32px のアイコンで 1.5px 以上)。輪の外形が四角に収まることも見る
  // 2026-12-20 社長「けっこうスペースあいてるから」で、ブリーダーLv・絆Lv・総合力の一覧のアイコンだけ 44px(w-11)に大きくした。四角の上限も 44px
  check('ランキングアイコンでも枠が見え(1.4px以上出る)、枠ごと外側の四角に収まる',
    rankFrames.length > 0 && rankFrames.every(f => f.box <= 44 && f.out >= 1.4 && f.fits),
    rankFrames.map(f => `四角${f.box}px・アイコン${f.parent}px/+${f.out}${f.fits ? '' : '・はみ出す'}`).join(' '));
  check('iPhone縦画面で横にはみ出さない',
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    await page.evaluate(() => `${document.documentElement.scrollWidth} / ${window.innerWidth}`));

  // ⑥ 絆Lv・総合力タブ(bond_levels から読む。rankings とは別テーブル)
  const openTab = async (label, kind) => {
    await page.evaluate((t) => {
      const b = document.querySelector(`button[aria-label="${t}ランキング"]`);
      if (b) b.click();
    }, label);
    await page.waitForTimeout(3500);
    return page.evaluate((k) => [...document.querySelectorAll(`[data-ranking-kind="${k}"]`)].map(el => ({
      text: el.innerText.replace(/\s+/g, ' ').slice(0, 30),
      frame: [...el.querySelectorAll('.mh-profile-frame')].map(f => [...f.classList].find(c => c.startsWith('mh-profile-frame-') && c !== 'mh-profile-frame-ring') || '?'),
    })), kind);
  };
  for (const [label, kind] of [['絆Lv', 'bond'], ['総合力', 'power']]) {
    const rows2 = await openTab(label, kind);
    const by = (n) => rows2.find(r => r.text.includes(n)) || { frame: [] };
    check(`⑥ ${label}タブの一覧が出る`, rows2.length >= 3, `${rows2.length}件`);
    check(`⑥ ${label}タブに他プレイヤーのフレームが出る`,
      by('金枠さん').frame.includes('mh-profile-frame-gold') && by('桃枠さん').frame.includes('mh-profile-frame-pink'),
      `金枠 ${by('金枠さん').frame.join(',')} / 桃枠 ${by('桃枠さん').frame.join(',')}`);
    check(`⑥ ${label}タブ: フレームを選んでいない人には出ない`, by('枠なしさん').frame.length === 0);
    check(`⑥ ${label}タブ: 未公開のフレームは描かない`, by('未公開さん').frame.length === 0, by('未公開さん').frame.join(','));
  }

  check('実行時エラーが出ていない', fatal.length === 0, fatal.slice(0, 2).join(' | '));
  await browser.close();

  const ng = results.filter(r => !r).length;
  console.log(ng === 0 ? '\nすべてOK' : `\n${ng}件のNGがあります`);
  process.exit(ng === 0 ? 0 : 1);
}

run().catch(e => { console.error(e); process.exit(1); });
