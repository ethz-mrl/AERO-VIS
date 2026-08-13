/*
 * Renders the design space search supplementary material from SEARCH_DATA
 * (static/js/search_data.js):
 *
 *   #search-chart   latency vs. AUC@10 scatter with the Pareto frontier
 *   #search-table   the full 39-configuration table, sortable
 *   #search-legend  the backbone architecture codes
 *
 * The chart and the table read the same array, so they cannot drift. The table
 * is the chart's accessible twin: every value the tooltip shows is also printed
 * there, so nothing is gated behind hover.
 */

(function () {
  "use strict";

  const SVG_NS = VIZ.SVG_NS;
  const C = VIZ.C;
  const el = VIZ.el;
  const signed = VIZ.signed;

  const UNIT = { dt: "s", ne: "ev/px" };
  const MCTS_NOTE = { dt: "fixed time windows", ne: "fixed event count" };

  /* "Ne" needs a real <sub>: U+2091 (subscript e) is missing from Arial and
   * Helvetica, so a literal "Nₑ" renders as tofu on common systems. */
  function mctsNode(m) {
    const frag = document.createDocumentFragment();
    if (m === "dt") {
      frag.appendChild(document.createTextNode("Δt"));
    } else {
      frag.appendChild(document.createTextNode("N"));
      const sub = document.createElement("sub");
      sub.textContent = "e";
      frag.appendChild(sub);
    }
    return frag;
  }

  /* ----------------------------------------------------------------------- *
   * Pareto frontier: minimal latency, maximal AUC@10. Computed rather than
   * hard-coded so it stays correct if the data is ever extended.
   * ----------------------------------------------------------------------- */
  function paretoFront(data) {
    const order = data
      .map((d, i) => i)
      .sort((a, b) => data[a].latency - data[b].latency || data[b].auc10 - data[a].auc10);
    const front = [];
    let best = -Infinity;
    for (const i of order) {
      if (data[i].auc10 > best) {
        best = data[i].auc10;
        front.push(i);
      }
    }
    return front;
  }

  /* ----------------------------------------------------------------------- *
   * Chart
   * ----------------------------------------------------------------------- */
  const X_TICKS = [1.5, 2, 3, 5, 10, 20, 30];
  const X_DOMAIN = [1.3, 32];
  const Y_TICKS = [20, 25, 30, 35, 40];
  const Y_DOMAIN = [17, 42];

  /* Hand-placed offsets for the three direct labels, so they sit clear of the
   * dot clusters and of the plot edges. */
  const LABEL_POS = {
    "superevent": { dx: -12, dy: 5, anchor: "end" },
    "superevent-plus": { dx: -12, dy: -8, anchor: "end" },
    "superlite": { dx: 11, dy: -7, anchor: "start" },
  };

  function drawChart(host, data, hooks) {
    const width = host.clientWidth || 720;
    const compact = width < 560;
    const height = Math.round(Math.max(300, Math.min(440, width * 0.58)));
    const m = compact
      ? { t: 14, r: 14, b: 44, l: 44 }
      : { t: 18, r: 22, b: 50, l: 56 };
    const pw = width - m.l - m.r;
    const ph = height - m.t - m.b;

    host.textContent = "";
    const svg = el("svg", {
      width: width, height: height,
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label":
        "Scatter plot of inference latency against relative pose estimation AUC at 10 degrees " +
        "for 39 design space search configurations. The fixed-event-count MCTS configurations " +
        "reach higher accuracy than every fixed-time-window configuration. SuperLitE sits on " +
        "the Pareto frontier at 2.5 milliseconds and 38.4 percent. The full values are listed " +
        "in the table below.",
    }, host);

    const lx = Math.log(X_DOMAIN[0]), lxSpan = Math.log(X_DOMAIN[1]) - lx;
    const X = (v) => m.l + ((Math.log(v) - lx) / lxSpan) * pw;
    const Y = (v) => m.t + ph - ((v - Y_DOMAIN[0]) / (Y_DOMAIN[1] - Y_DOMAIN[0])) * ph;

    /* --- grid, axes ----------------------------------------------------- */
    const chrome = el("g", {}, svg);
    for (const t of Y_TICKS) {
      el("line", {
        x1: m.l, x2: m.l + pw, y1: Y(t), y2: Y(t),
        stroke: C.grid, "stroke-width": 1,
      }, chrome);
      el("text", {
        x: m.l - 9, y: Y(t) + 4, "text-anchor": "end",
        fill: C.inkMuted, "font-size": compact ? 10 : 11,
        style: "font-variant-numeric: tabular-nums",
      }, chrome).textContent = t;
    }
    for (const t of X_TICKS) {
      el("line", {
        x1: X(t), x2: X(t), y1: m.t, y2: m.t + ph,
        stroke: C.grid, "stroke-width": 1,
      }, chrome);
      el("text", {
        x: X(t), y: m.t + ph + (compact ? 15 : 17), "text-anchor": "middle",
        fill: C.inkMuted, "font-size": compact ? 10 : 11,
        style: "font-variant-numeric: tabular-nums",
      }, chrome).textContent = t;
    }
    el("line", {
      x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph,
      stroke: C.axis, "stroke-width": 1,
    }, chrome);

    el("text", {
      x: m.l + pw / 2, y: height - (compact ? 8 : 10), "text-anchor": "middle",
      fill: C.inkSecondary, "font-size": compact ? 11 : 12,
    }, chrome).textContent = "Inference latency on Jetson Orin NX [ms, log scale]";
    el("text", {
      x: 0, y: 0, "text-anchor": "middle",
      transform: `translate(${compact ? 12 : 14},${m.t + ph / 2}) rotate(-90)`,
      fill: C.inkSecondary, "font-size": compact ? 11 : 12,
    }, chrome).textContent = "AUC@10° [%]";

    /* --- Pareto frontier ------------------------------------------------ *
     * Drawn as a staircase, which is what the frontier of a (minimise
     * latency, maximise AUC) set actually is. Interpolating straight between
     * the points would suggest a smooth trade-off curve through configurations
     * that were never measured.                                            */
    const front = paretoFront(data);
    const step = [];
    front.forEach((i, k) => {
      const x = X(data[i].latency), y = Y(data[i].auc10);
      if (k) step.push(`${x},${step[step.length - 1].split(",")[1]}`);
      step.push(`${x},${y}`);
    });
    el("polyline", {
      points: step.join(" "),
      fill: "none", stroke: C.inkMuted, "stroke-width": 2,
      "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.55,
    }, svg);

    /* --- dots ----------------------------------------------------------- *
     * Ne drawn over dt (it is the finding), named configurations on top.   */
    const dots = new Array(data.length);
    const order = data
      .map((d, i) => i)
      .sort((a, b) =>
        (data[a].tag ? 2 : data[a].mcts === "ne" ? 1 : 0) -
        (data[b].tag ? 2 : data[b].mcts === "ne" ? 1 : 0));
    for (const i of order) {
      const d = data[i];
      dots[i] = el("circle", {
        cx: X(d.latency), cy: Y(d.auc10), r: d.tag ? 6.5 : 4.5,
        fill: C[d.mcts], stroke: C.surface, "stroke-width": 2,
      }, svg);
    }

    /* --- direct labels for the three named configurations --------------- */
    if (!compact) {
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        if (!d.tag) continue;
        const p = LABEL_POS[d.tag];
        const t = el("text", {
          x: X(d.latency) + p.dx, y: Y(d.auc10) + p.dy,
          "text-anchor": p.anchor, fill: C.ink,
          "font-size": 12, "font-weight": 600,
          "paint-order": "stroke", stroke: C.surface, "stroke-width": 3,
        }, svg);
        t.textContent = TAGS[d.tag].label;
      }
    }

    /* --- nearest-point hover layer -------------------------------------- *
     * The clusters overlap (five configurations share 25.1 ms), so per-dot
     * hit circles would hide each other. The pointer only has to be closest. */
    const halo = el("circle", {
      r: 11, fill: "none", stroke: C.ink, "stroke-width": 1.5,
      opacity: 0, "pointer-events": "none",
    }, svg);
    const hit = el("rect", {
      x: m.l, y: m.t, width: pw, height: ph, fill: "transparent",
    }, svg);

    let active = -1;
    const setActive = (i) => {
      if (i === active) return;
      active = i;
      if (i < 0) {
        halo.setAttribute("opacity", 0);
        hooks.onHover(-1);
        return;
      }
      halo.setAttribute("cx", X(data[i].latency));
      halo.setAttribute("cy", Y(data[i].auc10));
      halo.setAttribute("stroke", C[data[i].mcts]);
      halo.setAttribute("opacity", 1);
      hooks.onHover(i);
    };

    hit.addEventListener("pointermove", (ev) => {
      const box = svg.getBoundingClientRect();
      const px = ev.clientX - box.left, py = ev.clientY - box.top;
      let bi = -1, bd = 32 * 32;
      for (let i = 0; i < data.length; i++) {
        const dx = X(data[i].latency) - px, dy = Y(data[i].auc10) - py;
        const dist = dx * dx + dy * dy;
        if (dist < bd) { bd = dist; bi = i; }
      }
      setActive(bi);
      if (bi >= 0) hooks.moveTip(ev.clientX, ev.clientY);
    });
    hit.addEventListener("pointerleave", () => setActive(-1));

    return {
      /* Table row -> chart. Kept separate from setActive so it does not
       * disturb the pointer's own hover state. */
      highlight(i) {
        halo.setAttribute("opacity", 0);
        if (i < 0) return;
        halo.setAttribute("cx", X(data[i].latency));
        halo.setAttribute("cy", Y(data[i].auc10));
        halo.setAttribute("stroke", C[data[i].mcts]);
        halo.setAttribute("opacity", 1);
      },
      clear() { setActive(-1); },
    };
  }

  /* ----------------------------------------------------------------------- *
   * Legend
   * ----------------------------------------------------------------------- */
  function buildChartLegend(host) {
    const mctsEntry = (m) => (txt) => {
      txt.appendChild(document.createTextNode("MCTS "));
      txt.appendChild(mctsNode(m));
      txt.appendChild(document.createTextNode(" (" + MCTS_NOTE[m] + ")"));
    };
    VIZ.legend(host, [
      { kind: "dot", color: C.dt, build: mctsEntry("dt") },
      { kind: "dot", color: C.ne, build: mctsEntry("ne") },
      { kind: "line", color: C.inkMuted, opacity: 0.55, label: "Pareto frontier" },
    ]);
  }

  /* ----------------------------------------------------------------------- *
   * Tooltip — VIZ.tooltip with the configuration rows this chart needs.
   * ----------------------------------------------------------------------- */
  function buildTooltip() {
    const tip = VIZ.tooltip();
    return {
      show(d) {
        tip.show({
          value: d.auc10.toFixed(1) + " %",
          unit: "AUC@10°",
          name: d.tag ? TAGS[d.tag].label + " — " + TAGS[d.tag].note : null,
          nameColor: d.tag ? C[d.mcts] : null,
          rows: [
            (row) => {
              row.appendChild(document.createTextNode("MCTS "));
              row.appendChild(mctsNode(d.mcts));
              row.appendChild(document.createTextNode(" · " + [
                d.backbone,
                d.channels + " channels",
                d.params + " " + UNIT[d.mcts],
                d.dim + "-d descriptor",
              ].join(" · ")));
            },
            "Latency " + d.latency.toFixed(1) + " ms" +
            " · AUC@5° " + d.auc5.toFixed(1) + " %" +
            " · AUC@20° " + d.auc20.toFixed(1) + " %" +
            " · ΔAUC@10° " + signed(d.dAuc10) + " %",
          ],
        });
      },
      move: tip.move,
      hide: tip.hide,
    };
  }

  /* ----------------------------------------------------------------------- *
   * Table
   * ----------------------------------------------------------------------- */
  const COLS = [
    { key: "mcts", head: "MCTS\ntype", numeric: false, node: (d) => mctsNode(d.mcts) },
    { key: "backbone", head: "Backbone", numeric: false, fmt: (d) => d.backbone, title: (d) => BACKBONES[d.backbone].arch },
    { key: "channels", head: "# MCTS\nchannels", numeric: true, fmt: (d) => String(d.channels) },
    { key: "params", head: "MCTS\nparameters", numeric: false, wide: true, fmt: (d) => d.params + " " + UNIT[d.mcts] },
    { key: "dim", head: "Descriptor\ndim.", numeric: true, fmt: (d) => String(d.dim) },
    { key: "auc5", head: "AUC@5°\n[%]", numeric: true, fmt: (d) => d.auc5.toFixed(1) },
    { key: "auc10", head: "AUC@10°\n[%]", numeric: true, fmt: (d) => d.auc10.toFixed(1) },
    { key: "auc20", head: "AUC@20°\n[%]", numeric: true, fmt: (d) => d.auc20.toFixed(1) },
    { key: "dAuc10", head: "ΔAUC@10°\n[%]", numeric: true, fmt: (d) => signed(d.dAuc10) },
    { key: "latency", head: "Latency\n[ms]", numeric: true, fmt: (d) => d.latency.toFixed(1) },
    { key: "dLatency", head: "ΔLatency\n[%]", numeric: true, fmt: (d) => signed(d.dLatency) },
  ];

  function buildTable(host, data, hooks) {
    const table = document.createElement("table");
    table.className = "table is-narrow is-hoverable is-fullwidth search-table";

    const thead = document.createElement("thead");
    const hrow = document.createElement("tr");
    COLS.forEach((col, ci) => {
      const th = document.createElement("th");
      th.className = "is-sortable" + (col.numeric ? " is-num" : "");
      col.head.split("\n").forEach((line, li) => {
        if (li) th.appendChild(document.createElement("br"));
        th.appendChild(document.createTextNode(line));
      });
      const caret = document.createElement("span");
      caret.className = "sort-caret";
      th.appendChild(caret);
      th.tabIndex = 0;
      th.setAttribute("role", "button");
      th.setAttribute("aria-label", "Sort by " + col.head.replace("\n", " "));
      const act = () => hooks.onSort(ci);
      th.addEventListener("click", act);
      th.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); }
      });
      hrow.appendChild(th);
    });
    thead.appendChild(hrow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    table.appendChild(tbody);
    host.textContent = "";
    host.appendChild(table);

    const rows = data.map((d, i) => {
      const tr = document.createElement("tr");
      if (d.tag) tr.className = "is-tagged tag-" + d.tag;
      COLS.forEach((col) => {
        const td = document.createElement("td");
        if (col.numeric) td.className = "is-num";
        if (col.wide) td.className = (td.className + " is-wide").trim();
        const mark = (d.mark || {})[col.key];
        let sink = td;
        if (mark === "b") {
          sink = document.createElement("strong");
          td.appendChild(sink);
        } else if (mark === "u") {
          sink = document.createElement("u");
          td.appendChild(sink);
        }
        if (col.node) sink.appendChild(col.node(d));
        else sink.textContent = col.fmt(d);
        if (col.title) td.title = col.title(d);
        tr.appendChild(td);
      });
      if (d.tag) {
        const chip = document.createElement("span");
        chip.className = "row-chip";
        chip.textContent = TAGS[d.tag].label;
        tr.firstChild.appendChild(chip);
      }
      tr.addEventListener("pointerenter", () => hooks.onRowHover(i));
      tr.addEventListener("pointerleave", () => hooks.onRowHover(-1));
      return tr;
    });

    return {
      render(order) {
        tbody.textContent = "";
        for (const i of order) tbody.appendChild(rows[i]);
      },
      markSort(ci, dir) {
        hrow.querySelectorAll("th").forEach((th, i) => {
          th.classList.toggle("is-sorted", i === ci);
          th.querySelector(".sort-caret").textContent =
            i === ci ? (dir > 0 ? " ▲" : " ▼") : "";
        });
      },
      row(i) { return rows[i]; },
    };
  }

  /* ----------------------------------------------------------------------- *
   * Backbone legend
   * ----------------------------------------------------------------------- */
  function buildBackboneLegend(host) {
    const table = document.createElement("table");
    table.className = "table is-narrow is-fullwidth backbone-table";
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    ["Code", "Family", "Architecture"].forEach((h) => {
      const th = document.createElement("th");
      th.textContent = h;
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    for (const code in BACKBONES) {
      const tr = document.createElement("tr");
      const c = document.createElement("td");
      const codeEl = document.createElement("code");
      codeEl.textContent = code;
      c.appendChild(codeEl);
      tr.appendChild(c);
      const fam = document.createElement("td");
      fam.textContent = BACKBONES[code].family;
      tr.appendChild(fam);
      const arch = document.createElement("td");
      arch.className = "is-arch";
      arch.textContent = BACKBONES[code].arch;
      tr.appendChild(arch);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    host.textContent = "";
    host.appendChild(table);
  }

  /* ----------------------------------------------------------------------- *
   * Wire-up
   * ----------------------------------------------------------------------- */
  function init() {
    const chartHost = document.getElementById("search-chart");
    const tableHost = document.getElementById("search-table");
    const legendHost = document.getElementById("search-legend");
    const keyHost = document.getElementById("search-chart-legend");
    if (!chartHost || !tableHost) return;

    const data = SEARCH_DATA;
    const tip = buildTooltip();

    let chart = null;
    let hovered = -1;

    const table = buildTable(tableHost, data, {
      onSort: (ci) => sortBy(ci),
      onRowHover: (i) => {
        if (chart) chart.highlight(i);
      },
    });
    table.render(data.map((d, i) => i));

    const hooks = {
      onHover: (i) => {
        if (hovered >= 0) table.row(hovered).classList.remove("is-hovered");
        hovered = i;
        if (i < 0) { tip.hide(); return; }
        table.row(i).classList.add("is-hovered");
        tip.show(data[i]);
      },
      moveTip: (x, y) => tip.move(x, y),
    };

    const draw = () => {
      hooks.onHover(-1);           // a redraw drops the old hover layer
      chart = drawChart(chartHost, data, hooks);
    };
    VIZ.responsive(chartHost, draw);   // draws once, then on every width change
    if (keyHost) buildChartLegend(keyHost);
    if (legendHost) buildBackboneLegend(legendHost);

    /* Sort state: click cycles desc -> asc -> back to the paper's order. */
    let sortCol = -1, sortDir = 0;
    function sortBy(ci) {
      if (ci === sortCol) {
        sortDir = sortDir === -1 ? 1 : 0;
        if (sortDir === 0) sortCol = -1;
      } else {
        sortCol = ci;
        sortDir = -1;
      }
      const order = data.map((d, i) => i);
      if (sortCol >= 0) {
        const col = COLS[sortCol];
        order.sort((a, b) => {
          const av = data[a][col.key], bv = data[b][col.key];
          const cmp = col.numeric
            ? av - bv
            : String(av).localeCompare(String(bv));
          /* Direction applies to the comparison only; ties always keep the
           * paper's ordering rather than flipping with the sort direction. */
          return cmp ? cmp * (sortDir === 1 ? 1 : -1) : a - b;
        });
      }
      table.render(order);
      table.markSort(sortCol, sortDir);
    }

    /* A fixed-position tooltip would otherwise hang in place while the page
     * scrolls out from under the point it describes. */
    window.addEventListener("scroll", () => { if (chart) chart.clear(); },
      { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
