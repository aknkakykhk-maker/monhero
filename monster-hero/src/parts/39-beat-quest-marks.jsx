// ── ビートクエストの戦いの「強化と弱体の印」(社長 r1226-899) ──
//   ① 絵の印 + 残りラウンドを敵と味方のそばに並べる  ② 敵か味方を押すと、いま効いている物を数字つきで並べる  ③ 入った時に1回だけポンと出る  ④ 条件がそろって強くなっている技の札を目立たせる
//   戦いの状態を読むだけ。計算・保存・順位には触れない。大きさと残りは、計算が読む入れ物(m.ab・m.xb・foe.ad・foe.xd など)からそのまま出す
//   丸いメダル = ボスの癖(r1226-907)。いま効いていない癖は、色を落として暗くする
//   形で見分ける: 上にとがった板 = 強化(金のふち)/ 下にとがった板 = 弱体(藤色のふち)。中の色は種類(赤 攻撃・青 守り・緑 回復・黄 ガッツ・紫 そのほか)
const BEAT_QUEST_MARK_TONE = Object.freeze({ atk: ['#c9352b', '#8f1f1c'], def: ['#2b6bd6', '#1a4593'], heal: ['#2f9a4c', '#1b6531'], guts: ['#d98a12', '#9a5a06'], odd: ['#7d45c4', '#532a8c'], dim: ['#5a4f6e', '#3b3350'], foe: ['#8a2f4a', '#56172c'], off: ['#544b46', '#39322e'] });
const BQM_BAD = Object.freeze({ up: 'M12 .9 22.6 6.2V20.4Q22.6 23.1 19.9 23.1H4.1Q1.4 23.1 1.4 20.4V6.2Z', down: 'M12 23.1 22.6 17.8V3.6Q22.6.9 19.9.9H4.1Q1.4.9 1.4 3.6V17.8Z' });
const BQM_INK = '#1b0f05', BQM_SHIELD = 'M12 5.2 18.4 7.3V13C18.4 16.9 15.6 19.3 12 20.9 8.4 19.3 5.6 16.9 5.6 13V7.3Z', BQM_HEART = 'M12 20.4C6.6 16.2 4.3 13.5 4.3 10.4A3.9 3.9 0 0 1 12 8.9 3.9 3.9 0 0 1 19.7 10.4C19.7 13.5 17.4 16.2 12 20.4Z';
const beatQuestMarkStar = (x, y, r, k = 0.42, n = 4, turn = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2 + turn, q = i % 2 ? r * k : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('') + 'Z';
// 絵。[板の色, 中の絵]。どれも墨のふち + 2色の面(技の札の絵 BEAT_QUEST_ACT_ICON と同じ描き方)
const BEAT_QUEST_MARK_ART = Object.freeze({
  atkUp: ['atk', <><path d="M12 3.6 14.9 7V14.6H9.1V7Z" fill="#fff" /><path d="M12 3.6 14.9 7V14.6H12Z" fill="#b9c4d6" stroke="none" /><path d="M6.4 14.4H17.6V17H6.4Z" fill="#ffd34f" /><path d="M10.5 17H13.5V21H10.5Z" fill="#a8642c" /></>],
  atkDown: ['atk', <><path d="M10.6 2.8H13.4V5.6H10.6Z" fill="#a8642c" /><path d="M6.6 5.6H17.4V8H6.6Z" fill="#ffd34f" /><path d="M8.6 8H15.4V12.4L13.4 14.4 11.7 12.6 10.1 15 8.6 13.4Z" fill="#fff" /><path d="M12 8H15.4V12.4L13.4 14.4 12 12.9Z" fill="#b9c4d6" stroke="none" /><path d="M9.3 17.6 12.9 15.9 15.8 17.2 12 21.6Z" fill="#fff" /></>],
  defUp: ['def', <><path d={BQM_SHIELD} fill="#fff" /><path d="M12 5.2 18.4 7.3V13C18.4 16.9 15.6 19.3 12 20.9Z" fill="#b8cdf2" stroke="none" /><path d="M12 8.6V17.2M8.4 12.1H15.6" stroke="#ffc53a" strokeWidth="2.6" fill="none" /></>],
  defDown: ['def', <><path d="M10.9 4 4.2 6.2V12C4.2 15.6 6.6 17.9 9.6 19.5L11.3 15.6 8.9 12.6 11.6 8.9Z" fill="#fff" /><path d="M14 4.6 19.8 6.8V12.4C19.8 16 17.6 18.4 13 20.6L14.5 16 12.1 12.8 14.9 9Z" fill="#a9bce0" /></>],
  regen: ['heal', <><path d={BQM_HEART} fill="#fff" /><path d="M12 8.9A3.9 3.9 0 0 1 19.7 10.4C19.7 13.5 17.4 16.2 12 20.4Z" fill="#bfeec9" stroke="none" /><path d="M12 9.8V16.4M8.7 13.1H15.3" stroke="#1f8a3d" strokeWidth="2.7" fill="none" /></>],
  lastStand: ['heal', <><path d={BQM_HEART} fill="#ff5b6e" /><path d="M12 8.9A3.9 3.9 0 0 1 19.7 10.4C19.7 13.5 17.4 16.2 12 20.4Z" fill="#c92a45" stroke="none" /><path d="M9.9 11.3 12.6 9.3V17" stroke="#fff" strokeWidth="2.7" fill="none" /></>],
  back: ['heal', <><path d="M7.2 9.9H14.2A3.9 3.9 0 0 1 14.2 17.7H8.3" stroke={BQM_INK} strokeWidth="5.2" fill="none" /><path d="M9.6 4.9 3.9 9.9 9.6 14.9Z" fill="#fff" /><path d="M7.2 9.9H14.2A3.9 3.9 0 0 1 14.2 17.7H8.3" stroke="#fff" strokeWidth="2.6" fill="none" /></>],
  guts: ['guts', <><path d="M13.9 3.4 5.4 13.3H10.9L9.2 21 18.6 10.5H12.9Z" fill="#fff6c9" /><path d="M13.9 3.4 9 13.3H10.9L9.2 21 12.6 12.2H9.9Z" fill="#ffd34f" stroke="none" /></>],
  crit: ['atk', <><path d={beatQuestMarkStar(12, 12.8, 8.4, 0.36)} fill="#ffd34f" /><path d={beatQuestMarkStar(12, 12.8, 5.4, 0.42, 4, Math.PI / 4)} fill="#fff" /><circle cx="12" cy="12.8" r="1.7" fill="#c9352b" stroke="none" /></>],
  bolt: ['atk', <><path d="M4 16.6C8.4 15.2 12 11.4 13.2 5.6 14.9 12.2 10.6 17.6 4 16.6Z" fill="#fff" /><path d="M9.6 20.2C14 18.8 17.6 15 18.8 9.2 20.5 15.8 16.2 21.2 9.6 20.2Z" fill="#ffd34f" /></>],
  counter: ['atk', <><path d="M5.2 5.4 8.4 5.6 18 15.6 15.6 18Z" fill="#fff" /><path d="M18.8 5.4 15.6 5.6 6 15.6 8.4 18Z" fill="#b9c4d6" /><path d="M4.4 15.4 8.8 19.8M19.6 15.4 15.2 19.8" stroke={BQM_INK} strokeWidth="4.4" fill="none" /><path d="M4.4 15.4 8.8 19.8M19.6 15.4 15.2 19.8" stroke="#ffd34f" strokeWidth="2.1" fill="none" /></>],
  cover: ['def', <><circle cx="16.2" cy="8.3" r="2.7" fill="#ffe0ae" /><path d="M12.2 20.4V14.6Q12.2 11.6 16.2 11.6 20.2 11.6 20.2 14.6V20.4Z" fill="#ffb35c" /><path d="M9 6.6 14 8.4V13.4C14 16.9 11.9 19.2 9 20.6 6.1 19.2 4 16.9 4 13.4V8.4Z" fill="#fff" /><path d="M9 6.6 14 8.4V13.4C14 16.9 11.9 19.2 9 20.6Z" fill="#b8cdf2" stroke="none" /></>],
  wall: ['def', <><path d="M4.4 7.2H19.6V20.2H4.4Z" fill="#e6c9a0" /><path d="M4.4 11.5H19.6M4.4 15.9H19.6M10 7.2V11.5M15 11.5V15.9M8 11.5V15.9M12 15.9V20.2" fill="none" strokeWidth="1.5" /></>],
  shield: ['def', <><circle cx="12" cy="13" r="7.6" fill="#8fd8ff" /><path d="M12 5.4A7.6 7.6 0 0 1 12 20.6 10.5 10.5 0 0 0 12 5.4Z" fill="#4aa9e6" stroke="none" /><path d="M7.7 11.6A5 5 0 0 1 10.8 8.4" stroke="#fff" strokeWidth="2.2" fill="none" /></>],
  reflect: ['def', <><path d="M15.6 4.8 19.4 6.2V19.4L15.6 20.8Z" fill="#8fd8ff" /><path d="M5 7.6 13.2 12.8 8 17.2" stroke={BQM_INK} strokeWidth="5" fill="none" /><path d="M10.4 19.6 3.8 19.3 5.5 13.4Z" fill="#fff" /><path d="M5 7.6 13.2 12.8 8 17.2" stroke="#fff" strokeWidth="2.5" fill="none" /></>],
  dodge: ['odd', <><path d="M3.8 7.2C9.6 6.4 16.6 7.2 20 11.2 19.6 17 14 20.4 8.6 19.4 10.9 18.9 12.2 18 12.8 16.9 9.9 17.2 7.6 16.4 6.4 14.9 8.6 15 10.4 14.5 11.4 13.5 7.6 13 4.8 10.8 3.8 7.2Z" fill="#fff" /><path d="M20 11.2C19.6 17 14 20.4 8.6 19.4 13.6 18.6 16.9 15.9 20 11.2Z" fill="#cdbcf0" stroke="none" /></>],
  first: ['odd', <><path d="M8.6 4.6H14.2V12.2L19.6 15.2Q20.6 19 18.6 19.4H8.6Z" fill="#ffb35c" /><path d="M8.6 16.6H20V19.6H8.6Z" fill="#a8642c" /><path d="M3.6 8H7M3 11.6H7M3.6 15.2H7" stroke="#fff" strokeWidth="1.9" fill="none" /></>],
  slow: ['odd', <><circle cx="14" cy="14.6" r="5.9" fill="#8d97a8" /><path d="M14 8.7A5.9 5.9 0 0 1 14 20.5 8 8 0 0 0 14 8.7Z" fill="#5d6778" stroke="none" /><path d="M9.6 10.6 7.4 8.4M6.2 7.2 4.6 5.6" stroke={BQM_INK} strokeWidth="4.2" fill="none" /><path d="M9.6 10.6 7.4 8.4M6.2 7.2 4.6 5.6" stroke="#dfe5ee" strokeWidth="1.9" fill="none" /></>],
  stage: ['guts', <><path d="M9.4 6.6 18.4 4.6V8.4L11.8 9.9V16.4" fill="#fff" /><path d="M18.4 6V14.6" fill="none" strokeWidth="2.4" /><ellipse cx="8.8" cy="17" rx="3.4" ry="2.7" fill="#fff" /><ellipse cx="15.9" cy="15.2" rx="3.1" ry="2.5" fill="#fff" /></>],
  bloom: ['heal', <>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="12" cy="8.2" rx="3.3" ry="4" fill="#ffb3d4" transform={`rotate(${a} 12 13)`} />)}<circle cx="12" cy="13" r="2.7" fill="#ffd34f" /></>],
  relay: ['odd', <><path d="M8 9.6H10.2A3.2 3.2 0 0 1 10.2 16H8A3.2 3.2 0 0 1 8 9.6Z" stroke={BQM_INK} strokeWidth="5" fill="none" /><path d="M8 9.6H10.2A3.2 3.2 0 0 1 10.2 16H8A3.2 3.2 0 0 1 8 9.6Z" stroke="#fff" strokeWidth="2.4" fill="none" /><path d="M13.8 9.6H16A3.2 3.2 0 0 1 16 16H13.8A3.2 3.2 0 0 1 11.7 10.4" stroke={BQM_INK} strokeWidth="5" fill="none" /><path d="M13.8 9.6H16A3.2 3.2 0 0 1 16 16H13.8A3.2 3.2 0 0 1 11.7 10.4" stroke="#ffd34f" strokeWidth="2.4" fill="none" /></>],
  next: ['atk', <><path d="M4.2 6.6 11.4 13 4.2 19.4Z" fill="#ffd34f" /><path d="M11.6 6.6 19.6 13 11.6 19.4Z" fill="#fff" /></>],
  fist: ['atk', <><path d="M5.6 9.6Q5.6 6.6 8.4 6.6H16Q19.2 6.6 19.2 10V14.4Q19.2 19.6 13.4 19.6H10.4Q5.6 19.6 5.6 15Z" fill="#ffe0ae" /><path d="M9 6.6V11.8M12.4 6.6V11.8M15.8 6.6V11.8M5.6 13.2H12.6Q14.4 13.2 14.4 15" fill="none" strokeWidth="1.5" /></>],
  reload: ['dim', <><path d="M7 3.4H17V5.4L13.3 10.3 17 15.2V17.2H7V15.2L10.7 10.3 7 5.4Z" fill="#dfe5ee" /><path d="M9.3 6H14.7L12 9.6ZM8.9 15.8 12 12.3 15.1 15.8Z" fill="#ffb35c" stroke="none" /></>],
  stagger: ['odd', <><path d={beatQuestMarkStar(12, 9.9, 7.4, 0.5, 7)} fill="#ffd34f" /><path d={beatQuestMarkStar(12, 10.4, 4.4, 0.5, 7)} fill="#fff" stroke="none" /><path d="M5.2 18.6 7.6 16.4M18.8 18.6 16.4 16.4" stroke="#ffd34f" strokeWidth="1.8" fill="none" /></>],
  confuse: ['odd', <><path d="M12.4 10.4A1.8 1.8 0 1 0 13.6 12.6 4.6 4.6 0 1 0 8 14.6 7 7 0 0 0 18.4 8.4" stroke={BQM_INK} strokeWidth="5" fill="none" /><path d="M12.4 10.4A1.8 1.8 0 1 0 13.6 12.6 4.6 4.6 0 1 0 8 14.6 7 7 0 0 0 18.4 8.4" stroke="#fff" strokeWidth="2.3" fill="none" /></>],
  stop: ['dim', <><path d="M6.6 5H10.6V16.4H6.6ZM13.4 5H17.4V16.4H13.4Z" fill="#fff" /></>],
  elWeak: ['odd', <><path d="M12 2.8 19.4 9.9 12 19.6 4.6 9.9Z" fill="#ff7350" /><path d="M12 2.8 19.4 9.9H12Z" fill="#5cc2ff" stroke="none" /><path d="M19.4 9.9 12 19.6V9.9Z" fill="#62cf6c" stroke="none" /><path d="M4.6 9.9H12V19.6Z" fill="#ffd34f" stroke="none" /><path d="M13.4 4.1 10.6 9 13.4 11.8 11.2 18.2" stroke={BQM_INK} strokeWidth="2.2" fill="none" /></>],
  burn: ['atk', <><path d="M12.4 2.6C13 6.4 17.8 8.4 17.8 13A5.8 5.8 0 0 1 6.2 13C6.2 10.4 8 9.4 8.6 6.8 10 7.6 10.6 8.8 10.6 10.2 12.2 8.4 12.9 5.6 12.4 2.6Z" fill="#ffd34f" /><path d="M12.2 11.4C14.6 13.2 14.4 17.2 12 17.2S9.4 13.6 12.2 11.4Z" fill="#fff" stroke="none" /></>],
  para: ['guts', <><path d="M5.2 4 11 7.6 9.2 9.8 14.6 11.6 12.6 13.8 19 19 11 15.9 12.6 13.6 6.8 11.9 8.8 9.6Z" fill="#fff6c9" /></>],
  // ボスの癖(丸いメダル)
  munch: ['foe', <><path d="M12 6.4C9.2 4.6 4.6 6.4 4.6 11.4 4.6 16.4 8.2 20.4 10.4 20.2 11.4 20.1 11.6 19.6 12.4 19.6 13.4 19.6 13.6 20.1 14.6 20 16 19.8 17.6 18 18.6 15.6A3.6 3.6 0 0 1 16.4 9.2 3.4 3.4 0 0 1 17.6 7.4C15.8 5.6 13.6 5.6 12 6.4Z" fill="#ff8a6b" /><path d="M12.2 6.2C12.2 4.4 13.2 3.2 15 2.8" fill="none" strokeWidth="1.8" /></>],
  swell: ['foe', <><circle cx="12" cy="12.6" r="5.2" fill="#ff9db8" /><path d="M12 2.2V5M12 20.2V23M1.8 12.6H4.6M19.4 12.6H22.2M4.9 5.5 6.8 7.4M19.1 5.5 17.2 7.4M4.9 19.7 6.8 17.8M19.1 19.7 17.2 17.8" stroke="#ffd34f" strokeWidth="1.9" fill="none" /><path d="M9 11.6A3.2 3.2 0 0 1 11.2 9.6" stroke="#fff" strokeWidth="1.8" fill="none" /></>],
  shell: ['foe', <><path d="M3.8 16.4C3.8 9.8 7.2 6 12 6S20.2 9.8 20.2 16.4Z" fill="#7fd08a" /><path d="M12 6C16.8 6 20.2 9.8 20.2 16.4H12Z" fill="#4ba35c" stroke="none" /><path d="M12 6V16.4M8.9 10.2H15.1L16.8 16.4M8.9 10.2 7.2 16.4" fill="none" strokeWidth="1.4" /><path d="M2.9 16H21.1V18.8H2.9Z" fill="#ffe0ae" /></>],
  twice: ['foe', <><path d="M4.4 9.4A8 8 0 0 1 18 7.2M19.6 15.8A8 8 0 0 1 6 18" stroke={BQM_INK} strokeWidth="5" fill="none" /><path d="M19.9 3.9V10.1H13.7ZM4.1 21.3V15.1H10.3Z" fill="#8fd8ff" /><path d="M4.4 9.4A8 8 0 0 1 18 7.2M19.6 15.8A8 8 0 0 1 6 18" stroke="#8fd8ff" strokeWidth="2.5" fill="none" /></>],
  aimWeak: ['foe', <><path d="M2.8 12.6C5.6 8.2 8.6 6.6 12 6.6S18.4 8.2 21.2 12.6C18.4 17 15.4 18.6 12 18.6S5.6 17 2.8 12.6Z" fill="#fff" /><circle cx="12" cy="12.6" r="3.9" fill="#ffb52e" /><path d="M12 9.6V15.6" fill="none" strokeWidth="2.2" /></>],
  steal: ['foe', <><path d="M7.6 9.2C4.6 11.4 3.8 14 4.4 16.6 5 19.2 8 20.4 12 20.4S19 19.2 19.6 16.6C20.2 14 19.4 11.4 16.4 9.2Z" fill="#d9a05c" /><path d="M7.8 4.6 10.2 5.8 12 4.4 13.8 5.8 16.2 4.6 15.4 9.2H8.6Z" fill="#ffe0ae" /><path d={beatQuestMarkStar(12, 14.8, 3.9, 0.45, 5)} fill="#ffd34f" strokeWidth="1" /></>],
  echo: ['foe', <><path d="M4 10H7.4L12 6V19.2L7.4 15.2H4Z" fill="#fff" /><path d="M14.8 9.4A4.6 4.6 0 0 1 14.8 15.8M17.6 6.6A8.6 8.6 0 0 1 17.6 18.6" stroke={BQM_INK} strokeWidth="4.4" fill="none" /><path d="M14.8 9.4A4.6 4.6 0 0 1 14.8 15.8M17.6 6.6A8.6 8.6 0 0 1 17.6 18.6" stroke="#ffd34f" strokeWidth="2" fill="none" /></>],
  charge: ['foe', <><path d={beatQuestMarkStar(12, 12.4, 9.4, 0.62, 9)} fill="#ff7a3c" /><path d={beatQuestMarkStar(12, 12.4, 5.9, 0.62, 9)} fill="#ffd34f" stroke="none" /><circle cx="12" cy="12.4" r="2.5" fill="#fff" stroke="none" /></>],
  brace: ['foe', <><path d="M4.4 4.6H19.6V11.6H4.4Z" fill="#b9c4d6" /><path d="M4.4 8.2H19.6V11.6H4.4Z" fill="#8d97a8" stroke="none" /><path d="M4.4 4.6H19.6V11.6H4.4Z" fill="none" /><path d="M10.3 11.6H13.7V21H10.3Z" fill="#a8642c" /></>],
  cheer: ['foe', <><path d="M5 10.2 15.8 5V18.6L5 14.6Z" fill="#ffd34f" /><path d="M15.8 5V18.6L19 17.4V6.4Z" fill="#fff" /><path d="M7.4 15.4 8.8 20H11.6L10.6 16.6Z" fill="#a8642c" /></>],
  spend: ['odd', <><path d={beatQuestMarkStar(9.4, 14, 5.6, 0.4)} fill="#ffd34f" /><path d="M14.6 5.2V12.6M11.4 8.6 14.6 5.2 17.8 8.6" stroke={BQM_INK} strokeWidth="5" fill="none" /><path d="M14.6 5.2V12.6M11.4 8.6 14.6 5.2 17.8 8.6" stroke="#fff" strokeWidth="2.4" fill="none" /></>],
});
// 印1つ。n … 右下の数(残りラウンド・回数)/ ex … EX・合体技から来た物(ふちが白く光る色)/ plain … 板なしで中の絵だけ
const BeatQuestMark = ({ ic, bad = false, n = '', ex = false, size = 0, pop = false, hide = false, off = false, id }) => {
  const row = BEAT_QUEST_MARK_ART[ic]; if (!row) return null; const round = row[0] === 'foe', [a, z] = BEAT_QUEST_MARK_TONE[off ? 'off' : row[0]], d = BQM_BAD[bad ? 'down' : 'up'];
  return <span className={`bqm${pop ? ' pop' : ''}${hide ? ' hide' : ''}${off ? ' off' : ''}`} data-beat-quest-mark={id || ic} style={size ? { '--q': `${size}px` } : undefined}>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{round ? <><circle cx="12" cy="12" r="11.1" fill={a} stroke={BQM_INK} strokeWidth="1.7" /><path d="M.9 12A11.1 11.1 0 0 0 23.1 12Z" fill={z} /><circle cx="12" cy="12" r="10.3" fill="none" stroke={off ? '#8b817a' : '#ff9a5c'} strokeWidth="1.5" /><circle cx="12" cy="12" r="11.1" fill="none" stroke={BQM_INK} strokeWidth="1" /></> : <><path d={d} fill={a} stroke={BQM_INK} strokeWidth="1.8" strokeLinejoin="round" /><path d={bad ? 'M12 23.1 22.6 17.8V12H1.4V17.8Z' : 'M22.6 12V20.4Q22.6 23.1 19.9 23.1H4.1Q1.4 23.1 1.4 20.4V12Z'} fill={z} /><path d={d} fill="none" stroke={ex ? '#fffbe2' : bad ? '#c9a8ff' : '#ffcf4d'} strokeWidth="1.5" strokeLinejoin="round" transform="translate(12 12) scale(.93) translate(-12 -12)" /></>}
      <g opacity={off ? 0.42 : undefined} transform={round ? 'translate(12 12) scale(.8) translate(-12 -12.4)' : undefined} stroke={BQM_INK} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">{row[1]}</g></svg>
    {n !== '' ? <em className="n">{n}</em> : null}
  </span>;
};

