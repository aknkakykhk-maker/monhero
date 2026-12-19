// 選曲時の難易度、画面の曲順、無作為に選ぶ母集団の順番を照合。保存も送信も行わない。
'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm')
const root=path.join(process.argv[2],'monster-hero')
const get=f=>fs.readFileSync(path.join(root,f),'utf8')
const part=n=>get('src/parts/'+n+'.jsx')
const source=part('29-rhythm-screens')
const patch=fs.readFileSync(path.join(__dirname,'gallery.patch'),'utf8')
function alter(){
 const diff=patch.split('\n').slice(3,-1)
 const extract=sign=>diff.filter(l=>l[0]===' '||l[0]===sign).map(l=>l.slice(1)).join('\n')
 const a=extract('-'), b=extract('+')
 assert.equal(source.split(a).length,2)
 return source.replace(a,b)
}
function take(s,a,b){
 const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i)
 return s.slice(i,j)
}
const check=src=>`(difficulty,difficulties,songs)=>{
 ${take(src,'const rhythmSongDurationMs=','// footer は')}
 ${take(src,'// 一覧の「楽曲Lv.」は','// ★イベントの対象曲は')}
 const rows=songs.map(s=>[s.songId,rowDifficultyId(s),rowLevel(s)])
 const orders=[]
 for(const sort of ['level','name','length','added'])for(const desc of [false,true]){
   orders.push(rhythmSortSongs(songs,{sort,desc,difficulties,levelOf:rowLevel}).map(s=>s.songId))
 }
 return JSON.stringify({rows,orders})
}`
const js=[
 'const RELEASE_FLAGS={rhythmHell:true}',
 get('data/rhythm-mode.js'),
 part('20-market-notices-help').split('\n').slice(870,873).join('\n'),
 '({all:RHYTHM_SONGS,diffs:RHYTHM_PLAY_DIFFICULTIES,setTime:t=>Date.now=()=>t,baseline:'+check(source)+',trial:'+check(alter())+'})'
].join('\n;\n')
const {all,diffs,setTime,baseline,trial}=vm.runInNewContext(js)
const cutover=Date.parse('2026-09-14T05:00:00+09:00')
let passes=0, songsChecked=0
for(const date of [cutover-1,cutover,cutover+1]){
 setTime(date)
 for(const ds of [diffs,diffs.slice(0,-1),diffs.slice(0,2),[]]){
  for(const d of [null,...ds])for(const songs of [all,all.slice(1,12),[]]){
   assert.equal(trial(d,ds,songs),baseline(d,ds,songs))
   passes++;songsChecked+=songs.length
  }
 }
}
console.log(JSON.stringify({songs:all.length,passes,songsChecked,sortChecks:passes*8}))
