const R=(process.env.MH_ROOT||'/home/user/monhero')+'/tools/browser/';const V=require(R+'visual-scenes.js'),C=require(R+'compare-scenes.js');
for(const id of ['life-room','life-town','life-bond','life-friend','life-profile']){const c=C.SCENES.find(s=>s.id===id);if(!V.SCENES.find(s=>s.id===id))V.SCENES.push({...c,go:c.go})}
process.argv[1]=R+'visual-shoot.js';require(R+'visual-shoot.js');
