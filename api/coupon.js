// Validates a coupon for the current cart. Amounts are recomputed from products.json.
const catalog = require("../products.json");
const { apply } = require("./_coupons");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const byId = Object.fromEntries(catalog.products.map((p) => [p.id, p]));
  const subtotal = (Array.isArray(b.items) ? b.items : []).reduce((s, i) => {
    const p = byId[String((i && i.id) || "").split("~")[0]], q = Math.floor(Number(i && i.qty));
    return p && q >= 1 && q <= 50 ? s + p.price * q : s;
  }, 0);
  if (!subtotal) return res.status(200).json({ valid: false, error: "העגלה ריקה" });
  const r = apply(b.code, subtotal);
  return res.status(200).json(r.ok ? { valid: true, code: r.code, discount: r.discount, freeShipping: !!r.freeShipping, label: r.label } : { valid: false, error: r.error });
};
