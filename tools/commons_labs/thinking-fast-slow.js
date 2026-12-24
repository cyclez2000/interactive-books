(function () {
  "use strict";
  var root = document.getElementById("lab-intuition");
  if (!root) return;
  var stage = document.getElementById("intuition-stage");
  var result = document.getElementById("intuition-result");
  var progress = document.getElementById("intuition-progress");
  var scoreEl = document.getElementById("intuition-score");
  var revealBtn = document.getElementById("intuition-reveal");
  var nextBtn = document.getElementById("intuition-next");
  var resetBtn = document.getElementById("intuition-reset");

  var cases = [
    {
      question: "一副球拍和一个球共 110 元，球拍比球贵 100 元。球多少钱？",
      options: ["5 元", "10 元", "15 元"],
      answer: 0,
      bias: "替代问题",
      reveal: "如果球是 10 元，球拍就是 110 元，合计变成 120 元。设球为 x，x + (x + 100) = 110，得 x = 5。大脑常把“总共 110、差 100”直接换成更简单的“100 和 10”。"
    },
    {
      question: "一枚公平硬币连续抛 6 次，下面哪一串结果更可能出现？",
      options: ["正正反反正反", "正正正正正正", "两串等可能"],
      answer: 2,
      bias: "赌徒谬误 / 代表性",
      reveal: "公平抛掷下，每一串具体顺序的概率都是 (1/2)^6 = 1/64。第一串“看起来更随机”，但硬币没有记忆；两串只是模式给人的主观感受不同。"
    },
    {
      question: "某城市两家医院每天各接生约 15 个和约 60 个婴儿。哪家更常出现“男婴占 80% 以上”的日子？",
      options: ["15 个的那家", "60 个的那家", "两家一样常"],
      answer: 0,
      bias: "小数定律",
      reveal: "样本越小，比例越容易大起大落。大医院每天的性别比例更靠近一半一半，小医院更常冒出极端比例；这不是小医院“运气更好”。"
    }
  ];

  var index = 0;
  var firstChoices = [];
  var revealed = false;

  function score() {
    return firstChoices.reduce(function (total, value, i) {
      return total + (value === cases[i].answer ? 1 : 0);
    }, 0);
  }

  function renderProgress() {
    var finished = firstChoices.length;
    progress.textContent = "第 " + Math.min(index + 1, cases.length) + " / " + cases.length + " 题";
    scoreEl.textContent = finished ? "已凭直觉作答 " + finished + " 题" : "还没作答";
  }

  function render() {
    revealed = false;
    var item = cases[index];
    result.hidden = true;
    result.innerHTML = "";
    revealBtn.hidden = false;
    revealBtn.disabled = true;
    nextBtn.hidden = true;
    nextBtn.textContent = index === cases.length - 1 ? "看成绩 →" : "下一题 →";
    resetBtn.hidden = true;
    stage.innerHTML = "";
    var form = document.createElement("form");
    form.className = "intuition-card";
    form.setAttribute("novalidate", "");
    var legend = document.createElement("legend");
    legend.textContent = item.question;
    form.appendChild(legend);
    item.options.forEach(function (text, i) {
      var label = document.createElement("label");
      label.className = "intuition-choice";
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "intuition-option";
      input.value = String(i);
      label.appendChild(input);
      var span = document.createElement("span");
      span.textContent = text;
      label.appendChild(span);
      form.appendChild(label);
    });
    form.addEventListener("change", function () { revealBtn.disabled = false; });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      reveal();
    });
    stage.appendChild(form);
    renderProgress();
  }

  function reveal() {
    if (revealed) return;
    var picked = stage.querySelector("input[name='intuition-option']:checked");
    if (!picked) return;
    revealed = true;
    var choice = Number(picked.value);
    var item = cases[index];
    while (firstChoices.length < index) firstChoices.push(-1);
    firstChoices[index] = choice;
    Array.prototype.slice.call(stage.querySelectorAll(".intuition-choice")).forEach(function (label, i) {
      var input = label.querySelector("input");
      input.disabled = true;
      if (i === item.answer) label.classList.add("is-correct");
      else if (i === choice) label.classList.add("is-wrong");
    });
    var correct = choice === item.answer;
    result.innerHTML = "<strong>" + (correct ? "直觉答对了。" : "这次被直觉带偏了。") + "</strong> 常见捷径：" + item.bias + "。<p>" + item.reveal + "</p>";
    result.hidden = false;
    revealBtn.hidden = true;
    nextBtn.hidden = false;
    renderProgress();
  }

  function finish() {
    stage.innerHTML = "";
    result.hidden = false;
    result.innerHTML = "<strong>3 题完成：第一直觉答对 " + score() + " / 3 题。</strong><p>答错并不说明你“不会算”，只说明快速系统先给出了省力答案。下一站会拆开它常用的几种捷径，以及什么时候该请慢系统复核。</p>";
    progress.textContent = "实验结束";
    scoreEl.textContent = "第一直觉 " + score() + " / 3";
    revealBtn.hidden = true;
    nextBtn.hidden = true;
    resetBtn.hidden = false;
  }

  revealBtn.addEventListener("click", reveal);
  nextBtn.addEventListener("click", function () {
    if (index === cases.length - 1) { finish(); return; }
    index += 1;
    render();
  });
  resetBtn.addEventListener("click", function () {
    index = 0;
    firstChoices = [];
    render();
  });
  render();
})();
