/**
 * AI-Assisted Interactive Engineering Simulation and Virtual Laboratory Platform Canvas Visualizer
 * Pure HTML5 Canvas renderers for deterministic solver plot_data (works 100% offline, $0 budget).
 */

function renderSimulationCanvas(canvas, plotData) {
  if (!canvas || !plotData || !plotData.chart_type) return;

  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(300, Math.floor(rect.width));
  const height = 240;

  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#060911";
  ctx.fillRect(0, 0, width, height);

  if (plotData.chart_type === "rlc_sweep") {
    drawRLCSweep(ctx, width, height, plotData);
  } else if (plotData.chart_type === "thin_lens") {
    drawThinLens(ctx, width, height, plotData);
  } else if (plotData.chart_type === "generic_curve") {
    drawGenericCurve(ctx, width, height, plotData);
  } else if (plotData.chart_type === "bar_chart") {
    drawBarChart(ctx, width, height, plotData);
  } else if (plotData.chart_type === "dual_wave") {
    drawDualWave(ctx, width, height, plotData);
  }
}

function drawGenericCurve(ctx, w, h, data) {
  const pad = { top: 30, right: 20, bottom: 34, left: 48 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const xs = data.x || [];
  const ys = data.y || [];
  if (xs.length === 0) return;

  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = data.y_min !== undefined ? data.y_min : Math.min(...ys);
  const yMax = data.y_max !== undefined ? data.y_max : Math.max(...ys, yMin + 1);

  const xOf = (x) => pad.left + ((x - xMin) / (xMax - xMin || 1)) * plotW;
  const yOf = (y) => pad.top + plotH - ((y - yMin) / (yMax - yMin || 1)) * plotH;

  // Grid
  ctx.strokeStyle = "#1b253a";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gy = pad.top + (plotH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, gy);
    ctx.lineTo(w - pad.right, gy);
    ctx.stroke();

    const val = (yMax - ((yMax - yMin) / 4) * i).toFixed(1).replace(/\.0$/, "");
    ctx.fillStyle = "#64748b";
    ctx.font = "10px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(val, pad.left - 8, gy + 4);
  }

  // Axes
  ctx.strokeStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(w - pad.right, pad.top + plotH);
  ctx.stroke();

  // Optional vertical guide
  if (data.guide_x !== undefined && data.guide_x >= xMin && data.guide_x <= xMax) {
    const gx = xOf(data.guide_x);
    ctx.save();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.55)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(gx, pad.top);
    ctx.lineTo(gx, pad.top + plotH);
    ctx.stroke();
    ctx.restore();
    if (data.guide_label) {
      ctx.fillStyle = "#34d399";
      ctx.font = "10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(data.guide_label, gx, pad.top - 8);
    }
  }

  // Curve
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  xs.forEach((x, i) => {
    const px = xOf(x);
    const py = yOf(Math.max(yMin, Math.min(yMax, ys[i])));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Marker
  if (data.marker_x !== undefined && data.marker_y !== undefined) {
    const mx = xOf(Math.max(xMin, Math.min(xMax, data.marker_x)));
    const my = yOf(Math.max(yMin, Math.min(yMax, data.marker_y)));
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(mx, my, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#060911";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Labels
  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(data.title || "Simulation Plot", pad.left, 16);

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "10px system-ui, sans-serif";
  ctx.fillText(data.x_label || "", pad.left + plotW / 2, h - 10);
}

function drawBarChart(ctx, w, h, data) {
  const pad = { top: 32, right: 20, bottom: 36, left: 48 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const labels = data.labels || [];
  const values = data.values || [];
  if (labels.length === 0) return;

  const yMax = data.y_max || Math.max(...values, 1) * 1.2;
  const slotW = plotW / labels.length;
  const barW = Math.min(48, slotW * 0.62);

  // Baseline & grid
  ctx.strokeStyle = "#1b253a";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gy = pad.top + (plotH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, gy);
    ctx.lineTo(w - pad.right, gy);
    ctx.stroke();
  }

  ctx.strokeStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(w - pad.right, pad.top + plotH);
  ctx.stroke();

  labels.forEach((lbl, i) => {
    const val = values[i];
    const barH = Math.max(2, (Math.max(0, val) / yMax) * plotH);
    const bx = pad.left + i * slotW + (slotW - barW) / 2;
    const by = pad.top + plotH - barH;

    ctx.fillStyle = val === 0 ? "#334155" : (i % 2 === 0 ? "#38bdf8" : "#10b981");
    ctx.fillRect(bx, by, barW, barH);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(val), bx + barW / 2, by - 5);

    ctx.fillStyle = "#94a3b8";
    ctx.fillText(lbl, bx + barW / 2, h - 14);
  });

  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(data.title || "Bar Comparison", pad.left, 16);
}

function drawDualWave(ctx, w, h, data) {
  const pad = { top: 30, right: 20, bottom: 28, left: 40 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const xs = data.x || [];
  const y1 = data.y1 || [];
  const y2 = data.y2 || [];
  if (xs.length === 0) return;

  const allY = [...y1, ...y2];
  const yAbs = Math.max(...allY.map((v) => Math.abs(v)), 1.0) * 1.1;

  const xOf = (i) => pad.left + (i / Math.max(xs.length - 1, 1)) * plotW;
  const yOf = (y) => pad.top + plotH / 2 - (y / yAbs) * (plotH / 2);

  // Zero line
  ctx.strokeStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top + plotH / 2);
  ctx.lineTo(w - pad.right, pad.top + plotH / 2);
  ctx.stroke();

  // Wave 1
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  y1.forEach((v, i) => {
    if (i === 0) ctx.moveTo(xOf(i), yOf(v));
    else ctx.lineTo(xOf(i), yOf(v));
  });
  ctx.stroke();

  // Wave 2 (envelope / reconstructed)
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 3]);
  ctx.beginPath();
  y2.forEach((v, i) => {
    if (i === 0) ctx.moveTo(xOf(i), yOf(v));
    else ctx.lineTo(xOf(i), yOf(v));
  });
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(data.title || "Waveform", pad.left, 16);

  // Compact legend
  ctx.font = "10px system-ui, sans-serif";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`— ${data.y1_label || "Signal"}`, w - 165, 16);
  ctx.fillStyle = "#f59e0b";
  ctx.fillText(`-- ${data.y2_label || "Ref"}`, w - 85, 16);
}

