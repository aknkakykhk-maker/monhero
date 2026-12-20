// この検査環境の Chromium 実行ファイルと、ループバック以外の名前解決を無効にするための起動オプション。
const Module=require('module'),load=Module._load,marked=new WeakSet();
Module._load=function(name,...other){
 const mod=load.call(this,name,...other);
 if((name==='playwright'||name.endsWith('/node_modules/playwright'))&&mod?.chromium&&!marked.has(mod.chromium)){
  marked.add(mod.chromium);
  const orig=mod.chromium.launch.bind(mod.chromium);
  mod.chromium.launch=(opt={})=>orig({...opt,executablePath:'/usr/bin/chromium',args:[...opt.args||[],'--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
 }
 return mod;
};
