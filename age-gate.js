/* GEMS age gate: alcohol may only be sold to people over 18. Remembers a "yes" on this device for 30 days. */
(function () {
  var KEY = "gems_age18_v1", DAYS = 30, NO = "gems_age18_no";
  function ok() {
    try { var t = Number(localStorage.getItem(KEY)); return t > 0 && Date.now() - t < DAYS * 864e5; } catch (e) { return false; }
  }
  if (ok()) return;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function nums(parent, parts) { // "18" is wrapped so the number never flips inside Hebrew text
    parts.forEach(function (p) { if (p === 18) { var b = el("bdi", null, "18"); parent.appendChild(b); } else parent.appendChild(document.createTextNode(p)); });
  }
  function start() {
    var gate = el("div", "age-gate"), box = el("div", "age-box");
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "age-title"); box.setAttribute("aria-describedby", "age-text");
    var h = el("h2"); h.id = "age-title"; nums(h, ["היי, מכירת אלכוהול מותרת מעל גיל ", 18]);
    var p = el("p"); p.id = "age-text"; nums(p, ["הכניסה לאתר זה מיועדת למי שמלאו לו ", 18, " שנים"]);
    var row = el("div", "age-btns");
    var yes = el("button", "age-yes"); yes.type = "button"; nums(yes, ["אני מעל ", 18]);
    var no = el("button", "age-no"); no.type = "button"; nums(no, ["אני מתחת ל-", 18]);
    row.appendChild(yes); row.appendChild(no);
    box.appendChild(h); box.appendChild(p); box.appendChild(row); gate.appendChild(box);

    var hidden = [];
    function lock(on) {
      document.documentElement.classList.toggle("age-open", on);
      if (on) {
        Array.prototype.forEach.call(document.body.children, function (c) { if (c !== gate && !c.hasAttribute("inert")) { c.setAttribute("inert", ""); hidden.push(c); } });
      } else { hidden.forEach(function (c) { c.removeAttribute("inert"); }); hidden = []; }
    }
    function sorry() {
      h.textContent = "מצטערות, אי אפשר להיכנס";
      p.textContent = "מכירת אלכוהול מותרת לבני 18 ומעלה בלבד.";
      row.textContent = "";
      var back = el("button", "age-no", "לחצתי בטעות, חזרה"); back.type = "button";
      back.addEventListener("click", function () { try { sessionStorage.removeItem(NO); } catch (e) {} location.reload(); });
      row.appendChild(back); back.focus();
    }
    yes.addEventListener("click", function () {
      try { localStorage.setItem(KEY, String(Date.now())); sessionStorage.removeItem(NO); } catch (e) {}
      lock(false); gate.remove();
    });
    no.addEventListener("click", function () { try { sessionStorage.setItem(NO, "1"); } catch (e) {} sorry(); });
    gate.addEventListener("keydown", function (e) { // keep Tab inside the dialog
      if (e.key !== "Tab") return;
      var f = Array.prototype.slice.call(gate.querySelectorAll("button")); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.body.appendChild(gate); lock(true);
    var refused = false; try { refused = sessionStorage.getItem(NO) === "1"; } catch (e) {}
    if (refused) sorry(); else yes.focus({ preventScroll: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
