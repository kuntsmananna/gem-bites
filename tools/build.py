import re, html, pathlib
WA = "972503070778"
SCR = "./"

products = [
 ("30 GEMS Signature Box", 450, None, "04.webp"),
 ("30 GEMS Fresh Box", 410, None, "05.webp"),
 ("30 GEMS Hot Box", 410, None, "06.webp"),
 ("12 GEMS Mocktail Box", 90, None, "07.webp"),
 ("12 GEMS Mix Box", 180, None, "08.webp"),
 ("12 GEMS Fresh Box", 150, None, "09.webp"),
 ("12 GEMS Hot Box", 150, None, "10.webp"),
 ("9 GEMS Mix Box", 135, None, "11.webp"),
 ("9 GEMS מארז טעם אחד", 120, None, "12.gif"),
 ("GEMS Gift Card", 100, None, "14.webp"),
 ("מגש שקוף 3 קומות", 350, None, "15.webp"),
 ("מגש מראה מרובע", 60, None, "17.webp"),
]
def card(n, reg, sale, img):
    price = (f'<span class="was">₪{reg}</span> <span class="now">₪{sale}</span>' if sale else f'<span class="now">₪{reg}</span>')
    return f'''<article class="card">
  <div class="card-img"><img src="images/{img}" alt="{html.escape(n)}" loading="lazy" width="600" height="600"></div>
  <h3>{html.escape(n)}</h3>
  <p class="price">{price}</p>
  <button class="buy" data-product="{html.escape(n)}">אני רוצה את זה</button>
</article>'''
cards = "\n".join(card(*p) for p in products)
gallery = "\n".join(f'<img src="images/{i}.webp" alt="GEMS Cocktail Bites" loading="lazy">' for i in ["18","19","20","21","23","26","29","30"])

HEAD = '''<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="images/02.webp"><meta property="og:locale" content="he_IL">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;700&family=Inter:wght@200;300;400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="top">
  <a class="logo" href="/" aria-label="GEMS">GEMS</a>
  <a class="tagline" href="/">EAT YOUR DRINK!</a>
  <nav><a href="/#products">מארזים</a><a href="/#events">אירועים</a><a href="/#faq">שאלות</a></nav>
  <button class="cart-btn" type="button" data-cart-open aria-label="פתיחת העגלה"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 8h14l-1.2 11H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg><span>העגלה</span><span class="cart-count" hidden>0</span></button>
</header>
'''
FOOT = '''<footer>
  <p class="warn">אזהרה: מכיל אלכוהול – נא להנות באחריות</p>
  <p class="small">*הג׳לי מכיל אלכוהול – מומלץ להימנע מאכילה מופרזת.</p>
  <p class="small">© 2026 GEMS. כל הזכויות שמורות.</p>
  <p class="links"><a href="/terms.html">תנאי שימוש</a> · <a href="/privacy.html">מדיניות פרטיות</a> · <a href="https://wa.me/%s">וואטסאפ 050-3070778</a></p>
</footer>
<script src="cart.js"></script>
<script src="script.js"></script>
</body></html>''' % WA

