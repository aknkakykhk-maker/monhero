// 新曲だけを対象に、従来の譜面作成ツールが全曲版に書いた結果を曲別の正本へ戻す。
// 全曲を再構成して完全に一致する場合に限る。ほかの曲や共通処理への変更は取り込まない。
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {readSongs, assemble, sourceFile, run, withSway, singularity} = require('./build');
const {extend, toName} = require('./additions');
const game = path.resolve(__dirname, '../../../monster-hero');
const read = file => fs.readFileSync(file,'utf8');
const diffs = meta => ['EASY','NORMAL','HARD','EXPERT','MASTER',...('HELL' in meta.levels ? ['HELL'] : [])];

function format(id, meta, parts) {
  const entries = diffs(meta).map(key => {
    const name = toName(id,key);
    const marker = (meta.trackId || id).replace(/_/g,'-')+'-v3-'+key.toLowerCase()+'-notes';
    const args = key === 'HELL' ? 't,h,f,s,T,F,S' : 't,h,f,s';
    return key + ':' + (parts ? parts.get(name).text :
      '('+args+')=>[\n// <'+marker+'>\n// </'+marker+'>\n]');
  });
  return "mhRegisterSong('"+id+"',{\n"+entries.join(',\n')+'\n},'+JSON.stringify(meta,null,2)+');\n';
}

function render(songs) {
  const common = require('../../image/stamp-host')(extend(read(sourceFile),songs.additions),sourceFile);
  return assemble(common,songs.parts);
}

function collect(id, source, songs) {
  const meta = songs.additions.get(id);
  if (!meta) throw Error('追加曲の正本がありません '+id);
  const names = diffs(meta).map(d=>toName(id,d));
  const data = vm.runInNewContext(source+'\n;({notes:['+names.map(n=>n+'.build').join(',')+'],'+
    'levels:RHYTHM_CHART_LEVELS["'+id+'"],hell:RHYTHM_HELL_CHARTS["'+id+'"]?.level,'+
    'climax:RHYTHM_SONG_CLIMAX["'+id+'"]})',{}, {timeout:15000});
  const parts = new Map(songs.parts), additions = new Map(songs.additions);
  names.forEach((name,i)=>parts.set(name,{id,text:Function.prototype.toString.call(data.notes[i])}));
  const levels = {...data.levels};
  if ('HELL' in meta.levels) levels.HELL=data.hell;
  const next = {...meta,levels,climax:data.climax};
  additions.set(id,next);
  // 本番の全曲版には、ビルドが SINGULARITY の揺れの表を差し込んである(差し込む前の形のままの物も受け取る)
  const full = render({parts,additions});
  if (source !== full && source !== withSway(full,singularity().sway)) throw Error('対象曲以外の変更、または曲の定義に戻せない差分があります');
  return format(id,next,parts);
}

// 判定(スライドの間隔)と相棒の上手さは、表示の Lv. とは別の控え judgeLevels で動く。無ければいまの Lv. を控えにする。
// 公開したあとは変えない(点が変わる)。公開前に譜面を作り直して Lv. が変わったら、曲ファイルの judgeLevels を消してから collect し直す
function withJudgeLevels(id,text) {
  // 同じ曲の古いファイルがもうあるので、それは読まずに新しい中身だけを読む
  const songs=readSongs({[id+'.js']:text},file=>file!==id+'.js'), meta=songs.additions.get(id);
  return meta.judgeLevels ? text : format(id,{...meta,judgeLevels:{...meta.levels}},songs.parts);
}

function main([op,id,metadata]) {
  if (!/^[a-z0-9_]+$/.test(id||'') || id in Object.prototype) throw Error('曲IDを指定してください');
  const file=path.join(game,'rhythm-charts',id+'.js');
  if (op==='new') {
    run({check:true});
    const text=format(id,JSON.parse(read(metadata)));
    render(readSongs({[id+'.js']:text}));
    fs.writeFileSync(file,text,{flag:'wx'});
  } else if (op==='collect') {
    const songs=readSongs(), meta=songs.additions.get(id);
    if (!meta || read(file)!==format(id,meta,songs.parts)) throw Error('自動で戻せる新曲の形式ではありません '+id);
    const full=read(path.join(game,'data/rhythm-mode.js'));
    const text=withJudgeLevels(id,collect(id,full,songs));
    if (text!==read(file)) {
      fs.writeFileSync(file,text);
      // 控え judgeLevels が足りずに書き足したぶんを全曲版にも入れる(ほかの曲に変更が無いことは collect が確かめ済み)
      fs.writeFileSync(path.join(game,'data/rhythm-mode.js'),withSway(render(readSongs()),singularity().sway));
    }
  } else throw Error('使い方: new <曲ID> <曲情報のJSON> または collect <曲ID>');
  run();
  console.log('曲別の正本と全曲版が一致しました '+id);
}
module.exports={format,collect,render,withJudgeLevels};
if (require.main===module) main(process.argv.slice(2));
