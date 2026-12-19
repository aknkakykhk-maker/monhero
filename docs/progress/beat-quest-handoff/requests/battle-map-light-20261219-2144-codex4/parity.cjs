const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const p='monster-hero/src/parts/60-app.jsx';
const orig=fs.readFileSync(p,'utf8');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'battle-verify-'));
fs.mkdirSync(path.dirname(path.join(dir,p)),{recursive:true});
fs.writeFileSync(path.join(dir,p),orig);
cp.execFileSync('git',['apply',path.join(__dirname,'battle-map.patch')],{cwd:dir});
const trial=fs.readFileSync(path.join(dir,p),'utf8');
const get=(s,id)=>s.match(new RegExp('const '+id+'\\s*=[^;]+;'))[0];
const screens=get(fs.readFileSync('monster-hero/src/parts/29-rhythm-screens.jsx','utf8'),'RHYTHM_PREVIEW_SCREENS');
const names=Function(screens+'return RHYTHM_PREVIEW_SCREENS;')();
const stateList=[...new Set([...names,'PROFILE','BATTLE','HOME','RHYTHM_OPTIONS','RHYTHM_PLAY',...Array.from(orig.matchAll(/gameState\s*===\s*'([A-Z_0-9]+)'/g),m=>m[1])])];
assert.equal(trial.match(/\brhythmHistoryCount\b/g).length,3);
assert.equal(trial.match(/\brhythmPreviewSong\b/g).length,3);
const run=s=>Function('gameState','rhythmMultiPreviewSongId','rhythmSelectedSongId','rhythmWatchAudioOn','rhythmSettings','rhythmHistoryReleased','size',
 screens+`
 let reads=[0,0];
 const RHYTHM_SONGS=['a','b'].map(songId=>({songId,bgmTrackId:'track-'+songId}));
 const rhythmDemoSongs=list=>{reads[0]++;return list};
 const rhythmHistoryEntries=()=>{reads[1]++;return {length:size}};
 ${get(s,'rhythmPreviewSongId')}
 ${get(s,'rhythmPreviewSong')}
 ${get(s,'rhythmPreviewTrackId')}
 ${get(s,'rhythmHistoryCount')}
 return {reads,output:[rhythmPreviewTrackId,gameState==='PROFILE'?rhythmHistoryCount:null]};
 `);
const a=run(orig),b=run(trial);
let tests=0;
for(const screen of stateList)for(const multi of [null,'b'])for(const id of ['a','absent'])for(const watch of [true,false])for(const songPreviewEnabled of [true,false])for(const unlocked of [true,false])for(const size of [0,18,19]){
 const args=[screen,multi,id,watch,{songPreviewEnabled},unlocked,size];
 const r=b(...args);
 assert.deepEqual(r.output,a(...args).output);
 assert.deepEqual(r.reads,[Number(names.includes(screen)),Number(screen==='PROFILE'&&unlocked)]);
 tests++;
}
console.log('PASS',stateList.length,'screen states,',tests,'cases,',names.length,'preview screens');
