// ===== ミッションから、その遊びの画面へ飛ぶ(2026-12-26 r1223-938) =====
//
// ・どこへ飛ぶかは、ミッションの定義(17 の DAILY_ROTATION_MISSIONS など)の go に、下の表の名前で書く。
//   いくつかの遊びで進むミッションは go:['battle','beat','card'] のように並べる。押すと「遊びを選ぶ」の窓が出る
// ・新しい遊びをミッションに足すとき: 下の表に1行 → 60-app.jsx の goFromMission に開き方(もうある入口の開き方をそのまま呼ぶ)
// ・飛んでも遊びは始めない(モードを選んだ所・入口まで)。チケットや回数が減る操作は人が押す
// ・まだ開いていない遊びは飛ばさず、開く条件を1行で出す(どれも開いていないときだけ)
//   screen … 着く画面(gameState)。この画面の「戻る」でミッションの同じ所へ戻る。'LIFE' は HOME に重ねる助手ライフ。
//            'SUCCESS' はミッションの上に重ねて開くモンヒロサクセス(閉じるとミッションがそのまま見える)
//   mode   … バトルのモード。名前は battleModeInfo から取る(正式名を2か所に書かない)
//   needs  … 60-app.jsx の missionGoOpen の印。真でなければまだ飛べない。lock … そのとき出す1行
//   instead … まだ開いていないとき、代わりに開く行き先
const MISSION_GO_WAYS = Object.freeze({
  battle:         { label:'モンヒロバトル', screen:'BATTLE_SYSTEM_SELECT' },
  beat:           { label:'モンヒロビート', screen:'RHYTHM_MODE_SELECT', needs:'beat' },
  card:           { label:'MFバトルカード', screen:'CARD_TOP', needs:'card' },
  quick:          { mode:BATTLE_MODE_QUICK, screen:'BATTLE_DIFFICULTY_SELECT', needs:'quick', lock:'チャレンジをクリアすると遊べます' },
  challenge:      { mode:BATTLE_MODE_CHALLENGE, screen:'BATTLE_DIFFICULTY_SELECT' },
  tactics:        { mode:BATTLE_MODE_TACTICS, screen:'BATTLE_DIFFICULTY_SELECT', needs:'tactics' },
  pro:            { mode:BATTLE_MODE_PRO, screen:'BATTLE_DIFFICULTY_SELECT', needs:'pro', lock:`ベースモン${PRO_ALLY_POOL_SIZE + 1}体で遊べます` },
  tacticsPro:     { mode:BATTLE_MODE_TACTICS_PRO, screen:'BATTLE_DIFFICULTY_SELECT', needs:'tacticsPro' },
  species:        { mode:BATTLE_MODE_SPECIES_CHALLENGE, screen:'SPECIES_CHALLENGE_SELECT', needs:'species', lock:SPECIES_CHALLENGE_UNLOCK_TEXT },
  tacticsSpecies: { mode:BATTLE_MODE_TACTICS_SPECIES, screen:'SPECIES_CHALLENGE_SELECT', needs:'tacticsSpecies' },
  extreme:        { label:'極限チャレンジ', screen:'EXTREME_DIFFICULTY_SELECT', needs:'extreme', instead:'quick' },
  masu:           { label:'マスモン一覧', screen:'MASU_MONS' },
  market:         { label:'マーケット', screen:'BREEDER_MARKET' },
  items:          { label:'アイテム', screen:'ITEM_INVENTORY' },
  life:           { label:'助手ライフ', screen:'LIFE', needs:'life' },
  friendHouse:    { label:'フレンドの家', screen:'LIFE', lifeTab:'visit', needs:'friendHouse' },
  dungeon:        { label:'ビートダンジョン', screen:'RHYTHM_DUNGEON', needs:'dungeon' },
  success:        { label:'モンヒロサクセス', screen:'SUCCESS', needs:'success' },
  expedition:     { label:'遠征', screen:'EXPEDITION', needs:'expedition' },
  // ミッション画面の中のタブ
  dailyTab:       { label:'デイリー', tab:'daily' },
  weeklyTab:      { label:'ウィークリー', tab:'weekly' },
});
const missionGoLabel = (id) => { const w = MISSION_GO_WAYS[id]; return !w ? '' : w.label || battleModeInfo(w.mode).label; };
const missionGoIds = (mission) => (Array.isArray(mission?.go) ? mission.go : mission?.go ? [mission.go] : []).filter((id) => !!MISSION_GO_WAYS[id]);
// open … { 印: いま飛べるか }。返すのは { ways: いま飛べる行き先の名前, lock: どれも開いていないときの1行 }
const missionGoPlan = (mission, open = {}) => {
  const ok = (id) => !MISSION_GO_WAYS[id].needs || open[MISSION_GO_WAYS[id].needs] === true;
  const ids = [...new Set(missionGoIds(mission).map((id) => (!ok(id) && MISSION_GO_WAYS[id].instead) || id))];
  const ways = ids.filter(ok);
  return { ways, lock: ways.length ? '' : ids.map((id) => MISSION_GO_WAYS[id].lock).find(Boolean) || '' };
};
// チャレンジの「通常 / 極限」のタブは、画面が2つに分かれている。戻るときは同じ所として見る
const missionGoSameScreen = (a, b) => { const s = (x) => (x === 'EXTREME_DIFFICULTY_SELECT' ? 'BATTLE_DIFFICULTY_SELECT' : x); return s(a) === s(b); };
// 助手ライフの「戻る」で閉じたときに1度だけ呼ぶ(ミッションから開いたときだけ 60-app.jsx が入れる)
const MISSION_LIFE_BACK = { on:null };

// ---- 飛ぶ前の場所を覚えて、戻ったときに同じ所を見せる ----
const missionScrollBox = (el) => {
  for (let p = el && el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p; }
  return null;
};
const missionRowEl = (id) => (typeof document === 'undefined' ? null : document.querySelector(`[data-mission-id="${id}"]`));
const missionRowOffset = (id) => { const el = missionRowEl(id), box = missionScrollBox(el); return el && box ? el.offsetTop - box.scrollTop : null; };
const missionRowRestore = (id, offset) => { const el = missionRowEl(id), box = missionScrollBox(el); if (el && box && Number.isFinite(offset)) box.scrollTop = el.offsetTop - offset; };

// 行の右の「行く ▶」。行き先が2つ以上なら、選ぶ窓を開く
function MissionGoButton({ mission, open, onGo }) {
  const [picking, setPicking] = useState(false);
  const { ways, lock } = missionGoPlan(mission, open);
  if (!ways.length) return lock ? <span className="rfb-golock" data-mission-go-lock>{lock}</span> : null;
  const go = (id) => { setPicking(false); onGo(id, mission, missionRowOffset(mission.id)); };
  return <>
    <PlateButton thin data-mission-go={ways.join(' ')} aria-label={ways.length > 1 ? `${mission.name}を進める遊びを選ぶ` : `${missionGoLabel(ways[0])}へ行く`} onClick={() => (ways.length > 1 ? setPicking(true) : go(ways[0]))}>行く ▶</PlateButton>
    {picking && <ModalSheet title="遊びを選ぶ" onClose={() => setPicking(false)} dataProps={{ 'data-mission-go-pick':mission.id }}>
      <div className="flex flex-col gap-2">{ways.map((id) => <PlateButton key={id} thin wide data-mission-go-way={id} onClick={() => go(id)}>{missionGoLabel(id)}</PlateButton>)}</div>
    </ModalSheet>}
  </>;
}
