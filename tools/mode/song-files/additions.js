// 新曲では曲ファイルの第3引数が一覧の正本。旧曲の順番や時刻切り替えの表には触れない。
'use strict';
const difficulties = ['EASY','NORMAL','HARD','EXPERT','MASTER'];
const quote = text => "'" + text.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\r/g,'\\r').replace(/\n/g,'\\n') + "'";
function mhSongNoteName(id, diff) {
  return 'mhNew_' + id + diff[0] + diff.slice(1).toLowerCase() + 'Notes';
}
const toName = mhSongNoteName;

function append(text, table, row, end) {
  const start = text.indexOf('const ' + table);
  const at = text.indexOf('\n' + end, start);
  if (start < 0 || at < 0 || !text.slice(start,at).trimEnd().endsWith(',')) throw Error('挿入位置が不正です ' + table);
  return text.slice(0,at) + '\n  ' + row + ',' + text.slice(at);
}

function withVersion(common,id,version) {
  const {original,label,originalLabel='原曲'} = version;
  if (!/^[a-z0-9_]+$/.test(original) || !label || !common.includes("songId:'"+original+"'") || id===original)
    throw Error('別の版の元になる曲と名前を確認してください '+id);
  const row = '['+quote(id)+','+quote(label)+']';
  const start = common.indexOf('const RHYTHM_SONG_VERSION_GROUPS=');
  const end = common.indexOf('\n]);',start);
  if (start<0 || end<0) throw Error('曲の組の表がありません');
  const group = common.slice(start,end).split('\n').find(line=>line.includes('['+quote(original)+','));
  if (!group) {
    return append(common,'RHYTHM_SONG_VERSION_GROUPS',
      'Object.freeze([['+quote(original)+','+quote(originalLabel)+'],'+row+'])',']);');
  }
  if (!group.trimEnd().endsWith(']),')) throw Error('元の曲の組を確認してください '+original);
  return common.replace(group,()=>group.slice(0,group.lastIndexOf(']),'))+','+row+']),');
}

