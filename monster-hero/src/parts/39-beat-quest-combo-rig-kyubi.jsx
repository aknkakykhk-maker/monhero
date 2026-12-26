// キュービの原画は 789×916。尾の先・提灯を動かし、顔と手は原画のまま残す。
// 使い方　const fox = beatQuestKyubiKit(K) 。fan は尾の開き、sway は提灯の振り。どちらも -1〜1。
// 接点に使う座標は、反転や傾きをかけた後の提灯の中心。
const beatQuestKyubiPieces = (() => {
  const pieces = [
    // 付け根が髪と白い毛の下に来るよう、奥の尾から切る。
    ['left', 249, 564, 'M303 518 Q286 570 225 653 L224 666 L254 650 Q237 678 227 732 Q150 813 119 783 Q34 678 106 603 Q131 576 191 556 Q237 533 306 516Z'],
    ['right', 590, 558, 'M529 520 Q585 544 651 562 Q758 616 749 750 Q679 792 606 726 Q600 686 581 653 L610 666 Q542 555 529 520Z'],
    ['lamp', 92, 251, 'M-3 219 H84 L90 235 Q122 239 137 299 Q164 377 116 403 Q102 410 104 413 L103 431 L80 449 L62 449 L28 431 H-3Z'],
    ['tassel', 72, 454, 'M65 447 L79 447 Q110 468 101 511 Q100 536 121 555 H40 L49 475Z']
  ];
  const cache = new WeakMap();
  return (o, im) => {
    if (cache.has(im)) return cache.get(im);
    const paths = Object.fromEntries(pieces.map(([name,x,y,s]) => [name,{ x,y,mask:new Path2D(s) }]));
    const [x,y,w,h] = o.r, f = im.width / (o.im.naturalWidth || o.im.width);
    const draw = g => g.drawImage(im,x*f,y*f,w*f,h*f,0,0,789,916);
    const canvas = (w,h,fn) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      fn(c.getContext('2d'));
      return c;
    };
    const make = (id, u,v,bw,bh) => {
      const {mask} = paths[id];
      const cv = canvas(bw,bh,g=>{
        g.translate(-u,-v);g.save();g.clip(mask);draw(g);g.restore();
        // いつもは手前の毛に隠れている奥の色を、同じ尾の内側からつなぐ。
        if(id==='left' || id==='right') {
          g.globalCompositeOperation='destination-over';
          const left=id==='left', col=left ? 232 : 583;
          const back=left?'M179 583 Q243 509 312 494 L333 677 Q221 733 186 742Z':
            'M644 582 Q570 509 517 489 L504 673 Q592 732 650 734Z';
          g.clip(new Path2D(back));
          const start=left?165:490;
          for(let band=0;band<24;band++){
            const t=band/24, source=col+(left?-60:56)*t;
            g.drawImage(im,(x+source*w/789)*f,(y+(548+178*t)*h/916)*f,
              25*w/789*f,8*h/916*f,start,495+band*10,176,11);
          }
        }
      });
      return {cv,u,v,x:paths[id].x,y:paths[id].y};
    };
    const parts = {
      left:make('left',86,486,248,307), right:make('right',502,485,254,277),
      lamp:make('lamp',0,214,156,238), tassel:make('tassel',43,443,81,117)
    };
    const core = canvas(789,916,g=>{
      draw(g);
      g.globalCompositeOperation = 'destination-out';
      for(const {mask} of Object.values(paths))g.fill(mask);
      g.globalCompositeOperation='destination-over';
      const fill=(shape,u,v,bw,bh,xx,yy,ww,hh)=>{
        g.save();g.clip(new Path2D(shape));
        g.drawImage(im,(x+u/789*w)*f,(y+v/916*h)*f,bw*w*f/789,bh*h*f/916,xx,yy,ww,hh);
        g.restore();
      };
      fill('M79 306 Q117 277 156 275 L161 408 Q125 412 91 423Z',151,284,11,62,78,272,86,155);
      fill('M37 440 Q78 425 119 413 L160 399 L127 515 Q83 504 37 440Z',104,433,28,57,44,397,120,122);

    });
    const roots=canvas(488,196,g=>{
      g.translate(-170,-480);
      g.clip(new Path2D('M189 555Q268 509 307 489L340 558L241 664L233 617Z M503 497Q586 534 639 561L598 625L579 658Z '));
      draw(g);
    });
    cache.set(im,{parts,core,roots});
    return cache.get(im);
  };
})();
const beatQuestKyubiKit = ({g,X}) => (o,x,foot,h,{skin='im',rot=0,flip=false,a=1,mid=0,fan=0,sway=0}={}) => {
  if(!o || a<=0 || h<=0)return;
  const im=X.skin(o,skin), {parts,core,roots}=beatQuestKyubiPieces(o,im);
  const k=h/916, turn=.034*Math.max(-1,Math.min(1,sway)), open=Math.max(-1,Math.min(1,fan));
  g.save();g.globalAlpha*=Math.min(a,1);
  g.translate(x,foot-h*mid);g.rotate(rot);g.translate(0,h*mid);
  g.scale(flip?-k:k,k);g.translate(-394.5,-916);
  function move(i,angle){
    const p=parts[i];g.save();
    g.translate(p.x,p.y);g.rotate(angle);
    g.drawImage(p.cv,p.u-p.x,p.v-p.y);g.restore();
  }
  g.drawImage(roots,170,480);
  move('left',.135*open);move('right',-.135*open);
  g.drawImage(core,0,0);
  g.translate(92,251);g.rotate(turn);g.translate(-92,-251);
  move('lamp',0);move('tassel',turn*4);
  g.restore();
  const px=((92-394.5)-20*Math.cos(turn)-94*Math.sin(turn))*(flip?-k:k),
    py=(-665-20*Math.sin(turn)+94*Math.cos(turn))*k+h*mid;
  return [x+px*Math.cos(rot)-py*Math.sin(rot),foot-h*mid+px*Math.sin(rot)+py*Math.cos(rot)];
};
