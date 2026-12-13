/* VYRO chat button skin v2. Style only: replaces the old chat-skin.js. */
(function () {
  if (window.__vyroSkin2) return;
  window.__vyroSkin2 = true;

  var LABEL = { en: "Ask VYRO", ar: "اسأل VYRO" };

  var CSS =
    "button.vc-btn{" +
      "width:auto;min-width:54px;height:54px;padding-block:0;padding-inline:14px 20px;" +
      "display:inline-flex;align-items:center;justify-content:center;gap:10px;" +
      "border:1.5px solid transparent;border-radius:999px;" +
      "background:linear-gradient(#0e1630,#0e1630) padding-box,linear-gradient(120deg,#8b5cf6,#19c7e9) border-box;" +
      "color:#f4f6ff;font:700 15px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;letter-spacing:.2px;" +
      "box-shadow:0 6px 24px rgba(0,0,0,.45),0 0 22px rgba(25,199,233,.22);" +
      "z-index:30;-webkit-tap-highlight-color:transparent;" +
      "transition:transform .2s ease,box-shadow .2s ease,padding .2s ease}" +
    "button.vc-btn:hover{box-shadow:0 8px 28px rgba(0,0,0,.5),0 0 30px rgba(139,92,246,.4)}" +
    "button.vc-btn:focus-visible{outline:2px solid #19c7e9;outline-offset:3px}" +
    "button.vc-btn .vy-ico{display:grid;place-items:center;width:26px;height:26px;flex-shrink:0}" +
    "button.vc-btn .vy-ico svg{width:26px;height:26px;overflow:visible}" +
    "button.vc-btn .vy-close{display:none}" +
    "button.vc-btn[data-open='1']{padding-inline:0;width:54px}" +
    "button.vc-btn[data-open='1'] .vy-label{display:none}" +
    "button.vc-btn[data-open='1'] .vy-chat{display:none}" +
    "button.vc-btn[data-open='1'] .vy-close{display:inline}" +
    "button.vc-btn::after{content:'';position:absolute;inset:-4px;border-radius:inherit;" +
      "border:1.5px solid #19c7e9;opacity:0;pointer-events:none;animation:vyPing 2.4s ease-out 1.2s 3}" +
    "@keyframes vyPing{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.18)}}" +
    "@media(max-width:359px){button.vc-btn{padding-inline:0;width:54px}button.vc-btn .vy-label{display:none}}" +
    "@media(prefers-reduced-motion:reduce){button.vc-btn::after{animation:none}button.vc-btn{transition:none}}";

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
    '</span><span class="vy-label"></span>';

  function isAr() {
    var h = document.documentElement;
    return /^ar/i.test(h.lang || "") || (document.body && document.body.dir === "rtl");
  }

  function setLabel(btn) {
    var l = btn.querySelector(".vy-label");
    var t = isAr() ? LABEL.ar : LABEL.en;
    if (l && l.textContent !== t) l.textContent = t;
  }

  function build(btn) {
    if (!btn.querySelector(".vy-ico")) btn.innerHTML = MARKUP;
    setLabel(btn);
  }

  function init(btn) {
    if (btn.__vySkin) return;
    btn.__vySkin = true;
    build(btn);

    // If chat.js rewrites the button content, restore the skin.
    new MutationObserver(function () { build(btn); }).observe(btn, { childList: true });

    // Follow the site language switch.
    var relabel = function () { setLabel(btn); };
    new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    if (document.body) new MutationObserver(relabel).observe(document.body, { attributes: true, attributeFilter: ["dir"] });

    // Collapse to an icon while the panel is open.
    var panel = document.querySelector(".vc-panel");
    if (panel) {
      var sync = function () { btn.dataset.open = panel.classList.contains("open") ? "1" : "0"; };
      new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ["class"] });
      sync();
    }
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
