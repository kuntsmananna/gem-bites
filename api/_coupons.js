// Coupon codes live ONLY on the server (this file is not served to browsers).
// Add a code like:
//   "SUMMER10": { percent: 10 },                       // 10% off the packages
//   "WELCOME50": { amount: 50, minSubtotal: 300 },      // ₪50 off orders of ₪300+
//   "HAPPY": { percent: 5, expires: "2026-12-31" },     // optional expiry (inclusive)
// Discounts apply to the products only, never to shipping.
const COUPONS = {
  // 20% off the products (never shipping). Codes are matched case-insensitively, so keys must be UPPERCASE.
  "FRIENDS20": { percent: 20 },
  // TEMPORARY payment-test code: the whole order costs 1 shekel (shipping waived).
  // Refused in production (apply() checks VERCEL_ENV), so it only works on preview deployments; delete it when testing is done.
  "TEST1": { payTotal: 1, testOnly: true, expires: "2027-03-01" },
};

function apply(rawCode, subtotal) {
  const code = String(rawCode || "").trim().toUpperCase().slice(0, 40);
  if (!code) return { ok: false, error: "נא להזין קוד קופון" };
  const c = COUPONS[code];
  if (!c) return { ok: false, error: "קוד הקופון לא תקין" };
  if (c.testOnly && process.env.VERCEL_ENV === "production") return { ok: false, error: "קוד הקופון לא תקין" };
  if (c.expires && new Date().toISOString().slice(0, 10) > c.expires) return { ok: false, error: "תוקף הקופון פג" };
  if (c.minSubtotal && subtotal < c.minSubtotal) return { ok: false, error: `הקופון תקף להזמנה מ-₪${c.minSubtotal}` };
  if (c.payTotal != null) { const d = Math.max(0, subtotal - c.payTotal); return { ok: true, code, discount: d, freeShipping: true, label: `\u20aa${c.payTotal}` }; }
  let discount = c.percent ? Math.round(subtotal * c.percent) / 100 : c.amount || 0;
  discount = Math.max(0, Math.min(discount, subtotal));
  return { ok: true, code, discount, freeShipping: false, label: c.percent ? `${c.percent}%` : `₪${c.amount}` };
}
module.exports = { apply, COUPONS };
