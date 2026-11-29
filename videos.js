/* Floating, muted, looping event-video window (bottom-left). Click opens Instagram.
   Content comes from /videos.json: {"link":"https://www.instagram.com/...","videos":[{"src":"/videos/a.mp4","poster":"/videos/a.webp"}]} */
(function () {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { if (sessionStorage.getItem("gems_vid_closed")) return; } catch (e) {}
  fetch("/videos.json").then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
    var list = (d && d.videos || []).filter(function (v) { return v && typeof v.src === "string" && v.src.charAt(0) === "/"; });
    if (!list.length) return;
    var link = d && typeof d.link === "string" && d.link.indexOf("https://www.instagram.com/") === 0 ? d.link : "";
    var i = 0, box = document.createElement("aside"), v = document.createElement("video"), x = document.createElement("button");
    var a = document.createElement(link ? "a" : "div");
    box.className = "vid-float"; box.setAttribute("aria-label", "סרטונים מהאירועים");
    a.className = "vid-link";
    if (link) { a.href = link; a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", "סרטונים מהאירועים של GEMS באינסטגרם"); }
    v.muted = true; v.defaultMuted = true; v.autoplay = true; v.playsInline = true; v.preload = "metadata"; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
    v.loop = list.length === 1;
    var RATE = 1.25;
    function fast() { v.defaultPlaybackRate = RATE; v.playbackRate = RATE; }
    v.addEventListener("loadedmetadata", fast); v.addEventListener("play", fast);
    function load(n) { var it = list[n]; v.src = it.src; fast(); if (it.poster) v.poster = it.poster; var p = v.play(); if (p && p.catch) p.catch(function () {}); fast(); }
    v.addEventListener("ended", function () { i = (i + 1) % list.length; load(i); });
    v.addEventListener("error", function () { if (list.length > 1) { i = (i + 1) % list.length; load(i); } else box.remove(); });
    x.type = "button"; x.className = "vid-x"; x.setAttribute("aria-label", "סגירת חלונית הסרטונים");
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), pth = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 12 12"); s.setAttribute("width", "12"); s.setAttribute("height", "12"); s.setAttribute("aria-hidden", "true");
    pth.setAttribute("d", "M1 1l10 10M11 1L1 11"); pth.setAttribute("stroke", "currentColor"); pth.setAttribute("stroke-width", "1"); pth.setAttribute("fill", "none"); s.appendChild(pth); x.appendChild(s);
    var h = document.createElement("span"); h.className = "vid-handle";
    var ig = document.createElementNS(NS, "svg"); ig.setAttribute("viewBox", "0 0 24 24"); ig.setAttribute("width", "14"); ig.setAttribute("height", "14"); ig.setAttribute("fill", "none"); ig.setAttribute("stroke", "currentColor"); ig.setAttribute("stroke-width", "1.8"); ig.setAttribute("aria-hidden", "true"); ig.setAttribute("class", "vid-ig");
    var r1 = document.createElementNS(NS, "rect"); r1.setAttribute("x", "3"); r1.setAttribute("y", "3"); r1.setAttribute("width", "18"); r1.setAttribute("height", "18"); r1.setAttribute("rx", "5");
    var c1 = document.createElementNS(NS, "circle"); c1.setAttribute("cx", "12"); c1.setAttribute("cy", "12"); c1.setAttribute("r", "4");
    var c2 = document.createElementNS(NS, "circle"); c2.setAttribute("cx", "17.3"); c2.setAttribute("cy", "6.7"); c2.setAttribute("r", "1"); c2.setAttribute("fill", "currentColor"); c2.setAttribute("stroke", "none");
    ig.appendChild(r1); ig.appendChild(c1); ig.appendChild(c2); h.appendChild(ig); h.appendChild(document.createTextNode("@gemsjellybites"));
    x.addEventListener("click", function () { try { sessionStorage.setItem("gems_vid_closed", "1"); } catch (e) {} v.pause(); box.remove(); });
    a.appendChild(v); a.appendChild(h); box.appendChild(a); box.appendChild(x); document.body.appendChild(box); load(0);
    var foot = document.querySelector("footer");
    function place() { var bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h")) || 0, base = window.innerWidth <= 640 ? 10 : 16, over = foot ? Math.max(0, window.innerHeight - foot.getBoundingClientRect().top) : 0; box.style.bottom = (Math.max(bar, over) + base) + "px"; }
    window.addEventListener("scroll", place, { passive: true }); window.addEventListener("resize", place); place();
  }).catch(function () {});
})();
