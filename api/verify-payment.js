// Confirms with Summit that a payment really succeeded (the success page never trusts the URL alone),
// then notifies Aviv once per payment (e-mail + WhatsApp, whichever channels are configured).
const { verify } = require("./_order");
const { notify } = require("./_notify");
const done = new Set();

// Hands the paid order to the internal order system (Jimgem). Needs ORDER_INTAKE_URL + ORDER_INTAKE_SECRET;
// without them it does nothing. Failures are logged, never shown to the customer; the intake dedupes by order id.
async function pushToOrderSystem(ord, paymentId) {
  const { ORDER_INTAKE_URL, ORDER_INTAKE_SECRET } = process.env;
  if (!ord || !ORDER_INTAKE_URL || !ORDER_INTAKE_SECRET) return;
  try {
    const r = await fetch(ORDER_INTAKE_URL, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${ORDER_INTAKE_SECRET}` },
      body: JSON.stringify({ ...ord, orderId: ord.id, paymentId }),
    });
    if (!r.ok) console.error("order intake refused", r.status, await r.text());
  } catch (e) { console.error("order intake error", e); }
}   // best-effort de-duplication inside one running instance

module.exports = async (req, res) => {
  const b = req.method === "POST" ? (typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {}) : {};
  const id = String(b.id || req.query.id || "").replace(/[^\w-]/g, "").slice(0, 64);
  const { SUMIT_COMPANY_ID, SUMIT_API_KEY } = process.env;
  if (!id || !SUMIT_COMPANY_ID || !SUMIT_API_KEY) return res.status(200).json({ paid: false });
  try {
    const r = await fetch("https://api.sumit.co.il/billing/payments/get/", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Credentials: { CompanyID: Number(SUMIT_COMPANY_ID), APIKey: SUMIT_API_KEY }, PaymentID: Number(id) }),
    });
    const j = await r.json();
    const p = j && j.Data && j.Data.Payment;
    const paid = !!(p && p.ValidPayment);
    let notified = null;
    if (paid && req.method === "POST" && !done.has(id)) {
      done.add(id);
      const ord = verify(b.token);
      notified = await notify(ord, id);   // no/invalid token -> short "payment received" notice
      await pushToOrderSystem(ord, id);
    }
    return res.status(200).json({ paid, notified });
  } catch (e) {
    console.error("verify error", e);
    return res.status(200).json({ paid: false });
  }
};
