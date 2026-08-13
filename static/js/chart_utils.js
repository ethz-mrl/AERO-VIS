/*
 * Shared chart plumbing for the AERO-VIS project page, used by results.js
 * (the paper's Tables I-III) and search.js (the supplementary design space
 * search). Exposes one global: VIZ.
 *
 * Colour convention across every chart on the page. Validated with the six
 * checks of the dataviz method against this page's white surface. The 4-hue
 * benchmark set clears every all-pairs gate with worst CVD dE 13.0 and worst
 * normal-vision dE 16.3:
 *
 *   blue   #2a78d6  external baseline #1  (SuperEvent, ESVO2, frame OKVIS2)
 *   violet #4a3aa7  external baseline #2  (SDEVO)
 *   orange #eb6834  our accuracy variant  (SuperEvent+, OKVIS2-SuperEvent+)
 *   teal   #00a296  our deployed system   (SuperLitE, AERO-VIS)
 *
 * All four clear 3:1 against white, so no series depends on a table view or on
 * per-mark labels to be readable. Teal replaced aqua #1baf7a, which measured
 * only 2.82:1; the swap also lifted worst-case CVD separation from dE 9.2 to
 * 13.0. If you change any of these, re-run the six checks against #ffffff --
 * contrast is the gate that is easiest to break by eye.
 */

