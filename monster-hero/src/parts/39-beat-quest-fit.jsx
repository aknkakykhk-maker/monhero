// ==================== ビートクエスト: 長い名前と小さい画面 ====================
// 付けた名前は12字まで・Lv は2けた・技の名前は9字まである。4つの大きさ(横844×390・横568×320・縦390×844・縦320×568)で、
// 名前を「…」で切らず、札を味方と敵の顔に重ねないための決まりをまとめた。戦いは BQ_FIT_CSS、装備は BQG_FIT_CSS。
// 名前の字の幅(半角は 0.6)を --n で渡す。6字を超える名前は、同じ高さの中に2行で出す(.ln)
const beatQuestNmFit = (name) => {
  const n = Array.from(String(name || '')).reduce((a, ch) => a + (ch.charCodeAt(0) < 256 ? 0.6 : 1), 0);
  return { className: n > 6.1 ? 'nmf ln' : 'nmf', style: { '--n': Math.max(1, n), '--h': Math.max(1, Math.ceil(n / 2)) } };
};
// 技と EX の名前を折ってよい所。かな文字だけの名前は言葉の切れ目を道具が見つけられないので、頭の言葉と終わりの言葉をここに並べる(どちらにも無い名前は jaWrap のまま)
const BEAT_QUEST_NM_HEAD = /^(サイコ|トリック|スイーツ|ミルフィー|クリスマス|オフリィ|しっぽ|超ローリン|ローリン|超モッチ砲|ドラゴン|オン・|ソード・|村はずれ|ベロ|超針|[^の]{2,4}の)(?=.{2})/;
const BEAT_QUEST_NM_TAIL = /^(.{2,}?)((?:クロス|コズミック)?(?:レイ|バン)|ビーム.?|キャノン|ライン|かぎづめ|クロウ|ウェーブ|フレア|タイフーン|ブレイク|ノヴァ|ゼロ|もんた|スラント|ナックル|アタック|ハエタタキ|ライトニング|ニング|レイド|サンダー|クラウド|スラップ|キック|キッス|コズミック|ライライ|はり手|おれこみ|ゲート|ブースト|ネーション|キネシス|インパクト)$/;
// 名前を2行にする時の切れ目(1つだけ)。狭い枠で「ぺしゃんこプレ/ス」のように字の途中で折れないようにする(社長 2026-12-30)
//   の・で・に・を・と の後ろ > カタカナの頭 > ひらがなから漢字へ替わる所。両方の長さが近い所を選ぶ。決まりで分けられない名前だけ BQ_NAME_CUT に書く
const BQ_NAME_CUT = Object.freeze(['のびのび|剣舞', 'よーい|どん', '口笛|さんぽ', 'ラブ|インパクト', 'やすらぐ|まなざし', 'どすんと|しっぽ', 'とろんと|ひと眠り', '真っ向|受け', '二の足|狩り', '走馬灯|一閃', '城門|くだき', '鼻先|ちくり', 'にらみ|つける', '耳もとで|ひそひそ', 'ふくらむ|おなか', 'やれば|できる', 'まかせて|おけ', 'あっち|向いてほい', 'ひび割れ|おかき', 'かけぬけ|斬り', 'すれちがい|斬り', 'しつこい|お誘い', '何でも|お見通し', '音はずれの|愛情', '泣きっ面に|針', 'その気に|させる', '尾を振って|指揮', '終わらない|狩場', '抜けられない|夢', '月に届ける|声', '逃がさぬ|追跡', '戻ってくる|帯', '交差する|爪痕', 'どすこい|モッチ', '出会い頭の|一突き', 'こだまする|歌', '切れない|もちの糸', '天を貫く|神槍', '虹を架ける|弓', '朝を告げる|聖剣', '朝を鳴らす|大槌', 'とんがり|舌突き', 'きりもち|一閃', 'きこり頭の|斧', 'まばたき|禁止令', '輪投げ|あそび', 'もちこね|打ち', '目くばせ|合図', '花道|パレード', 'ライジング|ブースト', '瞬間移動|熱視線']);
const BQ_NAME_KNOWN = new Map(BQ_NAME_CUT.map((x) => [x.replace('|', ''), x.indexOf('|')]));
const beatQuestNameCut = (() => { const hira = /[ぁ-ゖ]/, kata = /[ァ-ヶー]/, kanji = /[一-龯々]/, seen = new Map();
  return (name) => { if (seen.has(name)) return seen.get(name); const n = name.length; let at = BQ_NAME_KNOWN.get(name) || 0, best = -99;
    if (!at && n >= 5) for (let i = 2; i < n; i++) { const a = name[i - 1], b = name[i]; if (/[ぁぃぅぇぉっゃゅょァィゥェォッャュョー、。・）」]/.test(b)) continue;
      const p = a === 'の' && i > 2 ? 9 : /[でにをと]/.test(a) && kanji.test(name[i - 2] || '') === false && i > 2 && !hira.test(b) ? 6 : /[でを]/.test(a) && i > 2 ? 6 : kata.test(b) && !kata.test(a) ? 7 : hira.test(a) && kanji.test(b) ? 6 : kata.test(a) && !kata.test(b) ? 5 : 0;
      if (!p) continue; const v = p - Math.abs(i - n / 2) * 0.9 - (n - i < 2 ? 1 : 0); if (v > best) { best = v; at = i; } }
    if (seen.size > 2000) seen.clear(); seen.set(name, at); return at; }; })();