// ── いま効いている物を1つの並びにする ──
//   { id, ic 絵, bad 弱体か, n 印の数字, name 名前, v 効き目(数字つき), left 残り, ex EX・合体技の分か }。who … 'foe' か隊員の番号
const beatQuestMarkPct = (v) => `${Math.round(Math.abs(v) * 100)}%`;
const beatQuestMarkList = (b, who) => {
  if (!b || b.over) return []; const out = [], on = (x) => !!x && x.t > 0, P = beatQuestMarkPct, R = (t) => `あと${t}ラウンド`, once = '次の1回', num = (v) => Number(v) || 0;
  const add = (id, ic, name, v, o = {}) => out.push({ id, ic, name, v, n: '', left: '', bad: false, ex: false, ...o }), turn = (t, o = {}) => ({ n: t, left: R(t), ...o });
  const old = (m) => (Array.isArray(m.buffs) ? m.buffs : []).filter((x) => x && x.turns > 0);
  if (who === 'foe') {
    const f = b.foe, a = f.ad || {}, x = f.xd || {}, w = { bad: true }, e = { bad: true, ex: true }; if (!(f.hp > 0)) return out;
    if (on(a.defDown)) add('ad.defDown', 'defDown', '防御ダウン', `被ダメージ +${P(a.defDown.v)}`, turn(a.defDown.t, w));
    if (on(x.taken)) add('xd.taken', 'defDown', x.taken.by === 'brace' ? '体勢くずれ' : '防御ダウン', `被ダメージ +${P(x.taken.v)}`, turn(x.taken.t, x.taken.by === 'brace' ? w : e));
    if (on(a.atkDown)) add('ad.atkDown', 'atkDown', '攻撃ダウン', `攻撃 −${P(a.atkDown.v)}`, turn(a.atkDown.t, w));
    if (on(x.atkDown)) add('xd.atkDown', 'atkDown', '攻撃ダウン', `攻撃 −${P(x.atkDown.v)}`, turn(x.atkDown.t, e));
    if (num(f.stag) > 0) add('stag', 'stagger', 'ひるみ', `次の攻撃 −${P(f.stag)}`, { left: once, ...w });
    if (num(b.foeSkip) > 0) add('skip', 'stop', '行動停止', '次の行動を飛ばす', { left: once, ...e });
    if (on(x.confuse)) add('xd.confuse', 'confuse', 'まどい', '攻撃が1回おきに空振り', turn(x.confuse.t, e));
    if (on(a.elWeak)) add('ad.elWeak', 'elWeak', '属性の弱み', `有利属性のダメージ +${P(a.elWeak.v)}`, turn(a.elWeak.t, w));
    for (const y of old(f)) { // 前の武器で戦う時(今週のボス)の追加効果。大きさは % の数のまま
      const byTurn = BEAT_QUEST_FX_BY_FOE_TURN.includes(y.id), s = { atkDown: ['atkDown', `攻撃 −${y.v}%`], defDown: ['defDown', `被ダメージ +${y.v}%`], burn: ['burn', `ラウンドの終わりに ダメージ${y.v}%`], para: ['para', `攻撃 −${y.v}%`], slow: ['slow', `素早さ −${y.v}`], elWeak: ['elWeak', '属性の相性が1段有利'] }[y.id];
      if (s) add(`b.${y.id}`, s[0], (BEAT_QUEST_TECH_FX[y.id] || {}).name || y.name, s[1], { n: y.turns, left: byTurn ? `敵の行動 あと${y.turns}回` : R(y.turns), bad: true });
    }
    return out;
  }
  const i = who, m = b.members[i]; if (!m || !(m.hp > 0)) return out; const a = m.ab || {}, x = m.xb || {}, e = { ex: true }, T = b.tl, nx = T && T.next && T.next.by !== i ? T.next : null;
  if (num(m.bare) > 0) add('bare', 'defDown', '無防備', `次の被ダメージ +${P(m.bare)}`, { left: once, bad: true, ex: true });
  if (on(a.atkUp)) add('ab.atkUp', 'atkUp', '攻撃アップ', `攻撃 +${P(a.atkUp.v)}`, turn(a.atkUp.t));
  if (on(x.atk)) add('xb.atk', 'atkUp', '攻撃アップ', `攻撃 +${P(x.atk.v)}`, turn(x.atk.t, e));
  if (on(a.defUp)) add('ab.defUp', 'defUp', '防御アップ', `被ダメージ −${P(a.defUp.v)}`, turn(a.defUp.t));
  if (on(x.take)) add('xb.take', 'defUp', '防御アップ', `被ダメージ −${P(x.take.v)}`, turn(x.take.t, e));
  if (num(b.aw) > 0) add('aw', 'wall', '守り', `次の被ダメージ −${P(b.aw)}`, { left: once });
  if (T && T.veil > 0) add('veil', 'wall', '守り', `次の被ダメージ −${P(T.veil)}`, { left: once });
  if (num(b.wall) > 1) add('wall', 'wall', '守り', `次の攻撃への防御 ${Math.round(b.wall * 10) / 10}倍`, { left: once });
  if (num(m.sh) > 0) add('sh', 'shield', 'シールド', `${Math.round(m.sh).toLocaleString()}ダメージを防ぐ`, { left: 'なくなるまで' });
  if (m.shell) add('shell', 'defUp', '防御アップ', '被ダメージ −20%', { left: 'このラウンド' });
  if (on(m.ac)) add('ac', 'cover', 'かばう', `ほかの味方の被ダメージ ${P(m.ac.v)}を肩代わり`, turn(m.ac.t));
  if (num(m.reflect) > 0) add('reflect', 'reflect', '反射', `受けたダメージの${P(m.reflect)}を返す`, { left: '次の自分の番まで' });
  if (b.flag && b.flag.active && !m.flagSaved) add('flag', 'lastStand', '致死回避', '倒れずにライフ1で残る', { left: '次の自分の番まで' });
  if (num(m.dodge) > 0) add('dodge', 'dodge', '回避', `敵の攻撃を${m.dodge}回かわす`, { n: `×${m.dodge}`, left: `あと${m.dodge}回` });
  if (Array.isArray(m.counter) && m.counter.length) { const c = m.counter.reduce((n, y) => Math.max(n, num(y.n)), 0); add('counter', 'counter', '反撃', '敵の攻撃の後に反撃', { n: `×${c}`, left: `あと${c}回`, ex: true }); }
  if (on(a.regen)) add('ab.regen', 'regen', '毎ラウンド回復', `ライフ ${P(a.regen.v)}回復`, turn(a.regen.t));
  if (on(x.regen)) add('xb.regen', 'regen', '毎ラウンド回復', `ライフ ${P(x.regen.v)}回復`, turn(x.regen.t, e));
  if (on(x.back)) add('xb.back', 'back', 'おぼろ返し', `被ダメージの${P(Math.min(1, x.back.v))}を回復`, turn(x.back.t, e));
  if (on(x.gutsRegen)) add('xb.gutsRegen', 'guts', 'ガッツ回復', `毎ラウンド ガッツ +${Math.round(x.gutsRegen.v)}`, turn(x.gutsRegen.t, e));
  if (on(x.crit)) add('xb.crit', 'crit', 'クリティカル率アップ', `クリティカル率 +${Math.round(x.crit.v)}`, turn(x.crit.t, e));
  if (on(x.bolt)) add('xb.bolt', 'bolt', '追い打ち', `技に追加ダメージ${x.bolt.n || 1}回・合計${P(x.bolt.v)}`, turn(x.bolt.t, e));
  if (on(b.stage)) add('stage', 'stage', 'ガッツ回復', `技を使うたびに 全員のガッツ +${b.stage.v}`, turn(b.stage.t, e));
  if (b.relay && b.relay.on.includes(i)) add('relay', 'relay', '連係', `次の技 +${P(b.relay.v)}`, turn(b.relay.t, e));
  if (b.bloom && b.bloom.i === i) add('bloom', 'bloom', '花', `技${BEAT_QUEST_EX_RULE.bloomNeed}回で 合計の${P(b.bloom.v)}の追加ダメージ`, { n: `${b.bloom.n}`, left: `${b.bloom.n}/${BEAT_QUEST_EX_RULE.bloomNeed}回`, ex: true });
  if (nx && nx.ferry + nx.echo + nx.wind > 0) add('next', 'next', '引き継ぎ', [nx.ferry ? `次の技 +${P(nx.ferry)}` : '', nx.echo ? `追い打ち +${P(nx.echo)}` : '', nx.wind ? `ガッツ消費 −${P(nx.wind)}` : ''].filter(Boolean).join('・'), { left: once });
  if (num(m.cheer) > 1) add('cheer', 'atkUp', '攻撃アップ', `次の攻撃 +${P(m.cheer - 1)}`, { left: once });
  if (m.fist && m.fist.n > 0) add('fist', 'fist', '連続使用', `同じ技を続けるほどダメージ増加`, { n: `×${m.fist.n}`, left: `${m.fist.n}回続けた` });
  if (m.reload && m.reload.round === b.round) add('reload', 'reload', '準備中', '同じ技を使えない', { left: 'このラウンド', bad: true });
  for (const y of old(m)) { const s = { first: ['first', `素早さ +${y.v}`], cover: ['cover', `ほかの味方の被ダメージ ${y.v}%を肩代わり`], atkUp: ['atkUp', `攻撃 +${y.v}%`], defUp: ['defUp', `被ダメージ −${y.v}%`], regen: ['regen', `ライフ ${y.v}%回復`] }[y.id]; if (s) add(`b.${y.id}`, s[0], y.id === 'regen' ? '毎ラウンド回復' : (BEAT_QUEST_TECH_FX[y.id] || {}).name || y.name, s[1], turn(y.turns)); }
  if (m.streak > 0) add('streak', 'fist', '連打', '同じ技を続けるほど攻撃が上がる', { n: `×${m.streak}`, left: `${m.streak}回続けた` });
  if (m.fx && m.fx.chain) { const n = Math.min(m.chain || 0, BEAT_QUEST_SET_CHAIN.need); if (n) add('chain', 'stage', '打楽器の組', `${BEAT_QUEST_SET_CHAIN.need}回そろうと次の技が強くなる`, { n, left: `${n}/${BEAT_QUEST_SET_CHAIN.need}回` }); }
  return out;
};
// ボスの癖(第1章のボス・39-beat-quest-arm.jsx の BEAT_QUEST_QUIRKS)。社長 r1226-907「最初から出す」
//   { id, ic, name, v 中身, left 今の様子, off いま効いていないか, n }。数字は計算の表から作り、今の様子は計算と同じ関数で決める
const beatQuestQuirkMarks = (b) => {
  if (!b || !b.armed || b.over || !(b.foe.hp > 0) || !Array.isArray(b.foe.quirks)) return []; const Q = BEAT_QUEST_QUIRKS, f = b.foe, P = beatQuestMarkPct, low = 1 - f.hp / f.hpMax, acts = Number(f.acts) || 0, wait = (every) => every - (acts % every), next = (k) => (k === 1 ? '次の行動' : `あと${k}回`);
  return f.quirks.filter((id) => Object.hasOwn(Q, id)).map((id) => {
    const q = Q[id], k = q.every ? wait(q.every) : 0, ch = Math.min(Q.cheer.max, Math.max(0, Number(f.cheer) || 0)), R = {
      munch: () => [`2ラウンドに1回 食べて動かない・その次の攻撃 +${P(q.up - 1)}`, b.round % 2 ? '食べている' : '攻撃アップ中', b.round % 2 === 1],
      swell: () => [`ライフが減るほど攻撃アップ・最大 +${P(q.up)}`, `攻撃 +${P(q.up * low)}`, !(Math.round(q.up * low * 100) > 0)],
      shell: () => [`被ダメージ −${P(1 - q.taken)}・防御ダウン中は無効`, beatQuestQuirkTaken(b) < 1 ? '効いている' : '無効', beatQuestQuirkTaken(b) >= 1],
      twice: () => [`残りライフ${P(q.at)}未満で 1ラウンドに2回行動`, f.hp < f.hpMax * q.at ? '2回行動' : 'まだ', !(f.hp < f.hpMax * q.at)],
      aimWeak: () => [`1体への攻撃は 残りライフの割合が最も低い味方を狙う・威力 +${P(q.up - 1)}`, '効いている', false],
      steal: () => [`${q.every}回に1回 味方の強化を1種類奪い ライフ${P(q.heal)}回復`, next(k), k > 1, k],
      echo: () => [`最も大きいダメージを与えた味方へ 反撃・最大ライフの${P(q.max)}まで`, f.top ? '次の行動' : 'まだ', !f.top],
      charge: () => [`${q.every}回に1回 大技・威力は最大${q.big}倍`, next(k), k > 1, k],
      brace: () => [`守りの効果か 攻撃ダウンで 受け止める・大技 −${P(1 - q.mul)}・敵の被ダメージ +${P(q.open)}`, beatQuestBraceNow(b) ? '構えている' : 'まだ', !beatQuestBraceNow(b)],
      cheer: () => [`ラウンドごとに攻撃 +${P(q.up)}・最大 +${P(q.up * q.max)}・弱体をかけると消える`, ch ? `攻撃 +${P(q.up * ch)}` : 'まだ', !ch],
    }[id]; const [v, left, off, n = ''] = R(); return { id: `q.${id}`, ic: id, name: q.name, v, left, off, n };
  });
};
// 港と島のボスの特徴の印(文字の札の頭に付ける絵)
const BEAT_QUEST_MARK_TRAIT = Object.freeze({ shield: ['shield', false], up: ['atkUp', false], open: ['defDown', true], down: ['atkDown', true] });
const BeatQuestTraitMark = ({ k }) => { const t = BEAT_QUEST_MARK_TRAIT[k]; return t ? <BeatQuestMark ic={t[0]} bad={t[1]} size={17} /> : null; };

