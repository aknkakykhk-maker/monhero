// ゲームらしいボタンの形(ui-rules スキル §3・r1205-038)の試作の画面。
// 本物の部品(monster-hero/src/parts/41-game-buttons.jsx)と本物の CSS(index.html の .mhg-*)で描く。
// 撮る: node tools/ui/game-buttons-shoot.js(止め絵は docs/progress/ui-rules-buttons-2026-12-05/shots/)
// 上の「いま」は本体の今の見た目を写した物、下の「これから」が部品。本体の画面はまだ置き換えていない。
const IMG = '../../../../monster-hero/images/';
const FACE = (id, mood = 'happy') => `${IMG}assistant/face/${id}_${mood}.PNG`;
const ITEM = (name) => `${IMG}success/items/${name}.png`;

const Box = ({ kind, title, children }) => (
  <section style={{ margin: '0 0 12px', borderRadius: 16, border: `1px solid ${kind === 'bad' ? '#7f1d1d' : '#14532d'}`, background: '#141a2e', overflow: 'hidden' }}>
    <div style={{ padding: '6px 12px', fontSize: 11, fontWeight: 900, color: kind === 'bad' ? '#fecaca' : '#bbf7d0', background: kind === 'bad' ? '#3a0f14' : '#0d2a1c' }}>
      {kind === 'bad' ? 'いま' : 'これから'} — {title}
    </div>
    <div style={{ padding: 12 }}>{children}</div>
  </section>
);
const Row = ({ children, gap = 8, style }) => <div style={{ display: 'flex', alignItems: 'center', gap, minWidth: 0, ...style }}>{children}</div>;
const Note = ({ children }) => <p style={{ margin: '8px 0 0', fontSize: 11, fontWeight: 700, lineHeight: 1.5, color: '#b9c3dc' }}>{children}</p>;
const Hold = ({ children }) => { // 切り替えを実際に押せるように状態を持つ
  const [v, setV] = React.useState(children.props.on);
  return React.cloneElement(children, { on: v, onChange: setV });
};

// いまの見た目(写し)
const oldPill = { minHeight: 48, borderRadius: 999, border: 0, fontWeight: 900, fontSize: 16, color: '#fff', background: 'linear-gradient(135deg,#fb923c,#f97316)', boxShadow: '0 4px 14px #f9731688', padding: '0 14px', whiteSpace: 'nowrap' };
const oldCheer = { minWidth: 96, minHeight: 48, borderRadius: 999, border: '2px solid #fff', background: 'linear-gradient(135deg,#fde047,#facc15)', color: '#3b2f05', fontWeight: 900, fontSize: 13, lineHeight: 1.15, boxShadow: '0 0 12px #fde047', padding: '4px 10px' };
const oldGrad = (a, b) => ({ minHeight: 44, borderRadius: 12, border: 0, color: '#fff', fontWeight: 900, fontSize: 13, padding: '0 12px', background: `linear-gradient(135deg,${a},${b})`, boxShadow: `0 0 10px ${a}88`, whiteSpace: 'nowrap' });
const card = { borderRadius: 14, border: '1px solid #3b3566', background: '#1e1a36', padding: 10 };

const SceneMain = () => (<>
  <Box kind="bad" title="モンサクの下の列">
    <Row>
      <button type="button" style={oldCheer}>✨ キラキラ声援<br /><small style={{ fontSize: 10 }}>ON</small></button>
      <button type="button" style={{ ...oldPill, flex: 1, minWidth: 0 }}>🧱 積み木パズルをする</button>
    </Row>
    <Note>光る丸いボタン・絵文字・「ON」の字。どのアプリにもある形</Note>
  </Box>
  <Box kind="good" title="判子の札 + 橙の板">
    <Row>
      <Hold><StampToggle on label="キラキラ声援" sub="エール 5" mark="声援" icon={<GameIcon src={FACE('myua')} size={28} round />} style={{ flex: '0 0 auto' }} /></Hold>
      <PlateButton tone="orange" className="fit" style={{ flex: 1 }}>積み木パズル ▶</PlateButton>
    </Row>
    <Row style={{ marginTop: 10 }}>
      <Hold><StampToggle on={false} label="キラキラ声援" sub="エール 5" mark="声援" icon={<GameIcon src={FACE('myua', 'normal')} size={28} round />} style={{ flex: '0 0 auto' }} /></Hold>
      <PlateButton tone="orange" className="fit is-down" style={{ flex: 1 }}>積み木パズル ▶</PlateButton>
    </Row>
    <Note>上: 声援を入れた(判子が押される)。下: 入れる前(丸い跡だけ)と、板を押しているところ(沈む)</Note>
  </Box>
</>);

