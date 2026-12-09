# LM-traders
Mobile phone accessories and parts / all over pakistan.
.admin-body{background:#f5f9fc;min-height:100vh}.admin-wrap{max-width:1000px;margin:55px auto;padding:0 20px 70px}.admin-title h1{font-size:38px;margin:10px 0}.admin-title p,.form-note{color:#718396;font-size:12px;line-height:1.6}.admin-panel{background:white;border:1px solid #e2ebf2;border-radius:16px;padding:26px;margin-top:25px;box-shadow:0 12px 35px #123c6010}.admin-panel h2{color:#102b46;margin-top:0}.admin-panel label{display:flex;flex-direction:column;gap:7px;font-size:11px;font-weight:700;color:#526b80}.admin-panel input,.admin-panel select,.admin-panel textarea{border:1px solid #dce7ef;border-radius:8px;padding:12px;font:inherit;font-size:12px;color:#19354d;background:#fff;width:100%}.admin-panel form#loginForm{max-width:420px;display:grid;gap:14px}.product-form{display:grid;grid-template-columns:1fr 1fr;gap:14px}.product-form label:nth-child(7),.product-form label:nth-child(8),.product-form label:nth-child(9),.form-actions,.product-form .form-note{grid-column:1/-1}.form-actions{display:flex;gap:10px}.dash-top{display:flex;justify-content:space-between;align-items:start}.inventory-heading{margin-top:32px;color:#102b46}.inventory-list{display:grid;gap:9px}.inventory-row{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:13px;border:1px solid #e5edf3;border-radius:10px;background:#fbfdff}.inventory-row b{font-size:12px}.inventory-row small{display:block;color:#74889a;font-size:10px;margin-top:4px}.inventory-actions{display:flex;gap:7px}.inventory-actions button{border:1px solid #d8e5ef;background:white;border-radius:7px;padding:8px 10px;font-size:10px;cursor:pointer;color:#1a5f96}.inventory-actions .delete{color:#bd4141}@media(max-width:650px){.product-form{grid-template-columns:1fr}.product-form label,.product-form .form-actions,.product-form .form-note{grid-column:1}.admin-wrap{margin-top:30px}.inventory-row{align-items:flex-start;flex-direction:column}.dash-top{gap:10px}}
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin | Luxury Mobile Shop</title><link rel="stylesheet" href="style.css"><link rel="stylesheet" href="admin.css"></head>
<body class="admin-body"><header class="site-header"><a class="brand" href="index.html"><span class="brand-mark">L</span><span><b>LUXURY</b><small>MOBILE SHOP</small></span></a><a class="btn light" href="index.html">View public store</a></header>
<main class="admin-wrap"><div class="admin-title"><span class="eyebrow">PRIVATE STORE MANAGEMENT</span><h1>Admin dashboard</h1><p>Sign in to manage products and stock. Only the administrator UID allowed in Firestore rules can make changes.</p></div>
<section class="admin-panel" id="loginPanel"><h2>Admin login</h2><form id="loginForm"><label>Email<input id="email" type="email" required autocomplete="username"></label><label>Password<input id="password" type="password" required autocomplete="current-password"></label><button class="btn primary" type="submit">Sign in</button><p class="form-note" id="loginMessage">Create the admin account in Firebase Authentication first. Public visitors cannot create accounts here.</p></form></section>
<section class="admin-panel" id="dashboard" hidden><div class="dash-top"><div><h2>Manage products</h2><p id="signedInAs" class="form-note"></p></div><button id="logoutBtn" class="btn light">Sign out</button></div>
<form id="productForm" class="product-form"><input type="hidden" id="productId"><label>Product name *<input id="pName" required maxlength="90" placeholder="e.g. 20W USB-C Charger"></label><label>Category *<select id="pCategory" required><option>Accessories</option><option>Repair Parts</option><option>Repair Tools</option><option>Phones</option><option>Other</option></select></label><label>Brand / model<input id="pBrand" maxlength="80" placeholder="Brand or compatible model"></label><label>Price (PKR) *<input id="pPrice" type="number" min="0" step="1" required></label><label>Quantity *<input id="pQuantity" type="number" min="0" step="1" required value="1"></label><label>Description<textarea id="pDescription" rows="3" maxlength="500" placeholder="Product details"></textarea></label><label>Product image<input id="pImage" type="file" accept="image/*"></label><label>Optional product video<input id="pVideo" type="file" accept="video/*"></label><div class="form-actions"><button class="btn primary" type="submit" id="saveBtn">Add product</button><button class="btn light" type="button" id="cancelEdit">Clear form</button></div><p class="form-note" id="formMessage">Images and videos are uploaded to Firebase Storage. Keep video files short to save bandwidth.</p></form>
<h3 class="inventory-heading">Current inventory</h3><div id="inventory" class="inventory-list"></div></section>
</main><script type="module" src="admin.js"></script></body></html>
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
// Paste your Firebase WEB APP configuration here.
// Never put a Firebase service-account key or private admin credential in this file.
export const firebaseConfig = {
  apiKey: "PASTE_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "PASTE_MESSAGING_SENDER_ID",
  appId: "PASTE_FIREBASE_APP_ID"
};
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null
        && request.auth.uid == "PASTE_ADMIN_USER_UID_HERE";
    }
    match /products/{productId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }
  }
}
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    function isAdmin() {
      return request.auth != null
        && request.auth.uid == "PASTE_ADMIN_USER_UID_HERE";
    }
    match /product-images/{fileName} {
      allow read: if true;
      allow write: if isAdmin() && request.resource.size < 8 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
    }
    match /product-videos/{fileName} {
      allow read: if true;
      allow write: if isAdmin() && request.resource.size < 30 * 1024 * 1024
        && request.resource.contentType.matches('video/.*');
    }
  }
}
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, query, orderBy, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

