three.js — assets/vendor/three.min.js
=====================================

版本    three.js r180（npm 包 three@0.180.0）
来源    https://www.npmjs.com/package/three
许可    MIT License — Copyright © 2010-2025 three.js authors
        https://github.com/mrdoob/three.js/blob/dev/LICENSE

为什么是本地文件
----------------
本教程承诺「无需联网、无需安装、无需服务器，双击 index.html 即可打开」。
ES Module（import）在 file:// 协议下会被浏览器的同源策略拦截，
因此这里使用经典 <script> 标签可加载的 IIFE 包，全局变量名 THREE。

打包方式（一次性，用户无需重复）
--------------------------------
  npm install three@0.180.0 esbuild
  # entry.js 内容见下
  npx esbuild entry.js --bundle --format=iife --global-name=THREE \
      --minify --legal-comments=none --outfile=three.min.js

entry.js：
  export * from "three";
  export { Line2 }             from "three/examples/jsm/lines/Line2.js";
  export { LineGeometry }      from "three/examples/jsm/lines/LineGeometry.js";
  export { LineMaterial }      from "three/examples/jsm/lines/LineMaterial.js";
  export { LineSegments2 }     from "three/examples/jsm/lines/LineSegments2.js";
  export { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
  export { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
  export { mergeGeometries, mergeVertices, computeMorphedAttributes }
      from "three/examples/jsm/utils/BufferGeometryUtils.js";

为什么要把 examples/jsm 里的几个文件也打进来
-------------------------------------------
核心的 THREE.Line 无论怎么设置 linewidth 都只有 1 个设备像素宽。
本教程的图形语言是「细靛蓝描边」，在 2 倍屏上 1 设备像素只有 0.5 CSS 像素，
细到几乎看不见，所以要用 Line2（屏幕空间粗线，可虚线）来画坐标轴、网格与曲线。

请勿手工编辑本文件；升级 three.js 请按上面的步骤重新打包。
