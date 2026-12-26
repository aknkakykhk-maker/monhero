'use strict';

// 見本の間だけの状態。ゲームの保存と通信には触れない。
const images = '../../../monster-hero/images/';
const names = {mua:'みゅあ', kiki:'きき', atsu:'あつ', kyuko:'きゅうこ', sorashido:'ソラシド', momosuke:'ももすけ', dra:'ドラ', erubin:'えるびん'};
const order = ['mua','kiki','momosuke','dra','atsu','kyuko','sorashido','erubin'];
// data/assistants.js の各助手のあいさつ
const lines = {
  "mua": "困ったことがあったら、あたしに聞いてね♪",
  "kiki": "困ったことがあったら、いつでも私に聞いてくださいね。",
  "momosuke": "困ったことがあったら、ももに聞いてもいいよ？ ……ま、聞くよね♡",
  "dra": "おでに聞いてくれてもええんやで。膝以外もちゃんと役に立つからな。えへへ",
  "atsu": "困ったら呼んで。とりあえず一緒になんとかしよ！",
  "kyuko": "ほい！ 困ったら呼んでねぇ。組み方なら任せて笑",
  "sorashido": "呼びましたか？笑 攻略のことなら自分に聞いてください！",
  "erubin": "おけ！ 呼んでくれてありがとう☺️"
};
const main = document.querySelector('main');
const tabs = [['home','家'],['town','町'],['friend','友情'],['mail','フレンド'],['pet','マスモン']];
// data/assistants.js の kiki-mua-1。「ひめちん」はみゅあの呼び方。
const story = [
  ['みゅあ','ひめちん、今日のおやつ何にする？ あたしはいちごのやつ一択ぢゃん♪','happy','normal'],
  ['きき','私はチョコがいいでつ♪ 半分こしましょうか','happy','happy'],
  ['みゅあ','さすがひめちん、わかってる〜！','excited','happy']
];
let view = 'home', historyStack = [], member = 'mua', line = 0;
let photo = false, present = '', invited = false, letters = 3, pet = false;
const talked = new Set();
let choice = '';
const landscape = matchMedia('(orientation:landscape)');
const item = key => '<img alt="" src="'+images+'home-refresh/items/'+key+'.webp">';
const btn = (id, label, cls='') => '<button class="'+cls+'" data-act="'+id+'">'+label+'</button>';
const big = (id,label) => btn(id,label,'primary');
const row = (...parts) => '<div class="row">'+parts.join('')+'</div>';
const info = (title,desc='') => '<div class="info"><strong>'+title+'</strong>'+(desc?'<small>'+desc+'</small>':'')+'</div>';
const heading = (title,place) => '<div class="title">'+title+'<small>'+place+'</small></div>';
function cast(id, expression, cls) {
  const path = id==='dra' ? 'dra_happy' : 'fullbody/'+id+'__'+expression;
  return '<img alt="'+names[id]+'" class="cast '+cls+'" src="'+images+'assistant/'+path+'.webp">';
}
const pair = (left='happy',right='wink',speaker='') => cast('mua',left,speaker==='みゅあ'?'speaking':'') + cast('kiki',right,'right '+(speaker==='きき'?'speaking':''));
const kitchen = heading('みゅあときき','おやつ屋さん');
const house = () => btn('home','家へ');
const awake = () => btn('rooms','みんなの部屋','compact');
const progress = () => '<span class="track"><i style="width:'+(photo?100:50)+'%"></i></span>';
const points = () => 40 + (photo?10:0) + (present?5:0);
function roster() {
  const face = id => '<img class="face" alt="" src="'+images+'assistant/face/'+(id==='mua'?'myua':id)+'_happy.PNG">';
  return '<div class="roster">'+btn('rooms','みんなの部屋','group')+'<div class="people">'+
    Object.keys(names).map(id=>btn('room-'+id,face(id)+names[id])).join('')+'</div></div>';
}

