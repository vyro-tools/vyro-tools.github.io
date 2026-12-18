const LS = "vyro_learn_done";
let done = new Set(JSON.parse(localStorage.getItem(LS) || "[]"));
let state = {goal:"all", level:"all", q:"", sort:"default"};
const FV = "vyro_learn_fav";
let favs = new Set(JSON.parse(localStorage.getItem(FV) || "[]"));
function notify(){ if(window.VYRO && typeof VYRO.onChange==="function") VYRO.onChange(); }
window.VYRO = {
  onChange:null,
  get:()=>({done:[...done], favs:[...favs]}),
  set:(d,f)=>{ done=new Set(d); favs=new Set(f);
    localStorage.setItem(LS, JSON.stringify([...done])); localStorage.setItem(FV, JSON.stringify([...favs])); render(); }
};
const LVL = {1:"مبتدئ",2:"متوسط",3:"متقدم"};

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&"+"amp;","<":"&"+"lt;",">":"&"+"gt;",'"':"&"+"quot;","'":"&"+"#39;"}[c]));

function renderGoals(){
  $("#goals").innerHTML = GOALS.map(g =>
    `<div class="goal ${state.goal===g.id?"active":""}" data-g="${g.id}" role="button" tabindex="0">
      <div class="ic">${g.ic}</div><h3>${esc(g.t)}</h3><p>${esc(g.d)}</p></div>`).join("");
}

function render(){
  const q = state.q.trim().toLowerCase();
  let list = COURSES.filter(c =>
    (state.goal==="all" || c.goals.includes(state.goal)) &&
    (state.level==="all" || (state.level==="fav" ? favs.has(c.t) : c.lvl===+state.level)) &&
    (!q || (c.t+" "+c.by+" "+c.d).toLowerCase().includes(q))
  );
  if(state.sort==="lvl") list.sort((a,b)=>a.lvl-b.lvl);
  if(state.sort==="az") list.sort((a,b)=>a.t.localeCompare(b.t));
  $("#resTitle").textContent = (GOALS.find(g=>g.id===state.goal)||{}).t + " — " + list.length + " مورد";
  $("#grid").innerHTML = list.map(c => {
    return `<div class="card ${done.has(c.t)?"done":""}">
      <button class="fav ${favs.has(c.t)?"on":""}" data-f="${esc(c.t)}" type="button" aria-label="إضافة للمفضلة">${favs.has(c.t)?"★":"☆"}</button>
      <h3>${esc(c.t)}</h3>
      <div class="by">${esc(c.by)}</div>
      <p>${esc(c.d)}</p>
      <div class="tags">
        <span class="tag lvl${c.lvl}">${LVL[c.lvl]}</span>
        <span class="tag">${esc(c.hrs)}</span>
        <span class="tag ${c.cost?"":"free"}">${esc(c.cost||"مجاني")}</span>
      </div>
      <a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">ابدأ التعلّم</a>
      <div class="prog"><label><input type="checkbox" data-t="${esc(c.t)}" ${done.has(c.t)?"checked":""}> أنهيته</label></div>
    </div>`;
  }).join("");
  const n=done.size, tot=COURSES.length, pc=Math.round(n/tot*100);
  $("#pTxt").textContent="تقدّمك: أنهيت "+n+" من "+tot+" ("+pc+"%)";
  $("#pFill").style.width=pc+"%";
  $("#empty").style.display = list.length ? "none" : "block";
}

document.addEventListener("click", e => {
  const fb = e.target.closest(".fav");
  if(fb){ const t=fb.dataset.f; favs.has(t)?favs.delete(t):favs.add(t); localStorage.setItem(FV, JSON.stringify([...favs])); notify(); render(); return; }
  const g = e.target.closest(".goal");
  if(g){ state.goal = g.dataset.g; renderGoals(); render(); }
  const ch = e.target.closest(".chip");
  if(ch){
    document.querySelectorAll(".chip").forEach(x=>x.classList.remove("active"));
    ch.classList.add("active"); state.level = ch.dataset.level; render();
  }
});
document.addEventListener("change", e => {
  if(e.target.matches("input[type=checkbox][data-t]")){
    const t = e.target.dataset.t;
    e.target.checked ? done.add(t) : done.delete(t);
    localStorage.setItem(LS, JSON.stringify([...done]));
    notify(); render();
  }
});
$("#sort").addEventListener("change", e => { state.sort = e.target.value; render(); });
$("#reset").addEventListener("click", () => { if(confirm("هل تريد مسح تقدّمك؟")){ done.clear(); localStorage.removeItem(LS); notify(); render(); } });
const topBtn=$("#topBtn");
addEventListener("scroll",()=>{topBtn.style.display=scrollY>400?"block":"none"});
topBtn.addEventListener("click",()=>scrollTo({top:0,behavior:"smooth"}));
document.addEventListener("keydown",e=>{const g=e.target.closest&&e.target.closest(".goal");if(g&&(e.key==="Enter"||e.key===" ")){e.preventDefault();g.click()}});
$("#search").addEventListener("input", e => { state.q = e.target.value; render(); });

function applyTheme(t){document.documentElement.setAttribute("data-theme",t);localStorage.setItem("vyro_theme",t);$("#themeBtn").textContent=t==="dark"?"☀️ فاتح":"🌙 داكن"}
$("#themeBtn").addEventListener("click",()=>applyTheme(document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark"));
applyTheme(document.documentElement.getAttribute("data-theme"));
$("#yr").textContent = new Date().getFullYear();
$("#upd").textContent = "ديسمبر 2026";
renderGoals(); render();