const grid = document.getElementById("productGrid");
const empty = document.getElementById("emptyState");
const search = document.getElementById("searchInput");
const category = document.getElementById("categoryFilter");
const availability = document.getElementById("availabilityFilter");
const count = document.getElementById("stockCount");
document.getElementById("year").textContent = new Date().getFullYear();
let products = [];

function configured(){return firebaseConfig.apiKey !== "PASTE_FIREBASE_API_KEY" && firebaseConfig.projectId !== "YOUR_PROJECT_ID";}
function money(v){return "Rs. " + Number(v||0).toLocaleString("en-PK");}
function safe(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
  const term=search.value.trim().toLowerCase();
  const cat=category.value, stock=availability.value;
  const shown=products.filter(p=>{
    const hay=[p.name,p.brand,p.model,p.description,p.category].join(" ").toLowerCase();
    const inStock=Number(p.quantity||0)>0;
    return (!term||hay.includes(term))&&(!cat||p.category===cat)&&(!stock||(stock==="in"?inStock:!inStock));
  });
  count.textContent=`${shown.length} product${shown.length===1?"":"s"} found`;
  grid.innerHTML="";
  empty.hidden=shown.length!==0;
  if(!shown.length)return;
  for(const p of shown){
    const card=document.createElement("article");card.className="product-card";
    const media=p.imageUrl?`<img src="${safe(p.imageUrl)}" alt="${safe(p.name)}" loading="lazy">`:`<div class="product-placeholder">▯</div>`;
    const status=Number(p.quantity||0)>0?`<span class="stock-pill">In stock · ${Number(p.quantity)}</span>`:`<span class="stock-pill out">Out of stock</span>`;
    const message=encodeURIComponent(`Hello Luxury Mobile Shop, I want to order:\n${p.name}\nPrice: ${money(p.price)}\nPlease confirm availability.`);
    card.innerHTML=`<div class="product-media">${media}</div><div class="product-info"><span class="product-category">${safe(p.category||"Other")}</span><h3>${safe(p.name)}</h3><div class="product-desc">${safe(p.description||p.brand||"Contact us for details.")}</div><div class="product-bottom"><span class="price">${money(p.price)}</span>${status}</div><a class="order-btn" href="https://wa.me/923716686383?text=${message}" target="_blank" rel="noopener">Order on WhatsApp</a></div>`;
    grid.appendChild(card);
  }
}
[search,category,availability].forEach(el=>el.addEventListener("input",render));
document.querySelectorAll(".category-tile").forEach(btn=>btn.addEventListener("click",()=>{category.value=btn.dataset.category;document.getElementById("shop").scrollIntoView({behavior:"smooth"});render();}));
if(!configured()){
  grid.innerHTML='<div class="loading">Store setup is not finished yet. Add your Firebase project settings in <b>firebase-config.js</b> and publish again.</div>';
}else{
  try{
    const app=initializeApp(firebaseConfig);const db=getFirestore(app);getStorage(app);
    onSnapshot(query(collection(db,"products"),orderBy("createdAt","desc")),snap=>{
      products=snap.docs.map(d=>({id:d.id,...d.data()}));render();
    },err=>{grid.innerHTML=`<div class="loading">Could not load products. Check Firebase setup and Firestore rules. (${safe(err.message)})</div>`;});
  }catch(e){grid.innerHTML=`<div class="loading">Firebase setup error: ${safe(e.message)}</div>`;}
}
