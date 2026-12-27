'use strict';
// 第29話と第30話の共通の舞台。進行はこのページのメモリだけで持つ。
const $ = selector => document.querySelector(selector);
const stage = $('#stage'), actions = $('#actions');
const episode = Number(document.body.dataset.episode);
const art = '../../../../monster-hero/images/';
const images = {
  ribbon:'accessory/kiki-ribbon-N.webp', herb:'success/items/uketsugi-grass.png',
  chest:'ui/beat-quest-lab/fuse-box.webp', note:'beat-quest-materials/bq_mat_note.webp',
  bell:'beat-quest-materials/bq_uniq_bell.webp', takt:'story-guests/takt_face.webp',
  guard:'ui/beat-quest-fx/cover-shield.webp', star:'ui/beat-quest-fx/crit-rainbow-star.webp',
  chere:'monsters/bq-story/30.webp', mua:'assistant/fullbody-view/mua__normal.webp',
  smile:'assistant/fullbody-view/mua__happy.webp', wink:'assistant/fullbody-view/mua__wink.webp'
};
const img = (key, css = '', id = '') =>
  `<img draggable="false" alt="" class="${css}" src="${art + images[key]}" ${id ? 'id="' + id + '"' : ''}>`;
const tag = title => `<div id="tag" class="center label">${title}</div>`;
const status = text => `<div class="center status">${text}</div>`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let view, start, frame, audio, sound = false;
const tune = [523.25, 587.33, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99];

// 見本だけの短い鈴の合図。音の許可はボタンを押した時にだけ求める。
function ring(context, at, pitch, volume = 1) {
  for (const [ratio, gain, time] of [[1,.12,.75],[2.01,.041,.44],[3.97,.015,.18]]) {
    const oscillator = context.createOscillator(), env = context.createGain();
    oscillator.frequency.value = pitch * ratio;
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(gain * volume,at+.012);
    env.gain.exponentialRampToValueAtTime(.0001,at+time);
    oscillator.connect(env).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at+time+.01);
  }
}
function ding(pitch, volume = 1) {
  if (sound) ring(audio, audio.currentTime, pitch, volume);
}
$('#sound').onclick = async () => {
  const button = $('#sound');
  if (!sound) {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
    } catch {
      button.textContent = '音声不可';
      return;
    }
  }
  sound = !sound;
  button.setAttribute('aria-pressed', String(sound));
  button.textContent = sound ? '音あり' : '音なし';
  if (sound) ding(tune[0], .6);
  else audio.suspend();
};
function say(who, text) {
  $('#speaker').textContent = who;
  $('#line').textContent = text;
}
function enter(name, content, alt) {
  movement = null;
  view = name;
  start = performance.now();
  document.body.dataset.view = name;
  stage.innerHTML = content;
  stage.setAttribute('aria-label', alt);
  actions.replaceChildren();
}
function button(id, label, run, css = '', icon = '') {
  const b = document.createElement('button');
  b.id = id;
  b.className = css;
  b.innerHTML = (icon ? img(icon) : '') + label;
  b.onclick = () => {
    const keyboard = b.matches(':focus-visible');
    run();
    wake();
    if (keyboard && !b.isConnected) actions.querySelector('button,a')?.focus({preventScroll:true});
  };
  actions.append(b);
  return b;
}
function end(other) {
  button('again','もう一度',reset);
  const link = document.createElement('a');
  link.className = 'primary';
  link.href = other + '.html';
  link.textContent = '第' + other + '話へ';
  actions.append(link);
}

