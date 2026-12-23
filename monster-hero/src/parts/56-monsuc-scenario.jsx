// ===== モンヒロサクセス: ストーリー選択(シナリオを選ぶ段) =====
// 2026-11-14 社長: シナリオは今後増やす。いまのシナリオの名前は「ヒーローへの道」。参考のストーリー選択の画面
//   (docs/reference/line-mf/scenario-select-2026-11-14/)に合わせて、育成を始める前にシナリオを選ぶ段を作る。
//   止め絵: docs/progress/player-raise/shots/scenario-2026-11-14/scenario-select-mock.png(社長に見せ済み・案のまま)
// 2026-11-18 社長: キービジュアルは町の絵+助手のコラージュが「作りが雑」なので差し替え。
//   背景はファームの絵(images/story-bg/monsuc_farm.webp。社長が承認した生成絵)にして、
//   上に立てるのは助手ではなくゲーム本物のモンスター(cast はモンスターの id。msxMonImg で引く)
// 保存: 途中の育成 mh_monsuc_run_v1 に scn(シナリオの id)を足すだけ。無い保存・知らない id は 'hero' として読む(msxScenarioId)
const MSX_STORIES = Object.freeze([
  Object.freeze({
    id: 'hero', name: 'ヒーローへの道', en: 'ROAD TO HERO', badge: 'ヒーローズファイナル',
    lead: ['町の育成場で、きみと1体のモンスターの物語が始まる。', '大会で勝ち、修行で技を覚え、仲間と強くなろう。', 'めざすはヒーローズファイナル——ヒーローと呼ばれる日まで。'],
    about: 'デビュー戦から始まり、ジュニア・ミドル・プロの3つの期を経て、最後は「ヒーローズファイナル」に挑む、モンヒロサクセスのいちばん最初のお話。',
    rows: Object.freeze([
      ['📅', '流れ', 'デビュー期 → ジュニア期 → ミドル期 → プロ期 → ヒーローズファイナル(3戦)'],
      ['🏆', '大会', 'モンスターダービー/四大大会/季節の賞 ほか。賞金ランクは ルーキー〜ヒーローの9段'],
      ['👥', '登場人物', '助手(育成ごとに1人選べる)・イッサ博士・ライバルたち'],
      ['🎯', '目指すもの', 'ヒーローズファイナルの決勝に勝って「ヒーロー」に。'],
    ]),
    cast: Object.freeze({ left: 'Suezo', center: 'Mocchi', right: 'Ark' }),
  }),
]);
const msxScenarioId = (id) => (MSX_STORIES.some((x) => x.id === id) ? id : 'hero');
const msxScenarioOf = (id) => MSX_STORIES.find((x) => x.id === msxScenarioId(id)) || MSX_STORIES[0];

