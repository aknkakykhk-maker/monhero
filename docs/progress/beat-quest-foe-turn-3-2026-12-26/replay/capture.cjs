#!/usr/bin/env node
// 敵の番の試作。引数なしの技の組はペザンテ7技。--ham で大きなハムの残り11技。
// 例は node capture.cjs --ham --out film --tech 丘越えワン・ツー,大耳後ろ蹴り
// 各技で「防げなかった」「みごとに防いだ」の順。--cuts はペザンテの暗転調査かハムの8時点。
// --fx short は短縮した舞台、--fx none は結果の小窓1枚だけ。出力先は設定ごとに変える。
// --count を指定した場合は31時点での描画量だけを info.json に記録する。
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const ROOT = path.resolve(__dirname, '../../../..');
const GAME = fs.realpathSync(path.join(ROOT, 'monster-hero'));
const ORIGIN = 'http://localhost';
const HAM = process.argv.slice(2).includes('--ham');
const MOVES = HAM ? ['丘越えワン・ツー', '大耳後ろ蹴り', '大耳バックナックル', '横綱回し蹴り', '横綱バックナックル', '飛び蹴り', '地下のおなら', '腹鼓大砲屁', '丘越え飛び蹴り', 'どすこい瞬撃', 'ドラゴンキック']
  : ['でこぴん', '大ビンタ', 'ハエたたき', '竜巻アタック', 'ぐるぐるアタック', '掌打', '大でこぴん'];

require(path.join(ROOT, 'tools/ci/no-production.js'));
const { chromium } = require(require.resolve('playwright', { paths: [path.join(ROOT, 'tools')] }));

function options() {
  const { values: { out, size, tech, count, cuts, fx } } = parseArgs({ options: {
    ham: { type: 'boolean' }, out: { type: 'string' }, fx: { type: 'string', default: 'full' }, size: { type: 'string', default: '844x390' },
    tech: { type: 'string' }, cuts: { type: 'boolean', default: false }, count: { type: 'boolean', default: false }
  } });
  if (!out) throw Error('--out に出力名の先頭部分を指定してください');
  if (!['844x390', '390x844', '320x693'].includes(size)) throw Error('未対応の --size ' + size);
  if (cuts && count) throw Error('--cuts と --count は別々に使ってください');
  if (!['full', 'short', 'none'].includes(fx)) throw Error('未対応の --fx ' + fx);
  if (count && fx === 'none') throw Error('演出なしでは舞台の描画量は測れません');
  const allowed = !HAM && cuts ? ['竜巻アタック', '掌打'] : MOVES;
  const moves = tech === undefined ? allowed : tech.split(',').map(s => s.trim().normalize('NFC'));
  if (new Set(moves).size !== moves.length || moves.some(n => !allowed.includes(n)))
    throw Error('--tech は次の元の技名から重複なしで指定してください。' + allowed.join(','));
  const [width, height] = size.split('x').map(Number);
  const targets = moves.flatMap(name => ['bad', 'good'].map(judge => ({
    episode: HAM ? 1 : 10, name, judge, width, height, fx, dir: path.join(path.resolve(out) + '-' + judge + '-' + size, (HAM ? '1-' : '10-') + name)
  })));
  for (const { dir } of targets) {
    if (fs.existsSync(dir)) throw Error('撮影先がすでにあります。別の --out を指定してください。' + dir);
  }
  return { targets, cuts, count, fx, viewport: { width, height } };
}

// サーバーは立ち上げず、仮の localhost の静的ファイルだけを手元から返す。
// 実際のネットワークへ続ける処理はなく、保存領域もこのページだけの仮のものにする。
async function isolate(context) {
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== ORIGIN || request.method() !== 'GET' || !url.pathname.startsWith('/monster-hero/'))
      return route.abort();
    let file;
    try {
      file = await fs.promises.realpath(path.join(ROOT, decodeURIComponent(url.pathname)));
      if (!file.startsWith(GAME + path.sep) || !(await fs.promises.stat(file)).isFile()) return route.abort();
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
    return route.fulfill({ path: file });
  });
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.addInitScript(() => {
    for (const key of ['localStorage', 'sessionStorage']) {
      const data = new Map();
      Object.defineProperty(window, key, { value: {
        get length() { return data.size; },
        key: i => Array.from(data.keys())[i] ?? null,
        getItem: k => data.get(String(k)) ?? null,
        setItem: (k, v) => { data.set(String(k), String(v)); },
        removeItem: k => { data.delete(String(k)); },
        clear: () => data.clear()
      } });
    }
    window.__mhBeatQuestFull = window.__mhBeatQuestAllChapters = window.__mhBattleFxBoostPreview = true;
  });
}

