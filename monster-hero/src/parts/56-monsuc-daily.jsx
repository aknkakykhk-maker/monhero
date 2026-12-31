// ===== モンヒロサクセスの「ふだんの出来事・助手の日々」の場面(2027-01-01。どの話も同じ庭に立つだけだったので、話に合う場所・物・しぐさを1話ずつ割り当てる) =====
//   表 MSX_DAY に無い話は、いままでの庭のまま(56-monhero-success-main.jsx の MsxEvent)。計画と残り: docs/progress/monsuc-dekigoto-1231/README.md
//   絵の敷き方・寝姿・立ち位置は 56-monsuc-care.jsx の部品。見せるだけで、台本・効き目・確率・保存には触らない
//   1行 = [場所, 助手の顔, モンスターのしぐさ, 足し, 物]。q … 選ぶ前 / a・b・c … 選んだ後(うまくいった・いかなかったで分ける時は 'a.ok'・'a.ng')/ z … 選択肢の無い話の後
//   場所: rest 夜の寝床・asa 朝の寝床・bed / bedasa 寝床で眠る姿・yard 育成の家の外の夜空・room / roomday 助手の自分の部屋(夜・昼)・rain 雨の中・cup 大会の会場・sick 助手が寝こむ寝床・ほかは番号23の場所の名前
//   助手の顔が空なら助手は出ない。しぐさは MSX_DAY_CSS の .en-mon.<名前>
//   足し: 光 = dim 夜・dawn 明け方・eve 夕方・gloom 雨の日・wet 窓の外の雨 / 演出 = stars・spark・paper・flash / 仲間 = cast:<しぐさ> 話に出る仲間を助手の所に立てる・pair:<しぐさ> 2体・crew:<しぐさ> 編成の仲間を後ろに・kids:<しぐさ> 小さなモンスターたち・kid:<しぐさ> 1体・foe:<しぐさ> 力自慢・big:<しぐさ> 大きなモンスター / arun 助手が走る
//   物: 「名前@置く所[:動き]」。置く所 = mon モンスターの手もと・aid 助手の手もと・cheek モンスターの口の横・mid 2人の間の床・air 空中・side 横に立てる・table 机や台の上・lamps 丘の道に並べる
const MSX_DAY = Object.freeze({
  // 毎日の出来事
  'ev.daily.nut': { q: ['hillroad', 'happy', 'look', '', 'red-berry@mid'], a: ['square', 'happy', 'shy', 'spark'], b: ['hillroad', 'surprise', 'eat', '', 'red-berry@mon:bite'] },
  'ev.daily.rain': { q: ['shed', 'troubled', 'look', 'drops'], a: ['shed', 'normal', 'step', 'drops'], 'b.ok': ['rain', 'excited', 'run', 'drops'], 'b.ng': ['rain', 'surprise', 'slip', 'drops'] },
  'ev.daily.night': { q: ['rest', 'troubled', 'look', 'dim'], a: ['bed', 'normal'], b: ['yard', 'happy', 'look', 'stars'] },
  'ev.daily.kids': { q: ['square', 'excited', 'joy'], a: ['square', 'happy', 'run', 'eve'], b: ['square', 'excited', 'hit', 'spark'] },
  'ev.daily.sweets': { q: ['snackshop', 'excited', 'look', '', 'parfait@table'], a: ['snackshop', 'happy', 'eat', '', 'parfait@mon'], b: ['snackshop', 'wink', 'step'] },
  'ev.daily.book': { q: ['library', 'surprise', 'look', '', 'dusty-book@mon'], a: ['library', 'excited', 'read', 'spark', 'dusty-book@mon'], b: ['library', 'happy', 'joy', '', 'dusty-book@mid'] },
  'ev.daily.chase': { q: ['hillroad', 'happy', 'look', '', 'butterfly@air:flit'], a: ['hillroad', 'excited', 'run', '', 'butterfly@air:fly'], b: ['hillroad', 'normal', 'calm', '', 'butterfly@air:flit'] },
  'ev.daily.juggler': { q: ['square', 'excited', 'look', '', 'juggling-balls@mid:juggle'], a: ['square', 'excited', 'joy', '', 'juggling-balls@mon:juggle'], b: ['square', 'happy', 'calm', '', 'juggling-balls@mid:juggle'] },
  'ev.daily.arm': { q: ['square', '', 'step', 'foe:pose'], 'a.ok': ['square', '', 'push', 'foe:back spark'], 'a.ng': ['square', '', 'tired', 'foe:pose'], b: ['square', 'normal', 'calm'] },
  'ev.daily.dream': { q: ['rest', 'troubled', 'shake', 'dim'], a: ['bed', 'normal'], b: ['bedasa', 'normal'] },
  'ev.daily.picky': { q: ['dining', 'troubled', 'sulk', '', 'meal@table'], a: ['dining', 'normal', 'eat', '', 'meal@mon'], b: ['dining', 'happy', 'joy', '', 'meal@mon'] },
  'ev.daily.find': { q: ['doorstep', 'happy', 'joy', '', '?@mon'], z: ['doorstep', 'happy', 'nuzz', '', '?@mid'] },
  'ev.daily.mirror': { q: ['asa', 'happy', 'pose', '', 'mirror@side'], a: ['asa', 'excited', 'joy', 'spark', 'mirror@side'], b: ['asa', 'normal', 'pose', '', 'mirror@side'] },
  'ev.daily.lost': { q: ['square', 'troubled', 'look', 'kid:shake'], a: ['square', 'excited', 'joy', 'kid:joy'], b: ['square', '', 'calm'] },
  'ev.daily.range': { q: ['square', 'excited', 'step'], a: ['square', 'excited', 'hit'], b: ['square', 'normal', 'step'] },
  'ev.daily.map': { q: ['asa', 'surprise', 'look', '', 'old-map@mid'], z: ['asa', 'excited', 'joy', 'spark', 'old-map@mon'] },
  'ev.daily.gift': { q: ['doorstep', 'crying', 'look', '', 'gift-letter@mid'], z: ['dining', 'happy', 'eat', '', 'meal@mon'] },
  'ev.daily.alone': { q: ['training', 'happy', 'hit'], z: ['training', 'happy', 'hit', 'eve spark'] },
  // 編成の仲間との出来事
  'ev.team.selfdrill': { q: ['training', '', 'look', 'cast:joy'], a: ['training', '', 'hit', 'cast:hit eve'], b: ['bed', 'normal'] },
  'ev.team.senpai': { q: ['training', '', 'look', 'cast:hit'], a: ['training', '', 'look', 'cast:hit spark'], 'b.ok': ['training', '', 'hit', 'cast:hit spark'], 'b.ng': ['training', '', 'tired', 'cast:calm'] },
  'ev.team.fight': { q: ['training', '', 'look', 'pair:glare'], a: ['training', '', 'calm', 'pair:joy'], b: ['training', '', 'hit', 'pair:sulk'] },
  'ev.team.base': { q: ['training', '', 'look', 'cast:hit eve'], a: ['training', '', 'joy', 'cast:joy eve'], b: ['training', '', 'calm', 'cast:bow eve'] },
  'ev.team.friend': { q: ['square', '', 'look', 'cast:bow'], a: ['square', '', 'joy', 'cast:joy'] },
  'ev.team.kin': { q: ['training', '', 'look', 'cast:joy', '?@mid'], a: ['training', '', 'joy', 'cast:calm', '?@mon'], b: ['training', '', 'hit', 'cast:hit'] },
  'ev.team.typeskill': { q: ['training', '', 'look', 'cast:hit'], a: ['training', '', 'hit', 'cast:hit spark'] },
  'ev.team.sync': { q: ['training', '', 'look', 'pair:dance'], z: ['training', '', 'dance', 'pair:dance spark'] },
  'ev.team.tagwake': { q: ['training', '', 'calm', 'cast:calm'], z: ['training', '', 'pose', 'cast:pose spark'] },
  // 自分の出来事・期の目標
  'ev.self.peakin': { q: ['training', 'excited', 'pose', 'spark'], z: ['training', 'excited', 'hit', 'spark'] },
  'ev.self.peakout': { q: ['training', 'normal', 'calm'], a: ['asa', 'happy', 'joy'], b: ['training', 'troubled', 'hit', 'swt'] },
  'ev.self.slump': { q: ['training', 'troubled', 'sad'], a: ['square', 'happy', 'joy', 'eve'], b: ['training', 'normal', 'hit'] },
  'ev.self.favtrain': { q: ['training', 'surprise', 'joy'], z: ['training', 'excited', 'hit', 'spark'] },
  'ev.self.selfish': { q: ['training', 'troubled', 'sulk'], a: ['play', 'happy', 'joy'], b: ['training', 'angry', 'sad'] },
  'ev.self.anniv': { q: ['dining', 'happy', 'joy', '', 'anniversary-cake@table'], z: ['dining', 'excited', 'joy', 'paper', 'anniversary-cake@table'] },
  'ev.self.clingy': { q: ['asa', 'happy', 'nuzz'], a: ['asa', 'excited', 'nuzz'] },
  'ev.goal.pick': { q: ['dining', 'normal', 'look'], a: ['cup', 'excited', 'pose', 'spark'], b: ['training', 'excited', 'hit'], c: ['square', 'happy', 'joy', 'crew:joy'] },
  'ev.goal.done': { q: ['doorstep', 'excited', 'joy', 'paper', 'gift-letter@mid'] },
  'ev.goal.miss': { q: ['doorstep', 'troubled', 'sad'] },
  'ev.small.nut': { q: ['square', 'surprise', 'look', '', 'strange-berry@mid'], ok: ['square', 'excited', 'pose', 'spark'], ng: ['square', 'troubled', 'tired'], b: ['square', 'normal', 'calm'] },
  // 体のこと・大会のまわり
  'ev.body.injury': { q: ['asa', 'troubled', 'tired'], a: ['bedasa', 'normal'], b: ['training', 'troubled', 'step'] },
  'ev.body.runaway': { q: ['asa', 'troubled', 'sad', '', 'meal@mid'], a: ['hillroad', 'excited', 'joy'], b: ['asa', 'normal', 'calm'] },
  'ev.body.healed': { q: ['play', 'excited', 'joy'], z: ['play', 'happy', 'nuzz'] },
  'ev.body.home': { q: ['doorstep', 'crying', 'sad'], a: ['doorstep', 'happy', 'nuzz'], b: ['doorstep', 'angry', 'sad'] },
  'ev.cup.eve': { q: ['rest', 'normal', 'pace', 'dim'], a: ['bed', 'normal'], b: ['rest', 'excited', 'read', 'dim', 'research-notes@mon'] },
  'ev.cup.interview': { q: ['cup', 'excited', 'joy', 'flash', 'microphone@cheek'], a: ['cup', 'excited', 'pose', 'paper', 'microphone@cheek'], b: ['cup', 'happy', 'shy', '', 'microphone@cheek'] },
  'ev.cup.after': { q: ['hillroad', 'troubled', 'sad', 'eve'], a: ['hillroad', 'happy', 'step', 'eve'], b: ['hillroad', 'normal', 'read', 'eve', 'research-notes@mon'] },
  // 助手の日々
  'scn.mua.uq.photo': { q: ['training', 'excited', 'look'], a: ['training', 'happy', 'nuzz', 'flash'], b: ['training', 'surprise', 'run', 'flash'] },
  'scn.mua.uq.snack': { q: ['kitchen', 'troubled', 'look', '', 'burnt-cookies@aid'], a: ['kitchen', 'excited', 'eat', '', 'burnt-cookies@mon'], b: ['kitchen', 'wink', 'joy', 'spark', 'burnt-cookies@mid'] },
  'scn.mua.uq.call': { q: ['rest', '', 'look', 'dim'], a: ['rest', '', 'joy', 'dim'], b: ['bed', ''] },
  'scn.mua.uq.uchiwa': { q: ['roomday', 'excited', 'look', '', 'cheer-fan@mid'], a: ['roomday', 'excited', 'joy', 'spark', 'cheer-fan@aid:wave'], b: ['training', '', 'hit'] },
  'scn.atsu.uq.morning': { q: ['hillroad', 'happy', 'look', 'dawn arun'], a: ['hillroad', 'excited', 'run', 'dawn arun'], b: ['bedasa', 'normal'] },
  'scn.atsu.uq.kohai': { q: ['training', 'troubled', 'look', 'kids:joy'], a: ['training', 'excited', 'run', 'kids:run'], b: ['training', 'wink', 'hit', 'kids:joy'] },
  'scn.atsu.uq.notes': { q: ['room', 'normal', 'calm', '', 'research-notes@mid'], a: ['room', 'excited', 'look', '', 'research-notes@mid'], b: ['room', 'happy', 'calm', '', 'research-notes@mid'] },
  'scn.atsu.uq.towel': { q: ['roomday', 'surprise', 'look', '', 'old-towel@mid'], a: ['roomday', 'happy', 'calm', '', 'old-towel@mid'], b: ['roomday', 'excited', 'nuzz', 'spark', 'old-towel@mid'] },
  'scn.kiki.uq.firewood': { q: ['doorstep', 'normal', 'look', '', 'firewood@mid'], a: ['doorstep', 'excited', 'hit', 'spark', 'firewood@mid'], b: ['doorstep', 'happy', 'step', '', 'firewood@mon'] },
  'scn.kiki.uq.armwrestle': { q: ['square', 'normal', 'look'], a: ['square', 'excited', 'joy', 'paper'], b: ['square', '', 'push', 'foe:back spark'] },
  'scn.kiki.uq.library': { q: ['library', 'normal', 'look', 'gloom wet', 'dusty-book@aid'], a: ['library', 'happy', 'read', 'gloom wet', 'dusty-book@mid'], b: ['hillroad', 'excited', 'run', 'arun'] },
  'scn.kiki.uq.rock': { q: ['hillroad', 'normal', 'look', 'dim'], a: ['hillroad', 'excited', 'hit', 'dawn spark'], b: ['hillroad', 'happy', 'calm', 'dawn'] },
  'scn.sorashido.uq.hanko': { q: ['training', 'troubled', 'look', 'kid:run', 'paw-stamp@aid'], a: ['training', 'happy', 'calm', 'eve', 'paw-stamp@mid'], b: ['hillroad', 'excited', 'joy', 'kid:joy', 'paw-stamp@mon'] },
  'scn.sorashido.uq.sanshin': { q: ['training', 'surprise', 'dance', 'crew:dance', 'sanshin@aid:wave'], a: ['training', 'excited', 'dance', 'crew:dance', 'sanshin@aid:wave'], b: ['training', 'excited', 'step', 'crew:step', 'sanshin@aid:wave'] },
  'scn.sorashido.uq.keisan': { q: ['room', 'troubled', 'look'], a: ['room', 'happy', 'joy'], b: ['bed', 'happy'] },
  'scn.sorashido.uq.arashi': { q: ['training', 'surprise', 'look', 'gloom crew:joy'], a: ['training', 'crying', 'joy', 'eve crew:joy'], b: ['training', 'excited', 'joy', 'crew:joy'] },
  'scn.kyuko.uq.sante': { q: ['square', 'normal', 'look'], a: ['square', 'excited', 'joy', 'paper'], b: ['square', 'happy', 'read'] },
  'scn.kyuko.uq.janken': { q: ['hillroad', 'angry', 'joy'], a: ['hillroad', 'happy', 'joy', 'spark'], b: ['hillroad', 'normal', 'look'] },
  'scn.kyuko.uq.hazushita': { q: ['square', 'troubled', 'look'], a: ['training', 'crying', 'nuzz', 'big'], b: ['dining', 'crying', 'look'] },
  'scn.kyuko.uq.hana': { q: ['doorstep', 'surprise', 'nuzz', 'gloom', 'umbrella@mid'], a: ['hillroad', 'happy', 'step'], b: ['dining', 'happy', 'joy'] },
  'scn.erubin.uq.kasa': { q: ['shed', 'happy', 'look', 'drops kid:calm', 'umbrella@kid'], a: ['shed', 'happy', 'nuzz', 'drops'], b: ['kitchen', 'surprise', 'nuzz', 'gloom wet'] },
  'scn.erubin.uq.kenka': { q: ['kitchen', 'normal', 'look', 'crew:sulk'], a: ['kitchen', 'happy', 'joy', 'crew:joy'], b: ['kitchen', 'happy', 'joy', 'crew:step'] },
  'scn.erubin.uq.netsu': { q: ['kitchen', 'troubled', 'look', 'crew:calm fever'], a: ['sick', '', 'nuzz', 'fever'], b: ['kitchen', 'crying', 'joy', 'crew:joy'] },
  'scn.erubin.uq.akari': { q: ['hillroad', 'surprise', 'look', 'dim', 'lantern@lamps'], a: ['hillroad', 'happy', 'joy', 'dim', 'lantern@lamps lantern@mon'], b: ['hillroad', 'happy', 'calm', 'dim', 'lantern@lamps'] },
});
// 場所の絵: [絵, fx, fy, 寄り, 縦横の比]。fx・fy … 見せたい所(0〜1)。床が広く空かないよう、奥と手前の境が人の腰の高さに来る所を選ぶ
const MSX_DAY_PIC = Object.freeze({
  square: { tate: ['images/success/daily/places/square-tate.webp', 0.5, 0.36, 1.12], yoko: ['images/success/daily/places/square-yoko.webp', 0.3, 0.42, 1.1] },
  training: { tate: ['images/success/daily/places/training-tate.webp', 0.55, 0.36, 1.15], yoko: ['images/success/daily/places/training-yoko.webp', 0.76, 0.4, 1.15] },
  shed: { tate: ['images/success/daily/places/shed-tate.webp', 0.5, 0.42, 1.05], yoko: ['images/success/daily/places/shed-yoko.webp', 0.35, 0.5, 1.05] },
  snackshop: { tate: ['images/success/daily/places/snackshop-tate.webp', 0.5, 0.35, 1.05], yoko: ['images/success/daily/places/snackshop-yoko.webp', 0.5, 0.45, 1.1] },
  library: { tate: ['images/success/daily/places/library-tate.webp', 0.5, 0.36, 1.12], yoko: ['images/success/daily/places/library-yoko.webp', 0.78, 0.45, 1.15] },
  hillroad: { tate: ['images/success/daily/places/hillroad-tate.webp', 0.5, 0.36, 1.12], yoko: ['images/success/daily/places/hillroad-yoko.webp', 0.42, 0.42, 1.1] },
  doorstep: { tate: ['images/success/daily/places/doorstep-tate.webp', 0.5, 0.36, 1.05], yoko: ['images/success/daily/places/doorstep-yoko.webp', 0.5, 0.45, 1.1] },
  dining: { tate: ['images/success/daily/places/dining-tate.webp', 0.55, 0.38, 1.1], yoko: ['images/success/daily/places/dining-yoko.webp', 0.52, 0.46, 1.1] },
  kitchen: { tate: ['images/success/daily/places/kitchen-tate.webp', 0.5, 0.38, 1.1], yoko: ['images/success/daily/places/kitchen-yoko.webp', 0.4, 0.46, 1.1] },
  rain: { tate: ['images/success/daily/places/shed-tate.webp', 0.68, 0.33, 1.5], yoko: ['images/success/daily/places/shed-yoko.webp', 0.6, 0.36, 1.5] },
});
const MSX_DAY_PROP = Object.freeze({
  'anniversary-cake': 'images/success/daily/props/anniversary-cake.webp', 'burnt-cookies': 'images/success/daily/props/burnt-cookies.webp', 'butterfly': 'images/success/daily/props/butterfly.webp',
  'cheer-fan': 'images/success/daily/props/cheer-fan.webp', 'dusty-book': 'images/success/daily/props/dusty-book.webp', 'firewood': 'images/success/daily/props/firewood.webp',
  'gift-letter': 'images/success/daily/props/gift-letter.webp', 'juggling-balls': 'images/success/daily/props/juggling-balls.webp', 'lantern': 'images/success/daily/props/lantern.webp',
  'meal': 'images/success/daily/props/meal.webp', 'microphone': 'images/success/daily/props/microphone.webp', 'mirror': 'images/success/daily/props/mirror.webp',
  'old-map': 'images/success/daily/props/old-map.webp', 'old-towel': 'images/success/daily/props/old-towel.webp', 'parfait': 'images/success/daily/props/parfait.webp',
  'paw-stamp': 'images/success/daily/props/paw-stamp.webp', 'red-berry': 'images/success/daily/props/red-berry.webp', 'research-notes': 'images/success/daily/props/research-notes.webp',
  'sanshin': 'images/success/daily/props/sanshin.webp', 'strange-berry': 'images/success/daily/props/strange-berry.webp', 'umbrella': 'images/success/daily/props/umbrella.webp',
});
const msxDayPic = (at, wide, s) => {
  const w = wide ? 'yoko' : 'tate', n = MSX_DAY_PIC[at];
  if (n) return n[w];
  if (at === 'yard') return [msxHomeBg('night', s.turn), 0.62, 0.36, 1, 936 / 1176];
  if (at === 'cup') return ['images/success/venues/cup.webp', 0.5, 0.42, 1.12, 900 / 1500];
  if (at === 'room' || at === 'roomday') return [`images/life-room/${s.aid}-${w}-${at === 'room' ? 'night' : 'day'}.webp`, wide ? 0.4 : 0.42, wide ? 0.5 : 0.42, 1.05, wide ? 1000 / 562 : 640 / 944];
  return null; // 寝床・遊び場は 56-monsuc-care.jsx の表
};
const msxDayOf = (id, c) => { const d = typeof MsxCarePic === 'function' && MSX_DAY[id]; return d ? (c == null ? d.q : d[c] || d[String(c).split('.')[0]] || d.z || d.q) : null; };
// 選んだ答え(a・b.ok など)は、結果の台本の名前「話の id.b.ok」から分かる(保存に項目を足さない)
//   結果の名前は [「話.b」, 「話.b.ng」] の順で入る。成功・失敗まで分かる後ろの名前を先に見る
const msxDayPick = (id, scenes) => (scenes || []).map((x) => (typeof x === 'string' && x.startsWith(`${id}.`) ? x.slice(id.length + 1) : '')).reverse().find((x) => /^([a-c]|ok|ng)(\.|$)/.test(x)) || 'z';
const msxDayKin = (list, not) => list.filter((k) => k !== not && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[k]); // 話にだけ出るモンスター(育てているモンスターと同じ種族は避ける)
const MSX_DAY_LAMPS = Object.freeze([[[88, 47, 15], [14, 45.5, 13], [64, 41.5, 8.5], [55, 36.5, 6], [43, 33.5, 4.5]], [[66, 56, 7], [22, 55, 6], [52, 50, 4], [40, 45, 3], [35, 42, 2.2]]]);
const MSX_DAY_TABLE = Object.freeze({ dining: [[49, 42.5, 21], [50, 50.5, 9]], snackshop: [[45, 44.5, 15], [52, 54, 6.5]] }); // 机や台の上に物を置く所(絵の %)[横, 物の下, 幅]
// 雨の日の窓: ガラスの所だけに、くもり空と雨の筋を描く(枠・カーテン・花・蛇口にはかけない)。[左, 上, 幅, 高さ](絵の %), 数える大きさ, ガラスの形
const MSX_DAY_GLASS = Object.freeze({
  library: { tate: [60, 0, 40, 40, 420, 900, 'M228 200V335L124 345V320L135 275 160 235 195 208ZM248 200L290 208 325 235 340 275 347 328 248 335ZM124 362L228 358V480L124 485ZM248 357L350 350 358 395V478L248 480ZM124 502L228 498V570L124 575ZM248 498L360 495V572H248ZM216 592H228V700H208L215 660ZM248 590H360V700L248 703Z'], yoko: [78, 0, 22, 50, 420, 440, 'M208 78V152L115 158 118 135 135 105 165 86ZM224 78L265 85 290 100 308 125 318 148 224 152ZM115 172L208 168V238L115 240ZM224 167L320 163 332 200V236L224 238ZM115 255L208 250V345H180V310L150 284H115ZM224 252L332 250V345H224Z'] },
  kitchen: { tate: [60, 0, 40, 40, 420, 900, 'M194 228V340H80L82 305 100 270 130 243 160 231ZM210 228L245 232 280 248 303 270 318 310 320 338H210ZM83 360H194V462H83ZM210 360H322V460H210ZM83 480H194V545H83ZM210 478H322V545H210ZM83 562H194V638H165L146 652H83ZM210 562H322V653H210Z'], yoko: [60, 0, 40, 50, 760, 440, 'M338 104V172H168L180 150 215 125 270 108ZM358 104L425 108 480 125 515 148 527 170 358 172ZM170 186H338V248H170ZM358 186H527V248H358ZM170 265H338V298L302 312 295 325H170ZM358 265H527V325H358Z'] },
});
const MsxDayGlass = ({ at, way }) => {
  const g = MSX_DAY_GLASS[at] && MSX_DAY_GLASS[at][way]; if (!g) return null; const [x, y, w, h, W, H, d] = g, id = `mdg-${at}-${way}`;
  return <svg className="gl" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}>
    <defs><clipPath id={id}><path d={d}/></clipPath><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4d5c78" stopOpacity=".96"/><stop offset=".5" stopColor="#66758c" stopOpacity=".84"/><stop offset="1" stopColor="#3f5260" stopOpacity=".7"/></linearGradient>
      <pattern id={`${id}r`} width="46" height="90" patternUnits="userSpaceOnUse"><path d="M12 4l-6 30M36 26l-6 30M22 56l-6 28" stroke="#e6f0ff" strokeWidth="2.4" strokeLinecap="round" opacity=".8"/></pattern></defs>
    <g clipPath={`url(#${id})`}><rect width={W} height={H} fill={`url(#${id}s)`}/><rect className="rn" y="-90" width={W} height={H + 90} fill={`url(#${id}r)`}/></g>
  </svg>;
};
// 編成に同じ名前のモンスターが2体いる時・育てているモンスターと同じ名前の時は、文の中で見分けられる呼び方にする
//   名前の無い編成は、芯が種類の内部の名前(Tiger など)を入れる。画面にはその種類の日本語の名前(ライガー)で出す
const msxDayCheer = (view, mon, team) => { const nm = (i, n) => { const m = Array.isArray(team) && Number.isInteger(i) ? team[i] : null; return m && m.name === m.species ? msxMonName(m.species) : n; }, a = view && nm(view.cheer, view.cheerName), b = view && nm(view.cheer2, view.cheer2Name); return { cheer: a && a === mon ? `仲間の${a}` : a, cheer2: b && b === a ? `もう1体の${b}` : b && b === mon ? `仲間の${b}` : b }; };
function MsxDayStage({ run, id, c, view, ico }) {
  const s = run.s, d = msxDayOf(id, c) || MSX_DAY[id].q, [at, face, pose, more = '', things = ''] = d, calm = typeof msxFxCalm === 'function' && msxFxCalm();
  const lie = at === 'bed' || at === 'bedasa', sick = at === 'sick', bed = lie || sick, tags = more.split(' ').filter(Boolean), has = (k) => tags.includes(k), arg = (k) => { const t = tags.find((x) => x.startsWith(`${k}:`)); return t ? t.slice(k.length + 1) : ''; };
  const root = useRef(null), [box, setBox] = useState(null);
  // 吹き出しの上に人が立つ高さを測る(台詞の長さで変わる)
  React.useLayoutEffect(() => {
    const e = root.current, t = e && e.parentElement.querySelector(':scope>.v-talk'); if (!e) return undefined;
    const fit = () => { const w = e.clientWidth, h = e.clientHeight, up = Math.max(60, h - (t ? t.offsetHeight + 8 : 0)); if (w && h) setBox((b) => (b && b.w === w && b.h === h && b.up === up ? b : { w, h, up })); };
    fit(); if (typeof ResizeObserver !== 'function') return undefined; const ob = new ResizeObserver(fit); ob.observe(e); if (t) ob.observe(t); return () => ob.disconnect();
  }, []);
  const wide = !!box && msxCareWide(box);
  // 選んだ後の場所の絵を先に読んでおく(押した瞬間に背景が抜けない)
  useEffect(() => { if (!box || typeof Image !== 'function') return; Object.values(MSX_DAY[id]).forEach((x) => { const p = msxDayPic(x[0], wide, s); if (p) { const i = new Image(); i.src = p[0]; } }); }, [id, wide, !box]);
  const art = <MscMyMon sp={s.species} colors={run.colors}/>, fh = box ? Math.max(box.up, 190) : 0; // 背の低い画面では、足もとを吹き出しに隠して顔を見せる
  const mate = (m, cls, p, key) => (m ? <div key={key} className={`en-mon ${cls} ${p || 'calm'}`}><i className="sd"/><div className="b" style={msxCareStand(m.species)}><MscMyMon sp={m.species} colors={m.colors}/></div></div> : null);
  const team = Array.isArray(s.team) ? s.team : [], lone = (k) => ({ species: k }), cast = view && team[view.cheer], cast2 = view && team[view.cheer2];
  const small = msxDayKin(['Mocchi', 'Suezo', 'Plant', 'Ham'], s.species), large = msxDayKin(['Golem', 'Tiger'], s.species)[0];
  const crew = arg('crew') ? team.filter(Boolean).slice(0, 2) : [];
  const props = things.split(' ').filter(Boolean).map((x) => { const m = /^([^@]+)@(\w+)(?::(\w+))?$/.exec(x); return m ? { n: m[1], w: m[2], a: m[3] || '' } : null; }).filter(Boolean);
  const pic = (n) => MSX_DAY_PROP[n];
  const thing = (p, i) => (p.n === '?' ? (ico ? <div key={i} className={`dp w-${p.w} ${p.a}`}>{ico}</div> : null) : p.a === 'juggle' ? <div key={i} className="dp w-top juggle">{['r', 'y', 'b'].map((k) => <img key={k} className={k} src={pic(p.n)} alt="" draggable={false}/>)}</div> : <div key={i} className={`dp w-${p.w} ${p.a}`}><img src={pic(p.n)} alt="" draggable={false}/></div>);
  const lamps = (way) => (props.some((p) => p.w === 'lamps') ? MSX_DAY_LAMPS[way === 'yoko' ? 1 : 0].map(([x, y, z], i) => <div key={i} className="lamp" style={{ left: `${x}%`, top: `${y}%`, width: `${z}%`, animationDelay: `${i * -0.7}s` }}><img src={pic('lantern')} alt=""/></div>) : null);
  const desk = (way) => { const t = MSX_DAY_TABLE[at] && MSX_DAY_TABLE[at][way === 'yoko' ? 1 : 0]; return t ? props.filter((p) => p.w === 'table').map((p) => <img key={p.n} className="dt" src={pic(p.n)} alt="" draggable={false} style={{ left: `${t[0]}%`, top: `${t[1]}%`, width: `${t[2]}%` }}/>) : null; };
  const who = face ? <MsxEnAid key={`${at}${face}`} aid={s.aid} face={face} how={has('arun') ? 'run' : face === 'excited' ? 'hop' : 'stand'}/> : null;
  const fx = calm || typeof MsxEnFx !== 'function' ? null : has('stars') ? [[200, 'spark', 0.3, 0.2, 14], [1100, 'spark', 0.62, 0.12, 10], [2000, 'spark', 0.44, 0.24, 12]] : has('paper') ? [[200, 'paper', 0.12, 0.5, 40], [200, 'paper', 0.88, 0.5, 40], [900, 'paper', 0.5, 0.4, 30]] : has('spark') ? [[250, 'spark', 0.68, 0.36, 26], [1000, 'spark', 0.8, 0.26, 14]] : null;
  const own = msxDayPic(at, wide, s), light = ['dim', 'dawn', 'eve', 'gloom'].filter(has).join(' ');
  const solo = !face && !cast && !arg('foe') && !arg('pair') && !sick;
  return (
    <div ref={root} className={`care day at-${lie ? 'bed' : at} on${calm ? ' calm' : ''}${solo ? ' solo' : ''}${box && box.up < 175 ? ' short' : ''} ${light}${has('fever') ? ' fever' : ''}${arg('pair') && cast2 ? ' three' : ''}`} style={box ? msxCarePos({ w: box.w, h: fh }, s.species, false) : undefined} data-msx-day={id} data-msx-day-at={at}><style>{MSX_EN_CSS}{MSX_CARE_CSS}{MSX_DAY_CSS}</style>
      <MsxCarePic key={at} k={bed ? (at === 'bedasa' || sick ? 'asa' : 'rest') : at} own={own} box={box} mid={box ? Math.max(box.up, bed ? 110 : 150) * 0.56 : 0} near={bed}>{lie ? (way, w, h) => <MsxCareSleeper sp={s.species} art={art} way={way} w={w} h={h}/> : sick ? (way, w, h) => <MsxCareSleeper sp="" head={MSX_DAY_SICK} art={<img src={msxEnBody(s.aid, 'crying')} alt=""/>} way={way} w={w} h={h} quiet/> : (way) => <>{light && !own ? null : light ? <i className="tint"/> : null}{has('wet') ? <MsxDayGlass at={at} way={way}/> : null}{light === 'dawn' || light === 'eve' ? <i className="sky"/> : null}{lamps(way)}{desk(way)}</>}</MsxCarePic>
      {(has('dim') && !own) || at === 'bed' ? <i className="dk"/> : null}{has('drops') && !calm && at !== 'shed' ? <i className="drops"/> : null}
      <div className="figs" style={{ height: fh }}>
        {has('drops') && !calm && at === 'shed' ? <div className="eave"><i className="drops"/></div> : null}
        {crew.map((m, i) => mate(m, `crew c${i}`, arg('crew'), `c${i}`))}
        {arg('pair') ? <>{mate(cast, 'pr p0', arg('pair'), 'p0')}{mate(cast2, 'pr p1', arg('pair'), 'p1')}</> : arg('cast') ? mate(cast, 'cast', arg('cast'), 'cast') : null}
        {arg('foe') && large ? mate(lone(large), 'foe', arg('foe'), 'foe') : null}
        {who}{lie ? null : has('big') && large ? <>{mate(lone(large), 'big', 'nuzz', 'big')}</> : <div key={`${at}${pose}`} className={`en-mon me ${pose}`}><i className="sd"/><div className="b" style={msxCareStand(s.species)}>{art}</div>{pose === 'tired' || pose === 'shake' || pose === 'slip' || has('swt') ? <u className="swt a"/> : null}</div>}
        {arg('kids') ? small.slice(0, 3).map((k, i) => mate(lone(k), `kid k${i}`, arg('kids'), `k${i}`)) : arg('kid') ? mate(lone(small[0]), 'kid k1', arg('kid'), 'k1') : null}
        {props.filter((p) => p.w !== 'table' && p.w !== 'lamps').map(thing)}
      </div>
      {has('flash') && !calm ? <i className="fl"/> : null}{fx ? <MsxEnFx key={`fx${c}`} bursts={fx}/> : null}
    </div>
  );
}
const MSX_DAY_SICK = Object.freeze([0.48, 0.158, 0.3]); // 寝こんだ助手の頭(布団のふちを鼻の下に置く)
const MSX_DAY_CSS = `
.care.day .figs{position:absolute;left:0;right:0;top:0;z-index:3}.care.day .dk{z-index:2;opacity:.62;animation:none}.care.day.at-bed .dk{opacity:.8}
.care.day.on .zs{display:block}.care.day.at-bed .en-aid{left:var(--rx)}
.care.day .en-mon{height:54%}.care.day.solo .en-mon{left:50%;height:60%}
.care.day .en-mon.look .b{animation:dyLook 3.4s ease-in-out infinite}@keyframes dyLook{0%,100%{transform:none}30%,70%{transform:rotate(-5deg) translateY(-1.5%)}}
.care.day .en-mon.shake .b{animation:dyShake .16s linear 9 alternate,enTired 2.1s ease-in-out 1.5s infinite}@keyframes dyShake{from{transform:translateX(-2%) translateY(-5%)}to{transform:translateX(2%) translateY(-5%)}}
.care.day .en-mon.pace{animation:dyPace 4.4s ease-in-out infinite}.care.day .en-mon.pace .b{animation:dyStep .55s ease-in-out infinite}@keyframes dyPace{0%,100%{margin-left:7%}50%{margin-left:-9%}}@keyframes dyStep{0%,100%{transform:rotate(-2.5deg)}25%,75%{transform:translateY(-2.5%)}50%{transform:rotate(2.5deg)}}
.care.day .en-mon.nuzz{left:calc(var(--ax) + var(--u,3.7px)*31)}.care.day .en-mon.nuzz .b{animation:dyNuzz 1.5s ease-in-out infinite}@keyframes dyNuzz{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(-8deg) translateX(-3%) scale(1.02,.98)}}
.care.day .en-mon.pose .b{animation:dyPose 3.2s cubic-bezier(.3,1.4,.5,1) infinite}@keyframes dyPose{0%,18%{transform:none}24%,46%{transform:rotate(-9deg) scale(1.05)}52%,60%{transform:none}66%,90%{transform:rotate(9deg) translateY(-4%) scale(1.05)}100%{transform:none}}
.care.day.short .en-aid{left:55%;height:88%}.care.day.short.at-bed .en-aid{left:84%}.care.day.short .en-mon,.care.day.short .en-mon.nuzz{left:80%;height:78%;bottom:3%}.care.day.short.solo .en-mon{left:72%;height:96%}
.care.day.short .en-mon.cast,.care.day.short .en-mon.foe{left:46%!important;height:80%}.care.day.short .en-mon.cast~.en-mon.me,.care.day.short .en-mon.foe~.en-mon.me{left:82%}.care.day.short.three .en-mon.pr{height:62%;bottom:26%}.care.day.short.three .en-mon.p0{left:48%}.care.day.short.three .en-mon.p1{left:90%}.care.day.short.three .en-mon.me{left:70%;height:72%}.care.day.short .en-mon.crew{height:52%;bottom:36%}.care.day.short .en-mon.crew.c0{left:32%}.care.day.short .en-mon.kid{height:44%;bottom:34%;z-index:2}.care.day.short .en-mon.k1{left:34%}
.care.day.calm .en-mon.pace{margin-left:0}.care.day.calm .en-mon.run{margin-left:0}
/* 話の仲間(cast … 助手の所に立つ・pr … 2体・crew … 後ろ・kid … 小さい・foe / big … 大きい) */
.care.day .en-mon.cast{left:calc(var(--ax) + var(--u,3.7px)*5);height:52%}.care.day .en-mon.cast~.en-mon.me{left:calc(var(--mx) + var(--u,3.7px)*2)}.care.day .en-mon.foe{left:calc(var(--ax) + var(--u,3.7px)*8);height:58%}.care.day .en-mon.foe~.en-mon.me{left:calc(var(--mx) + var(--u,3.7px)*2)}.care.day .en-mon.me.slip{left:calc(var(--mx) - var(--u,3.7px)*9)}
.care.day .en-mon.big{height:66%}.care.day .en-mon.crew{z-index:1;height:36%;bottom:24%}.care.day .en-mon.crew.c0{left:47%}.care.day .en-mon.crew.c1{left:87%}
.care.day.three .en-mon.pr{height:44%;bottom:16%;z-index:2}.care.day.three .en-mon.p0{left:22%}.care.day.three .en-mon.p1{left:78%}.care.day.three .en-mon.me{left:50%;height:48%;bottom:2%}
.care.day .en-mon.kid{height:27%;bottom:1%;z-index:5}.care.day .en-mon.k0{left:14%}.care.day .en-mon.k1{left:46%}.care.day .en-mon.k2{left:87%}
/* しぐさ */
.care.day .en-mon.run{animation:dyRun 2.6s ease-in-out infinite}.care.day .en-mon.run .b{animation:dyStep .34s ease-in-out infinite}@keyframes dyRun{0%,100%{margin-left:4%}50%{margin-left:-15%}}.care.day .en-aid.run img{animation:dyStep .5s ease-in-out infinite;transform-origin:50% 100%}
.care.day .en-mon.kid.run{animation-name:dyKid;animation-duration:1.9s}@keyframes dyKid{0%,100%{margin-left:5%}50%{margin-left:-3%}}.care.day .en-mon.kid.k1.run{animation-delay:-.7s}.care.day .en-mon.kid.k2.run{animation-delay:-1.3s}.care.day .en-mon.kid.joy .b,.care.day .en-mon.crew.joy .b{animation-delay:.2s}.care.day .en-mon.k1.joy .b,.care.day .en-mon.c1.joy .b{animation-delay:.55s}
.care.day .en-mon.step .b{animation:dySt2 2.2s ease-in-out infinite}@keyframes dySt2{0%,12%,100%{transform:none}30%,46%{transform:translateX(-9%) rotate(-5deg) scale(1.03)}64%,80%{transform:translateX(6%) rotate(3deg)}}
.care.day .en-mon.hit .b{animation:dyHit 1.5s cubic-bezier(.3,.1,.3,1) infinite}@keyframes dyHit{0%,30%,100%{transform:none}14%{transform:translateX(5%) rotate(6deg) scale(1.03,.95)}40%{transform:translateX(6%) rotate(8deg) scale(1.04,.93)}50%{transform:translateX(-13%) rotate(-12deg) scale(1.04)}60%{transform:translateX(-11%) rotate(-10deg)}80%{transform:none}}.care.day .en-mon.cast.hit .b,.care.day .en-mon.p0 .b,.care.day .en-mon.foe .b{transform-box:border-box}
.care.day .en-mon.cast.hit .b{animation-name:dyHit2}@keyframes dyHit2{0%,30%,100%{transform:none}40%{transform:translateX(-6%) rotate(-8deg) scale(1.04,.93)}50%{transform:translateX(13%) rotate(12deg) scale(1.04)}60%{transform:translateX(11%) rotate(10deg)}80%{transform:none}}
.care.day .en-mon.push .b{animation:dyPush 1.1s ease-in-out infinite}@keyframes dyPush{0%,100%{transform:translateX(-9%) rotate(-11deg)}50%{transform:translateX(-13%) rotate(-15deg) scale(1.03,.97)}}.care.day .en-mon.back .b{animation:dyBack 1.1s ease-in-out infinite}@keyframes dyBack{0%,100%{transform:rotate(-7deg)}50%{transform:translateX(-2%) rotate(-11deg)}}
.care.day .en-mon.eat .b{animation:dyEat .9s ease-in-out infinite}@keyframes dyEat{0%,100%{transform:none}35%{transform:rotate(-5deg) scale(1.03,.95)}55%{transform:rotate(-3deg) scale(.98,1.03)}75%{transform:rotate(-5deg) scale(1.03,.95)}}
.care.day .en-mon.read .b{animation:dyRead 3s ease-in-out infinite}@keyframes dyRead{0%,100%{transform:rotate(-4deg)}45%{transform:rotate(-6deg) translateY(1%)}60%{transform:rotate(3deg)}75%{transform:rotate(-4deg)}}
.care.day .en-mon.sad .b{animation:dySad 3.2s ease-in-out infinite}@keyframes dySad{0%,100%{transform:rotate(-5deg) scale(1.03,.92)}50%{transform:rotate(-7deg) scale(1.04,.9)}}
.care.day .en-mon.sulk .b{animation:dySulk 2.8s ease-in-out infinite}@keyframes dySulk{0%,100%{transform:translateX(2%) rotate(8deg) scaleX(-.9)}50%{transform:translateX(3%) rotate(11deg) scaleX(-.9)}}.care.day .en-mon.p0.sulk .b,.care.day .en-mon.c0.sulk .b{animation-name:dySulk2}@keyframes dySulk2{0%,100%{transform:translateX(-1%) rotate(-7deg) scaleX(.9)}50%{transform:translateX(-2%) rotate(-10deg) scaleX(.9)}}
.care.day .en-mon.glare .b{animation:dyGl .5s ease-in-out infinite}.care.day .en-mon.p0.glare .b{--g:9deg}.care.day .en-mon.p1.glare .b{--g:-9deg}@keyframes dyGl{0%,100%{transform:rotate(var(--g,0deg))}50%{transform:rotate(calc(var(--g,0deg)*1.35)) scale(1.02,.98)}}
.care.day .en-mon.shy .b{animation:dyShy 2.4s ease-in-out infinite}@keyframes dyShy{0%,100%{transform:rotate(5deg) scale(1,.97)}30%{transform:rotate(-3deg)}50%{transform:rotate(6deg) scale(1.02,.95)}}
.care.day .en-mon.bow .b{animation:dyBow 2.6s ease-in-out infinite}@keyframes dyBow{0%,20%,72%,100%{transform:none}36%,56%{transform:rotate(17deg) scale(1.02,.94)}}
.care.day .en-mon.dance .b{animation:dyDance 1.2s ease-in-out infinite}@keyframes dyDance{0%,100%{transform:rotate(-10deg)}25%{transform:translateY(-8%)}50%{transform:rotate(10deg)}75%{transform:translateY(-8%)}}
.care.day .en-mon.slip .b{animation:dySlip 2.4s ease-in-out both}@keyframes dySlip{0%{transform:none}14%{transform:translateY(-10%) rotate(20deg)}26%{transform:translateY(4%) rotate(32deg) scale(1.06,.86)}40%,100%{transform:translateY(3%) rotate(27deg)}}
/* 物 */
.care.day .dp{position:absolute;z-index:4;width:calc(var(--u,3.7px)*20);aspect-ratio:1;transform:translateX(-50%);pointer-events:none;filter:drop-shadow(0 3px 3px #0006)}.care.day .dp :is(img,span){position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain}
.care.day .dp.w-mon{left:calc(var(--mx) - var(--u,3.7px)*10);bottom:8%}.care.day .nuzz~.dp.w-mon{left:calc(var(--ax) + var(--u,3.7px)*22)}.care.day .dp.w-cheek{left:calc(var(--mx) - var(--u,3.7px)*21);bottom:calc(var(--u,3.7px)*var(--hy,50)*.4)}.care.day .dp.w-mid{left:calc((var(--ax) + var(--mx))/2 - var(--u,3.7px)*2);bottom:1%;width:calc(var(--u,3.7px)*23)}.care.day .dp.w-aid{left:calc(var(--ax) + var(--u,3.7px)*10);bottom:30%;width:calc(var(--u,3.7px)*24)}
.care.day .dt{position:absolute;height:auto;transform:translate(-50%,-100%);filter:drop-shadow(0 3px 2px #0005)}
.care.day .dp.w-kid{left:calc(46% + var(--u,3.7px)*2);bottom:19%;width:calc(var(--u,3.7px)*24)}
.care.day .dp.w-side{left:auto;right:0;transform:none;bottom:24%;width:calc(var(--u,3.7px)*50);z-index:1}.care.day .dp.w-side~*{z-index:3}
.care.day .dp.w-air{left:calc(var(--mx) - var(--u,3.7px)*18);bottom:calc(var(--u,3.7px)*(var(--hy,50) + 4));width:calc(var(--u,3.7px)*15)}
.care.day .dp.flit{animation:dyFlit 5s ease-in-out infinite}@keyframes dyFlit{0%,100%{margin:0 0 0 0}25%{margin:0 0 6% 12%}50%{margin:0 0 1% 22%}75%{margin:0 0 7% 8%}}.care.day .dp.flit img,.care.day .dp.fly img{animation:dyWing .26s ease-in-out infinite alternate}@keyframes dyWing{from{transform:rotate(12deg)}to{transform:rotate(12deg) scaleX(.45)}}
.care.day .dp.fly{animation:dyFly 2.6s ease-in-out infinite}@keyframes dyFly{0%,100%{margin:0 0 0 14%}25%{margin:0 0 7% 8%}50%{margin:0 0 1% 0}75%{margin:0 0 8% 6%}}
.care.day .dp.bite img{animation:dyBite 2.6s ease-in both}@keyframes dyBite{0%,20%{transform:none}30%,45%{transform:scale(.82)}55%,70%{transform:scale(.6)}82%,100%{transform:scale(.36)}}
.care.day .dp.wave img{animation:dyWave 1s ease-in-out infinite;transform-origin:35% 90%}@keyframes dyWave{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(14deg)}}
.care.day .dp.juggle{left:var(--mx);bottom:calc(var(--u,3.7px)*(var(--hy,50) - 3));filter:none;width:calc(var(--u,3.7px)*25)}.care.day .dp.juggle img{animation:dyJug 1.5s linear infinite}.care.day .juggle .r{clip-path:circle(20% at 49.7% 30.6%);--ox:0.3%;--oy:18.8%}.care.day .juggle .y{clip-path:circle(18.8% at 27% 67.2%);--ox:22.3%;--oy:-17.2%;animation-delay:-.5s!important}.care.day .juggle .b{clip-path:circle(19% at 72.6% 67.8%);--ox:-22%;--oy:-17.8%;animation-delay:-1s!important}
@keyframes dyJug{0%,100%{transform:translate(calc(var(--ox) - 72%),calc(var(--oy) + 6%))}14%{transform:translate(calc(var(--ox) - 56%),calc(var(--oy) - 44%))}32%{transform:translate(var(--ox),calc(var(--oy) - 74%))}50%{transform:translate(calc(var(--ox) + 56%),calc(var(--oy) - 44%))}64%{transform:translate(calc(var(--ox) + 72%),calc(var(--oy) + 6%))}82%{transform:translate(var(--ox),calc(var(--oy) + 10%))}}
.care.day.short .dp.juggle{left:84%;bottom:calc(var(--u,3.7px)*74);width:calc(var(--u,3.7px)*15)}.care.day.short .dp.w-air{left:78%;bottom:calc(var(--u,3.7px)*80);width:calc(var(--u,3.7px)*14)}
/* 光と天気 */
.care.day .pic .tint{position:absolute;inset:0;mix-blend-mode:multiply;pointer-events:none}.care.day.eve .tint{background:linear-gradient(#ffd6bc,#ffd0a4 45%,#ffc6a0)}.care.day.dawn .tint{background:linear-gradient(#f0e6ff,#ffe9e2 34%,#e6dcf4 60%,#d8d2f0)}.care.day.gloom .tint{background:linear-gradient(#8f9dba,#b4bccf)}.care.day.dim .tint{background:linear-gradient(#34459c,#4b60b4 40%,#5668b4)}
.care.day .pic .sky{position:absolute;inset:0;pointer-events:none}.care.day.eve .sky{background:linear-gradient(#ff7a4ae0,#ff9d62d0 14%,#ffc98698 28%,#ffc07a30 43%,#ffc07a00 56%)}.care.day.dawn .sky{background:linear-gradient(#cdb8f5c8,#ffd3dcb8 15%,#fff0dca0 29%,#fff3e660 42%,#fff3e600 58%)}.care.day.eve::after,.care.day.dawn::after{opacity:.15}
.care.day .gl{position:absolute;display:block}.care.day .gl .rn{animation:dyRn .5s linear infinite}@keyframes dyRn{to{transform:translateY(90px)}}
.care.day .lamp{position:absolute;aspect-ratio:1;transform:translate(-50%,-100%);animation:dyLamp 2.8s ease-in-out infinite}.care.day .lamp::before{content:'';position:absolute;inset:-85%;border-radius:50%;background:radial-gradient(closest-side,#ffd36ab8,#ffb84a44 45%,#ffb84a00)}.care.day .lamp img{position:relative;display:block;width:100%}@keyframes dyLamp{0%,100%{filter:brightness(1)}50%{filter:brightness(1.14)}}
.care.day .drops{position:absolute;inset:-60% -10% 0;z-index:2;pointer-events:none;opacity:.55;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='160'%3E%3Cg stroke='%23dcecff' stroke-width='1.6' stroke-linecap='round'%3E%3Cpath d='M20 10l-5 22M70 40l-5 22M104 92l-5 22M44 104l-5 22M88 134l-4 18M8 74l-4 18'/%3E%3C/g%3E%3C/svg%3E") 0 0/120px 160px;animation:dyDrops .42s linear infinite}@keyframes dyDrops{to{transform:translate(-36px,160px)}}.care.day .eave{position:absolute;left:15%;right:0;top:0;bottom:36%;overflow:hidden}
.care.day .fl{position:absolute;inset:0;z-index:7;pointer-events:none;background:#fff;opacity:0;animation:dyFl 2.4s ease-out .35s 2}@keyframes dyFl{0%{opacity:0}2%{opacity:.85}14%,100%{opacity:0}}
.care.day.at-room .pic{background:linear-gradient(#0a1238,#26367c)}.care.day.at-roomday .pic{background:linear-gradient(#5cb8f4,#c8ecff)}
.care.day.at-sick .en-mon.me{left:72%}.care.day.fever .en-aid img,.care.day.fever .zz img{filter:sepia(.18) saturate(1.45) hue-rotate(-12deg)}
`;
