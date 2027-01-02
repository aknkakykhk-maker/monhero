// ==================== ビートクエストのターン制の戦いの部品(T1・2026-12-11) ====================
// クエストの画面(80-screen-rhythm-quest.jsx の BeatQuestScreen)の中で、戦いの途中だけ出す部品。画面そのものではないので 39 番台に置く
// 計算は 39-beat-quest-turn.jsx、戦いの状態(保存しない)は 80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE.battle。台帳 r1211-023・r1211-026。
// 画面: 上に敵(実装済みのマスモンの全身の絵・体力)・番の順(素早さ順・敵も含む)・3体のパーティ・下の板
//   味方の番 … 技を4つから選んで下の大きいボタン(わざの名前)→ 技の短い譜面(演奏画面)
//   敵の番   … 敵の技の予告(全体に少しずつ / 1体に大きく)→「防ぐ ▶」→ 敵の技の短い譜面
//   終わり   … 勝ち負け・与えたダメージ・経験値 →「戻る」
// 技を叩き終えて戻ると、直前の番の結果(成績・ダメージ / 防いだ割合・傷)と当たりの動きを出す。

// 物語の通し番号で、戦闘・技の演出・結果を同じ場所にそろえる。修行と今週のボスには使わない。
const BEAT_QUEST_STORY_BATTLE_BG = Object.freeze({
  // 第1章: お話と地図で見ている場所で戦う(第2話の草原は、元からの草原の絵 battle-bg.png のまま)
  1: 'bq_castle_cellar', 3: 'bq_village_day', 4: 'bq_windmill_hill', 5: 'bq_wheat_maze', 6: 'bq_village_day',
  7: 'bq_whisper_cave', 8: 'bq_watchtower', 9: 'bq_village_night', 10: 'bq_great_rock',
  11: 'bq2_fog_bridge', 12: 'bq2_lighthouse_day', 13: 'bq2_harbor_inn',
  14: 'bq2_pier', 15: 'bq2_pier', 16: 'bq2_breakwater_dawn', 17: 'bq2_lighthouse_night',
  18: 'bq2_breakwater_dawn', 19: 'bq2_undersea_hall', 20: 'bq2_undersea_hall',
  // 岬に色が戻るのは第30話の決着後の物語から。
  21: 'bq3_beach', 22: 'bq3_grove', 23: 'bq3_bell_town', 24: 'bq3_chest_cape', 25: 'bq3_herb_hill',
  26: 'bq3_island_quay', 27: 'bq3_storehouse', 28: 'bq3_storehouse', 29: 'bq3_beach', 30: 'bq3_chest_cape',
});
// 山場で移動する話だけ。第18話は防波堤から海底へ、第28話は倉庫から荷揚げ場へ。
const BEAT_QUEST_STORY_BOSS_BG = Object.freeze({ 14: 'bq2_library', 18: 'bq2_undersea_passage', 28: 'bq3_island_quay' });
// 日の光が届かない場所。戦場に重ねる夕日(39-beat-quest-foe-look.jsx の .bqfl-sun)を、小さい灯りに替える
const BEAT_QUEST_STORY_DIM_BG = new Set(['bq_castle_cellar', 'bq_whisper_cave', 'bq_village_night', 'bq2_harbor_inn', 'bq2_lighthouse_night', 'bq2_undersea_passage', 'bq2_undersea_hall', 'bq3_storehouse']);
const BEAT_QUEST_STORY_DIM_LIGHT = 'radial-gradient(34% 30% at 57% 40%,#ffb45c3d,transparent 78%),radial-gradient(90% 80% at 56% 46%,transparent 52%,#160c1c8c)';
// 第2話「色の抜けた草原」: お話と地図と同じに、初めて勝つまでは戦いの背景も色が抜けている。歌を取りもどす(ボスに勝つ)と色が戻る(初めての人の通し N34)
//   now … この端末で、まだ第2話を終えていない(物語の記録を読む・書くたびに beatQuestArmReachNote が覚え直す)/ seed … 色の抜けたまま始めた戦い。勝って記録が書かれた後も、最後の1撃の舞台と結果の画面が「この戦いで色が戻った」と分かるように覚える
const BEAT_QUEST_PALE = { story: 2, src: 'images/ui/beat-quest-battle/battle-bg-pale.webp', now: false, seed: null };
const beatQuestPaleRun = (b) => { const run = b && b.run; return !!(run && run.story === BEAT_QUEST_PALE.story && !run.train && !run.cond && run.seed !== undefined && run.seed === BEAT_QUEST_PALE.seed); };
// back … 結果の画面だけ true(ここで色が戻る)。最後の1撃の舞台・経験値の場面は、勝ちが決まった後も色が抜けたまま
const beatQuestPaleOf = (b, back) => {
  const run = b && b.run; if (!run || run.story !== BEAT_QUEST_PALE.story || run.train || run.cond) return false;
  const won = b.over === 'win' && !!b.foe && b.foe.kind === 'boss'; if (BEAT_QUEST_PALE.now && !won && run.seed !== undefined) BEAT_QUEST_PALE.seed = run.seed;
  return won ? !back && beatQuestPaleRun(b) : BEAT_QUEST_PALE.now || beatQuestPaleRun(b);
};
const beatQuestStoryBattleBgStyle = (b, back = false) => {
  const run = b?.run;
  if (run?.mugen) return { '--bq-ch2-battle-bg': `url("${SURE_BG.url(beatQuestMugenArt(run.pic))}")` };
  if (beatQuestPaleOf(b, back)) return { '--bq-ch2-battle-bg': `url("${SURE_BG.url(BEAT_QUEST_PALE.src)}")` };
  // 第3章の修行の場は、その場所の絵で戦う(第1・2章の修行は共通の草原のまま)
  const spot = run && /^c3_/.test(run.train || '') && typeof beatQuestTrainSpot === 'function' ? beatQuestTrainSpot(run.train) : null; if (spot) return { '--bq-ch2-battle-bg': `url("${SURE_BG.url(spot.pic)}")`, '--bq-bg-y': '47%' /* 手前の地面が広い絵なので、横画面でも景色が入る高さに */ };
  if (!Number.isInteger(run?.story) || run.train || run.cond || typeof STORY_SCENE_IMAGES === 'undefined') return undefined;
  // 第4章以降は台本の山場の場所で3戦。仮絵を差し替える時も物語側の対応表だけを直す。
  const place = run.story >= 31 ? beatQuestStoryEpisode(run.story)?.boss?.[0]?.bg : null;
  const moved = b.foe?.kind === 'boss' || (run.step > 0 && (run.story === 14 || run.story === 18));
  const key = place ? (BEAT_QUEST_STORY_BG[place] || place) : (moved && BEAT_QUEST_STORY_BOSS_BG[run.story]) || BEAT_QUEST_STORY_BATTLE_BG[run.story];
  const src = key && STORY_SCENE_IMAGES[key];
  return src ? { '--bq-ch2-battle-bg': `url("${SURE_BG.url(src)}")`, ...(BEAT_QUEST_STORY_DIM_BG.has(key) ? { '--bqfl-sun': BEAT_QUEST_STORY_DIM_LIGHT } : {}) } : undefined;
};

// 斜体の数字の書体(10文字＋桁区切りだけの自作)。戦いのほか、レベルアップの場面(39-beat-quest-lvup.jsx)でも使う
const BEAT_QUEST_NUM_FACE = `@font-face{font-family:BqImpactDigits;src:url(data:font/woff;base64,d09GRgABAAAAAAV4AAoAAAAABpQAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAABPUy8yAAABZAAAAC4AAABgRrpDuGNtYXAAAAGsAAAANQAAADwAWQCEZ2x5ZgAAAgAAAAKiAAADBqUmgVVoZWFkAAAA9AAAADYAAAA2JkAPMWhoZWEAAAEsAAAAHgAAACQFEgFuaG10eAAAAZQAAAAWAAAAMBceAFhsb2NhAAAB5AAAABoAAAAaBOsEGW1heHAAAAFMAAAAGAAAACAAEAAgbmFtZQAABKQAAACPAAAA/G8ZcRVwb3N0AAAFNAAAAEIAAACApK7oMQABAAAAAQAAFr4pC18PPPUAAQPoAAAAAOJ/ZgAAAAAA4n9mAAAI/5UCJAK8AAAAAwACAAAAAAAAeJxjYGRgYPrxPwxI8jJw/P/HxM8AFEEBPAB0ggSDAAB4nGNgZGBg4GGQY2BmAAEmBjQAAATYADF4nGNgZnzL3MLAysDCQBgwInPsgQBI6TBYMv34H8bAwPSDYRWaegUGBgAZNAb3AAB4nGN8xcDAxMvAQQxm2MTAAQBDXgKMAAB4nGNgYGBiYGBgBmIRIMkIplkYNIA0G5BmBMrqMFj+/w/k6zAY/P////7/i2BVQAAAjMgI1wAAAAAAAAAAIQA5AF0AjQCpAM4A+wESAUYBcwGDAAB4nGNgYpBjYGASZ9rDwM7Az8BgLmyuKM7MrmgubmwurK7MLqeRxyjlqZv977mzSqmmklyuxTTG+e0p/zQbV+saMOYomTIwMDJ4AYmtTLsYuBgYhM2NmY2B2o2F2UPmrDHzl/+3RSFeqYbx1oO/B6urGVMdQOqB9jCJAW0UAak3NxbnZ1ZkV7RnAVrH7uMU8iCEL/CePaO90r8InrA7puzyeTrSTDwlNuFT41Z719SWrrNxkVUxB5mjBDRHAGiODNQcdnYgUlZXNxcFut5cXdkcTLKzO7sFPwoS8rQTqvgSyDRNJUaTS7VAJkmdQ7xIQ5iJqcEqbK+7/b7UsEglayn1eLkm5QhFbS2g0QzKQEveAs3nYuAF2iAM8pkyu7I5yFz9/3O0/RQtebp4ntWWijHKMc7751TX0FD3CuYuEaA+YaAuoM/YQS5TVDc3Fwc7S7GDsUfp31/FC5Fief/++LJOYlSO0eCU+feMaU/95OCHZaGRkoYSWvEqIBcAfcbECzRJkEES5kd1kI/MoUZC/MnuFJp+wl3FRaXYkctgfTjQ2L9hE5ULlLlk4y0Zf9c7Ocbyi/omyIW+K8ix1dLOVFMAutEOaLIK0GROsBsZlRnNgV6LYzym9O/xUkZJ8WX8tUx7pv29xSSiasXADHYHG1A1L4Mogyw4liGBDfKVujjUFTDXhOR8ChF0dRLM/fcnRMDfIkc+W5VTNktTUilemV0qRY3JNz9qi3vAqtz0Nb7WX9RVElTUL6ip+CipMUDSoiDCv8bApAiMUEjAgRkQG7zLf4Sr+yef8VMI1Ciy5jZZG9EnmWTDJZ+lz2RXl/wvvdTbJ0ZEwrlUI8xfQyNZSx/oX47/UxnmM/QzsAHTuDE7KBb1C7j87PVF+5OnlwAA7DSyGwAAeJxtirEKgzAURY8apC0USqF76NjVtVPoLuIXCBYJhghBHPvtTWIoGfrgPc697wAnPhSEKTjGG6ZE+LRzxY1zYpE5NQfu/luIYF55JC59/0xc+faVWGROzQWrOtmvTs9vtZjxF2Tr9KTtYOTWqG7vUHRIelYcmpnQLBjGPx9JG3nyaxm8Jdloopl5X6WMIPIAeJx9xbkNgDAABMFbA+aVaAXz0w8Sck7/IricSUZB/waJQEFJRaSmoaWj1xjv/OR3csnNbnGr29zuDne66wNHcRdcAAA=) format('woff');font-weight:900;font-display:swap;unicode-range:U+002C,U+0030-0039}`;
const BEAT_QUEST_BATTLE_CSS = `
.bqb{position:relative;width:100%;min-height:54px;margin:4px 0 5px;padding:0 12px 0 60px;display:flex;align-items:center;justify-content:center;border-radius:12px;border:2px solid var(--e);color:#fff;font-size:20px;font-weight:900;line-height:1;white-space:nowrap;
  background:linear-gradient(180deg,var(--f1) 0 54%,var(--f2) 54% 100%);box-shadow:0 4px 0 var(--u);text-shadow:0 2px 0 var(--u),0 0 1px var(--u);transition:transform 60ms ease-out,box-shadow 60ms ease-out;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.bqb::before{content:'';position:absolute;left:66px;right:10px;top:3px;height:2px;border-radius:2px;background:#fff;opacity:.45;pointer-events:none}
.bqb:enabled:active{transform:translateY(3px);box-shadow:0 1px 0 var(--u)}
.bqb .md{position:absolute;left:-4px;top:50%;transform:translateY(-52%);width:58px;height:58px;border-radius:999px;display:flex;align-items:center;justify-content:center;border:3px solid var(--e);background:radial-gradient(circle at 50% 38%,var(--f1),var(--f2) 70%);box-shadow:0 3px 0 var(--u)}
.bqb .md svg{width:38px;height:38px;filter:drop-shadow(0 2px 0 rgba(0,0,0,.35))}
.bqb span{min-width:0;overflow:hidden;text-overflow:ellipsis;letter-spacing:.12em;margin-left:-24px}
.bqb.long span{font-size:16px;letter-spacing:0;margin-left:0}
.bqb.def span{letter-spacing:.3em}
.bqb.atk{--f1:#ff8a4c;--f2:#e2361c;--e:#ffd2b8;--u:#6e1408}
.bqb.heal{--f1:#4ade80;--f2:#15803d;--e:#c9f7d9;--u:#073d1d}
.bqb.buff{--f1:#d779f0;--f2:#9333ea;--e:#f3d5ff;--u:#3b0c63}
.bqb.debuff{--f1:#a78bfa;--f2:#6d28d9;--e:#e2d7ff;--u:#2a1068}
.bqb.def{--f1:#6aa8ff;--f2:#2457d6;--e:#cfe2ff;--u:#0d2463}
.mhqb-foe{position:relative;flex:1 0 200px;min-height:200px;border-radius:16px;border:1px solid #3b3566;background:radial-gradient(90% 70% at 50% 60%,#2a1650,#140f2a);overflow:hidden}
.mhqb-foe img.art{position:absolute;left:50%;bottom:0;height:92%;max-width:80%;transform:translateX(-50%);object-fit:contain}
.mhqb-foe img.art.hit{animation:mhqbHit .6s ease-out}
.mhqb-foe img.art.down{opacity:.45;filter:grayscale(.6)}
@keyframes mhqbHit{0%{filter:brightness(2.2)}20%{transform:translateX(calc(-50% - 10px))}40%{transform:translateX(calc(-50% + 8px))}60%{transform:translateX(calc(-50% - 4px))}100%{transform:translateX(-50%);filter:none}}
.mhqb-foe .tag{position:absolute;left:12px;top:12px;right:12px}
.mhqb-foe .tag b{font-size:16px;font-weight:900}
.mhqb-foe .tag small{margin-left:6px;font-size:11px;font-weight:700;color:#fca5a5}
.mhqb-hp{height:8px;margin-top:4px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
.mhqb-hp i{display:block;height:100%}
.mhqb-num{font-size:11px;font-weight:700;color:#e2e8f0;font-variant-numeric:tabular-nums}
.mhqb-run{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-run .step{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-run .step img,.mhqb-run .step i{width:32px;height:32px;flex:0 0 32px;border-radius:8px;object-fit:cover;background:#140f2a}
.mhqb-run .step i{display:flex;align-items:center;justify-content:center;font-style:normal;font-size:16px;font-weight:900;color:#94a3b8}
.mhqb-run .step small{font-size:11px;font-weight:900;color:#cbd5e1;white-space:nowrap;line-height:1.3}
.mhqb-run .step.now{border:2px solid #fde047}
.mhqb-run .step.done{opacity:.55}
.mhqb-foe .tag small.k-elite{color:#d8b4fe}
.mhqb-foe .tag small.k-mimic{color:#fde047}
.mhqb-foe .tag small.k-minion{color:#cbd5e1}
.mhqb-order{display:flex;align-items:center;gap:4px;min-height:36px}
.mhqb-order small{font-size:11px;font-weight:700;color:#cbd5e1;margin-right:4px}
.mhqb-order img{width:32px;height:32px;border-radius:8px;border:1px solid #3b3566;background:#1e1a36;object-fit:cover}
.mhqb-order img.now{border:2px solid #fde047}
.mhqb-order img.foe{border-color:#f87171}
.mhqb-party{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-mem{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-mem.now{border:2px solid #fde047}
.mhqb-mem.down{opacity:.4}
.mhqb-mem.hurt{animation:mhqbHurt .5s ease-out}
@keyframes mhqbHurt{0%{background:#7f1d1d}30%{transform:translateX(-6px)}60%{transform:translateX(5px)}100%{transform:none;background:#1e1a36}}
.mhqb-mem img{width:44px;height:44px;border-radius:12px;object-fit:cover}
.mhqb-mem b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-mem .mhqb-hp{width:80%}
.mhqb-log{word-break:auto-phrase;padding:8px 12px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;font-size:13px;font-weight:900;text-align:center;line-height:1.5}
.mhqb-log.foe{border-color:#93c5fd}
.mhqb-log.ally{border-color:#fde047}
.mhqb-panel{display:flex;flex-direction:column;gap:8px;padding:8px 16px calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #3b3566;background:#0f0b22}
.mhqb-panel h3{font-size:16px;font-weight:900}
.mhqb-panel .warn{font-size:13px;font-weight:700;color:#fca5a5}
.mhqb-techs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mhqb-tech{min-height:52px;padding:6px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-tech:active{transform:translateY(3px);box-shadow:none}
.mhqb-tech[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tech b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0}
.mhqb-tsheet.tech .mhqb-tech{display:flex;flex-direction:column;gap:2px;min-height:0}
.mhqb-tsheet.tech .mhqb-tech b{display:block;height:2.6em;line-height:1.3;white-space:normal;word-break:auto-phrase;overflow-wrap:anywhere;overflow:hidden}
.mhqb-tsheet.tech .mhqb-tech small i{font-style:normal;color:#cbd5e1;margin-right:4px}
.mhqb-tsheet.tech .mhqb-tech small{display:flex;flex-wrap:wrap;column-gap:6px;row-gap:0}
.mhqb-tsheet.tech .mhqb-tech small>*{white-space:nowrap}
.mhqb-tsheet.tech .mhqb-tech small i{margin-right:0}
.mhqb-tsheet.tech .mhqb-tech small .gt{color:#fde68a}
.mhqb-tsheet.tech .mhqb-tech b em.wp{display:inline-block;flex:none;overflow:visible;margin-left:4px;padding:0 4px;border-radius:4px;background:#fbbf24;color:#1e1a36;font-style:normal;font-weight:900;font-size:10px;line-height:1.5;vertical-align:1px;white-space:nowrap}
.mhqb-tsheet.tech .mhqb-tech b em.wp.auto{background:#7dd3fc}
.mhqb-tsheet.tech .mhqb-tech b em.wp.lost{background:#64748b;color:#fff}
.mhqb-tsheet.tech .mhqb-tech.lost{opacity:.5}
@media (max-width:359px){.mhqb-tsheet.tech .mhqb-tech small .hb{display:none}}
.mhqb-tsheet.tech .mhqb-tech.locked{opacity:.55;box-shadow:none}
.mhqb-tsheet.tech .mhqb-tech.look{background:#2a2350}
.mhqb-fxs{display:flex;gap:4px;flex-wrap:nowrap;overflow:hidden;min-height:16px}
.mhqb-fxc{display:inline-block;flex:none;font-style:normal;font-size:10px;font-weight:900;line-height:16px;padding:0 4px;border-radius:4px;white-space:nowrap;background:#6ee7b7;color:#064e3b}
.mhqb-fxc.foe{background:#c4b5fd;color:#2e1065}
.mhqb-tsheet .info dd .mhqb-fxc{margin-right:6px;vertical-align:1px}
.mhqb-tsheet .info dd b.dots{letter-spacing:1px;color:#fde047}
.mhqb-tsheet.tech{min-height:min(640px,calc(var(--mh-vh) - 190px))}
.mhqb-tsheet .info{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:14px;border:1px solid #3b3566;background:#141a36}
.mhqb-tsheet .info .nm{display:flex;align-items:baseline;gap:8px;min-width:0}
.mhqb-tsheet .info .nm b{font-size:16px;font-weight:900;line-height:1.3;min-width:0;word-break:auto-phrase;overflow-wrap:anywhere}
.mhqb-tsheet .info .nm i{font-style:normal;font-size:13px;color:#fde047;white-space:nowrap}
.mhqb-tsheet .info dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 8px;margin:0;font-size:11px;font-weight:700;line-height:1.5;color:#cbd5e1}
.mhqb-tsheet .info dt{color:#94a3b8;white-space:nowrap}
.mhqb-tsheet .info dd{margin:0;min-width:0;word-break:auto-phrase}
.mhqb-tsheet .info dd b{color:#fff;font-weight:900;margin-right:6px}
.mhqb-tech b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.mhqb-tech b i{font-style:normal;font-size:11px;color:#cbd5e1}
.mhqb-tech:disabled{opacity:.45;box-shadow:none}
.mhqb-tech small .cost{color:#cbd5e1}
.mhqb-tech small .cost i{font-style:normal}
@media (max-width:360px){.mhqb-tech small .cost{display:block}.mhqb-tech small .cost i{display:none}}
.mhqb-gut{width:80%;height:4px;border-radius:999px;background:#2a2450;overflow:hidden}
.mhqb-gut i{display:block;height:100%;background:#fbbf24}
.mhqb-panel .head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.mhqb-panel .head small{font-size:11px;font-weight:900;color:#fbbf24;white-space:nowrap}
.mhqb-acts{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px;align-items:end}
.mhqb-log.rest{border-color:#fbbf24}
.mhqb-tsheet{display:flex;flex-direction:column;gap:8px}
.mhqb-tsheet .who{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-tsheet .who button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:44px;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff}
.mhqb-tsheet .who button[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tsheet .who img{width:32px;height:32px;border-radius:8px;object-fit:cover}
.mhqb-tsheet .who b{font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-tsheet .cnt{font-size:13px;font-weight:900;display:flex;gap:8px;align-items:baseline}
.mhqb-tsheet .cnt small{font-size:11px;font-weight:700;color:#cbd5e1}
.mhqb-tsheet .who.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.mhqb-tsheet .who:not(:has(>:nth-child(3))){grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
.mhqb-tsheet .rank-h{display:flex;flex-direction:column;gap:2px}
.mhqb-tsheet .rank-h b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-tsheet .rank-h small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.mhqb-rank{display:flex;flex-direction:column;gap:4px;list-style:none;margin:0;padding:0}
.mhqb-rank li{display:grid;grid-template-columns:32px minmax(0,1fr) auto auto;align-items:center;gap:8px;min-height:44px;padding:4px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-rank .pl{font-size:16px;font-weight:900;text-align:center;font-variant-numeric:tabular-nums}
.mhqb-rank .nm{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-rank .faces{display:flex;gap:2px}
.mhqb-rank .faces img{width:28px;height:28px;border-radius:8px;object-fit:cover}
.mhqb-rank .sc{font-size:13px;font-weight:900;color:#fde68a;font-variant-numeric:tabular-nums;white-space:nowrap}
.mhqb-tsheet .who b.eq{font-size:11px;color:#fde68a}
.mhqb-drops{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));grid-auto-rows:1fr;gap:8px}
.mhqb-gear{display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 8px;border-radius:12px;border:1px solid #3b3566;border-left:4px solid;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-gear:active{transform:translateY(3px);box-shadow:none}
.mhqb-gear[aria-pressed="true"]{border-top:2px solid #fde047;border-right:2px solid #fde047;border-bottom:2px solid #fde047}
.mhqb-gear b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0}
.mhqb-gear b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.mhqb-gear b i{font-style:normal;font-size:11px}
.mhqb-gear small{font-size:11px;font-weight:700;line-height:1.4;word-break:auto-phrase}
.mhqb-gear small.slot{color:#cbd5e1}
.mhqb-gear small.gain{color:#a7f3d0}
.mhqb-gear small.cost{color:#fca5a5}
.mhqb-gear small.tech{color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-gear:disabled{opacity:.45;box-shadow:none}
.mhqb-gear.drop{border-top-color:#ef4444;border-right-color:#ef4444;border-bottom-color:#ef4444}
.mhqb-tech small{display:block;font-size:11px;font-weight:700;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-act{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.mhqb-act img,.mhqb-act i{position:absolute;opacity:0}
.mhqb-act .beam{left:50%;bottom:0;width:18px;height:62%;margin-left:-9px;border-radius:999px;background:linear-gradient(#fff,#fde68a 40%,rgba(253,230,138,0));transform-origin:50% 100%;animation:mhqbBeam .9s ease-out forwards}
@keyframes mhqbBeam{0%{opacity:1;transform:scaleY(0)}35%{opacity:1;transform:scaleY(1)}100%{opacity:0;transform:scaleY(1) scaleX(3)}}
.mhqb-act .glow{left:50%;top:38%;width:180px;height:180px;margin:-90px 0 0 -90px;animation:mhqbPop .9s ease-out .3s forwards}
@keyframes mhqbPop{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.4)}}
.mhqb-act .slash{left:50%;top:40%;width:220px;height:220px;margin:-110px 0 0 -110px;animation:mhqbSlash .8s ease-out forwards}
.mhqb-act .slash.b{animation-delay:.15s}
@keyframes mhqbSlash{0%{opacity:1;transform:rotate(var(--r)) scale(.2)}40%{opacity:1;transform:rotate(var(--r)) scale(1)}100%{opacity:0;transform:rotate(var(--r)) scale(1.1)}}
.mhqb-act .dash{left:50%;bottom:-10%;width:120px;height:120px;margin-left:-60px;object-fit:contain;animation:mhqbDash .9s ease-in forwards}
@keyframes mhqbDash{0%{opacity:1;transform:translateY(0) scale(.6)}50%{opacity:1;transform:translateY(-60%) scale(1.5)}70%{opacity:1;transform:translateY(-55%) scale(1.4)}100%{opacity:0;transform:translateY(-40%) scale(1.2)}}
.mhqb-act .star{left:50%;top:40%;width:150px;height:150px;margin:-75px 0 0 -75px;animation:mhqbPop .6s ease-out .45s forwards}
.mhqb-act .mini{width:80px;height:80px;margin:-40px 0 0 -40px;animation:mhqbPop .45s ease-out forwards}
.mhqb-act .dot{left:50%;top:40%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:999px;background:#a7f3d0;box-shadow:0 0 10px #34d399;animation:mhqbDrain .9s ease-in forwards}
@keyframes mhqbDrain{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(var(--x),var(--y))}}
.mhqb-act .orb{width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:999px;background:radial-gradient(circle,#fff7cc 0,#fdba74 35%,#f97316 60%,rgba(249,115,22,0) 72%);animation:mhqbOrb .7s ease-in forwards}
@keyframes mhqbOrb{0%{opacity:1;transform:translate(0,-140px) scale(.6)}70%{opacity:1;transform:translate(0,0) scale(1.2)}100%{opacity:0;transform:translate(0,0) scale(1.6)}}
.mhqb-act .ring{width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:999px;border:4px solid #93c5fd;animation:mhqbPop .5s ease-out .65s forwards}
.mhqb-act .wave{left:-20%;right:-20%;top:-40px;height:60px;border-radius:999px;background:linear-gradient(90deg,rgba(249,115,22,0),#fb923c 30%,#fde68a 50%,#fb923c 70%,rgba(249,115,22,0));animation:mhqbWave .8s ease-in forwards}
@keyframes mhqbWave{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(160px)}}
@media (max-height:640px){.mhqb-order{display:none}.mhqb-foe{flex-basis:130px;min-height:130px}.mhqb-foe img.art{height:70%}.mhqb-run .step{padding:2px}.mhqb-run .step small{display:none}.mhqb-run .step img,.mhqb-run .step i{width:28px;height:28px;flex-basis:28px}}

.mhqs{position:fixed;inset:0;z-index:60;overflow:hidden;background:radial-gradient(80% 60% at 50% 35%,#2a1650,#0b0820);animation:mhqsIn .16s ease-out,mhqsOut .2s 2.2s ease-in forwards}
/* 回復→敵の攻撃で、次の行動や被弾後の数字が場面の暗転／準備のすき間から見えないようにする。 */
.mhqs.bqd-under{z-index:57;animation:none!important;opacity:1}
.mhqs.bqd-under :is(.shake,.field-bg){animation:none!important}
/* 防御の二場面目は、被弾後の札を閉じる直前まで残す。終端後の空の背景をなくす。 */
[data-bq-defense-wait] .mhqs[data-beat-quest-scene=foe]{opacity:1!important}
[data-bq-defense-wait] .bqv-panel:not(.bqlop),[data-bq-defense-wait] .bqv-panel:not(.bqlop) *{visibility:hidden}
.mhqs.big{animation:mhqsIn .16s ease-out,mhqsOut .2s 2.2s ease-in forwards}
.mhqs .shake{position:absolute;inset:0;animation:mhqsQuake .5s 1.35s ease-out}
.mhqs .band{position:absolute;left:16px;right:16px;top:calc(12px + var(--mh-sa-top,0px));z-index:3;display:flex;align-items:baseline;justify-content:center;gap:8px;padding:8px 12px;border-radius:12px;background:#0f0b22;border:1px solid #3b3566;font-size:16px;font-weight:900;white-space:nowrap;min-width:0}
.mhqs .band em{font-style:normal;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mhqs .band small{font-size:11px;color:#fde68a;flex:0 0 auto}
/* 敵の攻撃の題は「敵の名前の」と「技名」の間で折れて2行まで(r1222-065)。帯が下の敵のライフに掛からないよう、行間と余白を詰める */
.mhqs-foe .band{align-items:center;padding-block:5px}
.mhqs-foe .band em{white-space:normal;overflow:visible;text-overflow:clip;word-break:keep-all;overflow-wrap:anywhere;line-height:1.15;font-size:15px;text-align:center}
@media (max-width:360px){.mhqs-foe .band em{font-size:14px}.mhqs-foe .band{gap:6px;padding-inline:10px}}
.mhqs .band .fin{flex:0 0 auto;font-style:normal;font-size:11px;font-weight:900;color:#1a1300;background:#fde047;padding:1px 6px;border-radius:8px;align-self:center}
.mhqs .foe{position:absolute;left:30%;right:0;top:11%;height:40%}
.mhqs .foe img.art{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.mhqs .foe img.art.hit{animation:mhqsBrushHold .24s 1.35s ease-out}
@keyframes mhqsBrushHold{0%,30%{transform:translate3d(6px,-2px,0)}100%{transform:none}}
.mhqs .foe img.art.m-lunge{animation:mhqsLunge .75s .2s ease-in-out}
/* 1枚の絵に攻撃・敵の技・回復の4コマずつ(左→右、次の行)。暗い舞台は動かさない。 */
.mhqs-ally{background:radial-gradient(105% 64% at 58% 43%,#513222,#161025 57%,#09090f 100%)}
.mhqs-foe{background:radial-gradient(105% 64% at 44% 44%,#49202c,#1d0d1c 59%,#09090f 100%)}
.mhqs-heal{background:radial-gradient(95% 68% at 48% 57%,#245047,#101d26 62%,#090a13 100%)}
.mhqs .painted-hit{position:absolute;z-index:1;left:51%;top:43%;width:min(87%,580px);height:min(54%,300px);transform:translate(-50%,-50%);background-image:url(images/ui/beat-quest-fx/painted-strike.webp);background-size:200% 600%;opacity:0;pointer-events:none;animation:mhqsPaint .50s 1.22s steps(1,end) forwards}
.mhqs.bqcrit .painted-hit{width:min(98%,680px);height:min(60%,325px)}
.mhqs-foe .painted-hit{--fy:40%;--fy2:60%;top:52%;width:min(80%,460px);height:min(45%,230px)}
.mhqs-heal .painted-hit{--fy:80%;--fy2:100%;top:58%;width:min(76%,405px);height:min(40%,220px)}
.mhqs .party{z-index:2}
.mhqs .foe .hp,.mhqs .foe .num{z-index:3}
.mhqs .foe .num{pointer-events:none}
.mhqs .impact-flare{position:absolute;left:62%;top:43%;width:42%;height:12%;transform:translate(-50%,-50%);z-index:1;background:radial-gradient(ellipse,#fff6cc 0%,#ffe19388 23%,transparent 66%);opacity:0;pointer-events:none;animation:mhqsFlare .09s 1.35s steps(1,end) forwards}
@keyframes mhqsPaint{0%{opacity:1;background-position:0 var(--fy,0%)}26%{background-position:100% var(--fy,0%)}45%{background-position:0 var(--fy2,20%)}70%{opacity:.8;background-position:100% var(--fy2,20%)}100%{opacity:0;background-position:100% var(--fy2,20%)}}
@keyframes mhqsAccent{0%{transform:translate3d(3px,-1px,0)}40%{transform:translate3d(-2px,1px,0)}78%,100%{transform:none}}
@keyframes mhqsFlare{0%{opacity:.76}54%,100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.mhqs .impact-flare{display:none}.mhqs .painted-hit{animation-name:mhqsPaintStill;animation-duration:.4s!important;animation-delay:1.35s!important}@keyframes mhqsPaintStill{0%,75%{opacity:1;background-position:0 var(--fy2,20%)}100%{opacity:0;background-position:0 var(--fy2,20%)}}}
/* すでに戦場で表示した手描きの舞台を引き継ぐ。全画面の閃光や粒は作らない。 */
.mhqs{--bq-fx-wash:linear-gradient(165deg,rgba(25,18,24,.69),rgba(35,16,11,.37) 43%,rgba(20,14,26,.86))}
.mhqs-foe{--bq-fx-wash:linear-gradient(155deg,rgba(56,15,24,.78),rgba(35,15,27,.47) 48%,rgba(20,11,25,.83))}
.mhqs-heal{--bq-fx-wash:linear-gradient(160deg,rgba(15,39,39,.64),rgba(14,43,31,.42) 55%,rgba(12,27,29,.8))}
.mhqs-ally,.mhqs-foe,.mhqs-heal{background:#09090f}
.mhqs .field-bg{position:absolute;inset:-18px;background-image:var(--bq-fx-wash),var(--bq-ch2-battle-bg,url(images/ui/beat-quest-battle/battle-bg.png));background-position:center,center 57%;background-size:cover,cover;pointer-events:none}
.mhqs .ui{position:absolute;inset:0;pointer-events:none}
.mhqs .painted-hit,.mhqs .impact-flare{max-width:100%;pointer-events:none}
.mhqs .painted-hit{-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 9%,#000 92%,transparent)}
/* 筆の光点は絵の左下に描かれている。上下を返し、振り抜いた先が敵の胴に重なるようにする。 */
.mhqs-ally .painted-hit{left:54%;top:36%;width:min(82%,620px);height:min(35%,240px);transform:translate(-50%,-50%) rotate(180deg)}
.mhqs-ally.bqcrit .painted-hit{left:52%;width:min(94%,732px);height:min(43%,290px)}
.mhqs .impact-flare{top:30%;left:69%;width:24%;height:10%}
.mhqs-ally.bqcrit .impact-flare{top:31%;left:68%;width:min(62%,380px);height:min(26%,170px);background:radial-gradient(ellipse,#fffef5 0%,#fff1b8 16%,#ffd34dcc 34%,#ffb02e55 52%,transparent 70%);mix-blend-mode:screen;animation:mhqsCritFlare .42s 1.33s ease-out forwards}
.mhqs-ally.bqcrit .painted-hit{filter:brightness(1.3) drop-shadow(0 0 10px #ffd34d)}
@keyframes mhqsCritFlare{0%{opacity:0;transform:translate(-50%,-50%) scale(.55)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.3)}}
.mhqs .foe .num{left:20%;top:48%;z-index:4}
.mhqs-foe .painted-hit{top:69%}
.mhqs-heal .painted-hit{top:68%}
/* クリティカル(台帳 r1218-002・社長 OK 12/18 16:17 の見本): 普通は「CRITICAL!」を控えめに+黄色の太字の数字。
   スーパーは「SUPER / CRITICAL!」の2段で大きく+一回り大きく太い虹色の数字(虹の筆の絵を文字に敷く・読める黒縁)。
   揺れるのは戦場の絵(.shake の中)だけ。文字・数字・ライフ(.ui)は揺らさない。動きを減らす設定では揺らさず虹も止める */
/* 敵の左わきに右揃え。敵の胴の高さを基準にし、味方や顔の前を避ける。ふつうの攻撃演出はそのまま。 */
.mhqs .hit-readout{display:contents}
.mhqs.bqcrit .hit-readout,.mhqs-ally.ko .hit-readout{display:grid;position:absolute;left:22%;top:51%;transform:translate(-100%,-50%);gap:4px;justify-items:end;text-align:right;z-index:5;pointer-events:none}
.mhqs .critlbl{opacity:0;text-align:right;font-weight:900;font-style:italic;line-height:1;letter-spacing:.02em;white-space:nowrap;paint-order:stroke;transform-origin:right center;animation:mhqsCritIn .32s 1.35s ease-out forwards}
.mhqs .critlbl b{display:block}
.mhqs .critlbl.n{font-size:13px;color:#ffe9a3;-webkit-text-stroke:2px #3a2200}
.mhqs .critlbl.s{font-size:20px;color:#fff3ed;-webkit-text-stroke:2px #14101f;animation:mhqsSuperIn .42s 1.35s cubic-bezier(.2,1.6,.4,1) forwards}
.mhqs .critlbl.s b:first-child{font-size:28px}
.mhqs .critlbl.s b:first-child,.mhqs.bqcrit.bqsuper .foe .num{color:transparent;background:url(images/ui/beat-quest-fx/crit-rainbow-brush.webp) 0 50%/100% 100% no-repeat;-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:2px #14101f;filter:saturate(1.6) drop-shadow(0 0 1px #14101f) drop-shadow(0 2px 0 #14101f)}
.mhqs-ally.bqsuper .painted-hit{left:56%;top:34%;width:min(96%,640px);height:auto;aspect-ratio:256/212;transform:translate(-50%,-50%);background-image:url(images/ui/beat-quest-fx/crit-rainbow-impact.webp);background-size:200% 200%;-webkit-mask-image:none;mask-image:none;filter:none;animation:mhqsRainbowHit 1s 1.2s steps(1,end) forwards}
.mhqs.bqsuper .impact-flare{background:radial-gradient(ellipse,#fffdf2 0%,#ffe7f7aa 24%,transparent 68%)}
.mhqs .crit-star{position:absolute;left:73%;top:24%;width:min(26%,150px);aspect-ratio:80/64;z-index:2;opacity:0;pointer-events:none;background:url(images/ui/beat-quest-fx/crit-rainbow-star.webp) center/contain no-repeat;transform:translate(-50%,-50%) scale(.5);animation:mhqsStar .7s 1.38s ease-out forwards}
.mhqs-ally.bqcrit .shake{animation:mhqsCritShake .24s 1.35s ease-out}
.mhqs-ally.bqcrit.bqsuper .shake{animation:mhqsSuperShake .62s 1.35s ease-out}
.mhqs-ally.bqcrit.ko .shake{animation:mhqsCritShake .24s 1.35s ease-out,mhqsQuake .45s 2.6s ease-out}
.mhqs-ally.bqcrit.bqsuper.ko .shake{animation:mhqsSuperShake .62s 1.35s ease-out,mhqsQuake .45s 2.6s ease-out}
@media (orientation:landscape) and (max-height:560px){.mhqs.bqcrit .hit-readout,.mhqs-ally.ko .hit-readout{left:40%}.mhqs-ally.bqsuper .painted-hit{left:60%;width:min(64%,520px)}}
[data-mh-view-rotation="true"] .mhqs.bqcrit .hit-readout,[data-mh-view-rotation="true"] .mhqs-ally.ko .hit-readout{left:40%}
[data-mh-view-rotation="true"] .mhqs-ally.bqsuper .painted-hit{left:60%;width:min(64%,520px)}
@keyframes mhqsCritShake{0%{transform:translate3d(6px,-3px,0)}35%{transform:translate3d(-5px,2px,0)}70%{transform:translate3d(2px,-1px,0)}100%{transform:none}}
@keyframes mhqsSuperShake{0%{transform:translate3d(14px,-8px,0)}14%{transform:translate3d(-13px,7px,0)}28%{transform:translate3d(8px,-4px,0)}42%{transform:none}50%{transform:translate3d(12px,6px,0)}64%{transform:translate3d(-10px,-5px,0)}80%{transform:translate3d(4px,2px,0)}100%{transform:none}}
@keyframes mhqsCritIn{0%{opacity:0;transform:translateY(3px)}100%{opacity:1;transform:none}}
@keyframes mhqsSuperIn{0%{opacity:0;transform:scale(1.24)}60%{opacity:1;transform:scale(.98)}100%{opacity:1;transform:none}}
@keyframes mhqsRainbowHit{0%{opacity:1;background-position:0 0}12%{background-position:100% 0}26%{background-position:0 100%}62%{opacity:1;background-position:0 100%}76%{opacity:.85;background-position:100% 100%}100%{opacity:0;background-position:100% 100%}}
@keyframes mhqsStar{0%{opacity:0;transform:translate(-50%,-50%) scale(.5) rotate(-20deg)}30%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(0)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.3) rotate(12deg)}}
@media(prefers-reduced-motion:reduce){.mhqs-ally.bqcrit .shake,.mhqs-ally.bqcrit.bqsuper .shake,.mhqs-ally.bqcrit.ko .shake,.mhqs-ally.bqcrit.bqsuper.ko .shake{animation:none!important}.mhqs.bqcrit.bqsuper .foe .num{animation:mhqsReadout .01s forwards!important}.mhqs .crit-star{display:none}.mhqs .critlbl{animation:mhqsCritIn .01s forwards!important}.mhqs-ally.bqsuper .painted-hit{animation:mhqsRainbowStill .5s 1.35s forwards!important}@keyframes mhqsRainbowStill{0%,75%{opacity:1;background-position:0 100%}100%{opacity:0;background-position:0 100%}}}
/* 題の帯とライフを別の列にする。端末の向きではなく、縦横ボタンの器も見る。 */
.mhqs .foe{top:max(11%,calc(76px + var(--mh-sa-top,0px)))}
@media (orientation:landscape) and (max-height:560px){.mhqs .foe{top:max(11%,calc(58px + var(--mh-sa-top,0px)))}}
[data-mh-view-rotation="true"] .mhqs .foe{top:max(11%,calc(58px + var(--mh-sa-top,0px)))}
[data-mh-view-rotation="true"] .mhqs .foe .hp{top:auto;bottom:-18px}
.mhqs .hp{height:10px;border-radius:999px;background:#2a2450;overflow:hidden;position:relative}
.mhqs .foe .hp{position:absolute;left:10%;right:6%;top:-14px}
@media (orientation:landscape) and (max-height:560px){.mhqs .foe .hp{top:auto;bottom:-18px}}
.mhqs .hp i{position:absolute;left:0;top:0;bottom:0;width:var(--b)}
.mhqs .hp i.ghost{background:#fff;animation:mhqsCut .5s 1.8s ease-out forwards}
.mhqs .hp i.cur{background:#ef4444;animation:mhqsCut 0s 1.35s forwards}
.mhqs .hp i.cur.g{background:#34d399}
.mhqs .num{position:absolute;left:50%;top:40%;z-index:2;transform:translate(-50%,-50%) scale(.6);font-size:32px;font-weight:900;color:#fff;-webkit-text-stroke:3px #1e1a36;paint-order:stroke;opacity:0;animation:mhqsNum .9s 1.35s ease-out forwards;font-variant-numeric:tabular-nums;white-space:nowrap}
.mhqs.bqcrit .hit-readout .num,.mhqs-ally.ko .hit-readout .num{position:static;transform:none;transform-origin:right center;font-size:32px;line-height:1;animation:mhqsReadout .9s 1.35s ease-out forwards}
.mhqs.bqcrit .hit-readout .num{color:#ffe04a;font-size:24px}
.mhqs.bqcrit.bqsuper .hit-readout .num{color:transparent;font-size:clamp(36px,10vw,44px);-webkit-text-stroke:2px #14101f;animation-name:mhqsSuperReadout}
@keyframes mhqsReadout{0%{opacity:1;transform:scale(.85)}60%{transform:scale(1.06)}100%{opacity:1;transform:none}}
@keyframes mhqsSuperReadout{0%{opacity:1;transform:scale(.74)}60%{transform:scale(1.16)}100%{opacity:1;transform:none}}
/* 技の形が敵の胴へ届いたところで数字を打つ。斜体の数字は10文字＋桁区切りだけの自作書体。 */
${BEAT_QUEST_NUM_FACE}
.mhqs .foe .tech-mark{position:absolute;z-index:1;left:50%;top:57%;width:min(117%,470px);height:auto;overflow:visible;transform:translate(-68%,-57%);pointer-events:none;--brim:#6b3d16;--core:#ffdf54;--echo:#ffe89b}
.mhqs-ally.bqsuper .tech-mark{--brim:#352143;--core:#6cecff;--echo:#e3a5ff}
.mhqs .tech-mark .mark-once,.mhqs .tech-mark .mark-echo,.mhqs .tech-mark .mark-tip{opacity:0;transform-origin:150px 66px}
.mhqs .tech-mark .mark-once{animation:bqStrikeCut .48s 1.24s both}
.mhqs .tech-mark .mark-echo{animation:bqStrikeAnswer .55s 1.39s both}
.mhqs .tech-mark .mark-tip{fill:#fff9de;stroke:var(--brim);stroke-width:1;paint-order:stroke;animation:bqStrikePoint .55s 1.34s both}
.mhqs .tech-mark .mark-edge{fill:var(--brim);stroke:var(--brim);stroke-width:3.8;stroke-linejoin:round}
.mhqs .tech-mark .mark-ink{fill:var(--core)}
.mhqs .tech-mark .mark-echo .mark-ink{fill:var(--echo)}
@keyframes bqStrikeCut{0%{opacity:0;transform:translate(-8px,4px) scale(.62)}18%{opacity:1;transform:scale(1.04)}65%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.06)}}
@keyframes bqStrikeAnswer{0%{opacity:0;transform:scale(.72)}18%,50%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.075)}}
@keyframes bqStrikePoint{0%{opacity:0;transform:scale(.7)}15%{opacity:1;transform:scale(1.5)}65%{opacity:.95;transform:scale(1)}100%{opacity:0}}
.mhqs.bqcrit .hit-readout{gap:2px;left:25%}
.mhqs.bqcrit .hit-readout .num{position:relative;left:auto;top:auto;font:900 clamp(30px,8vw,36px)/.93 BqImpactDigits,'Arial Black',sans-serif;color:#fff3c7;-webkit-text-stroke:2.3px #3b1d1b;text-shadow:0 2px 0 #8f5226,0 3px 0 #261822;letter-spacing:.004em;filter:none;background:none;animation:bqPunchDigits .36s 1.35s both}
.mhqs.bqcrit.bqsuper .hit-readout .num{font-size:clamp(44px,11.8vw,54px);color:#fff9e9;-webkit-text-stroke:3px #3a2041;filter:none;background:none;text-shadow:-1px 2px 0 #f4a748,0 3px 0 #d96a50,1px 4px 0 #663959,1px 5px 0 #281b2d;animation:bqSuperPunchDigits .45s 1.35s both}
.mhqs.bqcrit .hit-readout .num::after{content:'';position:absolute;top:45%;left:calc(100% + 3px);width:clamp(13px,5vw,25px);height:5px;background:#ffdfa1;clip-path:polygon(0 55%,76% 28%,40% 9%,100% 48%,77% 76%,83% 57%,0 99%);pointer-events:none}
.mhqs.bqsuper .hit-readout .num::after{background:#fff3b8;height:7px}
@keyframes bqPunchDigits{0%{opacity:0;transform:scale(.8)}17%{opacity:1;transform:scale(1.1)}44%{opacity:1;transform:scale(.99)}100%{opacity:1;transform:none}}
@keyframes bqSuperPunchDigits{0%{opacity:0;transform:scale(.77)}16%{opacity:1;transform:scale(1.12)}36%{opacity:1;transform:translateY(2px) scale(.98)}60%{opacity:1;transform:translateY(-1px) scale(1.015)}100%{opacity:1;transform:none}}
@media(orientation:landscape) and (max-height:560px){.mhqs.bqcrit .hit-readout{left:40%}}
[data-mh-view-rotation="true"] .mhqs.bqcrit .hit-readout{left:40%}
@media(prefers-reduced-motion:reduce){.mhqs .tech-mark .mark-once,.mhqs .tech-mark .mark-echo,.mhqs .tech-mark .mark-tip{animation:bqStillHit .42s 1.35s both!important}.mhqs.bqcrit .hit-readout .num,.mhqs.bqcrit.bqsuper .hit-readout .num,.mhqs.bqcrit .critlbl{animation:bqShowNumber .01s 1.35s both!important}@keyframes bqStillHit{0%,100%{opacity:0;transform:none}1%,99%{opacity:1;transform:none}}@keyframes bqShowNumber{from{opacity:0;transform:none}to{opacity:1;transform:none}}}

/* 通常の一撃も同じ場所・同じ書体に揃え、数字の強弱は通常 < クリティカル < スーパーにする。敵・回復の数字は元のまま。 */
.mhqs-ally:not(.bqcrit) .hit-readout{display:grid;position:absolute;left:25%;top:51%;transform:translate(-100%,-50%);justify-items:end;z-index:5;pointer-events:none}
.mhqs-ally:not(.bqcrit) .hit-readout .num{position:static;transform-origin:right center;font:900 clamp(24px,7.2vw,29px)/.93 BqImpactDigits,'Arial Black',sans-serif;color:#fff4dd;-webkit-text-stroke:2px #382721;text-shadow:0 2px 0 #5d4334;animation:bqPlainDigits .32s 1.35s both}
@keyframes bqPlainDigits{0%{opacity:0;transform:scale(.88)}35%{opacity:1;transform:scale(1.015)}100%{opacity:1;transform:none}}
@media(orientation:landscape) and (max-height:560px){.mhqs-ally:not(.bqcrit) .hit-readout{left:40%}}
[data-mh-view-rotation="true"] .mhqs-ally:not(.bqcrit) .hit-readout{left:40%}
@media(prefers-reduced-motion:reduce){.mhqs-ally:not(.bqcrit) .hit-readout .num{animation:bqShowNumber .01s 1.35s both!important}}

/* ゴーストの顔は胴より左に大きく広がる。元絵の頬には数字を載せず、先端だけを向ける。 */
.mhqs-ally .hit-readout[data-wide-face]{left:22%}
@media(orientation:landscape) and (max-height:560px){.mhqs-ally .hit-readout[data-wide-face]{left:38%}}
[data-mh-view-rotation="true"] .mhqs-ally .hit-readout[data-wide-face]{left:38%}
/* 数字の中の色で区別できるようにする。通常は白、クリティカルは金、スーパーは橙から黄・緑・水色・紫・桃色。 */
.mhqs-ally:not(.bqcrit) .hit-readout .num{color:#fffaf1}
.mhqs.bqcrit .hit-readout .num{color:#ffe343;-webkit-text-stroke:2.5px #2c1930;text-shadow:0 2px 0 #985723,0 3px 0 #221625}
.mhqs.bqcrit.bqsuper .hit-readout .num{color:#71edff;-webkit-text-stroke:3px #261b40;text-shadow:0 2px 0 #47264f,0 4px 0 #171527}
@supports ((background-clip:text) or (-webkit-background-clip:text)){
  .mhqs.bqcrit.bqsuper .hit-readout .num{background-image:linear-gradient(95deg,#ff9148 0% 10%,#ffec56 21% 29%,#adff77 36% 45%,#55eaff 52% 61%,#909fff 70%,#c99bff 77% 80%,#ff80ce 90% 100%);background-size:100% 100%;background-repeat:no-repeat;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;text-shadow:none;filter:drop-shadow(0 2px 0 #613167) drop-shadow(0 2px 0 #251b38)}
}

/* 普通のクリティカルの見出しだけを右上がりに。数字とスーパーには同じ傾きをかけない。 */
.mhqs .critlbl.n b{font-size:15px;line-height:13px;letter-spacing:.035em;color:#ffe75b;-webkit-text-stroke:2px #322018;text-shadow:0 1px 0 #984d1f;transform:rotate(-8deg);transform-origin:left bottom}

/* 数字の傾きは、既存の当たりの動きとは分けて扱う。 */
.mhqs.bqcrit .hit-readout .num{rotate:-4deg}

/* スーパーは2行の見出しを一緒に傾ける。文字の出方・虹の塗りは以前と同じ。 */
.mhqs.bqsuper .critlbl.s{rotate:-8deg;transform-origin:left bottom}


.mhqs-foe .party .num{top:-30px;color:#fca5a5}
.mhqs-heal .party .num{top:-30px;color:#a7f3d0}
.mhqs .hero{position:absolute;left:-4%;bottom:10%;width:70%;height:52%;object-fit:contain;display:block;z-index:1;animation:mhqsEnter .3s ease-out both}
.mhqs .hero.m-aim,.mhqs .hero.m-pray{animation:mhqsEnter .3s ease-out both,mhqsAim .6s .5s ease-in-out}
.mhqs .hero.m-dash{animation:mhqsEnter .3s ease-out both,mhqsDash .7s .62s cubic-bezier(.25,1.5,.5,1)}
.mhqs .hero.m-jump{animation:mhqsEnter .3s ease-out both,mhqsJump .85s .5s ease-in-out}
.mhqs .hero.m-sway{animation:mhqsEnter .3s ease-out both,mhqsSway .7s .5s ease-in-out}
.mhqs .hero.m-bob{animation:mhqsEnter .3s ease-out both,mhqsBob .7s .5s ease-in-out}
.mhqs .orbs{position:absolute;left:6%;right:6%;bottom:3%;height:10%}
.mhqs .orbs i{position:absolute;left:var(--x);bottom:0;width:14px;height:14px;border-radius:50%;background:var(--c);box-shadow:0 0 14px var(--c);opacity:0;animation:mhqsOrb .6s ease-in forwards}
.mhqs .fx{position:absolute;width:60%;opacity:0;pointer-events:none;z-index:2}
.mhqs .fx-down{left:30%;top:22%;animation:mhqsDrop .45s .95s ease-in forwards}
.mhqs .fx-heal{left:20%;top:58%;animation:mhqsHeal .8s .9s ease-out forwards}
.mhqs .party{position:absolute;left:16px;right:16px;bottom:calc(16px + var(--mh-sa-bottom,0px));display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqs .pm{display:flex;flex-direction:column;align-items:center;gap:4px;position:relative}
.mhqs .pm img{width:64px;height:64px;border-radius:12px;object-fit:cover}
.mhqs .pm .hp{width:80%}
.mhqs .pm.hit img{animation:mhqsBrushHold .24s 1.35s ease-out}
.mhqs .pm .shield{position:absolute;left:50%;top:32px;width:104px;height:104px;transform:translate(-50%,-50%);border-radius:50%;border:4px solid #7dd3fc;box-shadow:0 0 6px #7dd3fc;animation:mhqsShield .6s 1.1s ease-out both}
.mhqs .whiteout{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4;animation:mhqsWhite .35s 1.35s ease-out}
/* 倒した番(社長 12/15「ハムを倒したとき、ダメージの演出なしで倒したことになっていた」): 最後の一撃の数字を大きく → 敵が白く光って揺れて崩れる → 「撃破!」→ 結果。
   ふつうの場面より 1.2 秒長い(BEAT_QUEST_SCENE_KO_MS)。演出を控えめにしていても数字・揺れ・倒れるは残す(CSS だけ・canvas を増やさない) */
.mhqs.ko{animation:mhqsIn .16s ease-out,mhqsOut .2s 3.4s ease-in forwards}
.mhqs.ko .shake{animation:mhqsQuake .5s 1.35s ease-out,mhqsQuake .45s 2.6s ease-out}
.mhqs-ally .shake,.mhqs-ally.ko .shake{animation:none}
.mhqs.ko .foe img.art.hit{animation:mhqsKnock .6s 1.35s ease-out,mhqsKo .8s 1.95s ease-in forwards}
.mhqs.ko .foe .hp{animation:mhqsFade .3s 2.2s ease-out forwards}
.mhqs .ko-stamp{position:absolute;left:73%;top:30%;z-index:5;font-size:clamp(40px,12vw,52px);font-weight:900;line-height:1;letter-spacing:.06em;color:#fde047;-webkit-text-stroke:4px #7c2d12;paint-order:stroke;white-space:nowrap;opacity:0;transform:translate(-50%,-50%) scale(1.30) rotate(-8deg);animation:mhqsStamp .45s 2.6s cubic-bezier(.2,1.5,.4,1) forwards;pointer-events:none}
@keyframes mhqsKo{0%{filter:brightness(1);transform:none;opacity:1}12%{filter:brightness(3.2) saturate(0);transform:translateX(-8px)}24%{transform:translateX(8px)}36%{filter:brightness(2.6) saturate(0);transform:translateX(-5px)}50%{transform:translateX(0);opacity:1}100%{filter:brightness(2.2) saturate(0);transform:translateY(22%) scale(1.12,.15);opacity:0}}
@keyframes mhqsStamp{0%{opacity:0;transform:translate(-50%,-50%) scale(1.30) rotate(-8deg)}100%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-8deg)}}
@keyframes mhqsFade{to{opacity:0}}
.mhqs-foe .whiteout{background:#7dd3fc;animation-delay:1.15s}
.mhqs .cutin{position:absolute;left:-10%;right:-10%;top:34%;height:22%;z-index:5;display:flex;align-items:center;justify-content:flex-end;padding-right:16%;background:linear-gradient(90deg,#f97316,#fde047);transform:skewY(-8deg) translateX(-110%);overflow:hidden;animation:mhqsCut1 .62s .38s cubic-bezier(.2,.9,.3,1) forwards}
.mhqs .cutin .face{position:absolute;left:8%;top:-40%;width:52%;height:200%;object-fit:cover;object-position:50% 18%;transform:skewY(8deg)}
.mhqs .cutin b{font-size:32px;font-weight:900;color:#fff;-webkit-text-stroke:3px #7c2d12;paint-order:stroke;transform:skewY(8deg);white-space:nowrap}
@keyframes mhqsIn{from{opacity:0}to{opacity:1}}
@keyframes mhqsOut{to{opacity:0}}
@keyframes mhqsQuake{0%,100%{transform:none}15%{transform:translate(calc(-14px * var(--amp)),calc(8px * var(--amp)))}35%{transform:translate(calc(12px * var(--amp)),calc(-6px * var(--amp)))}55%{transform:translate(calc(-8px * var(--amp)),calc(4px * var(--amp)))}75%{transform:translate(calc(4px * var(--amp)),0)}}
@keyframes mhqsEnter{from{transform:translateX(-50%);opacity:0}to{transform:none;opacity:1}}
@keyframes mhqsAim{0%,100%{transform:none}40%{transform:scale(1.15);filter:drop-shadow(0 0 calc(26px * var(--amp)) #fde047)}}
@keyframes mhqsDash{0%{transform:none}45%{transform:translate(95%,-55%) scale(1.25) rotate(6deg)}70%{transform:translate(80%,-45%) scale(1.15)}100%{transform:none}}
@keyframes mhqsJump{0%{transform:none}15%{transform:translateY(6%) scale(1.08,.9)}50%{transform:translate(35%,-75%) rotate(-12deg) scale(1.15)}80%{transform:translate(45%,6%) scale(1.15,.85)}100%{transform:none}}
@keyframes mhqsSway{0%,100%{transform:none}25%{transform:rotate(-12deg) scale(1.08)}60%{transform:rotate(12deg) scale(1.12)}}
@keyframes mhqsBob{0%,100%{transform:none}12%,45%,78%{transform:translate(18%,-16%) scale(1.08)}28%,62%{transform:none}}
@keyframes mhqsLunge{0%,100%{transform:none}45%{transform:translate(-18%,34%) scale(1.3)}}
@keyframes mhqsKnock{0%,100%{transform:none}15%{transform:translate(calc(18px * var(--amp)),calc(-6px * var(--amp))) rotate(calc(4deg * var(--amp)));filter:brightness(2.2)}35%{transform:translate(calc(-12px * var(--amp)),calc(4px * var(--amp)));filter:brightness(1.4)}60%{transform:translate(calc(6px * var(--amp)),0);filter:brightness(1)}}
@keyframes mhqsOrb{0%{opacity:0;transform:none}20%{opacity:1}100%{opacity:0;transform:translate(calc(18% - var(--x)),-320%) scale(.4)}}
@keyframes mhqsDrop{0%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:translate(0,190%) scale(1.5)}}
@keyframes mhqsHeal{0%{opacity:0;transform:scale(.6)}40%{opacity:1}100%{opacity:0;transform:translateY(60%) scale(1.8)}}
@keyframes mhqsWhite{0%{opacity:0}20%{opacity:calc(.35 + .45 * var(--amp))}100%{opacity:0}}
@keyframes mhqsCut1{0%{transform:skewY(-8deg) translateX(-110%)}25%{transform:skewY(-8deg) translateX(0)}75%{transform:skewY(-8deg) translateX(0);opacity:1}100%{transform:skewY(-8deg) translateX(110%);opacity:0}}
@keyframes mhqsNum{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}45%{opacity:1;transform:translate(-50%,-50%) scale(.9)}60%{transform:translate(-50%,-62%) scale(calc(1.6 + .6 * var(--amp)))}75%{transform:translate(-50%,-55%) scale(1.35)}100%{opacity:1;transform:translate(-50%,-55%) scale(1.35)}}
@keyframes mhqsCut{to{width:var(--a)}}
@keyframes mhqsShield{0%{transform:translate(-50%,-50%) scale(.4);opacity:0}50%{opacity:1}100%{transform:translate(-50%,-50%) scale(1)}}
@media (prefers-reduced-motion:reduce){.mhqs *{animation-duration:.01s!important;animation-delay:0s!important}}

/* フロリエルは花束の立ち絵(染色も維持)を使い、本人の4コマを小さな1層で送る。
   着弾の3コマ目を数字と同じ1.35秒に置く。回復のときは敵でなく味方の側。 */
.mhqs .bq-floriel-bloom{position:absolute;z-index:2;left:50%;top:53%;width:min(92%,42vmin,320px);aspect-ratio:1;transform:translate(-50%,-50%);background-size:400% 100%;background-repeat:no-repeat;pointer-events:none;opacity:0;animation:bqFlorielBloom .93s .94s steps(1,end) forwards}
.mhqs-heal .bq-floriel-bloom{left:34%;top:59%;width:min(48%,42vmin,320px)}
.mhqs .bq-floriel-charge{position:absolute;z-index:0;left:31%;bottom:22%;width:min(48%,33vmin,260px);aspect-ratio:1;border-radius:50%;transform:translateX(-50%);background:radial-gradient(circle,transparent 44%,#f2dfff77 54%,transparent 56%,#ffd79055 63%,transparent 67%);opacity:0;pointer-events:none;animation:bqFlorielCharge .74s .2s ease-in-out}
.mhqs .hero[class*="m-floriel-"]{left:3%;width:64%;--fl-motion:bqFlorielCast;animation:mhqsEnter .3s ease-out both,var(--fl-motion) .85s .58s ease-in-out}
.mhqs[data-bq-floriel-scene] .band em{white-space:normal;overflow-wrap:anywhere;line-height:1.2;font-size:clamp(12px,3.4vmin,16px)}
.mhqs .hero.m-floriel-cut{--fl-motion:bqFlorielCut}.mhqs .hero.m-floriel-lift,.mhqs .hero.m-floriel-rise{--fl-motion:bqFlorielLift}
.mhqs .hero.m-floriel-swing{--fl-motion:bqFlorielSwing}
.mhqs[data-bq-floriel-armed-ready]{--fl-bouquet:0;--fl-armed:1}
.mhqs .hero.bq-floriel-bouquet{animation:var(--fl-motion) .85s .58s ease-in-out,bqFlorielSwap 1.43s steps(1,end) both}
.mhqs .hero.bq-floriel-armed{opacity:0;--fl-before:0;--fl-during:var(--fl-armed,0);animation:var(--fl-motion) .85s .58s ease-in-out,bqFlorielSwap 1.43s steps(1,end) both}
@keyframes bqFlorielSwap{0%,100%{opacity:var(--fl-before,1)}70%{opacity:var(--fl-during,var(--fl-bouquet,1))}}
@keyframes bqFlorielCut{0%,100%{transform:none}30%{transform:translate(-3%,2%) rotate(-4deg)}62%{transform:translate(12%,-7%) rotate(4deg)}}
@keyframes bqFlorielLift{0%,100%{transform:none}55%{transform:translate(2%,-9%) rotate(-2deg)}}
@keyframes bqFlorielSwing{0%,100%{transform:none}33%{transform:translate(-3%,2%) rotate(-5deg)}73%{transform:translate(11%,-7%) rotate(6deg)}}
@keyframes bqFlorielCast{0%,100%{transform:none}28%{transform:translate(-1%,2%) rotate(-2deg)}68%{transform:translate(5%,-5%) rotate(3deg)}}
@keyframes bqFlorielCharge{0%,100%{opacity:0}45%{opacity:.9}}
@keyframes bqFlorielBloom{0%{opacity:1;background-position:0 0}20%{background-position:33.3333% 0}44%{background-position:66.6667% 0}70%{background-position:100% 0}100%{background-position:100% 0;opacity:0}}
@media(prefers-reduced-motion:reduce){.mhqs .bq-floriel-charge{display:none}.mhqs .hero[class*="m-floriel-"]{animation:none!important}.mhqs .hero.bq-floriel-armed{display:none}.mhqs .bq-floriel-bloom{animation:bqFlorielStill .46s 1.35s steps(1,end) forwards!important}@keyframes bqFlorielStill{0%{background-position:66.6667% 0;opacity:1}100%{background-position:66.6667% 0;opacity:0}}}

`;

// 攻撃の動き(PLAN §7b・T2)。技を叩き終えて戻った直後に約1秒。成績が低いと小さく・薄く
//   味方: 精密 = 光線 / 会心 = 斬撃 / 重撃 = 体当たり(その子の全身の絵)/ 削り = 吸い取り(光の粒が戻る)/ 省エネ = 連打(小さな当たり3回)
//   敵: 全体の技 = 炎の波がパーティを通る / 1体の技 = 火の玉がその子へ。防いだ割合で青い盾の輪
const BEAT_QUEST_FX = 'images/fx/battle/';
const BeatQuestAllyAct = ({ log, sp }) => {
  if (!log || log.k !== 'ally') return null;
  const sc = 0.55 + 0.45 * (log.rate / 100);
  const body = (() => {
    if (log.habit === 'sure') return <><i className="beam" /><img className="glow" src={`${BEAT_QUEST_FX}holy-glow.webp`} alt="" /></>;
    if (log.habit === 'crit') return <><img className="slash" style={{ '--r': '-35deg' }} src={`${BEAT_QUEST_FX}slash-cyan.webp`} alt="" /><img className="slash b" style={{ '--r': '35deg' }} src={`${BEAT_QUEST_FX}slash-cyan.webp`} alt="" /><img className="glow" src={`${BEAT_QUEST_FX}sparkle-cyan.webp`} alt="" /></>;
    if (log.habit === 'heavy') return <><BeatQuestBodyImage sp={sp} className="dash" src={beatQuestMonImg(sp)} /><img className="star" src={`${BEAT_QUEST_FX}toon-star.webp`} alt="" /></>;
    if (log.habit === 'drain') return <>{[[-80, 120], [-30, 150], [20, 140], [70, 120], [0, 170]].map(([x, y], k) => <i key={k} className="dot" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${k * 0.08}s` }} />)}<img className="glow" src={`${BEAT_QUEST_FX}leaf-green.webp`} alt="" /></>;
    return <>{[[38, 34], [58, 46], [46, 30]].map(([l, t], k) => <img key={k} className="mini" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${k * 0.18}s` }} src={`${BEAT_QUEST_FX}toon-star.webp`} alt="" />)}</>;
  })();
  return <div data-beat-quest-act={log.habit || 'eco'} className="mhqb-act" style={{ transform: `scale(${sc})`, opacity: 0.6 + 0.4 * (log.rate / 100) }}>{body}</div>;
};
const BeatQuestFoeAct = ({ log, aim }) => {
  if (!log || log.k !== 'foe') return null;
  const ring = log.rate >= 50;
  if (log.target === 'all') return <div data-beat-quest-act="wave" className="mhqb-act"><i className="wave" />{ring ? [17, 50, 83].map((x) => <i key={x} className="ring" style={{ left: `${x}%`, top: '40%' }} />) : null}</div>;
  const x = [17, 50, 83][aim >= 0 ? aim : 1];
  return <div data-beat-quest-act="orb" className="mhqb-act"><i className="orb" style={{ left: `${x}%`, top: '40%' }} />{ring ? <i className="ring" style={{ left: `${x}%`, top: '40%' }} /> : null}</div>;
};

// ── 曲を止めずに鳴らし続ける(r1211-036・社長「曲も鳴らし続ける」) ──
// ターン制の番の演奏が終わったら、演奏画面は曲を止めずにここへ預ける(曲は区間の終わりからそのまま流れ続ける)。
// 攻撃の場面と次の技を選ぶ間も曲が途切れない。次の番の演奏が曲を鳴らし始めるとき・戦いを抜けるとき・30秒たったときに止める
const BEAT_QUEST_CARRY = { audio: null, timer: 0 };
const beatQuestCarryStop = () => {
  const a = BEAT_QUEST_CARRY.audio; BEAT_QUEST_CARRY.audio = null;
  if (BEAT_QUEST_CARRY.timer) { clearTimeout(BEAT_QUEST_CARRY.timer); BEAT_QUEST_CARRY.timer = 0; }
  if (a && typeof a.stop === 'function') { try { a.stop(); } catch (_) { /* 止められなくても先へ進む */ } }
};
// 次の番の演奏が技の区間を鳴らし始めた時に、預かっていた曲を短く消してから止める(いきなり止めると曲が「飛んだ」ように聞こえる)
const BEAT_QUEST_CARRY_FADE_MS = 220;
const beatQuestCarryFade = (ms) => {
  const a = BEAT_QUEST_CARRY.audio;
  if (!a || typeof a.fadeOut !== 'function') { beatQuestCarryStop(); return; }
  BEAT_QUEST_CARRY.audio = null;
  if (BEAT_QUEST_CARRY.timer) { clearTimeout(BEAT_QUEST_CARRY.timer); BEAT_QUEST_CARRY.timer = 0; }
  let faded = false; try { faded = a.fadeOut(ms) === true; } catch (_) { /* 消せなければすぐ止める */ }
  const stop = () => { try { a.stop(); } catch (_) { /* 止められなくても先へ進む */ } };
  if (faded) setTimeout(stop, Math.max(0, Number(ms) || 0) + 40); else stop();
};
const beatQuestCarrySong = (audio) => {
  beatQuestCarryStop();
  if (!audio || typeof audio.stop !== 'function') return false;
  BEAT_QUEST_CARRY.audio = audio; BEAT_QUEST_CARRY.count = (BEAT_QUEST_CARRY.count || 0) + 1; // count … 預けた回数(撮る道具が確かめる)
  BEAT_QUEST_CARRY.timer = setTimeout(beatQuestCarryStop, 30000);
  return true;
};

// 演奏の部品が初めて作る物を、手が空いた時に1つずつ先に作る(戦いの画面から呼ぶ・1回だけ)。返り値は片付け
const BEAT_QUEST_WARM = { done: false };
const beatQuestWarmPlay = () => {
  if (BEAT_QUEST_WARM.done || typeof window === 'undefined') return undefined;
  const jobs = [];
  if (typeof RHYTHM_NOTE_SE_RUNTIME !== 'undefined' && RHYTHM_NOTE_SE_RUNTIME && typeof RHYTHM_NOTE_SE_RUNTIME.prepare === 'function') jobs.push(() => RHYTHM_NOTE_SE_RUNTIME.prepare());
  if (typeof RHYTHM_FLICK_PLUME !== 'undefined' && RHYTHM_FLICK_PLUME && RHYTHM_FLICK_PLUME.rgb && typeof rhythmFlickImage === 'function') {
    Object.values(RHYTHM_FLICK_PLUME.rgb).forEach((rgb) => { jobs.push(() => rhythmFlickImage('plume', rgb)); jobs.push(() => rhythmFlickImage('wisp', rgb)); });
  }
  let timer = 0, idle = 0, k = 0;
  const ric = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback.bind(window) : null;
  const next = () => {
    timer = 0; idle = 0;
    if (k >= jobs.length) { BEAT_QUEST_WARM.done = true; return; }
    try { jobs[k++](); } catch (_) { /* 作れなくても演奏の部品が後で作る */ }
    timer = setTimeout(() => { if (ric) idle = ric(next, { timeout: 1500 }); else next(); }, 120);
  };
  timer = setTimeout(() => { if (ric) idle = ric(next, { timeout: 1500 }); else next(); }, 900); // 戦いの画面の入りの動きが済んでから
  return () => { if (timer) clearTimeout(timer); if (idle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle); };
};

// ── 攻撃の場面(r1211-036)。短い譜面から戻った直後に、全身の絵が動いて技を放ち、効果が敵に当たり、数字と体力の帯が出るまでを1つの流れで見せる ──
// 叩いた成績(判定の数)が光になって技を出す子へ集まる → 型ごとの大きな動き(構える・踏み込む・跳ぶ・揺れる・連打)→ 効果が飛ぶ
// → 当たった所で爆発・飛び散る粒・画面全体の光と揺れ → 数字が数え上がって最後にドン → 体力の帯は残像を残して減る。
// 会心・成績95%以上は、切り込みの絵と背景の色変わり。成績が良いほど揺れと光が大きい。音は BEAT_QUEST_SCENE_SE(社長「もっと派手に」「無音になるの？」)。押すと飛ばせる
const BEAT_QUEST_SCENE_MS = 2400;
const BEAT_QUEST_SCENE_KO_MS = 3600; // 倒した番(崩れる → 「撃破!」のぶん長い)
// 防ぐ番だけの連続場面。前の番の記録を拾わないよう敵の pre と対で確認する。
// 記録・戦闘結果は書き換えず、味方の技の舞台には「敵が当てる直前」の姿を渡す。
const beatQuestDefensePair = (b) => {
  const n = b.log.length, foe = b.log[n - 1], lead = b.log[n - 2];
  if (!foe || foe.k !== 'foe' || !lead || !((foe.pre === 'sup' && lead.k === 'heal') || (foe.pre === 'idle' && lead.k === 'idle'))) return null;
  const h1 = Array.isArray(foe.h0) ? foe.h0 : null, h0 = Array.isArray(foe.p0) ? foe.p0 : h1;
  const entry = lead.k === 'heal' && h1 ? { ...lead, h0, h1 } : lead;
  const allies = h1 ? b.members.map((m, i) => Number.isFinite(h1[i]) ? { ...m, hp: h1[i] } : m) : b.members;
  return { lead: { ...b, members: allies, log: [...b.log.slice(0, -2), entry], over: null },
    // 味方の場面で見せた回復を、敵の攻撃の場面でもう一度増やさない。
    attack: foe.p0 ? { ...b, log: [...b.log.slice(0, -1), { ...foe, p0: undefined }] } : b };
};
// その番で敵を倒したか(味方の攻撃で体力が0になった)
// 倒さずに終わるボス。第20話は救出・第24・29話は競走・第30話は大波を鎮める。崩れる絵と「撃破」の字を使わない
const beatQuestGentleNo = (no) => no === 20 || no === 24 || no === 29 || no === 30;
const beatQuestGentleBoss = (b) => {
  const no = beatQuestPortBoss(b)?.no; if (no === 20) return { done: 'ひれの糸を解除！', can: '救出可能', may: '救出？' };
  const goal = beatQuestIslandGoal(no);
  return !goal ? null : { done: goal + '！', stamp: no === 30 ? '鎮静！' : '勝利！', can: no === 30 ? '鎮静可能' : '勝利可能', may: no === 30 ? '鎮静？' : '勝利？' };
};
const beatQuestSceneKo = (b, last) => !!(b && last && last.k === 'ally' && b.foe && b.foe.hp <= 0 && b.over === 'win' && !beatQuestGentleBoss(b));
const BEAT_QUEST_SCENE_SEEN = { key: '', lead: '', attack: '', onEnd: null }; // 同じ番の場面は1回だけ(画面を開き直しても出し直さない)。onEnd … 遠征の最後の場面を見終えたら結果の画面へ進める(BeatQuestScreenMain が置く)
// まだ見ていない場面があるか。遠征の最後の戦いで倒した番も、この場面(崩れる → 「撃破!」)を見てから結果の画面へ進む
//   (前は決着と同時に結果の画面へ替わり、最後の一撃の演出が出なかった・社長 12/15「ダメージの演出なしで倒したことになっていた」)
const beatQuestSceneDue = (b) => { if (!b || !b.log || !b.log.length) return false; const lg = b.log[b.log.length - 1]; return lg.k !== 'rest' && BEAT_QUEST_SCENE_SEEN.key !== beatQuestSceneKey(b); };
// JUST MARVELOUS の玉の色(MARVELOUS の金よりも白く明るい)
const BEAT_QUEST_JUST_COLOR = '#fffbe6';
const BEAT_QUEST_JUDGE_COLOR = Object.freeze({ MARVELOUS: '#fde047', EXCELLENT: '#f9a8d4', GREAT: '#7dd3fc', GOOD: '#a7f3d0', BAD: '#94a3b8', MISS: '#475569' });
const BEAT_QUEST_SCENE_FX = Object.freeze({ sure: 'holy-glow', crit: 'slash-cyan', heavy: 'toon-star', drain: 'leaf-green', eco: 'toon-star' });
// 特定の技は「戦闘記録の技ID」で、それ以外は技の型で描く。武器の個体IDは保存値に依存するため、武器由来に限って表示名を完全一致で照合する。
const BEAT_QUEST_FINISH_BY_TECH = Object.freeze({ __proto__: null,
  'sk-0385': 'claw', 'sk-0400': 'roll', 'sk-0403': 'cannon', 'sk-0259': 'thunder', 'sk-0262': 'chain',
});
const BEAT_QUEST_FINISH_WEAPON_NAMES = Object.freeze({ __proto__: null, 'ひっかき': 'claw', 'ローリンモッチ': 'roll', 'モッチ砲': 'cannon', 'サンダー': 'thunder', 'ライトニング': 'chain' });
const BEAT_QUEST_FINISH_HABIT = Object.freeze({ __proto__: null, sure: 'beam', crit: 'blade', heavy: 'impact', drain: 'siphon', eco: 'flurry' });
const beatQuestFinishLook = (last) => {
  if (!last || last.k !== 'ally' || !last.crit) return null;
  return BEAT_QUEST_FINISH_BY_TECH[last.id] || (String(last.id || '').startsWith('wq:') && BEAT_QUEST_FINISH_WEAPON_NAMES[last.tech]) || BEAT_QUEST_FINISH_HABIT[last.habit] || 'flurry';
};
// 画面の中央でなく、敵の絵に描く。1 = 一撃の芯、2 = スーパーでその技に足す返し技や余波。いずれも一瞬だけ。絵の固定点は (150,66)。
const BEAT_QUEST_FINISH_MARKS = Object.freeze({ __proto__: null,
  claw: ['M17 106Q79 27 167 28Q102 47 17 106Z M37 111Q99 41 172 42Q105 65 37 111Z M69 109Q130 51 175 55Q123 77 69 109Z', 'M97 3Q126 56 199 90Q152 85 125 62Q111 42 97 3Z M115 2Q147 55 204 71Q160 64 138 43Z'],
  roll: ['M44 90Q14 56 45 35Q79 11 137 37Q161 49 167 68Q132 30 75 33Q26 41 44 78Q61 97 112 95Q66 108 44 90Z M30 79L0 84L23 75Z', 'M66 98Q127 120 169 87Q188 67 170 46Q207 74 177 97Q137 122 66 98Z M7 59Q30 21 75 22Q28 32 7 70Z M174 50L181 31L181 50L199 45L187 58Z'],
  cannon: ['M5 95L133 64L119 72L158 61L134 74L14 98L42 88Z M23 86L117 62L87 73Z', 'M94 42C111 21 148 39 151 62C138 39 117 36 105 45C92 58 106 76 117 85C96 79 83 59 94 42Z M123 34C151 22 173 45 172 62C163 43 146 36 132 40Z M0 99L138 64L75 90Z'],
  thunder: ['M90 4L155 33L137 41L171 50L149 66L155 53L119 44L135 34Z M91 10L122 38L107 41L125 52L99 42L110 36Z', 'M173 4L160 29L187 27L161 61L176 36L152 40Z M209 39L190 54L202 57L165 68L187 58L177 56Z M125 84L149 69L138 82L154 79L127 100L138 85Z'],
  chain: ['M2 82L82 52L73 64L119 39L109 55L166 58L136 60L91 65L103 51L59 78L65 64Z M34 76L48 80L63 69L49 86Z', 'M135 65L115 80L126 79L85 103L111 82L98 84Z M170 53L202 42L192 53L214 55L176 62L194 55L184 54Z M80 56L86 41L71 46L84 26L80 39L95 34Z'],
  blade: ['M4 104Q30 102 50 92L180 21L61 99L23 108Z M25 111L95 81L53 105Z', 'M73 14L181 90L115 55Z M86 17L159 62L123 45Z M142 49L177 26L149 56Z'],
  beam: ['M3 91L166 60L139 69L16 96Z M34 82L130 63L84 74Z', 'M13 72L151 58L118 65Z M23 106L168 69L108 89Z M162 45L166 59L184 56L172 68L177 83L163 73L148 78L156 65Z'],
  impact: ['M44 76L111 61L103 43L141 60L161 29L158 58L192 53L168 69L182 87L153 78L134 100L138 77L93 86L114 72Z', 'M76 37Q103 18 128 34Q95 28 74 53Z M152 98Q186 93 195 71Q194 100 145 110Z M64 89L25 98L50 85Z'],
  flurry: ['M48 91L115 66L74 88Z M93 55L142 41L111 61Z M123 86L161 64L141 84Z', 'M28 84L109 53L79 73Z M104 99L161 73L135 94Z M142 32L180 17L156 36Z'],
  siphon: ['M147 54Q95 42 45 87Q81 49 123 48Q147 47 156 60Z M154 62Q117 62 86 83Q124 51 154 56Z','M158 69Q95 123 23 91Q91 107 147 69Z M148 45L160 35L164 48L183 54L167 62L163 78L151 66L134 61L151 56Z']
});
const BeatQuestFinishMark = ({ mark, superHit }) => {
  const spectrumId = 'bq-strike-' + React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const paths = BEAT_QUEST_FINISH_MARKS[mark]; if (!paths) return null;
  // 軌跡の形と発動の色を分ける。スーパーの芯と余波で同じ虹を使う。
  const paint = superHit ? { fill: 'url(#' + spectrumId + ')' } : undefined;
  return <svg className="tech-mark" data-bq-finish-mark={mark} viewBox="0 0 220 115" aria-hidden="true" focusable="false">
    {superHit ? <defs><linearGradient id={spectrumId} x1="0%" y1="0%" x2="100%" y2={(mark === 'cannon' || mark === 'beam') ? '0%' : '65%'}>
      <stop offset="0%" stopColor="#ff7247"/><stop offset="18%" stopColor="#ffe45c"/><stop offset="35%" stopColor="#aeff79"/>
      <stop offset="53%" stopColor="#5beaff"/><stop offset="71%" stopColor="#8ba8ff"/><stop offset="83%" stopColor="#c693ff"/><stop offset="100%" stopColor="#ff70cc"/>
    </linearGradient></defs> : null}
    <g className="mark-once"><path className="mark-edge" d={paths[0]}/><path className="mark-ink" style={paint} d={paths[0]}/></g>
    {superHit ? <g className="mark-echo"><path className="mark-edge" d={paths[1]}/><path className="mark-ink" style={paint} d={paths[1]}/></g> : null}
    <path className="mark-tip" d="M151 57L154 63L163 61L157 67L160 72L153 69L147 73L149 67L143 64L150 63Z"/>
  </svg>;
};
const beatQuestSceneKey = (b) => `${b.run ? b.run.seed : ''}|${b.run ? b.run.step : 0}|${b.log.length}${Number.isInteger(b.foe?.phase) ? '|' + b.foe.phase : ''}`;
const beatQuestSceneBig = (last) => !!(last && last.k === 'ally' && (last.crit || last.rate >= 95));
// 場面の音(ゲームにある効果音を流用)。at … 場面の始まりからのミリ秒。撮る道具も同じ表で動画に音を重ねる
// 物語・修行のフロリエル本人のみ。アークと同じ旧IDだけでは判定しない。
// 個体武器の技は保存時点の札名で照合する。戦闘記録に新しい項目は足さない。
const beatQuestFlorielScene = (b, last) => {
  if (!(b?.run?.story || b?.run?.train) || !['ally','heal'].includes(last?.k) ||
      b.members?.[last.i]?.sp !== 'Floriel' || !last.tech ||
      typeof beatQuestWeaponNamesOf !== 'function' || typeof BATTLE_FX_RENEW_SHEETS === 'undefined' ||
      typeof BATTLE_FX_RENEW_SE_LAZY === 'undefined') return null;
  const names = beatQuestWeaponNamesOf('Floriel'); if (!names) return null;
  const w = /^wq:[\w-]{1,40}:([nuL])$/.exec(last.id || '');
  let slot = null, i = -1;
  for (const k of ['n','u']) { const j = names[k].indexOf(last.tech); if (j >= 0) { slot = k; i = j; break; } }
  if (!slot || i > 8) return null;
  if (w) { if ((w[1] === 'n' ? 'n' : 'u') !== slot) return null; }
  else if (!beatQuestTechsOf('Floriel').some(t => t.name === last.tech && (t.id === last.id || (!last.id && last.k === 'heal' && last.onAttack)))) return null;
  const key = slot + i, snow = key === 'u5';
  const sheet = BATTLE_FX_RENEW_SHEETS[snow ? 'floriel-u6' : 'floriel-skill-' + key];
  const src = BATTLE_FX_RENEW_SE_LAZY[snow ? 'florielU6' : 'floriel:' + key];
  if (!sheet || sheet.n !== 4 || !src) return null;
  // 第3コマをビークエの既存の着弾(1350ms)に合わせる。第6固有の音は溜めから1本。
  return { key, sheet:sheet.src, src, seAt:snow ? 430 : 940 + (typeof BATTLE_FX_RENEW_FLORIEL !== 'undefined' ? BATTLE_FX_RENEW_FLORIEL[key]?.se || 0 : 0), unique:slot === 'u' };
};
const beatQuestSceneSe = (last, floriel = null) => {
  if (!last || last.k === 'rest') return [];
  const a = (f) => `audio/${f}.mp3`;
  if (floriel) return [
    { at: 0, src: a(beatQuestSceneBig(last) ? 'se-ms-big-rise' : 'se-ms-cut-rise') },
    ...(floriel.unique && floriel.key !== 'u5' ? [{at: 270, src:a('se-ms-kiki-charge')}] : []),
    { at: floriel.seAt, src: floriel.src, local: true },
  ];
  if (last.k === 'foe') return [
    { at: 0, src: a('se-bt-magic-cast') }, { at: 420, src: a('se-raid-whoosh') }, { at: 1150, src: a('se-bt-guard') },
    ...(last.v > 0 ? [{ at: 1350, src: a('se-bt-dark-hit') }] : []), { at: 1780, src: a('se-ms-strike-s') },
  ];
  if (last.k === 'heal') return [{ at: 0, src: a('se-ms-cut-rise') }, { at: 900, src: a('se-bt-magic-cast') }, { at: 1350, src: a('se-bt-holy-hit') }, { at: 1780, src: a('se-ms-cheer') }];
  const cast = { sure: 'se-bt-magic-cast', crit: 'se-ms-slash-l', heavy: 'se-bt-swing', drain: 'se-bt-plant-hit', eco: 'se-bt-jab' }[last.habit] || 'se-bt-jab';
  const hit = { sure: 'se-bt-holy-hit', crit: 'se-bt-blade-2', heavy: 'se-ms-strike-l', drain: 'se-bt-plant-hit', eco: 'se-bt-punch' }[last.habit] || 'se-bt-punch';
  const big = beatQuestSceneBig(last);
  return [
    { at: 0, src: a(big ? 'se-ms-big-rise' : 'se-ms-cut-rise') }, ...(big ? [{ at: 450, src: a('se-ms-kiki-charge') }] : []),
    { at: 950, src: a(cast) }, { at: 1350, src: a(last.crit ? 'se-ms-big-boom' : hit) },
    ...[1450, 1550, 1650].map((at) => ({ at, src: a('se-bt-card-pick') })),
    { at: 1780, src: a(big || last.rate >= 90 ? 'se-ms-big-boom' : 'se-ms-strike-s') },
  ];
};
// attacking … 攻撃の間(変身前の姿がある子=フロリエルは、このときだけ変身後。それ以外は変身前・2026-12-20 社長)。
// formFlash … 姿が出たときに一瞬光る(本編の盤面の切り替わりと同じ)
// firm … 枠(data-bq-room)に入る大きさにする、じっと立つ場面
// act … 戦いの技の動きの中(当たる位置を変えないよう、体の芯の合わせ方を前のままにする。39-beat-quest-body-place.jsx)
// wear … ふつうは 'keep'(戦いの始まりに着けた姿のまま)。戦いの隊員でない m を出す所は、null で今の装備を着けた姿
const BeatQuestSceneArt = ({ m, className, centered = true, mirrored = false, attacking = false, formFlash = false, size = 280, wear = 'keep', act = attacking, firm = wear !== 'keep' }) => {
  // 染めた子も1枚の絵に焼いて出す(80-screen-rhythm-quest.jsx の BeatQuestBody。出す大きさで焼く)
  if (typeof BeatQuestBody === 'function') return <BeatQuestBody m={m} wear={wear} size={size} className={className} centered={centered} mirrored={mirrored} form={attacking ? 'after' : 'before'} formFlash={formFlash} act={act} firm={firm} />;
  const mon = beatQuestMonOf(m.sp); const src = mon ? mon.imgUrl || '' : '';
  return <img className={className} src={src} alt="" draggable={false} />;
};
// 港の技は第1章の戦闘の幕・音・数字を共有。水の粒や糸だけを前景の面に描く。
// [軌道、色、強さ]。道中の手下も同じ絵を使い、技の出どころは画面の実寸から求める。
const BEAT_QUEST_PORT_MOVES = Object.freeze({
  追い風蹴り: ['wind', '#c9ff90'], からくり噛み: ['pincer', '#ffd074'],
  霧つぶて: ['orb', '#afe8ff'], 浮きはじき: ['bounce', '#ffc165'], 長ぐつ返し: ['arc', '#55d8ff'], 水のゆりかご: ['cradle', '#70f8ff', 1],
  階段流し: ['steps', '#66d7ff'], 翔べ泡沫の刃よ: ['blade', '#46def5'], 祈れ潮路の環よ: ['ring', '#7bfaff'], 海よ時を巻きもどせ: ['eddy', '#50a6ff', 1],
  枕はこび: ['bundle', '#fff0bd'], 綱さらい: ['cord', '#ffcf79'], 布団なだれ: ['snow', '#f6eee4'], 帆柱倒し: ['mast', '#fbb047', 1],
  背表紙打ち: ['page', '#96b0ff'], 根のはさみ: ['root', '#8fec6a'], しおり抜き: ['leaf', '#ffb766'], 花びらの嵐: ['petal', '#84c7ff', 1],
  貝の拍子木: ['pincer', '#ffad83'], 傘の石突き: ['pin', '#b2ff72'], 網渡り: ['thread', '#71fbb3'], 投網の輪舞: ['net', '#fddc6c', 1],
  忍び足: ['shadow', '#a088de'], 寝ぼけ投げ: ['ice', '#bbf0ff'], 綱のうなり: ['cord', '#62cdff'], 寝返り大波: ['wave', '#65d4ff', 1],
  影踏み: ['shadow', '#a48ff8'], 爪弾き: ['string', '#d4b4ff'], 水晶のアルペジオ: ['chime', '#99ffff'], 三弦の和音: ['chord', '#ed9bfc', 1],
  魚群返し: ['shoal', '#52eee7'], 三つ又突き: ['fork', '#ffda70'], 逆風の門: ['wind', '#ceff89'], 沖つ波: ['surf', '#36e4ff', 1],
  針走り: ['pin', '#e6cafa'], 黒弓の一閃: ['blade', '#ab90fb'], 仮面のカノン: ['thread', '#cc9dff'], 影縫い: ['cross', '#bf79ff', 1],
  泡の檻: ['cage', '#9fefff'], ひれ返し: ['arc', '#7edbff'], 深海のうた: ['song', '#72aeff'], 天まで潮吹き: ['spout', '#67e9ff', 1],
  ピーチトルネード: ['tornado', '#ff74b5', 1], 'デュー・オルタンシア': ['bloom', '#968aff', 1],
});
const BEAT_QUEST_PORT_KNOT = Object.freeze(['knot', '#ff89c6', 1]);
const BEAT_QUEST_PORT_FREE = Object.freeze(['bubble', '#8ef8ff', 1]);
const beatQuestPortMoveLook = (b, log) => {
  if (!log || !b.foe.port || !['ally', 'foe'].includes(log.k)) return null;
  // 結び目を狙った番は、伝説の技でも照準・ほどける糸を優先する。
  if (log.port === 'untie' || log.port === 'finish') return BEAT_QUEST_PORT_KNOT;
  if (Object.hasOwn(BEAT_QUEST_PORT_MOVES, log.tech)) return BEAT_QUEST_PORT_MOVES[log.tech];
  if (Object.hasOwn(BEAT_QUEST_ISLAND_MOVES, log.tech)) return BEAT_QUEST_ISLAND_MOVES[log.tech];
  if (log.k === 'ally' && b.over === 'win' && beatQuestIslandBoss(b)) return beatQuestIslandFinishLook(b);
  if (beatQuestPortBoss(b)?.no === 20 && b.over === 'win') return BEAT_QUEST_PORT_FREE;
  return null;
};
// 当たりと波は第1章と同じ絵。今の技で使う組だけを既存の読み込み待ちと共有する。
// 初回の読み込みが間に合わない時も、音や接触を待たせずに同じ場所に輪郭を描く。
const beatQuestPortInks = ([kind], finish = false, guard = null) => {
  const sea = ['arc','wave','surf','spout','ring','cradle','eddy','bubble','steps','song','orb','cage','shoal'].includes(kind);
  const hue = ['knot','tornado'].includes(kind) ? 'M' : ['bloom','chord','shadow','thread','cross','string','pin'].includes(kind) ? 'V'
    : sea || ['ice','wind','chime','blade','cord','petal'].includes(kind) ? 'B' : 'R';
  const inks = { hue };
  const take = (key,sheet) => {
    if (sheet) void beatQuestExArt.load(sheet.src).then(im => {
      if (im) inks[key] = { im, sheet, sx:im.naturalWidth/sheet.size[0], sy:im.naturalHeight/sheet.size[1] };
    });
  };
  take('power', BEAT_QUEST_POWER_SHEETS['star'+hue]);
  if (guard === 0) take('glass', BEAT_QUEST_POWER_SHEETS.glassB);
  if (sea || finish) take('water', BATTLE_FX_BOOST_SHEETS.water);
  if (['net','mast','bounce','fork'].includes(kind)) take('light', BATTLE_FX_BOOST_SHEETS.light);
  if (['shadow','cross','thread'].includes(kind)) take('dark', BATTLE_FX_BOOST_SHEETS.dark);
  if (kind==='ice' || kind==='chime') take('ice', BATTLE_FX_BOOST_SHEETS.ice);
  if (['tornado','petal','bloom','chord','wind','song','cage','leaf','bubble','cradle','mast','root','pincer','bundle','snow'].includes(kind)) take('acts', BATTLE_FX_BOOST_SHEETS.acts);
  return inks;
};
// 守りの玉は第1章の五線と音符の絵を共有。大きな舞台をもう1つ開かず、濃さの違う3色だけを保持する。
const BEAT_QUEST_PORT_WALLS = [];
const beatQuestPortWall = (guard, inks) => {
  if (guard == null) return;
  if (BEAT_QUEST_PORT_WALLS[guard]) { inks.wall = BEAT_QUEST_PORT_WALLS[guard]; return; }
  void msxFxLoadFile('beat-quest-foes').then(ok => {
    if (!ok || !MSX_FX_TEX.bqWall || typeof Path2D !== 'function') return;
    const [w,h,paint] = MSX_FX_TEX.bqWall, cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    if (!g) return;
    paint(g);
    g.globalCompositeOperation = 'source-in';
    const light = g.createLinearGradient(0,0,w,h);
    light.addColorStop(0, '#ffffff');
    light.addColorStop(.54, ['#9fb4d8','#5fd0ff','#ffd452'][guard]);
    light.addColorStop(1, guard === 2 ? '#fff0b0' : '#d8f6ff');
    g.fillStyle = light; g.fillRect(0,0,w,h);
    inks.wall = BEAT_QUEST_PORT_WALLS[guard] = cv;
  });
};
// t は音と数字と同じ時計のミリ秒。接触(1350) → 静止 → 放射 → 飛散。残像に本体の絵を重ねない。
const beatQuestPortDraw = (g, box, look, t, finish, inks = {}) => {
  const { origin, ends, unit, spout, knot } = box, [kind, color, heavy] = look;
  const sin = Math.sin, cos = Math.cos, tau = 2 * Math.PI, clamp = x => Math.max(0, Math.min(1, x));
  const r = unit * (heavy ? .165 : .113) * (ends.length > 1 ? .74 : 1), hold = heavy ? 154 : 84, release = 1350 + hold;
  const u = clamp((t - 400) / 950), v = clamp((t - release) / 805);
  // 絵の位置は台帳の大きさで指定されている。配信用の画像では別の倍率になる。
  const stamp = (group,key,x,y,w,rot=0,opacity=1,light=false) => {
    const item = inks[group], cut = item?.sheet.sprites[key];
    if (!cut || w<=0) return false;
    const { im, sx, sy } = item, [left,top,sw,sh] = cut, h = w*sh/sw;
    g.save(); g.translate(x,y);
    if (rot) g.rotate(rot);
    g.globalAlpha *= clamp(opacity);
    if (light) g.globalCompositeOperation = 'lighter';
    g.drawImage(im,left*sx,top*sy,sw*sx,sh*sy,-w/2,-h/2,w,h);
    g.restore();
    return true;
  };
  const circle = (x,y,d,fill,stroke,w=2) => {
    g.beginPath(); g.arc(x,y,d,0,tau);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
  };
  const line = (x,y,a,b,w,c) => {
    g.beginPath(); g.moveTo(x,y); g.lineTo(a,b); g.lineWidth = w; g.strokeStyle = c; g.stroke();
  };
  const gem = (x,y,d,angle,c) => {
    g.save(); g.translate(x,y); g.rotate(angle); g.beginPath(); g.moveTo(0,-d);
    g.lineTo(d*.35,0); g.lineTo(0,d); g.lineTo(-d*.35,0); g.closePath();
    g.fillStyle = c; g.fill(); g.restore();
  };
  const spray = (x,y,a,s,n) => {
    for (let i=0;i<n;i++) {
      const z = a * (1 + (i % 4) * .13), d = z * s, angle = i * 2.39996;
      if (z < 1) gem(x + cos(angle)*d, y + sin(angle)*d + d*z*.48, r*(.26-.21*z), angle-1.57, i%2 ? color : '#fff8db');
    }
  };
  g.lineCap = 'round';
  // 花びらを回し、表と裏で光の強さを変える。
  const petal = (x,y,d,a,c) => {
    if (kind === 'leaf' && stamp('acts','x-leaf5',x,y,d*1.95,a,.93)) return;
    if (kind === 'tornado' && stamp('acts',cos(a)<0?'x-sakura0':'x-sakura1',x,y,d*1.53,a,.95)) return;
    if (kind === 'petal' && stamp('acts','x-leaf5',x,y,d*2.34,a,.95)) return;
    if (kind === 'bloom' && cos(a)>0 && stamp('acts','x-leaf5',x,y,d*2.32,a+.8,.95)) return;
    g.save(); g.translate(x,y); g.rotate(a);
    g.beginPath(); g.moveTo(0,d);
    g.bezierCurveTo(-d*1.1,-d*.34,-d*.43,-d*1.32,0,-d*.78);
    g.bezierCurveTo(d*.42,-d*1.3,d*1.13,-d*.34,0,d);
    g.fillStyle=c; g.fill(); g.strokeStyle='#fff5e7'; g.lineWidth=1; g.stroke();
    line(0,d*.9,0,-d*.38,d*.09,'#fff9e8');g.restore();
  };
  const bubble = (x,y,d) => {
    if (d > 8 && stamp('acts','x-bubble',x,y,d*2)) return;
    circle(x,y,d,color+'3b','#e8fcff',Math.max(1,d*.08));
    g.beginPath(); g.arc(x,y,d*.73,3.52,4.49); g.strokeStyle='#fff'; g.lineWidth=d*.16; g.stroke();
    circle(x+d*.4,y+d*.5,d*.12,'#ffe1fc');
  };
  const contact = (x,y,a,d) => {
    // 中心の短い閃光を静止。大技でも持ち手・機構が見える範囲で止める。
    if (stamp('power','pwStar'+inks.hue,x,y,d*(heavy?3.14:2.63),a)) return;
    g.save();g.translate(x,y);g.rotate(a);
    for (let i=0;i<8;i++) {
      const h = d*(i%2 ? .57 : i%4 ? .9 : 1.42);
      g.rotate(tau/8);
      g.beginPath();g.moveTo(-d*.17,d*.07);g.lineTo(0,-h);g.lineTo(d*.17,d*.07);
      g.fillStyle=i%2?'#fffbd6':color;g.fill();
      gem(0,0,h*.75,0,'#fffde8');
    }
    circle(0,0,d*.32,'#fff');g.restore();
  };
  const crest = (x,y,d,p,a) => {
    if (kind === 'wind' && stamp('acts','x-swoosh',x,y,d*2.8,a+.38)) return;
    if (kind === 'spout' && stamp('water','wb2',x,y,d*2.21,a+1.57)) return;
    if (kind === 'arc' && stamp('water','wb3',x,y,d*2.95,a+.55)) return;
    if (kind === 'wave' && stamp('water','wb0',x,y,d*2.88,a+2.92-p*1.58)) {
      stamp('water','wh1',x,y+d*.59,d*(1.48+1.34*p),p-.43,.9);
      return;
    }
    g.save();g.translate(x,y);g.rotate(a);
    for (let j=0;j<3;j++) {
      const z=d*(1.18-j*.29);
      g.beginPath();g.moveTo(-2*z,z*.2);
      g.bezierCurveTo(-.3*z,-1.48*z,.68*z,-1.5*z,1.06*z,-.26*z);
      g.bezierCurveTo(.16*z,-1.43*z,.2*z,.93*z,-2*z,z*.2);
      g.fillStyle=j===0?'#1465be':j===1?color:'#ffffff';g.fill();
      circle(z*(.58+j*.32),z*(-.88+.56*p),z*.11,'white');
    }
    g.restore();
  };
  const net = (x,y,d,p) => {
    // 閉じる格子。輪の外へ糸を伸ばさない。
    g.save(); g.translate(x,y); g.rotate(p*1.7);
    const r=d*(.5+sin(p*2.62)*.9);
    stamp('light','yb1',0,0,r*3.12,p*2,.95);
    for (let j=-2;j<=2;j++) {
      const v=r*j*.37,l=Math.sqrt(Math.max(0,r*r-v*v));
      const cord=kind==='cage'?'#232451':'#8b421b';
      line(-l,v,l,v,3.4,cord);line(v,-l,v,l,3.4,cord);
      line(-l,v,l,v,1,'#fff');line(v,-l,v,l,1,'#fff');
    }
    circle(0,0,r,null,'#fffdde',2);
    for(let j=0;j<8;j++)circle(cos(j*tau/8)*r,sin(j*tau/8)*r,d*.074,'#fff7ba',color,1);
    g.restore();
  };
  // 逆回転の目盛り。外の針と内の渦は速さを変える。
  const dial = (x,y,d,p) => {
    const a=-p*tau*1.25;
    stamp('water','wb1',x,y,d*3.12,a);
    circle(x,y,d*1.25,null,'#ecfaff',1.4);
    for (let i=0;i<12;i++) {
      const t=a*.42+i*tau/12, n=cos(t), m=sin(t);
      line(x+n*d,y+m*d,x+n*d*1.26,y+m*d*1.26,i%3?2:4,i%3?'#ebffff':'#ffc463');
    }
    for (const h of [a,a*.34]) {
      const l=h===a?d*.99:d*.62;
      line(x,y,x+cos(h)*l,y+sin(h)*l,5,'#233d80');
      line(x,y,x+cos(h)*l,y+sin(h)*l,2.6,'#fff5a1');
    }
    circle(x,y,d*.09,'#fff7cb','#ac5918',1);
  };
  // 帆柱が立ったまま近づいてから、足を支点に画面手前に倒れ込む。
  const mast = (x,y,d,p,a) => {
    const fall=clamp((p-.35)/.65), turn=box.h>box.w ? .08+1.49*fall*fall : -1.57-(1.58+sin(a)*.45)*fall*fall;
    const len=d*(1.47+2.83*p), l=box.h>box.w ? Math.min(len,(x-10)/cos(turn),Math.max(12,y-(box.roof||8))/sin(turn)) : len;
    const px=x-cos(turn)*l, py=y-sin(turn)*l;
    const stripe=(from,to,w,c)=>line(x+(px-x)*from,y+(py-y)*from,x+(px-x)*to,y+(py-y)*to,d*w,c);
    stripe(0,1,.59,'#4d291c');stripe(0,1,.48,'#ad542a');
    const b=.084*d;
    line(x+sin(turn)*b,y-cos(turn)*b,px+sin(turn)*b,py-cos(turn)*b,d*.16,'#fdbe60');
    for (const f of [.1,.16,.7,.76,.82]) {
      stripe(f,f+.008,.56,'#61371c');stripe(f,f+.011,.47,'#ecd8a2');
    }
    const bx=x+(px-x)*.34, by=y+(py-y)*.34, cx=sin(turn)*d*.98, cy=-cos(turn)*d*.98;
    line(bx-cx,by-cy,bx+cx,by+cy,d*.2,'#552819');
    line(bx-cx,by-cy,bx+cx,by+cy,d*.115,'#f6ad4a');
    line(x,y,bx+cx,by+cy,1.7,'#fff4c8');line(x,y,bx-cx,by-cy,1.7,'#fff4c8');
  };
  // 沖の波は全員の後ろに一続きで現れ、四つの山がせり上がって崩れる。
  const surge = (p) => {
    if (!ends.length) return;
    const z=p*p, center=ends.reduce((s,e)=>s+e[0],0)/ends.length, bottom=ends.reduce((s,e)=>s+e[1],0)/ends.length;
    const x=origin[0]+(center-origin[0])*z, y=origin[1]+(bottom-origin[1])*z;
    const w=(Math.max(...ends.map(e=>e[0]))-Math.min(...ends.map(e=>e[0]))+3.4*r)*(.27+.73*p);
    const h=r*(.65+p*2.23), l=x-w/2;
    g.save();g.globalAlpha=clamp(t/440);
    const ink=g.createLinearGradient(x,y-h*.6,x,y+h*.55);
    ink.addColorStop(0,'#cbffffe8');ink.addColorStop(.42,'#18c9eed8');ink.addColorStop(.87,'#1564c2a6');ink.addColorStop(1,'#3470d500');
    g.beginPath();g.moveTo(l,y);
    for(let j=0;j<4;j++){
      const u=l+w*j/4, lift=(.41+.26*sin(p*7+j*1.2))*h;
      g.bezierCurveTo(u+w*.04,y-h*.22,u+w*.08,y-lift,u+w*.18,y-lift);
      g.quadraticCurveTo(u+w*.08,y-lift*.7,u+w*.25,y);
      stamp('water','wh1',u+w*.134,y-lift*.57,w*.286,-.24,.87);
    }
    g.lineWidth=2;g.strokeStyle='#d3ffffbc';g.stroke();
    g.quadraticCurveTo(l+w*.94,y+h*.68,x,y+h*.72);
    g.quadraticCurveTo(l+w*.12,y+h*.74,l,y);
    g.fillStyle=ink;g.fill();g.restore();
  };
  // 撃った時点の息を使う。戦闘側ではもう息を空にして次の番に進んでいる。
  if (kind === 'spout' && t < 2020) {
    const [x,y] = spout, width = unit * (.14 + .045 * (box.breath - 2));
    const rise = clamp((t-95)/370), fade = clamp((1220-t)/360);
    const top = y - (y + 20)*rise, beam = width * Math.sqrt(rise) * fade;
    g.save();
    if (beam > 0) {
      const light = g.createLinearGradient(x-beam,0,x+beam,0);
      for (const [at,c] of [[0,'#177cff00'],[.23,'#34cfff'],[.5,'#fff'],[.77,'#34dfff'],[1,'#117cff00']]) light.addColorStop(at,c);
      g.beginPath(); g.moveTo(x-beam*.15,y);
      g.quadraticCurveTo(x-beam*.52,y*.55,x-beam,top);
      g.lineTo(x+beam,top); g.quadraticCurveTo(x+beam*.52,y*.55,x+beam*.15,y); g.fillStyle=light; g.fill();
      for (let j=-12;j<=12;j++) {
        const k=j/12, a=(t/365+(j+12)*.617)%1, h=(y-top)*a;
        const dx=beam*k*(.13+.88*a*a);
        line(x+dx,y-h,x+dx*1.3,y-h-beam*.31,unit*.009,j%2?'#f2ffffbf':'#80faffc9');
        circle(x+dx*1.52,y-h,unit*(.007+.004*cos(j+t*.014)),'#deffff');
      }
    }
    // 雨は画面上端から実際の被弾位置へ落とす。
    for (const [j,[tx,ty]] of ends.entries()) {
      for (let i=0;i<39;i++) {
        const q=(t-430-((i*197+j*83)%750))/735;
        if (q<0 || q>1.04) continue;
        const px=tx+unit*.31*(sin(i*49+j)*.5+.17*(1-q)), py=ty*q*q;
        const len=unit*(.08+.14*q);
        g.globalAlpha=clamp(q*5)*clamp((1.04-q)*8);
        line(px+len*.09,py-len,px,py,unit*(i%4===0?.026:.012),'#29cdffd9');
        line(px+len*.07,py-len*.72,px,py,unit*.005,'#fff');
      }
    }
    g.restore();
  }
  if (kind === 'petal' && t < 2160) {
    g.save();
    const wind = clamp((t-70)/490) * clamp((2160-t)/580);
    for (let i=0;i<138;i++) {
      const layer = (i%5)/5, phase = (i*.618+t*(.00061+layer*.00058))%1;
      const x = box.w*(1.13-phase*1.26);
      const y = box.h*((i*37%137)/137-.14+phase*.33) + sin(phase*7+i)*unit*.12;
      const angle = i*2.4+t*.008;
      g.globalAlpha = wind*(.52+.53*layer);
      if (i%6===0) line(x,y,x+unit*.21,y-unit*.067,unit*.004,'#ffd3ebae');
      petal(x,y,unit*(.012+.034*layer),angle,i%2?'#ff568f':'#ffb2d8');
    }
    for (const [x,y] of ends) for (let j=0;j<17;j++) {
      const a = j*2.4+t*.011, d=unit*(.13+.06*cos(j))*(1.6-u*.72+v);
      g.globalAlpha=wind*clamp((t-650)/480);
      petal(x+d*cos(a),y+d*sin(a)*.62+unit*(j/16-.5)*.29,unit*.027,a,'#ffe0fb');
    }
    g.restore();
  }
  // 救出の短い噴水は従来の高さ。
  if (finish && t < 1360) {
    const [x,y] = spout, s = clamp((t - 162)/1080), h = Math.max(0,Math.min(y-(box.roof || 8), unit*.37));
    g.globalAlpha = sin(s*Math.PI);
    // 上向きの細い水柱から大粒のしぶきへ。見切れないよう頭の上の空間に収める。
    const high = h*Math.min(1,s*3.7);
    if (high > 0) stamp('water','wh0',x,y-high*.39,high*1.26,-.07);
    for (let i=-6;i<=6;i++) {
      const q = clamp(s*1.65 - Math.abs(i)*.042), a = x + i*h*.115*q, b = y - h*(1-Math.abs(i)*.038)*4*q*(1-q);
      g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+i*1.3,Math.min(y,b)-h*.09,a,b);
      g.strokeStyle = i%2 ? '#fff' : '#7fdfff'; g.lineWidth = 2 + r*.058; g.stroke();
      circle(a,b,2+r*.044,'#ecffff');
    }
    g.globalAlpha = 1;
  }
  if ((finish && t < 760) || (kind==='spout' && t < 555)) return;
  // 防御した時だけ。触れた瞬間を保ち、解放と同時に押し返すか、ひびから割れて飛ぶ。
  if (box.guard != null && t > 930 && t < release+610) {
    const dt = Math.max(0,t-release), lv = box.guard, k = clamp((t-930)/205);
    const up = 1-(1-k)**3, kick = t<1350 ? 0 : Math.exp(-dt/122);
    for (const [x,y,d] of box.walls) {
      if (lv || !dt) {
        const w = d*up, dx = x - d*kick*.045;
        g.globalAlpha = clamp((t-930)/120)*clamp((530-dt)/290);
        const c = lv===2 ? '#ffdc65' : lv===1 ? '#82dcff' : '#b5c4e6';
        circle(dx,y,w*.475,c+(kick ? '48' : '1c'),c+'cd',Math.max(1,.013*w));
        if (inks.wall) g.drawImage(inks.wall,0,0,inks.wall.width,inks.wall.height,dx-w/2,y-w/2,w,w);
        if (!lv && t>=1350) stamp('glass','pwCrackB2',dx,y,w);
        if (lv && kick) circle(dx,y,w*(.46+.14*(1-kick)),null,lv===2?'#fff0b0':'#ecfbff',d*.021*kick);
      } else {
        const s = clamp(dt/580);
        g.globalAlpha = 1-s;
        for (let i=0;i<12;i++) {
          const a = i*tau/12, q=d*(.34+s*(i%2 ? .76 : .54));
          const px=x+cos(a)*q-d*s*.32, py=y+sin(a)*q+d*(.54*s*s-.24*s);
          if (!stamp('glass','pwShardB'+i,px,py,d*.23,a+4*s)) gem(px,py,d*.085,a+4*s,'#9ce8ff');
        }
      }
      g.globalAlpha=1;
    }
  }
  if (kind==='surf' && t<=release) surge(u);
  const [x0,y0] = kind === 'spout' ? spout : origin;
  for (let iEnd=0; iEnd<ends.length; iEnd++) {
    const [x1,y1] = ends[iEnd];
    const a = Math.atan2(y1-y0,x1-x0), p = finish ? clamp((t-800)/550) : kind === 'spout' ? clamp((t-555)/795) : u;
    const k = kind === 'spout' ? p*(.58+.42*p) : p*p, h = sin(p*Math.PI);
    const bend = kind === 'spout' ? -Math.min(.14,y0/unit*.46) : kind==='mast' && box.h>box.w ? -.11 : ['arc','ice','bundle','snow','mast'].includes(kind) ? -Math.min(.32,y0/unit*.72)
      : kind === 'bounce' ? .21 : kind === 'cradle' ? .126*cos(p*tau) : 0;
    const spread = kind==='spout' && box.h>box.w ? unit*.142*(iEnd-(ends.length-1)/2) : 0;
    const x = x0 + (x1-x0)*k + spread*h, y = y0 + (y1-y0)*k + unit*(bend*h - (kind === 'steps' ? .08*Math.abs(sin(p*3*Math.PI)) : 0));
    if (kind === 'spout' && t <= release) continue;
    if (t <= release) {
      // 全員への技は一つの構えから枝分かれ。最初から同じ輪郭を何枚も重ねない。
      const separate = ends.length>1 && iEnd!==Math.floor(ends.length/2) && !['spout','surf','chord','thread'].includes(kind);
      if (separate && p<=.55) continue;
      g.globalAlpha = kind === 'spout' ? clamp(p*3.3) : separate ? clamp((p-.55)/.3) : clamp(t/320);
      const d = r*(.28 + .72*(kind === 'spout'?clamp(p*1.87):clamp(t/580)));
      const halo = g.createRadialGradient(x,y,0,x,y,d*1.6);
      halo.addColorStop(0,'#ffffffdf'); halo.addColorStop(.27,color+'b0'); halo.addColorStop(1,color+'00');
      if (kind!=='surf') circle(x,y,d*1.6,halo);
      if (kind === 'surf') {
        if (p>.48) stamp('water','wh0',x,y,d*2.23,-.18,clamp((p-.48)*2));
      } else if (kind === 'net' || kind === 'cage') {
        if (kind === 'cage') bubble(x,y,d*1.23);
        net(x,y,d,p);
      } else if (kind === 'wave' || kind === 'arc' || kind === 'wind' || kind === 'spout') {
        crest(x,y,d,p,a);
        for (let j=0;j<5;j++) {
          const q=clamp(p-.043*j), z=kind==='spout'?q*(.58+.42*q):q*q, dx=x0+(x1-x0)*z+spread*sin(q*Math.PI), dy=y0+(y1-y0)*z+unit*bend*sin(q*Math.PI);
          if (kind === 'wind') gem(dx,dy,d*.18,a+1.57,'#edffe6');
          else if (q>0) bubble(dx,dy,d*(.21-j*.022));
        }
      } else if (kind === 'bundle' || kind === 'page' || kind === 'snow') {
        g.save(); g.translate(x,y);g.rotate(.3+p*4.9);
        const book=kind==='page';
        for (let i=0;i<(kind==='snow'?3:1);i++){
          g.translate(-d*.06,-d*.16);g.rotate(-.18);
          g.beginPath();g.moveTo(-d,-d*.65);
          g.quadraticCurveTo(0,-d*.92,d,-d*.65);g.quadraticCurveTo(d*.66,0,d,d*.65);
          g.quadraticCurveTo(0,d*.89,-d,d*.65);g.quadraticCurveTo(-d*.72,0,-d,-d*.65);
          g.fillStyle=book?'#4a478a':'#fff6e7';g.fill();
          g.strokeStyle=book?'#ffe2af':'#c3906c';g.lineWidth=d*.074;g.stroke();
          if(book){line(-d*.6,-d*.63,-d*.6,d*.64,d*.08,'#ffe3c3');line(0,0,d*.42,0,d*.25,'#fff4ca');}
        }
        g.restore();
      } else if (kind === 'mast') {
        mast(x,y,d,p,a);
      } else if (kind === 'eddy') {
        dial(x,y,d,p);
      } else if (kind === 'cradle') {
        bubble(x,y,d*1.36);
        stamp('water','wh1',x,y+d*.51,d*3.17,.32*sin(p*tau));
        for (let j=0;j<5;j++) {
          const q=p*tau+j*1.257;
          bubble(x+d*1.49*cos(q),y+d*1.31*sin(q),d*(.13+j*.036));
        }
      } else if (kind === 'bounce') {
        // 浮きは赤白の輪。いったん沈んでから跳ね返る。
        circle(x,y,d*.71,null,'#83261b',d*.47);
        circle(x,y,d*.71,null,'#fff0da',d*.39);
        for (let i=0;i<4;i++) {
          const q=p*4+i*1.57;
          g.beginPath();g.arc(x,y,d*.71,q,q+.54);g.strokeStyle='#eb4927';g.lineWidth=d*.41;g.stroke();
        }
      } else if (kind === 'ring' || kind === 'orb' || kind === 'bubble') {
        bubble(x,y,d*.7);
        for(let j=0;j<3;j++){
          const z=kind==='eddy'? -p*5 : p*3;
          g.beginPath(); g.ellipse(x,y,d*(1.28-j*.21),d*(.4+j*.18),z+j*1.1,0,tau);
          g.strokeStyle=j===1 ? '#fff' : color; g.lineWidth=2.5; g.stroke();
          bubble(x+d*cos(z+j*2.1),y+d*.84*sin(z+j*2.1),d*.17);
        }
      } else if (kind === 'chime' || kind === 'song') {
        for(let j=0;j<5;j++){
          const q=clamp(p-.059*j),z=q*q,h=d*(j===0?.34:.24);
          const dx=x0+(x1-x0)*z, dy=y0+(y1-y0)*z+d*.59*sin(q*15+j*1.48);
          if(kind==='song'){
            bubble(dx,dy,h*1.55);
            if (stamp('acts',j%2?'x-note1':'x-note2',dx,dy,h*1.62,.24*sin(p*5+j))) continue;
            circle(dx-.23*h,dy+.62*h,h*.42,'#fff');line(dx+.13*h,dy+.5*h,dx+.13*h,dy-.86*h,h*.21,'#fff');
            line(dx+.13*h,dy-.86*h,dx+.87*h,dy-.45*h,h*.3,'#fff');
          } else if (!stamp('ice','is2',dx,dy,h*2.75,-.49)) {
            gem(dx,dy,h*2.13,-.27,'#fff');gem(dx,dy,h*1.84,-.27,'#287dbb');gem(dx,dy,h*1.43,-.27,'#d1faff');
          }
        }
      } else if (kind === 'cross') {
        // 影を縫う二本の針。足元の穴を先に見せて、黒い糸を交差させる。
        stamp('dark','db1',x1,y1,d*(2.45-p),p*5,.77);
        for (let j=-1;j<=1;j+=2) {
          const dx=x+j*d*.83*h, dy=y-j*d*.56*h;
          g.beginPath();g.moveTo(x0,y0+j*d*.38);
          g.bezierCurveTo(x0+j*d*1.54,y-d*1.5,dx-j*d,dy+d*.7,dx,dy);
          g.strokeStyle='#431344';g.lineWidth=5;g.stroke();
          g.strokeStyle='#e1b7ff';g.lineWidth=1.45;g.stroke();
          const b=a+j*.62, tipX=dx+d*.13*cos(b), tipY=dy+d*.13*sin(b), tailX=dx-d*1.95*cos(b), tailY=dy-d*1.95*sin(b);
          for (const k of [-1,1]) {
            g.beginPath();g.moveTo(tipX,tipY);g.lineTo(tailX,tailY);
            g.lineTo(tailX+k*d*.092*sin(b),tailY-k*d*.092*cos(b));g.closePath();
            g.fillStyle=k===1?'#d2bfff':'#381555';g.fill();
          }
          circle(tailX,tailY,d*.085,'#582579','#f6dffa',1.5);
        }
      } else if (['thread','cord','string','chord','fork'].includes(kind)) {
        const count = kind === 'string' || (kind === 'chord' && ends.length>=3) ? 0 : 1;
        for (let j=-count;j<=count;j++) {
          const shift = kind==='chord' && ends.length>=3 ? d*(iEnd-1)*.48 : d*j*.59, f = d*j*.59;
          g.beginPath(); g.moveTo(x0-shift*sin(a),y0+shift*cos(a));
          g.quadraticCurveTo((x0+x)/2,(y0+y)/2+sin(p*13+j)*d*h,x-f*sin(a),y+f*cos(a));
          g.strokeStyle = color; g.lineWidth = heavy ? 6 : 4; g.stroke();
          g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke();
          if (kind === 'chord' && !stamp('acts',(j+iEnd)%2?'x-note1':'x-note2',x-f*sin(a),y+f*cos(a),d*(j?.37:.63),.16*sin(j+p*6))) gem(x-f*sin(a),y+f*cos(a),d*.51,a,'#fffbd9');
          if (kind==='fork') gem(x-f*sin(a),y+f*cos(a),d*(j?.51:.89),a+1.57,'#fff4bb');
        }
      } else if (kind==='root') {
        for (const j of [-1,1]) {
          const s=d*(1.32-p);
          g.beginPath();g.moveTo(x+j*d,y+d*.92);
          g.bezierCurveTo(x-j*d,y+d*.59,x+j*s*2,y-d*.24,x+j*s,y-d);
          g.lineWidth=d*.28;g.strokeStyle='#5a321b';g.stroke();
          g.lineWidth=d*.09;g.strokeStyle='#c68d43';g.stroke();
          stamp('acts','x-leafS',x+j*s,y-d,d*.62,j*.74);
        }
      } else if (['pin','blade','shadow','pincer'].includes(kind)) {
        if (kind==='shadow') stamp('dark','db2',x,y,d*2.77,a-.5);
        const split = kind === 'pincer' ? 1.14-.83*p : .13;
        for (let j=-1;j<=1;j++) {
          const angle = a + j*split, len = d*(j ? 1.7 : 2.65)*p;
          line(x,y,x-len*cos(angle),y-len*sin(angle),d*(j ? .18 : .34),color);
          line(x,y,x-len*cos(angle),y-len*sin(angle),d*.084,'#fff');
        }
        if (kind==='pincer') for (let j=-1;j<=1;j+=2) stamp('acts','x-teeth',x,y+j*d*(1-.88*p),d*1.98,j<0?0:3.14);
      } else if (['petal','tornado','leaf','bloom','shoal','ice'].includes(kind)) {
        const n = kind === 'bloom' ? 8 : heavy ? 12 : 7;
        if (kind === 'tornado') {
          for (let j=0;j<3;j++) stamp('acts','x-swoosh',x,y+(j-1)*d*.6,d*(2.67-j*.62),p*6+j,.79);
        } else if (kind === 'bloom') {
          stamp('power','pwShockV',x,y,d*3.25,-p*3,.75);
          stamp('acts','x-orb2',x,y,d*1.43,0,.72);
        }
        for (let i=0;i<n;i++) {
          const angle = tau*i/n + (kind==='petal'?-1:1)*p*5, z = kind === 'tornado' ? (i/n-.5)*3 : sin(angle);
          const dx = d*cos(angle)*(kind === 'tornado' ? (i/n+.5) : 1);
          if (kind==='ice') {
            if (stamp('ice',i%2?'is1':'is2',x+dx,y+d*z,d*.77,angle)) continue;
            gem(x+dx,y+d*z,d*.48,angle,'#fff'); gem(x+dx,y+d*z,d*.34,angle,'#7fdaff');
          } else if (kind==='shoal') {
            gem(x+dx,y+d*z,d*.45,a+1.57,color);
            gem(x+dx-cos(a)*d*.46,y+d*z-sin(a)*d*.46,d*.16,a,'#fff');
          } else {
            petal(x+dx,y+d*z,d*(kind === 'bloom' ? .52 : .37),angle+1.57,i%2?'#ffe6ed':color);
          }
        }
      } else {
        for (let j=1;j<=3;j++) circle(x,y,d*j*.38,null,j%2 ? color : '#fff',j===2 ? 2 : 4);
        if (kind === 'knot') {
          for(let i=0;i<5;i++)gem(x+cos(i*tau/5)*d,y+sin(i*tau/5)*d,d*.26,p*2,'#ffe8ba');
        }
      }
      if (t >= 1350) contact(x1,y1,a,r);
    } else if (v < 1) {
      const z = 1-(1-v)**3;
      g.globalAlpha = 1-v;
      const burst = r*(2.8+3.36*z);
      const themed = stamp('light','yh1',x1,y1,burst*.82,a+z*.6)
        || stamp('dark','dh1',x1,y1,burst*.81,a-z*.88)
        || stamp('ice','ih1',x1,y1,burst*.86,a);
      if (!themed && !stamp('power','pwShock'+inks.hue,x1,y1,burst,a+z*.38,.94)) {
        circle(x1,y1,r*(.7+2*z),null,color,Math.max(1,r*.23*(1-z)));
        circle(x1,y1,r*(.6+1.8*z),null,'white',2);
      }
      if (z<.94) stamp('water',kind==='spout'||kind==='steps'||kind==='cradle'?'wh0':kind==='eddy'?'wh1':'wh2',x1,y1-r*.27,r*(1.86+z*2.65),0,1-z*.83);
      if (kind==='snow' || kind==='bundle' || kind==='mast') {
        for (const j of [-1,1]) stamp('acts','x-puffW',x1+j*r*1.44*z,y1+r*(1.08-z),r*(1.12+.88*z),j*z,.68*(1-z));
      }
      // 光が弾けたあとは技の主題が外側へ散る。
      if (v < .43) {
        const n = heavy ? 11 : 6;
        for (let i=0;i<n;i++) {
          const a=i*tau/n+.32, q=r*(1.5+z*1.6)*(i%2 ? .8 : 1.15);
          const dx=x1+cos(a)*q, dy=y1+sin(a)*q+r*.4*v;
          if (kind === 'petal' || kind === 'bloom' || kind === 'tornado') petal(dx,dy,r*.23,a+v*6,color);
          else if (kind==='chord' || kind==='mast') stamp('acts',kind==='mast'?'x-star5':i%2?'x-note1':'x-note2',dx,dy,r*(.45-.57*v),a*.45+v*6);
          else if (kind==='song'||kind==='spout'||kind==='cage'||kind==='wave') bubble(dx,dy,r*.12);
          else gem(dx,dy,r*(.49-v),a+1.57,color);
        }
      }
      spray(x1,y1,z*.8,r*(heavy ? 3.8 : 3),heavy ? 19 : 12);
      if (knot) {
        for (let i=-1;i<=1;i+=2) {
          g.beginPath(); g.moveTo(x1+z*r*1.9,y1+r*2.6*v*v);
          g.bezierCurveTo(x1+i*r*(1-z),y1-r,x1-i*r,y1+r*z,x1+r*z*2.7,y1+r*(1.5*v*v+i*.28));
          g.strokeStyle='#35163b';g.lineWidth=5;g.stroke();g.strokeStyle='#ffb0dd';g.lineWidth=2;g.stroke();
        }
      }
    }
    g.globalAlpha=1;
  }
};
const BeatQuestPortEffect = ({ look, last, speed }) => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const cv = ref.current, root = cv.parentNode, g = cv.getContext('2d');
    if (!g || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const foe = last.k === 'foe', finish = last.port === 'finish', knot = finish || last.port === 'untie';
    const guard = foe ? beatQuestFoeGuardLv(last) : null;
    const stamp = performance.now(), inks = beatQuestPortInks(look,finish,guard);
    beatQuestPortWall(guard,inks);
    let raf, box, prev = -Infinity;
    // 端末の向きを変えた時だけ測り直す。画像は別の層。面は技が終われば手放す。
    const size = () => {
      const rect = cv.getBoundingClientRect(), w = rect.width, h = rect.height;
      const scale = Math.min(1.6, window.devicePixelRatio || 1, 940 / Math.max(w,h));
      cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
      g.setTransform(scale,0,0,scale,0,0);
      const point = (el, u=.5, v=.5) => {
        if (!el) return [w/2,h/2];
        const b = el.getBoundingClientRect();
        return [b.left - rect.left + b.width*u, b.top - rect.top + b.height*v];
      };
      const art = root.querySelector('.bqpt-body');
      const origin = foe ? point(art,.43,.48) : point(root.querySelector('.hero'),w>h?.78:.76,.6);
      // 味方は下揃え。画像を囲む枠の上の余白を除く。
      const walls = [];
      const ends = foe ? [...root.querySelectorAll('.bqp-hurt .h')].map(el => {
        const b = el.getBoundingClientRect();
        const z = Math.min(b.width,b.height);
        if (guard != null) walls.push([b.left - rect.left + b.width / 2,b.bottom - rect.top - z*.51,z*1.04]);
        const ground = look[0]==='cross' || look[0]==='shadow' || look[0]==='steps';
        return [b.left - rect.left + b.width / 2, b.bottom - rect.top - Math.min(b.width, b.height) * (ground ? .14 : .54)];
      }) : [point(art,knot ? BEAT_QUEST_PORT_TIE.at[0] / 1000 : .5,knot ? BEAT_QUEST_PORT_TIE.at[1] / 1000 : .50)];
      const hp = root.parentNode.querySelector('.ui .foe .hp');
      const roof = hp ? hp.getBoundingClientRect().bottom-rect.top+5 : 8;
      box = { w,h,origin,ends,guard,walls,breath:last.breath ?? 2,spout:point(art,.445,.149),roof,knot,unit:Math.min(w,h) };
    };
    const tick = at => {
      const t = (at-stamp)*speed;
      if (t - prev >= 24) {
        prev = t;
        g.clearRect(0,0,box.w,box.h);
        if (t < 2350) beatQuestPortDraw(g,box,look,t,finish,inks);
      }
      if (t < 2375) raf = requestAnimationFrame(tick);
    };
    size(); raf = requestAnimationFrame(tick);
    window.addEventListener('resize',size);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize',size); };
  }, [last,look,speed]);
  return <canvas ref={ref} className="bqpt-effect" aria-hidden="true" />;
};
const BeatQuestPortActor = ({ b, log }) => {
  const p = b.foe.port, untie = log.port === 'untie' || log.port === 'finish';
  return <div className="bqpt-body">
    <img src={beatQuestFoeStageOf(b.foe)?.art.body || beatQuestFoeImg(b.foe)} alt="" draggable={false} />
    {!p ? null : p.no === 20 && b.foe.kind === 'boss' && untie ? <svg className="bqpt-sign" viewBox="0 0 1000 1000" aria-hidden="true"><BeatQuestPortKnot aim pull /></svg>
      : b.foe.kind === 'boss' ? <BeatQuestPortSign foe={b.foe} lit={p.no === 17 && beatQuestPortMarks(b)} /> : null}
  </div>;
};
const BEAT_QUEST_PORT_HIT_CSS = `
/* 港の技は、白い帯が追いつく間も幅を固定する。枠の左側へ隠す分だけ動かし、3本の再配置を避ける。 */
.mhqs.bqp[data-port-move] .hp i:is(.ghost,.cur){width:100%;transform:translateX(calc(var(--b) - 100%));animation-name:bqptLife}
@keyframes bqptLife{to{transform:translateX(calc(var(--a) - 100%))}}
/* 当たり始めの数字は横の下端に収める。「ノーダメージ」は数字6桁より幅の広い全角6文字。 */
.mhqs.bqp.mhqs-ally[data-port-move] .hit-readout .num{animation-name:bqptNumber}
.mhqs.bqp.mhqs-foe[data-port-move] .party .num.bqpt-no-hit{--bqpt-center:-50%;font:900 min(11cqw,10cqh)/1.15 sans-serif;color:#d6fcff;-webkit-text-stroke-color:#162d53;animation-name:bqptNumber}
@keyframes bqptNumber{
 0%{transform:translate(var(--bqpt-center,0),var(--bqpt-center,0)) scale(1.22);opacity:0}
 12%{transform:translate(var(--bqpt-center,0),var(--bqpt-center,0)) scale(.86);opacity:1}
 24%{transform:translate(var(--bqpt-center,0),var(--bqpt-center,0)) scale(1.1)}
 36%,100%{transform:translate(var(--bqpt-center,0),var(--bqpt-center,0));opacity:1}
}
.bqpt-effect{position:absolute;inset:0;pointer-events:none;width:100%;height:100%;z-index:2}
.bqpt-dim{position:absolute;inset:-18px;background:radial-gradient(ellipse at 50% 55%,#1016311a 27%,#1213319c),linear-gradient(0deg,#17103744,#12203e18);pointer-events:none;animation:bqptDim 2.31s ease-in-out both}
@keyframes bqptDim{0%,100%{opacity:0}26%,65%{opacity:.81}76%{opacity:.26}}
.mhqs.bqp[data-port-move] .shake .foe{display:grid;place-items:center;container:bqpt / size}
.bqpt-body{position:absolute;width:min(100cqh,100cqw);height:min(100cqh,100cqw);transform-origin:50% 82%}
.bqpt-body>img{display:block;object-fit:contain;width:100%;height:100%}
.mhqs[data-port-move] .bqpt-aim{animation:bqptSight 1.51s linear both}
@keyframes bqptSight{0%,50%{opacity:0;transform:scale(1.7)}66%,90%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.75)}}
/* 潮を受け止めた後で照準を出し、次の選択まで残す。糸を撃つ側の番で初めて閉じる。 */
.mhqs[data-port-move="spout"] .bqpt-aim{animation:bqptReady .32s 1.51s ease-out both}
@keyframes bqptReady{from{opacity:0;transform:scale(1.7)}to{opacity:1;transform:scale(1)}}
.mhqs[data-port-move] .bqpt-pull{animation:bqptFree .2s 1.44s both}
@keyframes bqptFree{to{opacity:0;transform:translate(85px,28px) rotate(15deg)}}
.mhqs[data-port-move] .shake{animation:mhqsQuake .45s var(--release) ease-out}
.mhqs-foe[data-port-move] .bqpt-body,.mhqs-ally[data-port-move] .hero{animation:bqptThrow 2.15s ease-in-out both}
.mhqs.bqp.mhqs-ally[data-port-move] .hero{--dir:-1;transform-origin:50% 76%}
.mhqs.bqp[data-port-move] .bqp-hurt.all .h{width:28cqw;margin:0;--throw:-8%}
.mhqs.bqp[data-port-move="spout"] .bqpt-body{transform-origin:44.5% 14.9%;animation:bqptSpout 1.6s ease-in-out both}
@keyframes bqptSpout{0%,100%{transform:none}28%{transform:rotate(-5deg)}65%{transform:rotate(3deg)}}
@container bqps (min-aspect-ratio:1/1){
 .mhqs.bqp[data-port-move] .bqp-hurt{left:5cqw;height:64cqh;bottom:15cqh}
 .mhqs.bqp[data-port-move] .bqp-hurt.all{left:4cqw;right:45cqw}
 .mhqs.bqp[data-port-move] .bqp-hurt.all .h{width:16cqw}
 .mhqs.bqp[data-port-move] .hero{left:6.5cqw;bottom:12.5cqh;width:36cqw;height:70cqh}
}
@container bqps (max-aspect-ratio:1/1){
 .mhqs.bqp[data-port-move] .shake .foe{left:9cqw;right:7cqw;top:15cqh;height:39cqh}
 .mhqs.bqp[data-port-move="spout"] .shake .foe{top:20cqh;height:36cqh}
 .mhqs.bqp[data-port-move] .hero{left:12cqw;bottom:10cqh;width:72cqw;height:34.5cqh}
 .mhqs.bqp[data-port-move] .bqp-hurt{bottom:12cqh}
 .mhqs.bqp[data-port-move] .bqp-hurt.all{left:7cqw;right:4cqw}
 .mhqs.bqp[data-port-move] .bqp-hurt:not(.all) .h{width:60cqw}
 /* 潮吹きは頭上の分だけひれも低い。味方の帯の高さと下の余白を戻し、合計を照準と味方の間（上から62％）に置く。 */
 .mhqs.bqp.mhqs-foe[data-port-move="spout"] .party .num{top:calc(100% + 16px + var(--mh-sa-bottom,0px) - 38cqh);font-size:min(13cqw,calc(76cqw / var(--bqp-n)),9cqh)}
 .mhqs.bqp[data-port-move] .hit-readout{right:6cqw;top:54%!important}
 .mhqs.bqp[data-port-move] .hit-readout .num{font-size:min(26cqw,calc(120cqw / var(--bqp-n)),15cqh)}
}
.mhqs-ally[data-port-move] .bqpt-body,.mhqs.bqp[data-port-move] .bqp-hurt .ouch{animation:bqptFly .74s var(--release) both;transform-origin:50% 86%}
.mhqs-ally[data-port-move] .bqpt-body{--dir:-1}
.mhqs-ally[data-port-move][data-port-rescue] .bqpt-body{animation:bqptFloat .9s 1.51s both}
@keyframes bqptThrow{0%,100%{transform:none}30%{transform:translate(calc(4% * var(--dir,1)),-4%) rotate(calc(6deg * var(--dir,1)))}55%,71%{transform:translate(calc(-4% * var(--dir,1)),1%) rotate(calc(-5deg * var(--dir,1)))}}
@keyframes bqptFly{0%,3%{transform:none}31%{transform:translate(calc(var(--dir,1) * var(--throw)),-8%) rotate(calc(-9deg * var(--dir,1)))}66%{transform:translate(0,1%) rotate(2deg)}100%{transform:none}}
@keyframes bqptFloat{38%{transform:translateY(-5%) rotate(3deg)}}
@media(prefers-reduced-motion:reduce){.mhqs[data-port-move] :is(.shake,.bqpt-body,.hero,.bqp-hurt .ouch){animation:none!important}.bqpt-dim{display:none}}
`;

// EX や回復の追加効果で結び目がほどけても、各技の固有の場面を終えてから同じ順番で見せる。
const BeatQuestPortRelease = ({ b, log, onDone }) => {
  const root = React.useRef(null), done = React.useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  React.useLayoutEffect(() => {
    root.current.getAnimations?.({ subtree: true }).forEach(a => { a.playbackRate = BEAT_QUEST_POLISH_SPD; });
    const timer = setTimeout(finish, 1800);
    return () => clearTimeout(timer);
  }, []);
  return <div ref={root} className="mhqs mhqs-ally bqp" data-beat-quest-scene={log.k} data-port-move="knot" data-port-rescue
    style={{ '--release': '1.504s', '--bqp-out': '2550ms', ...beatQuestStoryBattleBgStyle(b) }} onClick={finish}>
    <style>{BEAT_QUEST_PORT_HIT_CSS}</style>
    <div className="shake">
      <i className="field-bg" aria-hidden="true" />
      <BeatQuestPortEffect look={BEAT_QUEST_PORT_KNOT} last={log} speed={BEAT_QUEST_POLISH_SPD} />
      <div className="foe"><BeatQuestPortActor b={b} log={log} /></div>
    </div>
    <div className="ui"><div className="band"><em>ひれの結び目</em></div></div>
  </div>;
};
// 味方だけを助ける技は、記録では攻撃(ダメージ0)なので、場面では回復・支援として見せる。敵へは殴りかからない
//   (2026-12-31 社長「支援系や回復系なのに攻撃モーションになってる じっさいダメージは与えてない」)
const beatQuestIsHelp = (l) => !!(l && l.k === 'ally' && l.help && !(l.v > 0));
const beatQuestSceneLast = (b) => { const l = b.log[b.log.length - 1]; return beatQuestIsHelp(l) ? { ...l, k: 'heal', sup: 'arm', helped: true } : l; };
// 助ける技の場面に出す字。技を選ぶ画面と同じ文に、続く長さを足す(戻ったライフは、1体ずつの帯の上に出る)。1行は10字くらいまで
const beatQuestHelpLines = (b, l) => {
  const m = b.members[l.i], t = m ? beatQuestTechById(m.sp, l.id, m) : null, R = (t && beatQuestTechRole(t)) || {}, text = (t && t.help) || beatQuestFxWords(l).join('・');
  const lines = String(text).split('・').filter(Boolean).flatMap((x) => { const out = []; for (const w of x.split(/(?<=[ のがを])/)) { const at = out.length - 1; if (at >= 0 && (out[at] + w).trim().length <= 11) out[at] += w; else out.push(w); } return out.map((w) => w.trim()); });
  return [...lines, ...(Number(t && t.turns || R.turns) > 0 && (R.regen || R.atkUp || R.defUp) ? [`（${t && t.turns || R.turns}ラウンド続く）`] : [])];
};
const BeatQuestScene = ({ b, onDone, onFinalHit }) => {
  const polish = beatQuestPolishOn();
  const rootRef = React.useRef(null);
  const last = React.useMemo(() => beatQuestSceneLast(b), [b]);
  const numRef = React.useRef(null), many = polish && beatQuestHurtMany(b, last);
  const portStamp = beatQuestPortStampOf(last);
  const doneRef = React.useRef(false);
  const timers = React.useRef([]);
  const florielSe = React.useRef(null);
  const stopFlorielSe = () => { if (florielSe.current) { florielSe.current.stop(0); florielSe.current = null; } };
  const hold = useBeatQuestGuideHold(b, last); // 起きたら止めて教える物(39-beat-quest-guide.jsx)。教える技は、押して飛ばさずに最後まで見せてから止める
  const leave = () => { if (doneRef.current) return; stopFlorielSe(); doneRef.current = true; timers.current.forEach(clearTimeout); if (onFinalHit) onFinalHit(skipping.current); else onDone(); };
  const skipping = React.useRef(false), finish = () => { if (!doneRef.current && !hold.stop(leave)) leave(); };
  // 説明の間は、舞台のコマと字の動きを止める(終わりの薄れる動きの手前。読み終えたら、そのまま次へ進む)
  const freeze = () => {
    const el = rootRef.current;
    if (el) {
      el.setAttribute('data-held', '');
      if (typeof el.getAnimations === 'function') {
        el.getAnimations().forEach((a) => a.cancel()); // 重い端末で薄れ始めていても、説明の間は消えない
        el.getAnimations({ subtree: true }).forEach((a) => a.pause());
      }
    }
    if (fxRef.current && fxRef.current.freeze) fxRef.current.freeze();
    // 舞台の用意が間に合わず、普通の絵で説明する時も、案内は2体の実際の位置を避ける。
    if (el?.matches('.bqp:not(.bqbout)') && el.querySelector('.hit-readout')) {
      el.setAttribute('data-bq-still-guide', '');
      for (const art of el.querySelectorAll('.shake .hero,.shake .foe .art')) art.setAttribute('data-bq-body', '');
    }
    finish();
  };
  const amp = Math.max(0.4, Math.min(1.25, (last.rate || 0) / 100 + (last.crit ? 0.2 : 0)));
  const split = beatQuestSplitOf(b, last);
  // 磨きの版は、あとから出していた合計の札をやめて、この場面の数字を合計にする(内訳は数字の下)
  const shown = last.k === 'ally' && !polish ? split.fin : last.v;
  // その場で戻るライフが無い助ける技(毎ラウンド回復・強化など)は、「+0」ではなく効果の名前を見せる
  const helpLines = last.helped ? beatQuestHelpLines(b, last) : null;
  const word = helpLines && helpLines.length ? helpLines.join('\n') : last.k === 'heal' && !(last.v > 0) ? beatQuestFxWords(last).slice(0, 2).join('\n') || '変化なし' : '';
  const big = beatQuestSceneBig(last);
  const portLook = polish && beatQuestPortMoveLook(b, last);
  const gentle = beatQuestGentleBoss(b), rescue = !!gentle, isle = gentle?.stamp && last.k === 'ally' && b.over === 'win' ? beatQuestIslandBoss(b).no : 0;
  const ko = !onFinalHit && beatQuestSceneKo(b, last), floriel = portLook || polish && beatQuestFxKit() && BEAT_QUEST_BOUT.state(b) === 'ready' ? null : beatQuestFlorielScene(b,last); // 舞台で描ける時は、フロリエルもほかの仲間と同じ
  // 磨きの版は構えを短くする。動き・音・数字を同じ割合で速めるので、当たる瞬間はずれない(専用の音が溜めから1本のフロリエルはそのまま)
  const spd = polish && !floriel ? BEAT_QUEST_POLISH_SPD : 1;
  // 技の演出の共通の部品(バトル部)への継ぎ目。部品があるときだけ、当たる時刻・敵の絵・光をそちらに任せる。無い・使えないときは今までの場面のまま
  const fxKit = polish && !portLook && last.k !== 'heal' ? beatQuestFxKit(floriel) : null;
  const fxRef = React.useRef(null), vanish = fxKit && !onFinalHit ? beatQuestVanishPlan(b, last) : null, fall = polish ? beatQuestFallPlan(b, last) : null; // 倒した敵が消える(39-beat-quest-vanish.jsx)
  const sceneMs = polish ? (ko ? BEAT_QUEST_SCENE_KO_MS : BEAT_QUEST_SCENE_MS) / spd + BEAT_QUEST_POLISH_HOLD : ko ? BEAT_QUEST_SCENE_KO_MS : BEAT_QUEST_SCENE_MS;
  React.useLayoutEffect(() => {
    if (!fxKit) return undefined;
    const el = rootRef.current; let run = null;
    try { run = fxKit.start({ root: el, ally: last.k === 'ally', ...beatQuestFxOf(b, last), rate: Math.max(0, Math.min(1, (last.rate || 0) / 100)), ko, vanish, fall }); } catch (e) { run = null; }
    if (!run) { el.classList.remove('bqx'); return undefined; } // 使えない時は、今までの場面に戻す
    fxRef.current = run; el.dataset.bqTier = run.tier; if (numRef.current) numRef.current.style.visibility = 'hidden'; // 数字は当たりと同時に。隠す動きが付くまでの1〜2コマ、はじめの「0」が見えていた
    const r0 = 1350 / run.hit, anims = run.anims; anims.forEach((a) => { if (!a.bqOwn) a.playbackRate = r0; });
    timers.current.push(setTimeout(() => anims.forEach((a) => { if (!a.bqOwn) a.playbackRate = el.classList.contains('bqbout') ? Math.max(0.4, (sceneMs * spd - 1580) / Math.max(200, run.end - run.hit - 200)) : 1.3; }), run.hit + 20)); // 当たったあとは、とどめの字まで読める速さに
    return () => { fxRef.current = null; run.stop(); };
  }, []);
  React.useLayoutEffect(() => { if (fxRef.current) return; const el = rootRef.current; if (spd !== 1 && el && typeof el.getAnimations === 'function') el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = spd; }); }, []);
  const [armedReady,setArmedReady] = React.useState(false);
  React.useEffect(() => {
    let active = true;
    // 音(押して飛ばしたら、まだ鳴っていない音は鳴らさない)
    const fx = fxRef.current;
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') {
      if (fx) { // 絵の瞬間に合わせる音(39-beat-quest-fx-se.jsx)。見せ場は、当たりの直前に溜めの音を消す
        let hushed = false; const held = [], alive = () => active && !doneRef.current;
        for (const [at, src, db] of fx.se.pre) timers.current.push(setTimeout(() => { if (alive()) Promise.resolve(Audio_.fgPlaySeFile(src, { db, now: true, wanted: () => alive() && !hushed })).then((h) => { if (!h) return; if (hushed) h.stop(0.03); else held.push(h); }).catch(() => {}); }, at));
        if (fx.se.hush > 0) timers.current.push(setTimeout(() => { hushed = true; held.splice(0).forEach((h) => { try { h.stop(0.03); } catch (e) {} }); }, fx.se.hush));
        const spare = {}; for (const [at, src, db, rate] of fx.se.list) timers.current.push(setTimeout(() => { if (!doneRef.current) beatQuestSeNow(src, { db, ...(rate && rate !== 1 ? { rate } : {}) }, spare); }, at));
      }
      else { const oldSpare = {}; for (const se of [...beatQuestSceneSe(last,floriel), ...(ko ? [{ at: 1950, src: 'audio/se-bt-ko.mp3' }, { at: 2600, src: 'audio/se-raid-boom-big.mp3' }] : [])]) timers.current.push(setTimeout(() => { if (!doneRef.current) {
        beatQuestSeTame(se.src, last.k === 'heal'); if (!se.local) { if (last.k === 'heal') Audio_.fgPlaySeFile(se.src); else beatQuestSeNow(se.src, {}, oldSpare, 250); }
        else { const wanted = () => active && !doneRef.current;
          Promise.resolve(Audio_.fgPlaySeFile(se.src,{wanted})).then(h => { if (!h) return; if (wanted()) florielSe.current = h; else h.stop(0); }).catch(() => {}); }
      } }, se.at / spd)); }
    }
    let counter = 0, lastNumber = null;
    const numText = (v) => word ? word : `${many ? '合計 ' : ''}${last.k === 'heal' ? '+' : last.k === 'foe' ? '−' : ''}${v.toLocaleString()}`;
    const t0 = performance.now(), from = fx ? fx.hit : 1350 / spd, to = fx ? fx.hit + (fx.tally ? fx.tally.end : 60) : 1750 / spd; // 技の演出がある時は、当たった瞬間に数字を出して弾けさせる(連打の技は、最後の1打で合計が決まるように積み上げる)
    if (fx && numRef.current) fx.pop(numRef.current, shown === 0 && !word && last.k !== 'heal' ? (last.k === 'ally' ? '' : 'ノーダメージ') : numText(shown));
    const step = () => {
      const t = performance.now() - t0;
      const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
      const value = Math.round(shown * (fx && fx.tally ? fx.tally.at(t - from) : u));
      const key = word ? (u > 0 ? 'word' : '') : shown === 0 && last.k !== 'heal' ? (u > 0 ? 'miss' : '') : portLook && value === 0 ? '' : value;
      if (numRef.current && key !== lastNumber) {
        lastNumber = key; if (fx) numRef.current.style.visibility = key === '' || key === 0 ? 'hidden' : ''; // 0 の間は出さない
        numRef.current.textContent = key === 'miss' ? (last.k === 'ally' ? '' : 'ノーダメージ') : key === '' ? '' : numText(value);
      }
      if (t < to && !doneRef.current) counter = setTimeout(step, Math.min(34, Math.max(1, to - t)));
    };
    timers.current.push(setTimeout(step, from - 20), hold.due() ? setTimeout(freeze, (fx ? fx.end : sceneMs) - 240) : setTimeout(finish, onFinalHit ? Math.min(fx ? fx.end : sceneMs, to + 460) : fx ? fx.end : sceneMs));
    const lifeStop = polish && (last.k === 'foe' || last.k === 'heal') ? beatQuestLifePlay(rootRef.current, b, last, { hit: fx ? fx.hit : 1350 / spd, end: fx ? fx.end : sceneMs, steps: fx ? fx.life : null }) : null;
    const fallStop = fall ? beatQuestFallPlay(rootRef.current, fall, { at: fx && fx.fallAt ? fx.fallAt : Math.max(0, sceneMs - fall.len), seats: fx && fx.fallSeats ? (ms) => fx.fallSeats(ms - fx.hit) : null, muted: () => !active || doneRef.current }) : null;
    const vanishStop = vanish && fx && fx.seatAt ? beatQuestVanishPlay({ host: rootRef.current.querySelector('.bqx-host'), b, plan: vanish, at: fx.vanishAt, hit: fx.hit, seatAt: fx.seatAt, hide: fx.hide, burst: fx.burst, muted: () => !active || doneRef.current }) : null;
    return () => { active = false; if (lifeStop) lifeStop(); if (vanishStop) vanishStop(); if (fallStop) fallStop(); stopFlorielSe(); clearTimeout(counter); timers.current.forEach(clearTimeout); };
  }, []);
  // 叩いた光は演奏の途中に敵へ飛ばした(BeatQuestPlayBack)。フィニッシュでは集めない(下に並ぶ粒は説明が無いと総点検 14)
  const ally = last.k === 'ally' || last.k === 'heal';
  const who = ally ? b.members[last.i] : null;
  const pct = (v, max) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  const foeAfter = b.foe.hp, foeBefore = last.revive ? 0 : last.shield ? b.foe.hp : last.k === 'ally' ? Math.min(b.foe.hpMax, b.foe.hp + split.fin) : b.foe.hp;
  const finishMark = !portLook && !floriel && shown > 0 ? beatQuestFinishLook(last) : null;
  const motion = last.k === 'foe' ? 'lunge' : last.k === 'heal' ? 'pray' : ({ sure: 'aim', crit: 'dash', heavy: 'jump', drain: 'sway', eco: 'bob' }[last.habit] || 'bob');
  // 剣を振る2技だけ公式の剣姿を一瞬出す。専用の剣姿には染色マスクがないため、染めた子は色を消さず花束のまま踏み込む。
  const swing = floriel && (floriel.key === 'u7' || floriel.key === 'u8');
  const swordArt = swing && !who?.colors?.some(Boolean);
  const florielMove = swing ? 'swing' : floriel?.unique ? 'lift' :
    (['n1','n2','n8'].includes(floriel?.key) ? 'cut' : ['n3','n6','n7'].includes(floriel?.key) ? 'rise' : 'cast');
  const bloom = floriel && (shown > 0 || last.k === 'heal') ?
    <i className="bq-floriel-bloom" data-bq-floriel-fx={floriel.key} style={{backgroundImage:'url("' + floriel.sheet + '")'}} aria-hidden="true" /> : null;
  const flagArt = polish ? beatQuestFlagArt(b, last) : null;
  const label = last.k === 'foe' ? `${b.foe.name}の「${last.tech}」` : `${who ? who.name || beatQuestMonName(who.sp) : ''}の「${last.tech}」`;
  const sup = last.k === 'ally' && last.crit && last.superCrit === true;
  return (
    <div ref={rootRef} data-bq-tail-pending={onFinalHit ? '' : undefined} data-port-move={portLook ? portLook[0] : undefined} data-port-rescue={rescue || undefined} data-beat-quest-scene={last.k} data-bq-floriel-scene={floriel?.key} data-bq-floriel-armed-ready={armedReady || undefined} data-beat-quest-scene-big={big ? '1' : undefined} data-beat-quest-scene-ko={ko ? '1' : undefined} className={`mhqs mhqs-${last.k}${big ? ' big' : ''}${ko ? ' ko' : ''}${last.crit && last.k === 'ally' ? ' bqcrit' : ''}${last.crit && last.superCrit === true && last.k === 'ally' ? ' bqsuper' : ''}${polish ? ' bqp' : ''}${flagArt ? ' bqflag' : ''}${fxKit ? ' bqx' : ''}`} style={{ ...(portLook ? { '--release': portLook[2] ? '1.504s' : '1.434s', '--throw': portLook[2] ? '-12%' : '-6%' } : {}), '--amp': amp, '--bqp-n': String(Math.abs(shown || 0)).length, '--bqp-out': `${Math.max(0, sceneMs * spd - 200)}ms`, ...beatQuestStoryBattleBgStyle(b) }} onClick={() => { if (!hold.due()) { skipping.current = true; finish(); } }}>
      {/* 揺れるのは戦場の絵(.shake)だけ。題の帯・数字・ライフ・クリティカルの文字は .ui に置いて揺らさない(r1218-002) */}
      <div className="shake">
        <i className="field-bg" aria-hidden="true" />
        {portLook ? <><style>{BEAT_QUEST_PORT_HIT_CSS}</style>{portLook[2] ? <i className="bqpt-dim" aria-hidden="true" /> : null}<BeatQuestPortEffect look={portLook} last={last} speed={spd} /></> : null}
        {fxKit ? <i className="bqx-shade" aria-hidden="true" /> : null}
        <div className="foe">
          {portLook ? <BeatQuestPortActor b={b} log={last} /> : <BeatQuestBodyImage sp={b.foe.look || b.foe.sp} className={`art ${last.k === 'foe' ? 'm-lunge' : last.k === 'ally' ? 'hit' : ''}`} src={beatQuestFoeImg(b.foe)} />}
          {last.k === 'ally' ? bloom : null}
          {finishMark ? <BeatQuestFinishMark mark={finishMark} superHit={sup} /> : null}
        </div>
        {floriel?.unique ? <i className="bq-floriel-charge" aria-hidden="true" /> : null}
        {last.k === 'heal' ? bloom : null}
        {flagArt ? <><ViewCss>{BEAT_QUEST_FLAG_CSS}</ViewCss><BeatQuestFlagRaise src={flagArt} /></> : null}
        {polish && last.k === 'heal' ? <div className="bqp-hurt all heal">
          {b.members.map((m, i) => (m.hp > 0 ? <div key={i} className="hw" style={{ '--k': i }}><BeatQuestSceneArt m={m} size={BEAT_QUEST_POLISH_ART} className="h" act /><i className="painted-hit" /></div> : null))}
        </div> : null}
        {polish && last.k === 'foe' ? <div className={`bqp-hurt${last.target === 'all' ? ' all' : ''}`}>
          {b.members.map((m, i) => ((last.target === 'all' || last.aim === i) && (!portLook || last.h0?.[i] !== 0) ? <BeatQuestSceneArt key={i} m={m} size={BEAT_QUEST_POLISH_ART} className={`h${beatQuestHurtOf(last, i) > 0 ? ' ouch' : ''}`} act /> : null))}
        </div> : null}
        {ally && who ? <BeatQuestSceneArt m={who} size={polish ? BEAT_QUEST_POLISH_ART : 280} act attacking={!(fxKit && floriel)} formFlash={!(fxKit && floriel)} className={`hero m-${floriel ? 'floriel-' + florielMove : motion}${swordArt ? ' bq-floriel-bouquet' : ''}`} /> : null}
        {swordArt ? <img className="hero m-floriel-swing bq-floriel-armed" src="images/xmas-special-2026/armed.webp" alt="" aria-hidden="true" draggable={false} onLoad={() => setArmedReady(true)} /> : null}
        {!portLook && !floriel && !finishMark && (shown > 0 || last.k === 'heal') ? <i className="painted-hit" aria-hidden="true" /> : null}
        {last.k === 'ally' && last.crit && shown > 0 ? <i className="impact-flare" aria-hidden="true" /> : null}
        {fxKit ? <div className="bqx-host" aria-hidden="true" /> : null}

      </div>
      <div className="ui">
        <div className="band">{last.k === 'ally' && !last.help ? <i className="fin">フィニッシュ</i> : null}<em>{last.k === 'foe' ? <>{beatQuestFoeNameWrap(b.foe.name)}の<wbr />「{last.tech}」</> : <>{who ? who.name || beatQuestMonName(who.sp) : ''}の<wbr />「{last.tech}」</>}</em><small>{last.k === 'foe' ? beatQuestFoeRateText(last) : `成績 ${last.rate}%`}</small></div>
        <div className="foe">
          {last.k === 'ally' ? <div className="hit-readout" data-wide-face={b.foe.sp === 'Ghost' ? "1" : undefined}>
            {last.crit && shown > 0 ? (sup
              ? <span className="critlbl s" data-beat-quest-crit="super"><b>SUPER</b>{' '}<b>CRITICAL!</b></span>
              : <span className="critlbl n" data-beat-quest-crit="crit"><b>CRITICAL!</b></span>) : null}
            {polish && big && !last.crit && shown > 0 ? <span className="critlbl n jp"><b>パーフェクト!</b></span> : null}
            <b className={`num${word ? ' wd' : ''}`} ref={numRef}>{word || portLook ? '' : 0}</b>
            {polish && split.notes > 0 ? <span className="bqp-brk">ノーツ <b>{split.notes.toLocaleString()}</b> ＋ フィニッシュ <b>{split.fin.toLocaleString()}</b></span> : null}
          </div> : null}
          {polish && last.k !== 'heal' ? <p className="bqp-foe-nm">{b.foe.name}</p> : null}
          <div className="hp" style={onFinalHit ? {visibility:'hidden'} : undefined}><i className="ghost" style={{ '--b': pct(foeBefore, b.foe.hpMax), '--a': pct(foeAfter, b.foe.hpMax) }} /><i className="cur" style={{ '--b': pct(foeBefore, b.foe.hpMax), '--a': pct(foeAfter, b.foe.hpMax) }} /></div>
        </div>
        {last.k === 'foe' || last.k === 'heal' ? (
          <div className="party">
            {polish ? null : b.members.map((m, i) => {
              const hurt = beatQuestHurtOf(last, i), hit = last.k === 'foe' && (last.target === 'all' || last.aim === i || hurt > 0); // かばって代わりに受けた子の帯も動かす
              const before = hit ? beatQuestHpBefore(last, m, i, hurt) : m.hp;
              return (
                <div key={i} className={`pm${hit ? ' hit' : ''}`}>
                  {typeof BeatQuestFace === 'function' ? <BeatQuestFace m={m} /> : <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} />}
                  {hit ? <i className="shield" style={{ opacity: 0.25 + 0.75 * (last.rate / 100) }} /> : null}
                  <div className="hp"><i className="ghost" style={{ '--b': pct(before, m.hpMax), '--a': pct(m.hp, m.hpMax) }} /><i className="cur g" style={{ '--b': pct(before, m.hpMax), '--a': pct(m.hp, m.hpMax) }} /></div>
                </div>
              );
            })}
            <b className={`num${portLook && shown === 0 ? ' bqpt-no-hit' : ''}${word ? ` wd${helpLines && helpLines.length > 2 ? ' many' : ''}` : many ? ' sum' : ''}`} ref={numRef}>{word || portLook ? '' : 0}</b>
          </div>
        ) : null}
        {polish && (last.k === 'foe' || last.k === 'heal') ? <BeatQuestLifePlates b={b} last={last} /> : null}
      </div>
      {big && who && !last.crit && !polish ? (
        <div className="cutin"><BeatQuestSceneArt m={who} attacking className="face" centered={false} /><b>パーフェクト!</b></div>
      ) : null}
      {fall ? <p className="bqf-fell" data-beat-quest-fell role="status">{beatQuestFallText(b, fall)}</p> : null}
      {last.k === 'foe' && (last.quirk || []).includes('brace') ? <><i className="brace-burst" aria-hidden="true" /><b className="brace-stamp" data-beat-quest-brace-stamp>受け止めた！</b><span className="brace-mark" data-beat-quest-brace-mark><i /><span><small>被ダメージ</small><b>+{Math.round(BEAT_QUEST_QUIRKS.brace.open * 100)}%</b></span></span></> : null}
      {portStamp ? <b className="brace-stamp" data-beat-quest-port-stamp={portStamp.k} data-by={last.k}>{portStamp.t}{portStamp.s ? <small>{portStamp.s}</small> : null}</b> : null}
      {fxKit && beatQuestGreatGuardOn(b, last) ? <span className="great-guard" data-beat-quest-great-guard aria-label="GREAT GUARD!"><b>GREAT</b><b>GUARD!</b></span> : null}
      {isle ? <b className="ko-stamp bqis-goal" data-beat-quest-goal-stamp>{gentle.stamp}</b> : null}
      {isle === 24 || isle === 30 ? <BeatQuestIslandSong b={b} no={isle} won /> : null}
      {ko || vanish ? <b className="ko-stamp" data-beat-quest-ko-stamp>{b.run?.nextPhase ? '復活!' : '撃破!'}</b> : null}
    </div>
  );
};

// 演奏中の札(ターン制のときだけ)。敵の札・だれの何の技か・ここまでのダメージは BeatQuestPlayFront がレーンの外(左右の上の空き)へ出す。
//   前は技の帯を判定線の下に横いっぱいに出していて、レーンの手前を覆っていた(社長 12/15「完全アウト」)
const BeatQuestTurnFx = ({ quest, orb = true }) => {
  if (quest && quest.rush) return <BeatQuestRushFront quest={quest} />;
  if (!quest || !quest.turn || !quest.label) return null;
  return (<>
    {typeof BeatQuestPlayBack === 'function' ? <BeatQuestPlayFront quest={quest} orb={orb} /> : null}
    {typeof BeatQuestPlayGateView === 'function' ? <BeatQuestPlayGateView /> : null}
  </>);
};

// ===== 戦いの画面の作り直し(r1213-001 追記6〜8・2026-12-13) =====
// 社長「情報少なすぎない？」「ダメージ予測もこっちでつかったほうがいいよ。モンバトみならって」「いちいち演奏画面にいかないで…」。
//   ・敵の札は小さな絵の箱 + 体力の棒・数字・印・ダメージ予測・次の行動(主役は情報。絵は「モンスターでかくない？」で小さく)
//   ・味方の札は 体力・ガッツ・攻・速・状態の印(残りターン)・装備の効き目
//   ・技を選ぶと予測(良い成績 85〜100% の幅と「倒せる」)。予測は今の計算 beatQuestTurnApply を試しに回して出す(表示と実際がずれない)
//   ・演奏は戦いの画面の上に重ねる(BeatQuestPlayBack を演奏の部品のいちばん奥に敷く)。叩くたびに光と小さなダメージ
//   ・最後にフィニッシュの専用画面(BeatQuestScene)→ 戦いの画面に合計ダメージ(BeatQuestTotal)
// 合計のダメージは今の式のまま(バランス・ランキング・経験値は変えない)。ノーツの光の分は基礎まで、残りがフィニッシュ
const beatQuestElTable = () => (typeof BEAT_QUEST_ELEMENTS === 'object' && BEAT_QUEST_ELEMENTS ? BEAT_QUEST_ELEMENTS : {});
// 属性の相性の表と倍率(BEAT_QUEST_EL_GOOD・beatQuestElVs など)は計算の側 39-beat-quest-turn.jsx(検査の道具も読むため)
// 属性のマークの共通の部品(形の表 BEAT_QUEST_EL_MARK は 39-beat-quest.jsx)。label … 字を右に小さく添える
//   絵はぽっけの手描き(社長 r1226-330)。34px 以上は大きい絵、それより小さい所は小さい所のために描いた絵(線が太い)。整え方は tools/mode/art/beat-quest-element-icons.py
const BEAT_QUEST_EL_ART = {
  fire: ['images/ui/beat-quest-element/fire-small.webp', 'images/ui/beat-quest-element/fire-big.webp'],
  water: ['images/ui/beat-quest-element/water-small.webp', 'images/ui/beat-quest-element/water-big.webp'],
  wind: ['images/ui/beat-quest-element/wind-small.webp', 'images/ui/beat-quest-element/wind-big.webp'],
  earth: ['images/ui/beat-quest-element/earth-small.webp', 'images/ui/beat-quest-element/earth-big.webp'],
  light: ['images/ui/beat-quest-element/light-small.webp', 'images/ui/beat-quest-element/light-big.webp'],
  dark: ['images/ui/beat-quest-element/dark-small.webp', 'images/ui/beat-quest-element/dark-big.webp'],
}; // [小さい絵, 大きい絵]
const BeatQuestElementIcon = ({ el, size = 16, label = false, className = '' }) => {
  const m = BEAT_QUEST_EL_MARK[el], e = BEAT_QUEST_ELEMENTS[el];
  if (!m || !e || !BEAT_QUEST_EL_ART[el]) return null;
  return (
    <span data-beat-quest-el={el} className={className} role="img" aria-label={`属性 ${e.label}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flex: '0 0 auto', lineHeight: 1 }}>
      <img src={BEAT_QUEST_EL_ART[el][size >= 34 ? 1 : 0]} alt="" draggable={false} style={{ position: 'static', display: 'block', flex: `0 0 ${size}px`, width: size, height: size, maxWidth: 'none', maxHeight: 'none', margin: 0, objectFit: 'contain', transform: 'none' }} />
      {label ? <small style={{ fontSize: 10, fontWeight: 900, color: m.color }}>{e.label}</small> : null}
    </span>
  );
};
// ヘイトの炎(n 個・モンヒロバトルの🔥の段と同じ数え方)。絵文字ではなく、属性の火の印と同じ形の小さな絵
const BEAT_QUEST_FLAME_D = 'M12 2.5c.6 3.6 3.2 5.2 4.6 7.6 1.9 3.2.6 9.4-4.6 9.4S5.5 13.3 7.4 10c.8-1.4 1.6-2.2 1.8-4 1.3 1 1.7 2.4 1.7 3.8C12.6 8 12.9 5.6 12 2.5z';
const BeatQuestFlames = ({ n, size = 10 }) => (n > 0 ? <i className="bqv-flames" aria-hidden="true">{Array.from({ length: Math.min(3, n) }, (_, k) => <svg key={k} viewBox="0 0 24 24" width={size} height={size}><path d={BEAT_QUEST_FLAME_D} fill="#f97316" stroke="#7c2d12" strokeWidth="1.2" /></svg>)}</i> : null);
// 属性のマーク(共通の部品 BeatQuestElementIcon・39-beat-quest.jsx)。s … 小さい(16px)
const BeatQuestEl = ({ el, s }) => <BeatQuestElementIcon el={el} size={s ? 16 : 20} />;
// 戦いの記録に、かけた追加の効果の名前を足す(「・攻撃ダウン・火傷」)
//   武器の技は、戻ったライフ(hl)と復活(rise)を数で出し、残りは効果の名前。名前の無い効果だけなら何も足さない
const beatQuestFxWords = (l) => {
  if (!l || !(Array.isArray(l.fx) || l.hl > 0)) return []; const list = l.fx || [], arm = beatQuestArmLikeId(l.id, l.k === 'foe');
  return [...(l.hl > 0 ? [`ライフ回復 +${l.hl.toLocaleString()}`] : []), ...(Number.isInteger(l.rise) ? ['味方1体が復活'] : []), ...list.filter((id) => !arm || !['heal', 'drain', 'revive'].includes(id)).map((id) => (arm ? BEAT_QUEST_ARM_FX_NAMES[id] : (BEAT_QUEST_TECH_FX[id] || {}).name))].filter(Boolean);
};
const beatQuestFxLogText = (last) => { const w = beatQuestFxWords(last); return w.length ? `・${w.join('・')}` : ''; };
// 状態の印(名前 + 残り。モンヒロバトルと同じ「2T」の書き方)。数ターン続く強化・弱体は専用武器の技と一緒に入る(m.buffs = [{ name, turns, bad }])
const beatQuestMarksOf = (m, foe = false) => {
  const out = [];
  // 敵の弱り(前の弱体の型)は追加の効果の「攻↓」「麻痺」として m.buffs から出る(二重に出さない)
  if (!foe) {
    const fx = m.fx || {};
    if (m.streak > 0) out.push({ t: `連打 ×${m.streak}`, k: 'up' });
    if (fx.chain) out.push({ t: `組 ${Math.min(m.chain || 0, BEAT_QUEST_SET_CHAIN.need)}/${BEAT_QUEST_SET_CHAIN.need}`, k: 'up' });
  }
  // EX・合体技の効き目(新しい武器で戦う時だけ)
  for (const [k, x] of Object.entries((foe ? m.xd : m.xb) || {})) if (x && x.t > 0 && BEAT_QUEST_EX_MARKS[k]) out.push({ t: `${BEAT_QUEST_EX_MARKS[k]} ${x.t}T`, k: foe ? 'down' : 'up' });
  if (!foe && m.sh > 0) out.push({ t: `守り ${m.sh}`, k: 'up' });
  if (!foe && m.dodge > 0) out.push({ t: `かわす ×${m.dodge}`, k: 'up' });
  for (const x of Array.isArray(m.buffs) ? m.buffs : []) if (x && x.name && x.turns > 0) out.push({ t: `${x.name} ${x.turns}T`, k: x.bad ? 'down' : 'up' });
  return out;
};
// 装備の効き目を短く(札に2行まで)
const beatQuestFxShort = (fx) => {
  const p = (v) => `${Math.round(v * 100)}%`, out = [];
  if (!fx) return out;
  if (fx.atk) out.push(`攻撃+${p(fx.atk)}`);
  if (fx.hp) out.push(`ライフ+${p(fx.hp)}`);
  if (fx.guardUp) out.push(`防御+${p(fx.guardUp)}`);
  if (fx.streak) out.push('連打の指ぬき');
  if (fx.gamble) out.push('賭けの指輪');
  if (fx.chain) out.push('打楽器の組');
  if (fx.healer) out.push('癒しの花');
  if (fx.gutsUp && fx.gutsUp !== 1) out.push(`ガッツ回復×${fx.gutsUp}`);
  if (fx.marvUp) out.push(`MARVELOUSで+${p(fx.marvUp)}`);
  if (fx.fullUp) out.push(`フルコンボで+${p(fx.fullUp)}`);
  if (fx.foeHurt) out.push(`被ダメージ+${p(fx.foeHurt)}`);
  return out;
};
// 試しに1ターン回す(予測)。who … 'ally' | 'foe'
const beatQuestTry = (b, who, i, perf, techId, act = null) => {
  if (!b || typeof beatQuestTurnApply !== 'function') return null;
  const r = beatQuestTurnApply({ ...b, over: null, queue: [{ who, i }] }, perf, techId, act);
  return r.log.length > b.log.length ? r.log[r.log.length - 1] : null;
};
// 味方の技のダメージ予測(社長 r1226-342)。lo … 低い方(成績 loRate)/ hi … 満点 / avg … その技をいつも演奏している成績(39-beat-quest-predict-ui.jsx の覚え書き)で撃った時。まだ1度も演奏していなければ null
//   低い方は成績50%。いつもの成績がそれより低い人は、いつもの成績を10%きざみで切り下げた所(平均が必ず幅の中に来る)
//   どの数もクリティカルなし(技どうしを同じ物差しで比べられるように・r1226-268)。crit … クリティカル・スーパークリティカルの時の、いちばん大きいダメージ
//   kill … いつもの成績で倒せる(覚え書きが無い時は、低い方でも倒せる)/ maybe … 満点かクリティカルなら倒せる
//   予測では抽選しない(critForce)。物語・修行・今週のボスで同じクリティカル(r1218-002)
// 成績が良いほど必ず良くなる事(倒せる・耐えられる)が、何%から起きるか。0〜100 の整数。満点でも起きなければ null
const beatQuestNeedRate = (ok) => {
  if (!ok(1)) return null; let lo = 0, hi = 100;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ok(m / 100)) hi = m; else lo = m + 1; }
  return hi;
};
const beatQuestPredictAlly = (b, i, tech) => {
  if (!tech) return null;
  if (tech.help) return { lo: 0, hi: 0, crit: 0, heal: false, sup: '', kill: false, maybe: false, help: tech.help, who: beatQuestHelpWho(tech) }; // 味方だけを助ける技は、敵へのダメージの代わりに、助ける相手と効果の名前を出す
  const at = (rate, marv, full = false) => beatQuestTry(b, 'ally', i, { rate, base: rate, crit: false, critForce: 0, marv, ...(full ? { just: 1 } : {}), full }, tech.id);
  const hi = at(1, 1, true), hurt = !!hi && hi.k === 'ally', mine = hurt ? beatQuestUsualOf(b.members[i], tech) : null;
  // 回復や支える技は、前のまま成績85%〜満点の幅
  const loRate = !hurt ? 0.85 : mine ? Math.min(0.5, Math.floor(mine.rate * 10) / 10) : 0.5, lo = at(loRate, hurt ? 0 : 0.5);
  const usual = (r) => at(r, Math.max(0, r - 0.2)), mid = mine ? usual(Math.round(mine.rate * 100) / 100) : null; // usual … その成績でふつうに当たった時(マーベラスも、成績なりに出る)
  if (!lo || !hi) return null;
  const a = Math.min(lo.v, hi.v), z = Math.max(lo.v, hi.v), avg = mid ? { v: Math.max(a, Math.min(z, mid.v)), rate: Math.round(mine.rate * 100), all: mine.all } : null, hp = b.foe.hp;
  const crit = hurt ? Math.max(z, ...[1, 2].map((k) => { const x = beatQuestTry(b, 'ally', i, { rate: 1, base: 1, crit: true, critForce: k, marv: 1, just: 1, full: true }, tech.id); return x ? x.v : 0; })) : 0;
  // need … 成績が何%から倒せるか(0〜100。その成績でふつうに当たった時。クリティカルは数えない)。満点でも届かなければ null
  const need = hurt && hp > 0 ? beatQuestNeedRate((r) => (r >= 1 ? z : usual(r).v) >= hp) : null, kill = need !== null && (avg ? avg.v : a) >= hp; // need が100の時は「全部当てて満点」なので、平均が100%でも倒せるとは限らない
  return { lo: a, hi: z, loRate: Math.round(loRate * 100), avg, need, crit: crit > z ? crit : 0, heal: lo.k === 'heal', sup: lo.sup || '', kill, maybe: hurt && hp > 0 && !kill && Math.max(z, crit) >= hp };
};
// 敵の名前は「の」のあとと、ひらがなからカタカナに変わる所で折れる(1行に入る名前は折れない)
const beatQuestFoeNameWrap = (name) => String(name || '').replace(/の(?=.)|[ぁ-ん](?=[ァ-ヶ])/g, '$&\n').split('\n').map((x, i) => <React.Fragment key={i}>{i ? <wbr /> : null}{x}</React.Fragment>);
// 敵の番に選んだ行動(act)で、大技を受け止められるか。本体の計算で1回試し、受け止めた記録が付くかで決める
const beatQuestBraceAct = (b, act) => { const l = act && act.techId ? beatQuestTry(b, 'foe', 0, { rate: 0.8 }, null, act) : null; return !!l && (l.quirk || []).includes('brace'); };
// 敵の次の行動と、防がなかったときのダメージ(全員に … いちばん小さい子〜いちばん大きい子の1体ぶん)。敵がこのラウンドに動き終えていたら次のラウンドの技
// act … 選んでいる行動(r1226-239)。{ idle: true } 何もしない / { i, techId } 支援・回復の技 / 無ければ防御。防御しない行動は、先に回復などが効いてから、そのまま受けた結果を出す
//   up … 受ける前に増えるライフ(ライフの帯の予測に使う)
const beatQuestPredictFoe = (b, act = null) => {
  if (!b || b.over || !(b.foe.hp > 0) || typeof beatQuestFoeTechNow !== 'function') return null;
  const port = b.foe.port;
  if (port && b.foe.kind === 'boss' && (port.rest || (port.no === 16 && !port.awake))) return null;
  const at0 = beatQuestFoeRound(b), bb = at0 === b.round ? b : { ...b, round: at0 };
  const t = beatQuestFoeTechNow(bb); if (!t) return null;
  if (act) { // 防御しない行動: 演奏で防がないので、平均の印や「○%以上で耐える」は無い
    const l = beatQuestTry(bb, 'foe', 0, { rate: 0 }, null, act); if (!l) return null;
    const g = beatQuestTry(bb, 'foe', 0, { rate: 0.85 }, null, act);
    // hit … ダメージを受ける味方の番号の並び(かばう子も)/ lo … 上手に演奏した時(成績85%)/ v … 防がなかった時
    // inc … 1体ごとの { lo, v, out 防がないと倒れる, outLo 成績85%でも倒れる }。倒れるかは、試しに1番回した後のライフで決める(平均や合計では決めない)
    const rise = (m, i) => !!(act && g && !(m.hp > 0) && g.h0 && g.h0[i] > 0), up = (m, i) => m.hp > 0 || rise(m, i); // 選んだ技で復活する味方(成績85%で起きる時)も、受ける側に入る
    const low = (i) => (l.h0 && l.h0[i] > 0 ? l : g); // 復活する味方の、低い成績の時。成績0でも復活する技は成績0の結果、復活しない技は成績85%の結果で見る
    const aimed = l.target === 'all' ? bb.members.map((m, i) => (up(m, i) ? i : -1)).filter((i) => i >= 0) : [l.aim];
    const inc = bb.members.map((m, i) => (rise(m, i) ? { lo: Math.min(beatQuestHurtOf(g, i), beatQuestHurtOf(low(i), i)), v: Math.max(beatQuestHurtOf(g, i), beatQuestHurtOf(low(i), i)), up: low(i).h0[i], out: low(i).h1[i] <= 0, outLo: g.h1[i] <= 0 } : m.hp > 0 && !aimed.includes(i) && act && g && !(beatQuestHurtOf(l, i) > 0) && beatQuestHurtOf(g, i) > 0 ? { lo: 0, v: beatQuestHurtOf(g, i), up: Math.max(0, g.h0[i] - m.hp), out: g.h1[i] <= 0, outLo: false } /* 成績で狙いが移る時 */ : up(m, i) && (aimed.includes(i) || beatQuestHurtOf(l, i) > 0) ? { lo: Math.min(beatQuestHurtOf(g || l, i), beatQuestHurtOf(l, i)), v: act && g ? Math.max(beatQuestHurtOf(g, i), beatQuestHurtOf(l, i)) : beatQuestHurtOf(l, i), up: act && Array.isArray(l.h0) ? Math.max(0, l.h0[i] - m.hp) : 0, out: l.h1[i] <= 0, outLo: !!g && g.h1[i] <= 0 } : null));
    const hit = inc.map((x, i) => (x ? i : -1)).filter((i) => i >= 0), of = aimed.map((i) => inc[i]).filter(Boolean);
    return { loRate: 0, avg: null, need: 0, danger: inc.some((x) => x && x.out), bare: Math.max(0, ...of.map((x) => x.v)), t, target: l.target, aim: l.aim, v: Math.max(0, ...of.map((x) => x.v)), lo: of.length ? Math.min(...of.map((x) => x.lo)) : 0, inc, hit, stars: typeof beatQuestTechStars === 'function' ? beatQuestTechStars(t) : 1, dan: beatQuestTechRank(t) };
  }
  const at = (rate) => beatQuestTry(bb, 'foe', 0, { rate }, null), l = at(0); if (!l) return null;
  // 幅は攻める技の予測と同じ: 満点〜成績50%(いつもの防御の成績がもっと低い人は、その下の10%きざみ)
  const mine = beatQuestUsualOf(null, null, true), loRate = mine ? Math.min(0.5, Math.floor(mine.rate * 10) / 10) : 0.5, g = at(1) || l, w = at(loRate) || l, mid = mine ? at(Math.round(mine.rate * 100) / 100) : null;
  // hit … ダメージを受ける味方の番号の並び(かばう子も)
  // inc … 1体ごとの { lo 満点で防いだ時, v 低い方の成績の時, bare 防がない時, mid いつもの成績の時, out 防がないと倒れる, outLo 満点で防いでも倒れる, need 何%から耐えられるか }。倒れるかは、試しに1番回した後のライフで決める(平均や合計では決めない)
  const aimed = l.target === 'all' ? bb.members.map((m, i) => (m.hp > 0 ? i : -1)).filter((i) => i >= 0) : [l.aim], falls = (x, i) => !!(x && x.h1) && x.h1[i] <= 0;
  const inc = bb.members.map((m, i) => { if (!(m.hp > 0 && (aimed.includes(i) || beatQuestHurtOf(l, i) > 0))) return null;
    const lo = Math.min(...[g, w, l].map((x) => beatQuestHurtOf(x, i))), out = falls(l, i);
    const v = Math.max(lo, beatQuestHurtOf(w, i)); return { lo, v, up: 0, bare: beatQuestHurtOf(l, i), mid: mid ? Math.max(lo, Math.min(v, beatQuestHurtOf(mid, i))) : 0, /* かばう味方が途中で倒れると、成績と逆に動く事がある。幅の中へ寄せる */ out, outLo: out && falls(g, i), need: out ? beatQuestNeedRate((r) => !falls(at(r), i)) : 0 }; });
  const hit = inc.map((x, i) => (x ? i : -1)).filter((i) => i >= 0), of = aimed.map((i) => inc[i]).filter(Boolean), all = inc.filter(Boolean);
  // need … みんなが耐えられる成績。倒れる恐れが無ければ 0・満点でもだれか倒れるなら null
  const need = all.some((x) => x.need === null) ? null : Math.max(0, ...all.map((x) => x.need)), ex = { loRate: Math.round(loRate * 100), avg: mine ? { rate: Math.round(mine.rate * 100), v: Math.max(0, ...of.map((x) => x.mid)), all: false } : null, need, danger: all.some((x) => x.out), bare: Math.max(0, ...of.map((x) => x.bare)) };
  return { ...ex, t, target: l.target, aim: l.aim, v: Math.max(0, ...of.map((x) => x.v)), lo: of.length ? Math.min(...of.map((x) => x.lo)) : 0, inc, hit, stars: typeof beatQuestTechStars === 'function' ? beatQuestTechStars(t) : 1, dan: beatQuestTechRank(t) };
};

// ── 叩いている途中(演奏の部品 → 後ろの戦いの画面)。1ターンの演奏ごとに数え直す ──
// unit … ノーツ1つ(MARVELOUS)のダメージ = 基礎 ÷ ノーツの数。合計の残りはフィニッシュで出す
const BEAT_QUEST_TURN_LIVE = { q: null, unit: 0, dealt: 0, n: 0, w: 0, logAt: -1, on: null, reset: null, playing: false };
// ターン制の演奏の間は、曲の準備中の「LOADING…」を出さない(戦いの画面からつなぎ目なく入る・r1213-001 社長「シームレスに」)。30-rhythm-play.jsx が読む
const beatQuestQuietLoading = () => !!BEAT_QUEST_TURN_LIVE.playing;
const beatQuestTurnLiveStart = (q, logAt) => { Object.assign(BEAT_QUEST_TURN_LIVE, { q, unit: Number(q && q.unit) || 0, dealt: 0, n: 0, w: 0, logAt }); };
// 演奏を頭から始める時(初めて・リスタート)。30-rhythm-play.jsx の beginRun が呼ぶ。前の回の数え・右上の数字・敵のライフの帯を始まりへ戻す(一時停止からの続きでは呼ばない)
const beatQuestPlayRestart = (q) => {
  if (!q || !q.turn) return;
  if (q.rush) (q.rush.attack ? beatQuestAttackReset : beatQuestRushReset)(q.rush); else beatQuestTurnLiveStart(q, BEAT_QUEST_TURN_LIVE.logAt);
  const paint = q.rush ? BEAT_QUEST_RUSH_VIEW.reset : BEAT_QUEST_TURN_LIVE.reset;
  if (typeof paint === 'function') { try { paint(); } catch (_) { /* 絵が戻せなくても演奏は止めない */ } }
};
// precise … JUST MARVELOUS(演奏の部品の preciseHit)。玉と数字をいちばん大きく見せる(#9903 で JUST MARVELOUS がいちばん強くなった)
const beatQuestTurnOnJudge = (q, judgment, precise = false) => {
  if (q && q.rush) { beatQuestRushOnJudge(q, judgment, precise); return; } // ビートラッシュ(39-beat-quest-rush-ui.jsx)
  const L = BEAT_QUEST_TURN_LIVE; if (L.q !== q) beatQuestTurnLiveStart(q, L.logAt);
  const W = q && q.habit === 'sure' ? BEAT_QUEST_RATE_W_SURE : BEAT_QUEST_RATE_W;
  const w = Number(W[judgment]) || 0;
  L.n += 1; L.w += w;
  const v = q && !q.foe ? L.unit * w : 0; L.dealt += v;
  if (typeof L.on === 'function') { try { L.on(judgment, v, !!precise && judgment === 'MARVELOUS'); } catch (_) { /* 光が出せなくても演奏は止めない */ } }
};
// 1ターンの演奏の分け方(フィニッシュ・合計の札が読む)。log … そのターンの記録
//   ターンを終えるとき(beatQuestTurnDone)に、記録へ nd(ノーツで与えた分)・nn(叩いた数)を書いてある
const beatQuestSplitOf = (b, log) => {
  const notes = log && log.k === 'ally' && Number.isFinite(log.nd) ? Math.max(0, Math.min(log.v, log.nd)) : 0;
  return { notes, fin: Math.max(0, ((log && log.v) || 0) - notes), n: log && Number.isFinite(log.nn) ? log.nn : 0 };
};

const BEAT_QUEST_VIEW_CSS = `
.bqv-main{flex:1;min-height:0;display:flex;flex-direction:column}
.bqv-scroll{flex:1;min-height:0;overflow-y:auto;padding:0 12px 8px;display:flex;flex-direction:column;gap:8px}
.bqv-el{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;flex:0 0 20px;border-radius:999px;font-style:normal;font-size:11px;font-weight:900;color:#0b0820;line-height:1}
.bqv-el.s{width:16px;height:16px;flex-basis:16px;font-size:10px}
.bqv-chip{display:inline-flex;align-items:center;gap:2px;height:20px;padding:0 6px;border-radius:8px;border:1px solid #3b3566;background:#0f0c22;font-size:11px;font-weight:900;color:#e2e8f0;white-space:nowrap}
.bqv-chip.up{border-color:#fbbf24;color:#fde68a}
.bqv-chip.down{border-color:#a78bfa;color:#c4b5fd}
.bqv-chip.good{border-color:#fde047;background:#fde047;color:#1a1300}
.bqv-chip.weak{border-color:#38bdf8;color:#7dd3fc}
.bqv-chip.none{color:#64748b}
.bqv-foe{position:relative;display:grid;grid-template-columns:104px minmax(0,1fr);gap:6px 10px;padding:8px;border-radius:16px;border:1px solid #3b3566;background:#1a1433}
.bqv-foe .artbox{position:relative;height:104px;border-radius:12px;background:radial-gradient(circle at 50% 62%,#3b2370,#140f2a);overflow:hidden}
.bqv-foe .artbox img.art{position:absolute;left:50%;bottom:2px;height:94%;max-width:96%;transform:translateX(-50%);object-fit:contain}
.bqv-foe .artbox img.art.hit{animation:mhqbHit .6s ease-out}
.bqv-foe .artbox img.art.down{opacity:.45;filter:grayscale(.6)}
.bqv-foe .info{min-width:0;display:flex;flex-direction:column;gap:4px}
.bqv-foe .nm{display:flex;align-items:center;gap:6px;min-width:0}
.bqv-foe .nm b{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-foe .nm small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-bar{position:relative;height:10px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
.bqv-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:999px}
.bqv-bar i.cur{background:#ef4444;transition:width .25s ease-out}
.bqv-bar i.pred{background:repeating-linear-gradient(45deg,#fde047 0 4px,#f59e0b 4px 8px);border-radius:0}
.bqv-bar i.pred.lo{opacity:.55}
.bqv-num{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:11px;font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-num b{font-size:13px;font-weight:900;color:#fff}
.bqv-fst{display:flex;gap:8px;font-size:10px;font-weight:700;color:#94a3b8;white-space:nowrap;font-variant-numeric:tabular-nums}
.bqv-fst b{margin-left:3px;font-size:12px;font-weight:900;color:#fff}
.bqv-chips{display:flex;gap:4px;flex-wrap:wrap;min-height:20px}
.bqv-low{grid-column:1 / -1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}
.bqv-pbox,.bqv-next{min-width:0;padding:6px 8px;border-radius:12px}
.bqv-pbox{border:2px solid #fde047;background:#2a2100}
.bqv-pbox.off{border:1px solid #3b3566;background:#0f0c22}
.bqv-pbox small i{font-style:normal}
.bqv-pbox small,.bqv-next small{display:block;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-pbox small{color:#fde68a}
.bqv-pbox.off small{color:#94a3b8}
.bqv-pbox b{display:flex;align-items:center;gap:4px;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.3}
.bqv-pbox.off b{font-size:13px;color:#94a3b8;line-height:1.9}
.bqv-pbox b em{font-style:normal;font-size:11px;font-weight:900;color:#1a1300;background:#fde047;padding:1px 6px;border-radius:8px}
.bqv-pbox b em.may{background:none;color:#fde68a;border:1px solid #fde047}
.bqv-next{border:2px solid #ef4444;background:#3b0d14}
.bqv-next small{color:#fca5a5}
.bqv-next b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;min-width:0}
.bqv-dan{margin-left:auto;display:inline-flex;align-items:flex-end;gap:2px;flex:0 0 auto;font-style:normal}
.bqv-dan span{width:4px;border-radius:2px;background:#4b4370}
.bqv-dan span:nth-child(1){height:5px}.bqv-dan span:nth-child(2){height:7px}.bqv-dan span:nth-child(3){height:9px}.bqv-dan span:nth-child(4){height:11px}.bqv-dan span:nth-child(5){height:13px}
.bqv-dan span.on{background:#f87171}
.bqv-mem .bqv-bar i.pred{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(45deg,#f87171 0 3px,#7f1d1d 3px 6px);border-radius:0}
.bqv-mem .bqv-bar i.pred.lo{background:repeating-linear-gradient(45deg,#fca5a5 0 3px,#b91c1c 3px 6px)}
.bqv-chip.danger{border-color:#ef4444;background:#7f1d1d;color:#fff}
.bqv-next .pd{display:flex;justify-content:space-between;align-items:baseline;gap:4px;font-size:11px;font-weight:700;color:#fecaca;white-space:nowrap}
.bqv-next .pd em{font-style:normal;font-size:16px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.bqv-next .pd em.aim{font-size:12px;color:#fde047}
.bqv-order{display:flex;align-items:center;gap:4px;min-height:36px}
.bqv-order small{font-size:11px;font-weight:700;color:#cbd5e1;margin-right:2px;white-space:nowrap}
.bqv-order.r{display:none}
.bqv-order img{width:32px;height:32px;border-radius:8px;border:1px solid #3b3566;background:#1e1a36;object-fit:cover}
.bqv-order img.now{border:2px solid #fde047}
.bqv-order img.foe{border-color:#f87171}
.bqv-order img.foe.now{border-color:#fde047}
.bqv-party{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.bqv-mem{position:relative;min-width:0;padding:6px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.bqv-mem.now{border:2px solid #fde047;padding:5px}
.bqv-mem.down{opacity:.4}
.bqv-mem.hurt{animation:mhqbHurt .5s ease-out}
.bqv-mem .r1{display:flex;gap:6px;align-items:center;min-width:0}
.bqv-mem .r1 img{width:32px;height:32px;flex:0 0 32px;border-radius:8px;object-fit:cover;background:#140f2a}
.bqv-mem .r1 div{min-width:0}
.bqv-mem .r1 b{display:block;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-mem .r1 b.long{font-size:11px}
.bqv-mem .r1 small{display:flex;align-items:center;gap:4px;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-mem .r1 small .s2{display:none}
.bqv-mem .st{display:flex;gap:6px;margin-top:4px;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-mem .st b{font-size:11px;font-weight:900;color:#fff}
.bqv-chip.hate{border-color:#c2410c;color:#fdba74}
.bqv-chip.hate.aim{border-color:#f97316;background:#431407}
.bqv-tech small .fl{margin-left:3px}
.bqv-flames{display:inline-flex;gap:0;vertical-align:-1px;font-style:normal}
.bqv-g{margin-top:4px;font-size:10px;font-weight:700;color:#cbd5e1}
.bqv-g .lb{display:flex;justify-content:space-between;align-items:baseline;white-space:nowrap}
.bqv-g .lb b{font-size:11px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.bqv-g .bqv-bar{height:6px;margin-top:1px}
.bqv-g .bqv-bar i{transition:width .25s ease-out}
.bqv-mem .marks{display:flex;gap:3px;margin-top:4px;height:20px;overflow:hidden}
.bqv-mem .marks .bqv-chip{height:18px;padding:0 4px;font-size:10px}
.bqv-mem .gear{margin-top:3px;font-size:10px;font-weight:700;line-height:1.35;color:#a7f3d0;height:2.7em;overflow:hidden}
.bqv-mem .gear div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-mem .gear .none{color:#64748b}
.bqv-mem .dmg{position:absolute;right:4px;top:4px;padding:1px 5px;border-radius:8px;background:#b91c1c;font-size:11px;font-weight:900;color:#fff;animation:bqvFade 1.6s ease-out forwards}
@keyframes bqvFade{0%,70%{opacity:1}100%{opacity:0}}
.bqv-panel{display:flex;flex-direction:column;gap:6px;padding:8px 12px calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #3b3566;background:#0f0b22}
.bqv-panel .head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.bqv-panel .head h3{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-panel .head small{font-size:11px;font-weight:900;color:#fbbf24;white-space:nowrap}
.bqv-techs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.bqv-tech{display:flex;flex-direction:column;gap:1px;min-width:0;min-height:44px;padding:5px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.bqv-tech:active{transform:translateY(3px);box-shadow:none}
.bqv-tech[aria-pressed="true"]{border:2px solid #fde047;padding:4px 7px}
.bqv-tech:disabled{opacity:.45;box-shadow:none}
.bqv-tech b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0;line-height:1.3}
.bqv-tech b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.bqv-tech b i{font-style:normal;font-size:11px;color:#fbbf24}
/* 技の名前は「…」で切らない。札に入り切らない時だけ、1行に収まる大きさまで字を小さくする(--k は1行の幅) */
.bqv-camp .bqv-tech b em:has(>.fit){container-type:inline-size;overflow:visible;white-space:nowrap;align-self:center}.bqv-tech b em .fit{display:block;text-decoration:none;white-space:nowrap;letter-spacing:0;--k:100cqi;font-size:min(1em,calc(var(--k) / var(--n)))}
/* 1行だと 9.5px より小さくなる長い名前(.two)だけ、言葉の切れ目(wbr)で2行にして、10.5px までの字で出す。1行で足りる幅なら1行のまま */
.bqv-tech b em .fit.two{--cap:10.5px;white-space:normal;word-break:keep-all;line-height:1.08;font-size:min(1em,max(calc(var(--k) / var(--n)),min(calc(var(--k) / var(--m)),var(--cap),calc((9.51px - var(--k) / var(--n)) * 9999))))}
.bqv-tech small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.4}
.bqv-tech small em{font-style:normal;color:#fde68a}
.bqv-tech small.ds{color:#94a3b8;white-space:normal;word-break:auto-phrase;height:2.8em}
.bqv-tech.rest b em{color:#fde68a}
.bqv-panel .warn{font-size:13px;font-weight:700;color:#fca5a5}
@media (max-width:360px){.bqv-next .pd em{font-size:14px}.bqv-next .pd em.aim{font-size:11px}.bqv-mem .st{gap:3px;font-size:9px;letter-spacing:-.3px}.bqv-mem .st b{font-size:10px}.bqv-tech small .hb{display:none}.bqv-mem .r1 small .s2{display:none!important}.bqv-mem .st{display:flex!important;margin-top:2px}.bqv-g{margin-top:2px}.bqv-pbox b{font-size:16px}.bqv-tech small.ds{display:none}.bqv-mem .gear{display:none}.bqv-mem .r1 img{width:24px;height:24px;flex-basis:24px}.bqv-mem .r1 b,.bqv-mem .r1 b.long{font-size:11px}.bqv-pbox small i{display:none}}
@media (max-height:640px){.bqv-foe{grid-template-columns:80px minmax(0,1fr)}.bqv-foe .artbox{height:80px}.bqv-tech small.ds{display:none}.bqv-mem .gear,.bqv-R .mhqb-run,.bqv-order{display:none}.bqv-mem .st{margin-top:1px;gap:5px}.bqv-mem .marks{margin-top:2px}}
/* 横(左右に分ける・窓口 12/13 18時「左に味方3体と技・ガッツ、右に敵と体力のバー・ダメージ予測」) */
.bqv-wide{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;grid-template-areas:"L R" "P R";column-gap:10px;padding:0 10px 0 calc(10px + var(--mh-sa-left,0px))}
.bqv-wide .bqv-scroll{display:contents}
.bqv-wide .bqv-L{grid-area:L;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px}
.bqv-wide .bqv-R{grid-area:R;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding-right:var(--mh-sa-right,0px);padding-bottom:8px}
.bqv-wide .bqv-panel{grid-area:P;padding:6px 0 calc(6px + var(--mh-sa-bottom,0px));border-top:0;background:none}
.bqv-wide .bqv-foe{grid-template-columns:minmax(0,1fr) 150px}
.bqv-wide .bqv-foe .artbox{grid-column:2;grid-row:1;height:150px}
.bqv-wide .bqv-foe .info{grid-column:1;grid-row:1}
.bqv-wide .bqv-tech small.ds{display:none}
.bqv-wide .bqv-mem .gear,.bqv-wide .bqv-L .mhqb-log{display:none}
.bqv-wide .bqv-mem .st{margin-top:1px;gap:5px}
.bqv-wide .bqv-mem .r1 small .s2{display:none}
.bqv-wide .bqv-g{margin-top:2px}
.bqv-wide .bqv-mem .marks{margin-top:2px}
.bqv-wide .bqv-order{min-height:32px}
.bqv-wide .bqv-L .bqv-order{display:none}
.bqv-wide .bqv-R .bqv-order.r{display:flex}
.bqv-wide .bqv-order img{width:28px;height:28px}
/* 演奏を重ねているとき(後ろに敷いた戦いの画面) */
.bqv-back{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.bqv-back .bqv-dim{position:absolute;inset:0;background:rgba(2,6,23,.42);z-index:5}
.bqv-front{position:absolute;inset:0;z-index:29;pointer-events:none}
.bqv-front .bqv-fx{position:absolute;inset:0}
.bqv-front .bqv-fx i,.bqv-front .bqv-fx b{will-change:transform,opacity}
.bqv-front .bqv-fx i{position:absolute;left:0;top:0;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:999px;opacity:0;background:radial-gradient(circle,#fff 0 28%,var(--c,#67e8f9) 52%,rgba(255,255,255,0) 72%)}
.bqv-front .bqv-fx b{position:absolute;left:0;top:0;opacity:0;font-size:16px;font-weight:900;color:#fff;text-shadow:0 2px 0 #7c2d12;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-front .bqv-fx b[data-just]{color:#fef08a;text-shadow:0 2px 0 #7c2d12,0 0 6px rgba(255,255,255,.9)}
main[data-rhythm-quest-back],main[data-rhythm-quest-back] [data-rhythm-play-area]{background:none!important}
main[data-rhythm-quest-back] [data-rhythm-play-area]::before{opacity:.8}
main[data-rhythm-quest-back] [data-rhythm-lane-svg]>polygon:first-of-type{fill-opacity:.6}
main[data-rhythm-quest-back] [data-rhythm-lane-svg]>polygon[fill="url(#rhythmLaneSvgFill)"]{fill-opacity:.75}
main[data-rhythm-quest-back] [data-rhythm-hud-left],main[data-rhythm-quest-back] [data-rhythm-hud-songline],main[data-rhythm-quest-back] [data-rhythm-life],main[data-rhythm-quest-back] [data-rhythm-song-clock],main[data-rhythm-quest-back] [data-rhythm-luck]{visibility:hidden}
.bqv-back .bqv-faint{position:absolute;inset:0;display:flex;flex-direction:column;opacity:.32}
.bqv-back .bqv-faint.wide .mh-screen-head{visibility:hidden} /* 横は、奥の題がレーンの上に透けて見えるので出さない */
.bqv-back .bqv-faint .artbox{animation:bqvGone .3s ease-out both}
.bqv-back .bqv-main[data-bq-ch2-battle-bg]{background:var(--bq-ch2-battle-bg) center 59%/cover no-repeat}
.bqv-stage{position:absolute;inset:0;z-index:6;pointer-events:none}
.bqv-stage .foe,.bqv-stage .hero{position:absolute;top:calc(74px + var(--mh-sa-top,0px));width:40%;height:28%;display:flex;align-items:flex-end;justify-content:center}
.bqv-stage .foe{left:0;animation:bqvInL .35s ease-out both}
.bqv-stage .hero{right:0;animation:bqvInR .35s ease-out both}
/* 影のフィルター(drop-shadow)は、動かすたびに大きな描きの面を作るのでやめた(描画 −27MB・切り分けの計測) */
.bqv-stage img{max-width:100%;max-height:100%;object-fit:contain}
/* 叩くたびに動かす物は、最初から1枚の層にしておく(動かすたびに層を作って捨てない) */
.bqv-stage .foe,.bqv-stage .hero,.bqv-stage .hero .one{will-change:transform}
.bqv-stage .hero .art{max-width:100%;max-height:100%;width:auto;height:100%;object-fit:contain;transform:scaleX(-1)}
.bqv-stage .hero.many{flex-direction:column;align-items:flex-end;justify-content:flex-start;gap:2px}
.bqv-stage .hero.many .one{height:32%;display:flex;justify-content:flex-end}
.bqv-stage.wide .foe,.bqv-stage.wide .hero{top:auto;bottom:6%;width:26%;height:55%}
/* コンボの字が味方の絵に重ならないよう、置き場が「自動・上」のときだけ動かす(遊び手が左・右・真ん中を選んでいればそのまま) */
main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-pos="AUTO"],main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-pos="HUD"]{left:3%;right:auto;top:42%}
main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-wide="1"][data-combo-pos="AUTO"],main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-wide="1"][data-combo-pos="HUD"]{left:auto;right:3%;top:20%}
@keyframes bqvInL{0%{transform:translateX(-40%);opacity:0}100%{transform:none;opacity:1}}
@keyframes bqvInR{0%{transform:translateX(40%);opacity:0}100%{transform:none;opacity:1}}
/* 終わったら切り抜きの指定を残さない(both だと演奏の間ずっと切り抜いたまま描き、描く側が1コマ約1.6ms重かった・12/24)。
   レーンは奥からせり上がる(位置を測るのに響かないよう transform は使わず、下から見せていく) */
main[data-rhythm-quest-back] [data-rhythm-play-area]{animation:bqvLaneRise .45s cubic-bezier(.2,.9,.3,1) backwards}
@keyframes bqvLaneRise{0%{clip-path:inset(70% 0 0 0);opacity:0}100%{clip-path:inset(0 0 0 0);opacity:1}}
/* 戦いの画面から演奏へ: 演奏の奥に敷いた戦いの画面が、押した瞬間の見た目(くっきり)から薄くなる。演奏から戻ったら、フィニッシュのあとに敵と味方が左右から戻る */
.bqv-back .bqv-faint{animation:bqvFaint .45s ease-out both}
@keyframes bqvFaint{0%{opacity:1}100%{opacity:.32}}
.bqv-entering .bqv-R{animation:bqvInL .35s ease-out both}
.bqv-entering .bqv-L{animation:bqvInR .35s ease-out both}
.bqv-entering .bqv-panel{animation:bqvInB .35s ease-out both}
@keyframes bqvInB{0%{transform:translateY(100%);opacity:0}100%{transform:none;opacity:1}}
/* 演奏の間は細かい字を出さない。並びは押した瞬間の戦いの画面と同じまま(跳ねない)、字だけ薄くなって消える */
.bqv-back .bqv-mem .st,.bqv-back .bqv-mem .marks,.bqv-back .bqv-mem .gear,.bqv-back .bqv-mem .r1 small,.bqv-back .bqv-mem .r1 b,.bqv-back .bqv-g .lb,.bqv-back .bqv-g+.bqv-g,.bqv-back .bqv-order,.bqv-back .bqv-foe .info,.bqv-back .bqv-low{animation:bqvGone .4s ease-out both}
@keyframes bqvGone{0%{opacity:1}100%{opacity:0}}
/* 演奏中の札(社長 12/15「相手のライフでノーツを隠すのは完全アウト」)。レーンの台形の外だけに置く:
   左上の空き = 敵の札(顔・名前・ターン・ライフの棒)とその下の技の札 / 右上の空き(ポーズの左)= ここまでのダメージ。
   幅はレーンの左右のふちから毎回測って決める(beatQuestLaneFit・道の幅の設定・縦横・横向きボタンで回した器のどれでも外へ収まる) */
.bqv-lstack{position:absolute;z-index:7;left:calc(6px + var(--mh-sa-left,0px));top:calc(6px + var(--mh-sa-top,0px));width:44%;display:flex;flex-direction:column;align-items:flex-start;gap:4px}
.bqv-band{width:100%;display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:12px;border:1px solid #ef4444;background:rgba(15,12,34,.88)}
.bqv-band.foe{border-color:#7dd3fc}
.bqv-band .face{flex:0 0 34px;width:34px;height:34px;border-radius:10px;overflow:hidden;background:#140f2a}
.bqv-band .face img{width:100%;height:100%;object-fit:cover}
.bqv-band .mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.bqv-band .mid p{display:flex;align-items:center;gap:4px;min-width:0}
.bqv-band .mid p b{font-size:12px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-band .mid p small{margin-left:auto;flex:0 0 auto;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-band .bqv-bar{height:7px}
.bqv-band .bqv-bar i.ghost{background:#fff;transition:width .45s ease-out .35s}
.bqv-band .bqv-bar i.cur{transition:width .12s ease-out}
.bqv-band .hpn{font-size:10px;font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-band .hpn b{font-size:12px;font-weight:900;color:#fff}
.bqv-turn{max-width:100%;display:flex;align-items:center;gap:6px;padding:3px 8px 3px 3px;border-radius:10px;border:1px solid #fde047;background:rgba(10,8,24,.86)}
.bqv-turn.foe{border-color:#fca5a5;background:rgba(127,29,29,.9)}
.bqv-turn img{flex:0 0 26px;width:26px;height:26px;border-radius:8px;object-fit:cover}
.bqv-turn span{min-width:0;color:#fff;font-size:11px;font-weight:900;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bqv-run{position:absolute;z-index:7;top:calc(6px + var(--mh-sa-top,0px));right:calc(62px + var(--mh-sa-right,0px));min-width:58px;padding:3px 8px;border-radius:10px;border:1px solid rgba(253,230,138,.45);background:rgba(15,12,34,.82);text-align:right}
.bqv-run small{display:block;font-size:10px;font-weight:700;color:#fde68a;white-space:nowrap}
.bqv-run.foe small{color:#bae6fd}
.bqv-run b{display:block;font-size:18px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}
/* 演奏中の左上の札が狭い時(縦・横568 など): 敵の名前を札の幅いっぱいに置き、下に顔とライフ。技の札は「だれの」を省いて技の名前を残す(顔と名前は、すぐ上の札と右の本人で分かる) */
.bqv-turn :is(i,b,em){font-style:normal;font-weight:inherit}
.bqv-lstack{container:bqlane / inline-size}
@container bqlane (max-width:230px){
 .bqv-band{display:grid;grid-template:"nm nm nm" auto "fc br tn" auto "fc hp hp" auto / 34px 1fr auto;gap:2px 6px;align-items:center}
 .bqv-band .mid,.bqv-band .mid p{display:contents}
 .bqv-band .face{grid-area:fc}
 .bqv-band .mid p>:first-child:not(b){grid-area:fc;place-self:end;z-index:1}
 .bqv-band .mid p b{grid-area:nm;font-size:clamp(11px,9cqw,15px);line-height:1.25;white-space:normal;overflow-wrap:anywhere}
 .bqv-band .mid p small{grid-area:tn}.bqv-band .bqv-bar{grid-area:br}.bqv-band .hpn{grid-area:hp}
 .bqv-turn{width:100%;padding:3px 4px;box-sizing:border-box}
 .bqv-turn.foe img,.bqv-turn .w{display:none}
 .bqv-turn span{-webkit-line-clamp:4;font-size:10px}
 .bqv-turn span b{display:block;font-size:clamp(11px,8cqw,14px);font-weight:900;line-height:1.25;overflow-wrap:anywhere}
 .bqv-turn .q{display:none}
 .bqv-turn em{display:block;font-weight:700;color:#ffe3d3}
 .bqv-turn[data-long]{display:grid;grid-template:"nm nm" auto "fc em" auto / auto minmax(0,1fr);gap:1px 0}.bqv-turn[data-long] .lb{display:contents}.bqv-turn[data-long] .lb b{grid-area:nm;color:#fff}.bqv-turn[data-long]>:not(.lb){grid-area:fc;margin-right:6px}.bqv-turn[data-long] .lb em{grid-area:em;font-size:10px;align-self:center} /* 長い技の名前は、顔の上の段へ */
}
@container bqlane (max-width:130px){.bqv-turn>:not(.lb){display:none}}
.bqv-chip.kill{border-color:#fde047;background:#3a2a00;color:#fde047}
`;

// 横の形か(左右に分ける)。流れの担当の useBeatQuestWide(80-screen-rhythm-quest.jsx・端末の横と、横向きボタンで器を回した両方)をそのまま使う
const BEAT_QUEST_CAMP_CSS = `
/* 戦いの時だけ読む草原・布・木の部品。角は9分割で残し、技や数値は文字のまま動かす。 */
.mhbq.bqv-camp{container:bqcamp / size;isolation:isolate;background:#3e2c1d;color:#fff4db;--bq-ink:#32271d;--bq-dim:#58462d;--bq-light:#fff2d3;--bq-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
.bqv-camp .bqv-mast{flex:none;position:relative;z-index:2;padding:0 max(7px,var(--mh-sa-right,0px)) 0 max(7px,var(--mh-sa-left,0px));background:#354339 url('images/ui/beat-quest-battle/battle-header.png') center/100% 100% no-repeat;color:var(--bq-light)}
.bqv-camp .bqv-mast > *{min-height:44px;margin:0;padding-top:0;padding-bottom:0;background:none;border:0;box-shadow:none}
.bqv-camp .bqv-mast h1,.bqv-camp .bqv-mast h2{font-family:var(--bq-serif);font-size:clamp(17px,4.9cqw,23px);color:var(--bq-light);letter-spacing:.07em;text-shadow:none}
.bqv-camp .bqv-mast button{min-height:44px;min-width:44px;padding:0 6px;border:0;background:transparent;color:var(--bq-light);box-shadow:none}
.bqv-camp .bqv-mast [data-rhythm-orientation-toggle]{border:1px solid transparent;border-image:url(images/ui/beat-quest-battle/battle-btn.png) 24 fill/9px stretch;border-radius:0}
.bqv-camp .bqv-main{position:relative;min-width:0;min-height:0;gap:0;padding:0;background:#708364 url('images/ui/beat-quest-battle/battle-bg.png') center top/100% 72% no-repeat}
.bqv-camp .bqv-main[data-bq-ch2-battle-bg]{background:#586577 var(--bq-ch2-battle-bg) center top/max(100%,min(62cqh,118cqw)) auto no-repeat}
@container bqcamp (max-height:640px){.bqv-camp .bqv-main[data-bq-ch2-battle-bg]{background-position:center -62px;background-size:100% auto}}
.bqv-camp .bqv-main.bqv-wide[data-bq-ch2-battle-bg]{background-position:center 73%;background-size:cover}
.bqv-camp .bqv-scroll{min-width:0;min-height:0;position:relative;padding:0;gap:0;overflow-x:hidden;scrollbar-width:thin}
.bqv-camp .bqv-R{position:relative;display:flex;flex:1 0 auto;flex-direction:column;min-width:0}
.bqv-camp .bqv-L{display:flex;flex:none;flex-direction:column;min-width:0}
.bqv-camp .bqv-foe{flex:1;min-height:188px;display:grid;grid-template-columns:minmax(0,47fr) minmax(0,53fr);grid-template-rows:auto minmax(0,1fr) auto;align-content:start;gap:2px 0;padding:4px max(5px,var(--mh-sa-right,0px)) 3px max(4px,var(--mh-sa-left,0px));background:none;border:0;border-radius:0}
.bqv-camp .bqv-foe .artbox{grid-column:2;grid-row:1 / -1;align-self:stretch;height:auto;min-height:0;margin:28px 2px 0 0;border:0;border-radius:0;background:none;overflow:visible}
.bqv-camp .bqv-foe .artbox img.art{position:absolute;inset:auto 0 1% 0;width:100%;height:100%;max-width:100%;object-fit:contain;object-position:center bottom;transform:none}
.bqv-camp .bqv-foe .artbox img.art.hit{left:50%;right:auto;transform:translateX(-50%)}
.bqv-camp .bqv-foe .info,.bqv-camp .bqv-pbox,.bqv-camp .bqv-next,.bqv-camp .bqv-order,.bqv-camp .mhqb-log,.bqv-camp .bqv-tech,.bqv-camp .bqb,.bqv-camp .bqv-panel>.mhg-plate{border:0 solid transparent;border-radius:0;box-shadow:none}
.bqv-camp .bqv-foe .info{grid-column:1;grid-row:1;align-self:start;gap:2px;padding:7px 9px;color:var(--bq-ink);border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 12px / 0 stretch}
.bqv-camp .bqv-foe .nm{gap:4px}
.bqv-camp .bqv-foe .nm b{font:900 max(12px,min(clamp(15px,4.9cqw,21px),calc(25.6cqw / var(--bq-nm-n,1))))/1.2 var(--bq-serif)}
.bqv-camp .bqv-foe .nm small,.bqv-camp .bqv-fst,.bqv-camp .bqv-num{color:var(--bq-dim);font-size:10px}
.bqv-camp .bqv-num{line-height:1.25;justify-content:flex-end}
.bqv-camp .bqv-num b,.bqv-camp .bqv-fst b,.bqv-camp .bqv-mem .st b,.bqv-camp .bqv-g .lb b{color:var(--bq-ink)}
.bqv-camp .bqv-fst{gap:5px;flex-wrap:wrap;line-height:1.25}
.bqv-camp .bqv-fst b{font-size:11px;margin-left:2px}
.bqv-camp .bqv-chips{align-items:center;gap:2px;min-height:0}
.bqv-camp .bqv-chip{height:auto;min-height:12px;line-height:1.2;border:0;border-radius:0;background:none;color:#4d4934;padding:0 1px;font-size:10px}
.bqv-camp .bqv-chip.up,.bqv-camp .bqv-chip.good{color:#29513c}
.bqv-camp .bqv-chip.down,.bqv-camp .bqv-chip.weak{color:#513852}
.bqv-camp .bqv-chip.danger,.bqv-camp .bqv-chip.hate.aim{color:#7e2b20}
.bqv-camp .bqv-chip.kill{color:#603a0c}
.bqv-camp .bqv-low{grid-column:1;grid-row:3;grid-template-columns:minmax(0,1fr);align-self:end;gap:2px;max-width:220px}
.bqv-camp .bqv-pbox,.bqv-camp .bqv-pbox.off,.bqv-camp .bqv-next{color:var(--bq-light);background:none;padding:5px 9px}
.bqv-camp .bqv-pbox,.bqv-camp .bqv-pbox.off{border-image:url('images/ui/beat-quest-battle/battle-prediction.png') 24 fill / 12px / 0 stretch}
.bqv-camp .bqv-next{border-image:url('images/ui/beat-quest-battle/battle-threat.png') 24 fill / 12px / 0 stretch}
.bqv-camp .bqv-pbox small,.bqv-camp .bqv-pbox.off small,.bqv-camp .bqv-next small,.bqv-camp .bqv-next .pd{color:#ffedcb;font-size:10px;line-height:1.25}
.bqv-camp .bqv-pbox b{font:bold clamp(15px,4cqw,20px)/1.2 var(--bq-serif);color:#fff4cd;flex-wrap:wrap}
.bqv-camp .bqv-pbox.off b{font:700 12px/1.35 sans-serif;color:#fff4cd}
.bqv-camp .bqv-next b{font:bold 13px/1.3 var(--bq-serif)}
.bqv-camp .bqv-next .pd{flex-wrap:wrap;gap:0 3px;line-height:1.25}
.bqv-camp .bqv-next .pd em,.bqv-camp .bqv-next .pd em.aim{font-size:11px;color:#fff0d4}
.bqv-camp .bqv-order{align-items:center;justify-content:flex-end;position:absolute;top:2px;right:3px;z-index:1;padding:3px 5px 3px 8px;min-height:24px;max-width:52%;gap:2px;border-image:url('images/ui/beat-quest-battle/battle-turn-order.png') 16 fill / 8px / 0 stretch}
.bqv-camp .bqv-order small{font-size:10px;color:var(--bq-light);margin-right:1px}
.bqv-camp .bqv-order img{width:clamp(18px,5.2cqw,25px);height:clamp(18px,5.2cqw,25px);min-width:0;object-fit:contain;border-radius:50%;border:1px solid #937650;background:#544737}
.bqv-camp .bqv-order img.now{border:2px solid #f4c974}
.bqv-camp .bqv-order img.foe{border-color:#e89c79}
.bqv-camp .mhqb-run{align-self:flex-start;grid-template-columns:repeat(3,auto);gap:2px;max-width:64%;padding:0 3px;margin-top:2px}
.bqv-camp .mhqb-run .step{flex-direction:row;gap:1px;padding:0 3px;border:1px solid #837259;background:#3b3e30;border-radius:2px}
.bqv-camp .mhqb-run .step.now{border-color:#e8c780}
.bqv-camp .mhqb-run .step img,.bqv-camp .mhqb-run .step i{width:14px;height:14px;flex-basis:14px;border-radius:0;background:none}
.bqv-camp .mhqb-run .step small{color:var(--bq-light);font-size:10px}
.bqv-camp .bqv-cast{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));height:clamp(38px,11.5cqh,115px);align-items:end;padding:0 2%;pointer-events:none}
.bqv-camp .bqv-cast img{display:block;justify-self:center;width:97%;height:100%;min-height:0;object-fit:contain;object-position:center bottom}
.bqv-camp .bqv-cast img.down{opacity:.45;filter:grayscale(.7)}
.bqv-camp .bqv-party{flex:none;gap:0;align-items:start;isolation:isolate;background:#d9c49d url('images/ui/beat-quest-battle/battle-party-cloth.png') center/100% 100%;padding:4px 3px;color:var(--bq-ink)}
.bqv-camp .bqv-mem,.bqv-camp .bqv-mem.now{border:0;border-left:1px solid #ae976d;border-radius:0;padding:2px 5px;background:none}
.bqv-camp .bqv-mem:first-of-type{border-left-color:transparent}
.bqv-camp .bqv-mem.now:before{content:'';position:absolute;inset:2px auto auto 0;width:3px;height:20px;background:#41624d}
.bqv-camp .bqv-mem.down{opacity:.65}
.bqv-camp .bqv-mem .r1{gap:3px}
.bqv-camp .bqv-mem .r1>img{display:none}
.bqv-camp .bqv-mem .r1>div{display:flex;align-items:baseline;justify-content:space-between;width:100%;gap:2px}
.bqv-camp .bqv-mem .r1 b{font:900 clamp(12px,3.6cqw,16px)/1.3 var(--bq-serif)}
.bqv-camp .bqv-mem .r1 small{font-size:10px;gap:1px;color:var(--bq-dim)}
.bqv-camp .bqv-mem .r1 small .s2{display:none}
.bqv-camp .bqv-mem .r1 .bqv-el,.bqv-camp .bqv-mem .r1 [data-beat-quest-element]{width:12px;height:12px;flex-basis:12px}
.bqv-camp .bqv-mem .st,.bqv-camp .bqv-g,.bqv-camp .bqv-mem .gear,.bqv-camp .bqv-mem .gear .none{color:var(--bq-dim);line-height:1.2}
.bqv-camp .bqv-mem{display:flex;flex-direction:column}
.bqv-camp .bqv-mem .st{order:1;margin-top:3px;gap:3px;font-size:10px;letter-spacing:0;flex-wrap:wrap}
.bqv-camp .bqv-mem .st b{font-size:10px}
.bqv-camp .bqv-mem .marks{order:2;flex-wrap:wrap;height:auto;margin-top:2px}
.bqv-camp .bqv-mem .marks .bqv-chip{height:auto;font-size:10px;padding:0 1px}
.bqv-camp .bqv-mem .gear{order:3;height:auto;margin-top:2px;font-size:10px}
.bqv-camp .bqv-g{margin:2px 0 0}
.bqv-camp .bqv-bar,.bqv-camp .bqv-g .bqv-bar{height:8px;border:0;border-radius:0;background:transparent;border-image:url('images/ui/beat-quest-battle/battle-gauge-frame.png') 6 fill / 3px / 0 stretch;overflow:hidden}
.bqv-camp .bqv-bar i{border-radius:0;inset-block:2px}
.bqv-camp .bqv-bar i:first-child{max-width:100%;background-size:100% 100%!important;background-repeat:no-repeat!important}
.bqv-camp .bqv-foe .bqv-bar i.cur{background:url('images/ui/beat-quest-battle/battle-gauge-enemy.png') center/100% 100%}
.bqv-camp .bqv-g .bqv-bar:not([data-beat-quest-mem-hp]) i:first-child{background-image:url('images/ui/beat-quest-battle/battle-gauge-guts.png')!important;background-color:transparent!important}
.bqv-camp [data-beat-quest-mem-hp] i:first-child{background-image:url('images/ui/beat-quest-battle/battle-gauge-hp.png')!important}
.bqv-camp .bqv-L .mhqb-log{display:block;flex:none;padding:6px 12px;font-size:11px;text-align:left;line-height:1.35;color:#493526;background:none;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill / 6px / 0 stretch}
.bqv-camp .bqv-panel,.bqv-camp .bqv-wide .bqv-panel{flex:0 1 auto;min-height:0;max-height:46%;gap:5px;padding:7px max(7px,var(--mh-sa-right,0px)) max(7px,var(--mh-sa-bottom,0px)) max(7px,var(--mh-sa-left,0px));border:0;background:#493321 url('images/ui/beat-quest-battle/battle-command-desk.png') center/100% 100%;color:var(--bq-light);overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
.bqv-camp .bqv-panel .head{flex:none}
.bqv-camp .bqv-panel h3{color:#fff1ca;font:bold clamp(14px,3.9cqw,19px)/1.3 var(--bq-serif)}
.bqv-camp .bqv-panel .head small,.bqv-camp .mhqb-num{color:#ffdf99}
.bqv-camp .bqv-panel .warn{color:#ffcfb0;font-size:11px;line-height:1.3}
.bqv-camp .bqv-techs{min-height:0;flex:0 1 auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(44px,auto);align-content:start;gap:3px 4px;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
.bqv-camp .bqv-tech,.bqv-camp .bqv-tech[aria-pressed="true"]{background:none;align-self:stretch;padding:7px 10px;min-height:44px;gap:1px;justify-content:center;color:#fff0d4;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill / 12px / 0 stretch}
.bqv-camp .bqv-tech.rest,.bqv-camp .bqv-tech:disabled{border-image-source:url('images/ui/beat-quest-battle/battle-btn-disabled.png')}
.bqv-camp .bqv-tech[aria-pressed="true"]{border-image-source:url('images/ui/beat-quest-battle/battle-btn-selected.png')}
.bqv-camp .bqv-tech:disabled{opacity:.7}
.bqv-camp .bqv-tech b{align-items:center;gap:3px;color:#fff4d9;font:bold 14px/1.25 var(--bq-serif)}
.bqv-camp .bqv-tech b svg{width:16px;height:16px;flex:0 0 16px}
.bqv-camp .bqv-tech b i{font:700 10px/1.25 sans-serif;color:#ffda90}
.bqv-camp .bqv-tech small,.bqv-camp .bqv-tech small.ds{font-size:10px;line-height:1.24;color:#f2e5c9}
.bqv-camp .bqv-tech small.ds{height:auto}
.bqv-camp .bqv-tech small em{color:#ffe2a8}
.bqv-camp .bqv-tech .mhqb-fxs{min-height:0;gap:3px;flex-wrap:wrap}
.bqv-camp .bqv-tech .mhqb-fxc{line-height:1.2;font-size:10px;color:#d3edc3;background:none;border:0;padding:0}
.bqv-camp .bqv-tech .mhqb-fxc.foe{color:#efcbf5}
.bqv-camp .bqb,.bqv-camp .bqv-panel>.mhg-plate{position:relative;flex:0 0 auto;min-height:44px;margin:0;padding:8px 14px;justify-content:center;gap:5px;background:none;color:#ffedc1;text-shadow:0 1px 1px #283626;border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill / 16px / 0 stretch}
.bqv-camp .bqb::before,.bqv-camp .bqv-panel>.mhg-plate::before{content:none}
.bqv-camp .bqb .md{position:static;transform:none;width:24px;height:24px;border:0;background:none;box-shadow:none}
.bqv-camp .bqb .md svg{width:100%;height:100%;filter:none}
.bqv-camp .bqb span,.bqv-camp .bqb.long span{margin:0;letter-spacing:.04em;font:bold clamp(16px,4.7cqw,21px)/1.25 var(--bq-serif)}
.bqv-camp button:focus-visible{outline:2px solid #f7e39c;outline-offset:-3px}
.bqv-camp .bqv-wide{grid-template-columns:minmax(0,1.09fr) minmax(0,1fr);column-gap:0;background-size:100% 100%}
.bqv-camp .bqv-wide .bqv-R{grid-area:R;min-height:0;padding:0 max(3px,var(--mh-sa-right,0px)) 2px 1px;gap:0;overflow:auto}
.bqv-camp .bqv-wide .bqv-L{grid-area:L;gap:0;min-height:0;overflow-y:auto}
.bqv-camp .bqv-wide .bqv-panel{grid-area:P;max-height:58cqh;gap:3px;padding:3px max(5px,var(--mh-sa-left,0px)) max(4px,var(--mh-sa-bottom,0px))}
.bqv-camp .bqv-wide .bqv-cast{height:clamp(35px,15cqh,90px)}
.bqv-camp .bqv-wide .bqv-foe{min-height:0;grid-template-columns:minmax(0,53fr) minmax(0,47fr);padding:4px 1px}
.bqv-camp .bqv-wide .bqv-foe .artbox{grid-row:1 / -1;height:auto;margin-top:30px}
.bqv-camp .bqv-wide .bqv-tech{padding:5px 8px}
.bqv-camp .bqv-wide .bqv-tech .ds{display:none}
.bqv-camp .bqv-wide .bqv-order{right:2px;max-width:47%;flex-wrap:wrap;gap:1px}
.bqv-camp .bqv-wide .bqv-order img{height:20px;width:20px}
.bqv-camp .bqv-wide .bqv-order.r{display:flex}
@container bqcamp (max-height:655px){
 .bqv-camp .bqv-cast{height:clamp(35px,8.5cqh,55px)}
 .bqv-camp .bqv-mem .gear,.bqv-camp .bqv-tech small.ds{display:none}
 .bqv-camp .bqv-tech,.bqv-camp .bqv-tech[aria-pressed="true"]{padding:4px 8px}
 .bqv-camp .bqv-g,.bqv-camp .bqv-mem .st{margin-top:1px}
 .bqv-camp .bqv-panel{gap:3px;padding-block:4px}
 .bqv-camp .bqv-foe{min-height:161px}
}
@container bqcamp (max-width:360px){
 .bqv-camp .bqv-mem,.bqv-camp .bqv-mem.now{padding-inline:3px}
 .bqv-camp .bqv-mem .r1>div{flex-wrap:wrap}
 .bqv-camp .bqv-order img{width:17px;height:17px}
 .bqv-camp .bqv-mem .r1 small .s2,.bqv-camp .bqv-tech .hb,.bqv-camp .bqv-pbox small i{display:none}
 .bqv-camp .bqv-foe .info,.bqv-camp .bqv-low>div{padding-inline:6px}
}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide{grid-template-columns:minmax(0,56fr) minmax(0,44fr)}
 .bqv-camp .bqv-wide .bqv-panel{max-height:52cqh;padding-block:2px}
 .bqv-camp .bqv-wide .bqv-cast{height:32px}
 .bqv-camp .bqv-wide .bqv-foe{display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;min-height:245px}
 .bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low{width:56%;max-width:none}
 .bqv-camp .bqv-wide .bqv-foe .artbox{position:absolute;inset:32px 1px 20px 56%;margin:0}
 .bqv-camp .bqv-wide .bqv-low>div,.bqv-camp .bqv-wide .bqv-foe .info{padding-inline:6px}
 .bqv-camp .bqv-wide .bqv-order small{display:none}
}
@media (prefers-reduced-motion:reduce){.bqv-camp .bqv-tech:active,.bqv-camp .bqb:active{transform:none}}

.bqv-camp .bqv-order:not(.r){display:flex}
.bqv-camp .bqv-mast .mh-screen-head{display:grid;grid-template-columns:1fr auto 1fr;gap:2px}
.bqv-camp .bqv-mast .mh-screen-head>button{justify-self:start}
.bqv-camp .bqv-mast .mh-screen-head>div:last-child{justify-self:end}
.bqv-camp .bqv-mast h2{font-style:normal;justify-content:center}
/* 狭い端末でも現在の味方の体力とガッツを下の操作板に隠さない。 */
.bqv-camp .bqv-mast .mh-screen-head{grid-template-columns:max-content minmax(0,1fr) max-content}
.bqv-camp .bqv-mast h2{white-space:nowrap}
@media (max-width:359px){.bqv-camp .bqv-mast .mh-screen-head h2{font-size:15px;letter-spacing:0}}
.bqv-camp .bqv-foe .nm b{white-space:nowrap;overflow-wrap:normal;text-overflow:ellipsis;letter-spacing:-.02em}
.bqv-camp .bqv-foe .info,.bqv-camp .bqv-low{z-index:1}
.bqv-camp .bqv-chip.hate.aim{background:none;color:#7c3025}
.bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low{align-self:start}
.bqv-camp .bqv-wide .bqv-low{align-self:end}
.bqv-camp .bqv-wide .bqv-mem .r1 b.long{font-size:12px}
.bqv-camp .bqv-tech .mhqb-fxs{overflow:visible}
.bqv-camp .bqv-tech .mhqb-fxs[data-beat-quest-tech-say]{min-width:0;margin-left:0!important}.bqv-camp .bqv-tech [data-beat-quest-tech-say] .mhqb-fxc{flex:0 1 auto;min-width:0;white-space:normal;word-break:auto-phrase;line-height:1.2;text-align:left}
@media (max-width:345px){.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech:has(>[data-beat-quest-tech-say]):has(>[data-beat-quest-tech-say]){min-height:48px;gap:0 4px;padding-block:3px}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech:has(.two):has(>[data-beat-quest-tech-say]):has(>[data-beat-quest-tech-say]){padding-block:4px}.bqv-tech b em .fit.two{line-height:1}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech:has(>[data-beat-quest-tech-say]) :is(b,.bqp-nums){line-height:1.05}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech .mhqb-fxs[data-beat-quest-tech-say]{flex:1 0 100%;margin-top:-1px}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech [data-beat-quest-tech-say] .mhqb-fxc{line-height:1.05}}
@container bqcamp (max-width:425px) and (max-height:675px){
 .bqv-camp .bqv-scroll>.bqv-R{flex:1 1 0;min-height:0}
 .bqv-camp .bqv-foe{min-height:168px;grid-template-columns:minmax(0,49fr) minmax(0,51fr)}
 .bqv-camp .bqv-foe .info,.bqv-camp .bqv-low>div{padding:3px 6px}
 .bqv-camp .bqv-foe .info{gap:1px}
 .bqv-camp .bqv-cast{height:39px}
 .bqv-camp .bqv-party{padding-block:2px}
 .bqv-camp .bqv-mem .r1>div{flex-wrap:nowrap}
 .bqv-camp .bqv-mem .r1 b,.bqv-camp .bqv-mem .r1 b.long{font-size:12px}
 .bqv-camp .bqv-tech b,.bqv-camp .bqv-next b{font-size:12px}
 .bqv-camp .bqv-fst{gap:0 3px}
}
@container bqcamp (min-width:430px) and (max-height:450px){
 .bqv-camp .bqv-wide .bqv-cast{height:clamp(26px,11cqh,45px)}
 .bqv-camp .bqv-wide .bqv-mem .st,.bqv-camp .bqv-wide .bqv-mem .marks{margin-top:0}
 .bqv-camp .bqv-wide .bqv-mem .r1 small{gap:1px}
 .bqv-camp .bqv-wide .bqv-tech{padding:2px 7px}
 .bqv-camp .bqv-wide .bqv-tech b,.bqv-camp .bqv-wide .bqv-next b{font-size:12px}
 .bqv-camp .bqv-wide .bqv-techs{gap:1px 3px}
}
@container bqcamp (min-width:430px) and (max-height:350px){
 .bqv-camp .bqv-wide .bqv-L{background:#d9c49d url('images/ui/beat-quest-battle/battle-party-cloth.png') center/100% 100%}
 .bqv-camp .bqv-wide .bqv-cast{display:none}
 .bqv-camp .bqv-wide .bqv-party{background:transparent;padding-block:2px}
 .bqv-camp .bqv-wide .bqv-mem .r1>img{display:block;width:23px;height:23px;flex:0 0 23px;background:transparent;border-radius:0}
 .bqv-camp .bqv-wide .bqv-mem .r1>div{display:block}
 .bqv-camp .bqv-wide .bqv-mem .r1 b,.bqv-camp .bqv-wide .bqv-mem .r1 b.long{font-size:11px}
 .bqv-camp .bqv-wide .bqv-g .lb{line-height:1.05}
 .bqv-camp .bqv-wide .bqv-g .bqv-bar{height:6px}
 .bqv-camp .bqv-wide .bqv-low{align-self:flex-start}
 .bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low{width:57%}
 .bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low>div{padding:4px 6px}
 .bqv-camp .bqv-wide .bqv-foe .artbox{inset:35px 1px 5px 58%}
 .bqv-camp .bqv-wide .bqv-foe .nm b{font-size:16px}
 .bqv-camp .bqv-wide .bqv-techs .hb{display:none}
}
/* ターンの案内は表示だけ。操作面を隠さず、演奏やフィニッシュ中は出さない。 */
.bqv-camp .bqv-turn-cue{position:absolute;z-index:3;inset:32% auto auto 50%;width:max-content;max-width:calc(100% - 28px);padding:7px 15px;border:1px solid #ecc57d;border-inline-width:3px;background:#2d503e;color:#fff2cc;font:bold clamp(15px,4.2cqw,20px)/1.25 var(--bq-serif);text-align:center;overflow-wrap:anywhere;transform:translateX(-50%);pointer-events:none;animation:bqvTurnCue 1.1s ease-out both}
.bqv-camp .bqv-turn-cue.foe{background:#732f2a;border-color:#f6ba9e;color:#fff1db}
@keyframes bqvTurnCue{0%{opacity:0;transform:translate(-50%,4px)}12%,77%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){
 .bqv-camp .bqv-turn-cue{animation-timing-function:steps(1,end)}
 @keyframes bqvTurnCue{0%,95%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translateX(-50%)}}
}
.bqv-camp .bqv-order .bqv-order-icon{position:relative;display:flex;flex:none}
.bqv-camp .bqv-order .bqv-order-icon.now::after{content:'';position:absolute;left:calc(50% - 3px);top:-2px;width:6px;height:6px;transform:rotate(45deg);background:#ffe2a1;border:1px solid #644625}
.bqv-camp .bqv-order .bqv-order-icon.foe.now::after{background:#ffc5ac;border-color:#6d271d}
.bqv-camp .bqv-order img.foe.now{border-color:#ffbb9f}
.bqv-camp .bqv-mem.now{box-shadow:inset 0 0 0 2px #9c6a25;background:#fff4ce85;z-index:1}
.bqv-camp .bqv-mem.now::before{display:none}
.bqv-camp .bqv-cast{grid-template-rows:minmax(0,1fr);align-items:stretch}
.bqv-camp .bqv-cast-figure{position:relative;isolation:isolate;min-width:0;min-height:0;display:grid;grid-template-rows:minmax(0,1fr);justify-items:center;align-items:end;padding:6px 2px 2px}
.bqv-camp .bqv-cast-figure img{position:relative;z-index:1;opacity:.76}
.bqv-camp .bqv-cast-figure img.down{opacity:.38}
.bqv-camp .bqv-cast-figure.now{padding-top:2px;padding-bottom:4px;z-index:1}
.bqv-camp .bqv-cast-figure.now img{opacity:1}
.bqv-camp .bqv-cast-figure.now::after{content:'';position:absolute;z-index:0;inset:auto 10% 2px;height:11%;min-height:5px;border:2px solid #fff1ae;box-shadow:0 0 6px 2px #edaa47,inset 0 0 4px #ffd887;border-radius:50%}
.bqv-camp [data-bq-turn="foe"] .bqv-foe .artbox::before{content:'';position:absolute;inset:auto 9% 2%;height:14%;border:2px solid #ffd1ab;box-shadow:0 0 8px 3px #b95034,inset 0 0 4px #d78966;border-radius:50%;pointer-events:none}
.bqv-camp [data-bq-turn="foe"] .bqv-next{box-shadow:inset 0 0 0 2px #fac09d}
.bqv-camp [data-bq-turn="foe"] .bqv-next small{font-weight:900;color:#ffdfbb}
.bqv-camp [data-bq-turn="foe"] .bqv-panel{box-shadow:inset 0 2px #b65d45}
.bqv-camp .mhqb-run .step{min-height:21px;padding-inline:4px;gap:2px}
.bqv-camp .mhqb-run .step small{font-size:12px;line-height:1.2;font-weight:800;color:#fff2ce;white-space:nowrap}
.bqv-camp .mhqb-run .step i{color:#fff2ce;font-size:11px}
.bqv-camp .bqv-R .bqv-field{position:relative;min-height:0;flex:1 1 auto;display:flex;flex-direction:column}
.bqv-camp .mhqb-log:focus-visible{outline:2px solid #825225;outline-offset:-2px}
/* 横だけ、敵が奥・味方が手前の戦場を左に集め、右は行動専用にする。 */
.bqv-camp .bqv-wide{--bq-field-share:65.5%;grid-template-columns:minmax(0,var(--bq-field-share)) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto auto;grid-template-areas:"R P" "L P" "H P";background-position:left top;background-size:var(--bq-field-share) 100%}
.bqv-camp .bqv-wide .bqv-R{grid-area:R;min-height:0;overflow:hidden;padding:0}
.bqv-camp .bqv-wide .bqv-field{overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
.bqv-camp .bqv-wide .bqv-L{grid-area:L;min-height:0;overflow:visible;background:none}
.bqv-camp .bqv-wide .bqv-cast{display:grid;height:clamp(50px,19cqh,105px);flex:none;min-height:0;grid-template-rows:minmax(0,1fr)}
.bqv-camp .bqv-wide .bqv-mem .r1>img{display:none}
.bqv-camp .bqv-wide .bqv-mem .r1>div{display:flex}
.bqv-camp .bqv-wide .bqv-party{background:#d9c49d url('images/ui/beat-quest-battle/battle-party-cloth.png') center/100% 100%;padding-block:2px}
.bqv-camp .bqv-wide .bqv-mem .marks{margin-top:0;min-height:0}
.bqv-camp .bqv-wide .bqv-mem .st{margin-top:1px}
.bqv-camp .bqv-wide .bqv-g{margin-top:1px}
.bqv-camp .bqv-wide .bqv-g .lb{line-height:1.05}
.bqv-camp .bqv-wide .bqv-g .bqv-bar{height:6px}
.bqv-camp .bqv-wide .bqv-foe{display:grid;grid-template-columns:minmax(0,38fr) minmax(0,62fr);grid-template-rows:auto minmax(0,1fr) auto;gap:1px 4px;min-height:148px;padding:3px 5px}
.bqv-camp .bqv-wide .bqv-foe .artbox{position:relative;inset:auto;grid-column:2;grid-row:1/-1;align-self:stretch;height:auto;min-height:0;margin:17px 0 0}
.bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low{width:100%;max-width:none}
.bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low>div{padding:3px 6px}
.bqv-camp .bqv-wide .bqv-foe .info{gap:1px}
.bqv-camp .bqv-wide .bqv-foe .nm b{font-size:18px}
.bqv-camp .bqv-wide .bqv-low{align-self:end;gap:2px}
.bqv-camp .bqv-wide .bqv-pbox{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 5px}
.bqv-camp .bqv-wide .bqv-pbox b{font-size:14px}
.bqv-camp .bqv-wide .bqv-order{right:4px;top:3px;max-width:58%}
.bqv-camp .bqv-wide>.mhqb-log{grid-area:H;display:block;min-height:0;margin:0;max-height:42px;padding:4px 8px;font-size:11px;line-height:1.35;color:#493526;text-align:left;overflow-wrap:anywhere;overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill / 6px / 0 stretch}
.bqv-camp .bqv-wide .bqv-panel{align-self:stretch;min-height:0;max-height:none;gap:4px;padding:7px max(6px,var(--mh-sa-right,0px)) max(6px,var(--mh-sa-bottom,0px)) 6px;border-left:2px solid #886540}
.bqv-camp .bqv-wide .bqv-panel>.bqb,.bqv-camp .bqv-wide .bqv-panel>.mhg-plate{margin-top:auto}
/* 横画面の戦いの途中の戦利品(持ち物が満杯の時は「受け取らない」「捨てる物を選ぶ ▶」が下に付く)。札が3枚並ぶと欄の下からはみ出して押せなかった
   (ぽっけの点検 bq-trial-full-bag-landscape・第5章 #10294)。札の並びだけを欄の中でスクロールし、ボタンはいつも欄の下に見せる */
.bqv-camp .bqv-wide .bqv-panel>:is([data-beat-quest-over],.mhqb-num,.mhqb-acts){flex:none}
.bqv-camp .bqv-wide .bqv-panel .head h3{font-size:clamp(12px,2cqw,18px)}
.bqv-camp .bqv-wide .bqv-techs,.bqv-camp .bqv-wide [data-beat-quest-guard-acts]{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(44px,auto);flex:0 1 auto;gap:3px}
.bqv-camp .bqv-wide .bqv-techs .bqv-tech{padding:5px 7px}
.bqv-camp .bqv-wide .bqv-tech b{max-width:100%;white-space:normal;flex-wrap:wrap}
.bqv-camp .bqv-wide .bqv-tech small{white-space:normal;overflow-wrap:anywhere}
.bqv-camp .bqv-wide .bqv-tech b em{white-space:normal;overflow-wrap:anywhere}
.bqv-camp .bqv-wide .bqv-turn-cue{left:calc(var(--bq-field-share) / 2);max-width:calc(var(--bq-field-share) - 14px)}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide{--bq-field-share:60%}
 .bqv-camp .bqv-wide .bqv-cast{height:clamp(35px,14cqh,57px)}
 .bqv-camp .bqv-wide .bqv-foe{min-height:126px;grid-template-columns:minmax(0,48fr) minmax(0,52fr);padding-inline:3px;gap:0 2px}
 .bqv-camp .bqv-wide .bqv-foe .nm b{font-size:15px}
 .bqv-camp .bqv-wide .bqv-foe .artbox{margin-top:18px}
 .bqv-camp .bqv-wide .bqv-low>div,.bqv-camp .bqv-wide .bqv-foe .info{padding:2px 5px}
 .bqv-camp .bqv-wide .bqv-pbox b,.bqv-camp .bqv-wide .bqv-next b{font-size:11px}
 .bqv-camp .bqv-wide .bqv-pbox small,.bqv-camp .bqv-wide .bqv-next small,.bqv-camp .bqv-wide .bqv-next .pd{font-size:10px;line-height:1.1}
 .bqv-camp .bqv-wide .bqv-party{padding:2px 1px}
 .bqv-camp .bqv-wide .bqv-mem,.bqv-camp .bqv-wide .bqv-mem.now{padding:2px 3px}
 .bqv-camp .bqv-wide>.mhqb-log{padding-block:3px;max-height:30px}
 .bqv-camp .bqv-wide .bqv-panel{padding-top:5px;gap:3px}
 .bqv-camp .bqv-wide .bqv-techs .bqv-tech{padding:4px 6px}
}
/* 予告の狙いと範囲まで戦場に収める。技名・ランクは同じ行で押し合わない。 */
.bqv-camp .bqv-wide .bqv-foe .info .bqv-bar{height:6px}
.bqv-camp .bqv-wide .bqv-num{line-height:1.1;justify-content:space-between}
.bqv-camp .bqv-wide .bqv-fst{line-height:1.1}
.bqv-camp .bqv-wide .bqv-g .bqv-bar{height:5px;margin-top:0}
.bqv-camp .bqv-wide .bqv-g .lb b{font-size:10px}
.bqv-camp .bqv-wide .bqv-mem .st,.bqv-camp .bqv-wide .bqv-mem .marks{line-height:1.05}
.bqv-camp .bqv-wide .bqv-mem .marks .bqv-chip{min-height:10px;line-height:1.05}
.bqv-camp .bqv-wide .bqv-pbox,.bqv-camp .bqv-wide .bqv-next{padding-block:2px}
.bqv-camp .bqv-wide .bqv-next b,.bqv-camp .bqv-wide .bqv-next .pd,.bqv-camp .bqv-wide .bqv-pbox b,.bqv-camp .bqv-wide .bqv-pbox.off b{line-height:1.12}
.bqv-camp .bqv-wide .bqv-panel .head h3{white-space:normal;overflow-wrap:anywhere;line-height:1.15}
.bqv-camp .bqv-wide .bqv-tech b{display:grid;grid-template-columns:16px minmax(0,1fr);grid-template-areas:"icon name" ". rank";gap:0 3px;line-height:1.18}
.bqv-camp .bqv-wide .bqv-tech b:not(:has(svg)){grid-template-columns:minmax(0,1fr);grid-template-areas:"name" "rank"}
.bqv-camp .bqv-wide .bqv-tech b svg{grid-area:icon}
.bqv-camp .bqv-wide .bqv-tech b em{grid-area:name}
.bqv-camp .bqv-wide .bqv-tech b i{grid-area:rank;justify-self:end}
@container bqcamp (min-height:351px){
 .bqv-camp .bqv-wide:has(>.mhqb-log) .bqv-cast{height:clamp(53px,17cqh,87px)}
}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide .bqv-foe{grid-template-columns:minmax(0,36fr) minmax(0,37fr) minmax(0,27fr);min-height:100px}
 .bqv-camp .bqv-wide .bqv-foe .artbox{grid-column:3;margin-top:25px}
 .bqv-camp .bqv-wide .bqv-low{grid-column:2;grid-row:1/-1;align-self:end}
 .bqv-camp .bqv-wide .bqv-foe .nm,.bqv-camp .bqv-wide .bqv-fst{flex-wrap:wrap;gap:1px 2px}
 .bqv-camp .bqv-wide .bqv-next b{white-space:normal;overflow-wrap:anywhere}
 .bqv-camp .bqv-wide .bqv-next .pd{line-height:1.1;gap:2px}
 .bqv-camp .bqv-wide .bqv-dan{gap:1px}
 .bqv-camp .bqv-wide .bqv-dan span{width:2px}
}
/* 横の長い記録も専用の段で中だけスクロール。予告の高さを保つ。 */
.bqv-camp .bqv-wide>.mhqb-log{max-height:30px}
@container bqcamp (min-width:670px) and (min-height:351px){
 .bqv-camp .bqv-wide:has(>.mhqb-log) .bqv-cast{height:clamp(52px,16.4cqh,87px)}
 .bqv-camp .bqv-wide .mhqb-run{position:absolute;top:3px;left:39%;margin:0;z-index:1}
}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide .bqv-tech b:has(svg){grid-template-areas:"name name" "icon rank"}
}
/* 小さい横では番の帯を戦場と別の段に置く。記録の全文は「戦いの記録」で読む。 */
.bqv-camp .bqv-cue-slot{display:contents}
.bqv-camp .bqv-wide .bqv-mem .r1 small,.bqv-camp .bqv-wide .bqv-mem .st,.bqv-camp .bqv-wide .bqv-mem .st b,.bqv-camp .bqv-wide .bqv-g .lb,.bqv-camp .bqv-wide .bqv-g .lb b,.bqv-camp .bqv-wide .bqv-tech b i{font-size:10px}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide{grid-template-rows:21px minmax(0,1fr) auto auto;grid-template-areas:"C P" "R P" "L P" "H P"}
 .bqv-camp .bqv-wide>.bqv-cue-slot{display:grid;grid-area:C;min-width:0;place-items:center;background:#273b29}
 .bqv-camp .bqv-wide>.bqv-cue-slot .bqv-turn-cue{position:static;transform:none;box-sizing:border-box;margin:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 9px;font-size:13px;line-height:16px}
 .bqv-camp .bqv-wide>.mhqb-log{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .bqv-camp .bqv-wide .bqv-pbox small i{display:none}
}
/* 実行は大きな色板のまま。見るだけの操作は脇の木札に分ける。 */
.bqv-camp .bqv-battle-lock{display:contents}
.bqv-camp .bqv-panel .head.bqv-noted-head{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px}
.bqv-camp .bqv-noted-head>div{min-width:0}
/* 物語の専用技だけ。横幅が足りない時は敵の名前を先に縮めて、構えている技は最後まで読めるようにする。 */
.bqv-original-foe-head{container-type:inline-size}
.bqv-original-foe-head h3{display:flex;align-items:baseline}
.bqv-yomi{ruby-position:over;ruby-align:center}.bqv-yomi rt{font-size:10px;font-weight:700;line-height:1;letter-spacing:0;color:#e9d9b8}
.bqv-original-foe-head .bqv-original-actor{flex:0 1 auto;min-width:0}
/* 長い敵の名前は切らずに2行へ(2026-12-22 社長「うまくはいるようにできない？」)。字は12pxより小さくしない */
.bqv-camp .bqv-foe .info .nm b{white-space:normal;overflow:visible;text-overflow:clip;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;line-height:1.12}
.bqv-camp .bqv-wide .bqv-foe .info .nm b[data-long]{font-size:clamp(13px,calc(150px / var(--bq-nm-n)),16px)}
.bqv-camp .bqv-original-foe-head h3{flex-wrap:wrap;overflow:visible;row-gap:0;line-height:1.2}
.bqv-original-foe-head .bqv-original-move{flex:0 0 auto;white-space:nowrap;font-size:min(1em,8.9cqw)}

.bqv-camp .bqv-noted-head>div>small{display:block}
.bqv-camp .bqv-options{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:stretch;gap:4px;flex:none}
.bqv-camp .bqv-wide .bqv-options{margin-top:auto}
.bqv-camp .bqv-options:not(:has(.bqv-notes-btn)){grid-template-columns:minmax(0,1fr)}
.bqv-camp .bqv-options>.bqb,.bqv-camp .bqv-options>.mhg-plate{position:relative;min-width:0;min-height:44px;justify-content:center;margin:0;padding:5px 8px}
.bqv-camp .bqv-options>.mhg-plate{color:#fff4db;background:#49402f;border:1px solid #94754e}
.bqv-camp .bqv-notes-btn{min-width:44px;min-height:44px;padding:3px 7px;border:0;border-radius:0;background:none;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill / 12px / 0 stretch;color:#fff2d3;font-family:inherit;font-size:12px;font-weight:800;line-height:1.2;white-space:nowrap}
.bqv-camp .bqv-notes-btn:focus-visible,.bqv-camp .bqv-notes-body:focus-visible{outline:2px solid #d8b979;outline-offset:-2px}
.bqv-camp .bqv-notes-dimmer{position:absolute;z-index:12;inset:0;display:grid;place-items:center;background:#130e0abb;padding:max(8px,var(--mh-sa-top,0px)) max(8px,var(--mh-sa-right,0px)) max(8px,var(--mh-sa-bottom,0px)) max(8px,var(--mh-sa-left,0px))}
.bqv-camp .bqv-notes-sheet{display:flex;flex-direction:column;width:min(100%,420px);max-height:100%;min-height:0;padding:8px 13px;background:none;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 12px / 0 stretch;color:#35271b}
.bqv-camp .bqv-notes-sheet header{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:none;padding-bottom:3px;border-bottom:1px solid #8d6e49}
.bqv-camp .bqv-notes-sheet h3{margin:0;font:900 18px/1.3 var(--bq-serif);overflow-wrap:anywhere}
.bqv-camp .bqv-notes-body{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.bqv-camp .bqv-notes-body p{margin:7px 0}
.bqv-camp .bqv-notes-body .nm{font-size:15px;font-weight:800}
.bqv-camp .bqv-notes-body :is(ol,ul){margin:0;padding-inline-start:22px}
.bqv-camp .bqv-notes-body li{padding:5px 0;border-bottom:1px solid #9f815f80}
.bqv-camp .bqv-notes-body li:last-child{border-bottom:0}
.bqv-camp .bqv-notes-body li span{display:block;color:#5b4028}
@container bqcamp (max-height:350px){.bqv-camp .bqv-noted-head .bqv-notes-btn{font-size:11px;padding-inline:5px}}
/* 決めるボタン: 技の名前(小)と、する事(大)。幅が足りない時は、名前が上・する事が下の2行になる */
.bqv-camp .bqv-options>.bqgo:enabled{color:#2f1b02;background:#e2b048;border-color:#6b430f}
.bqv-camp .bqv-options>.bqgo{min-height:52px;padding:2px 8px}
.bqv-camp .bqp-main .bqv-tech.rest small.wrap{white-space:normal;overflow:visible;font-size:11px;line-height:1.3;letter-spacing:-.02em}.bqv-camp .bqp-main .bqv-tech.rest small.wrap span{display:inline-block} /* 「10%回/復」のように、言葉の途中で折らない */
.bqgo>span{container-type:inline-size;flex:1 1 0;width:100%;min-width:0;display:flex;flex-flow:row wrap;align-items:baseline;justify-content:center;gap:0 10px;line-height:1.15}
.bqgo small{max-width:100%;font-size:min(13px,calc(100cqi/var(--n)));font-weight:800;white-space:nowrap}
.bqgo b{font-size:21px;font-weight:900;white-space:nowrap}.bqgo i{margin-left:6px;font-size:.72em;font-style:normal}
.bqgo::after{content:"";position:absolute;inset:-3px;border-radius:12px;box-shadow:0 0 0 3px #fff3b0,0 0 14px 3px #ffd257;opacity:0;pointer-events:none}
.bqgo.pop:enabled{animation:bqgoPop .42s ease-out}.bqgo.pop:enabled::after{animation:bqgoLit .7s ease-out}
.bqgo.wait:enabled::after{animation:bqgoWait 2.4s ease-in-out 4s infinite}.bqgo.pop.wait:enabled::after{animation:bqgoLit .7s ease-out,bqgoWait 2.4s ease-in-out 4s infinite}
@keyframes bqgoPop{0%{transform:scale(.96)}40%{transform:scale(1.07)}100%{transform:none}}
@keyframes bqgoLit{0%{opacity:0}25%{opacity:1}100%{opacity:0}}
@keyframes bqgoWait{0%,100%{opacity:0}50%{opacity:1}}
@container bqcamp (max-height:655px){.bqv-camp .bqv-options>.bqgo{min-height:44px}}
@container bqcamp (max-width:700px) and (min-aspect-ratio:1/1){.bqgo b{font-size:17px}.bqgo small{font-size:min(11px,calc(100cqi/var(--n)))}}
@media (prefers-reduced-motion:reduce){.bqgo.pop:enabled,.bqgo.pop:enabled::after{animation:none}.bqgo.wait:enabled::after{animation:none;opacity:0}}
`;

const useBeatQuestWideView = () => useBeatQuestWide();

// 敵の技のランク(1〜5)の目盛り。防ぐ譜面の難しさ(社長「次の行動の札に譜面の難しさも」)。難しさは「選んだ難易度 + ランク」なので、ランクだけで比べられる(r1223-857)
const BeatQuestDanPips = ({ d }) => {
  const n = Math.max(1, Math.min(5, Math.round(Number(d) || 1)));
  return <i className="bqv-dan" aria-label={`譜面の段 ${n}`}>{[1, 2, 3, 4, 5].map((k) => <span key={k} className={k <= n ? 'on' : ''} />)}</i>;
};
// 敵の札(絵は小さな箱・情報が主役)。pred … 選んだ技の予測 / fp … 敵の次の行動
// 回復は生きている全員の合計。他の支援は1体分の量または次の一手の倍率。
const beatQuestPredictionLabel = (sup) => ({ guts: 'ガッツ回復（上限前）', cheer: '全員の次の攻撃', guard: '次の攻撃への防御', wind: '素早さ（各自）' })[sup] || 'ライフ回復（合計）';
const BeatQuestFoeCard = ({ b, pred, fp, hit, live, active }) => {
  const kind = BEAT_QUEST_RUN_KINDS[b.foe.kind || 'boss'] || BEAT_QUEST_RUN_KINDS.boss;
  const timed = beatQuestBossTimed(b);
  const el = (b.foe.el || beatQuestElOf(b.foe.sp)); const weak = beatQuestElWeak(el);
  const max = Math.max(1, b.foe.hpMax), hp = Math.max(0, b.foe.hp);
  const pct = (v) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  const marks = beatQuestMarksOf(b.foe, true);
  const show = pred && !pred.heal && !pred.help;
  return (
    <div data-beat-quest-foe className="bqv-foe">
      <div className="artbox">
        <BeatQuestBodyImage stand sp={b.foe.look || b.foe.sp} key={`art${b.log.length}`} className={`art${hit ? ' hit' : ''}${b.killed ? ' down' : ''}`} src={beatQuestFoeImg(b.foe)} />
        {live ? null : <BeatQuestAllyAct key={`act${b.log.length}`} log={hit ? b.log[b.log.length - 1] : null} sp={hit ? b.members[b.log[b.log.length - 1].i].sp : ''} />}
      </div>
      <div className="info">
        <p className="nm"><BeatQuestEl el={el} /><b data-long={String(b.foe.name || '').length > 8 ? '1' : undefined} style={{ '--bq-nm-n': String(b.foe.name || '').length }}>{beatQuestFoeNameWrap(b.foe.name)}</b>{kind.label && kind.label !== b.foe.name ? <small>{kind.label}</small> : null}</p>
        <div className="bqv-bar" data-beat-quest-foe-hp>
          <i className="cur" style={{ width: pct(hp) }} />
          {show ? <><i className="pred lo" style={{ left: pct(Math.max(0, hp - pred.lo)), width: pct(Math.min(hp, pred.lo)) }} /><i className="pred" style={{ left: pct(Math.max(0, hp - pred.hi)), width: pct(Math.max(0, Math.min(hp, pred.hi) - Math.min(hp, pred.lo))) }} /></> : null}
        </div>
        <div className="bqv-num"><span>ライフ</span><span><b data-beat-quest-foe-hp-num>{hp.toLocaleString()}</b> / {max.toLocaleString()}</span></div>
        <div data-beat-quest-foe-stats className="bqv-fst"><span>攻撃<b>{b.foe.atk}</b></span><span>防御<b>{b.foe.def}</b></span><span>素早さ<b>{b.foe.speed}</b></span></div>
        <div className="bqv-chips">
          {weak.length ? <span className="bqv-chip weak">苦手 {weak.map((w) => <BeatQuestEl key={w} el={w} s />)}</span> : null}
          {b.killed && beatQuestBossOverkill(b) ? <span data-beat-quest-overkill className="bqv-chip kill">撃破! 残り{Math.max(0, beatQuestRoundsOf(b) - b.round + 1)}ターンで上乗せ</span> : null}
          {marks.length ? marks.map((x, k) => <span key={k} className={`bqv-chip ${x.k}`}>{x.t}</span>) : b.killed ? null : <span className="bqv-chip none">弱体なし</span>}
          {timed ? <span className={`bqv-chip${b.round >= beatQuestRoundsOf(b) ? ' kill' : ''}`}>{b.round >= beatQuestRoundsOf(b) ? '最後のターン' : 'ターン'} {b.round}/{beatQuestRoundsOf(b)}</span> : <span className="bqv-chip">ターン {b.round}</span>}
        </div>
      </div>
      <div className="bqv-low">
        {show ? (
          <div data-beat-quest-pred className="bqv-pbox"><small>ダメージ予測<i>(成績{pred.loRate}%〜満点)</i></small>
            <b>{pred.lo === pred.hi ? pred.lo.toLocaleString() : `${pred.lo.toLocaleString()}〜${pred.hi.toLocaleString()}`}{pred.need !== null ? <em>{beatQuestDamageSay(pred)}</em> : null}</b>{pred.crit ? <small>クリティカル時：最大{pred.crit.toLocaleString()}</small> : null}</div>
        ) : pred && pred.help ? (
          <div data-beat-quest-pred="help" className="bqv-pbox"><small>{pred.who}へ</small><b>{pred.help}</b></div>
        ) : pred && pred.heal ? (
          <div data-beat-quest-pred className="bqv-pbox"><small>{beatQuestPredictionLabel(pred.sup)}</small><b>+{pred.lo}〜{pred.hi}{pred.sup === 'cheer' || pred.sup === 'guard' ? '%' : ''}</b></div>
        ) : (
          <div data-beat-quest-pred className="bqv-pbox off"><small>{active ? '味方の攻撃' : 'ダメージ予測'}</small><b>{active ? '味方のターンまで待つ' : '技を選ぶと表示'}</b></div>
        )}
        <div data-beat-quest-foe-next className="bqv-next"><small>{active ? '敵のターン' : '次の行動'}</small>
          {fp ? <><b>{fp.t.name}<BeatQuestDanPips d={fp.dan} /></b><div className="pd"><span data-beat-quest-aim>{fp.target === 'all' ? '全員に' : <>狙い <em className="aim">{b.members[fp.aim] ? b.members[fp.aim].name || beatQuestMonName(b.members[fp.aim].sp) : ''}</em></>}</span><span>−<em>{fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v}</em>{fp.target === 'all' ? 'ずつ' : ''}</span></div></>
            : <><b>—</b><div className="pd"><span>{b.over ? '戦いは終わり' : 'なし'}</span></div></>}
        </div>
      </div>
    </div>
  );
};

// 味方の札(3体とも同じ項目・同じ行数)
const BeatQuestMemCard = ({ m, now, hurt, foeEl, inc = null, hate = 0, aimed = false }) => {
  const g = Number.isFinite(m.guts) ? m.guts : beatQuestGutsMaxOf(m);
  const name = m.name || beatQuestMonName(m.sp);
  const el = beatQuestElOf(m.sp); const vs = beatQuestElVs(el, foeEl);
  const danger = !!(inc && m.hp > 0 && inc.out);
  const hl = m.hp > 0 ? beatQuestHateLevel(hate) : 0;
  const marks = [...(danger ? [{ t: inc.outLo ? '倒れる' : '危険', k: 'danger' }] : []), ...(vs === 'good' ? [{ t: '得意', k: 'good' }] : vs === 'bad' ? [{ t: '苦手', k: 'down' }] : []), ...beatQuestMarksOf(m)];
  const fx = beatQuestFxShort(m.fx);
  const pct = (v, max) => `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%`;
  return (
    <div data-beat-quest-mem className={`bqv-mem${now ? ' now' : ''}${m.hp <= 0 ? ' down' : ''}${hurt ? ' hurt' : ''}`}>
      {hurt ? <span className="dmg">−{hurt}</span> : null}
      <div className="r1">
        {typeof BeatQuestFace === 'function' ? <BeatQuestFace m={m} size={32} /> : <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} />}
        <div><b className={name.length > 4 ? 'long' : ''}>{name}</b><small>Lv.{m.lv}<BeatQuestEl el={el} s /><span className="s2">攻{m.atk} 防{Number.isFinite(m.def) ? m.def : 0} 速{m.speed}</span></small></div>
      </div>
      <div className="st"><span>攻 <b>{m.atk}</b></span><span>防 <b>{Number.isFinite(m.def) ? m.def : 0}</b></span><span>速 <b>{m.speed}</b></span></div>
      <div className="bqv-g"><div className="lb">ライフ<b>{m.hp}/{m.hpMax}</b></div><div className="bqv-bar" data-beat-quest-mem-hp><i style={{ width: pct(m.hp, m.hpMax), background: '#34d399' }} />{inc && m.hp > 0 ? (() => { const up = inc.up || 0, v = Math.max(0, inc.v - up), lo = Math.max(0, inc.lo - up); return <><i className="pred" style={{ left: pct(Math.max(0, m.hp - v), m.hpMax), width: pct(Math.min(m.hp, v) - Math.min(m.hp, lo), m.hpMax) }} /><i className="pred lo" style={{ left: pct(Math.max(0, m.hp - lo), m.hpMax), width: pct(Math.min(m.hp, lo), m.hpMax) }} /></>; })() : null}</div></div>
      <div className="bqv-g"><div className="lb">ガッツ<b>{g}</b></div><div className="bqv-bar"><i style={{ width: pct(g, beatQuestGutsMaxOf(m)), background: '#facc15' }} /></div></div>
      <div className="marks">{hl ? <span data-beat-quest-hate className={`bqv-chip hate${aimed ? ' aim' : ''}`}>ヘイト<BeatQuestFlames n={hl} /></span> : null}{marks.length ? marks.map((x, k) => <span key={k} className={`bqv-chip ${x.k}`}>{x.t}</span>) : hl ? null : <span className="bqv-chip none">強化なし</span>}</div>
      <div className="gear">{fx.length ? fx.slice(0, 2).map((t, k) => <div key={k}>{k === 1 && fx.length > 2 ? `${t} ほか${fx.length - 2}` : t}</div>) : <div className="none">装備なし</div>}</div>
    </div>
  );
};

// 先頭は現在の番。演奏の奥は今までの絵だけを使う。
const beatQuestOrderIcons = (b, mark = false) => (b.over ? [] : b.queue).map((q, k) => {
  const foe = q.who === 'foe', first = k === 0;
  const m = foe ? b.foe : b.members[q.i];
  const key = `${foe ? 'f' : 'a'}${k}`;
  const cls = `${foe ? 'foe' : ''}${first ? ' now' : ''}`;
  const face = !foe && typeof BeatQuestFace === 'function'
    ? <BeatQuestFace key={key} m={m} size={32} className={cls} />
    : <img key={key} className={cls} src={beatQuestFaceSrc(m.look || m.sp)} alt="" />;
  return mark ? <span key={key} className={`bqv-order-icon ${cls}`} role="img" aria-current={first ? 'step' : undefined}
    aria-label={foe ? `敵・${m.name}` : m.name || beatQuestMonName(m.sp)}>{face}</span> : face;
});

// 遠征の3戦の並び(手下・?・ボス)
const BeatQuestRunSteps = ({ run, foe }) => (run ? (
  <div data-beat-quest-run className="mhqb-run">
    {run.foes.map((f, k) => {
      const state = k < run.step ? 'done' : k === run.step ? 'now' : 'next';
      const open = state !== 'next' || f.kind === 'boss';
      return (
        <div key={k} className={`step ${state}`}>
          {open ? <img src={beatQuestFaceSrc((k === run.step && foe?.look) || f.look || f.sp)} alt="" draggable={false} /> : <i>?</i>}
          <small>{open ? (BEAT_QUEST_RUN_KINDS[f.kind] || {}).label : '—'}</small>
        </div>
      );
    })}
  </div>
) : null);

// 同じ番で技を選び直しても出し直さない。演奏結果が出ている間の番は、戻った時に見せる。
const BeatQuestTurnCue = ({ token, label, foe, paused }) => {
  const seen = React.useRef(paused ? '' : token);
  const [shown, setShown] = React.useState('');
  React.useEffect(() => {
    if (paused || seen.current === token) return;
    seen.current = token;
    setShown(token);
  }, [paused, token]);
  return !paused && token && shown === token
    ? <p key={token} data-beat-quest-turn-cue className={`bqv-turn-cue${foe ? ' foe' : ''}`} aria-hidden="true">{label}</p> : null;
};

// ── 磨きの版(2026-12-22・見本)。戦場の絵を主役にし、いま要る数字だけを残す。攻撃・防御・素早さと技の説明は「効果」で読む ──
// 演奏の奥に敷く側(live)は変えない。撮る道具が前後を並べるために、撮るブラウザの中だけ window.__mhBeatQuestPolish で版を替えられる
// 'keep' … いまの並びのまま描画の質だけ上げた版 / 'new' … 並びも変えた版 / 'off' … 前の版。結果の場面は keep と new で同じ
const beatQuestPolishMode = () => { const v = typeof window !== 'undefined' ? window.__mhBeatQuestPolish : ''; return v === 'off' || v === 'keep' ? v : 'new'; };
const beatQuestPolishOn = () => beatQuestPolishMode() !== 'off';
// 敵の技の名前。読みにくい漢字は、上に小さく読みを付ける(付ける名前の表は 39-beat-quest-foe-set.jsx)
const beatQuestFoeNm = (name) => (BEAT_QUEST_FOE_YOMI[name] ? <ruby className="bqv-yomi">「{name}」<rt>{BEAT_QUEST_FOE_YOMI[name]}</rt></ruby> : <>「{beatQuestNmCut(name)}」</>);
// 技の演出の共通の部品(39-beat-quest-fx.jsx)。使えない時は null(今までの場面)
const beatQuestFxKit = (floriel) => (!floriel && typeof BATTLE_FX_BOOST !== 'undefined' && BATTLE_FX_BOOST.usable() && BEAT_QUEST_FX_TRIAL.pick !== 'old' ? BEAT_QUEST_FX_STAGE : null);
// この1手の、使う子・技・属性・強さ
const beatQuestFxOf = (b, last) => {
  const foe = last.k === 'foe', m = (foe ? b.foe : b.members[last.i]) || {}, own = Array.isArray(m.colors) && m.colors.some(Boolean) ? m.colors : null;
  return { sp: m.sp, colors: own, tech: foe ? beatQuestLogMove(last) : last.tech, id: last.id || (foe && !(beatQuestTechsOf(m.sp) || []).some((t) => t.name === beatQuestLogMove(last)) ? 'bq-story-' : ''), el: beatQuestElOf(m.sp), big: !!last.crit || beatQuestSceneKo(b, last), crit: !!last.crit, all: last.target === 'all' };
};
const BEAT_QUEST_POLISH_ART = 384; // 大きく出す絵を焼く大きさ(280のままだと伸びてぼやける。演奏の奥の絵は280のまま)
const BEAT_QUEST_POLISH_SPD = 1.5, BEAT_QUEST_POLISH_HOLD = 450; // 場面の速さ・数字を読む間(ミリ秒)
// 立ち絵と同じ原画座標に重ねる。第19話の足・弓と第20話のひれは共有しない。
const BeatQuestPortInk = ({ d, k = 1, ...rest }) => BEAT_QUEST_PORT_INK.map(([color, w]) => <path key={w} d={d} stroke={color} strokeWidth={w * k} {...rest} />);
const BeatQuestPortKnot = ({ aim, pull = false }) => {
  const T = BEAT_QUEST_PORT_TIE, id = React.useId().replace(/:/g, '');
  return <g>
    <clipPath id={id}><path d={T.clip} /></clipPath>
    <g className={pull ? 'bqpt-pull' : ''} fill="none" strokeLinejoin="round" clipPath={`url(#${id})`}>
      <BeatQuestPortInk d={T.band} />
      <g transform={`translate(${T.at})`}>
        <BeatQuestPortInk d={T.tail} />
        <g transform={`rotate(${T.turn})`}><BeatQuestPortInk d={T.loop} /></g>
        <circle r="10" fill="#e58fc4" stroke="#29142e" strokeWidth="4.5" />
      </g>
    </g>
    {aim ? <g transform={`translate(${T.at})`}><g className="bqpt-aim" fill="none">
      <circle r="92" stroke="#5f184d" strokeWidth="20" />
      <circle r="92" stroke="#ff88c9" strokeWidth="12" />
      <path d="M-123 0h55M68 0h55M0-123v55M0 68v55" stroke="#fffacd" strokeWidth="14" />
    </g></g> : null}
  </g>;
};
const BeatQuestPortThreads = () => {
  const id = React.useId().replace(/:/g, '');
  return <g fill="none" strokeLinejoin="round">
    {BEAT_QUEST_PORT_STRANDS.map((rows, i) => <g key={i} data-port-thread={i ? 'bow' : 'feet'}>
      {rows.map(([d, body], k) => <g key={k} clipPath={body ? `url(#${id}${i}${k})` : undefined}>
        {body ? <clipPath id={`${id}${i}${k}`}><path d={body} /></clipPath> : null}
        <BeatQuestPortInk d={d} k={BEAT_QUEST_PORT_FINE} pathLength="1" />
      </g>)}
    </g>)}
  </g>;
};
// 予告と同じ確定済みの技を読む。演出画面では次の手を先に見せない。
const beatQuestPortPose = foe => {
  const p = foe.port;
  if (!p || foe.hp <= 0 || foe.kind !== 'boss') return null;
  const i = beatQuestPortIndex(foe);
  if (p.no > 20) return i === 2 ? BEAT_QUEST_ISLAND_POSE[p.no] : null;
  if (p.no === 11) return i === 2 ? ['cradle', 'ゆりかご'] : i === 1 ? ['wave', '長ぐつ返し'] : null;
  if (p.no === 12) return i === 2 ? ['rewind', '巻きもどし'] : i === 1 ? ['tide', '潮路の環'] : null;
  if (p.no === 14) return i === 2 ? ['storm', '嵐'] : i === 1 ? ['vine', 'しおり抜き'] : null;
  if (p.no === 13 && i === 2) return ['mast', '帆柱倒し'];
  if (p.no === 15 && i === 2) return ['net', '投網'];
  if (p.no === 16 && p.awake) return i === 2 ? ['breaker', '大波'] : i === 0 ? ['throw', '寝ぼけ投げ'] : null;
  if (p.no === 17) return i === 2 ? ['chord', '和音'] : i === 1 ? ['tune', 'ためる'] : null;
  if (p.no === 18) return i === 2 ? ['surf', '沖つ波'] : i === 1 ? ['wind', '逆風'] : null;
  if (p.no === 19 && i === 2) return ['shadow', '影縫い'];
  if (p.no === 20) return p.rest ? ['rest', 'ひと休み'] : i === 2 ? ['spout', '潮吹き'] : ['air', '息 ' + (p.breath || 0)];
  return null;
};
const BeatQuestPortSignal = ({ pose, air, back = false }) => {
  const [kind, label] = pose;
  // 小さい端末の周回では弱体の札が2枚並ぶ。実際の札と予測の間の空きに合図を寄せる。
  const alert = React.useRef(null);
  React.useLayoutEffect(() => {
    const tag = alert.current, field = tag.closest('.bqp-field');
    if (!field) return;
    const others = [...field.querySelectorAll('.bqp-sub>.tag,.bqp-sub>.steps,.bqp-next,.bqp-order,.bqis-score,.bqp-pred'), ...(field.parentElement ? field.parentElement.querySelectorAll('.bqp-plate') : [])]; // 敵の名前の帯の下にも隠れない(背の高い体の横画面)
    const fit = () => {
      tag.style.translate = '';
      const a = tag.getBoundingClientRect(), b = field.getBoundingClientRect();
      let lo = b.top, hi = b.bottom;
      for (const item of others) {
        const r = item.getBoundingClientRect();
        if (r.left >= a.right || r.right <= a.left || !r.height) continue;
        if (item.matches('.bqp-pred')) hi = Math.min(hi, r.top - 2);
        else lo = Math.max(lo, r.bottom + 2);
      }
      const y = Math.min(Math.max(a.top, lo), hi - a.height);
      if (y !== a.top) tag.style.translate = '0 ' + (y - a.top) + 'px';
    };
    fit();
    const watcher = new ResizeObserver(fit);
    for (const el of [field, tag, ...others]) watcher.observe(el);
    return () => watcher.disconnect();
  });
  return <>
    <svg className={`bqpt-signal${back ? ' back' : ''}`} viewBox="0 0 1000 1000" aria-hidden="true">
      {kind === 'mast' && <g className="mast" stroke="#623430" strokeWidth="55" strokeLinecap="round">
        <path d="M510 890V90M240 234H770" /><path d="M500 890V90M240 222H770" stroke="#ffca78" strokeWidth="21" />
        <path d="M540 100L886 315L540 265Z" strokeWidth="12" fill="#ff7149" />
      </g>}
      {kind === 'net' && <g className="flare" stroke="#ffdc70" strokeWidth="16" fill="none">
        {[-2,-1,0,1,2].map(j=><ellipse key={j} cx="500" cy="535" rx="158" ry="424" transform={`rotate(${j*36} 500 535)`} />)}
      </g>}
      {['breaker','surf','wind','throw'].includes(kind) && <g className="surge" stroke="#a4ffff" strokeWidth="24" fill={kind==='wind'?'#98ffc97d':'#20bfff9e'}>
        <path d="M35 810Q129 178 484 327Q230 361 337 610T965 770Q536 1010 35 810Z" />
        <path d="M61 728Q252 439 422 780T947 760" fill="none" stroke="white" />
      </g>}
      {(kind === 'chord' || kind === 'tune') && <g className="flare" stroke="#ffe490" strokeWidth="18" fill="#b578ff">
        {[0,1,2].map(j=><g key={j} transform={`translate(${154+j*342} ${324-(j%2)*135})`}>
          <circle r="75" /><path d="M69 0V-170L168 -112" fill="none" strokeWidth="33" />
        </g>)}
      </g>}
      {kind === 'shadow' && <g className="flare" stroke="#ff93e2" fill="none" strokeWidth="25">
        <circle cx="494" cy="480" r="327" strokeDasharray="92 22" /><path d="M494 74V331M494 625V878M90 480H333M652 480H903" />
      </g>}
      {kind === 'cradle' && <g className="flare" fill="#94fcff44" stroke="#baffff" strokeWidth="20">
        <circle cx="500" cy="515" r="210" /><path d="M310 530Q500 730 690 530Q500 849 310 530" />
      </g>}
      {(kind === 'wave' || kind === 'tide') && <g className="flare" fill="none" stroke="#bdf8ff" strokeWidth="20">
        <ellipse cx="500" cy="800" rx="464" ry="105" /><ellipse cx="500" cy="742" rx="369" ry="79" />
      </g>}
      {kind === 'rewind' && <g stroke="#fff0a0" strokeWidth="27" fill="none" strokeLinecap="round">
        <circle cx="500" cy="500" r="423" strokeDasharray="30 81" />
        <path className="clock" d="M500 235V500L666 578M151 496A349 349 0 0 1 500 151M151 496L88 383M151 496L252 396" />
      </g>}
      {kind === 'storm' && <>
        {[[186,467],[510,232],[814,467]].map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
          <circle className="flare" r="124" fill="#ff002caa" style={{filter:"blur(18px)"}} />
          <circle r="47" fill="#ffecc1" />
        </g>)}
        <g className="petals">{Array.from({length:12}, (_, i) => <path key={i} transform={`rotate(${30*i} 500 500) translate(500 ${i%2 ? 42 : 111})`} d="M0 0Q33 -46 80 -12L64 1L86 15Q42 52 0 0" fill={i%2 ? '#ff4a74' : '#ffbdd8'} stroke="#ffe7de" strokeWidth="6" />)}</g>
      </>}
      {kind === 'spout' && <path className="flare" d="M214 437Q191 142 446 99Q735 77 776 373" fill="none" stroke="#beffff" strokeWidth="31" strokeLinecap="round" />}
      {Array.from({length:3*air}, (_, i) => <circle key={i} className="foam" cx={90 + i*173%835} cy={882 + i%3*25} r={16 + i*11%24} fill="#56eaff88" stroke="#dcffff" strokeWidth="8" style={{animationDelay: -i*.31+'s'}} />)}
    </svg>
    <span ref={alert} className="bqpt-alert">{label}</span>
  </>;
};
// 根元は花の下、先端は実際に強化を外す子の立ち位置。縦横と手番による並び替えに追従する。
const BeatQuestPortVine = ({ target }) => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const svg = ref.current, field = svg.parentElement;
    const draw = () => {
      const root = field.querySelector('.bqfl.port14'), to = field.querySelector('.bqp-allies .p'+target);
      if (!root || !to) return;
      const r = root.getBoundingClientRect(), a = to.getBoundingClientRect(), b = svg.getBoundingClientRect();
      const x = r.left + r.width*.32 - b.left, y = r.top + r.height*.54 - b.top;
      const X = a.left + a.width*.65 - b.left, Y = a.top + a.height*.43 - b.top;
      svg.querySelector('path').setAttribute('d',`M${x} ${y} C${x-43} ${y-40} ${X+56} ${Y+32} ${X} ${Y} q-10 -12 4 -15 q11 1 5 9`);
    };
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(field);
    return () => watch.disconnect();
  }, [target]);
  return <svg ref={ref} className="bqpt-vine" aria-hidden="true"><path pathLength="1" fill="none" stroke="#63ffd9" strokeLinecap="round" strokeWidth="4" /></svg>;
};
// シールド: 体を包む泡。n … 残りの枚数だけ、外側へ輪が重なる
const BeatQuestPortBubble = ({ n = 1 }) => <g data-beat-quest-port-bubble={n}>
  <ellipse cx="500" cy="560" rx="430" ry="420" fill="#8fe4ff24" stroke="#c9f5ff" strokeWidth="8" />
  {Array.from({ length: n - 1 }, (_, i) => <ellipse key={i} cx="500" cy="560" rx={430 + 26 * (i + 1)} ry={420 + 24 * (i + 1)} fill="none" stroke="#8fdcff" strokeWidth="7" opacity={0.85 - i * 0.2} />)}
  <path d="M205 400Q250 260 380 205" fill="none" stroke="#ffffffd0" strokeWidth="22" strokeLinecap="round" /><circle cx="790" cy="770" r="20" fill="#ffffff90" />
</g>;
const BeatQuestPortSign = ({ foe, lit }) => {
  const p = foe.port;
  if (p.no > 20) return <BeatQuestIslandSign foe={foe} />;
  if (p.no === 20 && p.untied && !p.rest) return null;
  const sign = {
    11: () => p.sh > 0 ? <BeatQuestPortBubble /> : null,
    13: () => p.sh > 0 ? <BeatQuestPortBubble n={p.layers} /> : null,
    14: () => beatQuestPortIndex(foe) === 2 ? <path d="M510 55h66v210l-33-32-33 32Z" fill="#eb4253" stroke="#ffdc6e" strokeWidth="7" /> : null,
    16: () => p.awake ? <path d="M687 67l57-45-22 69 50 12-80 50 19-54Z" fill="#ffdc66" stroke="#853133" strokeWidth="9" /> : null,
    17: () => <g strokeLinecap="round">
      {[424, 464, 504].map((x, i) => {
        const on = p.open || !!lit?.[i];
        return <path key={x} d={`M${x} ${379 + i * 5}L${x - 14} ${624 + i * 12}`} stroke={on ? '#ffdf49' : '#98e6fa'} strokeWidth={on ? 11 : 4} />;
      })}
    </g>,
    18: () => <>{p.sh > 0 ? <BeatQuestPortBubble /> : null}<g transform={foe.el === 'water' ? 'translate(0 -68)' : undefined} strokeLinecap="round">
      <path d="M78 878Q156 829 283 865T531 882Q667 834 755 859T944 874C832 963 664 920 510 944S162 922 78 878Z" fill={foe.el === 'water' ? '#36dfff5c' : '#9bffd83d'} />
      <path d="M103 869Q169 840 256 858T397 891M620 859Q719 836 775 866T902 887" fill="none" stroke={foe.el === 'water' ? '#94faff' : '#c6ffdd'} strokeWidth="7" />
      <path d="M211 903q52 17 104 9M694 901q40 14 91 15" fill="none" stroke="#ffffffb0" strokeWidth="5" />
    </g></>,
    19: () => foe.hp > 0 ? <BeatQuestPortThreads /> : null,
    20: () => p.untied ? <g stroke="#b4f6ff" strokeWidth="7" fill="#65d4ff55"><circle cx="773" cy="702" r="67" /><circle cx="868" cy="607" r="31" /></g> : <BeatQuestPortKnot aim={p.rest} />,
  }[p.no];
  return sign ? <svg className="bqpt-sign" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet" aria-hidden="true">{sign()}</svg> : null;
};
const BeatQuestPortNotice = ({ cue }) => (
  <span className={`bqpt-cue${cue.hot ? ' hot' : ''}${cue.who ? ' one' : ''}`} role="status">
    <b style={cue.who && cue.name.length > 8 ? { letterSpacing: '-.14em' } : undefined /* 9字の名前だけ、縦320の幅に詰める */}>{cue.name}</b><small>{cue.who ? <i>{cue.who}・</i> : null}{cue.text}</small>
  </span>
);
// ボスの特徴が起きた手に、場面へ重ねる知らせ。1手に1つ(戦況がいちばん変わる物から)
//   log.drain は2つある: { guts, hp } … ボスがガッツを吸った / true … 味方の技が敵の攻撃を下げた(第1章から)。知らせは前の物だけ
const beatQuestPortStampOf = (log) => {
  if (log.revive) return { k: 'revive', t: '時を巻きもどした！' };
  if (log.shield) return log.shield === 'break' ? { k: 'break', t: 'シールドが割れた！' } : { k: 'hold', t: 'シールドで防がれた' };
  if (log.stole) return { k: 'steal', t: '強化を奪われた！', s: '敵の攻撃アップ' };
  if (log.port === 'seal') return { k: 'steal', t: '技を縫いとめられた！' };
  if (log.port === 'wake') return { k: 'steal', t: '目を覚ました！' };
  if (log.port === 'chord') return { k: 'break', t: '弦がそろった！', s: '弦のシールドが開いた' };
  if (log.port && Object.hasOwn(BEAT_QUEST_ISLAND_STAMPS, log.port)) return beatQuestIslandStamp(log);
  if (log.drain && Number.isFinite(log.drain.cage)) return { k: 'steal', t: 'ガッツを飛ばされた！', s: `かご ${log.drain.cage}` };
  if (log.drain && log.drain.guts > 0) return { k: 'steal', t: 'ガッツを吸われた！', s: log.drain.hp > 0 ? `敵のライフ +${log.drain.hp.toLocaleString()}` : '' };
  if (log.tide) return { k: 'hold', t: '満ち潮になった！', s: 'シールドを張り直した' };
  return null;
};
const beatQuestPortMemberMark = (b, i) => {
  const p = b.foe.port;
  if (!p || b.over || b.foe.kind !== 'boss' || b.members[i].hp <= 0) return undefined;
  if (p.no === 17) return p.marks[i] ? 'lit' : 'wait';
  if (p.no === 19 && (p.seal ? p.seal.i === i || p.seal2?.i === i : beatQuestPortIndex(b.foe) === 2 && beatQuestPortSealTarget(b) === i)) return 'thread';
  return undefined;
};
const BEAT_QUEST_PORT_BATTLE_CSS = `
.bqv-bar .bqpt-sh{position:absolute;left:0;top:0;bottom:46%;z-index:2;background:linear-gradient(#f2feff,#7fdcff 45%,#3aa6e6);box-shadow:inset 0 0 0 1px #ffffffb0;opacity:.92}
.bqp-sub .tag.shield{background:#0f4a78;color:#dff6ff}
.mhqs .brace-stamp[data-beat-quest-port-stamp]{top:78%;font-size:min(9cqw,13cqh,46px);line-height:1.1;color:#eefbff;-webkit-text-stroke-color:#12497a}.mhqs .brace-stamp[data-beat-quest-port-stamp=revive]{color:#fff3c4;-webkit-text-stroke-color:#5a2478}
.mhqs .brace-stamp[data-beat-quest-port-stamp=steal]{color:#ffe1f2;-webkit-text-stroke-color:#5c123f;animation-delay:1.05s}.mhqs .brace-stamp[data-beat-quest-port-stamp=hold]{animation-delay:.95s}
.mhqs .brace-stamp[data-beat-quest-port-stamp][data-by=foe]{top:18.5%}
/* 横長では、数字が上の中ほどか右下に出るので、味方の番は左下。敵の番は下にライフの札が並ぶので、技の名前のすぐ下 */
@container bqps (min-aspect-ratio:1/1){.mhqs .brace-stamp[data-beat-quest-port-stamp]{top:87%;left:22%;font-size:min(4cqw,9cqh,36px)}.mhqs .brace-stamp[data-beat-quest-port-stamp][data-by=foe]{top:18%;left:21%;font-size:min(3.7cqw,9cqh,34px)}}
.mhqs .brace-stamp[data-beat-quest-port-stamp] small{display:block;margin-top:4px;font-size:.46em;text-align:center;-webkit-text-stroke-width:5px}
.bqpt-pose{position:absolute;inset:0;transform-origin:50% 94%;transition:scale .32s,rotate .32s;scale:var(--swell,1)}
.bqpt-signal,.bqpt-vine{position:absolute;inset:0;z-index:2;width:100%;height:100%;overflow:visible;pointer-events:none}
.bqpt-alert{position:absolute;z-index:3;top:14%;right:85%;white-space:nowrap;border:2px solid #ffdf9c;border-radius:12px;padding:2px 7px;background:#56213e;color:#fff4c4;font:bold 13px/1.2 sans-serif;box-shadow:0 2px 4px #28103980;pointer-events:none}
@container bqcamp (max-height:380px) and (max-width:700px){.bqpt-aim{translate:0 -36px}}
@container bqcamp (max-height:380px) and (max-width:700px){.bqpt-alert{font-size:11px;padding:1px 4px}}
[data-pose=air] .bqpt-alert,[data-pose=rest] .bqpt-alert{background:#113155;border-color:#84ebff;color:white}
[data-pose=spout] .bqpt-pose{rotate:10deg;animation:bqptTremble .12s alternate infinite}
[data-pose=rest] .bqpt-pose{animation:bqptPant .84s ease-in-out alternate infinite}
.bqpt-signal .mast{transform-origin:50% 89%;animation:bqptLean .9s ease-in-out infinite alternate}
.bqpt-signal .surge{animation:bqptSwell .8s ease-in-out infinite alternate}
@keyframes bqptLean{from{transform:rotate(-9deg)}to{transform:rotate(-38deg)}}
@keyframes bqptSwell{from{transform:translate(4%,12%)}to{transform:translate(-4%,-9%)}}
:is([data-pose=mast],[data-pose=net],[data-pose=shadow]) .bqpt-pose{rotate:-7deg;filter:drop-shadow(0 0 6px #ff82d3)}
:is([data-pose=breaker],[data-pose=surf],[data-pose=chord]) .bqpt-pose{animation:bqptRock .35s ease-in-out infinite alternate;filter:drop-shadow(0 0 5px #66ebff)}
[data-pose=cradle] .bqpt-pose{animation:bqptRock 1s ease-in-out alternate infinite}
[data-pose=wave] .bqpt-pose,[data-pose=tide] .bqpt-pose{scale:1.09 .91}
[data-pose=rewind] .bqpt-pose{filter:drop-shadow(0 0 5px #ffc054)}
.bqpt-signal .clock{transform-origin:50% 50%;animation:bqptSpin 1.8s linear reverse infinite}
@keyframes bqptRock{from{rotate:-6deg}to{rotate:6deg}}
.bqpt-signal .petals{transform-origin:50% 50%;animation:bqptSpin 2.8s linear infinite}
.bqpt-signal .foam{animation:bqptRise 1.7s ease-out infinite}
.bqpt-signal .flare{animation:bqptGlow .55s ease-in-out infinite alternate}
.bqpt-vine path{stroke-dasharray:1;animation:bqptReach .66s ease-out both;filter:drop-shadow(0 1px 2px #00295f)}
@keyframes bqptReach{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes bqptTremble{from{translate:-1.6% 0}to{translate:1% -1%}}
@keyframes bqptPant{from{scale:1.03 .86}to{scale:.98 .97}}
@keyframes bqptSpin{to{transform:rotate(360deg)}}
@keyframes bqptRise{0%{opacity:0}25%{opacity:1}100%{opacity:0;transform:translateY(-28%)}}
@keyframes bqptGlow{from{opacity:.55}to{opacity:1;filter:drop-shadow(0 0 28px #fff)}}
@media(prefers-reduced-motion:reduce){.bqpt-pose,.bqpt-signal *,.bqpt-vine path{animation:none!important;transition:none}}

.bqpt-sign{position:absolute;inset:0;z-index:1;width:100%;height:100%;pointer-events:none}
.bqpt-aim{transform-origin:0 0;animation:bqptAim 1.1s ease-in-out infinite alternate}
@keyframes bqptAim{from{transform:scale(.88)}to{transform:scale(1.12)}}
.bqv-mast .bqpt-cue{display:flex;min-width:0;align-items:center;flex-direction:column;gap:1px;letter-spacing:0;line-height:1.15;font-size:13px;color:#ffe593}
.bqv-mast .bqpt-cue small{font:700 11px/1.2 sans-serif;color:#fff}
.bqv-mast .bqpt-cue.hot b{background:#ffdf7d;color:#382615;padding:1px 8px;border-radius:5px}
.bqp-mem[data-port-mark]::after{position:absolute;content:"";z-index:2;right:3px;bottom:2px;width:12px;height:12px;background:#241643;border:2px solid #c1b3da;transform:rotate(45deg)}
.bqp-mem[data-port-mark="lit"]::after{background:#ffdd62;border-color:white;box-shadow:0 0 5px #ffce3c}
.bqp-mem[data-port-mark="thread"]::after{border-radius:50%;background:#ac76ec;border-color:#f5dcff;box-shadow:0 0 5px #b66aff}
.bqv-camp .bqv-tech .bqpt-tech-mark{display:inline-grid;place-items:center;flex:none;grid-area:icon;width:17px;height:17px;border-radius:4px;background:#ffde67;color:#3c2413;box-shadow:0 0 0 1px #4e3517,inset 0 0 0 1px #fff3a6;font:900 13px/1 sans-serif}
.bqv-camp .bqv-tech[data-port-attack="的"] .bqpt-tech-mark{border-radius:50%;background:#ffa6d2;color:#50172f;box-shadow:0 0 0 1px #641f50,inset 0 0 0 1px #fff3f8}
/* 敵、味方3体、予測の位置は第1章と同じ戦場の配置に従う。 */
/* 低い横は、行動順の列と予測の右端を分ける。 */
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){
 .bqp-wide[data-port-boss] .bqp-order{top:45px;gap:1px}
 .bqv-camp .bqp-wide[data-port-boss] .bqp-field .bqp-pred{right:30px;min-width:0;max-width:52cqw}
 .bqv-camp .bqp-wide[data-port-boss] .bqp-field .bqp-pred.def{max-width:58cqw;gap:1px 4px;padding:2px 6px;--pd:17px}
 .bqv-camp .bqp-wide[data-port-boss] .bqp-sub .bqp-next{gap:1px 2px;padding-inline:4px}
}
/* 封印で技の並びが変わっても、次の攻撃と行動順の分の高さを確保する。 */
@container bqcamp (max-height:745px) and (max-aspect-ratio:1/1){
 .bqv-camp .bqp-main[data-port-boss="19"][data-bq-turn="ally"]:not(.bqp-wide) .bqv-panel:has(>.bqv-techs){row-gap:1px;padding-block:2px max(2px,var(--mh-sa-bottom,0px))}
 .bqv-camp .bqp-main[data-port-boss="19"][data-bq-turn="ally"]:not(.bqp-wide) .bqv-tech:has(>.arm):not(.rest){padding-block:2px}
}
/* 縦の低い端末でも、周回中の行動順・次の一撃・3体を同時に見せる。 */
@container bqcamp (max-height:620px) and (max-aspect-ratio:1/1){
 .bqv-camp .bqp-main[data-port-boss]:not(.bqp-wide) .bqv-panel{gap:3px;padding-block:3px max(4px,var(--mh-sa-bottom,0px))}
 .bqv-camp .bqp-main[data-port-boss]:not(.bqp-wide) .bqv-techs{row-gap:3px}
 .bqv-camp .bqp-main[data-port-boss]:not(.bqp-wide) .bqv-tech:has(>.arm):not(.rest){padding-block:3px}
 .bqv-camp .bqp-main[data-port-boss]:not(.bqp-wide) .bqp-mem{padding-block:2px}
 .bqv-camp .bqp-main[data-port-boss]:not(.bqp-wide) .bqp-sub>.bqp-next{display:flex}
}
@container bqcamp (max-width:359px){
 .bqv-camp .bqv-mast .mh-screen-head h2:has(.bqpt-cue){visibility:visible;white-space:normal}
 .bqv-mast .bqpt-cue{font-size:12px;text-align:center;text-wrap:balance}
}
@container bqcamp (max-width:440px) and (max-height:745px) and (max-aspect-ratio:1/1){
 .bqv-camp .bqp-main[data-port-boss] .bqp-mem .marks:empty{display:none}
 .bqv-camp .bqp-main[data-port-boss] .bqv-panel:has(>.bqv-techs):has(.bqq-3){grid-template-columns:44px 107px minmax(0,1fr) 46px}
 .bqv-camp .bqp-main[data-port-boss] .bqv-panel:has(.bqq-3) .bqv-techs>.bqv-tech:not(.rest):nth-child(even){grid-column:3/5}
 .bqv-camp .bqp-main[data-port-boss] .bqv-panel>.bqq-3>.bqq-auto{grid-column:4;order:4;font-size:12px;padding:0}
 .bqv-camp .bqp-main[data-port-boss] .bqv-panel>.bqq-3>.bqgo b{font-size:15px;letter-spacing:-.03em}
 .bqp-main[data-port-boss] .bqp-field.foeturn .bqp-order{top:47px;gap:1px;--o:20px;--on:24px}
 .bqv-camp .bqp-main[data-port-boss] .bqp-field .bqd-tag.def{padding-block:3px;gap:1px 5px;--pd:18px}
}
.bqv-camp .bqv-mast .bqpt-cue{max-width:100%;white-space:normal;text-align:center;text-wrap:balance}
.bqv-camp .bqv-mast .bqpt-cue small{line-height:1.1}
/* 第3章の予告は、技の名前と手の2行だけ。狭い画面では、下の欄にも出ている「全体・単体」を省く */
.bqv-camp .bqv-mast .bqpt-cue.one :is(b,small){white-space:nowrap}.bqpt-cue.one i{font-style:normal}
@container bqcamp (max-width:379px){.bqpt-cue.one i{display:none}}
@container bqcamp (max-width:359px){.bqv-camp .bqv-mast .bqpt-cue.one b{font-size:11px;letter-spacing:-.06em}.bqv-camp .bqv-mast .bqpt-cue.one.hot b{padding:1px 4px}}
@container bqcamp (max-height:745px) and (max-aspect-ratio:1/1){
 .bqp-main[data-port-boss] .bqp-field:not(.foeturn) .bqp-order{--o:22px;--on:27px;gap:1px}
 .bqp-main[data-port-boss] .bqp-field:not(.foeturn) .bqp-foe-art.bqfl{--bh:clamp(48px,calc(100cqh - 146px),51cqh);--fbb:59px;--fr:7px}
 .bqp-main[data-port-boss] .bqp-field.foeturn .bqp-foe-art.bqfl{--bh:min(42cqh,calc(100cqh - 114px));--fbb:66px;--fr:98px}
 .bqp-main[data-port-boss] .bqp-field:not(.foeturn) .bqp-sub>.tag{padding-inline:2px;font-size:11px}
 .bqp-main[data-port-boss] .bqp-field:not(.foeturn) .bqp-sub{max-width:min(66cqw,calc(100cqw - 119px));gap:2px}
}
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){
 .bqp-wide[data-port-boss] .bqp-sub{max-width:80cqw;gap:2px}
 .bqp-wide[data-port-boss] .bqp-sub>.tag{font-size:11px;padding-inline:2px}
 .bqp-wide[data-port-boss] .bqp-field .bqp-foe-art.bqfl{--fr:33px;--bh:37cqh;--fbb:47px}
 .bqp-wide[data-port-boss] .bqp-field.foeturn .bqp-foe-art.bqfl{--bh:32cqh;--fbb:61px}
 .bqp-wide[data-port-boss] .bqp-field .bqp-allies :is(.p1,.p2){--b:30cqh;--h:23cqh}
 .bqp-wide[data-port-boss] .bqp-field.foeturn .bqp-allies .p2{--l:29cqw;--b:39cqh}
 .bqp-wide[data-port-boss] .bqp-field .bqp-allies .p0{--h:35cqh;--b:21cqh}
 .bqv-camp .bqp-wide[data-port-boss] .bqp-pred.def .t{gap:2px}
 .bqv-camp .bqp-wide[data-port-boss] .bqp-pred.def b{font-size:min(16px,calc(143px/var(--n)))}
}
@media(max-width:359px){.bqv-mast .bqpt-cue small{font-size:10px;letter-spacing:-.04em}}
@media(prefers-reduced-motion:reduce){.bqpt-aim{animation:none}}
`;

const BeatQuestPolishField = ({ b, pred, fp, active, icons, wide, onPred, onHurt = null, bare = false, quiet = false, foeAct = null, held = b.members, markKey = '', onMarks = null }) => {
  const foeTurn = !!(active && active.who === 'foe');
  const kind = BEAT_QUEST_RUN_KINDS[b.foe.kind || 'boss'] || BEAT_QUEST_RUN_KINDS.boss;
  const max = Math.max(1, b.foe.hpMax), hp = Math.max(0, b.foe.hp);
  const pct = (v) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  const weak = beatQuestElWeak((b.foe.el || beatQuestElOf(b.foe.sp))), marks = beatQuestPortTraitMarks(b), able = beatQuestMarkList(b, 'foe'), quirks = beatQuestQuirkMarks(b), pop = useBeatQuestMarkPop(markKey && `${markKey}|foe`, [...able, ...quirks.map((x) => ({ id: x.id, n: '', v: x.off ? 0 : 1 }))], quiet), timed = beatQuestBossTimed(b), sh = beatQuestPortBoss(b)?.sh > 0 ? beatQuestPortBoss(b) : null;
  const show = pred && !pred.heal && !pred.help;
  // 手前に立つ味方: 味方の番はその子、敵の番は狙われている子(全員に当たる技は真ん中)
  const n = b.members.length;
  const front = active && active.who === 'ally' ? active.i : foeTurn && fp && fp.target !== 'all' && fp.aim >= 0 ? fp.aim : Math.min(1, n - 1);
  const rest = b.members.map((_, i) => i).filter((i) => i !== front);
  const aim = fp && fp.target !== 'all' ? b.members[fp.aim] : null;
  const brace = !b.over && beatQuestBraceNow(b), braceOk = brace && (beatQuestBraceReady(b) || (!!foeTurn && beatQuestBraceAct(b, foeAct))), open = beatQuestBraceOpen(b); // 大技の構え・受け止める用意ができている・受け止めた後の「被ダメージ +30%」
  useBeatQuestBraceSe(brace && !quiet, `${b.run ? b.run.seed : ''}|${b.run ? b.run.step : ''}|${b.round}`);
  const next = fp && !b.over ? foeTurn ? <BeatQuestHurtTag b={b} fp={fp} bare={bare} brace={brace} braceOk={braceOk} onClick={onHurt} /> : <div data-beat-quest-foe-next className={`bqp-next${brace ? ` big${braceOk ? ' ok' : ''}` : ''}`}>
        {aim ? (typeof BeatQuestFace === 'function' ? <BeatQuestFace m={aim} size={32} /> : <img src={beatQuestFaceSrc(aim.sp)} alt="" />) : <em className="all">全員</em>}
        <div><small>{brace ? <><u className="fire" aria-hidden="true" />{foeTurn ? '敵の大技' : '次の大技'}</> : foeTurn ? '敵の攻撃' : <span>次の<i>敵の</i>攻撃</span>}<BeatQuestDanPips d={fp.dan} /></small><b>{fp.t.name}</b></div>
        <strong data-beat-quest-aim style={{ '--n': `${fp.lo < fp.v ? `${fp.lo}〜` : ''}${fp.v}`.length + 1 }}>−{fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v}</strong>
        {brace ? <span className="guard" data-beat-quest-brace={braceOk ? 'ok' : ''} role="img" aria-label={braceOk ? '受け止められる' : '守りか弱体で受け止められる'}><i /><em>{braceOk ? '受け止められる' : '守りか弱体で受け止める'}</em></span> : null}
      </div> : null;
  const bookmark = !b.over && beatQuestPortBoss(b)?.no === 14 && beatQuestPortIndex(b.foe) === 1;
  const buff = bookmark && BEAT_QUEST_ARM_BUFFS.find(id => b.members.some(m => m.hp > 0 && beatQuestArmOn(m.ab, id)));
  const vine = buff ? b.members.findIndex(m => m.hp > 0 && beatQuestArmOn(m.ab, buff)) : -1;
  const foeStage = beatQuestFoeStageOf(b.foe); // 山場の敵の見せ方(39-beat-quest-foe-look.jsx)。無い敵は今までの絵
  const stack = !foeTurn; // 味方の番は、左上の札の列の続きに置く
  return (
    <div className={`bqp-field${foeTurn ? ' foeturn' : ''}`} data-port-fin={beatQuestPortBoss(b)?.no === 20 && !b.foe.port.untied || undefined}>
      <div className={`bqp-bg${b.run && b.run.mugen ? ' mg' : ''}`} aria-hidden="true"><i className="bqp-sky" /><i className="bqp-near" /></div>
      {foeStage && beatQuestIslandBoss(b) ? <BeatQuestIslandField b={b} stage={foeStage} down={b.killed || hp <= 0} turn={foeTurn} brace={brace} open={open} wide={wide} /> : foeStage ? <BeatQuestFoeStage foe={b.foe} stage={foeStage} turn={foeTurn} lit={beatQuestPortBoss(b)?.no === 17 && beatQuestPortMarks(b)} brace={brace} open={open} down={b.killed || hp <= 0} /> : <><i className="bqfl-sun" aria-hidden="true" /><div className="bqp-foe-art" style={beatQuestFootGap(BEAT_QUEST_FOOT_GAP.FOE, b.foe.look || b.foe.sp, 0.045)}><i className="bqbr"><BeatQuestBodyImage stand sp={b.foe.look || b.foe.sp} className={`art${b.killed || hp <= 0 ? ' down' : ''}`} src={beatQuestMonImg(b.foe.look || b.foe.sp)} />{b.killed || hp <= 0 || Object.prototype.hasOwnProperty.call(BEAT_QUEST_BODY_ANCHORS, b.foe.look || b.foe.sp) ? null : <BeatQuestFoeLight sp={b.foe.look || b.foe.sp} src={beatQuestMonImg(b.foe.look || b.foe.sp)} />}</i></div></>}
      {vine >= 0 ? <BeatQuestPortVine target={vine === front ? 0 : rest.indexOf(vine)+1} /> : null}
      <div className="bqp-allies" aria-hidden="true">
        {b.members.map((m, i) => <div key={i} className={`f p${i === front ? 0 : rest.indexOf(i) + 1}${n === 1 ? ' solo' : ''}${m.hp <= 0 ? ' gone' : ''}${m.wield && m.sp !== 'Tiger' ? ' side' : ''}${fp && !b.over && m.hp > 0 && (fp.target === 'all' || fp.aim === i) ? ' aim' : ''}`} style={beatQuestFootGap(BEAT_QUEST_FOOT_GAP.MEM, m.wield && m.sp !== 'Tiger' ? '' : m.sp, 0)}><i className="bqbr"><BeatQuestSceneArt m={held[i]} size={BEAT_QUEST_POLISH_ART} className={m.hp <= 0 ? 'down' : ''} /></i></div>)}
      </div>
      {onMarks ? <button type="button" className="bqm-foe" data-beat-quest-foe-marks-open aria-haspopup="dialog" aria-label={`${b.foe.name}にいま効いている効果を見る`} onClick={onMarks} /> : null}
      <div data-beat-quest-foe className="bqp-plate" onClick={onMarks || undefined}>
        <p className="nm"><BeatQuestEl el={(b.foe.el || beatQuestElOf(b.foe.sp))} /><b style={{ '--n': Math.max(1, String(b.foe.name || '').length) }}>{beatQuestFoeNameWrap(b.foe.name)}</b>{kind.label && kind.label !== b.foe.name ? <small>{kind.label}</small> : null}
          {wide && beatQuestIslandSings(b) ? <BeatQuestIslandSong key={b.foe.acts} b={b} no={beatQuestIslandSings(b)} won={b.killed || hp <= 0} /> : null}
          <span className="hpn"><b data-beat-quest-foe-hp-num>{hp.toLocaleString()}</b>/{max.toLocaleString()}</span></p>
        <div className="bqv-bar" data-beat-quest-foe-hp>
          <i className="cur" style={{ width: pct(hp) }} />
          {sh ? <i className="bqpt-sh" data-beat-quest-foe-shield style={{ width: `${Math.max(4, (sh.sh / sh.shMax) * 100)}%` }} /> : null}
          {show && !sh ? <><i className="pred lo" style={{ left: pct(Math.max(0, hp - pred.lo)), width: pct(Math.min(hp, pred.lo)) }} /><i className="pred" style={{ left: pct(Math.max(0, hp - pred.hi)), width: pct(Math.max(0, Math.min(hp, pred.hi) - Math.min(hp, pred.lo))) }} /></> : null}
        </div>
      </div>
      <div className="bqp-sub">
        {b.run && b.run.foes.length > 1 ? <span data-beat-quest-run className="steps" role="img" aria-label={`${b.run.foes.length}戦のうち${b.run.step + 1}戦目`}>{b.run.foes.map((_, k) => <i key={k} className={k < b.run.step ? 'done' : k === b.run.step ? 'now' : ''} />)}</span> : null}
        {weak.length ? <span className="tag" data-beat-quest-weak>苦手{weak.map((w) => <BeatQuestEl key={w} el={w} s />)}</span> : null}
        {timed ? <span className={`tag${b.round >= beatQuestRoundsOf(b) ? ' last' : ''}`} data-beat-quest-rounds>{b.round >= beatQuestRoundsOf(b) ? '最後' : 'ターン'} <b>{b.round}/{beatQuestRoundsOf(b)}</b></span> : null}
        {b.run && b.run.mugen && beatQuestMugenRageNow(b) ? <span className="tag last" data-beat-quest-mugen-rage>敵の攻撃 +{beatQuestMugenRageNow(b)}%</span> : null}
        {marks.map((x, k) => <span key={k} className={`tag ${x.k}`}><BeatQuestTraitMark k={x.k} />{x.t}</span>)}
        {able.length || quirks.length ? <div onClick={onMarks || undefined}><BeatQuestMarkRow list={able} quirks={quirks} cap={(wide ? 6 : 5) + (quirks.length ? 1 : 0)} pop={pop} /></div> : null}
        {b.killed && beatQuestBossOverkill(b) ? <span data-beat-quest-overkill className="tag up">撃破! 残り{Math.max(0, beatQuestRoundsOf(b) - b.round + 1)}ターンで上乗せ</span> : null}
        {stack ? next : null}
      </div>
      {icons.length ? <div data-beat-quest-order className="bqp-order" role="group" aria-label="行動の順">{icons}</div> : null}
      {stack ? null : next}
      {show ? <BeatQuestDamageTag b={b} pred={pred} onClick={onPred} /> : pred ? <div data-beat-quest-pred className={`bqp-pred heal${pred.help ? ' help' : ''}`} style={{ '--n': pred.help ? pred.help.length : `${pred.lo.toLocaleString()}${pred.lo === pred.hi ? '' : `〜${pred.hi.toLocaleString()}`}`.length }} key={`${pred.lo}-${pred.hi}-${pred.help || ''}`}>
        <small>{pred.help ? `${pred.who}へ` : beatQuestPredictionLabel(pred.sup)}</small>
        <b>{pred.help ? beatQuestHelpPieces(pred.help) : `+${pred.lo === pred.hi ? pred.lo.toLocaleString() : `${pred.lo.toLocaleString()}〜${pred.hi.toLocaleString()}`}`}{pred.heal && (pred.sup === 'cheer' || pred.sup === 'guard') ? '%' : ''}</b>
      </div> : null}
    </div>
  );
};
const BEAT_QUEST_BOSS_SEEN = { key: '' }; // ボスの登場は1つの戦いで1回だけ
const BeatQuestBossIntro = ({ b, paused }) => {
  const key = b.run ? `${b.run.seed}|${b.run.step}|${b.foe.phase || 0}` : '';
  const due = !!key && b.foe.kind === 'boss' && !b.log.length && !b.over && !paused;
  const [on, setOn] = React.useState(false);
  React.useEffect(() => { if (!due || BEAT_QUEST_BOSS_SEEN.key === key) return undefined; BEAT_QUEST_BOSS_SEEN.key = key; if (BEAT_QUEST_CUT.on && BEAT_QUEST_CUT.on.boss) return undefined; /* 登場は、切り替えの演出(39-beat-quest-cut.jsx)が見せている */ if (beatQuestFoeStageOf(b.foe)) { setOn(beatQuestFoeFxMode() !== 'none'); return undefined; } /* 見せ方のある敵は、音と時間を BeatQuestFoeEntrance が持つ */ setOn(true); let slam = 0; const se = typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function', dB = BEAT_QUEST_SE.master; if (se && beatQuestFxKit()) { Audio_.fgPlaySeFile(beatQuestSeFile('boss-rise'), { db: dB - 7, now: true }); slam = setTimeout(() => Audio_.fgPlaySeFile(beatQuestSeFile('boss-slam'), { db: dB, now: true }), 300); } else if (se) Audio_.fgPlaySeFile('audio/se-raid-gong.mp3'); const t = setTimeout(() => setOn(false), 1350); return () => { clearTimeout(t); clearTimeout(slam); }; }, [due, key]);
  const stage = on ? beatQuestFoeStageOf(b.foe) : null; if (stage) return <BeatQuestFoeEntrance b={b} stage={stage} onDone={() => setOn(false)} />;
  return on ? <div className="bqp-boss" data-beat-quest-boss-intro onClick={() => setOn(false)}><BeatQuestBodyImage stand sp={b.foe.look || b.foe.sp} src={beatQuestMonImg(b.foe.look || b.foe.sp)} /><BeatQuestCelPlate el={beatQuestCelElOf(b.foe)} name={b.foe.name} at={420} /></div> : null;
};
// 仲間のカードの、ライフとガッツの動き。前に見せた数から今の数へ帯を動かし、増えた分・減った分を数字で出す(社長 12/30「EXとかサポスキルとか使ったときのゲージの変動がほしい」)。
//   見せ方だけ。進み方は待たせない(動いている間も技を選べる)。EXのゲージ(useBeatQuestExRise)と同じで、演奏や場面で画面が替わっても、前に見せた数を覚えておく(1つの戦いの間だけ。保存しない)
//   wait … 場面を見せている間は、前の数のまま待つ / snap … 「ガッツをためる」など、ほかの演出が動きを見せている間は、数だけ合わせる
//   plus … ラウンドの終わりに戻った分。技で使った分と混ぜず、使う → 戻る の順に分けて見せる
const BEAT_QUEST_GAUGE_SEEN = new Map();
// 動かす順。技で使った分と、ラウンドの終わりに戻った分(plus)を分ける。戻った分だけの時は1つ
const beatQuestGaugeSteps = (from, v, plus = 0) => { const mid = v - plus; return from === v ? [] : plus > 0 && mid >= 0 && mid !== from ? [[from, mid], [mid, v]] : [[from, v]]; };
const useBeatQuestGauge = (id, v, wait, snap, plus = 0) => {
  const seen = id ? BEAT_QUEST_GAUGE_SEEN.get(id) : undefined, [s, set] = React.useState(() => ({ at: Number.isFinite(seen) ? seen : v, d: 0, n: 0 })), cur = React.useRef(s.at), last = React.useRef(id);
  React.useEffect(() => {
    if (last.current !== id) { last.current = id; const p = BEAT_QUEST_GAUGE_SEEN.get(id); cur.current = Number.isFinite(p) ? p : v; }
    const from = cur.current, keep = () => { if (BEAT_QUEST_GAUGE_SEEN.size > 24) BEAT_QUEST_GAUGE_SEEN.clear(); if (id) BEAT_QUEST_GAUGE_SEEN.set(id, v); };
    if (snap || !beatQuestGaugeSteps(from, v).length) { cur.current = v; keep(); set((q) => (q.at === v && !q.d ? q : { at: v, d: 0, n: 0 })); return undefined; }
    if (wait) { set((q) => (q.at === from && !q.d ? q : { at: from, d: 0, n: 0 })); return undefined; }
    keep();
    const steps = beatQuestGaugeSteps(from, v, plus); let raf = 0, k = 0, t0 = performance.now() + 120, shown = -1;
    const tick = () => {
      const now = performance.now(), [a, z] = steps[k], t = Math.max(0, Math.min(1, (now - t0) / 420)), at = Math.round(a + (z - a) * (1 - (1 - t) * (1 - t)));
      cur.current = at; if (at !== shown || t === 0) { shown = at; set((q) => (q.at === at && q.d === z - a && q.n === k + 1 ? q : { at, d: z - a, n: k + 1 })); }
      if (now - t0 < (k < steps.length - 1 ? 800 : 1300)) { raf = requestAnimationFrame(tick); return; }
      if (++k < steps.length) { t0 = now; raf = requestAnimationFrame(tick); return; }
      cur.current = v; set({ at: v, d: 0, n: 0 });
    };
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); if (k < steps.length) cur.current = v; };
  }, [id, v, wait, snap]);
  return s;
};
const BeatQuestGaugeGain = ({ g, kind }) => <em key={g.n} className={`gn ${kind} ${g.d > 0 ? 'up' : 'dn'}`} data-beat-quest-gain={kind}>{g.d > 0 ? '+' : '−'}{Math.abs(g.d)}</em>;
// 印の並びを、場面が終わってから入れる
const BeatQuestMarkMem = ({ b, i, markKey, wait, onMarks, ...rest }) => { const able = beatQuestMarkList(b, i), pop = useBeatQuestMarkPop(markKey && `${markKey}|${i}`, able, wait); return <BeatQuestPolishMem {...rest} able={able} pop={pop} onMarks={onMarks ? (e) => onMarks(e, i) : null} />; };
const BeatQuestPolishMem = ({ m, portMark, now, foeEl, inc = null, hate = 0, aimed = false, ex = null, gauge = null, able = [], pop = null, onMarks = null }) => {
  const g = Number.isFinite(m.guts) ? m.guts : beatQuestGutsMaxOf(m), G = gauge || { id: '', wait: false, snap: true, plus: 0 }, life = useBeatQuestGauge(G.id && `${G.id}|hp`, m.hp, G.wait, G.snap), gut = useBeatQuestGauge(G.id && `${G.id}|guts`, g, G.wait, G.snap, G.plus), name = m.name || beatQuestMonName(m.sp);
  const el = beatQuestElOf(m.sp), vs = beatQuestElVs(el, foeEl), hl = m.hp > 0 ? beatQuestHateLevel(hate) : 0;
  const danger = !!(inc && m.hp > 0 && inc.out);
  const pct = (v, max) => `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%`;
  return (
    <div data-beat-quest-mem data-port-mark={portMark} className={`bqp-mem${now ? ' now' : ''}${m.hp <= 0 ? ' down' : ''}${danger ? ' danger' : ''}`} style={ex ? { '--c': beatQuestExTint(m.sp) } : undefined} data-beat-quest-marks-open={onMarks ? '' : undefined} onClick={onMarks ? (e) => { if (!e.target.closest('button:not(.marks)')) onMarks({ currentTarget: e.currentTarget.querySelector('.marks') }); } : undefined}>
      <p className="nm" data-beat-quest-el-vs={vs || undefined}><b {...beatQuestNmFit(name)}>{name}</b><BeatQuestEl el={el} s />{vs === 'good' || vs === 'bad' ? <i className={`vs ${vs}`} data-beat-quest-vs={vs} role="img" aria-label={vs === 'good' ? '得意' : '苦手'} /> : null}<small>Lv.{m.lv}</small></p>
      <p className="lf"><b>{life.at}</b>{life.d ? <BeatQuestGaugeGain g={life} kind="hp" /> : <small>/{m.hpMax}</small>}</p>
      <div className="bqv-bar" data-beat-quest-mem-hp role="img" aria-label={`ライフ ${m.hp}/${m.hpMax}`}><i style={{ width: pct(life.at, m.hpMax) }} />{inc && m.hp > 0 && !life.d ? (() => { const up = inc.up || 0, v = Math.max(0, inc.v - up), lo = Math.max(0, inc.lo - up); return <><i className="pred" style={{ left: pct(Math.max(0, m.hp - v), m.hpMax), width: pct(Math.min(m.hp, v) - Math.min(m.hp, lo), m.hpMax) }} /><i className="pred lo" style={{ left: pct(Math.max(0, m.hp - lo), m.hpMax), width: pct(Math.min(m.hp, lo), m.hpMax) }} /></>; })() : null}</div>
      <div className="gt">{gut.d ? <BeatQuestGaugeGain g={gut} kind="guts" /> : <small>ガッツ</small>}<div className="bqv-bar"><i style={{ width: pct(gut.at, beatQuestGutsMaxOf(m)) }} /></div><b>{gut.at}</b></div>
      {ex ? <BeatQuestExGauge m={m} {...ex} /> : null}
      {((row) => (onMarks ? <button type="button" className="marks" aria-haspopup="dialog" aria-label={`${name}にいま効いている効果を見る`}>{row}</button> : <div className="marks">{row}</div>))(<BeatQuestMarkRow list={able} cap={4 - (danger ? 1 : 0) - (hl ? 1 : 0)} pop={pop || { pop: [], hold: [] }}>{danger ? <span className="danger">{inc.outLo ? '倒れる' : '危険'}</span> : null}{hl ? <span data-beat-quest-hate className={`bqv-chip hate${aimed ? ' aim' : ''}`} role="img" aria-label={`ヘイト${hl}`}><BeatQuestFlames n={hl} /></span> : null}</BeatQuestMarkRow>)}
    </div>
  );
};
// 戦いの画面の中身(操作の板 panel を除く)。戦いの画面と、演奏の後ろに敷く画面の両方で使う(並びが同じなので、移っても位置が動かない)
const BeatQuestBattleView = ({ b, pred, live, showLog = true, panel = null, cuePaused = false, exPick = [], exBeat = null, onEx = null, onPred = null, onHurt = null, bare = false, foeAct = null, hold = null, loot = 0, gaugeSnap = false, onMarks = null }) => { // loot … 戦利品を選んでいる間は候補の数(39-beat-quest-loot.jsx)
  const wide = useBeatQuestWideView(), held = BEAT_QUEST_WIELD.hands(b, hold); // held … 選んでいる技の武器を持った隊員(絵だけ)
  const now = beatQuestTurnNow(b);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const fp = beatQuestPredictFoe(b, now && now.who === 'foe' ? foeAct : null);
  const foeEl = (b.foe.el || beatQuestElOf(b.foe.sp));
  const nameOf = (m) => m.name || beatQuestMonName(m.sp);
  const icons = beatQuestOrderIcons(b, !live), exReady = !live && now && now.who === 'ally' ? beatQuestExReady(b) : [], exTrio = !!b.armed && b.members.length > 2 && b.members.every((m) => m.hp > 0 && m.x >= BEAT_QUEST_EX_RULE.max);
  const active = !live && now ? now : null;
  const foeTurn = active && active.who === 'foe';
  const turnToken = active ? `${beatQuestSceneKey(b)}|${b.round}|${active.who}|${active.i}` : '';
  const turnLabel = !active ? '' : foeTurn ? '敵のターン' : `${nameOf(b.members[active.i])}のターン`;
  const hurtOf = (i) => (live ? 0 : beatQuestHurtOf(last, i));
  const foeView = (<>
          <BeatQuestRunSteps run={b.run} foe={b.foe} />
          {!live && !wide && icons.length ? <div data-beat-quest-order className="bqv-order"><small>行動の順</small>{icons}</div> : null}
          {icons.length ? <div data-beat-quest-order-wide className="bqv-order r"><small>行動の順</small>{icons}</div> : null}
          <BeatQuestFoeCard b={b} pred={pred} fp={fp} hit={!live && last && last.k === 'ally'} live={live} active={foeTurn} />
  </>);
  const log = showLog && last ? (
    <div key={beatQuestSceneKey(b)} data-beat-quest-log className={`mhqb-log ${last.k}`} role="region" aria-label="戦いの記録" tabIndex={wide ? 0 : undefined}>
      {beatQuestBattleLogText(last, b, true)}
    </div>
  ) : showLog && !live && b.foe.phase === 0 ? (
    <div className="mhqb-log foe" role="status">ムー「この歌だけは、終わらせぬ。」</div>
  ) : null;
  const backdrop = beatQuestStoryBattleBgStyle(b);
  // この手でラウンドが終わったか(武器の仕組みの戦いは、全員に決まったガッツが戻る)。満タンまで戻った時は、分けずに増えた分だけを出す
  const gaugeAt = React.useRef(b.round), gaugePlus = !!b.armed && b.round > gaugeAt.current && !cuePaused; React.useEffect(() => { if (!cuePaused) { const t = setTimeout(() => { gaugeAt.current = b.round; }, 0); return () => clearTimeout(t); } return undefined; }, [b.round, cuePaused]);
  const markKey = b.run ? `${b.run.seed}|${b.run.step}|${b.bossId || ''}|${b.foe.phase || 0}` : '';
  if (!live && beatQuestPolishMode() === 'new') return (
    <div className={`bqv-main bqp-main${wide ? ' bqp-wide' : ''}`} data-port-boss={beatQuestPortBoss(b)?.no} data-bqlo={loot || undefined} data-bq-turn={active ? active.who : undefined} style={backdrop}>
      <BeatQuestPolishField b={b} pred={pred} fp={fp} active={active} icons={icons} wide={wide} onPred={onPred} onHurt={onHurt} bare={bare} quiet={cuePaused} foeAct={foeAct} held={held} markKey={markKey} onMarks={onMarks ? (e) => onMarks(e, 'foe') : null} />
      <div className="bqp-party" style={{ '--n': b.members.length }}>
        {b.members.map((m, i) => <BeatQuestMarkMem key={i} b={b} i={i} markKey={markKey} wait={cuePaused} onMarks={onMarks} portMark={beatQuestPortMemberMark(b, i)} m={m} now={!!(active && active.who === 'ally' && active.i === i)} foeEl={foeEl} inc={fp ? fp.inc[i] : null} hate={Array.isArray(b.hate) ? b.hate[i] : 0} aimed={!!fp && fp.target !== 'all' && fp.aim === i} ex={b.armed && Number.isFinite(m.x) ? { id: `${beatQuestExSeenKey(b)}|${i}`, trio: exTrio, wait: cuePaused, ready: exReady.includes(i), on: exPick.includes(i), beat: exBeat && (exBeat.i === i ? { key: exBeat.key, kind: exBeat.on ? 'on' : 'off', n: exBeat.list.length } : exBeat.on && exBeat.list.includes(i) ? { key: exBeat.key, kind: 'echo', n: exBeat.list.length } : null), onPick: onEx ? () => onEx(i) : null } : null} gauge={b.run ? { id: `${b.run.seed}|${b.run.step}|${b.bossId || ''}|${i}`, wait: cuePaused, snap: gaugeSnap || !b.log.length, plus: gaugePlus && m.hp > 0 && Number.isFinite(m.guts) && m.guts < beatQuestGutsMaxOf(m) && b.foe.port?.no !== 15 ? beatQuestArmGutsBack(m) : 0 } : null} />)}
      </div>
      {!last && b.foe.phase === 0 ? log : null}
      {panel}
      <BeatQuestTurnCue token={turnToken} label={turnLabel} foe={foeTurn} paused={cuePaused} />
      <BeatQuestBossIntro b={b} paused={cuePaused} />
    </div>
  );
  return (
    <div className={`bqv-main${wide ? ' bqv-wide' : ''}${!live && beatQuestPolishOn() ? ' bqk' : ''}`} data-bqlo={loot || undefined} data-bq-turn={active ? active.who : undefined} data-bq-ch2-battle-bg={backdrop ? '1' : undefined} style={backdrop}>
      <div className="bqv-cue-slot">{!live ? <BeatQuestTurnCue token={turnToken} label={turnLabel} foe={foeTurn} paused={cuePaused} /> : null}</div>
      <div className="bqv-scroll">
        <div className="bqv-R">
          {live ? foeView : <div className="bqv-field">{foeView}</div>}
        </div>
        <div className="bqv-L">
          {live && icons.length ? <div data-beat-quest-order className="bqv-order"><small>行動の順</small>{icons}</div> : null}
          {!live ? <div className="bqv-cast" aria-hidden="true">
            {b.members.map((m, i) => (
              <div key={i} className={`bqv-cast-figure${active && active.who === 'ally' && active.i === i ? ' now' : ''}`}>
                <BeatQuestSceneArt m={held[i]} className={m.hp <= 0 ? 'down' : ''} />
              </div>
            ))}
          </div> : null}
          <div className="bqv-party">
            {live ? null : <BeatQuestFoeAct key={`fact${b.log.length}`} log={last} aim={last && last.k === 'foe' ? last.aim : -1} />}
            {b.members.map((m, i) => <BeatQuestMemCard key={`${i}-${b.log.length}`} m={m} now={!!(now && now.who === 'ally' && now.i === i)} hurt={hurtOf(i)} foeEl={foeEl} inc={!live && fp ? fp.inc[i] : null} hate={Array.isArray(b.hate) ? b.hate[i] : 0} aimed={!live && !!fp && fp.target !== 'all' && fp.aim === i} />)}
          </div>
          {!wide || live ? log : null}
        </div>
      </div>
      {wide && !live ? log : null}
      {panel}
    </div>
  );
};

// 演奏の部品のいちばん奥に敷く戦いの画面(r1213-001 追記8)。叩くたびの光・小さなダメージ・ここまでのダメージ・敵の体力の棒をここで動かす。
//   光と数字は決まった数の要素(玉 10・数字 6)を使い回し、Web Animations で動かす(canvas を増やさない・番が終わったら手放す)
const BEAT_QUEST_BACK_ORBS = 6, BEAT_QUEST_BACK_NUMS = 4; // 数を減らした(描画の分・切り分けの計測)
const BeatQuestPlayBack = ({ quest }) => {
  React.useEffect(() => { BEAT_QUEST_TURN_LIVE.playing = true; return () => { BEAT_QUEST_TURN_LIVE.playing = false; BEAT_QUEST_TURN_LIVE.back = true; }; }, []);
  const st = typeof useBeatQuestStore === 'function' ? useBeatQuestStore() : null, cur = st && st.battle, kept = React.useRef(null);
  // 演奏が終わると、舞台が消える前(0.4秒ほど)に戦いの中身が次の番へ進む。奥の絵が次の子に入れ替わって見えないよう、消えるまでは演奏した番の様子のまま出す
  if (cur && quest.turnKey && beatQuestSceneKey(cur) === quest.turnKey) kept.current = { key: quest.turnKey, b: cur };
  const b = cur && kept.current && kept.current.key === quest.turnKey ? kept.current.b : cur;
  if (!b) return null;
  const now = beatQuestTurnNow(b) || { i: 0 };
  const pred = !quest.foe && quest.techId && b.members[now.i] ? beatQuestPredictAlly(b, now.i, beatQuestTechById(b.members[now.i].sp, quest.techId, b.members[now.i])) : null;
  const wide = useBeatQuestWideView();
  const fp = quest.foe ? beatQuestPredictFoe(b) : null;
  const hold = quest.act ? { i: quest.act.i, id: quest.act.techId } : quest.foe ? null : { i: now.i, id: quest.techId }, held = BEAT_QUEST_WIELD.hands(b, hold); // 選んだ時に持った武器のまま、演奏に入る
  const heroes = !quest.foe ? [now.i] : fp && fp.target === 'one' ? [fp.aim] : b.members.map((m, i) => (m.hp > 0 ? i : -1)).filter((i) => i >= 0);
  return (
    <div data-beat-quest-back aria-hidden="true" className="mhbq bqv-back">
      <ViewCss>{BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS}</ViewCss>
      {/* 戦いの画面は奥に薄く敷くだけ(社長「演奏中と同じサイズ感じゃないとやりづらいよ」)。レーンとノーツはふつうの演奏と同じ大きさで全面に出る */}
      <div className={`bqv-faint${wide ? ' wide' : ''}`}>
        <div style={{ padding: '8px 16px 0' }}><ScreenHead title="ビートクエスト" onBack={() => {}} backLabel="ビートクエストへ" compact /></div>{/* 演奏の奥に薄く敷く飾り(押せない)。横向きボタンはポーズの窓に置く */}
        <BeatQuestBattleView b={b} pred={pred} live showLog={false} hold={hold} />
      </div>
      <i className="bqv-dim" />
      {/* 舞台(社長「左に敵、右に味方…ノーツ押すごとに攻撃とダメージ演出は？」)。左に敵、右に攻撃している味方1体(敵のターンは狙われている子・全員に当たる技は3体を小さく)。
          レーンより奥に置き、叩くたびの動きは手前の部品(BeatQuestPlayFront)が Web Animations で動かす(canvas を増やさない) */}
      <div data-beat-quest-stage className={`bqv-stage${wide ? ' wide' : ''}`}>
        <div className="foe"><BeatQuestBodyImage sp={b.foe.look || b.foe.sp} src={beatQuestFoeImg(b.foe)} /></div>
        {heroes.length === 1 ? <div className="hero" data-i={heroes[0]}><BeatQuestSceneArt m={held[heroes[0]]} className="art" mirrored act attacking={!quest.foe} formFlash /></div>
          : <div className="hero many">{heroes.map((i) => <div key={i} className="one" data-i={i}><BeatQuestSceneArt m={held[i]} className="art" mirrored act attacking={!quest.foe} formFlash /></div>)}</div>}
      </div>
    </div>
  );
};

// 演奏の上の札をレーンの台形の外へ収める(社長 12/15)。root(演奏の場所いっぱいの箱)の中の [data-lane-fit="left"|"right"] の幅を、
//   その札の下端の高さでのレーンの左右のふち(rhythmProjectBoundary の外側の2本)から決める。
//   測るのは器の中の座標(offset*)なので、横向きボタンで器を回していても同じ形になる。札の間は 6px あける
// 「だれの「技」 叩いて防ぐ」を、狭い札で「だれの」と「」を省けるように分ける
const BeatQuestPlayLabel = ({ text }) => { const m = /^(.*?)の「(.*)」 ?(.*)$/.exec(text); return m ? <><i className="w">{m[1]}の</i><b><i className="q">「</i>{m[2]}<i className="q">」</i></b>{m[3] ? <> <em style={{ whiteSpace: 'nowrap' }}>{m[3]}</em></> : null}</> : text; }; // 「叩いて防ぐ」は途中で折らず、入らない時は丸ごと次の行へ
// 左上の札の技の名前を1行に収める(「すりぬけテレポー/ト」のように1字だけ折らない)。狭い札だけ。
//   ①字を少しずつ小さく(10px まで) ②それでも入らない名前は、顔の上の段へ移して札の幅いっぱいに ③それでも入らなければ、「・」の所か、2行が同じくらいの長さになる所で折る
const beatQuestPlayNameFit = (box) => {
  const nm = box && box.querySelector('.lb b'); if (!nm) return;
  box.removeAttribute('data-long'); nm.removeAttribute('style'); if (getComputedStyle(nm).display !== 'block') return; // 広い札は「だれの「技」 叩いて攻撃」の2行のまま
  nm.style.whiteSpace = 'nowrap';
  const size = () => { nm.style.fontSize = ''; const full = parseFloat(getComputedStyle(nm).fontSize) || 12; for (let v = full; ; v = Math.max(10, v - 0.5)) { nm.style.fontSize = `${v}px`; if (nm.scrollWidth <= nm.clientWidth) return true; if (v <= 10) return false; } };
  if (size()) return;
  box.setAttribute('data-long', ''); if (size()) return;
  const full = nm.scrollWidth; nm.style.whiteSpace = '';
  if (/・/.test(nm.textContent)) { nm.style.wordBreak = 'keep-all'; if (nm.scrollWidth <= nm.clientWidth + 1) return; nm.style.wordBreak = ''; } // 「・」がある名前は、そこで折る
  // 半分より少し広い所で折る(「ー」や「ッ」は行の頭に来られないので、1字あまりの余裕を持たせる)
  nm.style.maxWidth = `${Math.ceil(full / 2 + parseFloat(nm.style.fontSize) * 1.4)}px`;
};
const beatQuestLaneFit = (root) => {
  if (!root || typeof rhythmProjectBoundary !== 'function') return;
  const W = root.offsetWidth, H = root.offsetHeight; if (!(W > 0 && H > 0)) return;
  const lanes = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
  const edge = (y, side) => W * rhythmProjectBoundary(side === 'left' ? 0 : lanes, Math.max(0, Math.min(1, y / H)));
  root.querySelectorAll('[data-lane-fit]').forEach((el) => {
    const side = el.getAttribute('data-lane-fit');
    for (let k = 0; k < 2; k++) {
      const bottom = el.offsetTop + el.offsetHeight;
      const room = side === 'left' ? edge(bottom, 'left') - 6 - el.offsetLeft : el.offsetLeft + el.offsetWidth - (edge(bottom, 'right') + 6);
      const w = Math.max(56, Math.floor(room));
      if (side === 'left') el.style.width = `${w}px`; else el.style.maxWidth = `${w}px`;
    }
  });
  beatQuestPlayNameFit(root.querySelector('.bqv-turn'));
};
// 演奏の部品の手前(レーンより上)に出す物。BeatQuestTurnFx(演奏の部品の中の帯)から出す
// orb … 敵(防ぐ番は味方)へ飛ぶ光の玉を出すか(オプション「ダメージの玉」・r1226-151)。出さない時も、数字・ひるみ・ライフの棒は玉と別に動くので、出る時は同じ
const BeatQuestPlayFront = ({ quest, orb = true }) => {
  const wide = useBeatQuestWideView();
  const st = typeof useBeatQuestStore === 'function' ? useBeatQuestStore() : null;
  const b = st && st.battle;
  const rootRef = React.useRef(null), fxRef = React.useRef(null), runRef = React.useRef(null);
  React.useEffect(() => {
    const root = rootRef.current; if (!root || !b) return undefined;
        const fx = fxRef.current; const orbs = fx ? [...fx.querySelectorAll('i')] : []; const nums = fx ? [...fx.querySelectorAll('b')] : [];
    const hpGhost = root.querySelector('[data-beat-quest-band-hp] i.ghost');
    const hpBar = root.querySelector('[data-beat-quest-band-hp] i.cur'), hpNum = root.querySelector('[data-beat-quest-band-hp-num]');
    const main = root.closest('main');
    const runB = runRef.current ? runRef.current.querySelector('b') : null;
    const stage = main ? main.querySelector('[data-beat-quest-stage]') : null;
    const art = stage ? stage.querySelector('.foe') : root.querySelector('.bqv-band .face');
    const heroEls = stage ? [...stage.querySelectorAll('.hero, .hero .one')].filter((x) => !x.classList.contains('many')) : [];
    const party = main ? main.querySelector('[data-beat-quest-back] .bqv-party') : null;
    let ko = 0, kn = 0; const hp0 = b.foe.hp, max = Math.max(1, b.foe.hpMax); const anims = [];
    const keep = (a) => { anims.push(a); if (anims.length > 24) { const x = anims.shift(); try { x.cancel(); } catch (_) { /* もう終わっている */ } } };
    BEAT_QUEST_TURN_LIVE.on = (judgment, v, just = false) => {
      const L = BEAT_QUEST_TURN_LIVE; const color = just ? BEAT_QUEST_JUST_COLOR : BEAT_QUEST_JUDGE_COLOR[judgment] || '#fff';
      const rr = root.getBoundingClientRect();
      const hero = heroEls.length ? heroEls[L.n % heroEls.length] : party;
      const tgt = quest.foe || quest.help ? hero : art; const src = quest.foe ? art : quest.help ? null : hero; if (!tgt || typeof tgt.animate !== 'function') return;
      const ctr = (el) => { const r = el.getBoundingClientRect(); return [r.left - rr.left + r.width / 2, r.top - rr.top + r.height * 0.55, r]; };
      const [tx, ty, t] = ctr(tgt); const [fromX, fromY] = src ? ctr(src) : [rr.width / 2, rr.height - 90];
      const good = judgment !== 'MISS' && judgment !== 'BAD', amp = just ? 1.25 : judgment === 'MARVELOUS' ? 1 : judgment === 'EXCELLENT' ? 0.85 : judgment === 'GREAT' ? 0.65 : 0.45;
      // 攻める子が前へ出る・受ける側がひるむ(判定が良いほど大きく)。防げた時は味方がその場で受け止める
      if (good && src && typeof src.animate === 'function') keep(src.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${quest.foe ? 10 : -14 * amp}px)` }, { transform: 'translateX(0)' }], { duration: 200, easing: 'ease-out' }));
      // 味方だけを助ける技(help)は、玉を下から味方へ飛ばす。敵は揺らさず、数字の代わりに成績を出す
      // 当たった敵は揺れて白く光る(社長 12/15 ダメージの手ごたえ)。絵はレーンの奥の舞台なので、光ってもノーツは隠れない
      if (good && !quest.foe && !quest.help) keep(tgt.animate([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: `translateX(${-9 * amp}px) scale(${1 - 0.05 * amp})`, filter: `brightness(${(1.6 + 1.2 * amp).toFixed(2)}) saturate(.4)`, offset: 0.3 }, { transform: `translateX(${5 * amp}px)`, filter: 'brightness(1.3)', offset: 0.6 }, { transform: 'translateX(0)', filter: 'brightness(1)' }], { duration: 300, delay: 300, easing: 'ease-out' }));
      if (quest.foe && !good) keep(tgt.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(10px)', offset: 0.4 }, { transform: 'translateX(0)' }], { duration: 260, delay: 300, easing: 'ease-out' }));
      if (judgment !== 'MISS' && judgment !== 'BAD') {
        const o = orbs[ko++ % orbs.length];
        if (o) { o.style.setProperty('--c', quest.foe ? '#7dd3fc' : color); const sz = just ? 1.7 : judgment === 'MARVELOUS' ? 1.3 : judgment === 'EXCELLENT' ? 1.1 : judgment === 'GREAT' ? 0.9 : 0.7;
          // 敵のターンで防げた時は、玉が味方の手前で止まって弾ける(盾)
          const ex = quest.foe ? fromX + (tx - fromX) * 0.82 : tx, ey = quest.foe ? fromY + (ty - fromY) * 0.82 : ty;
          keep(o.animate([{ transform: `translate(${fromX}px,${fromY}px) scale(${sz})`, opacity: 1 }, { transform: `translate(${ex}px,${ey}px) scale(${sz * 0.7})`, opacity: 1, offset: 0.85 }, { transform: `translate(${ex}px,${ey}px) scale(${sz * (quest.foe ? 2.6 : 1.6)})`, opacity: 0 }], { duration: 380, easing: 'ease-in' })); }
      }
      if (!quest.foe && v > 0) {
        const n = nums[kn++ % nums.length];
        const nx = tx - 12, ny = t.top - rr.top + 10;
        if (n) { n.textContent = String(Math.max(1, Math.round(v))); const dx = ((L.n * 29) % 40) - 20;
          // 数字の大きさも判定の順(JUST MARVELOUS がいちばん大きく、色も替える)
          const ns = just ? 1.5 : judgment === 'MARVELOUS' ? 1.15 : judgment === 'EXCELLENT' ? 1 : 0.85; if (just) n.dataset.just = '1'; else delete n.dataset.just;
          keep(n.animate([{ transform: `translate(${nx + dx}px,${ny + 10}px) scale(${0.6 * ns})`, opacity: 0 }, { transform: `translate(${nx + dx}px,${ny}px) scale(${ns})`, opacity: 1, offset: 0.25 }, { transform: `translate(${nx + dx}px,${ny - 8}px) scale(${ns})`, opacity: 0 }], { duration: 700, delay: 300, easing: 'ease-out', fill: 'backwards' })); }
        life();
      }
      if ((quest.foe || quest.help) && L.n > 0) sum();
    };
    // 体力の棒: 赤はすぐ縮み、減った分は白く一瞬残ってから追いかける(ghost・CSS の遅れ)
    const sum = () => { const L = BEAT_QUEST_TURN_LIVE; if (runB) runB.textContent = quest.foe || quest.help ? `${Math.round((L.n ? Math.max(0, Math.min(1, L.w / L.n)) : 0) * 100)}%` : Math.round(L.dealt).toLocaleString(); };
    const life = () => {
      const left = Math.max(Number(quest.keep) || 0, hp0 - Math.round(BEAT_QUEST_TURN_LIVE.dealt));
      if (hpBar) hpBar.style.width = `${(left / max) * 100}%`;
      if (hpGhost) hpGhost.style.width = `${(left / max) * 100}%`;
      if (hpNum) hpNum.textContent = left.toLocaleString();
      sum();
    };
    BEAT_QUEST_TURN_LIVE.reset = () => { anims.splice(0).forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わっている */ } }); if (quest.foe) sum(); else life(); };
    return () => { BEAT_QUEST_TURN_LIVE.on = null; BEAT_QUEST_TURN_LIVE.reset = null; anims.forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わっている */ } }); };
  }, [quest, wide, orb]);
  // 札をレーンの台形の外へ収める。幅を決めてから下端の高さのレーンのふちで測り直す(2回)
  React.useLayoutEffect(() => {
    const root = rootRef.current; if (!root) return undefined;
    const fit = () => beatQuestLaneFit(root);
    fit(); const ts = [120, 500, 1200].map((ms) => setTimeout(fit, ms));
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null; if (ro) ro.observe(root);
    return () => { ts.forEach(clearTimeout); if (ro) ro.disconnect(); };
  }, [quest, wide, !!b]);
  if (!b) return null;
  return (
    <div ref={rootRef} data-beat-quest-front aria-hidden="true" className="bqv-front">
      {/* 左上の空き: 敵の札(顔・名前・ターン・ライフの棒)と、その下にだれの何の技か。叩いたときの玉は敵の絵(奥の舞台)へ飛ぶ。
          レーンの台形には重ねない(幅は beatQuestLaneFit が左のふちから測る・社長 12/15) */}
      <div data-lane-fit="left" className="bqv-lstack">
        <div data-beat-quest-band className={`bqv-band${quest.foe ? ' foe' : ''}`}>
          <span className="face"><img src={beatQuestFaceSrc(b.foe.look || b.foe.sp)} alt="" draggable={false} /></span>
          <div className="mid">
            <p><BeatQuestEl el={(b.foe.el || beatQuestElOf(b.foe.sp))} s /><b>{b.foe.name}</b><small>T{b.round}{beatQuestBossTimed(b) ? `/${beatQuestRoundsOf(b)}` : ''}</small></p>
            <div className="bqv-bar" data-beat-quest-band-hp><i className="ghost" style={{ width: `${Math.max(0, Math.min(100, (b.foe.hp / Math.max(1, b.foe.hpMax)) * 100))}%` }} /><i className="cur" style={{ width: `${Math.max(0, Math.min(100, (b.foe.hp / Math.max(1, b.foe.hpMax)) * 100))}%` }} /></div>
            <span className="hpn"><b data-beat-quest-band-hp-num>{Math.max(0, b.foe.hp).toLocaleString()}</b> / {b.foe.hpMax.toLocaleString()}</span>
          </div>
        </div>
        {quest.label ? (
          <div data-beat-quest-play-turn className={`bqv-turn${quest.foe ? ' foe' : ''}`}>
            {quest.mon ? <BeatQuestFace m={quest.mon} size={44} style={{ flex: '0 0 26px', width: 26, height: 26, borderRadius: 8 }} /> : quest.face ? <img src={quest.face} alt="" draggable={false} /> : null}
            <span className="lb"><BeatQuestPlayLabel text={quest.label} /></span>
          </div>
        ) : null}
      </div>
      {/* 右上の空き(ポーズの左): ここまでのダメージ / 敵の番は、ここまでの成績(r1223-878) */}
      <div ref={runRef} data-lane-fit="right" data-beat-quest-live className={`bqv-run${quest.foe ? ' foe' : ''}`}><small>{quest.foe || quest.help ? '成績' : 'ダメージ'}</small><b>{quest.foe || quest.help ? '0%' : '0'}</b></div>
      <div ref={fxRef} className="bqv-fx">{Array.from({ length: orb ? BEAT_QUEST_BACK_ORBS : 0 }, (_, k) => <i key={`o${k}`} />)}{Array.from({ length: BEAT_QUEST_BACK_NUMS }, (_, k) => <b key={`n${k}`} />)}</div>
    </div>
  );
};

// 支援の v は同じ単位ではない。ライフだけは実回復の合計、ガッツは上限を当てる前の1体分。
const beatQuestSupportResult = (l) => {
  const n = `+${(l.v || 0).toLocaleString()}`;
  switch (l.sup) {
    case 'guts': return { label: 'ガッツ回復（1体の最大）', amount: n };
    case 'cheer': return { label: '次の攻撃の強化', amount: n + '%' };
    case 'guard': return { label: '次の被ダメージへの防御', amount: n + '%' };
    case 'wind': return { label: '素早さ（1体あたり）', amount: n };
    case 'mend': return { label: 'ライフ回復（合計）', amount: n, extra: 'ガッツも回復対象' };
    case undefined: case '': case 'heal': // 種類のない回復は「癒しの花」
      return { label: 'ライフ回復（合計）', amount: n };
    case 'arm': { const w = beatQuestFxWords(l), heal = l.hl > 0; return { label: heal ? 'ライフ回復（合計）' : '支援効果', amount: heal ? n : w[0] || '変化なし', extra: w.slice(1).join('・') }; }
    default: return { label: '支援効果', amount: n };
  }
};

// 合計ダメージの札(フィニッシュの専用画面のあと、戦いの画面に1.6秒・押すと閉じる)
const BEAT_QUEST_TOTAL_MS = 1600;
// 1体ぶんのダメージ。子ごとに違う時は「65〜69」。当たる前から倒れていた子は数えない
// 味方を助ける技の見込みの字。言葉の切れ目(間・「・」・助詞の後)でだけ折る(2026-12-31 社長「表示ズレ」: iPhone は word-break: auto-phrase が効かず「ラ/イフ」と折れた)
const beatQuestHelpPieces = (t) => String(t || '').split(/(?<=[ ・])|(?<=[のがを])(?=[^ ・])/).map((x, i) => <span key={i} className={/ $/.test(x) ? 'sp' : undefined}>{x.trim()}</span>);
const beatQuestHurtSpan = (b, log) => { const l = b.members.map((m, i) => i).filter((i) => (log.target === 'all' ? beatQuestHpBefore(log, b.members[i], i, 0) > 0 : log.aim === i || beatQuestHurtOf(log, i) > 0)).map((i) => beatQuestHurtOf(log, i)), lo = Math.min(...l), hi = Math.max(...l); return !l.length ? '0' : lo === hi ? hi.toLocaleString() : `${lo.toLocaleString()}〜${hi.toLocaleString()}`; };
const BeatQuestTotal = ({ b, log, onDone }) => {
  React.useEffect(() => { const t = setTimeout(onDone, BEAT_QUEST_TOTAL_MS); return () => clearTimeout(t); }, []);
  const sp = beatQuestSplitOf(b, log);
  const support = log.k === 'heal' ? beatQuestSupportResult(log) : null;
  const who = log.k === 'foe' ? b.foe : b.members[log.i];
  const nm = who ? who.name || beatQuestMonName(who.sp) : '';
  return (
    <div data-beat-quest-total={log.k} className="bqv-total" onClick={onDone}>
      <div className="card">
        <small>{nm}の「{log.tech}」</small>
        <small className="h">{log.k === 'foe' ? '被ダメージ' : log.help ? (log.fx || []).includes('cover') ? 'ほかの味方へ' : '味方全員へ' : support ? support.label : '合計ダメージ'}</small>
        <b className={`sum${log.help ? ' help' : ''}`}>{log.help ? beatQuestFxWords(log).join('・') : support ? support.amount : (log.v || 0).toLocaleString()}</b>
        {support && support.extra ? <small>{support.extra}</small> : null}
        <div className="rows">
          {log.k === 'ally' && !log.help ? <><div><small>ノーツ{sp.n ? ` ${sp.n}回` : ''}</small><b>{sp.notes.toLocaleString()}</b></div><div><small>フィニッシュ</small><b>{sp.fin.toLocaleString()}</b></div><div><small>成績</small><b>{log.rate}%</b></div></>
            : log.k === 'foe' ? <><div><small>成績</small><b>{log.pre ? '—' : `${Number.isFinite(log.q) ? log.q : log.rate}%`}</b></div><div><small>相手</small><b>{log.target === 'all' ? '全員' : (b.members[log.aim] ? b.members[log.aim].name || beatQuestMonName(b.members[log.aim].sp) : '—')}</b></div><div><small>1体あたり</small><b>{beatQuestHurtSpan(b, log)}</b></div></>
              : <><div><small>成績</small><b>{log.rate}%</b></div></>}
        </div>
        {log.crit ? <span className="rk">{log.superCrit ? 'SUPER CRITICAL!' : 'CRITICAL!'}</span> : log.k === 'ally' && log.rate >= 95 ? <span className="rk">パーフェクト!</span> : null}
      </div>
    </div>
  );
};
const BEAT_QUEST_TOTAL_CSS = `
.bqv-total{position:fixed;inset:0;z-index:58;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.35);animation:mhqsIn .16s ease-out}
.bqv-total .card{width:min(340px,100%);padding:12px;border-radius:16px;border:2px solid #fde047;background:#1a1430;text-align:center;animation:bqvPop .35s cubic-bezier(.2,1.4,.4,1)}
.bqv-total[data-beat-quest-total="foe"] .card{border-color:#f87171}
.bqv-total .card>small{display:block;font-size:11px;font-weight:700;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-total .card>small.h{margin-top:4px;color:#cbd5e1}
.bqv-total .sum{display:block;font-size:48px;font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;text-shadow:0 3px 0 #b45309}
.bqv-total .sum.help{font-size:22px;line-height:1.35;text-shadow:none;color:#b9ffb0;word-break:keep-all;overflow-wrap:anywhere}
.bqv-total[data-beat-quest-total="foe"] .sum{text-shadow:0 3px 0 #7f1d1d}
.bqv-total .rows{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}
.bqv-total .rows div{min-width:0;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#0f0c22}
.bqv-total .rows small{display:block;font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-total .rows b{display:block;font-size:16px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-total .rk{display:inline-block;margin-top:8px;padding:2px 10px;border-radius:8px;background:#fde047;color:#1a1300;font-size:13px;font-weight:900}
@keyframes bqvPop{0%{transform:scale(.7);opacity:0}100%{transform:none;opacity:1}}
`;

const beatQuestMonImg = (sp) => { const m = beatQuestMonOf(sp); return m ? m.imgUrl || '' : ''; };

// 倒した敵の専用武器の札(段4)。装備の札と同じ4行: 名前とレア度 / 専用武器・だれの / 通常の技 / 固有の技(技の名前と★を拾う前に見せる)
// 使える技だけを出す(1本1つ・伝説だけ2つ・beatQuestWeaponActiveTechs)
const beatQuestWeaponDropTech = (t) => { return t ? `${BEAT_QUEST_WEAPON_SLOT_NAME[t.slot] || ''} ${t.name} ランク${beatQuestTechRank(t)}` : '—'; };
const BeatQuestWeaponDropCard = ({ id, fresh = false, off = false, onClick }) => {
  const w = beatQuestWeaponFromDrop(id); if (!w) return null;
  const r = BEAT_QUEST_RARITY_BY_ID[w.rarity] || BEAT_QUEST_RARITIES[0], rc = beatQuestWeaponRarityColor(w.rarity);
  return (
    <button type="button" data-beat-quest-drop-weapon={id} className="mhqb-gear drop wpn" disabled={off} style={{ borderLeftColor: rc }} onClick={onClick}>
      <b><em>{beatQuestWeaponTierName(w)}</em><i style={{ color: rc }}>{r.name}</i></b>
      <small className="slot">{fresh ? '初めての武器・' : ''}{beatQuestWeaponSubName(w)}</small>
      {beatQuestWeaponActiveTechs(w).map((t) => <small key={t.id} className="tech">{beatQuestWeaponDropTech(t)}</small>)}
    </button>
  );
};
// その子の専用武器をまだ1本も持っていないか(札に「初めての武器」を出す)
const beatQuestDropName = (id) => (BEAT_QUEST_GEAR_BY_ID[id] ? BEAT_QUEST_GEAR_BY_ID[id].name : beatQuestWeaponTierName(beatQuestWeaponFromDrop(id)));
const beatQuestWeaponFresh = (st, id) => { const d = beatQuestWeaponDropOf(id); return !!d && !((st.weapons && st.weapons.items) || []).some((w) => w.sp === d.sp); };
// ── 戦いの下の大きいボタン(社長 12/14 案B「紋章つきの板」) ──
// 字は攻める番 = 選んだわざの名前だけ・防ぐ番 =「防御」。板の色と紋章の絵はわざの種類で替える(攻撃 赤〜橙と剣・回復 緑・強化 / 弱体 紫・防御 青と盾)
// 種類: 役目(role・武器のわざ)を先に見て、無ければ型(habit)。弱体の型(drain)は弱体
// 支援・回復のわざの記録の文(k: 'heal'・sup が無いのは癒しの花)
const beatQuestSupportLogText = (l) => {
  if (l.sup === 'arm') return beatQuestFxWords(l).join('・') || '変化なし';
  const r = beatQuestSupportResult(l);
  return `${r.label} ${r.amount}${r.extra ? '・' + r.extra : ''}`;
};
// 防ぐ番の別の行動(敵の記録の1つ前)の文
const beatQuestPreLogText = (log) => {
  const p = Array.isArray(log) && log.length >= 2 ? log[log.length - 2] : null;
  if (p && p.k === 'idle') return `何もしない → 全員のライフ +${p.v}・ガッツ +${p.g}`;
  if (p && p.k === 'heal') return `「${p.tech}」 成績 ${p.rate}% → ${beatQuestSupportLogText(p)}`;
  return '';
};
// 支援・回復のわざの札の説明(数字は BEAT_QUEST_SUPPORT・満点の時)
const BEAT_QUEST_SUPPORT_TEXT = Object.freeze({ heal: '全員のライフ 最大+30%', guts: '全員のガッツ 最大+40', cheer: '全員の次の攻撃 最大+30%', guard: '次の被ダメージの防御 最大×2', wind: '味方の素早さを上げる', mend: '味方のライフとガッツを回復' });
// 種類は種類の表(BEAT_QUEST_TECH_KINDS・社長 12/14「わざごとに管理」)から。ガッツ・守りは強化と同じ紫の板
const BEAT_QUEST_ACT_TONE = Object.freeze({ atk: 'atk', heal: 'heal', buff: 'buff', guts: 'buff', guard: 'def', debuff: 'debuff' }); // 守る技は「防御」のボタンと同じ盾
const BEAT_QUEST_HELP_SORT = Object.freeze({ bell: 'heal', flute: 'heal', fan: 'guard', gauntlet: 'guard', tome: 'guard', flag: 'guard' }); // 味方だけを助ける武器の技の絵
const beatQuestActSort = (t) => (t && t.help ? (!t.armRole ? BEAT_QUEST_HELP_SORT[t.form] : t.armRole.atkUp ? 'buff' : t.armRole.heal || t.armRole.regen || t.armRole.revive ? 'heal' : 'guard') : typeof beatQuestTechSort === 'function' ? beatQuestTechSort(t) : '') || 'atk'; // 札の絵と、決めるボタンの字が同じ物を読む
const beatQuestActTone = (t) => BEAT_QUEST_ACT_TONE[beatQuestActSort(t)] || 'atk';
const beatQuestTechCovers = (t) => { const R = t && t.from === 'arm' ? beatQuestTechRole(t) : null; return R && R.cover ? '1' : ''; }; // ほかの味方をかばう技か
const BQB_INK = { stroke: '#1b0f05', strokeWidth: 1.6, strokeLinejoin: 'round' };
const BEAT_QUEST_ACT_ICON = Object.freeze({
  atk: <g {...BQB_INK}><path d="M25.5 3.5 28.5 6.5 14 21 11 18Z" fill="#e8eef7" /><path d="M25.5 3.5 28.5 6.5 20 15Z" fill="#aab6c8" stroke="none" /><path d="M8 15.5 16.5 24 14.5 26 6 17.5Z" fill="#f6c445" /><path d="M10.5 21.5 5.5 26.5" strokeWidth="4.6" strokeLinecap="round" /><path d="M10.5 21.5 5.5 26.5" stroke="#8a4b1c" strokeWidth="2.4" strokeLinecap="round" /><circle cx="4.6" cy="27.4" r="2.2" fill="#f6c445" /></g>,
  def: <g {...BQB_INK} stroke="#0a1633"><path d="M16 2.5 27.5 6.5V15c0 7-5 11.5-11.5 14.5C9.5 26.5 4.5 22 4.5 15V6.5Z" fill="#dfe6f2" /><path d="M16 5.5 24.8 8.6V15c0 5.4-3.7 9-8.8 11.6-5.1-2.6-8.8-6.2-8.8-11.6V8.6Z" fill="#2f6fe0" /><path d="M16 5.5 24.8 8.6V15c0 5.4-3.7 9-8.8 11.6Z" fill="#1d4fb0" stroke="none" /><path d="M16 9.5v13M10.5 14h11" stroke="#f6c445" strokeWidth="2.6" strokeLinecap="round" /></g>,
  heal: <g {...BQB_INK} stroke="#053b1c"><path d="M16 3C11 10 7 14.5 7 19.5a9 9 0 0 0 18 0C25 14.5 21 10 16 3Z" fill="#bbf7d0" /><path d="M16 6.5c3.6 5 6.5 8.6 6.5 13a6.5 6.5 0 0 1-6.5 6.5Z" fill="#4ade80" stroke="none" /><path d="M16 13.5v10M11 18.5h10" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></g>,
  buff: <g {...BQB_INK} stroke="#2a0b4a"><path d="M16 3 27 14h-6.5v6h-9v-6H5Z" fill="#f0abfc" /><path d="M16 3 27 14h-6.5v6H16Z" fill="#c026d3" stroke="none" /><path d="M11.5 23.5h9M12.5 27.5h7" stroke="#f6c445" strokeWidth="2.6" strokeLinecap="round" /></g>,
  debuff: <g {...BQB_INK} stroke="#2a0b4a"><path d="M16 29 27 18h-6.5v-6h-9v6H5Z" fill="#d8b4fe" /><path d="M16 29 27 18h-6.5v-6H16Z" fill="#7e22ce" stroke="none" /><path d="M11.5 8.5h9M12.5 4.5h7" stroke="#a5b4fc" strokeWidth="2.6" strokeLinecap="round" /></g>,
});
// tone … atk / heal / buff / debuff / def。長い名前(8字から)は字を1段下げる
const BeatQuestActButton = ({ tone = 'atk', label, ...rest }) => (
  <button type="button" {...rest} className={`bqb ${tone}${String(label || '').length >= 8 ? ' long' : ''}`}>
    <i className="md" aria-hidden="true"><svg viewBox="0 0 32 32" focusable="false">{BEAT_QUEST_ACT_ICON[tone] || BEAT_QUEST_ACT_ICON.atk}</svg></i>
    <span>{label}</span>
  </button>
);

// 決めるボタン(r1226-222)。選んだ技の札と同じ色・同じ名前だと「これを押すと始まる」と分からないので、いつも金の板にし、する事の名前を大きく、技の名前を小さく書く
//   tap … この番に指で選び直した回数(1から、選んだ瞬間に一度ふくらんで光る)/ wait … 選んでから4秒押されなければ、ゆっくり光る
const BEAT_QUEST_GO_VERB = Object.freeze({ atk: '攻撃する', heal: '回復する', guts: 'ガッツを回復', buff: '強化する', guard: '守りを固める', debuff: '弱体化する' });
const beatQuestGoVerb = (t) => BEAT_QUEST_GO_VERB[beatQuestActSort(t)] || '攻撃する';
const BeatQuestGoButton = ({ verb, name = '', tap = 0, wait = false, ...rest }) => (
  <PlateButton {...rest} data-beat-quest-go={verb} className={`bqgo${tap ? ' pop' : ''}${wait ? ' wait' : ''}`}>
    {name ? <small style={{ '--n': Math.max(6, Array.from(String(name)).reduce((n, ch) => n + (ch.charCodeAt(0) < 256 ? 0.6 : 1), 0.3)) }}>{name}</small> : null}<b style={{ '--verb-len': verb.length }}>{verb}<i aria-hidden="true">▶</i></b>
  </PlateButton>
);
const BEAT_QUEST_ADVENTURE_SHEET_CSS = `
/* ビートクエスト専用。共通の窓、戻る、回転中の出し先を変えず、窓の絵と並べ方だけ替える。 */
[data-bq-adventure-sheet].mh-msheet{
  --bqs-ink:#38271d;--bqs-muted:#5e4836;--bqs-line:#78553588;
  --bqs-paper:url('images/ui/beat-quest-battle/battle-foe-note.png');
  --bqs-linepaper:url('images/ui/beat-quest-battle/battle-log.png');
  --bqs-wood:url('images/ui/beat-quest-battle/battle-btn.png');
  --bqs-green:url('images/ui/beat-quest-battle/battle-btn-act.png');
  --bqs-disabled:url('images/ui/beat-quest-battle/battle-btn-disabled.png');
  container:bqSheet / size;
  box-sizing:border-box;
  padding:max(6px,var(--mh-sa-top,0px)) max(6px,var(--mh-sa-right,0px)) max(6px,var(--mh-sa-bottom,0px)) max(6px,var(--mh-sa-left,0px));
  background:rgba(24,16,10,.72)
}
[data-bq-adventure-sheet] .mh-msheet-box{
  box-sizing:border-box;width:100%;min-width:0;min-height:0;max-width:460px;max-height:100%;
  border:1px solid #6e4d30;border-radius:3px;background:#e8cc9e;color:var(--bqs-ink);box-shadow:0 7px 24px #21170d99
}
[data-bq-adventure-sheet] .mh-msheet-hd{
  min-height:42px;padding:6px 12px;background:#343626 url('images/ui/beat-quest-battle/battle-header.png') center / cover;
  border-bottom:1px solid #6e4d30;color:#fff0ce
}
[data-bq-adventure-sheet] .mh-msheet-hd h3{font-size:16px;letter-spacing:.06em}
[data-bq-adventure-sheet] .mh-msheet-bd{
  min-width:0;padding:10px;background:#ead2ab;border:6px solid transparent;border-image:var(--bqs-paper) 24 fill / 6px / 0 stretch;
  box-sizing:border-box;overscroll-behavior:contain
}
[data-bq-adventure-sheet] .mh-msheet-ft{
  min-width:0;padding:5px 10px;border-top:1px solid #6e4d30;
  background:#45352a url('images/ui/beat-quest-battle/battle-party-cloth.png') center / cover
}
[data-bq-adventure-sheet] :is(.mh-msheet-btn,.mhg-plate){
  min-width:44px;min-height:44px;padding:5px 12px;border:0 solid transparent;border-radius:0;
  background:transparent;border-image:var(--bqs-wood) 24 fill / 12px / 0 stretch;
  color:#fff1d0;font-size:13px;font-weight:800;line-height:1.3;box-shadow:none;text-shadow:0 1px 2px #251407
}
[data-bq-adventure-sheet] .mhg-plate[data-beat-quest-tech-toggle]:enabled{
  border-image:var(--bqs-green) 32 fill / 16px / 0 stretch
}
[data-bq-adventure-sheet] .mhg-plate:disabled{
  border-image:var(--bqs-disabled) 24 fill / 12px / 0 stretch;opacity:1;color:#f5e8d1
}
[data-bq-adventure-sheet] button:focus-visible{outline:2px solid #69492a;outline-offset:1px}
[data-bq-adventure-sheet] button:enabled:active{transform:translateY(1px);box-shadow:none}
[data-bq-adventure-sheet] .mhqb-tsheet{min-width:0;gap:8px}
[data-bq-adventure-sheet] .mhqb-tsheet .who{
  gap:1px;min-width:0;padding:1px;background:#4b3b2e url('images/ui/beat-quest-battle/battle-party-cloth.png') center / cover
}
[data-bq-adventure-sheet] .mhqb-tsheet .who button{
  min-width:44px;min-height:44px;justify-content:center;padding:4px 3px;gap:1px;box-sizing:border-box;color:#ffeed0;
  border:1px solid transparent;border-radius:0;background:#33251875
}
[data-bq-adventure-sheet] .mhqb-tsheet .who button[aria-pressed="true"]{
  border-color:#c8a476;background:#301f15;text-decoration:underline;text-decoration-color:#c8a476;text-underline-offset:2px
}
[data-bq-adventure-sheet] .mhqb-tsheet .who button img{border-radius:1px}
[data-bq-adventure-sheet] .mhqb-tsheet .who b{
  color:inherit;font-size:12px;max-width:100%;line-height:1.25;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere
}
[data-bq-adventure-sheet] .mhqb-tsheet .who b.eq{color:#f6dfbe;font-size:11px}
[data-bq-adventure-sheet] .mhqb-tsheet .cnt{margin:0;color:var(--bqs-ink);font-size:12px;flex-wrap:wrap}
[data-bq-adventure-sheet] .mhqb-tsheet .cnt small{color:var(--bqs-muted);font-size:11px}

/* 技の説明は紙の目立つ場所、候補は行の境界で分ける。名前・効果は収まるまで折り返す。 */
[data-bq-adventure-sheet="tech"] .mhqb-tsheet.tech{min-height:0}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info{
  min-width:0;padding:10px 12px;gap:7px;border:0 solid transparent;border-radius:0;background:#f4ddaf;
  border-image:var(--bqs-paper) 24 fill / 12px / 0 stretch;color:var(--bqs-ink)
}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info .nm{flex-wrap:wrap;gap:2px 8px;margin:0}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info .nm i{color:var(--bqs-muted);font-size:12px}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dl{gap:4px 6px;font-size:12px;color:var(--bqs-ink)}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info :is(dt,dd){min-width:0;overflow-wrap:anywhere}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dt{color:var(--bqs-muted);white-space:normal}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dd b{color:var(--bqs-ink)}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dd b.dots{color:#684122}
[data-bq-adventure-sheet="tech"] .mhqb-techs{gap:0 6px;min-width:0}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech{
  min-width:44px;min-height:44px;box-sizing:border-box;padding:6px 5px;
  border:0;border-bottom:1px solid var(--bqs-line);border-radius:0;background:transparent;box-shadow:none;color:var(--bqs-ink)
}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech.look{
  background:#d9bb8b;box-shadow:inset 3px 0 #6e4e35
}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech[aria-pressed="true"]{
  border-top:1px solid #947451;border-bottom-color:#947451
}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech b{height:auto;min-height:2.6em;overflow:visible;max-width:100%;white-space:normal}
[data-bq-adventure-sheet="tech"] .mhqb-tech small{font-size:11px;color:var(--bqs-ink)}
[data-bq-adventure-sheet="tech"] .mhqb-tech small span{color:var(--bqs-ink)}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet.tech .mhqb-tech small :is(i,.gt){color:#60401e}
[data-bq-adventure-sheet="tech"] .mhqb-fxs{display:flex;flex-wrap:wrap;overflow:visible}
[data-bq-adventure-sheet="tech"] .mhqb-fxc{max-width:100%;white-space:normal;overflow-wrap:anywhere}
[data-bq-adventure-sheet="tech"] .mhqb-tech.lost{opacity:.72}

/* 番付は一列。細い幅では顔を名前の下へ置き、長い名前・大きな点も隠さない。 */
[data-bq-adventure-sheet="rank"] .rank-h{
  min-width:0;margin-bottom:3px;padding:5px 9px;border:0 solid transparent;
  border-image:var(--bqs-linepaper) 12 fill / 6px / 0 stretch
}
[data-bq-adventure-sheet="rank"] .rank-h :is(b,small){white-space:normal;overflow:visible;overflow-wrap:anywhere;color:var(--bqs-ink)}
[data-bq-adventure-sheet="rank"] .rank-h b{font-size:15px}
[data-bq-adventure-sheet="rank"] .mh-msheet-bd .mhqb-rank{display:flex;flex-direction:column;gap:0;min-width:0}
[data-bq-adventure-sheet="rank"] .mhqb-rank li{
  grid-template-columns:32px minmax(0,1fr) auto auto;grid-template-areas:"place name faces score";
  column-gap:7px;row-gap:1px;min-width:0;padding:5px 3px;border:0;border-bottom:1px solid var(--bqs-line);border-radius:0;background:none
}
[data-bq-adventure-sheet="rank"] .mhqb-rank .pl{grid-area:place;color:#633a23}
[data-bq-adventure-sheet="rank"] .mhqb-rank .nm{
  grid-area:name;color:var(--bqs-ink);white-space:normal;overflow:visible;overflow-wrap:anywhere
}
[data-bq-adventure-sheet="rank"] .mhqb-rank .faces{grid-area:faces}
[data-bq-adventure-sheet="rank"] .mhqb-rank .faces img{border-radius:2px}
[data-bq-adventure-sheet="rank"] .mhqb-rank .sc{grid-area:score;color:#603a20;text-align:right}
@container bqSheet (max-width:420px){
  [data-bq-adventure-sheet="rank"] .mhqb-rank li{
    grid-template-columns:25px minmax(0,1fr) auto;grid-template-areas:"place name score" "place faces score"
  }
}

/* 満杯のときだけ開く装備。木の枠、紙の明細。通常の装備画面にはかけない。 */
[data-bq-adventure-sheet="gear"] .mh-msheet-bd{display:flex;flex-direction:column}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet{min-height:0;flex:1 1 auto}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet :is(.who,.cnt,.mhg-plate){flex:none}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet .mhqb-drops{
  min-height:44px;overflow-y:auto;overscroll-behavior:contain;align-content:start;scrollbar-color:#705137 #dabc8d
}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who{
  grid-template-columns:repeat(4,minmax(0,1fr));padding:0 0 1px;background:none;border-bottom:1px solid var(--bqs-line)
}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who button{
  background:transparent;border-bottom:2px solid transparent;color:var(--bqs-ink)
}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who button[aria-pressed="true"]{
  background:#d9bb8b;border-color:transparent;border-bottom-color:#6e4e35;text-decoration:none
}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who button .eq{color:var(--bqs-muted)}
[data-bq-adventure-sheet="gear"] .mhqb-drops{
  grid-template-columns:repeat(2,minmax(0,1fr));gap:0 6px;grid-auto-rows:max-content;min-width:0
}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear{
  min-width:44px;min-height:72px;padding:6px 5px;border:0;border-bottom:1px solid var(--bqs-line);border-left:2px solid;
  border-radius:0;background:transparent;color:var(--bqs-ink);box-shadow:none
}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear[aria-pressed="true"]{background:#d9bb8b}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear b{flex-wrap:wrap;white-space:normal;overflow-wrap:anywhere}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear b em{overflow:visible}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear b i{
  align-self:flex-start;padding:1px 3px;background:#312820;color:inherit;line-height:1.4;white-space:nowrap
}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear small{color:var(--bqs-muted)}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear.drop{
  background:#ecd0ae;border-bottom-color:#884b2e
}
[data-bq-adventure-sheet="gear"] .mhg-plate.danger{outline:1px solid #8c452c;outline-offset:-3px}

/* 回された窓の寸法に合わせる。端末の向きを表す media 条件には依存しない。 */
@container bqSheet (min-width:540px) and (max-height:480px){
  [data-bq-adventure-sheet] .mh-msheet-box,[data-bq-adventure-sheet] .mh-msheet-box:has(.mhqb-rank){max-width:680px}
  [data-bq-adventure-sheet] .mh-msheet-bd{padding:6px 8px;border-width:4px}
  [data-bq-adventure-sheet] .mh-msheet-hd{min-height:36px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet.tech{
    min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);grid-template-rows:auto auto 1fr;align-items:start
  }
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .who{grid-column:1 / -1}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info{grid-area:2 / 1 / 4 / 2;padding:6px 9px;gap:4px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dl{font-size:13px;line-height:1.4;gap:4px 7px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech b{font-size:13px;line-height:1.35}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech small{font-size:12px;line-height:1.3}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .cnt{grid-area:2 / 2 / 3 / 3}
  [data-bq-adventure-sheet="tech"] .mhqb-techs{grid-area:3 / 2 / 4 / 3}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet{
    display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);grid-template-rows:auto auto minmax(0,1fr) auto
  }
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who{grid-area:1 / 1 / 2 / 2}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who{grid-area:2 / 1 / 3 / 2}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > :is(.mhqb-drops,.cnt:not(:nth-last-child(2))){grid-area:1 / 2 / 5 / 3}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > .cnt:nth-last-child(2){grid-area:3 / 1 / 4 / 2;align-content:start}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > .mhg-plate{grid-area:4 / 1 / 5 / 2}
}

/* 高さの足りない横では、左右の紙だけを送る。確認・付け外し・閉じるは別の行に残す。 */
@container bqSheet (min-width:520px) and (max-height:430px){
  [data-bq-adventure-sheet="tech"] .mh-msheet-bd{display:flex;flex-direction:column;overflow:hidden}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet.tech{
    flex:1 1 auto;min-height:0;grid-template-rows:auto auto minmax(0,1fr);align-items:stretch;gap:5px 8px
  }
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .who button{flex-direction:row;gap:4px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .who button img{width:26px;height:26px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info{min-height:0;overflow:hidden}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info > :is(.nm,.mhg-plate){flex:none}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dl,
  [data-bq-adventure-sheet="tech"] .mhqb-techs{
    min-height:0;overflow-y:auto;overscroll-behavior:contain;align-content:start;scrollbar-color:#705137 #dabc8d
  }
  /* 小さい横画面: 操作は技名の横。説明の紙に重ねない。 */
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info{
    display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr);
    align-items:start
  }
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info .nm{grid-area:1 / 1;align-self:center}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info > .mhg-plate{
    grid-area:1 / 2;width:auto;max-width:102px;padding-inline:8px;white-space:normal;line-height:1.25
  }
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dl{grid-area:2 / 1 / 3 / -1;align-self:stretch;scrollbar-gutter:stable}
  [data-bq-adventure-sheet="tech"] .mhqb-techs{grid-auto-rows:max-content}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech{min-height:60px}
}

/* 編成: いまの隊員は布帯。候補は1枚の紙の上に並べ、ゲーム本来の顔・属性マークを読む。 */
[data-bq-adventure-sheet="pick"] .mhbq-look-row{
  margin:0 0 8px;padding:4px 6px;gap:6px;box-sizing:border-box;border:0;border-radius:0;
  background:#4b3b2e url('images/ui/beat-quest-battle/battle-party-cloth.png') center / cover;color:#fff1d1
}
[data-bq-adventure-sheet="pick"] .mhbq-look-row b{font-size:14px;line-height:1.3;white-space:normal;color:var(--bqs-ink)}
[data-bq-adventure-sheet="pick"] .mhbq-look-row button{
  min-width:44px;min-height:44px;padding:3px 8px;border:0 solid transparent;border-radius:0;
  background:transparent;border-image:var(--bqs-wood) 24 fill / 12px / 0 stretch;
  color:#fff1d1;font-size:12px;white-space:nowrap
}
[data-bq-adventure-sheet="pick"] [data-beat-quest-pick-el]{
  display:grid!important;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;max-width:none;
  border:0;border-bottom:1px solid var(--bqs-line);box-shadow:none;background:transparent
}
[data-bq-adventure-sheet="pick"] [data-beat-quest-pick-el]>button{
  min-width:44px;min-height:44px;padding:0 2px;margin:0;box-sizing:border-box;border:0;
  border-bottom:2px solid transparent;border-radius:0!important;box-shadow:none;background:transparent;color:var(--bqs-ink);
  font-size:11px;white-space:nowrap
}
[data-bq-adventure-sheet="pick"] [data-beat-quest-pick-el]>button[aria-pressed="true"]{
  border-bottom-color:#715033;background:#d9bb8b
}
[data-bq-adventure-sheet="pick"] .mhbq-pick-h{
  margin:8px 0 4px;color:var(--bqs-muted);font-size:12px;overflow-wrap:anywhere
}
[data-bq-adventure-sheet="pick"] .mh-msheet-bd .mhbq-pick{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 2px
}
[data-bq-adventure-sheet="pick"] .mhbq-pick .mhbq-mem{
  min-width:44px;min-height:44px;padding:6px 3px;border:1px solid transparent!important;
  border-bottom-color:var(--bqs-line)!important;border-radius:0;box-shadow:none;background:transparent;color:var(--bqs-ink)
}
[data-bq-adventure-sheet="pick"] .mhbq-pick .mhbq-mem[aria-pressed="true"]{
  border-color:#765534!important;background:#d9bb8b
}
[data-bq-adventure-sheet="pick"] .mhbq-mem b{
  max-width:100%;white-space:normal;text-align:center;overflow:visible;overflow-wrap:anywhere;font-size:12px
}
[data-bq-adventure-sheet="pick"] .mhbq-mem small{color:var(--bqs-muted);font-size:11px}
[data-bq-adventure-sheet="pick"] .mhbq-art{background:#ddc19b;border-width:1px;border-radius:2px;box-sizing:content-box}
[data-bq-adventure-sheet="pick"] [data-beat-quest-stats] i{color:var(--bqs-muted)!important}
[data-bq-adventure-sheet="pick"] [data-beat-quest-stats] em{color:var(--bqs-ink)!important}
@container bqSheet (max-width:340px){
  [data-bq-adventure-sheet="pick"] [data-beat-quest-pick-el]{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:1px}
}
@container bqSheet (min-width:540px) and (max-height:480px){
  [data-bq-adventure-sheet="pick"] .mh-msheet-box:has(.mhbq-pick){max-width:680px}
  [data-bq-adventure-sheet="pick"] .mh-msheet-bd .mhbq-pick{grid-template-columns:repeat(auto-fit,minmax(100px,1fr))}
}
/* 初めての武器で「パーティに入れてみる」は窓の外枠だけ。中の3体の表示・選択は結果の画面が担当。 */
`;

// ── ランキングの窓(④・設計 r1211-039)。今週のボス(4ラウンドで与えた合計ダメージ)と無限回廊の深さ(週ごと)。上位50 ──
// 体験版(台帳 r1215-001 GAPS 11): 無限回廊の順位は無限回廊の入口から開く(kind)。ここの切り替えは出さない
const BEAT_QUEST_RANK_NO_DEPTH = true;
const BeatQuestRankSheet = ({ st, onClose, kind = 'boss' }) => { // kind 'depth' … 無限回廊の入口から開いた時(39-beat-quest-mugen-ui.jsx)/ 'attack' … ビートアタックの入口から(39-beat-quest-attack-ui.jsx)
  const [tab, setTab] = React.useState(kind);
  const [rows, setRows] = React.useState(undefined); // undefined … 読み中 / null … 読めない
  const week = beatQuestWeekKey();
  React.useEffect(() => {
    let alive = true; setRows(undefined);
    beatQuestRankFetch(tab, week).then((r) => { if (alive) setRows(r); });
    return () => { alive = false; };
  }, [tab]);
  const boss = beatQuestTurnWeeklyBoss();
  const unit = tab === 'depth' ? '階' : '';
  return (
    <ModalSheet title="ランキング" onClose={onClose} dataProps={{ 'data-bq-adventure-sheet': 'rank' }}>
      <ViewCss>{BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_ADVENTURE_SHEET_CSS}</ViewCss>
      <div data-beat-quest-rank className="mhqb-tsheet">
        {BEAT_QUEST_RANK_NO_DEPTH ? null : (
          <div className="who two" data-beat-quest-rank-tabs>
            <button type="button" aria-pressed={tab === 'boss'} onClick={() => setTab('boss')}><b>今週のボス</b></button>
            <button type="button" aria-pressed={tab === 'depth'} onClick={() => setTab('depth')}><b>無限回廊</b></button>
          </div>
        )}
        <div className="rank-h">
          <b>{tab === 'boss' ? `${boss.name}へのダメージ` : tab === 'attack' ? `ビートアタック・${beatQuestAttackOf(week).boss.name}` : '無限回廊の深さ'}</b>
          <small>{tab === 'boss' ? `4ターンの合計 × 段の倍率・自己ベスト ${(st.rank && st.rank.week === week ? st.rank.best : 0).toLocaleString()}` : tab === 'attack' ? `今週の自分の最高 ${beatQuestAttackNow(st).best ? beatQuestAttackNow(st).best.toLocaleString() : '—'}・同じ点なら先に着いた人が上` : `今週の最深 ${st.mugen && beatQuestMugenNow(st).best ? `地下${beatQuestMugenNow(st).best}階` : '—'}・同じ階なら先に着いた人が上`}</small>
        </div>
        {rows === undefined ? <p className="cnt"><small>読み込み中</small></p>
          : !rows || !rows.length ? <p className="cnt"><small>まだ記録が無い</small></p>
            : (
              <ol className="mhqb-rank">
                {rows.map((r, k) => (
                  <li key={k}>
                    <b className="pl">{r.place}</b>
                    <span className="nm">{r.user_name || '名無し'}</span>
                    <span className="faces">{(Array.isArray(r.party) ? r.party : []).slice(0, 3).map((sp, q) => <img key={q} src={beatQuestFaceSrc(sp)} alt="" draggable={false} />)}</span>
                    <b className="sc">{Number(r.score || 0).toLocaleString()}{unit}</b>
                  </li>
                ))}
              </ol>
            )}
        {!beatQuestRankOn() ? <p className="cnt"><small>公開の前なので、記録はまだ送らない</small></p> : null}
      </div>
    </ModalSheet>
  );
};

// ── 技セットの窓(②)。3体を上で選び、覚えた技から4つまで付ける ──
// 2026-12-13 社長「表示ずれたり技名が切れてたり。あと技の詳細とか…わからない」:
//   札は ランク・威力・ガッツ(型は上の説明の札だけ)。札を押すとその技を「見ている技」にし、上の説明の札に 威力・型・ガッツ・★ を出す。付ける・外すは説明の札のボタンで
//   (札を押すだけで付け外しすると、説明を見たいだけで外れてしまう)。技名は札を2行の高さにそろえて全部出す。
//   窓の中身の高さは技の数によらず同じ(開くたび・3体を切り替えるたびに窓が上下しない)
// 型の説明(ヘルプの「技の型」と同じ言葉)。ガッツ・★の説明は、技の出どころが変わっても使えるよう技から切り離しておく
// 読み込みの順(このファイルは 39-beat-quest-turn.jsx より前)に関係なく動くよう、数は使うときに読む
const beatQuestHabitText = (habit) => ({
  sure: 'GREAT・GOOD の成績の低下が小さい',
  crit: `クリ率 +${BEAT_QUEST_CRIT.habitRate}%・クリティカルのダメージ${Math.round((BEAT_QUEST_CRIT.mul + BEAT_QUEST_CRIT.habitDmg) * 100) / 100}倍`,
  heavy: 'ダメージが1.2倍',
  drain: 'すべる音とジグザグの多い譜面',
  eco: '使うガッツが半分',
})[habit] || '';
const beatQuestGutsText = () => `使用で消費・毎ターン上限の${BEAT_QUEST_GUTS_REGEN}%回復`;
// ランクの説明(社長 12/14 案R1。ランクが高いわざほど、うまく叩かないと弱くなる)
const BEAT_QUEST_RANK_TEXT = Object.freeze(['', '成績による威力の差：小さい', '成績による威力の差：やや小さい', '成績による威力の差：ふつう', '成績による威力の差：大きい', '成績による威力の差：とても大きい']);
// 追加の効果(社長 12/14・案A): 札に効果の短い字(敵にかかる物 = 紫・味方と自分 = 緑)。詳しい欄は「ガッツ」の下に効果の行・その下に熟練の点
const beatQuestFxRarityName = (t) => ({ N: 'ふつう', U: 'レア', R: 'エピック', L: '伝説' })[t && t.rarity] || 'ふつう';
const beatQuestFxNumText = (e) => `${e.id === 'elWeak' ? Math.floor(e.v) : Math.round(e.v)}${e.u}`; // 属性の弱みは続くラウンド(戦いと同じ切り捨て) // 出す所だけ整数に丸める(計算は小数のまま・窓口 12/14)
const BeatQuestFxChips = ({ fx }) => <span className="mhqb-fxs">{fx.map((e) => <i key={e.id} className={`mhqb-fxc${e.side === 'foe' ? ' foe' : ''}`}>{e.s}</i>)}</span>;
const BeatQuestTechInfo = ({ t, sp, lv, on, full, onToggle }) => {
  const sel = on.includes(t.id), stars = beatQuestTechStars(t), rank = beatQuestTechRank(t); // 技はレベルで覚えない(r1213-001 追記1・2)
  const fx = beatQuestTechEffects(t, { sp });
  const label = sel ? (on.length > 1 ? '外す' : '外せません') : full ? '外してから付ける' : '付ける';
  return (
    <div data-beat-quest-tech-info className="info">
      <p className="nm"><b>{t.name}</b><i>ランク{rank}</i></p>
      <dl>
        <dt>威力</dt><dd><b className="num">{beatQuestPowText(t)}</b></dd>
        <dt>型</dt><dd><b>{BEAT_QUEST_HABIT_NAME[t.habit] || '—'}</b>{beatQuestHabitText(t.habit)}</dd>
        <dt>ガッツ</dt><dd><b className="num">{beatQuestTechCost(t)}</b>{beatQuestGutsText()}</dd>
        {fx.map((e, k) => (
          <React.Fragment key={e.id}><dt>{k === 0 ? `効果${t.from === 'weapon' ? `(${beatQuestFxRarityName(t)})` : ''}` : ''}</dt><dd><i className={`mhqb-fxc${e.side === 'foe' ? ' foe' : ''}`}>{e.s}</i><b className="num">{beatQuestFxNumText(e)}</b>{e.turns ? `${e.turns}ラウンド・` : ''}{e.text}</dd></React.Fragment>
        ))}
        <dt>熟練</dt><dd>{t.from === 'weapon' ? <><b className="dots">{'●'.repeat(fx.length ? fx[0].mastery : 0)}{'○'.repeat(5 - (fx.length ? fx[0].mastery : 0))}</b>成績が高いほど効果アップ</> : <><b>—</b>熟練の対象：武器の技</>}</dd>
        <dt>ランク{rank}</dt><dd>{BEAT_QUEST_RANK_TEXT[rank] || ''}</dd>
      </dl>
      <PlateButton thin data-beat-quest-tech-toggle disabled={(sel && on.length <= 1) || (!sel && full)} onClick={() => onToggle(t)}>{label}</PlateButton>
    </div>
  );
};
// 新しい武器(equip.arms)の時の技セット(社長 r1226-264)。戦いの始まり(beatQuestTurnStart)をそのまま呼び、その子が戦いで使う技を読む。ここで並べ直さない(窓と戦いの中身がずれないように)
//   st・m … その戦いの状態と隊員 / arms 武器の技 / own 戦いで使う自分の技 / rest 枠に入らない自分の技 / room 自分の技の枠
const beatQuestArmTechSet = (party, equip, i) => {
  const st = beatQuestTurnStart({ party, boss: beatQuestStoryBossOf(1), tier: 2, equip, progression: true }), m = st.members[i];
  const list = m.techs.map((id) => beatQuestTechById(m.sp, id, m)).filter(Boolean), arms = list.filter((t) => t.from === 'arm'), own = list.filter((t) => t.from !== 'arm'), all = beatQuestOwnTechs(m.sp).map((t) => beatQuestTechById(m.sp, t.id, m));
  const candidates = beatQuestArmChoices(Object.values(m.wt || {})).filter((t) => t.armRole);
  const rest = [...candidates, ...all].filter((t) => !list.some((x) => x.id === t.id));
  return { st, m, list, arms, own, rest, room: Math.max(0, Math.min(all.length, BEAT_QUEST_ARM_SLOTS - arms.length)) };
};
// 自分の技を付ける・外す・入れ替える時に保存する並び(先頭から枠の分だけ戦いに出る)。今は使えない前の武器の技の id は、付ける・入れ替える時は後ろに残す。変えられない時は null
const beatQuestArmTechPick = (set, saved, id, free = false) => {
  if (free) {
    const ids = set.list.map((t) => t.id);
    if (!ids.includes(id) && !set.rest.some((t) => t.id === id)) return null;
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids.slice(0, BEAT_QUEST_TECH_MAX - 1), id];
    if (!next.length) return null;
    // 武器をすべて外した選択も、旧版の自動補充と区別できるよう、既存の技ID欄に印を付ける。
    if (!next.some((x) => x.startsWith('wa:'))) next[0] = 'wa:own:' + next[0];
    return next;
  }
  const on = set.own.map((t) => t.id), off = set.rest.map((t) => t.id), mine = [...on, ...off];
  if (!set.room || !mine.includes(id)) return null;
  if (on.includes(id)) return on.length > 1 ? on.filter((x) => x !== id) : null;
  const next = on.length < set.room ? [...on, id] : [id, ...on];
  return [...next, ...(Array.isArray(saved) ? saved.filter((x) => typeof x === 'string' && !mine.includes(x)) : [])].slice(0, BEAT_QUEST_TECH_MAX);
};
// 技の説明の数を、その武器の育ちを入れた今の数(成績80%以上の時)に替える。どの画面でも同じ数になるように、ここだけで決める(set … beatQuestArmTechSet)
const beatQuestArmSayNow = (set, t) => {
  const R = t && (t.from === 'arm' || t.own) && set ? beatQuestTechRole(t) : null; if (!R || !t.say) return t ? t.say : '';
  if (set.st && set.m && beatQuestTechLocked(set.st, set.m, t)) return 'このラウンド使用不可';
  if (R.comboUp && set.m?.fist?.id === t.id) return `連続使用 +${Math.round(set.m.fist.n * R.comboUp * 100)}%`;
  const now = new Map(); for (const e of beatQuestArmRows(set.st, set.m, t)) if (e.at) { const n = /\d+/.exec(e.at[1].s), base = String(Math.round(e.at[1].s.includes('%') ? R[e.id] * 100 : R[e.id])); if (n && !now.has(base)) now.set(base, n[0]); }
  return t.say.replace(/\d+/g, (d) => { const v = now.get(d); now.delete(d); return v === undefined ? d : v; });
};
const beatQuestKitTechNow = (set, t) => { const T = beatQuestKitTech(t); return T && (t.from === 'arm' || t.own) ? { ...T, say: beatQuestArmSayNow(set, t) } : T; };
const BeatQuestArmTechInfo = ({ set, t, lead, on, label, onPress, onGear }) => {
  const arm = t.from === 'arm', pct = (v) => `${Math.round(v * 100)}%`, T = beatQuestKitTechNow(set, t), rows = arm || t.own ? beatQuestArmRows(set.st, set.m, t) : [], many = rows.length > 1, turns = !many && rows[0] && rows[0].at ? rows[0].at[1].turns : 0;
  return (
    <section data-beat-quest-tech-info={t.id} className="bqts-i bqk-paper">
      <p className="hd"><i>{arm ? '武器の技' : on ? '自分の技' : '枠の外'}</i><span>{arm ? beatQuestNmCut(lead) : ''}</span></p>
      <p className="nm"><b>{beatQuestNmCut(t.name)}</b><BeatQuestRoles list={T.roles} /></p>
      <p className="say" style={JA_WRAP_STYLE}>{jaWrap(T.say)}</p>
      <p className="nu"><BeatQuestPower T={T} /><span className="g">ガッツ <b>{T.guts}</b></span>{turns ? <span className="g">{turns}ラウンド</span> : null}</p>
      {rows.map((e) => (e.at ? <p key={e.id} className="fx">{many ? <span style={JA_WRAP_STYLE}>{jaWrap(e.name)}</span> : null}{many && e.at[1].turns ? <span>{e.at[1].turns}ラウンド</span> : null}<span className="at"><em>成績</em>{e.at.map((x, j) => <span key={x.rate}><small>{x.rate ? `${pct(x.rate)}以上` : `${pct(e.at[j - 1].rate)}未満`}</small><b>{x.s}</b></span>)}</span></p> : many ? <p key={e.id} className="fx"><span style={JA_WRAP_STYLE}>{jaWrap(e.text)}</span></p> : null))}
      {arm && !t.armRole ? (onGear ? <BeatQuestKitSub data-beat-quest-tech-gear onClick={onGear}>武器を替える</BeatQuestKitSub> : null)
        : <BeatQuestKitSub data-beat-quest-tech-toggle disabled={!onPress} onClick={onPress}>{label}</BeatQuestKitSub>}
    </section>
  );
};
// look … 最初に見せる技の id(ステータスで押した技)
const BeatQuestArmTechSheet = ({ party, equip, first = 0, look = '', onGear = null, onClose }) => {
  const [slot, setSlot] = React.useState(Math.min(first, party.members.length - 1)), [focusId, setFocusId] = React.useState(look || null);
  const m = party.members[slot] || party.members[0], key = beatQuestMemberKey(m), saved = party.techs && party.techs[key];
  const set = beatQuestArmTechSet(party, equip, party.members.indexOf(m)), all = [...set.list, ...set.rest], free = beatQuestArmTrial(m.sp);
  const focus = all.find((t) => t.id === focusId) || all[0], on = !!focus && set.list.includes(focus), next = focus && (free || focus.from !== 'arm') ? beatQuestArmTechPick(set, saved, focus.id, free) : null;
  const label = on ? (next ? '外す' : '外せません') : free ? (set.list.length < BEAT_QUEST_TECH_MAX ? '付ける' : '4番と入れ替える') : !set.room ? '枠がいっぱい' : set.own.length < set.room ? '付ける' : '入れ替える';
  const armOf = (t) => (t.from === 'arm' && equip.arms ? equip.arms.items.find((w) => w.uid === t.uid) || null : null), leadOf = (t) => { const w = armOf(t); return w ? `${beatQuestFxRarityName(w)} ${beatQuestArmItemName(w)}${w.plus ? ` +${w.plus}` : ''}` : '自分の技'; };
  const strip = (t, n) => { const w = armOf(t); return <BeatQuestTechStrip key={t.id} n={n} stat T={beatQuestKitTechNow(set, t)} lead={leadOf(t)} className={`${w ? `r${w.rarity}` : 'own'}${n ? '' : ' off'}`} art={w ? <BeatQuestWeaponArt w={w} /> : <BeatQuestFace m={m} size={44} />}
    data-beat-quest-tech-row={t.id} data-tech-from={t.from === 'arm' ? 'arm' : 'own'} data-used={n ? '1' : '0'} aria-pressed={focus.id === t.id} onClick={() => setFocusId(t.id)} />; };
  return (
    <ModalSheet title="技セット" onClose={onClose} dataProps={{ 'data-bq-adventure-sheet': 'tech' }}>
      <ViewCss>{BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_ADVENTURE_SHEET_CSS + BEAT_QUEST_ARM_TECH_CSS}</ViewCss><BeatQuestKitStyle />
      <div data-beat-quest-tech-sheet="arms" className="mhqb-tsheet tech bqts">
        <div className="who">
          {party.members.map((x, i) => <button key={i} type="button" aria-pressed={i === slot} onClick={() => { setSlot(i); setFocusId(null); }}><BeatQuestFace m={x} /><b>{x.name || beatQuestMonName(x.sp)}</b></button>)}
        </div>
        {focus ? <BeatQuestArmTechInfo set={set} t={focus} lead={leadOf(focus)} on={on} label={label} onPress={next ? () => { void beatQuestSetTechs(key, next); } : null} onGear={onGear} /> : null}
        <div className="bqts-l" ref={beatQuestMoreRef}>
          <p className="cnt"><b>戦いで使う技</b><span>{set.list.length} / {BEAT_QUEST_ARM_SLOTS}</span></p>
          {set.list.map((t, i) => strip(t, i + 1))}
          {set.rest.length ? <><p className="cnt"><b>枠の外</b></p>{set.rest.map((t) => strip(t, 0))}</> : null}
        </div>
      </div>
    </ModalSheet>
  );
};
const BEAT_QUEST_ARM_TECH_CSS = `
.bqts.bqts.mhqb-tsheet{display:flex;flex-direction:column;gap:8px;min-height:0;color:#2c1a0c}.bqts p{margin:0}.bqts i,.bqts u{font-style:normal;text-decoration:none}
.bqts-i{position:relative;box-sizing:border-box;min-height:148px;padding:6px 128px 6px 10px;background:#fbf0d3;border:1px solid #aa906c}
.bqts-i .hd{display:flex;align-items:flex-start;gap:6px;font-size:12px;line-height:18px;font-weight:700;color:#5a452c}.bqts-i .hd span{min-width:0;word-break:keep-all;overflow-wrap:anywhere}.bqts-i .hd i{flex:none;white-space:nowrap;padding:0 6px;font-size:11px;font-weight:900;color:#fff3d6;background:#6b5137;border-radius:3px}
.bqts-i .nm{display:flex;flex-wrap:wrap;align-items:center;gap:0 10px}.bqts-i .nm>b{font:900 18px/25px var(--bq-serif,serif)}.bqts-i .say{font-size:13px;line-height:18px;font-weight:900}
.bqts-i .nu{display:flex;align-items:center;gap:6px;font-size:11px;line-height:20px;font-weight:700}.bqts-i .nu b{font-size:15px;font-weight:900}.bqts-i .nu .g{margin-left:8px}.bqts-i .nu{margin-right:-118px;white-space:nowrap}
.bqts-i .fx{display:flex;flex-wrap:wrap;gap:0 10px;align-items:baseline;margin-right:-118px;font-size:12px;line-height:17px;font-weight:700}.bqts-i .at{flex-basis:100%;display:grid;grid-template-columns:repeat(5,auto);justify-content:start;gap:0 12px}.bqts-i .at em{font-style:normal;white-space:nowrap;font-size:11px;line-height:14px;color:#6a5336}.bqts-i .at span{display:grid}.bqts-i .at small{font-size:11px;line-height:14px;color:#6a5336;white-space:nowrap}.bqts-i .at b{font-size:14px;line-height:17px;font-weight:900}
[data-bq-adventure-sheet] .bqts-i .mhg-plate.mhg-plate.mhg-plate.bqk-btn{position:absolute;right:8px;top:8px;width:112px;height:48px;min-height:48px;padding:0;font-size:14px}
.bqts-l{display:grid;gap:4px;align-content:start;grid-auto-rows:max-content}.bqts-l .cnt{display:flex;justify-content:space-between;align-items:baseline;padding:0 4px;font-size:13px;line-height:18px;font-weight:900;color:#38271d}
.bqts .bqk-strip .ic img{max-width:none}.bqts .bqk-strip.own .ic{background:#5a7d9a;border-color:#e8dcc4}.bqts .bqk-strip.own .ic>img{left:0;top:0;width:100%;height:100%}.bqts .bqk-strip.off{opacity:.72}
.bqts .bqk-strip[aria-pressed="true"]{outline:3px solid #b3261e;outline-offset:-4px;opacity:1}
.bqts .bqk-strip .tx{display:flex;flex-wrap:wrap;gap:0 8px}.bqts .bqk-strip .ld{display:none}.bqts .bqk-strip .st{order:4}.bqts .bqk-strip :is(.nm,.say){order:2;flex:1 0 100%}.bqts .bqk-strip .say{order:3}.bqts .bqk-strip .nm{justify-content:space-between}
@container bqSheet (max-width:350px){.bqts-i{padding-right:98px;min-height:138px}.bqts-i .fx{margin-right:-92px}.bqts-i .nm>b{font-size:16px;line-height:22px}[data-bq-adventure-sheet] .bqts-i .mhg-plate.mhg-plate.mhg-plate.bqk-btn{width:88px;font-size:12px}.bqts-i .at{gap:0 8px}.bqts-i .nu{margin-right:-92px;white-space:nowrap}.bqts .bqk-strip :is(.ld,.st){display:none}.bqts .bqk-strip{min-height:48px}}
@container bqSheet (min-aspect-ratio:1/1){[data-bq-adventure-sheet="tech"] .mh-msheet-box{max-width:760px}[data-bq-adventure-sheet="tech"] .mh-msheet-bd{display:flex;flex-direction:column;overflow:hidden;padding:6px 8px}
 [data-bq-adventure-sheet="tech"] .bqts.bqts.mhqb-tsheet.tech{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,.72fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);align-items:stretch;gap:4px 10px}[data-bq-adventure-sheet="tech"] .bqts .who{grid-column:1 / -1}
 .bqts-i{grid-area:2/1;align-self:start;max-height:100%;overflow-y:auto;min-height:0;padding:5px 10px}.bqts-i :is(.fx,.nu){margin-right:0}.bqts-i .at{gap:0 9px}[data-bq-adventure-sheet] .bqts-i .mhg-plate.mhg-plate.mhg-plate.bqk-btn{position:relative;top:auto;right:auto;width:100%;height:44px;min-height:44px;margin-top:5px}
 [data-bq-adventure-sheet="tech"] .bqts-l{grid-area:2/2;min-height:0;overflow-y:auto;overscroll-behavior:contain;gap:2px}[data-bq-adventure-sheet="tech"] .bqts-l .cnt{grid-area:auto;font-size:12px;line-height:16px}
 .bqts .bqk-strip .tx{display:grid;grid-template-columns:minmax(0,1fr) auto}.bqts .bqk-strip{min-height:46px;padding-block:1px;grid-template-columns:auto 38px minmax(0,1fr)}.bqts .bqk-strip .ic{width:38px;height:38px}.bqts .bqk-strip .ld{display:none}.bqts .bqk-strip .nm{display:contents}.bqts .bqk-strip .nm>b{grid-area:1/1;font-size:14px}.bqts .bqk-strip .bqk-roles{grid-area:2/2;justify-self:end;flex-wrap:nowrap}.bqts .bqk-strip .say{grid-area:2/1/3/3;padding-right:64px;font-size:11px;line-height:13px;letter-spacing:-.03em;align-self:center}}
@container bqSheet (min-aspect-ratio:1/1) and (max-width:620px){.bqts-i{position:relative}.bqts-i .hd{display:none}.bqts-i .nm{padding-right:86px;min-height:48px;align-content:center}.bqts-i .nm>b{font-size:13px;line-height:18px;letter-spacing:-.04em;flex-basis:100%;white-space:nowrap}.bqts-i .say{font-size:12px;line-height:16px}.bqts-i .nu{line-height:18px}.bqts-i .at{gap:0 4px;letter-spacing:-.07em}.bqts-i .at :is(small,em){font-size:10px}[data-bq-adventure-sheet] .bqts-i .mhg-plate.mhg-plate.mhg-plate.bqk-btn{position:absolute;top:4px;bottom:auto;left:auto;right:6px;width:82px;margin:0;font-size:12px}
 .bqts .bqk-strip .st{display:none}.bqts .bqk-strip .nm{display:flex}.bqts .bqk-strip .bqk-roles{grid-area:auto}.bqts .bqk-strip .say{padding-right:0}}
`;
// equip … 戦いに渡すのと同じ装備(80 の beatQuestEquipOf)。持っている武器のわざも、戦いと同じ候補・同じ付け方で見せる
const BeatQuestTechSheet = (props) => (props.equip && props.equip.arms ? <BeatQuestArmTechSheet {...props} /> : <BeatQuestOldTechSheet {...props} />);
const BeatQuestOldTechSheet = ({ party, equip = null, first = 0, onClose }) => {
  const [slot, setSlot] = React.useState(Math.min(first, party.members.length - 1));
  const m = party.members[slot] || party.members[0];
  const lv = beatQuestLevelOf(m.exp, m.aw).lv;
  const key = beatQuestMemberKey(m);
  const wt = equip && typeof beatQuestMemberWeaponTechs === 'function' ? beatQuestMemberWeaponTechs(equip, key, m.sp, lv) : [];
  const lo = beatQuestLoadout(m.sp, lv, party.techs && party.techs[key], wt);
  const on = lo.map((t) => t.id);
  // 使えなくなったわざの空きを自動で埋めた物(保存はそのまま・選び直すとこの並びが保存になる)と、使えなくなったわざ(r1215-012・窓口 Q12-4)
  const autoIds = new Set(lo.filter((t) => t.auto).map((t) => t.id));
  const lost = beatQuestLostTechs(m.sp, lv, party.techs && party.techs[key], wt);
  const all = [...beatQuestLearnedTechs(m.sp, lv, wt)].sort((a, b) => a.rank - b.rank || a.power - b.power);
  // 保存は今までの形のまま(技の id の並び)。同じ名前の自身のわざがある武器のわざは、自身のわざの id で残す
  // 別の技を選び直しただけで、同名で隠れている選択を上書きしない(依頼05・11)
  const saveIds = (list) => beatQuestTechSaveIds(m.sp, lv, party.techs && party.techs[key], wt, list);
  const save = (list) => { const ids = saveIds(list); if (ids) void beatQuestSetTechs(key, ids); };
  const [focusId, setFocusId] = React.useState(null);
  const focus = all.find((t) => t.id === focusId) || all.find((t) => on.includes(t.id)) || all[0];
  const stored = saveIds(on);
  const full = on.length >= BEAT_QUEST_TECH_MAX || !stored || stored.length >= BEAT_QUEST_TECH_MAX;
  const toggle = (t) => {
    if (on.includes(t.id)) { if (on.length > 1) void save(on.filter((x) => x !== t.id)); return; }
    if (!full) void save([...on, t.id]);
  };
  return (
    <ModalSheet title="技セット" onClose={onClose} dataProps={{ 'data-bq-adventure-sheet': 'tech' }}>
      <ViewCss>{BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_ADVENTURE_SHEET_CSS}</ViewCss>
      <div data-beat-quest-tech-sheet className="mhqb-tsheet tech">
        <div className="who">
          {party.members.map((x, i) => (
            <button key={i} type="button" aria-pressed={i === slot} onClick={() => { setSlot(i); setFocusId(null); }}>
              {typeof BeatQuestFace === 'function' ? <BeatQuestFace m={x} /> : <img src={beatQuestFaceSrc(x.sp)} alt="" draggable={false} />}<b>{x.name || beatQuestMonName(x.sp)}</b>
            </button>
          ))}
        </div>
        {focus ? <BeatQuestTechInfo t={focus} sp={m.sp} lv={lv} on={on} full={full} onToggle={toggle} /> : null}
        <p className="cnt"><span>付けた技 {on.length} / {BEAT_QUEST_TECH_MAX}</span>{stored && stored.length > on.length ? <small>同名で非表示 {stored.length - on.length}枠</small> : null}</p>
        <div className="mhqb-techs">
          {all.map((t) => {
            const sel = on.includes(t.id);
            return (
              <button key={t.id} type="button" className={`mhqb-tech${focus && focus.id === t.id ? ' look' : ''}`} aria-pressed={sel} onClick={() => setFocusId(t.id)}>
                <b>{t.name}{t.from === 'weapon' ? <em className="wp">{t.sub ? 'サブ' : '武器'}</em> : null}{autoIds.has(t.id) ? <em className="wp auto">自動</em> : null}</b>
                <small><i>{`ランク${beatQuestTechRank(t)}`}</i><span>{t.help || `威力 ${beatQuestPowText(t)}`}</span><span className="gt">ガッツ {beatQuestTechCost(t)}</span></small>
                <BeatQuestFxChips fx={beatQuestTechEffects(t, { sp: m.sp })} />
              </button>
            );
          })}
          {lost.map((t) => (
            <button key={`lost-${t.id}`} type="button" className="mhqb-tech lost" disabled>
              <b>{t.name}<em className="wp lost">使えない</em></b>
              <small><i>{`ランク${beatQuestTechRank(t)}`}</i><span>武器から覚える技</span></small>
            </button>
          ))}
        </div>
      </div>
    </ModalSheet>
  );
};

// 履歴はその戦いの記録だけを読む。何もしない・支援が敵の攻撃の直前にある場合も、一覧には別の行として出す。
// 敵の番の成績(r1223-878・攻める番と同じ数え方)。防がずに別の行動をした番は、演奏していないので「防御なし」。q の無い前の記録は rate を読む
const beatQuestFoeRateText = (l) => (l.pre ? '防御なし' : `成績 ${Number.isFinite(l.q) ? l.q : l.rate}%`);
const beatQuestBattleLogText = (l, b, linkPrevious = false) => {
  const burn = l.burn ? `・火傷 ${l.burn}` : '';
  if (l.k === 'rest') {
    const m = b.members[l.i];
    return `${m ? m.name || beatQuestMonName(m.sp) : '味方'}はガッツをためた(+${l.v})`;
  }
  if (l.k === 'ex') { const c = l.combo ? BEAT_QUEST_COMBOS.find((x) => x.id === l.combo) : null; return `${c ? `合体技「${c.name}」・` : ''}EX「${l.list.map((x) => x.name).join('」「')}」${l.v > 0 ? ` → ${l.v.toLocaleString()} ダメージ` : ''}`; }
  if (l.k === 'idle') return `何もしない → 全員のライフ +${l.v}・ガッツ +${l.g}`;
  if (l.k === 'heal') {
    const main = beatQuestSupportLogText(l);
    const damage = !linkPrevious && l.dmg > 0 ? `・${l.dmg.toLocaleString()} ダメージ` : '';
    return `「${l.tech}」 成績 ${l.rate}% → ${main}${damage}${l.sup === 'arm' ? '' : beatQuestFxLogText(l)}${burn}`;
  }
  if (l.k === 'ally') return `${l.crit ? (l.superCrit ? 'スーパークリティカル! ' : 'クリティカル! ') : ''}「${l.tech}」 成績 ${l.rate}% ${l.help ? '' : `→ ${l.v.toLocaleString()} ダメージ`}${beatQuestFxLogText(l)}${l.streak ? `・連打 ${l.streak}` : ''}${burn}${beatQuestExLogText(l)}`;
  if (l.pre) return `${linkPrevious ? `${beatQuestPreLogText(b.log)}・` : ''}防御せずに「${l.tech}」で ${l.v} ダメージを受けた${linkPrevious ? '' : burn}`;
  return `${l.drained ? '弱った' : ''}「${l.tech}」 ${beatQuestFoeRateText(l)} → ${l.v} ダメージを受けた${burn}${beatQuestExLogText(l)}${beatQuestTalentLogText(l)}`;
};

// 戦いの表を読むだけの窓。盤面は閉じるまでポインターもキーボードも操作できなくし、閉じたら元の札に戻す。
// いまの能力と装備の効き目(磨きの版で、戦いの画面から外した数字)
const BeatQuestBattleStats = ({ b }) => <section className="bqp-stats" data-bq-battle-stats>
  <table><thead><tr><th scope="col">いまの能力</th><th scope="col">攻撃</th><th scope="col">防御</th><th scope="col">素早さ</th></tr></thead>
    <tbody>{[b.foe, ...b.members].map((m, i) => <tr key={i}><th scope="row">{m.name || beatQuestMonName(m.sp)}</th><td>{m.atk}</td><td>{Number.isFinite(m.def) ? m.def : 0}</td><td>{m.speed}</td></tr>)}</tbody></table>
  {b.members.map((m, i) => { const fx = beatQuestFxShort(m.fx); return fx.length ? <p key={i}><b>{m.name || beatQuestMonName(m.sp)}の装備</b>：{fx.join('・')}</p> : null; })}
</section>;
const BeatQuestBattleNotes = ({ info, b, onClose }) => {
  const log = info.kind === 'log', name = log ? '戦いの記録' : info.kind === 'pred' ? 'ダメージ予測' : info.kind === 'hurt' ? '被ダメージの予測' : info.kind === 'marks' ? '効いている効果' : '効果', [who, setWho] = React.useState(info.who);
  const body = React.useRef(null), close = React.useRef(null);
  React.useLayoutEffect(() => {
    if (log && body.current) body.current.scrollTop = body.current.scrollHeight;
    if (close.current) close.current.focus({ preventScroll: true });
  }, [log]);
  const keydown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
    if (e.key === 'Tab') {
      e.preventDefault();
      const all = [close.current, body.current, ...(body.current ? body.current.querySelectorAll('button') : [])].filter(Boolean), next = all[(all.indexOf(e.target) + (e.shiftKey ? all.length - 1 : 1)) % all.length];
      if (next) next.focus();
    }
  };
  return <div className="bqv-notes-dimmer" data-bq-notes-sheet role="dialog" aria-modal="true" aria-label={name} onKeyDown={keydown} onPointerDown={(e) => { if (e.target === e.currentTarget) e.preventDefault(); }}>
    <section className="bqv-notes-sheet">
      <header><h3>{name}</h3><button ref={close} type="button" data-mh-back className="bqv-notes-btn" onClick={onClose}>閉じる</button></header>
      <div ref={body} className="bqv-notes-body" tabIndex={0} role="region" aria-label={log ? 'この戦いの記録を読む' : info.kind === 'pred' || info.kind === 'hurt' ? '予測を読む' : '効果の説明を読む'}>
        {log ? b.log.length ? <ol>{b.log.map((l, i) => <li key={i}>{beatQuestBattleLogText(l, b)}</li>)}</ol> : <p>記録はありません。</p>
          : info.kind === 'pred' ? <BeatQuestDamageSheet info={info} b={b} /> : info.kind === 'hurt' ? <BeatQuestHurtSheet fp={info.fp} b={b} /> : info.kind === 'marks' ? <BeatQuestMarkSheet b={b} who={who} onWho={setWho} /> : <><BeatQuestBattleEffect info={info} b={b} /><BeatQuestIslandRules b={b} />{beatQuestPolishMode() === 'new' ? <BeatQuestBattleStats b={b} /> : null}</>}
      </div>
    </section>
  </div>;
};

const BeatQuestBattleEffect = ({ info, b }) => {
  const { mode, t, m, fp, pred } = info;
  const sup = t && m ? beatQuestSupportOf(t) : '';
  // 支援技には攻撃時の上乗せが付かない。守る番の回復・支援では敵にダメージを与えないので吸収も対象外。
  const fx = t && m ? beatQuestTechEffects(t, { sp: m.sp }).filter((e) =>
    (!sup || !['crit', 'pierce', 'multi'].includes(e.id)) && (mode !== 'support' || e.id !== 'drain')) : [];
  const allyName = (x) => x.name || beatQuestMonName(x.sp);
  const support = BEAT_QUEST_SUPPORT;
  const pct = (x) => `${Math.round(x * 100)}%`;
  const isBoss = beatQuestFoeIsBoss(b.foe);
  const R = BEAT_QUEST_FX_RULE;
  const side = info.mode === 'support' ? '敵の攻撃は防御せずに受けます' : '';
  const span = (x) => (x.lo < x.v ? `${x.lo}〜${x.v}` : x.v), taken = fp && mode !== 'guard' ? <p>被ダメージ予測：{fp.target === 'all' ? fp.hit.map((i) => <span key={i} style={{ display: 'block' }}>{allyName(b.members[i])} {span(fp.inc[i])}</span>) : <>{b.members[fp.aim] ? allyName(b.members[fp.aim]) : '味方'} {span(fp)}</>}</p> : null;
  const supportRows = {
    heal: ['ライフ回復', `生きている味方のライフをそれぞれ最大${pct(support.heal)}回復`],
    guts: ['ガッツ回復', `生きている味方のガッツをそれぞれ最大${support.guts}回復`],
    mend: ['ライフとガッツの回復', `生きている味方のライフをそれぞれ最大${pct(support.mend.heal)}、ガッツを最大${support.mend.guts}回復`],
    cheer: ['攻撃アップ', `生きている味方それぞれの次の攻撃が最大${pct(support.cheer)}強くなる`],
    guard: ['防御アップ', `次の被ダメージに対して防御が最大${1 + support.guard}倍`],
    wind: ['素早さアップ', `生きている味方の素早さが最大${support.wind}上がる・${BEAT_QUEST_TECH_FX.first.turns}ラウンド`],
  };
  if (!m) return mode === 'guard' ? <>
    <p className="nm">防御</p><p>この攻撃を、叩いた成績に応じて防ぎます。</p>
    {fp ? <p>{fp.target === 'all' ? '生きている味方全員' : b.members[fp.aim] ? allyName(b.members[fp.aim]) : '味方'}が対象です。{fp.target === 'all' ? <><br />被ダメージ予測（満点〜成績{fp.loRate}%）：{fp.hit.map((i) => <span key={i} style={{ display: 'block' }}>{allyName(b.members[i])} {fp.inc[i].lo}〜{fp.inc[i].v}</span>)}</> : <><br />被ダメージ予測：{fp.lo}（満点）〜{fp.v}（成績{fp.loRate}%）・防御しないと {fp.bare}</>}</p> : null}
  </> : <><p className="nm">何もしない</p><p>このターンに、生きている味方のライフとガッツを最大値の{pct(BEAT_QUEST_IDLE.hp)}と{pct(BEAT_QUEST_IDLE.guts)}ずつ回復します。敵の攻撃は防御せずに受けます。</p>{taken}</>;
  if (!t) return <><p className="nm">ガッツをためる</p><p>このターンは攻撃せず、{allyName(m)}のガッツを最大{BEAT_QUEST_GUTS_REST}回復します。</p></>;

  // 味方だけを助ける技と、防ぐ番に使う守り・回復の武器の技は、対象が味方全員(社長 r1226-272)
  const forAlly = !!t.help || (mode === 'support' && t.from === 'arm');
  return <>
    <p className="nm">{t.name}</p>
    <p>{allyName(m)}・ガッツ {beatQuestTechCost(t)}</p>
    {side ? <p>{side}。</p> : null}{side ? taken : null}
    {sup && supportRows[sup] ? <p><b>{supportRows[sup][0]}：</b>{supportRows[sup][1]}。回復量や強さは成績で変わります。{mode === 'ally' ? ' 攻める番では敵にもダメージを与えます。' : ''}</p>
      : forAlly ? <p>対象：{beatQuestHelpWho(t)}。{t.help && mode !== 'support' ? '敵へのダメージはありません。' : ''}</p>
      : <p>対象：{b.foe.name}。{pred && !pred.heal ? `ダメージ予測 ${pred.lo.toLocaleString()}〜${pred.hi.toLocaleString()}（成績${pred.loRate}%〜満点）${pred.crit ? `・クリティカル時：最大${pred.crit.toLocaleString()}` : ''}。` : ''}</p>}
    {!sup && mode === 'ally' && m.fx && m.fx.healer ? <p>「癒しの花」により、技を使うと生きている味方のライフが最大{Math.round(BEAT_QUEST_HEALER_RATE * 150)}%回復します。</p> : null}
    {!sup && !t.own && beatQuestHabitText(t.habit) ? <p><b>技の型：{BEAT_QUEST_HABIT_NAME[t.habit] || 'なし'}。</b> {beatQuestHabitText(t.habit)}。</p> : null}
    {fx.length ? <>
      <p><b>追加効果</b>：成績{pct(R.at)}以上で発生します。続く長さは下の説明のとおりです。</p>
      <ul>{fx.map((e) => {
        const weak = e.id === 'elWeak', bossEffect = e.side === 'foe' && isBoss;
        const value = bossEffect && !weak ? Math.round(e.v * R.bossMul * 10) / 10 : e.v;
        const rawTurns = weak ? Math.floor(value) : e.turns;
        const span = (n) => bossEffect ? Math.max(1, n - R.bossCut) : n;
        const turns = rawTurns ? span(rawTurns) : 0, long = rawTurns ? span(rawTurns + 1) : 0;
        const unit = BEAT_QUEST_FX_BY_FOE_TURN.includes(e.id) ? '回の敵の行動' : 'ラウンド';
        const target = e.side === 'foe' ? b.foe.name : e.side === 'ally' || (e.id === 'first' && t.role === 'wind') ? '生きている味方全員' : allyName(m);
        if (e.id === 'slow' && bossEffect) return <li key={e.id}><b>{e.name}：このボスには効きません</b><span>ボスの素早さと行動順は変わりません。</span></li>;
        const desc = e.id === 'para' && bossEffect ? '敵の攻撃が弱まる（行動の順は変わらない）'
          : e.text.replace(/体力/g, 'ライフ');
        return <li key={e.id}><b>{e.name}：{!weak ? `${value}${e.u}` : '相性1段'}{turns ? `・${turns}${unit}` : '・その場のみ'}</b><span>対象：{target}。{desc}。{long > turns ? ` 成績${pct(R.longAt)}以上では${long}${unit}。` : ''}</span></li>;
      })}</ul>
      {fx.some((e) => (e.turns || e.id === 'elWeak') && !BEAT_QUEST_FX_BY_FOE_TURN.includes(e.id) && !(isBoss && e.id === 'slow')) ? <p>1ラウンドは、全員の番がひと回りするまでです。</p> : null}
    </> : t.own && !beatQuestArmRows(b, m, t).length ? <p>{t.say}。</p> : t.from === 'arm' || t.own ? <><p><b>{forAlly ? '効果' : '追加効果'}</b>：{beatQuestArmSayNow({ st: b, m }, t)}</p><ul data-beat-quest-arm-rows={t.form || t.id}>{beatQuestArmRows(b, m, t).map((e) => (e.at
      ? <li key={e.id}><b>{e.name}：<span style={{ display: 'inline-block', margin: 0, font: 'inherit', color: 'inherit' }}>{e.who ? `${e.who} ` : ''}{e.at[1].s}{e.at[1].turns ? `・${e.at[1].turns}ラウンド` : ''}</span></b><span>{e.at.map((x, k) => <span key={x.rate} style={{ display: 'inline-block', marginRight: 8 }}>{x.rate ? `成績${pct(x.rate)}以上` : `${pct(e.at[k - 1].rate)}未満`} {x.s}{x.turns !== e.at[1].turns ? `・${x.turns}ラウンド` : ''}</span>)}</span></li>
      : <li key={e.id}><b>{e.text}</b></li>))}</ul></> : <p>追加効果なし。</p>}
  </>;
};

// 磨きの版の見た目(戦いの画面とフィニッシュ)。大きさは器の大きさ(cqw/cqh)で決めるので、横向きボタンで回しても同じ形になる
const BEAT_QUEST_POLISH_CSS = `
.bqv-camp .bqp-main{display:flex;flex-direction:column;overflow:hidden;background:#3e2c1d}
.bqp-foe-art img{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqp-foe-art img.down{opacity:.4;filter:grayscale(.8)}
.bqp-allies .f img{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqp-allies .f img.down{opacity:.45;filter:grayscale(.8)}
.bqp-plate{position:absolute;z-index:4;left:0;right:0;top:0;padding:5px 10px 9px;background:linear-gradient(#20160dee,#20160dc4 70%,transparent);color:#fff3d6}
.bqp-plate .nm{display:flex;align-items:center;gap:5px;margin:0;min-width:0}
.bqp-plate .nm>b{--fs:20px;font:900 clamp(14px,calc((100cqw - 205px) / var(--n,6)),var(--fs))/1.12 var(--bq-serif);min-width:0;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance} /* 長い名前は字を14pxまで小さくし、それでも入らない時だけ「の」のあとで2行(r1222-065) */
.bqp-plate .nm>small{flex:none;font-size:11px;font-weight:800;color:#ffd58a}
.bqp-plate .hpn{margin-left:auto;flex:none;font-size:11px;font-weight:700;color:#e9d6b0;font-variant-numeric:tabular-nums}
.bqp-plate .hpn b{font-size:20px;font-weight:900;color:#fff}
.bqv-camp .bqp-plate .bqv-bar{height:16px;margin-top:1px}
.bqv-camp .bqp-plate .bqv-bar i{inset-block:3px}
.bqv-camp .bqp-plate .bqv-bar i.cur{background:url('images/ui/beat-quest-battle/battle-gauge-enemy.png') center/100% 100%}
@keyframes bqpPop{from{transform:scale(.86);opacity:.3}}
.bqp-party{flex:none;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));background:#d9c49d url('images/ui/beat-quest-battle/battle-party-cloth.png') center/100% 100%;color:var(--bq-ink);position:relative;z-index:2}
.bqp-mem{position:relative;min-width:0;padding:5px 9px 4px;border-left:1px solid #ae976d}
.bqp-mem:first-child{border-left-color:transparent}
.bqp-mem p{margin:0}
.bqp-mem .nm{display:flex;align-items:center;gap:3px;min-width:0}
.bqp-mem .nm b{font:900 13px/1.3 var(--bq-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqp-mem .nm small{margin-left:auto;flex:none;font-size:10px;font-weight:700;color:var(--bq-dim)}
.bqp-mem .lf{line-height:1.05}
.bqp-mem .lf b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.bqp-mem .lf small{font-size:11px;font-weight:700;color:var(--bq-dim)}
.bqv-camp .bqp-mem .bqv-bar{height:12px}
.bqv-camp .bqp-mem .bqv-bar i:first-child{background:url('images/ui/beat-quest-battle/battle-gauge-guts.png') center/100% 100%}
.bqv-camp .bqp-mem .gt{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px;margin-top:2px;font-size:10px;font-weight:800;color:var(--bq-dim)}
.bqp-mem .gt .bqv-bar{height:8px!important}
.bqp-mem .gn{display:inline-block;font:900 15px/1 BqImpactDigits,'Arial Black',sans-serif;font-style:normal;font-variant-numeric:tabular-nums;white-space:nowrap;animation:bqGain .28s ease-out both}
.bqp-mem .gn.hp{margin-left:5px}.bqp-mem .gn.hp.up{color:#146c2e}.bqp-mem .gn.hp.dn{color:#b3180c}
.bqp-mem .gn.guts{font-size:13px;min-width:30px;color:#7a4a00}.bqp-mem .gn.guts.dn{color:#7a3b1c}
@keyframes bqGain{0%{transform:translateY(5px) scale(.7);opacity:0}60%{transform:translateY(-1px) scale(1.18);opacity:1}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){.bqp-mem .gn{animation:none}}
.bqp-mem .gt b{font-size:11px;color:var(--bq-ink)}
.bqp-mem .marks{display:flex;flex-wrap:wrap;gap:0 4px;min-height:14px}
.bqp-mem.now{background:#fff6d6;box-shadow:inset 0 4px #d9982c}
.bqp-mem.danger .lf b{color:#a3231a}
.bqp-mem.down{opacity:.55}
.bqv-camp .bqp-main .bqv-panel{max-height:none;padding-top:6px}
.bqv-camp .bqp-main .bqv-tech small.ds,.bqv-camp .bqp-main .bqv-tech small.old{display:none}
.bqv-camp .bqp-main .warn{display:none}
.bqv-camp .bqp-main .bqv-techs{padding:3px}
.bqv-camp .bqp-main .bqv-tech.rest:nth-child(odd){grid-column:1/-1;flex-direction:row;display:flex;align-items:center;justify-content:space-between;min-height:44px;padding:4px 14px}
.bqv-camp .bqp-main .bqv-tech b{font-size:16px}
.bqv-camp .bqv-tech:has(>.bqp-cnt){position:relative;overflow:visible;padding-top:10px}.bqv-camp .bqp-main .bqv-tech:has(>.arm){padding-block:6px}.bqv-camp .bqv-tech small.arm{display:block;font-size:11px;line-height:1.2;color:#e8cf9d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqv-camp .bqp-main .bqv-techs:has(.bqp-cnt){padding-top:11px}.bqp-cnt{position:absolute;right:6px;top:-9px;padding:0 6px;border-radius:3px;background:#b3261e;color:#fff;font-size:11px;font-weight:900;line-height:16px;white-space:nowrap;font-variant-numeric:tabular-nums}
/* 低い横: 技の札が2列で狭い。長い印(アビリティ +44〜52%)が隣の札に重ならないように詰める */
@media(max-height:360px) and (orientation:landscape){.bqp-cnt[data-beat-quest-perk-boost]{right:1px;padding:0 3px;font-size:10px;letter-spacing:-.6px}}
.bqp-nums{display:flex;align-items:baseline;gap:9px;font-size:11px;font-weight:700;color:#f2e5c9}
.bqp-nums strong{margin-left:3px;font-size:16px;font-weight:900;color:#ffe2a8;font-variant-numeric:tabular-nums}
.bqv-camp .bqp-main .bqv-tech[aria-pressed="true"]{box-shadow:0 0 0 2px #fde047;transform:translateY(-1px)}
.bqv-camp .bqp-main .bqv-noted-head h3{font-size:16px}
.bqv-camp .bqp-main .bqv-noted-head small{display:none}
.bqv-camp .bqp-main .bqv-noted-head .bqv-notes-btn{min-height:44px;margin-block:-6px;font-size:11px}
.bqv-camp .bqp-main .bqb{min-height:52px}
.bqv-camp .bqp-main .bqv-turn-cue{inset:42% auto auto 50%}
@container bqcamp (max-height:655px){.bqv-camp .bqp-main .bqv-turn-cue{top:26%}}
@container bqcamp (max-width:360px){.bqp-mem .nm small{display:none}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech b{font-size:13px;letter-spacing:-.03em}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech b:has(.fit) svg{display:none}} /* 縦320: 6字の技の名前(ライトニング)を「…」で切らない */
@container bqcamp (max-height:655px){
 .bqp-mem{padding-inline:6px}.bqp-mem .lf b{font-size:16px}
 .bqv-camp .bqp-main .bqb{min-height:46px}
 .bqp-plate .nm>b{--fs:16px}.bqp-plate .hpn b{font-size:16px}
}
/* 縦の低い画面(縦320×568 など): 技が4つ並んでも戦場が低くならないよう、技の札を2段に詰める(効果の字は威力の右。入りきらない時だけ3段目へ折れる) */
@container bqcamp (max-width:425px) and (max-height:620px){
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech:not(.rest){display:flex;flex-flow:row wrap;place-content:center flex-start;align-items:center;gap:0 4px;padding:2px 7px;min-height:44px}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech:has(>.arm):not(.rest){padding-block:6px}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech:has(>.bqp-cnt):not(.rest){padding-top:9px}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech:not(.rest)>b{flex:1 0 100%;min-width:0;font-size:14px}
 .bqp-main:not(.bqp-wide) .bqp-nums{gap:4px;font-size:10px;letter-spacing:-.4px;white-space:nowrap}.bqp-main:not(.bqp-wide) .bqp-nums strong{margin-left:1px;font-size:14px;line-height:1.15}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech .mhqb-fxs{margin-left:auto;flex:none;max-width:100%;column-gap:3px;row-gap:0}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-tech .mhqb-fxc{line-height:1.1}
 .bqp-main:not(.bqp-wide) .bqp-mem{padding-block:4px 2px}.bqp-main:not(.bqp-wide) .bqp-mem .nm b{line-height:1.15}.bqv-camp .bqp-main:not(.bqp-wide) .bqp-mem .gt{margin-top:0}.bqp-main:not(.bqp-wide) .bqp-mem .marks{min-height:12px;line-height:12px}
}
/* 横: 左に戦場と隊・右に行動 */
/* 切り欠き: 絵は端まで敷き、字と数字と札だけを内側へ寄せる。行動の欄は、右の切り欠きの分だけ広げて、技の名前の幅を保つ */
.bqv-camp .bqp-wide{--bq-sl:var(--mh-sa-left,0px);display:grid;grid-template-columns:minmax(0,1fr) calc(36% + var(--mh-sa-right,0px));grid-template-rows:minmax(0,1fr) auto}
.bqp-wide .bqp-party{grid-area:2/1}
.bqv-camp .bqp-wide .bqv-panel{grid-area:1/2/3/3;overflow:auto;border-left:2px solid #886540;padding-left:7px}
.bqp-wide .bqp-plate{padding-left:calc(10px + var(--bq-sl))}.bqp-wide .bqp-party{padding-left:var(--bq-sl)}
.bqv-camp .bqp-wide .bqb{padding-inline:5px}.bqv-camp .bqp-wide .bqb .md{flex:none;width:18px;height:18px}
.bqv-camp .bqp-wide .bqb span,.bqv-camp .bqp-wide .bqb.long span{overflow:visible;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;letter-spacing:0;font-size:15px;line-height:1.15}.bqv-camp .bqp-wide .bqb.long span{font-size:13px} /* 技の名前は「…」にせず、2行で全部出す */
.bqv-camp .bqp-wide .bqv-panel .bqv-options{margin-top:auto}
.bqv-camp .bqp-wide .bqv-techs{grid-template-columns:repeat(2,minmax(0,1fr))}
.bqv-camp .bqp-wide .bqv-panel>:is([data-beat-quest-over],.mhqb-num,.mhqb-acts){flex:none}
.bqv-camp .bqp-wide .bqv-turn-cue{left:32%}
.bqp-wide .bqp-mem .marks{display:none}
.bqp-wide .bqp-mem{padding-block:3px}
.bqv-camp .bqp-main .bqv-turn-cue{z-index:6}
.bqp-nums,.bqp-nums>span{white-space:nowrap}
.bqp-wide .bqp-nums{gap:4px}.bqp-wide .bqp-nums strong{margin-left:2px}
@container bqcamp (max-width:900px) and (min-aspect-ratio:1/1){.bqv-camp .bqp-main.bqp-wide .bqp-nums{gap:3px;font-size:10px;letter-spacing:-.4px}.bqv-camp .bqp-main.bqp-wide .bqp-nums strong{margin-left:1px;font-size:15px}}
/* 見出しは角の鋲の右から始める / 横(幅701〜): 効果の付いた技の札は、名前と効果を枠の線に乗せない */
.bqv-camp .bqp-main .bqv-panel h3{padding-left:8px}
@container bqcamp (min-width:701px) and (min-aspect-ratio:1/1){.bqv-camp .bqp-wide .bqv-tech:has(>.mhqb-fxs):not(.rest){padding-block:8px}}
@container bqcamp (max-width:700px) and (min-aspect-ratio:1/1){
 .bqv-camp .bqp-wide{grid-template-columns:minmax(0,1fr) calc(42% + var(--mh-sa-right,0px))}
 .bqv-camp .bqp-wide .bqv-techs{grid-template-columns:minmax(0,1fr)}
 .bqv-camp .bqp-wide .bqv-tech,.bqv-camp .bqp-wide .bqv-tech.rest:nth-child(odd){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;min-height:44px;padding:3px 10px}
 .bqv-camp .bqp-wide .bqv-tech b{display:flex;font-size:13px}.bqv-camp .bqp-wide .bqv-tech b i,.bqv-camp .bqp-wide .bqv-tech .mhqb-fxs{display:none}
 .bqp-wide .bqp-nums{gap:5px}.bqv-camp .bqp-wide .bqv-tech small.arm{order:1;grid-column:1/-1}
 .bqv-camp .bqp-wide .bqv-tech.rest:nth-child(odd){grid-template-columns:auto minmax(0,1fr);padding-inline:8px}.bqv-camp .bqp-wide .bqv-tech.rest b{font-size:12px;letter-spacing:-.03em;white-space:nowrap}.bqv-camp .bqp-wide .bqv-tech.rest b em{overflow:visible}.bqv-camp .bqp-wide .bqv-tech.rest small:not(.ds){font-size:10px;letter-spacing:-.03em;text-align:right;white-space:nowrap}
}
/* 低い横(高さ320〜375): 技の札を2列にし、武器が4本でも「ガッツをためる」まで全部見せる。名前は1行 */
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){
 .bqv-camp .bqp-wide .bqv-techs{grid-template-columns:repeat(2,minmax(0,1fr));gap:3px}
 .bqv-camp .bqp-wide .bqv-tech,.bqv-camp .bqp-wide .bqv-tech.rest:nth-child(odd){grid-template-columns:minmax(0,1fr);align-content:center;gap:1px;min-height:46px;padding:2px 7px}
 .bqv-camp .bqp-wide .bqv-tech.rest:nth-child(odd){grid-template-columns:auto minmax(0,1fr);align-items:center}
 .bqv-camp .bqp-wide .bqv-tech small.arm{order:0;font-size:10px;line-height:1.1}.bqv-camp .bqp-wide .bqv-tech:has(>.arm){padding-block:4px}.bqv-camp .bqp-wide [data-beat-quest-guard-tech] small{font-size:10px;letter-spacing:-.06em}
 .bqv-camp .bqp-wide .bqv-tech b svg{display:none}.bqv-camp .bqp-wide .bqv-tech b em{white-space:nowrap;letter-spacing:-.02em}
 .bqv-camp .bqp-main.bqp-wide .bqp-nums{gap:4px;font-size:9px;letter-spacing:-.4px}.bqv-camp .bqp-main.bqp-wide .bqp-nums strong{margin-left:1px;font-size:13px}
 .bqp-wide .bqp-nums .bqv-flames{position:absolute;right:4px;top:7px;display:flex;flex-direction:column}.bqv-camp .bqp-wide .bqv-tech:has(.fit){padding-inline:5px}.bqv-camp .bqp-wide .bqv-tech b:has(>em>.fit){padding-right:9px}.bqv-camp .bqp-wide .bqv-tech b em .fit{letter-spacing:-.06em;--k:107.7cqi}.bqv-camp .bqp-wide .bqv-tech b em .fit.two{--cap:9.6px;line-height:1} /* 名前が2行でも、下の効果まで札に収める */ /* ヘイトの火は右の端に縦に並べ、名前に重ねない */.bqv-camp .bqp-wide .bqv-tech{position:relative}
 .bqv-camp .bqp-wide .bqv-tech.rest small:not(.ds){font-size:9px;letter-spacing:-.05em;text-align:left;overflow:visible;text-overflow:clip}.bqv-camp .bqp-wide .bqv-tech.rest:nth-child(odd) small:not(.ds){text-align:right}
}
@container bqcamp (max-width:700px) and (min-aspect-ratio:1/1){
 .bqv-camp .bqp-wide .bqv-tech .mhqb-fxs[data-beat-quest-tech-say]{display:flex;grid-column:1/-1}
 .bqv-camp .bqp-wide .bqv-tech:has(>[data-beat-quest-tech-say]){row-gap:0}
 .bqv-camp .bqp-wide .bqv-tech [data-beat-quest-tech-say] .mhqb-fxc{font-size:10px;line-height:12px;letter-spacing:-.03em;word-break:normal}
}
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){
 .bqv-camp .bqp-main.bqp-wide .bqv-tech:has(>[data-beat-quest-tech-say]){padding:2px 5px;min-height:58px;gap:0}
 .bqv-camp .bqp-main.bqp-wide .bqv-tech:has(>[data-beat-quest-tech-say]) :is(b,.bqp-nums){line-height:14px}
 .bqv-camp .bqp-main.bqp-wide .bqv-tech:has(.two):has(>[data-beat-quest-tech-say]){padding-block:1px}.bqv-camp .bqp-main.bqp-wide .bqv-tech:has(.two)>.bqp-nums{margin-block:-1px}.bqv-camp .bqp-main.bqp-wide .bqv-tech:has(.two)>[data-beat-quest-tech-say] .mhqb-fxc{line-height:11px} /* 名前も効果も2行の札 */
}
/* 低い横: 技のダメージの予想を低くまとめ、順番の顔に重ねない */
/* 低い横: Lv が2けたになっても、名前を切らない */
@container bqcamp (max-width:700px) and (min-aspect-ratio:1/1){.bqv-camp .bqp-wide .bqv-mem .r1 b{font-size:12px;letter-spacing:-.05em}.bqv-camp .bqp-wide .bqv-mem .r1 small{font-size:9px;letter-spacing:-.05em;gap:2px}}
/* 横の戦いの後: 右の欄は空いているので、字を大きくする */
@container bqcamp (min-aspect-ratio:1/1){.bqv-camp .bqp-wide .bqv-panel:has(>[data-beat-quest-over])>.mhqb-num{font-size:14px;line-height:1.5}}
/* 横で選ぶ物が3つまでの時: 札を1列で大きく出し、右の欄の下を大きく空けない */
@container bqcamp (min-aspect-ratio:1/1){
 .bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4))){flex:1 1 auto;grid-template-columns:minmax(0,1fr);grid-auto-rows:minmax(min-content,84px);align-content:start;gap:6px}
 .bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4)))>.bqv-tech:nth-child(n){display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:3px;padding:6px 14px}
 .bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4)))>.bqv-tech:nth-child(n) b{font-size:17px;flex-wrap:nowrap}.bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4)))>.bqv-tech:nth-child(n) b i{flex:none} /* 「ランク1」は名前と同じ行に置く。折れると、下の「吸収」などがボタンのふちにかかる */
 .bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4)))>.bqv-tech:nth-child(n) small:not(.ds){font-size:13px;letter-spacing:0;text-align:left}
}
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){
 .bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4))){grid-auto-rows:minmax(min-content,54px);gap:4px}
 .bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4)))>.bqv-tech:nth-child(n){gap:1px;padding:3px 12px}
 .bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4)))>.bqv-tech:nth-child(n) b{font-size:15px}
 .bqv-camp .bqp-wide .bqv-techs:not(:has(>:nth-child(4)))>.bqv-tech:nth-child(n) small:not(.ds){font-size:12px}
}
/* 技の演出の部品が動いている間: 敵はその部品が描く。暗くする幕で光を立たせる */
.bqx-shade{position:absolute;inset:-30px;background:#07060f;opacity:0;pointer-events:none;will-change:opacity}
.bqx-host{position:absolute;inset:0;z-index:10000;pointer-events:none}
.bqx-box{position:absolute;inset:0;overflow:hidden;pointer-events:none}.bqx-box :is([data-boost-shade],[data-boost-under]){display:none!important}
.bqx-host canvas{position:absolute;left:0;top:0;width:100%;height:100%}
.mhqs.bqx :is(.painted-hit,.tech-mark,.impact-flare){display:none!important}
.mhqs.bqx .hero{animation:none!important;opacity:1}
.mhqs.bqx :is(.bq-floriel-bloom,.bq-floriel-charge,.bq-floriel-armed){display:none!important}
.mhqs.bqx .field-bg{animation:none}
.mhqs.bqx .shake{animation:none!important;will-change:transform}
/* 技の場面をサクセスの舞台で描く時: もとの絵は隠し、舞台の面だけ。用意の間の絵(bqbout-still)は、始まる時と同じ場所 */
.mhqs.bqbout .shake>:not(.bqx-host){visibility:hidden!important}.mhqs.bqbout .bqx-host canvas{z-index:1}.mhqs.bqbout,.mhqs.bqbout-still{animation-name:none}
.mhqs.bqbout-still .bg{position:absolute;left:-8%;top:-4%;width:116%;height:108%;max-width:none;object-fit:cover}.bqbout-still .fig{position:absolute;display:block;transform-origin:50% 100%;animation:bqboutBreath 1.1s ease-in-out infinite alternate}.bqbout-still .fig u{position:absolute;inset:0;overflow:hidden;display:block}.bqbout-still .fig.A u{transform:scaleX(-1)}.bqbout-still .fig u.arm{overflow:visible}.bqbout-still .fig img{position:absolute;max-width:none}.bqbout-still .fig s{position:absolute;left:10%;bottom:-7px;height:14px;border-radius:50%;background:#0007}
@keyframes bqboutBreath{to{transform:scale(1.012,.985)}}
.mhqs.bqp.bqbout .hit-readout{top:25%!important}.mhqs.mhqs-foe.bqp.bqbout .party .num{left:42%;top:-68cqh}.mhqs.bqp.bqx.bqbout .ko-stamp{top:44%}.mhqs-foe:is(.bqbout,.bqbout-still) .bqp-foe-nm{display:none}
/* 縦のスーパークリティカル: 「SUPER」が体力の帯に触れないように、字だけを下げる。背の低い縦は、2段だと帯に重なるので1行に並べる(数字は少し上がり、顔から離れる) */
@container (orientation:portrait) and (min-height:800.1px){.mhqs.bqp.bqx.bqbout .critlbl.s{translate:0 3cqw}}
@container (orientation:portrait) and (max-height:800px){.mhqs.bqp.bqx.bqbout .critlbl.s{display:flex;gap:.3em;font-size:7cqw;rotate:-3deg;translate:0 3.4cqw}.mhqs.bqp.bqx.bqbout .critlbl.s b,.mhqs.bqp.bqx.bqbout .critlbl.s b:first-child{font-size:7cqw!important}}
/* 横: ダメージの数字は、受けたモンスターの顔のすぐ横へ(社長 r1223-716)。場所は 39-beat-quest-bout.jsx の beatQuestBoutNumSpot が決め、--bq-num-x・--bq-num-y で渡す。会心の字は数字の上に小さく */
@container (orientation:landscape){.mhqs.mhqs-foe.bqp.bqbout .party .num{left:var(--bq-num-x,0);top:var(--bq-num-y,-68cqh);font-size:min(11cqw,20cqh);transform:none!important;transform-origin:center}.mhqs.bqp.bqbout .hit-readout{top:var(--bq-num-y,14cqh)!important;left:var(--bq-num-x,3cqw)!important;right:auto!important;width:max-content;transform:none!important;gap:1cqh;justify-items:center;text-align:center}.mhqs.bqp.bqx.bqbout[data-bq-tier] .hit-readout .num{font-size:min(13cqw,calc(48cqw / var(--bqp-n)),25cqh)}.mhqs.bqp.bqx.bqbout .hit-readout :is(.num,.critlbl){transform-origin:center!important}.mhqs.bqp.bqx.bqbout .hit-readout .critlbl b,.mhqs.bqp.bqx.bqbout .hit-readout .critlbl.s b:first-child{font-size:min(6.5cqw,11cqh)!important;-webkit-text-stroke-width:5px}.mhqs.bqp.bqx.bqbout .hit-readout .critlbl.jp b{-webkit-text-stroke-width:2px}.mhqs.bqp.bqx.bqbout .ko-stamp{top:77%;font-size:min(20cqw,28cqh)}
 .mhqs.bqp:is(.bqbout,.bqbout-still) .band em{white-space:normal;overflow:visible;word-break:keep-all;overflow-wrap:anywhere;line-height:1.15}}
@container (orientation:landscape) and (max-width:640px){.mhqs.bqp:is(.bqbout,.bqbout-still) .band{font-size:13px;gap:6px;padding-inline:10px 16px;max-width:51cqw}.mhqs.bqp:is(.bqbout,.bqbout-still) .band em{font-size:13px}.mhqs.bqp:is(.bqbout,.bqbout-still) .band small{font-size:11px}}
@container (orientation:portrait) and (max-height:620px){.mhqs.bqp.bqx.bqbout .ko-stamp{top:49%}}
.mhqs.bqx .bqx-hide{visibility:hidden}.bqx-gate{animation:mhqsIn .16s ease-out!important}
/* 数字は当たりに合わせて弾ける(39-beat-quest-fx.jsx が動かす)。見せ場は大きく。文字は背景に沈まない太さ */
.mhqs.bqp.bqx .num{animation:none!important;opacity:1;transform:none!important;transform-origin:right center}
.mhqs-foe.bqp.bqx .party .num{transform:translate(-50%,-50%)!important;transform-origin:center}
.mhqs.bqp.bqx[data-bq-tier="3"] .hit-readout .num{font-size:min(36cqw,calc(158cqw / var(--bqp-n)),36cqh)}
.mhqs.bqp.bqx .critlbl{animation:none!important;opacity:1}
.mhqs.bqp.bqx .critlbl b{font-size:min(12.5cqw,50px)!important;line-height:1.02!important;font-weight:900;color:#fff2a8;-webkit-text-stroke:7px #5a1206;text-shadow:0 3px 0 #2a0803,0 5px 8px #000a}
.mhqs.bqp.bqx .critlbl.s b{-webkit-text-stroke-width:5px}
/* かなは太い字が無い端末があるので、同じ色の細いふちを重ねて太らせる(外側の濃いふちは影で作る) */
.mhqs.bqp.bqx .critlbl.jp{font-style:normal}.mhqs.bqp.bqx .critlbl.jp b{font-size:min(13cqw,52px)!important;letter-spacing:-.02em;-webkit-text-stroke:2.5px #fff2a8;text-shadow:3px 0 0 #5a1206,-3px 0 0 #5a1206,0 3px 0 #5a1206,0 -3px 0 #5a1206,2.5px 2.5px 0 #5a1206,-2.5px 2.5px 0 #5a1206,2.5px -2.5px 0 #5a1206,-2.5px -2.5px 0 #5a1206,0 6px 0 #2a0803,0 8px 9px #000a}
.mhqs.bqp.bqx .ko-stamp{animation:none!important;top:27%;font-size:min(27cqw,34cqh,128px);-webkit-text-stroke:9px #7c1d0c;text-shadow:0 5px 0 #3a0a04,0 8px 14px #000b}
/* ボスの登場の強め。技の演出が使える時だけ(data-bq-fx) */
/* 影が落ちてきて着地 → 後ろから光の筋・足もとに輪・画面が揺れる。白い全画面の点滅は使わない */
[data-bq-fx] .bqp-boss::before{content:"";position:absolute;left:50%;top:39%;width:190vmax;height:190vmax;margin:-95vmax 0 0 -95vmax;background:repeating-conic-gradient(from 4deg,#ffcf6a38 0 7deg,transparent 7deg 20deg);-webkit-mask-image:radial-gradient(closest-side,#000 8%,#0008 34%,transparent 62%);mask-image:radial-gradient(closest-side,#000 8%,#0008 34%,transparent 62%);opacity:0;animation:bqpBossRay 1.35s linear both}
[data-bq-fx] .bqp-boss::after{content:"";position:absolute;left:50%;top:60%;width:130%;aspect-ratio:3.4;border-radius:50%;border:5px solid #ffe2a0;box-shadow:0 0 22px #ffb84a,inset 0 0 18px #ffb84a88;opacity:0;animation:bqpBossRing .6s .3s cubic-bezier(.1,.7,.3,1)}
[data-bq-fx] .bqp-boss{animation:bqpBossOut 1.35s linear both,bqpBossQuake .34s .3s ease-out}[data-bq-fx] .bqp-boss img{animation-name:bqpBossDrop}
@keyframes bqpBossDrop{0%{transform:translateY(-70%) scale(1.5);filter:brightness(0)}20%{transform:translateY(2%) scale(1.12,.94);filter:brightness(0)}29%{transform:translateY(-3%) scale(.97,1.05);filter:brightness(1.9)}42%{transform:none;filter:none}100%{transform:scale(1.07);filter:none}}
@keyframes bqpBossQuake{0%{transform:none}14%{transform:translate(5px,9px)}34%{transform:translate(-5px,-6px)}56%{transform:translate(3px,4px)}78%{transform:translate(-2px,-2px)}100%{transform:none}}
@keyframes bqpBossRay{0%,20%{opacity:0;transform:rotate(0) scale(.5)}30%{opacity:1;transform:rotate(3deg) scale(1)}84%{opacity:.85}100%{opacity:0;transform:rotate(16deg) scale(1.05)}}
@keyframes bqpBossRing{0%{opacity:1;transform:translate(-50%,-50%) scale(.1)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.25)}}
@media(prefers-reduced-motion:reduce){[data-bq-fx] .bqp-boss::before,[data-bq-fx] .bqp-boss::after,[data-bq-fx] .bqp-boss img{animation:none}[data-bq-fx] .bqp-boss{animation:bqpBossOut 1.35s linear both}}
/* 結果の場面が出る前と、うっすら出てくる間に、後ろの戦利品の札を見せない */
/* 止めて説明する間は、もう見せ終えた「撃破!」を外す(指している CRITICAL! に重なる) */
.mhqs[data-held] .ko-stamp{visibility:hidden}
/* 普通の絵で止めた時だけ、2体・数字・説明の場所を分ける。 */
.mhqs.bqp[data-bq-still-guide] :is(.shake,.hero,.art,.hit-readout,.critlbl,.num){animation:none!important;transform:none!important;scale:none!important;translate:none!important;opacity:1!important}
.mhqs.bqp[data-bq-still-guide] .shake .foe{inset:19cqh 3cqw auto auto;width:45cqw;height:28cqh}
.mhqs.bqp[data-bq-still-guide] .hero{inset:19cqh auto auto 3cqw;width:45cqw;height:28cqh}
.mhqs.bqp[data-bq-still-guide] .hit-readout{position:absolute;left:50%!important;right:auto;top:60%!important;transform:translate(-50%,-50%)!important;justify-items:center;gap:2px}
.mhqs.bqp[data-bq-still-guide] .hit-readout .num{font-size:min(18cqw,11cqh)!important;position:static}
.mhqs.bqp[data-bq-still-guide] .hit-readout .critlbl b{font-size:min(7cqw,4cqh)!important;text-align:center}
@container (orientation:landscape){
 .mhqs.bqp[data-bq-still-guide] .shake .foe,.mhqs.bqp[data-bq-still-guide] .hero{top:19cqh;width:28cqw;height:42cqh}
 .mhqs.bqp[data-bq-still-guide] .hit-readout{top:40%!important}
 .mhqs.bqp[data-bq-still-guide] .hit-readout .num{font-size:min(10cqw,16cqh)!important}
 .mhqs.bqp[data-bq-still-guide] .hit-readout .critlbl b{font-size:min(4cqw,6cqh)!important}
}
body[data-bq-scene-over] [data-beat-quest-coach]:not([data-hold]) :is(.mhbq-coach-ring,.mhbq-coach-bubble){visibility:hidden}
[data-bq-scene-wait="over"] .bqv-panel:not(.bqlop),[data-bq-scene-wait="over"] .bqv-panel:not(.bqlop) *{visibility:hidden}
.mhqs.bqx .bqp-hurt .ouch{animation:none}
/* 動く背景: 空の雲をゆっくり流し、手前を少しずらす。止まった一枚絵に見せない */
@keyframes bqpSky{from{transform:translate3d(-3.5%,0,0) scale(1.05)}to{transform:translate3d(3.5%,calc(-.6%/.46),0) scale(1.05)}}
@keyframes bqpNear{from{transform:translate3d(1.6%,0,0) scale(1.07)}to{transform:translate3d(-1.6%,0,0) scale(1.07)}}
.bqp-stats{margin-top:10px;padding-top:8px;border-top:1px solid #8d6e49}
.bqp-stats table{width:100%;border-collapse:collapse;font-size:13px}
.bqp-stats th{text-align:left;font-weight:800}.bqp-stats thead th{font-size:11px;color:#5b4028}
.bqp-stats :is(td,thead th:not(:first-child)){text-align:right;font-weight:900;font-variant-numeric:tabular-nums}
.bqp-stats p{font-size:11px}
/* ボスの登場(1秒ほど・押せば消える) */
.bqp-boss{position:absolute;inset:0;z-index:8;overflow:hidden;background:#0c0812e0;animation:bqpBossOut 1.35s linear both}
.bqp-boss img{position:absolute!important;left:-14%;top:3%;width:128%!important;height:70%!important;max-width:none;object-fit:contain;object-position:center;animation:bqpBossArt 1.35s cubic-bezier(.15,.8,.3,1) both;filter:drop-shadow(-2px -2px 0 #ffe9b0) drop-shadow(0 14px 10px #000)}
.bqp-boss .bqpl{top:66%;--ph:min(27cqw,22cqh)}
@keyframes bqpBossOut{0%{opacity:0}8%,82%{opacity:1}100%{opacity:0}}
@keyframes bqpBossArt{0%{transform:scale(1.7) translateY(8%);filter:brightness(0)}22%{transform:scale(1.06);filter:brightness(0)}30%{filter:brightness(2.2) drop-shadow(0 0 0 #000)}46%{transform:scale(1);filter:none}100%{transform:scale(1.05)}}
@media(prefers-reduced-motion:reduce){.bqp-sky,.bqp-near,.bqp-boss img{animation:none}}
/* ── 描き込み(どちらの版でも同じ): 足もとの影・日の当たるふち・息づかい・光の差し込み・ゲージの艶 ── */
.bqp-foe-art,.bqk .bqv-foe .artbox{--bq-rim:drop-shadow(1px 2px 1px #2a1a1059)}
.bqp-foe-art img,.bqp-allies .f img,.bqv-camp .bqk .bqv-foe .artbox img.art,.bqv-camp .bqk .bqv-cast-figure img{filter:drop-shadow(1px 2px 1px #2a1a1066)}
.bqp-foe-art::before,.bqp-allies .f::before,.bqv-camp .bqk .bqv-foe .artbox::after,.bqv-camp .bqk .bqv-cast-figure::before{content:'';position:absolute;z-index:0;left:14%;right:14%;bottom:-3%;height:11%;background:radial-gradient(50% 50%,#140c06b8,#140c0657 58%,transparent);pointer-events:none}
.bqp-foe-art img,.bqp-allies .f img,.bqv-camp .bqk .bqv-foe .artbox img.art:not(.hit):not(.down),.bqv-camp .bqk .bqv-cast-figure img:not(.down){transform-origin:50% 100%}
/* 息づかいは、影(drop-shadow)のかかった絵そのものでなく、外側の入れ物(.bqbr)を動かす。絵を直接動かすと、Safari が影を毎コマぼかし直して、置いておくだけで熱くなる(tools/mode/beat-quest-heat-check.js) */
.bqbr,.bqv-camp .bqk .bqv-foe .artbox img.art:not(.hit):not(.down),.bqv-camp .bqk .bqv-cast-figure img:not(.down){animation:bqBreath 3.1s ease-in-out infinite}
.bqbr{position:absolute;inset:0;display:block;transform-origin:50% 100%;will-change:transform}
.bqp-allies .p1 .bqbr,.bqv-camp .bqk .bqv-cast-figure:nth-child(2) img{animation-delay:-1.1s}.bqp-allies .p2 .bqbr,.bqv-camp .bqk .bqv-cast-figure:nth-child(3) img{animation-delay:-2s}
@keyframes bqBreath{50%{transform:scale(1.008,1.022)}}
.bqp-field::before,.bqk .bqv-field::before{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(118deg,#fff2c25c,#fff2c200 38%),linear-gradient(98deg,transparent 30%,#fff6d833 36%,transparent 45%,transparent 52%,#fff6d826 57%,transparent 66%),radial-gradient(120% 90% at 55% 42%,transparent 55%,#1a100870)}
.bqv-camp .bqp-main .bqv-bar,.bqv-camp .bqk .bqv-bar{position:relative;filter:drop-shadow(0 1px 1px #1a100866)}
.bqv-camp .bqp-main .bqv-bar::after,.bqv-camp .bqk .bqv-bar::after{content:'';position:absolute;inset:3px 4px;pointer-events:none;background:linear-gradient(#ffffff8c,#ffffff1f 42%,transparent 50%,#00000038),repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),#1a100859 calc(10% - 1px) 10%)}
/* いまの並びのまま: 場所の絵を下まで敷く(下に平らな青灰の帯が出ていた)・絵とゲージと数字を一回り大きく・読み飛ばす行を消す */
.bqv-camp .bqv-main.bqk:not(.bqv-wide),.bqv-camp .bqv-main.bqk:not(.bqv-wide)[data-bq-ch2-battle-bg]{background-size:auto 66cqh;background-position:58% top;background-color:#3e2c1d}
.bqk .bqv-field{isolation:isolate}
.bqk .bqv-field::before{z-index:-1;background:linear-gradient(118deg,#fff2c25c,#fff2c200 38%),linear-gradient(98deg,transparent 30%,#fff6d833 36%,transparent 45%,transparent 52%,#fff6d826 57%,transparent 66%);-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}
.bqv-camp .bqk .bqv-foe .artbox{margin:22px -6px 0 -14px}
.bqv-camp .bqk .bqv-foe .artbox img.art{z-index:1}
.bqv-camp .bqk .bqv-foe .bqv-bar{height:15px}
.bqv-camp .bqk .bqv-g .bqv-bar[data-beat-quest-mem-hp]{height:13px}
.bqv-camp .bqk .bqv-num b{font-size:16px}
.bqv-camp .bqk .bqv-g .lb b{font-size:13px}
.bqv-camp .bqk .bqv-pbox b{font:900 22px/1.15 'Arial Black','Noto Sans JP',sans-serif;color:#ffe25c;-webkit-text-stroke:3px #2a1408;paint-order:stroke;letter-spacing:-.02em}
.bqv-camp .bqk .bqv-pbox.off{visibility:hidden}
.bqv-camp .bqk .bqv-next .pd em:not(.aim){font-size:16px;font-weight:900;color:#ffc2a8}
.bqv-camp .bqk .bqv-chip.none,.bqv-camp .bqk .bqv-mem .gear .none{display:none}
.bqv-camp .bqk .bqv-foe .info,.bqv-camp .bqk .bqv-low>div{filter:drop-shadow(0 3px 3px #1a100880)}
.bqv-camp .bqk .bqv-party{box-shadow:0 -5px 9px #1a100866;position:relative;z-index:1}
.bqv-camp .bqk .bqv-cast-figure img{opacity:1}
.bqv-camp .bqk .bqv-cast-figure.now::after{display:none}
.bqv-camp .bqk .bqv-cast-figure.now{z-index:3}
.bqv-camp .bqk.bqv-wide .bqv-foe .artbox{margin:17px 0 0}
.bqv-camp .bqk .bqv-panel{box-shadow:inset 0 7px 9px -4px #0009}
.bqv-camp .bqk .bqv-tech[aria-pressed="true"]{box-shadow:0 0 0 2px #fde047}
.bqv-camp .bqk .bqv-techs{padding:3px}
@container bqcamp (min-height:656px){
 .bqv-camp .bqk:not(.bqv-wide) .bqv-cast{height:17cqh;margin-top:-2cqh}
 .bqv-camp .bqk:not(.bqv-wide) .bqv-cast-figure.now img{scale:1.1;transform-origin:50% 100%}
}
@container bqcamp (max-height:655px){.bqv-camp .bqk .bqv-foe .bqv-bar{height:11px}.bqv-camp .bqk .bqv-pbox b{font-size:16px}.bqv-camp .bqk .bqv-num b{font-size:13px}.bqv-camp .bqk .bqv-g .bqv-bar[data-beat-quest-mem-hp]{height:9px}.bqv-camp .bqk .bqv-g .lb b{font-size:11px}.bqv-camp .bqk .bqv-next .pd em:not(.aim){font-size:12px}.bqv-camp .bqk .bqv-cast-figure.now{z-index:1}.bqv-camp .bqk .bqv-pbox,.bqv-camp .bqk .bqv-next{padding-block:1px}}
@container bqcamp (min-width:341px) and (max-width:374px) and (max-aspect-ratio:1/1){.bqv-camp .bqv-mast [data-screen-title]{font-size:17px;letter-spacing:-.02em}} /* 幅360: 見出しの「ビートクエスト」を切らない */
/* 縦の低い画面(高さ745まで。iPhone を Safari で開いた 390x664・430x740 も入る): 技を選ぶ間も、敵・味方・次の大技の予告が見える高さを戦場に残す。隊の札は「ライフとガッツ」を1行に、「ガッツをためる(何もしない)」は決めるボタンと同じ段に置く */
@container bqcamp (max-width:440px) and (max-height:745px){
 .bqp-main:not(.bqp-wide) .bqp-mem{display:grid;grid-template-columns:minmax(0,1fr) auto;align-content:start;padding:3px 6px 4px}
 .bqp-main:not(.bqp-wide) .bqp-mem>*{grid-column:1/-1}
 .bqp-main:not(.bqp-wide) .bqp-mem .gn.hp{position:absolute;top:4px;right:6px;margin:0}.bqp-main:not(.bqp-wide) .bqp-mem:has(.gn.hp) .nm small{visibility:hidden}
 .bqp-main:not(.bqp-wide) .bqp-mem>.lf{grid-column:1;grid-row:2;height:15px}.bqp-main:not(.bqp-wide) .bqp-mem>.lf small{display:none}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqp-mem>.gt{grid-column:2;grid-row:2;height:15px;gap:2px}.bqv-camp .bqp-main:not(.bqp-wide) .bqp-mem>.gt .bqv-bar{display:none}
 .bqp-main:not(.bqp-wide) .bqp-mem .marks{min-height:12px;line-height:12px;margin-top:-3px} /* ヘイトの字を、隊の札の金のふちにかけない */
 .bqp-main:not(.bqp-wide) .bqp-mem .bqx-g:not(.full)~.marks{margin-top:1px} /* 満ちていない EX の板の下のふちに、字の上の端を隠されない */
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>.bqv-techs){display:grid;grid-template-columns:44px 107px minmax(0,1fr);gap:4px;align-content:start}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel>:is(.bqv-techs,.bqv-options):not(.x){display:contents}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>.bqv-techs)>*{grid-column:1/-1}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-techs>.bqv-tech{grid-column:3;min-width:0;margin:0}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-techs>.bqv-tech:nth-child(odd){grid-column:1/3}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-techs>.bqv-tech:not(.rest)>b>em:only-child{flex:0 0 2.4em} /* 「防御」の札だけ。名前の枠を字の幅にして、案内の紙を右に置けるように */
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel .bqv-tech.rest.rest{order:2;grid-column:2;display:grid;place-content:center;min-height:50px;padding:2px 4px;gap:0;text-align:center}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel .bqv-tech.rest.rest>small{display:block;font-size:10px;line-height:12px;letter-spacing:-.07em;white-space:nowrap;text-align:center}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel .bqv-tech.rest.rest>small.wrap :is(em,br){display:none}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel .bqv-tech.rest.rest>small.wrap span{display:block}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel .bqv-tech.rest.rest>small.ds{display:none}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel .bqv-tech.rest.rest>small{overflow:visible}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel .bqv-tech.rest.rest>small em{overflow:visible;font-size:inherit}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel .bqv-tech.rest.rest>b{font-size:12px;letter-spacing:-.02em;white-space:nowrap}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel>.bqv-options>*{order:3;grid-column:3;min-width:0;margin:0}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel>.bqv-options>.bqv-notes-btn{order:1;grid-column:1;height:auto}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel>.bqv-options>.bqgo{min-height:50px}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel>.bqv-options>.bqgo small{display:none}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(.bqv-tech.rest[aria-pressed=true])>.bqv-options>.bqgo b{font-size:15px;letter-spacing:-.03em}
}
@container bqcamp (max-width:440px) and (min-height:621px) and (max-height:745px){.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>.bqv-techs){grid-template-columns:44px max(107px,calc(50% - 50px)) minmax(0,1fr)}} /* 幅のある画面では、左右の技の札を同じ幅に */
/* いちばん低い画面(375x553・320x568)の敵の番: 防御と支援の技が5枚以上の時は3列にして1段減らす。2列のままだと戦場が低くなり、敵と味方の絵が小さくなる */
@container bqcamp (max-width:440px) and (max-height:600px){
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6)){grid-template-columns:repeat(12,minmax(0,1fr))}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6))>.bqv-techs>.bqv-tech.bqv-tech{order:0;grid-column:span 4}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6))>.bqv-techs>.bqv-tech:not(.rest)>b{font-size:13px;letter-spacing:-.04em}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6))>.bqv-techs>.bqv-tech:not(.rest)>b>i{display:none}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6))>.bqv-options>.bqv-notes-btn.bqv-notes-btn{grid-column:1/3}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6))>.bqv-options>.bqgo.bqgo{grid-column:3/-1}
}
/* もっと低い画面で札がちょうど7枚: 「何もしない」だけの段を作らず、決めるボタンの段に置く(戦場が48px高くなる) */
@container bqcamp (max-width:440px) and (max-height:540px){
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(7):last-child)>.bqv-techs>.bqv-tech.bqv-tech.rest.rest{order:2;grid-column:3/7}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(7):last-child)>.bqv-options>.bqgo.bqgo{grid-column:7/-1}
}
@container bqcamp (max-width:350px) and (max-height:600px){ /* 320幅の3列: 名前とガッツを2行に分けて、名前を「モッ…」と切らない。印は枠の幅に収める */
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6))>.bqv-techs>.bqv-tech small.by.by{flex-direction:column;line-height:12px}.bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6))>.bqv-techs>.bqv-tech small.by u{display:none}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>[data-beat-quest-guard-acts]>:nth-child(6))>.bqv-techs>.bqv-tech .bqp-brace.bqp-brace{right:0;padding-inline:4px;gap:1px;font-size:11px;letter-spacing:-.06em}
}
.mhqs.bqp .shake .foe img.art,.mhqs.bqp .hero,.mhqs.bqp .bqp-hurt .h{filter:drop-shadow(2px 5px 4px #2a1a1080)}
.mhqs.bqp .ui .foe .hp::after{content:'';position:absolute;inset:0;background:linear-gradient(#ffffff80,#ffffff14 45%,transparent 52%,#00000040),repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),#1a100859 calc(10% - 1px) 10%)}
@media(prefers-reduced-motion:reduce){.bqp-field img,.bqk .artbox img,.bqk .bqv-cast img{animation:none!important}}
/* フィニッシュ: 味方が手前・敵が奥。数字を画面の主役にする */
.mhqs.bqp{container:bqps / size;--bq-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif;--bq-fx-wash:linear-gradient(#1a100880,transparent 24%,transparent 62%,#1a1008c0);animation-delay:0s,var(--bqp-out)!important}
.mhqs.bqp .field-bg{transform-origin:62% 38%;animation:bqpCam 2.4s ease-out both}
@keyframes bqpCam{0%{transform:scale(1.02)}50%{transform:scale(1.1) translateX(1%)}56%{transform:scale(1.26) translateX(2%)}100%{transform:scale(1.2) translateX(2%)}}
.mhqs.bqp .shake .foe{left:24cqw;right:-8cqw;top:15cqh;height:42cqh}
.mhqs.bqp .hero{left:-4cqw;bottom:1.5cqh;width:72cqw;height:54cqh;filter:drop-shadow(0 14px 6px #0008)}
.mhqs.bqp .hero.m-dash{animation-name:mhqsEnter,bqpDash}
.mhqs.bqp .hero.m-jump{animation-name:mhqsEnter,bqpJump}
@keyframes bqpDash{0%{transform:none}22%{transform:translate(-5%,3%) rotate(-4deg)}48%{transform:translate(34%,-34%) scale(.72) rotate(7deg)}70%{transform:translate(28%,-28%) scale(.76)}100%{transform:none}}
@keyframes bqpJump{0%{transform:none}15%{transform:translateY(4%) scale(1.06,.92)}50%{transform:translate(26%,-58%) rotate(-10deg) scale(.8)}80%{transform:translate(30%,-24%) scale(.8,.66)}100%{transform:none}}
.mhqs.bqp .band{left:0;right:auto;top:calc(8px + var(--mh-sa-top,0px));max-width:94cqw;padding:7px 26px 7px 14px;border:0 solid transparent;border-radius:0;background:none;border-image:url('images/ui/beat-quest-battle/battle-prediction.png') 24 fill / 12px / 0 stretch;font-family:var(--bq-serif);font-size:16px;color:#fff3d6}
.mhqs.bqp.mhqs-foe .band{border-image-source:url('images/ui/beat-quest-battle/battle-threat.png')}
.mhqs.bqp .band .fin{display:none}
.mhqs.bqp .band small{font-size:13px;font-family:sans-serif;font-weight:900;color:#ffe25c}
.mhqs.bqp .ui .foe{inset:0;height:auto}
.mhqs.bqp .bqp-foe-nm{position:absolute;left:14px;top:calc(52px + var(--mh-sa-top,0px));margin:0;font:900 13px/1.2 var(--bq-serif);color:#fff3d6;text-shadow:0 1px 3px #000,0 0 2px #000}
.mhqs.bqp .ui .foe .hp{left:12px;right:12px;top:calc(69px + var(--mh-sa-top,0px));bottom:auto;height:18px;border-radius:0;background:#2b1d12;border:3px solid #c9a56a;box-shadow:0 2px 4px #0009}
.mhqs.bqp .hit-readout{left:auto!important;right:3cqw;top:58%!important;display:grid;transform:translateY(-50%)!important;justify-items:end;text-align:right;gap:6px}
.mhqs.bqp .hit-readout .num,.mhqs.bqp.bqcrit .hit-readout .num,.mhqs.bqp.bqcrit.bqsuper .hit-readout .num{font-size:min(30cqw,calc(128cqw / var(--bqp-n)),34cqh);line-height:.9;-webkit-text-stroke-width:.09em;paint-order:stroke;text-shadow:0 .05em 0 #985723,0 .09em 0 #221625;animation:bqpNum 1.05s 1.35s both}
@supports ((background-clip:text) or (-webkit-background-clip:text)){.mhqs.bqp.bqcrit.bqsuper .hit-readout .num{text-shadow:none;-webkit-text-stroke-width:0;filter:drop-shadow(.04em 0 0 #261b40) drop-shadow(-.04em 0 0 #261b40) drop-shadow(0 .04em 0 #261b40) drop-shadow(0 -.04em 0 #261b40) drop-shadow(0 .05em 0 #613167)}} /* スーパーは字の中が透けて虹が見える作り。金色用の影や、字の内側まで塗るふちの線を付けると、虹が隠れる。ふちは外側だけに付ける */
.mhqs.bqp .hit-readout .num::after{display:none!important}
.mhqs.bqp:not(.ko) .foe img.art.hit{animation:bqpKnock .55s 1.35s ease-out both}
@keyframes bqpKnock{0%{transform:none}10%{transform:translate(9%,-4%) rotate(7deg) scale(.9);filter:brightness(2.6) saturate(.2)}30%{transform:translate(5%,-2%) rotate(3deg) scale(.96);filter:none}55%{transform:translate(-2%,1%)}100%{transform:none}}
@keyframes bqpNum{0%{transform:scale(2.1);opacity:0}12%{transform:scale(.86);opacity:1}24%{transform:scale(1.1)}36%,100%{transform:none;opacity:1}}
.mhqs.bqp .critlbl.n b{font-size:min(9cqw,34px);line-height:1}
.mhqs.bqp .critlbl.s b{font-size:min(9cqw,34px);line-height:1}.mhqs.bqp .critlbl.s b:first-child{font-size:min(12cqw,46px)}
.mhqs.bqp .bqp-brk{padding:3px 14px;font-size:11px;font-weight:800;color:#3b2616;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill / 6px / 0 stretch;white-space:nowrap;animation:mhqsIn .2s 1.8s both}
.mhqs.bqp .bqp-brk b{font-size:16px;font-weight:900}
.mhqs.bqp .foe .tech-mark{top:52%;width:min(150%,150cqh)}
.mhqs.bqp .cutin{top:20%;height:18%}
.mhqs.bqp .ko-stamp{left:50%;top:25%;font-size:min(22cqw,30cqh,100px)}
.mhqs.bqp .impact-flare{display:none}
/* 回復・支援: 効き目が届く全員を前に並べ、順に光って弾む。敵は出さない */
.mhqs.bqp.mhqs-heal .shake>:is(.foe,.hero,.painted-hit){display:none}
.mhqs.bqp.mhqs-heal .ui .foe,.mhqs.bqp.mhqs-heal .bqp-foe-nm{display:none}
.mhqs.bqp .bqp-hurt.heal{bottom:12cqh;height:46cqh}
.mhqs.bqp .bqp-hurt.heal .hw{position:relative;width:44cqw;margin:0 -6.5cqw;height:80%;align-self:flex-end;animation:bqpHeal .6s calc(1.25s + var(--k) * .1s) ease-out both}
.mhqs.bqp .bqp-hurt.heal .hw:nth-child(2){height:92%;z-index:1}
.mhqs.bqp .bqp-hurt.heal .h{width:100%;height:100%;margin:0}
.mhqs.bqp .bqp-hurt.heal .hw .painted-hit{--fy:80%;--fy2:100%;left:50%;top:auto;bottom:-6%;width:130%;height:46%;transform:translateX(-50%);animation-delay:calc(1.2s + var(--k) * .1s)}
@keyframes bqpHeal{0%{transform:none;filter:none}28%{transform:translateY(-7%) scale(.98,1.04);filter:brightness(1.5) saturate(1.1) drop-shadow(0 0 9px #9dffb0)}60%{transform:scale(1.03,.97)}100%{transform:none;filter:drop-shadow(0 0 0 #9dffb000)}}
/* 敵の攻撃: 狙われたマスモンを手前に大きく */
.mhqs.bqp.mhqs-foe .shake .foe{left:12cqw;right:-4cqw;top:12cqh;height:46cqh}
.mhqs.bqp .foe img.art.m-lunge{animation:bqpLunge 1.1s .5s ease-in-out both}
@keyframes bqpLunge{0%{transform:none}30%{transform:translate(8%,-6%) scale(.92)}77%{transform:translate(-14%,20%) scale(1.42)}100%{transform:translate(-4%,5%) scale(1.08)}}
.mhqs.bqp .bqp-hurt{position:absolute;left:0;right:0;bottom:9cqh;height:40cqh;display:flex;justify-content:center;gap:1cqw}
.mhqs.bqp .bqp-hurt .h{width:62cqw;height:100%;object-fit:contain;object-position:center bottom;min-width:0;filter:drop-shadow(0 10px 5px #0008)}
.mhqs.bqp .bqp-hurt.all .h{flex:none;width:44cqw;margin:0 -6.5cqw;height:74%;align-self:flex-end}
.mhqs.bqp .bqp-hurt.all .h:nth-child(2){height:88%;position:relative;z-index:1}
.mhqs.bqp .bqp-hurt .ouch{animation:bqpOuch .5s 1.35s ease-out both}
@keyframes bqpOuch{0%{transform:none}12%{transform:translate(-12px,8px) rotate(-6deg);filter:brightness(2.4) saturate(.3)}40%{transform:translate(8px,2px) rotate(2deg);filter:none}100%{transform:none}}
.mhqs.bqp .pm .shield{display:none}
.mhqs.bqp .pm{flex-direction:row}
.mhqs.bqp .pm img{width:30px;height:30px;flex:none}
.mhqs.bqp .pm .hp{flex:1;width:auto;height:12px;border-radius:0;border:2px solid #c9a56a;background:#2b1d12}
.mhqs.bqp.mhqs-foe .party .num,.mhqs.bqp.mhqs-heal .party .num{top:-38cqh;font:900 min(26cqw,calc(110cqw / var(--bqp-n)),32cqh)/.9 BqImpactDigits,'Arial Black',sans-serif;-webkit-text-stroke:.09em #3a0f0c;color:#ff8f74;animation:bqpNumC 1.05s 1.35s both}
.mhqs.bqp:is(.mhqs-foe,.mhqs-heal) .party .num.sum{font:900 min(8cqw,13cqh,40px)/1.1 var(--bq-serif);white-space:pre;-webkit-text-stroke-width:.16em;paint-order:stroke fill}
@container (orientation:landscape){.mhqs.bqp:is(.mhqs-foe,.mhqs-heal) .party .num.sum{display:none}}
.mhqs.bqp.mhqs-heal .party .num.wd{font:900 min(8cqw,13cqh,44px)/1.25 var(--bq-serif);white-space:pre;text-align:center;-webkit-text-stroke:.22em #12382a;paint-order:stroke fill;letter-spacing:.02em}
.mhqs.bqp.mhqs-heal .party .num.wd.many{font-size:min(6.6cqw,9cqh,36px)}
@container (orientation:landscape){.mhqs.bqp.mhqs-heal .party .num.wd{top:-62cqh}}
.mhqs.bqp.mhqs-heal .party .num{top:-55cqh;color:#b9ffb0;-webkit-text-stroke-color:#0f3a1c}
@keyframes bqpNumC{0%{transform:translate(-50%,-50%) scale(2.1);opacity:0}12%{transform:translate(-50%,-50%) scale(.86);opacity:1}24%{transform:translate(-50%,-50%) scale(1.1)}36%,100%{transform:translate(-50%,-50%);opacity:1}}
@container bqps (min-aspect-ratio:1/1){
 .mhqs.bqp .shake .foe,.mhqs.bqp.mhqs-foe .shake .foe{left:44cqw;right:2cqw;top:20cqh;height:74cqh}
 .mhqs.bqp .hero{left:0;bottom:1cqh;width:42cqw;height:84cqh}
 .mhqs.bqp .hit-readout{top:74%!important;right:34cqw}
 .mhqs.bqp .bqp-foe-nm{left:auto;right:14px;top:calc(8px + var(--mh-sa-top,0px))}
 .mhqs.bqp .ui .foe .hp{left:52cqw;top:calc(25px + var(--mh-sa-top,0px))}
 .mhqs.bqp .band{max-width:50cqw}
 .mhqs.bqp .bqp-hurt{right:46cqw;height:70cqh;bottom:12cqh}
 .mhqs.bqp .bqp-hurt .h{width:44cqw}
 .mhqs.bqp .bqp-hurt.all .h{width:22cqw;margin:0 -2.4cqw}
 .mhqs.bqp .bqp-hurt.heal{right:0}.mhqs.bqp .bqp-hurt.heal .hw{width:26cqw;margin:0}.mhqs.bqp .bqp-hurt.heal .h{width:100%;margin:0}
 .mhqs.bqp .cutin{top:26%;height:30%}
 .mhqs.bqp.mhqs-foe .party .num{top:-54cqh;font-size:min(20cqw,30cqh)}
 .mhqs.bqp.mhqs-heal .party .num{top:-74cqh;font-size:min(16cqw,24cqh)}
 .mhqs.bqp .bqp-hurt.heal{height:62cqh}
}
@media(prefers-reduced-motion:reduce){.mhqs.bqp .field-bg,.mhqs.bqp .bqp-hurt .ouch,.bqp-pred{animation:none!important}.mhqs.bqp .hit-readout .num,.mhqs.bqp .party .num{animation:bqShowNumber .01s 1.35s both!important}}
`;
// 戦いの札の技の名前。--n … 全角で数えた字数(半角は半分)。札の幅を字数で割った大きさが、字の上限になる
// 技の名前を2行にする時の、言葉の切れ目。下の表 → 「・」の後ろ → バトルカードの折り方(battleCardNameLines)のうち、長い行がいちばん短くなる所。10字ぶんより短い名前は1行のまま
const BEAT_QUEST_TECH_NM_BREAKS = Object.fromEntries(['ドリル|コンビネーション', 'バコ・ベリー|スプラッシュ', 'ノヴァ|コズミックバン', 'ピアノパラソル|脳天撃', '聖夜の花鐘よ|雪天に鳴れ', '終わらぬ冬よ|万花に還れ', '花束よ|誓いの剣と成れ'].map((x) => [x.replace('|', ''), x]));
const beatQuestTechNmOf = (name) => { const text = String(name), units = (s) => Array.from(s).reduce((n, ch) => n + (/[A-Z]/.test(ch) ? 0.85 : ch.charCodeAt(0) < 256 ? 0.6 : 1), 0.3), n = units(text); if (n < 10) return { n, m: n, lines: [text] };
  const dot = text.indexOf('・') + 1, own = Object.hasOwn(BEAT_QUEST_TECH_NM_BREAKS, text) ? BEAT_QUEST_TECH_NM_BREAKS[text] : '', parts = own ? own.split('|') : dot > 0 && dot < text.length ? [text.slice(0, dot), text.slice(dot)] : battleCardNameLines(text);
  const cuts = parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(''), parts.slice(i + 1).join('')]).map((l) => [Math.max(...l.map(units)), l]).sort((a, b) => a[0] - b[0])[0];
  return cuts ? { n, m: cuts[0], lines: cuts[1] } : { n, m: n, lines: [text] }; };
const BeatQuestTechNm = ({ name }) => { const f = beatQuestTechNmOf(name); return <u className={`fit${f.lines.length > 1 ? ' two' : ''}`} style={{ '--n': f.n, '--m': f.m }}>{f.lines[0]}{f.lines[1] ? <><wbr />{f.lines[1]}</> : null}</u>; };
const BeatQuestBattle = ({ st, onBack, onPlay, onLapMap = null }) => {
  const b = st.battle;
  const boss0 = BEAT_QUEST_TURN_BOSSES.find((x) => x.id === b.bossId) || beatQuestTurnWeeklyBoss();
  const boss = { ...boss0, songId: b.songId || boss0.songId }; // そのボスの曲(ボス戦の最初の演奏)
  const run = b.run || null;
  const now = beatQuestTurnNow(b);
  const [pick, setPick] = React.useState(() => (beatQuestFirstPickOn(run) ? -1 : 0)), [goTap, setGoTap] = React.useState(0); // goTap … この番に指で選んだ回数
  const choose = (k) => { setPick(k); setGoTap((n) => n + 1); }, chooseG = (g) => { setGPick(g); setGoTap((n) => n + 1); };
  const [note, setNote] = React.useState(null);
  // EX: 撃つ子の番号(選んだ順)・撃てなかった訳・今はじめて編み出すか
  const [exPick, setExPick] = React.useState([]), [exWhy, setExWhy] = React.useState(''), exFresh = React.useRef(false), exBusy = React.useRef(false);
  const boardRef = React.useRef(null), openerRef = React.useRef(null), wasOpenRef = React.useRef(false);
  const [gPick, setGPick] = React.useState('guard'); // 防ぐ番の行動: 'guard'(防御)/ 'idle'(何もしない)/ 'i:わざの id'(支援・回復のわざ)
  const mem0 = now && now.who === 'ally' ? b.members[now.i] : null;
  const gutsOf = (m) => (Number.isFinite(m.guts) ? m.guts : beatQuestGutsMaxOf(m));
  const canUse = (m, t) => !!t && !beatQuestTechLocked(b, m, t) && beatQuestTechCost(t) <= gutsOf(m);
  React.useEffect(() => {
    const list = mem0 ? mem0.techs.map((id) => beatQuestTechById(mem0.sp, id, mem0)).filter(Boolean) : [];
    // 初めに選ぶのは、並びの中で最初の使える攻撃のわざ(窓口の判断 12/15・#10025: 先頭が守りの支援だと、大きいボタンを押し続けるだけで攻撃しない)。
    //   攻撃のわざが無い・使えない時は、今までどおり最初の使えるわざ。それも無ければ「ガッツをためる」
    const isAtk = (t) => beatQuestPortBoss(b)?.no === 17 || beatQuestIslandBoss(b) ? beatQuestPortAttack(t) : !t.help && (typeof beatQuestTechSort === 'function' ? beatQuestTechSort(t) : 'atk') === 'atk';
    const ka = list.findIndex((t) => isAtk(t) && canUse(mem0, t));
    const k = ka >= 0 ? ka : list.findIndex((t) => canUse(mem0, t));
    // はじめての戦いの最初の番だけ、何も選ばずに始める(選ぶ → 決めるボタンが金になる、を自分の指で見る)
    setPick(mem0 && k >= 0 && typeof beatQuestFirstPickOn === 'function' && beatQuestFirstPickOn(run) ? -1 : k >= 0 ? k : list.length); setGoTap(0);
    setGPick('guard'); setExPick([]); setExWhy('');
  }, [now && now.who, now && now.i, b.round, b.log.length]);
  const exReady = mem0 && !b.over ? beatQuestExReady(b) : [], exOn = exPick.filter((i) => exReady.includes(i)), exSpark = exOn.length > 1 && !(st.combo && st.combo.locked) && beatQuestComboSpark(st.combo, b, exOn);
  const [surge, setSurge] = React.useState(null), surgeNo = React.useRef(0); // 押した時の光(39-beat-quest-ex-surge.jsx)
  const exToggle = (i) => { if (exBusy.current) return; const on = !exOn.includes(i), list = on ? [...exOn, i].slice(-3) : exOn.filter((x) => x !== i); setExWhy(''); setExPick(list); beatQuestExSurgeSe(on, list.length); setSurge({ key: ++surgeNo.current, i, on, list }); };
  const exCancel = () => { if (exOn.length) { beatQuestExSurgeSe(false, 0); setSurge({ key: ++surgeNo.current, i: exOn[exOn.length - 1], on: false, list: [] }); } setExPick([]); setExWhy(''); };
  const exFire = async () => {
    if (exBusy.current || !exOn.length) return;
    exBusy.current = true; setExWhy(''); exFresh.current = exSpark;
    let r = null; try { r = await beatQuestExUse(exOn); } catch (_) { r = null; }
    exBusy.current = false;
    if (r && r.ok) return;
    // 撃てなかった時は、必ず訳を出す(ミハリの指摘)
    exFresh.current = false; const cur = BEAT_QUEST_STORE.get().battle, left = cur ? beatQuestExReady(cur) : [];
    setExWhy(exOn.every((i) => left.includes(i)) ? '記録を保存できず、EX を使えませんでした。もう一度お試しください。' : '戦況が変わり、EX を使えませんでした。選び直してください。');
  };
  const diffId = BEAT_QUEST_TIER_DIFF[b.tier] || 'HARD';
  const difficulty = typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES.find((d) => d.id === diffId) : null; // HELL は5難易度の外の表
  const nameOf = (m) => m.name || beatQuestMonName(m.sp);
  // actI … 防ぐ番に支援・回復のわざを使う子(そのわざの譜面を叩く・敵の攻撃は防御なしで受ける)
  const play = (tech, foe, actI = null) => {
    if (!difficulty) return;
    // 物語・修行の戦いは、技のランクと Lv の差で段が決まり、止まる等は高い段だけ(r1223-879・894。今週のボスは今までどおり・社長 12/19)。曲と流れる所は、選んでいる間に読んでおいたくじの1つ(r1223-853)
    const ts = beatQuestTechSong(tech, boss, b.tier, foe, diffId, !!(foe && b.foe.drained), beatQuestDanStory(b, BEAT_QUEST_STORE.get().arms), beatQuestSongTake(b));
    if (!ts) return;
    const who = foe ? b.foe : b.members[actI !== null ? actI : now.i];
    const label = foe ? `${b.foe.name}の「${tech.name}」 叩いて防ぐ` : actI !== null ? `${nameOf(who)}の「${tech.name}」` : `${nameOf(who)}の「${tech.name}」 叩いて${tech.help ? '助ける' : '攻撃'}`;
    // ノーツ1つ(MARVELOUS)のダメージ = 基礎 ÷ ノーツの数(賭けの指輪は外れの側で数え、出しすぎない)。合計 = 基礎 × (0.5 + 効き目)なので残りがフィニッシュ
    const n = ts.chart && Array.isArray(ts.chart.notes) ? ts.chart.notes.length : 0;
    let unit = 0;
    if (!foe && actI === null) { const l = beatQuestTry(b, 'ally', now.i, { rate: 1, base: 0, crit: false, critForce: 0, marv: 0, full: false }, tech.id); if (l && l.k === 'ally') unit = (l.v / 1.5) / Math.max(1, n); }
    // firstAt … 最初のノーツの曲の時刻(遊び方の案内が「最初のノーツの2拍前」に吹き出しを出すのに読む)
    const firstAt = n ? Math.min(...ts.chart.notes.map((x) => Number(x.timeMs) || 0)) : 0;
    const quest = { turn: true, turnKey: beatQuestSceneKey(b), atMs: ts.atMs, playMs: beatQuestPlayMs(ts.chart), firstAt, beatMs: ts.chart.section ? ts.chart.section.beatMs : 0, techId: foe ? null : tech.id, ...(actI !== null ? { act: { i: actI, techId: tech.id }, techId: null } : {}), techName: tech.name, ...(tech.help ? { help: true } : {}), habit: tech.habit || '', stars: beatQuestTechStars(tech), unit, keep: foe || actI !== null ? 0 : beatQuestLessonKeep(b), label, foe: !!foe, face: beatQuestFaceSrc(who.sp), mon: !foe && Array.isArray(who.colors) && who.colors.some(Boolean) ? { sp: who.sp, colors: who.colors } : null, // 染めた子は、染めた顔の印
      // 遊び方の案内(演奏の頭で止めて説明する・beatQuestPlayGate)が読む: 物語の何話か・使うガッツ・支援のわざか
      ep: b.run && !b.run.ended ? Number(b.run.story) || 0 : 0, cost: foe ? 0 : beatQuestTechCost(tech), sup: !foe && (actI !== null || !!beatQuestSupportOf(tech)),
      kinds: beatQuestNoteKinds(ts.chart && ts.chart.notes) /* この演奏に来る音符の種類(初めての音符の押し方を先に見せる) */ };
    BEAT_QUEST_BAKE_HOLD.on(); beatQuestTurnLiveStart(quest, b.log.length);
    { const foeNow = beatQuestFoeTechNow(b); if (fxOn) beatQuestSePlayKeep(b, [...(foe ? [] : [[who, tech.id]]), ...((foe || actI !== null) && foeNow ? [[b.foe, foeNow.chartId || foeNow.id], [b.foe, foeNow.id]] : [])]); } // 演奏の間は、この番の技の音だけ持つ
    // 押した操作の中で演奏を始める(iPhone は押した操作の中でないと曲を鳴らせない)。つなぎ目は、演奏の奥に敷く戦いの画面が「くっきり → 薄く」動いて作る
    onPlay(ts.song, difficulty, { damageScale: 1, quest });
  };
  const back = () => { beatQuestCarryStop(); void beatQuestTurnClose(); onBack(); };
  const mem = now && now.who === 'ally' ? b.members[now.i] : null;
  const full = !!(st.gear && st.gear.items.length >= BEAT_QUEST_GEAR_MAX);
  const [gearOpen, setGearOpen] = React.useState(false);
  const techs = mem ? mem.techs.map((id) => beatQuestTechById(mem.sp, id, mem)).filter(Boolean) : [];
  // 同じ名前の技が並んだ時だけ、その札に武器の名前を添える(防ぐ番は、同じ子の中で同じ名前の時)
  const twinArm = (t, same) => { if (!t || !t.uid || same.length < 2) return null; const w = ((st.arms && st.arms.items) || []).find((x) => x.uid === t.uid); return w ? <small className="arm" data-beat-quest-tech-arm={t.uid}>{beatQuestArmItemName(w)}{w.plus ? ` +${w.plus}` : ''}</small> : null; };
  const braceNeed = beatQuestBraceNow(b) && !beatQuestBraceReady(b), braceWant = !!mem && braceNeed; // 大技の構えの間、受け止める用意ができる技に印を付ける
  const restK = techs.length, resting = !!mem && pick === restK, picked = mem && !resting ? techs[pick] || null : null;
  const pred = mem && picked ? beatQuestPredictAlly(b, now.i, picked) : null;
  const foeTech = now && now.who === 'foe' ? beatQuestFoeTechNow(b) : null;
  // 防ぐ番に選べる支援・回復のわざ(社長 12/14)。選んだ物が使えなくなっていたら防御に戻す
  const gActs = foeTech ? beatQuestGuardActs(b) : [];
  const gAct = gPick !== 'guard' && gPick !== 'idle' ? gActs.find(({ i, t }) => `${i}:${t.id}` === gPick) || null : null;
  // 選んでいる行動の予測(r1226-239)。防御は幅、防御しない行動はそのまま受ける数字。左の大きな数字・ライフの帯・右の説明・「効果」が、みな同じ物を読む
  const foeAct = gPick === 'idle' ? { idle: true } : gAct ? { i: gAct.i, techId: gAct.t.id } : null;
  const fp = foeTech ? beatQuestPredictFoe(b, foeAct) : null;
  // 手に持つ武器: 選んでいる技の武器。「ガッツをためる」「何もしない」の回復を見せている間は、ためた子はメイン武器
  const hold = b.run && b.run.lap && BEAT_QUEST_AUTO.loop ? null /* オートの間は、最後に出した技の武器のまま(次の技は、出す時に決まる) */ : mem && pick >= 0 ? { i: now.i, id: picked ? picked.id : '' } : gAct ? { i: gAct.i, id: gAct.t.id } : null, inHands = BEAT_QUEST_WIELD.hands(b, hold);
  React.useEffect(() => BEAT_QUEST_WIELD.warm(inHands, 280, false, 90), [BEAT_QUEST_WIELD.warmKey(inHands, false)]); // 演奏の奥の絵(大きさが違う)。続けて押している間は焼かない
  // フィニッシュの専用画面(r1211-036 の攻撃の場面を、画面いっぱいのフィニッシュにした)→ 合計ダメージの札。新しいターンの記録があれば1回だけ
  const sceneKey = beatQuestSceneKey(b);
  const sceneLog = b.log.length ? b.log[b.log.length - 1] : null;
  const pair = React.useMemo(() => beatQuestDefensePair(b), [b]);
  // この部品を開いた時だけ進み具合を写す。再描画で再生中の場面を飛ばさない。
  const resumed = React.useMemo(() => ({ lead: BEAT_QUEST_SCENE_SEEN.lead === sceneKey, attack: BEAT_QUEST_SCENE_SEEN.attack === sceneKey }), [sceneKey]);
  const [leadDone, setLeadDone] = React.useState('');
  const leadOn = !!pair && !resumed.lead && !resumed.attack && leadDone !== sceneKey;
  const view = !pair ? b : leadOn ? pair.lead : pair.attack, shown = view.log[view.log.length - 1];
  const playKey = sceneKey + (pair ? leadOn ? '|lead' : '|attack' : '');
  const sceneWant = !!(!(pair && resumed.attack) && sceneLog && sceneLog.k !== 'rest' && BEAT_QUEST_SCENE_SEEN.key !== sceneKey);
  const [scene, setScene] = React.useState(sceneWant);
  const [portTail, setPortTail] = React.useState(false);
  const [total, setTotal] = React.useState(false);
  // 演奏の舞台とフィニッシュに出す全身の絵(染めた子は焼く)を、戦いの画面を開いた時に先に焼いておく(押した瞬間の仕事を減らす・焼いた絵はためて使い回す)
  React.useEffect(() => {
    if (typeof beatQuestBakeArt !== 'function') return;
    // 染めた子の顔の印(技の場面の体力の帯・44px)。染めた子は焼けるまで空の枠なので、はじめの場面だけ印が抜けていた(r1223-891)
    b.members.forEach((m) => { if (m && Array.isArray(m.colors) && m.colors.some(Boolean) && !beatQuestBeforeSrc(m.sp)) beatQuestBakeArt('face', m.sp, m.colors, 44).catch(() => {}); });
    b.members.forEach((m) => { if (m && Array.isArray(m.colors) && m.colors.some(Boolean)) beatQuestBakeArt('body', m.sp, m.colors, 280).catch(() => {}); if (m && beatQuestPolishOn()) beatQuestBakeArt('body', m.sp, Array.isArray(m.colors) ? m.colors : [], BEAT_QUEST_POLISH_ART).catch(() => {}); });
  }, [b.members.map((m) => m.sp).join('|')]);
  // 技を押した瞬間に演奏の部品が初めて作っていた物(叩く音の作り置き・フリックの炎の絵)を、戦いの画面で手が空いた時に先に作る。
  //   測ると押した瞬間の1つの長い仕事(約0.3秒)のうち約0.13秒がこの2つだった(2026-12-13・ターン制の初めての技)。どちらも全体に残る作り置きで、演奏を始めれば必ず作る物なので増えない
  React.useEffect(() => beatQuestWarmPlay(), []);
  React.useEffect(() => BEAT_QUEST_WIELD.warm(mem ? [mem, ...b.members.filter((m) => m !== mem)] : b.members /* いまの番の子から先に */, beatQuestPolishOn() ? BEAT_QUEST_POLISH_ART : 280, true, 500), [BEAT_QUEST_WIELD.warmKey(b.members, true)]);
  const fxOn = beatQuestPolishOn() && !!beatQuestFxKit(); // 公開の印が切の人では、いつも偽。技の演出に関わる見た目は、全部これに結ぶ
  // 技の演出の面と絵。戦いの画面で用意し、演奏へ行く時と戦いを出る時に手放す
  //   技の場面を試合の舞台(39-beat-quest-bout.jsx)で出す番は、ここでは作らない(使わない面を作る間、演奏の後の画面が止まっていた)。舞台が駄目だった時だけ BeatQuestFxGate が用意する
  React.useEffect(() => { if (beatQuestPolishOn() && beatQuestFxKit() && !(sceneWant && BEAT_QUEST_BOUT.of(b))) BEAT_QUEST_FX_STAGE.open(b); }, [b.members.map((m) => m.sp + (m.techs || []).join()).join('|'), b.foe && b.foe.sp + (b.foe.techs || []).join()]);
  React.useEffect(() => () => BEAT_QUEST_FX_STAGE.leave(), []);
  React.useEffect(() => { if (fxOn) { beatQuestFxSeLoad(b); BEAT_QUEST_BOUT.warm(b); } }, [fxOn, b.foe && b.foe.name]);
  React.useEffect(() => {
    const sprite = new Image();
    sprite.src = 'images/ui/beat-quest-fx/painted-strike.webp';
    // スーパークリティカルの虹の絵(r1218-002)。出るのは物語・修行だけなので、その戦いだけ先に読む
    const rainbow = b.run && (b.run.story || b.run.train) ? ['images/ui/beat-quest-fx/crit-rainbow-impact.webp', 'images/ui/beat-quest-fx/crit-rainbow-brush.webp', 'images/ui/beat-quest-fx/crit-rainbow-star.webp'].map((src) => { const im = new Image(); im.src = src; return im; }) : [];
    return () => { sprite.removeAttribute('src'); rainbow.forEach((im) => im.removeAttribute('src')); };
  }, []);
  // 演奏から戻ったら、フィニッシュのあとに敵と味方が左右から戻る
  const [entering, setEntering] = React.useState(false);
  React.useEffect(() => { if (!entering) return undefined; const t = setTimeout(() => setEntering(false), 400); return () => clearTimeout(t); }, [entering]);
  React.useLayoutEffect(() => { if (sceneWant) setScene(true); }, [sceneKey]); // 場面の前に、次の番の画面が一瞬見えないように
  // デバッグの比べ: 直前の場面を、前・新 の順にくり返す。戦いは進めない・記録もしない
  const [again, setAgain] = React.useState(0), againDone = () => { const T = BEAT_QUEST_FX_TRIAL.T; T.loop = Math.max(0, T.loop - 1); setAgain((v) => (T.loop > 0 ? v + 1 : 0)); };
  // 選んでいる間は、面と絵を持たない。演奏へ入る時に手放すと、その仕事が演奏の始まりに重なって止まる(2026-12-24 に測った)
  //   戦いを開いた時は1回だけ用意して、絵を端末に読ませてから手放す。場面の前は BeatQuestFxGate が用意し直す
  React.useEffect(() => { if (!fxOn || scene || sceneWant || again) return undefined; let n = 0, t = setTimeout(function go() { if (n++ < 20 && !BEAT_QUEST_FX_STAGE.idle(b)) t = setTimeout(go, 300); else BEAT_QUEST_FX_STAGE.leave(); }, 350); return () => clearTimeout(t); }, [fxOn, scene, sceneWant, again]);
  // 「ガッツをためる」「何もしない」の回復を、戦いの画面の上で見せる(39-beat-quest-charge.jsx)。出している間は1手前の並びのまま・技の場面は後に出す
  const chargePrev = React.useRef(b), [chargeOn, setCharge] = React.useState(null), charge = !fxOn ? null : chargeOn && chargeOn.key === sceneKey ? chargeOn : chargePrev.current !== b ? beatQuestChargeOf(chargePrev.current, b, sceneKey) : null;
  React.useLayoutEffect(() => { chargePrev.current = b; if (charge && charge !== chargeOn) setCharge(charge); });
  const sceneEx = !!(sceneLog && sceneLog.k === 'ex'); // EX と合体技は、専用の場面(39-beat-quest-ex-show.jsx)
  const sceneSkip = !!beatQuestPortMoveLook(b, sceneLog) || !sceneLog || sceneEx || sceneLog.k === 'heal' || beatQuestIsHelp(sceneLog) || sceneLog.k === 'rest' || (!!beatQuestFlorielScene(b, sceneLog) && !(fxOn && BEAT_QUEST_BOUT.of(b)));
  // 決着の場面の間は、画面の外側に出る案内の輪も隠す。body に印を付ける(:has で画面全体を調べる書き方は、演奏まで重さが残る)
  const overScene = !!(fxOn && (sceneWant || scene) && b.over);
  React.useLayoutEffect(() => { if (!overScene) return undefined; document.body.setAttribute('data-bq-scene-over', ''); return () => document.body.removeAttribute('data-bq-scene-over'); }, [overScene]);
  const afterMove = () => {
    if ((sceneEx || sceneLog?.k === 'heal') && (sceneLog.port === 'untie' || sceneLog.port === 'finish') && beatQuestFxLen() !== 'none') setPortTail(true);
    else sceneDone();
  };
  // 遠征の終わりは、切り替えの演出(39-beat-quest-cut.jsx)の裏で結果の画面へ替える
  const ending = React.useRef(false), sceneDone = () => { if (b.over && b.run && b.run.ended) { if (ending.current) return; ending.current = true; void beatQuestCut({ back: true, quick: !!b.run.lap }, sceneClose); return; } sceneClose(); };
  const sceneClose = () => { setPortTail(false); BEAT_QUEST_SCENE_SEEN.key = sceneKey; exFresh.current = false; setScene(false);
    if (b.over && b.run && b.run.ended) { BEAT_QUEST_TURN_LIVE.back = false; if (typeof BEAT_QUEST_SCENE_SEEN.onEnd === 'function') BEAT_QUEST_SCENE_SEEN.onEnd(); return; } // 遠征の終わり: 合計の札は結果の画面が出す
    if (!beatQuestPolishOn() && !sceneEx) setTotal(true); if (BEAT_QUEST_TURN_LIVE.back) { BEAT_QUEST_TURN_LIVE.back = false; if (!lootWait && !pair) setEntering(true); /* 戦利品を選ぶ時は、もう並びが替わっているので、左右から戻さない */ } };
  // 再生位置はこのタブの表示用。中断して同じ戦闘状態を再表示しても、始めた場面には戻らない。
  React.useLayoutEffect(() => {
    if (!pair || !scene || resumed.attack) return;
    if (leadOn) BEAT_QUEST_SCENE_SEEN.lead = sceneKey;
    else BEAT_QUEST_SCENE_SEEN.attack = sceneKey;
  }, [pair, scene, sceneKey, leadOn, resumed.attack]);
  React.useEffect(() => { if (pair && resumed.attack && BEAT_QUEST_SCENE_SEEN.key !== sceneKey) sceneDone(); }, [sceneKey]);
  const finishShown = () => { if (leadOn) { setLeadDone(sceneKey); return; } afterMove(); };
  const shownSkip = leadOn || sceneSkip;
  const [foeTail, setFoeTail] = React.useState(null);
  const normalHit = shown?.k === 'ally' && beatQuestFoeFinishOf(view, shown), knockout = normalHit?.ko;
  const shortKO = knockout && beatQuestFxLen() !== 'full';
  const tailDone = finishShown; // 結果の波が閉じるまでは撃破の最後のコマを保つ
  // 2つの場面が終わるまで、下の戦いには被弾前の姿を残す(短い札／演出なしでも同じ)。
  const pairBusy = !!pair && (sceneWant || scene), pairUnder = pairBusy && !charge && beatQuestFxLen() !== 'none' && !(leadOn && shown.k === 'idle');
  const notesReady = !!(now && !b.over && !sceneWant && !scene && !total && !charge);
  React.useLayoutEffect(() => { beatQuestSetChoosing(notesReady); return () => beatQuestSetChoosing(false); }, [notesReady]); // 技を選ぶ間だけ、戦いの曲を演奏と同じ大きさに
  // 次の演奏の曲を先に読む。技の場面の間は取り寄せだけ、選ぶ画面になったら広げる
  React.useEffect(() => { beatQuestSongWarm(b, !notesReady); }, [notesReady, sceneKey]);
  const noteToken = `${sceneKey}|${b.round}|${now ? now.who + ':' + now.i : ''}`;
  const opened = notesReady && note && note.token === noteToken ? note : null;
  React.useLayoutEffect(() => {
    if (boardRef.current) boardRef.current.inert = !!opened;
    if (!opened && wasOpenRef.current && openerRef.current && openerRef.current.isConnected) openerRef.current.focus({ preventScroll: true });
    wasOpenRef.current = !!opened;
  }, [opened]);
  const showNote = (e, info) => {
    if (!notesReady || opened) return;
    openerRef.current = e.currentTarget;
    setNote({ ...info, token: noteToken });
  };
  const logKnob = notesReady ? <button type="button" className="bqv-notes-btn" data-bq-battle-history aria-haspopup="dialog" onClick={(e) => showNote(e, { kind: 'log' })}>戦いの記録</button> : null;
  // 周回の戦い(39-beat-quest-auto-ui.jsx)。演出のボタンは、どの戦いにも出す
  const lapUi = useBeatQuestLap({ b, st, ready: !sceneWant && !scene && !total && !charge, onMap: () => { beatQuestCarryStop(); void beatQuestTurnClose(); if (onLapMap) onLapMap(b.run.story); } });
  const knobs = <BeatQuestLapKnobs log={logKnob ? React.cloneElement(logKnob, null, '記録') : null} loop={lapUi.loop} onLoop={lapUi.toggle} />;
  const autoOne = beatQuestAutoOneOn(b) && (lapUi.lap || !resting);
  // 通常の予測幅はそのまま。オートの数字は実際の1手と同じ式で、保存や報酬の処理は通さない。
  const autoKnob = (techId, no = false) => {
    if (!autoOne) return null;
    const [label, value] = !no && picked && picked.id === techId ? beatQuestAutoPreview(b, mem, picked) : [];
    return <button type="button" className="bqv-notes-btn bqq-auto" data-beat-quest-auto-one disabled={no || !notesReady || lapUi.busy} onClick={() => { void lapUi.one(techId); }}>オート{label && <small>{label}<br />{value}</small>}</button>;
  };
  const [lost, setLost] = React.useState(() => BEAT_QUEST_TURN_LOST.key), [saving, setSaving] = React.useState(false);
  React.useEffect(() => { const on = () => setLost(BEAT_QUEST_TURN_LOST.key); BEAT_QUEST_TURN_LOST.on = on; on(); return () => { if (BEAT_QUEST_TURN_LOST.on === on) BEAT_QUEST_TURN_LOST.on = null; }; }, []);
  const [stuck, setStuck] = React.useState(() => BEAT_QUEST_NEXT_LOST.key); // 次の戦いへ替えられなかった板
  React.useEffect(() => { const on = () => setStuck(BEAT_QUEST_NEXT_LOST.key); BEAT_QUEST_NEXT_LOST.on = on; on(); return () => { if (BEAT_QUEST_NEXT_LOST.on === on) BEAT_QUEST_NEXT_LOST.on = null; }; }, []);
  const stuckNote = stuck && stuck === beatQuestNextKey(b) ? <p role="alert" data-beat-quest-next-lost style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.5, wordBreak: 'keep-all' }}>次の戦いへ進めませんでした。<wbr />もう一度押してください</p> : null;
  const wideNow = useBeatQuestWideView(), lostHead = wideNow && !!lost && lost === sceneKey; // 横は高さに余りが無いので、知らせを見出しの行と入れ替える
  const lostNote = lost && lost === sceneKey ? <p role="alert" data-beat-quest-turn-lost style={{ flex: 'none', padding: '5px 8px', background: '#562314', color: '#fff3d7', fontSize: 13, fontWeight: 700, lineHeight: 1.35, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><span style={wideNow ? { minWidth: 0, wordBreak: 'keep-all' } : { whiteSpace: 'nowrap' }}>{BEAT_QUEST_TURN_LOST.again && wideNow ? <>保存<wbr />できませんでした</> : 'この番を保存できませんでした'}</span>{BEAT_QUEST_TURN_LOST.again ? <button type="button" className="bqv-notes-btn" style={{ flex: 'none', whiteSpace: 'nowrap' }} data-beat-quest-turn-again disabled={saving} onClick={() => { const again = BEAT_QUEST_TURN_LOST.again; if (!again || saving) return; setSaving(true); void again().catch(() => {}).then(() => setSaving(false)); }}>もう一度保存</button> : null}</p> : null;
  const effectKnob = (info) => notesReady ? <button type="button" className="bqv-notes-btn" data-bq-battle-effect aria-haspopup="dialog" onClick={(e) => showNote(e, { kind: 'effect', ...info })}>効果</button> : null;
  const portCue = b.foe.port && beatQuestPortNotice(b);
  // 戦利品を選ぶ間。倒した時の場面と合計が終わってから出す
  const lootWait = !!(b.over && run && Array.isArray(run.drop) && run.drop.length && !run.dropTaken), lootOn = lootWait && !sceneWant && !scene && !total && !again;
  // 場面が画面を覆っている間に、下の画面を先に戦利品の並びへ替える(場面が消える時に、前の並びや空の板を見せない)。覆わない短い出し方では替えない
  const [lootPre, setLootPre] = React.useState(''), lootUnder = lootOn || (lootWait && scene && lootPre === sceneKey);
  React.useEffect(() => { if (!lootWait || !scene || beatQuestFxLen() === 'none') return undefined; const t = setTimeout(() => setLootPre(sceneKey), 600); return () => clearTimeout(t); }, [lootWait, scene, sceneKey]);
  const overTitle = b.over === 'win' ? beatQuestGentleBoss(b) ? beatQuestGentleBoss(b).done : `${b.foe.name} 撃破!` : b.over === 'time' ? `${b.foe.name}に逃げられた` : `パーティが倒れた(${(run ? run.step : 0) + 1}戦目)`;
  const panel = lapUi.view ? <BeatQuestLapPanel b={b} st={st} view={lapUi.view} knobs={knobs} busy={lapUi.busy} bad={lapUi.bad} onStop={lapUi.stop} onPlayBoss={lapUi.playBoss} onAutoBoss={lapUi.autoBoss} onNext={lapUi.next} onMap={lapUi.map} /> : (
    <div className={`bqv-panel${lootUnder ? ' bqlop' : ''}`}>
        {lootUnder ? (
          <BeatQuestLoot key={`${run.seed}|${run.step}`} hold={!lootOn} st={st} run={run} adventure={!!(run.story || run.train)} title={overTitle} blocked={(id) => beatQuestLootNo(st, run, id)}
            onTake={(id) => beatQuestLootTake(run, id)} onSkip={() => beatQuestSkipDrop(run.replayDropIndex, run.seed)} onDiscard={full && run.drop.some((id) => !beatQuestIsWeaponDrop(id)) ? () => setGearOpen(true) : null} />
        ) : lootWait ? <h3 data-beat-quest-over>{overTitle}</h3> : b.over && run?.nextPhase ? (<>
          <h3 data-beat-quest-over>{run.nextPhase === 1 ? 'ムー「消えるな……！」' : 'ムー「……止まれっ……！」'}</h3>
          {stuckNote || <p className="mhqb-num">{run.nextPhase === 1 ? 'みゅあ「むー♪ ……聞こえる？」' : 'みゅあ「お父さん、こっちだよ。」'}</p>}
          <PlateButton data-beat-quest-next onClick={beatQuestRunGo}>立ち向かう ▶</PlateButton>
        </>) : b.over && run && !run.ended ? (<>
          <h3 data-beat-quest-over>{b.foe.name} 撃破!</h3>
          {stuckNote || <p className="mhqb-num">{beatQuestGotLine(run)}経験値 +{run.gained}・次の戦いの前に少し回復</p>}
          <BeatQuestItemRestRow b={b}><PlateButton data-beat-quest-next onClick={beatQuestRunGo}>次の戦いへ ▶</PlateButton></BeatQuestItemRestRow>
        </>) : b.over ? (<>
          <h3 data-beat-quest-over>{b.over === 'win' ? beatQuestGentleBoss(b) ? beatQuestGentleBoss(b).done : `${b.foe.name} 撃破! ${run && run.train ? '修行完了' : 'クエストクリア'}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${beatQuestRoundsOf(b)}ターン)` : `パーティが倒れた(${run ? run.step + 1 : 1}戦目)`}</h3>
          <p className="mhqb-num">{run && run.dropTaken && beatQuestDropName(run.dropTaken) ? `${beatQuestDropName(run.dropTaken)}を入手・` : ''}{run && run.train ? '' : `ボスへのダメージ ${(st.last ? st.last.dealt : b.dealt).toLocaleString()}${st.last && st.last.newBest ? '(今週の最大を更新)' : ''}・`}経験値 +{st.last ? st.last.exp : 0}{st.last && st.last.soul ? `・覚醒の魂 +1(今週 ${st.last.soul}/${BEAT_QUEST_AWAKE_WEEKLY.soul})` : ''}{st.last && st.last.hard ? `・${(BEAT_QUEST_ITEM_BY_ID[st.last.hard] || {}).name || '強化素材'} +1` : ''}</p>
          <PlateButton data-beat-quest-close onClick={() => { beatQuestCarryStop(); void beatQuestTurnClose(); }}>戻る</PlateButton>
        </>) : mem && exOn.length ? (
          <BeatQuestExPanel b={b} list={exOn} spark={exSpark} book={st.combo} why={exWhy} onFire={() => { void exFire(); }} onCancel={exCancel} />
        ) : mem ? (<>
          {lostNote}
          <div className="head bqv-noted-head" style={lostHead ? { display: 'none' } : undefined}><div><h3><span {...beatQuestNmFit(`${nameOf(mem)}の`)}>{nameOf(mem)}<i>の</i></span><span>行動</span></h3><small>ガッツ {gutsOf(mem)}</small></div>{knobs}</div>
          <div data-beat-quest-techs className="bqv-techs">
            {techs.map((t, k) => { const cnt = typeof beatQuestTalentCount === 'function' && beatQuestTalentCount(b, now.i, t), boost = t.legend === 30 ? BEAT_QUEST_GRAVITY_PHASES[mem.gravity || 0] : !cnt && beatQuestPerkOn() ? beatQuestPerkBoost(b, now.i, t) : ''; const mark = beatQuestPortTechMark(b, mem, t), hot = beatQuestPolishMode() === 'new' && canUse(mem, t) ? beatQuestTechHot(b, now.i, t) : null; return ( // cnt … 専用武器の今の数(大槌「ドン 1/3」)・boost … 今効いている能力
              <button key={t.id} type="button" className="bqv-tech" data-port-attack={mark} data-tech-name={t.name} data-tech-from={t.from || undefined} data-bq-tone={beatQuestActTone(t)} data-bq-cover={beatQuestTechCovers(t) || undefined} data-bq-hot={hot ? (hot.spend ? 'spend' : '1') : undefined} aria-pressed={pick === k} disabled={!canUse(mem, t)} onClick={() => choose(k)}>
                <b>{mark ? <span className="bqpt-tech-mark">{mark}</span> : <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">{BEAT_QUEST_ACT_ICON[beatQuestActTone(t)]}</svg>}<em><BeatQuestTechNm name={t.name} /></em><i>{`ランク${beatQuestTechRank(t)}`}</i>{hot ? <BeatQuestHotTag hot={hot} /> : null}</b>
                {twinArm(t, techs.filter((x) => x.name === t.name))}
                {beatQuestPolishMode() === 'new' ? <span className="bqp-nums">{t.help ? null : <span>威力<strong>{beatQuestPowText(t)}</strong></span>}<span>ガッツ<strong>{beatQuestTechCost(t)}</strong></span><BeatQuestFlames n={beatQuestHateFlames(mem.sp, t)} size={9} />{hot ? <BeatQuestHotTag hot={hot} lo /> : null}</span> : null}
                <small className="old">{t.help || `威力 ${beatQuestPowText(t)}`}<span className="hb">・{(!t.own && BEAT_QUEST_HABIT_NAME[t.habit]) || ''}</span>・<em>ガッツ {beatQuestTechCost(t)}</em><span className="fl"><BeatQuestFlames n={beatQuestHateFlames(mem.sp, t)} size={9} /></span></small>
                {t.from === 'arm' || t.own ? <span className="mhqb-fxs" data-beat-quest-tech-say {...(t.help ? { 'data-beat-quest-help': '' } : {})}><i className="mhqb-fxc">{beatQuestArmSayNow({ st: b, m: mem }, t)}</i></span> : <BeatQuestFxChips fx={beatQuestTechEffects(t, { sp: mem.sp })} />}
                <small className="ds">{t.own ? '' : beatQuestHabitText(t.habit)}</small>
                {cnt ? <strong className="bqp-cnt" data-beat-quest-uniq-count>{cnt.name} {cnt.n}/{cnt.max}</strong> : boost ? <strong className="bqp-cnt" data-beat-quest-perk-boost={boost}>{boost}</strong> : null}
                {braceWant && beatQuestBraceBy(b, now.i, t) ? <strong className="bqp-cnt bqp-brace" data-beat-quest-tech-brace><i aria-hidden="true" />受け止められる</strong> : null}
              </button>
            ); })}
            <button type="button" data-beat-quest-rest-pick className="bqv-tech rest" aria-pressed={resting} onClick={() => choose(restK)}>
              <b><em>ガッツをためる</em></b>
              <small>ガッツ +{BEAT_QUEST_GUTS_REST}・<em>演奏なし</em></small>
              <small className="ds">このターンは攻撃しません</small>
            </button>
          </div>
          <div className={`bqv-options${autoOne ? ' bqq-3' : ''}`}>
            {(resting || picked) ? effectKnob({ mode: 'ally', t: picked, m: mem, pred }) : <button type="button" className="bqv-notes-btn" disabled>効果</button>}
            {resting ? <BeatQuestGoButton key={`r${goTap}`} verb="ガッツをためる" name={`+${BEAT_QUEST_GUTS_REST}`} tap={goTap} wait={notesReady} data-beat-quest-rest onClick={() => { if (scene) sceneDone(); /* 技の場面の間に、キーボードや読み上げで押した時 */ void beatQuestTurnRest(); }} />
              : picked && canUse(mem, picked) ? <BeatQuestGoButton key={`a${goTap}`} data-beat-quest-attack verb={beatQuestGoVerb(picked)} name={picked.name} tap={goTap} wait={notesReady} onClick={() => play(picked, false)} />
                : <PlateButton data-beat-quest-attack disabled>技を選ぶ</PlateButton>}
            {autoKnob(resting ? BEAT_QUEST_REST_ID : picked ? picked.id : '', !resting && !(picked && canUse(mem, picked)))}
          </div>
        </>) : foeTech ? (<>
          {lostNote}
          <div className="head bqv-noted-head" style={lostHead ? { display: 'none' } : undefined}>{foeTech.chartId && foeTech.id.startsWith('bq-story-') ? (
            <div className="bqv-original-foe-head"><h3 title={b.foe.name + 'の「' + foeTech.name + '」'}><span className="bqv-original-actor" style={beatQuestNmFit(`${b.foe.name}の`).style}>{b.foe.name}の</span><span className="bqv-original-move">{beatQuestFoeNm(foeTech.name)}</span></h3></div>
          ) : <div className="bqv-original-foe-head"><h3><span className="bqv-original-actor" style={beatQuestNmFit(`${b.foe.name}の`).style}>{b.foe.name}の</span><span className="bqv-original-move">{beatQuestFoeNm(foeTech.name)}</span></h3></div>}{knobs}</div>
          <p className="warn">{fp ? `${fp.target === 'all' ? '全員' : nameOf(b.members[fp.aim])}に −${fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v}${fp.target === 'all' ? 'ずつ' : ''}` : ''}・{gPick === 'guard' ? `叩いた成績で防ぐ${b.foe.drained ? '(弱って短い)' : ''}` : '防御しない'}</p>
          <div data-beat-quest-guard-acts className="bqv-techs">
            <button type="button" data-beat-quest-guard-pick className="bqv-tech" aria-pressed={gPick === 'guard'} onClick={() => chooseG('guard')}>
              <b><em>防御</em></b>
              <small>叩いた成績で防ぐ</small>
              <small className="ds">被ダメージ減少</small>
            </button>
            {gActs.map(({ i, t }) => (
              <button key={`${i}:${t.id}`} type="button" data-beat-quest-guard-tech={t.id} className="bqv-tech" aria-pressed={gPick === `${i}:${t.id}`} onClick={() => chooseG(`${i}:${t.id}`)}>
                {braceNeed && beatQuestBraceAct(b, { i, techId: t.id }) ? <strong className="bqp-cnt bqp-brace" data-beat-quest-tech-brace><i aria-hidden="true" />受け止められる</strong> : null}
                <b><em><BeatQuestTechNm name={t.name} /></em><i>{`ランク${beatQuestTechRank(t)}`}</i></b>
                {twinArm(t, gActs.filter((x) => x.i === i && x.t.name === t.name))}
                <small className="by"><span>{nameOf(b.members[i])}</span><em><u style={{ textDecoration: 'none' }}>・</u>ガッツ {beatQuestTechCost(t)}</em></small>
                <small className="ds">{BEAT_QUEST_SUPPORT_TEXT[beatQuestSupportOf(t)] || ''}</small>
              </button>
            ))}
            <button type="button" data-beat-quest-idle-pick className="bqv-tech rest" aria-pressed={gPick === 'idle'} onClick={() => chooseG('idle')}>
              <b><em>何もしない</em></b>
              <small className="wrap"><em>演奏なし</em><br /><span>全員のライフと</span><span>ガッツを{Math.round(BEAT_QUEST_IDLE.hp * 100)}%回復</span></small>
            </button>
          </div>
          <div className={`bqv-options${lapUi.lap ? ' bqq-3' : ''}`}>
            {effectKnob(gPick === 'idle' ? { mode: 'idle', fp } : gAct ? { mode: 'support', t: gAct.t, m: b.members[gAct.i], fp } : { mode: 'guard', fp })}
            {gPick === 'idle' ? <BeatQuestGoButton key={`n${goTap}`} data-beat-quest-idle verb="何もしない" tap={goTap} wait={notesReady} onClick={() => { void beatQuestTurnIdle(); }} />
              : gAct ? <BeatQuestGoButton key={`s${goTap}`} data-beat-quest-guard-act verb={beatQuestGoVerb(gAct.t)} name={gAct.t.name} tap={goTap} wait={notesReady} onClick={() => play(gAct.t, false, gAct.i)} />
                : <BeatQuestGoButton key={`g${goTap}`} data-beat-quest-guard verb="防御する" tap={goTap} wait={notesReady} onClick={() => play(foeTech, true)} />}
            {autoKnob('')}
          </div>
        </>) : null}
    </div>
  );
  return (
    <div data-mh-screen data-beat-quest data-beat-quest-battle data-bq-fx={fxOn ? '' : undefined} data-bq-foe-gone={fxOn && beatQuestFoeGone(b) ? '' : undefined} data-bq-defense-wait={pairBusy && !lapUi.loop ? '' : undefined} data-bq-scene-wait={fxOn && (sceneWant || scene) ? (b.over ? 'over' : '1') : undefined} className={`mhbq bqv-camp${entering ? ' bqv-entering' : ''}${charge ? ' bqc-on' : ''}`}><ViewCss>{BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_TOTAL_CSS + BEAT_QUEST_CAMP_CSS + (beatQuestPolishOn() ? BEAT_QUEST_POLISH_CSS + BEAT_QUEST_FOE_STAGE_CSS + BEAT_QUEST_LIFE_CSS + BEAT_QUEST_GREAT_GUARD_CSS + BEAT_QUEST_VANISH_CSS + BEAT_QUEST_CHARGE_CSS + BEAT_QUEST_FALL_CSS : '') + (b.armed ? BEAT_QUEST_EX_CSS + BEAT_QUEST_EX_SURGE_CSS : '') + BQF_CSS + BQQ_CSS + BQQ_BATTLE_CSS + BQ_FIT_CSS + (beatQuestPolishOn() ? BEAT_QUEST_FIELD_CSS + BEAT_QUEST_DAMAGE_CSS + BEAT_QUEST_MARK_CSS : '') + (lootWait ? BEAT_QUEST_LOOT_CSS : '')}</ViewCss>
      <div className="bqv-battle-lock" ref={boardRef}>
        {b.foe.port ? <ViewCss>{BEAT_QUEST_PORT_BATTLE_CSS}</ViewCss> : null}
        {beatQuestIslandOn(b) ? <><ViewCss>{BEAT_QUEST_ISLAND_STAGE_CSS}</ViewCss><BeatQuestIslandVoice b={b} hold={sceneWant || scene} ending={scene} /></> : null}
        <div className="bqv-mast"><ScreenHead title={portCue ? <BeatQuestPortNotice cue={portCue} /> : 'ビートクエスト'} onBack={back} backLabel="ビートクエストへ" compact right={typeof beatQuestHeadRight === 'function' ? beatQuestHeadRight(<><BeatQuestHowtoButton />{beatQuestVolumeHeadButton()}</>) : null} /></div>
        <BeatQuestBattleView b={charge ? charge.view : pairBusy ? pair.lead : b} foeAct={charge ? null : foeAct} hold={charge ? (charge.kind === 'rest' && charge.who[0] ? { i: charge.who[0].i, id: '' } : null) : hold} pred={charge || exOn.length ? null : pred} exPick={exOn} exBeat={surge && !beatQuestExStill() ? surge : null} onEx={notesReady && !lapUi.view ? exToggle : null} onPred={!charge && notesReady && picked ? (e) => showNote(e, { kind: 'pred', t: picked, m: mem, i: now.i, pred }) : null} onHurt={!charge && notesReady && fp && gPick === 'guard' ? (e) => showNote(e, { kind: 'hurt', fp }) : null} bare={!charge && !!foeTech && gPick !== 'guard'} loot={lootUnder && !lapUi.view ? run.drop.length : 0} panel={panel} cuePaused={!!charge || sceneWant || scene || !!(total && sceneLog && sceneLog.k !== 'rest')} gaugeSnap={!!charge} onMarks={!charge && notesReady ? (e, who) => showNote(e, { kind: 'marks', who }) : null} />
      </div>
      {surge && notesReady ? <BeatQuestExSurge key={surge.key} b={b} surge={surge} onDone={() => setSurge(null)} /> : null}
      {opened ? <BeatQuestBattleNotes info={opened} b={b} onClose={() => setNote(null)} /> : null}
      {!scene && again > 0 && !sceneSkip ? <BeatQuestFxGate key={`again${again}`} b={b}><BeatQuestScene b={b} onDone={againDone} /></BeatQuestFxGate> : null}
      {!scene && !again ? <BeatQuestFxTrialPanel canLoop={!sceneSkip} onLoop={() => setAgain(1)} /> : null}
      {pairUnder ? <div className="mhqs mhqs-ally bqp bqd-under" data-bq-defense-under aria-hidden="true" style={beatQuestStoryBattleBgStyle(b)}><div className="shake"><i className="field-bg" /></div></div> : null}
      {charge ? <BeatQuestCharge key={`c${charge.key}`} charge={charge} onDone={() => { if (leadOn && shown.k === 'idle') setLeadDone(sceneKey); setCharge(null); }} /> : null}
      {scene && portTail ? <BeatQuestPortRelease key={sceneKey} b={b} log={sceneLog} onDone={sceneDone} /> : null}
      {scene && !portTail && sceneEx ? <BeatQuestExShow key={sceneKey} b={b} log={sceneLog} fresh={exFresh.current} onDone={afterMove} /> : null}
      {charge || portTail || !scene || !shown || sceneEx || (pair && resumed.attack) ? null : leadOn && shown.k === 'idle' ?
        <BeatQuestQuickNote key={playKey} b={view} log={shown} ms={600} onDone={finishShown} /> :
        knockout && (foeTail?.key === playKey || shortKO) ? <BeatQuestFoeFinish key={playKey} b={view} hit={normalHit} short={shortKO || foeTail?.skip} onDone={tailDone}/> :
        beatQuestFxLen() === 'none' ? (b.run && b.run.lap ? <BeatQuestQuickNote key={playKey} b={view} log={shown} ms={600} onDone={finishShown} /> : <BeatQuestPlainHit key={playKey} b={view} onDone={finishShown} />) :
        <BeatQuestFxGate key={playKey} b={view} skip={shownSkip}><BeatQuestScene b={view} onDone={finishShown} onFinalHit={knockout ? (skip) => setFoeTail({key:playKey,skip}) : undefined} /></BeatQuestFxGate>}
      {!scene && total && sceneLog && sceneLog.k !== 'rest' ? <BeatQuestTotal key={`t${sceneKey}`} b={b} log={sceneLog} onDone={() => setTotal(false)} /> : null}
      {gearOpen ? <BeatQuestGearTrim st={st} onClose={() => setGearOpen(false)} /> : null}
      {run?.portGift ? <BeatQuestPortGiftSheet st={st} /> : null}
    </div>
  );
};