// ③ 入った印(と、かけ直して長くなった印)。前に見せた並びを戦いごとに覚えておき、場面が終わってから1回だけポンと出す。保存しない
const BEAT_QUEST_MARK_SEEN = new Map();
const useBeatQuestMarkPop = (key, list, wait) => {
  const now = list.map((x) => `${x.id}:${x.n}:${x.v}`).join('|'), [pop, setPop] = React.useState([]), seen = key ? BEAT_QUEST_MARK_SEEN.get(key) : null;
  const fresh = seen ? list.filter((x) => { const p = seen[x.id]; return !p || (Number.isFinite(x.n) && x.n > p[0]) || (p[1] !== x.v && !(Number(x.n) < p[0]) && x.id !== 'sh'); }).map((x) => x.id) : [];
  React.useLayoutEffect(() => {
    if (wait || !key) return undefined; if (BEAT_QUEST_MARK_SEEN.size > 24) BEAT_QUEST_MARK_SEEN.clear();
    BEAT_QUEST_MARK_SEEN.set(key, Object.fromEntries(list.map((x) => [x.id, [Number.isFinite(x.n) ? x.n : 0, x.v]]))); if (fresh.length) setPop(fresh); return undefined;
  }, [key, now, wait]);
  React.useEffect(() => { if (!pop.length) return undefined; const t = setTimeout(() => setPop([]), 900); return () => clearTimeout(t); }, [pop]); // 光っている間に次の変化が来ても、必ず片づける
  return { pop, hold: wait ? fresh : [] };
};
// 画面の並びでは、同じ絵の印を1つにまとめる(武器の技の分と EX の分など)。残りは長い方。窓の中では1つずつ分けて見せる
const beatQuestMarkMerge = (list) => {
  const out = []; for (const x of list) { const k = out.findIndex((y) => y.ic === x.ic && y.bad === x.bad), y = out[k]; if (!y) { out.push({ ...x, ids: [x.id] }); continue; } const long = (Number(x.n) || 0) > (Number(y.n) || 0) ? x : y; out[k] = { ...y, n: long.n, ex: long.ex, ids: [...y.ids, x.id] }; } return out;
};
// ① 印の並び。入りきらない時は、最後の1つ分を「+2」にする(新しく入った物は、隠れる側に回さない)
const BeatQuestMarkRow = ({ list: all, cap: max, pop, children = null, className = '', quirks = [] }) => {
  const list = beatQuestMarkMerge(all), cap = max - quirks.length, popping = (x) => x.ids.some((id) => pop.pop.includes(id)), over = list.length > cap, room = over ? cap - 1 : cap, hot = list.filter(popping).slice(0, room), base = list.filter((x) => !hot.includes(x)).slice(0, room - hot.length), show = list.filter((x) => hot.includes(x) || base.includes(x));
  return <div className={`bqm-row ${className}`} role={list.length || quirks.length ? 'img' : undefined} aria-label={list.length || quirks.length ? [...quirks, ...all].map((x) => `${x.name} ${x.v} ${x.left}`).join('、') : undefined} data-beat-quest-marks={all.length}>{children}{quirks.map((x) => <BeatQuestMark key={x.id} id={x.id} ic={x.ic} off={x.off} n={x.n} pop={!x.off && pop.pop.includes(x.id)} />)}{show.map((x) => <BeatQuestMark key={x.id} {...x} pop={popping(x)} hide={x.ids.every((id) => pop.hold.includes(id))} />)}{over ? <em className="more">+{list.length - show.length}</em> : null}</div>;
};

