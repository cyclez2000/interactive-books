(function () {
  "use strict";
  var root = document.getElementById("lab-supply-demand");
  if (!root) return;
  var demand = document.getElementById("econ-demand");
  var supply = document.getElementById("econ-supply");
  var demandVal = document.getElementById("econ-demand-val");
  var supplyVal = document.getElementById("econ-supply-val");
  var demandLine = document.getElementById("econ-demand-line");
  var supplyLine = document.getElementById("econ-supply-line");
  var demandLabel = document.getElementById("econ-demand-label");
  var supplyLabel = document.getElementById("econ-supply-label");
  var dot = document.getElementById("econ-equil-dot");
  var guideP = document.getElementById("econ-equil-guide-p");
  var guideQ = document.getElementById("econ-equil-guide-q");
  var priceEl = document.getElementById("econ-price");
  var qtyEl = document.getElementById("econ-qty");
  var explain = document.getElementById("econ-explain");
  var reset = document.getElementById("econ-reset");
  var X0 = 46, X1 = 494, Y0 = 270, Y1 = 24;

  function sx(q) { return X0 + (q / 100) * (X1 - X0); }
  function sy(p) { return Y0 - (p / 100) * (Y0 - Y1); }
  function fmt(n) { return String(Math.round(n * 10) / 10); }

  function shiftName(n, up, down) {
    if (n === 0) return "基准" + (up === "需求增加" ? "需求" : "供给");
    return n > 0 ? up + " +" + n : down + " " + Math.abs(n);
  }

  function render() {
    var dShift = Number(demand.value);
    var sShift = Number(supply.value);
    var q = 40 + 5 * (dShift + sShift);
    var p = 50 + 5 * dShift - 5 * sShift;
    var demandIntercept = 90 + 10 * dShift;
    var supplyIntercept = 10 - 10 * sShift;
    var demandPts = sx(0) + "," + sy(demandIntercept) + " " + sx(100) + "," + sy(demandIntercept - 100);
    var supplyPts = sx(0) + "," + sy(supplyIntercept) + " " + sx(100) + "," + sy(supplyIntercept + 100);
    demandLine.setAttribute("points", demandPts);
    supplyLine.setAttribute("points", supplyPts);
    demandLabel.setAttribute("x", String(Math.max(X0 + 8, Math.min(X1 - 58, sx(80) - 18))));
    demandLabel.setAttribute("y", String(Math.max(Y1 + 16, Math.min(Y0 - 12, sy(demandIntercept - 80) - 9))));
    supplyLabel.setAttribute("x", String(Math.max(X0 + 8, Math.min(X1 - 58, sx(80) - 14))));
    supplyLabel.setAttribute("y", String(Math.max(Y1 + 16, Math.min(Y0 - 12, sy(supplyIntercept + 80) - 9))));
    dot.setAttribute("cx", sx(q).toFixed(1));
    dot.setAttribute("cy", sy(p).toFixed(1));
    guideP.setAttribute("x1", String(X0)); guideP.setAttribute("x2", sx(q).toFixed(1));
    guideP.setAttribute("y1", sy(p).toFixed(1)); guideP.setAttribute("y2", sy(p).toFixed(1));
    guideQ.setAttribute("x1", sx(q).toFixed(1)); guideQ.setAttribute("x2", sx(q).toFixed(1));
    guideQ.setAttribute("y1", sy(p).toFixed(1)); guideQ.setAttribute("y2", String(Y0));
    demandVal.textContent = shiftName(dShift, "需求增加", "需求减少");
    supplyVal.textContent = shiftName(sShift, "供给增加", "供给减少");
    priceEl.textContent = fmt(p);
    qtyEl.textContent = fmt(q);
    var dp = p - 50;
    var dq = q - 40;
    var pText = dp === 0 ? "价格不变" : "价格" + (dp > 0 ? "上升 " : "下降 ") + fmt(Math.abs(dp)) + " 元";
    var qText = dq === 0 ? "数量不变" : "数量" + (dq > 0 ? "增加 " : "减少 ") + fmt(Math.abs(dq)) + " 件";
    explain.textContent = "相比基准（50 元、40 件）：" + pText + "，" + qText + "。移动后两条曲线在新位置相交。";
  }

  demand.addEventListener("input", render);
  supply.addEventListener("input", render);
  reset.addEventListener("click", function () {
    demand.value = "0";
    supply.value = "0";
    render();
  });
  render();
})();
