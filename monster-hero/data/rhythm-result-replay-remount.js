// iPhone Safari で旧run/audio/rAFを再利用しない。
// リザルトの「もう一度プレイ」とポーズ中の操作を外側で捕捉し、
// リスタートは RhythmTapTest 自体を key 更新で完全再マウントする。
(()=>{
  if(typeof React==='undefined'||typeof document==='undefined'||typeof React.createElement!=='function')return;
  if(React.__mhRhythmRestartRemount)return;

  const originalCreateElement=React.createElement.bind(React);
  const RhythmRestartBoundary=({component:Component,componentProps,componentChildren})=>{
    const [runKey,setRunKey]=React.useState(0);
    React.useEffect(()=>{
      let lastPauseTouchAt=0;
      let lastPauseButton=null;
      let bridgingPauseClick=false;
      // ポーズの画面は演奏エリアの中にあり、エリアの指の処理が touchstart・touchend の既定の動きを止めるので、
      // 指で押しても click が来ない(iPhone だけでなく、指で触る端末すべて)。
      // そこで、ポーズの画面の中のボタンは**全部**、下の onTouchEnd で click に橋渡しする。
      // 以前は「再開・リスタート・中断」の3つだけを見分けて橋渡ししていて、見分けから外れたボタンが押しても何も起きなくなった:
      //   ・「中断して音ゲーデバッグへ戻る」の文言を変えた時(2026-09-05・実機の指摘。文字で見分けていた)
      //   ・「HELL に変えてやり直す」と、ダンジョンの「縦画面・横画面」を足した時(2026-12-24 r1223-551。見分けに足し忘れた)
      // だからボタンの名前では分けない。見分けるのは、旧runを捨てて作り直す「リスタート」だけ。
      const buttonInfo=target=>{
        const button=target?.closest?.('button');
        if(!button||button.disabled)return null;
        const label=(button.textContent||'').trim();
        const inResult=!!button.closest?.('[data-rhythm-result]');
        const inPause=!!button.closest?.('[data-rhythm-pause-menu]');
        // 属性なら文言を変えても外れない。属性の無い古い並びのために文言も残す
        const isPauseRestart=inPause&&(button.hasAttribute('data-rhythm-pause-restart')||label==='リスタート');
        return {button,inPause,isPauseRestart,isResultReplay:inResult&&(button.hasAttribute('data-rhythm-result-retry')||label==='もう一度プレイ')};
      };
      const stop=event=>{
        if(event.cancelable)event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
      };
      const remount=event=>{
        stop(event);
        if(typeof RHYTHM_GESTURE_RUNTIME!=='undefined')RHYTHM_GESTURE_RUNTIME.clear?.();
        setRunKey(value=>value+1);
      };
      const bridgePauseClick=(event,info)=>{
        stop(event);
        lastPauseTouchAt=Date.now();
        lastPauseButton=info.button;
        // play area 側の touchend に click を潰される前に、元ボタンの React onClick を明示的に発火する。
        setTimeout(()=>{
          if(!info.button?.isConnected)return;
          bridgingPauseClick=true;
          try{info.button.click();}finally{bridgingPauseClick=false;}
        },0);
      };
      const onTouchEnd=event=>{
        const info=buttonInfo(event.target);
        if(!info?.inPause)return;
        if(info.isPauseRestart){
          // capture段階で旧runを破棄して直接再マウントする。
          lastPauseTouchAt=Date.now();
          lastPauseButton=info.button;
          remount(event);
          return;
        }
        bridgePauseClick(event,info);
      };
      const onClick=event=>{
        if(bridgingPauseClick)return;
        const info=buttonInfo(event.target);
        if(!info)return;
        // touchendを橋渡しした直後のghost clickは二重実行させない(橋渡ししたボタンにしか印は付かないので、本物のclickは潰れない)。
        if(info.inPause&&info.button===lastPauseButton&&Date.now()-lastPauseTouchAt<800){
          stop(event);
          return;
        }
        if(info.isResultReplay||info.isPauseRestart)remount(event);
      };
      document.addEventListener('touchend',onTouchEnd,true);
      document.addEventListener('click',onClick,true);
      return()=>{
        document.removeEventListener('touchend',onTouchEnd,true);
        document.removeEventListener('click',onClick,true);
      };
    },[]);
    return originalCreateElement(Component,{...(componentProps||{}),key:runKey},...(componentChildren||[]));
  };

  React.createElement=(type,props,...children)=>{
    if(typeof type==='function'&&(type.name==='RhythmTapTest'||type.displayName==='RhythmTapTest')){
      // 呼び出し側が付けた key は外側(この部品)へ渡す。中へ渡すと runKey で上書きされ、
      // key を変えて作り直す使い方(判定ラインを合わせる画面の「▶ 試す」など)が効かなくなる(2026-10-14)
      const outerKey=props&&props.key!=null?props.key:undefined;
      return originalCreateElement(RhythmRestartBoundary,{key:outerKey,component:type,componentProps:props,componentChildren:children});
    }
    return originalCreateElement(type,props,...children);
  };
  Object.defineProperty(React,'__mhRhythmRestartRemount',{value:true,configurable:false});
})();
