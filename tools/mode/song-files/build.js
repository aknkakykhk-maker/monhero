// 曲別の正本から起動用の一覧と、既存の検査・譜面編集ツール用の全曲版を作る。
// 譜面の関数は評価結果で書き直さず、マーカーと改行を含む文字列をそのまま移す。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const {extend,toName} = require('./additions');
const game = path.resolve(__dirname, '../../../monster-hero');
const dir = path.join(game, 'rhythm-charts');
const read = f => fs.readFileSync(f, 'utf8');
const sourceFile = path.join(__dirname, 'common.txt');
const fullFile = path.join(game, 'data/rhythm-mode.js');
const listFile = path.join(game, 'data/rhythm-list.js');

function readSongs(extra = {}, include = () => true) {
  const versions = Object.create(null), parts = new Map(), additions = new Map();
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && include(f));
  for (const file of files.concat(Object.keys(extra)).sort()) {
    const id = file.slice(0,-3), text = extra[file] || read(path.join(dir,file));
    if (!/^[a-z0-9_]+$/.test(id) || id in Object.prototype || versions[id]) throw Error(file);
    const digest = createHash('sha256').update(text).digest();
    versions[id] = [digest.toString('hex').slice(0,12),digest.toString('base64')];
    let registered = false;
    vm.runInNewContext(text, { mhRegisterSong(song, table, meta) {
      if (registered || song !== id) throw Error('曲 ID が違います ' + file);
      registered = true;
      if (meta) additions.set(id,meta);
      if (!Object.keys(table).length) throw Error('空の譜面 ' + id);
      for (const [key, fn] of Object.entries(table)) {
        const name = meta ? toName(id,key) : key;
        if (parts.has(name) || typeof fn !== 'function') throw Error('譜面の重複・形式 ' + name);
        parts.set(name, { id, text: Function.prototype.toString.call(fn) });
      }
    } }, { filename:file, timeout:3000 });
    if (!registered) throw Error('曲が登録されていません ' + file);
  }
  return { versions, parts, additions };
}

function assemble(common, parts) {
  const used = new Set();
  // 旧版の CSS の空行にある字下げも保存する。正本では行末空白をテンプレートの式で明記。
  const legacy = common.replace(/^\$\{'( +)'\}$/gm,'$1');
  const full = legacy.replace(/mhSongPart\('([a-z0-9_]+)','(\w+)'\)/g, (_,id,name) => {
    const part = parts.get(name);
    if (!part || part.id !== id || used.has(name)) throw Error('曲の参照が違います ' + id + '/' + name);
    used.add(name);
    return part.text;
  });
  for (const name of parts.keys()) if (!used.has(name)) throw Error('登録漏れ ' + name);
  return full;
}

// 読み込む前にも必要な件数と、特殊なスクロールの表。元の関数をビルドで実際に使う。
function metadata(full) {
  const ctx = vm.createContext({});
  new vm.Script(full, { filename:'rhythm-mode.js' }).runInContext(ctx);
  return vm.runInContext(`(() => {
    const effects = {}, counts = {};
    for (const [prefix,group,hell] of [['evans',evansScrolledCharts,evansHellScrolledChart],
        ['muItsuwariNoGaika',muItsuwariNoGaikaCharts,muItsuwariNoGaikaHellChart]]) {
      for (const [diff,chart] of Object.entries({...group,HELL:hell})) {
        const name = prefix + diff[0] + diff.slice(1).toLowerCase() + 'Notes';
        const {notes,totalNotes,level,durationMs,laneCount,...extra}=chart;
        effects[name]={totalNotes,extra};
      }
    }
    // 曲えらびの「+ 刻み」も実際の計算を使う。時刻で譜面が替わる曲は前後の両方を収める。
    for (const phase of ['after','before']) {
      globalThis.__MH_RHYTHM_CHART_SWITCH=phase;
      for (const song of [...RHYTHM_SONGS,...RHYTHM_PROTO_SONGS]) {
        const id=song.songId;
        if (phase==='before' && !RHYTHM_SWITCHING_CHARTS[id]) continue;
        const row={};
        for (const [diff,chart] of Object.entries(song.difficulties)) {
          if (!chart) continue;
          row[diff]=[chart.totalNotes,rhythmChartTickCount(song,chart,diff)];
        }
        // 通常曲の HELL は列挙されない。公開可否は実行時の従来の入口が判断する。
        const hell=RHYTHM_HELL_CHARTS[id];
        if (hell) row.HELL=[hell.totalNotes,rhythmChartTickCount(song,rhythmChartOnRoad(hell),'HELL')];
        if (phase==='after') counts[id]=row;
        else counts[id].before=row;
      }
    }
    return { effects, counts };
  })()`,ctx);
}

const hash = s => createHash('sha256').update(s).digest('hex');

