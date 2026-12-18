import { firebaseConfig } from "./firebase.js";
export const hasFirebase = !!(firebaseConfig?.apiKey && firebaseConfig?.databaseURL && firebaseConfig?.projectId && firebaseConfig?.appId);
const KEY = "somewhere_demo_world_v1";
const ROOM = "graduation";
let db, auth, api, pending;
async function setup(){if(!pending)pending=connect().catch(e=>{pending=null;throw e;});return pending; }
async function connect(){
  if(!hasFirebase)return null;
  if(db)return {db,api};
  const appMod=await import("https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js");
  const dbMod=await import("https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js");
  const authMod=await import("https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js");
  const app=appMod.initializeApp(firebaseConfig);
  auth=authMod.getAuth(app);
  await authMod.signInAnonymously(auth);
  db=dbMod.getDatabase(app);
  api=dbMod;
  return {db,api};
}
export async function addObject(object){
  const item={kind:object.kind, name:String(object.name||"Guest").slice(0,24),color:object.color||"#b4c48c",x:object.x,z:object.z,createdAt:Date.now(),detail:object.detail||'#765946',variant:object.variant||0,art:object.art||''};
  if(hasFirebase){const {db,api}=await setup();const ref=await api.push(api.ref(db,`rooms/${ROOM}/objects`),item);return ref.key;}
  else {const items=JSON.parse(localStorage.getItem(KEY)||"[]");const id=crypto.randomUUID();items.push({...item,id});localStorage.setItem(KEY,JSON.stringify(items));return id;}
}
export async function listenObjects(callback){
  if(hasFirebase){const {db,api}=await setup();return api.onValue(api.ref(db,`rooms/${ROOM}/objects`),snap=>{const val=snap.val()||{};callback(Object.entries(val).map(([id,o])=>({...o,id})));});}
  const read=()=>callback(JSON.parse(localStorage.getItem(KEY)||"[]"));
  read();window.addEventListener("storage",read);const timer=setInterval(read,1200);
  return ()=>{window.removeEventListener("storage",read);clearInterval(timer);};
}

const CHARKEY=KEY+"_characters";
export async function joinCharacter(c){
 if(hasFirebase){const {db,api}=await setup();const ref=api.ref(db,`rooms/${ROOM}/characters/${auth.currentUser.uid}`);await api.set(ref,c);}
 else{let id=localStorage.getItem(CHARKEY+"_id");if(!id){id=crypto.randomUUID();localStorage.setItem(CHARKEY+"_id",id);}const all=JSON.parse(localStorage.getItem(CHARKEY)||"{}");all[id]=c;localStorage.setItem(CHARKEY,JSON.stringify(all));}
}
export async function listenCharacters(callback){
 if(hasFirebase){const {db,api}=await setup();return api.onValue(api.ref(db,`rooms/${ROOM}/characters`),snap=>callback(Object.entries(snap.val()||{}).map(([id,c])=>({...c,id}))),e=>console.warn(e));}
 const read=()=>callback(Object.entries(JSON.parse(localStorage.getItem(CHARKEY)||"{}")).map(([id,c])=>({...c,id})));read();const timer=setInterval(read,1000);return ()=>clearInterval(timer);
}

export async function currentFolkId(){if(hasFirebase){await setup();return auth.currentUser.uid;}return localStorage.getItem(CHARKEY+"_id");}
