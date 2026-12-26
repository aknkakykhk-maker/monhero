// オリヒメ。両そでと外側の尾、鈴と短冊を原画の座標で切り分ける。顔と髪は胴のまま。
// chime … 直前の鈴の余韻（符号で左右）。open … そでを開く量。tail … 尾を外へ振る量。
const beatQuestOrihimeParts = (X, o) => {
  const box = X.turned || (X.turned = new Map());
  if (box.has('Orihime:bell')) return box.get('Orihime:bell');
  const src = X.skin(o, 'im'), f = src.width / (o.im.naturalWidth || o.im.width), [x, y, w, h] = o.r;
  const draw = (g) => g.drawImage(src, x*f, y*f, w*f, h*f, 0, 0, 795, 916);
  const make = (w, h, fn) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'));
    return c;
  };
  const defs = {
    bell: [0, 236, 173, 169, 'M0 242H143L153 291Q191 368 143 389L85 403H0Z'],
    tag: [56, 389, 78, 156, 'M60 409L85 393L113 393L134 532L67 544Z'],
    left: [134, 529, 200, 250, 'M137 771L137 581L224 555L242 545L269 572L312 548L267 702L222 758L190 765L148 776Z'],
    right: [567, 532, 204, 248, 'M763 772L771 580L690 562L661 545L633 573L596 546L632 704L704 771L756 770Z'],
    sleeveL: [310, 376, 151, 226, 'M322 393Q345 369 405 410L435 444L449 457L437 472L447 488L437 499L444 510L424 511L418 600Q331 523 323 455Q314 425 322 393Z'],
    sleeveR: [420, 376, 165, 227, 'M576 398Q552 367 503 407L460 447L446 455L434 473L440 484L434 496Q437 518 473 510L486 602Q568 522 578 453Q584 416 576 398Z']
  };
  const parts = {};
  for (const [key, [u,v,b,d,shape]] of Object.entries(defs)) {
    const mask = new Path2D(shape);
    parts[key] = make(b,d,(g) => {
      g.translate(-u,-v);
      if(key==='sleeveL'||key==='sleeveR'){
        // 指先が重なる所は、かくれていた手袋の丸みを同じ手袋の色で補う。
        const l=key==='sleeveL', c=l?405:484;
        g.save(); g.clip(new Path2D(l?
          'M404 449Q451 452 458 478Q459 499 444 510L412 488Z':
          'M495 448Q469 443 447 455Q418 478 432 504L482 501Z'));
        g.drawImage(src,(x+(c-9)*w/795)*f,(y+459*h/916)*f,17*w*f/795,23*h*f/916,403,431,103,93);
        g.restore();
      }
      g.clip(mask); draw(g);
    });
  }
  parts.under=make(535,173,(g)=>{
    g.translate(-190,-526);
    g.clip(new Path2D('M193 570L224 529H337V715H249Z M556 529H678L723 607L654 715H565Z'));
    draw(g);
  });
  parts.base = make(795,916,(g) => {
    draw(g); g.globalCompositeOperation = 'destination-out';
    for (const row of Object.values(defs)) g.fill(new Path2D(row[4]));
    // そでの下の帯は、元の帯と裾の柄からつなぐ。左右の合わせは中央の奥に隠す。
    g.globalCompositeOperation = 'destination-over';
    const patch = (sx,sy,sw,sh,a,b,c,d) => g.drawImage(src, (x+w*sx/795)*f, (y+h*sy/916)*f, w*sw*f/795, h*sh*f/916, a,b,c,d);
    patch(397,385,49,45,330,385,238,60);
    patch(431,519,27,83,416,436,60,174);
    patch(421,552,43,53,328,436,245,174);
    patch(363,552,10,26,322,429,263,154);

  });
  box.set('Orihime:bell', parts);
  return parts;
};
const beatQuestOrihimeKit = ({g, X}) => (o,x,foot,h,{rot=0, chime=0, tail=0, open=0, lift=0, a=1}={}) => {
  if (!o || h<=0 || a<=0) return null;
  const P=beatQuestOrihimeParts(X,o), z=h/916;
  const put = (name, u,v,px,py,r) => {
    g.save(); g.translate(px,py); g.rotate(r);
    g.drawImage(P[name],u-px,v-py); g.restore();
  };
  g.save(); g.globalAlpha*=a;
  g.translate(x,foot-h*.5); g.rotate(rot); g.scale(z,z); g.translate(-397.5,-458);
  g.drawImage(P.under,190,526);
  put('left',134,529,284,578,.125*tail);
  put('right',567,532,621,576,-.125*tail);
  g.drawImage(P.base,0,0);
  put('sleeveL',310,376,351,411,.31*open);
  put('sleeveR',420,376,546,410,-.31*open);
  const bx=85+chime*19, by=331-lift*125;
  g.translate(bx,by); g.rotate(chime*.36); g.translate(-85,-331);
  put('tag',56,389,85,397,chime*.49);
  g.drawImage(P.bell,0,236); g.restore();
  const u=bx-397.5, v=by-458, c=Math.cos(rot), s=Math.sin(rot);
  return [x+z*(u*c-v*s),foot-h*.5+z*(v*c+u*s)];
};
