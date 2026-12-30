// ==================== モンサク: 季節の行事の前の、短い会話(2026-12-22 社長「着替えの会話も足す」) ====================
// 10月のハロウィンと12月のクリスマスの出来事(56-monsuc-beta.jsx の msxSeasonOfEvent)で、本文の前に助手が1〜3行話す。
//   台本: docs/progress/player-raise/script/season-wear.js の scn.<助手>.wear.<oct か xmas>.<a か b>。台本が無ければ何も出さず、すぐ本文へ。
//   どちらの会話かは育成の id と年と「ふだん/遊ぶ日」で決まる: 乱数を使わず、保存もしない。同じ育成の中では年ごとに入れ替わる
const msxSeasonTalkScene = (s, evId) => {
  const season = typeof msxSeasonOfEvent === 'function' ? msxSeasonOfEvent(evId) : ''; if (!s || !season || season === 'newyear') return ''; // 正月は着替えだけ。前の会話は無い(社長 r1226-543)
  let h = 0; for (const c of String(s.id || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const m = /^ev\.season\.(p?)[a-z]+(\d)$/.exec(evId) || ['', '', '0'];
  return `scn.${s.aid}.wear.${season === 'halloween' ? 'oct' : 'xmas'}.${(h + Number(m[2]) + (m[1] ? 1 : 0)) % 2 ? 'b' : 'a'}`;
};
const msxSeasonTalkLines = (s, evId, ctx) => {
  const sc = msxSeasonTalkScene(s, evId); const se = msxSuc && msxSuc.script; if (!sc || !se || typeof se.event !== 'function') return [];
  try { const e = se.event(sc, { ...ctx, aid: s.aid }); return Array.isArray(e.lines) ? e.lines : []; } catch (e) { return []; }
};
// 立ち絵の大きさ(場面に対する割合): 季節の服の絵は縦長・横長がまちまちなので、頭の大きさがそろうように服ごとに決める。季節の服は右の端で切れない所に置く
const MSX_SEASON_BODY = Object.freeze({ kiki_santa_2026: ['46%', '56%'], erubin_santa_2026: ['88%', '66%'], kyuko_santa_2026: ['88%', '66%'] });
const msxSeasonBodyStyle = (aid) => { const w = msxWearFor(aid); const [height, width] = MSX_SEASON_BODY[w] || (/_newyear_2027$/.test(w || '') ? ['81%', '56%'] /* 全身の絵。頭の飾りまで場面に入れる */ : ['88%', '56%']); return { position: 'absolute', right: w ? '1%' : '-3%', bottom: '17%', height, width, objectFit: 'contain', objectPosition: 'right bottom' }; };
// 出来事の画面(MsxEvent)の、場面と下のボタンの所に出す。絵の場所は本文の画面と同じ(本文へ移っても助手が動かない)
function MsxSeasonTalk({ run, lines, head, onDone }) {
  const s = run.s; const [i, setI] = useState(0);
  const n = Math.min(i, lines.length - 1); const l = lines[n]; const last = n + 1 >= lines.length;
  const face = (lines.slice(0, n + 1).filter((x) => x.who === s.aid).pop() || {}).e || 'happy'; // 地の文の間は、前の顔のまま
  const next = () => (last ? onDone() : setI(n + 1));
  return (<>
    <div className="v-scene" style={{ flex: '1 1 0', cursor: 'pointer' }} onClick={next} data-msx-season-talk={n}>
      <img className="bg" src={msxSceneBg(s.turn).bg} alt=""/><div className="sh"/>
      <div className="gr" style={{ left: '30%', bottom: 'calc(30% - 5px)' }}/>
      <MsxMonArt run={run} className="mon" style={{ left: '30%', bottom: '30%', height: '17%' }} live/>
      <img src={msxBody(s.aid, face)} alt="" data-msx-ev-wear={msxWearFor(s.aid) || 'normal'} style={msxSeasonBodyStyle(s.aid)}/>
      <MsxEvHead kind="ikusei" title={head}/>
      <div className="v-talk" style={{ wordBreak: 'auto-phrase' }}><div>{l.who === s.aid ? <><span className="who">{msxAidName(s.aid)}</span>{`「${l.t.replace(/ w$/, '\u00a0w')}」`}</> : l.t}</div></div>
    </div>
    <div className="v-ft" style={{ marginTop: 6 }}>
      {last ? null : <button type="button" onClick={onDone} data-msx-season-skip>スキップ ≫</button>}
      <button type="button" className="go" onClick={next} data-msx-season-next>次へ ▶</button>
    </div>
  </>);
}