async function setup(page, count) {
  await page.goto(ORIGIN + '/monster-hero/index.html', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => typeof BEAT_QUEST_BOUT === 'object' && typeof BeatQuestScene === 'function'
    && typeof msxFxEngine === 'function' && typeof BEAT_QUEST_WIELD === 'object', null, { timeout: 120000 });
  await page.evaluate(count => {
    const el = document.createElement('div');
    el.id = 'sample';
    el.className = 'mhbq bqv-camp';
    for (const attr of ['data-mh-screen', 'data-beat-quest', 'data-beat-quest-battle', 'data-bq-fx', 'data-bq-scene-wait'])
      el.setAttribute(attr, '1');
    const css = document.createElement('style');
    css.textContent = BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_TOTAL_CSS
      + BEAT_QUEST_CAMP_CSS + BEAT_QUEST_POLISH_CSS + BEAT_QUEST_FOE_STAGE_CSS + BQF_CSS + BQQ_CSS
      + BQQ_BATTLE_CSS + BQ_FIT_CSS
      + ' body > :not(#sample){display:none!important} #sample{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647}';
    document.head.append(css);
    document.body.append(el);
    const root = ReactDOM.createRoot(el);
    window.showScene = node => ReactDOM.flushSync(() => root.render(node));
    const start = BEAT_QUEST_FX_STAGE.start;
    BEAT_QUEST_FX_STAGE.start = o => (window.shotStage = start(o));
    Audio_.fgPlaySeFile = () => Promise.resolve({ stop() {} });
    if (count) {
      const gl = WebGLRenderingContext.prototype;
      const draw = gl.drawArrays;
      gl.drawArrays = function(mode, first, vertices) {
        if (window.shotOps) window.shotOps.push(vertices);
        return draw.call(this, mode, first, vertices);
      };
    }
  }, count);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.clock.install();
}

// ブラウザ内で実行。物語のボスと検査用の隊から実際のターンの結果を得る。
async function prepare({ episode, name, judge, width, height, fx }) {
  const party = { members: ['Mocchi', 'Tiger', 'Suezo'].map(sp => ({ sp, exp: 900 })) };
  const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(episode), seed: 11 });
  const boss = foes.at(-1);
  const list = beatQuestStoryFoeOriginals(boss.id, boss.sp, 'boss')
    || BEAT_QUEST_FOE_LOOK_TECHS[BEAT_QUEST_LOOK_TECH_OF[boss.look] || boss.look] || beatQuestTechsOf(boss.sp);
  const move = list.find(m => m.name === name);
  if (!move) throw Error('元の技がありません。' + name);
  const id = move.chartId || move.id;
  // 物語の現行セットを優先。未採用の技だけ元の名前のまま別枠で試す。
  const turnOptions = { party, boss, tier: 2, equip: null, progression: true };
  const story = beatQuestTurnStart({ ...turnOptions, ch: 1 });
  if (!story.foe.set) throw Error('第1章の技の組がありません');
  const chapter = Object.hasOwn(story.foe.set.rows, id);
  const b = chapter ? story : beatQuestTurnStart(turnOptions);
  b.run = { step: foes.length - 1, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: episode, ch: 1 };
  b.foe = { ...b.foe, techs: [id],
    ...(b.foe.set?.rows[id] ? { set: { ...b.foe.set, n: [id], best: [] } } : {}) };
  b.queue = [...b.queue].sort((p, q) => (q.who === 'foe') - (p.who === 'foe') || (p.i || 0) - (q.i || 0));
  const result = { judgments: judge === 'good' ? { MARVELOUS: 40 } : { GREAT: 8, MISS: 32 },
    fullCombo: false, cleared: true, precise: 12 };
  const perf = beatQuestGearPerf(beatQuestPerfOf(result, null), null, undefined, null);
  const turn = window.shotTurn = beatQuestTurnApply(b, perf, null, null);
  const last = turn.log.at(-1);
  window.shotStage = null;
  BEAT_QUEST_FX_LEN.pick = () => fx;
  const meta = { chapter, fx, tech: last.tech, mv: last.mv || last.tech, guard: beatQuestFoeGuardLv(last) };
  if (fx === 'none') return { ...meta, lack: [] };
  BEAT_QUEST_BOUT.open(turn, width, height);
  for (let i = 0; BEAT_QUEST_BOUT.state(turn) === 'wait' && i < 1200; i++)
    await new Promise(resolve => setTimeout(resolve, 25));
  const lack = BEAT_QUEST_BOUT.lack;
  if (BEAT_QUEST_BOUT.state(turn) !== 'ready' || lack.length) throw Error('舞台の準備失敗 ' + JSON.stringify(lack));
  return { ...meta, lack };
}

