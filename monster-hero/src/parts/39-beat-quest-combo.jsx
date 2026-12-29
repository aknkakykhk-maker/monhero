// ── ビートクエストの合体技(社長 12/24・台帳 r1223-270〜298・設計 docs/progress/beat-quest-mitra-2026-12-24/COMBOS.md) ──
// 満タンの子を2〜3体選んで EX を同時に撃つ時、組が下の表にあれば合体技になる。それぞれの EX が出た上に、合体技の分が足される。表に無い組は、EX が順に出るだけ。
// ★ 組と名前は、この表の1か所だけに書く(直しは、この行だけを直せば変わる)。効果の説明文は、効果の数字から beatQuestComboSay が作る。
// ★ 1つ目の印(d01・t01)は保存に残る。名前や組を変えても、印は変えない・使い回さない。
// 組と名前は社長が決めた(r1223-299「これでいい」。t01 雷桜三連撃 = らいおうさんれんげき・r1226-350)。
// 並び: [印, 組, 名前, ヒント, 関係, 効果の部品(39-beat-quest-ex.jsx と同じ。we は合体した子), 種類]
// 種類(r1223-333・334): atk 攻め(効果のほとんどがダメージ)/ mix 合わせ(ダメージと守り・回復・足止め)/ aid サポート(撃った時のダメージは0。その子たちの EX の一撃も出さず、その分、効果が大きい)
const BEAT_QUEST_COMBOS = Object.freeze([
  ['d01', 'Mocchi Tiger', 'もちのり雷特急', 'せなかに乗せて、走りだす', '相棒', [['hit', 42], ['bolt', 'we', 0.6, 1, 3]], 'atk'],
  ['d02', 'Mocchi Suezo', 'ベロもちパチンコ', 'のびる舌と、よくはずむ体', '特訓なかま', [['stop'], ['hit', 62], ['guts', 'we', 100]], 'mix'],
  ['d03', 'Mocchi Golem', 'ぺったん大鉄槌', 'つけばつくほど、よくのびる', '兄と弟分', [['hit', 62, '', 3]], 'atk'],
  ['d04', 'Mocchi Ham', 'もちクッション返し', 'ぽよんと受けて、どすん', '先生と生徒', [['wall', 0.5], ['counter', 40, 1]], 'mix'],
  ['d05', 'Tiger Suezo', 'ビビりとビリビリ', '目が合った所に、雷が落ちる', '口だけと本気', [['stop'], ['hit', 45, '', 3], ['foeTaken', 0.5, 3]], 'mix'],
  ['d06', 'Suezo Golem', '目星くだき', '高い高い所から、にらむ', '旅の道づれ', [['hit', 52], ['foeTaken', 0.45, 3]], 'atk'],
  ['d07', 'Suezo Ham', '逃げるが勝ちパンチ', '逃げた、と見せかけて', '悪だくみなかま', [['dodge', 'we', 1], ['hit', 30, 'crit']], 'mix'],
  ['d08', 'Golem Tiger', 'カチコチ大粉砕', '凍らせたら、あとは力まかせ', '力と速さ', [['stop'], ['foeTaken', 0.5, 1], ['hit', 40]], 'mix'],
  ['d09', 'Golem Ham', 'せーので大一番', 'こわい時は、声をかけて', 'はげまし', [['unbare'], ['hit', 40], ['counter', 30, 1]], 'mix'],
  ['d10', 'Tiger Ham', '犬猿の仲', 'いがみ合うほど、息が合う', '張り合いなかま', [['hit', 45, '', 10], ['relay', 0.4, 3]], 'atk'],
  ['d11', 'Pixie Mia', '今日だけデュエット', '今日だけなら、歌ってもいい', 'すなおになれない', [['hit', 42], ['stage', 14, 3]], 'atk'],
  ['d12', 'Pixie Kuromy', '主役はどっち', '主役のいすは、1つだけ', 'ゆずれない2体', [['hit', 44, 'crit', 2]], 'atk'],
  ['d13', 'Mia Dreamy', '早縫い・雲ごろも', '針と糸で、にあう一着', '仕立て屋とモデル', [['shield', 'all', 0.45], ['atk', 'all', 0.35, 3], ['gutsRegen', 'all', 12, 3]], 'aid'],
  ['d14', 'KenshiMocchi Eiki', '二刀、花ふぶき', '二本の剣と、散る花びら', '師弟', [['hit', 50, '', 8], ['dodge', 'we', 1]], 'mix'],
  ['d15', 'KenshiMocchi Mitarashi', '炎のくし団子斬り', '熱いのと、すましたの', '兄弟げんか', [['hit', 40, '', 6], ['foeTaken', 0.25, 3]], 'atk'],
  ['d16', 'Mitarashi MelWhip', 'あまから大合戦', 'あまいか、しょっぱいか', '甘い派と、しょっぱい派', [['hit', 38, '', 2], ['heal', 'all', 0.15], ['guts', 'all', 15]], 'mix'],
  ['d17', 'Ghost Spooky', '世紀の大脱帽', '帽子の中に、だれかいる', '一座のなかま', [['heal', 'all', 0.45], ['foeAtk', 0.45, 4], ['crit', 'all', 60, 4]], 'aid'],
  ['d18', 'Ghost Melody', 'びっくりクッキー', '驚いてくれて、ありがとう', '恩返し', [['heal', 'all', 0.5], ['dodge', 'all', 1], ['guts', 'all', 50], ['atk', 'all', 0.25, 3]], 'aid'],
  ['d19', 'Spooky Plant', '畑の番人', '見はりがいれば、よく育つ', '守る者と育つ者', [['foeAtk', 0.3, 3], ['regen', 'all', 0.15, 3], ['take', 'all', 0.3, 3], ['guts', 'all', 25]], 'aid'],
  ['d20', 'Pandora Illumine', '光が濃くする影', 'どっちの影にも、寄りそって', '護衛と、2つの影', [['hit', 35, '', 2], ['bolt', 'we', 0.5, 2, 3]], 'atk'],
  ['d21', 'Pandora Iblis', '深淵にて語らう二つの罪', '深淵もまた、耳をすます', '分かり合う', [['cost', 'we', 0.1], ['hit', 45], ['heal', 'all', 0.2]], 'mix'],
  ['d22', 'Ark Iblis', '光闇双翼・宿命断罪の刻', '光と闇は、元より一つ', '袂を分けた兄弟', [['free'], ['hit', 40], ['atk', 'we', 0.3, 3], ['take', 'we', 0.2, 3]], 'mix'],
  ['d23', 'Ark Floriel', '白き憧憬よ、我が翼と成れ', '夢に見し姿、今ここに', 'あこがれ', [['hit', 40], ['atk', 'all', 0.3, 3]], 'atk'],
  ['d24', 'Snegurochka Floriel', '凍てし聖夜に咲け、誓いの花', '雪の夜にのみ、花は目醒む', '贈り物', [['guts', 'all', 40], ['bloomUp', 2, 2.4], ['heal', 'all', 0.15]], 'mix'],
  ['d25', 'Snegurochka Undine', '水の手ほどき', '形を変えても、同じ水', '師弟', [['hit', 40], ['stop'], ['heal', 'weak', 0.5]], 'mix'],
  ['d26', 'Undine Yaobikuni', '時のとまる泉', '水面が、ぴたりと止まる', 'いやし', [['stop'], ['heal', 'weak', 1], ['regen', 'all', 0.16, 3], ['shield', 'all', 0.2], ['long', 2]], 'aid'],
  ['d27', 'Yaobikuni Monol', '千年ばなし', '昔話が、終わらない', '古い友', [['stop'], ['gutsRegen', 'all', 20, 4], ['atk', 'all', 0.22, 4], ['long', 3]], 'aid'],
  ['d28', 'Monol Zan', 'とけた封印', '見はりと、見はられた者', '因縁', [['wall', 0.5], ['hit', 35, '', 9]], 'mix'],
  ['d29', 'Zan Eiki', '紅ふたつ', '速すぎて、赤しか見えない', '血のつながり', [['dodge', 'we', 1], ['hit', 42, '', 9], ['counter', 32, 1]], 'mix'],
  ['d30', 'Oboro Plant', '根っこの恩返し', '土の下で、手をつなぐ', '恩返し', [['back', 'all', 0.6, 3], ['atk', 'all', 0.3, 3], ['take', 'all', 0.25, 3]], 'aid'],
  ['d31', 'Oboro Orihime', 'つゆ草の恋歌', '悲しい歌を、明るく歌う', '聞き役', [['back', 'all', 0.8, 4], ['relay', 0.35, 4], ['guts', 'all', 25]], 'aid'],
  ['d32', 'Kyubi Orihime', '狐火の天ノ河', '川をわたる灯り', '橋わたし', [['hit', 28, '', 5], ['relay', 0.25, 3], ['heal', 'we', 0.2]], 'mix'],
  ['d33', 'Kyubi Yggdrasil', '森のかくれ鬼', 'もういいよ、の声がする', '遊びなかま', [['dodge', 'we', 1], ['hit', 48, '', 5]], 'mix'],
  ['d34', 'Yggdrasil MelWhip', '丸のみショートケーキ', '苺をのせたら、できあがり', 'ごちそう係', [['hit', 35], ['take', 'all', 0.45, 3], ['regen', 'all', 0.15, 3]], 'mix'],
  ['d35', 'Melody Kuromy', 'けんかの二重奏', '甘い音と黒い音が、重なる', '喧嘩友だち', [['hit', 35, '', 2], ['atk', 'all', 0.25, 3], ['foeTaken', 0.25, 3]], 'atk'],
  ['d36', 'Illumine Dreamy', '月夜のおまもり人形', '影が守る、ふわふわの相手', '護衛と主', [['shield', 'all', 0.5], ['atk', 'all', 0.45, 4]], 'aid'],
  ['d37', 'KenshiMocchi Illumine', '月下無言', 'だまって、背中を合わせる', '背中合わせ', [['hit', 38, 'crit', 2], ['bolt', 'we', 0.35, 4, 3]], 'atk'],
  ['d38', 'Eiki Yaobikuni', '散らない花見', 'この1枚を、もう少しだけ', '花見の友', [['stop'], ['hit', 48, '', 9], ['foeTaken', 0.2, 3]], 'mix'],
  ['d39', 'Iblis Floriel', '堕ちた翼に捧ぐ白花の祈り', '奈落にも、花は届く', '救い', [['hit', 30], ['heal', 'we', 0.3], ['regen', 'we', 0.1, 3]], 'mix'],
  ['d40', 'Ark Monol', '石板に刻まれし終章を開け', '石は語り、翼は従う', '予言', [['hit', 55], ['take', 'all', 0.35, 3]], 'mix'],
  ['d41', 'Zan Dreamy', '見なかったことに', 'おそろしい腕の、中には', 'ひみつ', [['hit', 52, '', 7], ['shield', 'all', 0.45]], 'mix'],
  ['d42', 'Pandora Snegurochka', 'あけてびっくり箱', '閉じた箱に、リボンをかけて', '贈り物', [['hit', 32], ['heal', 'all', 0.2], ['guts', 'all', 30], ['foeAtk', 0.2, 3]], 'mix'],
  ['d43', 'Ghost Kuromy', 'いたずら大作戦', 'やっていない顔が、2つ', 'いたずらなかま', [['confuse', 4], ['atk', 'all', 0.3, 4], ['foeTaken', 0.25, 4]], 'aid'],
  ['d44', 'Spooky MelWhip', 'お菓子くれなきゃ大目玉', 'くれないなら、こっちから', 'お祭りなかま', [['hit', 45], ['foeTaken', 0.2, 3]], 'atk'],
  ['d45', 'Oboro Yggdrasil', '雨やどりの大樹', '雨がやむまで、そばに', '雨やどり', [['take', 'all', 0.45, 3], ['counter', 55, 1]], 'mix'],
  ['d46', 'Plant Melody', 'クッキー畑', 'まいた種は、あまい味', 'お手伝い', [['heal', 'all', 0.35], ['guts', 'all', 35], ['regen', 'all', 0.08, 3]], 'aid'],
  ['d47', 'Mia Orihime', '星の布、歌の糸', 'おった布に、歌を通して', 'おり手と歌い手', [['atk', 'all', 0.38, 4], ['regen', 'all', 0.15, 4]], 'aid'],
  ['d48', 'Pixie Ghost', 'こわくないもん砲', 'ふるえてなんか、いない', '強がり', [['hit', 34, 'crit'], ['confuse', 2], ['dodge', 'we', 1]], 'mix'],
  ['d49', 'Pixie Zan', 'お嬢さまの用心棒', '指をさせば、斬れている', '用心棒', [['hit', 60, 'crit', 9]], 'atk'],
  ['d50', 'Mitarashi Iblis', '煉獄より来たれ、怒れる竜よ', '煉獄の門が、今開く', 'かんちがい', [['hit', 45], ['atk', 'we', 0.4, 3]], 'atk'],
  ['d51', 'Mitarashi Plant', 'ほくほく焼きいも爆弾', 'あついうちに、めしあがれ', 'たき火なかま', [['hit', 45], ['heal', 'all', 0.2], ['guts', 'all', 15]], 'mix'],
  ['d52', 'Undine Oboro', '朝つゆのしずく', '朝早くの、水やり', '世話やき', [['heal', 'weak', 1], ['back', 'all', 0.8, 3], ['regen', 'all', 0.16, 3], ['guts', 'all', 25]], 'aid'],
  ['d53', 'Undine Eiki', '水鏡の花いかだ', '水にうつる、もう1つの桜', '静かな友', [['hit', 45, '', 6], ['atk', 'we', 0.4, 3]], 'atk'],
  ['d54', 'KenshiMocchi Kyubi', 'どれが本物、千本斬り', '10匹いるけど、斬るのは1匹', 'からかい', [['hit', 42, '', 10], ['confuse', 1]], 'mix'],
  ['d55', 'Kyubi Dreamy', 'もふもふ頂上決戦', 'さわれば、勝ち負けが分かる', 'ふわふわ勝負', [['hit', 60]], 'atk'],
  ['d56', 'Ark Illumine', '光あれ、影よ我に従え', '光あれば、影もまた在り', '主君と影', [['hit', 38, '', 2], ['bolt', 'we', 0.5, 2, 3]], 'atk'],
  ['d57', 'Floriel MelWhip', '聖餐よ、白き甘美に溺れよ', '聖なる白き山を、いただく', 'おやつなかま', [['heal', 'all', 0.7], ['guts', 'all', 60], ['atk', 'all', 0.3, 3]], 'aid'],
  ['d58', 'Pandora Kuromy', '黒いドレスの夜会', '黒いドレスに、白いリボン', 'おしゃれなかま', [['hit', 32, '', 2], ['foeTaken', 0.3, 3], ['foeAtk', 0.25, 3]], 'mix'],
  ['d59', 'Snegurochka Spooky', '雪だるまカカシ', '冬の畑に、立っている', '冬の友', [['stop'], ['hit', 52]], 'mix'],
  ['d60', 'Yaobikuni Yggdrasil', '若木のころから', 'ずいぶん、大きくなって', '見守り', [['regen', 'all', 0.16, 3], ['take', 'all', 0.45, 3], ['long', 2]], 'aid'],
  ['d61', 'Mia Melody', 'ぴったり大合唱', '歌と棒が、合った時', '歌い手と指揮者', [['heal', 'all', 0.25], ['atk', 'all', 0.3, 3], ['gutsRegen', 'all', 15, 3]], 'aid'],
  ['d62', 'Orihime Monol', '星を待つ石', '待つのには、なれている', '待つ者どうし', [['hit', 62]], 'atk'],
  // ── 3体の組 ──
  ['t01', 'Mocchi Tiger Suezo', '雷桜三連撃', 'しびれて、舞って、落ちる', '意地の張り合い', [['hit', 90, '', 3], ['relay', 0.4, 3]], 'atk'],
  ['t02', 'Golem Zan Monol', '背中は石まかせ', '守りを捨てても、背中は安心', '信頼', [['unbare'], ['hit', 75, '', 10], ['take', 'we', 0.5, 1]], 'mix'],
  ['t03', 'Ham Ghost Spooky', '大びっくり返し', '消えた！と思ったら、うしろ', '一座の客人', [['dodge', 'all', 1], ['counter', 65, 1], ['foeTaken', 0.2, 3]], 'mix'],
  ['t04', 'Pixie Mia Pandora', '三人そろって開演', '舞台では、喧嘩も歌になる', '姉妹', [['hit', 75, 'crit'], ['heal', 'all', 0.2], ['stage', 16, 3]], 'mix'],
  ['t05', 'Ark Iblis Floriel', '三界を統べよ、終焉の三翼', '天と奈落と、花畑', '運命', [['free'], ['hit', 70], ['atk', 'we', 0.4, 3], ['take', 'we', 0.3, 3], ['bloomUp', 2, 2]], 'mix'],
  ['t06', 'Undine Yaobikuni Snegurochka', '海が雪になるまで', '水はめぐって、空へのぼる', 'めぐり合わせ', [['stop'], ['heal', 'all', 1], ['foeTaken', 0.6, 2]], 'aid'],
  ['t07', 'Yggdrasil MelWhip Melody', '世界樹のお茶会', 'クッキーに、クリームと木かげ', 'おやつなかま', [['heal', 'all', 1], ['take', 'all', 0.45, 4], ['atk', 'all', 0.45, 4], ['regen', 'all', 0.15, 4]], 'aid'],
  ['t08', 'Yaobikuni Orihime Oboro', '七夕の涙雨', '会えた夜に、降る雨は', '別れを知る者', [['hit', 75, '', 3], ['foeTaken', 0.25, 3], ['back', 'all', 0.8, 3]], 'mix'],
  ['t09', 'Mocchi Mitarashi KenshiMocchi', '三段だんご落とし', 'くしにさしたら、三つの色', '三兄弟', [['hit', 80, '', 3], ['guts', 'all', 100], ['atk', 'we', 0.4, 3]], 'atk'],
  ['t10', 'Ghost Spooky Kyubi', '化かし合い百鬼夜行', '帽子とカカシと、九つの灯り', '化かしなかま', [['foeAtk', 0.45, 4], ['crit', 'all', 60, 4], ['atk', 'all', 0.32, 4]], 'aid'],
  ['t11', 'Illumine Dreamy Kuromy', '夜ふかし三重奏', 'よい顔で、ねむれない', '夜なかま', [['hit', 60, '', 3], ['bolt', 'we', 0.5, 1, 3]], 'atk'],
  ['t12', 'Eiki Plant Oboro', '春の大あらし', '咲いて、芽ぶいて、ぬれて', '春の庭', [['hit', 80, '', 9], ['foeTaken', 0.3, 3]], 'atk'],
  ['t13', 'Golem Undine Snegurochka', '湖のやくそく', '水べで交わした、ひとこと', '約束', [['unbare'], ['heal', 'all', 0.4], ['wall', 0.7], ['counter', 60, 1]], 'mix'],
  ['t14', 'Ham Kyubi Yggdrasil', 'うそつき勝負', 'だまされたのは、だれ?', '好敵手', [['confuse', 1], ['hit', 70], ['foeTaken', 0.2, 3]], 'mix'],
  ['t15', 'Suezo Mia Dreamy', '本日の目玉', '1番前で、まばたき禁止', '応援', [['stage', 18, 3], ['foeAtk', 0.45, 3], ['atk', 'all', 0.45, 3]], 'aid'],
  ['t16', 'Tiger Pixie Zan', 'ツンツン感電注意', 'なでたいなんて、言ってない', 'すなおになれない', [['hit', 70, 'crit'], ['bolt', 'we', 0.6, 1, 3]], 'atk'],
].map(([id, sps, name, hint, tie, parts, kind]) => Object.freeze({ id, kind, sps: Object.freeze(sps.split(' ')), name, hint, tie, parts: Object.freeze(parts.map(Object.freeze)) })));
const BEAT_QUEST_COMBO_KINDS = Object.freeze({ atk: '攻め', mix: '合わせ', aid: 'サポート' });
const beatQuestComboKey = (sps) => sps.slice().sort().join('|');
const BEAT_QUEST_COMBO_BY_KEY = Object.freeze(Object.fromEntries(BEAT_QUEST_COMBOS.map((c) => [beatQuestComboKey(c.sps), c])));
const beatQuestComboGet = (sps) => { const k = beatQuestComboKey(sps); return Object.hasOwn(BEAT_QUEST_COMBO_BY_KEY, k) ? BEAT_QUEST_COMBO_BY_KEY[k] : null; };
// 選んだ順の sp の並びから、起きる合体技を探す。at … 合体する子の、並びの中の場所
//   3体で表に無い時は、中の2体の組(先に選んだ2体を優先)+ 残り1体の EX
const beatQuestComboFind = (sps) => {
  const n = Array.isArray(sps) ? sps.length : 0, tries = n === 3 ? [[0, 1, 2], [0, 1], [0, 2], [1, 2]] : n === 2 ? [[0, 1]] : [];
  for (const at of tries) { const c = beatQuestComboGet(at.map((k) => sps[k])); if (c) return { c, at }; }
  return null;
};
// 効果の説明(部品の数字から作るので、表の数字を変えれば文も変わる)
const beatQuestComboSay = (c) => {
  const pc = (v) => `${Math.round(v * 100)}%`, all = c.sps.length === 3 ? '味方全員' : '2体', who = (w) => (w === 'we' ? all : w === 'weak' ? '1番弱った仲間' : '味方全員'), r = (t) => `(${t}ラウンド)`;
  const say = { hit: (p, x, n) => `${n ? '連続の' : ''}${p >= 50 ? '特大の' : p >= 28 ? '大きな' : ''}一撃${x === 'crit' ? '。必ずクリティカル' : ''}`, guts: (w, v) => `${who(w)}のガッツ${v >= 100 ? 'が満タン' : ` +${v}`}`, heal: (w, v) => `${who(w)}のライフ${v >= 1 ? 'が満タン' : `${pc(v)}回復`}`, shield: (w, v) => `${who(w)}に守り(ライフの${pc(v)}ぶん)`,
    atk: (w, v, t) => `${who(w)}の攻撃 +${pc(v)}${r(t)}`, take: (w, v, t) => `${who(w)}の受けるダメージ −${pc(v)}${r(t)}`, crit: (w, v, t) => `${who(w)}のクリティカル率 +${v}${r(t)}`, regen: (w, v, t) => `${who(w)}が毎ラウンド ライフ${pc(v)}回復${r(t)}`, gutsRegen: (w, v, t) => `${who(w)}が毎ラウンド ガッツ +${v}${r(t)}`, back: (w, v, t) => `${who(w)}の受けたダメージの${pc(v)}がライフに戻る${r(t)}`,
    bolt: (w, v, n, t) => `${who(w)}の技に追い打ち${n > 1 ? `${n}回` : ''}${r(t)}`, dodge: (w) => `${who(w)}が次の攻撃を1回かわす`, counter: () => '敵の攻撃の後に反撃', cost: (w, v) => `${who(w)}のライフを${pc(v)}払う`, long: (v) => `味方の強化を${v}ラウンド延ばす`, stop: () => '敵の次の番を止める', foeTaken: (v, t) => `敵の受けるダメージ +${pc(v)}${r(t)}`, foeAtk: (v, t) => `敵の攻撃 −${pc(v)}${r(t)}`,
    confuse: (t) => (t > 1 ? `敵がまどい、1回おきに空振り${r(t)}` : '敵の次の攻撃を空振りさせる'), stage: (v, t) => `仲間が技を撃つたびに全員のガッツ +${v}${r(t)}`, wall: (v) => `次の敵の攻撃を −${pc(v)}`, relay: (v, t) => `${c.sps.length > 2 ? 'だれかが技を撃つと、ほかの2体' : '片方が技を撃つと、もう片方'}の次の技 +${pc(v)}${r(t)}`, unbare: () => '守りを捨てずに撃てる', free: () => 'ライフを払わずに撃てる', bloomUp: (n) => `花が${n}輪咲いた形で始まる` };
  return c.parts.map(([k, ...a]) => say[k](...a)).join('・');
};

