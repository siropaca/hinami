/**
 * The paper's grain (紙の肌理): fine fractal noise, gray around the middle, laid over the paper
 * with the overlay blend, so it lightens and darkens the paper by turns and leaves its color as
 * the token says on average. These values are the source of truth for the web mock, which draws
 * the noise with an SVG filter (feTurbulence), and for the iOS app, whose tiles
 * apps/ios/Scripts/gen-ios.ts computes from the same values with the noise of the SVG
 * specification. Whether the app keeps the grain, and how strongly, is judged on the device
 * (design/README.md "実機で一緒に見るもの").
 */
export const paperGrain = {
  /** Side of the square tile, in points. The noise is stitched, so tiles join without seams. */
  tileSize: 180,
  /** feTurbulence (type fractalNoise): how fine the noise is. */
  baseFrequency: 0.85,
  /** feTurbulence: how many octaves of noise are added up. */
  numOctaves: 3,
  /** feTurbulence: the seed of the noise (the SVG default, which the mock's filter leaves unset). */
  seed: 0,
  /**
   * How far the noise is stretched from its middle gray. Fractal noise stays close to the
   * middle, and laid over the paper as it comes it cannot be seen.
   */
  contrast: 2.6,
  /** How strongly the grain shows on each paper. */
  opacity: { light: 0.3, dark: 0.22 },
} as const