function moments(name, { hit, end }) {
  if (!HAM) return [name === '竜巻アタック' ? -680 : -640, -120, -60, -56, 110, 520]
    .map(dt => Math.max(0, Math.min(end - 5, hit + dt)));
  // 6、7枚目は追い打ちや着地。短縮時は最後までに収まる2点を取る。
  const span = end - hit;
  const offsets = span < 800 ? [190, 350] : {
    '丘越えワン・ツー': [286, 426],
    '横綱回し蹴り': [415, 685],
    '横綱バックナックル': [370, 748],
    '地下のおなら': [216, 520],
    '腹鼓大砲屁': [193, 520],
    'どすこい瞬撃': [507, 1044],
    'ドラゴンキック': [914, 1050]
  }[name] || [300, 520];
  return [-0.75 * hit, -0.38 * hit, -0.11 * hit, 0, 80, ...offsets, span * 0.84]
    .map(t => Math.round(hit + t));
}

async function shoot(page, cdp, target, { warmup, count, cuts }) {
  const { name, judge, dir, fx } = target;
  const meta = await page.evaluate(prepare, target);
  if (meta.mv !== name || meta.guard !== (judge === 'good' ? 2 : 0)) throw Error('技か守りが違います。' + JSON.stringify(meta));
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)));
  const stage = await page.evaluate(({ count, fx }) => {
    if (fx === 'none') {
      window.showScene(React.createElement(BeatQuestPlainHit, { b: window.shotTurn, onDone() {} }));
      const note = document.querySelector('#sample [data-bq-plain="foe"]');
      if (!note || !note.innerText.includes(window.shotTurn.log.at(-1).tech) || window.shotStage)
        throw Error('演出なしの結果表示を確認できません');
      window.shotAnimations = document.querySelector('#sample').getAnimations({ subtree: true });
      return { hit: 0, end: BEAT_QUEST_PLAIN_MS, se: [], bout: false };
    }
    if (count) window.shotOps = [];
    window.showScene(React.createElement(BeatQuestScene, { b: window.shotTurn, onDone() {} }));
    const run = window.shotStage;
    if (!document.querySelector('#sample .bqbout') || !run || !(run.end > run.hit && run.hit > 0))
      throw Error('舞台が開始できません');
    window.shotAnimations = document.querySelector('#sample').getAnimations({ subtree: true });
    return { hit: run.hit, end: run.end, se: run.se.list, bout: true };
  }, { count, fx });
  const times = fx === 'none' ? [200]
    : warmup ? [Math.round(stage.hit / 2), stage.hit]
    : cuts ? moments(name, stage)
    : count ? Array.from({ length: 31 }, (_, i) => Math.round((stage.end - 5) * i / 30))
    : Array.from({ length: Math.floor(stage.end * 30 / 1000) }, (_, i) => Math.round(i * 1000 / 30));
  if (!warmup) fs.mkdirSync(dir, { recursive: true });
  let last = 0;
  for (const [i, t] of times.entries()) {
    if (t > last) await page.clock.fastForward(t - last);
    last = t;
    await page.evaluate(ms => {
      for (const anim of window.shotAnimations) {
        anim.pause();
        anim.currentTime = ms * anim.playbackRate;
      }
    }, t);
    if (count) continue;
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
    if (!warmup) fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), shot.data, { encoding: 'base64', flag: 'wx' });
  }
  if (count) {
    const ops = await page.evaluate(() => {
      const list = window.shotOps;
      window.shotOps = null;
      return list;
    });
    if (!ops.length) throw Error('WebGL の描画を計測できません。' + name);
    stage.drawArrays = ops.length;
    stage.triangles = ops.reduce((sum, vertices) => sum + vertices, 0) / 3;
    stage.maxTriangles = Math.max(...ops) / 3;
    console.log('cost', name, judge, stage.drawArrays, stage.triangles, stage.maxTriangles);
  }
  await page.clock.resume();
  await page.evaluate(() => { window.showScene(null); BEAT_QUEST_BOUT.free(); });
  if (!warmup) {
    const info = { ...stage, ...meta, frames: times.length, times };
    fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info), { flag: 'wx' });
    console.log(name, judge, meta.tech, meta.guard, stage.hit, stage.end, times.length);
  }
}

async function main() {
  const { targets, viewport, cuts, count, fx } = options();
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await isolate(context);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await setup(page, count);
    // 初回の白いコマを避ける。練習の2枚はファイルにも本数にも含めない。
    if (!count && fx !== 'none') await shoot(page, cdp, { ...targets[0], name: HAM ? MOVES[0] : 'でこぴん', judge: 'bad' }, { warmup: true, count });
    for (const target of targets) {
      await shoot(page, cdp, target, { count, cuts });
      if (errors.length) throw Error(errors.join('\n'));
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
