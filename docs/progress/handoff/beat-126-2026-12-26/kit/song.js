return await ev(async()=>{const spot=BEAT_QUEST_TRAIN_SPOTS[1][0];const p=beatQuestTrainLord(spot,1);const b=beatQuestTurnStart({party:{members:[{sp:'Mocchi',exp:0}],bank:{},techs:{}},boss:p,tier:2,progression:true,ch:1});b.run={step:0,foes:[p],seed:5,train:spot.id};
 const A=Audio_,keep={};for(const k of['isQuestPartKept','hasQuestClip','keepQuestClips','prepareQuestClip','questWholeSong','isQuestNetFull'])keep[k]=A[k];const out={予告:p.songId,wait:[],whole:[],wantOk:[]};
 try{A.keepQuestClips=()=>{};A.prepareQuestClip=()=>new Promise(()=>{});A.isQuestNetFull=()=>false;
 const reset=()=>Object.assign(BEAT_QUEST_DRAW,{key:'',used:[],last:'',lastAt:'',next:null,spare:null});
 for(let i=0;i<3;i++){reset();A.questWholeSong=()=>'';A.hasQuestClip=()=>false;A.isQuestPartKept=c=>!!c&&c.id==='zenbu_hissatsuwaza#0'||!!c&&/^coconatsu#1/.test(c.id);beatQuestSongWarm(b);out.wait.push(beatQuestSongTake(b).songId);}
 for(let i=0;i<3;i++){reset();A.isQuestPartKept=()=>false;beatQuestSongWarm(b);const f=beatQuestSongTake(b).songId;out.wantOk.push(f);}
 // 先読みが間に合わない2回目: 前の1つをもう一度使う
 reset();A.hasQuestClip=()=>false;beatQuestSongWarm(b);const s1=beatQuestSongTake(b);A.hasQuestClip=id=>id===s1.clip.id;const seq=[s1.songId];for(let i=0;i<3;i++){beatQuestSongWarm(b);seq.push(beatQuestSongTake(b).songId);}out.repeat=seq;
 }finally{for(const k in keep)A[k]=keep[k];Object.assign(BEAT_QUEST_DRAW,{key:'',used:[],last:'',lastAt:'',next:null,spare:null});}
 return out;});
