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
