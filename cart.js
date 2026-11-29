/* GEMS cart: localStorage + slide-in drawer. Prices are display-only; the server re-prices from products.json. */
(function () {
  var KEY = "gems_cart_v1", catalog = {}, bundles = {}, ready;
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function write(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} render(); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function lines() {
    var c = read();
    return Object.keys(c).filter(function (id) { return catalog[id] && c[id] > 0; })
      .map(function (id) { return { id: id, qty: c[id], p: catalog[id] }; });
  }
  function subtotal() { return lines().reduce(function (s, l) { return s + l.p.price * l.qty; }, 0); }
  function count() { return lines().reduce(function (s, l) { return s + l.qty; }, 0); }
  function setQty(id, q) { var c = read(); if (q <= 0) delete c[id]; else c[id] = Math.min(q, 50); write(c); }
  function addMany(ids) { var c = read(); ids.forEach(function (id) { if (catalog[id]) c[id] = Math.min((c[id] || 0) + 1, 50); }); write(c); open(); }
  function add(id) { var c = read(); setQty(id, (c[id] || 0) + 1); open(); }

  var drawer, backdrop, body, foot;
  function build() {
    backdrop = el("div", "cart-backdrop"); backdrop.addEventListener("click", close);
    drawer = el("aside", "cart-drawer"); drawer.setAttribute("aria-label", "העגלה שלי"); drawer.setAttribute("aria-hidden", "true");
    var head = el("div", "cart-head"); head.appendChild(el("h2", null, "העגלה שלי"));
    var x = el("button", "cart-x", "×"); x.type = "button"; x.setAttribute("aria-label", "סגירה"); x.addEventListener("click", close); head.appendChild(x);
    drawer.appendChild(head);
    drawer.appendChild(el("p", "cart-note", "הזמנה מראש, עד 4 ימים לפני האספקה. תאריך האספקה נבחר בקופה."));
    body = el("div", "cart-body"); drawer.appendChild(body);
    foot = el("div", "cart-foot"); drawer.appendChild(foot);
    document.body.appendChild(backdrop); document.body.appendChild(drawer);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }
  function render() {
    var n = count();
    document.querySelectorAll(".cart-count").forEach(function (b) { b.textContent = n; b.hidden = n === 0; });
    if (!body) return;
    body.textContent = ""; foot.textContent = "";
    var ls = lines();
    if (!ls.length) { body.appendChild(el("p", "cart-empty", "העגלה ריקה. בחרו מארז ←")); return; }
    ls.forEach(function (l) {
      var row = el("div", "cart-row");
      var img = el("img"); img.src = "/" + l.p.image; img.alt = l.p.name; img.width = 72; img.height = 72; row.appendChild(img);
      var info = el("div", "cart-info");
      var top = el("div", "cart-top"); top.appendChild(el("span", null, l.p.name)); top.appendChild(el("strong", null, "₪" + l.p.price * l.qty)); info.appendChild(top);
      var ctl = el("div", "cart-ctl"), q = el("div", "qty");
      [["−", -1, "הפחתה"], [String(l.qty), 0], ["+", 1, "הוספה"]].forEach(function (s) {
        if (!s[1]) { q.appendChild(el("span", null, s[0])); return; }
        var b = el("button", null, s[0]); b.type = "button"; b.setAttribute("aria-label", s[2]);
        b.addEventListener("click", function () { setQty(l.id, l.qty + s[1]); }); q.appendChild(b);
      });
      ctl.appendChild(q);
      var rm = el("button", "link", "הסרה"); rm.type = "button"; rm.addEventListener("click", function () { setQty(l.id, 0); }); ctl.appendChild(rm);
      info.appendChild(ctl); row.appendChild(info); body.appendChild(row);
    });
    var sub = el("div", "cart-sum"); sub.appendChild(el("span", null, "סכום ביניים")); sub.appendChild(el("strong", null, "₪" + subtotal())); foot.appendChild(sub);
    foot.appendChild(el("p", "cart-ship", "משלוח בתל אביב ₪60 · איסוף חינם. נבחר בקופה."));
    var go = el("a", "btn-dark cart-go", "מעבר לקופה ←"); go.href = "/checkout"; foot.appendChild(go);
  }
  function open() { drawer.classList.add("open"); backdrop.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); }
  function close() { drawer.classList.remove("open"); backdrop.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); }

  ready = fetch("/products.json").then(function (r) { return r.json(); }).then(function (d) {
    d.products.forEach(function (p) { catalog[p.id] = p; }); bundles = d.bundles || {}; return d;
  });
  window.GemsCart = { ready: ready, lines: lines, subtotal: subtotal, clear: function () { write({}); }, read: read };
  document.addEventListener("DOMContentLoaded", function () {
    build();
    document.querySelectorAll("[data-add]").forEach(function (b) { b.addEventListener("click", function () { ready.then(function () { add(b.dataset.add); }); }); });
    document.querySelectorAll("[data-add-bundle]").forEach(function (b) { b.addEventListener("click", function () { ready.then(function () { addMany(bundles[b.dataset.addBundle] || []); }); }); });
    ready.then(function () { document.querySelectorAll("[data-bundle-price]").forEach(function (el) { var ids = bundles[el.dataset.bundlePrice] || []; if (ids.length) el.textContent = "\u20aa" + ids.reduce(function (s, i) { return s + (catalog[i] ? catalog[i].price : 0); }, 0); }); });
    document.querySelectorAll("[data-cart-open]").forEach(function (b) { b.addEventListener("click", open); });
    ready.then(render);
  });
})();
