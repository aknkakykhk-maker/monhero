// 起動の扉の1回目「画面をタップ」を、検査のブラウザで本当に押す、共通の部品(2026-12-24 社長「タップ2回に戻す」)。
//
// 扉は2回押して始まる: 1回目(画面のどこでもよい)で音が解けてタイトルの曲が流れ、「TAP TO START」が出る。2回目で始まる(21-boot-door.jsx)。
// 起動を通る検査は約490本あり、どれも「TAP TO START」が出るのを待って押す。その手前の1回目を、ここで1か所にまとめて押す。
//   ・押し方は本物(Playwright の mouse.click)。画面の側に、1回目を飛ばす抜け道は作っていない。1回目が効かなければ「TAP TO START」が出ず、検査は落ちる
//   ・付くのは tools/ci/no-production.js(run-checks.js と会話の node が必ず読む)と、tools/boot/pass-boot.js を読んだ道具
//   ・1回目そのものを見る検査は、ブラウザを開く前に require('./first-tap').byHand() を呼び、自分で押す
// ページの側で「画面をタップ」が出たのを見つけ、扉の何も無い所(絵の上)を押すよう node の側へ頼む。上に別の物が重なっている間は押さない
const Module = require('module');
const { autoSeedFor } = require('./auto-seed');
let manual = false;
const byHand = () => { manual = true; };

const watch = () => {
  if (window.top !== window) return;
  let asked = 0;
  const look = () => {
    const tap = document.querySelector('.mh-boot-screen.is-door .bd-tap:not(.is-off)');
    if (!tap || Date.now() - asked < 1000) return;
    const x = Math.round(innerWidth / 2), y = Math.round(innerHeight * 0.3), top = document.elementFromPoint(x, y);
    if (!top || !top.closest('.mh-boot-screen.is-door') || top.closest('button')) return;
    asked = Date.now(); window.__mhFirstTap(x, y);
  };
  new MutationObserver(look).observe(document, { childList: true, subtree: true });
};

const seen = new WeakSet();
async function attach(context) {
  if (!context || seen.has(context)) return context;
  seen.add(context);
  // お話の種を入れ忘れた検査には、ここで入れる(扉を自分で押す検査にも入れる)。決まりは auto-seed.js
  const seed = autoSeedFor(process.argv[1]);
  if (seed) await context.addInitScript(seed);
  if (manual) return context;
  await context.exposeBinding('__mhFirstTap', ({ page }, x, y) => page.mouse.click(x, y).catch(() => {}));
  await context.addInitScript(watch);
  return context;
}

const done = new WeakSet();
function patch(playwright) {
  for (const type of [playwright && playwright.chromium, playwright && playwright.webkit, playwright && playwright.firefox]) {
    if (!type || done.has(type)) continue;
    done.add(type);
    const launch = type.launch.bind(type), persistent = type.launchPersistentContext.bind(type);
    type.launch = async (...a) => {
      const browser = await launch(...a), make = browser.newContext.bind(browser);
      browser.newContext = async (...b) => attach(await make(...b)); // browser.newPage も中でここを通る
      return browser;
    };
    type.launchPersistentContext = async (...a) => attach(await persistent(...a));
  }
  return playwright;
}

const IS_PLAYWRIGHT = /(^|[\\/])playwright(-core)?([\\/](index(\.js)?)?)?$/;
for (const [file, m] of Object.entries(require.cache)) if (/[\\/]playwright[\\/]index\.js$/.test(file) && m && m.exports) patch(m.exports);
const load = Module._load;
Module._load = function (request, ...rest) { const out = load.call(this, request, ...rest); return IS_PLAYWRIGHT.test(request) ? patch(out) : out; };

module.exports = { byHand, attach };
