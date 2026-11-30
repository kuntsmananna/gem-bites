// New-order notifications to Aviv: e-mail (Resend) and WhatsApp (Meta WhatsApp Cloud API template message).
// Each channel switches on only when its environment variables exist; a failure in one never blocks the other.
const { fmtDate, fmtPhone } = require("./_order");

function lines(o) {
  const items = (o.items || []).map((i) => `${i.name} × ${i.qty}`).join(", ");
  const where = o.delivery === "משלוח" ? `משלוח: ${o.street}, ${o.city}` : `איסוף: ${o.pickup}`;
  return { items, where };
}
function buildText(o, paymentId) {
  if (!o) return `התקבל תשלום חדש באתר (מספר תשלום ${paymentId}). פרטי ההזמנה נמצאים ב-Summit.`;
  const { items, where } = lines(o);
  return [
    `הזמנה חדשה ${o.id}`, `שם: ${o.first} ${o.last}`, `טלפון: ${fmtPhone(o.phone)}`, `מייל: ${o.email}`,
    `מארזים: ${items}`, where, `תאריך אספקה: ${fmtDate(o.date)}`,
    o.coupon ? `קופון: ${o.coupon}` : "", o.notes ? `הערות: ${o.notes}` : "", `שולם: ₪${o.total}`,
  ].filter(Boolean).join("\n");
}

async function email(o, paymentId) {
  const { RESEND_API_KEY, NOTIFY_EMAIL, NOTIFY_FROM } = process.env;
  if (!RESEND_API_KEY || !NOTIFY_EMAIL) return "skipped";
  const text = buildText(o, paymentId);
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: NOTIFY_FROM || "GEMS <onboarding@resend.dev>", to: NOTIFY_EMAIL.split(",").map((s) => s.trim()),
      subject: o ? `הזמנה חדשה ${o.id} – ₪${o.total}` : "התקבל תשלום חדש באתר",
      text, html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.7">${esc(text).replace(/\n/g, "<br>")}</div>`,
    }),
  });
  if (!r.ok) throw new Error("resend " + r.status + " " + (await r.text()).slice(0, 200));
  return "sent";
}

// Template body (create it in Meta WhatsApp Manager, language Hebrew, category Utility), 4 variables:
//   "הזמנה חדשה {{1}} מאת {{2}}. מארזים: {{3}}. אספקה: {{4}}"
async function whatsapp(o, paymentId) {
  const { WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_TO, WHATSAPP_TEMPLATE } = process.env;
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID || !WHATSAPP_TO || !WHATSAPP_TEMPLATE) return "skipped";
  const { items, where } = o ? lines(o) : { items: "פרטים ב-Summit", where: "" };
  const p = o ? [o.id, `${o.first} ${o.last}, ${fmtPhone(o.phone)}`, items, `${fmtDate(o.date)}, ${where}`] : [String(paymentId), "לקוח חדש", items, "ראו Summit"];
  const r = await fetch(`https://graph.facebook.com/v20.0/${WHATSAPP_PHONE_ID}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to: WHATSAPP_TO.replace(/\D/g, ""), type: "template",
      template: { name: WHATSAPP_TEMPLATE, language: { code: "he" }, components: [{ type: "body", parameters: p.map((t) => ({ type: "text", text: String(t).replace(/[\n\t]+/g, " ").slice(0, 300) })) }] },
    }),
  });
  if (!r.ok) throw new Error("whatsapp " + r.status + " " + (await r.text()).slice(0, 200));
  return "sent";
}

// WhatsApp ping through CallMeBot (free, unofficial) for when there is no second number for the official API.
// Deliberately short and without the customer's phone, e-mail or address: those go by e-mail and into the order system.
// Setup: Aviv messages the CallMeBot number "I allow callmebot to send me messages" and gets an apikey.
async function callmebot(o, paymentId) {
  const { CALLMEBOT_PHONE, CALLMEBOT_APIKEY } = process.env;
  if (!CALLMEBOT_PHONE || !CALLMEBOT_APIKEY) return "skipped";
  const text = o
    ? `הזמנה חדשה באתר ${o.id}\n${lines(o).items}\n${fmtDate(o.date)} · ${o.delivery}\nשולם ₪${o.total}\nהפרטים במייל ובמערכת ההזמנות`
    : `התקבל תשלום חדש באתר (${paymentId}). פרטים ב-Summit.`;
  const q = new URLSearchParams({ phone: CALLMEBOT_PHONE.replace(/[^\d+]/g, ""), text, apikey: CALLMEBOT_APIKEY });
  const r = await fetch("https://api.callmebot.com/whatsapp.php?" + q.toString());
  if (!r.ok) throw new Error("callmebot " + r.status + " " + (await r.text()).slice(0, 200));
  return "sent";
}

async function notify(o, paymentId) {
  const out = {};
  for (const [k, fn] of [["email", email], ["whatsapp", whatsapp], ["callmebot", callmebot]]) {
    try { out[k] = await fn(o, paymentId); } catch (e) { out[k] = "failed"; console.error("notify " + k + " failed:", e.message); }
  }
  return out;
}
module.exports = { notify, buildText };
