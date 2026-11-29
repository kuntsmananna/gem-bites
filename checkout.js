(function () {
  var form = document.getElementById("co-form"), note = document.getElementById("co-note"), pay = document.getElementById("co-pay");
  var cfg;
  function iso(d) { return d.toISOString().slice(0, 10); }
  function lines() {
    var box = document.getElementById("co-lines"); box.textContent = "";
    var ls = GemsCart.lines();
    ls.forEach(function (l) {
      var r = document.createElement("div"); r.className = "co-line";
      var im = document.createElement("img"); im.src = "/" + l.p.image; im.alt = ""; im.width = 48; im.height = 48;
      var t = document.createElement("span"); t.textContent = l.p.name + " × " + l.qty;
      var p = document.createElement("strong"); p.textContent = "₪" + l.p.price * l.qty;
      r.appendChild(im); r.appendChild(t); r.appendChild(p); box.appendChild(r);
    });
    if (!ls.length) { box.textContent = "העגלה ריקה."; pay.disabled = true; }
    document.getElementById("co-sub").textContent = "₪" + GemsCart.subtotal();
  }
  function toggleAddr() {
    var ship = form.delivery.value === "משלוח";
    document.getElementById("addr").hidden = !ship;
    form.street.required = form.city.required = ship;
    document.getElementById("co-ship").textContent = ship ? "יתואם בוואטסאפ" : "ללא עלות (איסוף)";
  }
  GemsCart.ready.then(function (d) {
    cfg = d;
    var min = new Date(); min.setDate(min.getDate() + d.minDaysAhead);
    form.date.min = iso(min);
    document.getElementById("date-hint").textContent = "התאריך המוקדם ביותר: " + min.toLocaleDateString("he-IL") + " (" + d.minDaysAhead + " ימים מראש).";
    lines(); toggleAddr();
  });
  form.addEventListener("change", function (e) { if (e.target.name === "delivery") toggleAddr(); });
  form.addEventListener("submit", function (e) {
    e.preventDefault(); note.textContent = "";
    if (!GemsCart.lines().length) { note.textContent = "העגלה ריקה."; return; }
    if (!form.checkValidity()) { note.textContent = "נא למלא את כל שדות החובה ולאשר את התנאים."; form.reportValidity(); return; }
    pay.disabled = true; pay.textContent = "מעבירים לתשלום…";
    var d = new FormData(form);
    var body = { items: GemsCart.lines().map(function (l) { return { id: l.id, qty: l.qty }; }) };
    ["first", "last", "phone", "email", "delivery", "street", "city", "date", "notes"].forEach(function (k) { body[k] = d.get(k) || ""; });
    fetch("/api/create-payment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) throw new Error(x.j && x.j.error || "שגיאה");
        if (x.j.demo) { location.href = "/success?demo=1"; return; }
        location.href = x.j.url;
      })
      .catch(function (err) {
        note.textContent = "לא הצלחנו להעביר לתשלום: " + err.message + ". אפשר גם להזמין בוואטסאפ 050-3070778.";
        pay.disabled = false; pay.textContent = "לתשלום ←";
      });
  });
})();
