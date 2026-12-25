// 案2の場面で消して撮る物。上と下で、同じ数字や体力が食い違って見えないようにする(KESU=t|w|k か、HIDE に CSS を直に書く)
const T = '[data-beat-quest-band]{display:none!important}'; // t 上の演奏: 敵の体力の札(体力の棒は下の技の場面だけに出す)
module.exports = process.env.HIDE || { t: T,
  // w 下の技: 「成績100%」(叩き終わる前に出てしまう)。防御で受けたダメージの数字は消さない(演奏中の字が「防いでいる100%」から「成績100%」に替わる・社長 r1223-878)
  w: '.mhqs .band small{display:none!important}',
  // k 下の構え・ゲージの画面: 敵の名札と体力・行動の順・次の攻撃・ダメージの見こみ・「○○のターン」の札
  k: '.bqp-plate,.bqp-sub,.bqp-order,.bqp-next,.bqp-pred,.bqv-turn-cue{visibility:hidden!important}' }[process.env.KESU] || '';