// 名前だけでなく「エピック 城門番の槍 +5」のような並びも、空白ごとに分けて渡せる
const beatQuestNmCut = (name) => {
  const s = String(name || '');
  if (/\s/.test(s)) return s.split(/(\s+)/).map((x, i) => (i % 2 ? x : <React.Fragment key={i}>{x ? beatQuestNmCut(x) : null}</React.Fragment>));
  const c = beatQuestNameCut(s); if (c && BQ_NAME_KNOWN.has(s)) return <>{s.slice(0, c)}<wbr />{s.slice(c)}</>;
  const h = BEAT_QUEST_NM_HEAD.exec(s), t = h || Array.from(s).length < 5 ? null : BEAT_QUEST_NM_TAIL.exec(s), a = h ? h[0].length : t ? t[1].length : c;
  return a ? <>{s.slice(0, a)}<wbr />{s.slice(a)}</> : jaWrap(name);
};
// 効き目の文(「クリティカルのダメージ1.4倍」)。数と単位は折らない枠で包み、ほかは言葉の切れ目で折る(「1.／4倍」と小数点で折れていた・2026-12-29)
const beatQuestFxCut = (text) => (typeof text !== 'string' ? text : text.split(/([一-龯]{0,2}[+＋−-]?\d[\d.,]*[%％倍回個秒]?)/).map((t, i) => (!t ? null : i % 2 ? <React.Fragment key={i}><wbr /><span style={{ whiteSpace: 'nowrap' }}>{t}</span></React.Fragment> : <React.Fragment key={i}>{jaWrap(t)}</React.Fragment>)));
// 送れる欄に「まだ下がある」印(data-more)を付ける ref。中身が替わった時も測り直す。印の見た目は BQG_FIT_CSS
const beatQuestMoreRef = (el) => {
  if (!el || el.__bqMore) return;
  const see = () => { const more = el.scrollHeight - el.clientHeight - el.scrollTop > 6; if (more !== el.hasAttribute('data-more')) el.toggleAttribute('data-more', more); };
  el.__bqMore = see; el.addEventListener('scroll', see, { passive: true });
  // 枠の大きさは同じで、中の段だけ背が変わる事もある(絵が遅れて入る・向きで段の高さが変わる)ので、段も見る
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(see) : null, kids = () => { if (ro) for (const c of el.children) ro.observe(c); };
  if (ro) ro.observe(el); kids();
  if (typeof MutationObserver === 'function') new MutationObserver(() => { kids(); see(); }).observe(el, { childList: true, subtree: true, characterData: true });
  requestAnimationFrame(see);
};
const BQ_FIT_CSS = `
/* 技名は残り幅から字の大きさを決めている。決めた後で端末がさらに拡大すると右のランクに重なる。
   小さい戦場の決定欄と予測の数字も、枠が狭いときだけ元の寸法を使う。説明や仲間の名前の拡大は残す。 */
.bqv-camp .bqp-main .bqv-tech b em .fit,.bqv-camp .bqp-main .bqgo small{-webkit-text-size-adjust:100%;text-size-adjust:100%}
@container bqcamp (max-width:440px) and (max-height:745px){
 /* ライフとガッツが同じ15pxの行に並ぶ。数字の下をゲージで隠さない。 */
 .bqv-camp .bqp-main:not(.bqp-wide) .bqp-mem>.lf b{font-size:16px;line-height:15px}
 .bqv-camp .bqp-main:not(.bqp-wide) :is(.bqq-auto,.bqv-tech.rest,.bqgo b,.bqp-mem>.lf,.bqp-mem>.gt){-webkit-text-size-adjust:100%;text-size-adjust:100%}
}
.bqv-camp .bqp-wide :is(.bqv-tech.rest,.bqgo[data-beat-quest-rest] b){-webkit-text-size-adjust:100%;text-size-adjust:100%}
@container bqpf (max-width:370px){
 .bqp-plate .hpn,.bqp-wide .bqp-next{-webkit-text-size-adjust:100%;text-size-adjust:100%}
}
/* 通常とクリティカルを横に並べる札の幅は、戦場の幅の縦62%・横46%まで。 */
@container bqpf (max-width:385px){
 .bqp-pred.bqd-tag{-webkit-text-size-adjust:100%;text-size-adjust:100%}
}
@container bqpf (max-width:480px){
 .bqp-wide .bqp-pred{-webkit-text-size-adjust:100%;text-size-adjust:100%}
}
/* 味方の札の名前: 属性の印と Lv の残りの幅に、字の大きさを合わせる。長い名前は2行 */
.bqp-mem .nm{container-type:inline-size;--r:50px}
.bqp-mem .nm b.nmf{font-size:clamp(10px,calc((100cqw - var(--r))/var(--n)),13px);letter-spacing:-.02em}
/* 端末で字を大きくした時、3体の短い名前まで「モッ…」になる。入りきらない時だけ Lv を次の行へ。長い名前は下の2行のまま */
.bqp-mem .nm:has(>b.nmf:not(.ln)){flex-wrap:wrap;row-gap:0}
.bqp-mem .nm b.nmf:not(.ln){white-space:normal;overflow-wrap:anywhere;text-wrap:balance}
.bqp-mem .nm b.nmf.ln{flex:1 1 0;white-space:normal;word-break:break-all;text-overflow:clip;overflow:visible;font-size:clamp(10px,calc((100cqw - var(--r))/var(--h)),10.5px);line-height:1.1;letter-spacing:-.08em;text-wrap:balance}
.bqp-party:has(.nmf.ln) .bqp-mem{padding-top:4px}.bqp-party:has(.nmf.ln) .bqp-mem .nm{min-height:23px;margin-bottom:1px} /* 2行の名前が1体でもいたら、3体とも名前の段を高くして、数字の段をそろえる */
@container bqcamp (max-width:700px) and (min-aspect-ratio:1/1){.bqp-mem .nm{--r:41px;gap:2px}.bqp-mem .nm small{font-size:9px;letter-spacing:-.05em}.bqv-camp .bqp-mem .nm svg{width:15px;height:15px}}
@container bqcamp (max-width:360px){.bqp-mem .nm{--r:22px}}
/* 行動の欄の見出し: 右のボタンの下へもぐらせない。入らない時は「名前の」と「行動」の間で折る */
.bqv-camp .bqv-panel .bqv-noted-head:has(.bqq-kn)>div:first-child:not(.bqq-kn){container-type:inline-size}
.bqv-camp .bqv-panel .bqv-noted-head h3:has(>.nmf){display:flex;flex-wrap:wrap;overflow:visible;white-space:normal;line-height:1.12;font-size:16px}
.bqv-noted-head h3 .nmf i{font-style:normal}.bqv-noted-head h3>.nmf{white-space:nowrap;font-size:clamp(10px,calc((100cqw - 9px)/var(--n)),16px);letter-spacing:-.02em}
.bqv-noted-head h3>.nmf+span{white-space:nowrap;font-size:clamp(11px,14cqw,16px)}
.bqv-noted-head h3>.nmf.ln{white-space:normal;text-wrap:balance;word-break:break-all;font-size:clamp(10px,calc((100cqw - 9px)/var(--h)),13px)}
.bqv-original-foe-head h3 .bqv-original-actor{overflow:visible;white-space:nowrap;font-size:clamp(10px,calc((100cqw - 9px)/var(--n)),1em)}
@container (max-width:110px){.bqv-noted-head h3>.nmf.ln i,.bqv-noted-head h3>.nmf.ln+span{display:none}.bqv-original-foe-head h3 .bqv-original-actor{display:none}.bqv-original-foe-head h3 .bqv-original-move{flex:0 1 auto;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;font-size:11px;line-height:1.15;letter-spacing:-.04em}} /* 敵の名前は上の帯に出ている。狭い時は技の名前だけを読める字で */
/* 防ぐ番の仲間の技: 名前が長くても、ガッツの数は必ず出す */
.bqv-camp .bqp-main .bqv-tech small.by{display:flex;min-width:0}.bqv-tech small.by span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bqv-tech small.by em{flex:none;font-style:normal}
/* EXを撃つ: 見出しを切らず、説明を右で折る */
.bqv-camp .bqx-p .head.bqv-noted-head{grid-template-columns:auto minmax(0,1fr);gap:8px}.bqv-camp .bqx-p .bqv-noted-head h3{white-space:nowrap;overflow:visible}.bqv-camp .bqx-p .bqv-noted-head small{padding-right:10px;text-align:right;line-height:1.25;white-space:normal;text-wrap:balance;word-break:auto-phrase}
/* 技の場面の左上の札: 「名前の」と「技名」の間で折り、技の名前を切らない(横と敵の番は前からこの形) */
.mhqs.bqp .band{align-items:center}.mhqs.bqp .band em{white-space:normal;overflow:visible;text-overflow:clip;word-break:keep-all;overflow-wrap:anywhere;line-height:1.15}
@container bqps (max-aspect-ratio:1/1){.mhqs.bqp .band{padding-block:4px}}@container bqps (max-width:360px){.mhqs.bqp .band em{font-size:14px}} /* 縦は2行でも、下の敵の名前に掛けない */
`;
// 装備: 枠の下の名前・見比べの表・送れる印
const BQG_FIT_CSS = `
.mhqg-slots figure .pv{word-break:keep-all;overflow-wrap:anywhere}
.mhqg .mhqg-slots.arms p{height:auto;min-height:14px;line-height:14px;letter-spacing:-.06em;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}
.mhqg-who b.nmf{display:block;font-weight:900;overflow:hidden;text-overflow:ellipsis}.mhqg-who button:has(b.ln)>span{flex:1}.mhqg-who b.nmf.ln{white-space:normal;word-break:break-all;overflow:visible;font-size:10px;line-height:1.1;letter-spacing:-.06em}.mhqg .mhqg-who button:has(b.ln) :is(img,canvas){width:26px;height:26px}
@media(max-width:340px){.mhqg .mhqg-who button:has(b.ln){padding-inline:2px;gap:1px}.mhqg .mhqg-who b.nmf.ln{letter-spacing:-.08em}.mhqg .mhqg-who button:has(b.ln) :is(img,canvas){width:22px;height:22px}}
.mhqg-hero .see .lamp:has(.nmf.ln){display:inline-flex;align-items:center}.mhqg-hero .see .lamp:has(.nmf.ln) i{flex:none}.mhqg-hero .see .lamp .nmf.ln{white-space:normal;word-break:break-all;overflow:visible;font-size:10px;line-height:1.1;letter-spacing:-.06em;text-align:left}
.mhqg-story-diff>div{align-content:start}
.mhqg-compare{position:relative}.mhqg-compare>.mhqg-compare-actions{position:relative}
.mhqg-compare>.mhqg-compare-scroll[data-more]{-webkit-mask-image:linear-gradient(#000 calc(100% - 30px),#0004);mask-image:linear-gradient(#000 calc(100% - 30px),#0004)}
.mhqg-compare>.mhqg-compare-scroll[data-more]+.mhqg-compare-actions::before{content:'▼ 下に続き';position:absolute;z-index:2;left:50%;bottom:calc(100% + 1px);transform:translateX(-50%);padding:0 10px;background:#44392b;color:#fff0ce;font-size:11px;font-weight:900;line-height:18px;white-space:nowrap;pointer-events:none}`;
// 横の見比べ: 表の行を詰めて、特殊効果まで見せる
const BQG_FIT_WIDE_CSS = `
.mhqg .mhqg-compare .mhqg-compare-table.mhqg-compare-table :is(th,td){padding-block:1px}
.mhqg .mhqg-compare .mhqg-compare-table thead th :is(small,strong){display:inline;font-size:12px;letter-spacing:-.05em}.mhqg .mhqg-compare .mhqg-compare-table thead th small{margin-right:4px;color:#e2cda5}
.mhqg .mhqg-compare>.tools{padding-top:2px}`;
