'use strict'

// 読み込み前にこのファイルを require する。hasTouch: true の空のコンテキスト専用。
// 既存の検査が使う初回自動クリックを止め、2回ともタッチ操作に統一。
const path = require('node:path')
const root = process.cwd()
const tool = name => require(path.join(root, 'tools', name))
tool('boot/first-tap').byHand()
const { prepareVeteran } = tool('playbot/lib/seeds')
const { quietBootSeed } = tool('boot/quiet-boot-seed')

function homeReady() {
  const b = document.querySelector('button[aria-label="モンヒロビート"]')
  if (!b || b.disabled || document.querySelector('.mhb,[data-boot-door-opening],#loading')) return false
  const r = b.getBoundingClientRect()
  return r.width && r.height && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) && performance.now()
}

async function boot(page, url) {
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname)) throw Error('手元の配信専用')
  await prepareVeteran({ page, BOT_NAME: '計測' })
  await page.addInitScript(quietBootSeed())
  await page.addInitScript(() => {
    localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1 } }))
    localStorage.setItem('mh_assistant_life_guide_seen_v1', 'true')
    performance.setResourceTimingBufferSize(5000)
  })
  const opts = { timeout: 25000 }
  await page.goto(url, { waitUntil: 'commit', ...opts })
  const first = await page.waitForFunction(() => {
    if (!document.querySelector('.mh-boot-screen.is-door.is-ready .bd-tap:not(.is-off)')) return false
    const x = Math.round(innerWidth / 2), y = Math.round(innerHeight * 0.3)
    const target = document.elementFromPoint(x, y)
    return target?.closest('.mh-boot-screen.is-door') && !target.closest('button') && { x, y, tap: performance.now() }
  }, null, opts)
  const { x, y, tap } = await first.jsonValue()
  await page.touchscreen.tap(x, y)
  const start = await (await page.waitForFunction(() => {
    const b = document.querySelector('.bd-start:not([aria-disabled="true"])')
    if (!b) return false
    const r = b.getBoundingClientRect()
    return r.width && r.height && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) && performance.now()
  }, null, opts)).jsonValue()
  await page.getByRole('button', { name: 'TAP TO START' }).tap(opts)
  const home = await (await page.waitForFunction(homeReady, null, opts)).jsonValue()
  return { tap, start, home }
}

module.exports = boot
module.exports.homeReady = homeReady
