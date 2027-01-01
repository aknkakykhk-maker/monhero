// ビートクエストの「遊び方」(r1226-344)。案内で教える仕組みを、いつでも1つずつ見直せる窓。入口と戦いの画面の頭の札から開く。
//   項目を足す: BEAT_QUEST_HOWTO に1行(id・name・pic・t)。数字は文に書き写さず、必ず計算の側の値から作る(検査 tools/mode/beat-quest-howto-check.js)
//   まだ開いていない仕組みも見られる。敵の話(ネタバレ)は書かない。保存は何も書かない
const beatQuestHowtoPct = (v) => `${Math.round(v * 100)}%`;
const BEAT_QUEST_HOWTO = Object.freeze([
  ['叩き方', [
    { id: 'tap', name: '叩く', pic: 'note', t: () => '音符が線に来たら|叩きます。||味方の番は攻撃、|敵の番は防御に|なります' },
    { id: 'hold', name: '押し続ける', pic: 'note', t: () => '帯が終わるまで、|指を離さないで|ください' },
    { id: 'slide', name: 'なぞる', pic: 'note', t: () => '指を付けたまま、|帯のとおりに|動かして|ください' },
    { id: 'flick', name: 'はじく', pic: 'note', t: () => '叩いた指を、|そのまま矢印の向きへ|はらって|ください' },
    { id: 'sky', name: '上の線', pic: 'note', t: () => '線が2本の時、|赤い音符は|上の線で|叩いてください' },
    { id: 'judge', name: '判定と成績', pic: 'judge', t: () => 'ぴったり叩くと|MARVELOUS です。|多いほど|成績が上がります。||成績が高いほど、|ダメージが|大きくなり、|被ダメージが|減ります' },
  ]],
  ['戦い', [
    { id: 'order', name: '行動の順番', pic: 'order', t: () => 'すばやさの|高い順に|動きます。||画面の右上の顔が、|次に動く順番です' },
    { id: 'pred', name: '予測ダメージ', pic: 'pred', t: () => '叩いた成績で|変わる、|ダメージの幅です。||白い印は、|いつもの成績の|平均です。||「○%以上で撃破」は、|その成績で|倒せます' },
    { id: 'guard', name: '敵の番', pic: 'def', t: () => `「防御」は、|叩いた分だけ|防ぎます。||よく防げると|「GREAT GUARD!」と|出ます。||「何もしない」は、|そのまま受けて、|ライフとガッツが|${beatQuestHowtoPct(BEAT_QUEST_IDLE.hp)}戻ります` },
    { id: 'crit', name: 'クリティカル', pic: 'crit', t: () => `MARVELOUS が|${BEAT_QUEST_CRIT.from}%以上で|出る事があり、|${BEAT_QUEST_CRIT.sure}%以上なら|必ず出ます。||全部 MARVELOUS なら、|スーパークリティカルです` },
    { id: 'guts', name: 'ガッツ', pic: 'guts', t: () => `技を出すと|減ります。|1ラウンドごとに|上限の${BEAT_QUEST_GUTS_REGEN}%戻ります。||「ガッツをためる」と、|さらに${BEAT_QUEST_GUTS_REST}|戻ります` },
    { id: 'el', name: '属性', pic: 'el', t: () => `得意な相手には|${BEAT_QUEST_EL_MUL.good}倍、||苦手な相手には|${BEAT_QUEST_EL_MUL.bad}倍の|ダメージに|なります` },
    { id: 'weekly', name: '週替わり', pic: 'party', t: () => '今週の相手は|全員同じです。||与ダメージで|順位が付きます' },
  ]],
  ['技', [
    { id: 'ex', name: 'EX と合体技', pic: 'ex', t: () => 'ゲージが満タンで、|大技を撃てます。|撃った番も、|技を使えます。||2体か3体で|一緒に撃つと、|合体技になる|組み合わせが|あります' },
    { id: 'help', name: '回復と応援', pic: 'heal', t: () => '回復や応援の技も、|上手に叩くほど、|よく効きます。||敵の番にも|使えます' },
    { id: 'weak', name: '弱体', pic: 'debuff', t: () => '敵を弱らせる|技です。||敵の名前の下に|印が出ている間、|効きます' },
    { id: 'brace', name: '大技の構え', pic: 'def', t: () => '構えたら、|次は大技です。||味方の番で、|先に守りの技か||弱らせる技を|使います。||受け止めると|ダメージが減り、|敵が弱ります' },
    { id: 'hate', name: 'ヘイト', pic: 'hate', t: () => '炎が多い味方ほど、|敵に狙われます。||「かばう」技は、|ほかの味方の|ダメージを|代わりに受けます' },
  ]],
  ['育てる', [
    { id: 'exp', name: '経験値と Lv', pic: 'exp', t: () => '叩いた分だけ、|経験値が入ります。||Lv が上がると、|能力が上がり、|「ステータス」で|アビリティを|選べる事もあります' },
    { id: 'force', name: '総合力', pic: 'party', t: () => 'Lv と装備で上がる|強さの数字です。||「推奨」より高いと、|譜面が|やさしくなります' },
    { id: 'techs', name: '技セット', pic: 'atk', t: () => '「ステータス」で、|戦いで使う技を|選べます。||強い技ほど、|譜面が難しく、|ガッツを多く|使います' },
    { id: 'train', name: '修行の場', pic: 'exp', t: () => `場所と敵の Lv を|選んで、|ボスと戦います。||1日${BEAT_QUEST_TRAIN_DAILY_MAX}回まで。|その後は、|修行チケットで|挑めます` },
    { id: 'lap', name: 'クエストバトル', pic: 'party', t: () => 'クリアした話は、|何度でも戦えます。||たまった|共有経験値は、|「ステータス」で|好きなモンスターに|振れます' },
    { id: 'rush', full: true, name: 'ビートラッシュ', pic: 'atk', t: () => 'クリアした話で|遊べます。||好きな曲を|1曲演奏して、|手下を|倒し続けます。||難しい譜面ほど、|手に入る物が|増えます' },
    { id: 'tavern', full: true, name: '酒場', pic: 'party', t: () => '3体そろうと|開きます。||本編で育てた|マスモンを、|Lv.1から|仲間に|できます。||外した仲間は、|「控え」に|残ります' },
    { id: 'awake', full: true, name: '覚醒', pic: 'exp', t: () => `Lv.${BEAT_QUEST_AWAKE.need.join('と')}で、|素材を使って|覚醒できます。||1段ごとに、|全部の能力が|${beatQuestHowtoPct(BEAT_QUEST_AWAKE.up)}上がります` },
  ]],
  ['装備', [
    { id: 'loot', name: '戦利品', pic: 'equipment', t: () => '勝つと、|戦利品を1つ|選べます。||「装備」で付けると|強くなります' },
    { id: 'arm', name: '武器の技', pic: 'gear', t: () => `武器を付けると、|その武器の技を|使えます。||武器の枠は、|第${BEAT_QUEST_ARM_SLOT_AT.slice(1).join('・')}話で|1つずつ開きます` },
    { id: 'rank', name: '装備ランク', pic: 'rank', t: () => '絵の右下の数字が|大きいほど、|強い装備です。||枠の色は|レア度です' },
    { id: 'forge', name: '強化', pic: 'forge', t: () => `第${BEAT_QUEST_FARM_OPEN.plus}話のクリアで|開きます。|かけらを使って、|装備を強くします。||失敗すると、|かけらだけ|減ります` },
    { id: 'insc', name: '刻印', pic: 'insc', t: () => `武器に付く、|特別な効果です。|◆の数で|分かります。||レア度が高いほど、|付きやすく|なります。||第${BEAT_QUEST_FARM_OPEN.insc}話のクリアで、|別の武器へ|移せます` },
    { id: 'mine', name: '名前と染色', pic: 'mine', t: () => '「持ち物」で|武器を選ぶと、|名前と色を|変えられます。||本体と飾りを、|別々に染められます。||変えた武器には、|「銘」の印が|付きます' },
  ]],
]);
const BEAT_QUEST_HOWTO_ART = Object.freeze({
  equipment: 'images/ui/beat-quest-unlock/unlock-equipment.webp',
  forge: 'images/ui/beat-quest-unlock/unlock-forge.webp',
  gear: 'images/ui/beat-quest-hub/hub-gear-crest.webp',
  party: 'images/ui/beat-quest-hub/hub-party-real.webp'
});
const BEAT_QUEST_HOWTO_EL = Object.freeze(['water', 'fire', 'wind', 'earth']);
const BeatQuestHowtoPic = ({ x }) => {
  const face = (sp, n = 56) => <span className="fc" style={{ width: n, height: n }}><BeatQuestFace m={{ sp }} size={n} /></span> /* 顔の絵は体の途中で切れているので、丸い枠に入れて切り口を見せない */, el = (e) => <span className="e"><BeatQuestElementIcon el={e} size={34} />{BEAT_QUEST_ELEMENTS[e].label}</span> /* 入口・戦いの画面と同じ共通の印 */, act = { def: 'def', heal: 'heal', debuff: 'debuff', buff: 'buff', atk: 'atk' }[x.pic];
  if (x.pic === 'note') return <BeatQuestNoteDemo kind={x.id} />;
  const inside = act ? <svg className="act" viewBox="0 0 32 32">{BEAT_QUEST_ACT_ICON[act]}</svg>
    : BEAT_QUEST_HOWTO_ART[x.pic] ? <img src={BEAT_QUEST_HOWTO_ART[x.pic]} alt="" draggable={false} />
    : x.pic === 'judge' ? <dl>{['MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD', 'MISS'].map((k) => <React.Fragment key={k}><dt>{k}</dt><dd><i style={{ width: `${BEAT_QUEST_RATE_W[k] * 100}%` }} /></dd></React.Fragment>)}</dl>
    : x.pic === 'crit' ? <div className="cr"><b>CRITICAL!</b><em>×{BEAT_QUEST_CRIT.mul}</em><b className="s">SUPER</b><em>×{BEAT_QUEST_CRIT.superMul}</em></div>
    : x.pic === 'pred' ? <div className="pt"><p><small>ダメージ</small><b>212〜720</b></p><i><u /></i><p><small>平均 <strong>61%</strong></small><em>47%以上で撃破</em></p></div>
    : x.pic === 'guts' ? <div className="bar"><small>ガッツ</small><span><i style={{ width: '45%' }} /><i className="add" style={{ left: '45%', width: `${BEAT_QUEST_GUTS_REST}%` }} /></span><b>+{BEAT_QUEST_GUTS_REST}</b></div>
    : x.pic === 'ex' ? <div className="exs"><div className="exg"><b>EX</b><b>撃つ</b></div><div className="row">{face('Mocchi', 48)}<i>＋</i>{face('Tiger', 48)}</div></div>
    : x.pic === 'el' ? <div className="el"><p>{[...BEAT_QUEST_HOWTO_EL, BEAT_QUEST_HOWTO_EL[0]].map((e, i) => <React.Fragment key={i}>{i ? <i>▶</i> : null}{el(e)}</React.Fragment>)}</p><p>{el('light')}<i>◀▶</i>{el('dark')}</p><small>▶ の先が、得意な相手</small></div>
    : x.pic === 'order' ? <div className="row">{face('Tiger')}<i>▶</i>{face('Mocchi')}<i>▶</i>{face('Suezo')}</div>
    : x.pic === 'hate' ? <div className="row">{face('Tiger', 72)}<BeatQuestFlames n={3} size={36} /></div>
    : x.pic === 'exp' ? <div className="row">{face('Mocchi', 72)}<b className="lv">Lv ▲</b></div>
    : x.pic === 'insc' || x.pic === 'mine' ? <BeatQuestArmSample kind={x.pic} />
    : x.pic === 'rank' ? <div className="row rk">{['Ⅰ', 'Ⅱ', 'Ⅲ'].map((r, i) => <span key={r}><img src={BEAT_QUEST_HOWTO_ART.gear} alt="" draggable={false} style={{ width: 44 + i * 10 }} /><b>{r}</b></span>)}</div> : null;
  return <div className="pic" aria-hidden="true">{inside}</div>;
};
const BeatQuestHowtoWindow = ({ onClose }) => {
  const [off, setOff] = React.useState(false); // 案内をやめた人にだけ、また見るボタンを出す
  const [again, setAgain] = React.useState(false); // 「案内を始める」を押した。今の画面に教える物が無い事もあるので、いつ出るかを1文で返す
  React.useEffect(() => { let alive = true; void beatQuestGuideLoad().then((v) => { if (alive) setOff(!!(v && v.stop)); }); return () => { alive = false; }; }, []);
  const [tab, setTab] = React.useState(0), [id, setId] = React.useState(BEAT_QUEST_HOWTO[0][1][0].id);
  const [practice, setPractice] = React.useState(null), [practiceHint,setPracticeHint] = React.useState('');
  React.useEffect(() => { let live=true; void beatQuestStoryLoad().then(async story=>{ const [clear,weekClear]=await Promise.all([beatQuestPracticeTripResume(story),beatQuestPracticeTripWeeklyClear(beatQuestWeekKey())]); if(!live)return; const s=BEAT_QUEST_STORE.get(), here=beatQuestPracticePage()&&!s.battle;setPractice({lap:!!here&&!!beatQuestPracticeTripPlan(s,story,'lap',clear),weekly:!!here&&!!beatQuestPracticeTripPlan(s,story,'weekly',clear&&weekClear),weapon:!!here&&!!beatQuestPracticeWorkshopPlans(s,story,'weapon').length,upgrade:!!here&&!!beatQuestPracticeWorkshopPlans(s,story,'upgrade').length,gear:!!here&&!!beatQuestPracticeGear(s,story),train:!!here&&beatQuestPracticeTrain(s,story),share:!!here&&!!beatQuestPracticeStatusPlans(s,story,'share').length,tech:!!here&&!!beatQuestPracticeStatusPlans(s,story,'tech').length});});return()=>{live=false;}; },[]);
  const kind = id==='arm' ? 'weapon' : id==='forge' ? 'upgrade' : id==='loot' ? 'gear' : id==='train' ? 'train' : id==='exp' ? 'share' : id==='techs' ? 'tech' : id==='lap'||id==='weekly' ? id : '';
  const weeklyOn = beatQuestFullLook() || (BEAT_QUEST_WEEKLY_ON && !beatQuestTrialForm());
  const list = BEAT_QUEST_HOWTO[tab][1].filter((v) => (v.id === 'weekly' || v.id === 'awake' ? weeklyOn : !v.full || !beatQuestTrialForm())) /* 体験版には今週のボスの入口が無い。full … 本公開で開く物 */, x = list.find((v) => v.id === id) || list[0];
  return (
    <ModalSheet title="遊び方" onClose={onClose} footer={off ? <>
      {again ? <p className="bqhow-again" data-beat-quest-guide-again-note role="status">{beatQuestGuideWords('次に教わる所で|案内が出ます')}</p> : <ModalSheetButton data-beat-quest-guide-again onClick={() => { setAgain(true); void beatQuestGuideRestart(); }}>案内を始める</ModalSheetButton>}
      <ModalSheetButton back onClick={onClose}>閉じる</ModalSheetButton>
    </> : null} dataProps={{ 'data-bq-adventure-sheet': 'howto', 'data-beat-quest-howto': x.id, 'data-beat-quest-guide': 'howto' }}>
      <ViewCss>{BEAT_QUEST_ADVENTURE_SHEET_CSS}{BEAT_QUEST_COACH_CSS}{BEAT_QUEST_HOWTO_CSS}</ViewCss>
      <div className="bqhow">
        <div className="tabs" role="tablist">{BEAT_QUEST_HOWTO.map(([name, items], i) => <button key={name} type="button" role="tab" aria-selected={i === tab} data-beat-quest-howto-tab={i} onClick={() => { setTab(i); setId(items[0].id); }}>{name}</button>)}</div>
        <div className="names">{list.map((v) => <button key={v.id} type="button" aria-pressed={v.id === x.id} data-beat-quest-howto-item={v.id} onClick={() => setId(v.id)}>{v.name}</button>)}</div>
        <div className="page" key={x.id}>{kind && practice?.[kind] && !off ? <div className="pw"><BeatQuestHowtoPic x={x} />{practiceHint ? <small className="try" role="status">{beatQuestGuideWords(practiceHint)}</small>
          : <button type="button" className="try" data-bq-practice-try={kind} onClick={()=>{ if(beatQuestPracticeStart(kind)) onClose();else setPracticeHint('入口か地図から|試せます'); }}>やってみる</button>}</div> : <BeatQuestHowtoPic x={x} />}
          <div className="tx">{beatQuestGuideWords(x.t())}</div></div>
      </div>
    </ModalSheet>
  );
};
// 「遊び方」を開く木の札(縦横ボタンと同じ絵)
const BeatQuestHowtoButton = ({ at = 'head' }) => { // at … head 戦いの画面の頭 / hub 入口の絵の右上
  const [open, setOpen] = React.useState(false);
  return <>
    <ViewCss>{BEAT_QUEST_HOWTO_OPEN_CSS}</ViewCss>
    <button type="button" data-beat-quest-howto-open aria-haspopup="dialog" onClick={() => setOpen(true)} className={`bqhow-open ${at}`}>遊び方</button>
    {open ? <BeatQuestHowtoWindow onClose={() => setOpen(false)} /> : null}
  </>;
};
const BEAT_QUEST_HOWTO_OPEN_CSS = `
.bqhow-open{min-width:48px;min-height:44px;padding:0 6px;border:1px solid transparent;border-radius:0;background:none;border-image:url(images/ui/beat-quest-battle/battle-btn.png) 24 fill/9px stretch;color:#fff3d5;font-size:11px;font-weight:900;line-height:1.2;white-space:nowrap}
.bqv-camp .bqv-mast .bqhow-open{border:1px solid transparent;border-image:url(images/ui/beat-quest-battle/battle-btn.png) 24 fill/9px stretch}
.bqhow-open.hub{position:absolute;z-index:6;right:8px;top:8px;min-width:72px;font-size:13px}
@container bqcamp (max-width:430px){.bqv-camp .bqv-mast .mh-screen-head>button.-ml-1>span{font-size:0}.bqv-camp .bqv-mast .mh-screen-head>button.-ml-1>span::after{content:"戻る";font-size:11px}} /* 札が3つ(遊び方・音量・横画面)並ぶので、狭い画面では戻る字を短くする(読み上げの名前は「ビートクエストへ」のまま) */
@container bqcamp (max-width:350px){.bqv-camp .bqv-mast:has(.bqhow-open) h2{visibility:hidden}} /* 狭い画面では、頭の名前より札を優先する */
.mhbh-stage:has(.mhbh-boss) .bqhow-open.hub{right:auto;left:8px;top:92px}
`;
const BEAT_QUEST_HOWTO_CSS = `
.bqhow{display:grid;grid-template-rows:auto auto 1fr;gap:8px;height:min(500px,calc(100cqh - 148px));min-height:0;color:var(--bqs-ink)}
.bqhow button{min-width:0;min-height:44px;padding:0 2px;border:1px solid transparent;border-radius:0;border-image:var(--bqs-wood) 24 fill/9px stretch;color:#fff1d0;font-size:13px;font-weight:900;line-height:1.2;white-space:nowrap}
.bqhow .tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.bqhow .tabs button{font-size:min(16px,4.1vmin);padding-inline:2px}
.bqhow .names{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;align-content:start}.bqhow .names button{min-height:44px}.bqhow .names:has([data-beat-quest-howto-item="weekly"]){grid-template-columns:repeat(4,minmax(0,1fr))}.bqhow .names:has([data-beat-quest-howto-item="weekly"]) button{font-size:clamp(10px,3vw,12px)}
.bqhow .tabs button[aria-selected="true"],.bqhow .names button[aria-pressed="true"]{border-image:var(--bqs-green) 32 fill/12px stretch;color:#ffe25c}
.bqhow .page{display:flex;flex-direction:column;justify-content:center;gap:10px;min-height:0;overflow-y:auto}
.bqhow .pw{position:relative;display:flex;flex-direction:column;flex:0 1 auto;min-height:0}.bqhow .pw .pic{padding-right:124px}.bqhow .pw .pic b{white-space:nowrap}.bqhow .pw .try{position:absolute;right:10px;top:50%;translate:0 -50%;width:108px;min-height:48px}.bqhow .pw button.try{font-size:16px;border-image:var(--bqs-green) 32 fill/12px stretch;color:#ffe25c}.bqhow .pw small.try{display:grid;place-content:center;text-align:center;font-size:12px;font-weight:800;color:#fff1d0}
.bqhow .tx{text-align:center}.bqhow .tx b{font-size:16px;font-weight:900;line-height:1.5}.bqhow .tx b>span+span{margin-top:4px}
.bqhow .bqnd,.bqhow .pic{flex:0 0 158px;height:158px;overflow:hidden}
.bqhow .pic{display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:8px;background:#2f3a2f url('images/ui/beat-quest-battle/battle-header.png') center/cover;color:#fff1d0;box-shadow:inset 0 0 0 2px #3a1a0c}
.bqhow .pic>img{max-width:100%;max-height:100%;object-fit:contain}.bqhow .pic .act{width:104px;height:104px}
.bqhow .pic dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;width:min(280px,100%);margin:0;font-size:13px;font-weight:900;align-items:center}.bqhow .pic dd{margin:0;height:12px;background:#15100b}.bqhow .pic dd i{display:block;height:100%;background:#ffd23f}
.bqhow .pic .row{display:flex;align-items:center;gap:10px}.bqhow .pic .row>i{font-style:normal;font-size:20px;font-weight:900;color:#ffd23f}.bqhow .pic .lv{font-size:24px;font-weight:900;color:#ffd23f}
.bqhow .pic .bqv-flames{display:inline-flex}
.bqhow .pic .fc{display:block;flex:none;box-sizing:border-box;overflow:hidden;border:2px solid #d9b25c;border-radius:999px;background:#f3e3bd;box-shadow:0 0 0 2px #2c1a0c}.bqhow .pic .fc>*{display:block;width:100%!important;height:100%!important;max-width:none;object-fit:contain}
.bqhow .pic .cr{display:grid;grid-template-columns:auto auto;gap:8px 16px;align-items:center;font-style:italic;font-weight:900}.bqhow .pic .cr b{font-size:28px;line-height:1.1;color:#ffe75b;-webkit-text-stroke:5px #322018;paint-order:stroke}.bqhow .pic .cr .s{color:#7ff0ff}.bqhow .pic .cr em{font-style:normal;font-size:24px}
.bqhow .pic .bar{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;width:min(300px,100%);font-size:13px;font-weight:900}.bqhow .pic .bar span{position:relative;height:16px;background:#15100b;box-shadow:0 0 0 2px #7a5a34}.bqhow .pic .bar i{position:absolute;left:0;top:0;bottom:0;background:#b07a3a}.bqhow .pic .bar .add{background:#ffd23f}.bqhow .pic .bar b{font-size:20px;color:#ffd23f}
.bqhow .pic .exs{display:grid;gap:14px;justify-items:center;width:100%}.bqhow .pic .exg{display:flex;justify-content:space-between;align-items:center;width:min(300px,100%);height:48px;padding:0 14px;box-sizing:border-box;background:#ff6fae;box-shadow:0 0 0 3px #fff,0 0 0 5px #1b0f05;transform:skewX(-6deg)}.bqhow .pic .exg b{font-size:20px;font-style:italic;color:#fff;-webkit-text-stroke:4px #1b0f05;paint-order:stroke}
.bqhow .pic .el{display:grid;gap:10px;justify-items:center}.bqhow .pic .el p{display:flex;align-items:center;gap:6px;margin:0}.bqhow .pic .el i{font-style:normal;font-size:13px;color:#ffd23f}.bqhow .pic .el .e{display:grid;justify-items:center;gap:1px;font-size:11px;line-height:1.2;font-weight:900}.bqhow .pic .el small{font-size:11px;font-weight:700}
.bqhow .pic .pt{display:grid;gap:7px;width:min(250px,94%)}.bqhow .pic .pt p{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0;font-size:13px;font-weight:900}.bqhow .pic .pt b{font-size:28px;line-height:1.1;color:#ffd95a;-webkit-text-stroke:4px #322018;paint-order:stroke}.bqhow .pic .pt strong{font-size:16px}.bqhow .pic .pt em{font-style:normal;font-size:14px;color:#ffe25c}.bqhow .pic .pt>i{position:relative;display:block;height:8px;background:linear-gradient(90deg,#4a2f1c 47%,#f0b93a 47%);box-shadow:0 0 0 2px #15100b}.bqhow .pic .pt u{position:absolute;left:61%;top:-5px;width:6px;height:18px;margin-left:-3px;background:#fff;box-shadow:0 0 0 2px #15100b}
.bqhow-again{flex:1 1 0;min-width:0;margin:0;align-self:center;text-align:center;font-size:13px;font-weight:800;line-height:1.45;color:#fff2d3;word-break:keep-all;overflow-wrap:anywhere}
.bqhow .pic .rk{align-items:flex-end}.bqhow .pic .rk span{position:relative;display:block}.bqhow .pic .rk b{position:absolute;right:-4px;bottom:-2px;padding:0 5px;background:#15100b;color:#ffd23f;font-size:16px;line-height:22px}
@container bqSheet (max-height:600px) and (max-aspect-ratio:1/1){.bqhow{gap:5px}.bqhow .names button{font-size:11px}.bqhow .bqnd{flex-basis:158px;zoom:.72}.bqhow .pic{flex-basis:112px;height:112px;zoom:1}.bqhow .pic{padding:4px}.bqhow .pic .act{width:72px;height:72px}.bqhow .pic dl{gap:1px 10px;font-size:11px}.bqhow .pic .el{gap:4px}.bqhow .pic .el .e{gap:0}.bqhow .pic .el .e :is(svg,img){width:26px!important;height:26px!important}.bqhow .pic .el p{gap:4px}.bqhow .pic .exs{gap:6px}.bqhow .pic .exg{height:32px}.bqhow .page{gap:6px}.bqhow .tx b{font-size:13px}}
@container bqSheet (min-aspect-ratio:1/1){.bqhow{grid-template:auto 1fr/minmax(0,1fr) minmax(0,1fr);gap:6px 10px}.bqhow .names button{font-size:12px}.bqhow .page{grid-area:1/2/3/3;gap:8px}.bqhow .pic{flex-shrink:1;min-height:72px}/* 横: 文が長い項目は、絵の枠の方を縮めて、送らずに全部見せる */.bqhow .bqnd{flex-basis:158px;zoom:.72}.bqhow .pic{flex-basis:114px;height:114px;padding:4px}.bqhow .pic .act{width:80px;height:80px}.bqhow .pic dl{gap:2px 10px;font-size:11px}.bqhow .pic .el{gap:4px}.bqhow .pic .el .e{gap:0}.bqhow .pic .el .e :is(svg,img){width:26px!important;height:26px!important}.bqhow .pic .el p{gap:4px}.bqhow .pic .exs{gap:6px}.bqhow .pic .exg{height:32px}.bqhow .tx b{font-size:15px}}
@container bqSheet (min-aspect-ratio:1/1) and (max-width:640px){.bqhow .page{gap:4px}.bqhow .pic{min-height:60px}.bqhow .tx b{font-size:13px;line-height:1.3}.bqhow .tx b>span+span{margin-top:2px}}
`;
