/* ============================================================
   《心理学与生活》交互式教程 — 3D 舞台（three.js 封装）
   依赖：assets/vendor/three.min.js（全局 THREE）、assets/app.js（PT）

   PT.gl.stage(canvas, options) 返回一台「可旋转的仪器」，它与 2D 的
   PT.screen 是一对：同样用逻辑坐标 W×H 作画，自动适配容器宽度与高分屏，
   同样 30 fps 步进、尊重 prefers-reduced-motion、离开视口即暂停。

   配色沿用 PT.colors，画布底色是「仪器屏幕」的深色（v2：
   深色屏幕与两种主题下的 2D 实验一致——像一排暗室里亮着的仪器）。

   本文件不定义任何具体实验，只提供：相机/交互/标签/几何小工具。
   ============================================================ */
(function () {
  "use strict";

  const PT = window.PT;
  if (!PT) { console.error("[three-scene] 需要先加载 assets/app.js"); return; }

  const THREE = window.THREE;
  const GL = {};

  /* ------------------------------------------------------------
     0. 可用性
     ------------------------------------------------------------ */
  GL.ready = !!THREE;

  /* 没有 WebGL / three.js 时，在 2D 画布上留一张说明，避免整页报错 */
  GL.fallback = function (canvas, msg) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = Math.max(240, canvas.clientWidth || 640);
    const h = Math.round(w * 0.34);
    canvas.style.height = h + "px";
    canvas.width = w; canvas.height = h;
    ctx.fillStyle = PT.colors.paper; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = PT.colors.axis; ctx.setLineDash([5, 4]);
    ctx.strokeRect(12.5, 12.5, w - 25, h - 25); ctx.setLineDash([]);
    ctx.fillStyle = PT.colors.muted;
    ctx.font = PT.fnt(12);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(msg || "这一张图需要 WebGL（three.js）才能显示", w / 2, h / 2 - 9);
    ctx.fillText("换用较新的 Chrome / Edge / Firefox / Safari 即可", w / 2, h / 2 + 11);
  };

  /* ------------------------------------------------------------
     1. 材质与轮廓小工具
     ------------------------------------------------------------ */

  /* 把颜色朝白色兑开：得到 2D 那套「浅色底 + 彩色描边」里的浅色底 */
  GL.tint = function (color, k) {
    return new THREE.Color(color).lerp(new THREE.Color(0xffffff), k === undefined ? 0.86 : k);
  };

  /* 面片材质：不带高光的哑光，配合三点光呈现「仪器面板」的干净感 */
  GL.face = function (color, o) {
    o = o || {};
    return new THREE.MeshLambertMaterial({
      color: new THREE.Color(color),
      transparent: o.opacity !== undefined && o.opacity < 1,
      opacity: o.opacity === undefined ? 1 : o.opacity,
      side: o.side || THREE.FrontSide,
      depthWrite: o.depthWrite === undefined ? true : o.depthWrite,
      emissive: new THREE.Color(o.emissive === undefined ? 0x000000 : o.emissive),
      emissiveIntensity: o.emissiveIntensity === undefined ? 1 : o.emissiveIntensity,
    });
  };

  /* 描边材质：反向外壳用，不吃光，永远是纯色剪影 */
  GL.shell = function (color, opacity) {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      side: THREE.BackSide,
      transparent: opacity !== undefined && opacity < 1,
      opacity: opacity === undefined ? 1 : opacity,
    });
  };

  /* 轮廓：把一个网格放大一点点、翻转面片塞在它身后，得到等宽描边。
     grow 可以是数字（等比）或 [x,y,z]。返回可直接 add 进场景的网格。
     注意：与原网格共用几何体，只是把缩放写在网格上。 */
  GL.hull = function (mesh, color, grow, opacity) {
    const g = Array.isArray(grow) ? grow : [grow, grow, grow];
    const h = new THREE.Mesh(mesh.geometry, GL.shell(color, opacity));
    h.position.copy(mesh.position);
    h.rotation.copy(mesh.rotation);
    h.scale.set(
      (mesh.scale.x || 1) * g[0],
      (mesh.scale.y || 1) * g[1],
      (mesh.scale.z || 1) * g[2]
    );
    h.renderOrder = (mesh.renderOrder || 0) - 1;
    h.userData.isHull = true;
    return h;
  };

  /* 快速造一个球（神经元、囊泡、粒子、脑区……） */
  GL.ball = function (r, color, o) {
    o = o || {};
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg || 24, o.seg2 || 16), GL.face(color, o));
    m.userData.color = color;
    return m;
  };

  /* 快速造一根圆柱（轴突、髓鞘、脑干、递质通道……），默认沿 +X */
  GL.rod = function (r1, r2, len, color, o) {
    o = o || {};
    const g = new THREE.CylinderGeometry(r2, r1, len, o.seg || 20, 1, !!o.open);
    g.rotateZ(-Math.PI / 2);            // 让圆柱沿 X 轴躺下
    const m = new THREE.Mesh(g, GL.face(color, o));
    m.userData.color = color;
    return m;
  };

  /* ------------------------------------------------------------
     2. 动态折线带：给示波器曲线这类「每帧都在变」的折线用
        —— 描边（有厚度，宽度以 CSS 像素计）+ 可选的下方面积填充。
        只重写已有的顶点属性，不重建几何体，也不产生垃圾。
     ------------------------------------------------------------ */
  GL.tape = function (stage, n, o) {
    o = o || {};
    const ppu = stage.ppu;
    const half = ((o.width === undefined ? 2.2 : o.width) / 2) / ppu;   // 世界单位的半宽
    const mit = o.miter === undefined ? 2.2 : o.miter;                   // 拐角尖峰上限
    const pts = new Float32Array(n * 3);
    const sp = new Float32Array(n * 2 * 3);
    const ap = o.fill ? new Float32Array(n * 2 * 3) : null;

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const stroke = new THREE.Mesh(sGeo, new THREE.MeshBasicMaterial({
      color: new THREE.Color(o.color || PT.colors.indigo),
      transparent: (o.opacity === undefined ? 1 : o.opacity) < 1,
      opacity: o.opacity === undefined ? 1 : o.opacity,
    }));
    stroke.frustumCulled = false;

    let area = null;
    if (o.fill) {
      const aGeo = new THREE.BufferGeometry();
      aGeo.setAttribute("position", new THREE.BufferAttribute(ap, 3));
      area = new THREE.Mesh(aGeo, new THREE.MeshBasicMaterial({
        color: new THREE.Color(o.fillColor || o.color || PT.colors.indigo),
        transparent: true, opacity: o.fillOpacity === undefined ? 0.1 : o.fillOpacity,
        side: THREE.DoubleSide, depthWrite: false,
      }));
      area.frustumCulled = false;
    }

    const idx = [];
    for (let i = 0; i < n - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);          // 两个三角形拼成一段四边形
    }
    sGeo.setIndex(idx);
    if (area) area.geometry.setIndex(idx);

    /* 设置第 i 个采样点 */
    function set(i, x, y, z) {
      pts[i * 3] = x; pts[i * 3 + 1] = y; pts[i * 3 + 2] = z || 0;
    }

    /* 提交前 cnt 个点：算出每点的法向（前后段平均 → 斜接），
       并向两侧各推 half，得到有厚度的折线。 */
    function commit(cnt) {
      const base = o.base;                 // 面积填充的基线 y
      for (let i = 0; i < cnt; i++) {
        const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2];
        const p = i > 0 ? i - 1 : i, q = i < cnt - 1 ? i + 1 : i;
        let dx = pts[q * 3] - pts[p * 3];
        let dy = pts[q * 3 + 1] - pts[p * 3 + 1];
        const L = Math.hypot(dx, dy) || 1;
        dx /= L; dy /= L;
        let nx = -dy, ny = dx;
        if (i > 0 && i < cnt - 1) {        // 斜接：两侧各推 half/cos(θ/2)
          let ax = -pts[i * 3 + 1] + pts[i * 3 - 1], ay = pts[i * 3] - pts[i * 3 - 3];
          let bx = -pts[i * 3 + 4] + pts[i * 3 + 1], by = pts[i * 3 + 3] - pts[i * 3];
          const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
          ax /= la; ay /= la; bx /= lb; by /= lb;
          let mx = ax + bx, my = ay + by;
          const lm = Math.hypot(mx, my);
          if (lm > 1e-4) {
            mx /= lm; my /= lm;
            const cos = Math.max(1 / mit, mx * nx + my * ny);
            nx = mx / cos; ny = my / cos;
          }
        }
        sp[i * 6] = x + nx * half; sp[i * 6 + 1] = y + ny * half; sp[i * 6 + 2] = z;
        sp[i * 6 + 3] = x - nx * half; sp[i * 6 + 4] = y - ny * half; sp[i * 6 + 5] = z;
        if (ap) {
          ap[i * 6] = x; ap[i * 6 + 1] = y; ap[i * 6 + 2] = z;
          ap[i * 6 + 3] = x; ap[i * 6 + 4] = base; ap[i * 6 + 5] = z;
        }
      }
      sGeo.attributes.position.needsUpdate = true;
      sGeo.setDrawRange(0, Math.max(0, (cnt - 1) * 6));
      if (area) {
        area.geometry.attributes.position.needsUpdate = true;
        area.geometry.setDrawRange(0, Math.max(0, (cnt - 1) * 6));
      }
      stage.invalidate();
    }

    return { stroke: stroke, area: area, set: set, commit: commit, count: n };
  };

  /* ------------------------------------------------------------
     3. 舞台
     ------------------------------------------------------------ */
  GL.stage = function (canvas, o) {
    o = o || {};
    if (!THREE) { GL.fallback(canvas); return null; }

    /* —— 逻辑尺寸与俯仰/缩放限额 —— */
    const W = o.width || 960;
    const H = o.height || 400;
    const ppu = o.ppu || 56;                       // 逻辑像素 / 世界单位
    const ortho = (o.camera || "persp") === "ortho";
    const interactive = o.interactive !== false;
    const yaw0 = o.yaw === undefined ? 0 : o.yaw;
    const pitch0 = o.pitch === undefined ? 0.18 : o.pitch;
    const yawLim = o.yawLimit || 0.85;
    const pitchLim = o.pitchLimit || [-0.12, 0.95];
    const zoomLim = o.zoomLimit || [0.6, 2.6];

    const wrap = document.createElement("div");
    wrap.className = "gl-wrap";
    canvas.parentNode.insertBefore(wrap, canvas);
    wrap.appendChild(canvas);

    const layer = document.createElement("div");
    layer.className = "gl-labels";
    wrap.appendChild(layer);

    /* —— 渲染器 —— */
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    } catch (e) {
      wrap.parentNode.insertBefore(canvas, wrap);
      wrap.parentNode.removeChild(wrap);
      GL.fallback(canvas, "这台设备没有可用的 WebGL 画布");
      return null;
    }
    renderer.setClearColor(new THREE.Color(o.bg || PT.colors.paper), 1);

    const scene = new THREE.Scene();
    const group = new THREE.Group();
    scene.add(group);

    /* —— 相机 —— */
    let camera, baseDist = 40, fov = o.fov || 30;
    const hh = H / (2 * ppu), hw = W / (2 * ppu);
    if (ortho) {
      camera = new THREE.OrthographicCamera(-hw, hw, hh, -hh, 1, 300);
      baseDist = 60;
    } else {
      baseDist = hh / Math.tan(fov * Math.PI / 360);
      camera = new THREE.PerspectiveCamera(fov, W / H, baseDist * 0.05, baseDist * 12);
    }
    const target = new THREE.Vector3().fromArray(o.target || [0, 0, 0]);
    let yaw = yaw0, pitch = pitch0, zoom = 1;

    function place() {
      const d = ortho ? baseDist : baseDist / zoom;
      const cp = Math.cos(pitch);
      camera.position.set(
        target.x + d * Math.sin(yaw) * cp,
        target.y + d * Math.sin(pitch),
        target.z + d * Math.cos(yaw) * cp
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(target);
      if (ortho) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
    }
    place();

    /* —— 光：深色舱体内的三点光——主体用较亮的定向光塑形，
       环境光压暗一点，让色彩在深色屏幕上更「发光」—— */
    const lights = new THREE.Group();
    lights.add(new THREE.HemisphereLight(0xe8f2ff, 0x131c30, 1.05));
    const key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(-0.5, 1.1, 1.4); lights.add(key);
    const fill = new THREE.DirectionalLight(0xd9ecff, 0.55);
    fill.position.set(1.1, 0.25, 0.9); lights.add(fill);
    const back = new THREE.DirectionalLight(0xffd7ec, 0.4);
    back.position.set(0.2, -0.6, -1.2); lights.add(back);
    scene.add(lights);

    /* —— 适配：与 PT.screen 同一套逻辑（逻辑坐标 + 高分屏） —— */
    const lines = [];                                // 需要同步 resolution 的 Line2
    let cssW = W, cssH = H, dpr = 1;
    function fit() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cssW = Math.max(240, canvas.clientWidth || (canvas.parentElement ? canvas.parentElement.clientWidth : W));
      cssH = cssW * H / W;
      canvas.style.height = cssH + "px";
      renderer.setPixelRatio(dpr);
      renderer.setSize(cssW, cssH, false);
      for (let i = 0; i < lines.length; i++) {
        lines[i].material.resolution.set(cssW, cssH);
      }
      /* 画布太窄时，读数、刻度这类次要标签会互相压住，先收起来 */
      const narrow = cssW < 620;
      for (let i = 0; i < labels.length; i++) {
        if (labels[i].el.classList.contains("minor")) {
          labels[i].el.style.display = narrow ? "none" : "";
        }
      }
      invalidate();
    }

    /* —— 尺寸变化 —— */
    let ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () { fit(); });
      ro.observe(wrap);
    } else {
      window.addEventListener("resize", fit);
    }

    /* ----------------------------------------------------------
       4. 交互：拖动旋转 / 滚轮缩放 / 双击复位
       ---------------------------------------------------------- */
    let dragging = false, moved = 0, lx = 0, ly = 0, pid = null;
    const taps = [];
    const hint = document.createElement("div");
    hint.className = "gl-hint";
    hint.textContent = o.hint || "拖动旋转 · 滚轮缩放 · 双击复位";
    if (interactive) layer.appendChild(hint);

    function ndc(e) {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 };
    }
    function onDown(e) {
      if (!interactive || e.button === 2) return;
      dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; pid = e.pointerId;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("dragging");
    }
    function onMove(e) {
      if (!dragging) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4 && hint.parentNode) hint.classList.add("gone");
      yaw = Math.max(-yawLim, Math.min(yawLim, yaw - dx * 0.0075));
      pitch = Math.max(pitchLim[0], Math.min(pitchLim[1], pitch + dy * 0.0065));
      place(); invalidate(e);
    }
    function onUp(e) {
      if (!dragging) return;
      dragging = false; pid = null;
      canvas.classList.remove("dragging");
      if (moved <= 5 && e.type === "pointerup" && taps.length) {
        const p = ndc(e);
        for (let i = 0; i < taps.length; i++) taps[i](e, p);
      }
    }
    function onWheel(e) {
      if (!interactive) return;
      e.preventDefault();
      zoom = Math.max(zoomLim[0], Math.min(zoomLim[1], zoom * Math.exp(-e.deltaY * 0.0011)));
      place(); invalidate(e);
      if (hint.parentNode) hint.classList.add("gone");
    }
    function onDbl() { if (interactive) resetView(); }

    if (interactive) {
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);
      canvas.addEventListener("wheel", onWheel, { passive: false });
      canvas.addEventListener("dblclick", onDbl);
      canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    }
    function resetView() {
      yaw = yaw0; pitch = pitch0; zoom = 1;
      place(); invalidate();
    }

    /* ----------------------------------------------------------
       5. 标签：把 3D 锚点投影成 DOM，字体与配色沿用 2D 那套
       ---------------------------------------------------------- */
    const labels = [];
    const v = new THREE.Vector3();
    function label(text, o2) {
      o2 = o2 || {};
      const el = document.createElement("div");
      el.className = "gl-lab" + (o2.kind === "tag" ? " tag" : "");
      el.textContent = text;
      if (o2.kind === "tag") {
        el.style.color = o2.color || PT.colors.ink2;
        el.style.borderColor = PT.alpha(o2.color || PT.colors.ink2, 0.45);
        el.style.background = PT.alpha(o2.bg || o2.color || PT.colors.ink2, 0.07);
      } else {
        el.style.color = o2.color || PT.colors.ink2;
      }
      if (o2.size) el.style.fontSize = o2.size + "px";
      if (o2.weight) el.style.fontWeight = o2.weight;
      if (o2.clickable) { el.classList.add("clickable"); el.style.pointerEvents = "auto"; }
      if (o2.visible === false) el.style.display = "none";
      el.classList.toggle("minor", !!o2.minor);
      layer.appendChild(el);
      const L = {
        el: el,
        /* anchor 是最终世界坐标；local 是「相对 parent」的坐标。
           给了 parent（任意 Object3D）时，at() 写的是局部坐标。 */
        parent: o2.parent || null,
        local: o2.parent ? new THREE.Vector3().fromArray(o2.at || [0, 0, 0]) : null,
        anchor: new THREE.Vector3().fromArray(o2.parent ? [0, 0, 0] : (o2.at || [0, 0, 0])),
        off: o2.off || [0, 0],
        rot: o2.rotate || 0,
        visible: o2.visible !== false,
        text: function (t) { el.textContent = t; },
        color: function (c) {
          el.style.color = c;
          if (o2.kind === "tag") {
            el.style.borderColor = PT.alpha(c, 0.45);
            el.style.background = PT.alpha(c, 0.07);
          }
        },
        at: function (x, y, z) {
          if (L.local) L.local.set(x, y, z || 0);
          else L.anchor.set(x, y, z || 0);
          return L;
        },
        show: function (b) { L.visible = b; el.style.display = b ? "" : "none"; },
        el2: el,
        remove: function () {
          const i = labels.indexOf(L); if (i >= 0) labels.splice(i, 1);
          if (el.parentNode) el.parentNode.removeChild(el);
        },
      };
      el.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (o2.onClick) o2.onClick(ev);
      });
      labels.push(L);
      return L;
    }

    function updateLabels() {
      if (!labels.length) return;
      scene.updateMatrixWorld();
      for (let i = 0; i < labels.length; i++) {
        const L = labels[i];
        if (!L.visible) continue;
        if (L.parent) L.anchor.copy(L.local).applyMatrix4(L.parent.matrixWorld);
        v.copy(L.anchor).project(camera);
        const behind = v.z > 1;
        const x = (v.x * 0.5 + 0.5) * cssW + L.off[0];
        const y = (-v.y * 0.5 + 0.5) * cssH + L.off[1];
        L.el.style.transform = "translate(-50%,-50%) translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)" +
          (L.rot ? " rotate(" + L.rot + "deg)" : "");
        L.el.style.opacity = behind ? 0 : (x < -40 || x > cssW + 40 || y < -20 || y > cssH + 20 ? 0 : 1);
      }
    }

    /* ----------------------------------------------------------
       6. 静态粗线 / 虚线（坐标轴、网格、参考线）
          虚线由自己切成一段段短线，不依赖 LineMaterial 的虚线着色器，
          这样虚线的长宽都以世界单位为准，跟 2D 版的手感一致。
       ---------------------------------------------------------- */
    /* 线段对 → 扁平顶点数组。入参是 [[x,y,z],[x,y,z], ...] 一段一段的端点，
       需要虚线时在这里把每段切成若干小段。 */
    function flatten(points, o2) {
      const out = [];
      const dash = o2.dashed ? (o2.dash === undefined ? 0.16 : o2.dash) : 0;
      const gap = o2.dashed ? (o2.gap === undefined ? 0.13 : o2.gap) : 0;
      for (let i = 0; i + 1 < points.length; i += 2) {
        const a = points[i], b = points[i + 1];
        const ax = a[0], ay = a[1], az = a[2] || 0;
        const bx = b[0], by = b[1], bz = b[2] || 0;
        const dx = bx - ax, dy = by - ay, dz = bz - az;
        const L = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (L < 1e-6) continue;
        if (!o2.dashed) { out.push(ax, ay, az, bx, by, bz); continue; }
        let t = o2.dashOffset || 0;
        while (t < L) {
          const e = Math.min(L, t + dash);
          out.push(ax + dx * (t / L), ay + dy * (t / L), az + dz * (t / L));
          out.push(ax + dx * (e / L), ay + dy * (e / L), az + dz * (e / L));
          t = e + gap;
        }
      }
      return out;
    }

    function line(points, o2) {
      o2 = o2 || {};
      const geo = new THREE.LineSegmentsGeometry();
      geo.setPositions(flatten(points, o2));
      const mat = new THREE.LineMaterial({
        color: new THREE.Color(o2.color || PT.colors.axis),
        linewidth: o2.width === undefined ? 1 : o2.width,
        transparent: true,
        opacity: o2.opacity === undefined ? 1 : o2.opacity,
      });
      mat.resolution.set(cssW, cssH);
      const obj = new THREE.LineSegments2(geo, mat);
      obj.frustumCulled = false;
      lines.push(obj);
      return obj;
    }
    /* 折线：把相邻点展开成一段段独立的线段，交给 line() */
    function polyline(points, o2) {
      const segs = [];
      for (let i = 0; i < points.length - 1; i++) segs.push(points[i], points[i + 1]);
      return line(segs, o2);
    }

    /* ----------------------------------------------------------
       7. 渲染循环：只在「脏」的时候重绘，30 fps 固定步进
       ---------------------------------------------------------- */
    const steppers = [];
    let dirty = true, visible = true, raf = 0, last = 0, acc = 0;
    /* 与 2D 实验同一套约定：prefers-reduced-motion 时降频，而不是定格 */
    const STEP = 1 / (PT.reduced ? 12 : 30);

    function invalidate() { dirty = true; }

    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) { last = 0; return; }
      if (!last) last = t;
      let el = (t - last) / 1000; last = t;
      if (el > 0.5) el = 0.5;                        // 切回标签页时不要追帧
      if (steppers.length) {
        acc += el;
        let guard = 0;
        while (acc >= STEP && guard++ < 5) {
          acc -= STEP;
          for (let i = 0; i < steppers.length; i++) steppers[i](STEP);
        }
        if (guard >= 5) acc = 0;
      }
      if (dirty) { updateLabels(); renderer.render(scene, camera); dirty = false; }
    }

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) { last = 0; invalidate(); }
      }, { rootMargin: "160px" }).observe(canvas);
    }

    /* ----------------------------------------------------------
       8. 对外接口
       ---------------------------------------------------------- */
    const stage = {
      THREE: THREE,
      scene: scene, camera: camera, renderer: renderer, canvas: canvas,
      group: group, wrap: wrap, layer: layer, lights: lights,
      W: W, H: H, ppu: ppu, ortho: ortho,
      get width() { return cssW; },
      get height() { return cssH; },
      get dpr() { return dpr; },

      label: label,
      line: line,
      polyline: polyline,
      tape: function (n, o2) { return GL.tape(stage, n, o2); },
      /* 几何小助手也挂在舞台上，章节里写 st.ball / st.hull 更顺手 */
      face: GL.face,
      shell: GL.shell,
      hull: GL.hull,
      ball: GL.ball,
      rod: GL.rod,
      tint: GL.tint,
      invalidate: invalidate,
      render: function () { updateLabels(); renderer.render(scene, camera); dirty = false; },
      resetView: resetView,
      fit: fit,
      /* 设置视角（做镜头动画时逐帧调用） */
      setView: function (v) {
        if (v.yaw !== undefined) yaw = Math.max(-yawLim, Math.min(yawLim, v.yaw));
        if (v.pitch !== undefined) pitch = Math.max(pitchLim[0], Math.min(pitchLim[1], v.pitch));
        if (v.zoom !== undefined) zoom = Math.max(zoomLim[0], Math.min(zoomLim[1], v.zoom));
        place();
        invalidate();
      },
      /* 当前视角（调试与测试用） */
      view: function () { return { yaw: yaw, pitch: pitch, zoom: zoom }; },

      /* 注册每帧步进：fn(dt) —— 别忘了在里面调用 stage.invalidate() */
      frame: function (fn) { steppers.push(fn); return function () { const i = steppers.indexOf(fn); if (i >= 0) steppers.splice(i, 1); }; },

      /* 鼠标/触摸点中测试：targets 可以是网格数组，返回最近的一个或 null */
      pick: function (ev, targets) {
        const p = ndc(ev);
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(p.x, p.y), camera);
        const hits = ray.intersectObjects(targets, true);
        return hits.length ? hits[0] : null;
      },

      /* 命中列表（由近到远），需要「透过皮层点到里面」时用 */
      pickAll: function (ev, targets) {
        const p = ndc(ev);
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(p.x, p.y), camera);
        return ray.intersectObjects(targets, true);
      },

      /* 世界坐标 → 画布 CSS 像素（不含页面偏移） */
      project: function (v3) {
        const p = new THREE.Vector3().copy(v3).project(camera);
        if (p.z > 1) return null;
        return { x: (p.x * 0.5 + 0.5) * cssW, y: (-p.y * 0.5 + 0.5) * cssH };
      },

      /* 只在「点一下、没拖动」时触发的回调 */
      onTap: function (fn) { taps.push(fn); },

      /* 世界坐标（逻辑像素为单位的平面）→ 逻辑像素，便于按 2D 习惯排版 */
      dispose: function () {
        cancelAnimationFrame(raf);
        if (ro) ro.dispose();
        scene.traverse(function (obj) {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
            else obj.material.dispose();
          }
        });
        renderer.dispose();
      },
    };

    fit();
    raf = requestAnimationFrame(loop);
    canvas.__stage = stage;
    return stage;
  };

  PT.gl = GL;
  PT.gl.colors = PT.colors;
})();
