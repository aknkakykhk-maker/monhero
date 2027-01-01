// 極意(ランク5)へ入れる「もともとランク5の技」の割り当て案。モンスター → { 武器の種類: 技 }。node で動かすと、持てる種類か・技が実在するか・残りの組の数を確かめる
const KIWAMI = {
  Mocchi: { hammer: 'もっさまん', sword: '宵闇ざくら', cannon: '超モッチ砲' }, Tiger: { flag: '終狼咆哮', claw: 'ライジングブースト' }, Suezo: { cannon: '超熱視線' },
  KenshiMocchi: { katana: '黒桜吹雪', greatsword: 'ジ・エクリプス', sword: 'スターバースト・ストリーム' }, Mitarashi: { hammer: 'もっさまん', katana: '宵闇ざくら', cannon: '超モッチ砲' }, Ham: {}, Golem: { gauntlet: '掌打' },
  Pixie: { staff: 'ギガライトニング', whip: 'ファイトクラウド', tome: 'コズミックバン', bow: 'アストラルレイ' }, Mia: { spear: 'ギガライトニング', claw: 'ファイトクラウド', chakram: 'コズミックバン', bow: 'アストラルレイ' },
  Pandora: { bow: 'アストラルクロスレイ', scythe: 'エクリプスノヴァ', staff: 'ダイスキライライ', whip: 'カオスファイトクラウド', tome: 'ノヴァコズミックバン' }, Monol: { hammer: 'クリムゾンブレイク', cannon: 'トリオビーム∞' },
  Oboro: { whip: 'デスブルーム' }, Plant: { whip: 'デスブルーム' }, Zan: { scythe: 'ダークホウスト', dagger: 'アクシズバレット' }, Eiki: { katana: '緋桜六華閃', fan: '絶影桜華乱舞', greatsword: '絶華緋閃・零桜' },
  Ark: { staff: '聖光よ奇跡を灯せ', sword: '灰よ還りて聖火となれ', spear: '天の慈悲よ示されよ', greatsword: '終焉に救いを与えよ', bow: '黎明よ終焉を照らせ' },
  Iblis: { mirror: '聖光よ奇跡を灯せ', staff: '灰よ還りて聖火となれ', tome: '天の慈悲よ示されよ', scythe: '終焉に救いを与えよ', greatsword: '黎明よ終焉を照らせ' },
  Floriel: { staff: '聖光よ奇跡を灯せ', sword: '灰よ還りて聖火となれ', spear: '天の慈悲よ示されよ', chakram: '終焉に救いを与えよ', bow: '黎明よ終焉を照らせ' },
  Snegurochka: { staff: 'アクアドーム', bow: 'ホワイトエレジー' }, Undine: { tome: 'アクアドーム', staff: 'ホワイトエレジー' }, Yaobikuni: { staff: 'アクアドーム', fan: 'ホワイトエレジー' },
  Yggdrasil: { spear: 'エターナルアーク', staff: 'オーロラハック', hammer: 'コスモフルーツ', axe: 'シャドウレギオン' }, MelWhip: { chakram: 'エターナルアーク', staff: 'オーロラハック', cannon: 'コスモフルーツ', whip: 'シャドウレギオン' },
  Melody: { staff: 'キャンディレイン', chakram: 'マリーランドアーチ', baton: 'メロディタクト', stick: 'スウィートパレード' }, Kuromy: { tome: 'ダークパワー', scythe: 'ナイトメアアーク', staff: 'ダークオーロラ', baton: '悪夢フィナーレ' },
  Illumine: { tome: 'クリムゾンノヴァ', dagger: 'ミラージュクロウ', scythe: 'レクイエムエンド' }, Dreamy: { staff: 'クリムゾンノヴァ', claw: 'ミラージュクロウ', knuckle: 'レクイエムエンド' },
  Kyubi: { staff: '煉獄九尾陣', fan: '天河天翔', katana: '八嵐天衝', chakram: '炸裂気泡陣' }, Orihime: { staff: '煉獄九尾陣', bow: '天河天翔', fan: '八嵐天衝', chakram: '炸裂気泡陣' },
  Ghost: { staff: 'Woフォーチュン', cannon: 'RSF', chakram: '運命のコイン' }, Spooky: { staff: 'Woフォーチュン', cannon: 'RSF', chakram: '運命のコイン' },
};
module.exports = KIWAMI;
if (require.main === module) {
  const R = require('path').resolve(__dirname, '../../../..'), { Q } = require(R + '/tools/mode/beat-quest-port-run'), src = require('fs').readFileSync(R + '/monster-hero/data/assistant-masmon-techs.js', 'utf8'); let bad = 0, put = 0, all = 0;
  for (const [sp, can] of Object.entries(Q.BEAT_QUEST_ARM_CAN)) { const a = src.search(new RegExp('\\n    ' + sp + ': \\[')), have = [...src.slice(a, src.indexOf('\n    ],', a)).matchAll(/"name":"([^"]+)"[^}]*?"rank":5/g)].map((m) => m[1]), K = KIWAMI[sp], names = Object.values(K); all += can.length; put += names.length;
    for (const f of Object.keys(K)) if (!can.includes(f)) { bad++; console.log('持てない', sp, f); } for (const n of have) if (!names.includes(n)) { bad++; console.log('入れていない', sp, n); } for (const n of names) if (!have.includes(n)) { bad++; console.log('ランク5でない', sp, n); } }
  console.log(`割り当て ${put}・新しい名前が要る組 ${all - put}・まちがい ${bad}`); process.exitCode = bad ? 1 : 0;
}
