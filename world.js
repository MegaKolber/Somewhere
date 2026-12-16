import * as THREE from "https://esm.sh/three@0.180.0";
import {listenObjects,hasFirebase} from "./sync.js";
const target=document.querySelector("#world"),status=document.querySelector("#world-status"),error=document.querySelector("#error");
const scene=new THREE.Scene();scene.background=new THREE.Color("#bbd9d3");scene.fog=new THREE.Fog("#bbd9d3",32,68);
const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.1,220);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;target.append(renderer.domElement);
scene.add(new THREE.HemisphereLight("#fff8da","#75937e",2.5));const sun=new THREE.DirectionalLight("#fff1d1",2.5);sun.position.set(-9,18,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-20;sun.shadow.camera.right=20;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-20;scene.add(sun);
const material=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:1,flatShading:true});
const trunk=material("#8b765a"),leaf=[material("#5e936c"),material("#70a178"),material("#7eab82")],grass=material("#9cc18d"),rock=material("#a4aaa1");
// Deterministic terrain: expansion reveals more of the same continuous world.
const WORLD_SEED=619;
function hash(x,z){let n=Math.imul(x,374761393)^Math.imul(z,668265263)^WORLD_SEED;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
function riverX(z){return 13+Math.sin(z*.13+WORLD_SEED)*4+Math.sin(z*.045)*3;}
function riverDistance(x,z){return Math.abs(x-riverX(z));}
function height(x,z){const hills=.65*Math.sin(x*.17+1)*Math.cos(z*.15)+.45*Math.sin(z*.24+x*.08);const mountain=7*Math.exp(-((x+19)**2+(z-15)**2)/110);const valley=Math.min(1,riverDistance(x,z)/3);return (hills+mountain+.7)*valley-.65*(1-valley);}
function mesh(geo,mat,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
const terrain=new THREE.Group();scene.add(terrain);
const vegetation=new THREE.Group();scene.add(vegetation);
const waterMat=new THREE.MeshStandardMaterial({color:"#68b3c2",roughness:.45,metalness:.08,side:THREE.DoubleSide});
const groundMat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,side:THREE.DoubleSide});
const trunkGeo=new THREE.CylinderGeometry(.14,.22,1.1,5),leafGeo=new THREE.ConeGeometry(.8,1.8,5),topGeo=new THREE.ConeGeometry(.64,1.35,5),rockGeo=new THREE.DodecahedronGeometry(.4,0);
function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,height(x,z),z);g.scale.setScalar(s);vegetation.add(g);mesh(trunkGeo,trunk,0,.55,0,g);const m=leaf[Math.floor(hash(Math.floor(x*10),Math.floor(z*10))*3)];mesh(leafGeo,m,0,1.8,0,g);mesh(topGeo,m,0,2.5,0,g);}
const chunks=new Set(),CHUNK=10;let extent=1;
function chunk(cx,cz){const key=cx+","+cz;if(chunks.has(key))return;chunks.add(key);const x0=cx*CHUNK-5,z0=cz*CHUNK-5;const positions=[],colors=[];const c=new THREE.Color();
function vertex(x,z,col){positions.push(x,height(x,z),z);colors.push(col.r,col.g,col.b);}
for(let i=0;i<CHUNK;i++)for(let j=0;j<CHUNK;j++){const x=x0+i,z=z0+j,h=height(x+.5,z+.5);c.set(h>3.7?"#a1aaa0":riverDistance(x+.5,z+.5)<2.5?"#c2b994":"#91b37d");c.multiplyScalar(.91+hash(x,z)*.15);vertex(x,z,c);vertex(x,z+1,c);vertex(x+1,z,c);vertex(x+1,z,c);vertex(x,z+1,c);vertex(x+1,z+1,c);}
const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();const ground=new THREE.Mesh(geo,groundMat);ground.receiveShadow=true;terrain.add(ground);
const wp=[];for(let j=0;j<CHUNK;j++){const z=z0+j;const l=Math.max(x0,riverX(z)-1.35),r=Math.min(x0+CHUNK,riverX(z)+1.35),l2=Math.max(x0,riverX(z+1)-1.35),r2=Math.min(x0+CHUNK,riverX(z+1)+1.35);if(l<r&&l2<r2)wp.push(l,-.18,z,l2,-.18,z+1,r,-.18,z,r,-.18,z,l2,-.18,z+1,r2,-.18,z+1);}
if(wp.length){const wg=new THREE.BufferGeometry();wg.setAttribute("position",new THREE.Float32BufferAttribute(wp,3));wg.computeVertexNormals();terrain.add(new THREE.Mesh(wg,waterMat));}
for(let i=0;i<5;i++){const x=x0+hash(cx*17+i,cz*23+1)*CHUNK,z=z0+hash(cx*17+i,cz*23+2)*CHUNK;if(Math.hypot(x,z)<12||riverDistance(x,z)<3||height(x,z)>4.4)continue;tree(x,z,.65+hash(cx*17+i,cz*23+3)*.85);}
if(hash(cx,cz)>.55){const x=x0+3,z=z0+7;if(riverDistance(x,z)>3&&Math.hypot(x,z)>12)mesh(rockGeo,rock,x,height(x,z)+.15,z,vegetation);}
}
function reveal(level){extent=level;for(let x=-level;x<=level;x++)for(let z=-level;z<=level;z++)chunk(x,z);}
reveal(1);
const contributions=new THREE.Group();scene.add(contributions);
const geometryCache=[];
function addShape(o){const g=new THREE.Group();const x=Number(o.x)||0,z=Number(o.z)||0;g.position.set(x,height(x,z),z);contributions.add(g);const color=material(o.color||"#d7a477");if(o.kind==="house"){mesh(new THREE.BoxGeometry(1.25,1.05,1.1),color,0,.55,0,g);const roof=mesh(new THREE.ConeGeometry(1.08,.85,4),material("#765946"),0,1.45,0,g);roof.rotation.y=Math.PI/4;mesh(new THREE.BoxGeometry(.32,.6,.09),material("#4f5c4b"),0,.33,.57,g);}else if(o.kind==="rock"){mesh(new THREE.DodecahedronGeometry(.75,0),color,0,.45,0,g);}else{mesh(new THREE.CylinderGeometry(.14,.22,1.1,5),trunk,0,.55,0,g);mesh(new THREE.ConeGeometry(.85,1.85,5),color,0,1.9,0,g);}return g;}
let lastIds=null;listenObjects(items=>{const ids=items.map(x=>x.id).sort().join("|");if(ids===lastIds)return;lastIds=ids;reveal(Math.min(3,1+Math.floor(items.length/8)));while(contributions.children.length)contributions.remove(contributions.children[0]);items.slice(-300).forEach(addShape);status.textContent=`${items.length} contribution${items.length===1?"":"s"} · Region ${extent} · ${hasFirebase?"Live world":"Local demo"}`;}).catch(e=>{error.hidden=false;error.textContent="Connection error: "+e.message;});
let distance=32;function animate(t){const time=t*.000055;distance+=(22+extent*10-distance)*.015;camera.position.set(Math.cos(time)*distance,distance*.65+Math.sin(time*.55)*2,Math.sin(time)*distance);camera.lookAt(0,.65,0);scene.fog.near=distance*.9;scene.fog.far=distance*2.5;renderer.render(scene,camera);}renderer.setAnimationLoop(animate);
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
const joinUrl=new URL("./index.html",location.href).href;document.querySelector("#join-url").textContent=new URL(joinUrl).hostname;document.querySelector("#qr").src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data="+encodeURIComponent(joinUrl);
