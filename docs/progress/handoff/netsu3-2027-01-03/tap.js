const M=require('module'),r=M._resolveFilename;M._resolveFilename=function(q,p,...a){const f=r.call(this,q,p,...a);return /first-tap\.js$/.test(f)?'/home/user/monhero/tools/boot/first-tap.js':f;};
