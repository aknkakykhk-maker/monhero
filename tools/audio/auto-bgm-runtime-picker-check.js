// AUTO中に鳴らすBGMの選び方が正しいか。
const fs=require('fs');
const path=require('path');
const ROOT=path.resolve(__dirname,'../..');
const files=['monster-hero/src/game-system.jsx','monster-hero/game-system.compiled.js'];
let failed=0;
const check=(name,ok)=>{console.log((ok?'OK':'NG')+': '+name);if(!ok)failed++;};
for(const file of files){
  const s=fs.readFileSync(path.join(ROOT,file),'utf8');
  check(file+': AUTO BGM一時上書きstate',s.includes('autoBgmOverride')&&s.includes('showAutoBgmPicker'));
  check(file+': AUTO停止で一時選択を解除',s.includes('setAutoBgmOverride(null)')&&s.includes('setShowAutoBgmPicker(false)'));
  check(file+': バトル中は一時選択を優先',s.includes("if (autoBgmOverride === '__none__') return '__silence_bgm__';")&&s.includes('if (autoBgmOverride) return autoBgmOverride;')&&s.includes('if (autoBattleRef.current) return bgmArrangement.autoBattle;'));
  check(file+': BGMなしはBGMだけ停止',s.includes("if (key === '__silence_bgm__')")&&s.includes('Audio_.stopBGM();'));
  check(file+': 登録曲一覧をBGM選択へ利用',/BGM_TRACKS\.map\(/.test(s));
  // ★曲を選んでいる最中にランが進むと、画面が変わってパネルが閉じてしまっていた
  //   (2026-09-06・ユーザー報告「敵を倒すと設定画面から戻されて曲を選ぶ時間がない」)。
  //   直しかたは「パネルをランの途中ならどの画面でも出し続ける」の1つだけにする。
  //   いちどは進行そのものも止めたが、放置で回す超省エネで周回が止まってしまい
  //   かえって困った(同日・ユーザー報告「超省エネでBGM選択中にオートが止まる」)ので戻した。
  // 配信用JSは空白の入った形へ整形されるので、空白を潰してから見る
  const compact=s.replace(/\s+/g,'');
  check(file+': BGM設定を開いていてもターンは進む',!compact.includes('||!!showAutoBgmPicker;'));
  check(file+': BGM設定を開いていてもWAVE後は進む',!compact.includes('if(showAutoBgmPicker)return;'));
  check(file+': BGM設定はランの途中ならどの画面でも出し続ける',compact.includes('showAutoBgmPicker&&isRunStage(gameState)&&'));
  // 「バトル画面のときだけ出す」へ戻っていないこと。配信用JSは引用符が変わることがあるので編集元だけで見る
  if(file.includes('/src/')) check(file+': バトル画面限定へ戻っていない',!compact.includes("showAutoBgmPicker&&gameState==='BATTLE'"));
  if(file.includes('/src/')) { check(file+': BGMボタン常設',s.includes('バトルBGMと音量を調整')&&!s.includes('{(autoBattle||autoRepeat)&&<button data-auto-bgm-button')); check(file+': BGM/SEパネル',s.includes('BGM / 音量')&&s.includes('label=\"SE\"')&&s.includes('label=\"BGM\"')&&s.includes('バトル中に再生するBGM')); }
}
const help=fs.readFileSync(path.join(ROOT,'monster-hero/data/help.js'),'utf8');
const log=fs.readFileSync(path.join(ROOT,'monster-hero/data/changelog.js'),'utf8');
check('ヘルプにバトルBGM操作を掲載',help.includes('「メニュー」→「BGM・音量」で、AUTO中も曲と音量を変えられます')&&help.includes('SE音量とBGM音量'));
check('更新履歴にAUTO BGM選択を掲載',log.includes('AUTO中にBGMを選べるようにしました'));
if(failed)process.exit(1);
console.log('OK: AUTO BGM選択の検証に成功しました');
