import * as THREE from "https://esm.sh/three@0.180.0";
import {listenObjects,hasFirebase} from "./sync.js";
import {R,center,key,hash,height,riverDistance,derive} from "./terrain.js";
const target=document.querySelector("#world"),status=document.querySelector("#world-status"),error=document.querySelector("#error");
const scene=new THREE.Scene();scene.background=new THREE.Color("#bbd9d3");scene.fog=new THREE.Fog("#bbd9d3",32,68);
const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.1,220);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;target.append(renderer.domElement);
scene.add(new THREE.HemisphereLight("#fff8da","#75937e",2.5));const sun=new THREE.DirectionalLight("#fff1d1",2.5);sun.position.set(-9,18,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-20;sun.shadow.camera.right=20;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-20;scene.add(sun);
const material=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:1,flatShading:true});
const trunk=material("#8b765a"),leaf=[material("#5e936c"),material("#70a178"),material("#7eab82")],grass=material("#9cc18d"),rock=material("#a4aaa1");
function mesh(geo,mat,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
const terrain=new THREE.Group();scene.add(terrain);
const vegetation=new THREE.Group();scene.add(vegetation);
const waterMat=new THREE.MeshStandardMaterial({color:"#68b3c2",roughness:.45,metalness:.08,side:THREE.DoubleSide});
const groundMat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,side:THREE.DoubleSide});
const trunkGeo=new THREE.CylinderGeometry(.14,.22,1.1,5),leafGeo=new THREE.ConeGeometry(.8,1.8,5),topGeo=new THREE.ConeGeometry(.64,1.35,5),rockGeo=new THREE.DodecahedronGeometry(.4,0);
function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,height(x,z),z);g.scale.setScalar(s);vegetation.add(g);mesh(trunkGeo,trunk,0,.55,0,g);const m=leaf[Math.floor(hash(Math.floor(x*10),Math.floor(z*10))*3)];mesh(leafGeo,m,0,1.8,0,g);mesh(topGeo,m,0,2.5,0,g);}
const chunks=new Set();let extent=1,focusX=0,focusZ=0;
function chunk(q,r){const k=key(q,r);if(chunks.has(k))return;chunks.add(k);const [cx,cz]=center(q,r),positions=[],colors=[],water=[];const c=new THREE.Color();
const corners=Array.from({length:6},(_,i)=>[cx+R*Math.cos((60*i-30)*Math.PI/180),cz+R*Math.sin((60*i-30)*Math.PI/180)]);
function tri(a,b,d){const x=(a[0]+b[0]+d[0])/3,z=(a[1]+b[1]+d[1])/3,h=height(x,z);c.set(h>3.7?"#a1aaa0":riverDistance(x,z)<2.5?"#c2b994":"#91b37d");c.multiplyScalar(.93+hash(Math.floor(x),Math.floor(z))*.12);for(const p of [a,b,d]){positions.push(p[0],height(...p),p[1]);colors.push(c.r,c.g,c.b);}if(h<-.18)for(const p of [a,b,d])water.push(p[0],-.18,p[1]);}
const N=8;
for(let k=0;k<6;k++){const a=corners[k],b=corners[(k+1)%6];const p=(i,j)=>[cx+(a[0]-cx)*i/N+(b[0]-cx)*j/N,cz+(a[1]-cz)*i/N+(b[1]-cz)*j/N];for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){tri(p(i,j),p(i,j+1),p(i+1,j));if(i+j<N-1)tri(p(i+1,j),p(i,j+1),p(i+1,j+1));}}
const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();const ground=new THREE.Mesh(geo,groundMat);ground.receiveShadow=true;terrain.add(ground);
if(water.length){const wg=new THREE.BufferGeometry();wg.setAttribute("position",new THREE.Float32BufferAttribute(water,3));wg.computeVertexNormals();terrain.add(new THREE.Mesh(wg,waterMat));}
for(let i=0;i<3;i++){const angle=hash(q*17+i,r*23)*Math.PI*2,x=cx+4.5*Math.cos(angle),z=cz+4.5*Math.sin(angle);if(riverDistance(x,z)>3&&height(x,z)<4.4)tree(x,z,.65+hash(q*17+i,r*23+3)*.85);}
}
function reveal(tiles){let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;for(const t of tiles){chunk(t.q,t.r);const [x,z]=center(t.q,t.r);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}focusX=(minX+maxX)/2;focusZ=(minZ+maxZ)/2;extent=Math.max(maxX-minX,maxZ-minZ)+2*R;}
reveal(derive([]).tiles);
const contributions=new THREE.Group();scene.add(contributions);
const geometryCache=[];
function addShape(o){const g=new THREE.Group();const x=Number(o.x)||0,z=Number(o.z)||0;g.position.set(x,height(x,z),z);contributions.add(g);const color=material(o.color||"#d7a477");if(["workshop","diner","windmill","waterwheel"].includes(o.kind)){
const wood=material("#876b4d"),metal=material("#657b80"),cream=material("#f0dfb7"),dark=material("#354b4c");
const box=(w,h,d,m,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,g);
if(o.kind==="workshop"){box(2.3,1.35,1.8,color,0,.68,0);const roof=mesh(new THREE.ConeGeometry(1.8,.85,4),wood,0,1.7,0,g);roof.rotation.y=Math.PI/4;box(.85,1,.12,dark,0,.5,.94);box(.35,1.5,.35,metal,.7,1.5,-.5);box(.65,.55,.65,wood,1.45,.28,.5);}
if(o.kind==="diner"){box(3.5,1.35,1.8,cream,0,.7,0);box(3.7,.24,2,color,0,1.48,0);box(3.55,.22,1.85,color,0,.25,0);for(let i=-1;i<=1;i++)box(.72,.55,.08,dark,i*.95,.9,.93);box(.5,.85,.09,metal,1.35,.5,.94);box(1.5,.32,.16,color,0,1.8,0);}
if(o.kind==="windmill"){mesh(new THREE.CylinderGeometry(.45,.8,2.8,8),cream,0,1.4,0,g);mesh(new THREE.ConeGeometry(.75,.8,8),color,0,3.1,0,g);const rotor=new THREE.Group();rotor.position.set(0,2.55,.58);g.add(rotor);for(let i=0;i<4;i++){const blade=mesh(new THREE.BoxGeometry(.28,1.35,.1),wood,0,0,0,rotor);const a=i*Math.PI/2;blade.position.set(-Math.sin(a)*.8,Math.cos(a)*.8,0);blade.rotation.z=a;}rotor.userData.spin=.45;}
if(o.kind==="waterwheel"){box(1.8,1.5,1.5,color,-.7,.75,0);box(2,.25,1.7,wood,-.7,1.6,0);const rotor=new THREE.Group();rotor.position.set(.85,1.05,0);g.add(rotor);mesh(new THREE.TorusGeometry(.9,.09,5,12),wood,0,0,0,rotor);for(let i=0;i<8;i++){const a=i*Math.PI/4;const paddle=mesh(new THREE.BoxGeometry(.16,.95,.45),wood,Math.sin(a)*.47,Math.cos(a)*.47,0,rotor);paddle.rotation.z=-a;}rotor.userData.spin=.7;}
}else if(o.kind==="house"){mesh(new THREE.BoxGeometry(1.25,1.05,1.1),color,0,.55,0,g);const roof=mesh(new THREE.ConeGeometry(1.08,.85,4),material("#765946"),0,1.45,0,g);roof.rotation.y=Math.PI/4;mesh(new THREE.BoxGeometry(.32,.6,.09),material("#4f5c4b"),0,.33,.57,g);}else if(o.kind==="rock"){mesh(new THREE.DodecahedronGeometry(.75,0),color,0,.45,0,g);}else{mesh(new THREE.CylinderGeometry(.14,.22,1.1,5),trunk,0,.55,0,g);mesh(new THREE.ConeGeometry(.85,1.85,5),color,0,1.9,0,g);}return g;}
let lastIds=null;listenObjects(items=>{const ids=items.map(x=>x.id).sort().join("|");if(ids===lastIds)return;lastIds=ids;const state=derive(items);reveal(state.tiles);while(contributions.children.length){const g=contributions.children[0];g.traverse(m=>{if(m.isMesh)m.geometry.dispose();});contributions.remove(g);}state.placed.forEach(addShape);status.textContent=`${items.length} contribution${items.length===1?"":"s"} · ${state.tiles.length} tiles · ${hasFirebase?"Live world":"Local demo"}`;}).catch(e=>{error.hidden=false;error.textContent="Connection error: "+e.message;});
let distance=32;function animate(t){const time=t*.000055;distance+=(Math.max(28,extent*1.15)-distance)*.015;camera.position.set(focusX+Math.cos(time)*distance,distance*.65+Math.sin(time*.55)*2,focusZ+Math.sin(time)*distance);camera.lookAt(focusX,.65,focusZ);camera.far=distance*4;camera.updateProjectionMatrix();scene.fog.near=distance*.9;scene.fog.far=distance*2.5;contributions.traverse(o=>{if(o.userData.spin)o.rotation.z=t*.001*o.userData.spin;});renderer.render(scene,camera);}renderer.setAnimationLoop(animate);
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
const joinUrl=new URL("./index.html",location.href).href;document.querySelector("#join-url").textContent=new URL(joinUrl).hostname;document.querySelector("#qr").src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data="+encodeURIComponent(joinUrl);