const ScenePlates = () => (<>
  <Box kind="bad" title="色とりどりの光るボタン">
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
      <button type="button" style={oldGrad('#3b82f6', '#6366f1')}>💬 話す 💗+</button>
      <button type="button" style={oldGrad('#10b981', '#059669')}>🎁 贈る 💗+</button>
      <button type="button" style={oldGrad('#f472b6', '#fb923c')}>🎉 誘う</button>
      <button type="button" style={oldGrad('#a855f7', '#6366f1')}>✨ 受け取る</button>
    </div>
  </Box>
  <Box kind="good" title="板のボタン(形は1つ・色は系統)">
    <div style={{ display: 'grid', gap: 8 }}>
      <PlateButton wide>受け取る</PlateButton>
      <PlateButton wide tone="orange">つぎへ ▶</PlateButton>
      <PlateButton wide tone="pink" gain="仲良し度+">話す</PlateButton>
    </div>
    <Note>主: 共通 金 / モンサク 橙 / 助手ライフ 桃。1画面に1つ</Note>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 8, marginTop: 10 }}>
      <PlateButton thin style={{ minHeight: 48 }}>マスモンボックス</PlateButton>
      <PlateButton tone="orange" style={{ fontSize: 13 }}>ルームへ ▶</PlateButton>
      <PlateButton thin gain="仲良し度+">贈る</PlateButton>
      <PlateButton thin>誘う</PlateButton>
      <PlateButton disabled>受け取る</PlateButton>
      <PlateButton tone="danger" style={{ fontSize: 13 }}>お別れする</PlateButton>
    </div>
    <Note>副は薄い板。押せないときは灰の板。消す操作だけ赤</Note>
  </Box>
</>);

const oldSwitch = (on) => (
  <span style={{ display: 'inline-block', width: 44, height: 24, borderRadius: 999, background: on ? 'linear-gradient(90deg,#22d3ee,#6366f1)' : '#334155', position: 'relative', boxShadow: on ? '0 0 8px #22d3ee' : 'none' }}>
    <span style={{ position: 'absolute', top: 2, left: on ? 22 : 2, width: 20, height: 20, borderRadius: 999, background: '#fff' }} />
  </span>
);
const SceneToggle = () => (<>
  <Box kind="bad" title="字とスイッチの切り替え">
    <Row style={{ justifyContent: 'space-between', ...card }}><span style={{ fontSize: 13, fontWeight: 900 }}>🔊 効果音</span><Row gap={6}><span style={{ fontSize: 11, fontWeight: 900, color: '#67e8f9' }}>ON</span>{oldSwitch(true)}</Row></Row>
    <Row style={{ justifyContent: 'space-between', marginTop: 8, ...card }}><span style={{ fontSize: 13, fontWeight: 900 }}>📳 ふるえ</span><Row gap={6}><span style={{ fontSize: 11, fontWeight: 900, color: '#94a3b8' }}>OFF</span>{oldSwitch(false)}</Row></Row>
    <Row style={{ marginTop: 8 }}><button type="button" style={oldGrad('#f472b6', '#fb923c')}>一覧</button><button type="button" style={{ ...oldGrad('#334155', '#334155'), boxShadow: 'none' }}>お別れ</button></Row>
  </Box>
  <Box kind="good" title="ランプ・判子・表返る札・押し込む切り替え">
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 8 }}>
      <Hold><LampToggle on label="効果音" /></Hold>
      <Hold><LampToggle on={false} label="ふるえ" /></Hold>
    </div>
    <Note>ランプ: 入れると玉が灯り、札が押し込まれたまま</Note>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 8, marginTop: 10 }}>
      <Hold><StampToggle on label="一撃入魂" sub="体力 7割〜" mark="入魂" /></Hold>
      <Hold><StampToggle on={false} label="一撃入魂" sub="体力 7割〜" mark="入魂" /></Hold>
    </div>
    <Note>判子: その回だけ使う切り札に</Note>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 8, marginTop: 10 }}>
      <Hold><FlipTag on back="おまかせ" front="おまかせ中" style={{ width: '100%' }} /></Hold>
      <Hold><FlipTag on={false} back="おまかせ" front="おまかせ中" style={{ width: '100%' }} /></Hold>
    </div>
    <Note>表返る札: 入れると札が返って色の面が出る</Note>
    <div style={{ marginTop: 10 }}><Hold><SegProxy /></Hold></div>
    <Note>2〜3択: 選んだ側がへこむ</Note>
  </Box>
</>);
const SegProxy = ({ on = 'list', onChange }) => <SegSwitch items={[{ id: 'list', label: '一覧' }, { id: 'rm', label: 'お別れ' }]} value={on} onChange={onChange} style={{ display: 'flex' }} />;