window.VIZ = (function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  const C = {
    /* categorical slots — see the header comment for what each one means */
    baseline1: "#2a78d6",
    baseline2: "#4a3aa7",
    ours: "#eb6834",
    oursFast: "#00a296",

    /* ordinal blue ramp, light->dark, for ordered categories */
    ramp: ["#86b6ef", "#3987e5", "#256abf", "#104281"],

    /* chrome and ink */
    surface: "#ffffff",
    ink: "#0b0b0b",
    inkSecondary: "#52514e",
    inkMuted: "#898781",
    grid: "#e1e0d9",
    axis: "#c3c2b7",
  };

  /* Aliases kept for the supplementary scatter, where blue is the baseline's
   * MCTS formulation and orange is ours. */
  C.dt = C.baseline1;
  C.ne = C.ours;

  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(SVG_NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1);

  /* Values on this page span 0.3 to 2828, so a fixed decimal count is wrong at
   * both ends: keep one decimal while it carries information, drop it once the
   * integer part is large enough that it does not. */
  const num = (v) => (v >= 100 ? v.toFixed(0) : v.toFixed(1));

  /* --- scales ------------------------------------------------------------- */
  const linScale = (d0, d1, p0, p1) => (v) => p0 + ((v - d0) / (d1 - d0)) * (p1 - p0);
  const logScale = (d0, d1, p0, p1) => {
    const l0 = Math.log(d0), span = Math.log(d1) - l0;
    return (v) => p0 + ((Math.log(v) - l0) / span) * (p1 - p0);
  };

  /* "Nice" upper bound and tick step for a linear axis starting at zero.
   *
   * Picks the candidate step that wastes the least headroom above the data
   * while keeping the interval count readable. Deriving the step straight from
   * max/count instead leaves a lot of empty plot: for a max of 78 it lands on
   * a step of 50 and an axis running to 100, rather than 20 running to 80. */
  function niceTicks(max) {
    const mag = Math.pow(10, Math.floor(Math.log10(max || 1)));
    const candidates = [];
    for (const scale of [mag / 10, mag, mag * 10]) {
      for (const m of [1, 2, 2.5, 5]) {
        const step = m * scale;
        if (step <= 0) continue;
        const n = Math.ceil(max / step - 1e-9);
        if (n >= 3 && n <= 6) candidates.push({ step: step, n: n, top: n * step });
      }
    }
    // least headroom first; on a tie prefer fewer, larger intervals
    candidates.sort((a, b) => (a.top - b.top) || (a.n - b.n));
    const pick = candidates[0] || { step: max || 1, n: 1, top: max || 1 };
    const ticks = [];
    for (let i = 0; i <= pick.n; i++) ticks.push(+(i * pick.step).toFixed(10));
    return { ticks: ticks, top: pick.top };
  }

  /* --- legend ------------------------------------------------------------- *
   * Identity is never carried by colour alone: every chart with two or more
   * series gets one of these. `items` are {kind: "dot"|"line"|"rect", color,
   * label} or {build(span)} when the label needs markup. */
  function legend(host, items) {
    host.textContent = "";
    for (const it of items) {
      const item = document.createElement("span");
      item.className = "viz-legend-item";
      const key = document.createElementNS(SVG_NS, "svg");
      key.setAttribute("width", 16);
      key.setAttribute("height", 12);
      key.setAttribute("aria-hidden", "true");
      if (it.kind === "line") {
        el("line", {
          x1: 1, x2: 15, y1: 6, y2: 6, stroke: it.color,
          "stroke-width": 2, "stroke-linecap": "round", opacity: it.opacity || 1,
        }, key);
      } else if (it.kind === "rect") {
        el("rect", { x: 2, y: 2, width: 12, height: 9, rx: 2, fill: it.color }, key);
      } else {
        el("circle", {
          cx: 8, cy: 6, r: 4.5,
          fill: it.hollow ? "none" : it.color,
          stroke: it.hollow ? it.color : "none", "stroke-width": 2,
        }, key);
      }
      item.appendChild(key);
      const txt = document.createElement("span");
      if (it.build) it.build(txt); else txt.textContent = it.label;
      item.appendChild(txt);
      host.appendChild(item);
    }
  }

  /* --- tooltip ------------------------------------------------------------ *
   * Tooltips enhance, they never gate: every value a tooltip shows is also
   * printed beside its mark or reachable from the paper. `show` takes
   * {value, unit, name, nameColor, rows[]}. All text goes in via textContent. */
  function tooltip() {
    const tip = document.createElement("div");
    tip.className = "viz-tooltip";
    tip.hidden = true;
    document.body.appendChild(tip);

    return {
      show(spec) {
        tip.textContent = "";
        if (spec.value !== undefined) {
          const head = document.createElement("div");
          head.className = "viz-tip-head";
          const val = document.createElement("strong");
          val.textContent = spec.value;
          head.appendChild(val);
          if (spec.unit) {
            const u = document.createElement("span");
            u.textContent = spec.unit;
            head.appendChild(u);
          }
          tip.appendChild(head);
        }
        if (spec.name) {
          const name = document.createElement("div");
          name.className = "viz-tip-name";
          if (spec.nameColor) {
            const key = document.createElementNS(SVG_NS, "svg");
            key.setAttribute("width", 14);
            key.setAttribute("height", 10);
            key.setAttribute("aria-hidden", "true");
            el("line", {
              x1: 1, x2: 13, y1: 5, y2: 5, stroke: spec.nameColor,
              "stroke-width": 2, "stroke-linecap": "round",
            }, key);
            name.appendChild(key);
          }
          const nt = document.createElement("span");
          nt.textContent = spec.name;
          name.appendChild(nt);
          tip.appendChild(name);
        }
        for (const r of spec.rows || []) {
          const row = document.createElement("div");
          row.className = "viz-tip-row";
          if (typeof r === "string") row.textContent = r; else r(row);
          tip.appendChild(row);
        }
        tip.hidden = false;
      },
      move(cx, cy) {
        const pad = 12;
        const w = tip.offsetWidth, h = tip.offsetHeight;
        let x = cx + pad, y = cy + pad;
        if (x + w > window.innerWidth - 8) x = cx - w - pad;
        if (y + h > window.innerHeight - 8) y = cy - h - pad;
        tip.style.left = Math.max(8, x) + "px";
        tip.style.top = Math.max(8, y) + "px";
      },
      hide() { tip.hidden = true; },
    };
  }

  /* --- responsive redraw -------------------------------------------------- *
   * Re-renders at real pixel sizes on width change rather than scaling a
   * viewBox, so label type stays the same size at every viewport. */
  function responsive(host, draw) {
    let raf = 0, last = -1;
    const run = () => { last = host.clientWidth; draw(last); };
    run();
    new ResizeObserver(() => {
      if (host.clientWidth === last || !host.clientWidth) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(run);
    }).observe(host);
    return run;
  }

  return {
    SVG_NS: SVG_NS,
    C: C,
    el: el,
    signed: signed,
    num: num,
    linScale: linScale,
    logScale: logScale,
    niceTicks: niceTicks,
    legend: legend,
    tooltip: tooltip,
    responsive: responsive,
  };
})();
