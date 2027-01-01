// ── ビートクエスト体験版の終わりの1枚(通しの点検 N35・2026-12-27) ──
// 第1章の最後の話を初めて終え、お話を見終えた時に1回出る。旅のなかまの勇姿と、まだ遊べる物への入口。保存は増やさない
//   開くのは beatQuestTrialByeOpen()(80-screen-rhythm-quest.jsx の結果の画面から)。見ずに閉じた人には、入口と地図の終わりの札が残る
//   行き先を押すと 'mh-beat-quest-bye-go' を送り、クエストの画面(戦う話・装備)と地図(修行の場)が受ける
const BEAT_QUEST_TRIAL_BYE = (() => { let v = false; const on = new Set(); return { get: () => v, set: (x) => { v = !!x; on.forEach((f) => f(v)); }, subscribe: (f) => { on.add(f); return () => on.delete(f); } }; })();
const beatQuestTrialByeOpen = () => { if (beatQuestTrialForm()) BEAT_QUEST_TRIAL_BYE.set(true); };
// 話 no が、体験版で遊べる最後の話か
const beatQuestTrialLast = (no) => { const at = beatQuestStoryChapterAt(BEAT_QUEST_TRIAL_LAST_CHAPTER); return beatQuestTrialForm() && !!at && no === at.base + at.ch.episodes.length; };
const BEAT_QUEST_TRIAL_BYE_CSS = `
.mhbqe{position:fixed;inset:0;z-index:31400;container:bye/size;overflow:hidden;background:#2a1a10;color:#2f2417}
.mhbqe>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%}
.mhbqe>.in{position:absolute;inset:0;display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr);gap:8px;padding:calc(var(--mh-sa-top,0px) + 14px) max(12px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 12px) max(12px,var(--mh-sa-left,0px))}
.mhbqe h2{justify-self:center;margin:0;padding:4px 26px 6px;border-block:2px solid #e9c25f;background:#2a170bd9;color:#ffe9ae;font:900 26px/1.3 serif;letter-spacing:.08em;text-align:center;animation:bqeIn .5s cubic-bezier(.2,1.4,.4,1) both}
.mhbqe h2 small{display:block;font:800 13px/1.4 sans-serif;letter-spacing:.02em;color:#fff6dc}
.mhbqe .team{min-height:0;display:flex;align-items:flex-end;justify-content:center;gap:0}
.mhbqe .team>span{position:relative;flex:0 1 min(33%,46cqh);min-width:0;container-type:inline-size;display:flex;flex-direction:column;align-items:center;animation:bqeUp .5s calc(.25s + var(--i)*.16s) cubic-bezier(.2,1.3,.4,1) both}
.mhbqe .team .art{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 6px 5px #0007)}
.mhbqe .team .art{position:relative;bottom:var(--up,0px)}.mhbqe .team>span::before{content:"";position:absolute;left:9%;right:9%;bottom:calc(27px + var(--up,0px));height:15cqw;border-radius:50%;background:radial-gradient(closest-side,#140c06d9,#140c06b0 50%,#140c0600)}
.mhbqe .team b{position:relative;height:34px;max-width:100%;box-sizing:border-box;padding:2px 4px;border-radius:8px;background:#2a170bd9;color:#fff6dc;font-size:clamp(9px,calc((100cqw - 10px)/var(--n)),13px);line-height:16px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mhbqe .team b small{display:block;padding:0 6px;line-height:14px;font-size:11px;color:#ffd98a}
.mhbqe .pp{padding:10px 12px;border:1px solid #674b2a;border-left:4px solid #86633b;background:#f6ecd5;box-shadow:0 2px 0 #553c2d}
.mhbqe .pp p{margin:0 0 6px;font-size:13px;font-weight:700;line-height:1.5;text-align:center;word-break:auto-phrase}
.mhbqe .go{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:8px}
.mhbqe .go button{position:relative;height:84px;min-width:0;padding:0;overflow:hidden;border:2px solid #7a5a32;border-radius:12px;background:#3a2a1a;box-shadow:0 3px 0 #3f2b15}.mhbqe .go button:active{transform:translateY(3px);box-shadow:none}
.mhbqe .go img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mhbqe .go span{position:absolute;left:0;right:0;bottom:0;padding:3px 2px 4px;background:#24150bdb;color:#fff6dc;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap}.mhbqe .go small{display:block;font-size:11px;font-weight:700;color:#ffd98a}
.mhbqe .pp>.mhg-plate{width:100%;margin:0 0 4px}
@container bye (max-aspect-ratio:1/1){.mhbqe .team{margin-inline:-12px;padding-inline:8px}.mhbqe .team>span{flex-basis:33.33%}.mhbqe .team .art{width:113%;max-width:none;margin-inline:-6.5%}}
@container bye (max-aspect-ratio:1/1) and (min-height:640px){.mhbqe>.bg{inset:auto auto 0 50%;width:auto;height:150%;max-width:none;translate:-43% 0}.mhbqe .team>span:nth-child(2):not(:last-child){--up:70cqw}.mhbqe .team>span:nth-child(2):not(:last-child) .art{width:98%;margin-inline:1%}} /* 縦は、入口と同じ三角の並び(奥は87%)。名前は下の段にそろえる。絵は1.5倍に寄せて、奥の1体の足もとまで石畳が来るように(等倍だと、太鼓の台の前に浮いて見えた)。背の低い縦は、奥に地面が無いので横に並べる */
@container bye (max-height:350px){.mhbqe .pp{padding:8px}.mhbqe .go{gap:4px}.mhbqe .go span{font-size:11px;letter-spacing:-.05em}.mhbqe .go small{font-size:10px}}
@container bye (max-width:350px){.mhbqe .go span{font-size:11px}.mhbqe .go small{font-size:10px}.mhbqe h2{font-size:20px}.mhbqe .go button{height:68px}}
@container bye (min-aspect-ratio:6/5){
.mhbqe>.in{grid-template:"t p" auto "m p" minmax(0,1fr)/minmax(0,1fr) minmax(280px,42%);column-gap:14px}.mhbqe h2{grid-area:t;font-size:22px}.mhbqe .team{grid-area:m}.mhbqe .pp{grid-area:p;align-self:center}
.mhbqe .team>span{flex-basis:min(33%,58cqh)}
}
@keyframes bqeIn{from{opacity:0;transform:scale(1.5)}}@keyframes bqeUp{from{opacity:0;transform:translateY(26px)}}
@media(prefers-reduced-motion:reduce){.mhbqe *{animation:none!important}}
`;
const BEAT_QUEST_GEAR_VIEW = { v: '' }; // 装備の画面を、合体技の一覧から開く時の印(読んだら消す)
const beatQuestTrialByeGo = (at) => { if (at === 'combo') BEAT_QUEST_GEAR_VIEW.v = 'combo'; window.dispatchEvent(new CustomEvent('mh-beat-quest-bye-go', { detail: at })); };
const BeatQuestTrialByeHost = () => {
  const [open, setOpen] = React.useState(() => BEAT_QUEST_TRIAL_BYE.get());
  React.useEffect(() => BEAT_QUEST_TRIAL_BYE.subscribe(setOpen), []);
  React.useEffect(() => () => BEAT_QUEST_TRIAL_BYE.set(false), []);
  return open ? <BeatQuestTrialBye onGo={(at) => { BEAT_QUEST_TRIAL_BYE.set(false); if (at) beatQuestTrialByeGo(at); }} /> : null;
};
const BeatQuestTrialBye = ({ onGo }) => {
  const calm = useBeatQuestCalm('bye'), st = BEAT_QUEST_STORE.get(), list = beatQuestComboShown(), found = list.filter((c) => ((st.combo && st.combo.found) || []).includes(c.id)).length;
  const small = (src) => (typeof mhSmallArt === 'function' ? mhSmallArt(src) : src);
  const tiles = [['lap', 'クエストバトル', '勝った話で連戦', 'images/story-bg/bq_great_rock.webp'], ['train', '修行の場', 'Lv を上げる', 'images/story-bg/bq_windmill_hill.webp'], ['combo', '合体技', `${found} / ${list.length}`, 'images/story-bg/bq_whisper_cave.webp']];
  return (
    <div data-beat-quest-trial-bye className="mhbqe" role="dialog" aria-modal="true" aria-label="体験版の終わり"><ViewCss>{BEAT_QUEST_TRIAL_BYE_CSS}</ViewCss><BeatQuestCalmGuard calm={calm} />
      <img className="bg" src="images/story-bg/bq_village_festival.webp" alt="" draggable={false} />
      <div className="in">
        <h2>{BEAT_QUEST_TRIAL_END.title}<small>太鼓の音を、取りもどした</small></h2>
        <div className="team" data-bq-room="tier">{st.party.members.map((m, i) => <span key={m.sp + i} style={{ '--i': i, '--n': [...String(m.name || beatQuestMonName(m.sp))].length }}><BeatQuestBody m={m} className="art" /><b>{m.name || beatQuestMonName(m.sp)}<small>Lv.{beatQuestLevelOf(m.exp, m.aw).lv}</small></b></span>)}</div>
        <div className="pp">
          <p>{(BEAT_QUEST_TRIAL_END.text.match(/[^。]+。?/g) || []).map((t) => <span key={t} style={{ display: 'inline-block' }}>{t}</span>)}</p>
          <div className="go">{tiles.map(([at, name, sub, pic]) => <button key={at} type="button" data-beat-quest-bye-go={at} onClick={() => onGo(at)}><img src={small(pic)} alt="" draggable={false} /><span>{name}<small>{sub}</small></span></button>)}</div>
          <PlateButton data-beat-quest-bye-close onClick={() => onGo('')}>地図へ ▶</PlateButton>
        </div>
      </div>
    </div>
  );
};
