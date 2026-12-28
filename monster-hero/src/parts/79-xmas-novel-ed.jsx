// ==== 事件簿の、歌つきのED(2026-12-28 社長「この形で入れる」) ====
// END-G の最後の行(G-21)の締めの札を閉じたあとにだけ流し、終わっても飛ばしても、次の行へ1回だけ進む(79-screen-xmas-novel.jsx の startEd・endEd)。
// ・絵・時間割り・再生の道具は monster-hero/novel-ed/ に置く。ほかの結末・ふだんの起動では1つも読まない。
//   images/・audio/・movies/ の外なので、起動の先読みの一覧(asset-manifest.json)にも、端末にためる仕組み(sw.js)にも入らない
// ・曲はモンヒロビートの原曲を共用し、14-audio.jsx の openFilmSong で鳴らす(置き場から読む・事件簿の「曲」の音量に従う)。曲の解放は見ない
// ・保存は増やさない。途中でやめると、読んでいた所は G-21 のまま残り、「つづきから」でもう一度流れる
const XMAS_NOVEL_ED = Object.freeze({
  scene: 'END-G', row: 'G-21', dir: 'novel-ed/',
  v: 'a2254fae6a96', // novel-ed/ の中身の印。直したら node tools/novel/xmas-novel-ed-check.js --write
  song: 'audio/bgm-kanon.mp3',
  head: 2.023, // ゲームの曲は、EDの時間割りを作った音源より頭が 2.023 秒長い(波形で照合・tools/novel/xmas-novel-ed-check.js)
  end: 311.88, // novel-ed/timeline.json の duration と同じ
});
// 流れている間は「触っているのと同じ」にする間隔。遠征と裏クイックの3倍は、最後に触れてから3分で1倍へ戻る(EDは5分12秒)
const XMAS_NOVEL_ED_TOUCH_MS = 10 * 1000;
const xmasNovelEdNear = (script, scene) => script === XMAS_NOVEL_SCRIPT && !!scene && scene.id === XMAS_NOVEL_ED.scene;
const xmasNovelEdDue = (script, scene, row) => xmasNovelEdNear(script, scene) && !!row && row.id === XMAS_NOVEL_ED.row;
// 決め台詞を言う探偵。読んでいる道の印(f_A1)で決める。結末だけを見返す時は印が無いので、いちばん最近に読んだ道の印を使う(読むだけ・保存は変えない)
const xmasNovelEdFlags = (cur, save) => {
  const side = (c) => (c && c.flags && Number.isFinite(c.flags.f_A1) ? c.flags.f_A1 : null);
  const snaps = save && save.snaps && typeof save.snaps === 'object' ? save.snaps : {};
  const last = xmasNovelChapters(XMAS_NOVEL_SCRIPT).map((c) => side(snaps[c.id])).filter((v) => v !== null).pop();
  const v = side(cur) ?? side(save && save.cur) ?? last;
  return Number.isFinite(v) ? { f_A1: v } : {};
};
// 再生の道具(film.js → player.js)を読む。失敗したら、次に頼まれた時に読み直す
let xmasNovelEdTools = null;
const xmasNovelEdScript = (name) => new Promise((resolve, reject) => {
  const el = document.createElement('script');
  el.src = `${XMAS_NOVEL_ED.dir}${name}?v=${XMAS_NOVEL_ED.v}`;
  el.onload = resolve;
  el.onerror = () => { el.remove(); reject(new Error(name)); };
  document.head.appendChild(el);
});
const xmasNovelEdLoad = () => {
  if (!xmasNovelEdTools) xmasNovelEdTools = xmasNovelEdScript('film.js').then(() => xmasNovelEdScript('player.js')).then(() => window.KanonED).catch((e) => { xmasNovelEdTools = null; throw e; });
  return xmasNovelEdTools;
};
// 本文を読んでいる間に、道具と曲を取っておく。取れなくても何もしない(流す時に取り直す)
const xmasNovelEdWarm = () => {
  xmasNovelEdLoad().catch(() => {});
  try { Audio_.prepareFilmSong(XMAS_NOVEL_ED.song).catch(() => {}); } catch (e) { /* 流す時に取り直す */ }
};
const xmasNovelEdDrop = () => { try { Audio_.dropFilmBytes(XMAS_NOVEL_ED.song); } catch (e) { /* 残っていても困らない */ } };

const XmasNovelEd = ({ flags, onDone }) => {
  const box = useRef(null);
  const [state, setState] = useState('load'); // load / on / fail
  const [tries, setTries] = useState(0);
  const doneRef = useRef(onDone); doneRef.current = onDone;
  const overRef = useRef(false);
  const finish = () => { if (overRef.current) return; overRef.current = true; doneRef.current(); };
  useEffect(() => {
    let alive = true, player = null, song = null;
    // 止めている間・裏へ回っている間は、曲が paused になるので数えない
    const beat = setInterval(() => { if (song && !song.paused && !song.ended && !document.hidden) xmasNovelPresence.touchedAt = Date.now(); }, XMAS_NOVEL_ED_TOUCH_MS);
    setState('load');
    xmasNovelEdLoad().then((tool) => {
      if (!alive || !box.current) return;
      player = tool.mount(box.current, {
        ending: XMAS_NOVEL_ED.scene, after: XMAS_NOVEL_ED.row, flags,
        baseURL: XMAS_NOVEL_ED.dir, version: XMAS_NOVEL_ED.v,
        openSong: () => (song = Audio_.openFilmSong(XMAS_NOVEL_ED.song, { head: XMAS_NOVEL_ED.head, end: XMAS_NOVEL_ED.end })),
        onFinish: finish,
      });
      if (!player) throw new Error('ed');
      setState('on');
    }).catch(() => { if (alive) setState('fail'); });
    return () => { alive = false; clearInterval(beat); if (player) player.destroy(); };
  }, [tries]);
  // 5分のあいだ触らないので、画面が消えないようにする(できる端末だけ)。別のアプリへ行くと外れるので、戻ったら取り直す
  useEffect(() => {
    let lock = null, over = false;
    const ask = async () => {
      if (over || lock || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
      try { const got = await navigator.wakeLock.request('screen'); if (over) { void got.release(); return; } lock = got; got.addEventListener('release', () => { if (lock === got) lock = null; }); } catch (e) { /* できない端末では何もしない */ }
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => { over = true; document.removeEventListener('visibilitychange', ask); if (lock) { try { void lock.release(); } catch (e) { /* もう外れている */ } } };
  }, []);
  return (
    <div className="mh-nv-ed" data-xmas-novel-ed={state} onClick={(e) => e.stopPropagation()}>
      <div ref={box} className="mh-nv-ed-in" />
      {state !== 'on' && (<>
        <div className="mh-nv-ed-wait mh-nv-serif" role="status">
          {state === 'fail' ? '上映の準備ができませんでした' : '読み込み中…'}
          {state === 'fail' && <button type="button" className="mh-nv-btn" data-xmas-novel-ed-retry onClick={() => setTries((n) => n + 1)}>もう一度試す</button>}
        </div>
        <button type="button" className="mh-nv-btn mh-nv-ed-skip" data-xmas-novel-ed-skip onClick={finish}>飛ばす</button>
      </>)}
    </div>
  );
};
