// ==================== ビートクエストのターン制の戦いの部品(T1・2026-12-11) ====================
// クエストの画面(80-screen-rhythm-quest.jsx の BeatQuestScreen)の中で、戦いの途中だけ出す部品。画面そのものではないので 39 番台に置く
// 計算は 39-beat-quest-turn.jsx、戦いの状態(保存しない)は 80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE.battle。台帳 r1211-023・r1211-026。
// 画面: 上に敵(実装済みのマスモンの全身の絵・体力)・番の順(素早さ順・敵も含む)・3体のパーティ・下の板
//   味方の番 … 技を4つから選んで「この技で攻撃 ▶」→ 技の短い譜面(演奏画面)
//   敵の番   … 敵の技の予告(全体に少しずつ / 1体に大きく)→「防ぐ ▶」→ 敵の技の短い譜面
//   終わり   … 勝ち負け・与えたダメージ・経験値 →「戻る」
// 技を叩き終えて戻ると、直前の番の結果(成績・ダメージ / 防いだ割合・傷)と当たりの動きを出す。

const BEAT_QUEST_BATTLE_CSS = `
.mhqb-foe{position:relative;flex:1 0 200px;min-height:200px;border-radius:16px;border:1px solid #3b3566;background:radial-gradient(90% 70% at 50% 60%,#2a1650,#140f2a);overflow:hidden}
.mhqb-foe img.art{position:absolute;left:50%;bottom:0;height:92%;max-width:80%;transform:translateX(-50%);object-fit:contain}
.mhqb-foe img.art.hit{animation:mhqbHit .6s ease-out}
@keyframes mhqbHit{0%{filter:brightness(2.2)}20%{transform:translateX(calc(-50% - 10px))}40%{transform:translateX(calc(-50% + 8px))}60%{transform:translateX(calc(-50% - 4px))}100%{transform:translateX(-50%);filter:none}}
.mhqb-foe .tag{position:absolute;left:12px;top:12px;right:12px}
.mhqb-foe .tag b{font-size:16px;font-weight:900}
.mhqb-foe .tag small{margin-left:6px;font-size:11px;font-weight:700;color:#fca5a5}
.mhqb-hp{height:8px;margin-top:4px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
.mhqb-hp i{display:block;height:100%}
.mhqb-num{font-size:11px;font-weight:700;color:#e2e8f0;font-variant-numeric:tabular-nums}
.mhqb-order{display:flex;align-items:center;gap:4px;min-height:36px}
.mhqb-order small{font-size:11px;font-weight:700;color:#cbd5e1;margin-right:4px}
.mhqb-order img{width:32px;height:32px;border-radius:8px;border:1px solid #3b3566;background:#1e1a36;object-fit:cover}
.mhqb-order img.now{border:2px solid #fde047}
.mhqb-order img.foe{border-color:#f87171}
.mhqb-party{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-mem{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-mem.now{border:2px solid #fde047}
.mhqb-mem.down{opacity:.4}
.mhqb-mem.hurt{animation:mhqbHurt .5s ease-out}
@keyframes mhqbHurt{0%{background:#7f1d1d}30%{transform:translateX(-6px)}60%{transform:translateX(5px)}100%{transform:none;background:#1e1a36}}
.mhqb-mem img{width:44px;height:44px;border-radius:12px;object-fit:cover}
.mhqb-mem b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-mem .mhqb-hp{width:80%}
.mhqb-log{padding:8px 12px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;font-size:13px;font-weight:900;text-align:center;line-height:1.5}
.mhqb-log.foe{border-color:#93c5fd}
.mhqb-log.ally{border-color:#fde047}
.mhqb-panel{display:flex;flex-direction:column;gap:8px;padding:8px 16px calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #3b3566;background:#0f0b22}
.mhqb-panel h3{font-size:16px;font-weight:900}
.mhqb-panel .warn{font-size:13px;font-weight:700;color:#fca5a5}
.mhqb-techs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mhqb-tech{min-height:64px;padding:8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-tech:active{transform:translateY(3px);box-shadow:none}
.mhqb-tech[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tech b{display:block;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-tech small{display:block;font-size:11px;font-weight:700;color:#fde68a}
.mhqb-tech span{display:block;font-size:11px;font-weight:700;color:#cbd5e1}
`;

const beatQuestMonImg = (sp) => { const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null; return m ? m.imgUrl || '' : ''; };