index = HEAD.format(title="GEMS Cocktail Bites | קוביות קוקטייל אכילות", desc="קוביית קוקטייל בביס אחד – אוכלים את הדרינק במקום לשתות. מארזים, מתנות ואירועים בתל אביב והסביבה.") + f'''
<main>
<section class="hero">
  <a class="hero-tile" href="#products"><img src="images/02.webp" alt="מארז GEMS פתוח"><span>איך בא לי מארז</span></a>
  <a class="hero-tile" href="#events"><img src="images/01.webp" alt="קוביות קוקטייל ורודות"><span>לאירועים והזמנות גדולות</span></a>
</section>

<section class="about">
  <div class="about-img"><img src="images/03.webp" alt="הטעמים: ג'ספין, מידורי סאוור, וודקה פירות יער, קיר רויאל, ערק לימונים, ליצ'י מרטיני, ג'ין אנד טוניק, ספייסי מרגריטה"></div>
  <div class="about-text">
    <h1 class="display">GEMS<br>COCKTAIL<br>BITES</h1>
    <p>אנחנו מציעות לכם דרך חדשה ליהנות מהדרינק שלכם - פשוט, ובכן - לאכול אותו במקום לשתות.</p>
    <p>קוביית קוקטייל בביס אחד, מדויקת בטעמים לדרינקים שאנחנו מכירים, ארוז בקוביה קטנה והיסטרית שמתפוצצת בפה.</p>
    <a class="btn-dark" href="#faq">שאלות וגם תשובות</a>
  </div>
</section>

<section id="products" class="products">
  <h2 class="display center">FIND YOUR MATCH</h2>
  <p class="lead">אתן בוחרות את המאץ׳, אנחנו מביאות אותו עד הדלת — בתל אביב והסביבה.<br>להזמנת מארזים מהחנות, מזמינות עד 4 ימים מראש.<br>אנחנו עושות גם מתנות ומארזי חג לעובדים וללקוחות. בקיצור, דברו איתנו — נתאים לכן משהו בול.</p>
  <div class="grid">
{cards}
  </div>
</section>

<section id="events" class="events">
  <form id="event-form" class="event-form" novalidate>
    <label>שם פרטי*<input name="first" required></label>
    <label>שם משפחה*<input name="last" required></label>
    <label>כתובת אימייל<input name="email" type="email"></label>
    <label>נייד*<input name="phone" type="tel" required></label>
    <label>מה האירוע*<select name="event" required><option value="">בחרו</option><option>יום הולדת</option><option>חתונה / אירוסין</option><option>אירוע חברה</option><option>מתנה</option><option>אחר</option></select></label>
    <label>מספר אורחים*<input name="guests" type="number" min="1" required></label>
    <label>תאריך האירוע*<input name="date" type="date" required></label>
    <label>מקום האירוע*<input name="place" required></label>
    <fieldset><legend>צריכים כשרות*</legend><label class="radio"><input type="radio" name="kosher" value="כן" required> כן</label><label class="radio"><input type="radio" name="kosher" value="לא"> לא</label></fieldset>
    <fieldset><legend>Delivery method*</legend><label class="radio"><input type="radio" name="delivery" value="פיקאפ" required> פיקאפ</label><label class="radio"><input type="radio" name="delivery" value="משלוח"> משלוח</label></fieldset>
    <button class="btn-dark" type="submit">שליחת הטופס בוואטסאפ</button>
    <p class="form-note" id="form-note" role="alert"></p>
  </form>
  <div class="events-text">
    <h2 class="display">EVENTS &amp;<br>PARTIES</h2>
    <p>מתכננות אירוע?</p>
    <p>ספרו לנו מה חוגגות, כמה אורחים, מתי ואיפה — ואנחנו נרכיב לכן הצעת מחיר מותאמת, עם המארזים והכמויות שהכי מתאימים לאירוע. בלי כאב ראש, עם הרבה צבע, ובאיסוף או במשלוח בתל אביב והסביבה.</p>
    <p>לעוד פרטים על האירועים שלנו, אנא פנו לאביב <a href="https://wa.me/{WA}">בוואטסאפ</a> 050.3070778</p>
  </div>
</section>

<section id="faq" class="faq">
  <h2 class="display center">שאלות וגם תשובות</h2>
  <details><summary>איך מזמינים?</summary><p>לוחצים על "אני רוצה את זה" על המארז שבחרתם, ותועברו לוואטסאפ עם הודעה מוכנה. אנחנו מאשרות את ההזמנה ואת מועד האספקה.</p></details>
  <details><summary>כמה זמן מראש צריך להזמין?</summary><p>מארזים מהחנות – עד 4 ימים מראש. אירועים והזמנות גדולות – דברו איתנו ונתאים את הלו״ז.</p></details>
  <details><summary>איפה אתן מוסרות?</summary><p>משלוחים בתל אביב והסביבה, או איסוף עצמי בתיאום מראש.</p></details>
  <details><summary>האם יש בקוביות אלכוהול?</summary><p>כן. הג׳לי מכיל אלכוהול אמיתי ומיועד לבני 18 ומעלה. יש גם מארז Mocktail ללא אלכוהול.</p></details>
  <details><summary>איפה אפשר לקרוא את כל התנאים?</summary><p>בעמוד <a href="/terms.html">תנאי השימוש</a> ובעמוד <a href="/privacy.html">מדיניות הפרטיות</a>.</p></details>
</section>

<section class="gallery">
{gallery}
</section>
</main>
''' + FOOT
pathlib.Path("index.html").write_text(index, encoding="utf-8")

# legal pages
txt = open(SCR+"legal.txt", encoding="utf-8").read()
parts = re.split(r'^===== .*$', txt, flags=re.M)[1:]
def legal(raw, title, fname):
    out=[]; first=True
    for line in raw.replace("​","").split("\n"):
        l=line.strip()
        if not l: continue
        l=html.escape(l)
        l=re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', l)
        if first: out.append(f'<h1>{l}</h1>'); first=False
        elif re.match(r'^\d+\.\s+\S', l) and not re.match(r'^\d+\.\d', l) and len(l)<80: out.append(f'<h2>{l}</h2>')
        else: out.append(f'<p>{l}</p>')
    page = HEAD.format(title=title+" | GEMS", desc=title+" – GEMS Cocktail Bites") + '<main class="legal">\n'+"\n".join(out)+'\n</main>\n'+FOOT
    pathlib.Path(fname).write_text(page, encoding="utf-8")
legal(parts[0], "תנאי שימוש", "terms.html")
legal(parts[1], "מדיניות פרטיות", "privacy.html")
print("ok")
