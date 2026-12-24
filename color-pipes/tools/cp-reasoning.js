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

// ---------- tempting wrong routes ----------
// For each color whose real pipe is longer than the shortest way between its dots, lay the most natural short
// route (fewest turns), then reason forward with the same rules a person uses. If the board only falls apart many
// moves later, that short route is a real trap: it looks fine for a while. Returns how many colors have such a trap
// and how deep each one goes (moves of reasoning before the contradiction shows; 99 = never shows by reasoning alone).
function trapDepths(n, paths){
  const N=n*n, K=paths.length;
  const nb=c=>{const x=c%n,y=c/n|0,o=[];if(x>0)o.push(c-1);if(x<n-1)o.push(c+1);if(y>0)o.push(c-n);if(y<n-1)o.push(c+n);return o;};
  const NB=[]; for(let c=0;c<N;c++) NB.push(nb(c));
  const dot=new Int8Array(N).fill(-1); paths.forEach((p,k)=>{dot[p[0]]=k;dot[p[p.length-1]]=k;});
  // shortest routes with fewest turns (BFS over (cell, direction))
  function shortRoute(k){
    const a=paths[k][0], b=paths[k][paths[k].length-1];
    const dist=new Int32Array(N).fill(-1); dist[a]=0; const q=[a];
    while(q.length){const u=q.shift(); for(const v of NB[u]) if(dist[v]<0 && (dot[v]===-1||v===b)){dist[v]=dist[u]+1; q.push(v);}}
    if(dist[b]<0) return null;
    // walk back from b choosing the neighbor that keeps going straight when possible
    const route=[b]; let cur=b, dir=0;
    while(cur!==a){ const opts=NB[cur].filter(v=>dist[v]===dist[cur]-1 && (dot[v]===-1||v===a)); let next=opts.find(v=>v-cur===dir)??opts[0]; dir=next-cur; route.push(next); cur=next; }
    return route.reverse();
  }
  function reason(preset){   // returns moves of forced reasoning until a contradiction (or 99 if none / -1 if stuck before)
    const col=new Int8Array(N).fill(-1); const heads=paths.map((p,k)=>{col[p[0]]=k;col[p[p.length-1]]=k;return [p[0],p[p.length-1]];}); const done=new Array(K).fill(false);
    if(preset){ const [k,r]=preset; for(const c of r) col[c]=k; done[k]=true; }
    const legal=(k,h)=>NB[heads[k][h]].filter(c=>col[c]===-1 || (c===heads[k][1-h]));
    function deadEnds(){ const isHead=new Uint8Array(N); for(let k=0;k<K;k++) if(!done[k]) { isHead[heads[k][0]]=1; isHead[heads[k][1]]=1; }
      for(let c=0;c<N;c++){ if(col[c]!==-1) continue; let free=0; for(const v of NB[c]){ if(col[v]===-1||isHead[v]) { if(++free>=2) break; } } if(free<2) return true; } return false; }
    function conn(mode){ const comp=new Int32Array(N).fill(-1); let id=0;
      for(let c=0;c<N;c++) if(col[c]===-1&&comp[c]<0){const st=[c];comp[c]=id;while(st.length){const u=st.pop();for(const v of NB[u]) if(col[v]===-1&&comp[v]<0){comp[v]=id;st.push(v);}} id++;}
      const used=new Set();
      for(let k=0;k<K;k++){ if(done[k]) continue; const [a,b]=heads[k]; if(NB[a].includes(b)) continue;
        const ta=new Set(),tb=new Set(); for(const v of NB[a]) if(col[v]===-1) ta.add(comp[v]); for(const v of NB[b]) if(col[v]===-1) tb.add(comp[v]);
        let ok=false; for(const x of ta) if(tb.has(x)) {ok=true; used.add(x);} if(!ok && mode==="colors") return false; if(!ok){ for(const x of ta) used.add(x); for(const x of tb) used.add(x);} }
      if(mode==="pocket") for(let x=0;x<id;x++) if(!used.has(x)) return false; return true; }
    function move(k,h,c){ const prev=heads[k][h]; if(c===heads[k][1-h]){ done[k]=true; return ()=>{done[k]=false;}; } col[c]=k; heads[k][h]=c; return ()=>{col[c]=-1; heads[k][h]=prev;}; }
    const broken=()=>deadEnds()||!conn("pocket")||!conn("colors");
    if(broken()) return 0;
    for(let step=1; step<N*3; step++){
      if(done.every(x=>x)) return 99;
      let acted=false;
      for(let k=0;k<K&&!acted;k++) if(!done[k]) for(const h of [0,1]){
        const ok=legal(k,h).filter(c=>{const u=move(k,h,c); const bad=broken(); u(); return !bad;});
        if(ok.length===0) return step;            // this color has nowhere to go: contradiction found
        if(ok.length===1){ move(k,h,ok[0]); acted=true; break; }
      }
      if(!acted) return 99;                        // reasoning alone can't see the problem yet
    }
    return 99;
  }
  const depths=[];
  paths.forEach((p,k)=>{ const r=shortRoute(k); if(!r || r.length>=p.length) return; depths.push(reason([k,r])); });
  return depths;
}
if (typeof module!=="undefined") module.exports.trapDepths=trapDepths;