const bubbleOld = { borderRadius: 14, border: '2px solid #f9a8d4', background: '#1e1a36', padding: '8px 10px' };
const SceneTap = () => (<>
  <Box kind="bad" title="操作を字で書く">
    <div style={bubbleOld}>
      <Row><GameIcon src={FACE('myua')} size={44} round /><div style={{ minWidth: 0, flex: 1 }}><div style={{ fontSize: 11, fontWeight: 900, color: '#f9a8d4' }}>みゅあ</div><div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.5 }}>今日の目標は、あと1つです!</div></div></Row>
      <div style={{ textAlign: 'right', fontSize: 10, fontWeight: 900, color: '#f9a8d4' }}>タップで詳しく ›</div>
    </div>
    <div style={{ ...card, marginTop: 8 }}><div style={{ fontSize: 13, fontWeight: 900 }}>🏆 1位 ピクシー</div><div style={{ fontSize: 11, color: '#b9c3dc' }}>総合力 10,577</div></div>
    <div style={{ marginTop: 8, borderRadius: 12, background: '#fde047', color: '#3b2f05', fontSize: 13, fontWeight: 900, textAlign: 'center', padding: '10px 0' }}>押すと詳細が開く</div>
  </Box>
  <Box kind="good" title="札・吹き出しそのものを押す">
    <TapCard markColor="#f9a8d4" style={{ ...bubbleOld, display: 'block' }}>
      <Row><GameIcon src={FACE('myua')} size={44} round /><div style={{ minWidth: 0, flex: 1 }}><div style={{ fontSize: 11, fontWeight: 900, color: '#f9a8d4' }}>みゅあ</div><div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.5 }}>今日の目標は、あと1つです!</div></div></Row>
    </TapCard>
    <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
      {[['1位', 'ピクシー', '10,577', 'kiki'], ['2位', 'モッチー', '9,804', 'atsu']].map(r => (
        <TapCard key={r[0]} style={{ ...card }}>
          <Row><span style={{ flex: '0 0 32px', fontSize: 13, fontWeight: 900, color: '#fde047' }}>{r[0]}</span><GameIcon src={FACE(r[3])} size={28} round /><span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 900 }}>{r[1]}</span><span style={{ fontSize: 13, fontWeight: 900, color: '#fcd34d', fontVariantNumeric: 'tabular-nums', paddingRight: 10 }}>{r[2]}</span></Row>
        </TapCard>
      ))}
    </div>
    <Note>右下の角の印と下の影が「押せる」の合図。押すと沈む。字の説明は無し</Note>
  </Box>
</>);

const oldMini = { height: 28, minWidth: 36, borderRadius: 8, border: '1px solid #475569', background: '#0f172a', color: '#e2e8f0', fontSize: 11, fontWeight: 900, padding: '0 6px' };
const SceneIcon = () => (<>
  <Box kind="bad" title="記号だけの小ボタン・絵文字のアイコン">
    <Row style={{ justifyContent: 'flex-end' }}><button type="button" style={oldMini}>💬▲</button><button type="button" style={oldMini}>👀</button><button type="button" style={oldMini}>?</button></Row>
    <Row style={{ marginTop: 8 }}><button type="button" style={{ ...oldGrad('#f472b6', '#fb923c'), flex: 1 }}>🎫 おまかせ育成券を使う</button></Row>
    <Row style={{ marginTop: 8, ...card }}><span style={{ fontSize: 20 }}>🧪</span><span style={{ flex: 1, fontSize: 13, fontWeight: 900 }}>エリクサー</span><span style={{ fontSize: 13, fontWeight: 900 }}>×3</span></Row>
  </Box>
  <Box kind="good" title="絵 + 最小の字">
    <Row style={{ justifyContent: 'flex-end' }}>
      <ChipButton icon={<GameIcon src={FACE('myua', 'normal')} size={20} round />}>たたむ</ChipButton>
      <ChipButton icon={<GameIcon mark="?" size={20} />}>遊び方</ChipButton>
    </Row>
    <Row style={{ marginTop: 10 }}><PlateButton tone="orange" wide icon={<GameIcon src={ITEM('training-ticket')} size={28} />} gain="残り 2">おまかせ育成</PlateButton></Row>
    <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
      {[['elixir-red', 'エリクサー・赤', 3], ['hourglass', '砂時計', 12]].map(r => (
        <TapCard key={r[0]} style={{ ...card, padding: 8 }}>
          <Row><GameIcon src={ITEM(r[0])} size={44} /><span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 900 }}>{r[1]}</span><span style={{ fontSize: 13, fontWeight: 900, fontVariantNumeric: 'tabular-nums', paddingRight: 10 }}>×{r[2]}</span></Row>
        </TapCard>
      ))}
    </div>
    <Note>ゲームに絵がある物は絵。絵が無い物だけ決まった記号(?)を同じ箱に</Note>
  </Box>
</>);

const GAME_BUTTONS_SCENES = { main: SceneMain, plates: ScenePlates, toggle: SceneToggle, tap: SceneTap, icon: SceneIcon };
const GameButtonsProto = () => {
  const id = new URLSearchParams(location.search).get('scene');
  const list = id && GAME_BUTTONS_SCENES[id] ? [id] : Object.keys(GAME_BUTTONS_SCENES);
  return <div data-proto-root style={{ boxSizing: 'border-box', padding: 12, maxWidth: 430, margin: '0 auto' }}>{list.map(k => { const S = GAME_BUTTONS_SCENES[k]; return <S key={k} />; })}</div>;
};
