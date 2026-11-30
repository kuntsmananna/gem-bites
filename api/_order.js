// Signed order summary: created when the payment page is requested, checked again after Summit confirms payment.
// Signed with the Summit API key (already a server-side secret), so nobody can forge an order notification.
const crypto = require("crypto");
const secret = () => "gems-order-v1:" + (process.env.SUMIT_API_KEY || "");
const b64 = (s) => Buffer.from(s, "utf8").toString("base64url");

function sign(order) {
  const body = b64(JSON.stringify(order));
  const mac = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return body + "." + mac;
}
function verify(token) {
  try {
    const [body, mac] = String(token || "").split(".");
    if (!body || !mac) return null;
    const good = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
    const a = Buffer.from(mac), c = Buffer.from(good);
    if (a.length !== c.length || !crypto.timingSafeEqual(a, c)) return null;
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch (e) { return null; }
}
const fmtDate = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : iso);
const fmtPhone = (p) => (/^05\d{8}$/.test(p) ? p.slice(0, 3) + "-" + p.slice(3) : p);
module.exports = { sign, verify, fmtDate, fmtPhone };
