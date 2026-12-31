// 自作の立体から道具の絵を透過WebPに書き出す。使用例は README.md を参照。
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const sharp = require('sharp');
const arg = (key, fallback) => {
  const i = process.argv.indexOf(key);
  return i < 0 ? fallback : process.argv[i + 1];
};
const three = arg('--three');
const out = arg('--out', path.resolve(__dirname, '../../../monster-hero/images/beat-quest/items'));
const only = arg('--only', '').split(',').filter(Boolean);
const html = `<!doctype html><script type="importmap">{"imports":{
  "three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"
}}</script><body><script type="module" src="/scene.js"></script>`;

async function save(id, png) {
  const src = sharp(Buffer.from(png.split(',')[1], 'base64'));
  // 立体の縦横比は保ち、四辺に少なくとも8pxの余白を取る
  const image = await src
    .trim({ threshold: 1 })
    .resize(240, 240, {
      fit: 'contain',
      background: '#00000000',
    })
    .png()
    .toBuffer();
  const framed = sharp(image).extend({ top: 8, bottom: 8, left: 8, right: 8, background: '#00000000' });
  const data = await framed.webp({ lossless: true, effort: 5 }).toBuffer();
  let result = data;
  for (const quality of [96, 94, 92, 90, 88]) {
    if (result.length <= 20000) break;
    result = await framed.webp({ lossless: false, quality, effort: 5 }).toBuffer();
  }
  if (result.length > 20000) throw new Error(id + ' が20KBを超えました');
  fs.writeFileSync(path.join(out, id + '.webp'), result);
  console.log(id, result.length);
}

async function render() {
  if (!three || !fs.existsSync(path.join(three, 'build/three.module.js'))) {
    throw new Error('--three に three のフォルダを指定してください');
  }
  const browser = await chromium.launch({
    executablePath: arg('--chromium', undefined),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(e));
    // ローカルのモジュールだけを返す。待ち受けや外部通信は行わない。
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://items.invalid') return route.abort();
      if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
      if (!/^\/[a-zA-Z0-9_./-]+\.js$/.test(url.pathname)) return route.abort();
      const file = url.pathname.startsWith('/three/')
        ? path.join(three, url.pathname.slice(7))
        : path.join(__dirname, url.pathname);
      return route.fulfill({ path: file, contentType: 'text/javascript' });
    });
    await page.goto('https://items.invalid/');
    await page.waitForFunction(() => window.READY);
    const ids = await page.evaluate(() => window.ITEMS);
    fs.mkdirSync(out, { recursive: true });
    for (const id of only.length ? only : ids) {
      if (!ids.includes(id)) throw new Error('未定義の道具 ' + id);
      await save(id, await page.evaluate((id) => window.drawItem({ id }), id));
    }
  } finally {
    await browser.close();
  }
}
render().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