// 向きを「上、右、下、左」の順で数える。右回りのまま 3 → 4 と増やす。
const direction = n => ['上','右','下','左'][n % 4];
let bow, stem, movement;
function pack(sealed) {
  bow = sealed ? 2 : 3;
  stem = 2;
  movement = null;
  enter(sealed ? 'return' : 'pack',
    img(sealed ? 'wink' : 'mua', 'actor side') +
    `<div id="board">
      <div class="inside"></div>
      ${sealed ? img('chest','lid') : img('herb','','herb')}
      <div id="wrap">${img('ribbon','','bow')}</div>
      <div class="seat label center">${sealed ? 'チェレ' : 'チェレの席'}</div>
      <div class="near label center">みゅあ</div>
    </div>` + status(''), '小箱');
  say('みゅあ', sealed ? '向こうから、あとちょっと届かないね。' : '茎もリボンも、チェレのほうだよ♪');
  button('turn','箱を回す', () => spin(1,1), '', 'ribbon');
  if (!sealed) button('leaf','薬草を回す', () => spin(0,1), '', 'herb');
  button('assist','おまかせ', () => {
    spin((4-bow%4)%4, (4-stem%4)%4);
    say('みゅあ', sealed ? 'うん、これで届くね！' : 'うん、どっちもチェレのほうを向いたよ！');
  },'assist');
  button('confirm',sealed ? '小箱を渡す' : 'ふたを閉じる',() => {
    if (bow%4 || stem%4) {
      say('みゅあ', bow%4 ? 'リボン、チェレのほうに回してみよっか？' : 'あと、茎だけ向こうに向けてあげよ！');
      ding(293.66);
      return;
    }
    ding(tune[7]);
    if (sealed) openGift(false);
    else {
      enter('gift',img('smile','actor host') +
        `<div id="gift">${img('chest')}${img('ribbon','seal')}<div class="label center">チェレへ</div></div>` +
        status('箱詰め完了'), 'リボンと宛名を付けた小箱');
      say('みゅあ','うん、届く！ 指先だけで取れるね！');
      end(30);
    }
  },'primary');
  orient(bow,stem);
  describe();
}
function orient(b, s) {
  $('#wrap').style.transform = 'rotate(' + b*90 + 'deg)';
  if ($('#herb')) $('#herb').style.transform = 'rotate(' + (s-2)*90 + 'deg)';
}
function describe() {
  const text = 'リボン　' + direction(bow) + (view === 'pack' ? '　／　茎　' + direction(stem) : '');
  $('.status').textContent = text;
  stage.setAttribute('aria-label', '上はチェレ、下はみゅあ。'+text);
}
function spin(boxSteps, leafSteps) {
  movement = {at:performance.now(), b:bow, s:stem, boxSteps, leafSteps};
  bow += boxSteps;
  stem += leafSteps;
  describe();
  const complete = !(bow%4 || stem%4);
  ding(complete ? tune[7] : boxSteps ? tune[0] : tune[2]);
  if (complete) say('みゅあ', view === 'return' ? 'この箱ね、何にも持ってこなくていいんだよ。' : '茎もリボンも、これで届くね！');
  else if (view === 'return') say('みゅあ','もうちょっとだけ、向こうに回してみよ！');
  else if (!(bow%4)) say('きき','リボンはそのまま、茎だけチェレさんのほうへ♪');
  else say('きき','箱を回すと、中の薬草も一緒に回りまつよ。');
  if (reduced.matches) orient(bow,stem);
}

