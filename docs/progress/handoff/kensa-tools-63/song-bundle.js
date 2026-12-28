const fs=require('fs'),S=process.argv[2];const t=fs.readFileSync(S+'/kN/monster-hero/src/parts/39-rhythm-song-owned.jsx','utf8');
const P=eval('('+/RHYTHM_SONG_PRICES = Object.freeze\((\{[^}]*\})/.exec(t)[1]+')'),B=eval('('+/RHYTHM_SONG_BUNDLE_OWNER = Object.freeze\((\{[^}]*\})/.exec(t)[1]+')');
process.chdir(S+'/kN');const R=require(S+'/kN/tools/mode/rhythm-runtime-notes.js').loadRuntime().RHYTHM_SONGS;const by={};R.forEach(s=>(by[s.displayName]=by[s.displayName]||[]).push(s.songId+(s.subtitle?'('+s.subtitle+')':'')+':'+(B[s.songId]?'組→'+B[s.songId]:P[s.songId]||'無料')));
for(const k in by)if(by[k].length>1)console.log(k,by[k].join(' / '));
