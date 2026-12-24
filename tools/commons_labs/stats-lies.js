(function () {
  "use strict";
  var root = document.getElementById("lab-axis");
  if (!root) return;
  var slider = document.getElementById("axis-baseline");
  var output = document.getElementById("axis-baseline-out");
  var readout = document.getElementById("axis-readout");
  var barA = document.getElementById("axis-bar-a");
  var barB = document.getElementById("axis-bar-b");
  var A = 60;
  var B = 80;
  var max = 80;

  function render() {
    var baseline = Number(slider.value) || 0;
    var span = max - baseline;
    var heightA = Math.max(0, (A - baseline) / span * 100);
    var heightB = Math.max(0, (B - baseline) / span * 100);
    var visualRatio = (B - baseline) / (A - baseline);
    var realRatio = B / A;
    output.textContent = String(baseline);
    barA.style.height = heightA.toFixed(1) + "%";
    barB.style.height = heightB.toFixed(1) + "%";
    readout.innerHTML = "按图上的柱高看，乙店约为甲店的 <strong>" + visualRatio.toFixed(2) + " 倍</strong>；按原始数值算，始终是 <strong>" + realRatio.toFixed(2) + " 倍</strong>（80÷60）。";
  }

  slider.addEventListener("input", render);
  Array.prototype.slice.call(root.querySelectorAll("[data-axis-preset]")).forEach(function (btn) {
    btn.addEventListener("click", function () {
      slider.value = btn.getAttribute("data-axis-preset");
      render();
    });
  });
  render();
})();
