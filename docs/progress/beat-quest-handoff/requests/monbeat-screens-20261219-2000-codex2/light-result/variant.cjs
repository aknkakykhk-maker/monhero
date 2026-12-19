// Use precisely the same plain JS change for the delivered JS in memory and the source snippet.
'use strict';
module.exports=function change(src){
  const at=src.indexOf('const valueAt=',src.indexOf('const resultCountIdRaw='));
  const start=at<0?src.indexOf('const valueAt = (item, t) =>',src.indexOf('const resultCountIdRaw =')):at;
  if(start<0)throw Error('count helper missing');
  const end=src.indexOf('const finish',start);
  const code=src.slice(start,end);
  function once(s,re,replacement){if(s.split(re).length!==2)throw Error('count marker changed');return s.replace(re,replacement)}
  const next=once(once(code,/for\s*\(const item of items\)\s*\{\s*const v\s*=\s*valueAt\(item,\s*t\);\s*const text\s*=\s*item.plain\s*\?\s*String\(v\)\s*:\s*v.toLocaleString\(\);\s*if\s*\(item.el.textContent\s*!==\s*text\)\s*item.el.textContent\s*=\s*text;\s*\}/,
`for(const item of items){
        // 始まる前・確定後・常に0の行は、同じ表示が残っている限り数え直さない。
        const fixed=item.to===0||t<=item.at?'start':t>=item.at+item.ms?'end':null;
        if(fixed&&item.phase===fixed&&item.el.textContent===item.shown)continue;
        const v=valueAt(item,t);const text=item.plain?String(v):v.toLocaleString();
        if(item.el.textContent!==text)item.el.textContent=text;
        item.phase=fixed;item.shown=text;
      }`),/diff.dataset.reached\s*=\s*v\s*>=\s*prev\s*\?\s*'1'\s*:\s*'0';/,
`const reached=v>=prev?'1':'0';if(diff.dataset.reached!==reached)diff.dataset.reached=reached;`);
  return src.slice(0,start)+next+src.slice(end);
};
