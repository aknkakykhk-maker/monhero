// d48 こわくないもん砲：窓口承認済みの絵コンテ（ピクシー + ゴースト）
// 0 顔を出す → 1050 のけぞる → 2130 両手を出す → 3250 光が手から走る →
// 3580 胴を通る → 3820 敵に当たる → 4650 敵が見当違いへ拳を振るう → 5540 二人でよける → 6880 結び。
// 技の数値・実際の状態異常・名前・掛け合いは共通表から受け取る。
// v6: 窓口20:20と20:25の十一基準・d25/d52/d45の効果素材を参考に、初期組 d01/d02/d05/t01 と同じ主役1人ずつの寄り、
// 反応→手元の溜め→通過の一枚→胸の反動→外れた拳の床寄り→二人の結びを切り分けた。
// ピクシーのレイ系は白い魔法光（24-battle-fx.jsx の white）。既存の焼き絵を
// この場面の面だけ一度読み、白芯を保った銀白・淡紫へ寄せる。キャラ・他の技に手を入れない。
// 光線外側の濃い紫だけ薄くし、炎の舌や色のついた稲妻でなく澄んだ光として見せる。
const beatQuestD48Light = Q => {
  const base=beatQuestPowerCut(Q,['V']), own={...base};
  const silver=(src,beam)=>{if(!src)return null;const w=src.width,h=src.height;
    return Q.make(w,h,g=>{
      if(src.r)g.drawImage(src.im,...src.r,0,0,w,h);else g.drawImage(src,0,0,w,h);
      const p=g.getImageData(0,0,w,h),d=p.data;
      const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
      const edges=beam?Array.from({length:w},(_,x)=>ease((Math.abs(x+.5-w*.5)/(w*.5)-.19)/.53)):null;
      for(let i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);
        const sat=Math.min(1,(hi-lo)/222),lum=hi/255;
        // 中央の光は白に近く、周囲の細い流れは透明な銀。元絵の炎形の外側と
        // ぎざぎざの雷だけが目立たないよう、中心からの距離でゆるく消す。
        const edge=beam?edges[i/4%w]:1,tone=sat*(beam?.36+.64*edge:1);
        d[i]=Math.round((255-46*tone)*lum);d[i+1]=Math.round((255-32*tone)*lum);d[i+2]=Math.round((255-12*tone)*lum);
        if(beam)d[i+3]=Math.round(d[i+3]*(1-.43*edge)*(1-.11*Math.max(0,(sat-.25)/.75)));
      }
      g.putImageData(p,0,0);
    });
  };
  for(const k of [...Array.from({length:4},(_,i)=>'pwBeamV'+i),'pwStarV','pwShockV','pwSparkV']){
    own[k]=()=>silver(base[k](),k.startsWith('pwBeam'));
  }
  // 本編の手描きの光から、一度だけ銀白へ焼く。溜め・長い光柱・着弾・飛散を別部品で使う。
  // 元の金色の芯を残しつつ、d48の白いレイ用に彩度だけ落とす。他の技・元画像は不変。
  for(const [key,n] of Object.entries({d48ChargeStar:'yb0',d48Orbit:'yb1',d48RayFlow:'yb2',
     d48HitBloom:'yh0',d48HitRing:'yh1',d48HitDust:'yh3'})){
    own[key]=()=>{const im=Q.sheet('light'),S=BATTLE_FX_BOOST_SHEETS.light,rr=S&&S.sprites[n];if(!im||!rr)return null;
      const k=im.naturalWidth/S.size[0],w=Math.round(rr[2]*k),h=Math.round(rr[3]*k);
      return Q.make(w,h,g=>{g.drawImage(im,rr[0]*k,rr[1]*k,rr[2]*k,rr[3]*k,0,0,w,h);
        const v=g.getImageData(0,0,w,h),d=v.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;
          const hi=Math.max(d[i],d[i+1],d[i+2]),l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],m=.66*hi+.34*l;
          d[i]=Math.min(255,Math.round(m*.98));d[i+1]=Math.min(255,Math.round(m*.995));d[i+2]=Math.min(255,Math.round(m*1.04));}
        g.putImageData(v,0,0);});
    };
  }
  return own;
};
// ピクシーの公式顔は1種類。別の顔を描かず、目の左右を別々の部品として、元の目/まぶたと
// 隣の肌の実画素だけ上下へ動かす。まぶたの開き以外の顔・口・髪・輪郭・装備は元絵のまま。
// 目を囲む安全域を行/列ごとに狭め（外の髪・頬の輪郭へは写像しない）、1.0なら何も置かない。
const beatQuestD48Eyes = Q => {
  const r=Q.tex('pixie-im');if(!r||!r.source)return null;
  const lev=Array.from({length:18},(_,i)=>.40+i*.05);
  const ss=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  return [[518,562],[599,646]].map(([x0,x1],side)=>{
    const y0=292,y1=340,w=x1-x0,h=y1-y0+1,
      base=Q.make(w,h,g=>g.drawImage(r.source,r.ox+r.register[0]-x0,r.oy+r.register[1]-y0,r.register[2],r.register[3])),
      src=base.getContext('2d').getImageData(0,0,w,h).data;
    const frames=lev.map(f=>Math.abs(f-1)<.001?null:Q.make(w,h,g=>{
      const p=g.createImageData(w,h),d=p.data;
      for(let x=x0;x<x1;x++){
        const ya=side?Math.max(292,Math.round(299-(x-599)*1.5),Math.round(297-(645-x)*.7))
                     :Math.max(292,Math.round(299-(x-519)*1.6),Math.round(297-(561-x)*.8));
        const yb=side?Math.min(340,Math.round(311+(645-x)*2.45))
                     :Math.min(340,Math.round(311+(x-518)*2.45));
        const lo=Math.max(296,ya+2),hi=Math.min(328,yb-3);if(hi-lo<8)continue;
        const cy=(lo+hi)*.5,edge=ss(Math.min((x-x0)/6,(x1-1-x)/6)),
          k=Math.min(1+(f-1)*edge,(cy-ya-.6)/(cy-lo),(yb-cy-.6)/(hi-cy)),
          top=cy+(lo-cy)*k,bot=cy+(hi-cy)*k;
        // 境界は必ず元座標になる。各色値は、正本を縦に双線形で読んだものだけ。
        for(let y=ya;y<=yb;y++){
          let sy=y<top?ya+(y-ya)*(lo-ya)/(top-ya):y<=bot?cy+(y-cy)/k:hi+(y-bot)*(yb-hi)/(yb-bot);
          sy=Math.max(ya,Math.min(yb,sy));if(Math.abs(sy-y)<.02)continue;
          const yy=Math.floor(sy),zz=Math.min(yb,yy+1),a=sy-yy,i=((yy-y0)*w+x-x0)*4,j=((zz-y0)*w+x-x0)*4,o=((y-y0)*w+x-x0)*4,
            f0=ss(Math.min((y-ya)/2,(yb-y)/2,edge*3));
          for(let m=0;m<3;m++)d[o+m]=Math.round(src[i+m]*(1-a)+src[j+m]*a);
          d[o+3]=Math.round((src[i+3]*(1-a)+src[j+3]*a)*f0);
        }
      }
      g.putImageData(p,0,0);
    }));
    return {x:x0,y:y0,frames};
  });
};
const beatQuestD48Art = Q => ({
  ...beatQuestPixieArt(Q, 0),
  d48PixieEyes:()=>beatQuestD48Eyes(Q),
  ...beatQuestFloatArt(Q, 1, 'Ghost', ['im']),
  ...beatQuestD48Light(Q),
  // 床の4つの音符は元の地下室の絵に焼き込まれている。ここの表示に限り、同じ床の
  // 横にある石畳を画素で重ね、うすくつなぐ。原画・他の場面は変更しない。
  d48Cellar: () => {
    const im = Q.sheet('sc:cellar48'); if (!im) return Q.bg;
    const w = 1100, h = Math.round(w * im.naturalHeight / im.naturalWidth), scale = w / 1254;
    const patch = Q.make(320, 226, (p, W, H) => {
      p.drawImage(im, 735 / 1254 * im.naturalWidth, 724 / 1254 * im.naturalHeight, W / 1254 * im.naturalWidth, H / 1254 * im.naturalHeight, 0, 0, W, H);
      p.globalCompositeOperation = 'destination-in';
      const edge = p.createLinearGradient(0, 0, 0, H); edge.addColorStop(0, '#0000'); edge.addColorStop(.16, '#000'); edge.addColorStop(.84, '#000'); edge.addColorStop(1, '#0000'); p.fillStyle = edge; p.fillRect(0, 0, W, H);
      const side = p.createLinearGradient(0, 0, W, 0); side.addColorStop(0, '#0000'); side.addColorStop(.13, '#000'); side.addColorStop(.87, '#000'); side.addColorStop(1, '#0000'); p.fillStyle = side; p.fillRect(0, 0, W, H);
    });
    return Q.make(w,h,g=>{g.drawImage(im,0,0,w,h);g.drawImage(patch,405*scale,724*scale,320*scale,226*scale);});
  },
  // 同じ地下室の正本を3層へ。新しい部屋や物は描かない。
  // 奥の階段は元の面、床と左右の石柱は元画素から別に焼く。
  // 合わせ目は細い透明の帯でつなぎ、各層の視差は小さく保つ。
  // 技の場所は城の地下室の中で固定。隠れる樽、奥の階段の暗い通路、拳が打つ石畳の実画素を
  // それぞれ別の向きの背景/前景にする。元の部屋以外の絵は足さない。
  d48Barrels:()=>{
    const im=Q.sheet('sc:cellar48');if(!im)return null;const k=im.naturalWidth/1254;
    return Q.make(296,336,(g)=>{
      g.translate(0,-510);const cut=new Path2D('M0 558 Q1 532 64 526 Q141 521 170 540 Q186 553 187 617 L190 634 Q233 624 267 643 Q281 655 280 708 L274 795 Q271 819 238 827 Q190 837 153 818 L119 806 Q53 814 13 793 L0 779Z');
      g.clip(cut);g.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,0,0,im.naturalWidth/k,im.naturalHeight/k);
    });
  },
  d48Stairs:()=>{
    const im=Q.sheet('sc:cellar48');if(!im)return null;const k=im.naturalWidth/1254;
    return Q.make(418,482,g=>g.drawImage(im,407*k,268*k,418*k,482*k,0,0,418,482));
  },
  d48Floor:()=>{
    const f=Q.tex('d48Cellar');if(!f||!f.width)return null;
    const w=f.width,h=f.height,top=Math.round(h*.565);
    return Q.make(w,h-top,(g,W,H)=>{
      g.drawImage(f,0,top,w,h-top,0,0,W,H);
      g.globalCompositeOperation='destination-in';const a=g.createLinearGradient(0,0,0,H);
      a.addColorStop(0,'#0000');a.addColorStop(.13,'#000');a.addColorStop(1,'#000');g.fillStyle=a;g.fillRect(0,0,W,H);
    });
  },
  ...Object.fromEntries([['d48NearL',0],['d48NearR',1]].map(([key,right])=>[key,()=>{
    const f=Q.tex('d48Cellar');if(!f||!f.width)return null;
    const w=Math.ceil(f.width*.34),h=f.height;
    return Q.make(w,h,(g,W,H)=>{
      g.drawImage(f,right?f.width-w:0,0,w,h,0,0,W,H);
      g.globalCompositeOperation='destination-in';const a=g.createLinearGradient(0,0,W,0);
      if(right){a.addColorStop(0,'#0000');a.addColorStop(.20,'#000');a.addColorStop(1,'#000');}
      else{a.addColorStop(0,'#000');a.addColorStop(.80,'#000');a.addColorStop(1,'#0000');}
      g.fillStyle=a;g.fillRect(0,0,W,H);
    });
  }])),
});
// 敵がゴーレムの時の空振り：公式絵の石の腕をそのまま回す。頭・手・石の表を描き足さない。
// ほかの敵にも同じ技を使えるため、その場合は元の絵で突進する。
const beatQuestD48EnemyArm = (foe) => {
  if (!foe || !foe.im || !/golem\.png(?:$|\?)/i.test(foe.im.src||'')) return null;
  const im=foe.im, q=new Path2D('M185 447Q265 470 346 449L351 509L349 552L330 699L333 766L321 780L310 810L295 844L155 857L115 805L105 777L151 698L128 666L182 489Z'),erase=new Path2D('M100 488Q270 514 347 487L356 558L335 683L330 699L333 766L321 780L310 810L295 855L89 863Z');
  const make=fn=>{const c=document.createElement('canvas');c.width=c.height=640;const g=c.getContext('2d');g.scale(640/1066,640/1066);fn(g);return c;};
  const base=make(g=>{g.drawImage(im,0,0,1066,1066);g.globalCompositeOperation='destination-out';g.fill(erase);});
  const arm=make(g=>{g.clip(q);g.drawImage(im,0,0,1066,1066);});
  const joint=make(g=>{g.clip(new Path2D('M207 449L255 473L342 451L334 500L335 514L286 537L234 539L208 508L199 489L209 471Z'));g.drawImage(im,0,0,1066,1066);});
  return {base,arm,joint};
};
const BEAT_QUEST_SCENE_D48 = Object.freeze({
  flow: [[0,1050,0],[1050,2280,1],'N',[2280,4240,2],[4240,5350,3],[5350,6880,4]],
  again:[0,6880],key:[3000,4690],hits:[3820],
  stage:{
    sheets:['sc:cellar48','light', ...beatQuestPowerSheets(['V'],['beam','star','hit'])],
    tex:['d48Cellar','d48Floor','d48NearL','d48NearR','d48Barrels','d48Stairs','pixie-im','d48PixieEyes','Ghost-im','d48ChargeStar','d48Orbit','d48RayFlow','d48HitBloom','d48HitRing','d48HitDust',...beatQuestPowerTex(['V'],['beam','star','hit']), 'gW','streak'],
    team:[[],[]],foe:[],make:beatQuestD48Art,
    warm:(X,A)=>[()=>{X.d48EnemyArm=beatQuestD48EnemyArm(A.foe);} ]
  },
  num:(t,wide)=>wide?(t<3900?[.33,.205]:t<4560?[.18,.18]:[.50,.18]):t>=3900&&t<4560?[.50,.83]:[.50,.125],
  se:[[730,'mb-p-hover',-8],[980,'mb-p-pop',-4],[1120,'mb-p-squeak',-4],[1310,'mb-p-tense',-8],[2600,'rise',-6],[3250,'mb-p-light-on',-3],[3470,'mb-p-swing-xl',-5],[3580,'mb-p-glint',-5],[3820,'mb-crit-boom',-3],[4050,'mb-p-thud-l',-5],[4730,'mb-p-whirl',-5],[5340,'mb-p-swing-xl',-3],[5610,'mb-p-thud-l',-2],[6030,'mb-p-boing',-6]],
  draw(K0,t){
    const K=beatQuestStageKit(K0),{g,A,X,W,H,U,wide,seg,mix,cl,out,pic,light}=K,pixieBase=beatQuestPixieKit(K),{float}=beatQuestFloatKit(K),P=beatQuestPowerKit(K);
    // 命中の実時刻は動かさない。3820から80msだけ体・光の絵の時刻を固定し、
    // カメラの揺れは本来のフレーム時刻に従わせる（30fpsで2〜3コマ）。
    const realT=t,hitStop=realT>=3820&&realT<3900;
    if(hitStop){t=3820;g.save();K.shake(U*.045*(.94-.20*seg(realT,3820,3900)));}
    const beamScene=t>=3250&&t<=3820;
    const ease=p=>p*p*(3-2*p),during=(a,b)=>ease(seg(t,a,b)),swing=(a,b,c,d)=>during(a,b)*(1-during(c,d));
    // 公式の目の開閉のみ。頭の剛体変換(同じ原点・傾き・上下・全体カメラ)へ載せ、
    // 目以外のリグは一切変えない。neutral はオーバーレイを出さない。
    const pixie=(x,foot,h,o={})=>{
      pixieBase(x,foot,h,o);
      let e=1,w=0;
      if(t>=1050&&t<1670)e=1+.22*swing(1050,1150,1490,1670);
      else if(t>=1670&&t<2180)e=1-.16*during(1730,2100);
      else if(t>=2180&&t<4450)e=1-.38*during(2180,2590)*(1-during(3900,4450));
      if(t>=6080&&t<6350)w=swing(6090,6210,6280,6350);
      if(t>=6600)w=swing(6600,6680,6750,6865);
      const k=[e*(1-.52*w),e],eyes=X.tex('d48PixieEyes');
      if(!eyes||!(h>0)||(o.a!=null&&o.a<.999)||k.every(v=>Math.abs(v-1)<.025))return;
      const u=h/956,mid=h*(o.mid||0),lim=(v,a,b)=>Math.max(a,Math.min(b,v)),
        sx=lim(o.sx==null?1:o.sx,.78,1.35)*(o.flip?-1:1),sy=lim(o.sy==null?1:o.sy,.78,1.35);
      g.save();g.translate(x,foot-mid);g.rotate(o.rot||0);g.translate(0,mid);g.scale(u*sx,u*sy);
      g.translate(-581.5,-1114);g.translate(582,378+lim(o.nod||0,-6,6));g.rotate(lim(o.tilt||0,-.14,.14));g.translate(-582,-378);
      for(let i=0;i<2;i++){const p=eyes[i],f=p.frames[lim(Math.round((k[i]-.40)/.05),0,p.frames.length-1)];
        if(f)g.drawImage(f,p.x,p.y);}
      g.restore();
    };
    // 舞台座標：縦の時は対角に並べて、全員が切れず、光が二人の手→ゴーストの胴→敵へ続く。
    const ph=U*(wide?(beamScene?.63:.685):.60), gh=U*(wide?(beamScene?.58:.53):.41), eh=U*(wide?(beamScene?.73:.70):.49);
    const stand=wide?H*(beamScene?.955:.87):H*(beamScene?.865:.79), ex=wide?W*(beamScene?.84:.78):W*(beamScene?.69:.67), ef=wide?stand-8:H*(beamScene?.485:.465);
    const x0=wide?W*(beamScene?.13:.24):W*.34, yf=stand-8, ghost0=wide?W*.245:W*.36, ghostf0=wide?stand-48:H*.68;
    const ghost1=wide?W*.47:W*.52, ghostf1=wide?stand-14:H*.58;
    const peek=during(200,1000),startle=swing(1020,1270,1760,2250),brace=swing(1970,2820,4440,5010),fire=swing(3000,3250,4210,4610);
    const punch=swing(4810,5450,5650,6060), ready=swing(4450,4800,5320,5400), evade=swing(4870,5260,5850,6220), shudder=Math.sin(t/38)*startle*.008;
    const gone=A.kill?1-during(4140,4610):1, dodge=evade*U*.105;
    const eFall=swing(3820,4010,4340,4600), px=x0-startle*(wide?.072:.035)*U+brace*(wide?.07:-.12)*U-evade*(wide?.081:.04)*U;
    const py=yf-startle*.04*U-dodge*.46, sway=-.15*evade-startle*(wide?.43:.37)+.12*brace+.08*fire+shudder;
    // 顔を出すまでゴーストはピクシーの後ろへ置く。別のゴーストや透ける切替は作らない。
    let gx=mix(ghost0,ghost1,peek)+evade*U*(wide?-.18:.10),gy=mix(ghostf0,ghostf1,peek)-Math.sin(t/250)*U*.008+evade*(wide?-.30:.23)*U;
    const foeX=ex+eFall*U*(wide?.04:.012)+(A.kill?0:punch*U*(wide?-.095:-.04)),foeY=ef-eFall*.085*U+(A.kill?0:punch*U*.035);
    const impact=[ex,ef-eh*.63];
    const field=X.tex('d48Cellar');
    // 独立したカット。手本の「開き→ため→当たり→結び」と同じメリハリを、d48 の喜劇に合わせる。
    // カメラは全員を拡大したまま切るのではなく、そのカットの役者を画面内に置き直す。
    const backDrop=(tone,zoom=1,ox=0,oy=0,depth=.0,tilt=0)=>{
      if(field){
        const w=field.width||field.naturalWidth,h=field.height||field.naturalHeight,k=Math.max(W/w,H/h)*zoom,
          xx=(W-w*k)*.5+ox,yy=(H-h*k)*.53+oy;
        g.save();g.translate(W*.5,H*.5);g.rotate(tilt);g.translate(-W*.5,-H*.5);
        g.drawImage(field,xx,yy,w*k,h*k);
        if(depth){
          const floor=X.tex('d48Floor'),left=X.tex('d48NearL'),right=X.tex('d48NearR'),wave=Math.sin(t/310);
          // 奥→中床→手前の石柱。別々の移動量で距離の違いが見える。石柱の数を増やさない。
          const pf=depth*(.16*ox+U*.015*wave),nf=depth*(.29*ox+U*.035*wave),nfy=depth*U*.015*Math.sin(t/245);
          if(floor){const fw=w*k*(1+.035*depth);g.drawImage(floor,xx+(w*k-fw)*.5+pf,yy+h*k*.565+depth*oy*.07,fw,floor.height*k*(1+.04*depth));}
          if(left)g.drawImage(left,xx+nf,yy+nfy,left.width*k,left.height*k);
          if(right)g.drawImage(right,xx+(w-right.width)*k+nf,yy+nfy,right.width*k,right.height*k);
        }
        g.restore();
      }else K.fill('#170d25');
      const q=g.createLinearGradient(0,0,W,H);q.addColorStop(0,tone[0]);q.addColorStop(.43,tone[1]);q.addColorStop(1,tone[2]);g.fillStyle=q;g.fillRect(-40,-40,W+80,H+80);
      const v=g.createRadialGradient(W*.5,H*.53,U*.13,W*.5,H*.53,Math.max(W,H)*.64);v.addColorStop(0,'#08031800');v.addColorStop(1,'#070313cf');g.fillStyle=v;g.fillRect(-40,-40,W+80,H+80);
    };
    const streaks=(x,y,intensity,spell=true)=>{
      if(intensity<=.01)return;
      const q=g.createRadialGradient(x,y,U*.06,x,y,Math.max(W,H)*.8);q.addColorStop(0,spell?'#e0e7ff00':'#d3c4ff00');q.addColorStop(.4,spell?'#a7b4df1a':'#b0a1f310');q.addColorStop(1,spell?'#7f83bd5e':'#7866d543');
      g.save();g.globalAlpha*=intensity;g.fillStyle=q;g.fillRect(0,0,W,H);
      for(let i=0;i<(A.lite?14:26);i++){const a=i*2.399963+(i%5)*.024,rr=U*(.40+((i*71)%100)/120),l=U*(.32+((i*31)%100)/90),f=(t/95+i*.127)%1;
        const a0=rr+l*f*.47,a1=a0+l*(.6+.35*(1-f));g.strokeStyle=spell?(i%3?'#d7dfffa0':'#fafbffd9'):(i%3?'#b6a3ffc0':'#e8e5ffce');g.lineWidth=(i%4===0?2.4:.85)*(wide?1:1.05);g.beginPath();g.moveTo(x+Math.cos(a)*a0,y+Math.sin(a)*a0);g.lineTo(x+Math.cos(a)*a1,y+Math.sin(a)*a1);g.stroke();}
      g.restore();
    };
    // d05の「汗」の描画をそのまま使用。公式顔の画素には描き足さず、
    // 顔の外へ小さな一滴だけ置いて、驚きと強がりを別の仕草として読ませる。
    const sweat=(x,y,s,v)=>{g.save();g.globalAlpha*=Math.min(1,3*v)*(1-v*v);
      g.translate(x,y+s*2.2*v);g.scale(s/16,s/16);g.fillStyle='#d8f4ff';
      g.strokeStyle='#3f86b8';g.lineWidth=2;g.beginPath();g.moveTo(0,-11);
      g.quadraticCurveTo(8,1,0,6);g.quadraticCurveTo(-8,1,0,-11);g.fill();g.stroke();g.restore();};
    // ゴーストは地下室の樽の後ろからひょいと顔を出す。実画素の樽を手前に一度だけ置く。
    if(t>=430&&t<790){
      const p=out(seg(t,430,790)),h=wide?H*.77:H*.57,x=wide?W*.53:W*.52,
        y=wide?H*mix(1.19,.95,p):H*mix(.99,.79,p),wave=Math.sin(p*Math.PI);
      // 左側の暗いアーチにカメラを振る。樽の前後が、隠れるという物語に使われる。
      backDrop(['#1b0e32a7','#4a2c6742','#10091eac'],2.0,wide?W*.13:W*.12,0,1,-.022);
      float('Ghost',x+h*.06*(1-p),y-h*.04*wave,h,{skin:'im',rot:mix(.13,-.045,p),tail:.13*Math.sin(t/115),nod:-.05*wave,
        hatQ:.06*wave,L:[mix(281,238,p),mix(727,557,p),-.18],R:[mix(746,817,p),mix(722,482,p),.15]});
      const barrels=X.tex('d48Barrels');
      if(barrels){const w=wide?H*.66:W*.59,bh=w*barrels.height/barrels.width,
          bx=wide?W*.34:W*.09,by=H*(wide?.99:.96)-bh;
        g.drawImage(barrels,bx,by,w,bh);}
      return;
    }
    // 顔と帽子の近景で「いたよ」と驚かす。極寄りは顔を見切らず、体の続きだけが画面外。
    if(t>=790&&t<1050){
      const p=out(seg(t,790,1050)),h=wide?H*(.86+.06*p):H*(.68+.08*p),
        x=wide?W*.73:W*.52,y=wide?H*1.13:H*.87;
      backDrop(['#1b0a39db','#40255d94','#0c0818cf'],1.85+p*.15,-W*.07,0,1,-.03);
      float('Ghost',x,y-h*.025*Math.sin(p*Math.PI),h,{skin:'im',rot:.035*Math.sin(t/105),tail:.15*Math.sin(t/115),nod:-.04*Math.sin(p*Math.PI),
        hatQ:.04*Math.sin(p*Math.PI),L:[247,571,-.13],R:[818,mix(510,431,p),.15]});
      return;
    }
    // ピクシーの全身が後ろへ倒れるほどの反応。一度だけ寄り、髪・顔は描き換えない。
    if(t>=1050&&t<1380){
      const p=seg(t,1050,1720),snap=swing(1050,1170,1380,1700),k=.28+.72*snap,
        clear=ease(seg(t,1380,1580)),h=wide?H*mix(.72,.87,clear):H*.54,
        x=wide?W*.50:W*(.585+.05*snap),y=wide?H*.95:H*.84;
      backDrop(['#261041d0','#52318a60','#100720b0'],1.55+p*.15,W*.05*p,0,1,-.055*k);
      streaks(W*.49,H*.4,.42*snap,false);
      K.shadow(x,h*.17,.37,y);
      // とっさに肘を上げて胸をかばい、両膝を内へ折る・翼をたたむ防御姿勢。
      // 全体の傾きだけでなく、肩/肘、股/膝、翼根、尾を個別に動かす。
      pixie(x-h*.09*k,y-h*.030*k,h,{L:[.37+.56*k,-.41-.42*k],R:[.42+.50*k,-.39-.46*k],
        ll:[.13+.05*k,-.20*k],lr:[.15+.035*k,-.22*k],wing:-.26*k,wingR:-.20*k,tail:.19*k,
        tilt:-.09*k,rot:-.28*k,mid:.18,sy:1-.04*k});
      return;
    }
    // のけぞりの勢いを持ったまま顔へ寄る。元の顔、耳、首と肩を保ち、驚き→踏ん張りを読ませる。
    if(t>=1380&&t<2180){
      const p=ease(seg(t,1380,2180)),snap=1-out(seg(t,1380,1495)),
        h=(wide?H*1.91:W*3.15)*(1+.10*snap-.05*p),
        x=W*(wide?.51:.53)+U*.018*(1-p), faceY=H*(wide?.60:.43),y=faceY+h*.824,rot=-.17*(1-p);
      backDrop(['#140827ed','#492365af','#150c2ad2'],2.25+.20*snap,-W*.07*p,H*.035*p,1,-.045*(1-p));
      streaks(W*.50,H*.48,.42*(1-p),false);
      // 顔を中心に傾けるため、足の原点で回転させない。頭・顔自体を書き換えない。
      g.save();g.translate(x,faceY);g.rotate(rot);g.translate(-x,-faceY);
      let m;pixie(x,y,h,{L:[.86*(1-p),-.77*(1-p)],R:[.88*(1-p),-.82*(1-p)],
        tilt:-.115*(1-p),nod:-4*(1-p)+2*Math.sin(p*Math.PI),wing:-.11*(1-p),wingR:.08,tail:.08*Math.sin(t/90),mark:v=>{m=v;}});
      if(m&&t<1940)sweat(m.face[0]+h*.135,m.face[1]-h*.035,U*.050,seg(t,1380,1940));
      g.restore();
      return;
    }
    // 溜めは部屋をしっかり暗くし、両手に旋る手描きの光が集まる。
    // 最後は顔・肩・両手を同じ近景で見せる。口や髪から光を出さない。
    if(t>=2180&&t<3250){
      const p=ease(seg(t,2180,3160)),tight=t>=2630,last=ease(seg(t,2630,3250)),
        h=tight?(wide?H*1.61:W*1.94):(wide?H*.91:H*.56),
        x=tight?(wide?W*.37:W*.165):wide?W*.44:W*.40,
        y=tight?(wide?H*.325+h*.824:H*.40+h*.824):(wide?H*.94:H*.82),
        rot=tight?.045:.095*p;
      backDrop(['#0a081be8','#1c2148d7','#080619ea'],tight?2.40:1.62,
        wide?W*.12*p:-W*.045,H*.015*p,1,tight?.022:0);
      // 溜まってゆく明るさは手の付近だけ。暗い部屋との落差を残す。
      const ccx=W*(wide?.64:.74),ccy=H*(tight?.65:.54),chargeLight=g.createRadialGradient(ccx,ccy,0,ccx,ccy,U*.69);
      chargeLight.addColorStop(0,'#e3e8ff55');chargeLight.addColorStop(.30,'#aab8e530');chargeLight.addColorStop(1,'#8997cd00');
      g.save();g.globalCompositeOperation='screen';g.globalAlpha=p;g.fillStyle=chargeLight;g.fillRect(0,0,W,H);g.restore();
      streaks(ccx,ccy,.27+.40*p,true);
      if(!tight)K.shadow(x,h*.17,.35,y);
      let m;const b=tight?mix(.72,1,last):p;
      pixie(x+h*.02*p,y-h*.007*Math.sin(t/70)*p,h,{L:[mix(.04,-.98,b),mix(-.05,-.82,b)],R:[mix(.04,.58,b),mix(-.05,.53,b)],
        ll:[.11+.06*p,-.04-.10*p],lr:[.12+.06*p,-.10*p],wing:-.18+.36*p,wingR:-.12+.34*p,tail:.17*Math.sin(t/130)*p,tilt:-.035*(1-p),rot,mid:.14,mark:v=>{m=v;}});
      if(m&&p>.06){
        const l=m.handL,r=m.handR,v=[(l[0]+r[0])*.5,(l[1]+r[1])*.5],
          u=[Math.max(l[0],r[0])+h*(wide?.060:.026),v[1]],sz=U*(wide?.91:.64)*(.35+.65*p);
        // 既存の描き込んだ光の輪と星。手の前に厚い光を集め、白い芯と銀白のリボンを旋らせる。
        for(const [i,hand] of[l,r].entries()){
          const dx=u[0]-hand[0],dy=u[1]-hand[1],len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx);
          if(len>3)pic('pwBeamV'+((Math.floor(t/50)+i)%4),(hand[0]+u[0])*.5,(hand[1]+u[1])*.5,sz*.27,len,{rot:ang-Math.PI*.5,a:.66*p});
          light('gW',...hand,sz*.10,.45*p);
          pic('d48ChargeStar',...hand,sz*.20,0,{a:.63*p,rot:t/240+i});
        }
        light('gW',...u,sz*.26,.78*p);
        pic('d48Orbit',...u,sz*1.30,sz*.93,{a:.91*p,rot:-t/175});
        pic('d48HitDust',...u,sz*1.17,0,{a:.38*p,rot:t/345});
        if(p>.60)pic('d48Orbit',...u,sz*1.05,sz*.72,{a:.55*p,rot:t/145});
        pic('d48ChargeStar',...u,sz*.76,0,{a:.93*p,rot:t/240});
        if(t>=3100)pic('d48HitBloom',...u,sz*.45*(.8+.22*Math.sin(t/34)),0,{a:.60*p,rot:.22});
      }
      return;
    }
    // 放った白光そのものを一瞬だけ追う。奥の石柱・床が逆向きへ流れ、太い光が画面を横断する。
    // 次の引きの絵でゴーストの腹を通る位置が読める。ここは未命中。
    if(t>=3400&&t<3500){
      const p=seg(t,3400,3500),a=wide?[-W*.18,H*.55]:[-W*.25,H*.89],
        b=wide?[W*mix(.63,1.11,out(p)),H*.48]:[W*mix(.66,1.14,out(p)),H*mix(.40,.19,p)],
        dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),w=U*(wide?.91:.64);
      // 奥の階段の暗い開口部の元絵を斜めに大きく追う専用の画角。
      // 色だけ変えた全景でなく、物の位置と見えている場所が切り替わる。
      const stairs=X.tex('d48Stairs');if(stairs){const k=Math.max(W/stairs.width,H/stairs.height)*1.43;
        g.drawImage(stairs,(W-stairs.width*k)*.5-W*.12*p,(H-stairs.height*k)*.65+H*.065*p,stairs.width*k,stairs.height*k);
        K.fill('#121a31',.50);}
      else backDrop(['#10132bcf','#49537472','#0c132bdf'],1.50,-W*.24*p,wide?0:H*.20*p,1.30,wide?-.02:.035);
      light('gW',...b,U*.55,.42);
      pic('d48RayFlow',(a[0]+b[0])*.5,(a[1]+b[1])*.5,w,n,{rot:ang+Math.PI*.5,a:.96});
      pic('pwBeamV'+(Math.floor(t/40)%4),(a[0]+b[0])*.5,(a[1]+b[1])*.5,w*.52,n,{rot:ang-Math.PI*.5,a:.85});
      pic('d48ChargeStar',...b,U*.40,0,{a:.91,rot:.14});
      return;
    }
    // 手から来た白い光がゴーストの腹を通り抜ける、二人の関係を見せる大写し。
    // 単なる交互の顔カットにしない。画面の右/上への抜けを次の敵の画へつなぐ。
    if(t>=3540&&t<3730){
      const p=seg(t,3540,3730),ph=wide?H*.84:W*.86,gh=wide?H*.86:W*.75,
        x=wide?W*.22:W*.32,y=wide?H*.94:H*.92,target=wide?[W*1.10,H*.51]:[W*.80,H*.255];
      backDrop(['#1b244684','#4d648b4f','#0b172fae'],1.53,wide?-W*.08*p:-W*.015*p,0,1.1,wide?.012:0);
      let m;K.shadow(x,ph*.175,.42,y);
      // 腕を前へ振り切って足を踏ん張る、放った時の姿勢。顔は公式正本のまま。
      pixie(x,y,ph,{L:[-.97,-.82],R:[.58,.53],ll:[.18,-.13],lr:[.17,-.10],
        wing:.13,wingR:.16,tail:.16+.04*Math.sin(t/90),tilt:-.025,rot:.11,mid:.14,mark:v=>{m=v;}});
      if(m){const l=m.handL,r=m.handR,origin=[Math.max(l[0],r[0])+ph*.045,(l[1]+r[1])*.5],
        dx=target[0]-origin[0],dy=target[1]-origin[1],len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),
        u=wide?.49:.36,through=[origin[0]+dx*u,origin[1]+dy*u],rot=wide?.035:-.77,
        gx=through[0]+(wide?0:gh*.20),gy=through[1]+gh*(wide?.25:.21),bw=U*(wide?.62:.33);
        const ray=(h,a)=>{pic('d48RayFlow',(origin[0]+target[0])*.5,(origin[1]+target[1])*.5,h,len,{rot:ang+Math.PI*.5,a});
          pic('pwBeamV'+Math.floor(t/42)%4,(origin[0]+target[0])*.5,(origin[1]+target[1])*.5,h*.48,len,{rot:ang-Math.PI*.5,a:a*.83});};
        for(const hand of[l,r]){const ax=origin[0]-hand[0],ay=origin[1]-hand[1],n=Math.hypot(ax,ay);
          pic('pwBeamV'+Math.floor(t/44)%4,(hand[0]+origin[0])*.5,(hand[1]+origin[1])*.5,U*.14,n,{rot:Math.atan2(ay,ax)-Math.PI*.5,a:.95});
          pic('d48ChargeStar',...hand,U*.10,0,{a:.77,rot:t/180});}
        ray(bw,.94);
        K.shadow(gx,gh*.20,.29,wide?H*.93:gy+gh*.12);
        float('Ghost',gx,gy,gh,{skin:'im',rot,tail:.15*Math.sin(t/100),
          L:[271,mix(610,555,p),-.12],R:[807,mix(492,450,p),.13]});
        // 透過する腹の小面積にだけ淡い本物の光を重ねる。顔・帽子へ線を描かない。
        g.save();g.beginPath();g.ellipse(through[0],through[1],gh*.16,gh*.16,rot,0,Math.PI*2);g.clip();
        ray(bw*.33,.66);pic('d48Orbit',...through,gh*.36,gh*.27,{a:.52,rot:.4,op:'screen'});g.restore();
      }
      return;
    }
    // 一度当たって止めたあと、敵だけへ切る。胸から押し戻され、飛び、後ろの石床へ退く。
    if(t>=3900&&t<4560){
      const ms=t-3820,post=Math.max(0,ms-80),p=ease(seg(post,0,570)),air=Math.sin(Math.PI*p),
        kick=1-seg(post,0,210),land=Math.sin(Math.PI*seg(post,475,650)),
        h=(wide?H*.84:W*.87)*(1-.17*p),
        x=wide?mix(W*.59,W*.79,p):mix(W*.43,W*.58,p),
        y=wide?H*.95-h*.19*air+h*.03*land:mix(H*.77,H*.49,p)-h*.16*air+h*.022*land,
        ix=x-h*.035,iy=y-h*.57;
      // 奥の石を同じ座標に置き、敵だけの移動距離と反動が分かるようにする。
      backDrop(['#202746db','#59679094','#11182ddb'],1.70,wide?-W*.08:-W*.03,0,.70,0);
      streaks(ix,iy,.76*kick,true);
      K.shadow(x,h*.34,.46*(1-.55*air),wide?H*.95:mix(H*.77,H*.49,p));
      if(A.foe&&gone>0)K.mon(A.foe,x,y,h,{rot:.32*kick+.31*air-.09*land,sy:1-.045*kick-.025*land,a:gone,flip:false});
      // ひとつの胸の衝撃が、白の絵から散る絵へ移る。白い光には赤炎・雷色を入れない。
      const z=U*(wide?1.35:1.03),a=1-seg(post,0,420);
      pic('d48HitBloom',ix,iy,z*(.79+.45*out(p)),0,{a:a*.96,rot:.19});
      pic('d48HitRing',ix,iy,z*(.65+.98*out(p)),0,{a:a*.65,rot:.28});
      pic('d48HitDust',ix,iy,z*(.9+.40*p),0,{a:(1-seg(post,120,570))*.66,rot:.25});
      P.sparks(ix,iy,post,h*.87,{c:'V',s:21,n:A.lite?9:18,dur:690});
      if(post>=480&&!A.kill)P.ground(x,wide?H*.95:mix(H*.77,H*.49,p),post-480,{r:wide?.60:.50,crack:null});
      if(post<230)K.shake((1-post/230)*U*.049);
      return;
    }
    // 空振りの拳を床の高さで独立に見せる。直前の引きの絵で二人は退避済み。
    if(t>=5500&&t<6060&&!A.kill){
      const ms=t-5500,drop=ease(seg(t,5500,5610)),rest=swing(5610,5670,5740,6010),
        h=wide?H*1.18:W*1.18,x=wide?W*.67:W*.89,fy=H*(wide?.80:.79),
        z=h/911,q=mix(.88,.04,drop)+.09*rest,bodyRot=mix(-.05,-.58,drop)+.055*rest,
        pivot=[270,493],finger=[211,827];
      const tip=(a,b)=>{const dx=pivot[0]+(finger[0]-pivot[0])*Math.cos(a)-(finger[1]-pivot[1])*Math.sin(a)-533,
        dy=pivot[1]+(finger[0]-pivot[0])*Math.sin(a)+(finger[1]-pivot[1])*Math.cos(a)-962;
        return [z*(dx*Math.cos(b)-dy*Math.sin(b)),z*(dx*Math.sin(b)+dy*Math.cos(b))];};
      const hit=tip(.04,-.58),pos=tip(q,bodyRot),foot=fy-hit[1],fx=x+pos[0],py=foot+pos[1],hx=x+hit[0];
      const stone=X.tex('d48Floor');if(stone){const k=Math.max(W/stone.width,H/stone.height)*1.33;
        g.drawImage(stone,0,stone.height*.14,stone.width,stone.height*.86,(W-stone.width*k)*.5-W*.03*(1-drop),(H-stone.height*k)*.35,stone.width*k,stone.height*k);
        K.fill('#29160b',.28);const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,'#21180dbc');v.addColorStop(.52,'#39231722');v.addColorStop(1,'#0b07091a');g.fillStyle=v;g.fillRect(0,0,W,H);}
      else backDrop(['#38281f91','#8d5a3296','#150c0bd8'],1.72,-W*.06,H*-.24,1,.035*(1-drop));
      const E=X.d48EnemyArm;
      // この寄りでは顔をカメラ外に出してもよいが、拳と肩から床への道を一枚に収める。
      if(E&&A.foe){
        g.save();g.translate(x,foot);g.rotate(bodyRot);g.scale(z,z);g.translate(-533,-962);
        g.save();g.translate(...pivot);g.rotate(q);g.translate(-pivot[0],-pivot[1]);g.drawImage(E.arm,0,0,1066,1066);g.restore();
        g.drawImage(E.base,0,0,1066,1066);
        g.save();g.translate(...pivot);g.rotate(q*.43);g.translate(-pivot[0],-pivot[1]);g.drawImage(E.joint,0,0,1066,1066);g.restore();g.restore();
      }else if(A.foe){K.mon(A.foe,x-H*.045*drop,fy+h*.10,h,{rot:mix(-.21,.18,drop),sy:1-.04*rest});}
      if(t>=5610){
        P.ground(hx,fy,ms-110,{r:wide?.86:.76,crack:null});
        const ep=out(seg(t,5610,5960));for(let i=0;i<(A.lite?5:10);i++){
          const a=(i*2.3)%Math.PI+Math.PI,rr=U*(.20+.35*((i*53)%11)/11),v=ep;
          pic('pwRock'+i%4,hx+Math.cos(a)*rr*v,fy+Math.sin(a)*rr*v+rr*v*v*.68,U*(.026+.025*(i%3)/2),0,{a:1-v,rot:i+v*3});
        }
        if(t<5780)K.shake(U*.03*(1-seg(t,5610,5780)));
      }else{
        const yy=py-h*.12;g.save();g.globalAlpha=.40*(1-drop);g.strokeStyle='#e7c69b';g.lineWidth=3.4;g.lineCap='round';
        for(let i=0;i<3;i++){g.beginPath();g.moveTo(fx+U*(.14+i*.018),yy-U*(.18+i*.035));g.quadraticCurveTo(fx+U*.07,yy-U*.07,fx-U*.015,yy+U*.035);g.stroke();}g.restore();
      }
      return;
    }
    // 強がって胸を張った直後、足元にだけ切り込む。震える両膝と足を実際に交互に動かし、
    // 直後の二人に戻って、ゴーストが口元を押さえる動きの落ちを見せる。
    if(t>=6350&&t<6600){
      const p=seg(t,6350,6600),j=Math.sin((t-6350)*Math.PI*2/123),
        h=wide?H*1.60:H*1.60,x=W*.50,y=H*(wide?.90:.88);
      const stone=X.tex('d48Floor');if(stone){const k=Math.max(W/stone.width,H/stone.height)*1.14;
        g.drawImage(stone,0,stone.height*.14,stone.width,stone.height*.86,(W-stone.width*k)*.5+U*.015*Math.sin(p*Math.PI),(H-stone.height*k)*.32,stone.width*k,stone.height*k);
        K.fill('#261830',.30);}
      else backDrop(['#2e203a76','#7e543a55','#170d2a8a'],1.65,0,-H*.12,1,0);
      K.shadow(x,h*.17,.46,y);
      pixie(x,y,h,{L:[.68,.62],R:[.18,-.85],ll:[.055+.12*j,-.08-.14*j],lr:[.055+.12*j,-.08-.14*j],wing:.015,wingR:.08,tail:.09,tilt:.055,nod:-2,mid:.12});
      return;
    }
    // 結び：ピクシーは腕を腰へ持っていき、強がるいつもの顔で立つ。
    // しかし最後の足だけ小刻みに震える。ゴーストは片手を口の横に持ち上げ、肩を揺らして笑う。
    if(t>=6060){
      const p=ease(seg(t,6060,6880)),proud=ease(seg(t,6060,6230)),step=Math.sin(Math.PI*seg(t,6060,6370)),
        h=wide?H*.86:H*.49,hh=h*(wide?.76:.68),y=wide?H*.93:H*.87,x=wide?W*.40:W*.36,
        trem=seg(t,6360,6430),j=Math.sin((t-6350)*Math.PI*2/123)*trem;
      backDrop(['#281f376e','#6e513a27','#120b2373'],1.30,W*.03*(1-p),0,1,0);
      const gx=wide?W*.64:W*.70,gy=y-h*(wide?.18:.60)-hh*.045*Math.sin(t/80);
      float('Ghost',gx,gy,hh,{skin:'im',rot:-.10+.075*Math.sin(t/92),tail:.15*Math.sin(t/150),
        hatQ:.045*Math.sin(t/146),L:[mix(281,237,p),mix(727,539,p),-.16],
        R:[mix(746,693,p),mix(722,500,p),.15]});
      K.shadow(x,h*.17,.39,y);
      // 胴・顔・腕・翼は落ち着いたまま。下半身だけ左右の股と膝を反対の拍で振る。
      let m;pixie(x+h*.035*p,y-h*.029*step,h,{L:[mix(.45,.68,proud),mix(-.43,.62,proud)],R:[mix(.44,.18,proud),mix(-.43,-.85,proud)],
        ll:[.055+.12*j,-.08-.14*j],lr:[.055+.12*j,-.08-.14*j],
        wing:.055+.035*(1-trem),wingR:.12,tail:.09,rot:.025*(1-p),tilt:.115*proud,nod:-5*proud,mid:.12,mark:v=>{m=v;}});
      // 胸を張り「平気」というふうに片手を上げ、もう片手を腰へ。最後の冷汗は外側だけ。
      if(m&&t>=6600)sweat(m.face[0]-h*.135,m.face[1]-h*.025,U*.030,seg(t,6600,6920));
      return;
    }

    // 引きの場面だけ全員を同じ画面に置き、腹を抜ける直線と回避の空きが読み取れる。
    const sweep=swing(3250,3390,3930,4070),pan=(wide?W*.045:W*.035)*sweep;
    backDrop(['#0b101f9f','#22304e48','#100b238c'],1.10+.09*sweep,wide?W*.024*Math.sin(t/420)-pan:W*.015*Math.sin(t/320)-pan,0,.60+.6*sweep,-.012*sweep);
    if(fire>0){
      // 発射の瞬間、照明の暖色を引き、白い光を石畳と柱へ走らせる。顔はまだ重ねない。
      const c=g.createRadialGradient((px+ex)*.5,(py+impact[1])*.5,0,(px+ex)*.5,(py+impact[1])*.5,U*1.14);
      c.addColorStop(0,'#eef2ffb4');c.addColorStop(.4,'#c4d5f85c');c.addColorStop(1,'#a5b6e000');
      g.save();g.globalAlpha*=.25+.75*sweep;g.globalCompositeOperation='screen';g.fillStyle=c;g.fillRect(0,0,W,H);g.restore();
      streaks(impact[0],impact[1],.35+.42*sweep,true);
    }
    K.shadow(px,ph*.17,.48, yf); K.shadow(foeX,eh*.37,.42*gone,ef);
    // 飛んでいく先は手先から敵の胸。ゴーストは直線の途中に来る。
    const arms={
      L:[mix(.04,-.98,brace)+startle*.39, mix(-.05,-.82,brace)-startle*.48],
      R:[mix(.04,.58,brace)+startle*.49, mix(-.05,.53,brace)-startle*.61]
    };
    // ゴーレムの拳は石の実画素。実際は誰に当たっても、敵が狙いを外した動きで終わる。
    const enemy=()=>{if(!A.foe||gone<=0)return;const E=X.d48EnemyArm;
      if(E&&punch>.002){
        const z=eh/911;g.save();g.globalAlpha*=gone;g.translate(foeX,foeY);g.rotate(-.10*punch+.10*eFall);g.scale(z,z);g.translate(-533,-962);
        g.save();g.translate(270,493);g.rotate(punch*1.42);g.translate(-270,-493);g.drawImage(E.arm,0,0,1066,1066);g.restore();g.drawImage(E.base,0,0,1066,1066);
        // 肘の実際の多角形の石を回転の半分だけ追わせる。関節の切り口はこの石の裏に隠す。
        g.save();g.translate(270,493);g.rotate(punch*.62);g.translate(-270,-493);g.drawImage(E.joint,0,0,1066,1066);g.restore();g.restore();
      }else K.mon(A.foe,foeX,foeY,eh,{rot:eFall*.23-ready*.075-punch*.13,a:gone,sy:1-.055*ready,flip:false});
    };enemy();
    const ghostRot=.10*(1-peek)+.10*startle-.17*evade-(wide?0:.88*swing(1750,2950,4300,4700));
    const ghost=()=>float('Ghost',gx,gy,gh,{skin:'im',rot:ghostRot,tail:.11*Math.sin(t/270)+.12*evade,
      L:[mix(281,245,peek)+100*evade,mix(727,580,peek)+45*fire,-.08],R:[mix(746,810,peek)-125*evade,mix(722,455,peek)+205*fire,.08]});
    const ghostShadow=()=>K.shadow(gx,gh*.20,.35,wide?stand-8:Math.max(gy+22,ghostf1+5));
    if(peek<.48){ghostShadow();ghost();}
    let marks;
    pixie(px,py,ph,{...arms,ll:[.03+.15*startle,-.13*startle],lr:[.02+.13*evade,-.12*startle],wing:.03-.23*startle+.19*fire,wingR:.06+.18*fire,tail:.10*Math.sin(t/300)+.18*startle,tilt:-.05-.05*startle,rot:sway,mid:.08,mark:v=>{marks=v;}});
    if(!marks){if(peek>=.48){ghostShadow();ghost();}if(hitStop)g.restore();return;}
    const l=marks.handL,r=marks.handR,mid=[(l[0]+r[0])*.5,(l[1]+r[1])*.5],origin=[Math.max(l[0],r[0])+U*.035,mid[1]-U*.01];
    // 腹の真ん中を通すため浮く高さを変える。縦では光が上へ向かうので、顔は線から左へ逃す。
    const through=[mix(origin[0],impact[0],.48),mix(origin[1],impact[1],.48)];
    const align=swing(1750,2950,4300,4700);
    gx=mix(gx,through[0]+(wide?0:gh*.215),align);gy=mix(gy,through[1]+gh*(wide?.25:.21),align);
    if(peek>=.48){ghostShadow();if(!beamScene)ghost();}
    // びっくりしたことを絵の姿勢と短い光で見せる。顔の表情は描き換えない。
    if(startle>.02){const [xf,y]=marks.face,x=Math.max(ph*.38,xf);for(let i=0;i<3;i++){const an=-2.1+i*.5,l=U*.042*startle;g.save();g.strokeStyle='#ffe9b6';g.lineCap='round';g.lineWidth=2.5;g.globalAlpha*=startle;g.beginPath();g.moveTo(x-ph*.29+Math.cos(an)*l,y-ph*.26+Math.sin(an)*l);g.lineTo(x-ph*.29+Math.cos(an)*2*l,y-ph*.26+Math.sin(an)*2*l);g.stroke();g.restore();}}
    const laser=(a,b,p,q,width,al,material=true)=>{
      if(p<=q || al<=0)return;
      const dx=b[0]-a[0],dy=b[1]-a[1],x=a[0]+dx*(p+q)*.5,y=a[1]+dy*(p+q)*.5,
        n=Math.hypot(dx,dy)*(p-q),ang=Math.atan2(dy,dx),frame=Math.floor(t/44)%4;
      // 本編の光柱の描き込まれた白い布と、連続する白光の芯を重ねるだけ。塗った矩形・縁取りは作らない。
      if(material)pic('d48RayFlow',x,y,width,n,{rot:ang+Math.PI*.5,a:al*.97});
      pic('pwBeamV'+frame,x,y,width*(material?.58:1),n,{rot:ang-Math.PI*.5,a:al*.87,op:material?'source-over':'screen'});
    };
    // 2つの手に先に光が集まり、2本の細い光が合わさって大きい一撃になる。
    const charge=swing(2640,3160,3350,3500),flight=seg(t,3250,3820),trail=seg(t,3980,4420);
    if(charge>0){for(const hand of [l,r]){light('gW',...hand,U*.052*charge,.88);pic('pwStarV',...hand,U*.085*charge,0,{a:.95,rot:t/380});}}
    if(t>=3250&&t<4440){const v=out(seg(t,3250,3440)),a=1-ease(trail);for(const hand of[l,r])laser(hand,origin,v,trail,U*.155,a,false);
      const end=flight,start=trail*.98;
      const width=U*(wide?.60:.32)*(1+.045*Math.sin(t/43));
      const gx0=through[0],gy0=through[1],rx=gh*.22,ry=gh*.22,
        fc=[gx+Math.sin(ghostRot)*gh*.545,gy-Math.cos(ghostRot)*gh*.545];
      // 光はゴーストの奥を横切る一本。先に太い光を描き、ゴーストの体は一度だけその上へ置く。
      // 透過の腹だけに弱い光芯を重ねるため、顔/帽子をまるごと画面に残す。
      laser(origin,impact,end,start,width,a);
      if(end<.99){const bx=mix(origin[0],impact[0],end),by=mix(origin[1],impact[1],end);
        pic('d48ChargeStar',bx,by,U*.24,0,{a:a*.91,rot:.3});}
      if(beamScene&&peek>=.48)ghost();
      const avoidFace=()=>{const q=new Path2D();q.rect(-200,-200,W+400,H+400);
        q.ellipse(fc[0],fc[1],gh*.205,gh*.17,ghostRot,0,Math.PI*2);g.clip(q,'evenodd');};
      g.save();avoidFace();g.beginPath();g.ellipse(gx0,gy0,rx,ry,0,0,Math.PI*2);g.clip();
      laser(origin,impact,end,start,width*.38,a*.64,true);
      const midArc=swing(3470,3560,3710,3900),hx=mix(origin[0],impact[0],.45),hy=mix(origin[1],impact[1],.45);
      if(midArc>0)pic('d48Orbit',hx,hy,gh*.36,gh*.27,{a:midArc*.47,rot:.7,op:'screen'});
      g.restore();
    }
    // 一撃の数字は共通の表示。胸の当たりから短い光と細かな光の粒が散る。
    if(hitStop){
      // 80msはこの決めの一枚。白い描き込みのある爆発で敵の体が一瞬隠れ、
      // 光線の起点とゴーストは左の空間に残す。数字は従来の共通表示で1つだけ。
      const sz=U*(wide?1.17:.91);
      // 元の透明な輪郭のまま、敵を隠す大径。四角い切り口を見せない。
      // 白い芯は胸に保ち、向こうのゴーストの顔は光束の外に残す。
      const ix=impact[0]+(wide?U*.045:U*.018),iy=impact[1];
      light('gW',ix,iy,sz*.46,.54);
      pic('d48HitRing',ix,iy,sz*1.06,0,{a:.71,rot:.30});
      pic('d48HitBloom',ix,iy,sz*1.16,0,{a:1,rot:.22});
      pic('d48ChargeStar',ix,iy,sz*.57,0,{a:.81,rot:.18});
      pic('pwStarV',ix,iy,sz*.82,0,{a:.72,rot:.42});
    }
    // 敵の見当違いの拳は味方より下に。二人が距離を取り、何にも当たらず石床をたたく。
    if(!A.kill&&t>=5290&&t<6070){const qp=seg(t,5290,5670),k=1-seg(t,5670,6070),sx=foeX-eh*.56,sy=foeY-eh*.2;
      if(qp<.95){g.save();g.globalAlpha*=k*.7;g.strokeStyle='#e7c69b';g.lineWidth=3.2;g.lineCap='round';g.beginPath();g.ellipse(sx+eh*.20,sy-eh*.22,eh*.35,eh*.30,-.68,Math.PI*.68,Math.PI*(.68+.75*out(qp)));g.stroke();g.restore();}
      if(t>=5600){P.ground(sx,sy+eh*.25,t-5600,{r:.52,crack:null});if(t<5780)K.shake(U*.018*(1-seg(t,5600,5780)));}
    }
    if(t>=5960&&!A.kill){const p=seg(t,5960,6180);for(let i=0;i<3;i++){const a=i*Math.PI*2/3+t/190;pic('pwStarV', foeX+Math.cos(a)*eh*.16,foeY-eh*1.07+Math.sin(a)*eh*.065,U*.033,0,{a:.58*(1-.3*p)});}}
    if(hitStop)g.restore();
  }
});
