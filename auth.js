import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// الصق إعدادات مشروعك من Firebase Console هنا
const firebaseConfig = {
  apiKey: "AIzaSyCroDqO-gT5AdmSpiHXnKLSyIndEo33C48",
  authDomain: "vyro-learn.firebaseapp.com",
  projectId: "vyro-learn",
  appId: "1:461744153217:web:0dda3f483aff3d479aa380"
};

const $ = s => document.querySelector(s);
const dlg = $("#authDlg");
const configured = !firebaseConfig.apiKey.startsWith("PASTE");
let mode = "login", user = null, auth, db, timer;

const MSG = {
  "auth/invalid-email":"البريد الإلكتروني غير صحيح.",
  "auth/missing-password":"اكتب كلمة المرور.",
  "auth/weak-password":"كلمة المرور ضعيفة، استخدم 6 أحرف على الأقل.",
  "auth/email-already-in-use":"هذا البريد مسجّل بالفعل، سجّل الدخول.",
  "auth/invalid-credential":"البريد أو كلمة المرور غير صحيحة.",
  "auth/user-not-found":"لا يوجد حساب بهذا البريد.",
  "auth/wrong-password":"كلمة المرور غير صحيحة.",
  "auth/too-many-requests":"محاولات كثيرة، حاول لاحقًا.",
  "auth/popup-closed-by-user":"أُغلقت نافذة Google قبل إكمال الدخول.",
  "auth/unauthorized-domain":"النطاق غير مضاف في Authorized domains داخل Firebase.",
  "auth/network-request-failed":"تعذّر الاتصال بالإنترنت."
};
const err = e => $("#authErr").textContent = MSG[e.code] || "حدث خطأ، حاول مرة أخرى.";

function setMode(m){
  mode = m;
  $("#authTitle").textContent = m==="login" ? "تسجيل الدخول" : "إنشاء حساب";
  $("#authSubmit").textContent = m==="login" ? "دخول" : "إنشاء الحساب";
  $("#swTxt").textContent = m==="login" ? "ليس لديك حساب؟" : "لديك حساب بالفعل؟";
  $("#swBtn").textContent = m==="login" ? "إنشاء حساب" : "تسجيل الدخول";
  $("#pass").autocomplete = m==="login" ? "current-password" : "new-password";
  $("#authErr").textContent = "";
}

function renderUser(){
  const box = $("#userBox");
  if(user){
    const name = user.displayName || user.email;
    box.innerHTML = '<span title="'+name.replace(/"/g,"")+'"></span><span class="sync" id="syncTxt">✓ محفوظ</span><button class="tbtn" id="logoutBtn" type="button">خروج</button>';
    box.firstChild.textContent = name;
    $("#logoutBtn").addEventListener("click", () => signOut(auth));
  } else {
    box.innerHTML = '<button class="tbtn" id="loginBtn" type="button">👤 تسجيل الدخول</button>';
    $("#loginBtn").addEventListener("click", openDlg);
  }
}

function openDlg(){
  if(!configured){ alert("نظام الحساب غير مفعّل بعد. أضف إعدادات Firebase داخل الملف (firebaseConfig)."); return; }
  setMode("login"); dlg.showModal();
}

async function save(){
  if(!user) return;
  const t = $("#syncTxt"); if(t) t.textContent = "… جارٍ الحفظ";
  try{
    const d = VYRO.get();
    await setDoc(doc(db,"users",user.uid), {done:d.done, favs:d.favs, updated:Date.now()});
    if(t) t.textContent = "✓ محفوظ";
  }catch(e){ if(t) t.textContent = "⚠ تعذّر الحفظ"; }
}

async function loadAndMerge(){
  try{
    const snap = await getDoc(doc(db,"users",user.uid));
    const local = VYRO.get();
    const cloud = snap.exists() ? snap.data() : {done:[],favs:[]};
    const done = [...new Set([...(cloud.done||[]), ...local.done])];
    const favs = [...new Set([...(cloud.favs||[]), ...local.favs])];
    VYRO.set(done, favs);
    await save();
  }catch(e){ const t=$("#syncTxt"); if(t) t.textContent="⚠ تعذّر التحميل"; }
}

if(configured){
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app); auth.languageCode = "ar";
  db = getFirestore(app);
  VYRO.onChange = () => { clearTimeout(timer); timer = setTimeout(save, 700); };
  onAuthStateChanged(auth, async u => {
    user = u; renderUser();
    if(u){ if(dlg.open) dlg.close(); await loadAndMerge(); }
  });
}

$("#loginBtn").addEventListener("click", openDlg);
$("#authClose").addEventListener("click", () => dlg.close());
$("#swBtn").addEventListener("click", () => setMode(mode==="login" ? "signup" : "login"));

$("#authForm").addEventListener("submit", async e => {
  e.preventDefault(); $("#authErr").textContent = "";
  const em = $("#email").value.trim(), pw = $("#pass").value;
  try{
    mode==="login" ? await signInWithEmailAndPassword(auth,em,pw) : await createUserWithEmailAndPassword(auth,em,pw);
  }catch(x){ err(x); }
});
$("#googleBtn").addEventListener("click", async () => {
  $("#authErr").textContent = "";
  try{ await signInWithPopup(auth, new GoogleAuthProvider()); }catch(x){ err(x); }
});
$("#forgot").addEventListener("click", async () => {
  const em = $("#email").value.trim();
  if(!em){ $("#authErr").textContent = "اكتب بريدك أولًا ثم اضغط نسيت كلمة المرور."; return; }
  try{ await sendPasswordResetEmail(auth, em); $("#authErr").style.color="#10b981"; $("#authErr").textContent="أرسلنا رابط إعادة التعيين إلى بريدك."; }
  catch(x){ $("#authErr").style.color=""; err(x); }
});
