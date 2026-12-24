// 全画面の一新 C組のつづき: 前の見た目が残っていた窓と、字の壁・空の画面(総点検 2026-12-22 の固有技の窓・18位・24位・25位)。素材の部品は 42-refresh-stone.jsx。
// ・技の一覧 = いまの技だけ大きく、ほかの段は1行ずつの石。前の段と同じ説明は、くり返して書かない
// ・文章 = 1文ずつに分け、「」の言葉を金にする。文そのものは変えない
// ・どれも、印(homeRefreshOn)が入の時だけ呼ぶ
const RefreshSkillWindow = ({ mon, isUnique, title, levels, currentLevel = 0, desc = '', masu = null, onClose }) => {
  const base = ALL_PLAYER_MONSTERS[mon.id] || mon;
  const row = (info) => {
    const now = isUnique && info.lvl === currentLevel, locked = isUnique && info.lvl > currentLevel;
    return <li key={info.lvl} data-skill-level={info.lvl} data-state={now ? 'now' : locked ? 'locked' : 'open'}>
      <i className="lv"><small>Lv</small>{info.lvl}</i>
      <span className="tx"><b>{info.name}</b>{now ? <em>現在の技</em> : null}{locked ? <GameMark id="lock" size={13}/> : null}{locked ? <span className="sr-only">未解放</span> : null}</span>
      <span className="nums"><span><small>技威力</small>{info.power}</span><span><small>会心率</small>{info.crit}%</span><span><small>消費ガッツ</small>{info.guts}</span></span>
    </li>;
  };
  return <ModalSheet title={title} label={title} onClose={onClose} zIndex={32000} dataProps={{ 'data-rfc-skills': isUnique ? 'unique' : 'atk' }}>
    <div className="mhrc-skillhead"><RefreshMbStand mon={{ base, masu }}/><p>{isUnique ? helpWrap(desc) : helpWrap('段が上がるほど、威力も消費ガッツも上がります')}</p></div>
    <ol className="mhrc-skills">{levels.map(row)}</ol>
  </ModalSheet>;
};
// 1文ずつに分ける。かっこの中の「。」では切らない
const refreshSentences = (text) => {
  const out = []; let depth = 0, cur = '';
  for (const ch of String(text || '')) {
    cur += ch;
    if (/[（(「『【]/.test(ch)) depth += 1; else if (/[）)」』】]/.test(ch)) depth = Math.max(0, depth - 1);
    if (ch === '。' && depth === 0) { out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};
// 折る所は文の全体で決めてから、「」の言葉に色を付ける。先に「」で切り分けると、つながりが見えず「「ルール」／を押すと」と助詞の手前で折れる(2026-12-23 検査 xmas-text-wrap)
const refreshMarkWords = (text) => {
  const whole = String(text);
  if (typeof xmasNovelWrapPlan !== 'function') return helpWrap(whole);
  const paint = (s, key) => {
    const words = [...s.matchAll(/「[^「」]{1,16}」/g)].map((m) => [m.index, m.index + m[0].length]);
    const cut = (from, to) => { // from〜to の字を、「」の中だけ金にして並べる
      const out = []; let p = from;
      for (const [a, e] of words) { const x = Math.max(p, a), y = Math.min(to, e); if (y <= x) continue; if (x > p) out.push(s.slice(p, x)); out.push(<b key={x} className="mhrc-word">{s.slice(x, y)}</b>); p = y; }
      if (p < to) out.push(s.slice(p, to));
      return out;
    };
    const plan = xmasNovelWrapPlan(s); let pos = 0;
    return <React.Fragment key={key}>{plan.map((p, i) => { const a = pos; pos += p.t.length; const prev = plan[i - 1];
      return <React.Fragment key={i}>{i > 0 && !p.space && !(prev && prev.space) && <wbr/>}{p.keep ? <span style={{ whiteSpace: 'nowrap' }}>{cut(a, pos)}</span> : cut(a, pos)}</React.Fragment>; })}</React.Fragment>;
  };
  return <span style={typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined}>{whole.split(HELP_NOWRAP_RE).map((t, i) => (i % 2 ? <span key={i} data-help-nowrap style={{ whiteSpace: 'nowrap' }}>{t}</span> : t ? paint(t, i) : null))}</span>;
};
const RefreshText = ({ text }) => {
  const list = refreshSentences(text);
  return list.length < 2 ? <span className="mhrc-one">{refreshMarkWords(text)}</span> : <span className="mhrc-sents">{list.map((t, i) => <span key={i}>{refreshMarkWords(t)}</span>)}</span>;
};
// 長い注は、題と1文目だけを出し、残りは押すと開く
const RefreshHelpNote = ({ title, text }) => {
  const list = refreshSentences(text), long = list.length > 2 && String(text).length > 90;
  if (!long) return <div className="mhrc-note">{title ? <b>{helpWrap(title)}</b> : null}<RefreshText text={text}/></div>;
  return <details className="mhrc-note"><summary>{title ? <b>{helpWrap(title)}</b> : null}<span className="mhrc-one">{refreshMarkWords(list[0])}</span><i>続き</i></summary><RefreshText text={list.slice(1).join('')}/></details>;
};
const REFRESH_RULE_MARK = Object.freeze({ '🛡️': 'guard', '🃏': 'ticket', '🔮': 'look', '✨': 'shine', '📈': 'grow', '👹': 'fire', '🎮': 'home', '🏆': 'cup', '🎯': 'attack', '❤️': 'hp', '⚔️': 'attack', '⚡': 'bolt', '🎁': 'gift', '💎': 'gem', '🔁': 'turn' });
const RefreshRulePoint = ({ mark, title, text }) => <li data-battle-rule-point className="mhrc-rule"><RefreshMbSeal id={REFRESH_RULE_MARK[mark] || 'star'}/><div><b>{jaWrap(title)}</b><RefreshText text={text}/></div></li>;
// 個人杯が1つも無い時: 開くボタンと、開くまでの流れ
const RefreshCupEmpty = ({ onCreate, onCode }) => <div className="mhrc-cupempty">
  {typeof refreshGEmpty === 'function' ? refreshGEmpty('cup', '') : null}
  <b style={JA_LABEL_STYLE}>いま募集中の<wbr/>個人杯はありません</b>
  <PlateButton wide data-card-cup-empty-create onClick={onCreate}>個人杯を開く</PlateButton>
  <PlateButton thin wide data-card-cup-empty-code onClick={onCode}>合言葉で参加する</PlateButton>
  <ol>{[['決める', '名前・人数・時刻'], ['集まる', '公開か、合言葉で'], ['競う', 'オートかリアルタイム']].map(([a, b], i) => <li key={a}><i>{i + 1}</i><span><b>{a}</b><small>{b}</small></span></li>)}</ol>
</div>;

const refreshCWinCss = () => `
/* ---- 技の一覧 ---- */
${RF_H} [data-rfc-skills] .mhrc-skillhead{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:12px;margin-bottom:10px}
${RF_H} [data-rfc-skills] .mhrc-skillhead>p{margin:0;font-size:13px;font-weight:700;line-height:1.55;color:#fff6dc}
.mhrc-skills{display:grid;gap:6px;margin:0;padding:0;list-style:none}
.mhrc-skills>li{display:grid;grid-template-columns:36px minmax(0,1fr);align-items:center;gap:2px 9px;padding:5px 9px 6px 6px;border-radius:10px;background:#20332c;box-shadow:inset 0 1px 0 #ffffff24,0 0 0 1px #0a0d0c;color:#fff6dc}
.mhrc-skills .lv{grid-row:1/3;display:flex;flex-direction:column;width:36px;height:36px;align-items:center;justify-content:center;border-radius:50%;background:linear-gradient(#0b1512b8,#0b1512b8),${RF_DISC} 50% 50%/102% no-repeat;box-shadow:0 0 0 1.5px #8ea59a;font-size:15px;font-style:normal;font-weight:900;line-height:.95;color:#fff6dc}.mhrc-skills .lv small{font-size:10px;font-weight:700;line-height:.9;color:#c3cfc7}
.mhrc-skills .tx{display:flex;min-width:0;align-items:center;gap:6px}.mhrc-skills .tx>b{min-width:0;font-size:13px;font-weight:900;line-height:1.3;overflow-wrap:anywhere}.mhrc-skills .tx em{flex:none;padding:1px 7px;border-radius:7px;font-size:10px;font-style:normal;font-weight:900;color:#2f1b02;background:linear-gradient(#f0c65e,#c08a2a)}
.mhrc-skills .nums{display:flex;flex-wrap:wrap;gap:0 12px;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums;color:#ffd96a}.mhrc-skills .nums small{margin-right:3px;font-size:10px;font-weight:700;color:#c3cfc7}
.mhrc-skills>[data-state="locked"]{background:linear-gradient(#0003,#0000 40%),#17231f;box-shadow:inset 0 2px 4px #0009,0 0 0 1px #0a0d0c;color:#a9b8af}.mhrc-skills>[data-state="locked"] .nums{color:#c9bb8c}.mhrc-skills>[data-state="locked"] .lv{color:#a9b8af;box-shadow:0 0 0 1.5px #4a5850}.mhrc-skills>[data-state="locked"] .mh-mark{color:#a9b8af!important}
.mhrc-skills>[data-state="now"]{padding:9px 11px 10px 8px;border:3px solid transparent;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}.mhrc-skills>[data-state="now"] .lv{box-shadow:0 0 0 2px #ffd257;color:#ffe9a0}.mhrc-skills>[data-state="now"] .tx>b{font-size:17px;${RF_CARVE}}
.mhrc-skills>[data-state="now"] .nums{grid-column:1/-1;justify-content:space-between;margin-top:5px;padding:4px 10px;border-radius:8px;font-size:18px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000}
/* ---- 染色の画面とカスタムカラーの窓(形・操作・置き場所は変えず、色と面だけ)。モンスターの後ろは、染めた色が見分けやすいよう暗く静かに ---- */
${RF_H} [data-rfc-dye]{background:radial-gradient(120% 40% at 50% 0,#3c6a5a8c,#0000 70%),linear-gradient(#0f1f1a99,#0a1512c7),var(--rf-st) 0 0/240px,#14271f}
${RF_H} [data-rfc-dye]>div>div:first-child{position:relative;margin:0 -12px;padding:8px 16px 9px;border-bottom:2px solid #e0ad45;background:${rfStone('#2f5247', 60, 0, '#0000').replace(/ padding-box/g, '')}}
${RF_H} [data-rfc-dye]>div>div:first-child::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:120px;background:#3b5d51}
${RF_H} [data-rfc-dye] h3{font-size:17px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-rfc-dye] [data-dye-stage]{isolation:isolate;border:3px solid transparent;border-radius:16px;background:linear-gradient(#14231ee6,#0d1814f2) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
${RF_H} [data-rfc-dye] [data-dye-stage]::before{content:"";position:absolute;z-index:-1;left:50%;top:50%;height:94%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:linear-gradient(#0b1512b3,#0b1512b3),${RF_DISC} 50% 50%/102% no-repeat;box-shadow:0 0 0 1.5px #8a6a2c}
${RF_H} [data-rfc-dye] [data-dye-stage]+div{margin-top:4px}
${RF_H} [data-rfc-dye] [data-dye-stage]+div>div{font-size:11px;color:#ffe9a0}${RF_H} [data-rfc-dye] [data-dye-stage]+div>div+div{color:#d5ded4}
${RF_H} [data-rfc-dye] [data-dye-tabs]>button{border:0;border-radius:10px;color:#c9d6cd;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #5d7168}
${RF_H} [data-rfc-dye] [data-dye-tabs]>button[aria-selected="true"]{border:2px solid transparent;color:#ffe9a0;background:var(--rc1);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
${RF_H} [data-rfc-dye] [data-dye-tabs]{padding:2px 2px 4px}
${RF_H} [data-rfc-dye] .space-y-2>div{border:2px solid transparent;border-radius:12px;background:${RF_POLISH} padding-box,${RF_IRON}}
${RF_H} [data-rfc-dye] .space-y-2>div>div:first-child{font-size:12px;letter-spacing:0;color:#ffd96a}
${RF_H} [data-rfc-dye] .space-y-2 .grid>button{border:0;border-radius:9px;color:#e9e4d2;background:#22352e;box-shadow:inset 0 1px 0 #ffffff1f,0 0 0 1px #0a0d0c}
${RF_H} [data-rfc-dye] .space-y-2 .grid>button.ring-2{color:#ffe9a0;background:#3b5d51;box-shadow:0 0 0 2px #ffd257,0 0 0 3.5px #0a0d0c}
${RF_H} [data-rfc-dye] input[type="range"]{accent-color:#e0ad45}
${RF_H} [data-rfc-dye] :is([class*="text-fuchsia-200"].w-8,.text-slate-300.shrink-0){font-size:11px;color:#ffe9a0}
${RF_H} :is([data-rfc-dye],[data-rfc-dyepick]) :is([data-dye-alpha-step],[data-custom-color-step]){border:2px solid transparent;color:#fff6dc;background:var(--rc0);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-rfc-dyepick]{border:3px solid transparent;border-radius:16px;background:linear-gradient(#14231ef2,#101c18f2) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD};color:#fff6dc;box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
${RF_H} [data-rfc-dyepick]>div:first-child{margin:-20px -20px 0;padding:10px 16px;border-bottom:2px solid #e0ad45;border-radius:13px 13px 0 0;background:${rfStone('#2f5247', 60, 0, '#0000').replace(/ padding-box/g, '')}}
@media(orientation:portrait) and (min-height:640px){${RF_H} [data-rfc-dye]:not([data-mh-view-rotation="true"] *)>div>div:nth-child(2)>div:first-child{height:45%}}
@media(max-width:359px){${RF_H} [data-rfc-dyepick]{padding:14px}${RF_H} [data-rfc-dyepick]>div:first-child{margin:-14px -14px 0}${RF_H} [data-rfc-dyepick] [data-custom-color-numbers]{padding-inline:8px;gap:6px;letter-spacing:-.05em}${RF_H} [data-rfc-dyepick]>.w-20{width:64px;height:64px}}
${RF_H} [data-rfc-dyepick] h3{font-size:16px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-rfc-dyepick]>.rounded-full{border-color:#e0ad45;background:#0b1512}
${RF_H} [data-rfc-dyepick] [data-custom-color-numbers]{border:0;background:#0b1512;box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}${RF_H} [data-rfc-dyepick] [data-custom-color-numbers] small{font-size:10px;color:#c3cfc7}
${RF_H} [data-rfc-dyepick] [data-custom-color-steppers] span:first-child{font-size:11px;color:#ffe9a0}
${RF_H} [data-rfc-dyepick]>p{font-size:11px;color:#e9e4d2}${RF_H} [data-rfc-dyepick]>p>span{color:#b9c8bf}
${RF_H} :is([data-rfc-dye]>div,[data-rfc-dyepick])>div:last-child{padding:2px 2px 5px;gap:12px}
${RF_H} :is([data-rfc-dye]>div,[data-rfc-dyepick])>div:last-child>button{min-height:48px;border:2px solid transparent;border-radius:11px;font-size:14px;letter-spacing:0;color:#fff6dc;background:var(--rc0);${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} :is([data-rfc-dye]>div,[data-rfc-dyepick])>div:last-child>button:last-child{color:#2f1b02;text-shadow:0 1px 0 #fff6;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f}
${RF_H} :is([data-rfc-dye]>div,[data-rfc-dyepick])>div:last-child>button:enabled:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} :is([data-rfc-dye]>div,[data-rfc-dyepick])>div:last-child>button:disabled{color:#a9b3ae;text-shadow:none;background:#2b302e;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e}
/* ---- トレーニング・固有技設定・編成のコピー ---- */
${RF_H} [data-rfc-mini]{border:3px solid transparent!important;border-radius:16px!important;background:linear-gradient(#14231ef2,#101c18f2) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD}!important;color:#fff6dc;box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
${RF_H} [data-rfc-mini]>div:first-child{margin:-16px -16px 6px;padding:9px 12px 9px 16px;border-bottom:2px solid #e0ad45;border-radius:13px 13px 0 0;background:${rfStone('#2f5247', 60, 0, '#0000')}}
${RF_H} [data-rfc-mini] h3{font-size:16px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-rfc-mini]>div:first-child button{min-height:44px;padding:0 13px;border-radius:9px;color:#fff6dc;background:#0b1512a6;box-shadow:0 0 0 1px #8ea59a}
${RF_H} [data-rfc-mini] :is(p,small,.text-\\[8px\\],.text-\\[9px\\]){font-size:11px;letter-spacing:0;color:#d5ded4}
${RF_H} [data-rfc-mini] .space-y-2>button{min-height:64px;border:2px solid transparent;border-radius:12px;opacity:1;background:var(--rc0);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-rfc-mini] .space-y-2>button:enabled:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-rfc-mini] .space-y-2>button:disabled{background:#2b302e;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e}
${RF_H} [data-rfc-mini] .space-y-2>button b{font-size:13px}${RF_H} [data-rfc-mini] .space-y-2>button strong{font-size:16px;color:#ffd96a}
${RF_H} [data-unique-setting-row]{border:2px solid transparent!important;border-radius:12px;background:${RF_POLISH} padding-box,${RF_IRON}!important}
${RF_H} [data-unique-setting-row]:has([data-unique-setting-initial-badge]){background:linear-gradient(#263c33,#182a23) padding-box,var(--st-gold) border-box!important}
${RF_H} [data-unique-setting-row]>div:first-child>span:nth-child(2){font-size:14px;color:#fff3cf}
${RF_H} [data-unique-setting-row] .rounded{border-radius:6px;color:#e9dfc4;background:#0b1512}${RF_H} [data-unique-setting-row] [data-unique-setting-initial-badge]{color:#2f1b02;background:linear-gradient(#f0c65e,#c08a2a)}
${RF_H} [data-unique-setting-sheet] :is([data-unique-setting-initial],[data-unique-setting-up],[data-unique-setting-down],[data-unique-setting-reset]),${RF_H} [data-unique-setting-sheet] .bg-indigo-600{border:2px solid transparent;color:#fff6dc;font-size:12px;opacity:1;background:var(--rc0);${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-unique-setting-sheet] :is([data-unique-setting-initial],[data-unique-setting-up],[data-unique-setting-down],[data-unique-setting-reset]):disabled{color:#99a39e;background:#2b302e;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e;text-shadow:none}
${RF_H} .mh-mb-box [data-mb-copy]{border:0;background:#0b1512;box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}
${RF_H} .mh-mb-box [data-mb-copy]>div:first-child{font-size:11px;color:#e9dfc4}
${RF_H} .mh-mb-box [data-mb-copy] button{font-size:12px;border:0;border-radius:9px;color:#b9c8bf;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} .mh-mb-box [data-mb-copy] .bg-amber-600{border:3px solid transparent;color:#ffe9a0;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}
${RF_H} .mh-mb-box [data-mb-copy] .bg-slate-700,${RF_H} .mh-mb-box .border-amber-500\\/60{border:2px solid transparent;color:#fff6dc;font-size:12px;background:var(--rc0);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} .mh-mb-box [data-mb-copy] .bg-amber-500{border:2px solid transparent;color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #6b430f}
/* ---- ビートの一覧の並べ替えの窓と、1体の詳細 ---- */
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-list-sheet]{background:radial-gradient(120% 40% at 50% 0,#3c6a5a8c,#0000 70%),linear-gradient(#0f1f1a99,#0a1512c7),var(--rf-st) 0 0/240px,#14271f!important}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-list-sheet] button{border:0;border-radius:10px;color:#b9c8bf;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-list-sheet] .bg-lime-500{border:3px solid transparent;color:#ffe9a0;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-list-sheet] :is([aria-label="\\9589\\3058\\308b"],.bg-slate-700){border:2px solid transparent;color:#fff6dc;background:var(--rc0);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]{padding:3px 3px 10px}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child{border:3px solid transparent;border-radius:14px;background:radial-gradient(130px 110px at 70px 60px,#7ba48f8c,#0000) padding-box,${rfStone('#3d584e', 60, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child>span:first-child{position:relative;isolation:isolate;width:104px;height:104px;border:0;border-radius:0;background:none!important;overflow:visible}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child>span:first-child::before{content:"";position:absolute;z-index:-1;inset:2px;border-radius:50%;background:${RF_DISC} 50% 50%/102% no-repeat;box-shadow:0 0 0 2px #8fce62,0 0 0 3.5px #0a0d0c,0 5px 6px #000a}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child b{font-size:20px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child .text-lime-200{font-size:17px;color:#ffd96a}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child .h-1\\.5{height:10px;background:#0b1512;box-shadow:inset 0 1px 2px #000,0 0 0 1px #5d7168}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail] section{border:2px solid transparent;border-radius:12px;padding:8px 10px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail] :is(h4,dt){font-size:11px;color:#c8e6a4}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail] section small{font-size:11px;color:#c3cfc7;word-break:normal;overflow-wrap:anywhere}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail] dd{font-size:14px;color:#fff6dc}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail] button:not(li button){min-height:44px;border:2px solid transparent;border-radius:10px;color:#fff6dc;background:var(--rc0);${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail] button:not(li button):disabled{color:#99a39e;background:#2b302e;box-shadow:inset 0 0 0 1.5px #4a524e;text-shadow:none}
/* ---- 文章: 1文ずつ・「」の言葉は金 ---- */
.mhrc-one,.mhrc-sents{display:block;font-size:14px;font-weight:700;line-height:1.6;color:#e9e4d2}
.mhrc-sents{display:grid;gap:7px}.mhrc-sents>span{position:relative;display:block;padding-left:17px}.mhrc-sents>span::before{content:"";position:absolute;left:3px;top:.55em;width:7px;height:7px;border-radius:1.5px;transform:rotate(45deg);background:#e0ad45;box-shadow:0 0 0 1px #3a2208}
.mhrc-word{font-weight:900;color:#ffd96a}
${RF_H} [data-mh-help] .space-y-2\\.5>div>span:first-child{width:32px;height:32px;margin-top:-2px;color:#ffe9a0;font-size:14px;background:linear-gradient(#0b1512a6,#0b1512a6),${RF_DISC} 50% 50%/102% no-repeat!important;box-shadow:0 0 0 1.5px #e0ad45}${RF_H} [data-mh-help] .space-y-2\\.5>div>span:last-child{padding-top:2px;font-size:14px;font-weight:700;line-height:1.55;color:#e9e4d2}
${RF_H} [data-mh-help] .gap-3>.w-24{width:106px;font-size:13px;line-height:1.4;color:#ffd96a}${RF_H} [data-mh-help] .gap-3>.w-24+span{font-size:13px;font-weight:700;color:#e9e4d2}
${RF_H} [data-battle-rule-sheet] .mh-msheet-hd span{color:#fff3cf!important}
.mhrc-note{display:block;padding:11px 13px 12px;border:2px solid transparent;border-radius:12px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c}
.mhrc-note>b,.mhrc-note>summary>b{display:block;margin-bottom:5px;font-size:15px;font-weight:900;line-height:1.35;color:#fff3cf}
.mhrc-note>summary{list-style:none;cursor:pointer}.mhrc-note>summary::-webkit-details-marker{display:none}
.mhrc-note>summary>i{display:flex;min-height:36px;margin:8px 0 -4px;align-items:center;justify-content:center;gap:6px;border-radius:8px;font-size:12px;font-style:normal;font-weight:900;color:#ffe9a0;background:#0b1512;box-shadow:0 0 0 1px #6f857a}.mhrc-note>summary>i::after{content:"";width:7px;height:7px;border:solid #ffe9a0;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.mhrc-note[open]>summary>i{display:none}.mhrc-note[open]>.mhrc-sents,.mhrc-note[open]>.mhrc-one{margin-top:7px}
/* ---- ルールの窓 ---- */
.mhrc-rule{display:grid;grid-template-columns:auto minmax(0,1fr);gap:11px;margin-bottom:8px;padding:10px 11px 11px 9px;border:2px solid transparent;border-radius:12px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c}
.mhrc-rule>div>b{display:block;margin:1px 0 5px;font-size:15px;font-weight:900;line-height:1.35;color:#fff3cf}
/* ---- お話の終わり: 絵の下の黒い所を石の台にし、ボタンをその上へ ---- */
${RF_H} [data-event-story]:has([data-story-ending-fin]) [data-story-bg]{background:linear-gradient(180deg,#0000 70%,#0b151270),${rfStone('#b4d6c8', 40, 10, '#0000').replace(/ padding-box/g, '')}!important}
@media(orientation:portrait){${RF_H} [data-event-story]:not([data-mh-view-rotation="true"] *) [data-story-ending]:has([data-story-ending-play-next]){align-items:flex-end!important}
${RF_H} [data-event-story]:not([data-mh-view-rotation="true"] *) [data-story-ending]:has([data-story-ending-play-next])>div{padding-bottom:clamp(44px,12vh,112px)}
${RF_H} [data-event-story]:not([data-mh-view-rotation="true"] *) [data-story-ending] [data-story-ending-play-next]{margin-top:clamp(28px,12vh,104px)!important}}
/* ---- 個人杯が無い時・アイテム交換所(品が1〜2個) ---- */
.mhrc-cupempty{display:grid;gap:10px;padding:14px 4px 10px;text-align:center}.mhrc-cupempty>b{font-size:16px;font-weight:900;color:#fff3cf}
.mhrc-cupempty .rg-empty{transform:scale(1.25);margin:10px auto 16px}
.mhrc-cupempty>ol{display:grid;gap:7px;margin:10px 0 0;padding:0;list-style:none;text-align:left}
.mhrc-cupempty li{display:grid;grid-template-columns:38px minmax(0,1fr);align-items:center;gap:11px;padding:8px 12px 8px 9px;border:2px solid transparent;border-radius:12px;background:linear-gradient(#111c2e,#0d1624) padding-box,${RF_IRON}}
.mhrc-cupempty li>i{display:flex;width:36px;height:36px;align-items:center;justify-content:center;border-radius:50%;font-size:16px;font-style:normal;font-weight:900;color:#ffe9a0;background:linear-gradient(#0b142099,#0b142099),${RF_DISC} 50% 50%/102% no-repeat;box-shadow:0 0 0 1.5px #e0ad45}
.mhrc-cupempty li b{display:block;font-size:14px;font-weight:900;color:#fff3cf}.mhrc-cupempty li small{font-size:12px;font-weight:700;color:#c9d3e2}
${RF_H} [data-market-exchange-list]{display:grid;grid-template-columns:minmax(0,1fr)!important;gap:12px!important}
${RF_H} [data-market-exchange-list]>[data-market-card].mh-market-card-face{display:grid;grid-template-columns:132px minmax(0,1fr);grid-template-rows:1fr auto auto 1fr;align-items:center;gap:4px 14px;padding:12px 14px 14px 12px}
${RF_H} [data-market-exchange-list]>[data-market-card]>:is(button,div):first-child:not([data-market-frame-icon]){grid-row:1/5;width:132px;height:132px;padding:0;background:${RF_DISC} 50% 50%/102% no-repeat!important;border-radius:50%;box-shadow:0 0 0 2px #e0ad45,0 0 0 4px #0a0d0c,0 5px 7px #000a!important;filter:none;display:flex;align-items:center;justify-content:center;justify-self:center}
${RF_H} [data-market-exchange-list]>[data-market-card]>:is(button,div):first-child :is(img,svg){position:static;max-width:none;width:104px;height:104px;margin:auto;object-fit:contain}
${RF_H} [data-market-exchange-list] [data-market-card-name]{grid-column:2;grid-row:2;min-height:0!important;justify-content:flex-start;text-align:left;font-size:17px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-market-exchange-list] [data-market-card-mid]{grid-column:2;grid-row:3;height:auto!important;justify-content:flex-start;min-height:32px}
${RF_H} [data-market-exchange-list] [data-market-card-buy]{grid-column:2;grid-row:4;align-self:start;margin:0;padding-top:4px}
.mhrc-use{margin:0;padding:10px 13px 11px;border-radius:10px;background:#0b1512e0;box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}.mhrc-use>b{display:block;margin-bottom:3px;font-size:12px;font-weight:900;color:#ffe9a0}.mhrc-use>span{display:block;font-size:14px;font-weight:700;line-height:1.6;color:#fff6dc}
${RF_H} [data-market-exchange-more]{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:12px;width:100%;margin-top:14px;padding:10px 14px 10px 12px;border:2px solid transparent;border-radius:12px;text-align:left;background:linear-gradient(#16251ff2,#101b17f2) padding-box,${RF_GOLD};box-shadow:0 0 0 1px #0a0d0c,0 4px 6px #0007}
${RF_H} [data-market-exchange-more]>span:last-child b{display:block;font-size:14px;color:#fff3cf}${RF_H} [data-market-exchange-more]>span:last-child small{font-size:11px;font-weight:700;color:#d5ded4}
${RF_H} [data-market-exchange-more]:active{transform:translateY(3px)}
@media(orientation:portrait) and (max-height:700px){${RF_H} .mh-mb-box:has([data-mb-copy])>div:has(>[data-mb-team]),${RF_H} [data-mh-screen]:has(>.mh-mb-box [data-mb-copy])>div:has([data-assistant-bubble]){display:none}}
@media(max-width:359px){${RF_H} [data-market-exchange-list]>[data-market-card].mh-market-card-face{grid-template-columns:104px minmax(0,1fr);gap:4px 10px}${RF_H} [data-market-exchange-list]>[data-market-card]>:is(button,div):first-child:not([data-market-frame-icon]){width:104px;height:104px}${RF_H} [data-market-exchange-list] [data-market-card-name]{font-size:15px}.mhrc-skills .nums{gap:0 7px;font-size:12px;letter-spacing:-.04em;flex-wrap:nowrap}.mhrc-skills .nums small{margin-right:2px}${RF_H} [data-rfc-mini] .space-y-2>button b{white-space:normal;font-size:12px}.mhrc-skills>[data-state="now"] .nums{font-size:15px;padding-inline:7px}}
${rfLand(`R [data-rfc-dye]>div>div:first-child{margin:0;border:solid #e0ad45;border-width:0 2px 2px;border-radius:0 0 12px 12px}R [data-rfc-dye]>div>div:first-child::before{left:-2px;right:-2px}R [data-rfc-skills] .mh-msheet-box{max-width:680px}R .mhrc-skills{grid-template-columns:repeat(2,minmax(0,1fr))}R .mhrc-skills>[data-state="now"]{grid-column:1/-1;grid-template-columns:36px minmax(0,1fr) auto}R .mhrc-skills>[data-state="now"] .nums{grid-column:3;grid-row:1/3;gap:16px;margin:0}R [data-battle-rule-sheet] .mh-msheet-box{max-width:760px}R [data-battle-rule-sheet] ol{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px}R .mhrc-cupempty{grid-template-columns:repeat(2,minmax(0,1fr));align-items:center}R .mhrc-cupempty>.rg-empty{grid-column:1;grid-row:1/4;margin:0 auto}R .mhrc-cupempty>:is(b,button){grid-column:2}R .mhrc-cupempty li{padding-inline:4px;gap:5px}R .mhrc-cupempty li small{display:block;font-size:11px;line-height:1.3;letter-spacing:-.05em;word-break:keep-all}R [data-market-exchange-list]{height:auto!important;min-height:0!important;flex:none!important;align-content:start;grid-auto-rows:min-content}R [data-market-exchange-list]>[data-market-card].mh-market-card-face{height:auto!important;min-height:0!important;align-self:start;grid-template-rows:auto auto auto}R [data-market-exchange-list] [data-market-card-name]{grid-row:1}R [data-market-exchange-list] [data-market-card-mid]{grid-row:2}R [data-market-exchange-list] [data-market-card-buy]{grid-row:3}R [data-market-exchange-list]>[data-market-card]>:is(button,div):first-child:not([data-market-frame-icon]){grid-row:1/4}R [data-masu-beat]:not([data-monbeat-buddy-look])>.mh-scroll:has(>[data-rhythm-buddy-detail]){-webkit-mask:none!important;mask:none!important}R [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child{position:absolute;left:16px;top:66px;bottom:14px;width:calc(36.5% - 24px);flex-direction:column;justify-content:center;gap:8px;text-align:center}R [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child>span:first-child{width:150px;height:150px}R [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>div:first-child>div{flex:none;width:100%}R [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-detail]>:nth-child(2){margin-top:0}R [data-unique-setting-sheet]{max-width:640px}R [data-unique-setting-sheet] .bg-indigo-600{display:none}R .mhrc-cupempty>ol{grid-column:1/-1;grid-template-columns:1fr 1fr 1.2fr}R .mhrc-cupempty li{grid-template-columns:26px minmax(0,1fr)}R .mhrc-cupempty li>i{width:26px;height:26px;font-size:13px}R [data-market-exchange-list]>[data-market-card].mh-market-card-face{grid-template-columns:104px minmax(0,1fr)}R [data-market-exchange-list]>[data-market-card]>:is(button,div):first-child:not([data-market-frame-icon]){width:104px;height:104px}`)}
`;
