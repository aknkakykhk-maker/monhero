// ヤオビクニ。余白を除いた絵を 688×1504 に合わせ、右の肩と尾びれを別々に動かす。
// 髪に隠れる肩と、丸く重ねた尾の根元は、回した時にも元の色が続くようにする。
const beatQuestYaobikuniPieces = (o, im) => {
  if (!o || !im) return null;
  const bake = (w, h, dx, dy, paint) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const q = c.getContext('2d');
    q.translate(-dx,-dy);
    paint(q);
    return c;
  };
  const k=im.width/(o.im.naturalWidth||o.im.width),r=o.r.map(v=>v*k);
  const draw = q => q.drawImage(im,...r,224,0,688,1504);
  // 肩から指先まで、髪とひれの境目に沿って抜く。
  const outline=(s)=>{
    const p=new Path2D();
    p.addPath(new Path2D(s),new DOMMatrix().scale(2));
    return p;
  };
  const arm=outline('M282 202 Q287 202 293 218 Q305 248 321 280 Q349 333 359 370 Q368 404 358 405 Q354 411 350 404 Q342 410 337 404 Q330 409 324 397 L315 398 Q313 337 295 308 Q286 283 276 256 Q281 216 282 202Z');
  const fin=outline('M173 557 Q259 566 346 526 L504 540 V768 H217 L171 642Z');
  const cut=path=>q=>{q.clip(path);draw(q);};
  const hand=bake(262,456,480,374,cut(arm));
  const joint=hand.getContext("2d");
  joint.globalCompositeOperation="destination-over";
  const skin=joint.createLinearGradient(67,48,121,88);
  skin.addColorStop(0,"#ffd9c9");skin.addColorStop(1,"#ffdfd3");
  joint.beginPath();joint.ellipse(94,77,23,37,-.41,0,Math.PI*2);joint.fillStyle=skin;joint.fill();
  const tail=bake(674,536,338,1000,cut(outline('M165 531 Q238 548 325 520 L502 542 V768 H190Z')));
  const body=bake(1024,1190,0,0,q=>{
    draw(q);
    q.globalCompositeOperation='destination-out';
    q.fill(arm);q.fill(fin);
    q.globalCompositeOperation='destination-over';
    q.save();
    const hair=q.createLinearGradient(579,438,690,782);
    hair.addColorStop(0,'#f97ea7');hair.addColorStop(.45,'#ff92b4');hair.addColorStop(1,'#f4779f');
    q.fillStyle=hair;
    q.fill(outline('M279 191 Q368 226 371 353 Q364 394 319 422 Q316 368 300 323 Q260 271 279 191Z'));
    q.strokeStyle='#c83c7538';q.lineWidth=3;
    q.stroke(outline('M297 236 Q320 275 339 304 M309 287 Q339 332 339 382'));
    q.restore();
    q.beginPath();q.ellipse(536,1089,110,72,.45,0,Math.PI*2);q.clip();
    q.drawImage(im,r[0]+r[2]*.247,r[1]+r[3]*.609,r[2]*.239,r[3]*.086,404,991,264,211);
  });
  return {body,hand,tail};
};
const beatQuestYaobikuniKit = ({g}) => (parts,x,foot,h,{rot=0,lift=0,flick=0}={}) => {
  if (!parts) return [x,foot-h*.5];
  const z=h/1512, a=-lift*.99;
  g.save();g.translate(x,foot-h*.51);g.rotate(rot);g.scale(z,z);g.translate(-494,-741);

  g.save();g.translate(536,1090);g.rotate(flick);g.drawImage(parts.tail,338-536,1000-1090);g.restore();g.drawImage(parts.body,0,0);
  g.translate(568,450);g.rotate(a);g.drawImage(parts.hand,480-568,374-450);g.restore();
  // 水の粒は指先を離れた所から浮かぶ。
  const dx=74+114*Math.cos(a)-330*Math.sin(a),dy=-291+114*Math.sin(a)+330*Math.cos(a);
  return [x+z*(dx*Math.cos(rot)-dy*Math.sin(rot)),foot-h*.51+z*(dx*Math.sin(rot)+dy*Math.cos(rot))];
};