const BeatQuestBattle = ({ st, onBack, onPlay }) => {
  const b = st.battle;
  const boss = BEAT_QUEST_TURN_BOSSES.find((x) => x.id === b.bossId) || BEAT_QUEST_TURN_BOSSES[0];
  const now = beatQuestTurnNow(b);
  const [pick, setPick] = React.useState(0);
  React.useEffect(() => { setPick(0); }, [now && now.who, now && now.i, b.round]);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const diffId = BEAT_QUEST_TIER_DIFF[b.tier] || 'HARD';
  const difficulty = typeof RHYTHM_DIFFICULTIES !== 'undefined' ? RHYTHM_DIFFICULTIES.find((d) => d.id === diffId) : null;
  const play = (tech, foe) => {
    const ts = beatQuestTechSong(tech, boss, b.tier, foe, diffId);
    if (!ts || !difficulty) return;
    onPlay(ts.song, difficulty, { damageScale: 1, quest: { turn: true, atMs: ts.atMs, techId: foe ? null : tech.id } });
  };
  const back = () => { void beatQuestTurnClose(); onBack(); };
  const mem = now && now.who === 'ally' ? b.members[now.i] : null;
  const techs = mem ? mem.techs.map((id) => beatQuestTechById(mem.sp, id)).filter(Boolean) : [];
  const foeTech = now && now.who === 'foe' ? beatQuestFoeTechNow(b) : null;
  const aim = foeTech && beatQuestTechTarget(foeTech) === 'one' ? beatQuestFoeAim(b) : -1;
  const nameOf = (m) => m.name || beatQuestMonName(m.sp);
  const orderIcons = (b.over ? [] : b.queue).map((q, k) => (q.who === 'foe'
    ? <img key={`f${k}`} className={`foe${k === 0 ? ' now' : ''}`} src={beatQuestFaceSrc(b.foe.sp)} alt="" />
    : <img key={`a${k}`} className={k === 0 ? 'now' : ''} src={beatQuestFaceSrc(b.members[q.i].sp)} alt="" />));
  return (
    <div data-mh-screen data-beat-quest data-beat-quest-battle className="mhbq"><style>{BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS}</style>
      <div style={{ padding: '8px 16px 0' }}><ScreenHead title="ビートクエスト" onBack={back} backLabel="ダンジョンへ" compact /></div>
      <div className="mhbq-body overflow-y-auto">
        <div data-beat-quest-foe className="mhqb-foe">
          <img key={`art${b.log.length}`} className={`art${last && last.k === 'ally' ? ' hit' : ''}`} src={beatQuestMonImg(b.foe.sp)} alt="" draggable={false} />
          <div className="tag"><b>{b.foe.name}</b><small>ボス・ラウンド {b.round}</small>
            <div className="mhqb-hp"><i style={{ width: `${(b.foe.hp / b.foe.hpMax) * 100}%`, background: '#ef4444' }} /></div>
            <div className="mhqb-num">{b.foe.hp.toLocaleString()} / {b.foe.hpMax.toLocaleString()}</div></div>
        </div>
        {orderIcons.length ? <div data-beat-quest-order className="mhqb-order"><small>番の順</small>{orderIcons}</div> : null}
        <div className="mhqb-party">
          {b.members.map((m, i) => (
            <div key={`${i}-${b.log.length}`} className={`mhqb-mem${now && now.who === 'ally' && now.i === i ? ' now' : ''}${m.hp <= 0 ? ' down' : ''}${last && last.k === 'foe' && last.v > 0 && (last.target === 'all' || aim === i) ? ' hurt' : ''}`}>
              <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} />
              <b>{nameOf(m)}</b>
              <div className="mhqb-hp"><i style={{ width: `${(m.hp / m.hpMax) * 100}%`, background: '#34d399' }} /></div>
              <span className="mhqb-num">{m.hp} / {m.hpMax}</span>
            </div>
          ))}
        </div>
        {last ? (
          <p data-beat-quest-log className={`mhqb-log ${last.k}`}>
            {last.k === 'ally' ? `「${last.tech}」 成績 ${last.rate}% → ${last.v.toLocaleString()} ダメージ` : `「${last.tech}」を ${last.rate}% 防いだ → 傷 ${last.v}`}
          </p>
        ) : null}
      </div>
      <div className="mhqb-panel">
        {b.over ? (<>
          <h3 data-beat-quest-over>{b.over === 'win' ? `${b.foe.name} 撃破!` : 'パーティが倒れた'}</h3>
          <p className="mhqb-num">与えたダメージ {b.dealt.toLocaleString()}{st.last && st.last.newBest ? '(今週の最大を更新)' : ''}・経験値 +{st.last ? st.last.exp : 0}</p>
          <PlateButton data-beat-quest-close onClick={() => { void beatQuestTurnClose(); }}>戻る</PlateButton>
        </>) : mem ? (<>
          <h3>{nameOf(mem)}の番</h3>
          <div data-beat-quest-techs className="mhqb-techs">
            {techs.map((t, k) => (
              <button key={t.id} type="button" className="mhqb-tech" aria-pressed={pick === k} onClick={() => setPick(k)}>
                <b>{t.name}</b><small>威力 {t.power}・{BEAT_QUEST_HABIT_NAME[t.habit] || ''}</small><span>譜面 {'★'.repeat(beatQuestTechStars(t))}{'☆'.repeat(3 - beatQuestTechStars(t))}</span>
              </button>
            ))}
          </div>
          <PlateButton data-beat-quest-attack disabled={!techs[pick]} onClick={() => play(techs[pick], false)}>この技で攻撃 ▶</PlateButton>
        </>) : foeTech ? (<>
          <h3>{b.foe.name}の「{foeTech.name}」</h3>
          <p className="warn">{aim >= 0 ? `${nameOf(b.members[aim])}に大きく` : '全員に少しずつ'}・叩いた成績で防ぐ</p>
          <PlateButton data-beat-quest-guard onClick={() => play(foeTech, true)}>防ぐ ▶</PlateButton>
        </>) : null}
      </div>
    </div>
  );
};
