// ===== モンヒロサクセスの「ベースモン」(2026-11-15 r1115-043 社長「ホームからベースモンの詳細を見られるように」) =====
//   ホームの札から開く。使えるベースモンの一覧 → 押すと、はじめる画面・育成中の「くわしく」と同じ部品 MsxMonDetail
//   (能力・素質・間合い適性・技の升目)。技の升の選びは、はじめる画面と同じ保存(mh_monsuc_techpick_v1)を読み書きする。
//   マスモン(育てた子)の詳細はマスモンボックスから開く(同じ部品)
const MSX_BMF_CSS = `
.msx .v-body>.bmf{position:relative;flex:1 1 150px;min-height:150px;margin:8px 0 0;border-radius:14px;overflow:hidden;border:2px solid #e7d3a8;box-shadow:0 4px 0 #5b4321;background:#3f6b3a}
.msx .bmf>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 62%}
.msx .bmf .who{position:absolute;object-fit:contain;pointer-events:none;filter:drop-shadow(0 3px 3px #1a2e05aa)}
.msx .bmf .who.c{left:50%;transform:translateX(-50%);bottom:6%;height:62%;max-height:260px;z-index:2}
.msx .bmf .who.l{left:4%;bottom:14%;height:44%;max-height:180px;z-index:1}
.msx .bmf .who.r{right:4%;bottom:14%;height:44%;max-height:180px;z-index:1}
.msx .v-body>.msx-scroll.bmf-list{flex:0 1 auto;margin-top:6px}
.msx .bmf-list .msx-bm-grid{margin-top:4px}
`;
function MsxBaseMons({ data, onClose }) {
  const SUC = msxSuc.SUC;
  const unlocked = Array.isArray(data.unlocked) ? data.unlocked : [];
  const [sp, setSp] = useState(null);
  const [tpAll, setTpAll] = useState(null);
  useEffect(() => { let on = true; msxReadTechPick().then((t) => { if (on) setTpAll(t); }).catch(() => { if (on) setTpAll(msxNormTechPick(null)); }); return () => { on = false; }; }, []);
  const picked = (data.meta && data.meta.picked) || {};
  let detail = null;
  if (sp) {
    const growType = typeof SUC.speciesType === 'function' ? SUC.speciesType(sp) : null;
    const startSt = typeof SUC.initStats === 'function' ? SUC.initStats(sp) : {};
    const preview = msxStartPreview(SUC, sp, growType, null, startSt);
    const apt = typeof msxAptOf === 'function' ? msxAptOf(sp) : ['C', 'C', 'C', 'C', 'C', 'C'];
    const tpSel = typeof SUC.techPickNorm === 'function' ? SUC.techPickNorm(tpAll && tpAll.base ? tpAll.base[sp] : null, sp) : {};
    const onTechPick = async (cell, id) => { const next = { ...tpSel, [cell]: id }; try { setTpAll(await msxWriteTechPick('base', sp, next)); } catch (e) { /* 書けなくても画面は動く */ } };
    detail = <MsxMonDetail pick={{ sel: tpSel, locked: () => false, onPick: onTechPick }} species={sp} name={msxMonName(sp)} sub="ベースモン" st={startSt} apt={apt} type={growType} grades={preview.grades} peak={preview.peak} power={preview.power} rank={preview.rank} onClose={() => setSp(null)} SUC={SUC}/>;
  }
  // 2026-12-05 r1205-045(AIっぽさをなくす手本): 一覧だけだと、使えるベースモンが少ないあいだ下が全部空いていた。
  // 牧場の絵を上に置き、空いた高さをぜんぶ絵に回す(助手ライフの部屋と同じ手: 絵は flex:1・一覧は中身の高さ)。
  // 絵に立つのは自分のベースモン(よく育てた順に3体まで)。「押すと…が見られます」の説明はやめ、数だけ出す
  const mon = (mid) => (typeof msxMonImg === 'function' ? msxMonImg(mid) : '');
  const stand = unlocked.slice().sort((x, y) => (Number(picked[y]) || 0) - (Number(picked[x]) || 0)).slice(0, 3);
  return (
    <>
      <style>{MSX_BMF_CSS}</style>
      <MsxHd back="戻る" onBack={onClose} title="ベースモン" right={`${unlocked.length}体`}/>
      <div className="v-body">
        <div className="bmf" data-msx-basemon-farm>
          <img className="bg" src="images/story-bg/monsuc_farm.webp" alt=""/>
          {stand[1] ? <img className="who l" src={mon(stand[1])} style={monsterArtStyle(mon(stand[1]))} alt=""/> : null}
          {stand[2] ? <img className="who r" src={mon(stand[2])} style={monsterArtStyle(mon(stand[2]))} alt=""/> : null}
          {stand[0] ? <img className="who c" src={mon(stand[0])} style={monsterArtStyle(mon(stand[0]))} alt=""/> : null}
        </div>
        <div className="msx-scroll bmf-list" data-msx-basemon-scroll>
        <div className="msx-bm-grid" data-msx-basemon-list>
          {unlocked.map((id) => (
            <button type="button" key={id} className="msx-bm" onClick={() => setSp(id)} data-msx-basemon={id}>
              <MsxMonFace species={id} alt=""/><b>{msxMonName(id)}</b>{picked[id] ? <small>育成 {picked[id]}回</small> : <small>まだ育てていない</small>}
            </button>))}
        </div>
        </div>
      </div>
      {detail}
    </>
  );
}
