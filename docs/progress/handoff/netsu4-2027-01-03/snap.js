// 記憶の写しから、外れた部品を握る道筋を、根元から短い順に何本か出す
module.exports=(ch,want)=>{const s=JSON.parse(ch.join(''));const M=s.snapshot.meta,N=s.nodes,E=s.edges,S=s.strings,nf=M.node_fields,ef=M.edge_fields,nl=nf.length,el=ef.length;
 const nt=nf.indexOf('type'),nn=nf.indexOf('name'),ni=nf.indexOf('id'),ne=nf.indexOf('edge_count'),nd=nf.indexOf('detachedness');const T=M.node_types[0],ET=M.edge_types[0];const cnt=N.length/nl;
 const first=new Uint32Array(cnt+1);for(let i=0,e=0;i<cnt;i++){first[i]=e;e+=N[i*nl+ne]}first[cnt]=E.length/el;
 const nm=i=>`${S[N[i*nl+nn]].slice(0,110)}<${T[N[i*nl+nt]]}>@${N[i*nl+ni]}`;
 const edge=e=>{const t=ET[E[e*el]],v=E[e*el+1];return (t==='element'||t==='hidden')?`[${v}]`:`.${S[v]}`+(t==='property'?'':`(${t})`)};
 const targets=[];for(let i=0;i<cnt;i++)if(N[i*nl+nd]===2&&S[N[i*nl+nn]].includes(want)&&T[N[i*nl+nt]]==='native')targets.push(i);
 console.log('外れた部品の総数',(()=>{let c=0;for(let i=0;i<cnt;i++)if(N[i*nl+nd]===2)c++;return c})(),'目当て',targets.map(nm).join(' , '));
 const skip=new Set(); // 切った矢
 for(const t of targets.slice(0,3)){for(let round=0;round<6;round++){const prev=new Int32Array(cnt).fill(-1),seen=new Uint8Array(cnt),q=[0];seen[0]=1;let hit=false;
   for(let h=0;h<q.length&&!hit;h++){const u=q[h];for(let e=first[u];e<first[u+1];e++){if(ET[E[e*el]]==='weak'||skip.has(e))continue;const lab=ET[E[e*el]]==='internal'?S[E[e*el+1]]:'';if(/part of key|ephemeron/.test(lab))continue;const v=E[e*el+2]/nl;if(seen[v])continue;seen[v]=1;prev[v]=e;q.push(v);if(v===t){hit=true;break}}}
   if(!hit){console.log('  ほかの道は無い');break}
   const from=e=>{let a=0,b=cnt;while(a<b-1){const m=(a+b)>>1;if(first[m]<=e)a=m;else b=m}return a};
   const P=[];let v=t;while(v!==0){const e=prev[v];P.push([e,v]);v=from(e)}P.reverse();
   console.log(`--- ${round+1}本目(${P.length}段)`);P.forEach(([e,v])=>console.log('   '+edge(e)+' → '+nm(v)));
   // 次の道を見るため、外れた側へ入る最初の矢を切る
   let c=P.findIndex(([e,v])=>N[v*nl+nd]===2);if(c<0)c=P.length-1;skip.add(P[c][0]);}}
};
