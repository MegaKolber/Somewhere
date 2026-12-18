export const R=6, SEED=619;
export const dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export const key=(q,r)=>q+","+r;
export const center=(q,r)=>[Math.sqrt(3)*R*(q+r/2),1.5*R*r];
export function hash(x,z){let n=Math.imul(x,374761393)^Math.imul(z,668265263)^SEED;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
export const riverX=z=>13+Math.sin(z*.13+SEED)*4+Math.sin(z*.045)*3;
export const riverDistance=(x,z)=>Math.abs(x-riverX(z));
export function height(x,z){const hills=.65*Math.sin(x*.17+1)*Math.cos(z*.15)+.45*Math.sin(z*.24+x*.08);const mountain=7*Math.exp(-((x+19)**2+(z-15)**2)/110)+Math.max(0,Math.sin(x*.035+z*.022)*Math.cos(z*.041)-.65)*12;const valley=Math.min(1,riverDistance(x,z)/3);return (hills+mountain+.7)*valley-.65*(1-valley);}
export const catalog={
 library:{label:"Build a library",size:2,all:["shelter","tools"],provides:["knowledge"],clue:"A place to share what we know."},
 market:{label:"Open a market",size:2,all:["food","shelter"],provides:["trade"],clue:"Something to share, somewhere to meet."},
 monument:{label:"Raise a monument",size:1,all:["stone","gathering"],provides:["culture"],clue:"A gathering place deserves a memory."},
 greenhouse:{label:"Build a greenhouse",size:2,all:["garden","power"],provides:["food"],clue:"A little warmth helps things grow."},
 bench:{label:"Place a bench",size:1,provides:["rest","gathering"]},
 fountain:{label:"Build a fountain",size:1,all:["tools"],provides:["gathering"],offerAll:["power"]},
 lamp:{label:"Install a lantern",size:1,all:["power"]},
 garden:{label:"Plant a garden",size:1,provides:["garden","food"]},
 observatory:{label:"Build an observatory",size:3,geo:"hill",all:["power","tools"],provides:["knowledge"]},
 station:{label:"Build a railway station",size:3,all:["food","gathering"],provides:["transport"]},
 tree:{label:"Plant a tree",size:1,provides:["wood"]},
 rock:{label:"Place a rock",size:1,provides:["stone"]},
 house:{label:"Build a home",size:2,provides:["shelter"]},
 workshop:{label:"Build a workshop",size:2,all:["wood"],provides:["tools"],offerAll:["power"]},
 waterwheel:{label:"Build a waterwheel",size:3,geo:"river",all:["wood"],provides:["power"]},
 windmill:{label:"Build a windmill",size:3,geo:"hill",all:["wood"],provides:["power"]},
 diner:{label:"Build a diner",size:3,all:["shelter","tools"],any:["power"],provides:["food"]}
};
export const sizes=Object.fromEntries(Object.entries(catalog).map(([k,v])=>[k,v.size]));
function fits(t,d){const [x,z]=center(t.q,t.r);return t.used+d.size<=3&&(!d.geo||(d.geo==="river"?riverDistance(x,z)<R+1:height(x,z)>.9));}
export function opportunities(state){return Object.entries(catalog).filter(([k,d])=>(d.all||[]).every(c=>state.capabilities.includes(c))&&(!d.any||d.any.some(c=>state.capabilities.includes(c)))&&(d.offerAll||[]).every(c=>state.capabilities.includes(c))&&(["tree","rock","bench","lamp"].includes(k)||!d.geo||state.tiles.some(t=>fits(t,d)))).map(([k])=>k);}

export function derive(items){
 const tiles=new Map(),placed=[],capabilities=new Set();
 function add(q,r){const t={q,r,used:0,edges:0};tiles.set(key(q,r),t);return t;}
 add(0,0);for(const [q,r] of dirs)add(q,r);
 function expand(i){const candidates=new Map();for(const t of tiles.values())for(const [dq,dr] of dirs){const q=t.q+dq,r=t.r+dr,k=key(q,r);if(!tiles.has(k))candidates.set(k,{q,r,n:(candidates.get(k)?.n||0)+1});}const a=[...candidates.values()];let roll=hash(i,928)*a.reduce((s,t)=>s+t.n**4,0);for(const t of a){roll-=t.n**4;if(roll<0){add(t.q,t.r);return;}}if(a.length)add(a[0].q,a[0].r);}
 const ordered=[...items].sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0); 
 for(const [i,o] of ordered.entries()){const d=catalog[o.kind];if(!d)continue;const size=d.size;if(["tree","rock","bench","lamp"].includes(o.kind)){if(!(d.all||[]).every(c=>capabilities.has(c)))continue;let available=[...tiles.values()].filter(t=>t.edges<4);if(!available.length){expand(i);available=[...tiles.values()].filter(t=>t.edges<4);}const t=available[Math.floor(hash(i,412)*available.length)];const [cx,cz]=center(t.q,t.r),angle=(t.edges++*Math.PI/2)+hash(t.q,t.r)*Math.PI*2;let x=cx+4.4*Math.cos(angle),z=cz+4.4*Math.sin(angle);if(riverDistance(x,z)<1.8)x+=x<riverX(z)?-2:2;placed.push({...o,x,z,tile:key(t.q,t.r)});for(const c of d.provides||[])capabilities.add(c);continue;}if(!(d.all||[]).every(c=>capabilities.has(c))||(d.any&&!d.any.some(c=>capabilities.has(c))))continue;let available=[...tiles.values()].filter(t=>fits(t,d));if(!available.length&&!d.geo){expand(i);available=[...tiles.values()].filter(t=>fits(t,d));}if(!available.length)continue;const t=available[Math.floor(hash(i,412)*available.length)];const [cx,cz]=center(t.q,t.r);const angle=(t.used*2+size-1)*Math.PI/3;let x=cx+(size===3?0:2.3*Math.cos(angle)),z=cz+(size===3?0:2.3*Math.sin(angle));if(riverDistance(x,z)<1.7){x+=x<riverX(z)?-2:2;}placed.push({...o,x,z,tile:key(t.q,t.r)});for(const c of d.provides||[])capabilities.add(c);t.used+=size;if(t.used===3)expand(i);}
 return {tiles:[...tiles.values()],placed,capabilities:[...capabilities]};
}

export function rotatingOffers(state){const eligible=opportunities(state),counts={};for(const o of state.placed)counts[o.kind]=(counts[o.kind]||0)+1;const weight=k=>{let w=1/(1+(counts[k]||0)*.65);if(["waterwheel","windmill"].includes(k)&&!state.capabilities.includes("power"))w*=4;if(k==="house"&&(counts.house||0)<(counts.diner||0))w*=2.5;if(k==="workshop"&&!state.capabilities.includes("tools"))w*=3;return w;};return eligible.map(k=>({k,score:-Math.log(Math.max(.00001,Math.random()))/weight(k)})).sort((a,b)=>a.score-b.score).slice(0,Math.min(5,eligible.length)).map(v=>v.k);}
