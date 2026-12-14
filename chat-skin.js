/* VYRO chat button skin v3. Look + light behaviour only. Replaces chat-skin.js. */
(function () {
  if (window.__vyroSkin3) return;
  window.__vyroSkin3 = true;

  var TXT = {
    en: { label: "Ask VYRO", tease: "Need a tool? Ask me ✨", close: "Dismiss" },
    ar: { label: "اسأل VYRO", tease: "عايز أداة؟ اسألني ✨", close: "إغلاق" }
  };
  var SEEN_KEY = "vyroTeaserSeen";
  var FONT = "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";

  var CSS =
    /* button */
    "button.vc-btn{width:auto;min-width:54px;height:54px;padding-block:0;padding-inline:14px 20px;" +
      "display:inline-flex;align-items:center;justify-content:center;gap:0;" +
      "border:1.5px solid transparent;border-radius:999px;" +
      "background:linear-gradient(#0e1630,#0e1630) padding-box,linear-gradient(120deg,#8b5cf6,#19c7e9) border-box;" +
      "color:#f4f6ff;font:700 15px/1 " + FONT + ";letter-spacing:.2px;" +
      "box-shadow:0 6px 24px rgba(0,0,0,.45),0 0 22px rgba(25,199,233,.22);" +
      "z-index:30;-webkit-tap-highlight-color:transparent;" +
      "transition:transform .2s ease,box-shadow .2s ease,padding .25s ease,opacity .2s ease;" +
      "animation:vyIn .5s ease-out .3s backwards}" +
    "button.vc-btn:hover{box-shadow:0 8px 28px rgba(0,0,0,.5),0 0 30px rgba(139,92,246,.4)}" +
    "button.vc-btn:focus-visible{outline:2px solid #19c7e9;outline-offset:3px}" +
    "button.vc-btn .vy-ico{display:grid;place-items:center;width:26px;height:26px;flex-shrink:0}" +
    "button.vc-btn .vy-ico svg{width:26px;height:26px;overflow:visible}" +
    "button.vc-btn .vy-label{margin-inline-start:10px;max-width:140px;opacity:1;overflow:hidden;white-space:nowrap;" +
      "transition:max-width .25s ease,opacity .2s ease,margin .25s ease}" +
    "button.vc-btn .vy-close{display:none}" +
    /* collapsed: panel open, scrolled down, or very narrow screens */
    "button.vc-btn[data-open='1'],button.vc-btn[data-compact='1']{padding-inline:14px}" +
    "button.vc-btn[data-open='1'] .vy-label,button.vc-btn[data-compact='1'] .vy-label{max-width:0;opacity:0;margin-inline-start:0}" +
    "button.vc-btn[data-open='1'] .vy-chat{display:none}" +
    "button.vc-btn[data-open='1'] .vy-close{display:inline}" +
    "@media(max-width:359px){button.vc-btn{padding-inline:14px}" +
      "button.vc-btn .vy-label{max-width:0;opacity:0;margin-inline-start:0}}" +
    /* soft ping, three times */
    "button.vc-btn::after{content:'';position:absolute;inset:-4px;border-radius:inherit;border:1.5px solid #19c7e9;" +
      "opacity:0;pointer-events:none;animation:vyPing 2.4s ease-out 1.2s 3}" +
    "@keyframes vyPing{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.18)}}" +
    "@keyframes vyIn{from{opacity:0;transform:translateY(14px) scale(.92)}}" +
    /* teaser bubble */
    ".vy-teaser{position:fixed;inset-inline-end:18px;bottom:calc(18px + 54px + 14px + env(safe-area-inset-bottom,0px));" +
      "z-index:30;max-width:min(260px,calc(100vw - 36px));display:flex;align-items:center;gap:8px;" +
      "padding-block:11px;padding-inline:14px 8px;border-radius:16px;background:#111a35;border:1px solid #3b5489;" +
      "color:#f4f6ff;font:600 14px/1.4 " + FONT + ";box-shadow:0 10px 30px rgba(0,0,0,.5);cursor:pointer;" +
      "transition:opacity .2s ease,transform .2s ease;animation:vyTease .35s ease-out backwards}" +
    ".vy-teaser::after{content:'';position:absolute;bottom:-7px;inset-inline-end:26px;width:12px;height:12px;" +
      "background:#111a35;border-right:1px solid #3b5489;border-bottom:1px solid #3b5489;transform:rotate(45deg)}" +
    ".vy-teaser button{background:transparent;border:0;color:#aab4d1;font-size:20px;line-height:1;" +
      "padding:4px 8px;border-radius:10px;cursor:pointer}" +
    ".vy-teaser button:focus-visible{outline:2px solid #19c7e9}" +
    "@keyframes vyTease{from{opacity:0;transform:translateY(8px)}}" +
    /* hide while a text field is focused on phones (on-screen keyboard) */
    "body[data-vy-hide='1'] button.vc-btn,body[data-vy-hide='1'] .vy-teaser{opacity:0;pointer-events:none;transform:translateY(10px)}" +
    "@media(prefers-reduced-motion:reduce){button.vc-btn,.vy-teaser{animation:none;transition:none}button.vc-btn::after{animation:none}}" +
    "@media print{button.vc-btn,.vy-teaser{display:none}}";

  var MARKUP =
    '<span class="vy-ico" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
        '<defs><linearGradient id="vyg" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#19c7e9"/></linearGradient></defs>' +
        '<g class="vy-chat">' +
          '<path stroke="url(#vyg)" d="M21 11.5a9 9 0 0 1-9 9 9 9 0 0 1-3.3-.6L4 21l1.3-4A9 9 0 1 1 21 11.5Z"/>' +
          '<path fill="url(#vyg)" stroke="none" d="M12 8l1.1 2.4 2.4 1.1-2.4 1.1L12 15l-1.1-2.4-2.4-1.1 2.4-1.1Z"/>' +
        '</g>' +
        '<g class="vy-close"><path stroke="url(#vyg)" d="M6 6l12 12M18 6L6 18"/></g>' +
      '</svg>' +
    '</span><span class="vy-label" aria-hidden="true"></span>';

  function isAr() {
    var h = document.documentElement;
    return /^ar/i.test(h.lang || "") || !!(document.body && document.body.dir === "rtl");
  }
  function txt() { return isAr() ? TXT.ar : TXT.en; }

  function seen() { try { return sessionStorage.getItem(SEEN_KEY) === "1"; } catch (e) { return false; } }
  function mark() { try { sessionStorage.setItem(SEEN_KEY, "1"); } catch (e) {} }

  var teaser = null, teaserTimer = 0;
  function removeTeaser() {
    clearTimeout(teaserTimer);
    if (teaser && teaser.parentNode) teaser.parentNode.removeChild(teaser);
    teaser = null;
  }
  function showTeaser(btn, panel) {
    if (teaser || seen()) return;
    if (panel && panel.classList.contains("open")) return;
    if (document.body.dataset.vyHide === "1") return;
    mark();
    var t = document.createElement("div");
    t.className = "vy-teaser";
    t.setAttribute("role", "note");
    var span = document.createElement("span");
    var x = document.createElement("button");
    x.type = "button"; x.textContent = "×";
    x.addEventListener("click", function (e) { e.stopPropagation(); removeTeaser(); });
    t.addEventListener("click", function () { removeTeaser(); btn.click(); });
    t.appendChild(span); t.appendChild(x);
    t._span = span; t._x = x;
    document.body.appendChild(t);
    teaser = t;
    setTeaserText();
    teaserTimer = setTimeout(removeTeaser, 14000);
  }
  function setTeaserText() {
    if (!teaser) return;
    teaser._span.textContent = txt().tease;
    teaser._x.setAttribute("aria-label", txt().close);
  }

  function setLabel(btn) {
    var l = btn.querySelector(".vy-label");
    var t = txt().label;
    if (l && l.textContent !== t) l.textContent = t;
  }
  function build(btn) {
    if (!btn.querySelector(".vy-ico")) btn.innerHTML = MARKUP;
    setLabel(btn);
  }

  function isField(el) {
    return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  }
  function inPanel(el) { return !!(el && el.closest && el.closest(".vc-panel")); }
  function isPhone() { return !!(window.matchMedia && window.matchMedia("(max-width:700px)").matches); }

  function init(btn) {
    if (btn.__vySkin) return;
    btn.__vySkin = true;
    build(btn);

    new MutationObserver(function () { build(btn); }).observe(btn, { childList: true });

    var relabel = function () { setLabel(btn); setTeaserText(); };
    new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    if (document.body) new MutationObserver(relabel).observe(document.body, { attributes: true, attributeFilter: ["dir"] });

    var panel = document.querySelector(".vc-panel");
    if (panel) {
      var sync = function () {
        var open = panel.classList.contains("open");
        btn.dataset.open = open ? "1" : "0";
        if (open) removeTeaser();
      };
      new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ["class"] });
      sync();
    }

    // Collapse to an icon while scrolling down; expand again when scrolling up or near the top.
    var lastY = window.pageYOffset || 0, ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.pageYOffset || 0, dy = y - lastY;
        if (Math.abs(dy) > 6) {
          if (y < 160 || dy < 0) delete btn.dataset.compact; else btn.dataset.compact = "1";
          lastY = y;
        }
        ticking = false;
      });
    }, { passive: true });

    // On phones, get out of the way of the keyboard while typing in the site's own fields.
    document.addEventListener("focusin", function (e) {
      if (isPhone() && isField(e.target) && !inPanel(e.target)) {
        document.body.dataset.vyHide = "1";
        removeTeaser();
      }
    });
    document.addEventListener("focusout", function () {
      if (document.body.dataset.vyHide !== "1") return;
      setTimeout(function () {
        var a = document.activeElement;
        if (!isField(a) || inPanel(a)) delete document.body.dataset.vyHide;
      }, 60);
    });

    // Esc closes the chat panel.
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !panel || !panel.classList.contains("open")) return;
      var x = panel.querySelector(".vc-x");
      if (x) x.click();
    });

    // One friendly nudge per browser session.
    setTimeout(function () { showTeaser(btn, panel); }, 8000);
  }

  function find() {
    var btn = document.querySelector(".vc-btn");
    if (btn) { init(btn); return true; }
    return false;
  }

  var st = document.createElement("style");
  st.textContent = CSS;
  (document.head || document.documentElement).appendChild(st);

  if (!find()) {
    var watch = new MutationObserver(function () { if (find()) watch.disconnect(); });
    watch.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
