/*
 * Results from the AERO-VIS paper (IEEE RA-L 2026), transcribed verbatim from
 * sec/4_exp.tex of the final submission.
 *
 *   POSE_EST   Table I   relative pose estimation AUC on ECD and EDS
 *   BENCHMARK  Table II  RMS ATE per sequence on rpg-stereo / TUM-VIE / VECtor
 *   DRONE      Table III RMS ATE for the indoor UAV experiments
 *
 * `mark` carries the paper's per-column emphasis: "b" = best (bold),
 * "u" = second best (underlined). Stored explicitly so the page reproduces the
 * published emphasis rather than a recomputed guess.
 *
 * Table IV (component cycle times) is deliberately not included.
 */

/* --- Table I -------------------------------------------------------------- *
 * Inference times are for the captured CUDA graph of the TensorRT-compiled
 * models at 16-bit floating-point precision and 240x400 pixels input, measured
 * on an NVIDIA Jetson Orin NX.
 *
 * The ECD columns must equal SEARCH_DATA rows 1 / 25 / 36 — the same three
 * configurations appear in the supplementary design space search table. */
const POSE_EST = {
  measures: [
    { dataset: "ECD", key: "ecd5", threshold: "@5°" },
    { dataset: "ECD", key: "ecd10", threshold: "@10°" },
    { dataset: "ECD", key: "ecd20", threshold: "@20°" },
    { dataset: "EDS", key: "eds5", threshold: "@5°" },
    { dataset: "EDS", key: "eds10", threshold: "@10°" },
    { dataset: "EDS", key: "eds20", threshold: "@20°" },
  ],
  methods: [
    {
      name: "SuperEvent", short: "SE", role: "baseline1",
      ecd5: 22.7, ecd10: 35.8, ecd20: 46.7,
      eds5: 25.3, eds10: 37.5, eds20: 48.9,
      infer: 26.2,
      mark: { ecd5: "u" },
    },
    {
      name: "SuperEvent+", short: "SE+", role: "ours",
      ecd5: 24.3, ecd10: 40.1, ecd20: 53.3,
      eds5: 32.4, eds10: 47.0, eds20: 60.2,
      infer: 25.1,
      mark: { ecd5: "b", ecd10: "b", ecd20: "b", eds5: "b", eds10: "b", eds20: "b", infer: "u" },
    },
    {
      name: "SuperLitE", short: "SL", role: "oursFast",
      ecd5: 22.3, ecd10: 38.4, ecd20: 52.8,
      eds5: 31.2, eds10: 46.0, eds20: 59.3,
      infer: 2.5,
      mark: { ecd10: "u", ecd20: "u", eds5: "u", eds10: "u", eds20: "u", infer: "b" },
    },
  ],
};

/* --- Table II ------------------------------------------------------------- *
 * RMS absolute trajectory error [cm], median of 5 runs. `null` = the system
 * crashed or diverged in at least 3 runs ("failed" in the paper).
 *
 * ESVO2, SDEVO and OKVIS2-SuperEvent+ run offline on a desktop PC; the
 * real-time columns run on a Jetson Orin NX. Event streams are downsampled to
 * 240x424 (TUM-VIE) and 240x320 (VECtor) for the Jetson evaluations.
 *
 * Two things from the paper's table are intentionally omitted here: the
 * OKVIS2-SuperLitE ablation column, and the parenthesised numbers for the
 * cropped rpg-stereo sequences used by ESVO2 and SDEVO. */
