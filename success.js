(function () {
  var q = new URLSearchParams(location.search);
  var title = document.getElementById("ok-title"), text = document.getElementById("ok-text");
  function done(ok, t, p) { title.textContent = t; text.textContent = p; if (ok) GemsCart.clear(); else document.getElementById("ok").classList.add("bad"); }
  if (q.get("demo")) { done(true, "מצב הדגמה: לא בוצע חיוב", "התשלום עוד לא מחובר ל-Summit, ולכן ההזמנה הזו לא נקלטה."); return; }
  var id = q.get("OG-PaymentID");
  if (!id) { done(false, "לא נמצאה הזמנה", "אם שילמתם והגעתם לכאן בטעות, דברו איתנו בוואטסאפ 050-3070778."); return; }
  var token = ""; try { token = localStorage.getItem("gems_pending_order") || ""; } catch (e) {}
  fetch("/api/verify-payment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: id, token: token }) }).then(function (r) { return r.json(); }).then(function (j) {
    if (j.paid) { try { localStorage.removeItem("gems_pending_order"); } catch (e) {} }
    if (j.paid) done(true, "התשלום התקבל, תודה!", "ההזמנה נקלטה. שלחנו קבלה למייל ונחזור אליכם בוואטסאפ לתיאום האספקה.");
    else done(false, "התשלום לא אושר", "לא חויבתם. אפשר לנסות שוב מהקופה או להזמין בוואטסאפ 050-3070778.");
  }).catch(function () { done(false, "לא הצלחנו לאמת את התשלום", "אם חויבתם, דברו איתנו בוואטסאפ 050-3070778 ונסדר."); });
})();
