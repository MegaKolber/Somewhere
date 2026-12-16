import {derive,opportunities,catalog} from "./terrain.js";
import {addObject,hasFirebase,listenObjects,joinCharacter} from "./sync.js";
const colors=["#e8b679","#8cba9a","#92a9cb","#d6a4ae","#b9a4d1","#d3c98b"];
let selected=colors[0],joined=false;
const swatches=document.querySelector("#swatches");
colors.forEach(color=>{const b=document.createElement("button");b.className="swatch"+(color===selected?" active":"");b.style.background=color;b.type="button";b.setAttribute("aria-label",`Choose color ${color}`);b.onclick=()=>{selected=color;[...swatches.children].forEach(c=>c.classList.toggle("active",c===b));};swatches.append(b);});
document.querySelector("#join").onclick=async()=>{const name=document.querySelector("#name").value.trim();if(!name){document.querySelector("#status").textContent="Please enter a name first.";return;}const btn=document.querySelector("#join");btn.disabled=true;try{await joinCharacter({name:name.slice(0,24),color:selected,skin:document.querySelector("#skin").value,height:Number(document.querySelector("#height").value),hat:document.querySelector("#hat").value,accessory:document.querySelector("#accessory").value});}catch(e){document.querySelector("#status").textContent="Could not join: "+e.message;return;}finally{btn.disabled=false;}joined=true;localStorage.setItem("somewhere_name",name);localStorage.setItem("somewhere_color",selected);document.querySelector("#actions").hidden=false;document.querySelector("#join").textContent="Update your character";document.querySelector("#status").textContent=hasFirebase?"Connected mode — choose something to contribute.":"Demo mode — changes only sync between tabs on this device until Firebase is configured.";};
document.querySelector("#name").value=localStorage.getItem("somewhere_name")||"";
let state=null,busy=false;
const grid=document.querySelector(".action-grid"),feedback=document.querySelector("#feedback");
function render(){grid.replaceChildren();if(!state)return;for(const kind of opportunities(state)){const b=document.createElement("button");b.textContent=catalog[kind].label;b.disabled=busy;b.onclick=async()=>{if(!joined||busy)return;busy=true;render();feedback.textContent="Adding your contribution…";try{await addObject({kind,name:document.querySelector("#name").value.trim(),color:selected,x:0,z:0});feedback.textContent="Contribution submitted!";}catch(e){feedback.textContent="Connection failed: "+e.message;}finally{busy=false;render();}};grid.append(b);}}
grid.textContent="Connecting…";
listenObjects(items=>{state=derive(items);render();}).catch(e=>feedback.textContent=e.message);
