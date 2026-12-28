// モンヒロビートから戻ったときに、バトルのBGMが鳴り直す作りになっているかを見張る。
//
//   node tools/audio/rhythm-return-bgm-check.js
//
// 2026-09-07・ユーザー報告「バトルの勇者モン選択時でのデフォ曲が変わってる」。
//
// モンヒロビートの画面はBGMのキーを持たない(BGM_STATE_MAP にも RUN_PHASE_STATES にも無い)ので、
// 開いているあいだバトルのBGMは止まる。ところが戻ってきたときの判定が
// 「直前のBGMを維持(__keep_battle_bgm__)」だったため、維持すべき曲が無いまま無音で戻っていた。
//
// 音そのものはこの環境で鳴らせない(Audio_ はモジュールの中で、外から掴めない)ため、
// 判定の作りを静的に見る。
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const files = [
  path.join(root, 'monster-hero/src/parts/60-app.jsx'),
  path.join(root, 'monster-hero/game-system.compiled.js'),
];

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

for (const file of files) {
  const rel = path.relative(root, file);
  const src = fs.readFileSync(file, 'utf8');
  const compact = src.replace(/\s+/g, '');

  check(`${rel}: 「維持を使わない」で曲を選び直せる`,
    /const bgmKeyForState = \(state, currentWave, enemyId, wavesDone, isGameOver, allowKeep = true\)/.test(src));
  // 「維持」を返すのは3か所。どれも allowKeep を通っていること
  const keeps = (src.match(/return '__keep_battle_bgm__';/g) || []).length;
  const guarded = (src.match(/if \(allowKeep && [^\n]*__keep_battle_bgm__/g) || []).length;
  check(`${rel}: 「維持」を返す判断はすべて allowKeep を通る`, keeps > 0 && guarded === keeps, `${guarded}/${keeps}`);

  check(`${rel}: モンビーで止めたことを覚えている`,
    src.includes('const bgmSuspendedByRhythmRef = useRef(false);')
    && compact.includes('bgmSuspendedByRhythmRef.current=rhythmScreenOpen||cardScreenOpen||quickAnywhereScreenOpen;'));
  check(`${rel}: 戻った最初の1回は維持せず鳴らし直す`,
    /key === '__keep_battle_bgm__' && bgmSuspendedByRhythmRef\.current/.test(src)
    // 生成物は `(waveHistory || [])` のように空白が入るので、空白を潰してから見る
    && compact.includes('bgmKeyForState(gameState,wave,enemy?.id,(waveHistory||[]).length>0,hp<=0||gaveUp,false)'));
  check(`${rel}: モンビーの開け閉めでBGMを見直す`,
    // 2026-10-18: 依存の並びの後ろに eventLineBgm などが足されても、rhythmScreenOpen が入っていれば同じ
    /autoBgmOverride, rhythmScreenOpen(?:, [A-Za-z_$][\w$]*)*\]\);/.test(src));

  // 前提: モンビーの画面はBGMのキーを持たない(だから止まる)
  if (file.includes('/src/')) {
    const map = src.slice(src.indexOf('const BGM_STATE_MAP = {'), src.indexOf('};', src.indexOf('const BGM_STATE_MAP = {')));
    // 「これまでの記録」(RHYTHM_HISTORY・2026-09-22)は演奏の画面ではなく、HOMEの曲を続けるよう意図して足された。
    // 演奏まわりの画面(曲えらび・演奏・リザルトなど)がキーを持たないことを見る
    // モードえらび(RHYTHM_MODE_SELECT・2026-10-03・ユーザー指示「新しい画面が出るから初期BGMもアレンジも追加」)も
    // 自分の曲(rhythmModeSelect)を鳴らす。演奏の画面ではなく、戻ったときはモンビーを開いていた扱いで鳴らし直すので壊れない
    // マスモン一覧(RHYTHM_MASU_BEAT・2026-10-07・ユーザー指示「マスモン一覧(モンヒロビート)のBGM」)も自分の曲を鳴らす(いまは M/B管理と同じ曲)。
    // 演奏の画面ではなく、モードえらびと同じく戻ったときは鳴らし直すので壊れない
    // ビートダンジョン(RHYTHM_DUNGEON・2026-12-10)の入口・地図・強化・結果も、モードえらびと同じ曲を鳴らす(演奏の画面ではない)
    // 入口まとめ(RHYTHM_HUB)とビートクエスト(RHYTHM_QUEST・2026-12-11)の画面も、ダンジョンと同じ曲を鳴らす(演奏の画面ではない)
    const RHYTHM_KEYS_WITH_BGM = ['RHYTHM_HISTORY', 'RHYTHM_MODE_SELECT', 'RHYTHM_MASU_BEAT', 'RHYTHM_DUNGEON', 'RHYTHM_ENDLESS', 'RHYTHM_HUB', 'RHYTHM_QUEST'];
    const rhythmKeys = [...map.matchAll(/\b(RHYTHM_[A-Z_]+)\s*:/g)].map(m => m[1]).filter(k => !RHYTHM_KEYS_WITH_BGM.includes(k));
    check(`${rel}: モンビーの画面はBGMのキーを持たない（止まるのが前提）`, rhythmKeys.length === 0, rhythmKeys.join(', '));
  }

  // ===== 負けたときの音は、モンビーを開いていても鳴らす(2026-09-12・ユーザー指示) =====
  // 「モンビー中に負けると負けたときの音がなるんだけどこれは負けたって分かりやすいから
  //   仕様として残しといてほしい」。
  // モンビーの画面はBGMのキーを持たないので、ふつうは何も鳴らない。それでも負けたときだけ
  // 鳴るのは、bgmKeyForState が **画面を見るより先に** 負けを見ているから。
  // ★この順番が入れ替わると、モンビー中に負けても無音になり、裏で負けたことに気づけなくなる。
  //   画面の一覧(BGM_STATE_MAP)へモンビーを足す形で直そうとすると必ず壊れるので、ここで固定する。
  {
    const head = src.indexOf('const bgmKeyForState = (state,');
    const gameOverAt = src.indexOf('if (isGameOver) return bgmArrangement.gameOver;', head);
    const firstScreenAt = src.indexOf("if (state === 'HOME'", head);
    check(`${rel}: 負けたときの曲は、画面を見るより先に決まる（モンビー中でも鳴る）`,
      head >= 0 && gameOverAt > head && firstScreenAt > gameOverAt,
      `負け判定=${gameOverAt - head} / 画面判定=${firstScreenAt - head}`);
    // SEではなくBGMで鳴っているので、モンビー中のSE消音(rhythmSeMuted)には巻き込まれない。
    // 生成物は書き方が変わるので、編集元だけで見る
    if (file.includes('/src/')) {
      check(`${rel}: モンビー中のSE消音に巻き込まれない（負けの音はBGM側）`,
        /Audio_\.setSeVolume\(\(\(ultraEcoSession && !cardScreenOpen\) \|\| rhythmSeMuted(?: \|\| assistantLifeRunMuted)?\) \? 0 : (?:seVolume|bqSeOwn)\)/.test(src) // 助手ライフの裏クイック中も0(2026-11-24 r1119-164 で戻す条件を揃えた)
        && !/setSeVolume[\s\S]{0,200}isGameOver/.test(src));
    }
  }
}

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
