// ── ビートクエストの28体の、武器の技の動き。技の名前と能力は 39-beat-quest-arm-all.jsx・引くのは 39-beat-quest-bout.jsx の beatQuestArmMotion ──
// 直すのはこのファイルの1行だけで済む:
//   KEYS … なかまごとの、動きの記号。動きの中身は data/bout-moves/<なかま>.js(1つずつ作り込んだ振り付け)
//   表    … 「武器+系統 技ランク1〜4の記号」。「-」= 前から持っている技で、その名前の動きのまま
// 決まり(tools/mode/beat-quest-arm-all-check.js が見る): 敵へ当てる技は全部が動きを引ける / 1つの武器の4段に、同じ動きを2回使わない / 味方だけを助ける技(威力0)は書かない(技の場面が別)
//   選び方: 名前から何が起きるかを1つに決め、武器の種類(斬る・叩く・撃つ・からめる)と体つきに合う動きを当てる。段が上がるほど、大きい動きへ
const BEAT_QUEST_ARM_ALL_KEYS = Object.freeze({
  golem: 'p:でこぴん k:キック n:のびーるパンチ b:ビンタ j:地震 B:大ビンタ u:アッパー h:ハエたたき g:合掌 f:フライングプレス P:大でこぴん t:竜巻アタック H:大ハエタタキ K:大キック r:ぐるぐるアタック s:掌打',
  pixie: 'a:はり手 s:サンダー l:レイ k:ハイキック t:ライトニング M:メガレイ c:なげキッス h:ヒールレイド b:バン G:ギガレイ n:投げ飛ばし S:ギガサンダー B:ビッグバン T:ギガライトニング f:ファイトクラウド C:コズミックバン A:アストラルレイ',
  eiki: 'a:桜牙 b:花裂き c:桜風刃 d:花霞斬 e:桜月輪 f:桜嵐刃 g:千花連刃 h:桜閃爪 i:桜華絶閃爪 j:華影緋閃 k:氷花一閃 l:桜月斬華 m:緋雪乱刃 n:花氷双牙 o:千華氷嵐 p:緋桜六華閃 q:絶影桜華乱舞 r:絶華緋閃・零桜',
  monol: 'a:たおれこみ b:体当たり c:おんば d:針ぶっさし e:ひっかき f:わらわら g:トリオビームX h:トリオビームY i:大たおれこみ j:超おんば k:超針ぶっさし l:トリオビームZ m:ドリルアタック n:トリオビーム∞ o:オーロラゲート p:クリムゾンブレイク',
});
const BEAT_QUEST_ARM_ALL_MOTION = Object.freeze({
  Golem: `hammer1 nk-j|hammer2 rgBH|gauntlet1 -uB-|axe1 bj--|axe2 phs-|greatsword1 Pg--|greatsword2 Bsft|stick1 kgrj|stick2 pbfg|spear1 sk-t|spear2 punP|spear3 rsbj
chakram1 -rP-|chakram2 tpfH|chakram3 hkgf|scythe1 bnft|scythe2 pu-r|cannon1 pnHP|knuckle1 -b-j|katana1 hBKs|sword1 hkBH|whip1 nhrH`,
  Pixie: `staff1 lM-A|staff2 abfA|tome1 s-AB|tome2 lsbC|bow1 l-A-|whip1 -t-T|whip2 asfB|dagger1 -sMB|dagger2 alkn|spear1 k-GS|spear2 khMn|spear3 stTS|scythe1 aM-h|scythe2 kfAB
baton2 st-S|fan2 afkh|chakram1 bcn-|chakram2 lMAC|chakram3 -hfC|mirror1 lM-n|axe1 kbTG|gauntlet1 afbn|greatsword1 MaG-|hammer1 akBC|katana1 lbGT|sword1 lkAS`,
  Eiki: `katana1 db--|katana2 belr|fan1 -d-o|greatsword1 lbn-|greatsword2 lcio|sword1 jh-q|sword2 ecan|sword3 dfmp|spear1 eg-p|spear2 cajp|spear3 dnfp|bow1 cf-m|dagger1 dj-q|dagger2 decr
flute2 ca-r|axe1 b--o|axe2 aj-p|chakram1 -f-m|chakram2 bc-r|chakram3 edfo|hammer1 hbli|scythe1 beai|whip1 hcen`,
  Monol: `tome2 fcgp|hammer1 -apk|hammer2 baoi|axe1 beom|axe2 -a-p|greatsword1 ai--|greatsword2 aomi|staff1 ec-l|staff2 dg-n|bell1 -m-p|chakram1 -blo|chakram2 bokn|chakram3 aeok|baton2 -coj
sword1 e-lo|sword2 bakp|sword3 -bmo|spear1 bido|spear2 -d-k|spear3 efkj|cannon1 ghim|katana1 aelo|scythe1 cfhn|whip1 afjk`,
});
// 種族 → { 技の名前: 動きの名前 }。はじめて引く時に1度だけ作る
const BEAT_QUEST_ARM_ALL_MOTION_OF = {};
const beatQuestArmAllMotion = (sp, name) => {
  if (!Object.hasOwn(BEAT_QUEST_ARM_ALL_MOTION, sp) || !Object.hasOwn(BEAT_QUEST_ARM_TRIAL, sp)) return '';
  const M = BEAT_QUEST_ARM_ALL_MOTION_OF[sp] || (BEAT_QUEST_ARM_ALL_MOTION_OF[sp] = (() => {
    const K = Object.fromEntries(BEAT_QUEST_ARM_ALL_KEYS[MSX_FX_FAMILY[sp]].split(' ').map((x) => [x[0], x.slice(2)])), out = new Map();
    for (const l of BEAT_QUEST_ARM_ALL_MOTION[sp].trim().split(/[|\n]/)) { const [key, c] = l.split(' '), S = BEAT_QUEST_ARM_TRIAL[sp][key]; if (S) [...c].forEach((k, i) => { if (k !== '-' && S[i + 2]) out.set(S[i + 2][0], K[k] || ''); }); }
    return out;
  })());
  return M.get(name) || '';
};
