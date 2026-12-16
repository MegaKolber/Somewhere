export const R=6, SEED=619;
export const dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export const key=(q,r)=>q+","+r;
export const center=(q,r)=>[Math.sqrt(3)*R*(q+r/2),1.5*R*r];
export function hash(x,z){let n=Math.imul(x,374761393)^Math.imul(z,668265263)^SEED;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
export const riverX=z=>13+Math.sin(z*.13+SEED)*4+Math.sin(z*.045)*3;
export const riverDistance=(x,z)=>Math.abs(x-riverX(z));
export function height(x,z){const hills=.65*Math.sin(x*.17+1)*Math.cos(z*.15)+.45*Math.sin(z*.24+x*.08);const mountain=7*Math.exp(-((x+19)**2+(z-15)**2)/110)+Math.max(0,Math.sin(x*.035+z*.022)*Math.cos(z*.041)-.65)*12;const valley=Math.min(1,riverDistance(x,z)/3);return (hills+mountain+.7)*valley-.65*(1-valley);}
export const sizes={tree:1,rock:1,house:2};
export function derive(items){
 const tiles=new Map(),placed=[];
 function add(q,r){const t={q,r,used:0};tiles.set(key(q,r),t);return t;}
 add(0,0);for(const [q,r] of dirs)add(q,r);
 function expand(i){const candidates=new Map();for(const t of tiles.values())for(const [dq,dr] of dirs){const q=t.q+dq,r=t.r+dr,k=key(q,r);if(!tiles.has(k))candidates.set(k,{q,r,n:(candidates.get(k)?.n||0)+1});}const a=[...candidates.values()];let roll=hash(i,928)*a.reduce((s,t)=>s+t.n*t.n,0);for(const t of a){roll-=t.n*t.n;if(roll<0){add(t.q,t.r);return;}}if(a.length)add(a[0].q,a[0].r);}
 const ordered=[...items].sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0); 
 for(const [i,o] of ordered.entries()){const size=sizes[o.kind]||1;let available=[...tiles.values()].filter(t=>t.used+size<=3);if(!available.length){expand(i);available=[...tiles.values()].filter(t=>t.used+size<=3);}const t=available[Math.floor(hash(i,412)*available.length)];const [cx,cz]=center(t.q,t.r);const angle=(t.used*2+size-1)*Math.PI/3;let x=cx+(size===3?0:2.3*Math.cos(angle)),z=cz+(size===3?0:2.3*Math.sin(angle));if(riverDistance(x,z)<1.7){x+=x<riverX(z)?-2:2;}placed.push({...o,x,z,tile:key(t.q,t.r)});t.used+=size;if(t.used===3)expand(i);}
 return {tiles:[...tiles.values()],placed};
}
