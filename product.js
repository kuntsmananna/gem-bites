/* product page: thumbnails swap the main image */
document.querySelectorAll(".pp-thumb").forEach(function (t) {
  t.addEventListener("click", function () {
    document.getElementById("pp-main").src = t.dataset.src;
    document.querySelectorAll(".pp-thumb").forEach(function (x) { x.classList.toggle("on", x === t); });
  });
});
