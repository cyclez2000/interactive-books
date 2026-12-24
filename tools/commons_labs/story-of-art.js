(function () {
  "use strict";
  var root = document.getElementById("lab-composition");
  if (!root) return;
  var stage = document.getElementById("art-stage");
  var guides = document.getElementById("art-guides");
  var observation = document.getElementById("art-observation");
  var tabs = Array.prototype.slice.call(root.querySelectorAll("[data-art-tab]"));
  var pieces = Array.prototype.slice.call(root.querySelectorAll(".art-piece"));
  var hotspots = Array.prototype.slice.call(root.querySelectorAll(".art-hotspot"));
  var intros = {
    profile: {
      title: "侧面叙事：先看位置，再看“像不像”",
      text: "人物按身份分配大小，脸与腿同时展示最能辨认的侧面。它不是透视写实，而是在一套可读的图式里安排主次。点击 1、2，或打开辅助线。"
    },
    depth: {
      title: "纵深透视：平面怎样“长出”空间",
      text: "墙角、地砖和屋檐都朝同一消失点收拢，近处人物更大、远处更小。空间的纵深是被线条和尺度共同制造出来的。点击 1、2 对照远近。"
    },
    plane: {
      title: "平面节奏：当画面不再假装是一扇窗",
      text: "色块、斜线和重叠取代了单一视点。视线被暖色圆形拉住，再沿斜线移动；所谓“抽象”并不是没有安排。点击 1、2 找视觉重心与方向。"
    }
  };
  var active = "profile";

  function showIntro() {
    var info = intros[active];
    observation.innerHTML = "<strong>" + info.title + "</strong>" + info.text;
    hotspots.forEach(function (h) { h.classList.remove("is-active"); });
  }

  function setArtwork(key) {
    active = key;
    tabs.forEach(function (tab) {
      var on = tab.getAttribute("data-art-tab") === key;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.setAttribute("tabindex", on ? "0" : "-1");
    });
    pieces.forEach(function (piece) { piece.hidden = piece.getAttribute("data-art") !== key; });
    hotspots.forEach(function (h) {
      h.hidden = h.getAttribute("data-art") !== key;
      h.classList.remove("is-active");
    });
    showIntro();
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { setArtwork(tab.getAttribute("data-art-tab")); });
    tab.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      var i = tabs.indexOf(tab);
      var next = tabs[(i + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      setArtwork(next.getAttribute("data-art-tab"));
    });
  });

  hotspots.forEach(function (h) {
    h.addEventListener("click", function () {
      hotspots.forEach(function (other) { other.classList.remove("is-active"); });
      h.classList.add("is-active");
      var notes = {
        "profile:0": ["一个头，两个视角", "脸朝侧面，眼睛却正对观者，肩膀又展开。这里追求的是把每个部位最清楚的样子拼在一起，而不是从单一视点拍照。"],
        "profile:1": ["尺度就是等级", "中央人物远大于两侧人物，位置也更居中。大小不是测量身高，而是在画面里直接写出主次。"],
        "depth:0": ["所有斜线在远处会合", "地平线上的消失点把门、墙和地面绑成一套空间秩序。只要移动这一点，整条街道的纵深方向都会改变。"],
        "depth:1": ["近大远小不是客观尺子", "两个人形并未按真实身高差绘制，而是按离视点的远近缩放。透视是一种约定，不是眼睛的透明窗户。"],
        "plane:0": ["暖色大圆抢走第一眼", "最大的高饱和色块先被看见，并与深色三角形成冷暖、圆直的对照。视觉重心可以由大小、色彩和位置共同制造。"],
        "plane:1": ["重复的斜线让眼睛赶路", "平行短线给出方向感，色块重叠又制造前后层次。即使没有可辨认的物体，画面仍然在引导视线移动。"]
      };
      var art = h.getAttribute("data-art");
      var idx = hotspots.filter(function (x) { return x.getAttribute("data-art") === art; }).indexOf(h);
      var note = notes[art + ":" + idx];
      if (note) observation.innerHTML = "<strong>" + note[0] + "</strong>" + note[1];
    });
  });

  guides.addEventListener("change", function () {
    stage.setAttribute("data-guides", guides.checked ? "on" : "off");
  });
  setArtwork("profile");
})();
