// ===== 事件簿の人物調書(登場人物紹介・台帳 r1126-117) =====
//  起動画面の「人物調書」から開く。人ごとに 名前(ふりがな)・顔・肩書き・ひとこと と、物語を進めるほど開く項目。
//  開き方は今の保存(mh_xmas_novel_v1 の snaps=入った章 / endings=見たエンド)から数える(新しい保存キーは足さない)。
//  どの項目をどこで開くかの表: docs/progress/event-xmas-2026/cast-profile-r1126-117/README.md(文を足すときは表も直す)
//  ネタバレの線: 真相・動機・犯人に関わる文は「秘密」(真エンド END-G を見たあと)にだけ書く
const XMAS_NOVEL_PROFILE_STEPS = Object.freeze([
  { key: 'met', label: '名前と顔', hint: '第一章を読むと', ok: (sv) => xmasNovelProfileCh(sv, 1) },
  { key: 'who', label: '人となり', hint: '第二章へ進むと', ok: (sv) => xmasNovelProfileCh(sv, 2) },
  { key: 'tie', label: 'つながり', hint: '第六章へ進むと', ok: (sv) => xmasNovelProfileCh(sv, 6) },
  //  早い結末(第二章の行動の選択など)だけ見た人に先の出来事を見せないよう、章と結末の両方で開く
  { key: 'night', label: 'あの夜の動き', hint: '第七章のあと、結末を見ると', ok: (sv) => xmasNovelProfileCh(sv, 7) && !!(sv && Array.isArray(sv.endings) && sv.endings.length) },
  { key: 'secret', label: '秘密', hint: '本当の結末を見ると', ok: (sv) => !!(sv && Array.isArray(sv.endings) && sv.endings.includes('END-G')) },
]);
//  その章(またはその先の章)に入ったことがあるか。snaps のキーは C1〜C11(後半の C10・C11 は第8章・第9章の扱いなので 8 以上として数える)
const xmasNovelProfileCh = (sv, n) => {
  if (!sv || typeof sv !== 'object') return false;
  const snaps = sv.snaps && typeof sv.snaps === 'object' ? Object.keys(sv.snaps) : [];
  if (snaps.some((k) => { const m = /^C(\d+)$/.exec(k); return !!m && Number(m[1]) >= n; })) return true;
  // 第一章: しおりの無い古い保存でも、第一章の行を読んだ・結末を見たなら開く
  if (n <= 1) return (Array.isArray(sv.read) && sv.read.some((k) => /^C1-/.test(String(k)))) || (Array.isArray(sv.endings) && sv.endings.length > 0);
  return false;
};
const XMAS_NOVEL_PROFILES = Object.freeze({
  atsu: { role: '名探偵', say: '雪山のペンションって、それだけでワクワクする笑',
    who: '勘とひらめきで走る名探偵。助手はみゅあ。同じ探偵の服がかぶったソラシドと、どちらが先に謎を解くかの勝負をしている',
    night: 'ふだんは軽口ばかりだが、重い場面では冗談をやめて言い切る。疑われた仲間を、まっ先にかばいに行く',
    tie: 'ソラシドとは張り合いながらも、だれよりも推理を信じている相手。みゅあの「ひらめきの一言」に、何度も道を開かれている',
    secret: '主役を任された夜は、最後に「謎は全て解けた!」と真相を明かす。12年前の聖夜とのつながりは無く、だからこそまっすぐに真実を追えた' },
  myua: { role: 'あつの助手', say: 'はいはい、名探偵が2人！ 助手のあたしは、あつくんのほうね！',
    who: 'あつの助手で、驚き役。思ったことがすぐ顔と声に出る。何気ない一言が、推理のきっかけになることが多い',
    night: '夜中に、ひとりで台所にいた。手もとには黒い毛糸。そのせいで、疑いの目を向けられたことがある',
    tie: 'あつくんの助手であることが、何よりの自慢。ももすけとは、きゃあきゃあ言い合える仲',
    secret: '台所で編んでいたのは、みんなに配るマフラー。クリスマス会の朝に渡すつもりで、一人ずつ名前を編みこんでいた' },
  sorashido: { role: '名探偵', say: 'ワトソンくん、到着の時刻を',
    who: '記録と計算で推理をつなぐ名探偵。助手はノートパソコンのワトソンくん。重い場面では、笑いを付けずに話す',
    night: '時刻と足どりを一つずつ記録して、だれがいつどこにいたかを組み立てていく。鐘の鳴った時刻にも、最初に引っかかった',
    tie: 'あつとは、探偵の服を先週から決めていたと言い張る好敵手。ワトソンくんの記録を、だれよりも信頼している',
    secret: '主役を任された夜は、最後に「真実はいつもひとつ!」と真相を明かす。12年前の聖夜とのつながりは無い' },
  kiki: { role: '見張り役', say: '私のは、緑のリボンで2回結んでありまつ',
    who: 'ていねいな話し方で、細かいことによく気づく。決めたことは、きちんと書きとめておきたい性分',
    night: 'みんなが眠れない夜、ホールで見張りのノートをつけていた。その間に、白瀬と言葉を交わしている',
    tie: 'ホールで、白瀬と言葉を交わした。その言葉の続きを聞けなかったことを、気にかけている',
    secret: '見張りのノートには、書かずにおいたことがある。だれかを疑わせないために、自分の胸にしまった一行' },
  momosuke: { role: '招かれた客', say: 'ももは、ケーキのいちごの係〜♡',
    who: '甘えんぼうで、にぎやかなのが大好き。こわいことは、こわいと口に出せる素直さを持っている',
    night: '倒れた影を最初に見つけたのは、ももすけだった。「黒いサンタ」という言葉を、なぜか前にも聞いた気がしている',
    tie: 'きゅうこを「きゅうちゃん」と呼んで、いつもくっついている。みゅあとは、おしゃべりの相棒',
    secret: '12年前の聖夜、まだ小さかったももすけは、家族でこのペンションに泊まっていた。窓の外の影を「黒いサンタ」と呼んで泣いた。それが、この山の言い伝えの始まりになった' },
  dra: { role: '招かれた客', say: 'ごはんの係！ もちまる、おで、おまえとは仲良くなれそうだ',
    who: '食いしん坊で、まっすぐ。むずかしいことを考えるより、目の前の人を大事にする',
    night: '事件のたびに、なぜかドラのそばに手がかりが残る。それでも「なにも見てない」とだけ言って、口をつぐんだ',
    tie: 'もちまるとは、ごはんの話で1日目から意気投合した。みんなのお皿が空になると、うれしそうにする',
    secret: '停電の夜の明け方前、薪を取りに出た薪小屋で、泣いている人を見ていた。その人が泣いていたから、だれにも言わず、疑いを自分で引き受けようとした' },
  kyuko: { role: '招かれた客', say: 'ほい、じゃあ俺は、お風呂の焚き付け係ね。薪をくべるの、けっこう好きなんだ',
    who: 'ゆるい話し方の、のんびり屋。薪をくべるのが好き',
    night: 'お風呂の焚き付け係を、自分から引き受けた。ペンションに着いたとき、少しの間だけ立ち止まって見上げていた。吹雪の中へ出て行き、そのあとには、リボンだけが残された',
    tie: 'ももすけにいつもくっつかれている。えるびんの子どもの頃の話を、スプーンを止めて聞いていた',
    secret: '「黒いサンタ」の正体。12年前の聖夜、閉ざされた裏口の外で母を亡くした息子。母を待った夜と同じ夜を、もう一度ここで作ろうとした' },
  erubin: { role: '招かれた客', say: '……静かだね。雪が、音を全部吸いこんでるみたい',
    who: 'おだやかで、にぎやかな所では一歩うしろにいるのが落ち着くという',
    night: '子どもの頃は、雪山のふもとに住んでいた。鏡の廊下で写真を撮り、そこに写った影を確かめに行った。そのあと、はしごの下で、足をくじいてうずくまっていた',
    tie: '白瀬と並んで食事をし、自分と似た遠慮を持つ人として話をした。ソラシドとは、静かに話の合う仲',
    secret: '生まれは、ふもとの薬屋。12年前の吹雪の夜、店は早く閉まっていた。戸を叩き続けた人の薬が遅れたことを、本人は覚えていない' },
  ichika: { role: 'ペンションのオーナー', say: 'ようこそ、ペンション・シュプールへ。オーナーのイチーカです',
    who: 'ペンション・シュプールのオーナー。おしとやかで、だれにでも優しい。小さい頃、祖父からこの山の言い伝えを聞かされて育った',
    night: '2階の奥の「開かずの部屋」の鍵を持っている。その部屋のことになると、少しだけ口が重くなる',
    tie: '祖父からペンションを受けついだ。世話役のもちまるとは、家族のような間柄',
    secret: '12年前は、主人だった祖父の孫の少女。いつかあの親子が戻るかもしれないと、二人の泊まった部屋をそのままにしてきた。それが「開かずの部屋」' },
  mochimaru: { role: 'ペンションの世話役', say: '世話役のもちまるだっちー！ ごはんと、暖炉と、夜の見回りは、ぼくに任せてっちー',
    who: 'ペンションの世話役。うそがつけない。ごはんと暖炉と、夜の見回りを受け持っている',
    night: '鍵を全部あずかっているので、何かあるたびに真っ先に頼られる。吹雪の夜は、外に出た人がすぐ戻れるよう、裏口のかんぬきを開けておく',
    tie: 'イチーカの祖父の代から、このペンションで働いている。ドラとは、ごはんの話で特に気が合う',
    secret: '12年前の聖夜の帳面を書いた人。「0時の鐘、なんだか早かったっちー」。うそがつけないから、あの夜の本当がそのまま残っていた' },
  kuroba: { kana: 'くろば そういちろう', role: '招かれざる客', say: '時は金なり、だよ',
    who: '都会の大きな音楽事務所の社長。声が大きく、人を見下した話し方をする。いつも懐中時計を見ている',
    night: '楽譜のケースが消えてから、部屋にこもっておびえていた。のこされたのは、23時47分で止まった懐中時計',
    tie: '白瀬を連れて来た。二人とも、差出人「黒いサンタ」の黒い招待状で呼ばれている',
    secret: '12年前の聖夜、柱時計を13分進め、白瀬に裏口を閉めさせた。外にいたのは、曲を売ることを断った作曲家カノン。黒羽はその楽譜を持ち帰り、自分の曲として売り出した' },
  shirase: { kana: 'しらせ ゆきえ', role: '招かれざる客', say: '白瀬と申します。……突然、ごめんなさい',
    who: '元は歌手で、今は町の音楽教室の先生。静かで、目をふせて話す。口ぐせは「……ごめんなさい」',
    night: 'えるびんやききに、何かを打ち明けかけていた。のこされたのは、赤い毛糸の手袋と、一通の手紙',
    tie: '昔は黒羽の事務所の新人歌手だった。黒羽の前では、いつも目をふせている',
    secret: '12年前の聖夜、黒羽に言われて、早く鳴った鐘で裏口のかんぬきを閉めた。外にまだ人がいるとは知らなかった。12年間、ずっと悔やんでいた' },
});

