// ビートクエストの敵の技 → 組み立て。 node bq-moves.js <テキヤクくんの techs-motion.tsv> <本体の今の技の一覧 orig.json> <種族の技の一覧 own.json> <出す先.tsv>
//   選び方: ① 手本の本物の技名(味方で決めた動き) ② 詩のような名前の12体は、名前と姿を読んで手で当てた表(HAND) ③ どちらも無ければ名前の字
//   最後に、体つきで見せる物(たおれこみ・急降下・息)は foe.js の OWN が名前で替える
'use strict'; const M = require('./motions');
const HAND = {
  21: '砂溝チョキ claw さくさく砂かき storm 大ばさみ土寄せ claw 潮干の足拍子 tremor 乾き砂のマラカス sing 浜辺ちきちき onetwo 砂紋の小太鼓 tremor 砂山はさみ囃子 onetwo 泡立ちの熊手 bubble 渚の横斬り slash 二挺ばさみの歌 flurry 砂粒ロール needle 白波さらい storm 甲羅の砂時雨 rain 渚の千本ばさみ flurry 満潮の鋏囃子 storm 砂堤の大崩し rock',
  23: '枝先つつき lance 軒先ぴいぴい sing 巣草のこすれ声 sing 瓦琴ぽろん sing 雨樋の口笛 sing 瓦の蹴返し kick 巣立ちの合図 dive 枯れ枝フェイント blink 小枝の拍子木 onetwo 棟木のさえずり sing 巣梁急降下 dive 煙突の反響歌 sing 藁巻きの鳥笛 storm 屋根裏の大合唱 sing 天窓に響く羽音 storm 棟から一突き lance 巣守りの朝鳴き sing',
  26: '殻角こつり charge 空き殻ぽこぽこ onetwo 間借りの小突き charge 波止爪がえし claw 貝の戸ノック onetwo 足音ヤドヤド tremor 殻口ふさぎ squash 巻貝のこもり声 sing 渦殻ヘッド tumble 殻鳴りカスタ sing 貝背負いプレス squash 港の殻太鼓 tremor 殻の横車 tumble 貝殻座の大波 storm 桟橋割りの殻 squash 港湾の低音螺旋 sing',
  27: '荷紐の小咬み bite 札角ぺちん tail 荷札ぱたぱた card 遠荷の呼び鈴 sing 尾印スタンプ tail 蛇結びの尻尾 tail 宛名の目くらし card 札束のささめき card 荷札ひっかけ lance 綴り紐の蛇笛 sing 結束の牙 bite 紙縒り巻き judo 締め札落とし rain 宛先なき輪唱 sing 千札大しけ storm 巻荷の大締め judo 終着の封緘牙 bite',
  51: 'はさみ拍子 onetwo 砂棚さらさら storm 横歩きばさみ claw 棚鳴りの泡 bubble 砂粒マラカス sing 二粒つぶて cannon 砂ふるいの鈴 sing ひと棚くずし rock 砂市の手拍子 onetwo 小ガニの挟み足 claw 砂絹の波音 storm 砂粒の大合奏 needle 日照りの砂笙 sing 横波の砂嵐 storm 砂棚の盆踊り wobble 琥珀の砂時計 rain 砂楼の喝采 tremor',
  56: '井桁ばさみ claw 井底のこだま sing つるべ落とし rock 井縁の横足 claw からから滑車 spinner たらいの波紋 bubble 縄挟み打ち claw 井の底の唱和 sing 石枠おとし rock 井筒の石琴 sing 水脈ばさみ claw 水桶の大うねり storm 井桁割り slash 井鳴り七返し sing 地下水の大鋏 claw 天までつるべ rock',
  62: '百脚の雨音 rain 節足はじき tail 雨粒踏み tremor 雨筋またぎ charge 二節返し tail 足鈴の行列 onetwo 雨足の軍楽 tremor 石段の豪雨 rain 峠裂きの牙 bite 百足走り抜き charge 雷雲の最後足 zap 土砂降り百連鼓 flurry',
  71: '銅線のしゃくり zap 欠け歯の舌打ち slash 火花カノン cannon 空回りの唄 spinner 断線シンバル onetwo はぐれ歯の輪唱 sing 接点火花雨 rain 空軸の逆回転 spinner 導線の泣き弦 sing 錆歯の通電音 zap 電輪フーガ spinner 割れ軸の絶叫 sing 放電の輪舞曲 zap 千歯の独奏 flurry 浮遊の空歯輪 spinner 断線の終止符 zap はぐれ星の雷輪 zap',
  72: '方位歯の小突き charge 矢羽とび lance 小道の歯踏み squash 右向きの歯返し spinner 左向き噛合い bite 指針の早足 charge 道角の軸打ち lance 分岐の歯車音 sing 道標の逆回し spinner 旅路の分け目 slash 曲がり角の牙 bite 十字歯のはさみ bite 針路つらぬき lance 道を穿つ矢輪 tumble 千路の回転奏 spinner 終点の歯止め squash 星北の一文字 slash 岐路の大合奏 sing',
  110: '塔門の顎打ち bite 階段砕き tremor 塔芯の咆哮 sing 天に送る重奏 sing 天塔の大踏撃 squash',
  119: '音叉こつん punch 調律のラ ray 息合わせの笛 sing 弓先あいさつ slash 客席のざわめき sing 調子笛の列 sing 音栓はじき needle 第一声の合図 sing 指揮棒の追い打ち onetwo 重なる基準音 sing 序奏のうねり storm 糸巻き締め上げ judo 開演ベルの和音 nova 弓返しの切先 slash 空席の応唱 sing 星舞台の共鳴 nova 弦と管の嵐 storm 全楽器の目覚め nova 幕開きの大和声 rain 千の音の第一声 sing',
  120: '黒翼のささめき storm 拍手なき幕開け psyche 黒雷の予鈴 zap 裂けた譜の残響 slash 歓声のまぼろし psyche 暗幕の雷鳴 zap 黒譜を縫う雷 zap 千翼に満つ雷 zap 忘れ唄の葬列 sing 渦巻く黙祷 storm 夜天の裂け目 slash 星喰いの哀歌 psyche 天にほどける翼 storm 終幕の黒雷 zap 黒翼の大終止 storm 天穹の独唱 sing 休符に還る世界 nova',
};
const HM = Object.fromEntries(Object.entries(HAND).map(([no, s]) => { const a = s.split(' '), o = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; return [no, o]; }));
// 体つきに合わない組(姿ごと)。[種族, もとの組み立て, 替える組み立て]
const BODY = [];
const moveOf = ({ no, name, base, mon }) => { const h = HM[no] && HM[no][name]; let rk = h, how = 'hand'; if (!rk) { const k = base || name; rk = M.recipeOf(k, false); how = base ? 'base' : 'name'; if (!rk) { rk = M.guessOf(k); how = 'letters'; } } const b = BODY.find(([m, a]) => m === mon && a === rk); return b ? { rk: b[2], how: 'body' } : { rk, how }; };
// 部品(foe.js の foeByName)が実際に選ぶ最後の動きと属性。写しを作らず、foe.js の行をそのまま読む
const finalOf = (() => { const L = require('fs').readFileSync(require('path').join(__dirname, 'foe.js'), 'utf8').split('\n').filter((l) => /^ {2}(const (ALT|NOEL|OWN) = |FX2\.foeByName = )/.test(l)); if (L.length !== 4) throw new Error(`foe.js の名前で選ぶ行の形が変わった(${L.length}行)`); const FX2 = {}; new Function('FX2', L.join('\n'))(FX2); return (n, rk) => { const [, k, o] = FX2.foeByName(n, rk); return [k, o.el || '']; }; })();
module.exports = { moveOf, HM, finalOf };
if (require.main === module) { const fs = require('fs'), T = new Map(), [, , a, b, own, out] = process.argv; for (const l of fs.readFileSync(a, 'utf8').trim().split('\n').slice(1)) { const [id, name, base, mon, monJa] = l.split('\t'); T.set(id, { id, no: id.split('-')[2], name, base, mon, monJa }); }
  for (const [id, name, base, mon, foe, no] of JSON.parse(fs.readFileSync(b))) { if (id === '-') continue; if (!T.has(id)) { if (!HM[no]) throw new Error(`手で当てていない敵 ${no} ${name}`); if (!HM[no][name]) throw new Error(`手の表に無い技 ${no} ${name}`); T.set(id, { id, no, name, base: '', mon, monJa: foe }); } }
  for (const [no, f] of Object.entries(JSON.parse(fs.readFileSync(own)))) if (![...T.values()].some((t) => t.no === no)) for (const [id, name] of f.own) T.set(`${no}:${id}`, { id: `${no}:${id}`, no, name, base: name, mon: f.look || f.sp, monJa: f.name }); // 専用の技名を持たない敵は、その種族の技の名前のまま
  const R = [...T.values()].map((t) => ({ ...t, ...moveOf(t) })).sort((x, y) => x.no - y.no), W = { base: '手本', hand: '手で当てた', letters: '名前の字', name: '名前', body: '体つきで替えた' }, n = {}; for (const r of R) n[W[r.how]] = (n[W[r.how]] || 0) + 1;
  fs.writeFileSync(out, `技の id\t話\t技名\t手本\t姿\t組み立て\t選び方\t画面の動き\t属性\n${R.map((r) => [r.id, r.no, r.name, r.base, r.mon, r.rk, W[r.how], ...finalOf(r.name, r.rk)].join('\t')).join('\n')}\n`); console.log(R.length, JSON.stringify(n)); }
