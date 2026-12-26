R='/home/user/monhero/monster-hero/'
def sub(f,a,b):
    s=open(R+f,encoding='utf8').read(); assert s.count(a)==1,(f,s.count(a),a[:80]); open(R+f,'w',encoding='utf8').write(s.replace(a,b))
sub('data/monhero-success.js',"      const rv = rivalOf(s, list.length); if (rv) list[rv.cup].rival = rv.rival;\n","""      const rv = rivalOf(s, list.length); if (rv) list[rv.cup].rival = rv.rival;
      // ミドル7月は副タイプの杯も出す(社長 2026-12-26 r1223-990: 副タイプの記念大会の条件になる杯が日程に無く、出る道が無かった)。
      //   ふつうのライバルのくじのあとに足すので、主タイプの杯・並び・ライバルは前のまま(途中の育成で開いても変わらない)
      if (p.key === 'middle' && m === 7) { const t = TYPE_OF[s.species]; const sys = t && t.sub !== t.main ? t.sub : null; if (sys && CUP_SYS[sys] && !list.some(c => c.sys === sys)) { const star = CUP_STAR[p.key]; list.push({ id: `${p.key}:${m}:${sys}:${star}`, sys, star, name: cupNameAt(p.key, m, list.length, sys) || sys, prize: cupPrizeOf(p.key, m, sys, star), index: list.length }); } }
""")
sub('data/monhero-success.js',"「うちのタイプの1つ」だけ","「うちの主タイプと副タイプ」だけ")
sub('src/parts/56-monsuc-omakase-ai.jsx',"    s = y.state;\n    noteTechs();\n  }\n","    s = y.state;\n    // 能力ポイントは4ターンごとに配る(社長 2026-12-26 r1223-989。前は最後だけで、大会に弱いまま出ていた)。残りは今までどおり最後に配る\n    if (!s.over && s.turn % MSX_OMA_PTS_EVERY === 0 && typeof SUC.autoPts === 'function') { const q = SUC.autoPts(s); if (ok(q)) s = q.state; }\n    noteTechs();\n  }\n")
sub('src/parts/56-monsuc-omakase-ai.jsx',"const MSX_OMA_GAIN = 0.58;","const MSX_OMA_GAIN = 0.58;\nconst MSX_OMA_PTS_EVERY = 4; // 能力ポイントを配る間隔(ターン)")

# S03(r1223-997): 「どんより」の間は甘え度・恐れ度が動かないので、ブリーダーライセンスを使えないようにする(減らない)
sub('data/monhero-success.js',"      if (it.fruit && !fruitDayOk(s)) return { state: s0, out: { ok: false, why: 'fruit-day' } };\n","      if (it.fruit && !fruitDayOk(s)) return { state: s0, out: { ok: false, why: 'fruit-day' } };\n      if (loyalItemStop(s, it)) return { state: s0, out: { ok: false, why: 'utsu' } };\n")
sub('data/monhero-success.js',"    const itemUsable = (s, key) => { const it = ITEMS[key]; if (!it || it.use !== 'during' || it.gives || !s || s.over) return false;","    // 甘え度・恐れ度だけを上げる物(ブリーダーライセンス)は、「どんより」の間は何も上がらない。減るだけになるので使わせない(社長 2026-12-26 r1223-997)\n    const loyalItemStop = (s, it) => Boolean(s && s.yosu && s.yosu.utsu && (it.ama || it.fear || it.loyal) && !it.cure);\n    const itemUsable = (s, key) => { const it = ITEMS[key]; if (!it || it.use !== 'during' || it.gives || !s || s.over) return false; if (loyalItemStop(s, it)) return false;")
sub('src/parts/56-monhero-success-main.jsx',"? 'この日はトレーニングできないので使えない' : 'いまは使えない')","? 'この日はトレーニングできないので使えない' : s.yosu && s.yosu.utsu && SUC.ITEMS && SUC.ITEMS[t.id] && (SUC.ITEMS[t.id].ama || SUC.ITEMS[t.id].fear) ? '「どんより」の間は使えない' : 'いまは使えない')")