const MSX_SCN_CSS = `
.msx .scn{position:relative;display:flex;flex-direction:column;flex:1 1 0;min-height:0;overflow:hidden;background:#1e1b4b}
.msx .scn-hd{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#2a2118;color:#fde68a;font-weight:900;font-size:16px;flex:none}
.msx .scn-hd small{font-size:13px;color:#fde68a}
.msx .scn-sc{position:relative;flex:1 1 0;min-height:0;overflow:hidden}
.msx .scn-sc>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.msx .scn-sc .who{position:absolute;object-fit:contain;pointer-events:none;filter:drop-shadow(0 3px 3px #1a2e05aa)}
/* モンスターはファーム背景の中央の草地に立てる。足元は手前の柵より奥(下から約1/4)、左右は少し奥で小さめ(遠近) */
.msx .scn-sc .who.l{left:3%;bottom:20%;height:30%;z-index:2}
.msx .scn-sc .who.r{right:2%;bottom:19%;height:32%;z-index:2}
/* 2026-12-05 r1205-045(AIっぽさをなくす手本): 下の紫の箱(4行の説明)をやめたぶん、モンスターを大きく手前へ。主役は場面の絵とモンスター */
.msx .scn-sc .who.c{left:50%;transform:translateX(-50%);bottom:11%;height:46%;z-index:1;animation:msxScnBob 3.2s ease-in-out infinite}
@keyframes msxScnBob{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-6px)}}
/* 題は縁取りの字(モンサクの判子の字 .v-stamp と同じ手作りの味)。ぼかした光・グラデーションの字にしない。空の上に置き、モンスターに重ねない。
   題の下は「めざす物」の1行だけ(濃い帯の上)。長い紹介は「ストーリー詳細」の窓へ */
.msx .scn-tx{position:absolute;z-index:3;left:0;right:0;top:5%;display:flex;flex-direction:column;align-items:center;gap:10px}
.msx .scn-ti{text-align:center}
.msx .scn-ti b{position:relative;z-index:0;display:block;font-size:clamp(34px,11vw,46px);font-weight:900;letter-spacing:1px;line-height:1.1;white-space:nowrap;color:#fde047;transform:rotate(-3deg)}
/* 縁取りは後ろに同じ字をもう1枚(太い線)。字そのものに線を引くと、細い書体では線が地の色を食って黄が見えなくなる */
.msx .scn-ti b::before{content:attr(data-t);position:absolute;left:0;right:0;top:0;z-index:-1;color:#9a3412;-webkit-text-stroke:7px #9a3412;text-shadow:0 5px 0 #7c2d12}
.msx .scn-goal{padding:3px 12px;border-radius:8px;background:#0b0920cc;color:#fff;font-size:13px;font-weight:900;line-height:1.5;white-space:nowrap}
.msx .scn-goal b{color:#fde047}
.msx .scn-dt{position:absolute;z-index:3;left:0;right:0;bottom:8px;text-align:center;color:#fff;font-size:11px;font-weight:700}
.msx .scn-note{display:inline-block;background:#0b0920cc;border-radius:8px;padding:2px 10px;color:#e2e8f0}
.msx .scn-dt i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#fff;margin:0 3px 4px}
.msx .scn-dt i.off{width:4px;height:4px;opacity:.6}
/* 下の列: 副(薄い板・左)と主(橙の板・右)。同じ幅・同じ高さ(ui-rules §3)。白いふちの白いボタンが主より目立っていたのをやめた。地は見出しと同じ木の茶 */
.msx .scn-ft{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:center;padding:10px 12px calc(6px + env(safe-area-inset-bottom));background:#2a2118;flex:none}
.msx .scn-ft .mhg-plate{min-height:48px;width:100%}
/* 戻るはほかのモンサクの画面と同じ丸い形にそろえる(金色の四角だった。r1119-049 窓-33) */
.msx .scn-hd .bk{flex:none;display:inline-flex;align-items:center;min-height:36px;background:#2b3348;color:#fff;border:0;border-radius:99px;font-weight:900;font-size:11px;padding:4px 10px;margin-right:10px}
.msx .land .scn-tx,.msx.land .scn-tx{right:42%}
.msx .land .scn-sc>.bg,.msx.land .scn-sc>.bg{object-position:center 68%}
.msx .land .scn-sc .who.c,.msx.land .scn-sc .who.c{left:auto;right:19%;transform:none;bottom:2%;height:84%;animation:none}
.msx .land .scn-sc .who.r,.msx.land .scn-sc .who.r{right:1%;bottom:2%;height:64%}
.msx .land .scn-sc .who.l,.msx.land .scn-sc .who.l{display:none}
@media (orientation:landscape) and (max-height:520px){
.msx .scn-tx{right:42%}
.msx .scn-sc>.bg{object-position:center 68%}
.msx .scn-sc .who.c{left:auto;right:19%;transform:none;bottom:2%;height:84%;animation:none}
.msx .scn-sc .who.r{right:1%;bottom:2%;height:64%}
.msx .scn-sc .who.l{display:none}
}
.msx .scn-win{position:absolute;inset:0;z-index:30;background:#0008;display:flex;align-items:center;justify-content:center;padding:28px 18px}
/* 窓は「題 → 中身(ここだけ送る)→ 足の閉じる」(ui-rules §14)。閉じるが中身の下にあって、送らないと見えなかった */
.msx .scn-win .in{display:flex;flex-direction:column;width:100%;max-height:100%;overflow:hidden;background:#fffbeb;border:4px solid #c2410c;border-radius:14px;color:#1f2937}
.msx .scn-win .in-b{flex:1 1 auto;min-height:0;overflow-y:auto;padding:0 16px 4px}
.msx .scn-win .in-f{flex:none;padding:8px 16px 10px;border-top:1px solid #e7d7b5}
.msx .scn-win h3{flex:none;margin:0;padding:12px 16px 8px;text-align:center;font-size:20px;font-weight:900;color:#9a3412}
.msx .scn-win p{margin:0 0 10px;font-size:13px;line-height:1.7}
.msx .scn-win .k{font-size:13px;font-weight:900;color:#c2410c;margin-top:4px}
.msx .scn-win .v{font-size:13px;line-height:1.6;margin-bottom:8px}

`;