function extend(common, additions) {
  const orders = new Set();
  for (const [id,meta] of [...additions].sort((a,b) => a[1].order - b[1].order)) {
    const { order, displayName, bgmTrackId, artwork, durationMs, levels, judgeLevels, beats, climax } = meta;
    if ((meta.trackId && !/^[a-z0-9_]+$/.test(meta.trackId)) || common.includes("songId:'"+id+"'") || !Number.isSafeInteger(order) || orders.has(order) ||
        !displayName || typeof displayName !== 'string' || !/^[a-z0-9_]+$/.test(bgmTrackId||'') ||
        !Number.isSafeInteger(durationMs) || durationMs <= 0 || !Array.isArray(beats) || beats.length < 3 ||
        !beats.slice(0,3).every(Number.isFinite) || !Array.isArray(climax) || !levels)
      throw Error('曲の一覧情報が不正です ' + id);
    orders.add(order);
    const key = /^\d/.test(id) ? quote(id) : id;
    const hell = Object.hasOwn(levels, 'HELL');
    const diffs = hell ? difficulties.concat('HELL') : difficulties;
    const lines = [];
    const table = (values, keys) => {
      if (!keys.every(key => Number.isSafeInteger(values[key]) && values[key] > 0)) throw Error('難易度が不正です ' + id);
      return key + ':Object.freeze({' + keys.map(key => key + ':' + values[key]).join(',') + '})';
    };
    const chart = key => 'mhChart(' + (key === 'HELL' ? levels[key] : 1) + ',' + toName(id,key) + ',' + durationMs + ',6)';
    for (const diff of diffs) {
      const name = toName(id,diff);
      const args = 'mhTap,mhHoldV2,mhFlick,mhSlideV2' + (diff==='HELL' ? ',mhSkyTap,mhSkyFlick,mhSkySlide' : '');
      lines.push('const '+name+'=mhLazyNotes(mhSongPart('+quote(id)+','+quote(name)+'),'+args+');');
    }
    const info = 'displayName:'+quote(displayName)+',bgmTrackId:'+quote(bgmTrackId)+',';
    let art = '';
    if (artwork) {
      if (!/^images\/song-art\/[\w.-]+\.jpe?g$/.test(artwork)) throw Error('ジャケットの場所が不正です '+id);
      if (meta.thumbHash) {
        if (!/^-?[a-f0-9]{12}$/.test(meta.thumbHash)) throw Error('ジャケットの指紋が不正です '+id);
        const name = artwork.split('/').pop();
        const row = JSON.stringify(name)+': "images/song-art-thumbs/'+name+'"';
        if (!meta.thumbHash.startsWith('-') && !common.includes(JSON.stringify(name)+': "images/song-art-thumbs/'))
          common = append(common,'RHYTHM_SONG_ART_THUMBS = {',row,'};');
      }
      art = 'artwork:'+quote(artwork)+',';
    }
    if (meta.lyricCards) {
      if (!Array.isArray(meta.lyricCards) || !meta.lyricCards.length ||
          !meta.lyricCards.every(file=>/^images\/song-lyrics\/[\w.-]+\.jpe?g$/.test(file)))
        throw Error('歌詞カードの場所が不正です '+id);
      common = append(common,'RHYTHM_SONG_LYRIC_CARDS',key+':Object.freeze(['+meta.lyricCards.map(quote).join(',')+'])','});');
    }
    if (meta.version) common = withVersion(common,id,meta.version);
    const subtitle = meta.subtitle ? 'subtitle:'+quote(meta.subtitle)+',' : '';
    const entry = 'Object.freeze({songId:'+quote(id)+','+info+subtitle+art+'difficulties:Object.freeze({'+
      difficulties.map(d=>d+':'+chart(d)).join(',')+'})})';
    common = append(common,'RHYTHM_SONG_ENTRIES',entry,'];');
    common = append(common,'RHYTHM_SONG_BEATS',key+':'+JSON.stringify(beats),'});');
    common = append(common,'RHYTHM_SONG_CLIMAX',key+':'+JSON.stringify(climax),'// </rhythm-song-climax>');
    common = append(common,'RHYTHM_CHART_LEVELS',table(levels,difficulties),'// </rhythm-chart-levels>');
    if (judgeLevels) common = append(common,'RHYTHM_CHART_JUDGE_LEVELS',table(judgeLevels,diffs),'});');
    if (hell) {
      const name = 'mhNew_'+id+'HellChart';
      lines.push('const '+name+'='+chart('HELL')+';');
      const marker = 'const RHYTHM_HELL_CHARTS=Object.freeze({';
      if (!common.includes(marker)) throw Error('HELL の表がありません');
      common = common.replace(marker,marker+key+':'+name+',');
      const description = meta.debugDescription ? 'debugDescription:'+quote(meta.debugDescription)+',' : '';
      const proto = 'Object.freeze({songId:'+quote(id+'_hell_debug')+',displayName:'+quote(displayName)+
        ",subtitle:'HELL',"+description+'bgmTrackId:'+quote(bgmTrackId)+','+
        'difficulties:Object.freeze(Object.fromEntries(RHYTHM_PLAY_DIFFICULTIES.map(({id})=>'+
        "[id,rhythmChartOnRoad(id==='HELL'?"+name+':emptyRhythmChart())])))})';
      common = append(common,'RHYTHM_PROTO_SONGS',proto,']);');
    }
    common = append(common,'RHYTHM_DEMO_SONG_IDS',quote(id),']);');
    const index = common.indexOf('const RHYTHM_CHART_LEVELS =');
    common = common.slice(0,index) + lines.join('\n') + '\n' + common.slice(index);
  }
  return common;
}
module.exports = { extend, toName, quote };