// ④ 条件がそろって強くなっている技。{ ic, pct 今の上がり, why 短い訳, spend 使い切るか } か null
//   計算(beatQuestArmHit)の own と同じ数を読む。組み合わせの上限で頭打ちになる時は、本当に増える分だけを出す
const beatQuestTechHot = (b, i, t) => {
  if (!b || !b.armed || b.over || !t || t.help) return null; const R = beatQuestTechRole(t); if (!R) return null;
  const m = b.members[i], good = beatQuestElVs(m.el || beatQuestElOf(m.sp), b.foe.el || beatQuestElOf(b.foe.sp)) === 'good', H = beatQuestArmHit(b, i, t, { good }); if (!(H.own > 0)) return null;
  const a = m.ab, f = b.foe.ad, rest = (1 + beatQuestArmOn(a, 'atkUp')) * (1 + beatQuestArmOn(f, 'defDown')) * (good ? 1 + beatQuestArmOn(f, 'elWeak') : 1), top = BEAT_QUEST_ARM_RULE.mulMax, pct = Math.round((Math.min(top, rest * (1 + H.own)) / Math.min(top, rest) - 1) * 100);
  if (!(pct > 0)) return null;
  return { pct, spend: !!(R.spendBuff || R.spendWeak), ...(R.spendBuff && H.n ? { ic: 'spend', why: `強化 ${H.n}つ` } : (R.spendWeak || R.perWeak) && H.n ? { ic: R.spendWeak ? 'spend' : 'elWeak', bad: true, why: `弱体 ${H.n}つ` } : R.vsDefDown && beatQuestArmOn(f, 'defDown') > 0 ? { ic: 'defDown', bad: true, why: '防御ダウン中' } : R.first && !b.armActed ? { ic: 'first', why: '1手目' } : { ic: 'fist', why: `連続 ${(m.fist && m.fist.n) || 1}回` }) };
};
const BeatQuestHotTag = ({ hot, lo = false }) => <span className={`bqm-hot${lo ? ' lo' : ''}`} data-beat-quest-tech-hot={hot.pct} aria-hidden={lo || undefined} aria-label={lo ? undefined : `${hot.why}で ダメージ +${hot.pct}%`}><BeatQuestMark ic={hot.ic} bad={!!hot.bad} size={18} /><span>+{hot.pct}%</span></span>;

