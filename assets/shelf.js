(() => {
  if (!window.ShelfThree || !CSS.supports("transform-style", "preserve-3d")) return;
  const {Scene, Group, PerspectiveCamera, CSS3DRenderer, CSS3DObject} = ShelfThree;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let enabled = true;
  try { enabled = localStorage.getItem("ib-view") !== "list"; } catch {}

  // Original jackets. Draw in book coordinates so the artwork moves with the binding.
  const inks = [
    ["#153861","#ffedcc"], ["#f2e6cb","#1c3346"], ["#106264","#fff1d1"],
    ["#b84529","#ffedcd"], ["#173f39","#f6d69a"], ["#622e37","#ffdf99"],
    ["#e5be78","#342821"], ["#284960","#fbf0d5"], ["#e7e1d2","#242d46"],
    ["#345674","#fbe3b2"], ["#395343","#f6e8c1"], ["#673d51","#ffe6bd"]
  ];
  const illustrated = ["从0到1", "创新者的窘境", "商业冒险", "商业的本质", "漫步华尔街", "聪明的投资者",
    "财富的代数", "百万富翁快车道", "复杂", "涌现", "统计学习方法", "随机漫步的傻瓜"];

  function artwork(design, n) {
    const repeat = (count, fn) => Array.from({length:count}, (_,i) => fn(i)).join("");
    switch (design) {
      case 0:
        return '<circle cx="61" cy="145" r="35" fill="none" stroke="currentColor" stroke-width="12"/><path fill="#ea7444" d="M84 119L113 97H123V181H107V119L84 135Z"/>' +
          repeat(13,i=>`<path d="M${-70+i*15} 211L107 131" stroke="currentColor" stroke-width=".55"/>`);
      case 1:
        return '<circle cx="90" cy="130" r="29" fill="#cf452a"/><path fill="#8fa5aa" d="M0 194L50 127L72 150L150 102V210H0Z"/><path fill="#305267" d="M0 148L37 169L68 152L85 156L150 111V210H0Z"/><path fill="#172f45" d="M0 169L53 182L150 130V210H0Z"/>' +
          repeat(10,i=>`<path d="M${12+i*10} 210L150 ${132+i*6}" stroke="#edcf98" stroke-width=".55"/>`);
      case 2:
        return '<circle cx="104" cy="112" r="16" fill="#ecad53"/><path fill="currentColor" d="M72 92L72 159L37 159Q61 132 72 92M76 110L100 158H76ZM32 163H108L96 171H43Z"/>' +
          repeat(15,i=>`<path d="M0 ${154+i*5}q32 ${22-i} 65 16t90 -2" fill="none" stroke="currentColor" stroke-width="1.1"/>`);
      case 3:
        return repeat(29,i=>`<ellipse cx="80" cy="154" rx="59" ry="27" transform="rotate(${i*6.2} 80 154)" stroke="currentColor" stroke-width=".8" fill="none"/>`);
      case 4:
        return '<circle fill="#dcb978" cx="104" cy="122" r="23"/><path stroke="currentColor" d="M63 154V85"/>' +
          [57,74,45,84,102,78,53,60,72,49,85].map((h,i)=>`<g transform="translate(${i*14} ${211-h})" fill="#143832" stroke="currentColor" stroke-width=".8"><path d="M0 ${h}V9H3V3H6V0H10V3H13V9H16V${h}"/>${repeat(4,j=>`<path d="M${3+j*3} 13V${h}" stroke-dasharray="4 2"/>`)}</g>`).join("");
      case 5:
        return '<path d="M18 12H143V201H18Z" stroke="currentColor" fill="none"/>' +
          repeat(6,i=>`<path stroke="currentColor" stroke-width="2" d="M${35+i*18} 128v50"/>`) +
          '<path fill="currentColor" d="M22 120L80 92L138 120ZM27 122H133V125H27ZM27 181H133V184H27ZM23 186H137V189H23Z"/>';
      case 6:
        return repeat(16,i=>`<circle cx="${48+i*3.7}" cy="${164-i*2}" r="36" fill="none" stroke="currentColor" stroke-width="1"/>`);
      case 7:
        return '<circle cx="82" cy="126" r="28" fill="#df6944"/><path fill="currentColor" d="M72 126L12 210H48L78 126M86 126L117 210H150L92 126"/><path d="M82 127V210" stroke="currentColor" stroke-width="2" stroke-dasharray="6 6"/>';
      case 8:
        return repeat(22,i=>`<rect x="43" y="112" width="76" height="76" transform="rotate(${i*4} 81 150)" stroke="${i%2 ? '#a94130':'currentColor'}" stroke-width=".75" fill="none"/>`);
      case 9:
        return repeat(26,i=>`<path d="M0 ${132+i*3}Q48 ${40+i*7} 82 ${142+i*2}T156 ${118+i*3}" stroke="currentColor" fill="none"/>`);
      case 10:
        return repeat(22,i=>`<path d="M${10+i*6} 194V${190-Math.exp(-((i-11)**2)/32)*90}" stroke="currentColor" stroke-width="3"/>`);
      case 11:
        return repeat(20,i=>`<circle cx="80" cy="${112+i*2.7}" r="${6+i*2.25}" stroke="currentColor" fill="none"/>`);
    }
    // Each subsequent volume uses a different combination of relief lines and paper.
    const angle = 3 + n % 13;
    const lines = [
      i => `<path d="M0 ${114+i*4}Q${angle*7} ${218-i*4} 154 ${106+i*4}"/>`,
      i => `<ellipse cx="80" cy="157" rx="${14+angle}" ry="54" transform="rotate(${i*angle} 80 157)"/>`,
      i => `<path d="M0 ${181+i*3}L${32+angle*4} ${102+i*3}L152 ${157+i*3}"/>`,
      i => `<circle cx="${48+i*angle/5}" cy="${161-i}" r="${4+i*2.4}"/>`,
      i => `<path d="M${10+i*7} 210L${150-i*7} 102L${13+i*7} 210Z"/>`,
      i => `<rect x="${21+i*3}" y="${101+i*2.5}" width="${115-i*5}" height="${115-i*5}" transform="rotate(${i*angle} 80 158)"/>`,
      i => `<path d="M0 ${178+i*3}C45 ${181-angle*3+i*5} 89 ${76+i*6} 155 ${101+i*5}"/>`
    ];
    return `<g stroke="currentColor" stroke-width="1" fill="none">${repeat(20, lines[n % lines.length])}</g>`;
  }

  function designJacket(front, link) {
    const n = Number(front.dataset.edition);
    const title = front.querySelector("span");
    const name = title.textContent;
    const design = illustrated.indexOf(name);
    const [paper, ink] = inks[design < 0 ? n % inks.length : design];
    front.style.backgroundColor = paper;
    front.style.color = ink;
    title.style.fontSize = (name.length <= 4 ? 26 : name.length <= 5 ? 22 : name.length <= 10 ? 19 : name.length <= 14 ? 15 : 13) + "px";
    const author = document.createElement("small");
    author.textContent = link.querySelector(".card-author")?.textContent || "";
    title.after(author);
    const art = front.querySelector("svg");
    art.setAttribute("viewBox","0 0 150 210");
    art.removeAttribute("stroke");
    art.innerHTML = artwork(design, n);
  }

  function makeBook(link) {
    const cover = link.querySelector(".edition");
    const stage = document.createElement("div");
    stage.className = "volume";
    stage.setAttribute("aria-hidden", "true");
    link.prepend(stage);
    const scene = new Scene();
    const book = new Group();
    scene.add(book);
    const camera = new PerspectiveCamera(24, 200/270, 1, 1200);
    camera.position.z = 635;
    const renderer = new CSS3DRenderer();
    renderer.setSize(200, 270);
    stage.append(renderer.domElement);

    function face(element, x, y, z, rx, ry) {
      const panel = new CSS3DObject(element);
      panel.position.set(x,y,z);
      panel.rotation.set(rx,ry,0);
      book.add(panel);
    }
    const front = cover.cloneNode(true);
    front.classList.add("jacket");
    designJacket(front, link);
    face(front, 0,0,15,0,0);
    const spine = document.createElement("div");
    spine.className = "binding";
    spine.style.backgroundColor = front.style.backgroundColor;
    spine.style.color = front.style.color;
    spine.textContent = cover.textContent.trim();
    face(spine,-75,0,0,0,-Math.PI/2);
    const pages = document.createElement("div");
    pages.className = "pages";
    face(pages,0,105,0,-Math.PI/2,0);

    let amount = 0, frame;
    function draw() {
      book.rotation.set(.06 - amount*.055, .38 - amount*.34, 0);
      book.position.set(0,-13 + amount*20,amount*60);
      renderer.render(scene,camera);
    }
    draw();
    function update() {
      cancelAnimationFrame(frame);
      const target = link.matches(":focus-visible") || (matchMedia("(hover:hover)").matches && link.matches(":hover")) ? 1 : 0;
      const start = performance.now(), initial = amount;
      function animate(now) {
        const t = reduced.matches ? 1 : Math.min(1,Math.max(0,(now-start)/260));
        amount = initial + (target-initial)*(1-(1-t)**3);
        draw();
        if (t < 1 && link.isConnected) frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }
    for (const event of ["pointerenter","pointerleave","focus","blur"]) link.addEventListener(event,update);
  }

  window.mountShelf = grid => {
    const button = document.getElementById("viewMode");
    button.hidden = false;
    const [shelf, list] = button.querySelectorAll("button");
    function apply() {
      if (enabled) {
        for (const link of grid.querySelectorAll(".book-link")) {
          if (!link.querySelector(".volume")) makeBook(link);
        }
      }
      grid.classList.toggle("dimensional",enabled);
      shelf.setAttribute("aria-pressed", enabled);
      list.setAttribute("aria-pressed", !enabled);
    }
    button.onclick = event => {
      const target = event.target.closest("button");
      if (!target) return;
      enabled = target === shelf;
      apply();
      try { localStorage.setItem("ib-view",enabled ? "3d" : "list"); } catch {}
    };
    apply();
  };
})();
