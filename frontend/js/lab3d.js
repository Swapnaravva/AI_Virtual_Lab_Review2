/* =====================================================================
   Interactive 3D Chemistry & Physics Bench (Pure SVG + CSS + Canvas)
   - Zero external dependencies · $0 budget · 100% offline-ready
   - Chemistry: 3D Burette with falling droplets, Erlenmeyer Flask with
     live sloshing color-changing mixture, 3-tube color rack, Indicator
     switch (Universal / Phenolphthalein / Methyl Orange), Swirl & +1mL
   - Physics: 3D Optical Bench with glowing biconvex glass lens, live
     light beam cone, frosted projection screen & animated wave tank
   ===================================================================== */

(function () {
  let activeIndicator = "universal"; // universal | phenolphthalein | methyl_orange
  let lastLabSlug = "";
  let swirlTimer = null;
  let pourInterval = null;

  function phToColor(ph, indicator) {
    const p = Math.max(0, Math.min(14, Number(ph) || 7));

    if (indicator === "phenolphthalein") {
      if (p < 8.0) return { main: "rgba(215, 240, 255, 0.42)", deep: "rgba(155, 210, 245, 0.55)", glow: "#bae6fd", label: "Colorless" };
      if (p < 9.5) return { main: "rgba(249, 168, 212, 0.78)", deep: "rgba(219, 39, 119, 0.72)", glow: "#f472b6", label: "Faint Pink" };
      return { main: "rgba(236, 72, 153, 0.88)", deep: "rgba(157, 23, 77, 0.9)", glow: "#ec4899", label: "Magenta Pink" };
    }

    if (indicator === "methyl_orange") {
      if (p < 3.1) return { main: "rgba(239, 68, 68, 0.88)", deep: "rgba(153, 27, 27, 0.9)", glow: "#ef4444", label: "Red (Acidic)" };
      if (p < 4.4) return { main: "rgba(249, 115, 22, 0.88)", deep: "rgba(194, 65, 12, 0.9)", glow: "#fb923c", label: "Orange (Endpt)" };
      return { main: "rgba(250, 204, 21, 0.85)", deep: "rgba(180, 130, 8, 0.88)", glow: "#facc15", label: "Yellow (Basic)" };
    }

    // Universal Indicator smooth RGB interpolation
    const stops = [
      [0, [225, 29, 72], "Strong Acid"],
      [3, [249, 115, 22], "Acidic"],
      [5, [250, 204, 21], "Weak Acid"],
      [7, [16, 185, 129], "Neutral"],
      [9, [14, 165, 233], "Weak Base"],
      [11, [99, 102, 241], "Basic"],
      [14, [168, 85, 247], "Strong Base"],
    ];
    let lo = stops[0], hi = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (p >= stops[i][0] && p <= stops[i + 1][0]) {
        lo = stops[i]; hi = stops[i + 1]; break;
      }
    }
    const t = (p - lo[0]) / Math.max(0.001, hi[0] - lo[0]);
    const r = Math.round(lo[1][0] + (hi[1][0] - lo[1][0]) * t);
    const g = Math.round(lo[1][1] + (hi[1][1] - lo[1][1]) * t);
    const b = Math.round(lo[1][2] + (hi[1][2] - lo[1][2]) * t);
    return {
      main: `rgba(${r}, ${g}, ${b}, 0.86)`,
      deep: `rgba(${Math.round(r * 0.58)}, ${Math.round(g * 0.58)}, ${Math.round(b * 0.62)}, 0.92)`,
      glow: `rgb(${r}, ${g}, ${b})`,
      label: t < 0.5 ? lo[2] : hi[2],
    };
  }

  function findBaseSlider() {
    const inputs = [...document.querySelectorAll("#controlsContainer input[type='range']")];
    if (!inputs.length) return null;
    // Prefer volume/base slider for chemistry titration
    return inputs.find((el) => {
      const lbl = el.closest(".control-group")?.textContent?.toLowerCase() || "";
      return lbl.includes("base") || lbl.includes("naoh") || lbl.includes("vol");
    }) || inputs[0];
  }

  function nudgeBaseSlider(delta) {
    const slider = findBaseSlider();
    if (!slider) return false;
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const cur = parseFloat(slider.value);
    const next = Math.max(min, Math.min(max, +(cur + delta).toFixed(2)));
    if (next === cur) return false;
    slider.value = String(next);
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }

  function stopPouring() {
    if (pourInterval) {
      clearInterval(pourInterval);
      pourInterval = null;
    }
    const btn = document.getElementById("chemPourBtn");
    if (btn) btn.textContent = "Pour";
  }

  function renderChemistryBench(stage, state) {
    const out = state?.outputs || {};
    const ph = out.current_ph !== undefined ? Number(out.current_ph) : 7.0;
    const baseVol = Number(state?.inputs?.base_volume_ml ?? state?.inputs?.volume_ml ?? 20);
    const maxVol = 50;
    const fillPct = Math.max(24, Math.min(82, 24 + (baseVol / maxVol) * 56));
    const burettePct = Math.max(12, Math.min(92, 92 - (baseVol / maxVol) * 72));

    const c = phToColor(ph, activeIndicator);
    const acidSample = phToColor(1.8, activeIndicator);
    const baseSample = phToColor(12.2, activeIndicator);

    if (!stage.dataset.built || stage.dataset.built !== "chem") {
      stopPouring();
      stage.dataset.built = "chem";
      stage.innerHTML = `
        <div class="lab3d-toolbar">
          <div class="lab3d-title-row">
            <span class="lab3d-badge">3D LAB BENCH</span>
            <strong id="chemColorLabel">Neutral</strong>
            <span id="chemPhChip" class="lab3d-ph-chip">pH 7.00</span>
          </div>
          <div class="lab3d-controls">
            <button type="button" class="lab3d-ind-btn" data-ind="universal">Universal</button>
            <button type="button" class="lab3d-ind-btn" data-ind="phenolphthalein">Phenolphthalein</button>
            <button type="button" class="lab3d-ind-btn" data-ind="methyl_orange">Methyl Orange</button>
            <span class="lab3d-sep"></span>
            <button type="button" id="chemDropBtn" class="lab3d-action-btn">+1 mL Drop</button>
            <button type="button" id="chemPourBtn" class="lab3d-action-btn">Pour</button>
            <button type="button" id="chemSwirlBtn" class="lab3d-action-btn">Swirl</button>
          </div>
        </div>

        <div class="chem-scene">
          <!-- Retort Stand + 3D Burette -->
          <div class="burette-rig">
            <div class="stand-rod"></div>
            <div class="stand-clamp"></div>
            <div class="burette-tube">
              <div id="buretteLiquid" class="burette-liquid"></div>
              <div class="burette-ticks"></div>
              <div class="glass-shine"></div>
            </div>
            <div class="burette-tip"></div>
            <div id="chemDrop" class="chem-drop"></div>

            <!-- 3D Conical Flask (Erlenmeyer) -->
            <div id="chemFlask" class="flask-wrap">
              <svg viewBox="0 0 180 175" width="168" height="162" class="flask-svg">
                <defs>
                  <clipPath id="flaskClip">
                    <path d="M72 16 H108 V62 L156 146 Q162 158 148 162 H32 Q18 158 24 146 L72 62 Z" />
                  </clipPath>
                  <linearGradient id="flaskGlass" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="rgba(255,255,255,0.28)" />
                    <stop offset="22%" stop-color="rgba(255,255,255,0.06)" />
                    <stop offset="78%" stop-color="rgba(56,189,248,0.06)" />
                    <stop offset="100%" stop-color="rgba(255,255,255,0.22)" />
                  </linearGradient>
                  <linearGradient id="liqGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop id="liqTopStop" offset="0%" stop-color="#10b981" />
                    <stop id="liqBotStop" offset="100%" stop-color="#065f46" />
                  </linearGradient>
                </defs>

                <!-- Back rim depth -->
                <ellipse cx="90" cy="16" rx="20" ry="5" fill="rgba(148,163,184,0.18)" stroke="rgba(226,232,240,0.5)" stroke-width="1.5"/>

                <!-- Liquid inside clipped to flask -->
                <g clip-path="url(#flaskClip)">
                  <g id="flaskLiquidGroup">
                    <rect id="flaskLiquidRect" x="10" y="96" width="160" height="80" fill="url(#liqGrad)" />
                    <ellipse id="flaskMeniscus" cx="90" cy="96" rx="64" ry="8" fill="rgba(255,255,255,0.28)" />
                  </g>
                  <!-- Rising bubbles -->
                  <circle class="chem-bubble b1" cx="68" cy="145" r="3" fill="rgba(255,255,255,0.5)" />
                  <circle class="chem-bubble b2" cx="98" cy="150" r="2.2" fill="rgba(255,255,255,0.45)" />
                  <circle class="chem-bubble b3" cx="116" cy="142" r="2.6" fill="rgba(255,255,255,0.4)" />
                </g>

                <!-- 3D Glass overlay & outline -->
                <path d="M72 16 H108 V62 L156 146 Q162 158 148 162 H32 Q18 158 24 146 L72 62 Z"
                      fill="url(#flaskGlass)" stroke="rgba(203,213,225,0.72)" stroke-width="2.2" />
                <!-- Curved specular highlight -->
                <path d="M78 24 V60 L38 136" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="3" stroke-linecap="round"/>
                <path d="M104 28 V58 L138 128" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2" stroke-linecap="round"/>
              </svg>
              <div id="flaskGlow" class="flask-floor-glow"></div>
            </div>
            <div class="stand-base"></div>
          </div>

          <!-- 3D Glass Test Tubes Rack -->
          <div class="tube-rack-wrap">
            <div class="tube-rack-label">COMPARISON TEST TUBES</div>
            <div class="tube-row">
              <div class="test-tube-col">
                <div class="test-tube">
                  <div id="tubeAcid" class="tube-liq" style="height:58%"></div>
                  <div class="glass-shine"></div>
                </div>
                <span>Acid<br><small>pH 1.8</small></span>
              </div>

              <div class="test-tube-col active-col">
                <div class="test-tube current-tube">
                  <div id="tubeCurrent" class="tube-liq" style="height:64%"></div>
                  <div class="glass-shine"></div>
                </div>
                <span>Mixture<br><small id="tubeCurrPh">pH 7.0</small></span>
              </div>

              <div class="test-tube-col">
                <div class="test-tube">
                  <div id="tubeBase" class="tube-liq" style="height:58%"></div>
                  <div class="glass-shine"></div>
                </div>
                <span>Base<br><small>pH 12.2</small></span>
              </div>
            </div>
            <div class="rack-shelf"></div>
          </div>
        </div>
      `;

      // Bind indicator buttons
      stage.querySelectorAll(".lab3d-ind-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeIndicator = btn.dataset.ind;
          renderChemistryBench(stage, window.__lastLabState || state);
        });
      });

      // +1 mL Drop
      stage.querySelector("#chemDropBtn").addEventListener("click", () => {
        nudgeBaseSlider(1);
        const drop = stage.querySelector("#chemDrop");
        drop.classList.remove("falling");
        void drop.offsetWidth;
        drop.classList.add("falling");
      });

      // Continuous Pour toggle
      stage.querySelector("#chemPourBtn").addEventListener("click", (e) => {
        if (pourInterval) {
          stopPouring();
          return;
        }
        e.currentTarget.textContent = "Stop";
        pourInterval = setInterval(() => {
          const moved = nudgeBaseSlider(0.5);
          const drop = stage.querySelector("#chemDrop");
          if (drop) {
            drop.classList.remove("falling");
            void drop.offsetWidth;
            drop.classList.add("falling");
          }
          if (!moved) stopPouring();
        }, 280);
      });

      // Swirl animation
      stage.querySelector("#chemSwirlBtn").addEventListener("click", () => {
        const flask = stage.querySelector("#chemFlask");
        flask.classList.remove("swirling");
        void flask.offsetWidth;
        flask.classList.add("swirling");
        clearTimeout(swirlTimer);
        swirlTimer = setTimeout(() => flask.classList.remove("swirling"), 900);
      });
    }

    // Update dynamic colors, heights, labels
    stage.querySelectorAll(".lab3d-ind-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ind === activeIndicator);
    });

    stage.querySelector("#chemColorLabel").textContent = c.label;
    stage.querySelector("#chemPhChip").textContent = `pH ${ph.toFixed(2)}`;
    stage.querySelector("#chemPhChip").style.borderColor = c.glow;
    stage.querySelector("#chemPhChip").style.color = c.glow;

    const liquidY = Math.round(158 - (fillPct / 100) * 92);
    stage.querySelector("#flaskLiquidRect").setAttribute("y", String(liquidY));
    stage.querySelector("#flaskLiquidRect").setAttribute("height", String(170 - liquidY));
    stage.querySelector("#flaskMeniscus").setAttribute("cy", String(liquidY));
    stage.querySelector("#liqTopStop").setAttribute("stop-color", c.main);
    stage.querySelector("#liqBotStop").setAttribute("stop-color", c.deep);

    const glowEl = stage.querySelector("#flaskGlow");
    glowEl.style.background = `radial-gradient(ellipse, ${c.glow}66 0%, transparent 72%)`;

    stage.querySelector("#buretteLiquid").style.height = `${burettePct}%`;

    stage.querySelector("#tubeAcid").style.background = `linear-gradient(180deg, ${acidSample.main}, ${acidSample.deep})`;
    stage.querySelector("#tubeCurrent").style.background = `linear-gradient(180deg, ${c.main}, ${c.deep})`;
    stage.querySelector("#tubeCurrent").style.height = `${Math.max(30, Math.min(86, fillPct))}%`;
    stage.querySelector("#tubeCurrent").style.boxShadow = `0 0 18px ${c.glow}55`;
    stage.querySelector("#tubeBase").style.background = `linear-gradient(180deg, ${baseSample.main}, ${baseSample.deep})`;
    stage.querySelector("#tubeCurrPh").textContent = `pH ${ph.toFixed(1)}`;
  }

  function renderPhysicsBench(stage, exp, state) {
    const out = state?.outputs || {};
    const f = Number(state?.inputs?.focal_length_cm ?? 15);
    const doVal = Number(state?.inputs?.object_dist_cm ?? 30);
    const diVal = out.image_dist_cm ?? out.image_distance_cm ?? null;
    const isLens = exp?.solver === "thin_lens" || state?.plot_data?.chart_type === "thin_lens";

    if (!isLens) {
      // Animated 3D Wave Tank / Dual-Channel Physics Bench
      if (stage.dataset.built !== "wave") {
        stage.dataset.built = "wave";
        stage.innerHTML = `
          <div class="lab3d-toolbar">
            <div class="lab3d-title-row">
              <span class="lab3d-badge phys">3D PHYSICS BENCH</span>
              <strong>Live Oscillating Wave &amp; Signal Tank</strong>
            </div>
          </div>
          <div class="wave-bench">
            <div class="wave-glow-bar"></div>
            <div class="wave-sine wave-1"></div>
            <div class="wave-sine wave-2"></div>
            <div class="wave-readout">Adjust the parameter sliders on the left to shift wave phase &amp; response in real time.</div>
          </div>
        `;
      }
      return;
    }

    if (stage.dataset.built !== "lens") {
      stage.dataset.built = "lens";
      stage.innerHTML = `
        <div class="lab3d-toolbar">
          <div class="lab3d-title-row">
            <span class="lab3d-badge phys">3D OPTICAL BENCH</span>
            <strong id="lensImgLabel">Real Inverted Image</strong>
          </div>
          <div class="lab3d-controls">
            <button type="button" class="lab3d-action-btn" data-preset="2f">At 2F</button>
            <button type="button" class="lab3d-action-btn" data-preset="between">F – 2F</button>
            <button type="button" class="lab3d-action-btn" data-preset="virtual">Inside F</button>
          </div>
        </div>
        <div class="optics-bench">
          <div class="optics-rail"></div>
          <div id="optCandle" class="opt-candle">
            <div class="candle-flame"></div>
            <div class="candle-body"></div>
          </div>
          <div id="optBeamLeft" class="opt-beam left"></div>
          <div class="opt-lens-3d">
            <div class="lens-shine"></div>
          </div>
          <div id="optBeamRight" class="opt-beam right"></div>
          <div id="optScreen" class="opt-screen">
            <div id="optScreenImg" class="screen-image"></div>
          </div>
        </div>
      `;

      stage.querySelectorAll("[data-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const inputs = [...document.querySelectorAll("#controlsContainer input[type='range']")];
          const doSlider = inputs.find((el) => (el.closest(".control-group")?.textContent || "").toLowerCase().includes("object")) || inputs[1] || inputs[0];
          const fSlider = inputs.find((el) => (el.closest(".control-group")?.textContent || "").toLowerCase().includes("focal")) || inputs[0];
          if (!doSlider) return;
          const fv = fSlider ? parseFloat(fSlider.value) : 15;
          let target = fv * 2;
          if (btn.dataset.preset === "between") target = Math.round(fv * 1.45);
          if (btn.dataset.preset === "virtual") target = Math.max(parseFloat(doSlider.min), Math.round(fv * 0.65));
          doSlider.value = String(Math.min(parseFloat(doSlider.max), Math.max(parseFloat(doSlider.min), target)));
          doSlider.dispatchEvent(new Event("input", { bubbles: true }));
        });
      });
    }

    const objPct = Math.max(8, Math.min(40, 44 - (doVal / Math.max(f * 3, 45)) * 34));
    const isVirtual = diVal !== null && Number(diVal) < 0;
    const isInfinity = diVal === null || !isFinite(Number(diVal));

    stage.querySelector("#optCandle").style.left = `${objPct}%`;
    const scr = stage.querySelector("#optScreen");
    const imgLabel = stage.querySelector("#lensImgLabel");
    const scrImg = stage.querySelector("#optScreenImg");

    if (isInfinity) {
      imgLabel.textContent = "Image at Infinity (Parallel Rays)";
      scr.style.left = "88%";
      scrImg.style.opacity = "0.2";
      scrImg.classList.remove("inverted");
    } else if (isVirtual) {
      imgLabel.textContent = "Virtual Upright Image (Magnifier)";
      scr.style.left = `${Math.max(12, objPct - 6)}%`;
      scrImg.style.opacity = "0.55";
      scrImg.classList.remove("inverted");
    } else {
      const scrPct = Math.max(58, Math.min(90, 56 + (Math.abs(Number(diVal)) / Math.max(f * 3, 45)) * 32));
      imgLabel.textContent = "Real Inverted Image on Screen";
      scr.style.left = `${scrPct}%`;
      scrImg.style.opacity = "0.95";
      scrImg.classList.add("inverted");
    }
  }

  window.updateInteractiveLab3D = function (lab, exp, inputs, state) {
    window.__lastLabState = state;
    const stage = document.getElementById("lab3dStage");
    if (!stage || !lab) return;

    const text = `${lab.slug} ${lab.title} ${lab.discipline}`.toLowerCase();
    const isChem = text.includes("chem") || text.includes("titrat");
    const isPhys = text.includes("phys") || text.includes("optic") || text.includes("lens");

    if (lastLabSlug !== lab.slug) {
      stopPouring();
      stage.dataset.built = "";
      lastLabSlug = lab.slug;
    }

    if (isChem) {
      stage.classList.remove("hidden");
      renderChemistryBench(stage, state);
    } else if (isPhys) {
      stage.classList.remove("hidden");
      renderPhysicsBench(stage, exp, state);
    } else {
      stopPouring();
      stage.classList.add("hidden");
      stage.dataset.built = "";
    }
  };
})();