// ストーリー選択の画面。value: いま選んでいるシナリオの id。onNext(id): 次へ(育てるモンスターを選ぶ段)。ctx: みゅあの説明(tut.scn)に渡す呼び名など
function MsxScenarioSelect({ value, onBack, onNext, ctx }) {
  const [idx, setIdx] = useState(() => Math.max(0, MSX_STORIES.findIndex((x) => x.id === msxScenarioId(value))));
  const [detail, setDetail] = useState(false);
  const sc = MSX_STORIES[idx] || MSX_STORIES[0];
  const n = MSX_STORIES.length;
  const mon = (mid) => (typeof msxMonImg === 'function' ? msxMonImg(mid) : ''); // 背景に立てるモンスターの全身絵(ゲーム本物の絵)
  const many = n > 1;
  return (
    <div className="scn" data-msx-scenario={sc.id}>
      <style>{MSX_SCN_CSS}</style>
      <div className="scn-hd"><button type="button" className="bk" data-mh-back onClick={onBack}>← 戻る</button><span>ストーリー選択</span>{many ? <small>ストーリー {idx + 1}/{n}</small> : null}</div>{/* 1本だけのときは「1/1」も点も出さず、下の「準備中」の1文だけで伝える(再点検 msx-S0: 同じことを3か所で言っていた) */}
      <div className="scn-sc">
        <img className="bg" src="images/story-bg/monsuc_farm.webp" alt=""/>
        {sc.cast.left ? <img className="who l" src={mon(sc.cast.left)} style={monsterArtStyle(mon(sc.cast.left))} alt=""/> : null}
        {sc.cast.right ? <img className="who r" src={mon(sc.cast.right)} style={monsterArtStyle(mon(sc.cast.right))} alt=""/> : null}
        {sc.cast.center ? <img className="who c" src={mon(sc.cast.center)} style={monsterArtStyle(mon(sc.cast.center))} alt=""/> : null}
        <div className="scn-tx">
          <div className="scn-ti"><b data-t={sc.name}>{sc.name}</b></div>
          <div className="scn-goal">目指すは <b>{sc.badge}</b></div>
        </div>
        <div className="scn-dt">
          {many ? <div>{MSX_STORIES.map((x, i) => <i key={x.id} className={i === idx ? '' : 'off'}/>)}</div> : null}
          {many ? null : <span className="scn-note">ほかのストーリーは準備中です</span>}
        </div>
        {many ? <>
          <button type="button" aria-label="前のストーリー" onClick={() => setIdx((i) => (i + n - 1) % n)} style={{ position: 'absolute', left: 4, top: '44%', background: 'none', border: 0, color: '#fff', fontSize: 28, opacity: 0.8 }}>◀</button>
          <button type="button" aria-label="次のストーリー" onClick={() => setIdx((i) => (i + 1) % n)} style={{ position: 'absolute', right: 4, top: '44%', background: 'none', border: 0, color: '#fff', fontSize: 28, opacity: 0.8 }}>▶</button>
        </> : null}
      </div>
      <div className="scn-ft">
        <PlateButton thin onClick={() => setDetail(true)} data-msx-scenario-detail>ストーリー詳細</PlateButton>
        <PlateButton tone="orange" onClick={() => onNext(sc.id)} data-msx-scenario-next>次へ ▶</PlateButton>
      </div>
      {detail ? (
        <div className="scn-win" onClick={() => setDetail(false)}>
          <div className="in" onClick={(e) => e.stopPropagation()}>
            <h3>{sc.name}</h3>
            <div className="in-b">
            {/* 場面の上にあった紹介(3行)はここへ移した。場面には題と「めざす物」の1行だけ */}
            <p style={typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined}>{sc.lead.map((t, i) => <React.Fragment key={i}>{i ? <br/> : null}{typeof jaWrap === 'function' ? jaWrap(t) : t}</React.Fragment>)}</p>
            <p>{sc.about}</p>
            {sc.rows.map(([, k, v]) => <React.Fragment key={k}><div className="k">{k}</div><div className="v">{v}</div></React.Fragment>)}
            </div>
            <div className="in-f"><PlateButton thin wide onClick={() => setDetail(false)}>閉じる</PlateButton></div>
          </div>
        </div>
      ) : null}
      {typeof MsxBetaTalk === 'function' ? <MsxBetaTalk keys={['scn']} ctx={ctx}/> : null}
    </div>
  );
}
