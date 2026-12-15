import * as THREE from "https://esm.sh/three@0.180.0";
import {listenObjects,hasFirebase} from "./sync.js";
const target=document.querySelector("#world"),status=document.querySelector("#world-status"),error=document.querySelector("#error");
const scene=new THREE.Scene();scene.background=new THREE.Color("#bbd9d3");scene.fog=new THREE.Fog("#bbd9d3",32,68);
const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.1,120);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;target.append(renderer.domElement);
scene.add(new THREE.HemisphereLight("#fff8da","#75937e",2.5));const sun=new THREE.DirectionalLight("#fff1d1",2.5);sun.position.set(-9,18,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-20;sun.shadow.camera.right=20;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-20;scene.add(sun);
const material=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:1,flatShading:true});
const trunk=material("#8b765a"),leaf=[material("#5e936c"),material("#70a178"),material("#7eab82")],grass=material("#9cc18d"),rock=material("#a4aaa1");
const land=new THREE.Mesh(new THREE.CylinderGeometry(14,13.5,1.4,8),grass);land.position.y=-.75;land.receiveShadow=true;scene.add(land);
const under=new THREE.Mesh(new THREE.CylinderGeometry(13.5,12.8,1.7,8),material("#7e8f6e"));under.position.y=-2.3;scene.add(under);
function mesh(geo,mat,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);mesh(new THREE.CylinderGeometry(.14*s,.22*s,1.1*s,5),trunk,0,.55*s,0,g);const m=leaf[Math.floor(Math.abs(x*7+z*11))%3];mesh(new THREE.ConeGeometry(.8*s,1.8*s,5),m,0,1.8*s,0,g);mesh(new THREE.ConeGeometry(.64*s,1.35*s,5),m,0,2.5*s,0,g);return g;}
let seed=619;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<42;i++){const angle=random()*Math.PI*2,r=5.5+random()*7.1,x=Math.cos(angle)*r,z=Math.sin(angle)*r;if(Math.abs(x)<3&&Math.abs(z)<4)continue;tree(x,z,.65+random()*.7);}
for(let i=0;i<14;i++){const angle=random()*Math.PI*2,r=4+random()*8;const m=mesh(new THREE.DodecahedronGeometry(.22+random()*.35,0),rock,Math.cos(angle)*r,.1,Math.sin(angle)*r);m.rotation.y=random()*Math.PI;}
const contributions=new THREE.Group();scene.add(contributions);
const geometryCache=[];
function addShape(o){const g=new THREE.Group();g.position.set(Number(o.x)||0,0,Number(o.z)||0);contributions.add(g);const color=material(o.color||"#d7a477");if(o.kind==="house"){mesh(new THREE.BoxGeometry(1.25,1.05,1.1),color,0,.55,0,g);const roof=mesh(new THREE.ConeGeometry(1.08,.85,4),material("#765946"),0,1.45,0,g);roof.rotation.y=Math.PI/4;mesh(new THREE.BoxGeometry(.32,.6,.09),material("#4f5c4b"),0,.33,.57,g);}else if(o.kind==="rock"){mesh(new THREE.DodecahedronGeometry(.75,0),color,0,.45,0,g);}else{mesh(new THREE.CylinderGeometry(.14,.22,1.1,5),trunk,0,.55,0,g);mesh(new THREE.ConeGeometry(.85,1.85,5),color,0,1.9,0,g);}return g;}
let lastIds="";listenObjects(items=>{const ids=items.map(x=>x.id).sort().join("|");if(ids===lastIds)return;lastIds=ids;while(contributions.children.length)contributions.remove(contributions.children[0]);items.slice(-300).forEach(addShape);status.textContent=`${items.length} contribution${items.length===1?"":"s"} · ${hasFirebase?"Live world":"Local demo"}`;}).catch(e=>{error.hidden=false;error.textContent="Connection error: "+e.message;});
function animate(t){const time=t*.000085;camera.position.set(Math.cos(time)*26,15+Math.sin(time*.55)*2,Math.sin(time)*26);camera.lookAt(0,.65,0);renderer.render(scene,camera);}renderer.setAnimationLoop(animate);
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
const joinUrl=new URL("./index.html",location.href).href;document.querySelector("#join-url").textContent=new URL(joinUrl).hostname;document.querySelector("#qr").src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data="+encodeURIComponent(joinUrl);
