// Confirms with Summit that a payment really succeeded (the success page never trusts the URL alone).
module.exports = async (req, res) => {
  const id = String(req.query.id || "").replace(/[^\w-]/g, "").slice(0, 64);
  const { SUMIT_COMPANY_ID, SUMIT_API_KEY } = process.env;
  if (!id || !SUMIT_COMPANY_ID || !SUMIT_API_KEY) return res.status(200).json({ paid: false });
  try {
    const r = await fetch("https://api.sumit.co.il/billing/payments/get/", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Credentials: { CompanyID: Number(SUMIT_COMPANY_ID), APIKey: SUMIT_API_KEY }, PaymentID: Number(id) }),
    });
    const j = await r.json();
    const p = j && j.Data && j.Data.Payment;
    return res.status(200).json({ paid: !!(p && p.ValidPayment) });
  } catch (e) {
    console.error("verify error", e);
    return res.status(200).json({ paid: false });
  }
};
