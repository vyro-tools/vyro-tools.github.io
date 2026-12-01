/* VYRO Assistant brain v2: natural replies, context, workflows. No server needed. */
(function () {
  var nm = function (v) { return typeof norm === "function" ? norm(v) : String(v || "").toLowerCase(); };
  var catL = function (k) { return typeof catLabel === "function" ? catLabel(k) : k; };
  var cache = function (t) { return t._nn || (t._nn = nm(t.name)); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var pending = null, pendingAge = 0;
  var SE = { free: "FREE", freemium: "FREEMIUM", paid: "PAID", trial: "TRIAL", unverified: "UNVERIFIED" };
  var SA = { free: "مجاني", freemium: "مجاني بحدود / مدفوع", paid: "مدفوع", trial: "تجربة مجانية", unverified: "غير مؤكد" };
  var HE = { free: "free", freemium: "freemium", paid: "paid", trial: "free trial", unverified: "unverified" };
  var HA = { free: "مجاني", freemium: "مجاني بحدود", paid: "مدفوع", trial: "تجربة", unverified: "غير مؤكد" };
  var ME = { free: "free to use", freemium: "has a free tier with paid upgrades", paid: "paid", trial: "offers a free trial", unverified: "not checked yet" };
  var MA = { free: "مجاني", freemium: "فيه خطة مجانية بحدود وترقيات مدفوعة", paid: "مدفوع", trial: "فيه تجربة مجانية", unverified: "لسه ما اتراجعتش" };
  var st = function (c, s) { return c.ar() ? (SA[s] || s) : (SE[s] || s); };
  var tag = function (c, t) { return t.name + " (" + (c.ar() ? (HA[t.status] || t.status) : (HE[t.status] || t.status)) + ")"; };
  var desc = function (c, t) { return c.ar() ? (t.desc_ar || t.desc_en || "") : (t.desc_en || t.desc_ar || ""); };
  var andJ = function (c, a) { a = a.slice(); if (a.length < 2) return a.join(""); var l = a.pop(); return a.join(c.ar() ? "، " : ", ") + (c.ar() ? " و" : " and ") + l; };
  var setList = function (c, l) { c.last.list = l; c.last.shown = Math.min(4, l.length); };
  var view = function (c) { var l = c.last.list || []; return l.slice(Math.max(0, c.last.shown - 4), c.last.shown); };
  var moreHint = function (c, n) { return n > 4 ? c.T(" Say \"more\" for other options.", " قول \"المزيد\" لخيارات تانية.") : ""; };

  function findNames(N) {
    if (typeof all === "undefined") return [];
    var pad = " " + N + " ", out = [];
    all.forEach(function (t) { var nn = cache(t); if (nn.length >= 2 && pad.indexOf(" " + nn + " ") >= 0) out.push({ t: t, nn: nn }); });
    out.sort(function (a, b) { return b.nn.length - a.nn.length; });
    var res = [], used = [];
    out.forEach(function (o) { if (!used.some(function (u) { return u.indexOf(o.nn) >= 0; })) { res.push(o); used.push(o.nn); } });
    return res;
  }
  function words(t) { var s = {}; ((t.desc_en || "") + " " + (t.keywords || "")).toLowerCase().split(/[^a-z0-9]+/).forEach(function (w) { if (w.length > 3) s[w] = 1; }); return s; }
  function lead(c, r) {
    var a = r[0], rest = r.slice(1, 3);
    if (!rest.length) return pick([c.T("Best match: " + tag(c, a) + ".", "أنسب أداة: " + tag(c, a) + "."), c.T("I'd go with " + tag(c, a) + ".", "هرشحلك " + tag(c, a) + ".")]);
    var m = andJ(c, rest.map(function (t) { return tag(c, t); }));
    return pick([
      c.T("I'd start with " + tag(c, a) + ". Also worth a look: " + m + ".", "أنسب بداية: " + tag(c, a) + ". وكمان ممكن تجرّب: " + m + "."),
      c.T("Closest match: " + tag(c, a) + ", then " + m + ".", "أقرب أداة: " + tag(c, a) + "، وبعدها " + m + "."),
      c.T("Here's what fits: " + tag(c, a) + " first, plus " + m + ".", "دي المناسبة: " + tag(c, a) + " الأول، ومعاها " + m + ".")
    ]);
  }
  function result(c, r, pre) { setList(c, r); return { text: (pre || "") + lead(c, r) + moreHint(c, r.length), tools: r.slice(0, 4) }; }
  function cmp(c, A, B) {
    return { text: c.T("Quick comparison from the directory:\n", "مقارنة سريعة من الدليل:\n") + A.name + " (" + st(c, A.status) + "): " + desc(c, A) + "\n" + B.name + " (" + st(c, B.status) + "): " + desc(c, B) + "\n" + c.T("I can't judge which is better for you; compare features and current pricing on their sites.", "ما أقدرش أحكم أنهي أحسن ليك؛ قارن المميزات والأسعار الحالية على مواقعهم."), tools: [A, B] };
  }
  function detail(c, A) {
    return { text: A.name + " · " + catL(A.category) + "\n" + desc(c, A) + "\n" + c.T("Plan label: " + st(c, A.status) + " (" + ME[A.status] + ").", "الخطة: " + st(c, A.status) + " (" + MA[A.status] + ").") + "\n" + c.T("Tip: open the official site and check the free plan limits first.", "نصيحة: افتح الموقع الرسمي وراجع حدود الخطة المجانية الأول."), tools: [A] };
  }

  var GREET = [/^(hi|hello|hey|hola|مرحبا|اهلا|سلام|السلام|هاي|صباح|مساء)( |$)/, function (c) { return pick([c.T("Hi! What would you like to create today?", "أهلاً! عايز تعمل إيه النهارده؟"), c.T("Hello! Tell me what you want to do and I'll find the right AI tools.", "مرحباً! قولي عايز تعمل إيه وأدوّرلك على الأدوات المناسبة."), c.T("Hey! Need a tool for video, images, voice, writing or code?", "أهلاً بيك! محتاج أداة لفيديو ولا صور ولا صوت ولا كتابة ولا برمجة؟")]); }];
  var CHAT = [GREET,
    [/^(bye|goodbye|see you|مع السلامه|باي|الي اللقاء)( |$)/, function (c) { return pick([c.T("Bye! Come back anytime.", "مع السلامة! ارجع في أي وقت."), c.T("See you soon!", "نشوفك قريب!")]); }],
    [/^(ok|okay|good|nice|great|cool|تمام|حلو|اوك|ماشي|جميل|رائع|عظيم)$/, function (c) { return c.T("Great! Tell me what you want to do next.", "ممتاز! قولي عايز تعمل إيه بعد كده."); }],
    [/(thank|thx|شكرا|تسلم|مشكور)/, function (c) { return pick([c.T("You're welcome! Anything else?", "العفو! محتاج حاجة تانية؟"), c.T("Happy to help!", "يسعدني أساعدك!")]); }],
    [/(how are you|how r u|ازيك|عامل ايه|اخبارك|كيف حالك)/, function (c) { return c.T("I'm doing well, thanks! What would you like to create?", "أنا تمام، شكراً! عايز تعمل إيه؟"); }],
    [/(who are you|what are you|مين انت|انت مين|انت ايه|من انت|اسمك ايه)/, function (c) { return c.T("I'm VYRO Assistant. I help you find AI tools in this directory and explain how the site works.", "أنا مساعد VYRO. بساعدك تلاقي أدوات ذكاء اصطناعي في الدليل وبشرحلك استخدام الموقع."); }],
    [/(speak|talk|reply|answer|write).{0,12}(arabic|english)|(بتتكلم|تتكلم|بترد|ترد).{0,10}(عربي|انجليزي|عربيه|انجليزيه)/, function (c) { return c.T("I reply in the language you write in: Arabic or English.", "برد بنفس اللغة اللي بتكتب بيها: عربي أو إنجليزي."); }],
    [/(are you (an )?(ai|bot|robot|real|human)|انت (ذكاء|بوت|روبوت|انسان|حقيقي)|هل انت)/, function (c) { return c.T("I'm a rule-based assistant for now: I match what you ask against the tools in the directory. I don't invent answers, so if I don't know, I'll say so.", "أنا مساعد بقواعد جاهزة حالياً: بطابق كلامك مع أدوات الدليل. مبألفش إجابات، ولو مش عارف هقولك."); }],
    [/(what can you do|how can you help|help|بتعمل ايه|تقدر تعمل ايه|تعمل ايه|تساعدني في ايه|ساعدني|مساعده)$/, function (c) { return c.T("I can: suggest tools for a task, plan a project step by step (try \"how do I start a YouTube channel\"), compare two tools, find alternatives, explain plan labels, and show categories.", "أقدر: أرشحلك أدوات لمهمة، وأعملك خطة مشروع خطوة بخطوة (جرّب \"ازاي ابدأ قناة يوتيوب\")، وأقارن بين أداتين، وأجيبلك بدائل، وأشرح الخطط، وأعرض الأقسام."); }],
    [/(who (made|built|created|owns)|مين (عمل|صمم|انشا|صاحب)|صاحب الموقع)/, function (c) { return c.T("VYRO is built and curated by its owner. I don't have more details to share.", "VYRO من عمل وإدارة صاحب الموقع. ما عنديش تفاصيل أكتر أقولها."); }],
    [/(is (this|the) (site|website) free|الموقع مجاني|ببلاش|بفلوس)/, function (c) { return c.T("Browsing the directory and using this assistant is free. Individual tools have their own pricing.", "تصفح الدليل واستخدام المساعد مجاني. وكل أداة ليها أسعارها الخاصة."); }],
    [/(privacy|my data|do you (store|save|collect)|بياناتي|خصوصيه|بتحفظ|بتسجل)/, function (c) { return c.T("This chat runs in your browser and isn't saved on our servers. If you use the mic, your browser's speech service handles the audio. Please don't share personal data.", "الشات ده بيشتغل في متصفحك وما بيتحفظش على سيرفراتنا. ولو استخدمت الميكروفون، خدمة الكلام في متصفحك هي اللي بتعالج الصوت. من فضلك ما تكتبش بيانات شخصية."); }],
    [/(feedback|complain|contact|support|report a bug|شكوي|تواصل|دعم|اقتراح)/, function (c) { return c.T("There's no public contact form yet. Suggestions go to the site owner directly.", "مفيش نموذج تواصل عام لسه. الاقتراحات بتروح لصاحب الموقع مباشرة."); }]
  ];

  var DQ = [
    { id: "video", w: /^(video|videos|فيديو|فيديوهات|فديو|ريلز|reels|shorts|شورتس)$/,
      q: ["What kind of video? (1) from text, (2) from an image, (3) AI avatar presenter, (4) editing or subtitles. Reply with a number or a few words.", "فيديو إيه بالظبط؟ (١) من نص، (٢) من صورة، (٣) مقدم ذكاء اصطناعي، (٤) مونتاج أو ترجمة. رد برقم أو كلمتين."],
      o: [[/(text|script|prompt|نص|سكريبت)/, "create a video from text"], [/(image|photo|picture|صور)/, "turn an image to video"], [/(avatar|presenter|talking|مقدم|شخصيه|متحدث|افاتار)/, "ai avatar video presenter"], [/(edit|subtitle|caption|مونتاج|تعديل|ترجم|كابشن)/, "video editing subtitles captions"]] },
    { id: "image", w: /^(image|images|photo|photos|picture|pictures|صور|صوره|design|تصميم)$/,
      q: ["What do you need? (1) generate an image, (2) remove a background, (3) a logo, (4) enhance or upscale a photo.", "محتاج إيه؟ (١) أولّد صورة، (٢) أشيل خلفية، (٣) شعار، (٤) أحسّن جودة صورة."],
      o: [[/(generat|create|make|art|ارسم|صمم|توليد|انشاء)/, "generate an image"], [/(background|خلفي)/, "remove image background"], [/(logo|brand|شعار|لوجو|هويه)/, "make a logo"], [/(upscal|enhanc|improve|restore|تحسين|تكبير|ترميم|جوده)/, "upscale and enhance a photo"]] },
    { id: "voice", w: /^(voice|audio|speech|صوت)$/,
      q: ["What kind of audio? (1) text to speech or voiceover, (2) music, (3) clean up noise, (4) transcribe audio.", "صوت إيه؟ (١) تحويل نص لصوت وتعليق صوتي، (٢) موسيقى، (٣) تنقية ضوضاء، (٤) تفريغ صوت لنص."],
      o: [[/(speech|voice ?over|tts|text|نص|تعليق|كلام)/, "text to speech voice over"], [/(music|song|موسيق|اغني)/, "make music"], [/(noise|clean|ضوضاء|تنقيه|تنظيف)/, "remove background noise"], [/(transcri|تفريغ|نص)/, "transcribe audio to text"]] },
    { id: "writing", w: /^(writing|write|كتابه|كتابة)$/,
      q: ["What do you want to write? (1) an article or blog, (2) a video script, (3) an email or ad copy, (4) a translation.", "عايز تكتب إيه؟ (١) مقال أو مدونة، (٢) سكريبت فيديو، (٣) إيميل أو إعلان، (٤) ترجمة."],
      o: [[/(article|blog|essay|مقال|مدونه)/, "write an article blog"], [/(script|video|سكريبت|فيديو)/, "write a video script"], [/(email|ad|copy|marketing|ايميل|اعلان|تسويق)/, "write marketing copy email"], [/(translat|ترجم)/, "translate text"]] },
    { id: "coding", w: /^(code|coding|program|programming|برمجه|كود)$/,
      q: ["What do you need? (1) a coding assistant, (2) build an app from a prompt, (3) a website builder, (4) automate tasks.", "محتاج إيه؟ (١) مساعد أكواد، (٢) بناء تطبيق من وصف، (٣) بناء موقع، (٤) أتمتة مهام."],
      o: [[/(assistant|help|مساعد|autocomplete|completion)/, "coding assistant"], [/(app|تطبيق)/, "build an app from a prompt"], [/(website|site|موقع)/, "build a website"], [/(automat|workflow|اتمت)/, "automate workflow"]] }
  ];
  var ORDN = [[/(^| )(1|١|first|1st|الاول|الاولي|واحد)( |$)/, 0], [/(^| )(2|٢|second|2nd|الثاني|الثانيه|التاني|التانيه|اتنين)( |$)/, 1], [/(^| )(3|٣|third|3rd|الثالث|الثالثه|التالت|التالته|تلاته)( |$)/, 2], [/(^| )(4|٤|fourth|4th|الرابع|الرابعه|اربعه)( |$)/, 3]];
  var REC = [
    { re: /(youtube|يوتيوب|tiktok|تيك توك|ريلز|reels|قناه|channel).{0,30}(start|from scratch|plan|steps|workflow|content|ابدا|خطوات|خطه|من الصفر|محتوي)|(start|ابدا|how (do i|to) (start|make|create|run)).{0,25}(youtube|channel|قناه|يوتيوب)/,
      t: ["a YouTube video", "فيديو يوتيوب"], s: [["Script", "السكريبت", "write a video script"], ["Voiceover", "التعليق الصوتي", "text to speech voice over"], ["Video", "الفيديو", "create a video from text"], ["Captions and editing", "الترجمة والمونتاج", "subtitles captions"]] },
    { re: /(podcast|بودكاست).{0,30}(start|plan|steps|workflow|ابدا|خطوات|خطه|من الصفر)|(start|ابدا|how (do i|to) (start|make|create)).{0,25}(podcast|بودكاست)/,
      t: ["a podcast", "بودكاست"], s: [["Clean the audio", "تنقية الصوت", "remove background noise"], ["Transcribe", "التفريغ النصي", "transcribe audio to text"], ["Music and intro", "الموسيقى والمقدمة", "make music"], ["Cover art", "غلاف الحلقة", "generate an image"]] },
    { re: /(brand|business|براند|مشروع|شركه|startup).{0,30}(start|plan|steps|identity|ابدا|خطوات|هويه)|(start|ابدا|how (do i|to) (start|build|create)).{0,25}(brand|business|براند|مشروع|شركه)/,
      t: ["a new brand", "براند جديد"], s: [["Logo", "الشعار", "make a logo"], ["Visuals", "التصميمات", "generate an image"], ["Presentation", "العرض التقديمي", "presentation slides"], ["Marketing copy", "النص التسويقي", "write marketing copy email"]] },
    { re: /(study|research|thesis|دراسه|بحث|رساله).{0,30}(start|plan|steps|workflow|ابدا|خطوات|خطه)|(start|ابدا|how (do i|to) (start|do|write)).{0,25}(research|thesis|paper|بحث|رساله)/,
      t: ["a research project", "بحث علمي"], s: [["Find sources", "المصادر", "research papers"], ["Read PDFs", "قراءة الملفات", "research pdf"], ["Write", "الكتابة", "write an article blog"], ["Translate", "الترجمة", "translate text"]] },
    { re: /(app|website|موقع|تطبيق).{0,30}(start|from scratch|plan|steps|ابدا|خطوات|من الصفر)|(start|ابدا|how (do i|to) (build|make|create)).{0,25}(app|website|موقع|تطبيق)/,
      t: ["an app or website", "تطبيق أو موقع"], s: [["Build", "البناء", "build an app from a prompt"], ["Code help", "مساعد الأكواد", "coding assistant"], ["Design", "التصميم", "generate an image"], ["Automation", "الأتمتة", "automate workflow"]] }
  ];
  var BESTW = /(best|top|good|great|better|popular|احسن|افضل|الاحسن|الافضل|اشهر|مشهور|ممتاز)/, FREEW = /(\bfree\b|مجاني|مجانا|مجانيه|ببلاش)/;
  var FOLLOW = /^(more|show more|المزيد|كمان|تاني|اكتر|اعرض المزيد|free( ones)?|paid( ones)?|مجاني|مجانيه|مدفوع|ببلاش)$/;
  var STOP = new Set("a an the to of for in on and or with from my me i want need how can you do make create get find some please tool tools ai app is are be use عايز عايزه عاوز اعمل ازاي كيف اي في من علي على عن مع او و ممكن لو اداه ادوات برنامج استخدم الموقع موقع ابغي اريد".split(" "));
  var domOf = function (N) { var tk = N.split(" "); for (var i = 0; i < DQ.length; i++) if (tk.some(function (w) { return DQ[i].w.test(w); })) return DQ[i]; return null; };
  var onlyDomain = function (N) { var tk = N.split(" ").filter(function (w) { return w.length > 1 && !STOP.has(w); }); return tk.length > 0 && tk.every(function (w) { return DQ.some(function (d) { return d.w.test(w); }); }); };
  var ask = function (c, d) { pending = d; pendingAge = 0; return { text: c.ar() ? d.q[1] : d.q[0], tools: [] }; };
  var optIdx = function (N) { for (var i = 0; i < ORDN.length; i++) if (ORDN[i][0].test(N)) return ORDN[i][1]; return -1; };

  window.VYRO_BRAIN = function (q, c, phase) {
    var N = c.nrm(q), T = c.T;
    if (phase === "none") {
      var d0 = domOf(N); if (d0) return ask(c, d0);
      return { text: pick([T("I didn't quite get that. Describe the task in a few words, like \"remove a photo background\" or \"write a video script\", and I'll find tools.", "مش متأكد إني فهمت. قولي المهمة في كلمتين، زي \"شيل خلفية صورة\" أو \"اكتب سكريبت فيديو\"، وأدوّرلك على أدوات."), T("Hmm, I couldn't match that. Try a task like \"create a video from text\", or ask for a step-by-step plan like \"how do I start a podcast\".", "ما لقيتش حاجة مطابقة. جرّب مهمة زي \"اعمل فيديو من نص\"، أو اطلب خطة زي \"ازاي ابدأ بودكاست\".")]), tools: [] };
    }
    var nw = N.split(" ").length;
    if (nw <= 7) for (var i = 0; i < CHAT.length; i++) if (CHAT[i][0].test(N)) return { text: CHAT[i][1](c), tools: [] };
    if (FOLLOW.test(N)) return null;

    if (pending) {
      pendingAge++; var dp = pending;
      if (pendingAge > 2 || nw > 8) pending = null;
      else {
        var qq = "", ix = optIdx(N);
        if (ix >= 0 && dp.o[ix]) qq = dp.o[ix][1];
        else for (var j = 0; j < dp.o.length; j++) if (dp.o[j][0].test(N)) { qq = dp.o[j][1]; break; }
        if (qq) { var rp = c.rank(qq); pending = null; if (rp.length) return result(c, rp); }
      }
    }
    if (typeof all === "undefined") return null;

    if (/(how many tools|number of tools|كام اداه|عدد الادوات|كم اداه)/.test(N)) return { text: T("The directory has " + all.length + " tools.", "الدليل فيه " + all.length + " أداة."), tools: [] };
    if (/(categories|what categories|الاقسام|التصنيفات|اقسام)/.test(N) && nw <= 5) {
      var cnt = {}; all.forEach(function (t) { cnt[t.category] = (cnt[t.category] || 0) + 1; });
      return { text: T("Categories: ", "الأقسام: ") + Object.keys(cnt).sort().map(function (k) { return catL(k) + " (" + cnt[k] + ")"; }).join(" · "), tools: [] };
    }
    var v = view(c);
    if (v.length > 1 && nw <= 6 && /(compare (them|these|both)|difference between (them|these)|قارن بينهم|قارن بينهما|الفرق بينهم|الفرق بينهما|مقارنه بينهم)/.test(N)) return cmp(c, v[0], v[1]);
    if (v.length && nw <= 6) { var oi = optIdx(N); if (oi >= 0 && v[oi] && (nw <= 3 || /(tell me|more|about|details|info|اكتر|تفاصيل|عن|اعرف|رقم|number)/.test(N))) return detail(c, v[oi]); }

    var names = findNames(N), one = names.length === 1 && names[0].nn === N;
    if (names.length) {
      var A = names[0].t, B = names[1] && names[1].t;
      if (B && (/(^| )(vs|versus|compare|difference|between)( |$)/.test(N) || /(قارن|الفرق|مقارنه|ولا|احسن|افضل)/.test(N))) return cmp(c, A, B);
      if (/(^| )(alternative|alternatives|similar|instead|like)( |$)/.test(N) || /(بديل|بدائل|بدايل|شبه)/.test(N)) {
        var base = words(A), alts = all.filter(function (t) { return t !== A && t.category === A.category; }).map(function (t) { var w = words(t), s = 0; for (var k in w) if (base[k]) s++; return { t: t, s: s }; }).sort(function (a, b) { return b.s - a.s || a.t.name.localeCompare(b.t.name); }).map(function (x) { return x.t; });
        if (!alts.length) return { text: T("I don't have close alternatives to " + A.name + " yet.", "ما عنديش بدائل قريبة لـ " + A.name + " لسه."), tools: [] };
        setList(c, alts); return { text: T("Alternatives to " + A.name + ":", "بدائل " + A.name + ":") + moreHint(c, alts.length), tools: alts.slice(0, 4) };
      }
      if (!one && (/(^| )(price|pricing|cost|free|paid|plan|plans|subscription)( |$)/.test(N) || /(سعر|اسعار|بكام|مجاني|مدفوع|خطه)/.test(N))) {
        return { text: A.name + T(" is labeled " + st(c, A.status) + " here (" + ME[A.status] + "). Prices change, so check the official site.", " معلّمة " + st(c, A.status) + " هنا (" + MA[A.status] + "). الأسعار بتتغير، فراجع الموقع الرسمي."), tools: [A] };
      }
      if (one || /(^| )(what is|about|tell me|info|explain)( |$)/.test(N) || /(ايه|ما هو|عن|اشرح|عرفني|معلومات|بيعمل)/.test(N)) return detail(c, A);
    }
    for (var k2 = 0; k2 < REC.length; k2++) if (REC[k2].re.test(N)) {
      var rc = REC[k2], lines = [], cards = [], n = 0;
      rc.s.forEach(function (s) { var r = c.rank(s[2]).slice(0, 2); if (!r.length) return; n++; lines.push(n + ") " + (c.ar() ? s[1] : s[0]) + ": " + r.map(function (t) { return tag(c, t); }).join(c.ar() ? " أو " : " or ")); if (cards.indexOf(r[0]) < 0) cards.push(r[0]); });
      if (lines.length) { setList(c, cards); return { text: T("Here's a simple plan for " + rc.t[0] + ":\n", "دي خطة بسيطة لـ" + rc.t[1] + ":\n") + lines.join("\n") + T("\nThe cards show the top pick for each step.", "\nالكروت بتعرض أفضل ترشيح لكل خطوة."), tools: cards.slice(0, 4) }; }
    }
    var cleaned = N.replace(new RegExp(BESTW.source, "g"), " ").replace(new RegExp(FREEW.source, "g"), " ").replace(/\s+/g, " ").trim();
    var hasBest = BESTW.test(N), wantsFree = FREEW.test(N) && !/(mean|معني|يعني|freemium|unverified)/.test(N);
    if ((hasBest || wantsFree) && cleaned.split(" ").filter(function (w) { return w.length > 2; }).length) {
      var r = c.rank(cleaned), a0 = r;
      if (wantsFree) r = r.filter(function (t) { return t.status === "free" || t.status === "freemium"; });
      if (r.length) return result(c, r, hasBest ? T("I can't rank which is best, but here's what fits. ", "ما أقدرش أرتّب أنهي الأحسن، بس دي المناسبة. ") : "");
      if (wantsFree && a0.length) return result(c, a0, T("None of these are marked free yet (some labels aren't verified). ", "مفيش حاجة منهم معلّمة مجاني لسه (بعض التصنيفات ما اتراجعتش). "));
    }
    if (/(beginner|easy|simple|starter|مبتدئ|سهل|بسيط|اول مره)/.test(N)) {
      var c2 = N.replace(/(beginner|beginners|easy|simple|starter|for|مبتدئ|مبتدئين|سهل|بسيط|اول مره)/g, " ").replace(/\s+/g, " ").trim();
      var r2 = c2.split(" ").filter(function (w) { return w.length > 2; }).length ? c.rank(c2) : [];
      if (r2.length) return result(c, r2, T("I don't rate ease of use, but these fit the task; try FREE or FREEMIUM ones first. ", "ما بقيّمش سهولة الاستخدام، بس دي مناسبة للمهمة؛ جرّب الأول المجاني أو اللي بخطة مجانية. "));
      return { text: T("I don't rate ease of use. Tell me the task and I'll suggest tools; FREE or FREEMIUM ones are good to try first.", "ما بقيّمش سهولة الاستخدام. قولي المهمة وأرشحلك أدوات؛ جرّب الأول المجاني أو اللي بخطة مجانية."), tools: [] };
    }
    if (onlyDomain(N)) { var dd = domOf(N); if (dd) return ask(c, dd); }
    var task = (typeof INTENTS !== "undefined" && INTENTS.some(function (p) { return p.re.test(N); })) || !!domOf(N);
    if (task) { var rr = c.rank(q); if (rr.length) return result(c, rr); }
    return null;
  };
})();
