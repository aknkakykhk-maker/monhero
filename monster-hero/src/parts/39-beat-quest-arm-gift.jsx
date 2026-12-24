// ── ビートクエスト: お話で新しい武器を受け取る(社長 12/24・r1223-261 の台詞のまま。資料 WEAPON-SCENES.md) ──
// 山場の敵の前に場面を流し、終わったら武器を渡して、空いている枠へ持たせる。第3話の大剣だけは勝った後。
// 渡した印は、武器の箱(mh_beat_quest_weapons_v3)の gifts に、武器と同じ1回の書き込みで残す。武器だけ・印だけが残る事はない。
// 武器の記録が読めない端末・持ち物がいっぱいの時は、何も書かずに先へ進む(経験値とお話の進みは別の記録なので、いつもどおり入る)。
//   終えた話なのに印の無い武器は「あとで渡す」分で、読める時に beatQuestArmGiftLate が渡す。
// [武器の種類, 渡す相手(pick 相棒・j1 1体目の仲間・無ければ得意な子から), 時(before 山場の前・after 勝った後)]
const BEAT_QUEST_ARM_GIFTS = Object.freeze({
  1: [['spear', 'pick', 'before']], 2: [['bell', 'j1', 'before']], 3: [['axe', '', 'before'], ['greatsword', '', 'after']], 4: [['fan', '', 'before']], 5: [['gauntlet', '', 'before']],
  6: [['sword', '', 'before'], ['katana', '', 'before']], 7: [['flute', '', 'before']], 8: [['hammer', '', 'before']], 9: [['whip', '', 'before']], 10: [['scythe', '', 'before']],
});
const beatQuestArmGiftId = (no, form) => `${no}:${form}`;
const beatQuestArmGiftsOf = (no, when = '') => (Object.hasOwn(BEAT_QUEST_ARM_GIFTS, no) ? BEAT_QUEST_ARM_GIFTS[no] : []).filter((g) => !when || g[2] === when);
const beatQuestArmGiftLeft = (arms, no, when = '') => beatQuestArmGiftsOf(no, when).filter(([form]) => !arms.gifts.includes(beatQuestArmGiftId(no, form)));
// 渡した後の { arms, armWield }。渡す物が無い・書けない・入らない時は null。reach … 着いている話(開いている枠の数)
const beatQuestArmGiftGive = (s, list, reach) => {
  if (!s || !s.armOk || !list.length) return null;
  let arms = s.arms, wield = s.armWield, done = false;
  const team = beatQuestFieldParty(s.party, s.starter).members, mates = s.starter ? beatQuestStarterMatesOf(s.starter.pick) : [], slots = beatQuestArmSlotsAt(reach);
  for (const [no, [form, who]] of list) {
    const id = beatQuestArmGiftId(no, form), uid = `gift-${no}-${form}`; if (arms.gifts.includes(id)) continue;
    // 印だけが読めなくなっていても、同じ1本を2回は渡さない
    if (arms.items.some((w) => w.uid === uid) || arms.keep.some((w) => w.uid === uid)) { arms = { ...arms, gifts: [...arms.gifts, id] }; done = true; continue; }
    if (arms.items.length >= BEAT_QUEST_WEAPON_BAG_MAX) continue;
    arms = { ...arms, items: [...arms.items, { uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0, isNew: true }], gifts: [...arms.gifts, id] }; done = true;
    const sp = who === 'pick' ? s.starter && s.starter.pick : who === 'j1' ? mates[0] : '', free = (m) => { const row = Object.hasOwn(wield, beatQuestMemberKey(m)) ? wield[beatQuestMemberKey(m)] : []; for (let k = 0; k < slots; k++) if (!row[k]) return k; return -1; };
    const rank = (m) => (sp && m.sp === sp ? 2 : 0) + (beatQuestWeaponFormsOf(m.sp).includes(form) ? 1 : 0), to = team.filter((m) => free(m) >= 0).sort((a, b) => rank(b) - rank(a) || free(a) - free(b))[0];
    if (to) wield = beatQuestArmEquip(wield, arms, beatQuestMemberKey(to), free(to), uid);
  }
  return done ? { arms, ...(wield !== s.armWield ? { armWield: wield } : {}) } : null;
};
// 話 no の武器を渡す。書けたら true
const beatQuestArmGiftTake = (no, when) => BEAT_QUEST_STORE.update((s) => beatQuestArmGiftGive(s, beatQuestArmGiftLeft(s.arms, no, when).map((g) => [no, g]), Math.max(no, beatQuestArmReachNow)));
// あとで渡す分: 終えた話のうち、まだ渡していない武器をまとめて。戦いの途中では渡さない(戦いの中の技が変わらないように)
//   now … 今勝った話。勝った後に渡す武器が入ったら、終わりのお話の頭に場面を足す(beatQuestLiveStoryOf)
const beatQuestArmGiftFresh = new Set();
const beatQuestArmGiftLate = async (story, now = 0) => {
  const cleared = (story && story.cleared) || []; if (!cleared.length) return false;
  const due = now ? beatQuestArmGiftLeft(BEAT_QUEST_STORE.get().arms, now, 'after') : []; beatQuestArmGiftFresh.clear();
  const ok = await BEAT_QUEST_STORE.update((s) => (s.battle && !s.battle.over ? null : beatQuestArmGiftGive(s, cleared.flatMap((no) => beatQuestArmGiftLeft(s.arms, no).map((g) => [no, g])), beatQuestArmReach(story))));
  if (ok && due.length && !beatQuestArmGiftLeft(BEAT_QUEST_STORE.get().arms, now, 'after').length) beatQuestArmGiftFresh.add(now);
  return ok;
};
// 次の敵が山場で、まだ受け取っていない武器がある時だけ、その話の番号
const beatQuestArmGiftDue = (s) => {
  const run = s && s.battle && s.battle.run; if (!run || !run.story || run.nextPhase || run.step + 1 !== run.foes.length - 1 || !s.armOk) return 0;
  return s.arms.items.length < BEAT_QUEST_WEAPON_BAG_MAX && beatQuestArmGiftLeft(s.arms, run.story, 'before').length ? run.story : 0;
};
// 「立ち向かう」: 受け取る武器があれば、場面 → 渡す → 次の戦い。書けなくても戦いへ進む
let beatQuestArmGiftBusy = false;
const beatQuestRunGo = () => {
  const no = beatQuestArmGiftDue(BEAT_QUEST_STORE.get()), at = no ? beatQuestStoryAt(no) : null;
  if (!at) { void beatQuestRunAdvance(); return; }
  if (beatQuestArmGiftBusy) return; beatQuestArmGiftBusy = true;
  beatQuestPlayStory(`bq_ch${at.ch.chapter}_ep${at.ep.no}_gift`, () => { void beatQuestArmGiftTake(no, 'before').catch(() => false).then(() => beatQuestRunAdvance()).finally(() => { beatQuestArmGiftBusy = false; }); });
};

