/*
 * Charts for the paper's results (RESULTS_DATA in results_data.js):
 *
 *   #chart-pose       Table I    grouped AUC bars + inference-time bars
 *   #chart-benchmark  Table II   one per-dataset panel, offline vs real-time
 *   #chart-drone      Table III  grouped bars for the indoor UAV experiments
 *
 * Every series colour clears 3:1 on white, so the charts stand on their own;
 * the per-sequence and per-configuration numbers live in the paper. Bars in the
 * horizontal panels still carry their value at the tip, which is what makes the
 * benchmark and drone comparisons readable without hovering.
 */

(function () {
  "use strict";

  const C = VIZ.C;
  const el = VIZ.el;
  const num = VIZ.num;

  /* ----------------------------------------------------------------------- *
   * Bar geometry. Data-end rounded 4px, baseline end square — a bar always
   * reads as anchored to its axis.
   * ----------------------------------------------------------------------- */
  const MAX_BAR = 24;

  function hBar(x0, y, w, h, r) {
    r = Math.max(0, Math.min(r, w, h / 2));
    if (w <= 0.5) return `M ${x0},${y} H ${x0 + 0.5} V ${y + h} H ${x0} Z`;
    return `M ${x0},${y} H ${x0 + w - r} Q ${x0 + w},${y} ${x0 + w},${y + r}` +
           ` V ${y + h - r} Q ${x0 + w},${y + h} ${x0 + w - r},${y + h} H ${x0} Z`;
  }

  function vBar(x, yBase, yTop, w, r) {
    const h = yBase - yTop;
    r = Math.max(0, Math.min(r, w / 2, h));
    if (h <= 0.5) return `M ${x},${yBase} H ${x + w} V ${yBase - 0.5} H ${x} Z`;
    return `M ${x},${yBase} V ${yTop + r} Q ${x},${yTop} ${x + r},${yTop}` +
           ` H ${x + w - r} Q ${x + w},${yTop} ${x + w},${yTop + r} V ${yBase} Z`;
  }

  function axisLabel(parent, x, y, text, size, anchor, fill) {
    const t = el("text", {
      x: x, y: y, "text-anchor": anchor || "middle",
      fill: fill || C.inkMuted, "font-size": size || 11,
    }, parent);
    t.textContent = text;
    return t;
  }

  /* ----------------------------------------------------------------------- *
   * Vertical grouped columns. Used for the two AUC panels of Table I and for
   * the UAV experiments of Table III, so those three read as one family.
   *   spec = { title, yTitle, groups:[{label, bars:[{name,value,color,note}]}],
   *            max, height, unit, valueLabels, aria }
   * ----------------------------------------------------------------------- */
  function drawColumns(host, spec, tip) {
    const width = host.clientWidth || 460;
    const compact = width < 380;
    const height = spec.height;
    const m = { t: spec.title ? 24 : 10, r: 8, b: 30, l: 40 };
    const pw = width - m.l - m.r, ph = height - m.t - m.b;

    host.textContent = "";
    const svg = el("svg", {
      width: width, height: height, viewBox: `0 0 ${width} ${height}`,
      role: "img", "aria-label": spec.aria,
    }, host);

    if (spec.title) {
      const t = el("text", {
        x: 1, y: 14, "text-anchor": "start", fill: C.ink,
        "font-size": 12, "font-weight": 600,
      }, svg);
      t.textContent = spec.title;
    }

    const { ticks, top } = VIZ.niceTicks(spec.max);
    const Y = VIZ.linScale(0, top, m.t + ph, m.t);
    for (const t of ticks) {
      el("line", {
        x1: m.l, x2: m.l + pw, y1: Y(t), y2: Y(t),
        stroke: t === 0 ? C.axis : C.grid, "stroke-width": 1,
      }, svg);
      axisLabel(svg, m.l - 7, Y(t) + 4, t, 10, "end");
    }
    if (spec.yTitle) {
      const yt = el("text", {
        x: 0, y: 0, "text-anchor": "middle",
        transform: `translate(11,${m.t + ph / 2}) rotate(-90)`,
        fill: C.inkSecondary, "font-size": 10,
      }, svg);
      yt.textContent = spec.yTitle;
    }

    const nBars = spec.groups[0].bars.length;
    const gw = pw / spec.groups.length;
    const bw = Math.min(spec.barMax || MAX_BAR, (gw - (compact ? 10 : 18)) / nBars);

    spec.groups.forEach((g, gi) => {
      const gx = m.l + gi * gw + (gw - bw * nBars - 2 * (nBars - 1)) / 2;
      g.bars.forEach((b, bi) => {
        const x = gx + bi * (bw + 2);          // 2px surface gap between bars
        if (b.value === null) {
          /* Keep the slot and say so, rather than leaving a silent hole. */
          const f = el("text", {
            x: x + bw / 2, y: Y(0) - 6, "text-anchor": "start",
            transform: `rotate(-90 ${x + bw / 2} ${Y(0) - 6})`,
            fill: C.inkMuted, "font-size": 10, "font-style": "italic",
          }, svg);
          f.textContent = "failed";
          return;
        }
        el("path", { d: vBar(x, Y(0), Y(b.value), bw, 4), fill: b.color }, svg)
          .addEventListener("pointermove", (ev) => {
            tip.show({
              value: num(b.value) + (spec.unit || ""), unit: spec.tipUnit,
              name: b.name, nameColor: b.color, rows: b.tipRows || [g.label],
            });
            tip.move(ev.clientX, ev.clientY);
          });
        if (spec.valueLabels) {
          axisLabel(svg, x + bw / 2, Y(b.value) - 5, num(b.value), 10, "middle", C.ink);
        }
      });
      axisLabel(svg, m.l + gi * gw + gw / 2, m.t + ph + 15, g.label,
                compact ? 10 : 11, "middle", C.inkSecondary);
    });
    svg.addEventListener("pointerleave", tip.hide);
  }

  /* One AUC panel per dataset, both on the same y scale so ECD and EDS stay
   * directly comparable. */
  function drawAucPanel(host, dataset, tip) {
    const measures = POSE_EST.measures.filter((x) => x.dataset === dataset);
    drawColumns(host, {
      title: dataset,
      yTitle: "AUC [%]",
      height: 128,
      max: 60.2,                 // shared across both panels, not per panel
      unit: " %",
      groups: measures.map((meas) => ({
        label: meas.threshold,
        bars: POSE_EST.methods.map((meth) => ({
          name: meth.name, value: meth[meas.key], color: C[meth.role],
          tipRows: [dataset + " · AUC " + meas.threshold +
                    " · inference " + meth.infer.toFixed(1) + " ms"],
        })),
      })),
      tipUnit: "AUC",
      aria: "Grouped bar chart of relative pose estimation area-under-curve on the " +
            dataset + " dataset at 5, 10 and 20 degree error thresholds for SuperEvent, " +
            "SuperEvent+ and SuperLitE. Both of our variants beat the baseline at every " +
            "threshold. " + measures.map((meas) => meas.threshold + ": " +
              POSE_EST.methods.map((mm) => mm.name + " " + mm[meas.key].toFixed(1))
                .join(", ")).join("; ") + ".",
    }, tip);
  }

  function drawPoseInfer(host, tip) {
    const width = host.clientWidth || 300;
    const rowH = 34;
    const m = { t: 26, r: 52, b: 46, l: 88 };
    const methods = POSE_EST.methods;
    const plotH = methods.length * rowH;
    /* Beside the AUC panel this matches its 300px height so the two align;
     * once the pair wraps to one column, padding to 300px would just leave a
     * gap, so shrink to the content. */
    const stacked = host.parentElement &&
                    host.clientWidth > host.parentElement.clientWidth - 40;
    const height = stacked ? m.t + plotH + m.b : 300;
    const pw = width - m.l - m.r;
    const top = m.t + (height - m.t - m.b - plotH) / 2;

    host.textContent = "";
    const svg = el("svg", {
      width: width, height: height, viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label":
        "Bar chart of inference time on an NVIDIA Jetson Orin NX: SuperEvent 26.2 milliseconds, " +
        "SuperEvent+ 25.1 milliseconds, SuperLitE 2.5 milliseconds.",
    }, host);

    const { ticks, top: xTop } = VIZ.niceTicks(26.2);
    const X = VIZ.linScale(0, xTop, m.l, m.l + pw);
    for (const t of ticks) {
      el("line", {
        x1: X(t), x2: X(t), y1: top - 6, y2: top + plotH + 6,
        stroke: t === 0 ? C.axis : C.grid, "stroke-width": 1,
      }, svg);
      axisLabel(svg, X(t), top + plotH + 20, t, 10);
    }

    methods.forEach((meth, i) => {
      const y = top + i * rowH + (rowH - MAX_BAR) / 2;
      el("path", {
        d: hBar(X(0), y, X(meth.infer) - X(0), MAX_BAR, 4),
        fill: C[meth.role],
      }, svg).addEventListener("pointermove", (ev) => {
        tip.show({
          value: meth.infer.toFixed(1) + " ms", unit: "inference",
          name: meth.name, nameColor: C[meth.role],
          rows: ["TensorRT FP16, CUDA graph, 240 × 400 px input"],
        });
        tip.move(ev.clientX, ev.clientY);
      });
      axisLabel(svg, m.l - 8, y + MAX_BAR / 2 + 4, meth.name, 11, "end", C.inkSecondary);
      /* Only three bars here, so every one carries its value. */
      axisLabel(svg, X(meth.infer) + 6, y + MAX_BAR / 2 + 4,
                meth.infer.toFixed(1) + " ms", 11, "start", C.ink);
    });
    svg.addEventListener("pointerleave", tip.hide);

    axisLabel(svg, m.l + pw / 2, top + plotH + 39, "Inference time [ms]", 12, "middle", C.inkSecondary);
  }

  /* ----------------------------------------------------------------------- *
   * Shared horizontal grouped-bar panel, used by Tables II and III.
   *   spec = { title, groups:[{label, rows:[{label, value, color, note}]}],
   *            unit, max, aria }
   * A row with value === null is kept and annotated instead of dropped, so an
   * absent result reads as a failure rather than as missing data.
   * ----------------------------------------------------------------------- */
  function drawPanel(host, spec, tip) {
    const width = host.clientWidth || 360;
    const labelW = Math.min(112, Math.max(84, width * 0.3));
    const m = { t: spec.title ? 26 : 8, r: 46, b: 38, l: labelW };
    const rowH = 22, groupGap = 20, barH = 14;
    const nRows = spec.groups.reduce((a, g) => a + g.rows.length, 0);
    const plotH = nRows * rowH + (spec.groups.length - 1) * groupGap +
                  spec.groups.length * 16;
    const height = m.t + plotH + m.b;
    const pw = width - m.l - m.r;

    host.textContent = "";
    const svg = el("svg", {
      width: width, height: height, viewBox: `0 0 ${width} ${height}`,
      role: "img", "aria-label": spec.aria,
    }, host);

    if (spec.title) {
      const t = el("text", {
        x: 1, y: 15, "text-anchor": "start", fill: C.ink,
        "font-size": 13, "font-weight": 600,
      }, svg);
      t.textContent = spec.title;
    }

    const { ticks, top } = VIZ.niceTicks(spec.max);
    const X = VIZ.linScale(0, top, m.l, m.l + pw);

    for (const t of ticks) {
      el("line", {
        x1: X(t), x2: X(t), y1: m.t, y2: m.t + plotH - 8,
        stroke: t === 0 ? C.axis : C.grid, "stroke-width": 1,
      }, svg);
      axisLabel(svg, X(t), m.t + plotH + 6, t, 10);
    }
    axisLabel(svg, m.l + pw / 2, m.t + plotH + 26, spec.unit, 11, "middle", C.inkSecondary);

    let y = m.t;
    for (const g of spec.groups) {
      const gl = el("text", {
        x: 1, y: y + 11, "text-anchor": "start",
        fill: C.inkSecondary, "font-size": 11, "font-weight": 600,
      }, svg);
      gl.textContent = g.label;
      y += 16;

      for (const r of g.rows) {
        const by = y + (rowH - barH) / 2;
        axisLabel(svg, m.l - 8, by + barH / 2 + 4, r.label, 11, "end", C.inkSecondary);
        if (r.value === null) {
          const f = axisLabel(svg, X(0) + 6, by + barH / 2 + 4, "failed", 11, "start", C.inkMuted);
          f.setAttribute("font-style", "italic");
          if (r.note) {
            const nx = X(0) + 46;
            const n = axisLabel(svg, nx, by + barH / 2 + 4, "— " + r.note, 10, "start", C.inkMuted);
            n.setAttribute("font-style", "italic");
            /* Measure rather than guess: on a narrow viewport this note is wider
             * than the plot and would be clipped by the SVG viewport. The
             * caption carries the same detail, so dropping it loses nothing. */
            if (nx + n.getComputedTextLength() > m.l + pw) n.remove();
          }
        } else {
          el("path", {
            d: hBar(X(0), by, X(r.value) - X(0), barH, 4), fill: r.color,
          }, svg).addEventListener("pointermove", (ev) => {
            tip.show({
              value: num(r.value) + " cm", unit: spec.tipUnit || "RMS ATE",
              name: r.label, nameColor: r.color,
              rows: r.tipRows || [],
            });
            tip.move(ev.clientX, ev.clientY);
          });
          axisLabel(svg, X(r.value) + 6, by + barH / 2 + 4, num(r.value), 11, "start", C.ink);
        }
        y += rowH;
      }
      y += groupGap;
    }
    svg.addEventListener("pointerleave", tip.hide);
  }

  /* ----------------------------------------------------------------------- *
   * Table II — per-dataset arithmetic means over the per-sequence RMS ATE.
   * Computed here rather than hard-coded, so the chart cannot drift from the
   * transcribed per-sequence data.
   * ----------------------------------------------------------------------- */
  function datasetMeans(ds) {
    const out = {};
    for (const meth of BENCHMARK.methods) {
      const vals = ds.sequences.map((s) => s[meth.key]);
      out[meth.key] = vals.some((v) => v === null)
        ? null                                   // failed >= 1 sequence: omitted
        : vals.reduce((a, b) => a + b, 0) / vals.length;
    }
    return out;
  }

  const SHORT = {
    "OKVIS2-SuperEvent+": "OKVIS2-SE+",
    "ESVO2": "ESVO2", "SDEVO": "SDEVO", "AERO-VIS": "AERO-VIS",
  };

  function drawBenchmark(host, tip) {
    host.textContent = "";
    for (const ds of BENCHMARK.datasets) {
      const means = datasetMeans(ds);
      const panel = document.createElement("div");
      panel.className = "viz-panel";
      host.appendChild(panel);

      const mk = (condition) => BENCHMARK.methods
        .filter((mm) => mm.condition === condition)
        .map((mm) => ({
          label: SHORT[mm.name] || mm.name,
          value: means[mm.key] === null ? null : means[mm.key],
          color: C[mm.role],
          note: means[mm.key] === null ? "≥ 1 sequence diverged" : null,
          tipRows: [
            ds.name + " · mean over " + ds.sequences.length + " sequences",
            condition === "offline" ? "Offline, desktop PC" : "Real-time, Jetson Orin NX",
          ],
        }));

      const groups = [
        { label: "Offline processing", rows: mk("offline") },
        { label: "Real-time (Jetson Orin NX)", rows: mk("realtime") },
      ];
      const max = Math.max(...groups.flatMap((g) => g.rows.map((r) => r.value || 0)));

      VIZ.responsive(panel, () => drawPanel(panel, {
        title: ds.name + " (" + ds.sequences.length + " sequences)",
        groups: groups, max: max, unit: "mean RMS ATE [cm]",
        aria: "Mean RMS absolute trajectory error on the " + ds.name + " dataset, " +
              "offline and real-time. " +
              groups.flatMap((g) => g.rows.map((r) =>
                r.label + " " + (r.value === null ? "failed" : num(r.value) + " centimetres")))
                .join(", ") + ".",
      }, tip));
    }
  }

  /* ----------------------------------------------------------------------- *
   * Table III — indoor UAV experiments
   * ----------------------------------------------------------------------- */
  function drawDrone(host, tip) {
    /* Column chart so it sits beside the tall Fig. 1 panel group. The group
     * labels repeat the sub-figure letters, which is what pairs each pair of
     * bars with its trajectory panel — the panels have three different paper
     * widths, so laying them out as literal side-by-side rows would be ragged. */
    const SHORT_LABEL = ["(a) normal light", "(b) HDR", "(c) handheld"];
    const groups = DRONE.experiments.map((e, i) => ({
      label: SHORT_LABEL[i],
      bars: DRONE.methods.map((mm) => ({
        name: mm.name === "OKVIS2 (frame-based)" ? "OKVIS2 (frames)" : mm.name,
        value: e[mm.key],
        color: C[mm.role],
        tipRows: [e.movement + ", " + e.lighting + " lighting, " + e.control +
                  (e[mm.key] === null && e.okvisNote ? " — " + e.okvisNote : "")],
      })),
    }));
    const max = Math.max(...groups.flatMap((g) => g.bars.map((b) => b.value || 0)));
    VIZ.responsive(host, () => drawColumns(host, {
      /* Height chosen so the chart column matches the height of the
       * three-panel figure group beside it: that group measures 688px, and the
       * legend plus caption around the chart account for 120px of it. Bars are
       * widened to suit the taller plot. */
      yTitle: "RMS ATE [cm]", height: 568, barMax: 44, max: max, valueLabels: true,
      unit: "", tipUnit: "RMS ATE [cm]",
      groups: groups,
      aria: "Column chart of RMS absolute trajectory error for the three indoor UAV " +
            "experiments. (a) normal light: OKVIS2 2.1, AERO-VIS 10.8 centimetres. " +
            "(b) HDR: OKVIS2 failed, the drone crashed; AERO-VIS 25.5 centimetres. " +
            "(c) handheld: OKVIS2 78.1, AERO-VIS 7.8 centimetres.",
    }, tip));
  }

  /* ----------------------------------------------------------------------- *
   * Wire-up
   * ----------------------------------------------------------------------- */
  function init() {
    if (typeof VIZ === "undefined" || typeof POSE_EST === "undefined") return;
    const tip = VIZ.tooltip();

    const ecdHost = document.getElementById("chart-pose-ecd");
    const edsHost = document.getElementById("chart-pose-eds");
    const inferHost = document.getElementById("chart-pose-infer");
    const poseKey = document.getElementById("chart-pose-legend");
    if (ecdHost) VIZ.responsive(ecdHost, () => drawAucPanel(ecdHost, "ECD", tip));
    if (edsHost) VIZ.responsive(edsHost, () => drawAucPanel(edsHost, "EDS", tip));
    if (inferHost) VIZ.responsive(inferHost, () => drawPoseInfer(inferHost, tip));
    if (poseKey) {
      VIZ.legend(poseKey, POSE_EST.methods.map((m) => ({
        kind: "rect", color: C[m.role],
        label: m.name + (m.role === "baseline1" ? " (baseline)" : " (ours)"),
      })));
    }

    const benchHost = document.getElementById("chart-benchmark");
    const benchKey = document.getElementById("chart-benchmark-legend");
    if (benchHost) drawBenchmark(benchHost, tip);
    if (benchKey) {
      VIZ.legend(benchKey, [
        { kind: "rect", color: C.baseline1, label: "ESVO2" },
        { kind: "rect", color: C.baseline2, label: "SDEVO" },
        { kind: "rect", color: C.ours, label: "OKVIS2-SuperEvent+ (ours, offline)" },
        { kind: "rect", color: C.oursFast, label: "AERO-VIS (ours, real-time)" },
      ]);
    }

    const droneHost = document.getElementById("chart-drone");
    const droneKey = document.getElementById("chart-drone-legend");
    if (droneHost) drawDrone(droneHost, tip);
    if (droneKey) {
      VIZ.legend(droneKey, [
        { kind: "rect", color: C.baseline1, label: "OKVIS2 (frame-based)" },
        { kind: "rect", color: C.oursFast, label: "AERO-VIS (ours)" },
      ]);
    }

    window.addEventListener("scroll", tip.hide, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
