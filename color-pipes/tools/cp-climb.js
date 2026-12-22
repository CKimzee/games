// Climb toward Color Pipes puzzles that need cut-off reasoning and have trap routes. Uniqueness checked by cp-search.
// node cpclimb.js n colors seconds seed out.jsonl
const {analyze}=require("./cp-reasoning.js"), fs=require("fs"), {spawn}=require("child_process");
const [n,K,SECS,SEED,OUT,POOL]=[+process.argv[2],+process.argv[3],+process.argv[4],+process.argv[5],process.argv[6],process.argv[7]];
const starts=POOL?fs.readFileSync(POOL,'utf8').trim().split('\n').map(l=>JSON.parse(l)).filter(p=>p.n===n&&p.paths.length===K):[]; let si=0;
let seed=SEED; const R=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; const RI=k=>Math.floor(R()*k);
const N=n*n, nb=c=>{const x=c%n,y=c/n|0,o=[];if(x>0)o.push(c-1);if(x<n-1)o.push(c+1);if(y>0)o.push(c-n);if(y<n-1)o.push(c+n);return o;};
const chk=spawn(process.env.CP_SEARCH || "/tmp/cp-search",["check"]); let buf="", waiters=[]; chk.stdout.on("data",d=>{buf+=d; let i; while((i=buf.indexOf("\n"))>=0){const l=buf.slice(0,i); buf=buf.slice(i+1); waiters.shift()(l);}});
const unique=paths=>new Promise(res=>{ waiters.push(l=>res(+l.split(" ")[0]===1)); chk.stdin.write(n+" "+paths.map(p=>p[0]+" "+p[p.length-1]).join(" ")+"\n"); });
function serp(){const p=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++)p.push(y*n+(y%2?n-1-x:x));return p;}
function backbite(p){ const end=R()<0.5; if(!end) p.reverse(); const e=p[p.length-1], pos=new Map(p.map((c,i)=>[c,i])); const cand=nb(e).filter(c=>pos.get(c)!==p.length-2); const c=cand[RI(cand.length)]; const i=pos.get(c); const tail=p.splice(i+1).reverse(); p.push(...tail); }
function split(ham,lens){const out=[];let at=0;for(const L of lens){out.push(ham.slice(at,at+L));at+=L;}return out;}
function turns(p){let t=0;for(let i=1;i<p.length-1;i++){const a=p[i]-p[i-1],b=p[i+1]-p[i];if(a!==b)t++;}return t;}
function randLens(){ for(;;){ const cuts=new Set(); while(cuts.size<K-1) cuts.add(1+RI(N-1)); const c=[0,...[...cuts].sort((a,b)=>a-b),N]; const L=c.slice(1).map((v,i)=>v-c[i]); if(L.every(x=>x>=3)) return L; } }
// What made the favorite test levels: several trap routes, long winding pipes, and cut-offs that touch most colors.
function extras(paths){ return paths.map(p=>{const s=p[0],e=p[p.length-1];return p.length-1-(Math.abs(s%n-e%n)+Math.abs((s/n|0)-(e/n|0)));}); }
function feats(a,paths){ const ex=extras(paths); return {...a, big:ex.filter(x=>x>=6).length, extraPerCell:ex.reduce((s,x)=>s+x,0)/N}; }
const NEED_TRAPS = +(process.env.NEED_TRAPS || 3);
function score(a){ return 4*a.cut + 14*Math.min(a.traps,NEED_TRAPS+1) + 4*a.cutColors + 40*Math.min(a.extraPerCell,NEED_EXTRA+0.05) + 6*Math.min(a.big,3) - 80*Math.max(0,a.guessShare-0.3); }
const NEED_EXTRA = +(process.env.NEED_EXTRA || 0.33), NEED_CC = +(process.env.NEED_CC || 0.6);
function good(a){ return a.traps>=NEED_TRAPS && (a.big>=2 || (a.big>=1 && a.cutColors>=K-2)) && a.extraPerCell>=NEED_EXTRA && a.cutColors>=Math.ceil(NEED_CC*K) && a.cut>=8 && a.guessShare<=0.3; }
const out=fs.openSync(OUT,"a"); const t0=Date.now(); let kept=0, evals=0;
(async()=>{
  while((Date.now()-t0)/1000<SECS){
    let ham, lens;
    if (starts.length) { const st=starts[(SEED*7+si++)%starts.length]; ham=[].concat(...st.paths); lens=st.paths.map(p=>p.length); }
    else { ham=serp(); for(let i=0;i<N*30;i++) backbite(ham); lens=randLens(); }
    let paths=split(ham,lens); if(paths.some(p=>turns(p)>7) || !(await unique(paths))) continue;
    let A=feats(analyze(n,paths),paths), S=score(A), stuck=0;
    while(stuck<250 && (Date.now()-t0)/1000<SECS){
      stuck++; const h2=ham.slice(), l2=lens.slice(); const m=R();
      if(m<0.45){ const k=1+RI(3); for(let i=0;i<k;i++) backbite(h2); }
      else if(m<0.85){ const i=RI(K-1), d=R()<0.5?-1:1; l2[i]+=d; l2[i+1]-=d; if(l2[i]<3||l2[i+1]<3) continue; }
      else { const i=RI(K), j=RI(K); const d=1+RI(3); if(i===j||l2[i]-d<3) continue; l2[i]-=d; l2[j]+=d; }
      const p2=split(h2,l2); if(p2.some(p=>turns(p)>7)) continue;
      if(!(await unique(p2))) continue;
      evals++; const A2=feats(analyze(n,p2),p2), S2=score(A2);
      if(S2>=S){ if(S2>S) stuck=0; ham=h2; lens=l2; paths=p2; A=A2; S=S2; }
    }
    if(good(A)){ fs.writeSync(out, JSON.stringify({n,paths,...A,score:S})+"\n"); kept++; }
  }
  console.log("evals",evals,"kept",kept); chk.stdin.end(); process.exit(0);
})();
