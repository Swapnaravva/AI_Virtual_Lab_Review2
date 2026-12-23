/* =====================================================================
   Minimal Glowing Dot Cursor (no robot, no badges)
   - Crisp dot that smoothly follows the pointer
   - Gently expands on buttons/links/cards and hides on text inputs
   - Automatically disabled on touch devices
   ===================================================================== */

(function () {
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (isTouch) return;

  document.body.classList.add("dot-cursor-enabled");

  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let dx = mx;
  let dy = my;
  let visible = false;

  window.addEventListener("mousemove", (e) => {
    mx = e.clientX;
    my = e.clientY;

    if (!visible) {
      visible = true;
      dot.classList.add("visible");
      dx = mx;
      dy = my;
    }

    const el = e.target;
    const isText = Boolean(el && el.closest("#codeEditor, #stdinInput, input[type='text'], input[type='email'], input[type='password'], textarea, select, .json-box"));
    const isInteractive = Boolean(el && el.closest("button, a, .lab-card-3d, .branch-card-big, .chip, .year-card, .exp-item, .toggle-btn, input[type='range']"));

    dot.classList.toggle("is-text", isText);
    dot.classList.toggle("is-hover", !isText && isInteractive);
  });

  window.addEventListener("mouseleave", () => {
    visible = false;
    dot.classList.remove("visible");
  });

  window.addEventListener("mousedown", () => {
    dot.classList.add("is-down");
  });

  window.addEventListener("mouseup", () => {
    dot.classList.remove("is-down");
  });

  function animate() {
    dx += (mx - dx) * 0.28;
    dy += (my - dy) * 0.28;
    dot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
