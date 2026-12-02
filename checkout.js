(function () {
  var form = document.getElementById("co-form"), note = document.getElementById("co-note"), pay = document.getElementById("co-pay");
  var WA = "972503070778", cfg, TA = "תל אביב-יפו";
  function iso(d) { function z(n) { return (n < 10 ? "0" : "") + n; } return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); }
  function addBusinessDays(from, n) { var x = new Date(from.getFullYear(), from.getMonth(), from.getDate()); while (n > 0) { x.setDate(x.getDate() + 1); var w = x.getDay(); if (w !== 5 && w !== 6) n--; } return x; }
  function mode() { return form.delivery.value; }
  function shipCost() { return mode() === "משלוח" && !GemsCart.freeShipping() ? cfg.shipping.telAviv : 0; }
  function lines() {
    var box = document.getElementById("co-lines"); box.textContent = "";
    var ls = GemsCart.lines();
    ls.forEach(function (l) {
      var r = document.createElement("div"); r.className = "co-line";
      var im = document.createElement("img"); im.src = "/" + l.p.image; im.alt = ""; im.width = 48; im.height = 48;
      var t = document.createElement("span"); var nb = document.createElement("bdi"); nb.textContent = l.p.name; var q = document.createElement("bdi"); q.dir = "ltr"; q.textContent = "\u00d7" + l.qty; t.appendChild(nb); t.appendChild(document.createTextNode(" ")); t.appendChild(q);
      var p = document.createElement("strong"); if (l.p.was) { var ws = document.createElement("s"); ws.className = "price-was"; ws.textContent = "\u20aa" + l.p.was * l.qty; p.appendChild(ws); p.appendChild(document.createTextNode(" ")); } p.appendChild(document.createTextNode("\u20aa" + l.p.price * l.qty)); if (l.p.note) { var nn = document.createElement("small"); nn.className = "row-note"; nn.textContent = l.p.note; t.appendChild(nn); }
      r.appendChild(im); r.appendChild(t); r.appendChild(p); box.appendChild(r);
    });
    if (!ls.length) { box.textContent = "העגלה ריקה."; pay.disabled = true; }
    document.getElementById("co-sub").textContent = "₪" + GemsCart.subtotal();
  }
  function refresh() {
    var m = mode(), addr = document.getElementById("addr"), city = form.city;
    // The two pickup rows are the choice; the select below only carries it to the form data.
    document.getElementById("pickup-wrap").hidden = true;
    var pk = form.querySelector("[name=delivery]:checked");
    if (pk && pk.dataset.pickup) form.pickup.value = pk.dataset.pickup;
    document.getElementById("elsewhere-hint").hidden = m !== "מחוץ";
    document.getElementById("delivery-warning").hidden = m === "איסוף";
    addr.hidden = m === "איסוף";
    form.street.required = city.required = m !== "איסוף";
    city.readOnly = false;
    if (m === "משלוח" && !city.value.trim()) city.value = TA;
    if (m === "מחוץ" && city.value === TA) city.value = "";
    document.getElementById("co-ship").textContent = m === "משלוח" ? (GemsCart.freeShipping() ? "חינם" : "₪" + cfg.shipping.telAviv) : m === "איסוף" ? "חינם" : "יתואם בוואטסאפ";
    var disc = GemsCart.discount(), code = GemsCart.couponCode();
    document.getElementById("co-disc-row").hidden = !disc;
    document.getElementById("co-disc-label").textContent = "הנחה";
    document.getElementById("co-disc").textContent = "\u2212\u20aa" + disc;
    var total = GemsCart.subtotal() - disc + shipCost();
    document.getElementById("co-total").textContent = "₪" + total + (m === "מחוץ" ? " + משלוח" : "");
    pay.textContent = m === "מחוץ" ? "לתיאום בוואטסאפ ←" : "לתשלום ←";
  }
  function upsellBox() {
    var box = document.getElementById("co-upsell"); if (!box) return;
    box.textContent = ""; var b = GemsCart.upsells(); if (b) box.appendChild(b);
  }
  function couponBox() {
    var box = document.getElementById("co-coupon"); if (!box) return;
    box.textContent = "";
    if (GemsCart.couponCode()) {
      var row = document.createElement("div"); row.className = "cart-sum coupon-applied";
      var s = document.createElement("span"); s.textContent = "קופון " + GemsCart.couponCode();
      var b = document.createElement("button"); b.type = "button"; b.className = "link"; b.textContent = "הסרה"; b.addEventListener("click", GemsCart.removeCoupon);
      row.appendChild(s); row.appendChild(b); box.appendChild(row); return;
    }
    var f = document.createElement("form"); f.className = "coupon-form"; f.noValidate = true;
    var l = document.createElement("label"); l.htmlFor = "co-coupon-input"; l.textContent = "קוד קופון";
    var r = document.createElement("div"); r.className = "coupon-row";
    var i = document.createElement("input"); i.id = "co-coupon-input"; i.type = "text"; i.autocomplete = "off"; i.maxLength = 40;
    var bt = document.createElement("button"); bt.type = "submit"; bt.className = "coupon-btn"; bt.textContent = "החלה";
    var m = document.createElement("p"); m.className = "coupon-msg"; m.setAttribute("role", "alert");
    r.appendChild(i); r.appendChild(bt); f.appendChild(l); f.appendChild(r); f.appendChild(m);
    f.addEventListener("submit", function (e) { e.preventDefault(); bt.disabled = true; GemsCart.applyCode(i.value, true).then(function (ok) { bt.disabled = false; if (!ok) m.textContent = "קוד הקופון לא תקין או שאינו תקף להזמנה זו"; }); });
    box.appendChild(f);
  }
  GemsCart.onChange(function () { if (cfg) { lines(); refresh(); couponBox(); upsellBox(); } });
  GemsCart.ready.then(function (d) {
    cfg = d;
    var min = addBusinessDays(new Date(), d.minBusinessDays);
    form.date.min = iso(min);
    var dh = document.getElementById("date-hint"); dh.textContent = d.minBusinessDays + " ימי עסקים מראש. התאריך המוקדם ביותר: ";
    var db = document.createElement("bdi"); db.dir = "ltr"; db.textContent = min.toLocaleDateString("he-IL"); dh.appendChild(db); dh.appendChild(document.createTextNode("."));
    lines(); refresh(); couponBox(); upsellBox();
  });
  function isTA(v) { var s = String(v || "").toLowerCase().replace(/[\s\-\u05be.,'"\u05f3\u05f4]/g, ""); return /תלאביב|יפו|telaviv|jaffa|yafo/.test(s); }
  var dlg = document.getElementById("city-dialog");
  function cityDialog() {
    if (!dlg) return;
    var lines = GemsCart.lines().map(function (l) { return "\u2022 " + l.p.name + " \u00d7 " + l.qty; });
    var msg = ["\u05d4\u05d9\u05d9 GEMS, \u05d0\u05e9\u05de\u05d7 \u05dc\u05ea\u05d0\u05dd \u05de\u05e9\u05dc\u05d5\u05d7 \u05dc" + form.city.value.trim() + ":"].concat(lines).join("\n");
    document.getElementById("cd-wa").href = "https://wa.me/972503070778?text=" + encodeURIComponent(msg);
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  function closeDialog() { if (!dlg) return; if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  if (dlg) { document.getElementById("cd-close").addEventListener("click", function () { closeDialog(); form.city.focus(); }); dlg.addEventListener("click", function (e) { if (e.target === dlg) closeDialog(); }); }
  function pick(v) { var r = form.querySelector('[name=delivery][value="' + v + '"]'); if (r) r.checked = true; refresh(); }
  form.city.addEventListener("change", function () {
    var m = mode(), v = form.city.value.trim();
    if (m === "איסוף" || !v) return;
    if (isTA(v)) { if (m === "מחוץ") pick("משלוח"); return; }
    if (m === "משלוח") pick("מחוץ");
    cityDialog();
  });
  form.addEventListener("change", function (e) { if (e.target.name === "delivery") refresh(); });
  function whatsapp(d) {
    var rows = GemsCart.lines().map(function (l) { return "• " + l.p.name + " × " + l.qty + " (₪" + l.p.price * l.qty + ")"; });
    var msg = ["היי GEMS, אשמח להזמין עם משלוח מחוץ לתל אביב:"].concat(rows, [
      "סכום מארזים: ₪" + GemsCart.subtotal(),
      "שם: " + d.get("first") + " " + d.get("last"), "נייד: " + d.get("phone_prefix") + "-" + d.get("phone_num"),
      "כתובת: " + d.get("street") + ", " + d.get("city"), "תאריך: " + d.get("date"),
      d.get("notes") ? "הערה: " + d.get("notes") : ""]).filter(Boolean).join("\n");
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); note.textContent = "";
    if (!GemsCart.lines().length) { note.textContent = "העגלה ריקה."; return; }
    if (!form.checkValidity()) { note.textContent = "נא למלא את כל שדות החובה ולאשר את התנאים."; form.reportValidity(); return; }
    var d = new FormData(form);
    if (mode() === "משלוח" && !isTA(form.city.value)) { pick("מחוץ"); cityDialog(); return; }
    if (mode() === "מחוץ") { whatsapp(d); return; }
    pay.disabled = true; pay.textContent = "מעבירים לתשלום…";
    var body = { items: GemsCart.lines().map(function (l) { return { id: l.id, qty: l.qty }; }) };
    ["first", "last", "email", "delivery", "pickup", "street", "city", "date", "notes"].forEach(function (k) { body[k] = d.get(k) || ""; });
    body.phone = d.get("phone_prefix") + d.get("phone_num");
    body.coupon = GemsCart.couponCode();
    fetch("/api/create-payment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) throw new Error(x.j && x.j.error || "שגיאה");
        if (x.j.token) { try { localStorage.setItem("gems_pending_order", x.j.token); } catch (e) {} }
        if (x.j.demo) { location.href = "/success?demo=1"; return; }
        location.href = x.j.url;
      })
      .catch(function (err) {
        note.textContent = "לא הצלחנו להעביר לתשלום: " + err.message + ". אפשר גם להזמין בוואטסאפ 050-3070778.";
        pay.disabled = false; refresh();
      });
  });
})();
