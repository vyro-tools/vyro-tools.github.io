/* VYRO compare page: reads every tool and category from the directory (Supabase). Replaces the old hard-coded list. */
(function () {
  "use strict";
  var SUPA = "https://znysymqmjxpmcxfqpmqp.supabase.co", KEY = "sb_publishable_3-UXEREhL_p90z6FOmUCig_vRpSpCyr";
  var CK = "vyro_tools_cache_v1", SHOW = 8, MAXPICK = 3;
  var CAT = {
    "Video": "الفيديو", "Image & Design": "الصور والتصميم", "Audio & Voice": "الصوت والكلام", "Voice": "الصوت",
    "Chat & Research": "الدردشة والبحث", "Research": "البحث", "Writing": "الكتابة",
    "Editing & Productivity": "التحرير والإنتاجية", "Productivity": "الإنتاجية", "Coding": "البرمجة",
    "Education & Study": "التعليم والمذاكرة", "Marketing & Social Media": "التسويق والسوشيال ميديا",
    "Business & Support": "الأعمال وخدمة العملاء", "Data & Spreadsheets": "البيانات والجداول",
    "Automation & Agents": "الأتمتة والوكلاء الذكية", "Translation & Languages": "الترجمة واللغات",
    "Careers & Resumes": "الوظائف والسيرة الذاتية", "Other": "أخرى"
  };
  var SA = { free: "مجاني", freemium: "مجاني بحدود / مدفوع", paid: "مدفوع", trial: "تجربة مجانية", unverified: "غير مؤكد" };
  var BASE = { free: 100, freemium: 90, trial: 70, paid: 60, unverified: 50 };
  var $ = function (id) { return document.getElementById(id); };
  var tools = [], picked = [], shown = SHOW, last = null, pending = false;

  function lbl(c) { return CAT[c] || c; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function lsGet() { try { var v = JSON.parse(localStorage.getItem(CK)); return Array.isArray(v) ? v : null; } catch (e) { return null; } }
  function lsSet(v) { try { localStorage.setItem(CK, JSON.stringify(v)); } catch (e) {} }
  function safe(u) { return /^https?:\/\//i.test(u) ? u : "#"; }
  function byUrl(u) { for (var i = 0; i < tools.length; i++) if (tools[i].url === u) return tools[i]; return null; }

  function addStyle() {
    var s = el("style");
    s.textContent = "#vcmp{margin:18px 0}#vcmp h3{margin:0 0 10px;font-size:18px}.vtw{overflow-x:auto}.vtbl{width:100%;border-collapse:collapse;min-width:520px}" +
      ".vtbl th,.vtbl td{border:1px solid #29375e;padding:10px;text-align:right;vertical-align:top;font-size:14px;line-height:1.6}" +
      ".vtbl th{background:#111a35;color:#aab4d1;white-space:nowrap}.vtbl a{color:#19c7e9}.vpick{display:flex;align-items:center;gap:8px;margin:10px 0;color:#c6cfea;font-size:14px}" +
      ".vnote{color:#8d9bb9;font-size:13px;margin:8px 0;line-height:1.6}.vmore{display:block;margin:16px auto 0;background:#1a2b53;color:#fff;border:1px solid #304777;border-radius:14px;padding:12px 24px;font-size:15px;cursor:pointer}";
    document.head.appendChild(s);
  }

  function fill() {
    var sel = $("goal"); if (!sel) return;
    var prev = sel.value, cnt = {};
    tools.forEach(function (t) { if (t.category) cnt[t.category] = (cnt[t.category] || 0) + 1; });
    var cats = Object.keys(cnt).sort(function (a, b) { return lbl(a).localeCompare(lbl(b), "ar"); });
    if (!cats.length) return;
    sel.textContent = "";
    cats.forEach(function (c) { var o = el("option", "", lbl(c) + " (" + cnt[c] + ")"); o.value = c; sel.appendChild(o); });
    if (cnt[prev]) sel.value = prev;
  }

  function why(t) {
    var r = ["من قسم «" + lbl(t.category) + "»"];
    if (t.status === "free") r.push("مجانية");
    else if (t.status === "freemium") r.push("فيها خطة مجانية بحدود");
    else if (t.status === "trial") r.push("فيها تجربة مجانية");
    else if (t.status === "paid") r.push("مدفوعة");
    else r.push("حالة الخطة غير مؤكدة، راجع الموقع الرسمي");
    return r;
  }

  function card(t, i) {
    var a = el("article", "tool");
    a.appendChild(el("h2", "", (i + 1) + ". " + t.name));
    a.appendChild(el("p", "score", "الخطة: " + (SA[t.status] || "غير مؤكد")));
    a.appendChild(el("p", "", t.desc_ar || t.desc_en || ""));
    var ul = el("ul"); why(t).forEach(function (x) { ul.appendChild(el("li", "", x)); }); a.appendChild(ul);
    var lab = el("label", "vpick"), cb = el("input"); cb.type = "checkbox"; cb.checked = picked.indexOf(t.url) >= 0;
    cb.onchange = function () {
      if (cb.checked) { if (picked.length >= MAXPICK) { cb.checked = false; return; } picked.push(t.url); }
      else picked = picked.filter(function (u) { return u !== t.url; });
      cmp();
    };
    lab.appendChild(cb); lab.appendChild(el("span", "", "أضف للمقارنة (لحد " + MAXPICK + ")")); a.appendChild(lab);
    var l = el("a", "", "زيارة الأداة"); l.href = safe(t.url); l.target = "_blank"; l.rel = "noopener noreferrer"; a.appendChild(l);
    return a;
  }

  function cmp() {
    var box = $("vcmp");
    if (!box) { box = el("section"); box.id = "vcmp"; var r = $("results"); r.parentNode.insertBefore(box, r); }
    box.textContent = "";
    var l = picked.map(byUrl).filter(Boolean);
    if (l.length < 2) { box.appendChild(el("p", "vnote", "اختار أداتين أو تلاتة بعلامة «أضف للمقارنة» وهتظهر هنا جنب بعض.")); return; }
    box.appendChild(el("h3", "", "المقارنة جنب بعض"));
    var w = el("div", "vtw"), tb = el("table", "vtbl");
    [["الاسم", function (t) { return t.name; }], ["القسم", function (t) { return lbl(t.category); }], ["الخطة", function (t) { return SA[t.status] || "غير مؤكد"; }],
     ["الوصف", function (t) { return t.desc_ar || t.desc_en || ""; }], ["الرابط", null]].forEach(function (row) {
      var tr = el("tr"); tr.appendChild(el("th", "", row[0]));
      l.forEach(function (t) {
        var td = el("td");
        if (row[1]) td.textContent = row[1](t);
        else { var a = el("a", "", "زيارة الأداة"); a.href = safe(t.url); a.target = "_blank"; a.rel = "noopener noreferrer"; td.appendChild(a); }
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    w.appendChild(tb); box.appendChild(w);
  }

  function render() {
    var box = $("results"); box.textContent = "";
    var s = last, n = s.list.length;
    var note = "لقينا " + n + " أداة في قسم «" + lbl(s.goal) + "»" + (n > shown ? "، دي أول " + shown + "." : ".");
    if (s.excluded) note += " استبعدنا " + s.excluded + " أداة مدفوعة لأن ميزانيتك مجانية.";
    if (s.budget > 0) note += " ما عندناش أسعار دقيقة للأدوات، فرتبنا المجاني أولاً. راجع السعر في موقع كل أداة.";
    box.appendChild(el("p", "vnote", note));
    if (!n) { box.appendChild(el("p", "", "مفيش أدوات مطابقة. جرّب قسم تاني أو ميزانية أكبر.")); return; }
    s.list.slice(0, shown).forEach(function (x, i) { box.appendChild(card(x.t, i)); });
    if (n > shown) { var m = el("button", "vmore", "عرض المزيد (" + (n - shown) + ")"); m.type = "button"; m.onclick = function () { shown += SHOW; render(); }; box.appendChild(m); }
    cmp();
  }

  function run() {
    var box = $("results"); box.textContent = "";
    if (!tools.length) { pending = true; box.appendChild(el("p", "vnote", "جاري تحميل الأدوات… استنى ثواني.")); return; }
    pending = false;
    var goal = $("goal").value, budget = Number($("budget").value) || 0, excluded = 0;
    var pool = tools.filter(function (t) { return t.category === goal; });
    if (budget === 0) pool = pool.filter(function (t) { if (t.status === "paid") { excluded++; return false; } return true; });
    var list = pool.map(function (t) { return { t: t, s: BASE[t.status] || 50 }; })
      .sort(function (a, b) { return b.s - a.s || a.t.name.localeCompare(b.t.name); });
    last = { list: list, goal: goal, budget: budget, excluded: excluded }; shown = SHOW; render();
  }

  function load() {
    var go = function () {
      try {
        window.supabase.createClient(SUPA, KEY).from("tools").select("name,category,status,icon,url,desc_en,desc_ar,keywords").order("name").limit(5000)
          .then(function (r) { if (r && !r.error && r.data && r.data.length) { tools = r.data; lsSet(r.data); fill(); if (pending) run(); } }, function () {});
      } catch (e) {}
    };
    if (window.supabase) go();
    else { var s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"; s.onload = go; document.head.appendChild(s); }
  }

  function init() {
    addStyle();
    var c = lsGet(); if (c && c.length) tools = c;
    fill();
    var b = $("recommendButton"); if (b) b.addEventListener("click", run);
    var exp = $("experience");
    if (exp) { exp.disabled = true; exp.parentNode.insertBefore(el("small", "vnote", "مش محسوب حالياً: بيانات الأدوات مفيهاش مستوى صعوبة."), exp.nextSibling); }
    load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
