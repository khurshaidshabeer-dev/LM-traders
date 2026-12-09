import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, query, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";
const $=id=>document.getElementById(id), loginPanel=$("loginPanel"), dashboard=$("dashboard");
const configured=firebaseConfig.apiKey!=="PASTE_FIREBASE_API_KEY"&&firebaseConfig.projectId!=="YOUR_PROJECT_ID";
let app,auth,db,storage,items=[],editing=null;
const msg=(id,s)=>$(id).textContent=s;
if(!configured()){msg("loginMessage","Setup required: complete firebase-config.js and deploy Firestore and Storage rules.")}
else{
 app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);storage=getStorage(app);
 $("loginForm").addEventListener("submit",async e=>{e.preventDefault();msg("loginMessage","Signing in…");try{await signInWithEmailAndPassword(auth,$("email").value,$("password").value);msg("loginMessage","Signed in.");}catch(err){msg("loginMessage",err.message);}});
 $("logoutBtn").addEventListener("click",()=>signOut(auth));
 onAuthStateChanged(auth,user=>{
  loginPanel.hidden=!!user;dashboard.hidden=!user;
  if(user){$("signedInAs").textContent="Signed in as "+user.email+" · UID: "+user.uid;listen();}
 });
 $("productForm").addEventListener("submit",saveProduct);
 $("cancelEdit").addEventListener("click",resetForm);
}
function listen(){onSnapshot(query(collection(db,"products"),orderBy("createdAt","desc")),snap=>{items=snap.docs.map(d=>({id:d.id,...d.data()}));renderInventory();},e=>msg("formMessage","Inventory error: "+e.message));}
async function upload(file,folder){if(!file)return "";const clean=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const path=`${folder}/${Date.now()}_${clean}`;const r=ref(storage,path);await uploadBytes(r,file);return await getDownloadURL(r);}
async function saveProduct(e){
 e.preventDefault();const btn=$("saveBtn");btn.disabled=true;msg("formMessage","Saving product and uploading selected media…");
 try{
  const old=items.find(x=>x.id===editing)||{};
  const imageFile=$("pImage").files[0],videoFile=$("pVideo").files[0];
  const imageUrl=imageFile?await upload(imageFile,"product-images"):(old.imageUrl||"");
  const videoUrl=videoFile?await upload(videoFile,"product-videos"):(old.videoUrl||"");
  const data={name:$("pName").value.trim(),category:$("pCategory").value,brand:$("pBrand").value.trim(),price:Number($("pPrice").value),quantity:Number($("pQuantity").value),description:$("pDescription").value.trim(),imageUrl,videoUrl,updatedAt:serverTimestamp()};
  if(editing){await updateDoc(doc(db,"products",editing),data);msg("formMessage","Product updated.");}
  else{data.createdAt=serverTimestamp();await addDoc(collection(db,"products"),data);msg("formMessage","Product added and published.");}
  resetForm();
 }catch(err){msg("formMessage","Could not save. Check admin UID in Firestore rules and Storage rules. "+err.message);}
 finally{btn.disabled=false;}
}
function resetForm(){editing=null;$("productForm").reset();$("productId").value="";$("pQuantity").value=1;$("saveBtn").textContent="Add product";}
function renderInventory(){
 const root=$("inventory");root.innerHTML="";
 if(!items.length){root.textContent="No products added yet.";return;}
 items.forEach(p=>{const row=document.createElement("div");row.className="inventory-row";const info=document.createElement("div");const b=document.createElement("b");b.textContent=p.name;const sm=document.createElement("small");sm.textContent=`${p.category} · Rs. ${Number(p.price||0).toLocaleString("en-PK")} · Quantity: ${p.quantity||0}`;info.append(b,sm);const actions=document.createElement("div");actions.className="inventory-actions";const edit=document.createElement("button");edit.textContent="Edit";edit.onclick=()=>editItem(p.id);const del=document.createElement("button");del.textContent="Delete";del.className="delete";del.onclick=()=>removeItem(p.id);actions.append(edit,del);row.append(info,actions);root.append(row);});
}
function editItem(id){const p=items.find(x=>x.id===id);if(!p)return;editing=id;$("pName").value=p.name||"";$("pCategory").value=p.category||"Other";$("pBrand").value=p.brand||"";$("pPrice").value=p.price||0;$("pQuantity").value=p.quantity||0;$("pDescription").value=p.description||"";$("saveBtn").textContent="Save changes";$("productForm").scrollIntoView({behavior:"smooth"});msg("formMessage","Editing product. Choose a new image/video only if you want to replace it.");}
async function removeItem(id){if(!confirm("Delete this product from the public store?"))return;try{await deleteDoc(doc(db,"products",id));msg("formMessage","Product deleted.");}catch(e){msg("formMessage","Delete failed: "+e.message);}}