// 第30話は最後の4ラウンドを抜粋。譜面を弾く部分だけを選択で代用する。
let count, pairAt, shieldAt;
function wave() {
  count = 0;
  enter('wave', img('chere','actor boss') +
    '<div id="water">' + '<div class="crest"></div>'.repeat(6) + '</div>' +
    '<div id="notes" class="center">' + Array.from({length:8},(_,i)=>'<span>'+(i+1)+'</span>').join('') +
    '</div>' + status('鈴の姫チェレ　八音の大波'), '八つの箱を守るチェレと波');
  say('ミーア','ひとつの鈴から八つの音がいっぺんに！ わたしがひとつずつ歌うわ。');
  button('sing','歌に合わせる',nextPair,'primary','bell');
  paintWater(0);
}
function nextPair() {
  pairAt = performance.now();
  count += 2;
  ding(tune[count-2]);
  const notes = $('#notes').children;
  notes[count-2].className = 'on';
  notes[count-1].className = 'on last';
  if (count>2) notes[count-3].className = 'on';
  stage.setAttribute('aria-label','歌の目印 ' + count + ' / 8');
  $('.status').textContent = ['ラン、リ','ラ、リ','ラン、リ　大波','ラ、ロン　両翼が開く'][count/2-1];
  if (count === 2) say('あつ','ハムと跳んだときと一緒だ！ 六つ目で踏んばって、八つ目でいくよ！');
  if (count === 4) say('ミーア','次が六つ目。波が来るわ！');
  if (count === 6) {
    say('みゅあ','箱はあたしが持ってる！ みんな、波を防いで！');
    actions.replaceChildren();
    button('defend','防御の演奏',() => {
      if (count === 6) {
        shieldAt = performance.now();
        stage.insertAdjacentHTML('beforeend',img('guard','guard'));
        nextPair();
      } else {
        say('ミーア','今よ！ 波に向かって演奏して！');
      }
    }, 'primary', 'guard');
    button('attack','攻撃の演奏',() => {
      if (count === 6) {
        say('あつ','まだ六つ目だよ！ 先に大波を防ごう！');
        return;
      }
      enter('quiet', img('chere','actor boss') + tag('ラ、ロン！') +
        Array.from({length:8},()=>img('note','note')).join('') + status('八音の大波　静まる'), '波が引き、八つの音が分かれる');
      ding(tune[7]);
      say('みゅあ','波が引いたよ。……あ、チェレの手、リボンに届いてない。');
      button('place','小箱を置く',()=>pack(true),'primary','chest');
      disperse(0);
    }, '','note');
  }
  if (count === 8) {
    $('#attack').className = 'primary';
    $('#defend').className = '';
    say('ミーア','翼が開いたわ。波に向かって、最後の音を！');
  }
}
function paintWater(t) {
  const strength = count===6 ? 1 : count===8 ? .28 : .44 + count*.06;
  const still = reduced.matches;
  document.querySelectorAll('.crest').forEach((node,i)=>{
    const odd = i%2, u = Math.floor(i/2);
    const a = still ? 0 : Math.sin(t*.0038 + u*1.8);
    const size = (36+strength*34-u*6);
    node.style.width = 'min('+size+'cqh,'+(size*1.25)+'cqw)';
    node.style.bottom = (-8-u*4+a*3)+'%';
    node.style.left = (50+(odd?1:-1)*(22+u*14+a*3))+'%';
    node.style.transform = 'translateX(-50%) scaleX('+(odd?-1:1)+')';
    node.style.backgroundPosition = u===1 ? '33.333% 0' : '0 0';
    node.style.opacity = strength+.12;
  });
}
function disperse(t) {
  const p = reduced.matches ? 1 : Math.min(1,t/1000);
  document.querySelectorAll('.note').forEach((node,i)=>{
    const side = i<4 ? -1 : 1, j=i%4;
    node.style.left = (45+side*(15+(18+6*Math.sin(j))*p))+'%';
    node.style.top = (64-(j*16+10)*p)+'%';
    node.style.transform = 'rotate('+side*(1-p)*80+'deg)';
  });
}

