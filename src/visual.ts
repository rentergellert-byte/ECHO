/** Units are world-space unless the name specifies pixels, seconds or degrees. */
export const visual = {
  ringRadius: 5.06,
  lobeHeight: 1.42,
  crossingDepth: 1.22,
  ribbonHalfWidth: .448,
  crossingTaper: .0625,
  twistPhase: -.39,
  desktopRoll: .151,
  portraitRoll: .39,
  widthFraction: .89,
  portraitWidthFraction: .89,
  // Frame the orbit independently of its material thickness.
  desktopFrame: { width: 10.9410, height: 4.6947 },
  portraitFrame: { width: 10.7718, height: 7.5501 },
  flowPeriod: 92,
  breathingPeriod: 15,
  chapterOrbitPeriod: 420,
  chapterEnterMs: 800,
  chapterReturnMs: 720,
  eofSequenceMs: 5350,
  eofReducedMs: 1750,
  orbitOrigin: .867,
  glow: 1.0,
  iridescence: .66,
  starRadiance: 1.12,
  dustCount: 22500,
  mobileDustCount: 11000,
  pixelRatioLimit: 1.85,
  parallax: .014
} as const;

