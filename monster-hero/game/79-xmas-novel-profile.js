const XMAS_NOVEL_PROFILE_STEPS = Object.freeze([{
  key: 'met',
  label: '名前と顔',
  hint: '第一章を読むと',
  ok: sv => xmasNovelProfileCh(sv, 1)
}, {
  key: 'who',
  label: '人となり',
  hint: '第二章へ進むと',
  ok: sv => xmasNovelProfileCh(sv, 2)
}, {
  key: 'tie',
  label: 'つながり',
  hint: '第六章へ進むと',
  ok: sv => xmasNovelProfileCh(sv, 6)
}, {
  key: 'night',
  label: 'あの夜の動き',
  hint: '第七章のあと、結末を見ると',
  ok: sv => xmasNovelProfileCh(sv, 7) && !!(sv && Array.isArray(sv.endings) && sv.endings.length)
}, {
  key: 'secret',
  label: '秘密',
  hint: '本当の結末を見ると',
  ok: sv => !!(sv && Array.isArray(sv.endings) && sv.endings.includes('END-G'))
}]);
const xmasNovelProfileCh = (sv, n) => {
  if (!sv || typeof sv !== 'object') return false;
  const snaps = sv.snaps && typeof sv.snaps === 'object' ? Object.keys(sv.snaps) : [];
  if (snaps.some(k => {
    const m = /^C(\d+)$/.exec(k);
    return !!m && Number(m[1]) >= n;
  })) return true;
  if (n <= 1) return Array.isArray(sv.read) && sv.read.some(k => /^C1-/.test(String(k))) || Array.isArray(sv.endings) && sv.endings.length > 0;
  return false;
};
const XMAS_NOVEL_PROFILES = Object.freeze({
  atsu: {
    role: '名探偵',
    say: '雪山のペンションって、それだけでワクワクする笑',
    who: '勘とひらめきで走る名探偵。助手はみゅあ。同じ探偵の服がかぶったソラシドと、どちらが先に謎を解くかの勝負をしている',
    night: 'ふだんは軽口ばかりだが、重い場面では冗談をやめて言い切る。疑われた仲間を、まっ先にかばいに行く',
    tie: 'ソラシドとは張り合いながらも、だれよりも推理を信じている相手。みゅあの「ひらめきの一言」に、何度も道を開かれている',
    secret: '主役を任された夜は、最後に「謎は全て解けた!」と真相を明かす。12年前の聖夜とのつながりは無く、だからこそまっすぐに真実を追えた'
  },
  myua: {
    role: 'あつの助手',
    say: 'はいはい、名探偵が2人！ 助手のあたしは、あつくんのほうね！',
    who: 'あつの助手で、驚き役。思ったことがすぐ顔と声に出る。何気ない一言が、推理のきっかけになることが多い',
    night: '夜中に、ひとりで台所にいた。手もとには黒い毛糸。そのせいで、疑いの目を向けられたことがある',
    tie: 'あつくんの助手であることが、何よりの自慢。ももすけとは、きゃあきゃあ言い合える仲',
    secret: '台所で編んでいたのは、みんなに配るマフラー。クリスマス会の朝に渡すつもりで、一人ずつ名前を編みこんでいた'
  },
  sorashido: {
    role: '名探偵',
    say: 'ワトソンくん、到着の時刻を',
    who: '記録と計算で推理をつなぐ名探偵。助手はノートパソコンのワトソンくん。重い場面では、笑いを付けずに話す',
    night: '時刻と足どりを一つずつ記録して、だれがいつどこにいたかを組み立てていく。鐘の鳴った時刻にも、最初に引っかかった',
    tie: 'あつとは、探偵の服を先週から決めていたと言い張る好敵手。ワトソンくんの記録を、だれよりも信頼している',
    secret: '主役を任された夜は、最後に「真実はいつもひとつ!」と真相を明かす。12年前の聖夜とのつながりは無い'
  },
  kiki: {
    role: '見張り役',
    say: '私のは、緑のリボンで2回結んでありまつ',
    who: 'ていねいな話し方で、細かいことによく気づく。決めたことは、きちんと書きとめておきたい性分',
    night: 'みんなが眠れない夜、ホールで見張りのノートをつけていた。その間に、白瀬と言葉を交わしている',
    tie: 'ホールで、白瀬と言葉を交わした。その言葉の続きを聞けなかったことを、気にかけている',
    secret: '見張りのノートには、書かずにおいたことがある。だれかを疑わせないために、自分の胸にしまった一行'
  },
  momosuke: {
    role: '招かれた客',
    say: 'ももは、ケーキのいちごの係〜♡',
    who: '甘えんぼうで、にぎやかなのが大好き。こわいことは、こわいと口に出せる素直さを持っている',
    night: '倒れた影を最初に見つけたのは、ももすけだった。「黒いサンタ」という言葉を、なぜか前にも聞いた気がしている',
    tie: 'きゅうこを「きゅうちゃん」と呼んで、いつもくっついている。みゅあとは、おしゃべりの相棒',
    secret: '12年前の聖夜、まだ小さかったももすけは、家族でこのペンションに泊まっていた。窓の外の影を「黒いサンタ」と呼んで泣いた。それが、この山の言い伝えの始まりになった'
  },
  dra: {
    role: '招かれた客',
    say: 'ごはんの係！ もちまる、おで、おまえとは仲良くなれそうだ',
    who: '食いしん坊で、まっすぐ。むずかしいことを考えるより、目の前の人を大事にする',
    night: '事件のたびに、なぜかドラのそばに手がかりが残る。それでも「なにも見てない」とだけ言って、口をつぐんだ',
    tie: 'もちまるとは、ごはんの話で1日目から意気投合した。みんなのお皿が空になると、うれしそうにする',
    secret: '停電の夜、台所で、裏口から戻ってきた人とすれちがっていた。その人が泣いていたから、だれにも言わず、疑いを自分で引き受けようとした'
  },
  kyuko: {
    role: '招かれた客',
    say: 'ほい、それ、俺がやるよぉ。古い時計、好きなんだ',
    who: 'ゆるい話し方の、のんびり屋。古い時計が好き',
    night: 'ホールの柱時計のねじ巻き係を、自分から引き受けた。ペンションに着いたとき、少しの間だけ立ち止まって見上げていた。吹雪の中へ出て行き、そのあとには、リボンだけが残された',
    tie: 'ももすけにいつもくっつかれている。えるびんの子どもの頃の話を、スプーンを止めて聞いていた',
    secret: '「黒いサンタ」の正体。12年前の聖夜、閉ざされた裏口の外で母を亡くした息子。母を待った夜と同じ夜を、もう一度ここで作ろうとした'
  },
  erubin: {
    role: '招かれた客',
    say: '……静かだね。雪が、音を全部吸いこんでるみたい',
    who: 'おだやかで、にぎやかな所では一歩うしろにいるのが落ち着くという',
    night: '子どもの頃は、雪山のふもとに住んでいた。鏡の廊下で写真を撮り、そこに写った影を確かめに行った。そのあと、はしごの下で、足をくじいてうずくまっていた',
    tie: '白瀬と並んで食事をし、自分と似た遠慮を持つ人として話をした。ソラシドとは、静かに話の合う仲',
    secret: '生まれは、ふもとの薬屋。12年前の吹雪の夜、店は早く閉まっていた。戸を叩き続けた人の薬が遅れたことを、本人は覚えていない'
  },
  ichika: {
    role: 'ペンションのオーナー',
    say: 'ようこそ、ペンション・シュプールへ。オーナーのイチーカです',
    who: 'ペンション・シュプールのオーナー。おしとやかで、だれにでも優しい。小さい頃、祖父からこの山の言い伝えを聞かされて育った',
    night: '2階の奥の「開かずの部屋」の鍵を持っている。その部屋のことになると、少しだけ口が重くなる',
    tie: '祖父からペンションを受けついだ。世話役のもちまるとは、家族のような間柄',
    secret: '12年前は、主人だった祖父の孫の少女。いつかあの親子が戻るかもしれないと、二人の泊まった部屋をそのままにしてきた。それが「開かずの部屋」'
  },
  mochimaru: {
    role: 'ペンションの世話役',
    say: '世話役のもちまるだっちー！ ごはんと、暖炉と、夜の見回りは、ぼくに任せてっちー',
    who: 'ペンションの世話役。うそがつけない。ごはんと暖炉と、夜の見回りを受け持っている',
    night: '鍵を全部あずかっているので、何かあるたびに真っ先に頼られる。吹雪の夜は、外に出た人がすぐ戻れるよう、裏口のかんぬきを開けておく',
    tie: 'イチーカの祖父の代から、このペンションで働いている。ドラとは、ごはんの話で特に気が合う',
    secret: '12年前の聖夜の帳面を書いた人。「0時の鐘、なんだか早かったっちー」。うそがつけないから、あの夜の本当がそのまま残っていた'
  },
  kuroba: {
    kana: 'くろば そういちろう',
    role: '招かれざる客',
    say: '時は金なり、だよ',
    who: '都会の大きな音楽事務所の社長。声が大きく、人を見下した話し方をする。いつも懐中時計を見ている',
    night: '楽譜のケースが消えてから、部屋にこもっておびえていた。のこされたのは、23時47分で止まった懐中時計',
    tie: '白瀬を連れて来た。二人とも、差出人「黒いサンタ」の黒い招待状で呼ばれている',
    secret: '12年前の聖夜、柱時計を13分進め、白瀬に裏口を閉めさせた。外にいたのは、曲を売ることを断った作曲家カノン。黒羽はその楽譜を持ち帰り、自分の曲として売り出した'
  },
  shirase: {
    kana: 'しらせ ゆきえ',
    role: '招かれざる客',
    say: '白瀬と申します。……突然、ごめんなさい',
    who: '元は歌手で、今は町の音楽教室の先生。静かで、目をふせて話す。口ぐせは「……ごめんなさい」',
    night: 'えるびんやききに、何かを打ち明けかけていた。のこされたのは、赤い毛糸の手袋と、一通の手紙',
    tie: '昔は黒羽の事務所の新人歌手だった。黒羽の前では、いつも目をふせている',
    secret: '12年前の聖夜、黒羽に言われて、早く鳴った鐘で裏口のかんぬきを閉めた。外にまだ人がいるとは知らなかった。12年間、ずっと悔やんでいた'
  }
});
const XMAS_NOVEL_PROFILE_FACE_FIT = Object.freeze({
  momosuke: [1.2, 8],
  atsu: [1.12, 5],
  kyuko: [1.08, 3],
  ichika: [1.06, 2]
});
let xmasNovelProfileKeysCache = null;
const xmasNovelProfileKeysOf = () => {
  const S = typeof XMAS_NOVEL_SCRIPT !== 'undefined' ? XMAS_NOVEL_SCRIPT : null;
  if (!S) return {};
  if (xmasNovelProfileKeysCache && xmasNovelProfileKeysCache.S === S) return xmasNovelProfileKeysCache.map;
  const map = {};
  (S.scenes || []).forEach(sc => {
    if (sc.outside) return;
    (sc.rows || []).forEach(r => {
      if (r && r.k && typeof r.w === 'string') {
        if (!map[r.w]) map[r.w] = [];
        if (map[r.w].length < 400) map[r.w].push(r.k);
      }
    });
  });
  xmasNovelProfileKeysCache = {
    S,
    map
  };
  return map;
};
const XmasNovelProfileFace = ({
  c,
  met
}) => {
  const f = met && typeof xmasNovelFaceOf === 'function' ? xmasNovelFaceOf(c.id) : '';
  const fit = XMAS_NOVEL_PROFILE_FACE_FIT[c.id];
  return f ? React.createElement("img", {
    src: f,
    alt: "",
    draggable: false,
    style: fit ? {
      transform: `scale(${fit[0]}) translateX(${fit[1]}%)`,
      transformOrigin: '50% 0'
    } : undefined
  }) : React.createElement(XmasNovelShadow, {
    tone: "#0d0907"
  });
};
const XmasNovelProfilePhoto = ({
  c,
  met,
  big
}) => React.createElement("span", {
  className: `mh-nv-prof-photo${big ? ' big' : ''}`,
  "data-met": met ? '' : undefined
}, React.createElement("span", {
  className: "ph"
}, React.createElement(XmasNovelProfileFace, {
  c: c,
  met: met
})), React.createElement("svg", {
  className: "clip",
  viewBox: "0 0 14 34",
  "aria-hidden": "true"
}, React.createElement("path", {
  d: "M4 30 V7 a3 3 0 0 1 6 0 V27 a5 5 0 0 1 -10 0 V9",
  fill: "none",
  strokeWidth: "1.6",
  strokeLinecap: "round"
})));
const XmasNovelProfile = ({
  save,
  onBack
}) => {
  const [pick, setPick] = useState('');
  const [seal, setSeal] = useState({});
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-xmas-novel-profile-css')) return;
    const tag = document.createElement('style');
    tag.id = 'mh-xmas-novel-profile-css';
    tag.textContent = XMAS_NOVEL_PROFILE_CSS;
    document.head.appendChild(tag);
  }, []);
  const sv = save && typeof save === 'object' ? save : {};
  const open = XMAS_NOVEL_PROFILE_STEPS.map(st => {
    try {
      return !!st.ok(sv);
    } catch (e) {
      return false;
    }
  });
  const met0 = open[0];
  const readSet = new Set(Array.isArray(sv.read) ? sv.read : []);
  const keysOf = xmasNovelProfileKeysOf();
  const metOf = id => met0 && (!keysOf[id] || !keysOf[id].length || keysOf[id].some(k => readSet.has(k)));
  const cast = typeof XMAS_NOVEL_CAST !== 'undefined' ? XMAS_NOVEL_CAST : [];
  const c = pick ? cast.find(x => x.id === pick) : null;
  const p = c ? XMAS_NOVEL_PROFILES[c.id] || {} : null;
  const no = x => `No.${String(cast.indexOf(x) + 1).padStart(2, '0')}`;
  if (c && p) {
    const met = metOf(c.id);
    return React.createElement("div", {
      className: "my-auto w-full max-w-md",
      "data-xmas-novel-profile": c.id
    }, React.createElement("div", {
      className: "mh-nv-prof-sheet"
    }, React.createElement("div", {
      className: "mh-nv-prof-top"
    }, React.createElement("span", {
      className: "mh-nv-prof-type"
    }, "人物調書\u3000", no(c)), React.createElement("span", {
      className: "mh-nv-prof-secret mh-nv-serif"
    }, "極秘")), React.createElement("div", {
      className: "mh-nv-prof-head"
    }, React.createElement(XmasNovelProfilePhoto, {
      c: c,
      met: met,
      big: true
    }), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, p.role && React.createElement("div", {
      className: "mh-nv-prof-type mh-nv-prof-role"
    }, met ? p.role : 'まだ会っていない人物'), met && p.kana && React.createElement("div", {
      className: "mh-nv-prof-type mh-nv-prof-kana",
      "data-xmas-novel-profile-kana": true
    }, p.kana), React.createElement("div", {
      className: "mh-nv-prof-name mh-nv-serif"
    }, met ? c.full || c.name : React.createElement("span", {
      className: "mh-nv-prof-black",
      style: {
        width: '4.5em'
      }
    })))), met && p.say && React.createElement("p", {
      className: "mh-nv-prof-say mh-nv-prof-type"
    }, xmasNovelWrap(`「${p.say}」`)), React.createElement("ul", {
      className: "mt-3 space-y-2"
    }, XMAS_NOVEL_PROFILE_STEPS.slice(1).map((st, i) => {
      const ok = met && open[i + 1];
      const sealed = ok && (st.key === 'night' || st.key === 'secret');
      const shown = ok && (!sealed || seal[`${c.id}:${st.key}`]);
      return React.createElement("li", {
        key: st.key,
        className: "mh-nv-prof-item",
        "data-xmas-novel-profile-item": st.key,
        "data-open": ok ? '' : undefined
      }, React.createElement("div", {
        className: "mh-nv-serif mh-nv-prof-label"
      }, st.label), sealed && !shown ? React.createElement("button", {
        type: "button",
        className: "mh-nv-prof-seal",
        "data-xmas-novel-profile-seal": st.key,
        onClick: () => setSeal(o => ({
          ...o,
          [`${c.id}:${st.key}`]: true
        }))
      }, React.createElement("span", {
        className: "mh-nv-serif stamp"
      }, "封"), React.createElement("span", {
        className: "mh-nv-prof-seal-text"
      }, xmasNovelWrap('答えに近いので伏せています。押すと開きます'))) : React.createElement("div", {
        className: "mh-nv-prof-type mh-nv-prof-text"
      }, ok ? xmasNovelWrap(p[st.key] || '') : React.createElement("span", {
        className: "mh-nv-prof-black",
        style: {
          width: '11em'
        }
      })), !ok && met && React.createElement("div", {
        className: "mh-nv-prof-hint"
      }, xmasNovelWrap(`${st.hint}、書き足されます`)));
    })), !met && React.createElement("div", {
      className: "mh-nv-prof-hint mt-2",
      "data-xmas-novel-profile-unmet": true
    }, xmasNovelWrap('この人物に会うと、4つの欄が書き足されます'))), React.createElement("button", {
      type: "button",
      className: "mh-nv-btn wide mt-4",
      "data-xmas-novel-profile-back": true,
      onClick: () => {
        setPick('');
        setSeal({});
      }
    }, "一覧へ"));
  }
  return React.createElement("div", {
    className: "my-auto w-full max-w-md",
    "data-xmas-novel-profile-list": true
  }, React.createElement("div", {
    className: "mh-nv-serif mh-nv-gold text-center text-[22px] font-black tracking-widest"
  }, "人物調書"), React.createElement("div", {
    className: "mh-nv-rule"
  }), React.createElement("p", {
    className: "mh-nv-plain mb-3 text-center text-[11px] text-slate-300"
  }, xmasNovelWrap(met0 ? '物語を読み進めるほど、調書が書き足されていきます' : '物語を読みはじめると、調書がひらきます')), React.createElement("div", {
    className: "mh-nv-prof-grid"
  }, cast.map(x => {
    const m = metOf(x.id);
    return React.createElement("button", {
      type: "button",
      key: x.id,
      className: "mh-nv-prof-cell active:scale-95",
      "data-xmas-novel-profile-pick": x.id,
      "data-met": m ? '' : undefined,
      disabled: !met0,
      onClick: () => setPick(x.id)
    }, React.createElement(XmasNovelProfilePhoto, {
      c: x,
      met: m
    }), React.createElement("span", {
      className: "mh-nv-prof-type no"
    }, no(x)), React.createElement("span", {
      className: "mh-nv-serif nm"
    }, m ? x.name : React.createElement("span", {
      className: "mh-nv-prof-black",
      style: {
        width: '3.5em'
      }
    })));
  })), React.createElement("button", {
    type: "button",
    className: "mh-nv-btn wide mt-4",
    onClick: onBack
  }, "戻る"));
};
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
const XMAS_NOVEL_FLOOR_SPOTS = Object.freeze({
  hall: ['C1-2', 'C1-3', 'C1-4', 'C1-6'],
  road: ['C1-1'],
  dining: ['C1-5', 'C3-5', 'C6-3'],
  kitchen: ['C1-2', 'C2-2', 'C4-3'],
  pantry: ['C2-2', 'C2-3', 'C4-3', 'C5-M'],
  backdoor: ['C2-3', 'C2-5', 'C3-4'],
  hall2: ['C1-M', 'C2-1', 'C3-M'],
  rooms: ['C1-2', 'C1-3', 'C1-4', 'C1-5', 'C1-6', 'C1-M'],
  kuroha: ['C1-M', 'C2-M', 'C2-4'],
  shirase: ['C4-M', 'C5-5'],
  locked: ['C1-4', 'C3-M', 'C4-1'],
  lockedIn: ['C4-1', 'C4-2'],
  field: ['C3-1', 'C3-2'],
  shed: ['C3-3', 'C5-1', 'C6-1', 'C6-8'],
  study: ['C5-1', 'C5-X'],
  mirror: ['C5-2', 'C5-4'],
  mirrorDoor: ['C5-4', 'C5-5'],
  passage: ['C6-1', 'C6-5', 'C6-6'],
  dora: ['C6-Z', 'C6-2'],
  kyuko: ['C6-9'],
  cliff: ['C6-8'],
  attic: ['C8-Z', 'C8-2', 'C8-R', 'C8-3']
});
const xmasNovelFloorScenes = save => {
  const out = new Set();
  const read = save && Array.isArray(save.read) ? save.read : [];
  read.forEach(k => {
    const s = String(k || '');
    const i = s.indexOf(':');
    if (i > 0) out.add(s.slice(0, i));
  });
  return out;
};
const xmasNovelFloorKnown = save => {
  const sc = xmasNovelFloorScenes(save);
  const k = {};
  Object.keys(XMAS_NOVEL_FLOOR_SPOTS).forEach(id => {
    k[id] = XMAS_NOVEL_FLOOR_SPOTS[id].some(s => sc.has(s));
  });
  return k;
};
const xmasNovelFloorOpen = save => {
  const k = xmasNovelFloorKnown(save);
  return !!(k.hall || k.road);
};
const XmasNovelFloorRoom = ({
  x,
  y,
  w,
  h,
  on,
  label,
  sub,
  id,
  hideIfOff,
  vertical,
  vx = 0,
  small
}) => {
  if (!on && hideIfOff) return null;
  const cx = x + w / 2 + (vertical ? vx : 0);
  const cy = y + h / 2;
  return React.createElement("g", {
    "data-xmas-novel-floor-room": id,
    "data-on": on ? '' : undefined
  }, React.createElement("rect", {
    x: x,
    y: y,
    width: w,
    height: h,
    className: on ? 'rm' : 'rm off'
  }), on ? vertical ? React.createElement("text", {
    x: cx,
    y: cy - (label.length - 1) * 6.5,
    className: "lb",
    textAnchor: "middle"
  }, label.split('').map((ch, i) => React.createElement("tspan", {
    key: i,
    x: cx,
    dy: i ? 13 : 0
  }, ch))) : React.createElement(React.Fragment, null, String(label).split('\n').map((ln, i, a) => React.createElement("text", {
    key: i,
    x: cx,
    y: (sub ? cy - 2 : cy + 4) + (i - (a.length - 1) / 2) * (small ? 13 : 14),
    className: small ? 'lb nm' : 'lb',
    textAnchor: "middle"
  }, ln)), sub && React.createElement("text", {
    x: cx,
    y: cy + 11 + (String(label).split('\n').length - 1) * 7,
    className: "sb",
    textAnchor: "middle"
  }, sub)) : React.createElement("text", {
    x: cx,
    y: cy + 6,
    className: "q",
    textAnchor: "middle"
  }, "？"));
};
const XmasNovelFloorStairs = ({
  x,
  y,
  w,
  h,
  n = 5,
  horiz
}) => React.createElement("g", {
  className: "st"
}, React.createElement("rect", {
  x: x,
  y: y,
  width: w,
  height: h
}), Array.from({
  length: n - 1
}, (_, i) => horiz ? React.createElement("line", {
  key: i,
  x1: x + (i + 1) * w / n,
  y1: y,
  x2: x + (i + 1) * w / n,
  y2: y + h
}) : React.createElement("line", {
  key: i,
  x1: x,
  y1: y + (i + 1) * h / n,
  x2: x + w,
  y2: y + (i + 1) * h / n
})));
const XmasNovelFloorNode = ({
  x,
  y,
  label,
  anchor = 'start',
  dx = 5,
  dy = 3
}) => React.createElement("g", {
  className: "nd"
}, React.createElement("circle", {
  cx: x,
  cy: y,
  r: "3.2"
}), label && React.createElement("text", {
  x: x + (anchor === 'end' ? -dx : dx),
  y: y + dy,
  textAnchor: anchor
}, label));
const XmasNovelFloorGround = ({
  k
}) => React.createElement("svg", {
  viewBox: "0 0 340 352",
  className: "mh-nvf-svg",
  "data-xmas-novel-floor-svg": "1f",
  role: "img",
  "aria-label": "1階と外の間取り"
}, React.createElement("rect", {
  x: "0",
  y: "0",
  width: "340",
  height: "74",
  className: "snow"
}), k.field ? React.createElement("text", {
  x: "170",
  y: "20",
  className: "out",
  textAnchor: "middle"
}, "雪原(裏手)") : React.createElement("text", {
  x: "170",
  y: "20",
  className: "q",
  textAnchor: "middle"
}, "？"), k.cliff ? React.createElement("g", {
  "data-xmas-novel-floor-room": "cliff",
  "data-on": ""
}, React.createElement("path", {
  d: "M6 30 L40 30 L46 38 L56 34 L64 44 L60 58 L6 58 Z",
  className: "cliff"
}), React.createElement("text", {
  x: "30",
  y: "70",
  className: "out",
  textAnchor: "middle"
}, "崖")) : React.createElement("g", {
  "data-xmas-novel-floor-room": "cliff"
}, React.createElement("text", {
  x: "30",
  y: "48",
  className: "q",
  textAnchor: "middle"
}, "？")), React.createElement(XmasNovelFloorRoom, {
  id: "shed",
  x: 262,
  y: 20,
  w: 58,
  h: 34,
  on: k.shed,
  label: "薪小屋"
}), k.backdoor && k.field && k.cliff && React.createElement("path", {
  d: "M80 80 L80 56 L48 46",
  className: "foot"
}), React.createElement("rect", {
  x: "18",
  y: "80",
  width: "304",
  height: "216",
  className: "wall"
}), React.createElement(XmasNovelFloorRoom, {
  id: "pantry",
  x: 18,
  y: 80,
  w: 52,
  h: 58,
  on: k.pantry,
  label: "食料庫"
}), React.createElement(XmasNovelFloorRoom, {
  id: "kitchen",
  x: 70,
  y: 80,
  w: 80,
  h: 58,
  on: k.kitchen,
  label: "台所"
}), k.kitchen && React.createElement(React.Fragment, null, React.createElement(XmasNovelFloorStairs, {
  x: 128,
  y: 84,
  w: 18,
  h: 30,
  n: 5
}), React.createElement("text", {
  x: "137",
  y: "126",
  className: "sb",
  textAnchor: "middle"
}, "裏の階段")), k.backdoor ? React.createElement("g", {
  "data-xmas-novel-floor-room": "backdoor",
  "data-on": ""
}, React.createElement("rect", {
  x: "72",
  y: "76",
  width: "16",
  height: "8",
  className: "door"
}), React.createElement("text", {
  x: "92",
  y: "74",
  className: "out"
}, "裏口")) : null, React.createElement(XmasNovelFloorRoom, {
  id: "dining",
  x: 18,
  y: 138,
  w: 132,
  h: 158,
  on: k.dining,
  label: "食堂",
  sub: "窓が大きい"
}), React.createElement(XmasNovelFloorRoom, {
  id: "hall",
  x: 150,
  y: 80,
  w: 100,
  h: 176,
  on: k.hall,
  label: ""
}), k.hall && React.createElement("g", null, React.createElement("text", {
  x: "186",
  y: "212",
  className: "lb",
  textAnchor: "middle"
}, "ホール"), React.createElement("path", {
  d: "M180 150 L166 184 L194 184 Z M180 140 L170 164 L190 164 Z",
  className: "tree"
}), React.createElement("text", {
  x: "180",
  y: "196",
  className: "sb",
  textAnchor: "middle"
}, "もみの木"), React.createElement(XmasNovelFloorStairs, {
  x: 220,
  y: 86,
  w: 26,
  h: 52,
  n: 6
}), React.createElement("text", {
  x: "233",
  y: "148",
  className: "sb",
  textAnchor: "middle"
}, "大きな階段"), React.createElement("rect", {
  x: "172",
  y: "83",
  width: "12",
  height: "16",
  className: "clock"
}), React.createElement("text", {
  x: "178",
  y: "110",
  className: "sb",
  textAnchor: "middle"
}, "柱時計"), React.createElement("rect", {
  x: "242",
  y: "176",
  width: "8",
  height: "26",
  className: "fire"
}), React.createElement("text", {
  x: "238",
  y: "214",
  className: "sb",
  textAnchor: "end"
}, "暖炉")), React.createElement(XmasNovelFloorRoom, {
  id: "hall-front",
  x: 150,
  y: 256,
  w: 100,
  h: 40,
  on: k.hall,
  label: "玄関"
}), k.hall && React.createElement("rect", {
  x: "186",
  y: "292",
  width: "28",
  height: "8",
  className: "door"
}), React.createElement(XmasNovelFloorRoom, {
  id: "study",
  x: 250,
  y: 80,
  w: 72,
  h: 58,
  on: k.study,
  label: "書斎",
  sub: k.passage ? '' : '本棚・窓'
}), React.createElement(XmasNovelFloorRoom, {
  id: "mirror",
  x: 250,
  y: 138,
  w: 72,
  h: 158,
  on: k.mirror,
  label: "鏡の廊下",
  vertical: true,
  vx: 14
}), k.mirror && React.createElement("g", {
  className: "mir"
}, [150, 176, 202, 228, 254, 280].map(y => React.createElement("line", {
  key: y,
  x1: "318",
  y1: y,
  x2: "318",
  y2: y + 16
}))), k.hall && React.createElement("g", null, React.createElement("rect", {
  x: "222",
  y: "300",
  width: "22",
  height: "10",
  className: "wood"
}), React.createElement("text", {
  x: "248",
  y: "309",
  className: "out"
}, "薪の山")), k.road ? React.createElement("g", {
  "data-xmas-novel-floor-room": "road",
  "data-on": ""
}, React.createElement("path", {
  d: "M200 300 C200 318 186 330 168 350",
  className: "road"
}), React.createElement("text", {
  x: "160",
  y: "336",
  className: "out",
  textAnchor: "end"
}, "ふもとへの山道")) : null, k.mirrorDoor && !k.passage && React.createElement("g", {
  "data-xmas-novel-floor-passage": "part"
}, React.createElement("path", {
  d: "M256 232 L256 210",
  className: "pass"
}), React.createElement(XmasNovelFloorNode, {
  x: 256,
  y: 232,
  label: "鏡の扉"
}), React.createElement("text", {
  x: "262",
  y: "208",
  className: "qs"
}, "？")), k.passage && React.createElement("g", {
  "data-xmas-novel-floor-passage": ""
}, React.createElement("path", {
  d: "M250 190 L256 190 L256 232 M256 190 L256 128 L280 128 M256 128 L256 76 L290 54",
  className: "pass"
}), React.createElement(XmasNovelFloorNode, {
  x: 250,
  y: 190,
  label: "暖炉わきの板",
  anchor: "end",
  dx: 2,
  dy: -18
}), React.createElement(XmasNovelFloorNode, {
  x: 256,
  y: 232,
  label: "鏡の扉"
}), React.createElement(XmasNovelFloorNode, {
  x: 280,
  y: 128,
  label: "本棚の裏"
}), React.createElement(XmasNovelFloorNode, {
  x: 290,
  y: 54,
  label: "床下",
  anchor: "end",
  dx: 5,
  dy: 12
}), React.createElement("path", {
  d: "M256 160 l-4 6 h8 z",
  className: "up"
}), React.createElement("text", {
  x: "262",
  y: "166",
  className: "ps"
}, "はしご(上へ)")));
const XmasNovelFloorUpper = ({
  k
}) => React.createElement("svg", {
  viewBox: "0 0 340 196",
  className: "mh-nvf-svg",
  "data-xmas-novel-floor-svg": "2f",
  role: "img",
  "aria-label": "2階の間取り"
}, React.createElement("rect", {
  x: "18",
  y: "14",
  width: "304",
  height: "168",
  className: "wall"
}), React.createElement("rect", {
  x: "74",
  y: "78",
  width: "248",
  height: "30",
  className: k.hall2 || k.rooms ? 'cor' : 'rm off',
  "data-xmas-novel-floor-room": "hall2"
}), k.hall2 || k.rooms ? React.createElement("text", {
  x: "200",
  y: "97",
  className: "lb",
  textAnchor: "middle"
}, "2階の廊下") : React.createElement("text", {
  x: "200",
  y: "99",
  className: "q",
  textAnchor: "middle"
}, "？"), React.createElement(XmasNovelFloorRoom, {
  id: "dora",
  x: 74,
  y: 14,
  w: 56,
  h: 64,
  on: k.hall2 || k.rooms,
  small: true,
  label: k.rooms || k.dora ? 'ドラ' : '客室',
  sub: k.dora && k.passage ? '暖炉' : ''
}), React.createElement(XmasNovelFloorRoom, {
  id: "kuroha",
  x: 130,
  y: 14,
  w: 56,
  h: 64,
  on: k.hall2 || k.rooms,
  small: true,
  label: k.kuroha ? '黒羽' : '客室'
}), React.createElement(XmasNovelFloorRoom, {
  id: "atsu",
  x: 186,
  y: 14,
  w: 68,
  h: 64,
  on: k.hall2 || k.rooms,
  small: true,
  label: k.rooms ? 'あつ\nソラシド' : '客室'
}), React.createElement(XmasNovelFloorRoom, {
  id: "myua",
  x: 254,
  y: 14,
  w: 68,
  h: 64,
  on: k.hall2 || k.rooms,
  small: true,
  label: k.rooms ? 'みゅあ\nももすけ' : '客室'
}), (k.hall2 || k.rooms) && React.createElement(React.Fragment, null, React.createElement(XmasNovelFloorStairs, {
  x: 78,
  y: 112,
  w: 26,
  h: 20,
  n: 4,
  horiz: true
}), React.createElement("text", {
  x: "91",
  y: "146",
  className: "sb",
  textAnchor: "middle"
}, "裏の"), React.createElement("text", {
  x: "91",
  y: "157",
  className: "sb",
  textAnchor: "middle"
}, "階段")), React.createElement(XmasNovelFloorRoom, {
  id: "kyuko",
  x: 108,
  y: 108,
  w: 70,
  h: 74,
  on: k.hall2 || k.rooms,
  small: true,
  label: k.rooms ? 'きゅうこ\nえるびん' : '客室'
}), React.createElement(XmasNovelFloorRoom, {
  id: "shirase",
  x: 178,
  y: 108,
  w: 58,
  h: 74,
  on: k.hall2 || k.rooms,
  small: true,
  label: k.shirase ? '白瀬' : '客室'
}), React.createElement(XmasNovelFloorRoom, {
  id: "kiki",
  x: 236,
  y: 108,
  w: 52,
  h: 74,
  on: k.hall2 || k.rooms,
  small: true,
  label: k.rooms ? 'きき' : '客室',
  sub: k.rooms ? '小さな部屋' : ''
}), (k.hall2 || k.rooms) && React.createElement(React.Fragment, null, React.createElement(XmasNovelFloorStairs, {
  x: 292,
  y: 112,
  w: 26,
  h: 66,
  n: 7
}), React.createElement("text", {
  x: "322",
  y: "194",
  className: "sb",
  textAnchor: "end"
}, "大きな階段(ホールへ)")), React.createElement(XmasNovelFloorRoom, {
  id: "locked",
  x: 18,
  y: 14,
  w: 56,
  h: 168,
  on: k.locked,
  label: "開かずの部屋",
  vertical: true
}), k.locked && React.createElement("rect", {
  x: "70",
  y: "84",
  width: "8",
  height: "18",
  className: k.lockedIn ? 'door' : 'door shut'
}), k.passage && React.createElement("g", {
  "data-xmas-novel-floor-passage": ""
}, React.createElement("path", {
  d: "M24 18 L258 18",
  className: "pass"
}), k.dora && React.createElement(XmasNovelFloorNode, {
  x: 102,
  y: 18
}), React.createElement("path", {
  d: "M252 18 L252 8",
  className: "pass"
}), React.createElement("path", {
  d: "M252 4 l-4 6 h8 z",
  className: "up"
}), React.createElement("text", {
  x: "22",
  y: "10",
  className: "ps"
}, "客室の並びの壁の裏"), React.createElement("text", {
  x: "244",
  y: "10",
  className: "ps",
  textAnchor: "end"
}, "はしご(上へ)")));
const XmasNovelFloorAttic = ({
  k
}) => React.createElement("svg", {
  viewBox: "0 0 340 92",
  className: "mh-nvf-svg",
  "data-xmas-novel-floor-svg": "attic",
  role: "img",
  "aria-label": "屋根裏"
}, React.createElement("path", {
  d: "M14 86 L170 14 L326 86 Z",
  className: k.attic ? 'wall' : 'rm off',
  "data-xmas-novel-floor-room": "attic",
  "data-on": k.attic ? '' : undefined
}), k.road && React.createElement("g", {
  className: "vane"
}, React.createElement("line", {
  x1: "170",
  y1: "14",
  x2: "170",
  y2: "2"
}), React.createElement("path", {
  d: "M164 4 L176 4 L172 1"
})), k.road && React.createElement("text", {
  x: "182",
  y: "10",
  className: "out"
}, "風見鶏"), k.attic ? React.createElement(React.Fragment, null, React.createElement("text", {
  x: "150",
  y: "62",
  className: "lb",
  textAnchor: "middle"
}, "屋根裏"), React.createElement("text", {
  x: "150",
  y: "76",
  className: "sb",
  textAnchor: "middle"
}, "ふだんは釘づけ")) : React.createElement("text", {
  x: "170",
  y: "68",
  className: "q",
  textAnchor: "middle"
}, "？"), k.passage && React.createElement("g", {
  "data-xmas-novel-floor-passage": ""
}, React.createElement("path", {
  d: "M270 92 L270 80",
  className: "pass"
}), React.createElement("rect", {
  x: "258",
  y: "76",
  width: "24",
  height: "5",
  className: "board"
}), React.createElement("text", {
  x: "252",
  y: "82",
  className: "ps",
  textAnchor: "end"
}, k.attic ? 'はしごの上の板' : '行き止まりの板')));
const XMAS_NOVEL_FLOOR_NOTES = Object.freeze([{
  on: 'hall',
  floor: '1階',
  name: 'ホール',
  text: 'もみの木・暖炉・柱時計。奥に2階への大きな階段'
}, {
  on: 'hall',
  floor: '1階',
  name: '玄関',
  text: '脇に薪が背の高さまで積まれている'
}, {
  on: 'dining',
  floor: '1階',
  name: '食堂',
  text: 'みんなで夕ごはんを食べた所。夜は窓が鏡のよう'
}, {
  on: 'kitchen',
  floor: '1階',
  name: '台所',
  text: '脇に、世話役の使う細い裏の階段'
}, {
  on: 'pantry',
  floor: '1階',
  name: '食料庫',
  text: '台所の奥。冬の分の蓄え'
}, {
  on: 'backdoor',
  floor: '1階',
  name: '裏口',
  text: '台所の奥から、裏手の雪原へ出る扉'
}, {
  on: 'study',
  floor: '1階',
  name: '書斎',
  text: '本と古い楽譜の匂い。窓から薪小屋が見える'
}, {
  on: 'mirror',
  floor: '1階',
  name: '鏡の廊下',
  text: '人の背丈ほどの鏡が、壁いっぱいに並ぶ細い廊下'
}, {
  on: 'hall2',
  floor: '2階',
  name: '2階の廊下',
  text: '客室の扉が並ぶ。上がり口は大きな階段と裏の階段'
}, {
  on: 'rooms',
  floor: '2階',
  name: '部屋割り',
  text: 'あつとソラシド、みゅあとももすけ、きゅうことえるびんは2人部屋。ききは階段のそばの小さな部屋、ドラは1人部屋'
}, {
  on: 'rooms',
  floor: '館',
  name: '館の人',
  text: 'イチーカともちまるは館で働く人。客室の部屋割りには入っていない'
}, {
  on: 'locked',
  floor: '2階',
  name: '開かずの部屋',
  text: '2階の廊下のつきあたり。イチーカが鍵を持つ'
}, {
  on: 'lockedIn',
  floor: '2階',
  name: '開かずの部屋の中',
  text: '小さなベッドと木の作業机。机の上にオルゴール'
}, {
  on: 'field',
  floor: '外',
  name: '雪原',
  text: '裏口の外に広がる。足あとがよく残る'
}, {
  on: 'shed',
  floor: '外',
  name: '薪小屋',
  text: '裏手。もちまるが毎朝、薪を運んでくる'
}, {
  on: 'cliff',
  floor: '外',
  name: '崖',
  text: '雪原の先。切り立っていて、下は深い'
}, {
  on: 'passage',
  floor: '壁の中',
  name: '壁の中の通り道',
  text: 'ホールの暖炉わき・書斎の本棚の裏・鏡の廊下・2階の客室の壁の裏・薪小屋の床下へ枝分かれ。はしごは上へ'
}, {
  on: 'attic',
  floor: '屋根裏',
  name: '屋根裏',
  text: 'ふだんは釘づけ。通り道のはしごの上から'
}]);
const XmasNovelFloor = ({
  save,
  inRead,
  onBack
}) => {
  const sv = save && typeof save === 'object' ? save : {};
  const k = xmasNovelFloorKnown(sv);
  const shown = XMAS_NOVEL_FLOOR_NOTES.filter(n => k[n.on]);
  const hidden = Object.keys(XMAS_NOVEL_FLOOR_SPOTS).filter(id => !k[id]).length;
  return React.createElement(React.Fragment, null, inRead && React.createElement("div", {
    className: "mh-nvd-dim mh-nvf-dim",
    onClick: onBack
  }), React.createElement("div", {
    className: "mh-nvf",
    "data-xmas-novel-floor": true,
    "data-in-read": inRead ? '' : undefined,
    onClick: ev => ev.stopPropagation()
  }, React.createElement("style", null, XMAS_NOVEL_FLOOR_CSS), React.createElement("div", {
    className: "mh-nvf-bar"
  }, React.createElement("div", {
    className: "mh-nvf-row"
  }, React.createElement("button", {
    type: "button",
    className: "mh-nvf-back",
    "data-xmas-novel-floor-back": true,
    onClick: onBack
  }, React.createElement("b", null, "‹"), inRead ? '読んでいた所へ' : '戻る'), React.createElement("h2", {
    className: "mh-nv-serif mh-nvf-ttl"
  }, "館の間取り")), React.createElement("div", {
    className: "mh-nv-serif mh-nvf-sub"
  }, "ペンション・シュプール")), React.createElement("div", {
    className: "mh-nvf-body"
  }, React.createElement("p", {
    className: "mh-nvf-lead"
  }, typeof xmasNovelWrap === 'function' ? xmasNovelWrap('物語を読み進めるほど、間取りが書き足されていきます。まだ出てきていない所は「？」') : '物語を読み進めるほど、間取りが書き足されていきます。まだ出てきていない所は「？」'), React.createElement("section", {
    className: "mh-nvf-card",
    "data-xmas-novel-floor-sec": "attic"
  }, React.createElement("div", {
    className: "mh-nv-serif mh-nvf-h"
  }, "屋根裏"), React.createElement(XmasNovelFloorAttic, {
    k: k
  })), React.createElement("section", {
    className: "mh-nvf-card",
    "data-xmas-novel-floor-sec": "2f"
  }, React.createElement("div", {
    className: "mh-nv-serif mh-nvf-h"
  }, "2階"), React.createElement(XmasNovelFloorUpper, {
    k: k
  })), React.createElement("section", {
    className: "mh-nvf-card",
    "data-xmas-novel-floor-sec": "1f"
  }, React.createElement("div", {
    className: "mh-nv-serif mh-nvf-h"
  }, "1階と外", React.createElement("span", null, "上が裏手・下が玄関")), React.createElement(XmasNovelFloorGround, {
    k: k
  })), k.passage && React.createElement("div", {
    className: "mh-nvf-key"
  }, React.createElement("i", {
    className: "pass"
  }), "赤い点線は壁の中の通り道"), React.createElement("ul", {
    className: "mh-nvf-notes",
    "data-xmas-novel-floor-notes": true
  }, shown.map(n => React.createElement("li", {
    key: n.on + n.name
  }, React.createElement("span", {
    className: "fl"
  }, n.floor), React.createElement("b", {
    className: "mh-nv-serif"
  }, n.name), React.createElement("span", {
    className: "tx"
  }, typeof xmasNovelWrap === 'function' ? xmasNovelWrap(n.text) : n.text)))), hidden > 0 && React.createElement("p", {
    className: "mh-nvf-foot",
    "data-xmas-novel-floor-hidden": hidden
  }, "まだ伏せてある所が、あと", hidden, "つ"), React.createElement("p", {
    className: "mh-nvf-foot"
  }, typeof xmasNovelWrap === 'function' ? xmasNovelWrap('部屋の広さ・向き・部屋の並びは目安です') : '部屋の広さ・向き・部屋の並びは目安です'))));
};
const XMAS_NOVEL_FLOOR_CSS = `
.mh-nvf { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #e2d9c4; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(90% 50% at 50% 10%, rgba(120,96,60,.16), transparent 70%), radial-gradient(120% 80% at 50% 30%, #17120d, #050304 72%); }
.mh-nvf[data-in-read] { top: 30px; border-radius: 16px 16px 0 0; box-shadow: 0 -1px 0 1px rgba(109,11,18,.8), 0 -14px 30px rgba(0,0,0,.85); }
.mh-nvf-dim { position: absolute; inset: 0; z-index: 11; background: rgba(0,0,0,.6); }
.mh-nvf-bar { flex: none; padding: calc(max(8px, env(safe-area-inset-top)) + 2px) 12px 6px; background: linear-gradient(#0b0807 82%, rgba(11,8,7,0)); }
.mh-nvf[data-in-read] .mh-nvf-bar { padding-top: 10px; }
.mh-nvf-row { display: flex; align-items: center; gap: 8px; }
.mh-nvf-back { flex: none; display: flex; align-items: center; gap: 3px; min-width: 44px; height: 44px; padding: 0 12px 0 8px; border-radius: 8px; background: rgba(6,4,4,.85); box-shadow: 0 0 0 1px rgba(163,22,31,.8); color: #e2d9c4; font-size: 14px; font-weight: 800; }
.mh-nvf-back b { font-size: 21px; line-height: 1; margin-top: -2px; }
.mh-nvf-ttl { flex: 1; min-width: 0; text-align: center; margin-right: 52px; font-size: 20px; font-weight: 900; letter-spacing: .18em; color: #e8cf8f; }
.mh-nvf-sub { text-align: center; font-size: 11px; letter-spacing: .3em; color: #a89a7e; margin-top: 2px; }
.mh-nvf-body { flex: 1; min-height: 0; overflow-y: auto; padding: 4px 14px 40px; }
.mh-nvf-body > * { max-width: 440px; margin-left: auto; margin-right: auto; }
.mh-nvf-lead { font-size: 12px; color: #cfc4ab; text-align: center; margin: 4px auto 10px; line-height: 1.6; }
.mh-nvf-card { margin-bottom: 10px; padding: 8px 8px 6px; background: linear-gradient(180deg, #221a13, #16110c); box-shadow: 0 0 0 1px rgba(201,180,138,.22), 0 6px 14px rgba(0,0,0,.55), inset 0 0 22px rgba(0,0,0,.45); border-radius: 2px; }
.mh-nvf-h { font-size: 14px; font-weight: 900; letter-spacing: .2em; color: #e8cf8f; margin: 0 2px 4px; display: flex; align-items: baseline; gap: 8px; }
.mh-nvf-h span { font-size: 10px; letter-spacing: .06em; color: #a89a7e; font-weight: 700; }
.mh-nvf-svg { display: block; width: 100%; height: auto; font-family: "BIZ UDMincho", "Noto Serif JP", "Hiragino Mincho ProN", serif; }
.mh-nvf-svg .wall { fill: rgba(232,214,170,.04); stroke: #c9b48a; stroke-width: 2; }
.mh-nvf-svg .rm { fill: rgba(232,214,170,.05); stroke: #9c8a66; stroke-width: 1.1; }
.mh-nvf-svg .rm.off { fill: rgba(0,0,0,.28); stroke: #5d5140; stroke-dasharray: 3 3; }
.mh-nvf-svg .cor { fill: rgba(232,214,170,.1); stroke: #9c8a66; stroke-width: 1.1; }
.mh-nvf-svg .lb { fill: #eee3c8; font-size: 12px; font-weight: 800; }
.mh-nvf-svg .lb.nm { font-size: 10.5px; }
.mh-nvf-svg .sb { fill: #b9ab8c; font-size: 9px; }
.mh-nvf-svg .out { fill: #d7e2ea; font-size: 10.5px; font-weight: 700; }
.mh-nvf-svg .q { fill: #6d604c; font-size: 16px; font-weight: 900; }
.mh-nvf-svg .qs { fill: #8a6a5a; font-size: 12px; font-weight: 900; }
.mh-nvf-svg .snow { fill: rgba(200,220,235,.07); }
.mh-nvf-svg .cliff { fill: rgba(30,36,44,.9); stroke: #8fa3b3; stroke-width: 1; }
.mh-nvf-svg .foot { fill: none; stroke: rgba(215,226,234,.55); stroke-width: 1.4; stroke-dasharray: 1 4; stroke-linecap: round; }
.mh-nvf-svg .road { fill: none; stroke: rgba(215,226,234,.4); stroke-width: 6; stroke-linecap: round; }
.mh-nvf-svg .door { fill: #c9b48a; } .mh-nvf-svg .door.shut { fill: #7a2a24; }
.mh-nvf-svg .tree { fill: #3f6b45; stroke: #77a27a; stroke-width: .6; }
.mh-nvf-svg .clock { fill: #5a3d24; stroke: #c9a36a; stroke-width: .8; }
.mh-nvf-svg .fire { fill: #7a3b1c; stroke: #e0904a; stroke-width: .8; }
.mh-nvf-svg .wood { fill: #6a4a2c; stroke: #a98257; stroke-width: .6; }
.mh-nvf-svg .board { fill: #6a4a2c; stroke: #c9a36a; stroke-width: .6; }
.mh-nvf-svg .st rect { fill: rgba(232,214,170,.06); stroke: #9c8a66; stroke-width: .8; } .mh-nvf-svg .st line { stroke: #9c8a66; stroke-width: .6; }
.mh-nvf-svg .mir line { stroke: #c7d6e0; stroke-width: 2.4; opacity: .7; }
.mh-nvf-svg .vane line, .mh-nvf-svg .vane path { stroke: #c9b48a; stroke-width: 1.2; fill: none; }
.mh-nvf-svg .pass { fill: none; stroke: #d0343c; stroke-width: 1.8; stroke-dasharray: 4 3; }
.mh-nvf-svg .up { fill: #d0343c; }
.mh-nvf-svg .nd circle { fill: #d0343c; stroke: #2a0b0b; stroke-width: .8; }
.mh-nvf-svg .nd text, .mh-nvf-svg .ps { fill: #f0a8a8; font-size: 9px; font-weight: 700; }
.mh-nvf-key { font-size: 11px; color: #f0a8a8; display: flex; align-items: center; gap: 6px; margin: 0 auto 8px; }
.mh-nvf-key i { display: inline-block; width: 26px; border-top: 2px dashed #d0343c; }
.mh-nvf-notes { list-style: none; margin: 6px auto 8px; padding: 0; }
.mh-nvf-notes li { display: grid; grid-template-columns: 3.6em 6.4em 1fr; gap: 6px; align-items: baseline; padding: 6px 2px; border-bottom: 1px solid rgba(201,180,138,.14); font-size: 12px; }
.mh-nvf-notes .fl { font-size: 10px; color: #a89a7e; }
.mh-nvf-notes b { color: #eee3c8; font-size: 12.5px; }
.mh-nvf-notes .tx { color: #cfc4ab; line-height: 1.5; }
.mh-nvf-foot { font-size: 11px; color: #a89a7e; text-align: center; margin: 6px auto 0; }
`;
const XMAS_NOVEL_DEATHS_SEEN_KEY = 'mh_xmas_novel_deaths_seen_v1';
const xmasNovelDeathsSeenNormalize = raw => {
  const r = raw && typeof raw === 'object' ? raw : {};
  const ids = Array.isArray(r.ids) ? [...new Set(r.ids.filter(x => typeof x === 'string' && x && x.length <= 80))].slice(-3000) : [];
  return {
    v: 1,
    ids
  };
};
const xmasNovelDeathsSeenLoad = async () => {
  try {
    return xmasNovelDeathsSeenNormalize(await storeGet(XMAS_NOVEL_DEATHS_SEEN_KEY, null, false));
  } catch (e) {
    return xmasNovelDeathsSeenNormalize(null);
  }
};
const xmasNovelDeathsSeenSave = async seen => {
  try {
    await storeSet(XMAS_NOVEL_DEATHS_SEEN_KEY, xmasNovelDeathsSeenNormalize(seen), false);
    return true;
  } catch (e) {
    return false;
  }
};
let xmasNovelDeathsCache = null;
const xmasNovelDeathEntries = script => {
  if (!script) return [];
  if (xmasNovelDeathsCache && xmasNovelDeathsCache.script === script) return xmasNovelDeathsCache.list;
  const scenes = typeof xmasNovelScenes === 'function' ? xmasNovelScenes(script) : script.scenes || [];
  const byId = {};
  scenes.forEach(s => {
    byId[s.id] = s;
  });
  const endOf = s => {
    let c = s;
    for (let i = 0; c && i < 4; i += 1) {
      if (c.ending && c.ending.id) return c.ending.id;
      if (i > 0 && c.chapter !== 'END') return '';
      c = typeof c.next === 'string' ? byId[c.next] : null;
    }
    return '';
  };
  const list = [];
  const at = {};
  scenes.forEach(s => {
    (s.rows || []).forEach((r, idx) => {
      if (!r || !r.death || typeof r.death !== 'object') return;
      const d = r.death;
      const who = d.w || d.n || '';
      const key = `${s.id}:${who}`;
      const matesOf = side => r.body && typeof xmasNovelBodiesOf === 'function' ? xmasNovelBodiesOf(s.rows, idx, {
        f_A1: side
      }) : [];
      const rowInfo = {
        id: r.id,
        body: r.body || '',
        mates: {
          1: matesOf(1),
          2: matesOf(2)
        }
      };
      if (at[key] != null) {
        list[at[key]].rows.push(rowInfo);
        return;
      }
      at[key] = list.length;
      const fallen = Array.isArray(r.fx) && r.fx.includes('fallen');
      list.push({
        id: key,
        sc: s.id,
        rows: [rowInfo],
        w: d.w || '',
        n: d.n || '',
        p: String(d.p || ''),
        h: String(d.h || ''),
        end: endOf(s),
        ch: s.chapter || '',
        title: String(s.title || ''),
        sceneRows: s.rows || [],
        bg: (typeof xmasNovelSceneBgName === 'function' ? xmasNovelSceneBgName(s, idx) : s.bg || '') || String(d.p || ''),
        pose: r.body ? 'body' : fallen ? 'fallen' : 'lost',
        noBlood: !!r.noBlood || d.w === 'issa'
      });
    });
  });
  xmasNovelDeathsCache = {
    script,
    list
  };
  return list;
};
const xmasNovelDeathOpen = (e, save) => {
  const read = save && Array.isArray(save.read) ? save.read : [];
  const endings = save && Array.isArray(save.endings) ? save.endings : [];
  if (e.end && endings.includes(e.end)) return true;
  return e.rows.some(r => read.includes(`${e.sc}:${r.id}`));
};
const xmasNovelDeathsCount = (script, save) => {
  const list = xmasNovelDeathEntries(script);
  return {
    total: list.length,
    open: list.filter(e => xmasNovelDeathOpen(e, save)).map(e => e.id)
  };
};
const xmasNovelDeathWho = (e, save) => {
  const read = save && Array.isArray(save.read) ? save.read : [];
  const hit = e.rows.find(r => r.body && !/^(lead|partner)$/.test(r.body) && read.includes(`${e.sc}:${r.id}`));
  if (hit) return hit.body;
  const any = e.rows.find(r => r.body && !/^(lead|partner)$/.test(r.body));
  const w = e.w || (any ? any.body : '');
  if (/^(lead|partner)$/.test(w) || !any && /^(lead|partner)$/.test(e.rows[0] && e.rows[0].body)) {
    const flags = save && save.cur && save.cur.flags ? save.cur.flags : {};
    const lead = flags.f_A1 === 2 ? 'sorashido' : 'atsu';
    const role = /^(lead|partner)$/.test(w) ? w : e.rows[0].body;
    return role === 'lead' ? lead : lead === 'atsu' ? 'sorashido' : 'atsu';
  }
  return any ? any.body : w;
};
const XMAS_NOVEL_DEATHS_DUO = ['lead', 'partner', 'atsu', 'sorashido'];
const xmasNovelDeathWhos = (e, save) => {
  if (!XMAS_NOVEL_DEATHS_DUO.includes(e.w)) return [xmasNovelDeathWho(e, save)];
  if (e.w === 'atsu' || e.w === 'sorashido') return [e.w];
  const read = save && Array.isArray(save.read) ? save.read : [];
  const got = [...new Set(e.rows.filter(r => (r.body === 'atsu' || r.body === 'sorashido') && read.includes(`${e.sc}:${r.id}`)).map(r => r.body))];
  return got.length ? got.sort((a, b) => (a === 'atsu' ? -1 : 1) - (b === 'atsu' ? -1 : 1)) : [xmasNovelDeathWho(e, save)];
};
const xmasNovelDeathGroups = (script, ordered, save) => {
  const keys = [];
  const items = {};
  ordered.forEach(e => {
    const whos = XMAS_NOVEL_DEATHS_DUO.includes(e.w) ? xmasNovelDeathWhos(e, save) : [null];
    whos.forEach(w => {
      const k = w || e.w || `n:${e.n}`;
      if (!keys.includes(k)) {
        keys.push(k);
        items[k] = [];
      }
      items[k].push({
        ...e,
        vw: w || xmasNovelDeathWho(e, save)
      });
    });
  });
  return keys.map(k => {
    const c = k.startsWith('n:') ? null : typeof xmasNovelCastOf === 'function' ? xmasNovelCastOf(k) : null;
    const name = k.startsWith('n:') ? k.slice(2) : c ? c.name : k;
    return {
      key: k,
      name,
      face: c ? [k] : [],
      list: items[k]
    };
  });
};
const xmasNovelDeathWhere = (script, e) => {
  if (e.end) {
    const sc = typeof xmasNovelSceneById === 'function' ? xmasNovelSceneById(script, e.end) : null;
    const en = sc && sc.ending ? sc.ending : null;
    const kind = en && typeof XMAS_NOVEL_ENDING_KINDS !== 'undefined' ? XMAS_NOVEL_ENDING_KINDS[en.kind] || {} : {};
    return {
      text: en && en.name ? `「${en.name}」` : '結末',
      kind: en && en.label || kind.label || '結末',
      tone: typeof xmasNovelEndsToneOf === 'function' && en ? xmasNovelEndsToneOf(xmasNovelEndsKindOf(en)) : '#8e1520'
    };
  }
  const chs = typeof xmasNovelChapters === 'function' ? xmasNovelChapters(script) : [];
  const ch = chs.find(c => c.id === e.ch) || null;
  if (!ch || ch.id === 'END' || ch.outside) return {
    text: e.title ? `「${e.title}」で` : '道の中で',
    kind: '道の中',
    tone: '#7a6a8a'
  };
  const name = typeof xmasNovelEndsChName === 'function' ? xmasNovelEndsChName(ch) : ch ? ch.label : '';
  return {
    text: name ? `${name}で` : '本編で',
    kind: ch && ch.past ? '過去編' : '本編',
    tone: '#9b8a66'
  };
};
const xmasNovelDeathsOrdered = (script, save, seenIds) => {
  const list = xmasNovelDeathEntries(script).filter(e => xmasNovelDeathOpen(e, save));
  const seen = Array.isArray(seenIds) ? seenIds : [];
  const endAt = save && save.endAt && typeof save.endAt === 'object' ? save.endAt : {};
  const t = e => {
    const v = e.end ? Date.parse(endAt[e.end] || '') : NaN;
    return Number.isFinite(v) ? v : Infinity;
  };
  const idx = e => xmasNovelDeathEntries(script).indexOf(e);
  return [...list].sort((a, b) => {
    const sa = seen.indexOf(a.id);
    const sb = seen.indexOf(b.id);
    if (sa >= 0 || sb >= 0) return (sa < 0 ? Infinity : sa) - (sb < 0 ? Infinity : sb) || idx(a) - idx(b);
    return t(a) - t(b) || idx(a) - idx(b);
  });
};
const XMAS_NOVEL_DEATHS_CSS = `
.mh-nvd { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #e2d9c4; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(80% 45% at 50% 12%, rgba(90,30,20,.22), transparent 70%), radial-gradient(120% 80% at 50% 30%, #17110d, #050304 72%); }
.mh-nvd[data-in-read] { top: 30px; border-radius: 16px 16px 0 0; box-shadow: 0 -1px 0 1px rgba(109,11,18,.8), 0 -14px 30px rgba(0,0,0,.85); }
.mh-nvd-dim { position: absolute; inset: 0; z-index: 11; background: rgba(0,0,0,.6); }
.mh-nvd-bar { flex: none; padding: calc(max(8px, env(safe-area-inset-top)) + 2px) 12px 6px; background: linear-gradient(#0b0807 82%, rgba(11,8,7,0)); }
.mh-nvd[data-in-read] .mh-nvd-bar { padding-top: 10px; }
.mh-nvd-row { display: flex; align-items: center; gap: 8px; }
.mh-nvd-back { flex: none; display: flex; align-items: center; gap: 3px; min-width: 44px; height: 44px; padding: 0 12px 0 8px; border-radius: 8px; background: rgba(6,4,4,.85); box-shadow: 0 0 0 1px rgba(163,22,31,.8); color: #e2d9c4; font-size: 14px; font-weight: 800; }
.mh-nvd-back b { font-size: 21px; line-height: 1; margin-top: -2px; }
.mh-nvd-ttl { flex: 1; min-width: 0; text-align: center; font-size: 22px; font-weight: 900; letter-spacing: .2em; white-space: nowrap; text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 6px rgba(109,11,18,.8); }
.mh-nvd-cnt { flex: none; min-width: 52px; text-align: right; font-size: 12px; color: #a59c87; }
.mh-nvd-cnt b { color: #e05a5a; font-size: 16px; }
.mh-nvd-sub { margin-top: 6px; display: flex; align-items: center; gap: 8px; font-size: 11.5px; letter-spacing: .1em; color: #a59c87; }
.mh-nvd-sub .ln { flex: 1; height: 1px; background: linear-gradient(90deg,#a3161f,transparent); }
.mh-nvd-body { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 14px calc(max(14px, env(safe-area-inset-bottom)) + 8px); }
.mh-nvd-pr { display: flex; gap: 9px; align-items: center; padding: 8px 0; border-bottom: 1px solid rgba(109,11,18,.45); }
.mh-nvd-face { flex: none; width: 52px; text-align: center; }
.mh-nvd-face .c { position: relative; width: 42px; height: 42px; margin: 0 auto; border-radius: 50%; overflow: hidden; background: #1a1412; box-shadow: 0 0 0 1px rgba(165,156,135,.4); display: flex; }
.mh-nvd-face .c img { flex: 1; min-width: 0; height: 100%; object-fit: cover; object-position: 50% 0; filter: grayscale(1) sepia(.22) contrast(1.18) brightness(.6); }
.mh-nvd-face .c .x { position: absolute; inset: 0; }
.mh-nvd-face .c .q { margin: auto; font-size: 18px; font-weight: 900; color: #3a302a; }
.mh-nvd-face .n { margin-top: 3px; font-size: 10.5px; line-height: 1.25; font-weight: 900; white-space: pre-line; }
.mh-nvd-strip { flex: 1; min-width: 0; display: flex; gap: 5px; overflow-x: auto; scrollbar-width: none; padding: 2px 1px; }
.mh-nvd-strip::-webkit-scrollbar { display: none; }
.mh-nvd-mini { position: relative; flex: none; width: 64px; height: 64px; border-radius: 3px; overflow: hidden; box-shadow: 0 0 0 1px rgba(165,156,135,.3); padding: 0; background: #0a0808; }
.mh-nvd-mini[data-new]::after { content: "新"; position: absolute; top: 2px; left: 2px; z-index: 6; font-size: 9px; font-weight: 900; background: #a3161f; color: #fff; padding: 0 3px; border-radius: 2px; }
.mh-nvd-mini .tag { position: absolute; left: 0; right: 0; bottom: 0; z-index: 5; height: 3px; background: var(--k, #8e1520); }
.mh-nvd-ph { position: absolute; inset: 0; overflow: hidden; background: #0a0808; }
.mh-nvd-ph .bg { position: absolute; inset: 0; background-size: cover; background-position: center; filter: grayscale(.7) brightness(.78) contrast(1.05) saturate(.6); }
.mh-nvd-ph .tint { position: absolute; inset: 0; }
.mh-nvd-ph .cold { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(14,22,44,.5), rgba(10,14,28,.15) 50%, rgba(60,6,10,.25)), radial-gradient(60% 34% at 50% 82%, rgba(200,205,220,.36), rgba(200,205,220,0) 70%); }
.mh-nvd-ph .pool { position: absolute; left: 50%; bottom: 5%; width: 74%; height: 20%; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(closest-side, #7d0a12 0%, #5c070d 45%, rgba(58,5,8,.85) 70%, rgba(58,5,8,0) 100%); animation: mh-nvd-pool 1.4s ease-out both; }
.mh-nvd-ph[data-snow] .pool { background: radial-gradient(closest-side, #8a0f17 0%, rgba(122,12,20,.8) 40%, rgba(90,8,14,.35) 70%, rgba(90,8,14,0) 100%); }
@keyframes mh-nvd-pool { from { transform: translateX(-50%) scale(.4); opacity: .3; } to { transform: translateX(-50%) scale(1); opacity: 1; } }
.mh-nvd-ph .lie { position: absolute; left: 50%; bottom: 13%; transform: translateX(-50%); width: calc(var(--len, 70) * 1%); height: 0; padding-bottom: calc(var(--len, 70) * var(--r, .4) * 1%); }
/* 横長の写真(横の画面の頁)では、体の厚みを写真の高さの46%までにする(上が切れていた・2026-11-29) */
.mh-nvd-ph { container-type: size; }
@supports (width: 1cqh) { .mh-nvd-ph .lie { width: min(calc(var(--len, 70) * 1cqw), calc(46cqh / var(--r, .4))); height: calc(min(calc(var(--len, 70) * 1cqw), calc(46cqh / var(--r, .4))) * var(--r, .4)); padding-bottom: 0; } }
.mh-nvd-ph .lie img { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-90deg); filter: brightness(0) drop-shadow(0 0 1px rgba(0,0,0,.9)); }
.mh-nvd-ph .sit { position: absolute; left: 50%; bottom: -34%; height: 118%; transform: translateX(-50%) rotate(-8deg); filter: brightness(0); -webkit-mask-image: linear-gradient(180deg,#000 62%,transparent 78%); mask-image: linear-gradient(180deg,#000 62%,transparent 78%); }
.mh-nvd-ph .slump { position: absolute; left: 50%; bottom: -78%; height: 150%; transform: translateX(-40%) rotate(-64deg); filter: brightness(0); -webkit-mask-image: linear-gradient(180deg,#000 30%,transparent 42%); mask-image: linear-gradient(180deg,#000 30%,transparent 42%); }
.mh-nvd-ph .artlie { position: absolute; left: 50%; bottom: 10%; transform: translateX(-50%); width: calc(var(--len, 80) * 1%); aspect-ratio: var(--ar, 2.5); }
.mh-nvd-ph .artlie img, .mh-nvd-ph .artup { filter: url(#mh-nv-sil-black) drop-shadow(0 0 1px rgba(255,90,100,.85)) drop-shadow(0 0 8px rgba(150,10,22,.55)); }
.mh-nvd-ph .artlie img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; }
.mh-nvd-ph .artup { position: absolute; left: 50%; bottom: 9%; height: 56%; width: auto; max-width: 88%; object-fit: contain; transform: translateX(-50%); }
.mh-nvd-ph[data-noblood] .artlie img, .mh-nvd-ph[data-noblood] .artup { filter: url(#mh-nv-sil-black) drop-shadow(0 0 1.2px rgba(225,235,255,.9)) drop-shadow(0 0 10px rgba(140,170,230,.5)); }
.mh-nvd-ph .fallen { position: absolute; left: 50%; bottom: 9%; width: 70%; transform: translateX(-50%); }
.mh-nvd-ph .fallen svg { width: 100%; height: auto; display: block; }
.mh-nvd-ph .lostwrap { position: absolute; inset: 0; opacity: .78; -webkit-mask-image: linear-gradient(90deg, #000 45%, rgba(0,0,0,.35) 85%, transparent); mask-image: linear-gradient(90deg, #000 45%, rgba(0,0,0,.35) 85%, transparent); } /* 行方知れず: 血を出さず、片側が雪・暗がりに薄れる */
.mh-nvd-ph .bodywrap { position: absolute; inset: 0; }
.mh-nvd-ph .fallen.lost { opacity: .7; }
.mh-nvd-ph .drag { position: absolute; height: 2px; border-radius: 2px; background: linear-gradient(90deg, rgba(110,10,16,0), rgba(110,10,16,.75), rgba(110,10,16,0)); }
.mh-nvd-ph .vig { position: absolute; inset: 0; box-shadow: inset 0 0 22px 6px rgba(0,0,0,.85); }
.mh-nvd-sec { display: flex; align-items: center; gap: 8px; margin: 10px 0 0; font-size: 12px; font-weight: 900; letter-spacing: .3em; }
.mh-nvd-sec .ln { flex: 1; height: 1px; background: rgba(109,11,18,.55); }
.mh-nvd-page { position: absolute; inset: 0; z-index: 14; display: flex; flex-direction: column; background: #0b0807; animation: mh-nv-fade .2s ease both; }
.mh-nvd-page .big { position: relative; flex: none; height: min(52vh, 440px); }
.mh-nvd-page .big .mh-nvd-back { position: absolute; left: 12px; top: calc(max(8px, env(safe-area-inset-top)) + 4px); z-index: 7; }
.mh-nvd[data-in-read] .mh-nvd-page .big .mh-nvd-back { top: 10px; }
.mh-nvd-paper { flex: 1; min-height: 0; overflow-y: auto; margin: -14px 12px 0; position: relative; z-index: 6; background: linear-gradient(#1a1411,#120d0b); border-radius: 6px 6px 0 0; box-shadow: 0 0 0 1px rgba(109,11,18,.7), 0 -10px 24px rgba(0,0,0,.8); padding: 14px 16px calc(max(14px, env(safe-area-inset-bottom)) + 8px); }
.mh-nvd-paper .t { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.mh-nvd-paper .t b { font-size: 23px; letter-spacing: .1em; }
.mh-nvd-paper .t span { font-size: 12px; color: #a59c87; }
.mh-nvd-paper .say { margin-top: 10px; font-size: 14.5px; line-height: 1.9; color: #d8ceb8; }
.mh-nvd-paper dl { margin-top: 12px; display: grid; grid-template-columns: auto 1fr; gap: 6px 10px; font-size: 12px; }
.mh-nvd-paper dt { color: #6b6150; font-weight: 800; }
.mh-nvd-paper dd { margin: 0; color: #e2d9c4; font-weight: 700; }
.mh-nvd-chip { display: inline-block; margin-left: 4px; padding: 1px 7px; border-radius: 9px; font-size: 10.5px; font-weight: 900; background: var(--k); color: #120d0b; }
.mh-nvd-btns { display: flex; gap: 8px; margin-top: 14px; }
.mh-nvd-btn { flex: 1; min-height: 44px; border-radius: 6px; font-size: 13px; font-weight: 900; background: #1a1311; color: #e2d9c4; box-shadow: 0 0 0 1px rgba(163,22,31,.8); }
.mh-nvd-pager { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 14px; font-size: 12px; color: #a59c87; }
.mh-nvd-pager button { flex: none; white-space: nowrap; min-height: 44px; padding: 0 6px; color: #a59c87; font-weight: 800; }
.mh-nvd-pager button:disabled { opacity: .3; }
.mh-nvd-pager .dots { flex: 1; min-width: 0; display: flex; gap: 4px; flex-wrap: wrap; justify-content: center; }
.mh-nvd-pager .dots i { width: 7px; height: 7px; border-radius: 50%; background: #3a2f26; }
.mh-nvd-pager .dots i[data-on] { background: #a3161f; }
@media (prefers-reduced-motion: reduce) { .mh-nvd-ph .pool { animation: none; } }
`;
const XmasNovelDeathPhoto = ({
  e,
  who
}) => {
  const [ar, setAr] = useState(0);
  const [broken, setBroken] = useState(false);
  const bg = typeof xmasNovelBgOf === 'function' ? xmasNovelBgOf(e.bg) : {};
  const src = typeof xmasNovelBodySrc === 'function' && who ? xmasNovelBodySrc(who) : '';
  const shape = src && !broken ? 'body' : e.pose === 'lost' ? 'lostshape' : 'fallen';
  const c = typeof xmasNovelCastOf === 'function' ? xmasNovelCastOf(who) : null;
  const pose = typeof XMAS_NOVEL_BODY_POSE !== 'undefined' && XMAS_NOVEL_BODY_POSE[e.sc] || 'lie';
  const monster = !!(c && c.kind === 'monster');
  const r = ar || (monster ? 1 : 0.4);
  const len0 = Math.min(monster ? 46 : 70, 30 / r);
  const row = e.rows.find(x => x.body === who) || e.rows.find(x => x.body === 'lead' || x.body === 'partner') || e.rows[0];
  const side = row && row.body === 'partner' ? who === 'atsu' ? 2 : 1 : who === 'sorashido' ? 2 : 1;
  const mates = e.pose === 'body' && row && row.mates && Array.isArray(row.mates[side]) ? row.mates[side].filter(m => m && m !== who).slice(0, 3) : [];
  const len = mates.length ? Math.round(len0 * (mates.length === 1 ? 0.82 : 0.7)) : len0;
  const mateSrc = m => typeof xmasNovelBodySrc === 'function' ? xmasNovelBodySrc(m) : '';
  const art = typeof xmasNovelDeathArtFor === 'function' && who ? xmasNovelDeathArtFor(who, e.sceneRows, {
    f_A1: side
  }, [who, ...mates]) : null;
  const artMates = art ? mates.map(m => ({
    m,
    a: xmasNovelDeathArtFor(m, e.sceneRows, {
      f_A1: side
    }, [who, ...mates])
  })).filter(x => x.a && x.a.key !== art.key) : [];
  const artImg = (a, k, st = {}) => a.up ? React.createElement("img", {
    key: k,
    className: "artup",
    src: a.src,
    alt: "",
    draggable: false,
    style: {
      ...(a.flip ? {
        transform: 'translateX(-50%) scaleX(-1)'
      } : {}),
      ...st
    }
  }) : React.createElement("span", {
    key: k,
    className: "artlie",
    style: {
      '--ar': a.w / a.h,
      '--len': st.len || 84,
      ...(st.left ? {
        left: st.left
      } : {}),
      ...(st.bottom ? {
        bottom: st.bottom
      } : {})
    }
  }, React.createElement("img", {
    src: a.src,
    alt: "",
    draggable: false,
    style: a.flip ? {
      transform: 'scaleX(-1)'
    } : undefined
  }));
  return React.createElement("span", {
    className: "mh-nvd-ph",
    "data-snow": bg.snow ? '' : undefined,
    "data-noblood": e.noBlood ? '' : undefined,
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "bg",
    style: bg.img ? {
      backgroundImage: `url(${bg.img})`,
      backgroundPosition: bg.pos || 'center'
    } : {
      background: bg.grad || '#111'
    }
  }), bg.tint ? React.createElement("span", {
    className: "tint",
    style: {
      background: bg.tint
    }
  }) : null, React.createElement("span", {
    className: "cold"
  }), e.pose !== 'lost' && !e.noBlood && React.createElement("span", {
    className: "pool",
    style: mates.length ? {
      width: '92%'
    } : undefined
  }), e.pose === 'lost' && React.createElement(React.Fragment, null, React.createElement("span", {
    className: "drag",
    style: {
      left: '18%',
      width: '62%',
      bottom: '19%',
      transform: 'rotate(-4deg)'
    }
  }), React.createElement("span", {
    className: "drag",
    style: {
      left: '24%',
      width: '54%',
      bottom: '15%',
      transform: 'rotate(-3deg)'
    }
  })), art && artMates.map((x, j) => artImg(x.a, `m-${x.m}`, x.a.up ? {
    left: `${50 + (j % 2 === 0 ? 26 : -26)}%`,
    height: '48%'
  } : {
    len: 62,
    left: `${50 + (j % 2 === 0 ? 18 : -20)}%`,
    bottom: `${18 + 5 * j}%`
  })), art && React.createElement("span", {
    className: e.pose === 'lost' ? 'lostwrap' : 'bodywrap',
    "data-xmas-novel-death-shape": "art"
  }, artImg(art, 'me', art.up ? artMates.length ? {
    left: '40%'
  } : {} : {
    len: art.w / art.h > 2.4 ? 90 : 78,
    ...(artMates.length ? {
      left: '40%'
    } : {})
  })), !art && shape !== 'body' && React.createElement("span", {
    className: `fallen${e.pose === 'lost' ? ' lost' : ''}`,
    "data-xmas-novel-death-shape": shape
  }, typeof XmasNovelFallen === 'function' ? React.createElement(XmasNovelFallen, null) : null), !art && shape === 'body' && mates.map((m, j) => {
    const ms = mateSrc(m);
    if (!ms) return null;
    if (pose === 'sit' || pose === 'slump') return React.createElement("img", {
      key: m,
      className: pose,
      src: ms,
      alt: "",
      draggable: false,
      style: {
        left: `${50 + (j % 2 === 0 ? 26 : -26)}%`,
        height: '96%',
        bottom: '-28%'
      }
    });
    return React.createElement("span", {
      key: m,
      className: "lie",
      style: {
        '--len': len * 0.92,
        '--r': 0.4,
        left: `${50 + (j % 2 === 0 ? 20 : -22)}%`,
        bottom: `${15 + 3 * j}%`
      }
    }, React.createElement("img", {
      src: ms,
      alt: "",
      draggable: false,
      ref: im => {
        if (im) {
          const box = im.parentElement;
          if (box) {
            const W = box.clientWidth;
            im.style.height = `${W}px`;
            im.style.width = `${Math.round(W * 0.4)}px`;
          }
        }
      }
    }));
  }), !art && shape === 'body' && React.createElement("span", {
    className: e.pose === 'lost' ? 'lostwrap' : 'bodywrap',
    "data-xmas-novel-death-shape": "body"
  }, pose === 'sit' || pose === 'slump' ? React.createElement("img", {
    className: pose,
    src: src,
    alt: "",
    draggable: false,
    onError: () => setBroken(true)
  }) : React.createElement("span", {
    className: "lie",
    style: {
      '--len': len,
      '--r': r,
      ...(monster ? {
        bottom: '2%'
      } : {}),
      ...(mates.length ? {
        left: '38%'
      } : {})
    }
  }, React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    ref: im => {
      if (im) {
        const box = im.parentElement;
        if (box) {
          const W = box.clientWidth;
          im.style.height = `${W}px`;
          im.style.width = `${Math.round(W * r)}px`;
        }
      }
    },
    onLoad: ev => {
      const im = ev.currentTarget;
      if (im.naturalWidth && im.naturalHeight) setAr(im.naturalWidth / im.naturalHeight);
    },
    onError: () => setBroken(true)
  }))), React.createElement("span", {
    className: "vig"
  }));
};
const XmasNovelDeathFace = ({
  g,
  open
}) => React.createElement("span", {
  className: "c"
}, open && g.face.length ? g.face.map(id => {
  const f = typeof xmasNovelFaceOf === 'function' ? xmasNovelFaceOf(id) : '';
  return f ? React.createElement("img", {
    key: id,
    src: f,
    alt: "",
    draggable: false
  }) : null;
}) : React.createElement("span", {
  className: "q"
}, "？"), open && React.createElement("span", {
  className: "x"
}, typeof XmasNovelMourn === 'function' ? React.createElement(XmasNovelMourn, {
  rid: `d-${g.key || g.face.join('-')}`
}) : null));
const XmasNovelDeaths = ({
  script,
  save,
  route,
  inRead,
  onBack,
  onJump
}) => {
  const [pick, setPick] = useState(null);
  const [seenIds, setSeenIds] = useState(null);
  useEffect(() => {
    let alive = true;
    xmasNovelDeathsSeenLoad().then(s => {
      if (!alive) return;
      setSeenIds(s.ids);
      const add = xmasNovelDeathsOrdered(script, save, s.ids).map(e => e.id).filter(id => !s.ids.includes(id));
      if (add.length) xmasNovelDeathsSeenSave({
        ids: [...s.ids, ...add]
      });
    });
    return () => {
      alive = false;
    };
  }, []);
  const groups = useMemo(() => seenIds ? xmasNovelDeathGroups(script, xmasNovelDeathsOrdered(script, save, seenIds), save) : [], [script, save, seenIds]);
  const openAll = new Set(groups.flatMap(g => g.list.map(e => e.id))).size;
  const isNew = e => !!seenIds && !seenIds.includes(e.id);
  const side = save && save.cur && save.cur.flags && Number.isFinite(save.cur.flags.f_A1) ? save.cur.flags.f_A1 : 1;
  const cur = pick ? pick.g.list[pick.i] : null;
  const step = d => {
    const n = pick.i + d;
    if (n >= 0 && n < pick.g.list.length) setPick({
      g: pick.g,
      i: n
    });
  };
  const where = cur ? xmasNovelDeathWhere(script, cur) : null;
  const jump = cur && cur.end && typeof xmasNovelJumpOf === 'function' ? xmasNovelJumpOf(script, save, route, {
    end: cur.end
  }, side) : null;
  const at = cur && cur.end && save && save.endAt ? save.endAt[cur.end] : null;
  const who = cur ? cur.vw : '';
  const nameOf = (e, w) => {
    if (e.n) return e.n;
    const c = typeof xmasNovelCastOf === 'function' ? xmasNovelCastOf(w || e.w) : null;
    return c ? c.name : '';
  };
  return React.createElement(React.Fragment, null, inRead && React.createElement("div", {
    className: "mh-nvd-dim",
    onClick: onBack
  }), React.createElement("div", {
    className: "mh-nvd",
    "data-xmas-novel-deaths": true,
    "data-in-read": inRead ? '' : undefined,
    onClick: ev => ev.stopPropagation()
  }, React.createElement("style", null, XMAS_NOVEL_DEATHS_CSS), typeof XmasNovelSilDefs === 'function' && React.createElement(XmasNovelSilDefs, null), React.createElement("div", {
    className: "mh-nvd-bar"
  }, React.createElement("div", {
    className: "mh-nvd-row"
  }, React.createElement("button", {
    type: "button",
    className: "mh-nvd-back",
    "data-xmas-novel-deaths-back": true,
    onClick: onBack
  }, React.createElement("b", null, "‹"), inRead ? '読んでいた所へ' : '戻る'), React.createElement("h2", {
    className: "mh-nv-serif mh-nvd-ttl"
  }, "遺された影"), React.createElement("span", {
    className: "mh-nvd-cnt mh-nv-serif",
    "data-xmas-novel-deaths-count": true
  }, React.createElement("b", null, openAll), " 頁")), React.createElement("div", {
    className: "mh-nv-serif mh-nvd-sub"
  }, React.createElement("span", null, "見た死だけが、ここに綴じられる"), React.createElement("span", {
    className: "ln"
  }))), React.createElement("div", {
    className: "mh-nvd-body"
  }, groups.map(g => React.createElement("div", {
    key: g.key,
    className: "mh-nvd-pr",
    "data-xmas-novel-deaths-person": g.key
  }, React.createElement("div", {
    className: "mh-nvd-face mh-nv-serif"
  }, React.createElement(XmasNovelDeathFace, {
    g: g,
    open: true
  }), React.createElement("div", {
    className: "n"
  }, g.name)), React.createElement("div", {
    className: "mh-nvd-strip"
  }, g.list.map((e, i) => {
    const wv = xmasNovelDeathWhere(script, e);
    const w = e.vw;
    return React.createElement("button", {
      type: "button",
      key: e.id,
      className: "mh-nvd-mini",
      "data-xmas-novel-death": e.id,
      "data-open": "",
      "data-who": w || undefined,
      "data-new": isNew(e) ? '' : undefined,
      "aria-label": `${nameOf(e, w)}・${e.p}`,
      onClick: () => setPick({
        g,
        i
      }),
      style: {
        '--k': wv.tone
      }
    }, React.createElement(XmasNovelDeathPhoto, {
      e: e,
      who: w
    }), React.createElement("span", {
      className: "tag"
    }));
  }))))), cur && React.createElement("div", {
    className: "mh-nvd-page",
    "data-xmas-novel-death-page": cur.id
  }, React.createElement("div", {
    className: "big"
  }, React.createElement(XmasNovelDeathPhoto, {
    key: cur.id,
    e: cur,
    who: who
  }), React.createElement("button", {
    type: "button",
    className: "mh-nvd-back mh-nv-serif",
    "data-xmas-novel-death-close": true,
    onClick: () => setPick(null)
  }, React.createElement("b", null, "‹"), pick.g.name, "の頁")), React.createElement("div", {
    className: "mh-nvd-paper"
  }, React.createElement("div", {
    className: "t mh-nv-serif"
  }, React.createElement("b", null, nameOf(cur, who) || pick.g.name), React.createElement("span", null, cur.p)), React.createElement("div", {
    className: "say mh-nv-serif"
  }, xmasNovelWrap(`${cur.h}。`.replace(/。。$/, '。'))), React.createElement("dl", null, React.createElement("dt", null, "見た所"), React.createElement("dd", null, where.text, React.createElement("span", {
    className: "mh-nvd-chip",
    style: {
      '--k': where.tone
    }
  }, where.kind)), at ? React.createElement(React.Fragment, null, React.createElement("dt", null, "綴じた日"), React.createElement("dd", null, xmasNovelDateText(at))) : null), jump && React.createElement("div", {
    className: "mh-nvd-btns"
  }, React.createElement("button", {
    type: "button",
    className: "mh-nvd-btn mh-nv-serif",
    "data-xmas-novel-death-jump": true,
    onClick: () => {
      const c = jump.cur;
      setPick(null);
      onJump && onJump(c);
    }
  }, "分かれ道へ飛ぶ")), pick.g.list.length > 1 && React.createElement("div", {
    className: "mh-nvd-pager"
  }, React.createElement("button", {
    type: "button",
    disabled: pick.i <= 0,
    onClick: () => step(-1)
  }, "‹ 前の頁"), React.createElement("span", {
    className: "dots"
  }, pick.g.list.map((e, i) => React.createElement("i", {
    key: e.id,
    "data-on": i === pick.i ? '' : undefined
  }))), React.createElement("button", {
    type: "button",
    disabled: pick.i >= pick.g.list.length - 1,
    onClick: () => step(1)
  }, "次の頁 ›"))))));
};
const ASSISTANT_CHAT_URL = `${SUPABASE_URL}/functions/v1/assistant-chat`;
const ASSISTANT_CHAT_LOG_KEY = 'mh_assistant_chat_log_v1';
const ASSISTANT_CHAT_MEMO_KEY = 'mh_assistant_chat_memo_v1';
const ASSISTANT_CHAT_MEMO_V2_KEY = 'mh_assistant_chat_memo_v2';
const ASSISTANT_CHAT_MEMO_FIELDS = {
  likes: 100,
  goals: 100,
  events: 100,
  topics: 100,
  summary: 160,
  secret: 100
};
const ASSISTANT_CHAT_LOG_LIMIT = 60;
const ASSISTANT_CHAT_SEND_STEP = 10;
const ASSISTANT_CHAT_SEND_MAX = 21;
const assistantChatNoteKinds = (text, prevUserText) => {
  if (typeof rhythmNoteSwatchKindsInText !== 'function') return [];
  if (!/ノーツ/.test(`${text || ''}${prevUserText || ''}`)) return [];
  return rhythmNoteSwatchKindsInText(text);
};
const ASSISTANT_CHAT_MONSTER_MAX = 3;
const assistantChatMonsterIds = (text, prevUserText) => {
  if (typeof ALL_PLAYER_MONSTERS === 'undefined') return [];
  const mons = Object.values(ALL_PLAYER_MONSTERS).filter(m => m && !m.debugOnly && m.name && (m.imgUrl || m.faceIconUrl)).sort((a, b) => b.name.length - a.name.length);
  const out = [];
  for (const src of [prevUserText, text]) {
    let t = String(src || '');
    const found = [];
    for (const m of mons) {
      let at = t.indexOf(m.name);
      while (at >= 0) {
        const before = t[at - 1] || '',
          after = t[at + m.name.length] || '';
        if (!/[ァ-ヺー]/.test(before) && !/[ァ-ヺー]/.test(after)) found.push({
          id: m.id,
          at
        });
        t = t.slice(0, at) + '　'.repeat(m.name.length) + t.slice(at + m.name.length);
        at = t.indexOf(m.name);
      }
    }
    found.sort((a, b) => a.at - b.at).forEach(f => {
      if (!out.includes(f.id)) out.push(f.id);
    });
  }
  return out.slice(0, ASSISTANT_CHAT_MONSTER_MAX);
};
const ASSISTANT_CHAT_RANKING_TOPIC = /ランキング|ランク(?:イン|上位)|順位|何位|なんい|[0-9０-９一二三四五]+位|トップ|上位|首位|[一1]番(?:上|強い|高い)|いちばん(?:上|強い|高い)/;
const ASSISTANT_CHAT_RANKING_MAX = 22;
const ASSISTANT_CHAT_RANKING_PREV = 2;
const ASSISTANT_CHAT_RANKING_EXTREME_WORD = /エクストリーム|極限/;
const ASSISTANT_CHAT_RANKING_UNDERWORLD_WORD = /冥界/;
const ASSISTANT_CHAT_RANKING_ALL_WORD = /全部|ぜんぶ|全難易度|全ての難易度|すべての難易度|難易度(?:ごと|別|全部)|全部の難易度/;
const assistantChatRankingPlan = (rawText, prevUserTexts = []) => {
  const text = String(rawText || '');
  const prevs = (Array.isArray(prevUserTexts) ? prevUserTexts : []).slice(0, ASSISTANT_CHAT_RANKING_PREV).map(t => String(t || ''));
  const topicNow = ASSISTANT_CHAT_RANKING_TOPIC.test(text);
  if (!topicNow && !prevs.some(t => ASSISTANT_CHAT_RANKING_TOPIC.test(t))) return null;
  try {
    const norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
    const plan = [];
    const push = p => {
      if (plan.length < ASSISTANT_CHAT_RANKING_MAX && p) plan.push(p);
    };
    const lineages = typeof dexMainLineages === 'function' ? dexMainLineages() : [];
    const songs = (typeof RHYTHM_DEMO_SONG_IDS !== 'undefined' ? RHYTHM_DEMO_SONG_IDS : []).filter(id => typeof rhythmSongReleased !== 'function' || rhythmSongReleased(id)).map(id => typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find(s => s.songId === id) : null).filter(s => s && s.displayName).sort((a, b) => b.displayName.length - a.displayName.length);
    const rhythmDiffs = typeof rhythmScoredDifficultyIds === 'function' ? rhythmScoredDifficultyIds() : [];
    const modes = [...(typeof BATTLE_MODES !== 'undefined' ? BATTLE_MODES : []), ...[typeof EXTREME_MODE !== 'undefined' ? EXTREME_MODE : null, typeof SPECIES_CHALLENGE_MODE !== 'undefined' ? SPECIES_CHALLENGE_MODE : null, typeof TACTICS_MODE !== 'undefined' ? TACTICS_MODE : null, typeof TACTICS_SPECIES_MODE !== 'undefined' ? TACTICS_SPECIES_MODE : null, typeof TACTICS_PRO_MODE !== 'undefined' ? TACTICS_PRO_MODE : null].filter(Boolean)].filter(m => m && m.id && modeHasRanking(m.id));
    const extremeMode = typeof EXTREME_MODE !== 'undefined' ? EXTREME_MODE : null;
    const tacticsPro = typeof TACTICS_PRO_MODE !== 'undefined' && modes.some(m => m.id === TACTICS_PRO_MODE.id) ? TACTICS_PRO_MODE : null;
    const tacticsAlias = tacticsPro && typeof TACTICS_MODE !== 'undefined' && !modes.some(m => m.id === TACTICS_MODE.id) ? [TACTICS_MODE.label, TACTICS_MODE.short].filter(Boolean).map(w => ({
      w,
      m: tacticsPro
    })) : [];
    const modeWords = [...modes.flatMap(m => [m.label, m.short].filter(Boolean).map(w => ({
      w,
      m
    }))), ...tacticsAlias].sort((a, b) => b.w.length - a.w.length);
    const extremeList = [...(typeof PUBLIC_EXTREME_DIFFICULTIES !== 'undefined' ? PUBLIC_EXTREME_DIFFICULTIES : []), ...(typeof EXTREME_DIFFICULTIES !== 'undefined' ? EXTREME_DIFFICULTIES : [])];
    const isExtremeId = id => typeof isExtremeDifficultyId === 'function' ? isExtremeDifficultyId(id) : extremeList.some(st => st.id === id);
    const diffLabel = id => DIFFICULTY_SETTINGS[id] && DIFFICULTY_SETTINGS[id].label || (extremeList.find(st => st.id === id) || {}).label || id;
    const diffChoices = [...Object.entries(DIFFICULTY_SETTINGS).map(([id, st]) => ({
      id,
      label: st.label
    })), ...extremeList.filter((st, i, all) => all.findIndex(x => x.id === st.id) === i).map(st => ({
      id: st.id,
      label: st.label
    }))].sort((a, b) => b.label.length - a.label.length);
    const rankingDiffIds = mode => {
      if (!mode) return [];
      if (extremeMode && mode.id === extremeMode.id) return (typeof PUBLIC_EXTREME_DIFFICULTIES !== 'undefined' ? PUBLIC_EXTREME_DIFFICULTIES : []).map(st => st.id);
      if (isTacticsMode(mode.id)) return typeof TACTICS_DIFFICULTY_IDS !== 'undefined' ? [...TACTICS_DIFFICULTY_IDS] : Object.keys(DIFFICULTY_SETTINGS);
      return [...Object.keys(DIFFICULTY_SETTINGS), ...(mode.id === BATTLE_MODE_CHALLENGE && typeof PUBLIC_EXTREME_DIFFICULTIES !== 'undefined' ? PUBLIC_EXTREME_DIFFICULTIES.map(st => st.id) : [])];
    };
    const read = raw => {
      const t = norm(raw);
      const has = word => !!word && t.includes(norm(word));
      const song = songs.find(s => has(s.displayName)) || null;
      const rhythm = /モンヒロビート|モンビー|モンビート|音ゲー|リズム|曲/.test(raw) || !!song;
      const rhythmDiff = rhythmDiffs.find(d => new RegExp(`(^|[^a-z])${d.toLowerCase()}([^a-z]|$)`).test(String(raw).normalize('NFKC').toLowerCase())) || null;
      const hits = modeWords.filter(x => has(x.w));
      const other = hits.find(x => !extremeMode || x.m.id !== extremeMode.id);
      const modeHit = other ? other.m : hits[0] ? hits[0].m : null;
      const underworld = ASSISTANT_CHAT_RANKING_UNDERWORLD_WORD.test(raw);
      const extreme = ASSISTANT_CHAT_RANKING_EXTREME_WORD.test(raw) || underworld;
      const all = ASSISTANT_CHAT_RANKING_ALL_WORD.test(raw);
      const diffHit = rhythm && !/バトル/.test(raw) ? null : diffChoices.find(d => has(d.label)) || null;
      const lineage = lineages.find(l => has(`${l.name}種`)) || lineages.find(l => has(l.name)) || null;
      const battle = /バトル|スコア|チャレンジ|難易度/.test(raw) || !!modeHit || !!diffHit || extreme;
      return {
        song,
        rhythm,
        rhythmDiff,
        modeHit,
        extreme,
        underworld,
        all,
        diffHit,
        lineage,
        battle: battle && !(rhythm && !modeHit && !diffHit && !extreme),
        week: /週間|今週/.test(raw),
        event: /イベント/.test(raw),
        total: /合算|全曲|総合/.test(raw),
        raid: /ジャック|レイド/.test(raw),
        breeder: /ブリーダー\s*(?:lv|ＬＶ|レベル)|ブリーダーlv/i.test(String(raw).normalize('NFKC')),
        bond: /絆/.test(raw),
        power: /総合力/.test(raw)
      };
    };
    const now = read(text);
    const before = prevs.map(read);
    const hasKind = x => x.rhythm || x.raid || x.breeder || x.bond || x.power || x.battle;
    const selectorOnly = !now.rhythm && !now.raid && !now.breeder && !now.bond && !now.power && !now.modeHit && !/バトル|チャレンジ/.test(text);
    let c = now;
    const ownSelector = !!(now.diffHit || now.extreme || now.all || now.rhythmDiff);
    if (selectorOnly && !topicNow && !ownSelector) return null;
    if (selectorOnly) {
      const base = before.find(hasKind);
      if (base) {
        const own = ownSelector;
        c = {
          ...base,
          lineage: now.lineage || base.lineage,
          diffHit: own ? now.diffHit : base.diffHit,
          extreme: own ? now.extreme : base.extreme,
          underworld: own ? now.underworld : base.underworld,
          all: own ? now.all : base.all,
          rhythmDiff: now.rhythmDiff || base.rhythmDiff,
          inherited: true
        };
      } else if (!topicNow && !(ownSelector && prevs.some(t => ASSISTANT_CHAT_RANKING_TOPIC.test(t)))) return null;
    } else if (!topicNow && !hasKind(now)) return null;
    if (c.battle && !c.modeHit && !selectorOnly) {
      const m = before.find(x => x.modeHit);
      if (m) c = {
        ...c,
        modeHit: m.modeHit
      };
    }
    if (!c.lineage) {
      const l = before.find(x => x.lineage);
      if (l) c = {
        ...c,
        lineage: l.lineage
      };
    }
    const lineage = c.lineage;
    const lineageMonsters = lineage && typeof dexMonsterList === 'function' ? dexMonsterList().filter(m => monsterLineageOf(m.id).main?.id === lineage.id).map(m => m.id) : [];
    if (c.song) {
      const diffs = c.rhythmDiff ? [c.rhythmDiff] : rhythmDiffs.filter(d => d === 'MASTER');
      diffs.forEach(d => {
        const key = rhythmRankingDifficultyKey(c.song.songId, d);
        if (key) push({
          kind: 'rhythmSong',
          keys: [key],
          label: `モンヒロビート「${c.song.displayName}」${d}`
        });
      });
    }
    if (c.rhythm && c.week) push({
      kind: 'rhythmWeek',
      label: 'モンヒロビート 週間ランキング'
    });
    if (c.rhythm && c.event && typeof rhythmLimitedEventAt === 'function') {
      const event = rhythmLimitedEventAt(Date.now());
      const range = event && typeof rhythmEventWindow === 'function' ? rhythmEventWindow(event, null) : null;
      if (event && range) {
        const bonusRates = typeof rhythmEventPlayBonusRates === 'function' ? rhythmEventPlayBonusRates(event) : null;
        push({
          kind: 'rhythmEvent',
          label: `モンヒロビート イベント「${event.title || event.name || 'イベント'}」総合`,
          songIds: [...event.songIds],
          from: new Date(range.startMs).toISOString(),
          to: new Date(range.endMs).toISOString(),
          fn: bonusRates ? 'rhythm_event_totals_bonus' : 'rhythm_event_totals',
          bonusRates: bonusRates || undefined
        });
      }
    }
    if (c.rhythm && (!c.song || c.total) && !c.week && !c.event) push({
      kind: 'rhythmTotal',
      label: 'モンヒロビート 全曲の合算'
    });
    if (c.raid && typeof RAID_JACK_EVENT !== 'undefined') {
      push({
        kind: 'raid',
        view: 'a',
        eventId: RAID_JACK_EVENT.id,
        label: `${RAID_JACK_EVENT.name} レイドバトルの与ダメージ`
      });
      push({
        kind: 'raid',
        view: 'b',
        eventId: RAID_JACK_EVENT.id,
        label: `${RAID_JACK_EVENT.name} グランドスラムの与ダメージ`
      });
    }
    const lineageLabel = lineage ? `(${lineage.name}種)` : '';
    if (c.breeder) push({
      kind: 'breeder',
      label: 'ブリーダーLv'
    });
    if (c.bond) push({
      kind: 'bond',
      label: `絆Lv${lineageLabel}`,
      monsters: lineageMonsters
    });
    if (c.power) push({
      kind: 'power',
      label: `総合力${lineageLabel}`,
      monsters: lineageMonsters
    });
    if (c.battle) {
      let mode = c.modeHit || (c.extreme && extremeMode && modes.some(m => m.id === extremeMode.id) ? extremeMode : null) || modes.find(m => m.id === BATTLE_MODE_CHALLENGE) || modes[0];
      let tabs = rankingDiffIds(mode);
      if (c.extreme && !c.diffHit && !tabs.some(isExtremeId) && extremeMode && modes.some(m => m.id === extremeMode.id)) {
        mode = extremeMode;
        tabs = rankingDiffIds(mode);
      }
      let ids;
      if (c.diffHit) ids = [c.diffHit.id];else if (c.extreme) {
        const isUw = id => typeof isUnderworldDifficultyId === 'function' && isUnderworldDifficultyId(id);
        ids = tabs.filter(isExtremeId).filter(id => c.underworld ? isUw(id) : !isUw(id));
      } else if (c.all || c.modeHit) ids = tabs;else ids = tabs.filter(id => id === 'Normal' || id === 'Master' || id === 'Legend');
      const isSpecies = mode && (mode.id === BATTLE_MODE_SPECIES_CHALLENGE || mode.id === BATTLE_MODE_TACTICS_SPECIES);
      for (const id of ids) {
        let keys = [];
        if (isSpecies) {
          const species = (typeof speciesChallengeLineages === 'function' ? speciesChallengeLineages() : []).find(l => lineage && l.id === lineage.id);
          keys = species ? [rankingDifficultyForMode(mode.id, id, species.id)] : speciesChallengeAllRankingMembers(id, mode.id);
        } else {
          keys = [rankingDifficultyForMode(isExtremeId(id) && !isTacticsMode(mode.id) && extremeMode ? extremeMode.id : mode.id, id)];
        }
        keys = keys.filter(Boolean);
        if (keys.length) push({
          kind: 'score',
          keys,
          label: `${mode.label}・${diffLabel(id)}${isSpecies ? lineage ? `・${lineage.name}種` : '・全種族' : ''}のスコア`
        });
      }
    }
    if (plan.length === 0) {
      push({
        kind: 'breeder',
        label: 'ブリーダーLv'
      });
      push({
        kind: 'bond',
        label: '絆Lv',
        monsters: []
      });
      push({
        kind: 'power',
        label: '総合力',
        monsters: []
      });
      push({
        kind: 'score',
        keys: [rankingDifficultyForMode(BATTLE_MODE_CHALLENGE, 'Normal')],
        label: 'チャレンジモード・Normal のスコア'
      });
      push({
        kind: 'rhythmTotal',
        label: 'モンヒロビート 全曲の合算'
      });
    }
    return plan;
  } catch (e) {
    return null;
  }
};
const ASSISTANT_CHAT_TEXT_MAX = 200;
const assistantChatSendWindow = list => {
  if (list.length <= ASSISTANT_CHAT_SEND_MAX) return list;
  const start = Math.ceil((list.length - ASSISTANT_CHAT_SEND_MAX) / ASSISTANT_CHAT_SEND_STEP) * ASSISTANT_CHAT_SEND_STEP;
  return list.slice(start);
};
const ASSISTANT_CHAT_LINES = {
  sorry: 'ごめん、今うまく話せないや',
  personal: 'それは大事な情報だから、ここには書かないでね'
};
const ASSISTANT_CHAT_PERSONAL_PATTERNS = [/0\d{1,4}[-‐ー−\s]?\d{1,4}[-‐ー−\s]?\d{3,4}/, /[0-9０-９]{10,11}/, /[\w.+-]+@[\w-]+\.[\w.-]+/, /〒?\s?\d{3}[-‐ー−]\d{4}/, /(都|道|府|県).{0,8}(市|区|町|村).{0,12}\d+[-‐ー−丁番]/];
const assistantChatLooksPersonal = text => ASSISTANT_CHAT_PERSONAL_PATTERNS.some(re => re.test(String(text || '')));
const normalizeAssistantChatLog = raw => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, list] of Object.entries(raw)) {
    if (!Array.isArray(list)) continue;
    out[id] = list.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text).map(m => ({
      role: m.role,
      text: m.text.slice(0, 700),
      ...(typeof m.e === 'string' ? {
        e: m.e
      } : {})
    })).slice(-ASSISTANT_CHAT_LOG_LIMIT);
  }
  return out;
};
const normalizeAssistantChatMemoOne = memo => {
  const out = {};
  for (const [k, max] of Object.entries(ASSISTANT_CHAT_MEMO_FIELDS)) out[k] = '';
  if (typeof memo === 'string') out.topics = memo.slice(0, ASSISTANT_CHAT_MEMO_FIELDS.topics);else if (memo && typeof memo === 'object' && !Array.isArray(memo)) {
    for (const [k, max] of Object.entries(ASSISTANT_CHAT_MEMO_FIELDS)) if (typeof memo[k] === 'string') out[k] = memo[k].slice(0, max);
  }
  return out;
};
const normalizeAssistantChatMemo = (rawV2, rawV1) => {
  const out = {};
  const v1 = rawV1 && typeof rawV1 === 'object' && !Array.isArray(rawV1) ? rawV1 : {};
  const v2 = rawV2 && typeof rawV2 === 'object' && !Array.isArray(rawV2) ? rawV2 : {};
  for (const [id, memo] of Object.entries(v1)) if (typeof memo === 'string') out[id] = normalizeAssistantChatMemoOne(memo);
  for (const [id, memo] of Object.entries(v2)) out[id] = normalizeAssistantChatMemoOne(memo);
  return out;
};
const assistantPeerDayKey = (now = Date.now()) => jstDayKey4(now);
const ASSISTANT_CHAT_LAST_KEY = 'mh_assistant_chat_last_v1';
const ASSISTANT_PEER_SHARE_DAYS = 30;
const ASSISTANT_PEER_SHARE_FIELDS = ['likes', 'goals', 'events', 'topics', 'summary'];
const ASSISTANT_PEER_SECRET_RE = /ないしょ|内緒|ナイショ|秘密|ひみつ|ヒミツ|だれにも言わ|誰にも言わ|言わないで/;
const normalizeAssistantChatLast = raw => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, day] of Object.entries(raw)) if (typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)) out[id] = day;
  return out;
};
const assistantPeerDaysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
const assistantPeerMemosFor = (selfId, memos, last, today = assistantPeerDayKey()) => {
  const out = {};
  for (const [id, memo] of Object.entries(memos || {})) {
    if (id === selfId || !memo || typeof memo !== 'object') continue;
    const day = last && last[id];
    if (!day) continue;
    const gap = assistantPeerDaysBetween(day, today);
    if (!Number.isFinite(gap) || gap < 0 || gap > ASSISTANT_PEER_SHARE_DAYS) continue;
    const one = {};
    for (const k of ASSISTANT_PEER_SHARE_FIELDS) {
      const v = typeof memo[k] === 'string' ? memo[k].trim() : '';
      if (v && !ASSISTANT_PEER_SECRET_RE.test(v) && !assistantChatLooksPersonal(v)) one[k] = v.slice(0, ASSISTANT_CHAT_MEMO_FIELDS[k]);
    }
    if (Object.keys(one).length) out[id] = one;
  }
  return out;
};
const ASSISTANT_CALLNAME_OFFER_MS = (typeof ASSISTANT_CALLNAME_OFFER_DAYS !== 'undefined' ? ASSISTANT_CALLNAME_OFFER_DAYS : 7) * 86400000;
const ASSISTANT_CHAT_TASTE_HOOKS = {
  of: null,
  onTalk: null
};
const ASSISTANT_CHAT_TASTE_GOOD_RE = /好き|すき|かわい|可愛|カワイ|かっこい|カッコい|格好い|強い|つよい|最強|推し|いいよね|いいね|最高|大好き|きれい|綺麗/;
const assistantChatTasteFromText = text => {
  const ids = assistantChatMonsterIds(text, '');
  return ids.length && ASSISTANT_CHAT_TASTE_GOOD_RE.test(String(text || '')) ? {
    monsterId: ids[0],
    positive: true
  } : null;
};
const assistantChatTasteFromHint = hint => {
  if (!hint || typeof hint !== 'object' || typeof hint.monster !== 'string' || typeof hint.positive !== 'boolean') return null;
  if (typeof ALL_PLAYER_MONSTERS === 'undefined') return null;
  const m = Object.values(ALL_PLAYER_MONSTERS).find(x => x && !x.debugOnly && (x.name === hint.monster || x.id === hint.monster));
  return m ? {
    monsterId: m.id,
    positive: hint.positive
  } : null;
};
const assistantCallnameFillLine = (line, {
  call,
  nick,
  name
}) => String(line || '').replace(/\{call\}/g, call || '').replace(/\{nick\}/g, nick || '').replace(/\{name\}/g, name || '');
function AssistantChatWindow({
  assistant,
  playerName,
  callName,
  bondLevel,
  bondTitle,
  bondTone,
  callnameKit = null,
  opening = null,
  zIndex = 9000,
  onExchange,
  onClose
}) {
  const id = assistant && assistant.id;
  const [logs, setLogs] = React.useState({});
  const [memos, setMemos] = React.useState({});
  const [lastDays, setLastDays] = React.useState({});
  const [loaded, setLoaded] = React.useState(false);
  const [input, setInput] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [remaining, setRemaining] = React.useState(null);
  const [callCard, setCallCard] = React.useState(null);
  const listRef = React.useRef(null);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      const [rawLog, rawMemo, rawMemoV2, rawLast] = await Promise.all([storeGet(ASSISTANT_CHAT_LOG_KEY, {}, false), storeGet(ASSISTANT_CHAT_MEMO_KEY, {}, false), storeGet(ASSISTANT_CHAT_MEMO_V2_KEY, {}, false), storeGet(ASSISTANT_CHAT_LAST_KEY, {}, false)]);
      if (!alive) return;
      setLastDays(normalizeAssistantChatLast(rawLast));
      setLogs(normalizeAssistantChatLog(rawLog));
      setMemos(normalizeAssistantChatMemo(rawMemoV2, rawMemo));
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, []);
  const log = logs[id] || [];
  const openingDone = React.useRef(false);
  React.useEffect(() => {
    if (!loaded || !id || openingDone.current) return;
    openingDone.current = true;
    const list = [...(logs[id] || [])];
    let card = null;
    if (opening && opening.text) {
      list.push({
        role: 'assistant',
        text: opening.text,
        e: opening.e || 'happy'
      });
      if (opening.card && callnameKit) {
        card = opening.card;
        if (opening.card.from === 'assistant') callnameKit.markAsk({
          offeredAt: Date.now()
        });
      }
    }
    if (callnameKit && !callnameKit.asked && !card && Number(bondLevel) >= ASSISTANT_CALLNAME_ASK_LEVEL) {
      callnameKit.markAsk({
        asked: true
      });
      if (!callnameKit.current && !callnameKit.customStyle) {
        list.push({
          role: 'assistant',
          text: assistantCallnameFillLine(assistantCallnameLine(id, 'ask'), {
            name: callName
          }),
          e: 'wink'
        });
        card = {
          kind: 'ask'
        };
      }
    }
    if (list.length !== (logs[id] || []).length) saveLog(list);
    if (card) setCallCard(card);
  }, [loaded, id]);
  React.useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log.length, sending, callCard]);
  const lastExpression = (log.slice().reverse().find(m => m.role === 'assistant') || {}).e || 'happy';
  const saveLog = next => {
    setLogs(prev => {
      const all = {
        ...prev,
        [id]: next.slice(-ASSISTANT_CHAT_LOG_LIMIT)
      };
      try {
        storeSet(ASSISTANT_CHAT_LOG_KEY, all, false);
      } catch {}
      return all;
    });
  };
  const saveMemo = memo => {
    setMemos(prev => {
      const all = {
        ...prev,
        [id]: normalizeAssistantChatMemoOne(memo)
      };
      try {
        storeSet(ASSISTANT_CHAT_MEMO_V2_KEY, all, false);
      } catch {}
      return all;
    });
  };
  const saveLastDay = () => {
    setLastDays(prev => {
      const all = {
        ...prev,
        [id]: assistantPeerDayKey()
      };
      try {
        storeSet(ASSISTANT_CHAT_LAST_KEY, all, false);
      } catch {}
      return all;
    });
  };
  const send = async () => {
    const text = input.replace(/<\/?\s*system[-_\s]*reminder[^>]*>/gi, '').trim().slice(0, ASSISTANT_CHAT_TEXT_MAX);
    if (!text || sending || !loaded || !id) return;
    setInput('');
    if (assistantChatLooksPersonal(text)) {
      saveLog([...log, {
        role: 'assistant',
        text: ASSISTANT_CHAT_LINES.personal,
        e: 'troubled'
      }]);
      return;
    }
    const withUser = [...log, {
      role: 'user',
      text
    }];
    saveLog(withUser);
    const pendingCard = callCard;
    setCallCard(null);
    const shy = !!callnameKit && typeof assistantCallnameShy === 'function' && assistantCallnameShy(id, bondLevel, assistantPeerDayKey());
    const canOffer = !!callnameKit && Number(bondLevel) >= 3 && !pendingCard && Date.now() - (callnameKit.offeredAt || 0) >= ASSISTANT_CALLNAME_OFFER_MS;
    const callnameCtx = callnameKit ? {
      shy,
      canOffer,
      asking: !!(pendingCard && pendingCard.kind === 'ask'),
      nick: callnameKit.nick || '',
      hasTalked: !!callnameKit.current
    } : null;
    let tastes = null;
    try {
      tastes = typeof ASSISTANT_CHAT_TASTE_HOOKS.of === 'function' ? ASSISTANT_CHAT_TASTE_HOOKS.of(id) : null;
    } catch {}
    const rankingPlan = assistantChatRankingPlan(text, log.filter(m => m && m.role === 'user').map(m => m.text).reverse().slice(0, ASSISTANT_CHAT_RANKING_PREV));
    setSending(true);
    let res = null;
    try {
      const breederId = await ensureBreederId();
      const r = await fetch(ASSISTANT_CHAT_URL, {
        method: 'POST',
        headers: SB_HEADERS,
        body: JSON.stringify({
          breederId: breederId || 'unknown',
          assistantId: id,
          messages: assistantChatSendWindow(withUser).map(m => ({
            role: m.role,
            text: m.text
          })),
          ctx: {
            playerName,
            callName,
            bondLevel,
            bondTitle,
            bondTone,
            memo: memos[id] || null,
            peerMemos: assistantPeerMemosFor(id, memos, lastDays),
            ...(callnameCtx ? {
              callname: callnameCtx
            } : {}),
            ...(tastes ? {
              tastes
            } : {})
          },
          ...(rankingPlan ? {
            ranking: rankingPlan
          } : {})
        })
      });
      if (r.ok) res = await r.json();
    } catch {}
    setSending(false);
    let reply = res && typeof res.reply === 'string' && res.reply ? res.reply : ASSISTANT_CHAT_LINES.sorry;
    let e = res && typeof res.expression === 'string' ? res.expression : 'troubled';
    if (callnameKit) {
      const replied = !!(res && res.kind === 'reply');
      const hasMark = !!(res && res.call && typeof res.call === 'object');
      let card = null;
      if (hasMark) {
        const c = res.call,
          n = res.nick && typeof res.nick === 'object' ? res.nick : null;
        if (c.action === 'confirm' && typeof c.value === 'string') {
          const from = c.from === 'assistant' ? 'assistant' : 'player';
          const v = assistantCallnameGuard(c.value, playerName);
          if (v && !(from === 'player' && shy) && !(from === 'assistant' && !canOffer)) card = {
            kind: 'call',
            value: v,
            from
          };
          if (card && from === 'assistant') callnameKit.markAsk({
            offeredAt: Date.now()
          });
        } else if (c.action === 'reset' && callnameKit.current) card = {
          kind: 'reset'
        };else if (c.action === 'ask' && Number(bondLevel) >= ASSISTANT_CALLNAME_ASK_LEVEL) card = {
          kind: 'ask'
        };
        if (!card && n && n.action === 'confirm' && !shy) {
          const v = assistantNicknameGuard(n.value);
          if (v) card = {
            kind: 'nick',
            value: v
          };
        }
      } else {
        const d = assistantCallnameDetect(text) || (pendingCard && pendingCard.kind === 'ask' && text.length <= 12 && !/\s/.test(text) ? {
          kind: 'call',
          value: text
        } : null);
        const v = d && d.kind === 'call' ? assistantCallnameGuard(d.value, playerName) : d && d.kind === 'nick' ? assistantNicknameGuard(d.value) : null;
        let lineKind = null;
        if (d && d.kind === 'reset' && callnameKit.current) {
          card = {
            kind: 'reset'
          };
        } else if (d && v && shy) lineKind = d.kind === 'nick' ? 'nickShy' : 'shy';else if (d && v) {
          card = d.kind === 'nick' ? {
            kind: 'nick',
            value: v
          } : {
            kind: 'call',
            value: v,
            from: 'player'
          };
          lineKind = d.kind === 'nick' ? 'nickConfirm' : 'confirm';
        }
        if (!replied && lineKind) {
          reply = assistantCallnameFillLine(assistantCallnameLine(id, lineKind), {
            call: v ? callnameKit.fill(v) : '',
            nick: v || '',
            name: callName
          });
          e = /hy$/.test(lineKind) ? 'crying' : 'happy';
        }
      }
      setCallCard(card);
    }
    saveLog([...withUser, {
      role: 'assistant',
      text: reply,
      e
    }]);
    if (res && res.kind === 'reply' && typeof ASSISTANT_CHAT_TASTE_HOOKS.onTalk === 'function') {
      const taste = Object.prototype.hasOwnProperty.call(res, 'tasteHint') ? assistantChatTasteFromHint(res.tasteHint) : assistantChatTasteFromText(text);
      if (taste) {
        try {
          ASSISTANT_CHAT_TASTE_HOOKS.onTalk({
            assistantId: id,
            monsterId: taste.monsterId,
            positive: taste.positive
          });
        } catch {}
      }
    }
    if (res && Number.isFinite(res.remainingToday)) setRemaining(res.remainingToday);
    if (res && res.kind === 'reply') {
      if (res.memo && typeof res.memo === 'object') saveMemo(res.memo);
      saveLastDay();
      if (typeof onExchange === 'function') onExchange();
      if (typeof assistantLifeAddPlay === 'function') void assistantLifeAddPlay('chat');
    }
  };
  const sayLine = (kind, vars, expression = 'happy') => saveLog([...(logs[id] || []), {
    role: 'assistant',
    text: assistantCallnameFillLine(assistantCallnameLine(id, kind), {
      name: callName,
      ...vars
    }),
    e: expression
  }]);
  const noteLine = text => saveLog([...(logs[id] || []), {
    role: 'assistant',
    text,
    e: 'happy'
  }]);
  const answerCallCard = (yes, value) => {
    const card = callCard;
    setCallCard(null);
    if (!card || !callnameKit) return;
    if (card.kind === 'call' || card.kind === 'ask') {
      const v = value || card.value;
      if (yes && v) {
        const saved = callnameKit.setCall(v, card.kind === 'ask' ? 'ask' : card.from === 'assistant' ? 'offer' : 'chat');
        if (saved) sayLine('accept', {
          call: callnameKit.fill(saved)
        }, 'happy');
      } else sayLine('keep', {}, 'normal');
    } else if (card.kind === 'reset') {
      if (yes) {
        callnameKit.setCall(null, 'chat');
        noteLine(`${assistant.name}の呼び方を元に戻しました`);
      }
    } else if (card.kind === 'nick') {
      if (yes) {
        const saved = callnameKit.setNick(card.value);
        if (saved) sayLine('nickAccept', {
          nick: saved
        }, 'happy');
      }
    }
  };
  const callCardChoices = callCard && callCard.kind === 'ask' && callnameKit ? assistantCallnameChoices(id, callnameKit.current || callnameKit.customStyle || null).filter(t => callnameKit.fill(t) !== callName).slice(0, 3) : [];
  if (!assistant) return null;
  const accent = assistant.accent || '#f472b6';
  return React.createElement("div", {
    "data-assistant-chat": true,
    className: "fixed inset-0 flex items-end sm:items-center justify-center bg-black/60 p-2",
    style: {
      zIndex,
      paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))'
    },
    onClick: onClose
  }, React.createElement("div", {
    className: "w-full max-w-md max-h-[85vh] [[data-mh-view-rotation=true]_&]:max-h-[85vw] flex flex-col rounded-2xl border-2 bg-slate-950 text-slate-100 shadow-2xl",
    style: {
      borderColor: accent
    },
    onClick: ev => ev.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center gap-2 px-3 py-2 border-b border-slate-800 shrink-0"
  }, React.createElement("img", {
    "data-assistant-chat-face": lastExpression,
    src: assistantFaceSrc(assistant, lastExpression),
    alt: "",
    className: "h-11 w-11 rounded-full border-2 object-cover bg-slate-900",
    style: {
      borderColor: accent
    }
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-sm font-black",
    style: {
      color: accent
    }
  }, assistant.name, "とおしゃべり"), React.createElement("p", {
    "data-assistant-chat-remaining": true,
    className: "text-[10px] font-bold text-slate-400"
  }, remaining == null ? '1日に話せる回数には上限があります' : `今日あと${remaining}回`))), React.createElement("div", {
    ref: listRef,
    className: "flex-1 overflow-y-auto mh-scroll px-3 py-2 space-y-2",
    style: {
      minHeight: 180
    }
  }, log.length === 0 && React.createElement("p", {
    className: "text-[11px] text-slate-400 leading-relaxed"
  }, helpWrap(assistant.greeting || '話しかけてみてね')), log.map((m, i) => React.createElement("div", {
    key: i,
    "data-assistant-chat-msg": m.role,
    className: `flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`
  }, React.createElement("p", {
    className: `max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[12px] leading-relaxed ${m.role === 'user' ? 'bg-slate-700 text-white' : 'bg-slate-800/80 text-slate-100 border'}`,
    style: m.role === 'user' ? undefined : {
      borderColor: accent
    }
  }, m.text, m.role !== 'user' && assistantChatNoteKinds(m.text, (log.slice(0, i).reverse().find(x => x.role === 'user') || {}).text).length > 0 && React.createElement("span", {
    "data-assistant-chat-notes": true,
    className: "mt-2 flex flex-wrap gap-1.5 whitespace-normal"
  }, assistantChatNoteKinds(m.text, (log.slice(0, i).reverse().find(x => x.role === 'user') || {}).text).map(k => React.createElement("span", {
    key: k,
    className: "flex flex-col items-center gap-0.5 rounded-lg bg-black/40 px-1 py-1"
  }, React.createElement(RhythmNoteSwatch, {
    kind: k,
    width: 44,
    height: 34
  }), React.createElement("span", {
    className: "text-[9px] font-bold leading-none text-slate-300"
  }, (RHYTHM_NOTE_SWATCH_KINDS.find(x => x.id === k) || {}).label || k)))), m.role !== 'user' && assistantChatMonsterIds(m.text, (log.slice(0, i).reverse().find(x => x.role === 'user') || {}).text).length > 0 && React.createElement("span", {
    "data-assistant-chat-monsters": true,
    className: "mt-2 flex flex-wrap gap-1.5 whitespace-normal"
  }, assistantChatMonsterIds(m.text, (log.slice(0, i).reverse().find(x => x.role === 'user') || {}).text).map(id => {
    const mon = ALL_PLAYER_MONSTERS[id];
    return React.createElement("span", {
      key: id,
      "data-assistant-chat-monster": id,
      className: "flex w-[72px] flex-col items-center gap-0.5 rounded-lg bg-black/40 px-1 py-1"
    }, React.createElement("img", {
      src: mon.imgUrl || mon.faceIconUrl,
      alt: mon.name,
      loading: "lazy",
      decoding: "async",
      className: "h-16 w-16 object-contain"
    }), React.createElement("span", {
      className: "w-full truncate text-center text-[9px] font-bold leading-none text-slate-300"
    }, mon.name));
  }))))), callCard && callnameKit && !sending && React.createElement("div", {
    "data-assistant-callname-card": callCard.kind
  }, React.createElement("div", {
    className: "rounded-2xl border-2 px-3 py-2 text-[11px] font-bold leading-relaxed text-pink-50 [word-break:keep-all] [overflow-wrap:anywhere]",
    style: {
      borderColor: accent,
      background: 'rgba(244,114,182,.12)'
    }
  }, callCard.kind === 'call' && React.createElement(React.Fragment, null, "これから「", React.createElement("b", {
    className: "text-[13px] text-white"
  }, callnameKit.fill(callCard.value)), "」って呼んでいい？"), callCard.kind === 'nick' && React.createElement(React.Fragment, null, assistant.name, "のことを「", React.createElement("b", {
    className: "text-[13px] text-white"
  }, callCard.value), "」って呼ぶ？"), callCard.kind === 'reset' && React.createElement(React.Fragment, null, "呼び方を元に戻していい？"), callCard.kind === 'ask' && React.createElement(React.Fragment, null, "呼び方をえらぶか、送る欄に書いてね"), callCard.kind === 'ask' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-1.5 flex flex-wrap gap-1.5"
  }, callCardChoices.map(t => React.createElement("button", {
    key: t,
    type: "button",
    "data-assistant-callname-choice": t,
    onClick: () => answerCallCard(true, t),
    className: "min-h-[32px] rounded-full border bg-slate-900 px-3 text-[11px] font-black text-pink-100 active:scale-95",
    style: {
      borderColor: accent
    }
  }, callnameKit.fill(t)))), React.createElement("button", {
    type: "button",
    "data-assistant-callname-no": true,
    onClick: () => answerCallCard(false),
    className: "mt-1.5 min-h-[36px] w-full rounded-xl border border-slate-500 bg-slate-800 px-2 text-[11px] font-black text-slate-200 active:scale-95"
  }, "いまのまま(", callName, ")")) : React.createElement("div", {
    className: "mt-1.5 flex gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-callname-yes": true,
    onClick: () => answerCallCard(true),
    className: "min-h-[36px] flex-1 rounded-xl px-2 text-[11px] font-black text-white active:scale-95",
    style: {
      background: accent
    }
  }, callCard.kind === 'reset' ? 'うん、戻して' : 'うん、そう呼んで'), React.createElement("button", {
    type: "button",
    "data-assistant-callname-no": true,
    onClick: () => answerCallCard(false),
    className: "min-h-[36px] flex-1 rounded-xl border border-slate-500 bg-slate-800 px-2 text-[11px] font-black text-slate-200 active:scale-95"
  }, "いまのままで"))), callCard.kind !== 'reset' && React.createElement("p", {
    className: "mt-1 text-center text-[10px] font-bold text-slate-400 [word-break:keep-all] [overflow-wrap:anywhere]"
  }, callCard.kind === 'nick' ? 'おしゃべりの中で使うあだ名です。' : React.createElement(React.Fragment, null, callCard.kind === 'ask' ? '選ぶと' : '「うん」を押すと', "、", React.createElement("span", {
    style: {
      color: accent
    }
  }, assistant.name), "だけ呼び方が変わります。"), "プロフィールで元に戻せます")), sending && React.createElement("p", {
    "data-assistant-chat-sending": true,
    className: "text-[11px] text-slate-400"
  }, assistant.name, "が考え中…")), React.createElement("div", {
    className: "flex items-end gap-2 border-t border-slate-800 p-2 shrink-0"
  }, React.createElement("textarea", {
    "data-assistant-chat-input": true,
    value: input,
    maxLength: ASSISTANT_CHAT_TEXT_MAX,
    rows: 2,
    onChange: ev => setInput(ev.target.value),
    placeholder: "話しかけてみよう(名前や住所などは書かないでね)",
    className: "flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-2 py-1.5 text-[12px] text-white"
  }), React.createElement("button", {
    type: "button",
    "data-assistant-chat-send": true,
    disabled: sending || !loaded || !input.trim(),
    onClick: send,
    className: "min-h-[44px] rounded-xl px-3 text-[12px] font-black text-white active:scale-95 disabled:opacity-40",
    style: {
      background: accent
    }
  }, "送る")), React.createElement("div", {
    className: "border-t border-slate-800 p-2 shrink-0"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-chat-close": true,
    onClick: onClose,
    className: "min-h-[44px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
  }, "閉じる"))));
}
function AssistantCallnameToast({
  assistant,
  text,
  screen,
  hidden = false,
  onDone
}) {
  const [from] = React.useState(screen);
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    if (screen !== from) setShow(true);
  }, [screen, from]);
  React.useEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(() => onDone && onDone(), 4000);
    return () => clearTimeout(t);
  }, [show]);
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    if (!show) return undefined;
    const t = setInterval(() => setTick(n => n + 1), 250);
    return () => clearInterval(t);
  }, [show]);
  if (!show || !assistant || hidden) return null;
  const accent = assistant.accent || '#f472b6';
  const target = typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : document.body;
  const body = React.createElement("div", {
    "data-assistant-callname-toast": true,
    onClick: () => onDone && onDone(),
    className: "fixed left-1/2 top-[18%] -translate-x-1/2 w-[min(320px,86%)] flex items-center gap-2.5 rounded-2xl border-2 bg-slate-950/95 px-3 py-2.5 shadow-2xl",
    style: {
      borderColor: accent,
      zIndex: 9100
    }
  }, React.createElement("img", {
    src: assistantFaceSrc(assistant, 'happy'),
    alt: "",
    className: "h-11 w-11 shrink-0 rounded-full border-2 object-cover bg-slate-900",
    style: {
      borderColor: accent
    }
  }), React.createElement("p", {
    className: "min-w-0 text-[12px] font-bold leading-relaxed text-pink-50 [word-break:keep-all] [overflow-wrap:anywhere]"
  }, "呼び方が新しくなりました", React.createElement("br", null), React.createElement("span", {
    className: "mt-0.5 inline-block rounded-md px-1.5 text-[10px] font-black text-slate-900",
    style: {
      background: accent
    }
  }, text)));
  return target ? ReactDOM.createPortal(body, target) : body;
}
const ASSISTANT_DAILY_LINES_KEY = 'mh_assistant_daily_lines_v1';
const ASSISTANT_DAILY_LINES_RATE = 1 / 3;
const ASSISTANT_DAILY_LINE_MAX_SHOWS = 2;
const ASSISTANT_DAILY_SCENES = ['home', 'battleChallenge', 'resultWin', 'resultLose', 'rhythmHome', 'masuList', 'temple'];
const ASSISTANT_DAILY_EXPRESSIONS = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
let assistantDailyLinesState = null;
let assistantDailyLinesDebugOn = false;
const assistantDailyLinesEnabled = () => assistantDailyLinesDebugOn || typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantDailyLines === true;
const normalizeAssistantDailyLines = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.day !== 'string' || typeof raw.assistantId !== 'string') return null;
  const lines = {};
  for (const scene of ASSISTANT_DAILY_SCENES) {
    const list = raw.lines && Array.isArray(raw.lines[scene]) ? raw.lines[scene] : [];
    const ok = list.filter(l => l && typeof l.t === 'string' && l.t && l.t.length <= 80 && ASSISTANT_DAILY_EXPRESSIONS.includes(l.e)).slice(0, 4).map(l => ({
      e: l.e,
      t: l.t,
      n: Number.isFinite(l.n) ? Math.max(0, Math.floor(l.n)) : 0
    }));
    if (ok.length) lines[scene] = ok;
  }
  return {
    day: raw.day,
    assistantId: raw.assistantId,
    lines
  };
};
const loadAssistantDailyLines = async () => {
  const saved = normalizeAssistantDailyLines(await storeGet(ASSISTANT_DAILY_LINES_KEY, null, false));
  assistantDailyLinesState = saved && saved.day === assistantBubbleDayKey() ? saved : null;
  return assistantDailyLinesState;
};
const saveAssistantDailyLines = () => {
  try {
    if (assistantDailyLinesState) storeSet(ASSISTANT_DAILY_LINES_KEY, assistantDailyLinesState, false);
  } catch {}
};
const assistantDailyLinePick = (scene, assistantId, rand = Math.random()) => {
  if (!assistantDailyLinesEnabled()) return null;
  const st = assistantDailyLinesState;
  if (!st || st.day !== assistantBubbleDayKey() || st.assistantId !== assistantId) return null;
  const list = (st.lines[scene] || []).filter(l => l.n < ASSISTANT_DAILY_LINE_MAX_SHOWS);
  if (!list.length || rand >= ASSISTANT_DAILY_LINES_RATE) return null;
  const least = Math.min(...list.map(l => l.n));
  const pool = list.filter(l => l.n === least);
  const picked = pool[Math.floor(rand / ASSISTANT_DAILY_LINES_RATE * pool.length) % pool.length];
  picked.n += 1;
  saveAssistantDailyLines();
  return {
    e: picked.e,
    t: picked.t,
    daily: true
  };
};
const buildAssistantDailyStats = ({
  breederLevel,
  bondLevel,
  masuMons,
  rhythmBestRecords,
  highScores
}) => {
  const songs = typeof RHYTHM_SONGS !== 'undefined' && Array.isArray(RHYTHM_SONGS) ? RHYTHM_SONGS : [];
  const songName = id => {
    const s = songs.find(x => x && x.songId === id);
    return s ? String(s.displayName || s.title || id) : id;
  };
  const rhythm = [];
  for (const [songId, byDiff] of Object.entries(rhythmBestRecords || {})) {
    for (const [diff, r] of Object.entries(byDiff || {})) {
      if (r && r.played && Number(r.bestScore) > 0) rhythm.push({
        曲: songName(songId),
        難易度: diff,
        自己ベスト: Math.floor(Number(r.bestScore)),
        クリア: !!r.clear,
        フルコンボ: !!r.fullCombo
      });
    }
  }
  rhythm.sort((a, b) => b.自己ベスト - a.自己ベスト);
  const monsters = typeof ALL_PLAYER_MONSTERS !== 'undefined' && Array.isArray(ALL_PLAYER_MONSTERS) ? ALL_PLAYER_MONSTERS : [];
  const masu = (Array.isArray(masuMons) ? masuMons : []).map(m => ({
    名前: String(m && m.name || '').slice(0, 20),
    種族: String((monsters.find(x => x && x.id === (m && m.baseId)) || {}).name || m && m.baseId || ''),
    絆Lv: typeof masuBondLevelInfo === 'function' ? masuBondLevelInfo(m).level : null
  })).sort((a, b) => (b.絆Lv || 0) - (a.絆Lv || 0));
  const battle = Object.entries(highScores || {}).filter(([, v]) => Number(v) > 0).map(([d, v]) => ({
    難易度: d,
    ハイスコア: Math.floor(Number(v))
  }));
  return {
    ブリーダーLv: Number.isFinite(breederLevel) ? breederLevel : null,
    仲良し度Lv: Number.isFinite(bondLevel) ? bondLevel : null,
    マスモンの数: masu.length,
    よく育てているマスモン: masu.slice(0, 3),
    モンヒロビートの自己ベスト: rhythm.slice(0, 3),
    モンヒロビートで遊んだ譜面の数: rhythm.length,
    バトルのハイスコア: battle.slice(0, 3)
  };
};
const fetchAssistantDailyLines = async ({
  assistantId,
  ctx,
  stats,
  force = false
}) => {
  const day = assistantBubbleDayKey();
  const saved = await loadAssistantDailyLines();
  if (!force && saved && saved.assistantId === assistantId) return 'cached';
  try {
    const breederId = await ensureBreederId();
    const r = await fetch(ASSISTANT_CHAT_URL, {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify({
        kind: 'daily_lines',
        breederId: breederId || 'unknown',
        assistantId,
        scenes: ASSISTANT_DAILY_SCENES,
        ctx,
        stats
      })
    });
    const res = r.ok ? await r.json() : null;
    const next = res && res.ok === true ? normalizeAssistantDailyLines({
      day,
      assistantId,
      lines: res.lines
    }) : null;
    if (!next || !Object.keys(next.lines).length) return 'failed';
    assistantDailyLinesState = next;
    saveAssistantDailyLines();
    return 'ok';
  } catch {
    return 'failed';
  }
};
const loadAssistantChatMemoFor = async assistantId => {
  const [v1, v2] = await Promise.all([storeGet(ASSISTANT_CHAT_MEMO_KEY, {}, false), storeGet(ASSISTANT_CHAT_MEMO_V2_KEY, {}, false)]);
  return normalizeAssistantChatMemo(v2, v1)[assistantId] || null;
};
const ASSISTANT_PEER_BOND_STORE_KEY = 'mh_assistant_peer_bond_v1';
const ASSISTANT_PEER_BOND_DAY_KEY = 'mh_assistant_peer_bond_day_v1';
const ASSISTANT_PEER_TALK_LOG_KEY = 'mh_assistant_peer_talk_log_v1';
const ASSISTANT_PEER_TALK_DAY_KEY = 'mh_assistant_peer_talk_day_v1';
const ASSISTANT_PEER_SPECIAL_SEEN_KEY = 'mh_assistant_peer_special_seen_v1';
const ASSISTANT_PEER_TALK_GEN_KEY = 'mh_assistant_peer_talk_gen_v1';
const ASSISTANT_PEER_DAILY_KEY = 'mh_assistant_peer_daily_v1';
const ASSISTANT_PEER_CHOICE_KEY = 'mh_assistant_peer_choice_v1';
const ASSISTANT_PEER_ALBUM_KEY = 'mh_assistant_peer_album_v1';
const ASSISTANT_PEER_GIFT_KEY = 'mh_assistant_peer_gift_v1';
const ASSISTANT_PEER_PLAY_KEY = 'mh_assistant_peer_play_v1';
const ASSISTANT_PEER_QUARREL_KEY = 'mh_assistant_peer_quarrel_v1';
const ASSISTANT_PEER_SPECIAL2_SEEN_KEY = 'mh_assistant_peer_special2_seen_v1';
const ASSISTANT_PEER_ITEM_IDS = Object.freeze({
  gift: 'peer_gift',
  token: 'peer_token'
});
const ASSISTANT_PEER_TALK_LOG_MAX = 30;
const ASSISTANT_PEER_DAILY_GOAL = 3;
const ASSISTANT_PEER_GEN_ASK_MAX = 100;
const ASSISTANT_PEER_GEN_RATE = 0.6;
const ASSISTANT_PEER_GEN_EXPRESSIONS = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
const ASSISTANT_PEER_TALK_HOME_MAX = 5;
const ASSISTANT_PEER_TALK_OTHER_MAX = 3;
const ASSISTANT_PEER_TALK_RATE = {
  home: 0.4,
  other: 0.25
};
const ASSISTANT_PEER_TALK_GAP_MS = 90 * 1000;
const ASSISTANT_PEER_LINE_MS = 3600;
const ASSISTANT_PEER_AUTO_KEY = 'mh_assistant_peer_auto_v1';
const ASSISTANT_PEER_AUTO_STORE = (() => {
  let state = {
    on: false,
    loaded: false
  };
  let loading = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  return {
    get: () => state,
    load() {
      if (loading) return loading;
      loading = (async () => {
        let on = false;
        try {
          on = (await storeGet(ASSISTANT_PEER_AUTO_KEY, false, false)) === true;
        } catch (_) {
          on = false;
        }
        state = {
          on,
          loaded: true
        };
        emit();
      })();
      return loading;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setOn(next) {
      state = {
        ...state,
        on: next === true,
        loaded: true
      };
      emit();
      try {
        void Promise.resolve(storeSet(ASSISTANT_PEER_AUTO_KEY, state.on)).catch(() => {});
      } catch (_) {}
    }
  };
})();
const useAssistantPeerAuto = () => {
  const [state, setState] = React.useState(() => ASSISTANT_PEER_AUTO_STORE.get());
  React.useEffect(() => {
    const off = ASSISTANT_PEER_AUTO_STORE.subscribe(setState);
    setState(ASSISTANT_PEER_AUTO_STORE.get());
    void ASSISTANT_PEER_AUTO_STORE.load();
    return off;
  }, []);
  return state;
};
const ASSISTANT_PEER_SCENES = Object.freeze({
  HOME: 'home',
  BREEDER_MARKET: 'market',
  RHYTHM_MODE_SELECT: 'rhythm',
  MASU_MONS: 'masu',
  CARD_TOP: 'card'
});
const assistantPeerEnabled = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantPeer === true;
const assistantPeerApiEnabled = () => assistantPeerEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantPeerApi === true;
const assistantPeerPairKey = (a, b) => [String(a), String(b)].sort().join('-');
const assistantPeerLifeOn = () => typeof assistantLifeEnabled === 'function' && assistantLifeEnabled();
const assistantPeerStageName = stage => stage ? assistantPeerLifeOn() && stage.lifeName ? stage.lifeName : stage.name : '';
const assistantPeerPhotoTitle = photo => photo ? assistantPeerLifeOn() && photo.lifeTitle ? photo.lifeTitle : photo.title : '';
const assistantPeerLvLabel = lv => assistantPeerLifeOn() ? `友情Lv${lv}` : `仲良し度 Lv${lv}`;
const assistantPeerRewrite = t => {
  if (!t || !assistantPeerLifeOn()) return t;
  const x = (typeof ASSISTANT_PEER_REWRITES !== 'undefined' ? ASSISTANT_PEER_REWRITES : {})[t.id];
  if (!x) return t;
  const out = {
    ...t
  };
  if (x.lines) out.lines = x.lines;
  if (x.makeup && Array.isArray(t.makeup)) out.makeup = x.makeup;
  if (x.reply && Array.isArray(t.choice)) out.choice = t.choice.map((c, i) => x.reply[i] ? {
    ...c,
    reply: x.reply[i]
  } : c);
  if (x.distance) out.distance = x.distance;
  if (x.doing) out.lifeDoing = x.doing;
  if (x.lv) out.lifeLv = x.lv;
  if (x.similar) out.similar = x.similar;
  return out;
};
const assistantPeerTalkListCache = {
  on: null,
  list: null
};
const assistantPeerTalkList = () => {
  const raw = typeof ASSISTANT_PEER_TALKS !== 'undefined' && Array.isArray(ASSISTANT_PEER_TALKS) ? ASSISTANT_PEER_TALKS : [];
  const on = assistantPeerLifeOn();
  if (!on) return raw;
  if (assistantPeerTalkListCache.on !== on || !assistantPeerTalkListCache.list) {
    assistantPeerTalkListCache.on = on;
    assistantPeerTalkListCache.list = raw.map(assistantPeerRewrite);
  }
  return assistantPeerTalkListCache.list;
};
let assistantPeerExtraCache = null;
let assistantPeerExtraCacheOn = null;
const assistantPeerExtraTalks = () => {
  const on = assistantPeerLifeOn();
  if (assistantPeerExtraCache && assistantPeerExtraCacheOn === on) return assistantPeerExtraCache;
  const events = (typeof ASSISTANT_PEER_EVENTS !== 'undefined' ? ASSISTANT_PEER_EVENTS : []).map(assistantPeerRewrite).map(t => ({
    ...t,
    pair: [...t.pair].sort(),
    kind: 'event',
    lv: t.lv || (typeof ASSISTANT_PEER_EVENT_LV !== 'undefined' ? ASSISTANT_PEER_EVENT_LV : 3),
    scene: 'any'
  }));
  const quarrels = typeof assistantLifeRelQuarrels === 'function' ? assistantLifeRelQuarrels(on) : [];
  const trios = (typeof ASSISTANT_PEER_TRIO_TALKS !== 'undefined' ? ASSISTANT_PEER_TRIO_TALKS : []).map(assistantPeerRewrite).map(t => ({
    ...t,
    kind: 'trio',
    lv: 1,
    scene: 'any'
  }));
  assistantPeerExtraCache = {
    events,
    quarrels,
    trios
  };
  assistantPeerExtraCacheOn = on;
  return assistantPeerExtraCache;
};
const assistantPeerAllTalks = () => {
  const x = assistantPeerExtraTalks();
  const life = assistantPeerLifeOn() && typeof assistantLifeAlbumTalks === 'function' ? assistantLifeAlbumTalks() : [];
  return [...assistantPeerTalkList(), ...x.events, ...x.quarrels, ...x.trios, ...life];
};
const assistantPeerMembers = t => t && Array.isArray(t.trio) ? t.trio : t && Array.isArray(t.pair) ? t.pair : [];
const assistantPeerPairsOf = t => {
  const m = assistantPeerMembers(t);
  const out = [];
  for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) out.push([m[i], m[j]]);
  return out;
};
const assistantPeerLevelOf = points => typeof assistantPeerBondLevel === 'function' ? assistantPeerBondLevel(points) : 1;
const normalizeAssistantPeerBond = raw => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const n = Math.floor(Number(v));
    if (/^[a-z]+-[a-z]+$/.test(k) && Number.isFinite(n) && n > 0) out[k] = Math.min(n, 99999);
  }
  return out;
};
const normalizeAssistantPeerBondDay = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.day !== 'string') return {
    day: null,
    got: {}
  };
  const got = {};
  if (raw.got && typeof raw.got === 'object' && !Array.isArray(raw.got)) {
    for (const [pair, acts] of Object.entries(raw.got)) {
      if (!acts || typeof acts !== 'object' || Array.isArray(acts)) continue;
      const one = {};
      for (const [a, v] of Object.entries(acts)) {
        const n = Math.floor(Number(v));
        if (Number.isFinite(n) && n > 0) one[a] = n;
      }
      got[pair] = one;
    }
  }
  return {
    day: raw.day,
    got
  };
};
const normalizeAssistantPeerTalkLog = raw => (Array.isArray(raw) ? raw : []).filter(x => x && typeof x.id === 'string').map(x => ({
  id: x.id,
  at: Number.isFinite(x.at) ? x.at : 0
})).slice(-ASSISTANT_PEER_TALK_LOG_MAX);
const normalizeAssistantPeerTalkDay = raw => {
  const ok = raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.day === 'string';
  const n = v => Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
  return ok ? {
    day: raw.day,
    home: n(raw.home),
    other: n(raw.other)
  } : {
    day: null,
    home: 0,
    other: 0
  };
};
const normalizeAssistantPeerSpecialSeen = raw => Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : [];
const normalizeAssistantPeerDaily = raw => {
  const n = v => Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {
    day: null,
    pair: null,
    seen: 0,
    done: false,
    lastDay: null,
    streak: 0
  };
  return {
    day: typeof raw.day === 'string' ? raw.day : null,
    pair: typeof raw.pair === 'string' && /^[a-z]+-[a-z]+$/.test(raw.pair) ? raw.pair : null,
    seen: n(raw.seen),
    done: raw.done === true,
    lastDay: typeof raw.lastDay === 'string' ? raw.lastDay : null,
    streak: n(raw.streak)
  };
};
const normalizeAssistantPeerChoice = raw => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) if (typeof k === 'string' && Number.isInteger(v) && v >= 0 && v < 3) out[k] = v;
  return out;
};
const normalizeAssistantPeerGift = raw => {
  const ok = raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.day === 'string';
  const pk = v => typeof v === 'string' && /^[a-z]+-[a-z]+$/.test(v) ? v : null;
  return ok ? {
    day: raw.day,
    gift: pk(raw.gift),
    token: pk(raw.token)
  } : {
    day: null,
    gift: null,
    token: null
  };
};
const normalizeAssistantPeerQuarrel = raw => {
  const ok = raw && typeof raw === 'object' && !Array.isArray(raw);
  const p = ok && raw.pending && typeof raw.pending === 'object' && typeof raw.pending.id === 'string' && typeof raw.pending.pair === 'string' && /^[a-z]+-[a-z]+$/.test(raw.pending.pair) ? {
    id: raw.pending.id,
    pair: raw.pending.pair,
    at: Number.isFinite(raw.pending.at) ? raw.pending.at : 0
  } : null;
  return {
    pending: p,
    done: ok && Array.isArray(raw.done) ? [...new Set(raw.done.filter(x => typeof x === 'string'))].slice(0, 100) : []
  };
};
const normalizeAssistantPeerPlay = raw => ({
  pair: raw && typeof raw === 'object' && typeof raw.pair === 'string' && /^[a-z]+-[a-z]+$/.test(raw.pair) ? raw.pair : null
});
const normalizeAssistantPeerAlbum = raw => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) if (/^[a-z]+-[a-z]+$/.test(k) && Array.isArray(v)) out[k] = [...new Set(v.filter(x => typeof x === 'string'))].slice(0, 200);
  return out;
};
const normalizeAssistantPeerGen = raw => {
  const empty = {
    day: null,
    asked: 0,
    talks: []
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.day !== 'string') return empty;
  const ids = typeof ASSISTANT_PEER_CALLS !== 'undefined' ? Object.keys(ASSISTANT_PEER_CALLS) : [];
  const talks = (Array.isArray(raw.talks) ? raw.talks : []).filter(t => t && typeof t.id === 'string' && Array.isArray(t.pair) && t.pair.length === 2 && t.pair.every(id => ids.includes(id)) && t.pair[0] !== t.pair[1] && Array.isArray(t.lines) && t.lines.length >= 2 && t.lines.length <= 4 && t.lines.every(l => l && t.pair.includes(l.who) && ASSISTANT_PEER_GEN_EXPRESSIONS.includes(l.e) && typeof l.t === 'string' && l.t.length > 0 && l.t.length <= 80 && !/[{}]/.test(l.t.replace(/\{c\}|\{name\}/g, '')))).slice(0, 16).map(t => ({
    id: t.id,
    pair: [...t.pair].sort(),
    lv: 1,
    scene: 'any',
    gen: true,
    lines: t.lines.map(l => ({
      who: l.who,
      e: l.e,
      t: l.t
    }))
  }));
  return {
    day: raw.day,
    asked: Number.isFinite(raw.asked) ? Math.max(0, Math.floor(raw.asked)) : 0,
    talks
  };
};
const ASSISTANT_PEER_STORE = {
  state: {
    loaded: false,
    bond: {},
    bondDay: {
      day: null,
      got: {}
    },
    log: [],
    talkDay: {
      day: null,
      home: 0,
      other: 0
    },
    special: [],
    gen: {
      day: null,
      asked: 0,
      talks: []
    },
    daily: {
      day: null,
      pair: null,
      seen: 0,
      done: false,
      lastDay: null,
      streak: 0
    },
    choice: {},
    album: {},
    gift: {
      day: null,
      gift: null,
      token: null
    },
    play: {
      pair: null
    },
    playNote: null,
    lastShownAt: 0,
    quarrel: {
      pending: null,
      done: []
    },
    special2: []
  },
  loading: null,
  listeners: new Set(),
  emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch {}
    }
  },
  set(patch) {
    this.state = {
      ...this.state,
      ...patch
    };
    this.emit();
  },
  load() {
    if (this.state.loaded) return Promise.resolve(this.state);
    if (this.loading) return this.loading;
    this.loading = (async () => {
      const [bond, bondDay, log, talkDay, special, gen, daily, choice, album, gift, play, quarrel, special2] = await Promise.all([storeGet(ASSISTANT_PEER_BOND_STORE_KEY, {}, false), storeGet(ASSISTANT_PEER_BOND_DAY_KEY, null, false), storeGet(ASSISTANT_PEER_TALK_LOG_KEY, [], false), storeGet(ASSISTANT_PEER_TALK_DAY_KEY, null, false), storeGet(ASSISTANT_PEER_SPECIAL_SEEN_KEY, [], false), storeGet(ASSISTANT_PEER_TALK_GEN_KEY, null, false), storeGet(ASSISTANT_PEER_DAILY_KEY, null, false), storeGet(ASSISTANT_PEER_CHOICE_KEY, {}, false), storeGet(ASSISTANT_PEER_ALBUM_KEY, {}, false), storeGet(ASSISTANT_PEER_GIFT_KEY, null, false), storeGet(ASSISTANT_PEER_PLAY_KEY, null, false), storeGet(ASSISTANT_PEER_QUARREL_KEY, null, false), storeGet(ASSISTANT_PEER_SPECIAL2_SEEN_KEY, [], false)].map(p => Promise.resolve(p).catch(() => null)));
      this.set({
        loaded: true,
        bond: normalizeAssistantPeerBond(bond),
        bondDay: normalizeAssistantPeerBondDay(bondDay),
        log: normalizeAssistantPeerTalkLog(log),
        talkDay: normalizeAssistantPeerTalkDay(talkDay),
        special: normalizeAssistantPeerSpecialSeen(special),
        gen: normalizeAssistantPeerGen(gen),
        daily: normalizeAssistantPeerDaily(daily),
        choice: normalizeAssistantPeerChoice(choice),
        album: normalizeAssistantPeerAlbum(album),
        gift: normalizeAssistantPeerGift(gift),
        play: normalizeAssistantPeerPlay(play),
        quarrel: normalizeAssistantPeerQuarrel(quarrel),
        special2: normalizeAssistantPeerSpecialSeen(special2)
      });
      return this.state;
    })();
    return this.loading;
  }
};
const useAssistantPeerState = () => {
  const [st, setSt] = React.useState(ASSISTANT_PEER_STORE.state);
  React.useEffect(() => {
    ASSISTANT_PEER_STORE.listeners.add(setSt);
    ASSISTANT_PEER_STORE.load().then(s => setSt(s)).catch(() => {});
    return () => {
      ASSISTANT_PEER_STORE.listeners.delete(setSt);
    };
  }, []);
  return st;
};
const assistantPeerPoints = (st, a, b) => st && st.bond && st.bond[assistantPeerPairKey(a, b)] || 0;
const assistantPeerLevel = (st, a, b) => assistantPeerLevelOf(assistantPeerPoints(st, a, b));
const assistantPeerGainState = (st, a, b, action, day, opts = null) => {
  const actions = typeof ASSISTANT_PEER_BOND_ACTIONS !== 'undefined' && ASSISTANT_PEER_BOND_ACTIONS || {};
  const act = actions[action];
  if (!act || !a || !b || a === b) return {
    st,
    gained: 0
  };
  const pair = assistantPeerPairKey(a, b);
  const bondDay = st.bondDay && st.bondDay.day === day ? st.bondDay : {
    day,
    got: {}
  };
  const got = {
    ...(bondDay.got[pair] || {})
  };
  const usedAct = got[action] || 0;
  const pairMax = opts && Number.isFinite(opts.cap) ? opts.cap : typeof ASSISTANT_PEER_BOND_DAILY_MAX !== 'undefined' && ASSISTANT_PEER_BOND_DAILY_MAX || 20;
  const mult = opts && Number.isFinite(opts.mult) && !act.uncapped ? opts.mult : 1;
  const amount = Math.round((opts && Number.isFinite(opts.amount) ? Math.min(opts.amount, act.amount) : act.amount) * mult);
  const actMax = Math.round(act.dailyMax * mult);
  const usedCapped = Object.entries(got).filter(([k]) => !(actions[k] && actions[k].uncapped)).reduce((s, [, v]) => s + v, 0);
  const gain = Math.max(0, Math.min(amount, actMax - usedAct, act.uncapped ? Infinity : pairMax - usedCapped));
  if (gain <= 0) return {
    st,
    gained: 0
  };
  got[action] = usedAct + gain;
  const before = st.bond[pair] || 0;
  return {
    st: {
      ...st,
      bond: {
        ...st.bond,
        [pair]: before + gain
      },
      bondDay: {
        day,
        got: {
          ...bondDay.got,
          [pair]: got
        }
      }
    },
    gained: gain,
    pair,
    levelBefore: assistantPeerLevelOf(before),
    levelAfter: assistantPeerLevelOf(before + gain)
  };
};
const assistantPeerSaveBond = () => {
  const st = ASSISTANT_PEER_STORE.state;
  try {
    storeSet(ASSISTANT_PEER_BOND_STORE_KEY, st.bond, false);
    storeSet(ASSISTANT_PEER_BOND_DAY_KEY, st.bondDay, false);
  } catch {}
};
const assistantPeerGain = async (a, b, action, amount = null) => {
  if (!assistantPeerEnabled()) return {
    gained: 0
  };
  await ASSISTANT_PEER_STORE.load();
  if (typeof assistantLifeEnabled === 'function' && assistantLifeEnabled()) {
    try {
      await ASSISTANT_LIFE_STORE.load();
    } catch {}
  }
  const opts = typeof assistantLifeGainOptsNow === 'function' ? assistantLifeGainOptsNow() : null;
  const r = assistantPeerGainState(ASSISTANT_PEER_STORE.state, a, b, action, assistantPeerDayKey(), Number.isFinite(amount) ? {
    ...(opts || {}),
    amount
  } : opts);
  if (r.gained > 0) {
    ASSISTANT_PEER_STORE.set(r.st);
    assistantPeerSaveBond();
  }
  if (r.gained > 0 && r.levelAfter > r.levelBefore && action !== 'gift' && action !== 'token' && action !== 'lifeItem' && assistantPeerLifeOn() && typeof growthFxPeerLevel === 'function') {
    try {
      growthFxPeerLevel({
        pair: [a, b],
        levelBefore: r.levelBefore,
        levelAfter: r.levelAfter
      });
    } catch {}
  }
  return r;
};
const assistantPeerGainStory = ids => {
  const list = [...new Set((ids || []).map(id => String(id || '').split('@')[0]))].filter(id => typeof ASSISTANT_PEER_CALLS !== 'undefined' && ASSISTANT_PEER_CALLS[id]);
  (async () => {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) await assistantPeerGain(list[i], list[j], 'story');
  })();
};
const assistantPeerGainSwitch = (prev, next) => {
  if (prev && next && prev !== next) void assistantPeerGain(prev, next, 'switch');
};
let assistantPeerPlayerBondAdder = null;
const assistantPeerSetPlayerBondAdder = fn => {
  assistantPeerPlayerBondAdder = typeof fn === 'function' ? fn : null;
};
let assistantPeerPlayerCaller = null;
const assistantPeerSetPlayerCaller = fn => {
  assistantPeerPlayerCaller = typeof fn === 'function' ? fn : null;
};
const assistantPeerPlayerCall = who => {
  try {
    const c = assistantPeerPlayerCaller ? assistantPeerPlayerCaller(who) : '';
    return c || 'あなた';
  } catch {
    return 'あなた';
  }
};
const assistantPeerAddPlayerBond = (ids, action, amount = null) => {
  if (!assistantPeerEnabled() || !assistantPeerPlayerBondAdder) return;
  for (const id of [...new Set(ids || [])]) {
    try {
      if (Number.isFinite(amount)) assistantPeerPlayerBondAdder(id, action, amount);else assistantPeerPlayerBondAdder(id, action);
    } catch {}
  }
};
const assistantPeerWhenOk = (when, {
  now = Date.now(),
  today = {},
  streak = 0
} = {}) => {
  if (!when) return true;
  const d = new Date(Number(now) + 9 * 3600000);
  const h = d.getUTCHours(),
    m = d.getUTCMonth() + 1,
    day = d.getUTCDate();
  switch (when) {
    case 'morning':
      return h >= 5 && h <= 10;
    case 'night':
      return h >= 21 || h <= 4;
    case 'winter':
      return m === 12 || m <= 2;
    case 'christmas':
      return m === 12 && day >= 20 && day <= 25;
    case 'newyear':
      return m === 1 && day <= 7;
    case 'battle':
      return (Number(today.battles) || 0) > 0;
    case 'clear':
      return (Number(today.clears) || 0) > 0;
    case 'enhance':
      return (Number(today.enhances) || 0) > 0;
    case 'streak':
      return streak >= 3;
    default:
      return false;
  }
};
const assistantPeerDayBefore = day => new Date(Date.parse(`${day}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
const assistantPeerTodayPairOf = (metIds, day) => {
  const ids = [...new Set(metIds || [])].filter(id => typeof ASSISTANT_PEER_CALLS !== 'undefined' && ASSISTANT_PEER_CALLS[id]).sort();
  const pairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push(`${ids[i]}-${ids[j]}`);
  if (!pairs.length) return null;
  let h = 0;
  for (const ch of String(day)) h = h * 31 + ch.charCodeAt(0) >>> 0;
  return pairs[h % pairs.length];
};
const assistantPeerEnsureDaily = (metIds, now = Date.now()) => {
  if (!assistantPeerEnabled() || assistantPeerLifeOn()) return null;
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey(now);
  if (st.daily.day === day && st.daily.pair) return st.daily;
  const pair = assistantPeerTodayPairOf(metIds, day);
  if (!pair) return null;
  const streak = st.daily.lastDay === assistantPeerDayBefore(day) ? st.daily.streak + 1 : 1;
  const daily = {
    day,
    pair,
    seen: 0,
    done: false,
    lastDay: day,
    streak
  };
  ASSISTANT_PEER_STORE.set({
    daily
  });
  try {
    storeSet(ASSISTANT_PEER_DAILY_KEY, daily, false);
  } catch {}
  if (streak >= 2) {
    const [a, b] = pair.split('-');
    void assistantPeerGain(a, b, 'streak');
  }
  return daily;
};
const assistantPeerDailyProgress = async talk => {
  if (!talk || !Array.isArray(talk.pair) || talk.kind === 'trio' || talk.kind === 'quarrel') return {
    done: false
  };
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey();
  const pair = assistantPeerPairKey(talk.pair[0], talk.pair[1]);
  if (st.daily.day !== day || st.daily.pair !== pair || st.daily.done) return {
    done: false
  };
  const seen = st.daily.seen + 1;
  const done = seen >= ASSISTANT_PEER_DAILY_GOAL;
  const daily = {
    ...st.daily,
    seen,
    done
  };
  ASSISTANT_PEER_STORE.set({
    daily
  });
  try {
    storeSet(ASSISTANT_PEER_DAILY_KEY, daily, false);
  } catch {}
  if (done) {
    await assistantPeerGain(talk.pair[0], talk.pair[1], 'daily');
    assistantPeerAddPlayerBond(talk.pair, 'peerDaily');
  }
  return {
    done,
    seen
  };
};
const assistantPeerAlbumAdd = talk => {
  if (!talk || talk.gen) return;
  const st = ASSISTANT_PEER_STORE.state;
  const album = {
    ...st.album
  };
  let changed = false;
  for (const [a, b] of assistantPeerPairsOf(talk)) {
    const pair = assistantPeerPairKey(a, b);
    const list = album[pair] || [];
    if (list.includes(talk.id)) continue;
    album[pair] = [...list, talk.id];
    changed = true;
  }
  if (!changed) return;
  ASSISTANT_PEER_STORE.set({
    album
  });
  try {
    storeSet(ASSISTANT_PEER_ALBUM_KEY, album, false);
  } catch {}
};
const assistantPeerSaveChoice = (talkId, index) => {
  const choice = {
    ...ASSISTANT_PEER_STORE.state.choice,
    [talkId]: index
  };
  ASSISTANT_PEER_STORE.set({
    choice
  });
  try {
    storeSet(ASSISTANT_PEER_CHOICE_KEY, choice, false);
  } catch {}
};
const assistantPeerReactionTalk = (kind, pair) => {
  const R = typeof ASSISTANT_PEER_REACTIONS !== 'undefined' ? ASSISTANT_PEER_REACTIONS : {};
  const [a, b] = pair;
  const RW = assistantPeerLifeOn() && typeof ASSISTANT_PEER_REACTION_REWRITES !== 'undefined' ? ASSISTANT_PEER_REACTION_REWRITES : {};
  const pickR = who => RW[who] && RW[who][kind] || R[who] && R[who][kind] || null;
  const line = who => pickR(who) ? {
    who,
    e: pickR(who).e,
    t: pickR(who).t
  } : null;
  const lines = [line(a), line(b)].filter(Boolean);
  return lines.length === 2 ? {
    id: `react-${kind}-${assistantPeerPairKey(a, b)}`,
    pair: [a, b],
    lv: 1,
    scene: 'any',
    reaction: kind,
    lines
  } : null;
};
const assistantPeerItemUsedToday = (st, kind, now = Date.now()) => {
  const g = st.gift;
  return !!(g && g.day === assistantPeerDayKey(now) && g[kind]);
};
const assistantPeerUseItem = async (kind, pair) => {
  const lifeGifts = assistantPeerLifeOn() && typeof assistantLifeGiftOf === 'function';
  const old = kind === 'gift' || kind === 'token';
  if (!assistantPeerEnabled() || !Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]) return null;
  if (!old && !(lifeGifts && assistantLifeGiftOf(kind))) return null;
  await ASSISTANT_PEER_STORE.load();
  if (lifeGifts) {
    await ASSISTANT_LIFE_GIFT_STORE.load();
    if (assistantLifeGiftReason(kind, ASSISTANT_PEER_STORE.state, 1)) return null;
  } else if (assistantPeerItemUsedToday(ASSISTANT_PEER_STORE.state, kind)) return null;
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey();
  if (old) {
    const g = st.gift && st.gift.day === day ? st.gift : {
      day,
      gift: null,
      token: null
    };
    const next = {
      ...g,
      [kind]: assistantPeerPairKey(pair[0], pair[1])
    };
    ASSISTANT_PEER_STORE.set({
      gift: next
    });
    try {
      storeSet(ASSISTANT_PEER_GIFT_KEY, next, false);
    } catch {}
  }
  const pointsBefore = assistantPeerPoints(ASSISTANT_PEER_STORE.state, pair[0], pair[1]);
  let r,
    playerGains,
    likes = null,
    bondBefore = [],
    bondAfter = [];
  if (lifeGifts) {
    const amt = assistantLifeGiftAmounts(kind, pair);
    likes = amt.likes;
    r = await assistantPeerGain(pair[0], pair[1], 'lifeItem', amt.peer);
    playerGains = amt.player;
    const bondPts = () => pair.map(id => typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null);
    bondBefore = bondPts();
    pair.forEach((id, i) => {
      if (assistantPeerPlayerBondAdder) {
        try {
          assistantPeerPlayerBondAdder(id, 'lifeGift', amt.player[i]);
        } catch {}
      }
    });
    bondAfter = bondPts();
    await assistantLifeGiftRecord(kind, pair);
  } else {
    r = await assistantPeerGain(pair[0], pair[1], kind);
    assistantPeerAddPlayerBond(pair, kind === 'gift' ? 'peerGift' : 'peerToken');
    const pa = typeof ASSISTANT_BOND_ACTIONS !== 'undefined' && ASSISTANT_BOND_ACTIONS[kind === 'gift' ? 'peerGift' : 'peerToken'];
    playerGains = [pa ? pa.amount : 0, pa ? pa.amount : 0];
  }
  const quickLive = typeof document !== 'undefined' && !!document.querySelector('[data-life-quick-run="live"]');
  if (assistantPeerLifeOn() && quickLive && lifeGifts && typeof growthFxPush === 'function') {
    const after = pointsBefore + (r && r.gained || 0);
    try {
      if (after > pointsBefore) growthFxPush({
        tier: 'small',
        kind: 'friend',
        who: assistantPeerPairKey(pair[0], pair[1]),
        name: pair.map(id => (assistantById(id) || {}).name || id).join('・'),
        gain: after - pointsBefore,
        pctFrom: typeof growthFxPeerPct === 'function' ? growthFxPeerPct(pointsBefore) : 0,
        pctTo: typeof growthFxPeerPct === 'function' ? growthFxPeerPct(after) : 100
      });
      if (typeof growthFxPeerLevel === 'function') growthFxPeerLevel({
        pair: [...pair],
        levelBefore: assistantPeerLevelOf(pointsBefore),
        levelAfter: assistantPeerLevelOf(after)
      });
      pair.forEach((id, i) => {
        if (typeof growthFxAssistantBond === 'function' && Number.isFinite(bondBefore[i]) && Number.isFinite(bondAfter[i])) growthFxAssistantBond(id, bondBefore[i], bondAfter[i]);
      });
    } catch {}
  } else if (assistantPeerLifeOn() && typeof growthFxPeerItem === 'function') {
    const after = pointsBefore + (r && r.gained || 0);
    const reaction = likes ? likes.includes('like') && !likes.includes('bad') ? 'like' : likes.includes('bad') && !likes.includes('like') ? 'dislike' : null : null;
    const itemId = lifeGifts ? assistantLifeGiftOf(kind).itemId : ASSISTANT_PEER_ITEM_IDS[kind];
    try {
      growthFxPeerItem({
        pair: [...pair],
        itemId,
        pointsBefore,
        pointsAfter: after,
        levelBefore: assistantPeerLevelOf(pointsBefore),
        levelAfter: assistantPeerLevelOf(after),
        reaction,
        playerGain: Math.max(...playerGains),
        playerGains,
        likes
      });
    } catch {}
  }
  if (typeof assistantLifeNote === 'function') void assistantLifeNote('gift', {
    pair: assistantPeerPairKey(pair[0], pair[1])
  });
  if (typeof assistantLifeAddPlay === 'function') void assistantLifeAddPlay('peer');
  const mend = typeof assistantLifeRelOnGift === 'function' ? await assistantLifeRelOnGift(kind, pair) : null;
  return mend || (lifeGifts ? assistantLifeGiftTalk(kind, pair) : assistantPeerReactionTalk(kind, pair));
};
const assistantPeerSetPlayPair = pair => {
  const play = {
    pair: Array.isArray(pair) && pair.length === 2 ? assistantPeerPairKey(pair[0], pair[1]) : null
  };
  ASSISTANT_PEER_STORE.set({
    play
  });
  try {
    storeSet(ASSISTANT_PEER_PLAY_KEY, play, false);
  } catch {}
};
const assistantPeerOnPlay = async kind => {
  if (!assistantPeerEnabled()) return;
  if (typeof assistantLifeAddPlay === 'function') void assistantLifeAddPlay(kind);
  await ASSISTANT_PEER_STORE.load();
  const pk = ASSISTANT_PEER_STORE.state.play && ASSISTANT_PEER_STORE.state.play.pair;
  if (!pk) return;
  const pair = pk.split('-');
  const r = await assistantPeerGain(pair[0], pair[1], 'play');
  assistantPeerAddPlayerBond(pair, 'peerPlay');
  if (r && r.gained > 0) ASSISTANT_PEER_STORE.set({
    playNote: {
      pair,
      kind
    }
  });
};
const assistantPeerPickTalk = (st, {
  scene,
  metIds,
  selectedId,
  now = Date.now(),
  rand = Math.random,
  today = {}
}) => {
  const met = new Set(metIds || []);
  const whenCtx = {
    now,
    today,
    streak: st.daily && st.daily.streak || 0
  };
  const ok = t => t && assistantPeerMembers(t).length >= 2 && assistantPeerMembers(t).every(id => met.has(id)) && assistantPeerWhenOk(t.when, whenCtx);
  const all = assistantPeerTalkList().filter(ok);
  const extra = assistantPeerExtraTalks();
  const lvOf = t => assistantPeerLevel(st, t.pair[0], t.pair[1]);
  const quarrel = st.quarrel || {
    pending: null,
    done: []
  };
  const lifeOn = assistantPeerLifeOn();
  const lifeGroups = lifeOn && typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state.life && ASSISTANT_LIFE_STORE.state.life.groups || [];
  const together = ms => lifeGroups.some(g => ms.every(id => g.ids.includes(id)));
  if (scene === 'home') {
    if (quarrel.pending && now - (quarrel.pending.at || 0) >= ASSISTANT_PEER_TALK_GAP_MS && (!lifeOn || together(String(quarrel.pending.pair || '').split('-')))) {
      const mk = extra.quarrels.find(t => t.kind === 'makeup' && t.quarrelId === quarrel.pending.id);
      if (mk && ok(mk)) return {
        talk: mk,
        special: false
      };
    }
    const sp = all.find(t => t.special && (t.lv || 5) < 10 && lvOf(t) >= 5 && !st.special.includes(assistantPeerPairKey(t.pair[0], t.pair[1])));
    if (sp) return {
      talk: sp,
      special: true
    };
    const sp2 = all.find(t => t.special && (t.lv || 5) >= 10 && lvOf(t) >= t.lv && (st.special2 || []).indexOf(assistantPeerPairKey(t.pair[0], t.pair[1])) < 0);
    if (sp2) return {
      talk: sp2,
      special: true
    };
  }
  const day = assistantPeerDayKey(now);
  const td = st.talkDay.day === day ? st.talkDay : {
    day,
    home: 0,
    other: 0
  };
  const isHome = scene === 'home';
  if (isHome ? td.home >= ASSISTANT_PEER_TALK_HOME_MAX : td.other >= ASSISTANT_PEER_TALK_OTHER_MAX) return null;
  if (now - (st.lastShownAt || 0) < ASSISTANT_PEER_TALK_GAP_MS) return null;
  if (rand() >= (isHome ? ASSISTANT_PEER_TALK_RATE.home : ASSISTANT_PEER_TALK_RATE.other)) return null;
  if (isHome && st.gen && st.gen.day === day) {
    const seen = st.log.map(x => x.id);
    const gen = st.gen.talks.filter(t => ok(t) && !seen.includes(t.id));
    if (gen.length && rand() < ASSISTANT_PEER_GEN_RATE) {
      const mine = gen.filter(t => t.pair.includes(selectedId));
      return {
        talk: (mine.length ? mine : gen)[0],
        special: false
      };
    }
  }
  if (lifeOn && isHome && typeof assistantLifePickHomeTalk === 'function' && rand() < 0.75) {
    const t = assistantLifePickHomeTalk(st, {
      selectedId,
      metIds,
      rand
    });
    if (t) return {
      talk: t,
      special: false
    };
  }
  const trioLv = typeof ASSISTANT_PEER_TRIO_LV !== 'undefined' ? ASSISTANT_PEER_TRIO_LV : 2;
  const qLv = typeof ASSISTANT_PEER_QUARREL_LV !== 'undefined' ? ASSISTANT_PEER_QUARREL_LV : {
    min: 2,
    max: 3
  };
  const pairLvs = t => assistantPeerPairsOf(t).map(([a, b]) => assistantPeerLevel(st, a, b));
  const fits = t => {
    if (t.special) return false;
    if (lifeOn && (t.similar || t.kind === 'quarrel')) return false;
    if (t.kind === 'trio') return pairLvs(t).every(lv => lv >= trioLv);
    if (t.kind === 'makeup') return false;
    if (t.kind === 'quarrel') {
      const lv = lvOf(t);
      return isHome && lv >= qLv.min && lv <= qLv.max && !quarrel.pending && !quarrel.done.includes(t.id) && !(typeof assistantLifeRelCooling === 'function' && assistantLifeRelCooling(assistantPeerPairKey(t.pair[0], t.pair[1])));
    }
    return lvOf(t) >= (t.lv || 1);
  };
  const cand = [...all, ...extra.events.filter(ok), ...extra.quarrels.filter(ok), ...extra.trios.filter(ok)];
  let pool = isHome ? cand.filter(t => fits(t) && (t.scene === 'any' || t.scene === 'home')) : cand.filter(t => fits(t) && t.scene === scene);
  if (!pool.length && !isHome) pool = cand.filter(t => fits(t) && t.scene === 'any');
  if (!pool.length) return null;
  const recent = st.log.map(x => x.id);
  const fresh = pool.filter(t => !recent.includes(t.id));
  if (fresh.length) pool = fresh;else pool = [...pool].sort((x, y) => recent.indexOf(x.id) - recent.indexOf(y.id)).slice(0, Math.max(1, Math.ceil(pool.length / 3)));
  const dailyPair = !assistantPeerLifeOn() && st.daily && st.daily.day === day && !st.daily.done ? st.daily.pair : null;
  const evBoost = typeof ASSISTANT_PEER_EVENT_BOOST_LV !== 'undefined' ? ASSISTANT_PEER_EVENT_BOOST_LV : 6;
  const trioBoost = typeof ASSISTANT_PEER_TRIO_BOOST_LV !== 'undefined' ? ASSISTANT_PEER_TRIO_BOOST_LV : 7;
  const weight = t => {
    const lvs = pairLvs(t);
    const lv = Math.min(...lvs);
    const base = (assistantPeerMembers(t).includes(selectedId) ? 3 : 1) * (1 + 0.5 * (lv - 1));
    if (t.kind === 'trio') return base * (lvs.some(x => x >= trioBoost) ? 6 : 1) * (together(assistantPeerMembers(t)) ? 6 : 1);
    const pk = assistantPeerPairKey(t.pair[0], t.pair[1]);
    return base * (dailyPair && pk === dailyPair ? 4 : 1) * (t.when ? 6 : 1) * (together(t.pair) ? 6 : 1) * (t.kind === 'event' && lv >= evBoost ? 3 : 1) * (t.kind === 'quarrel' ? 0.5 : 1);
  };
  const sum = pool.reduce((s, t) => s + weight(t), 0);
  let r = rand() * sum;
  for (const t of pool) {
    r -= weight(t);
    if (r <= 0) return {
      talk: t,
      special: false
    };
  }
  return {
    talk: pool[pool.length - 1],
    special: false
  };
};
const assistantPeerMarkShown = (talk, {
  scene,
  special,
  now = Date.now()
}) => {
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey(now);
  const td = st.talkDay.day === day ? {
    ...st.talkDay
  } : {
    day,
    home: 0,
    other: 0
  };
  if (!special && talk.kind !== 'makeup') {
    if (scene === 'home') td.home += 1;else td.other += 1;
  }
  const log = [...st.log.filter(x => x.id !== talk.id), {
    id: talk.id,
    at: now
  }].slice(-ASSISTANT_PEER_TALK_LOG_MAX);
  const patch = {
    talkDay: td,
    log,
    lastShownAt: now
  };
  try {
    storeSet(ASSISTANT_PEER_TALK_DAY_KEY, td, false);
    storeSet(ASSISTANT_PEER_TALK_LOG_KEY, log, false);
  } catch {}
  if (special && Array.isArray(talk.pair)) {
    const pair = assistantPeerPairKey(talk.pair[0], talk.pair[1]);
    const lv10 = (talk.lv || 5) >= 10;
    const list = lv10 ? st.special2 || [] : st.special;
    if (!list.includes(pair)) {
      const next = [...list, pair];
      patch[lv10 ? 'special2' : 'special'] = next;
      try {
        storeSet(lv10 ? ASSISTANT_PEER_SPECIAL2_SEEN_KEY : ASSISTANT_PEER_SPECIAL_SEEN_KEY, next, false);
      } catch {}
    }
  }
  if (talk.kind === 'quarrel') {
    const q = st.quarrel || {
      pending: null,
      done: []
    };
    const quarrel = {
      pending: {
        id: talk.id,
        pair: assistantPeerPairKey(talk.pair[0], talk.pair[1]),
        at: now
      },
      done: [...new Set([...q.done, talk.id])]
    };
    patch.quarrel = quarrel;
    try {
      storeSet(ASSISTANT_PEER_QUARREL_KEY, quarrel, false);
    } catch {}
    if (typeof assistantLifeDiaryAdd === 'function') {
      try {
        const cause = typeof assistantLifeRelCauseOf === 'function' ? assistantLifeRelCauseOf(talk.id) : null;
        void assistantLifeDiaryAdd(`💢 ${talk.pair.map(assistantLifeName).join('・')}が喧嘩${cause ? `(${cause})` : ''}`, [...talk.pair], {
          kind: 'quarrel',
          now,
          tid: talk.id
        });
      } catch {}
    }
  }
  ASSISTANT_PEER_STORE.set(patch);
  if (typeof assistantLifeAddPlay === 'function') void assistantLifeAddPlay('peer', now);
  if (typeof assistantLifeMarkSeen === 'function') assistantLifeMarkSeen(talk, now);
  if (talk.kind === 'quarrel' && typeof assistantLifeNote === 'function') void assistantLifeNote('quarrel', {
    pair: assistantPeerPairKey(talk.pair[0], talk.pair[1]),
    now
  });
};
const assistantPeerMakeupDone = talk => {
  const q = ASSISTANT_PEER_STORE.state.quarrel || {
    pending: null,
    done: []
  };
  if (!q.pending || q.pending.id !== talk.quarrelId) return false;
  const quarrel = {
    pending: null,
    done: q.done
  };
  ASSISTANT_PEER_STORE.set({
    quarrel
  });
  try {
    storeSet(ASSISTANT_PEER_QUARREL_KEY, quarrel, false);
  } catch {}
  if (typeof assistantLifeNote === 'function' && Array.isArray(talk.pair)) void assistantLifeNote('makeup', {
    pair: assistantPeerPairKey(talk.pair[0], talk.pair[1])
  });
  if (typeof assistantLifeRelOnMakeup === 'function') {
    try {
      assistantLifeRelOnMakeup(talk);
    } catch {}
  }
  return true;
};
const assistantPeerLineText = (line, talk) => {
  const members = talk && talk.anyTrio && Array.isArray(talk.pair) ? talk.pair : assistantPeerMembers(talk);
  const partner = members.find(id => id !== line.who) || members[0];
  const callOf = to => typeof assistantPeerCall === 'function' ? assistantPeerCall(line.who, to) : to;
  const raw0 = String(line.t || '');
  const raw = talk && talk.gen ? raw0.replace(/ブリーダー(さん)?(?!Lv|P|ランク|ポイント|レベル|経験|の教え|アイコン)/g, '{name}') : raw0;
  const text = raw.replace(/\{c:([a-z]+)\}/g, (m, id) => callOf(id)).replace(/\{c\}/g, callOf(partner)).replace(/\{name\}/g, () => assistantPeerPlayerCall(line.who));
  return text.includes('{') && typeof assistantLifeFillHoles === 'function' ? assistantLifeFillHoles(text, talk) : text;
};
function AssistantPeerTalk({
  scene,
  metIds,
  selectedId,
  replay = null,
  onReplayEnd = null,
  today = null
}) {
  const [peerFolded, setPeerFolded] = useBubbleCollapse(scene ? `peer:${scene}` : null);
  const st = useAssistantPeerState();
  const auto = useAssistantPeerAuto();
  const [cur, setCur] = React.useState(null);
  const [homeOpenedId, setHomeOpenedId] = React.useState(null);
  const homeV2Now = typeof homeV2At === 'function' ? homeV2At() : true;
  const homeWaiting = homeV2Now && scene === 'home' && !!cur && !cur.replay && homeOpenedId !== cur.talk.id;
  React.useEffect(() => {
    if (!!ASSISTANT_PEER_STORE.state.homeWaiting !== homeWaiting) ASSISTANT_PEER_STORE.set({
      homeWaiting
    });
  }, [homeWaiting]);
  React.useEffect(() => () => {
    if (ASSISTANT_PEER_STORE.state.homeWaiting) ASSISTANT_PEER_STORE.set({
      homeWaiting: false
    });
  }, []);
  const homeOpenRef = React.useRef(st.homeOpenAt || 0);
  React.useEffect(() => {
    const at = st.homeOpenAt || 0;
    if (at === homeOpenRef.current) return;
    homeOpenRef.current = at;
    if (cur && !cur.replay) {
      setHomeOpenedId(cur.talk.id);
      setPeerFolded(false);
    }
  }, [st.homeOpenAt]);
  const [homeBox, setHomeBox] = React.useState(null);
  const homeShown = homeV2Now && scene === 'home' && !!cur && !homeWaiting && !(peerFolded && !cur.replay);
  React.useEffect(() => {
    if (!homeShown || typeof document === 'undefined') {
      setHomeBox(null);
      return undefined;
    }
    const measure = () => {
      const face = document.querySelector('main.mh-home-scene .mh-home-assistant-fold, main.mh-home-scene .mh-home-assistant');
      const dock = document.querySelector('main.mh-home-scene .mh-home-dock');
      const band = document.querySelector('main.mh-home-scene .mh-home-band');
      if (!face || !dock) {
        setHomeBox(null);
        return;
      }
      const f = face.getBoundingClientRect(),
        d = dock.getBoundingClientRect(),
        b = band ? band.getBoundingClientRect() : null;
      const W = window.innerWidth,
        low = W > window.innerHeight && window.innerHeight < 600;
      const left = Math.round(low ? Math.max(f.right, b ? b.right : 0) + 8 : Math.max(8, f.left));
      const top = Math.round(low ? b ? b.top : f.top : f.bottom + 6);
      const width = Math.round(Math.min(448, W - left - 8));
      const maxH = Math.round(d.top - top - 6);
      if (width < 240 || maxH < 120) {
        setHomeBox(null);
        return;
      }
      setHomeBox(p => p && p.left === left && p.top === top && p.width === width && p.maxH === maxH ? p : {
        left,
        top,
        width,
        maxH
      });
    };
    measure();
    const t = setInterval(measure, 800);
    window.addEventListener('resize', measure);
    return () => {
      clearInterval(t);
      window.removeEventListener('resize', measure);
    };
  }, [homeShown]);
  const talkingNow = !!cur && !homeWaiting;
  React.useEffect(() => {
    if (ASSISTANT_PEER_STORE.state.talking !== talkingNow) ASSISTANT_PEER_STORE.set({
      talking: talkingNow
    });
  }, [talkingNow]);
  const decidedRef = React.useRef('');
  const metKey = (metIds || []).join(',');
  React.useEffect(() => {
    if (replay) {
      setCur({
        talk: replay,
        special: !!replay.special,
        step: 0,
        phase: 'lines',
        pick: null,
        replay: true
      });
      return;
    }
    if (!assistantPeerEnabled() || !st.loaded || !scene) return;
    assistantPeerEnsureDaily(metIds);
    const key = `${scene}:${selectedId}`;
    if (decidedRef.current === key) return;
    decidedRef.current = key;
    const picked = assistantPeerPickTalk(ASSISTANT_PEER_STORE.state, {
      scene,
      metIds,
      selectedId,
      today: today || {}
    });
    if (!picked) return;
    assistantPeerMarkShown(picked.talk, {
      scene,
      special: picked.special
    });
    setCur({
      talk: picked.talk,
      special: picked.special,
      step: 0,
      phase: 'lines',
      pick: null
    });
  }, [scene, selectedId, st.loaded, replay, metKey]);
  React.useEffect(() => {
    if (!scene || !st.playNote || cur) return;
    const talk = assistantPeerReactionTalk('play', st.playNote.pair);
    ASSISTANT_PEER_STORE.set({
      playNote: null
    });
    if (talk) setCur({
      talk,
      special: false,
      step: 0,
      phase: 'lines',
      pick: null,
      replay: true,
      reaction: true
    });
  }, [scene, st.playNote]);
  React.useEffect(() => {
    decidedRef.current = decidedRef.current.startsWith(`${scene}:`) ? decidedRef.current : '';
    setCur(c => c && !c.replay ? null : c);
  }, [scene]);
  const [toast, setToast0] = React.useState(null);
  const setToast = React.useCallback(t => {
    if (t && t.kind === 'level' && assistantPeerLifeOn() && typeof growthFxPeerLevel === 'function') return;
    setToast0(t);
  }, []);
  const finish = React.useCallback(async c => {
    setCur(null);
    if (c.replay) {
      if ((!c.reaction || replay) && typeof onReplayEnd === 'function') onReplayEnd();
      return;
    }
    const t = c.talk;
    assistantPeerAlbumAdd(t);
    if (t.kind === 'trio') {
      let up = null;
      for (const [a, b] of assistantPeerPairsOf(t)) {
        const r = await assistantPeerGain(a, b, 'talk');
        if (!up && r && r.gained > 0 && r.levelAfter > r.levelBefore) up = {
          kind: 'level',
          pair: [a, b],
          level: r.levelAfter
        };
      }
      assistantPeerAddPlayerBond(t.trio, 'peerTrio');
      if (up) setToast(up);
      return;
    }
    if (t.kind === 'quarrel') return;
    let r = null;
    if (t.kind === 'makeup') {
      if (!assistantPeerMakeupDone(t)) return;
      r = await assistantPeerGain(t.pair[0], t.pair[1], 'makeup');
      assistantPeerAddPlayerBond(t.pair, 'peerMakeup');
      setToast({
        kind: 'makeup',
        pair: t.pair
      });
      return;
    }
    if (t.kind === 'event') {
      r = await assistantPeerGain(t.pair[0], t.pair[1], 'event');
      assistantPeerAddPlayerBond(t.pair, 'peerEvent');
    } else {
      r = await assistantPeerGain(t.pair[0], t.pair[1], 'talk');
      assistantPeerAddPlayerBond(t.pair, 'peerTalk');
    }
    const d = await assistantPeerDailyProgress(t);
    if (d.done) setToast({
      kind: 'daily',
      pair: t.pair
    });else if (r && r.gained > 0 && r.levelAfter > r.levelBefore) setToast({
      kind: 'level',
      pair: t.pair,
      level: r.levelAfter
    });
  }, [onReplayEnd, replay]);
  const choose = index => {
    const c = cur;
    if (!c || c.phase !== 'choice') return;
    if (!c.replay) {
      assistantPeerSaveChoice(c.talk.id, index);
      if (c.talk.kind !== 'event') {
        void assistantPeerGain(c.talk.pair[0], c.talk.pair[1], 'choice');
        assistantPeerAddPlayerBond(c.talk.pair, 'peerChoice');
      }
    }
    setCur({
      ...c,
      phase: 'reply',
      pick: index,
      step: 0
    });
  };
  const linesOf = c => c.phase === 'reply' ? c.talk.choice[c.pick].reply : c.talk.lines;
  const advance = React.useCallback(c => {
    if (!c) return;
    const list = linesOf(c);
    if (c.phase === 'choice') return;
    if (c.step + 1 < list.length) {
      setCur(x => x && {
        ...x,
        step: x.step + 1
      });
      return;
    }
    if (c.phase === 'lines' && Array.isArray(c.talk.choice) && c.talk.choice.length) {
      setCur(x => x && {
        ...x,
        phase: 'choice'
      });
      return;
    }
    finish(c);
  }, [finish]);
  const stopRef = React.useRef(st.stopTalkAt || 0);
  React.useEffect(() => {
    const at = st.stopTalkAt || 0;
    if (at === stopRef.current) return;
    stopRef.current = at;
    if (cur) finish(cur);
  }, [st.stopTalkAt]);
  React.useEffect(() => {
    if (!cur || cur.phase === 'choice' || !auto.on) return undefined;
    const t = setTimeout(() => advance(cur), ASSISTANT_PEER_LINE_MS + (cur.special ? 1200 : 0));
    return () => clearTimeout(t);
  }, [cur, advance, auto.on]);
  React.useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  const wrap = (children, attrs = {}) => homeBox && homeShown ? React.createElement("div", _extends({
    "data-assistant-peer-home-box": true,
    className: "fixed pointer-events-none",
    style: {
      zIndex: 8500,
      left: homeBox.left,
      top: homeBox.top,
      width: homeBox.width
    }
  }, attrs), React.createElement("div", {
    className: "pointer-events-auto w-full",
    style: {
      maxHeight: homeBox.maxH,
      overflowY: 'auto',
      overscrollBehavior: 'contain'
    }
  }, children)) : React.createElement("div", _extends({
    className: "fixed inset-x-0 flex justify-center px-2 pointer-events-none",
    style: {
      zIndex: typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state.open ? 9150 : 8500,
      bottom: 'calc(5.5rem + env(safe-area-inset-bottom))'
    }
  }, attrs), React.createElement("div", {
    className: "pointer-events-auto w-full max-w-md"
  }, children));
  if (!cur) {
    if (!toast) return null;
    const [a, b] = toast.pair.map(id => assistantById(id));
    const stage = (typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : []).find(s => s.level === toast.level);
    return wrap(React.createElement("div", {
      "data-assistant-peer-toast": toast.kind,
      className: "mx-auto w-fit rounded-full border border-pink-300/60 bg-slate-950/90 px-4 py-1.5 text-[11px] font-black text-pink-200 shadow-xl"
    }, toast.kind === 'daily' ? `今日のペア達成！ ${a.name}と${b.name}がもっと仲良くなりました` : toast.kind === 'makeup' ? `${a.name}と${b.name}が仲直りしました` : assistantPeerLifeOn() ? `${a.name}と${b.name}の友情Lvが ${toast.level}${stage ? `「${assistantPeerStageName(stage)}」` : ''}になりました` : `${a.name}と${b.name}の仲良し度が Lv${toast.level}${stage ? `「${stage.name}」` : ''}になりました`));
  }
  if (homeWaiting) return null;
  if (peerFolded && !cur.replay) {
    return wrap(React.createElement("div", {
      "data-assistant-peer-folded": true,
      className: "flex justify-end"
    }, React.createElement(BubbleFoldButton, {
      open: false,
      onToggle: () => setPeerFolded(false),
      "data-assistant-peer-fold": ""
    })));
  }
  const {
    talk
  } = cur;
  const list = linesOf(cur);
  const line = cur.phase === 'choice' ? talk.lines[talk.lines.length - 1] : list[cur.step];
  const isTrio = talk.kind === 'trio';
  const left = assistantById(talk.lines[0].who);
  const rightId = isTrio ? null : talk.pair.find(id => id !== left.id);
  const right = rightId ? assistantById(rightId) : null;
  const speaker = assistantById(line.who);
  const pairKey = isTrio ? null : assistantPeerPairKey(talk.pair[0], talk.pair[1]);
  const daily = pairKey && talk.kind !== 'quarrel' && st.daily && st.daily.day === assistantPeerDayKey() && st.daily.pair === pairKey ? st.daily : null;
  const face = (who, size = 44) => {
    const speaking = who.id === line.who;
    return React.createElement("div", {
      className: `shrink-0 transition-all duration-200 ${speaking ? 'opacity-100 scale-100' : 'opacity-50 scale-90'}`,
      "data-assistant-peer-face": who.id
    }, React.createElement(AssistantFace, {
      who: who,
      size: size,
      accent: who.accent,
      expression: speaking ? line.e : 'normal'
    }));
  };
  const names = assistantPeerMembers(talk).map(id => assistantById(id).name);
  const chip = talk.kind === 'event' ? `ミニイベント「${talk.title || ''}」` : talk.kind === 'trio' ? `${names.join('・')}の掛け合い` : talk.kind === 'quarrel' ? 'ちょっと言い合い中…' : talk.kind === 'makeup' ? `${names.join('と')}の仲直り` : null;
  const total = talk.lines.length + (cur.phase === 'reply' ? list.length : 0);
  const pos = cur.phase === 'reply' ? talk.lines.length + cur.step + 1 : cur.phase === 'choice' ? talk.lines.length : cur.step + 1;
  return wrap(React.createElement("div", {
    "data-assistant-peer-talk": talk.id,
    "data-assistant-peer-step": cur.step,
    "data-assistant-peer-phase": cur.phase,
    role: "button",
    tabIndex: 0,
    onClick: () => advance(cur),
    onKeyDown: ev => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        advance(cur);
      }
    },
    className: "relative rounded-2xl border-2 bg-slate-950/92 px-2 py-2 shadow-2xl cursor-pointer select-none",
    style: {
      borderColor: speaker.accent || '#f472b6',
      backgroundColor: '#020617'
    }
  }, cur.special && React.createElement("p", {
    "data-assistant-peer-special": true,
    className: "mb-1 text-center text-[10px] font-black tracking-wider text-amber-200"
  }, "✦ ", names.join('と'), "の特別なお話", (talk.lv || 5) >= 10 ? '・その2' : '', " ✦"), chip && React.createElement("p", {
    "data-assistant-peer-kind": talk.kind,
    className: "mb-1 text-center text-[10px] font-black tracking-wider text-sky-200"
  }, chip), daily && !cur.replay && React.createElement("p", {
    "data-assistant-peer-daily-chip": true,
    className: "mb-1 w-fit rounded-full bg-amber-400/15 px-2 py-0.5 text-[9px] font-black text-amber-200"
  }, "今日のペア ", daily.done ? '達成！' : `${Math.min(daily.seen + 1, ASSISTANT_PEER_DAILY_GOAL)}/${ASSISTANT_PEER_DAILY_GOAL}`), React.createElement("div", {
    className: "flex items-center gap-2"
  }, isTrio ? React.createElement("div", {
    "data-assistant-peer-trio": true,
    className: "flex shrink-0 -space-x-2"
  }, talk.trio.map(id => React.createElement(React.Fragment, {
    key: id
  }, face(assistantById(id), 38)))) : face(left), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[10px] font-black leading-none",
    style: {
      color: speaker.accent || '#f472b6'
    }
  }, speaker.name), React.createElement("p", {
    "data-assistant-peer-line": true,
    className: "mt-1 text-[12px] font-bold leading-snug text-white"
  }, helpWrap(assistantPeerLineText(line, talk)))), right && face(right)), cur.phase === 'choice' && React.createElement("div", {
    "data-assistant-peer-choices": true,
    className: "mt-2 grid gap-1.5"
  }, talk.choice.map((o, i) => React.createElement("button", {
    key: i,
    type: "button",
    "data-assistant-peer-choice": i,
    onClick: ev => {
      ev.stopPropagation();
      choose(i);
    },
    className: "min-h-[40px] rounded-xl border border-pink-300/50 bg-[#2a1030] px-3 py-1.5 text-left text-[12px] font-black text-pink-100 active:scale-[.98]"
  }, o.label))), React.createElement("div", {
    className: "mt-1 flex items-center justify-between"
  }, React.createElement("span", {
    className: "text-[9px] font-bold text-slate-500"
  }, cur.phase === 'choice' ? '返事をえらんでね' : `${pos}/${total}・タップで次へ`), React.createElement("span", {
    className: "flex shrink-0 items-center gap-1.5"
  }, scene && !cur.replay && React.createElement(BubbleFoldButton, {
    open: true,
    onToggle: () => setPeerFolded(true),
    size: "sm",
    "data-assistant-peer-fold": ""
  }), React.createElement("button", {
    type: "button",
    "data-assistant-peer-close": true,
    onClick: ev => {
      ev.stopPropagation();
      finish(cur);
    },
    className: "min-h-[28px] shrink-0 whitespace-nowrap rounded-full border border-slate-600 px-2.5 text-[11px] font-black text-slate-300 active:scale-95"
  }, "閉じる")))));
}
const ASSISTANT_PEER_PHOTO_W = 400,
  ASSISTANT_PEER_PHOTO_H = 300;
function AssistantPeerPhoto({
  pair,
  photo,
  open
}) {
  const [a, b] = pair.map(id => assistantById(id));
  const srcs = open ? [assistantFullImage(a, photo.e[0]), assistantFullImage(b, photo.e[1])] : [];
  const canFit = typeof assistantLifeStandBox === 'function' && typeof assistantLifeStandRule === 'function' && typeof assistantLifeStandFace === 'function';
  const [boxes, setBoxes] = React.useState(() => srcs.map(s => canFit && typeof ASSISTANT_LIFE_STAND_BOX !== 'undefined' ? ASSISTANT_LIFE_STAND_BOX.get(s) || null : null));
  const key = srcs.join('|');
  React.useEffect(() => {
    let alive = true;
    if (canFit && srcs.length) Promise.all(srcs.map(s => assistantLifeStandBox(s))).then(l => {
      if (alive) setBoxes(l);
    });
    return () => {
      alive = false;
    };
  }, [key]);
  const W = ASSISTANT_PEER_PHOTO_W,
    H = ASSISTANT_PEER_PHOTO_H;
  const fit = i => {
    if (!canFit || !boxes[i]) return null;
    const r = assistantLifeStandRule({
      face: assistantLifeStandFace(pair[i], srcs[i]),
      box: boxes[i],
      F: H * 0.45 / ASSISTANT_LIFE_STAND_FACE_LEN,
      topY: H * 0.24,
      cx: W * (i ? 0.73 : 0.27)
    });
    return r ? {
      left: `${r.left / W * 100}%`,
      top: `${r.top / H * 100}%`,
      width: `${r.width / W * 100}%`,
      height: `${r.height / H * 100}%`,
      maxWidth: 'none'
    } : null;
  };
  const stand = i => {
    const f = fit(i);
    return f ? React.createElement("img", {
      key: i,
      src: srcs[i],
      alt: "",
      loading: "lazy",
      decoding: "async",
      draggable: false,
      className: "absolute",
      style: f
    }) : React.createElement("img", {
      key: i,
      src: srcs[i],
      alt: "",
      loading: "lazy",
      decoding: "async",
      className: `absolute ${i ? 'right-[-2%]' : 'left-[-2%]'} top-[6%] h-[170%] w-[56%]`,
      style: {
        objectFit: 'cover',
        objectPosition: '50% 0%'
      }
    });
  };
  return React.createElement("div", {
    "data-assistant-peer-photo": photo.lv,
    "data-assistant-peer-photo-open": open ? '1' : '0',
    className: "relative overflow-hidden rounded-xl border-2",
    style: {
      aspectRatio: '4 / 3',
      borderColor: open ? '#fcd34d' : 'rgba(255,255,255,.12)',
      background: open ? `linear-gradient(135deg, ${a.accent}55, ${b.accent}55)` : 'rgba(15,23,42,.8)'
    }
  }, open ? React.createElement(React.Fragment, null, stand(0), stand(1), React.createElement("span", {
    className: "absolute inset-x-0 bottom-0 bg-black/55 px-1 py-0.5 text-center text-[9px] font-black text-amber-100"
  }, assistantPeerPhotoTitle(photo))) : React.createElement("span", {
    className: "absolute inset-0 flex flex-col items-center justify-center text-[10px] font-bold text-slate-500"
  }, React.createElement("span", {
    className: "text-lg",
    "aria-hidden": "true"
  }, "🔒"), "Lv", photo.lv, "で貼られます"));
}
function AssistantPeerAlbum({
  pair,
  onClose,
  onReplay,
  peerItems = null,
  onUseItem = null,
  onGivePair = null
}) {
  const st = useAssistantPeerState();
  const giftSt = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  const [buyKind, setBuyKind] = React.useState(null);
  const [useMsg, setUseMsg] = React.useState('');
  const [a, b] = pair.map(id => assistantById(id));
  const key = assistantPeerPairKey(pair[0], pair[1]);
  const lv = assistantPeerLevel(st, pair[0], pair[1]);
  const photos = typeof ASSISTANT_PEER_PHOTOS !== 'undefined' ? ASSISTANT_PEER_PHOTOS : [];
  const seen = new Set(st.album[key] || []);
  const mine = assistantPeerAllTalks().filter(t => {
    const m = assistantPeerMembers(t);
    return m.includes(pair[0]) && m.includes(pair[1]);
  });
  const spSeen = t => t.special && ((t.lv || 5) >= 10 ? (st.special2 || []).includes(key) : st.special.includes(key));
  const talks = mine.filter(t => seen.has(t.id) || spSeen(t));
  const all = mine.length;
  const firstLine = t => assistantPeerLineText(t.lines[0], t);
  const albumNode = React.createElement("div", {
    "data-assistant-peer-album": key,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${a.name}と${b.name}の思い出アルバム`,
    className: "fixed inset-0 flex items-end sm:items-center justify-center bg-black/80 p-2",
    style: {
      zIndex: MODAL_Z.dialog,
      paddingTop: 'max(8px, env(safe-area-inset-top))',
      paddingBottom: 'max(8px, env(safe-area-inset-bottom))'
    },
    onClick: onClose
  }, React.createElement("div", {
    className: "w-full max-w-md max-h-full overflow-y-auto overscroll-contain mh-scroll rounded-2xl border-2 border-amber-300/60 bg-slate-950 p-3",
    onClick: ev => ev.stopPropagation()
  }, React.createElement("div", {
    className: "mb-2 flex items-center gap-2"
  }, React.createElement("p", {
    className: "min-w-0 flex-1 text-[13px] font-black text-amber-200"
  }, a.name, "と", b.name, "の思い出アルバム")), React.createElement("p", {
    className: "mb-2 text-[10px] text-slate-400"
  }, assistantPeerLvLabel(lv), "・見た掛け合い ", talks.length, "/", all), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, photos.map(ph => React.createElement(AssistantPeerPhoto, {
    key: ph.lv,
    pair: pair,
    photo: ph,
    open: lv >= ph.lv
  }))), typeof AssistantLifeChekiRow === 'function' && React.createElement(AssistantLifeChekiRow, {
    pair: pair
  }), typeof onUseItem === 'function' && (() => {
    const playing = st.play && st.play.pair === key;
    const lifeOn = typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && typeof assistantLifeGiftKinds === 'function' && !!giftSt;
    const kinds = lifeOn ? assistantLifeGiftKinds().map(g => assistantLifeGiftOf(g.kind)).filter(Boolean) : [{
      kind: 'gift',
      emoji: '🧺',
      name: 'おやつバスケット'
    }, {
      kind: 'token',
      emoji: '🤝',
      name: 'おそろいのミサンガ'
    }];
    const itemBtn = x => {
      const kind = x.kind;
      const have = peerItems && Number(peerItems[kind]) || 0;
      const why = lifeOn ? assistantLifeGiftReason(kind, st, 1, giftSt) : '';
      const used = lifeOn ? !!why : assistantPeerItemUsedToday(st, kind);
      const buy = lifeOn && !used && have <= 0 && typeof assistantLifeCanBuy === 'function' && assistantLifeCanBuy(x);
      const words = typeof assistantLifeGiftWrapName === 'function' && x.key ? assistantLifeGiftWrapName(x) : [x.name];
      return React.createElement("button", {
        key: kind,
        type: "button",
        "data-assistant-peer-use": kind,
        "data-assistant-peer-buy": buy ? kind : undefined,
        disabled: used || have <= 0 && !buy,
        onClick: () => {
          setUseMsg('');
          if (buy) setBuyKind(kind);else void onUseItem(kind, pair);
        },
        className: `min-h-[44px] rounded-xl border px-2 py-1 text-left active:scale-[.98] disabled:opacity-40 ${buy ? 'border-violet-300/60 bg-violet-500/10' : 'border-amber-300/50 bg-amber-400/10'}`
      }, React.createElement("span", {
        className: "block text-[11px] font-black leading-snug text-amber-100",
        style: {
          wordBreak: 'keep-all',
          overflowWrap: 'anywhere'
        }
      }, x.emoji, " ", words.map((w, i) => React.createElement(React.Fragment, {
        key: i
      }, i > 0 && React.createElement("wbr", null), w)), React.createElement("wbr", null), "を贈る"), React.createElement("span", {
        className: `block text-[9px] font-bold ${buy ? 'text-violet-200' : 'text-slate-400'}`
      }, used ? lifeOn ? '今日は贈れません' : '今日はもう使いました' : have > 0 ? `持っている ${have}個` : buy ? `🛒 ${x.cost}P で買って贈る` : 'ビートP交換所で手に入ります'));
    };
    return React.createElement("div", {
      "data-assistant-peer-actions": true,
      className: "mt-3"
    }, React.createElement("p", {
      className: "mb-1 text-[11px] font-black text-amber-200"
    }, "2人にしてあげる"), useMsg && React.createElement("p", {
      "data-assistant-peer-use-msg": true,
      className: "mb-1 rounded-lg bg-slate-800 px-2 py-1 text-[10.5px] font-bold text-slate-200"
    }, useMsg), lifeOn && typeof onGivePair === 'function' ? React.createElement("button", {
      type: "button",
      "data-assistant-peer-give-sheet": true,
      onClick: () => onGivePair(pair),
      className: "min-h-[48px] w-full rounded-xl border border-amber-300/70 bg-amber-400/20 px-3 py-1 text-left active:scale-[.98]"
    }, React.createElement("span", {
      className: "block text-[13px] font-black text-amber-100"
    }, "🎁 この2人に贈る"), React.createElement("span", {
      className: "block text-[11px] font-bold text-slate-300"
    }, "道具を選ぶ窓が開きます(今日あと ", typeof assistantLifeGiftLeft === 'function' ? assistantLifeGiftLeft(st, giftSt) : 0, "回)")) : React.createElement("div", {
      className: "grid grid-cols-2 gap-1.5"
    }, kinds.map(itemBtn)), React.createElement("button", {
      type: "button",
      "data-assistant-peer-play": playing ? 'on' : 'off',
      onClick: () => assistantPeerSetPlayPair(playing ? null : pair),
      className: "mt-1.5 min-h-[44px] w-full rounded-xl border border-sky-300/50 bg-sky-400/10 px-2 py-1 text-left active:scale-[.98]"
    }, React.createElement("span", {
      className: "block text-[11px] font-black text-sky-100"
    }, playing ? '🎮 遊びに連れていく(いま連れています。押すとやめます)' : '🎮 遊びに連れていく'), React.createElement("span", {
      className: "block text-[9px] font-bold text-slate-400"
    }, "遊び終えるたびに、2人が仲良くなります"), React.createElement("span", {
      className: "block text-[9px] font-bold text-slate-400"
    }, "(モンヒロビート・モンヒロバトル・MFバトルカード)")));
  })(), React.createElement("p", {
    className: "mb-1 mt-3 text-[11px] font-black text-pink-200"
  }, "見た掛け合い"), talks.length === 0 && React.createElement("p", {
    className: "text-[10px] text-slate-500"
  }, "2人の掛け合いを見ると、ここに集まります。"), React.createElement("div", {
    className: "space-y-1"
  }, talks.map(t => React.createElement("button", {
    key: t.id,
    type: "button",
    "data-assistant-peer-replay": t.id,
    onClick: () => onReplay && onReplay(t),
    className: "flex w-full items-center gap-2 rounded-lg bg-slate-900/80 px-2 py-1.5 text-left active:scale-[.98]"
  }, React.createElement("span", {
    className: "shrink-0 text-[10px]",
    "aria-hidden": "true"
  }, t.special ? '✦' : t.kind === 'event' ? '🎪' : t.kind === 'trio' ? '👥' : t.kind === 'quarrel' || t.kind === 'makeup' ? '🤝' : t.choice ? '💬' : '▶'), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[10px] font-bold text-slate-200"
  }, t.special ? (t.lv || 5) >= 10 ? '特別なお話・その2' : '特別なお話' : t.kind === 'event' ? `ミニイベント「${t.title}」` : t.kind === 'makeup' ? '仲直り' : t.kind === 'quarrel' ? `言い合い: ${firstLine(t)}` : firstLine(t))))), React.createElement("div", {
    className: "sticky -bottom-3 -mx-3 -mb-3 mt-3 bg-slate-950 px-3 pb-3 pt-2",
    style: {
      boxShadow: '0 -10px 12px -4px #020617'
    }
  }, React.createElement("button", {
    type: "button",
    "data-assistant-peer-album-close": true,
    "data-mh-back": true,
    onClick: onClose,
    className: "min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
  }, "閉じる"))), buyKind && typeof AssistantLifeBuyConfirm === 'function' && (() => {
    const x = assistantLifeGiftOf(buyKind);
    return x ? React.createElement(AssistantLifeBuyConfirm, {
      item: x,
      to: `${a.name}と${b.name}`,
      onClose: () => setBuyKind(null),
      gains: assistantLifeGiftGainsFor(buyKind, pair, id => (assistantById(id) || {}).name || id),
      check: () => assistantLifeGiftReason(buyKind, ASSISTANT_PEER_STORE.state, 1),
      give: async () => {
        const t = await onUseItem(buyKind, pair);
        if (!t) setUseMsg(`${x.name}は、いまは贈れません。買った${x.name}は持ち物に残っています`);
      }
    }) : null;
  })());
  const albumHost = typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : typeof document !== 'undefined' ? document.body : null;
  return albumHost && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(albumNode, albumHost) : albumNode;
}
function AssistantPeerMap({
  metIds,
  onReplay,
  peerItems = null,
  onUseItem = null,
  v2 = false,
  onGivePair = null
}) {
  const st = useAssistantPeerState();
  const [showAll, setShowAll] = React.useState(false);
  const [albumPair, setAlbumPair] = React.useState(null);
  const mapRef = React.useRef(null);
  const [mapW, setMapW] = React.useState(0);
  React.useLayoutEffect(() => {
    const w = mapRef.current && mapRef.current.parentElement ? mapRef.current.parentElement.clientWidth : 0;
    if (w && w !== mapW) setMapW(w);
  });
  const ids = (metIds || []).filter(id => assistantById(id) && assistantById(id).id === id);
  if (ids.length < 2) return null;
  const size = v2 ? Math.max(240, Math.min(320, mapW || 260)) : 260,
    cx = size / 2,
    cy = v2 ? size / 2 + 2 : size / 2,
    r = v2 ? Math.round((size - 58) / 2) : 98;
  const boxH = v2 ? size + 12 : size;
  const pos = Object.fromEntries(ids.map((id, i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * i / ids.length;
    return [id, {
      x: cx + r * Math.cos(a),
      y: cy + r * Math.sin(a)
    }];
  }));
  const pairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([ids[i], ids[j]]);
  const levels = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : [];
  const lineColor = lv => lv >= 11 ? '#f0abfc' : lv >= 9 ? '#fde68a' : lv >= 7 ? '#fcd34d' : lv >= 5 ? '#f9a8d4' : lv >= 4 ? '#c4b5fd' : '#93c5fd';
  const rows = pairs.map(([a, b]) => ({
    a,
    b,
    pts: assistantPeerPoints(st, a, b),
    lv: assistantPeerLevel(st, a, b)
  })).sort((x, y) => y.pts - x.pts);
  const daily = st.daily && st.daily.day === assistantPeerDayKey() && st.daily.pair ? st.daily : null;
  const dailyPair = daily ? daily.pair.split('-') : null;
  return React.createElement("div", {
    "data-assistant-peer-map": true,
    className: "rounded-2xl border border-white/10 bg-slate-950/85 p-3"
  }, React.createElement("p", {
    className: v2 ? 'text-[14px] font-black text-pink-200' : 'text-[12px] font-black text-pink-200'
  }, v2 ? '🤝 助手どうしの友情Lv' : '助手どうしの関係図'), React.createElement("p", {
    className: v2 ? 'mb-2 text-[11.5px] font-bold leading-snug text-slate-200' : 'mb-2 text-[10px] leading-tight text-slate-400',
    style: v2 ? {
      wordBreak: 'auto-phrase'
    } : undefined
  }, "助手どうしも仲良くなります。", assistantPeerLvLabel(3), " になった2人は線で結ばれます。ペアを押すと思い出アルバムが開きます。"), v2 && React.createElement("div", {
    "data-assistant-peer-legend": true,
    className: "mb-2 rounded-xl border border-white/10 bg-slate-900/70 px-2.5 py-2"
  }, React.createElement("p", {
    className: "text-[11.5px] font-black text-slate-100"
  }, "線の見方(太さ・色=友情Lv。数字は Lv)"), React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1"
  }, [['Lv3', '#93c5fd', 3], ['Lv4', '#c4b5fd', 4], ['Lv5〜6', '#f9a8d4', 5], ['Lv7〜8', '#fcd34d', 7], ['Lv9〜10', '#fde68a', 9], ['Lv11〜', '#f0abfc', 11]].map(([t, c, n]) => React.createElement("span", {
    key: t,
    className: "inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-black text-slate-100"
  }, React.createElement("i", {
    className: "inline-block w-5 rounded-full",
    style: {
      background: c,
      height: Math.min(8, n * 0.9)
    }
  }), t))), React.createElement("p", {
    className: "mt-1 text-[11.5px] font-bold leading-snug text-slate-200",
    style: {
      wordBreak: 'auto-phrase'
    }
  }, "Lv1〜2 はまだ線がありません。Lv3 で線が結ばれます。線や下のペアを押すと、そのペアの思い出アルバムが開きます。"), React.createElement("p", {
    className: "mt-1 text-[11.5px] font-bold leading-snug text-emerald-200",
    style: {
      wordBreak: 'auto-phrase'
    }
  }, "友情ポイントがたまる: 掛け合いを見る +2・返事をする +3・おやつ屋さんや広場で一緒に過ごす +2・贈り物(いちばん多くて +45)。「あと」はこのポイントです。")), !assistantPeerLifeOn() && dailyPair && dailyPair.every(id => ids.includes(id)) && React.createElement("button", {
    type: "button",
    "data-assistant-peer-daily": true,
    onClick: () => setAlbumPair(dailyPair),
    className: "mb-2 flex w-full items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-400/10 px-2 py-1.5 text-left active:scale-[.98]"
  }, React.createElement("span", {
    className: "text-[10px] font-black text-amber-200"
  }, "今日のペア"), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[11px] font-black text-white"
  }, assistantById(dailyPair[0]).name, " × ", assistantById(dailyPair[1]).name), React.createElement("span", {
    className: "text-[10px] font-black text-amber-200"
  }, daily.done ? '達成！' : `掛け合い ${daily.seen}/${ASSISTANT_PEER_DAILY_GOAL}`)), st.play && st.play.pair && st.play.pair.split('-').every(id => ids.includes(id)) && React.createElement("p", {
    "data-assistant-peer-playing": true,
    className: "mb-2 text-[10px] font-bold text-sky-200"
  }, "🎮 遊びに連れているペア: ", st.play.pair.split('-').map(id => assistantById(id).name).join(' × ')), React.createElement("div", {
    ref: mapRef,
    className: "relative mx-auto",
    style: {
      width: size,
      height: boxH
    }
  }, React.createElement("svg", {
    width: size,
    height: boxH,
    className: "absolute inset-0",
    style: v2 ? {
      pointerEvents: 'none'
    } : undefined,
    "aria-hidden": "true"
  }, rows.filter(x => x.lv >= 3).map(x => React.createElement("line", {
    key: `${x.a}-${x.b}`,
    "data-assistant-peer-link": assistantPeerPairKey(x.a, x.b),
    x1: pos[x.a].x,
    y1: pos[x.a].y,
    x2: pos[x.b].x,
    y2: pos[x.b].y,
    stroke: lineColor(x.lv),
    strokeWidth: Math.min(12, x.lv * 0.8),
    strokeLinecap: "round",
    opacity: "0.85"
  }))), ids.map(id => {
    const who = assistantById(id);
    return React.createElement("div", {
      key: id,
      "data-assistant-peer-node": id,
      className: "absolute flex flex-col items-center",
      style: {
        left: pos[id].x - 24,
        top: pos[id].y - 24,
        width: 48
      }
    }, React.createElement(AssistantFace, {
      who: who,
      size: 48,
      accent: who.accent
    }), React.createElement("span", {
      className: `mt-0.5 whitespace-nowrap ${v2 ? 'text-[10.5px]' : 'text-[9px]'} font-black text-slate-200`
    }, who.name));
  }), v2 && React.createElement("svg", {
    width: size,
    height: boxH,
    className: "absolute inset-0",
    style: {
      pointerEvents: 'none'
    }
  }, v2 && (() => {
    const put = [];
    return rows.filter(x => x.lv >= 3).map(x => {
      const at = t => ({
        x: pos[x.a].x + (pos[x.b].x - pos[x.a].x) * t,
        y: pos[x.a].y + (pos[x.b].y - pos[x.a].y) * t
      });
      const hit = q => ids.some(id => Math.abs(q.x - pos[id].x) < 40 && q.y > pos[id].y - 34 && q.y < pos[id].y + 52) || put.some(o => Math.abs(q.x - o.x) < 30 && Math.abs(q.y - o.y) < 18);
      const dx = pos[x.b].x - pos[x.a].x,
        dy = pos[x.b].y - pos[x.a].y,
        dl = Math.hypot(dx, dy) || 1,
        nx = -dy / dl,
        ny = dx / dl;
      const cand = [];
      for (const t of [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8]) for (const o of [0, 14, -14, 24, -24, 34, -34]) {
        const c = at(t);
        cand.push({
          x: c.x + nx * o,
          y: c.y + ny * o
        });
      }
      const inside = c => c.x > 16 && c.x < size - 16 && c.y > 8 && c.y < boxH - 8;
      const q = cand.find(c => inside(c) && !hit(c)) || at(0.5);
      put.push(q);
      const mx = q.x,
        my = q.y;
      return React.createElement("g", {
        key: `t-${x.a}-${x.b}`,
        "data-assistant-peer-link-lv": assistantPeerPairKey(x.a, x.b),
        style: {
          pointerEvents: 'auto',
          cursor: 'pointer'
        },
        onClick: () => setAlbumPair([x.a, x.b])
      }, React.createElement("line", {
        x1: pos[x.a].x,
        y1: pos[x.a].y,
        x2: pos[x.b].x,
        y2: pos[x.b].y,
        stroke: "transparent",
        strokeWidth: "22"
      }), React.createElement("rect", {
        x: mx - 13,
        y: my - 8,
        width: "26",
        height: "16",
        rx: "8",
        fill: "#0f172a",
        stroke: lineColor(x.lv),
        strokeWidth: "1.5"
      }), React.createElement("text", {
        x: mx,
        y: my + 3.5,
        textAnchor: "middle",
        fontSize: "10",
        fontWeight: "900",
        fill: "#fff"
      }, "Lv", x.lv));
    });
  })())), React.createElement("div", {
    className: "mt-3 space-y-1"
  }, (showAll ? rows : rows.slice(0, 6)).map(x => {
    const A = assistantById(x.a),
      B = assistantById(x.b);
    const stage = levels.find(s => s.level === x.lv);
    const nextStage = levels.find(s => s.level === x.lv + 1);
    if (v2) {
      const opens = nextStage && typeof assistantLifePeerNextOpens === 'function' ? assistantLifePeerNextOpens(x.a, x.b, nextStage.level) : '';
      return React.createElement("button", {
        key: `${x.a}-${x.b}`,
        type: "button",
        "data-assistant-peer-row": assistantPeerPairKey(x.a, x.b),
        "data-assistant-peer-row-v2": true,
        onClick: () => setAlbumPair([x.a, x.b]),
        className: "block w-full min-h-[48px] rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-left active:scale-[.98]"
      }, React.createElement("span", {
        className: "flex items-baseline gap-2"
      }, React.createElement("b", {
        className: "min-w-0 flex-1 truncate text-[13px] text-white"
      }, A.name, " × ", B.name), React.createElement("span", {
        className: "whitespace-nowrap text-[12px] font-black text-pink-200"
      }, "Lv", x.lv, stage ? ` ${assistantPeerStageName(stage)}` : ''), React.createElement("span", {
        className: "text-[12px] font-black text-slate-300",
        "aria-hidden": "true"
      }, "›")), React.createElement("span", {
        className: "mt-1 flex items-start gap-2"
      }, React.createElement("span", {
        className: "mt-1.5 h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-slate-700",
        "aria-hidden": "true"
      }, React.createElement("span", {
        className: "block h-full bg-pink-400",
        style: {
          width: `${nextStage ? Math.min(100, Math.round(100 * (x.pts - stage.min) / (nextStage.min - stage.min))) : 100}%`
        }
      })), React.createElement("span", {
        "data-assistant-peer-next": true,
        className: "min-w-0 flex-1 text-[11.5px] font-bold leading-snug text-emerald-300",
        style: {
          wordBreak: 'auto-phrase'
        }
      }, nextStage ? React.createElement(React.Fragment, null, "あと", React.createElement("b", {
        className: "text-amber-200"
      }, nextStage.min - x.pts, "ポイント"), "で Lv", nextStage.level, "「", assistantPeerStageName(nextStage), "」", (() => {
        const gain = typeof ASSISTANT_LIFE_PEER_LV_GAIN !== 'undefined' && ASSISTANT_LIFE_PEER_LV_GAIN[nextStage.level] || opens;
        return gain ? React.createElement("span", {
          "data-assistant-peer-gain": true,
          className: "block text-emerald-200"
        }, "Lv", nextStage.level, "になると → ", gain) : null;
      })()) : '1番上まで来ました')));
    }
    return React.createElement("button", {
      key: `${x.a}-${x.b}`,
      type: "button",
      "data-assistant-peer-row": assistantPeerPairKey(x.a, x.b),
      onClick: () => setAlbumPair([x.a, x.b]),
      className: "flex w-full items-center gap-2 rounded-lg bg-slate-900/70 px-2 py-1 text-left active:scale-[.98]"
    }, React.createElement("span", {
      className: "min-w-0 flex-1 truncate text-[10px] font-bold text-slate-200"
    }, A.name, " × ", B.name), React.createElement("span", {
      className: "whitespace-nowrap text-[10px] font-black text-pink-200"
    }, "Lv", x.lv, stage ? ` ${assistantPeerStageName(stage)}` : ''), assistantPeerLifeOn() && nextStage && React.createElement("span", {
      "data-assistant-peer-next": true,
      className: "whitespace-nowrap text-[9px] font-bold text-slate-400"
    }, "あと", nextStage.min - x.pts), React.createElement("span", {
      className: "w-14 h-1.5 shrink-0 overflow-hidden rounded-full bg-slate-700",
      "aria-hidden": "true"
    }, React.createElement("span", {
      className: "block h-full bg-pink-400",
      style: {
        width: `${nextStage ? Math.min(100, Math.round(100 * (x.pts - stage.min) / (nextStage.min - stage.min))) : 100}%`
      }
    })));
  }), rows.length > 6 && React.createElement("button", {
    type: "button",
    "data-assistant-peer-more": true,
    onClick: () => setShowAll(v => !v),
    className: v2 ? 'min-h-[44px] w-full rounded-xl border border-white/20 text-[12px] font-black text-slate-200 active:scale-[.98]' : 'w-full rounded-lg border border-white/10 py-1.5 text-[10px] font-bold text-slate-300 active:scale-[.98]'
  }, showAll ? 'たたむ' : `全部のペアを見る(${rows.length}組)`)), albumPair && React.createElement(AssistantPeerAlbum, {
    pair: albumPair,
    onClose: () => setAlbumPair(null),
    onReplay: t => {
      setAlbumPair(null);
      if (onReplay) onReplay(t);
    },
    onGivePair: onGivePair ? p => {
      setAlbumPair(null);
      onGivePair(p);
    } : null,
    peerItems: peerItems,
    onUseItem: onUseItem ? async (kind, pair) => {
      const talk = await onUseItem(kind, pair);
      if (talk) {
        setAlbumPair(null);
        if (onReplay) onReplay(talk);
      }
      return talk;
    } : null
  }));
}
let assistantPeerGenBusy = false;
const assistantPeerRequestGen = async ({
  metIds,
  stats
}) => {
  if (!assistantPeerApiEnabled() || assistantPeerGenBusy) return 'skip';
  await ASSISTANT_PEER_STORE.load();
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey();
  const gen = st.gen && st.gen.day === day ? st.gen : {
    day,
    asked: 0,
    talks: []
  };
  const met = (metIds || []).filter(id => typeof ASSISTANT_PEER_CALLS !== 'undefined' && ASSISTANT_PEER_CALLS[id]);
  const seen = st.log.map(x => x.id);
  if (gen.talks.some(t => !seen.includes(t.id) && t.pair.every(id => met.includes(id)))) return 'cached';
  if (gen.asked >= ASSISTANT_PEER_GEN_ASK_MAX || met.length < 2) return 'skip';
  const pairs = [];
  for (let i = 0; i < met.length; i++) for (let j = i + 1; j < met.length; j++) {
    const a = met[i],
      b = met[j],
      lv = assistantPeerLevel(st, a, b);
    pairs.push({
      a,
      b,
      lv,
      ab: assistantPeerCall(a, b),
      ba: assistantPeerCall(b, a)
    });
  }
  assistantPeerGenBusy = true;
  const asked = {
    ...gen,
    asked: gen.asked + 1
  };
  ASSISTANT_PEER_STORE.set({
    gen: asked
  });
  try {
    storeSet(ASSISTANT_PEER_TALK_GEN_KEY, asked, false);
  } catch {}
  try {
    const [rawMemo, rawMemoV2, rawLast] = await Promise.all([storeGet(ASSISTANT_CHAT_MEMO_KEY, {}, false), storeGet(ASSISTANT_CHAT_MEMO_V2_KEY, {}, false), storeGet(ASSISTANT_CHAT_LAST_KEY, {}, false)]);
    const peerMemos = assistantPeerMemosFor(null, normalizeAssistantChatMemo(rawMemoV2, rawMemo), normalizeAssistantChatLast(rawLast));
    const breederId = await ensureBreederId();
    const r = await fetch(ASSISTANT_CHAT_URL, {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify({
        kind: 'peer_talks',
        breederId: breederId || 'unknown',
        pairs,
        peerMemos,
        stats
      })
    });
    const res = r.ok ? await r.json() : null;
    if (!res || res.ok !== true || !Array.isArray(res.talks)) return 'failed';
    const stamp = `${day.replace(/-/g, '')}-${asked.asked}`;
    const next = normalizeAssistantPeerGen({
      day,
      asked: asked.asked,
      talks: [...asked.talks, ...res.talks.map((t, i) => ({
        ...t,
        id: `gen-${stamp}-${i + 1}`
      }))]
    });
    ASSISTANT_PEER_STORE.set({
      gen: next
    });
    try {
      storeSet(ASSISTANT_PEER_TALK_GEN_KEY, next, false);
    } catch {}
    return next.talks.length > asked.talks.length ? 'ok' : 'failed';
  } catch {
    return 'failed';
  } finally {
    assistantPeerGenBusy = false;
  }
};
const QUICK_GUIDE_SEEN_KEY = 'mh_quick_guide_seen_v1';
const QUICK_GUIDE_NUDGE_KEY = 'mh_quick_nudge_v1';
const CARD_AUTO_INTRO_SEEN_KEY = 'mh_card_auto_intro_seen_v1';
const QUICK_GUIDE_NUDGE_MAX = 3;
const QUICK_GUIDE_IDS = Object.freeze(['g1a', 'g1b', 'g2', 'g3a', 'g3b', 'g3c', 'auto']);
const QUICK_GUIDE_PAGES = Object.freeze({
  g1a: [{
    id: 'g1.1',
    spot: '[data-battle-system-card="systemQuick"]',
    must: '[data-battle-system="systemQuick"]'
  }],
  g1b: [{
    id: 'g1.2',
    spot: '[data-difficulty-carousel]',
    must: '[data-difficulty-card]'
  }, {
    id: 'g1.3',
    spot: '[data-quick-reward-policy]',
    must: '[data-quick-reward-policy] button'
  }, {
    id: 'g1.4'
  }, {
    id: 'g1.5',
    goAutoSettings: true
  }],
  g2: [{
    id: 'g2.1'
  }, {
    id: 'g2.2',
    spot: '[data-auto-settings-section="policy"]',
    must: '[data-auto-settings-section="policy"] h3'
  }, {
    id: 'g2.3',
    spot: '[data-auto-settings-section="ally"]',
    must: '[data-auto-settings-section="ally"] h3'
  }, {
    id: 'g2.4',
    spot: '[data-auto-quick-run-autostart]',
    must: '[data-auto-quick-run-autostart]'
  }, {
    id: 'g2.5',
    spot: '[data-auto-settings-section="breakthrough"]',
    must: '[data-auto-settings-section="breakthrough"] h3'
  }],
  g3a: [{
    id: 'g3.1'
  }, {
    id: 'g3.2',
    spot: 'button[aria-label="周回を続けたままモンヒロビートへ"]',
    must: 'button[aria-label="周回を続けたままモンヒロビートへ"]'
  }, {
    id: 'g3.3'
  }],
  g3b: [{
    id: 'g3.4',
    spot: '[data-quick-run-band]',
    must: '[data-quick-run-band]'
  }, {
    id: 'g3.5',
    spot: '[data-quick-run-progress-detail]',
    must: '[data-quick-run-progress-detail] button',
    openDetail: true
  }],
  g3c: [{
    id: 'g3.6',
    spot: '[data-rhythm-mode-select] [data-rhythm-back]',
    must: '[data-rhythm-mode-select] [data-rhythm-back]'
  }],
  auto: [{
    id: 'auto.first',
    spot: '[data-battle-auto-button]',
    must: '[data-battle-auto-button]'
  }],
  nudgeHome: [{
    id: 'nudge.home'
  }],
  nudgeBattle: [{
    id: 'nudge.battle'
  }]
});
const QUICK_GUIDE_REPLAYS = Object.freeze({
  g1: ['g1a', 'g1b'],
  g2: ['g2'],
  g3: ['g3a', 'g3b', 'g3c']
});
const quickGuideReplayPages = replayId => (QUICK_GUIDE_REPLAYS[replayId] || []).flatMap(g => QUICK_GUIDE_PAGES[g].map(p => ({
  id: p.id
})));
const quickGuideLine = (assistantId, pageId) => {
  const all = typeof ASSISTANT_QUICK_GUIDE_LINES === 'object' && ASSISTANT_QUICK_GUIDE_LINES ? ASSISTANT_QUICK_GUIDE_LINES : {};
  const own = all[assistantId] && all[assistantId][pageId];
  const line = own && typeof own.t === 'string' && own.t ? own : all.mua && all.mua[pageId] || null;
  return line && typeof line.t === 'string' ? line : null;
};
const normalizeQuickGuideSeen = v => {
  const list = v && typeof v === 'object' && Array.isArray(v.seen) ? v.seen : [];
  return QUICK_GUIDE_IDS.filter(id => list.includes(id));
};
const quickGuideSeenAfter = (seen, id) => ({
  v: 1,
  seen: normalizeQuickGuideSeen({
    seen: [...(Array.isArray(seen) ? seen : []), id]
  })
});
const normalizeQuickNudge = v => {
  const r = v && typeof v === 'object' ? v : {};
  const n = Number.isInteger(r.n) && r.n >= 0 ? Math.min(r.n, 1000) : 0;
  return {
    v: 1,
    n,
    day: typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) ? r.day : ''
  };
};
const quickNudgeAllowed = (nudge, today) => {
  const s = normalizeQuickNudge(nudge);
  return s.n < QUICK_GUIDE_NUDGE_MAX && s.day !== today;
};
const quickNudgeAfter = (nudge, today) => {
  const s = normalizeQuickNudge(nudge);
  return {
    v: 1,
    n: s.n + 1,
    day: today
  };
};
const QUICK_GUIDE_RUN_BETWEEN = Object.freeze(['WAVE_RESULT', 'QUICK_GROWTH', 'PICK_ALLY', 'QUICK_JOIN']);
const QUICK_GUIDE_SEEN_AFTER_MS = 1200;
const quickGuideScreenKey = (gameState, quickRun, autoRepeat) => quickRun === true && autoRepeat === true && QUICK_GUIDE_RUN_BETWEEN.includes(gameState) ? 'BATTLE' : gameState;
const quickGuidePick = ctx => {
  const c = ctx || {};
  if (c.busy || !Array.isArray(c.seen)) return null;
  const not = id => !c.seen.includes(id);
  if (c.showing === 'g3a' && c.quickRun === true && c.autoRepeat === true && QUICK_GUIDE_RUN_BETWEEN.includes(c.gameState) && not('g3a')) return 'g3a';
  const nudge = c.nudgeOk === true && c.quickUnlocked === true && c.quickEverCleared !== true;
  switch (c.gameState) {
    case 'BATTLE_SYSTEM_SELECT':
      if (c.quickUnlocked === true && not('g1a')) return 'g1a';
      return nudge ? 'nudgeBattle' : null;
    case 'BATTLE_DIFFICULTY_SELECT':
      return c.quickSelect === true && c.quickUnlocked === true && not('g1b') ? 'g1b' : null;
    case 'AUTO_SETTINGS':
      return not('g2') ? 'g2' : null;
    case 'BATTLE':
      if (c.battleTutorial || c.raidJack === true) return null;
      if (c.quickRun === true && c.autoRepeat === true && not('g3a')) return 'g3a';
      return not('auto') ? 'auto' : null;
    case 'RHYTHM_DEMO_HOME':
      return c.backgroundRun === true && not('g3b') ? 'g3b' : null;
    case 'RHYTHM_MODE_SELECT':
      return c.backgroundRun === true && !(typeof QUICK_RUN_ANYWHERE_RELEASE !== 'undefined' && QUICK_RUN_ANYWHERE_RELEASE) && not('g3c') ? 'g3c' : null;
    case 'HOME':
      return nudge ? 'nudgeHome' : null;
    default:
      return null;
  }
};
const quickGuideRotated = () => typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
const quickGuideRectOf = el => quickGuideRotated() && typeof RHYTHM_VIEW_ROTATION.rectOf === 'function' ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect();
const quickGuideView = () => {
  if (typeof window === 'undefined') return {
    w: 0,
    h: 0
  };
  return quickGuideRotated() ? {
    w: window.innerHeight || 0,
    h: window.innerWidth || 0
  } : {
    w: window.innerWidth || 0,
    h: window.innerHeight || 0
  };
};
const quickGuidePortalTarget = () => typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : typeof document !== 'undefined' ? document.body : null;
const quickGuideSpotRect = selector => {
  if (!selector || typeof document === 'undefined') return null;
  try {
    let best = null,
      bestArea = -1;
    for (const el of document.querySelectorAll(selector)) {
      const r = quickGuideRectOf(el),
        v = quickGuideView();
      if (!(r.width > 0 && r.height > 0)) continue;
      const area = Math.max(0, Math.min(r.bottom, v.h) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, v.w) - Math.max(r.left, 0));
      if (area > bestArea) {
        bestArea = area;
        best = {
          el,
          top: r.top,
          left: r.left,
          width: r.width,
          height: r.height,
          bottom: r.bottom
        };
      }
    }
    if (best) return best;
  } catch (_) {}
  return null;
};
const quickGuideScrollTo = (el, top) => {
  if (!el || typeof window === 'undefined') return;
  let box = el.parentElement;
  while (box && box !== document.body) {
    const oy = getComputedStyle(box).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && box.scrollHeight > box.clientHeight + 1) break;
    box = box.parentElement;
  }
  if (!box || box === document.body) return;
  const r = quickGuideRectOf(el),
    b = quickGuideRectOf(box);
  if (top) box.scrollTop += r.top - b.top - 8;else if (r.top < b.top) box.scrollTop += r.top - b.top - 8;else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 8;
};
const quickGuideNoBreak = t => String(t).replace(/(\p{Extended_Pictographic}\uFE0F?) /gu, '$1\u00a0');
const QuickGuideOverlay = ({
  guideId,
  pages,
  assistant,
  callName,
  onDone,
  onGoAutoSettings,
  onPage = null
}) => {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);
  const [panelH, setPanelH] = useState(150);
  const panelRef = useRef(null);
  useEffect(() => {
    setStep(0);
  }, [guideId]);
  const page = pages[Math.min(step, pages.length - 1)] || null;
  useEffect(() => {
    if (onPage && page) onPage(page);
  }, [guideId, step]);
  useEffect(() => {
    try {
      const h = panelRef.current && panelRef.current.offsetHeight;
      if (h > 0) setPanelH(Math.ceil(h));
    } catch (_) {}
  });
  useEffect(() => {
    if (!page || !page.spot) {
      setRect(null);
      return undefined;
    }
    const first = quickGuideSpotRect(page.spot);
    const vh0 = quickGuideView().h;
    try {
      if (first && first.el) quickGuideScrollTo(first.el, first.height > vh0 - panelH - 40);
      const must = page.must ? quickGuideSpotRect(page.must) : null;
      if (must && must.el && (must.top < 0 || must.bottom > vh0 - panelH - 24)) quickGuideScrollTo(must.el, true);
    } catch (_) {}
    const measure = () => {
      let r = quickGuideSpotRect(page.spot);
      const vh = quickGuideView().h;
      if (r && page.must && r.height > vh - panelH - 40) {
        const m = quickGuideSpotRect(page.must);
        if (m) r = m;
      }
      setRect(r ? {
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
        bottom: r.bottom
      } : null);
    };
    measure();
    const t = setInterval(measure, 300);
    window.addEventListener('resize', measure);
    return () => {
      clearInterval(t);
      window.removeEventListener('resize', measure);
    };
  }, [guideId, step, page && page.spot, panelH]);
  if (!page) return null;
  const line = quickGuideLine(assistant && assistant.id, page.id);
  if (!line) return null;
  const text = quickGuideNoBreak(String(line.t).split('{name}').join(callName || 'ブリーダー'));
  const last = step >= pages.length - 1;
  const vh = quickGuideView().h;
  const pad = rect && Math.min(rect.width, rect.height) < 56 ? 3 : 6,
    gap = 12;
  const roomTop = rect ? rect.top - pad - gap : 0,
    roomBottom = rect ? vh - rect.bottom - pad - gap : 0;
  const keepIfBottom = rect ? Math.min(rect.bottom, vh - panelH - gap - pad - 10) - rect.top : 0;
  const keepIfTop = rect ? rect.bottom - Math.max(rect.top, panelH + gap + pad + 10) : 0;
  const vw0 = quickGuideView().w;
  const squeeze = !!rect && vh > 0 && vw0 > vh && roomBottom < panelH && roomTop < panelH && Math.max(rect.left - pad - gap, vw0 - (rect.left + rect.width) - pad - gap) < 170 && Math.max(keepIfTop, keepIfBottom) < 40;
  const atTop = !!rect && vh > 0 && !squeeze && roomBottom < panelH && roomTop >= panelH;
  const vw = quickGuideView().w;
  const roomLeft = rect ? rect.left - pad - gap : 0,
    roomRight = rect ? vw - (rect.left + rect.width) - pad - gap : 0;
  const side = !!rect && vh > 0 && vw > vh && !atTop && roomBottom < panelH && Math.max(roomLeft, roomRight) >= 170 ? roomRight >= roomLeft ? 'right' : 'left' : squeeze ? 'left' : null;
  const sideWidth = side ? squeeze ? Math.min(300, Math.round(vw * 0.38)) : Math.min(300, Math.max(roomLeft, roomRight) - 4) : 0;
  const sideTop = side ? Math.max(8, Math.min(vh - panelH - 8, rect.top + rect.height / 2 - panelH / 2)) : 0;
  let ring = rect;
  if (rect && vh > 0 && !side) {
    if (atTop && roomTop < panelH) {
      const top = panelH + gap + pad + 10;
      ring = {
        ...rect,
        top,
        height: Math.max(0, rect.bottom - top)
      };
    }
    if (!atTop && roomBottom < panelH) {
      const bottom = vh - panelH - gap - pad - 10;
      ring = {
        ...rect,
        height: Math.max(0, Math.min(rect.bottom, bottom) - rect.top)
      };
    }
  }
  const face = assistant && typeof assistantFaceImage === 'function' ? assistantFaceImage(assistant, line.e || 'normal') : null;
  const overlay = React.createElement("div", {
    "data-quick-guide": guideId,
    "data-quick-guide-page": page.id,
    className: "fixed inset-0 z-[100050]",
    style: {
      pointerEvents: 'auto'
    }
  }, React.createElement("style", null, '[data-assistant-bubble]{visibility:hidden !important}'), ring && ring.height > 0 ? React.createElement("div", {
    "data-quick-guide-spot": true,
    "aria-hidden": "true",
    className: "pointer-events-none fixed rounded-xl border-2 border-amber-300",
    style: {
      top: ring.top - pad,
      left: ring.left - pad,
      width: ring.width + pad * 2,
      height: ring.height + pad * 2,
      boxShadow: '0 0 0 9999px rgba(2,6,23,0.62), 0 0 18px rgba(252,211,77,0.75)'
    }
  }) : React.createElement("div", {
    "aria-hidden": "true",
    className: "pointer-events-none fixed inset-0 bg-slate-950/60"
  }), React.createElement("div", {
    ref: panelRef,
    "data-quick-guide-panel": true,
    "data-quick-guide-side": side || undefined,
    className: `fixed rounded-2xl border-2 border-fuchsia-300/70 bg-slate-950/95 p-3 shadow-2xl landscape:max-[500px]:p-2 ${side ? '' : 'left-1/2 w-[min(560px,calc(100vw-24px))] -translate-x-1/2'}`,
    style: side ? {
      top: sideTop,
      width: sideWidth,
      ...(side === 'right' ? {
        right: 8
      } : {
        left: 8
      })
    } : atTop ? {
      top: 'calc(10px + var(--mh-sa-top, 0px))'
    } : {
      bottom: 'calc(10px + var(--mh-sa-bottom, 0px))'
    }
  }, React.createElement("div", {
    className: "flex items-start gap-2.5"
  }, face && React.createElement("img", {
    src: face,
    alt: "",
    "aria-hidden": "true",
    className: "h-12 w-12 shrink-0 rounded-full border-2 border-fuchsia-300/70 bg-slate-900 object-cover object-top landscape:max-[500px]:h-9 landscape:max-[500px]:w-9"
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("b", {
    className: `min-w-0 flex-1 text-[13px] font-black text-amber-100 ${side ? 'leading-snug' : 'truncate'}`
  }, line.title || ''), pages.length > 1 && React.createElement("span", {
    className: "shrink-0 text-[10px] font-black tabular-nums text-slate-400"
  }, step + 1, " / ", pages.length)), React.createElement("p", {
    "data-quick-guide-text": true,
    className: "mt-1 text-[12px] font-bold leading-relaxed text-slate-100",
    style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
  }, text))), React.createElement("div", {
    className: "mt-2 flex flex-wrap items-center justify-end gap-2 landscape:max-[500px]:mt-1"
  }, !last && React.createElement("button", {
    type: "button",
    "data-quick-guide-later": true,
    onClick: () => onDone(false),
    className: "min-h-[40px] rounded-xl border border-slate-500/60 px-3 text-[11px] font-black text-slate-300 active:scale-[.97]"
  }, "あとで"), last && page.goAutoSettings && onGoAutoSettings && React.createElement("button", {
    type: "button",
    "data-quick-guide-go-auto": true,
    onClick: () => {
      onDone(true);
      onGoAutoSettings();
    },
    className: "min-h-[40px] rounded-xl border border-cyan-300/70 bg-cyan-800/70 px-3 text-[11px] font-black text-cyan-50 active:scale-[.97]"
  }, "AUTO設定を見に行く"), React.createElement("button", {
    type: "button",
    "data-quick-guide-next": true,
    onClick: () => last ? onDone(true) : setStep(step + 1),
    className: "min-h-[40px] min-w-[84px] rounded-xl border border-fuchsia-300/70 bg-fuchsia-700/80 px-3 text-[12px] font-black text-white active:scale-[.97]"
  }, last ? pages.length > 1 ? '分かった！' : 'OK' : '次へ'))));
  const target = quickGuidePortalTarget();
  return target && typeof ReactDOM === 'object' && ReactDOM.createPortal ? ReactDOM.createPortal(overlay, target) : overlay;
};