// 受け取った薬草は手の位置を起点にする。画面を回しても茎を指先から離さない。
function receiver() {
  return '<div class="actor open recipient">' + img('chere','holder') + img('herb','leaf') + '</div>';
}
function openGift(again) {
  enter(again ? 'again' : 'open',receiver() +
    tag(again ? 'もう一度、ふたを' : '薬草 1つ') + (again ? img('takt','bell') : ''),
    'チェレが箱を開け、指先に茎が届く');
  if (again) {
    say('タクト','いえ。何度でも、どうぞ。');
    button('keys','岬の箱を開ける',path,'primary','chest');
  } else {
    say('みゅあ','……開けてみて？');
    button('close','ふたを閉じる',()=>{
      enter('closed',img('wink','actor host')+
        `<div id="gift">${img('chest')}<div class="label center">チェレへ</div></div>`, 'もう一度ふたを閉じた小箱');
      ding(392);
      say('タクト','それ、さっきも……');
      button('reopen','もう一度開ける',()=>{ ding(tune[2]); openGift(true); },'primary','chest');
    },'primary','chest');
  }
}
let opened;
function path() {
  opened = 0;
  enter('path',tag('箱の鈴')+'<div class="path">'+img('chest').repeat(8)+'</div>'+status('飛び石　0 / 8'),
    '鈴を戻した八つの箱');
  say('ミーア','鈴が鳴るたび、海に石が一つずつ上がっていくわ！');
  button('step','次の箱',step,'primary','bell');
  step();
}
function step() {
  ding(tune[opened]);
  if (++opened === 8) {
    enter('finish',receiver()+tag('旅の仲間　チェレ')+status('第4章　炎の山 ベルカント城')+
      img('star','star').repeat(6),'八つ目の箱の中にチェレ。色が戻った岬');
    say('みゅあ','あははっ、入ってたの、チェレぢゃん！ 一緒に行こ〜！');
    end(29);
    sparkle(0);
    return;
  }
  const picture = $('.path').children[opened-1];
  picture.src = art + images.herb;
  picture.className = 'rung';
  $('.status').textContent = '飛び石　'+opened+' / 8';
  $('#step').lastChild.textContent = ['二つ目','三つ目','四つ目','五つ目','六つ目','七つ目','八つ目'][opened-1]+'の箱';
  if (opened === 7) say('あつ','七つ開けて、薬草7つ！ ……あれ、チェレどこ行った？');
}
function sparkle(t) {
  document.querySelectorAll('.star').forEach((s,i)=>{
    const p = reduced.matches ? .6 : .6+.4*Math.sin(i+t*.004);
    s.style.left = (43+(i%2?-1:1)*(31+5*Math.sin(i*2)))+'%';
    s.style.top = (20+Math.floor(i/2)*23)+'%';
    s.style.opacity = p;
    s.style.transform = 'scale('+p+')';
  });
}
function tick(now) {
  const t = now - start;
  if (view === 'wave') {
    if (pairAt != null && now-pairAt >= 240) {
      ding(tune[count-1]);
      pairAt = null;
    }
    if (count === 8 && now-shieldAt>850) $('.guard')?.remove();
    paintWater(t);
  } else if (!reduced.matches && ['open','again','finish','gift'].includes(view)) {
    const p = Math.min(1,Math.max(0,t/700));
    const actor = view === 'gift' ? $('#gift') : $('.actor');
    actor.style.transform = 'translateY(' + ((1-p)**3 * (view==='gift' ? 2 : 38) - Math.sin(p*Math.PI)*6) + '%)';
    actor.style.opacity = Math.min(1,p*4);
    if (view === 'open' || view === 'again') {
      $('.leaf').style.transform = 'translate('+(1-p)*90+'%,'+(-Math.sin(Math.PI*p)*55)+'%) rotate('+(-135-30*(1-p))+'deg)';
    } else if (view === 'finish') sparkle(t);
  } else if (view === 'quiet') disperse(t);
  else if (view === 'finish') sparkle(t);
  else if (movement && (view === 'pack' || view === 'return')) {
    const m = movement;
    const p = reduced.matches ? 1 : Math.min(1,Math.max(0,(now-m.at)/360));
    const u = 1-(1-p)**3;
    orient(m.b + m.boxSteps*u, m.s + m.leafSteps*u);
    if (p===1) movement = null;
  }
  // 動いている間だけ次のコマを予約。操作待ちの静止画では止める。
  const waveMoving = view === 'wave' && (!reduced.matches || pairAt != null || $('.guard'));
  const sceneMoving = view === 'finish' || (view === 'quiet' && t < 1050) ||
    (['open','again','gift'].includes(view) && t < 750) || movement;
  if (waveMoving || (!reduced.matches && sceneMoving)) wake();
}
function wake() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(tick);
}
function reset() {
  cancelAnimationFrame(frame);
  pairAt = movement = null;
  if (episode===29) pack(false);
  else wave();
  frame = requestAnimationFrame(tick);
}
document.getElementById("reset").onclick = reset;
reset();
