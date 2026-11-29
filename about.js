/* about page: autoplay the muted clip unless the visitor prefers reduced motion */
(function () {
  var v = document.getElementById("ab-video");
  if (!v || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  var p = v.play(); if (p && p.catch) p.catch(function () {});
})();
