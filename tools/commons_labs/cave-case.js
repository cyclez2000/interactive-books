(function () {
  "use strict";
  var root = document.getElementById("lab-bench");
  if (!root) return;
  var stepEl = document.getElementById("bench-step");
  var resultEl = document.getElementById("bench-result");
  var backBtn = document.getElementById("bench-back");
  var resetBtn = document.getElementById("bench-reset");
  var stage = 1;
  var firstChoice = "";

  var facts = {
    truepenny: {
      name: "特鲁尼首席法官",
      vote: "有罪",
      body: "法条清楚，法院必须照字面适用；但可以联名请求行政首长赦免。",
      point: "你和特鲁尼都先守住文本，再把宽恕交给行政权；分歧在于你是否承认自己也有求情的一票。"
    },
    foster: {
      name: "福斯特法官",
      vote: "无罪",
      body: "认为可依立法目的解释，或把绝境下的约定放进自然法/紧急状态来理解。",
      point: "你和福斯特都愿意越过字面寻找例外；分歧在于这种例外能否由法院自行宣告，是否会滑向“目的正确就能破例”。"
    },
    handy: {
      name: "汉迪法官",
      vote: "无罪",
      body: "不迷信抽象法理，主张法院回应常识与多数民意，维持裁判的公共信任。",
      point: "你和汉迪都把民意放进裁判视野；分歧在于民意是否应当成为法律理由，以及多数人的同情能否保护少数人的权利。"
    },
    tatting: {
      name: "塔廷法官",
      vote: "退出审理",
      body: "被自然法与实证法的两套理由同时拉扯，无法给出裁决，选择退出。",
      point: "你和塔廷都看见了两套理由的冲突；分歧在于回避本身也是一种选择，它把结果交给了票数。"
    },
    keen: {
      name: "基恩法官",
      vote: "有罪",
      body: "严格区分法律与道德，按字面定罪，并拒绝以法院名义向行政机关求情。",
      point: "你和基恩都把法律与个人道德分开；分歧在于这种分离能否真的把同情留在法院门外。"
    }
  };

  function showResult(key) {
    var info = facts[key];
    stepEl.innerHTML = "";
    resultEl.innerHTML = "<h3>" + info.name + '<span class="bench-vote">' + info.vote + "</span></h3>" +
      "<p><b>裁判路径：</b>" + info.body + "</p>" +
      "<p><b>接近之处与分歧：</b>" + info.point + "</p>";
    resultEl.hidden = false;
    backBtn.hidden = stage === 1;
    backBtn.textContent = stage === 2 ? "← 改选第一步" : "← 重新选择";
    resetBtn.hidden = false;
  }

  function option(letter, text, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bench-option";
    var mark = document.createElement("span");
    mark.textContent = letter;
    var label = document.createElement("span");
    label.textContent = text;
    btn.appendChild(mark);
    btn.appendChild(label);
    btn.addEventListener("click", onClick);
    return btn;
  }

  function renderStage1() {
    stage = 1;
    firstChoice = "";
    resultEl.hidden = true;
    resultEl.innerHTML = "";
    backBtn.hidden = true;
    resetBtn.hidden = true;
    stepEl.innerHTML = "";
    var p = document.createElement("p");
    p.className = "bench-prompt";
    p.textContent = "第一步：法条写明“故意夺人生命者处死刑”，没有列出例外。你会先从哪里出发？";
    stepEl.appendChild(p);
    var list = document.createElement("div");
    list.className = "bench-options";
    list.appendChild(option("A", "法条清楚，先严格照字面适用，再想别的救济。", function () {
      firstChoice = "literal";
      renderStage2();
    }));
    list.appendChild(option("B", "允许按立法目的或自然法寻找例外，宣告无罪。", function () { showResult("foster"); }));
    list.appendChild(option("C", "把常识和多数民意放在抽象法理之前。", function () { showResult("handy"); }));
    list.appendChild(option("D", "两套理由互相打架，我无法决定，退出审理。", function () { showResult("tatting"); }));
    stepEl.appendChild(list);
  }

  function renderStage2() {
    stage = 2;
    resultEl.hidden = true;
    resultEl.innerHTML = "";
    backBtn.hidden = false;
    resetBtn.hidden = true;
    stepEl.innerHTML = "";
    var p = document.createElement("p");
    p.className = "bench-prompt";
    p.textContent = "第二步：你按字面判了有罪。判决之后，你会加入向行政首长请求减刑或赦免的请愿吗？";
    stepEl.appendChild(p);
    var list = document.createElement("div");
    list.className = "bench-options";
    list.appendChild(option("A", "会。定罪归定罪，赦免属于行政首长，法院可以请求宽恕。", function () { showResult("truepenny"); }));
    list.appendChild(option("B", "不会。法院只负责依法裁判，不把道德同情带进自己的角色。", function () { showResult("keen"); }));
    stepEl.appendChild(list);
  }

  backBtn.addEventListener("click", function () {
    if (stage === 2) renderStage1();
    else renderStage1();
  });
  resetBtn.addEventListener("click", renderStage1);
  renderStage1();
})();
