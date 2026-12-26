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
// d48の極寄りで見える腕の切り出し境界だけを補修する。
// 元の白い上腕に分離時に1〜3pxの赤/紫の翼の色が残る列を、同じ腕の同じ行の肌画素へ戻す。
// 袖の赤、指、顔、胴、翼、肌の輪郭・アルファは不変。明らかな離れた小片だけは透明へ戻す。
const beatQuestD48Pixie = Q=>{
  const r=beatQuestPixieArt(Q,0)['pixie-im']();if(!r)return null;
  let fixed=0,removed=0;
  for(const l of r.layers){
    if(l.index!==1&&l.index!==2)continue;
    const {w,h,part:d}=l,src=new Uint8ClampedArray(d);
    const skin=i=>{const a=src[i+3];return a>=185&&src[i]/a>.79&&src[i+1]/a>.60&&src[i+2]/a>.57&&Math.abs(src[i]-src[i+1])/a<.27;};
    for(let y=0;y<h;y++){const yy=r.oy+l.b+y;if(yy<389||yy>539)continue;
      for(let x=0;x<w;x++){const i=(y*w+x)*4,a=src[i+3];if(a<12)continue;
        const r0=src[i]/a,g0=src[i+1]/a,b0=src[i+2]/a,
          fringe=yy<=508?(!skin(i)||a<240||g0<.75):(!skin(i)&&b0>r0*.76&&g0<.71);
        if(!fringe)continue;
        let donor=-1;
        for(let n=1;n<=5&&donor<0;n++)for(const xx of[x-n,x+n])if(xx>=0&&xx<w&&skin((y*w+xx)*4)){donor=(y*w+xx)*4;break;}
        if(donor>=0){for(let m=0;m<3;m++)d[i+m]=Math.round(src[donor+m]*a/src[donor+3]);fixed++;}
      }
    }
    // 袖の外へ離れた数画素の翼残片だけ除く。手の指や輪郭の半透明画素は残す。
    const mark=new Uint16Array(w*h),stack=new Uint32Array(w*h),sizes=[0];
    for(let i=0;i<w*h;i++){if(mark[i]||d[i*4+3]<28)continue;const n=sizes.length;let z=0,count=0;
      stack[z++]=i;mark[i]=n;
      while(z){const q=stack[--z],x=q%w;count++;
        for(const k of[x?q-1:-1,x<w-1?q+1:-1,q-w,q+w])if(k>=0&&k<w*h&&!mark[k]&&d[k*4+3]>=28){mark[k]=n;stack[z++]=k;}
      }sizes[n]=count;
    }
    const major=sizes.indexOf(Math.max(...sizes));
    for(let i=0;i<w*h;i++)if(d[i*4+3]&&mark[i]!==major){
      const x=i%w,y=(i/w)|0;let near=false;
      for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(w-1,x+1);xx++)if(mark[yy*w+xx]===major)near=true;
      if(!near&&(mark[i]===0||sizes[mark[i]]<20)){d.fill(0,i*4,i*4+4);removed++;}
    }
    // 同じ縮小面生成法を再実行。動いている間に画素の読み書きはしない。
    for(let z=1;z<l.mip.length;z++){const prev=l.mip[z-1],curr=l.mip[z],data=curr.data;data.fill(0);
      for(let yy=0;yy<curr.h;yy++)for(let xx=0;xx<curr.w;xx++){
        const i=(yy*curr.w+xx)*4;for(let b=0;b<2;b++)for(let a=0;a<2;a++){
          if(yy*2+b>=prev.h||xx*2+a>=prev.w)continue;const k=((yy*2+b)*prev.w+xx*2+a)*4;
          for(let m=0;m<4;m++)data[i+m]+=prev.data[k+m]*.25;
        }
      }
    }
  }
  // 大写しにだけ使う上腕。輪郭は正本の肩〜袖の境から採った座標を
  // なだらかな曲線で結び、画素中央と両端の距離で部分被覆を残す。
  // 旧部品を拡大したあとにぼかさない。肌の色も陰もピクシー本人の同じ腕から。
  const armArt=Q.make(r.W,r.H,g=>g.drawImage(r.source,...r.register)),
    ref=armArt.getContext('2d').getImageData(0,0,r.W,r.H).data,
    get=(x,y)=>(Math.round(y-r.oy)*r.W+Math.round(x-r.ox))*4,
    clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ss=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  const keys=[
    [387,562,562,563,563],[390,554,561.6,553,564],[395,541.2,560.3,541.3,563],
    [400,532.7,558.2,534.2,560.6],[409,525.8,549.5,527.6,552.5],[420,521.8,539.2,522.8,542.3],
    [426,519.2,538.1,520.2,540.9],[445,511.5,536.7,512.4,539.2],[464,503.8,535.0,504.4,537.1],
    [478,497.2,533.3,498.1,535.1],[492,490.5,530.1,491.1,531.7],[507,482.4,525.6,483.0,527.2],
    [521,474.5,521.6,475.3,523.1],[534,466.4,516.5,467.3,518.1]
  ];
  const edge=(y,col)=>{
    let i=0;while(i<keys.length-2&&y>keys[i+1][0])i++;
    const a=keys[i],b=keys[i+1],aa=keys[Math.max(i-1,0)],bb=keys[Math.min(i+2,keys.length-1)],
      dy=b[0]-a[0],t=clamp((y-a[0])/dy,0,1),t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*a[col]+(t3-2*t2+t)*dy*(b[col]-aa[col])/(b[0]-aa[0])
      +(-2*t3+3*t2)*b[col]+(t3-t2)*dy*(bb[col]-a[col])/(bb[0]-a[0]);
  };
  r.d48BaseLayers=r.layers;
  r.d48CloseLayers=r.layers.map(l=>{
    if(l.index!==1&&l.index!==2)return l;
    const side=l.index===2,real=x=>side?1165-x:x,k=side?3:1,part=l.part.slice(),
      mip=l.mip.map((m,i)=>({...m,data:i?new Uint8ClampedArray(m.data.length):part})),
      outline=get(real(side?515:516),435);
    // 陰の色は透明境界の外側を採らず、同じ向きの肩にある実際の淡い影を使う。
    let shade=outline;
    if(ref[shade+3]<85||ref[shade+1]<110||ref[shade+1]>210)shade=get(516,435);
    for(let yy=387;yy<510;yy++){
      const lo=edge(yy,k),hi=edge(yy,k+1),
        join=ss((yy-387)/5)*(1-ss((yy-498)/11));
      for(let j=Math.floor(lo)-7;j<Math.ceil(hi)+8;j++){
        const x=real(j)-r.ox-l.a,y=yy-r.oy-l.b,idx=(y*l.w+x)*4;
        if(x<0||y<0||x>=l.w||y>=l.h)continue;
        const q=get(real(j),yy),before=l.part[idx+3];
        // 手袋の赤い部分は旧画素そのまま。翼の膜/裏地は腕の色の指標にしない。
        if(yy>=509&&ref[q]>166&&ref[q]-ref[q+1]>68&&j>lo+1&&j<hi-1)continue;
        const dist=Math.min(j-lo,hi-j);
        if(dist>=3.2&&before>=245)continue;
        const alpha=clamp(dist/1.68+.5,0,1)*255;
        const donorJ=Math.round(clamp(j,lo+3.0,hi-3.0)),p0=get(real(donorJ),yy),
          donorSkin=ref[p0+3]>120&&ref[p0]>186&&ref[p0+1]>142&&ref[p0]-ref[p0+1]<80,
          core=donorSkin?p0:get(real((lo+hi)*.5),yy);
        const tone=clamp((2.6-dist)/3.0,0,1)*.97,
          a=alpha*join+before*(1-join);
        for(let c=0;c<3;c++){
          let col=ref[core+c]*(1-tone)+ref[shade+c]*tone;
          // ふちの内側も正本の塗りをそのまま残す。
          if(dist>=3.2&&ref[q+3]>120)col=ref[q+c];
          part[idx+c]=Math.round(col*alpha*join/255+l.part[idx+c]*(1-join));
        }
        part[idx+3]=Math.round(a);
      }
    }
    for(let i=1;i<mip.length;i++){const a=mip[i-1],b=mip[i];for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
      const dst=4*(y*b.w+x);for(let k=0;k<4;k++){
        for(let yy=2*y;yy<Math.min(a.h,2*y+2);yy++)for(let xx=2*x;xx<Math.min(a.w,2*x+2);xx++)b.data[dst+k]+=a.data[(yy*a.w+xx)*4+k]*.25;
      }
    }}
    return {...l,part,mip};
  });
  r.d48Seam={fixed,removed};return r;
};
const beatQuestD48Art = Q => ({
  'pixie-im':()=>beatQuestD48Pixie(Q),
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
  // 白魔法が通る短い時間だけ使う、正本の地下室の実画素で作った白銀の照明面。
  // 奥の階段へ光が先に届き、床は奥から手前へ広がる長い照射、柱の内面は明るく外面は影。
  // 白を全面に掛けず、元の石の凹凸・階段・木の樽をそのまま読めるように露出差を作る。
  d48SilverCellar:()=>{
    const f=Q.tex('d48Cellar');if(!f)return null;
    const n=850,k=n/f.width;
    return Q.make(n,Math.round(f.height*k),(g,W,H)=>{
      g.drawImage(f,0,0,W,H);const q=g.getImageData(0,0,W,H),d=q.data;
      const cl=v=>Math.max(0,Math.min(1,v)),ss=v=>{v=cl(v);return v*v*(3-2*v);};
      // 同じガウス式の4097点表を先に用意。画素ごとの指数計算は避ける。
      const lut=Float32Array.from({length:4097},(_,i)=>Math.exp(-i/256)),
        bell=(x,c,r)=>{const v=(x-c)/r,z=v*v*256;if(z>=4096)return 0;const i=z|0;return lut[i]+(lut[i+1]-lut[i])*(z-i);},
        ux=Float32Array.from({length:W},(_,i)=>(i+.5)/W),
        wx=Float32Array.from(ux,u=>bell(u,.50,.28)),sx=Float32Array.from(ux,u=>bell(u,.50,.112)),
        cx=Float32Array.from(ux,u=>bell(u,.301,.024)+bell(u,.699,.024)),ax2=Float32Array.from(ux,u=>((u-.5)/.145)**2);
      for(let y=0;y<H;y++){const v=(y+.5)/H,depth=ss((v-.56)/.44),
          wa=.62+.38*bell(v,.43,.26),st=bell(v,.47,.17)*.42,co=bell(v,.38,.23)*.36,ay2=((v-.47)/.215)**2;
        for(let x=0;x<W;x++){const u=ux[x],i=(y*W+x)*4,
            wall=wx[x]*wa,arch=bell(Math.sqrt(ax2[x]+ay2),1,.19)*.26,step=sx[x]*st,column=cx[x]*co;
          let floor=0;
          if(depth>0){const lane=bell(u,.50+depth*.055,.082+depth*.31),
              castL=bell(u,.27-depth*.255,.034+depth*.040),castR=bell(u,.73+depth*.25,.040+depth*.042),
              barrel=(bell(u,.12-depth*.08,.105+depth*.025)+bell(u,.88+depth*.08,.09+depth*.026))*depth,
              shadows=(castL+castR)*(.25+.70*depth)+barrel*.38;
            floor=cl(.26+.88*lane-.82*shadows);}
          const strength=cl((1-depth)*cl(.15+wall+arch+step+column)+depth*floor);
          const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],dark=.62+.20*strength;
          // 銀白の強い反射を上げながら、暗い石の割れ目が消えないよう元の明暗を残す。
          const z=cl(strength*.79),base=lum*dark;
          const a=base+(255-base)*z*.84;
          d[i]=Math.round(cl((a*.97)/255)*255);d[i+1]=Math.round(cl((a*1.012)/255)*255);
          d[i+2]=Math.round(cl((a*1.075+7*(1-strength))/255)*255);
        }}
      g.putImageData(q,0,0);
    });
  },
  d48SilverStairs:()=>{
    const f=Q.tex('d48SilverCellar');if(!f)return null;const k=f.width/1254;
    return Q.make(418,482,g=>g.drawImage(f,407*k,268*k,418*k,482*k,0,0,418,482));
  },
  // 術者・ゴーストの長い影は元の透明絵そのものの輪郭。足元を基点に床へ投影する。
  ...Object.fromEntries([['d48CastPixie',0],['d48CastGhost',1]].map(([name,at])=>[name,()=>{
    const o=Q.team[at]&&Q.team[at].art;if(!o||!o.im||!o.r)return null;
    const sw=o.r[2],sh=o.r[3],z=Math.min(1,320/sh),w=Math.max(1,Math.round(sw*z)),h=Math.max(1,Math.round(sh*z));
    return Q.make(w,h,g=>{g.drawImage(o.im,...o.r,0,0,w,h);g.globalCompositeOperation='source-in';
      g.fillStyle='#101b32';g.fillRect(0,0,w,h);});
  }])),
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
// 被弾ゴーレムの腰で公式画像を二分。頭、腕、石の面は描き直さず一体のまま回す。
const beatQuestD48HitParts = (foe) => {
  if(!foe||!foe.im||!/golem\.png(?:$|\?)/i.test(foe.im.src||''))return null;
  const mask=new Path2D('M357 520 Q420 516 440 525 Q456 573 490 580 Q531 594 575 580 Q612 570 626 525 Q650 516 709 520 L720 671 L732 695 L731 775 L738 840 L814 995 L255 995 L325 843 L331 775 L331 702 L345 670Z');
  const layer=lower=>{const c=document.createElement('canvas');c.width=c.height=640;
    const g=c.getContext('2d');g.scale(640/1066,640/1066);
    if(lower){g.clip(mask);g.drawImage(foe.im,0,0,1066,1066);}
    else {g.drawImage(foe.im,0,0,1066,1066);g.globalCompositeOperation='destination-out';g.fill(mask);}return c;};
  // 腰のひねりで原画では隠れていた左右の付け根が見える。太ももの上部の石そのものを
  // 同じ画素から小さい重なり代として採り、胸と脚の間の空白だけ塞ぐ（顔や新しい部品を描かない）。
  const hip=side=>{const c=document.createElement('canvas');c.width=142;c.height=148;const g=c.getContext('2d');
    const x=side?551:373;g.translate(-x,-505);const path=new Path2D();
    const pts=[[414,510],[475,531],[507,571],[496,628],[469,648],[388,634],[374,616],[394,555]];
    for(const [i,[a,b]] of pts.entries())path[i?'lineTo':'moveTo'](side?1066-a:a,b);path.closePath();g.clip(path);g.drawImage(foe.im,0,0,1066,1066);
    return {cv:c,x};};
  return {low:layer(true),high:layer(false),hips:[hip(false),hip(true)]};
};
const BEAT_QUEST_SCENE_D48 = Object.freeze({
  flow: [[0,1050,0],[1050,2280,1],'N',[2280,4240,2],[4240,5350,3],[5350,6880,4]],
  again:[0,6880],key:[3000,4690],hits:[3820],
  stage:{
    sheets:['sc:cellar48','light', ...beatQuestPowerSheets(['V'],['beam','star','hit'])],
    tex:['d48Cellar','d48SilverCellar','d48SilverStairs','d48CastPixie','d48CastGhost','d48Floor','d48NearL','d48NearR','d48Barrels','d48Stairs','pixie-im','d48PixieEyes','Ghost-im','d48ChargeStar','d48Orbit','d48RayFlow','d48HitBloom','d48HitRing','d48HitDust',...beatQuestPowerTex(['V'],['beam','star','hit']), 'gW','streak'],
    team:[[],[]],foe:[],make:beatQuestD48Art,
    warm:(X,A)=>[()=>{X.d48EnemyArm=beatQuestD48EnemyArm(A.foe);X.d48HitParts=beatQuestD48HitParts(A.foe);} ]
  },
  num:(t,wide)=>wide?(t<4860?[.18,.205]:[.633-.192*Math.max(0,Math.min(1,(t-4930)/180)),.15]):t>=3820&&t<4860?[.50,.90]:t>=4860&&t<5500?[.26,.105]:[.50,.125],
  se:[[730,'mb-p-hover',-8],[980,'mb-p-pop',-4],[1120,'mb-p-squeak',-4],[1310,'mb-p-tense',-8],[2600,'rise',-6],[3250,'mb-p-light-on',-3],[3470,'mb-p-swing-xl',-5],[3580,'mb-p-glint',-5],[3820,'mb-crit-boom',-3],[4050,'mb-p-thud-l',-5],[4730,'mb-p-whirl',-5],[5340,'mb-p-swing-xl',-3],[5610,'mb-p-thud-l',-2],[6030,'mb-p-boing',-6]],
  draw(K,t){
    this.paint(K,t);
    // ex-show の各描画呼び出しは A の新しいスプレッドコピーを渡す。
    // 再演の冒頭のこの一画だけ、共通 text で同じ題字・時刻・文字順を描く。
    // 文字ごとの拡大の上限を実フォントの画素矩形で決める。絵/次フレーム/共通部品は動かさない。
    if(K.A.short&&t<1500){
      const {g,W,H,wide,cl,out}=K,row=Array.from(K.A.name||''),s=Math.min(W*.12,wide?H*.14:48,W*.92/Math.max(4,row.length)),
        cx=W*.5-(wide?Math.min(52,W*.059):0),cy=H*(wide?.14:.10)-(wide&&t>=430&&t<790?15*Math.min(1,(t-430)/100):0),size=s*.98,edge=size*.13+2.0;
      g.save();g.font='900 '+size+'px "Hiragino Sans","Noto Sans JP","Noto Sans CJK JP",sans-serif';g.textAlign='center';g.textBaseline='middle';
      for(let i=0;i<row.length;i++){
        const d=t*2.6-i*95;if(d<=0)continue;
        const x=cx+(i-(row.length-1)*.5)*s,pp=1-out(d/170),rot=pp*.30,co=Math.cos(rot),si=Math.sin(rot),
          m=g.measureText(row[i]),xs=[-m.actualBoundingBoxLeft-edge,m.actualBoundingBoxRight+edge],ys=[-m.actualBoundingBoxAscent-edge,m.actualBoundingBoxDescent+edge],
          pts=xs.flatMap(u=>ys.map(v=>[u*co-v*si,u*si+v*co])),
          ax=Math.max(.01,-Math.min(...pts.map(p=>p[0]))),bx=Math.max(.01,Math.max(...pts.map(p=>p[0]))),
          ay=Math.max(.01,-Math.min(...pts.map(p=>p[1]))),by=Math.max(.01,Math.max(...pts.map(p=>p[1]))),
          safeR=(wide&&t<430?W*.728:W-4),z=Math.min(1+2.4*pp,(x-4)/ax,(safeR-x)/bx,(cy-4)/ay,(H-4-cy)/by);
        K.text(row[i],x,cy,size,{z,rot,a:cl(d/60)*(1-cl((t-1250)/250)),edge:K.L.deep,k:.26,c:'#ffffff'});
      }
      g.restore();K.A.short=false; // 同じ名を2回出さない。再演冒頭 ph[3]===0 の幕はそのまま。
    }
  },
  paint(K0,t){
    const K=beatQuestStageKit(K0),{g,A,X,W,H,U,wide,seg,mix,cl,out,pic,light}=K,pixieBase=beatQuestPixieKit(K),{float}=beatQuestFloatKit(K),P=beatQuestPowerKit(K);
    // 命中の実時刻は動かさない。3820から80msだけ体・光の絵の時刻を固定し、
    // カメラの揺れは本来のフレーム時刻に従わせる（30fpsで2〜3コマ）。
    const realT=t,hitStop=realT>=3820&&realT<3900;
    if(hitStop)t=3820;
    const beamScene=t>=3250&&t<=3820;
    const ease=p=>p*p*(3-2*p),during=(a,b)=>ease(seg(t,a,b)),swing=(a,b,c,d)=>during(a,b)*(1-during(c,d));
    // 公式の目の開閉のみ。頭の剛体変換(同じ原点・傾き・上下・全体カメラ)へ載せ、
    // 目以外のリグは一切変えない。neutral はオーバーレイを出さない。
    const pixie=(x,foot,h,o={})=>{
      const rig=X.tex('pixie-im');
      if(rig&&rig.d48CloseLayers){
        const layers=t>=2090&&t<3250&&(wide||t<2180||!o.mark)?rig.d48CloseLayers:rig.d48BaseLayers;
        if(rig.layers!==layers){rig.layers=layers;rig.last=null;}
      }
      pixieBase(x,foot,h,o);
      let e=1,w=0;
      if(t>=1050&&t<1670)e=1+.22*swing(1050,1150,1490,1670);
      else if(t>=1670&&t<2180)e=1-.12*during(1730,2100);
      if(t>=1690&&t<2050)w=swing(1690,1790,1940,2050)*.87;
      else if(t>=2180&&t<4450)e=1-.38*during(2180,2590)*(1-during(3900,4450));
      if(t>=6080&&t<6280)w=swing(6090,6170,6220,6280);
      if(t>=6280&&t<6600)e=1+.18*swing(6280,6400,6530,6600);
      if(t>=6600)w=swing(6600,6700,6770,6865);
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
    const backDrop=(tone,zoom=1,ox=0,oy=0,depth=.0,tilt=0,illum=0)=>{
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
        if(illum>0){const silver=X.tex('d48SilverCellar');if(silver){g.save();g.globalAlpha=illum;g.drawImage(silver,xx,yy,w*k,h*k);g.restore();}}
        g.restore();
      }else K.fill('#170d25');
      g.save();g.globalAlpha*=1-.88*illum;
      const q=g.createLinearGradient(0,0,W,H);q.addColorStop(0,tone[0]);q.addColorStop(.43,tone[1]);q.addColorStop(1,tone[2]);g.fillStyle=q;g.fillRect(-40,-40,W+80,H+80);
      const v=g.createRadialGradient(W*.5,H*.53,U*.13,W*.5,H*.53,Math.max(W,H)*.64);v.addColorStop(0,'#08031800');v.addColorStop(1,'#070313cf');g.fillStyle=v;g.fillRect(-40,-40,W+80,H+80);g.restore();
    };
    // 床だけの投影。輪郭の実画素を光の反対に倒し、遠くなるほど影は薄くなる。
    const cast=(key,x,y,h,dx,dy,a=.30)=>{
      const im=X.tex(key);if(!im||a<=0)return;const w=h*im.width/im.height;
      g.save();g.globalAlpha*=a;g.translate(x,y);g.transform(1,0,-dx/h,-dy/h,0,0);
      g.drawImage(im,-w*.5,-h,w,h);g.restore();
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
    // 縦の極寄りはd01/d02/d08の映画式に、顔と手の別カメラを上下へ分ける。
    // 同じ一人の二つの視点(上は顔、下は実手)。どちらにも腰・腿を描かない。
    const closeBand=(fn,top=true,left=.535,right=.575)=>{
      if(wide){fn();return;}
      const yl=H*left,yr=H*right;
      g.save();g.beginPath();
      if(top){g.moveTo(0,0);g.lineTo(W,0);g.lineTo(W,yr);g.lineTo(0,yl);}
      else{g.moveTo(0,yl);g.lineTo(W,yr);g.lineTo(W,H);g.lineTo(0,H);}
      g.closePath();g.clip();fn();g.restore();
    };
    const closeSeam=(left=.535,right=.575)=>{if(wide)return;g.save();
      g.strokeStyle='#100d22';g.lineWidth=U*.025;g.beginPath();g.moveTo(0,H*left);g.lineTo(W,H*right);g.stroke();
      g.strokeStyle='#8a859b80';g.lineWidth=U*.003;g.stroke();g.restore();};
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
    // 顔と帽子の近景で「いたよ」と驚かす。縦は帽子・尾まで画面内、上の技名と離す。
    if(t>=790&&t<1050){
      const p=out(seg(t,790,1050)),h=wide?H*(.86+.06*p):H*(.56+.025*p),
        x=wide?W*.73:W*.48,y=wide?H*1.13:H*.81;
      backDrop(['#1b0a39db','#40255d94','#0c0818cf'],1.85+p*.15,-W*.07,0,1,-.03);
      float('Ghost',x,y-h*.025*Math.sin(p*Math.PI),h,{skin:'im',rot:.035*Math.sin(t/105),tail:.15*Math.sin(t/115),nod:-.04*Math.sin(p*Math.PI),
        hatQ:.04*Math.sin(p*Math.PI),L:[247,571,-.13],R:[818,mix(510,431,p),.15]});
      return;
    }
    // 目前にゴーストが急に飛び出す→ピクシーは肩をすくめ、足を引き、翼を閉じて一歩後退。
    // 後半は手前へ回ったゴーストの後ろをピクシーが覗く。二体は同じ場所で本当に重なる。
    if(t>=1050&&t<1600){
      const pop=out(seg(t,1050,1135)),back=out(seg(t,1050,1300)),hide=ease(seg(t,1210,1500)),
        snap=swing(1050,1115,1330,1500),ph=wide?H*.73:H*.405,gh=wide?H*.70:H*.31,
        x=wide?mix(W*.48,W*.327,back):mix(W*.47,W*.345,back),
        y=wide?H*.94-ph*.018*back+ph*.026*hide:H*.86+ph*.06*hide,
        gx=wide?mix(W*.68,W*.365,hide):mix(W*.68,W*.43,hide),
        gy=(wide?mix(H*.98,H*.91,hide):mix(H*.72,H*.84,hide))-gh*(wide?.055:.12)*Math.sin(Math.PI*pop);
      backDrop(['#261041ad','#52318a52','#1007209f'],1.39+.08*back,
        wide?W*.05*back:W*.015*back,0,1,-.035*snap);
      streaks(gx,gy-gh*.65,.48*snap,false);K.shadow(x,ph*.17,.42,y+ph*.03);
      let m;
      pixie(x,y,ph,{L:[mix(.05,-.95,back),mix(-.05,-.85,back)],R:[mix(.05,-.93,back),mix(-.05,-.83,back)],
        ll:[mix(.03,-.18,back),.23*back],lr:[.19*back,-.23*back],
        wing:-.33*back,wingR:-.33*back,tail:.24*back,
        tilt:-.14*hide-.07*snap,nod:6*back,rot:-.32*snap-.43*hide,mid:.43,sy:1-.095*back-.08*hide,mark:v=>{m=v;}});
      if(m&&back>.22)sweat(m.face[0]-ph*.15,m.face[1]-ph*.04,U*.037,seg(t,1140,1590));
      // ゴーストは目の前へひょいと飛び、手をぱっと上げる。そのあとピクシーを庇う位置へ。
      K.shadow(gx,gh*.23,.32,wide?H*.94:gy+gh*.14);
      float('Ghost',gx,gy,gh,{skin:'im',rot:.05-.17*snap+.065*hide,tail:.18*snap+.11*Math.sin(t/113),
        nod:-.075*snap+.035*hide,hatQ:.11*snap-.035*hide,
        L:[mix(281,234,pop)+35*hide,mix(727,493,pop)+120*hide,-.17],
        R:[mix(746,824,pop)-15*hide,mix(722,428,pop)+115*hide,.18]});
      return;
    }
    // ゴーストの肩の後ろから顔を出し、怖いまま「平気」の仕草をして横へ出る。
    // 顔・手・胸上の近景に限定。腰から下はカメラ外。
    if(t>=1600&&t<2180){
      const p=ease(seg(t,1600,1880)),h=wide?H*2.11:W*2.12,
        x=wide?mix(W*.34,W*.35,p):W*.50,
        faceY=wide?H*.48:H*.29,y=faceY+h*.824,rot=wide?mix(-.10,.03,p):mix(-.065,.015,p),
        gh=wide?H*.98:H*.40,gx=wide?mix(W*.67,W*.75,p):W*.53,
        gy=wide?H*1.06:H*.985;
      backDrop(['#211335b9','#57416a66','#100a20b8'],1.93+.10*p,wide?W*.035:W*.02,H*.03,1,-.02*(1-p));
      let m;
      closeBand(()=>{pixie(x,y,h,{
        // 縦上段は胸の前で両手を組み直す。顔と両手が斜めの境界より上に収まる。
        // 横はV7bの両手を開く姿勢を保持。
        L:wide?[mix(-.56,.54,p),mix(-.82,.50,p)]:[mix(-.92,-.99,p),mix(-.82,-.85,p)],
        R:wide?[mix(-.44,.62,p),mix(-.80,.70,p)]:[mix(-.91,-.99,p),mix(-.80,-.85,p)],
        tilt:mix(-.11,.095,p),nod:mix(4,-5,p),wing:mix(-.22,.06,p),wingR:mix(-.20,.08,p),
        tail:.10*Math.sin(t/115),rot,mid:.82,mark:v=>{m=v;}});
        if(m&&p<.82)sweat(m.face[0]-h*.13,m.face[1]-h*.025,U*.042,seg(t,1600,2110));},true);
      // ゴーストの顔と両手を別視点で大きく。前へ出たピクシーを見て誘う腕の動き。
      closeBand(()=>{float('Ghost',gx,gy,gh,{skin:'im',rot:.05+.05*Math.sin(t/120),tail:.10*Math.sin(t/105),hatQ:.03*Math.sin(t/85),
        L:[mix(252,278,p),mix(577,626,p),-.12],R:[mix(802,837,p),mix(505,562,p),.06]});},false);
      closeSeam();return;
    }
    // 溜めは部屋をしっかり暗くし、両手に旋る手描きの光が集まる。
    // 最後は顔・肩・両手を同じ近景で見せる。口や髪から光を出さない。
    if(t>=2180&&t<3250){
      const p=ease(seg(t,2180,3160)),tight=t>=2630,last=ease(seg(t,2630,3250)),
        h=wide?(tight?H*2.15:H*1.99):H*1.40,
        x=wide?(tight?W*.31:W*.37):-W*.385,
        y=H*(wide?.44:.45)+h*.824,rot=tight?.025:.055*p,
        b=wide?mix(.96,1,p):mix(.955,1,p),
        pose={L:[mix(.04,-.98,b),mix(-.05,-.82,b)],R:[mix(.04,wide?.58:.15,b),mix(-.05,wide?.53:.85,b)],
          ll:[.11+.06*p,-.04-.10*p],lr:[.12+.06*p,-.10*p],wing:-.18+.36*p,wingR:-.12+.34*p,
          tail:.17*Math.sin(t/130)*p,tilt:-.035*(1-p),rot,mid:.82};
      backDrop(['#0a081be8','#1c2148d7','#080619ea'],tight?2.40:1.62,
        wide?W*.12*p:-W*.045,H*.015*p,1,tight?.022:0);
      const ccx=W*(wide?.64:.64),ccy=H*(wide?.62:.76),q=g.createRadialGradient(ccx,ccy,0,ccx,ccy,U*.82);
      q.addColorStop(0,'#e3e8ff62');q.addColorStop(.30,'#aab8e535');q.addColorStop(1,'#8997cd00');
      g.save();g.globalCompositeOperation='screen';g.globalAlpha=p;g.fillStyle=q;g.fillRect(0,0,W,H);g.restore();
      streaks(ccx,ccy,.27+.40*p,true);
      // 同じ高さと姿勢の頭と手を別カメラへ。可動体の合成はキャッシュされた同じ絵を再利用。
      if(!wide)closeBand(()=>{pixie(W*.50,H*.285+h*.824,h,pose);},true);
      let m;
      closeBand(()=>{
        pixie(x+h*.02*p,y-h*.007*Math.sin(t/70)*p,h,{...pose,mark:v=>{m=v;}});
        if(m&&p>.06){
          const l=m.handL,r=m.handR,v=[(l[0]+r[0])*.5,(l[1]+r[1])*.5],
            u=[wide?Math.max(l[0],r[0])+h*.045:Math.min(W*.74,Math.max(l[0],r[0])+h*.015),v[1]],sz=U*(wide?.83:.63)*(.35+.65*p);
          for(const [i,hand] of[l,r].entries()){
            const dx=u[0]-hand[0],dy=u[1]-hand[1],len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx);
            if(len>3)pic('pwBeamV'+((Math.floor(t/50)+i)%4),(hand[0]+u[0])*.5,(hand[1]+u[1])*.5,sz*.25,len,{rot:ang-Math.PI*.5,a:.66*p});
            light('gW',...hand,sz*.10,.45*p);pic('d48ChargeStar',...hand,sz*.19,0,{a:.77*p,rot:t/240+i});
          }
          light('gW',...u,sz*.24,.72*p);
          pic('d48Orbit',...u,sz*1.24,sz*.88,{a:.89*p,rot:-t/175});
          pic('d48HitDust',...u,sz*1.12,0,{a:.36*p,rot:t/345});
          if(p>.60)pic('d48Orbit',...u,sz*.94,sz*.66,{a:.55*p,rot:t/145});
          pic('d48ChargeStar',...u,sz*.66,0,{a:.91*p,rot:t/240});
          if(t>=3100)pic('d48HitBloom',...u,sz*.42*(.8+.22*Math.sin(t/34)),0,{a:.60*p,rot:.22});
        }
      },false);
      closeSeam();return;
    }
    // 放った白光そのものを一瞬だけ追う。奥の石柱・床が逆向きへ流れ、太い光が画面を横断する。
    // 次の引きの絵でゴーストの腹を通る位置が読める。ここは未命中。
    if(t>=3400&&t<3500){
      const p=seg(t,3400,3500),a=wide?[-W*.18,H*.55]:[-W*.25,H*.89],
        b=wide?[W*mix(.63,1.11,out(p)),H*.48]:[W*mix(.66,1.14,out(p)),H*mix(.40,.19,p)],
        dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),w=U*(wide?.91:.64);
      // 奥の階段の暗い開口部の元絵を斜めに大きく追う専用の画角。
      // 色だけ変えた全景でなく、物の位置と見えている場所が切り替わる。
      const stairs=X.tex('d48SilverStairs');if(stairs){const k=Math.max(W/stairs.width,H/stairs.height)*1.43;
        g.drawImage(stairs,(W-stairs.width*k)*.5-W*.12*p,(H-stairs.height*k)*.65+H*.065*p,stairs.width*k,stairs.height*k);
        // 白銀になった奥へ光が走る。階段の石目を残す。
      }
      else backDrop(['#10132bcf','#49537472','#0c132bdf'],1.50,-W*.24*p,wide?0:H*.20*p,1.30,wide?-.02:.035,1);
      light('gW',...b,U*.55,.42);
      pic('d48RayFlow',(a[0]+b[0])*.5,(a[1]+b[1])*.5,w,n,{rot:ang+Math.PI*.5,a:.96});
      pic('pwBeamV'+(Math.floor(t/40)%4),(a[0]+b[0])*.5,(a[1]+b[1])*.5,w*.52,n,{rot:ang-Math.PI*.5,a:.85});
      pic('d48ChargeStar',...b,U*.40,0,{a:.91,rot:.14});
      return;
    }
    // 手から来た白い光がゴーストの腹を通り抜ける、二人の関係を見せる大写し。
    // 単なる交互の顔カットにしない。画面の右/上への抜けを次の敵の画へつなぐ。
    if(t>=3520&&t<3770){
      const p=seg(t,3520,3770),amp=ease(seg(t,3550,3720)),ph=wide?H*.82:W*.83,gh=wide?H*.66:W*.68,
        x=wide?W*.22:W*.32,y=wide?H*.94:H*.92,target=wide?[W*1.10,H*.59]:[W*.775,H*.255];
      backDrop(['#1b244684','#4d648b4f','#0b172fae'],1.53,wide?-W*.08*p:-W*.015*p,0,1.1,wide?.012:0,1);
      let m;cast('d48CastPixie',x,y,ph,wide?-U*.57:-U*.25,U*.20,.38);K.shadow(x,ph*.175,.42,y);
      // 腕を前へ振り切って足を踏ん張る、放った時の姿勢。顔は公式正本のまま。
      pixie(x+ph*.05*amp,y-ph*.015*amp,ph,{L:[-.97,-.82],R:[.58,.53],ll:[mix(.03,.19,amp),-.23],lr:[-.10,.13],
        wing:.13+.10*amp,wingR:.16+.10*amp,tail:.16+.04*Math.sin(t/90),tilt:-.025,rot:.11+.06*amp,mid:.28,mark:v=>{m=v;}});
      if(m){const l=m.handL,r=m.handR,origin=[Math.max(l[0],r[0])+ph*.045,(l[1]+r[1])*.5],
        dx=target[0]-origin[0],dy=target[1]-origin[1],len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),
        u=wide?mix(.45,.49,amp):mix(.34,.36,amp),through=[origin[0]+dx*u,origin[1]+dy*u],rot=wide?.02+.075*Math.sin(amp*Math.PI):-.77,
        gx=through[0]+(wide?0:gh*.20),gy=through[1]+gh*(wide?.25:.21),bw=U*(wide?.62:.33);
        const ray=(aa,bb,h,a)=>{const ddx=bb[0]-aa[0],ddy=bb[1]-aa[1],nn=Math.hypot(ddx,ddy),q=Math.atan2(ddy,ddx);
          pic('d48RayFlow',(aa[0]+bb[0])*.5,(aa[1]+bb[1])*.5,h,nn,{rot:q+Math.PI*.5,a});
          pic('pwBeamV'+Math.floor(t/42)%4,(aa[0]+bb[0])*.5,(aa[1]+bb[1])*.5,h*.48,nn,{rot:q-Math.PI*.5,a:a*.83});};
        for(const hand of[l,r]){const ax=origin[0]-hand[0],ay=origin[1]-hand[1],n=Math.hypot(ax,ay);
          pic('pwBeamV'+Math.floor(t/44)%4,(hand[0]+origin[0])*.5,(hand[1]+origin[1])*.5,U*.14,n,{rot:Math.atan2(ay,ax)-Math.PI*.5,a:.95});
          pic('d48ChargeStar',...hand,U*.10,0,{a:.77,rot:t/180});}
        // 腹へ入る光と出る光を一本の軸で連続させる。ゴーストが両手を開くほど出口側だけ大きい。
        const before=[through[0]-dx*.05,through[1]-dy*.05],after=[through[0]+dx*.05,through[1]+dy*.05],
          outW=bw*mix(.62,1.24,amp);
        ray(origin,after,bw*.56,.98);ray(before,target,outW,.96);
        cast('d48CastGhost',gx,wide?H*.91:gy+gh*.12,gh,wide?U*.60:U*.26,U*.19,.30);
        K.shadow(gx,gh*.20,.29,wide?H*.93:gy+gh*.12);
        float('Ghost',gx,gy,gh,{skin:'im',rot,tail:.14*Math.sin(t/85)+.10*amp,nod:-.07*Math.sin(amp*Math.PI),
          hatQ:.09*Math.sin(amp*Math.PI),L:[mix(334,223,amp),mix(685,568,amp),-.20],
          R:[mix(704,825,amp),mix(775,570,amp),.18]});
        // 腹の内側の輪→外へ広がる光。顔・帽子は隠さず、同じひとつの光が抜けるだけ。
        g.save();g.beginPath();g.ellipse(through[0],through[1],gh*.18,gh*.17,rot,0,Math.PI*2);g.clip();
        ray(before,after,bw*.38,.75);pic('d48Orbit',...through,gh*.38,gh*.29,{a:.64,rot:.4,op:'screen'});g.restore();
        pic('d48Orbit',...after,gh*(.32+.34*amp),gh*.30,{a:.57*amp,rot:ang+Math.PI*.5,op:'screen'});
      }
      return;
    }
    // 胸に届いた瞬間を同じ画で80ms止める。押し込まれた胴を挟んで頭と足を遅らせ、
    // くの字が読めてから、すでにある吹き飛びの軌道へつなぐ。同じ攻撃・同じ時刻。
    if(realT>=3820&&realT<4560){
      if(hitStop){g.save();K.shake(U*.045*(.94-.20*seg(realT,3820,3900)));}
      const post=Math.max(0,realT-3900),p=Math.pow(seg(post,0,610),1.12),air=Math.sin(Math.PI*p),
        kick=1-seg(post,0,210),land=Math.sin(Math.PI*seg(post,475,650)),
        h0=(wide?H*.84:W*.87)*(1-.16*p), cut=1-ease(seg(post,97,220)),
        fold=ease(seg(post,0,84))*(1-ease(seg(post,128,220))),
        h=mix(h0,wide?H*.95:W*1.13,cut),
        x=mix(wide?mix(W*.59,W*1.21,p):mix(W*.43,W*.69,p),wide?W*.56:W*(.493+.185*fold),cut),
        y=mix(wide?mix(H*.95,H*.59,p)-h0*.21*air:mix(H*.77,-H*.11,p)-h0*.21*air,wide?H*.98:H*.77,cut)-h*.10*fold,
        rot=(.32*kick+.54*air+.41*p)*(1-cut),sy=(1-.045*kick-.025*land)*(1-cut)+cut*(1-.15*fold),
        ix=x-h*.035,iy=y-h*.57;
      backDrop(['#202746db','#59679094','#11182ddb'],1.70+.25*cut,wide?-W*.08:-W*.03,0,.70,0,1-.64*p);
      streaks(ix,iy,.76*kick*(1-cut),true);
      K.shadow(x,h*.34,.46*(1-.55*air)*(1-seg(post,350,570)),wide?H*.95:mix(H*.77,H*.49,p));
      const o=A.foe,r=o&&o.r;
      let tipX=ix,tipY=iy;
      if(r&&gone>0){
        const z=Math.min(h/r[3],W*(wide?.96:.88-.12*fold*cut-.028*(1-ease(seg(post,0,40))))/r[2],h*1.5/r[2]),hh=r[3]*z,ww=r[2]*z;
        // 頭・足は剛体のまま。腰の両側のみ連続する2つのせん断面。境界を共有し、
        // 異なる絵の継ぎ合わせ・別の顔・二重の輪郭は作らない。
        const rows=[0,.22,.53,.88,1],offset=[.095,.095,-.162,.095,.095].map(v=>v*hh*fold);
        const parts=X.d48HitParts;
        if(fold<.00001)K.mon(o,x,y,!wide&&post===0?hh:h,{rot,sy,a:gone,flip:false});
        else if(parts){
          // 足先の慣性を残し腰を引く。上体は引かれた腰を支点に逆方向へ反る。
          // 腕、肩、首と顔を同じ剛体として保つので、石がゴムのように細長くならない。
          const lo=-.43*fold,up=.48*fold,hip=[533,552],
            lowX=533+(hip[0]-533)*Math.cos(lo)-(hip[1]-935)*Math.sin(lo),
            lowY=935+(hip[0]-533)*Math.sin(lo)+(hip[1]-935)*Math.cos(lo);
          g.save();g.globalAlpha*=gone;g.translate(x,y);g.rotate(rot);g.scale(z,z*sy);g.translate(-(r[0]+r[2]/2),-(r[1]+r[3]));
          // 腿の元絵を、その上端は上体、下端は脚と同じ座標に連続させる。上に2部品を載せるので
          // 切り口は見えず、脚を浮かせても骨盤と脚の間に背景の穴があかない。
          for(let i=0;i<2;i++){const u=i?626:440,v=519,b=621,hj=parts.hips[i],
            ax=lowX+(u-hip[0])*Math.cos(up)-(v-hip[1])*Math.sin(up),ay=lowY+(u-hip[0])*Math.sin(up)+(v-hip[1])*Math.cos(up),
            bx=533+(u-533)*Math.cos(lo)-(b-935)*Math.sin(lo),by=935+(u-533)*Math.sin(lo)+(b-935)*Math.cos(lo),
            ang=.5*(lo+up),co=Math.cos(ang),si=Math.sin(ang),rx=(bx-ax)/(b-v),ry=(by-ay)/(b-v);
            g.save();g.transform(co,si,rx,ry,ax-co*u-rx*v,ay-si*u-ry*v);g.drawImage(hj.cv,hj.x,505);g.restore();}
          g.save();g.translate(533,935);g.rotate(lo);g.translate(-533,-935);g.drawImage(parts.low,0,0,1066,1066);g.restore();
          g.save();g.translate(lowX,lowY);g.rotate(up);g.translate(-hip[0],-hip[1]);g.drawImage(parts.high,0,0,1066,1066);g.restore();g.restore();
          const hx=lowX+(456-hip[0])*Math.cos(up)-(385-hip[1])*Math.sin(up),hy=lowY+(456-hip[0])*Math.sin(up)+(385-hip[1])*Math.cos(up),
            ox=(hx-(r[0]+r[2]/2))*z,oy=(hy-(r[1]+r[3]))*z*sy;
          tipX=x+ox*Math.cos(rot)-oy*Math.sin(rot);tipY=y+ox*Math.sin(rot)+oy*Math.cos(rot);
        }else{
          g.save();g.globalAlpha*=gone;g.translate(x,y);g.rotate(rot);g.scale(1,sy);
          for(let i=0;i<4;i++){
            const a=rows[i],b=rows[i+1],q=(offset[i+1]-offset[i])/((b-a)*hh);
            const overlap=i<3?.6/z/r[3]:0,span=b-a+overlap;
            g.save();g.translate(offset[i],hh*(a-1));g.transform(1,0,q,1,0,0);
            g.drawImage(o.im,r[0],r[1]+a*r[3],r[2],span*r[3],-ww/2,0,ww,span*hh);g.restore();
          }
          g.restore();
        }
        // 元絵の胸のやや左に接触。光の先端も同じ姿勢・支点・回転で追従する。
        const chest=.36,ox=mix(offset[1],offset[2],(chest-rows[1])/(rows[2]-rows[1]))-.10*ww,oy=(chest-1)*hh*sy;
        if(!parts||fold<.00001){tipX=x+ox*Math.cos(rot)-oy*Math.sin(rot);tipY=y+ox*Math.sin(rot)+oy*Math.cos(rot);}
      }
      if(realT<4120){
        const hold=1-ease(seg(post,40,145)),spark=1-ease(seg(post,55,212));
        if(hold>.001){const ax=-U*.05,ay=wide?tipY+U*.08:H*.87,
          len=Math.hypot(tipX-ax,tipY-ay),ang=Math.atan2(tipY-ay,tipX-ax);
          // 胸へ続く細い一本。顔と体の外形は白飛びさせず、接触点だけを鋭い白に。
          pic('d48RayFlow',(ax+tipX)/2,(ay+tipY)/2,h*.22,len,{rot:ang+Math.PI*.5,a:hold});
          pic('pwBeamV0',(ax+tipX)/2,(ay+tipY)/2,h*.105,len,{rot:ang-Math.PI*.5,a:.95*hold});
          g.save();g.strokeStyle='#fff';g.lineCap='round';g.lineWidth=Math.max(1.8,h*.012*hold);
          g.globalAlpha*=.94*hold;g.beginPath();g.moveTo(ax,ay);g.lineTo(tipX,tipY);g.stroke();g.restore();}
        if(spark>.001){light('gW',tipX,tipY,h*.089,spark*.70);
          pic('d48ChargeStar',tipX,tipY,h*.24,0,{a:spark*.95,rot:.24});
          pic('pwStarV',tipX,tipY,h*.17,0,{a:spark,rot:.05});}
      }
      const z=U*(wide?1.35:1.03),a=1-seg(post,0,420),reveal=ease(seg(post,151,300));
      // 粒は敵の姿勢を見せた後だけ。奥の石と前からの敵の吹き飛びを引き継ぐ。
      const flare=ease(seg(post,142,166))*(1-ease(seg(post,193,248)));
      // 同じ着弾の最後の広がり。胸への接触と腰の折れを読めた後だけ、元の白銀の光が敵を包む。
      if(flare>.001){const sz=U*(wide?1.32:1.03);light('gW',tipX,tipY,sz*.48,.59*flare);
        pic('d48HitRing',tipX,tipY,sz*1.05,0,{a:.78*flare,rot:.30});
        pic('d48HitBloom',tipX,tipY,sz*1.15,0,{a:.99*flare,rot:.22});
        pic('d48ChargeStar',tipX,tipY,sz*.60,0,{a:.87*flare,rot:.18});
        pic('pwStarV',tipX,tipY,sz*.84,0,{a:.73*flare,rot:.42});}
      if(reveal>.001){
        pic('d48HitBloom',ix,iy,z*(.79+.45*out(p)),0,{a:reveal*a*.96,rot:.19});
        pic('d48HitRing',ix,iy,z*(.65+.98*out(p)),0,{a:reveal*a*.65,rot:.28});
        pic('d48HitDust',ix,iy,z*(.9+.40*p),0,{a:reveal*(1-seg(post,120,570))*.66,rot:.25});
        g.save();g.globalAlpha*=reveal;P.sparks(ix,iy,post,h*.87,{c:'V',s:21,n:A.lite?9:18,dur:690});g.restore();
      }
      // 敵は勢いを残して画面外へ。別の当たりや着地の追加ダメージはない。
      if(hitStop)g.restore();
      return;
    }
    // 画面外へ飛んだ敵が、混乱したまま間違った方へよろけながら戻る。
    // ここは新しいヒットではなく、一度だけの着弾の余韻と空振りの助走。
    if(t>=4560&&t<4860&&!A.kill){
      const p=out(seg(t,4560,4860)),h=wide?H*.89:W*.90,
        x=wide?mix(W*1.17,W*.70,p):mix(W*.80,W*.62,p),
        y=wide?mix(H*.61,H*.95,p):mix(-H*.04,H*.67,p),rot=mix(.57,-.30,p);
      backDrop(['#2c27346e','#634d393d','#14102094'],1.46,wide?-W*.07:W*.025,0,1.05,.025*(1-p),.35*(1-p));
      K.shadow(x,h*.32,.27*p,wide?H*.95:H*.67);streaks(x,y-h*.5,.65*(1-p),false);
      if(A.foe)K.mon(A.foe,x,y,h,{rot,sy:1-.08*Math.sin(Math.PI*p)});
      return;
    }
    // よろけて突っ込む敵の拳と、ゴーストが先に横へ飛んでピクシーを誘導する回避。
    // 三体の整列でなく、敵と二人の間に見える空間をつくる。
    if(t>=4860&&t<5500&&!A.kill){
      const p=seg(t,4860,5500),jump=out(seg(t,4880,5240)),punch=out(seg(t,5060,5470)),
        ph=wide?H*.78:H*.41,gh=wide?H*.64:H*.28,eh=wide?H*.82:W*.73,
        px=wide?mix(W*.44,W*.20,jump)-W*.105*(1-ease(seg(t,4860,5000))):mix(W*.48,W*.348,jump),py=(wide?H*.95:H*.91)-ph*.10*Math.sin(jump*Math.PI),
        gx=wide?mix(W*.49,W*.16,jump)-W*.105*(1-ease(seg(t,4860,5000))):mix(W*.58,W*.36,jump),gy=(wide?H*.736:H*.61)-gh*.12*Math.sin(jump*Math.PI),
        ex=wide?mix(W*.78,W*.665,punch):mix(W*.70,W*.62,punch),ey=wide?H*.95:H*.54;
      backDrop(['#30233086','#795b4752','#1c1226b8'],1.25,-W*.07*p,0,1.0,-.025*punch);
      K.shadow(px,ph*.17,.35,wide?H*.95:H*.91);K.shadow(ex,eh*.31,.36,ey);
      const E=X.d48EnemyArm,br=.14-.24*punch;
      if(A.foe){
        if(E){const z=eh/911,q=punch*1.37;g.save();g.translate(ex,ey);g.rotate(br);g.scale(z,z);g.translate(-533,-962);
          g.save();g.translate(270,493);g.rotate(q);g.translate(-270,-493);g.drawImage(E.arm,0,0,1066,1066);g.restore();g.drawImage(E.base,0,0,1066,1066);
          g.save();g.translate(270,493);g.rotate(q*.43);g.translate(-270,-493);g.drawImage(E.joint,0,0,1066,1066);g.restore();g.restore();}
        else K.mon(A.foe,ex,ey,eh,{rot:br,sy:1-.05*punch});
      }
      float('Ghost',gx,gy,gh,{skin:'im',rot:-.27*jump,tail:.25*jump,hatQ:-.10*jump,
        L:[mix(281,213,jump),mix(727,533,jump),-.22],R:[mix(746,803,jump),mix(722,677,jump),.15]});
      pixie(px,py,ph,{L:[-.44*jump,-.80*jump],R:[.80*jump,.28*jump],
        ll:[-.13*jump,.21*jump],lr:[.18*jump,-.23*jump],wing:-.27*jump,wingR:-.18*jump,tail:.25*jump,
        tilt:-.07*jump,rot:-.34*jump,mid:.42});
      return;
    }
    // 空振りの拳を床の高さで独立に見せる。直前の引きの絵で二人は退避済み。
    if(t>=5500&&t<5840&&!A.kill){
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
    // 外れた拳に引きずられて、敵はそのままもう一度画面外へよろける。追加ヒットなし。
    if(t>=5840&&t<6060&&!A.kill){
      const p=out(seg(t,5840,6060)),h=wide?H*.82:W*.81,
        x=wide?mix(W*.71,W*1.18,p):mix(W*.63,W*.95,p),
        y=wide?mix(H*.93,H*1.11,p):mix(H*.69,H*1.19,p);
      backDrop(['#2f231e72','#7b593936','#1b101a9c'],1.43,-W*.04*p,0,.85,.035*p);
      if(A.foe)K.mon(A.foe,x,y,h,{rot:mix(-.37,.62,p),sy:1-.06*Math.sin(Math.PI*p)});
      P.ground(wide?W*.59:W*.63,wide?H*.88:H*.76,t-5610,{r:wide?.68:.54,crack:null});
      return;
    }
    // 結びの三つの芝居。平気と言う → 足を覗かれ慌てて引く → ついに胸を張り直す。
    // 全身と両方の顔を残す。腰から下だけを切るカットは作らない。
    if(t>=6060){
      const p=ease(seg(t,6060,6880)),proud=ease(seg(t,6060,6190)),
        tease=swing(6210,6420,6690,6845),shy=swing(6280,6430,6610,6775),
        settle=ease(seg(t,6650,6865)),step=Math.sin(Math.PI*seg(t,6060,6320)),
        h=wide?H*(.82+.075*settle):H*(.465+.026*settle),hh=h*(wide?.72:.63-.07*tease),
        y=(wide?H*.94:H*.89)-h*.04*Math.sin(Math.PI*shy),
        x=wide?W*(.42-.057*shy):W*(.425-.042*shy),
        trem=seg(t,6270,6380),j=Math.sin((t-6350)*Math.PI*2/123)*trem;
      backDrop(['#281f376e','#6e513a27','#120b2373'],1.27+.12*settle,W*.03*(1-p),0,1,0);
      // 足をからかう時は本当に膝の方へ低く降りて手を伸ばす。笑いながら戻り、両目を翼で隠さない。
      const gx=wide?W*(.70-.037*tease):W*(.718+.012*tease),
        gy=mix(y-h*(wide?.20:.59),y-h*.035,tease)-hh*.045*Math.sin(t/80);
      const ghostTease=()=>float('Ghost',gx,gy,hh,{skin:'im',rot:wide?-.09-.22*tease+.085*Math.sin(t/75):.055+.095*tease+.025*Math.sin(t/75),
        tail:.20*Math.sin(t/115),nod:.13*tease,hatQ:.09*Math.sin(t/117),
        L:[mix(281,187,tease),mix(727,845,tease),-.19],
        R:[mix(746,693,p),mix(722,500,p),.15]});
      if(tease<=.22)ghostTease();
      K.shadow(x,h*.17,.39,y);
      // 片手で強がる。足を見られると慌てて手を胸へ引き、もう一方を顔横に上げ、一歩踏み直す。
      // 最後は再び顎を上げ、片手を腰、もう一方で「平気」と反発する。
      let m;pixie(x+h*.025*p,y-h*.024*step-h*.035*shy,h,{
        L:[mix(mix(.45,.68,proud),-.98,shy),mix(mix(-.43,.62,proud),-.85,shy)],
        R:[mix(mix(.44,.18,proud),.87,shy),mix(mix(-.43,-.85,proud),.73,shy)],
        ll:[mix(.035+.15*j,-.16,shy)+.025*j*shy,mix(-.07-.15*j,.22,shy)],
        lr:[mix(.035+.15*j,.19,shy)-.025*j*shy,mix(-.07-.15*j,-.23,shy)],
        wing:mix(.055,-.19,shy),wingR:mix(.12,-.20,shy),tail:wide?.09+.14*shy:.09+.17*tease,
        rot:.025*(1-p)-.23*shy,tilt:.115*proud-.20*shy,nod:-5*proud+9*shy,mid:.42,mark:v=>{m=v;}});
      // 足を覗くため手前へ降りたゴーストは、実際にピクシーの尾より前の奥行きに置く。
      if(tease>.22)ghostTease();
      if(m&&t>=6320&&t<6630)sweat(m.face[0]-h*.14,m.face[1]-h*.035,U*.039,seg(t,6320,6630));
      else if(m&&t>=6670)sweat(m.face[0]-h*.135,m.face[1]-h*.025,U*.029,seg(t,6670,6920));
      return;
    }

    // 引きの場面だけ全員を同じ画面に置き、腹を抜ける直線と回避の空きが読み取れる。
    const sweep=swing(3250,3390,3930,4070),pan=(wide?W*.045:W*.035)*sweep;
    backDrop(['#0b101f9f','#22304e48','#100b238c'],1.10+.09*sweep,wide?W*.024*Math.sin(t/420)-pan:W*.015*Math.sin(t/320)-pan,0,.60+.6*sweep,-.012*sweep,beamScene?1:0);
    if(fire>0){
      // 発射の瞬間、照明の暖色を引き、白い光を石畳と柱へ走らせる。顔はまだ重ねない。
      const c=g.createRadialGradient((px+ex)*.5,(py+impact[1])*.5,0,(px+ex)*.5,(py+impact[1])*.5,U*1.14);
      c.addColorStop(0,'#eef2ff50');c.addColorStop(.4,'#c4d5f824');c.addColorStop(1,'#a5b6e000');
      g.save();g.globalAlpha*=.25+.75*sweep;g.globalCompositeOperation='screen';g.fillStyle=c;g.fillRect(0,0,W,H);g.restore();
      streaks(impact[0],impact[1],.35+.42*sweep,true);
    }
    if(beamScene){cast('d48CastPixie',px,yf,ph,wide?-U*.54:-U*.26,U*.20,.39);cast('d48CastGhost',gx,wide?stand-8:gy+gh*.15,gh,wide?U*.66:U*.27,U*.21,.32);}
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
    if(!marks){if(peek>=.48){ghostShadow();ghost();}return;}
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
    // 敵の見当違いの拳は味方より下に。二人が距離を取り、何にも当たらず石床をたたく。
    if(!A.kill&&t>=5290&&t<6070){const qp=seg(t,5290,5670),k=1-seg(t,5670,6070),sx=foeX-eh*.56,sy=foeY-eh*.2;
      if(qp<.95){g.save();g.globalAlpha*=k*.7;g.strokeStyle='#e7c69b';g.lineWidth=3.2;g.lineCap='round';g.beginPath();g.ellipse(sx+eh*.20,sy-eh*.22,eh*.35,eh*.30,-.68,Math.PI*.68,Math.PI*(.68+.75*out(qp)));g.stroke();g.restore();}
      if(t>=5600){P.ground(sx,sy+eh*.25,t-5600,{r:.52,crack:null});if(t<5780)K.shake(U*.018*(1-seg(t,5600,5780)));}
    }
    if(t>=5960&&!A.kill){const p=seg(t,5960,6180);for(let i=0;i<3;i++){const a=i*Math.PI*2/3+t/190;pic('pwStarV', foeX+Math.cos(a)*eh*.16,foeY-eh*1.07+Math.sin(a)*eh*.065,U*.033,0,{a:.58*(1-.3*p)});}}
    
  }
});
