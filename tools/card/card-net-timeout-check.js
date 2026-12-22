// MFバトルカード: 返事が来ない通信を8秒で打ち切ること・読めなかった時を「0件」「登録なし」「準備中」と見せないこと(2026-12-22 総点検 168・173・174・179・181〜185番)
//   使い方: node tools/card/card-net-timeout-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', f), 'utf8');
let fail = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok ? '' : ` — ${detail}`}`); if (!ok) fail++; };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error(`切り出せません: ${a}`); return s.slice(i, j); };
const share = read('95-card-deck-share.jsx'), tour = read('99-card-tournament.jsx'), cup = read('99-card-cup.jsx'), prize = read('99-card-cup-prize.jsx'), multi = read('91-card-battle-multi.jsx');
const src = `let _cardShareUnavailable = false; const CARD_SHARE_TABLE = 't';\n${cut(share, 'const cardShareRpc = async', '// 登録・登録し直し。')}\n${cut(share, '// 戦う相手の一覧(区切り③)', '// 「おすすめ」')}
${cut(tour, 'let _cardTourUnavailable', '// ---- 日付')}\n${cut(cup, '// 公開の一覧。null', '// 通信できなかったときの画面')}\n${cut(prize, 'const cardCupPrizeRpc = async', 'const cardCupPrizeItemsList')}
this.E = { cardShareFetchMineState, cardShareFetchMine, cardShareFetchListOrNull, cardShareFetchList, cardCupList, cardCupFind, cardCupView, cardCupListDone, cardCupMineWithHosting, cardCupPrizeRpc };`;
// timers … 打ち切りの時計はすぐ鳴らす(待ち時間が8秒であることは、頼んだ長さで見る)
const make = (fetchImpl, waits = []) => { const ctx = vm.createContext({ JSON, Math, Number, String, Array, Object, Promise, Date, console, AbortController, SB_HEADERS: {}, SUPABASE_URL: '', _isMissingTableError: () => false,
  cardShareNormalizeTactics: (x) => x || {}, cardCupNormalizeRow: (x) => x || null, cardCupNormalizeView: (x) => x || null, setTimeout: (f, ms) => { waits.push(ms); return setTimeout(f, 20); }, clearTimeout, fetch: fetchImpl }); vm.runInContext(src, ctx); return ctx.E; };
const hang = (_u, o) => new Promise((_, no) => { if (o && o.signal) o.signal.addEventListener('abort', () => no(Error('abort'))); });
const answer = (v) => async () => ({ ok: true, status: 200, text: async () => JSON.stringify(v), json: async () => v });
const inTime = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r('待ち続けた'), 1500))]);
(async () => {
  const waits = []; const E = make(hang, waits); const G = make(answer([]));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const cases = [
    ['自分の登録', () => E.cardShareFetchMineState('me'), { ok: false, row: null }, () => G.cardShareFetchMineState('me'), { ok: true, row: null }],
    ['ほかのブリーダーの一覧', () => E.cardShareFetchListOrNull({}), null, () => G.cardShareFetchListOrNull({}), []],
    ['個人杯の一覧', () => E.cardCupList(), 'fail', () => G.cardCupList(), []],
    ['自分の杯', () => E.cardCupMineWithHosting('me'), 'fail', () => G.cardCupMineWithHosting('me'), []],
  ];
  for (const [name, hung, a, empty, b] of cases) { const x = await inTime(hung()); check(`${name}: 返事が来なければ打ち切り、読めなかったと分かる`, same(x, a), JSON.stringify(x)); const y = await inTime(empty()); check(`${name}: 0件のときは、読めなかったとは言わない`, same(y, b), JSON.stringify(y)); }
  check('合言葉・杯の中身: 返事が来なければ「読めなかった」', (await inTime(E.cardCupFind('123456'))) === 'fail' && (await inTime(E.cardCupView(1, 'me'))) === 'fail');
  check('合言葉: 無い杯は「読めなかった」ではない', (await make(answer(null)).cardCupFind('123456')) === null);
  check('参加費・終わった杯も打ち切る', (await inTime(E.cardCupPrizeRpc('x', {}))) === null && same(await inTime(E.cardCupListDone()), []));
  check('待つのは8秒', waits.length >= 8 && waits.every((x) => x === 8000), waits.join());
  const half = make((u, o) => (/card_cup_hosting_of/.test(u) ? hang(u, o) : answer([{ id: 7 }])())); check('自分の杯: 片方だけ返事が来ないときは、届いた分を出す', same(await inTime(half.cardCupMineWithHosting('me')), [{ id: 7 }]));
  check('通信の口に、打ち切りの無い fetch が残っていない', [['95', share], ['99-tour', tour], ['99-cup', cup], ['99-prize', prize]].every(([, s]) => s.split('\n').filter((l) => /await fetch\(/.test(l)).every((l) => /signal:/.test(l))));
  const chat = vm.runInNewContext(`${cut(multi, 'const cardChatContact = ', '\n// ---- 部屋と通信')}\ncardChatContact`, { cardChatHira: (x) => x });
  check('コメント: 笑いの「www」は送れて、URL は止まる', !chat('それはないわwww') && !chat('wwwww') && chat('www.example.com') && chat('https://a.b') && chat('example.com'));
  check('時間切れの手が断られたら、ガッツを0枚で終える控えも消す(#10508 の続き)', /if \(CARD_PVP\.auto\(\(\) => step\(cardPvpTimeoutAct\(st\)\)\) === false\) gutsRef\.current = -1;/.test(multi));
check('遅れて返ったごほうびの印は、別の試合に付けない', /markRewarded: \(got, match = null\) => \{ if \(!s \|\| !s\.result \|\| \(match && match !== s\.match\)\) return;/.test(multi) && /markRewarded\(got, match\)\)\.catch\(\(\) => CARD_PVP\.markRewarded\(null, match\)\)/.test(multi));
console.log(fail ? `\n${fail}件のNGがあります` : '\nすべてOK'); process.exit(fail ? 1 : 0);
})();