// 現行の家の等倍の表示に合わせ、元の部屋と掲示板の位置を押せるようにする。
function rooms() {
  const width = main.getBoundingClientRect().width;
  const wide = matchMedia('(orientation:landscape)').matches && width>=844;
  const [size,w,h,top,xBoard,yBoard,wBoard,hBoard] = wide ? [844,108.5,76,36,14,203,232,44]
     : width>=390 ? [390,90,114,46,14,289,195,54] : [320,72.5,92,46,14,245,164.8,48];
  const hot = (act,label,x,y,w,h) => '<button aria-label="'+label+'" data-act="'+act+
    '" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px"></button>';
  return '<div class="map"><img alt="助手の家" src="art/house-'+size+'.png">'+
    order.map((id,i)=>hot('room-'+id,names[id]+'の部屋',6+i%4*(w+6),top+Math.floor(i/4)*(h+6),w,h)).join('')+
    hot('board','今日あったこと',xBoard,yBoard,wBoard,hBoard)+'</div>';
}

function show(title,art,controls,cls='kitchen',bg='') {
  document.querySelector('h1').textContent=title;
  document.querySelector('#back').textContent=view==='home'?'← 戻る':historyStack.length?'← 戻る':'← 家へ';
  document.querySelector('footer').innerHTML=tabs.map(([key,label])=>
    '<button data-act="'+key+'"'+(key===view||key==='home'&&!tabs.some(t=>t[0]===view)?' aria-current="page"':'')+'>'+label+'</button>').join('');
  main.innerHTML='<section class="scene '+cls+'">'+art+'</section><section class="panel" aria-live="polite">'+controls+'</section>';
  if(bg) main.firstElementChild.style.backgroundImage='url("'+images+bg+'")';
  main.scrollTop=0;
  if (view==='home' || view==='story') {
    const stage = main.firstElementChild;
    const figures = Array.from(stage.querySelectorAll('.cast'));
    stage.classList.add('waiting');
    Promise.allSettled(figures.map(img => img.decode())).then(()=>{
      if (!stage.isConnected) return;
      stage.classList.remove('waiting');
      if (view==='home' && !photo) stage.classList.add('greet');
    });
  }
}
function render() {
  const watch = big('story',photo?'話を見返す':'2人を見る <small>友情＋</small>');
  const openPhoto = big('zoom','写真を開く');
  const gift = btn('gift',item('peer_gift')+(present?'贈った物':'贈る'));
  const album = btn('album','<em>'+(photo?'1枚':'あと1種類')+'</em>'+(photo?'思い出':'次の写真')+'<small>おやつの台所</small>'+progress(),'info');
  switch(view) {
    case 'home':
      return show('家',pair()+kitchen, watch+row(gift,btn('talk','話す'),btn('invite',invited?'約束':'誘う'))+
        row(album,btn('mail',item('solo_letter')+'手紙 '+letters+'通','letter'))+roster()+awake());
    case 'story': {
      const [speaker,words,a,b]=story[line];
      return show('今のふたり',pair(a,b,speaker)+kitchen,
        info('<em>'+(line+1)+' / 3</em>'+speaker,words)+big('next',line===2?(photo?'写真を見る':'写真に残す'):'つづき'));
    }
    case 'result':
      return show('思い出','<button class="photo" data-act="zoom" aria-label="おやつの台所の写真を開く"><span class="shot kitchen">'+pair()+'</span><strong>おやつの台所　 みゅあときき</strong></button>',
        info('おやつの台所','思い出アルバム　1枚')+openPhoto+row(gift,house()));
    case 'zoom':
      return show('おやつの台所',pair(),row(btn('story','話を見返す'),house()),'kitchen big');
    case 'album':
      return show('アルバム',pair()+kitchen,info('おやつの台所',photo?'写真を1枚集めました':'2人の話をあと1種類見ると写真に')+(photo?openPhoto:watch)+house());
    case 'gift':
      return show('2人に贈る',pair('happy','happy')+kitchen+(present||choice?'<span class="offering">'+item((present||choice)==='ケーキ'?'peer_cake':'peer_tea')+'</span>':''),present?
        info('2人に'+present+'を贈りました','友情＋5')+house():
        choice ? info('みゅあとききへ',choice+'を1つ　友情＋5')+big('give',choice+'を贈る')+btn('change','選び直す'):
        info('みゅあとききへ','どちらか1つ　友情＋5')+row(btn('cake',item('peer_cake')+'ケーキ'),btn('tea',item('peer_tea')+'お茶'))+house());
    case 'talk':
      return show('話す',pair()+kitchen,info('どちらの部屋へ行く？')+row(btn('room-mua','みゅあ'),btn('room-kiki','きき'))+house());
    case 'invite':
      return show('誘う',pair()+kitchen,invited?info('16:00　中庭で待ち合わせ','みゅあとききを誘いました')+house():
        info('次の予定','16:00に2人を中庭へ誘います')+big('promise','2人を誘う')+house());
    case 'rooms':
      return show('みんなの部屋',rooms(),info('助手の家','今日はみゅあとききがおやつ屋さんへ')+big('home','今のふたりへ'),'house');
    case 'board':
      return show('今日あったこと',pair()+kitchen,info('みゅあときき',[photo?'写真 1枚':'おやつ屋さんでひと休み',present,invited?'中庭の約束':''].filter(Boolean).join('　'))+(photo?openPhoto:watch)+house());
    case 'room': {
      const id=member;
      return show(names[id]+'の部屋',cast(id,'happy','alone'),info(names[id],talked.has(id)?lines[id]:'部屋でひと休み')+
        (talked.has(id)?big('rooms','みんなの部屋'):big('hello',names[id]+'と話す'))+house(),'room','life-room/'+id+(landscape.matches?'-yoko-day.webp':'-tate-day.webp'));
    }
    case 'friend':
      return show('友情',pair()+kitchen,info('友情 Lv1　'+points()+' / 100','みゅあときき')+watch+row(gift,btn('album','アルバム')));
    case 'town':
      return show('町',pair()+kitchen,info('おやつ屋さん','15:00　みゅあときき')+big('invite',invited?'約束を見る':'次の予定を組む')+house());
    case 'mail':
      return show('フレンド',pair()+kitchen,info('届いた手紙　'+letters+'通',letters?'「今日のおやつ、おいしかったよ！」':'お礼を伝えました')+(letters?big('thanks','3人にお礼（見本）'):'')+house());
    case 'pet':
      return show('マスモン','<img class="cast alone" src="'+images+'monster-body-s/MelWhip.webp" alt="ほいっぷちゃん">',
        info('ほいっぷちゃん',pet?'元気にとびはねた！':'みゅあのマスモン')+(pet?'':big('cheer','応援する'))+house(),'room','life-room/mua-tate-day.webp');
    case 'exit':
      return show('家の見本',pair()+kitchen,info('今のふたり','記録はこのページを開いている間だけ')+big('home','家に戻る')+btn('reset','最初から試す'));
  }
}
function act(id){
  if(id==='reset'){ location.reload(); return; }
  if(id==='back' && choice && view==='gift'){ choice=''; }
  else if(id==='back'){ view=historyStack.pop() || (view==='home'?'exit':'home'); }
  else if(id==='next'){
    if(line<2) line++;
    else { photo=true; view='result'; historyStack=[]; }
  }
  else if(id==='cake'||id==='tea') choice=id==='cake'?'ケーキ':'お茶';
  else if(id==='change') choice='';
  else if(id==='give'&&choice) { present=choice; choice=''; }
  else if(id==='hello') talked.add(member);
  else if(id==='promise') invited=true;
  else if(id==='thanks') letters=0;
  else if(id==='cheer') pet=true;
  else {
    if(id===view) return;
    choice='';
    if(tabs.some(t=>t[0]===id)) historyStack=[];
    else historyStack.push(view);
    if(id.startsWith('room-')) {member=id.slice(5); id='room';}
    if(id==='story') line=0;
    view=id;
  }
  render();
  if (document.activeElement===document.body) main.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-act]');
  if(button) act(button.dataset.act);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape') act('back');});
window.addEventListener('resize',()=>{if(view==='rooms'||view==='room') render();});
render();
