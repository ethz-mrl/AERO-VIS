/*
 * Design space search results for AERO-VIS (supplementary material).
 *
 * Transcribed verbatim from Table "Design space search results" of the
 * authors' response to the reviewers. Relative pose estimation AUC is reported
 * at error thresholds of 5/10/20 degrees. Latencies are measured for the
 * captured CUDA graph of the TensorRT-compiled models with 16-bit
 * floating-point precision and 240x400 pixels input resolution on an
 * NVIDIA Jetson Orin NX. dAuc10 and dLatency are relative to SuperEvent
 * (the first row).
 *
 * `mcts`     "dt" for fixed time windows, "ne" for a fixed number of events
 *            per channel.
 * `params`   MCTS window parameters, in seconds ("dt") or events/pixel ("ne").
 * `tag`      Marks the three named configurations that are highlighted in the
 *            paper: the SuperEvent baseline, SuperEvent+ and SuperLitE.
 * `mark`     Per-column emphasis as printed in the paper: "b" = best (bold),
 *            "u" = second best (underlined). Stored explicitly rather than
 *            recomputed, so the page reproduces the published table exactly
 *            (AUC@10 has a tie at 39.6 that the paper breaks by hand).
 */

const SEARCH_DATA = [
  // --- MCTS with fixed time windows -----------------------------------------
  { mcts: "dt", backbone: "M1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 22.7, auc10: 35.8, auc20: 46.7, dAuc10: 0.0, latency: 26.2, dLatency: 0.0, tag: "superevent" },
  { mcts: "dt", backbone: "M1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 192, auc5: 22.3, auc10: 33.3, auc20: 43.2, dAuc10: -6.8, latency: 26.1, dLatency: -0.4 },
  { mcts: "dt", backbone: "M1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 128, auc5: 21.0, auc10: 31.1, auc20: 40.4, dAuc10: -13.1, latency: 25.2, dLatency: -3.8 },
  { mcts: "dt", backbone: "M1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 96, auc5: 22.3, auc10: 33.7, auc20: 44.1, dAuc10: -5.7, latency: 25.2, dLatency: -3.8 },
  { mcts: "dt", backbone: "M1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 20.5, auc10: 30.8, auc20: 40.3, dAuc10: -13.9, latency: 25.2, dLatency: -3.8 },
  { mcts: "dt", backbone: "M1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 32, auc5: 18.3, auc10: 27.5, auc20: 36.3, dAuc10: -23.2, latency: 25.2, dLatency: -3.8 },
  { mcts: "dt", backbone: "M2", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 19.9, auc10: 29.6, auc20: 38.6, dAuc10: -17.3, latency: 14.4, dLatency: -45.0 },
  { mcts: "dt", backbone: "M3", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 18.7, auc10: 28.9, auc20: 38.8, dAuc10: -19.2, latency: 2.0, dLatency: -92.4 },
  { mcts: "dt", backbone: "M4", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 10.9, auc10: 18.6, auc20: 26.8, dAuc10: -48.1, latency: 1.4, dLatency: -94.7, mark: { latency: "b", dLatency: "b" } },
  { mcts: "dt", backbone: "V1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 20.2, auc10: 31.7, auc20: 42.2, dAuc10: -11.2, latency: 5.0, dLatency: -80.9 },
  { mcts: "dt", backbone: "V1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 192, auc5: 20.5, auc10: 31.2, auc20: 41.0, dAuc10: -12.8, latency: 4.9, dLatency: -81.3 },
  { mcts: "dt", backbone: "V1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 128, auc5: 21.6, auc10: 33.0, auc20: 43.2, dAuc10: -7.8, latency: 5.2, dLatency: -80.2 },
  { mcts: "dt", backbone: "V1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 96, auc5: 20.9, auc10: 31.5, auc20: 41.3, dAuc10: -11.9, latency: 5.3, dLatency: -79.8 },
  { mcts: "dt", backbone: "V1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 20.9, auc10: 31.8, auc20: 41.8, dAuc10: -11.2, latency: 5.3, dLatency: -79.8 },
  { mcts: "dt", backbone: "V1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 32, auc5: 19.9, auc10: 30.2, auc20: 39.9, dAuc10: -15.4, latency: 4.9, dLatency: -81.3 },
  { mcts: "dt", backbone: "V2", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 19.9, auc10: 30.5, auc20: 40.4, dAuc10: -14.7, latency: 3.7, dLatency: -85.9 },
  { mcts: "dt", backbone: "V3", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 19.7, auc10: 30.5, auc20: 40.4, dAuc10: -14.8, latency: 3.0, dLatency: -88.5 },
  { mcts: "dt", backbone: "V4", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 32, auc5: 17.1, auc10: 25.9, auc20: 34.2, dAuc10: -27.6, latency: 2.7, dLatency: -89.7 },
  { mcts: "dt", backbone: "V5", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 15.5, auc10: 24.7, auc20: 33.8, dAuc10: -31.1, latency: 1.8, dLatency: -93.1 },
  { mcts: "dt", backbone: "V3", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 19.8, auc10: 30.5, auc20: 40.4, dAuc10: -14.8, latency: 3.1, dLatency: -88.2 },
  { mcts: "dt", backbone: "V6", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 18.4, auc10: 28.3, auc20: 37.5, dAuc10: -20.8, latency: 2.5, dLatency: -90.5 },
  { mcts: "dt", backbone: "V6", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 16.9, auc10: 25.8, auc20: 34.4, dAuc10: -27.9, latency: 2.4, dLatency: -90.8 },

  // --- MCTS with a fixed number of events per channel -----------------------
  { mcts: "ne", backbone: "M1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 23.1, auc10: 39.3, auc20: 53.1, dAuc10: 9.9, latency: 26.2, dLatency: 0.0 },
  { mcts: "ne", backbone: "M1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 23.3, auc10: 39.2, auc20: 52.8, dAuc10: 9.8, latency: 25.1, dLatency: -4.2, mark: { auc5: "u" } },
  { mcts: "ne", backbone: "M1", channels: 8, params: "{0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 24.3, auc10: 40.1, auc20: 53.3, dAuc10: 12.1, latency: 25.1, dLatency: -4.2, tag: "superevent-plus", mark: { auc5: "b", auc10: "b", dAuc10: "b" } },
  { mcts: "ne", backbone: "M1", channels: 6, params: "{0.03, 0.1, 0.3}", dim: 256, auc5: 22.4, auc10: 37.7, auc20: 50.7, dAuc10: 5.4, latency: 25.1, dLatency: -4.2 },
  { mcts: "ne", backbone: "M1", channels: 6, params: "{0.01, 0.03, 0.1}", dim: 256, auc5: 22.3, auc10: 36.3, auc20: 48.6, dAuc10: 1.6, latency: 25.1, dLatency: -4.2 },
  { mcts: "ne", backbone: "V1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 22.9, auc10: 39.6, auc20: 54.0, dAuc10: 10.6, latency: 5.3, dLatency: -79.8, mark: { auc20: "u" } },
  { mcts: "ne", backbone: "V1", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 22.3, auc10: 38.6, auc20: 52.7, dAuc10: 7.9, latency: 5.2, dLatency: -80.2 },
  { mcts: "ne", backbone: "V3", channels: 10, params: "{0.01, 0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 22.4, auc10: 38.5, auc20: 52.8, dAuc10: 7.7, latency: 3.2, dLatency: -87.8 },
  { mcts: "ne", backbone: "V1", channels: 8, params: "{0.03, 0.1, 0.3, 1.0}", dim: 256, auc5: 22.5, auc10: 39.6, auc20: 54.5, dAuc10: 10.9, latency: 5.1, dLatency: -80.5, mark: { auc10: "u", auc20: "b", dAuc10: "u" } },
  { mcts: "ne", backbone: "V3", channels: 8, params: "{0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 22.2, auc10: 38.3, auc20: 52.7, dAuc10: 7.2, latency: 3.1, dLatency: -88.2 },
  { mcts: "ne", backbone: "V3", channels: 8, params: "{0.03, 0.1, 0.3, 1.0}", dim: 32, auc5: 22.1, auc10: 37.2, auc20: 50.7, dAuc10: 4.1, latency: 2.9, dLatency: -88.9 },
  { mcts: "ne", backbone: "V5", channels: 8, params: "{0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 20.2, auc10: 34.5, auc20: 47.7, dAuc10: -3.5, latency: 1.5, dLatency: -94.3, mark: { latency: "u", dLatency: "u" } },
  { mcts: "ne", backbone: "V7", channels: 8, params: "{0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 22.1, auc10: 38.1, auc20: 52.3, dAuc10: 6.5, latency: 2.6, dLatency: -90.1 },
  { mcts: "ne", backbone: "V4", channels: 8, params: "{0.03, 0.1, 0.3, 1.0}", dim: 64, auc5: 22.3, auc10: 38.4, auc20: 52.8, dAuc10: 7.4, latency: 2.5, dLatency: -90.5, tag: "superlite" },
  { mcts: "ne", backbone: "V4", channels: 8, params: "{0.03, 0.1, 0.3, 1.0}", dim: 32, auc5: 21.8, auc10: 37.7, auc20: 51.8, dAuc10: 5.5, latency: 3.3, dLatency: -87.4 },
  { mcts: "ne", backbone: "V4", channels: 6, params: "{0.03, 0.1, 0.3}", dim: 64, auc5: 21.8, auc10: 36.8, auc20: 50.1, dAuc10: 3.0, latency: 2.5, dLatency: -90.5 },
  { mcts: "ne", backbone: "V4", channels: 6, params: "{0.03, 0.1, 0.3}", dim: 32, auc5: 21.5, auc10: 35.9, auc20: 48.6, dAuc10: 0.5, latency: 2.5, dLatency: -90.5 },
];

/*
 * Backbone architecture codes. C denotes the number of input event/MCTS
 * channels. "VGG(a->b)" is a VGG-block consisting of a 3x3 convolution from a
 * to b channels, batch normalization and a ReLU activation; "P" is 2x2
 * maximum-pooling.
 */
const BACKBONES = {
  M1: { family: "MaxViT", arch: "MaxViT backbone (SuperEvent design)" },
  M2: { family: "MaxViT", arch: "MaxViT, patch size 4, block channels [64, 128, 256]" },
  M3: { family: "MobileNetV3", arch: "MobileNetV3-Large" },
  M4: { family: "MobileNetV3", arch: "MobileNetV3-Small" },
  V1: { family: "VGG", arch: "VGG(C→64), VGG(64→64), P, VGG(64→64), VGG(64→64), P, VGG(64→128), VGG(128→128), P, VGG(128→128), VGG(128→128) (SuperPoint design)" },
  V2: { family: "VGG", arch: "VGG(C→64), P, VGG(64→64), VGG(64→64), P, VGG(64→128), VGG(128→128), P, VGG(128→128), VGG(128→128)" },
  V3: { family: "VGG", arch: "VGG(C→64), P, VGG(64→64), P, VGG(64→128), VGG(128→128), P, VGG(128→128), VGG(128→128)" },
  V4: { family: "VGG", arch: "VGG(C→64), P, VGG(64→64), P, VGG(64→128), P, VGG(128→128)" },
  V5: { family: "VGG", arch: "P, VGG(C→64), P, VGG(64→128), VGG(128→128), P, VGG(128→128), VGG(128→128)" },
  V6: { family: "VGG", arch: "VGG(C→32), P, VGG(32→64), P, VGG(64→128), VGG(128→128), P, VGG(128→128), VGG(128→128)" },
  V7: { family: "VGG", arch: "VGG(C→64), P, VGG(64→64), P, VGG(64→128), P, VGG(128→128), VGG(128→128)" },
};

/* The three named configurations, in the paper's highlight colors. */
const TAGS = {
  "superevent": { label: "SuperEvent", color: "#FFE1A8", note: "baseline" },
  "superevent-plus": { label: "SuperEvent+", color: "#A8D8FF", note: "best accuracy" },
  "superlite": { label: "SuperLitE", color: "#C6F2C0", note: "best trade-off" },
};
