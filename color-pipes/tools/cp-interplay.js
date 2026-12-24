// How much the colors in a Color Pipes puzzle get in each other's way. feat([n, paths]) returns, among others:
//   det    - how often drawing one color's direct route forces another color to detour (higher = more interplay)
//   wander - share of pipes that must go 4+ squares out of their way
//   folds  - 2x2 blocks of one color per 10 squares (pipes just filling space)
// Levels the parent called fun mostly had det >= 0.9, wander >= 0.12 and folds <= 1.9.
function feat([n,P]){const N=n*n,K=P.length,X=c=>c%n,Y=c=>c/n|0;const nb=c=>{const o=[];if(X(c))o.push(c-1);if(X(c)<n-1)o.push(c+1);if(Y(c))o.push(c-n);if(Y(c)<n-1)o.push(c+n);return o;};
 const D=P.map(p=>[p[0],p[p.length-1]]),dot=new Map();D.forEach((d,k)=>d.forEach(c=>dot.set(c,k)));
 const dist=(k,block)=>{const [a,b]=D[k],d=new Map([[a,0]]),q=[a];while(q.length){const u=q.shift();if(u===b)return d.get(u);for(const v of nb(u))if(!d.has(v)&&(!dot.has(v)||v===b)&&!(block&&block.has(v))){d.set(v,d.get(u)+1);q.push(v);}}return Infinity;};
 const d0=D.map((_,k)=>dist(k));
 // random shortest routes; how often does A's direct route block B (cut) or force B to detour
 let cut=0,det=0;const pairs=new Set();const T=40;
 for(let a=0;a<K;a++){const cnt=Array(K).fill(0);for(let t=0;t<T;t++){const [s,e]=D[a],d=new Map([[e,0]]),q=[e];while(q.length){const u=q.shift();for(const v of nb(u))if(!d.has(v)&&(!dot.has(v)||v===s)){d.set(v,d.get(u)+1);q.push(v);}}if(!d.has(s))break;const r=new Set();let u=s;while(u!==e){const o=nb(u).filter(v=>d.get(v)===d.get(u)-1);u=o[Math.random()*o.length|0];if(u!==e)r.add(u);}
   for(let b=0;b<K;b++)if(b!==a){const x=dist(b,r);if(x===Infinity)cut+=1/T;else if(x>=d0[b]+2){det+=1/T;cnt[b]++;}}}cnt.forEach((c,b)=>{if(c>T/2)pairs.add(a+'-'+b);});}
 const detour=P.map((p,k)=>p.length-1-d0[k]);const inner=[...dot.keys()].filter(c=>X(c)&&Y(c)&&X(c)<n-1&&Y(c)<n-1).length;
 // 2x2 blocks of one color: a pipe folding on itself just to fill space
 const o=[];P.forEach((p,k)=>p.forEach(c=>o[c]=k));let fold=0;for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const c=y*n+x;if(o[c]===o[c+1]&&o[c]===o[c+n]&&o[c]===o[c+n+1])fold++;}
 let touch=new Set();for(let c=0;c<N;c++)for(const v of nb(c))if(o[v]!==o[c])touch.add(Math.min(o[c],o[v])*20+Math.max(o[c],o[v]));
 return {dens:K/N*10,longest:Math.max(...P.map(p=>p.length))/N,folds:fold/N*10,cut,det,pairs:pairs.size,detAvg:detour.reduce((a,b)=>a+b)/N,inner:inner/(2*K),wander:detour.filter(x=>x>=4).length/K,touch:touch.size/K,direct:detour.filter(x=>x===0).length/K};}
module.exports={feat};