// SINGULARITY の視点(data/rhythm-singularity.js・tools/mode/rhythm-singularity-script.js が書く)。
// 起動用の一覧に入れるのは、曲ごとの「見失いやすいノーツの割合」(表示の Lv. に使う)と、ファイルの版だけ。中身は選んだ時に読む
const singularityFile = path.join(game, 'data/rhythm-singularity.js');
function singularity() {
  if (!fs.existsSync(singularityFile)) return { sway:{}, version:null };
  const text = read(singularityFile), digest = createHash('sha256').update(text).digest();
  let songs = {};
  vm.runInNewContext(text, { mhRegisterSingularity(view) { songs = view.SONGS; } }, { filename:'rhythm-singularity.js', timeout:3000 });
  return { sway:Object.fromEntries(Object.entries(songs).map(([id,row]) => [id,row.up])),
    version:[digest.toString('hex').slice(0,12),digest.toString('base64')] };
}
const withSway = (common, sway) => {
  const mark = 'const RHYTHM_SINGULARITY_SWAY=Object.freeze({/*singularity-sway*/});';
  if (!common.includes(mark)) throw Error('common.txt に SINGULARITY の割合の置き場所がありません');
  return common.replace(mark, () => 'const RHYTHM_SINGULARITY_SWAY=Object.freeze(' + JSON.stringify(sway) + ');');
};

// 1曲ずつ行を分け、変更のあった曲だけが差分になるようにする。
const rows = table => '{\n' + Object.entries(table)
  .map(([id,value]) => JSON.stringify(id)+':'+JSON.stringify(value)).join(',\n') + '\n}';

function catalog(common, versions, full, view = singularity()) {
  const { effects, counts } = metadata(full);
  const loader = read(path.join(__dirname,'loader.js'));
  const head = '// tools/mode/song-files/build.js で生成。編集元は common.txt と rhythm-charts/。\n' +
    '// 全曲版 sha256 ' + hash(full) + '\n' + toName.toString() + '\n' +
    'const mhSongVersions=' + rows(versions) + ';\n' +
    'const mhSingularityVersion=' + JSON.stringify(view.version) + ';\n' +
    'const mhSongCounts=' + rows(counts) + ';\n' +
    'const mhSongEffects=' + rows(effects) + ';\n' + loader;
  const body = common
    .replace('const rhythmChartTickCount=(song,chart,difficultyId)=>{',
      '$&const cached=mhListedTicks(song,chart,difficultyId);if(Number.isInteger(cached))return cached;')
    .replace(/^(const \w+Notes=)\((mhSongPart\(.*?\))\)\((mhTap,.*)\);$/gm, '$1mhLazyNotes($2,$3);')
    .replace(/^const sheriruthMasterNotesTrimmed=(.*);$/m, (_,expr) =>
      'const sheriruthMasterNotesTrimmed=mhLazyDerived(()=>'+expr.replace('sheriruthMasterNotes.filter','mhLazyNotesList(sheriruthMasterNotes).filter')+');')
    .replace('const grievousLadyQuiet=notes=>', 'const grievousLadyQuiet=z=>mhLazyDerived(()=>grievousLadyFilter(mhLazyNotesList(z)));\nconst grievousLadyFilter=notes=>')
    .replace('const evansScrolled=chart=>{', 'const evansScrolled=chart=>mhDeferredFx(chart,()=>evansFull(chart));\nconst evansFull=chart=>{')
    .replace('const muItsuwariNoGaikaFxChart=(chart,fx)=>{', 'const muItsuwariNoGaikaFxChart=(chart,fx)=>mhDeferredFx(chart,()=>muFull(chart,fx));\nconst muFull=(chart,fx)=>{');
  // 静かな区間を抜いた件数も、一覧を開くたびに全曲を読まずに出せるようにする。
  const prime = `
((counts)=>{
  for (const song of [...RHYTHM_SONGS,...RHYTHM_PROTO_SONGS]) {
    if (RHYTHM_SWITCHING_CHARTS[song.songId]) continue;
    for (const [diff,chart] of Object.entries(song.difficulties)) {
      const z=mhChartLazyOf(chart);
      if(z && (!z.build.partName || z.build.partName==='sheriruthMasterNotes')) z.count=counts[song.songId][diff][0];
    }
  }
})(mhSongCounts);
`;
  return head + body + prime;
}

function run({check=false}={}) {
  const { versions, parts, additions } = readSongs();
  const view = singularity();
  const common = withSway(require('../../image/stamp-host')(extend(read(sourceFile), additions), sourceFile), view.sway);
  const full = assemble(common, parts);
  const list = catalog(common, versions, full, view);
  // 旧道具で直接書き換えた全曲版や、別の枝から来た譜面を上書きしない。
  if (fs.existsSync(fullFile)) {
    const saved = read(fullFile);
    const previous = fs.existsSync(listFile) && read(listFile).match(/^\/\/ 全曲版 sha256 (\w+)$/m);
    if (saved !== full && (!previous || previous[1] !== hash(saved)))
      throw Error('data/rhythm-mode.js に未反映の変更があります。曲別の正本と差分を確認してください。');
  }
  for (const [file,source] of [[fullFile,full],[listFile,list]]) {
    if (fs.existsSync(file) && read(file) === source) continue;
    if (check) throw Error('曲の生成物が古いです ' + file);
    fs.writeFileSync(file,source);
  }
  return {full,list};
}
module.exports={run,readSongs,assemble,catalog,singularity,withSway,sourceFile};
if(require.main===module)run({check:process.argv.includes('--check')});
