// bq-bye-train.js(60): 地図の上で終わりの1枚を開き、「修行の場」を押した時の行き先
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, shot }) => {
  await ev(() => BEAT_QUEST_TRIAL_BYE.set(true)); await page.waitForTimeout(900); await page.locator('[data-beat-quest-bye-go="train"]').click({ timeout: 5000 }); await page.waitForTimeout(1500);
  const t = await ev(() => [...document.querySelectorAll('[data-beat-quest],[data-beat-quest-map],[role=dialog]')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 160))); console.log(JSON.stringify(t)); must(t.some((x) => /修行/.test(x)), '修行の場が開く'); await shot('train');
});
