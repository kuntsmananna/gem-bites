"""Generates product/<id>.html from products.json + tools/product-content.json.
Run from the repo root:  python3 tools/build_products.py"""
import json, re, html, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
cat = json.load(open(root/"products.json", encoding="utf-8"))
content = json.load(open(root/"tools/product-content.json", encoding="utf-8"))
shell = open(root/"faq.html", encoding="utf-8").read()
head = shell[:shell.index("<main")]
tail = shell[shell.index("</main>")+len("</main>"):]
def absolutize(t):  # pages live in /product/, so every relative URL becomes root-relative
    return re.sub(r'(href|src)="(?!/|https?:|#|mailto:|tel:)([^"]+)"', r'\1="/\2"', t)
head, tail = absolutize(head), absolutize(tail)
head = re.sub(r'<a class="brand-mini".*?</a>\s*', "", head, flags=re.S)   # product pages have no "EAT YOUR DRINK!" strip
e = html.escape
extra_images = {"single-9": ["images/p-single-9-2.webp", "images/p-single-9-3.webp"]}
out = root/"product"; out.mkdir(exist_ok=True)
for p in cat["products"]:
    pid = p["id"]; c = content.get(pid)
    if not c: continue
    name = p["name"]; imgs = [p["image"]] + extra_images.get(pid, [])
    price = f'<span class="now">₪{p["price"]}</span>' + (f' <span class="was" aria-label="מחיר מקורי">₪{p["was"]}</span>' if p.get("was") else "")
    thumbs = "" if len(imgs) < 2 else '<div class="pp-thumbs">' + "".join(
        f'<button type="button" class="pp-thumb{" on" if k==0 else ""}" data-src="/{i}" aria-label="תמונה {k+1}"><img src="/{i}" alt="" width="60" height="60"></button>' for k, i in enumerate(imgs)) + "</div>"
    desc = "".join(f"<p>{e(x)}</p>" for x in c["desc"])
    inc = (f'<h2 class="pp-h">{e(c["includesTitle"])}</h2><ul class="pp-list">' + "".join((f'<li><a href="{e(x[1])}">{e(x[0])}</a></li>' if isinstance(x, list) else f"<li>{e(x)}</li>") for x in c["includes"]) + "</ul>") if c["includes"] else ""
    if p.get("flavors"):   # a flavour must be chosen before the box goes into the cart: the list becomes a picker
        inc = (f'<fieldset class="pp-flavors"><legend class="pp-h">{e(c["includesTitle"].replace("קוביות בטעם אחד של:", "קוביות. בחרו טעם:"))}*</legend>'
               + "".join(f'<label class="opt"><input type="radio" name="flavor" value="{e(f["key"])}"> <span>{e(f["name"])}</span></label>' for f in p["flavors"])
               + '</fieldset><p class="pp-flavor-msg" role="alert" hidden>נא לבחור טעם לפני ההוספה לעגלה.</p>')
    notes = "".join(f'<p class="pp-note"><strong>{e(a)}:</strong> {e(b)}</p>' for a, b in c["notes"])
    buy = f'<button class="buy" data-add="{pid}">הוספה לעגלה</button>'
    buy_top, buy_bottom = ("", f"      {buy}\n") if p.get("flavors") else (f"      {buy}\n", "")   # a flavoured box is bought after the flavour is chosen
    main = f'''<main class="pp">
  <nav class="pp-crumbs" aria-label="נתיב"><a href="/">עמוד הבית</a><span aria-hidden="true">›</span><a href="/#products">מוצרים</a><span aria-hidden="true">›</span><span aria-current="page">{e(name)}</span></nav>
  <div class="pp-grid">
    <div class="pp-info">
      <div class="pp-title"><h1>{e(name)}</h1><p class="pp-price">{price}</p></div>
{buy_top}      <div class="pp-desc">{desc}</div>
      {inc}
{buy_bottom}      <div class="pp-notes">{notes}</div>
    </div>
    <div class="pp-media">
      <div class="pp-main"><img id="pp-main" src="/{imgs[0]}" alt="{e(name)}" width="900" height="900"></div>
      {thumbs}
    </div>
  </div>
</main>
<script src="/product.js" defer></script>'''
    page = re.sub(r"<title>.*?</title>", f"<title>{e(name)} | GEMS</title>", head, 1)
    page = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(c["desc"][0])}">', page, 1)
    (out/f"{pid}.html").write_text(page + main + tail, encoding="utf-8")
print("built", len(list(out.glob("*.html"))), "product pages")
