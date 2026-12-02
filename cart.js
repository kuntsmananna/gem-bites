/* GEMS cart: localStorage + slide-in drawer. Prices are display-only; the server re-prices from products.json. */
(function () {
  var KEY = "gems_cart_v1", CKEY = "gems_coupon_v1", catalog = {}, ready, coupon = null, couponMsg = "", listeners = [], timer2;
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function write(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} render(); if (coupon) { clearTimeout(timer2); timer2 = setTimeout(function () { applyCode(coupon.code, true); }, 250); } }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function baseOf(k) { return String(k).split("~")[0]; }
  function flavorOf(k) {
    var p = catalog[baseOf(k)], key = String(k).split("~")[1];
    return p && p.flavors && key ? (p.flavors.filter(function (f) { return f.key === key; })[0] || null) : null;
  }
  function lines() {
    var c = read();
    return Object.keys(c).filter(function (k) { var p = catalog[baseOf(k)]; return p && c[k] > 0 && (!p.flavors || flavorOf(k)); })
      .map(function (k) { var p = catalog[baseOf(k)], f = flavorOf(k); return { id: k, base: p.id, flavor: f, qty: c[k], p: p, name: p.name + (f ? " \u2013 " + f.name : "") }; });
  }
  function subtotal() { return lines().reduce(function (s, l) { return s + l.p.price * l.qty; }, 0); }
  function discount() { return coupon ? Math.min(coupon.discount, subtotal()) : 0; }
  function items() { return lines().map(function (l) { return { id: l.id, qty: l.qty }; }); }
  function saved() { try { return localStorage.getItem(CKEY) || ""; } catch (e) { return ""; } }
  function save(code) { try { if (code) localStorage.setItem(CKEY, code); else localStorage.removeItem(CKEY); } catch (e) {} }
  function applyCode(code, silent) {
    code = String(code || "").trim();
    if (!code) { couponMsg = "נא להזין קוד קופון"; render(); return Promise.resolve(false); }
    if (!lines().length) { coupon = null; render(); return Promise.resolve(false); }
    return fetch("/api/coupon", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: code, items: items() }) })
      .then(function (r) { if (!r.ok) throw new Error("שגיאה " + r.status); return r.json(); })
      .then(function (j) {
        if (j.valid) { coupon = { code: j.code, discount: j.discount, freeShipping: !!j.freeShipping }; couponMsg = ""; save(j.code); }
        else { coupon = null; save(""); couponMsg = silent ? "" : j.error || "קוד הקופון לא תקין"; }
        render(); return !!j.valid;
      })
      .catch(function (e) { if (!silent) couponMsg = "לא הצלחנו לבדוק את הקופון" + (e && e.message ? " (" + e.message + ")" : "") + ", נסו שוב"; render(); return false; });
  }
  function removeCoupon() { coupon = null; couponMsg = ""; save(""); render(); }
  function count() { return lines().reduce(function (s, l) { return s + l.qty; }, 0); }
  function setQty(id, q) {
    var c = read(), cap = (catalog[baseOf(id)] && catalog[baseOf(id)].maxQty) || 50;
    if (q <= 0) delete c[id]; else c[id] = Math.min(q, cap);
    var hasMain = Object.keys(c).some(function (k) { return c[k] > 0 && catalog[baseOf(k)] && !catalog[baseOf(k)].offer; });
    if (!hasMain) Object.keys(c).forEach(function (k) { if (catalog[baseOf(k)] && catalog[baseOf(k)].offer) delete c[k]; });
    write(c);
  }
  function add(id, n) { var c = read(); setQty(id, (c[id] || 0) + (n || 1)); }

  var drawer, backdrop, body, foot;
  function build() {
    backdrop = el("div", "cart-backdrop"); backdrop.addEventListener("click", close);
    drawer = el("aside", "cart-drawer"); drawer.setAttribute("aria-label", "העגלה שלי"); drawer.setAttribute("aria-hidden", "true");
    var head = el("div", "cart-head"); head.appendChild(el("h2", null, "העגלה שלי"));
    var x = el("button", "cart-x", "×"); x.type = "button"; x.setAttribute("aria-label", "סגירה"); x.addEventListener("click", close); head.appendChild(x);
    drawer.appendChild(head);
    drawer.appendChild(el("p", "cart-note", "הזמנה מראש, 5 ימי עסקים לפני האספקה. תאריך האספקה נבחר בקופה."));
    body = el("div", "cart-body"); drawer.appendChild(body);
    foot = el("div", "cart-foot"); drawer.appendChild(foot);
    document.body.appendChild(backdrop); document.body.appendChild(drawer);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }
  function render() {
    var n = count();
    document.querySelectorAll(".cart-count").forEach(function (b) { b.textContent = n; b.hidden = n === 0; });
    document.querySelectorAll(".cart-btn").forEach(function (b) { b.classList.toggle("has-items", n > 0); });
    listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
    if (!body) return;
    body.textContent = ""; foot.textContent = "";
    var ls = lines();
    if (!ls.length) { body.appendChild(el("p", "cart-empty", "העגלה ריקה. בחרו מארז ←")); return; }
    ls.forEach(function (l) {
      var row = el("div", "cart-row");
      var img = el("img"); img.src = "/" + l.p.image; img.alt = l.name; img.width = 72; img.height = 72; row.appendChild(img);
      var info = el("div", "cart-info");
      var top = el("div", "cart-top"); var nmw = el("span"); nmw.appendChild(el("bdi", null, l.name)); if (l.p.note) nmw.appendChild(el("small", "row-note", l.p.note)); top.appendChild(nmw);
      var pw = el("strong"); if (l.p.was) { pw.appendChild(el("s", "price-was", "\u20aa" + l.p.was * l.qty)); pw.appendChild(document.createTextNode(" ")); } pw.appendChild(document.createTextNode("\u20aa" + l.p.price * l.qty)); top.appendChild(pw); info.appendChild(top);
      var ctl = el("div", "cart-ctl"), q = el("div", "qty");
      [["−", -1, "הפחתה"], [String(l.qty), 0], ["+", 1, "הוספה"]].forEach(function (s) {
        if (!s[1]) { q.appendChild(el("span", null, s[0])); return; }
        var b = el("button", null, s[0]); b.type = "button"; b.setAttribute("aria-label", s[2]);
        b.addEventListener("click", function () { setQty(l.id, l.qty + s[1]); }); q.appendChild(b);
      });
      if (l.p.maxQty === 1) { q = el("div", "qty-fixed", "1"); }
      ctl.appendChild(q);
      var rm = el("button", "link", "הסרה"); rm.type = "button"; rm.addEventListener("click", function () { setQty(l.id, 0); }); ctl.appendChild(rm);
      info.appendChild(ctl); row.appendChild(info); body.appendChild(row);
    });
    var offers = upsellOffers(ls); if (offers.length) body.appendChild(upsellBlock(offers));
    var sub = el("div", "cart-sum"); sub.appendChild(el("span", null, "סכום ביניים")); sub.appendChild(el("strong", null, "\u20aa" + subtotal())); foot.appendChild(sub);
    if (coupon) {
      var cp = el("div", "cart-sum coupon-applied"); cp.appendChild(el("span", null, "קופון " + coupon.code));
      var rmc = el("button", "link", "הסרה"); rmc.type = "button"; rmc.addEventListener("click", removeCoupon); cp.appendChild(rmc); foot.appendChild(cp);
      var ds = el("div", "cart-sum"); ds.appendChild(el("span", null, "הנחה")); var dv = el("strong", null, "\u2212\u20aa" + discount()); dv.dir = "ltr"; ds.appendChild(dv); foot.appendChild(ds);
      var tt = el("div", "cart-sum cart-total"); tt.appendChild(el("span", null, "סה״כ")); tt.appendChild(el("strong", null, "\u20aa" + (subtotal() - discount()))); foot.appendChild(tt);
    } else {
      foot.appendChild(couponForm());
    }
    var go = el("a", "btn-dark cart-go", "מעבר לקופה ←"); go.href = "/checkout"; foot.appendChild(go);
  }
  function upsellOffers(ls) {
    var ids = ls.map(function (l) { return l.base; });
    if (ids.indexOf("happy-hour") !== -1) return [];            // already includes a Mocktail box and a mirror
    var boxes = ls.reduce(function (s, l) { return l.base === "tray-mirror" || l.p.offer ? s : s + l.qty; }, 0);
    var out = [];
    if (ids.indexOf("mocktail-12") === -1 && ids.indexOf("mocktail-12-offer") === -1 && catalog["mocktail-12-offer"]) out.push({ id: "mocktail-12-offer", text: "בהריון, עם ילדים או מישהי שפחות מתאים לה אלכוהול? מארז מוקטייל ללא אלכוהול במחיר מיוחד." });
    if (boxes >= 2 && ids.indexOf("tray-mirror") === -1 && catalog["tray-mirror"]) out.push({ id: "tray-mirror", text: "מזמינות כמה מארזים? מגש מראה יעשה את ההגשה הכי בסטייל." });
    return out;
  }
  function upsellBlock(offers) {
    var wrap = el("div", "upsell"); wrap.appendChild(el("h3", "upsell-h", "אולי תרצו להוסיף"));
    offers.forEach(function (o) {
      var p = catalog[o.id], row = el("div", "upsell-row");
      var img = el("img"); img.src = "/" + p.image; img.alt = ""; img.width = 56; img.height = 56;
      var info = el("div", "upsell-info"); var nm = el("span", "upsell-name"); var nt = el("bdi", null, p.name); var pr = el("span", "upsell-price");
      if (p.was) { var ws = el("s", "price-was", "\u20aa" + p.was); ws.setAttribute("aria-label", "\u05de\u05d7\u05d9\u05e8 \u05de\u05e7\u05d5\u05e8\u05d9"); pr.appendChild(ws); pr.appendChild(document.createTextNode(" ")); pr.appendChild(el("strong", null, "\u20aa" + p.price)); } else pr.textContent = "\u20aa" + p.price;
      nm.appendChild(nt); nm.appendChild(pr); info.appendChild(nm);
      info.appendChild(el("span", "upsell-text", o.text));
      var b = el("button", "upsell-add", "הוספה"); b.type = "button"; b.setAttribute("aria-label", "הוספת " + p.name + " לעגלה");
      b.addEventListener("click", function () { add(o.id, 1); });
      row.appendChild(img); row.appendChild(info); row.appendChild(b); wrap.appendChild(row);
    });
    return wrap;
  }
  function couponForm() {
    var f = el("form", "coupon-form"); f.noValidate = true;
    var lab = el("label", null, "קוד קופון"); lab.setAttribute("for", "coupon-input");
    var row = el("div", "coupon-row"), inp = el("input"); inp.id = "coupon-input"; inp.type = "text"; inp.autocomplete = "off"; inp.autocapitalize = "characters"; inp.spellcheck = false; inp.maxLength = 40;
    var b = el("button", "coupon-btn", "החלה"); b.type = "submit";
    row.appendChild(inp); row.appendChild(b); f.appendChild(lab); f.appendChild(row);
    var msg = el("p", "coupon-msg", couponMsg); msg.setAttribute("role", "alert"); f.appendChild(msg);
    f.addEventListener("submit", function (e) { e.preventDefault(); b.disabled = true; msg.textContent = "בודקים את הקוד…"; applyCode(inp.value, false).then(function () { b.disabled = false; }); });
    return f;
  }
  function open() { drawer.classList.add("open"); backdrop.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); }
  function close() { drawer.classList.remove("open"); backdrop.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); }

  ready = fetch("/products.json").then(function (r) { return r.json(); }).then(function (d) {
    d.products.forEach(function (p) { catalog[p.id] = p; }); return d;
  });
  window.GemsCart = { upsells: function () { var o = upsellOffers(lines()); return o.length ? upsellBlock(o) : null; }, ready: ready, lines: lines, subtotal: subtotal, discount: discount, couponCode: function () { return coupon ? coupon.code : ""; }, freeShipping: function () { return !!(coupon && coupon.freeShipping); }, applyCode: applyCode, removeCoupon: removeCoupon, onChange: function (fn) { listeners.push(fn); }, clear: function () { coupon = null; save(""); write({}); }, read: read };
  document.addEventListener("DOMContentLoaded", function () {
    build();
    var live = el("div", "sr-only"); live.setAttribute("aria-live", "polite"); document.body.appendChild(live);
    document.querySelectorAll("button.buy[data-add]").forEach(function (b) {
      var qty = 1, timer, label = b.textContent.trim();
      var row = el("div", "buy-row"), minus = el("button", "buy-step", "\u2212"), plus = el("button", "buy-step", "+");
      minus.type = plus.type = "button"; minus.setAttribute("aria-label", "הפחתת כמות"); plus.setAttribute("aria-label", "הגדלת כמות");
      function paint() {
        b.textContent = label;
        if (qty > 1) { var n = document.createElement("bdi"); n.className = "buy-n"; n.dir = "ltr"; n.textContent = "\u00d7" + qty; b.appendChild(n); }
      }
      minus.addEventListener("click", function () { qty = Math.max(1, qty - 1); paint(); });
      plus.addEventListener("click", function () { qty = Math.min(20, qty + 1); paint(); });
      b.parentNode.insertBefore(row, b); row.appendChild(minus); row.appendChild(b); row.appendChild(plus);
      b.addEventListener("click", function () {
        ready.then(function () {
          var key = b.dataset.add, fp = catalog[key] && catalog[key].flavors, fmsg = document.querySelector(".pp-flavor-msg");
          if (fp) {
            var sel = document.querySelector("input[name=flavor]:checked");
            if (!sel) { if (fmsg) { fmsg.hidden = false; fmsg.scrollIntoView({ block: "center", behavior: "smooth" }); } return; }
            key += "~" + sel.value;
          }
          if (fmsg) fmsg.hidden = true;
          var n = qty; add(key, n);
          var msg = n === 1 ? "נוסף מארז אחד לעגלה" : "נוספו " + n + " מארזים לעגלה";
          b.classList.add("done"); b.textContent = msg + " \u2713"; live.textContent = msg;
          clearTimeout(timer); timer = setTimeout(function () { b.classList.remove("done"); qty = 1; paint(); }, 2400);
        });
      });
    });
    document.querySelectorAll("input[name=flavor]").forEach(function (r) { r.addEventListener("change", function () { var m = document.querySelector(".pp-flavor-msg"); if (m) m.hidden = true; }); });
    document.querySelectorAll("[data-cart-open]").forEach(function (b) { b.addEventListener("click", open); });
    // phone menu: hamburger + panel built from the existing nav links (single source of truth)
    var nav = document.querySelector(".contact-nav");
    if (nav) {
      var NS = "http://www.w3.org/2000/svg";
      var burger = el("button", "burger"); burger.type = "button"; burger.setAttribute("aria-label", "תפריט"); burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-controls", "mobile-menu");
      var sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("width", "26"); sv.setAttribute("height", "26"); sv.setAttribute("fill", "none"); sv.setAttribute("stroke", "currentColor"); sv.setAttribute("stroke-width", "1.2"); sv.setAttribute("stroke-linecap", "round"); sv.setAttribute("aria-hidden", "true");
      var pa = document.createElementNS(NS, "path"); pa.setAttribute("d", "M4 8h16M4 16h16"); sv.appendChild(pa); burger.appendChild(sv);
      nav.appendChild(burger);
      var menu = el("nav", "mobile-menu"); menu.id = "mobile-menu"; menu.setAttribute("aria-label", "תפריט ראשי"); menu.hidden = true;
      nav.querySelectorAll("a:not(.nav-logo)").forEach(function (a) { var l = el("a", null, a.textContent); l.href = a.getAttribute("href"); l.addEventListener("click", function () { setMenu(false); }); menu.appendChild(l); });
      document.body.appendChild(menu);
      function setMenu(on) { var st = document.querySelector(".contact-strip"); if (st) menu.style.top = st.getBoundingClientRect().bottom + "px"; menu.hidden = !on; burger.setAttribute("aria-expanded", on ? "true" : "false"); pa.setAttribute("d", on ? "M5 5l14 14M19 5L5 19" : "M4 8h16M4 16h16"); }
      burger.addEventListener("click", function () { setMenu(menu.hidden); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
      document.addEventListener("click", function (e) { if (!menu.hidden && !menu.contains(e.target) && !burger.contains(e.target)) setMenu(false); });
      window.addEventListener("resize", function () { if (window.innerWidth > 640) setMenu(false); });
    }
    ready.then(function () { render(); var s = saved(); if (s) applyCode(s, true); });
  });
})();