// ② 押した時の窓の中身。上に敵と味方の顔を並べ、窓を閉じずに見くらべられる
const BeatQuestMarkSheet = ({ b, who, onWho }) => {
  const foe = who === 'foe', m = foe ? b.foe : b.members[who], list = beatQuestMarkList(b, who), nameOf = (x) => x.name || beatQuestMonName(x.sp), foeEl = b.foe.el || beatQuestElOf(b.foe.sp), el = foe ? foeEl : m.el || beatQuestElOf(m.sp), vs = foe ? '' : beatQuestElVs(el, foeEl), weak = foe ? beatQuestElWeak(foeEl) : [], hl = foe || !(m.hp > 0) ? 0 : beatQuestHateLevel(Array.isArray(b.hate) ? b.hate[who] : 0), traits = foe && b.foe.port ? beatQuestPortTraitMarks(b) : [], quirks = foe ? beatQuestQuirkMarks(b) : [], total = (k) => beatQuestMarkList(b, k).length + (k === 'foe' ? beatQuestQuirkMarks(b).length : 0), left = (t) => (/^あと\d/.test(t) ? <>あと<strong>{t.match(/\d+/)[0]}</strong>{t.replace(/^あと\d+/, '')}</> : t);
  const face = (x) => (typeof BeatQuestFace === 'function' && x !== b.foe ? <BeatQuestFace m={x} size={32} /> : <img src={beatQuestFaceSrc(x.look || x.sp)} alt="" />);
  return <div className="bqm-sheet" data-beat-quest-mark-sheet={who}>
    <div className="tabs" role="group" aria-label="見る相手">{['foe', ...b.members.map((_, i) => i)].map((k) => { const x = k === 'foe' ? b.foe : b.members[k], n = total(k); return <button key={k} type="button" className={`${k === 'foe' ? 'foe' : ''}${!(x.hp > 0) ? ' down' : ''}`} aria-pressed={k === who} aria-label={`${nameOf(x)}・${n}個`} data-beat-quest-mark-tab={k} onClick={() => onWho(k)}>{face(x)}{n ? <b>{n}</b> : null}</button>; })}</div>
    <p className="who"><BeatQuestEl el={el} /><b>{nameOf(m)}</b>{vs === 'good' ? <span className="good">得意</span> : vs === 'bad' ? <span className="bad">苦手</span> : null}{weak.length ? <span>苦手{weak.map((w) => <BeatQuestEl key={w} el={w} s />)}</span> : null}{hl ? <span>ヘイト<BeatQuestFlames n={hl} size={12} /></span> : null}</p>
    {list.length || traits.length || quirks.length ? <ul>{quirks.map((x) => <li key={x.id} data-beat-quest-mark-row={x.id} className={x.off ? 'off' : ''}><BeatQuestMark ic={x.ic} off={x.off} size={34} /><div><small>{x.name}<em className="q">ボス特性</em></small><b className="say" style={JA_LABEL_STYLE}>{x.v}</b></div><i className="left">{left(x.left)}</i></li>)}{traits.map((x, k) => { const t = BEAT_QUEST_MARK_TRAIT[x.k] || ['shield', false]; return <li key={`t${k}`}><BeatQuestMark ic={t[0]} bad={t[1]} size={34} /><div><small>敵の特徴</small><b>{x.t}</b></div></li>; })}
      {list.map((x) => <li key={x.id} data-beat-quest-mark-row={x.id} className={x.bad ? 'bad' : ''}><BeatQuestMark ic={x.ic} bad={x.bad} ex={x.ex} size={34} /><div><small>{x.name}{x.ex ? <em>EX・合体技</em> : null}</small><b style={JA_LABEL_STYLE}>{x.v}</b></div><i className="left">{left(x.left)}</i></li>)}</ul>
      : <p className="none">{m.hp > 0 ? 'いま効いている効果はありません' : '戦闘不能'}</p>}
  </div>;
};
const BEAT_QUEST_MARK_CSS = `
.bqm{--b:calc(var(--q,22px) * .54);position:relative;flex:none;display:block;width:var(--q,22px);height:var(--q,22px);font-style:normal}
.bqm svg{display:block!important;flex:none!important;width:100%!important;height:100%!important;overflow:visible}
.bqm .n{position:absolute;font-style:normal!important;right:-3px;bottom:-3px;font:900 var(--b)/1 'Arial Black','Noto Sans JP',sans-serif;letter-spacing:-.04em;color:#fff;-webkit-text-stroke:3px #1b0f05;paint-order:stroke;font-variant-numeric:tabular-nums}
.bqm.hide{visibility:hidden}.bqm.pop{z-index:2;animation:bqmPop .52s cubic-bezier(.2,1.5,.4,1) both}.bqm.pop::after{content:'';position:absolute;inset:-5px;border:2px solid #fff3b8;border-radius:50%;animation:bqmRing .52s ease-out both;pointer-events:none}
@keyframes bqmPop{0%{transform:scale(.2);opacity:0}45%{transform:scale(1.5);opacity:1}100%{transform:none}}@keyframes bqmRing{0%{transform:scale(.4);opacity:0}30%{opacity:1}100%{transform:scale(1.55);opacity:0}}
.bqm-row{display:flex;align-items:center;gap:6px;min-width:0}
.bqm-row .more{flex:none;font:900 12px/1 'Arial Black','Noto Sans JP',sans-serif;font-style:normal;font-variant-numeric:tabular-nums}
/* 敵: ライフの帯のすぐ下 */
.bqp-sub .bqm-row{--q:25px;gap:5px;padding:1px 4px 3px 1px;cursor:pointer}.bqp-sub .bqm-row .more{color:#fff3d6;text-shadow:0 1px 2px #000,0 0 3px #000}
.bqp-sub .tag .bqm{margin:-3px 0 -3px -4px}
.bqp-field .bqm-foe{position:absolute;z-index:3;left:52%;right:0;top:92px;bottom:calc(var(--pb,20%) + 62px);margin:0;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}.bqp-field .bqm-foe:focus-visible{outline:2px solid #ffdf6b;outline-offset:-4px}
/* 味方: 札の一番下の1行。だれにも印が無い間は、前と同じ細い行にして、戦場の高さを取らない */
.bqp-mem[data-beat-quest-marks-open]{cursor:pointer;-webkit-tap-highlight-color:transparent}.bqp-mem .nm .vs{flex:none;width:0;height:0;margin-left:-2px;border:4px solid transparent}.bqp-mem .nm .vs.good{border-top:0;border-bottom:7px solid #1f8a3d}.bqp-mem .nm .vs.bad{border-bottom:0;border-top:7px solid #a3231a}
.bqv-camp .bqp-main .bqp-mem .marks{display:flex;flex-wrap:nowrap;height:14px;min-height:14px;margin:2px 0 0;overflow:visible;padding:0;border:0;background:none;font:inherit;color:inherit}.bqp-mem .marks .bqv-chip{flex:none}.bqp-mem .marks .more{color:#3a2413}
.bqp-mem .marks .danger{padding:0 4px;border-radius:3px;background:#b3261e;color:#fff;font-size:10px;font-weight:900;line-height:16px}
.bqv-camp .bqp-main:not(.bqp-wide) .bqp-party:has(.bqm) .bqp-mem .marks{height:24px;min-height:24px}
/* ④ 条件がそろった技: 札の木が熱を持った色になり、左上に「印 +45%」の金の板。光が1回だけ走る */
.bqv-camp .bqp-main .bqv-techs:has(.bqm-hot){row-gap:12px}.bqv-camp .bqp-main .bqv-techs:has(>.bqv-tech:nth-child(-n+2) .bqm-hot){padding-top:11px}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech[data-bq-hot]{padding-top:12px}.bqv-camp .bqv-tech[data-bq-hot]{position:relative;isolation:isolate;overflow:visible}
.bqv-tech[data-bq-hot]::before{content:'';position:absolute;z-index:-1;inset:2px;background:linear-gradient(100deg,#ff9a3a,#d9620f 50%,#a33c0a),url('images/ui/beat-quest-battle/battle-btn.png') center/100% 100%;background-blend-mode:overlay;box-shadow:inset 0 0 0 1.5px #ffbe4a,inset 0 2px 0 1.5px #ffe7a0;pointer-events:none}
.bqv-camp .bqv-tech[data-bq-hot] :is(.mhqb-fxc,.bqp-nums strong){color:#ffe98a}
.bqm-hot{position:absolute;z-index:2;left:-3px;top:-10px;display:flex;align-items:center;gap:2px;height:20px;padding:0 7px 0 2px;background:linear-gradient(#ffe89a 0 46%,#f2b632 46%);border:1.5px solid #4a2506;border-radius:4px;box-shadow:0 2px 0 #4a2506;color:#4a1402;font:900 14px/1 'Arial Black','Noto Sans JP',sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqm-hot .bqm{margin:-2px 0 0 -3px}
.bqv-tech[data-bq-hot]::after{content:'';position:absolute;inset:3px;pointer-events:none;background:linear-gradient(100deg,#fff0 40%,#fff6c8b0 50%,#fff0 60%) 130% 0/260% 100% no-repeat;animation:bqmShine .75s .25s ease-out both}
@keyframes bqmShine{from{background-position:130% 0;opacity:1}to{background-position:-40% 0;opacity:0}}
.bqv-camp .bqv-tech:has(.bqm-hot) .bqp-cnt[data-beat-quest-perk-boost]{right:1px;padding:0 3px;font-size:10px;letter-spacing:-.6px}
/* 縦の低い画面と、横 */
@container bqcamp (max-height:655px){.bqp-sub .bqm-row{--q:22px}.bqv-camp .bqp-main .bqp-mem .marks{--q:18px;height:12px;min-height:12px;margin-top:1px}.bqv-camp .bqp-main:not(.bqp-wide) .bqp-party:has(.bqm) .bqp-mem .marks{height:18px;min-height:18px}.bqv-camp .bqp-main .bqp-mem .bqm-row{gap:5px}.bqm-hot{height:18px;font-size:13px}}
@container bqcamp (max-height:655px) and (max-aspect-ratio:1/1){.bqv-camp .bqp-main:not(.bqp-wide) .bqp-mem:has(.bqx-g.full) .marks{margin-top:-2px}} /* 満タンの板は余りが3px大きいので、その分を戻して、戦場の高さを変えない */
/* 一番低い縦: 札の高さを増やさないよう、目印は「威力・ガッツ」の行の右へ小さく入れる(印の絵は省く。訳は下の効果の字にある) */
.bqp-nums .bqm-hot.lo{display:none}
@container bqcamp (max-width:425px) and (max-height:620px){.bqv-camp .bqp-main:not(.bqp-wide) .bqv-techs:has(.bqm-hot){row-gap:3px;padding-top:3px}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech[data-bq-hot]:not(.rest){padding-top:2px}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech[data-bq-hot]:has(>.arm):not(.rest){padding-top:6px}.bqp-main:not(.bqp-wide) b>.bqm-hot{display:none}
.bqp-main:not(.bqp-wide) .bqp-nums .bqm-hot.lo{display:flex;align-self:center;position:static;height:14px;padding:0 2px;border-width:1px;box-shadow:0 1px 0 #4a2506;font-size:10px;letter-spacing:-.07em}.bqp-main:not(.bqp-wide) .bqp-nums:has(.lo){gap:2px}.bqp-main:not(.bqp-wide) .bqp-nums .bqm-hot.lo .bqm{display:none}}
.bqv-camp .bqp-main.bqp-wide .bqp-mem .marks{--q:19px;position:absolute;right:10px;top:19px;height:19px;min-height:0;margin:0}.bqp-wide .bqp-mem:has(.gn.hp) .marks{visibility:hidden}
/* 横は、上の札の字が下まで来るので、札の中の「ランク」の行の左へ入れる */
.bqv-camp .bqp-main.bqp-wide .bqv-techs:has(.bqm-hot){row-gap:3px;padding-top:3px}.bqp-wide .bqm-hot{position:static;order:1;flex:none;height:16px;margin:0 0 1px;padding-right:5px;font-size:12px;border-width:1px;box-shadow:0 1px 0 #4a2506}.bqp-wide .bqm-hot .bqm{--q:16px!important;margin:-1px 0 0 -2px}
.bqv-camp .bqp-wide .bqv-tech[data-bq-hot]:not(.rest) b em:not(.n){flex:1 1 calc(100% - 22px)}.bqv-camp .bqp-wide .bqv-tech[data-bq-hot]:not(.rest) b i{order:2;flex:1 1 0;min-width:0}
@container bqcamp (min-width:701px) and (min-aspect-ratio:1/1){.bqv-camp .bqp-main.bqp-wide .bqv-tech[data-bq-hot]:not(.rest){padding-block:7px}.bqv-camp .bqp-main.bqp-wide .bqv-tech[data-bq-hot]>.bqp-nums{margin-block:-3px -2px}.bqp-wide .bqm-hot{height:15px;margin:0}}
/* 低い横: 「ランク」の行が無いので、名前の右に小さく。印の絵は出さない(訳は下の効果の字にある) */
@container bqcamp (max-width:700px) and (min-aspect-ratio:1/1){.bqv-camp .bqp-wide .bqv-tech[data-bq-hot]:not(.rest) b em:not(.n){flex:1 1 0}.bqp-wide .bqm-hot{height:13px;padding:0 3px;font-size:10px}.bqp-wide .bqm-hot .bqm{display:none}}
/* 窓: 紙の上に、印・効き目・残りを1行ずつ */
.bqm-sheet .tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:7px 0 2px}
.bqm-sheet .tabs button{position:relative;display:grid;place-items:center;min-height:46px;padding:0;border:0;border-bottom:3px solid #8d6e4966;background:#b9986a33;cursor:pointer}.bqm-sheet .tabs button.down{opacity:.5}
.bqm-sheet .tabs button[aria-pressed=true]{background:#fff6d6;border-bottom-color:#c0392b;box-shadow:inset 0 0 0 1.5px #8d6e49}
.bqv-camp .bqm-sheet .tabs :is(img,canvas){width:36px!important;height:36px!important;box-sizing:border-box;object-fit:contain;border-radius:50%;border:2px solid #2f7a55;background:#e8dcc0}.bqv-camp .bqm-sheet .tabs .foe img{border-color:#b3261a;background:#54211a}
.bqm-sheet .tabs b{position:absolute;right:6px;top:2px;min-width:17px;padding:0 3px;border-radius:9px;background:#3a2413;color:#fff3d6;font-size:11px;font-weight:900;line-height:17px;text-align:center}
.bqv-camp .bqm-sheet .who{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;margin:6px 0 2px;font-size:11px;font-weight:800;color:#5b4028}.bqm-sheet .who b{font:900 16px/1.3 var(--bq-serif);color:#35271b}.bqm-sheet .who span{display:inline-flex;align-items:center;gap:3px}.bqm-sheet .who .good{color:#1f6b45}.bqm-sheet .who .bad{color:#a02617}
.bqv-camp .bqm-sheet ul{margin:0;padding:0;list-style:none}.bqv-camp .bqm-sheet li{display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;gap:9px;min-height:46px;padding:5px 2px}
.bqm-sheet li div{min-width:0}.bqm-sheet li small{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;line-height:1.3;color:#6d4f33}.bqm-sheet li small{flex-wrap:wrap;gap:0 6px}.bqm-sheet li small em{white-space:nowrap;padding:0 5px;border-radius:3px;background:#3a2413;color:#ffe25c;font-size:10px;font-style:normal;line-height:15px}
.bqm-sheet li b{display:block;font-size:15px;font-weight:900;line-height:1.3;color:#35271b}
.bqm-sheet li small em.q{background:#8a2f4a;color:#fff}.bqm-sheet li b.say{font-size:13px;line-height:1.4}.bqm-sheet li.off div{opacity:.66}
.bqm-sheet li .left{font-style:normal;font-size:11px;font-weight:800;color:#5b4028;text-align:right;white-space:nowrap}.bqm-sheet li .left strong{margin:0 1px;font-size:18px;font-weight:900;color:#35271b;font-variant-numeric:tabular-nums}
.bqv-camp .bqm-sheet .none{margin:18px 0;text-align:center;font-weight:800;color:#5b4028}
@container bqcamp (max-width:360px){.bqv-camp .bqm-sheet li{gap:7px}.bqm-sheet li b{font-size:13px}.bqm-sheet li .left{font-size:10px}.bqm-sheet li .left strong{font-size:16px}}
@container bqcamp (min-aspect-ratio:1/1){.bqv-camp .bqm-sheet li{min-height:40px;padding:3px 2px}.bqm-sheet .tabs{margin-top:4px}}
@media(prefers-reduced-motion:reduce){.bqm.pop,.bqm.pop::after{animation:none}.bqm.pop::after{display:none}.bqv-tech[data-bq-hot]::after{content:none}}
`;
