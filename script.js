var WA = "972503070778";
function openWA(text){ window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(text), "_blank", "noopener"); }
document.querySelectorAll("[data-product]").forEach(function(b){
  b.addEventListener("click", function(){
    openWA("היי GEMS, אני רוצה להזמין: " + b.dataset.product + "\nאשמח לפרטים על זמינות, משלוח או איסוף.");
  });
});
var form = document.getElementById("event-form");
if (form) form.addEventListener("submit", function(e){
  e.preventDefault();
  var note = document.getElementById("form-note");
  if (!form.checkValidity()) { note.textContent = "נא למלא את כל שדות החובה (*)."; form.reportValidity(); return; }
  note.textContent = "";
  var d = new FormData(form);
  var lines = [
    "היי GEMS, אשמח להצעת מחיר לאירוע:",
    "שם: " + d.get("first") + " " + d.get("last"),
    "נייד: " + d.get("phone_prefix") + "-" + d.get("phone_num"),
    d.get("email") ? "אימייל: " + d.get("email") : null,
    "סוג אירוע: " + d.get("event"),
    "מספר אורחים: " + d.get("guests"),
    "תאריך: " + d.get("date"),
    "מקום: " + d.get("place"),
    d.getAll("brand").length ? "מיתוג: " + d.getAll("brand").join(", ") : null,
    "כשרות: " + d.get("kosher"),
    "קבלה: " + d.get("delivery")
  ].filter(Boolean);
  openWA(lines.join("\n"));
});