// 台詞。[話す人, 表情, 文, 地の文] / ['', '', '', 知らせ]
const BEAT_QUEST_ARM_GIFT_LINES = Object.freeze({
  1: [
    ['mua', 'excited', 'ねえ、これ借りちゃお！ お城のだし、王様のお願いだし♪', '地下のすみに、古い槍が1本。ほこりをかぶって立てかけてある'],
    ['takt', 'normal', '……ずいぶん長いあいだ、だれも手に取らなかったようですね', 'みゅあが、ふっとほこりを吹いた'],
    ['mua', 'happy', 'ぢゃあ今日から、{pick}の相棒ってことで✨', ''],
    ['takt', 'normal', 'あのハムさん、食べているあいだは隙だらけです。いちばんに飛びこんで、突いてください', ''],
    ['', '', '', '槍を手に入れた。{pick}の技が1つ増えた！'],
  ],
  2: [
    ['mochimaru', 'normal', 'みゅあ。これ、{j1}に持っててほしいっちー', 'もちまるが、首に下げた店の鈴をはずした'],
    ['mua', 'surprise', 'え、いいの？ お店の大事な鈴ぢゃん', ''],
    ['mochimaru', 'happy', '鳴らなくても、揺れるとちょっと元気になるっちー。ずっと一緒にいたから、わかるっちー', ''],
    ['takt', 'normal', 'あの親分さん、いらいらするほど大きくなるようです。長引く前に、先に鈴を揺らしておきましょう', ''],
    ['mua', 'happy', '……ほんとだ。ありがと、もちまる', '{j1}が鈴を揺らした。音はしないのに、みんなの肩の力が、ふっと抜けた'],
    ['', '', '', '鈴を手に入れた。{j1}の技が1つ増えた！'],
  ],
  3: [
    ['npc_chief', 'normal', '祭りのまきを割る斧じゃ。今年は、割っても焚く祭りが無いかもしれんでのう', '村長が、使いこんだ斧を両手で差し出した'],
    ['mua', 'excited', '……あるよ。ぜったい、お祭りやろ！', ''],
    ['npc_chief', 'happy', 'ほっほ。なら、返すのは祭りの日でよい', ''],
    ['kiki', 'normal', '手下さんたちは、葉っぱをぎゅっと閉じて身を守りまつ。まきと同じで、まず割れ目を入れるんでつね', ''],
    ['', '', '', '斧を手に入れた。技が1つ増えた！'],
  ],
  '3after': [
    ['npc_chief', 'happy', '飾りじゃと思うておったが、おぬしらなら振れるかもしれん', '村長が、祭りのやぐらに飾ってあった大きな剣を下ろしてきた'],
    ['mua', 'surprise', 'でっか！？ これ、斧で割れ目入れてからドーンってやつぢゃん！！', ''],
    ['', '', '', '大剣を手に入れた！'],
  ],
  4: [
    ['kiki', 'normal', '粉ひきさんからの預かりものでつ。風車が止まってから、これで粉を飛ばしていたそうでつ', 'ききが、背中ほどもある大きな扇を引きずってきた'],
    ['mua', 'surprise', '手で！？ 毎日！？ ……腕、ぱんぱんになっちゃうよ', ''],
    ['kiki', 'normal', '「風車が回るなら、もう使わなくてすむ。だから持っていって」と言っていまつた', ''],
    ['takt', 'normal', 'ロンドさんは、追いつめられるほど必死に羽ばたくはずです。風が2度来ても、扇があおぎ返してくれますよ', ''],
    ['', '', '', '扇を手に入れた。技が1つ増えた！ サブ武器の枠が1つ開いた'],
  ],
  5: [
    ['mua', 'surprise', 'もう友だちな気がしてきたｗ ……あれ？ この子、かっこいい手袋してない？', '4回目。同じかかしが、同じ顔で立っている'],
    ['kiki', 'normal', 'かたくて丈夫な、手甲でつね。鳥から麦を守る、お仕事の道具でつ', ''],
    ['takt', 'normal', '迷路の主は、弱った子ばかりをじっと見る目をしています。だれかが前に立てれば、あるいは', ''],
    ['mua', 'excited', 'かかしさん、ちょっと貸して！ 守るの、手伝ってもらお♪', ''],
    ['kiki', 'normal', '「かかしさんに、借りました」……書いておきまつ。返す日も、書けるようにしておきまつね', ''],
    ['', '', '', '手甲を手に入れた。技が1つ増えた！'],
  ],
  6: [
    ['kiki', 'normal', '去年のお祭りの、剣の舞で使った2本でつ', '記録所の棚の奥から、布にくるんだ包みが2つ出てきた'],
    ['mua', 'surprise', '大事なものぢゃん。使っちゃっていいの？', ''],
    ['kiki', 'troubled', '舞う人も、音が消えてからお休みでつ。……しまっておくと、書いてあるだけの物になってしまいまつから', ''],
    ['kiki', 'normal', '剣は、みんなの元気を長く続かせる舞。刀は、もらった元気をぜんぶ一振りにのせる舞でつ', ''],
    ['takt', 'normal', '相手は、こちらの元気を抱えて持っていくようです。取られる前に、刀で使い切るのがよさそうですね', ''],
    ['', '', '', '剣と刀を手に入れた。技が2つ増えた！ サブ武器の枠が1つ開いた'],
  ],
  7: [
    ['mua', 'troubled', '……笛だ。歌が消えた日に、だれかが置いてっちゃったのかな', '洞くつの途中。岩のくぼみに、小さな笛が落ちていた'],
    ['kiki', 'surprise', '音は出ませんね。でも、息はちゃんと通りまつ', 'ききが吹いてみる。すう、と息の音だけがした'],
    ['mua', 'normal', 'ぢゃあ、まだ壊れてないんだ。……持ち主に会えるまで、あたしたちで預かっとこ', 'みゅあは、笛の砂を袖でぬぐった'],
    ['takt', 'normal', 'この奥では、強く叩いた音ほど、強く返ってきます。笛で息をととのえながら進みましょう', ''],
    ['', '', '', '笛を手に入れた。技が1つ増えた！'],
  ],
  8: [
    ['mua', 'troubled', '……ほんとに動かない？ ほんとに？', '動かなかったほうの箱。みゅあは、つま先でつんつんしてから開けた'],
    ['kiki', 'surprise', '荷札がありまつ。「大太鼓のばち(大)。配るのは、歌がそろってから」', '中から、楽団の印がついた大きな槌が出てきた'],
    ['mua', 'troubled', '楽団なのに、ばちも配ってもらえなかったんだ……。あの下っぱくん、ちょっとかわいそうかも', ''],
    ['takt', 'normal', '上から、ごうごうと吸いこむ音がします。隊長が歌を吸いきる前に、その槌で箱ごと揺らしてやりましょう', ''],
    ['', '', '', '大槌を手に入れた。技が1つ増えた！ サブ武器の枠が1つ開いた'],
  ],
  9: [
    ['npc_chief', 'happy', '黒羽さん。パンを半分にしようとしたおわびに、何か出してくれてもよいのじゃぞ', ''],
    ['kuroba', 'normal', '……ふん。興行の道具だ。使い終わったら返したまえ。貸し賃は、まあ、取らん', '黒羽は、懐中時計のふたを何度か開け閉めしてから、丸めた鞭を差し出した'],
    ['mua', 'surprise', 'え、やさしいぢゃん！？ｗ', ''],
    ['kuroba', 'normal', '時は金なり、だ。早く始めたまえ', ''],
    ['atsu', 'excited', 'あの力自慢、みんなの声援でどんどん強くなるんだよね笑 音が出なくても、手を振られるとやる気出ちゃうタイプ笑', ''],
    ['takt', 'normal', 'では、のせられる前に鞭でぴしりと。勢いを、いちど切ってしまいましょう', ''],
    ['', '', '', '鞭を手に入れた。技が1つ増えた！'],
  ],
  10: [
    ['npc_chief', 'normal', '収穫祭のいちばん最初に、麦を刈る鎌じゃ', '村の人たちが、大岩のふもとまで見送りに来ていた。村長の手に、よく研いだ鎌がある'],
    ['mua', 'surprise', 'それ、今日使うやつぢゃん！ お祭り、今日だよ！？', ''],
    ['npc_chief', 'normal', 'だから、おぬしらに頼むのじゃ。最初のひと刈りを、預けたぞ', ''],
    ['kiki', 'happy', '斧で割れ目を入れて、大槌でお腹の太鼓を止めて……ここまで借りたもの、ぜんぶ使いまつ♪', ''],
    ['mua', 'normal', '……うん。行こ、{name}。みんなの分も、鳴らしてこよ！', 'みゅあは、鳴らない空を見上げて、ふうっと息を吐いた'],
    ['', '', '', '鎌を手に入れた。技が1つ増えた！'],
  ],
});
const beatQuestArmGiftScript = (no, when = 'before') => {
  const key = when === 'after' ? `${no}after` : no, rows = Object.hasOwn(BEAT_QUEST_ARM_GIFT_LINES, key) ? BEAT_QUEST_ARM_GIFT_LINES[key] : [];
  return beatQuestStarterApply(rows.map(([who, e, t, fx]) => (who ? { who, e, t, ...(fx ? { fxText: fx, holdMs: 2000 } : {}) } : { band: true, fxText: fx, holdMs: 2000 })));
};