// ── 編み出した合体技と、EX を撃った回数の覚え書き(mh_beat_quest_open_combo_v1) ──
//   { v:1, ex:{ 子のid: 撃った回数 }, found:[印], seen:{ 印: 最後に見た段 }, opened: 一覧を開いた事がある(前の版の記録には無い) }。段は回数から毎回出すので保存しない
//   壊れている・この版より新しい時は locked: 使わず、書き戻さない(前の中身を残す)。知らない子・知らない印・知らない項目は、そのまま持って書き戻す
const BEAT_QUEST_COMBO_KEY = 'mh_beat_quest_open_combo_v1';
const beatQuestComboBox = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const beatQuestNormalizeCombo = (raw) => {
  if (raw === null || raw === undefined) return { v: 1, ex: {}, found: [], seen: {} };
  const good = beatQuestComboBox(raw) && raw.v === 1 && (raw.ex === undefined || beatQuestComboBox(raw.ex)) && (raw.found === undefined || Array.isArray(raw.found)) && (raw.seen === undefined || beatQuestComboBox(raw.seen));
  return good ? { ...raw, ex: { ...raw.ex }, found: [...(raw.found || [])], seen: { ...raw.seen } } : { v: 1, ex: {}, found: [], seen: {}, locked: true };
};
const beatQuestComboForSave = (book) => (!book || book.locked ? null : book); // null の時は書かない
const beatQuestComboNum = (box, id) => (Object.hasOwn(box, id) && Number.isFinite(box[id]) && box[id] > 0 ? Math.floor(box[id]) : 0);
const beatQuestComboFound = (book, id) => book.found.includes(id);
// 撃った後に覚える。log … beatQuestExFire の記録。fresh … 今はじめて編み出したか
const beatQuestComboLearn = (book, st, log) => {
  if (!log || log.k !== 'ex') return { book, fresh: false };
  const ex = { ...book.ex }; for (const x of log.list) { const sp = st.members[x.i].sp; ex[sp] = beatQuestComboNum(ex, sp) + 1; }
  const fresh = !!log.combo && !beatQuestComboFound(book, log.combo);
  return { fresh, book: { ...book, ex, found: fresh ? [...book.found, log.combo] : book.found } };
};
// 見えてくる段(社長 r1223-276 → r1226-331。影の形で答えが分からないように、影はみんな同じ): 0 同じ影だけ / 1 一言のヒント / 2 1体の属性の色 / 3 全員の属性の色 / 4 1体の姿 / 5 全員の姿・名前・効果 / 6 編み出した。数えるのは、その組の子が EX を撃った回数の合計
const BEAT_QUEST_COMBO_STEPS = Object.freeze({ 2: Object.freeze([3, 8, 15, 20, 26]), 3: Object.freeze([5, 12, 22, 30, 39]) });
const beatQuestComboCount = (book, c) => c.sps.reduce((n, sp) => n + beatQuestComboNum(book.ex, sp), 0);
const beatQuestComboStep = (book, c) => (beatQuestComboFound(book, c.id) ? 6 : BEAT_QUEST_COMBO_STEPS[c.sps.length].filter((n) => beatQuestComboCount(book, c) >= n).length);
// 次の段まで、あと何回か(5段目から先は 0)
const beatQuestComboLeft = (book, c) => { const s = beatQuestComboStep(book, c); return s < 5 ? BEAT_QUEST_COMBO_STEPS[c.sps.length][s] - beatQuestComboCount(book, c) : 0; };
// 一覧を見た: 今の段を「見た」にする(「見えてきた」の印を消す)。変わらなければ同じ物を返す
const beatQuestComboSee = (book) => { if (book.locked) return book; const seen = { ...book.seen }; let n = book.opened === true ? 0 : 1; for (const c of BEAT_QUEST_COMBOS) { const s = beatQuestComboStep(book, c); if (s && beatQuestComboNum(seen, c.id) !== s) { seen[c.id] = s; n += 1; } } return n ? { ...book, seen, opened: true } : book; };
// 前に一覧を開いた後で、新しく分かった組(NEW の印)。初めて開いた時は、どれも初めて見るので印を付けない。was … 開いた時の記録、book … 今の記録
const beatQuestComboNews = (was, book, c) => (was.opened === true || Object.keys(was.seen).length > 0) && beatQuestComboStep(book, c) > beatQuestComboNum(was.seen, c.id);
// 撃つ前の合図: まだ編み出していない組がそろっているか
const beatQuestComboSpark = (book, st, list) => { const f = beatQuestComboFind(list.map((i) => st.members[i].sp)); return !!f && !beatQuestComboFound(book, f.c.id); };
