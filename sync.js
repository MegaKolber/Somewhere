import { firebaseConfig } from "./firebase.js";
export const hasFirebase = !!(firebaseConfig?.apiKey && firebaseConfig?.databaseURL && firebaseConfig?.projectId && firebaseConfig?.appId);
const KEY = "somewhere_demo_world_v1";
const ROOM = "graduation";
let db, auth, api;
async function setup(){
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
  const item={kind:object.kind, name:String(object.name||"Guest").slice(0,24),color:object.color||"#b4c48c",x:object.x,z:object.z,createdAt:Date.now()};
  if(hasFirebase){const {db,api}=await setup();await api.push(api.ref(db,`rooms/${ROOM}/objects`),item);}
  else {const items=JSON.parse(localStorage.getItem(KEY)||"[]");items.push({...item,id:crypto.randomUUID()});localStorage.setItem(KEY,JSON.stringify(items));}
}
export async function listenObjects(callback){
  if(hasFirebase){const {db,api}=await setup();return api.onValue(api.ref(db,`rooms/${ROOM}/objects`),snap=>{const val=snap.val()||{};callback(Object.entries(val).map(([id,o])=>({...o,id})));});}
  const read=()=>callback(JSON.parse(localStorage.getItem(KEY)||"[]"));
  read();window.addEventListener("storage",read);const timer=setInterval(read,1200);
  return ()=>{window.removeEventListener("storage",read);clearInterval(timer);};
}
