// Scores Color Pipes puzzles by the reasoning a person needs (see /tmp/cpreason.js) plus trap routes.
function analyze(n, paths){
  const N=n*n, col=new Int8Array(N).fill(-1), K=paths.length;
  const nb=c=>{const x=c%n,y=c/n|0,o=[];if(x>0)o.push(c-1);if(x<n-1)o.push(c+1);if(y>0)o.push(c-n);if(y<n-1)o.push(c+n);return o;};
  const heads=paths.map((p,k)=>{col[p[0]]=k;col[p[p.length-1]]=k;return [p[0],p[p.length-1]];});
  const done=new Array(K).fill(false); let fill=0,cut=0,guess=0, cutColors=new Set();
  const legal=(k,h)=>nb(heads[k][h]).filter(c=>col[c]===-1 || (c===heads[k][1-h]));
  function connectedOK(mode){   // mode "pocket": no empty pocket out of every pipe's reach; mode "colors": every unfinished color's ends can still meet
    const comp=new Int32Array(N).fill(-1); let id=0;
    for(let c=0;c<N;c++) if(col[c]===-1&&comp[c]<0){const st=[c];comp[c]=id;while(st.length){const u=st.pop();for(const v of NB[u]) if(col[v]===-1&&comp[v]<0){comp[v]=id;st.push(v);}} id++;}
    const used=new Set();
    for(let k=0;k<K;k++){ if(done[k]) continue; const [a,b]=heads[k]; if(nb(a).includes(b)) continue;
      const ta=new Set(),tb=new Set(); for(const v of nb(a)) if(col[v]===-1) ta.add(comp[v]); for(const v of nb(b)) if(col[v]===-1) tb.add(comp[v]);
      let ok=false; for(const x of ta) if(tb.has(x)) {ok=true; used.add(x);} if(!ok && mode==="colors") return false;
      if(!ok) { for(const x of ta) used.add(x); for(const x of tb) used.add(x); } }
    if(mode==="pocket") for(let x=0;x<id;x++) if(!used.has(x)) return false;
    return true; }
  const NB=[]; for(let c=0;c<N;c++) NB.push(nb(c));
  function deadEnds(){ const isHead=new Uint8Array(N); for(let k=0;k<K;k++) if(!done[k]) { isHead[heads[k][0]]=1; isHead[heads[k][1]]=1; }
    for(let c=0;c<N;c++){ if(col[c]!==-1) continue; let free=0; for(const v of NB[c]){ if(col[v]===-1||isHead[v]) { if(++free>=2) break; } } if(free<2) return true; } return false; }
  function move(k,h,c){ const prev=heads[k][h]; if(c===heads[k][1-h]){ done[k]=true; return ()=>{done[k]=false;}; } col[c]=k; heads[k][h]=c; return ()=>{col[c]=-1; heads[k][h]=prev;}; }
  for(let it=0; it<N*4; it++){
    if(done.every(x=>x)) break;
    let acted=false;
    for(let k=0;k<K&&!acted;k++) if(!done[k]) for(const h of [0,1]){ const L=legal(k,h); const ok1=L.filter(c=>{const u=move(k,h,c); const bad=deadEnds()||!connectedOK("pocket"); u(); return !bad;}); if(ok1.length===1){ move(k,h,ok1[0]); fill++; acted=true; break; } }
    if(acted) continue;
    for(let k=0;k<K&&!acted;k++) if(!done[k]) for(const h of [0,1]){ const L=legal(k,h).filter(c=>{const u=move(k,h,c); const bad=deadEnds()||!connectedOK("pocket"); u(); return !bad;}); const ok2=L.filter(c=>{const u=move(k,h,c); const ok=connectedOK("colors"); u(); return ok;}); if(ok2.length===1){ move(k,h,ok2[0]); cut++; cutColors.add(k); acted=true; break; } }
    if(acted) continue;
    for(let k=0;k<K&&!acted;k++) if(!done[k]){ const p=paths[k]; const i=p.indexOf(heads[k][0]); move(k,0,p[i+1]); guess++; acted=true; }
  }
  // trap routes: dots close together (direct distance ≤ 3) whose real pipe is much longer (≥ 4 extra squares)
  let traps=0; for(const p of paths){ const a=p[0],b=p[p.length-1]; const md=Math.abs(a%n-b%n)+Math.abs((a/n|0)-(b/n|0)); if(md<=3 && p.length-1-md>=4) traps++; }
  const T=fill+cut+guess;
  return {fill,cut,guess,traps,cutShare:cut/T,guessShare:guess/T,cutColors:cutColors.size};
}
if (typeof module!=="undefined") module.exports={analyze};
