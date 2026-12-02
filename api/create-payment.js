// Creates a hosted payment page at Summit (sumit.co.il) and returns its URL.
// Prices are re-computed here from products.json; nothing from the browser is trusted for amounts.
// Without SUMIT_COMPANY_ID / SUMIT_API_KEY it runs in demo mode and charges nothing.
const catalog = require("../products.json");
const coupons = require("./_coupons");
const order = require("./_order");

const clean = (v, max = 200) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  const byId = Object.fromEntries(catalog.products.map((p) => [p.id, p]));
  // A cart key is "<product>" or, for a product sold in flavours, "<product>~<flavour key>".
  const lines = (Array.isArray(b.items) ? b.items : [])
    .map((i) => { const [id, fk] = String((i && i.id) || "").split("~"); const p = byId[id]; return { p, fk, flavor: p && p.flavors ? p.flavors.find((f) => f.key === fk) : null, qty: Math.floor(Number(i && i.qty)) }; })
    .filter((l) => l.p && l.qty >= 1 && l.qty <= 50);
  if (!lines.length) return res.status(400).json({ error: "העגלה ריקה" });
  if (lines.some((l) => (l.p.flavors && !l.flavor) || (!l.p.flavors && l.fk))) return res.status(400).json({ error: "נא לבחור טעם למארז" });
  const lineName = (l, forSummit) => (forSummit ? l.p.summitName || l.p.name : l.p.name) + (l.flavor ? " \u2013 " + l.flavor.name : "");
  // Offer items (special-price upsells): max one each, and only together with a regular product.
  if (lines.some((l) => l.p.offer && l.qty > (l.p.maxQty || 1)) || !lines.some((l) => !l.p.offer)) return res.status(400).json({ error: "העגלה לא תקינה" });

  const first = clean(b.first, 60), last = clean(b.last, 60), phone = clean(b.phone, 30).replace(/\D/g, ""), email = clean(b.email, 120);
  if (!first || !last || !/^05[0-58]\d{7}$/.test(phone) || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: "פרטים חסרים" });
  // "מחוץ" (delivery outside Tel Aviv) is arranged on WhatsApp at a different price, never paid here.
  if (b.delivery !== "משלוח" && b.delivery !== "איסוף") return res.status(400).json({ error: "משלוח מחוץ לתל אביב מתואם בוואטסאפ" });
  const delivery = b.delivery;
  const pickup = catalog.pickupPoints.includes(b.pickup) ? b.pickup : "";
  if (delivery === "איסוף" && !pickup) return res.status(400).json({ error: "נא לבחור נקודת איסוף" });
  const date = clean(b.date, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: "תאריך לא תקין" });
  // 5 business days ahead (Israel: Sunday-Thursday are business days), counted from today in Jerusalem.
  const today = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date()) + "T00:00:00Z");
  const min = new Date(today);
  for (let n = catalog.minBusinessDays; n > 0;) { min.setUTCDate(min.getUTCDate() + 1); const wd = min.getUTCDay(); if (wd !== 5 && wd !== 6) n--; }
  if (new Date(date + "T00:00:00Z") < min) return res.status(400).json({ error: `הזמנה מראש, לפחות ${catalog.minBusinessDays} ימי עסקים` });
  if (delivery === "משלוח" && !clean(b.street)) return res.status(400).json({ error: "חסרה כתובת" });
  if (delivery === "משלוח" && !/תלאביב|יפו|telaviv|jaffa|yafo/i.test(clean(b.city).replace(/[\s\-\u05be.,'"\u05f3\u05f4]/g, ""))) return res.status(400).json({ error: "משלוח לעיר אחרת מתואם בוואטסאפ" });

  let shipping = delivery === "משלוח" ? catalog.shipping.telAviv : 0;
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
  let discount = 0, couponCode = "";
  if (clean(b.coupon, 40)) {
    const r = coupons.apply(b.coupon, subtotal);
    if (!r.ok) return res.status(400).json({ error: r.error });
    discount = r.discount; couponCode = r.code;
    if (r.freeShipping) shipping = 0;
  }
  const total = subtotal - discount + shipping;
  const { SUMIT_COMPANY_ID, SUMIT_API_KEY, SITE_URL } = process.env;
  if (!SUMIT_COMPANY_ID || !SUMIT_API_KEY) return res.status(200).json({ demo: true, total });

  const origin = SITE_URL || `https://${req.headers.host}`;
  const orderId = "GEMS-" + Date.now().toString(36).toUpperCase();
  const description = [
    `הזמנה ${orderId}`, `${delivery} בתאריך ${order.fmtDate(date)}`,
    delivery === "משלוח" ? `כתובת: ${clean(b.street)}, תל אביב-יפו` : `נקודת איסוף: ${pickup}`,
    `טלפון: ${order.fmtPhone(phone)}`, `מייל: ${email}`,
    couponCode && `קופון: ${couponCode} (-₪${discount})`,
    clean(b.notes, 300) && `הערה: ${clean(b.notes, 300)}`,
  ].filter(Boolean).join(" | ");

  // NOTE: field names follow Summit's "billing/payments/beginredirect" API as I know it;
  // confirm against https://app.sumit.co.il/developers/api/ with one real test payment.
  const payload = {
    Credentials: { CompanyID: Number(SUMIT_COMPANY_ID), APIKey: SUMIT_API_KEY },
    Customer: { Name: `${first} ${last}`, Phone: phone, EmailAddress: email, Address: delivery === "משלוח" ? clean(b.street) : "", City: delivery === "משלוח" ? "תל אביב-יפו" : "", ExternalIdentifier: phone },
    Items: lines.map((l) => ({ Item: { Name: lineName(l, true) }, Quantity: l.qty, UnitPrice: l.p.price }))
      .concat(discount ? [{ Item: { Name: `קופון ${couponCode}` }, Quantity: 1, UnitPrice: -discount }] : [])
      .concat(shipping ? [{ Item: { Name: "משלוח בתל אביב" }, Quantity: 1, UnitPrice: shipping }] : []),
    VATIncluded: true,
    DocumentDescription: description,
    ExternalIdentifier: orderId,
    RedirectURL: `${origin}/success`,
    CancelRedirectURL: `${origin}/checkout`,
    SendDocumentByEmail: true,
  };
  try {
    const r = await fetch("https://api.sumit.co.il/billing/payments/beginredirect/", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    const j = await r.json();
    const url = j && j.Data && j.Data.RedirectURL;
    if (!url) { console.error("Summit refused", j && j.UserErrorMessage); return res.status(502).json({ error: "שירות התשלום לא זמין כרגע" }); }
    const token = order.sign({
      id: orderId, items: lines.map((l) => ({ id: l.p.id, flavor: l.flavor ? l.flavor.key : "", name: lineName(l, false), qty: l.qty, price: l.p.price })), shipping, first, last, phone, email, delivery,
      pickup, street: delivery === "משלוח" ? clean(b.street) : "", city: delivery === "משלוח" ? "תל אביב-יפו" : "",
      date, notes: clean(b.notes, 300), coupon: couponCode, total,
    });
    return res.status(200).json({ url, token });
  } catch (e) {
    console.error("Summit error", e);
    return res.status(502).json({ error: "שירות התשלום לא זמין כרגע" });
  }
};
