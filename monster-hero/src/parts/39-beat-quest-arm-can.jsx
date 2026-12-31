// ── ビートクエスト: だれがどの武器を使えるか(社長 12/24・台帳 r1223-422・438・449。設計 docs/progress/beat-quest-equip-2026-12-24/EQUIP-CAN.md) ──
// 1体8〜12種(追加4種が入なら8〜14種)。どのモンスターも攻める・支える・弱らせるを2種以上から選べて、EX の得意な武器は全部入り。検査 tools/mode/beat-quest-arm-can-check.js・beat-quest-new4-check.js
// ここは表と計算だけ。直すのはこの表の1か所。[使い手の一言, 使える種類(左ほど似合う)]
const BEAT_QUEST_ARM_USERS = Object.freeze({
  Mocchi: ['どっしり太鼓打ち', 'stick hammer bell gauntlet axe sword chakram flute spear greatsword'],
  Tiger: ['稲妻の刃つかい', 'claw katana spear chakram dagger sword greatsword gauntlet scythe axe bell'],
  Suezo: ['舌と尻尾の何でも屋', 'whip tome staff baton flute bell fan spear dagger chakram sword hammer'],
  KenshiMocchi: ['刃ひとすじの剣士', 'sword katana greatsword dagger spear axe chakram bow gauntlet'],
  Mitarashi: ['力まかせの暴れ竜', 'axe hammer greatsword claw gauntlet spear stick sword whip katana'],
  Ham: ['こぶしの格闘家', 'gauntlet claw dagger stick chakram axe hammer spear whip katana'],
  Golem: ['重い物なら任せろ', 'hammer gauntlet axe greatsword stick spear chakram scythe'],
  Pixie: ['小悪魔の魔法つかい', 'staff tome bow whip dagger spear scythe baton fan chakram'],
  Mia: ['歌う狩人', 'bow flute bell baton spear dagger claw sword chakram whip'],
  Pandora: ['天使と悪魔の二役', 'staff bell scythe tome sword bow whip greatsword fan spear'],
  Monol: ['武器を浮かせる石碑', 'tome hammer axe greatsword staff bell chakram baton sword spear'],
  Oboro: ['夜の葉かげの語り手', 'fan whip bell staff flute baton tome bow dagger scythe'],
  Plant: ['つると葉っぱの音楽隊', 'whip staff bell stick flute baton chakram fan spear dagger'],
  Zan: ['影に生きる刃', 'katana dagger chakram claw scythe sword greatsword gauntlet axe'],
  Eiki: ['花と散る剣舞', 'katana fan greatsword sword spear bow dagger flute axe chakram'],
  Ark: ['星をみちびく者', 'sword tome greatsword staff baton bell bow chakram spear'],
  Iblis: ['闇と契る者', 'scythe tome greatsword staff whip bell baton dagger hammer'],
  Floriel: ['花園の守り手', 'staff bell sword bow flute baton fan chakram spear'],
  Snegurochka: ['氷のしらべ', 'bow staff bell flute spear baton fan tome chakram'],
  Undine: ['湖の癒やし手', 'staff whip fan spear flute bow tome bell'],
  Yaobikuni: ['和の楽の名手', 'bell spear fan flute katana dagger staff bow whip'],
  Yggdrasil: ['森の賢者', 'staff hammer dagger bell flute tome stick axe fan spear'],
  MelWhip: ['お菓子の指揮者', 'whip baton bell staff fan stick chakram flute dagger spear'],
  Melody: ['音楽隊の主役', 'baton flute bell stick staff fan chakram spear dagger'],
  Kuromy: ['いたずらな黒い音符', 'scythe stick whip hammer dagger staff tome claw baton'],
  Illumine: ['袖に隠した護衛の刃', 'sword tome staff scythe fan dagger whip chakram bell'],
  Dreamy: ['夢の雲あやつり', 'claw staff bell baton fan flute tome stick dagger whip'],
  Kyubi: ['狐火の舞い手', 'fan bell claw katana staff flute scythe dagger chakram'],
  Orihime: ['星と糸の織り手', 'bow flute fan bell staff tome baton chakram whip katana'],
  Ghost: ['帽子の奇術師', 'scythe hammer chakram staff baton dagger stick tome gauntlet'],
  Spooky: ['びっくり箱の魔法つかい', 'chakram tome scythe staff axe hammer dagger bell gauntlet'],
});
const BEAT_QUEST_ARM_NEW4_USERS = Object.freeze(BEAT_QUEST_NEW4_ON ? {
  cannon: ['Mocchi', 'Suezo', 'Golem', 'Mitarashi', 'Monol', 'MelWhip', 'Kuromy', 'Ghost', 'Spooky'],
  knuckle: ['Mocchi', 'Tiger', 'Ham', 'Golem', 'Mitarashi', 'Zan', 'Dreamy'],
  mirror: ['Suezo', 'Pixie', 'Pandora', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni', 'Illumine', 'Kyubi', 'Orihime', 'Ghost'],
  flag: ['Tiger', 'KenshiMocchi', 'Mia', 'Oboro', 'Plant', 'Eiki', 'Ark', 'Floriel', 'Yggdrasil', 'Melody'],
} : {});
const BEAT_QUEST_ARM_CAN = Object.freeze(Object.fromEntries(Object.entries(BEAT_QUEST_ARM_USERS).map(([sp, [, l]]) => {
  const extra = Object.keys(BEAT_QUEST_ARM_NEW4_USERS).filter((form) => BEAT_QUEST_ARM_NEW4_USERS[form].includes(sp));
  return [sp, Object.freeze([...l.split(' '), ...extra])];
})));
const BEAT_QUEST_ARM_ANYONE = /^gift-\d+-/; // お話で渡した1本は、だれでも持てる(第1話の「お城の古い槍」など)。種類ではなく uid で見る(39-beat-quest-arm-gift.jsx が付ける「gift-話-種類」)
const BEAT_QUEST_ARM_USABLE_RATE = 0.7; // 落ちる武器のうち、必ず隊のだれかが使える種類から選ぶ割合(残りは全部の種類から)
// 種類で聞く(落ちる物・作る物)。表に無い種族は全部使える
const beatQuestArmCan = (sp, form) => !Object.hasOwn(BEAT_QUEST_ARM_CAN, sp) || BEAT_QUEST_ARM_CAN[sp].includes(form);
// 武器1本で聞く(持たせる・候補の一覧)
const beatQuestArmCanUse = (sp, w) => !!w && (BEAT_QUEST_ARM_ANYONE.test(w.uid) || beatQuestArmCan(sp, w.form));
const beatQuestArmUserSay = (sp) => (Object.hasOwn(BEAT_QUEST_ARM_USERS, sp) ? BEAT_QUEST_ARM_USERS[sp][0] : '');
// 隊のだれかが使える種類
const beatQuestArmUsable = (members) => BEAT_QUEST_WEAPON_FORMS.map((f) => f.id).filter((form) => (members || []).some((m) => beatQuestArmCan(m.sp, form)));
// 港の伝説は1体に1本、同じ物は隊に1本。元の枠からの移動と、選んだ枠の交換はできる。
const beatQuestPortClash = (s, key, slot, uid) => {
  const item = (u) => s.arms.items.find((w) => w.uid === u);
  const want = uid && beatQuestPortLegend(item(uid)); if (!want) return '';
  for (const m of s.party.members) {
    const k = beatQuestMemberKey(m), row = s.armWield[k] || [];
    for (const [i, u] of row.entries()) {
      if (!u || u === uid || (k === key && slot === i)) continue;
      const have = beatQuestPortLegend(item(u)); if (!have) continue;
      if (k === key) return '伝説の技は1体1本';
      if (have.ep === want.ep) return '同じ伝説は隊に1本';
    }
  }
  return '';
};
// 使えない組の武器を、枠から外す(武器は持ち物に残る)。変わらなければ同じ物を返す。隊にいない鍵の行は触らない
const beatQuestArmWieldFit = (wield, arms, members) => {
  let out = wield; const used = new Set();
  for (const m of members || []) {
    const key = beatQuestMemberKey(m), row = Object.hasOwn(wield || {}, key) ? wield[key] : null; if (!row) continue;
    let has = false;
    const next = row.map((u) => {
      if (!u) return u;
      const w = arms.items.find((x) => x.uid === u); if (!beatQuestArmCanUse(m.sp, w)) return null;
      const port = beatQuestPortLegend(w); if (!port) return u;
      if (has || used.has(port.ep)) return null;
      has = true; used.add(port.ep);
      return u;
    });
    if (next.every((u, i) => u === row[i])) continue;
    out = { ...out }; if (next.some(Boolean)) out[key] = next; else delete out[key];
  }
  return out;
};