// 顔の写真の寄せ(r1126-115 追記9①): 帽子や耳が片側に張り出した絵は、顔がまん中に来るよう少し寄せる [拡大, 右へ%]
const XMAS_NOVEL_PROFILE_FACE_FIT = Object.freeze({ momosuke: [1.2, 8], atsu: [1.12, 5], kyuko: [1.08, 3], ichika: [1.06, 2] });
// その人がゲームの中で初めて話す行(読んだ印)。読むまでは、影と黒塗りで伏せる(r1126-115 追記9③)
let xmasNovelProfileKeysCache = null;
const xmasNovelProfileKeysOf = () => {
  const S = typeof XMAS_NOVEL_SCRIPT !== 'undefined' ? XMAS_NOVEL_SCRIPT : null;
  if (!S) return {};
  if (xmasNovelProfileKeysCache && xmasNovelProfileKeysCache.S === S) return xmasNovelProfileKeysCache.map;
  const map = {};
  (S.scenes || []).forEach((sc) => { if (sc.outside) return; (sc.rows || []).forEach((r) => { if (r && r.k && typeof r.w === 'string') { if (!map[r.w]) map[r.w] = []; if (map[r.w].length < 400) map[r.w].push(r.k); } }); });
  xmasNovelProfileKeysCache = { S, map };
  return map;
};
// 画面: 一覧(12人の札)→ 押すと、その人の調書。見た目はホラーの見た目(#8091)の事件ファイルにそろえる
//  名前のふりがなは kana(フルネームの読み)。まだ開いていない項目は「？？？」と、開く目安だけ
const XmasNovelProfileFace = ({ c, met }) => {
  const f = met && typeof xmasNovelFaceOf === 'function' ? xmasNovelFaceOf(c.id) : '';
  const fit = XMAS_NOVEL_PROFILE_FACE_FIT[c.id];
  return f ? <img src={f} alt="" draggable={false} style={fit ? { transform: `scale(${fit[0]}) translateX(${fit[1]}%)`, transformOrigin: '50% 0' } : undefined} /> : <XmasNovelShadow tone="#0d0907" />;
};
// 写真: セピアの写真をクリップで留めた形。読む前は影
const XmasNovelProfilePhoto = ({ c, met, big }) => (
  <span className={`mh-nv-prof-photo${big ? ' big' : ''}`} data-met={met ? '' : undefined}>
    <span className="ph"><XmasNovelProfileFace c={c} met={met} /></span>
    <svg className="clip" viewBox="0 0 14 34" aria-hidden="true"><path d="M4 30 V7 a3 3 0 0 1 6 0 V27 a5 5 0 0 1 -10 0 V9" fill="none" strokeWidth="1.6" strokeLinecap="round" /></svg>
  </span>
);
const XmasNovelProfile = ({ save, onBack }) => {
  const [pick, setPick] = useState('');
  useMhBackLayer(() => { setPick(''); setSeal({}); }, !!pick, '[data-xmas-novel-host]');
  const [seal, setSeal] = useState({}); // 窓(閉じた欄)を開いたか。見るたびに閉じた形から(保存しない)
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-xmas-novel-profile-css')) return;
    const tag = document.createElement('style'); tag.id = 'mh-xmas-novel-profile-css'; tag.textContent = XMAS_NOVEL_PROFILE_CSS; document.head.appendChild(tag);
  }, []);
  const sv = save && typeof save === 'object' ? save : {};
  const open = XMAS_NOVEL_PROFILE_STEPS.map((st) => { try { return !!st.ok(sv); } catch (e) { return false; } });
  const met0 = open[0];
  const readSet = new Set(Array.isArray(sv.read) ? sv.read : []);
  const keysOf = xmasNovelProfileKeysOf();
  // 人ごと: ゲームの中でその人の台詞を1行でも読んだら顔と名前が見える(台詞の無い人は、第1章を読めば)
  const metOf = (id) => met0 && (!keysOf[id] || !keysOf[id].length || keysOf[id].some((k) => readSet.has(k)));
  const cast = typeof XMAS_NOVEL_CAST !== 'undefined' ? XMAS_NOVEL_CAST : [];
  const c = pick ? cast.find((x) => x.id === pick) : null;
  const p = c ? (XMAS_NOVEL_PROFILES[c.id] || {}) : null;
  const no = (x) => `No.${String(cast.indexOf(x) + 1).padStart(2, '0')}`;
  if (c && p) {
    const met = metOf(c.id);
    return (
      <div className="my-auto w-full max-w-md" data-xmas-novel-profile={c.id}>
        <div className="mh-nv-prof-sheet">
          <div className="mh-nv-prof-top"><span className="mh-nv-prof-type">人物調書　{no(c)}</span><span className="mh-nv-prof-secret mh-nv-serif">極秘</span></div>
          <div className="mh-nv-prof-head">
            <XmasNovelProfilePhoto c={c} met={met} big />
            <div className="min-w-0 flex-1">
              {/* まだ会っていない人は「――――」と黒い箱だけで、何が伏せてあるか分からなかった(総点検 AT-2611E-364) */}
              {p.role && <div className="mh-nv-prof-type mh-nv-prof-role">{met ? p.role : 'まだ会っていない人物'}</div>}
              {met && p.kana && <div className="mh-nv-prof-type mh-nv-prof-kana" data-xmas-novel-profile-kana>{p.kana}</div>}
              <div className="mh-nv-prof-name mh-nv-serif">{met ? (c.full || c.name) : <span className="mh-nv-prof-black" style={{ width: '4.5em' }} />}</div>
            </div>
          </div>
          {met && p.say && <p className="mh-nv-prof-say mh-nv-prof-type">{xmasNovelWrap(`「${p.say}」`)}</p>}
          <ul className="mt-3 space-y-2">
            {XMAS_NOVEL_PROFILE_STEPS.slice(1).map((st, i) => {
              const ok = met && open[i + 1];
              // 答えに近い欄(あの夜の動き・秘密)は、開いても窓にしまう。押したときだけ見える(人に見せてもバレないように・r1126-115 追記9⑤)
              const sealed = ok && (st.key === 'night' || st.key === 'secret');
              const shown = ok && (!sealed || seal[`${c.id}:${st.key}`]);
              return (
                <li key={st.key} className="mh-nv-prof-item" data-xmas-novel-profile-item={st.key} data-open={ok ? '' : undefined}>
                  <div className="mh-nv-serif mh-nv-prof-label">{st.label}</div>
                  {sealed && !shown
                    ? <button type="button" className="mh-nv-prof-seal" data-xmas-novel-profile-seal={st.key} onClick={() => setSeal((o) => ({ ...o, [`${c.id}:${st.key}`]: true }))}><span className="mh-nv-serif stamp">封</span><span className="mh-nv-prof-seal-text">{xmasNovelWrap('答えに近いので伏せています。押すと開きます')}</span></button>
                    : <div className="mh-nv-prof-type mh-nv-prof-text">{ok ? xmasNovelWrap(p[st.key] || '') : <span className="mh-nv-prof-black" style={{ width: '11em' }} />}</div>}
                  {!ok && met && <div className="mh-nv-prof-hint">{xmasNovelWrap(`${st.hint}、書き足されます`)}</div>}
                </li>
              );
            })}
          </ul>
          {/* まだ会っていない人は、同じ一言を4つの欄に繰り返さず、下に1回だけ出す(総点検 AT-2611E-356・362) */}
          {!met && <div className="mh-nv-prof-hint mt-2" data-xmas-novel-profile-unmet>{xmasNovelWrap('この人物に会うと、4つの欄が書き足されます')}</div>}
        </div>
        <button type="button" className="mh-nv-btn wide mt-4" data-xmas-novel-profile-back onClick={() => { setPick(''); setSeal({}); }}>一覧へ</button>
      </div>
    );
  }
  return (
    <div className="my-auto w-full max-w-md" data-xmas-novel-profile-list>
      <div className="mh-nv-serif mh-nv-gold text-center text-[22px] font-black tracking-widest">人物調書</div>
      <div className="mh-nv-rule" />
      <p className="mh-nv-plain mb-3 text-center text-[11px] text-slate-300">{xmasNovelWrap(met0 ? '物語を読み進めるほど、調書が書き足されていきます' : '物語を読みはじめると、調書がひらきます')}</p>
      <div className="mh-nv-prof-grid">
        {cast.map((x) => {
          const m = metOf(x.id);
          return (
            <button type="button" key={x.id} className="mh-nv-prof-cell active:scale-95" data-xmas-novel-profile-pick={x.id} data-met={m ? '' : undefined} disabled={!met0} onClick={() => setPick(x.id)}>
              <XmasNovelProfilePhoto c={x} met={m} />
              <span className="mh-nv-prof-type no">{no(x)}</span>
              <span className="mh-nv-serif nm">{m ? x.name : <span className="mh-nv-prof-black" style={{ width: '3.5em' }} />}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="mh-nv-btn wide mt-4" onClick={onBack}>戻る</button>
    </div>
  );
};
// 見た目(事件簿の画面の CSS のあとに足す。ホラーの見た目の色 --hr-* を使う)
const XMAS_NOVEL_PROFILE_CSS = `
.mh-nv-prof-type { font-family: "Courier New", "BIZ UDMincho", "Noto Serif JP", "Hiragino Mincho ProN", monospace; letter-spacing: .04em; text-shadow: 0 0 .6px rgba(226,217,196,.55), .4px .3px 0 rgba(0,0,0,.6); }
.mh-nv-prof-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
@media (min-width: 560px) { .mh-nv-prof-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.mh-nv-prof-cell { position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 10px 6px 8px; border-radius: 1px; color: var(--hr-bone, #e6dcc6);
  background: linear-gradient(180deg, #2a2119, #19130e); box-shadow: 0 0 0 1px rgba(165,156,135,.18), 0 6px 14px rgba(0,0,0,.55), inset 0 0 18px rgba(0,0,0,.45); }
.mh-nv-prof-cell:nth-child(3n+1) { transform: rotate(-.6deg); } .mh-nv-prof-cell:nth-child(3n) { transform: rotate(.5deg); }
.mh-nv-prof-cell:disabled { opacity: .55; }
.mh-nv-prof-cell .no { font-size: 11px; color: #c9bfa8; }
.mh-nv-prof-cell .nm { font-size: 13px; font-weight: 800; line-height: 1.2; white-space: nowrap; }
.mh-nv-prof-photo { position: relative; display: block; width: 78%; padding: 4px 4px 9px; background: #cbbf9f; box-shadow: 0 3px 6px rgba(0,0,0,.6); transform: rotate(-1.5deg); }
.mh-nv-prof-photo.big { width: 96px; flex: none; transform: rotate(-2.5deg); }
.mh-nv-prof-photo .ph { display: flex; align-items: flex-end; justify-content: center; overflow: hidden; aspect-ratio: 1; background: #1b1510; }
.mh-nv-prof-photo .ph img { width: 100%; height: 100%; object-fit: cover; object-position: top; filter: grayscale(.55) sepia(.65) contrast(1.08) brightness(.86); }
.mh-nv-prof-photo:not([data-met]) .ph { background: #0d0907; }
.mh-nv-prof-photo .clip { position: absolute; left: 10px; top: -10px; width: 11px; height: 26px; stroke: #9a9488; filter: drop-shadow(0 1px 1px rgba(0,0,0,.7)); }
.mh-nv-prof-black { display: inline-block; height: 1em; vertical-align: -.12em; max-width: 100%; background: #030202; border-radius: 1px; box-shadow: 0 0 0 1px rgba(165,156,135,.22), inset 0 0 4px rgba(60,50,40,.5); }
.mh-nv-prof-sheet { position: relative; padding: 14px 16px 16px; color: var(--hr-bone, #e6dcc6); background: linear-gradient(180deg, #261e16, #16110c); box-shadow: 0 0 0 1px rgba(165,156,135,.2), 0 24px 50px rgba(0,0,0,.6), inset 0 0 50px rgba(0,0,0,.5); }
.mh-nv-prof-top { display: flex; align-items: center; justify-content: space-between; padding-bottom: 8px; margin-bottom: 12px; border-bottom: 1px dashed rgba(165,156,135,.35); font-size: 11px; color: var(--hr-bone2, #a59c87); }
.mh-nv-prof-secret { padding: 1px 8px; border: 2px solid var(--hr-red2, #a3161f); color: var(--hr-red2, #a3161f); font-weight: 900; letter-spacing: .3em; transform: rotate(-4deg); }
.mh-nv-prof-head { display: flex; align-items: flex-end; gap: 14px; padding-bottom: 10px; border-bottom: 1px solid rgba(109,11,18,.55); }
.mh-nv-prof-head > div { position: relative; }
.mh-nv-prof-role { font-size: 11px; color: var(--hr-bone2, #a59c87); }
.mh-nv-prof-kana { margin-top: 3px; font-size: 11px; color: var(--hr-bone2, #a59c87); }
.mh-nv-prof-name { font-size: 24px; font-weight: 900; letter-spacing: .12em; line-height: 1.2; }
.mh-nv-prof-say { margin-top: 10px; padding-left: 1em; text-indent: -1em; font-size: 13.5px; font-weight: 700; line-height: 1.7; }
.mh-nv-prof-item { padding: 8px 10px; background: rgba(0,0,0,.22); box-shadow: inset 2px 0 0 rgba(109,11,18,.8); }
/* 欄の見出しが暗い赤で茶色地に埋もれていた(総点検 AT-2611E-358・369) */
.mh-nv-prof-label { font-size: 13px; font-weight: 900; letter-spacing: .2em; color: #e0534f; text-shadow: 0 1px 2px #000; }
.mh-nv-prof-text { margin-top: 3px; font-size: 13px; line-height: 1.75; }
.mh-nv-prof-hint { margin-top: 2px; font-size: 10px; color: var(--hr-bone2, #a59c87); }
.mh-nv-prof-seal { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; margin-top: 4px; padding: 6px 10px; font-size: 12px; color: var(--hr-bone2, #a59c87); background: repeating-linear-gradient(135deg, #1d1711 0 8px, #191410 8px 16px); box-shadow: 0 0 0 1px rgba(165,156,135,.25); }
.mh-nv-prof-seal-text { flex: 1 1 auto; min-width: 0; text-align: left; line-height: 1.5; }
.mh-nv-prof-seal > span.stamp { display: grid; flex: none; place-items: center; width: 30px; height: 30px; border-radius: 50%; border: 2px solid var(--hr-red2, #a3161f); color: #c01622; font-weight: 900; }
/* 主役の写真を大きく(96px だと顔が見えなかった・総点検 AT-2611E-355・363) */
.mh-nv-prof-photo.big { width: 124px; }
/* 背の低い横(総点検 AT-2611E-131・132・361): 一覧は6列で12人を2段に、調書は写真と名前(左)・4つの欄(右)の2列にする。
   前は縦と同じ1列のまま中央に細く置かれ、左右が空いて下がはみ出していた */
@media (orientation: landscape) and (max-height: 560px) {
  /* 右上の音と閉じるに重ならないよう、右に 120px あけて左に寄せる(総点検 AT-2611E-368) */
  .mh-nv [data-xmas-novel-profile-list] { max-width: min(calc(100% - 120px), 600px); margin-left: 0; }
  .mh-nv-prof-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
  .mh-nv [data-xmas-novel-profile] { max-width: min(calc(100% - 120px), 760px); margin-left: 0; }
  .mh-nv-prof-sheet { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); grid-template-areas: "top top" "head list" "say list" "unmet list" ". list"; grid-template-rows: auto auto auto auto 1fr; column-gap: 18px; align-items: start; }
  .mh-nv-prof-sheet > .mh-nv-prof-top { grid-area: top; }
  .mh-nv-prof-sheet > .mh-nv-prof-head { grid-area: head; }
  .mh-nv-prof-sheet > .mh-nv-prof-say { grid-area: say; }
  .mh-nv-prof-sheet > [data-xmas-novel-profile-unmet] { grid-area: unmet; }
  .mh-nv-prof-sheet > ul { grid-area: list; margin-top: 0; }
  .mh-nv-prof-photo.big { width: 104px; }
}
@media (prefers-reduced-motion: reduce) { .mh-nv-prof-cell, .mh-nv-prof-photo { transform: none !important; } }
`;