const BENCHMARK = {
  methods: [
    { key: "esvo2Off", name: "ESVO2", condition: "offline", role: "baseline1" },
    { key: "sdevoOff", name: "SDEVO", condition: "offline", role: "baseline2" },
    { key: "okvisSeOff", name: "OKVIS2-SuperEvent+", condition: "offline", role: "ours" },
    { key: "esvo2Rt", name: "ESVO2", condition: "realtime", role: "baseline1" },
    { key: "sdevoRt", name: "SDEVO", condition: "realtime", role: "baseline2" },
    { key: "aeroRt", name: "AERO-VIS", condition: "realtime", role: "oursFast" },
  ],
  datasets: [
    {
      name: "rpg-stereo", scale: "small-scale",
      sequences: [
        { seq: "bin", esvo2Off: 3.73, sdevoOff: 3.78, okvisSeOff: 0.56, esvo2Rt: 216.71, sdevoRt: 4.27, aeroRt: 1.43 },
        { seq: "boxes2", esvo2Off: 8.65, sdevoOff: 3.50, okvisSeOff: 1.60, esvo2Rt: 734.37, sdevoRt: 23.14, aeroRt: 2.86 },
        { seq: "desk2", esvo2Off: 44.42, sdevoOff: 5.56, okvisSeOff: 0.81, esvo2Rt: 61.98, sdevoRt: 27.46, aeroRt: 1.26 },
        { seq: "monitor2", esvo2Off: 1.87, sdevoOff: 2.73, okvisSeOff: 0.60, esvo2Rt: 2.33, sdevoRt: 3.08, aeroRt: 1.30 },
        { seq: "reader", esvo2Off: 123.82, sdevoOff: 1.59, okvisSeOff: 0.83, esvo2Rt: 102.02, sdevoRt: 6.44, aeroRt: 2.31 },
      ],
    },
    {
      name: "TUM-VIE", scale: "small-scale",
      sequences: [
        { seq: "1d-trans", esvo2Off: 2.19, sdevoOff: 1.10, okvisSeOff: 0.34, esvo2Rt: null, sdevoRt: 1.82, aeroRt: 1.48 },
        { seq: "3d-trans", esvo2Off: 14.45, sdevoOff: 1.39, okvisSeOff: 0.65, esvo2Rt: null, sdevoRt: 23.04, aeroRt: 0.89 },
        { seq: "6dof", esvo2Off: 3.48, sdevoOff: 2.22, okvisSeOff: 0.38, esvo2Rt: null, sdevoRt: 4.38, aeroRt: 1.05 },
        { seq: "desk", esvo2Off: 9.14, sdevoOff: 2.52, okvisSeOff: 0.36, esvo2Rt: null, sdevoRt: 18.56, aeroRt: 1.18 },
        { seq: "desk2", esvo2Off: 8.73, sdevoOff: 2.06, okvisSeOff: 0.31, esvo2Rt: null, sdevoRt: 18.47, aeroRt: 0.71 },
        { seq: "shake", esvo2Off: null, sdevoOff: 76.55, okvisSeOff: 3.79, esvo2Rt: null, sdevoRt: 91.61, aeroRt: 8.13 },
        { seq: "shake2", esvo2Off: null, sdevoOff: 59.09, okvisSeOff: 9.15, esvo2Rt: null, sdevoRt: 73.64, aeroRt: 13.46 },
      ],
    },
    {
      name: "VECtor", scale: "large-scale",
      sequences: [
        { seq: "corr.-dolly", esvo2Off: null, sdevoOff: 126.61, okvisSeOff: 73.28, esvo2Rt: null, sdevoRt: 352.92, aeroRt: 174.55 },
        { seq: "corr.-walk", esvo2Off: null, sdevoOff: 331.33, okvisSeOff: 70.22, esvo2Rt: null, sdevoRt: 290.12, aeroRt: 237.36 },
        { seq: "school-dolly", esvo2Off: 1448.08, sdevoOff: 101.46, okvisSeOff: 74.51, esvo2Rt: null, sdevoRt: 247.86, aeroRt: 281.45 },
        { seq: "school-scooter", esvo2Off: null, sdevoOff: 824.45, okvisSeOff: 174.44, esvo2Rt: null, sdevoRt: 612.34, aeroRt: 256.20 },
        { seq: "units-dolly", esvo2Off: null, sdevoOff: 474.20, okvisSeOff: 136.72, esvo2Rt: null, sdevoRt: 564.34, aeroRt: 207.08 },
        { seq: "units-scooter", esvo2Off: null, sdevoOff: 1530.22, okvisSeOff: 138.48, esvo2Rt: null, sdevoRt: 2828.34, aeroRt: 326.76 },
      ],
    },
  ],
};

/* --- Table III ------------------------------------------------------------ *
 * RMS ATE [cm] for the indoor drone experiments. The baseline is the original
 * frame-based OKVIS2 on a RealSense 455; AERO-VIS is event-based onboard. */
const DRONE = {
  methods: [
    { key: "okvis", name: "OKVIS2 (frame-based)", role: "baseline1" },
    { key: "aero", name: "AERO-VIS", role: "oursFast" },
  ],
  experiments: [
    {
      movement: "“8” shape", lighting: "normal", control: "closed-loop",
      okvis: 2.14, aero: 10.83, mark: { okvis: "b" },
    },
    {
      movement: "In-place rotation", lighting: "HDR", control: "closed-loop",
      okvis: null, okvisNote: "drone crashed after large drift",
      aero: 25.53, mark: { aero: "b" },
    },
    {
      movement: "Aggressive", lighting: "normal", control: "handheld",
      okvis: 78.08, aero: 7.78, mark: { aero: "b" },
    },
  ],
};
