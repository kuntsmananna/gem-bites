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
    function load(n) { var it = list[n]; v.src = it.src; if (it.poster) v.poster = it.poster; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    v.addEventListener("ended", function () { i = (i + 1) % list.length; load(i); });
    v.addEventListener("error", function () { if (list.length > 1) { i = (i + 1) % list.length; load(i); } else box.remove(); });
    x.type = "button"; x.className = "vid-x"; x.textContent = "×"; x.setAttribute("aria-label", "סגירת חלונית הסרטונים");
    x.addEventListener("click", function () { try { sessionStorage.setItem("gems_vid_closed", "1"); } catch (e) {} v.pause(); box.remove(); });
    a.appendChild(v); box.appendChild(a); box.appendChild(x); document.body.appendChild(box); load(0);
  }).catch(function () {});
})();
