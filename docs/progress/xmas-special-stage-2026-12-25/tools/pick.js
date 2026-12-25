const {c,book}=require('./flow.js');const n=+process.argv[2],step=+(process.argv[3]||9);const rows=book[n-1][1];let p='',last=-99,o=[];
rows.forEach((r,i)=>{const q=c.P(n,rows,i).map(x=>x.id+x.lane).sort().join()+c.G(n,i)+(c.In(c.H[n],i)||'');if((q!==p&&i-last>2)||i-last>=step){o.push(n+'-'+i);last=i}p=q});console.log(o.join(','));