function drawRLCSweep(ctx, w, h, data) {
  const pad = { top: 28, right: 20, bottom: 34, left: 48 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const freqs = data.frequencies_hz || [];
  const imps = data.impedances_ohm || [];
  if (freqs.length === 0) return;

  const fMin = freqs[0];
  const fMax = freqs[freqs.length - 1];
  const maxImp = Math.min(Math.max(...imps), 600);

  const xOf = (f) => pad.left + ((f - fMin) / (fMax - fMin)) * plotW;
  const yOf = (z) => pad.top + plotH - (Math.min(z, maxImp) / (maxImp || 1)) * plotH;

  ctx.strokeStyle = "#1b253a";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gy = pad.top + (plotH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, gy);
    ctx.lineTo(w - pad.right, gy);
    ctx.stroke();

    const val = Math.round(maxImp - (maxImp / 4) * i);
    ctx.fillStyle = "#64748b";
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${val}`, pad.left - 8, gy + 4);
  }

  ctx.strokeStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(w - pad.right, pad.top + plotH);
  ctx.stroke();

  const f0 = data.resonant_freq_hz;
  if (f0 >= fMin && f0 <= fMax) {
    const rx = xOf(f0);
    ctx.save();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.55)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(rx, pad.top);
    ctx.lineTo(rx, pad.top + plotH);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#34d399";
    ctx.font = "10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`f₀ ≈ ${f0} Hz`, rx, pad.top - 8);
  }

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  freqs.forEach((f, i) => {
    const x = xOf(f);
    const y = yOf(imps[i]);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  const curF = data.current_freq_hz;
  const curZ = data.current_impedance_ohm;
  const isNearResonance = Math.abs(curF - f0) <= 3;
  ctx.fillStyle = isNearResonance ? "#10b981" : "#f59e0b";
  ctx.beginPath();
  ctx.arc(xOf(curF), yOf(curZ), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#060911";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Impedance Z (Ω) vs. Frequency (Hz)", pad.left, 16);

  ctx.textAlign = "center";
  [10, 100, 200, 300].forEach((tick) => {
    ctx.fillText(`${tick} Hz`, xOf(tick), h - 10);
  });
}

function drawThinLens(ctx, w, h, data) {
  const f = data.focal_length_cm;
  const doVal = data.object_dist_cm;
  const diVal = data.image_dist_cm;
  const mag = data.magnification;

  const cx = w / 2;
  const cy = h / 2 + 8;
  const maxReach = Math.max(f * 2.4, doVal * 1.15, diVal && Math.abs(diVal) < 200 ? Math.abs(diVal) * 1.15 : 0, 60);
  const scale = (w * 0.44) / maxReach;

  const xObj = cx - doVal * scale;
  const objH = 44;

  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Optical Bench — f = ${f} cm | do = ${doVal} cm`, 14, 18);

  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(16, cy);
  ctx.lineTo(w - 16, cy);
  ctx.stroke();

  ctx.font = "10px system-ui, sans-serif";
  ctx.textAlign = "center";
  [
    { x: cx - f * scale, label: "F" },
    { x: cx + f * scale, label: "F'" },
    { x: cx - 2 * f * scale, label: "2F" },
    { x: cx + 2 * f * scale, label: "2F'" },
  ].forEach((m) => {
    if (m.x > 16 && m.x < w - 16) {
      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.arc(m.x, cy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(m.label, m.x, cy + 15);
    }
  });

  const lensHalfH = 74;
  ctx.strokeStyle = "#38bdf8";
  ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - lensHalfH);
  ctx.quadraticCurveTo(cx + 16, cy, cx, cy + lensHalfH);
  ctx.quadraticCurveTo(cx - 16, cy, cx, cy - lensHalfH);
  ctx.fill();
  ctx.stroke();

  const drawArrow = (x, baseY, tipY, color, dashed = false, label = "") => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, tipY);
    ctx.stroke();
    ctx.setLineDash([]);
    const dir = tipY < baseY ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(x, tipY);
    ctx.lineTo(x - 5, tipY - dir * 8);
    ctx.lineTo(x + 5, tipY - dir * 8);
    ctx.closePath();
    ctx.fill();
    if (label) {
      ctx.font = "10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, x, tipY + dir * 12);
    }
    ctx.restore();
  };

  drawArrow(xObj, cy, cy - objH, "#38bdf8", false, "Object");

  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
  ctx.beginPath();
  ctx.moveTo(xObj, cy - objH);
  ctx.lineTo(cx, cy - objH);
  if (diVal === null) {
    ctx.lineTo(w - 16, cy - objH + ((w - 16 - cx) * objH) / (f * scale));
  } else {
    const xImg = cx + diVal * scale;
    const clampedImgTipY = cy - Math.max(-90, Math.min(90, objH * mag));
    if (diVal > 0) ctx.lineTo(Math.min(w - 16, Math.max(cx + 10, xImg)), clampedImgTipY);
    else ctx.lineTo(w - 16, cy - objH + ((w - 16 - cx) * objH) / (f * scale));
  }
  ctx.stroke();

  ctx.strokeStyle = "rgba(167, 139, 250, 0.75)";
  ctx.beginPath();
  ctx.moveTo(xObj, cy - objH);
  const slope = objH / (cx - xObj);
  ctx.lineTo(w - 16, cy - objH + slope * (w - 16 - xObj));
  ctx.stroke();

  if (diVal !== null && mag !== null) {
    const xImg = cx + diVal * scale;
    const imgH = Math.max(-88, Math.min(88, objH * mag));
    if (xImg > 16 && xImg < w - 16) {
      const isVirtual = diVal < 0;
      drawArrow(xImg, cy, cy - imgH, isVirtual ? "#f59e0b" : "#10b981", isVirtual, isVirtual ? "Virtual Img" : "Real Img");
    }
  }
}
