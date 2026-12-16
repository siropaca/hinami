/**
 * The screens the spec mock is drawn on, in points (ADR-0005, docs/design/layouts.md).
 * Keys follow the device names of the stage-flow tools (DEVICES in .claude/skills/stage-flow/
 * scripts/build.mjs, which both shooters read): a pattern opened at its device's size fills the
 * viewport exactly.
 */

/**
 * The fold of a foldable screen: a band across it that is kept free. On the iPhone Duo's open
 * inner screen it is about 40pt (measured on the simulator, iOS 27.1).
 */
export interface Fold {
  /**
   * vertical: the band runs from top to bottom (opened like a book, a page on each side).
   * horizontal: it runs across (the inner screen held upright, a half above and below).
   */
  readonly axis: 'vertical' | 'horizontal'
  /** From the left edge (vertical) or the top edge (horizontal) to the band. */
  readonly start: number
  /** Thickness of the band. */
  readonly width: number
}

/** One screen: its size, safe areas and corner radius, in points. */
export interface DeviceModel {
  /** Name in the switcher of the desk view. */
  readonly label: string
  readonly width: number
  readonly height: number
  /** Safe area at the top (status bar, Dynamic Island). */
  readonly top: number
  /** Safe area at the bottom (home indicator). 0 on phones with a home button. */
  readonly bottom: number
  readonly radius: number
  /** A phone with a home button: a 20pt status bar with the time in the middle, no indicator. */
  readonly homeButton?: boolean
  /** The Dynamic Island at the top of the screen. */
  readonly island?: boolean
  /**
   * Width of the band at the right edge where the OS moves the status bar, the navigation
   * buttons and the tab bar (iPhone Duo, closed, and open like a book).
   */
  readonly band?: number
  /** The fold (iPhone Duo, open). */
  readonly fold?: Fold
}

/**
 * Top of the page on a screen whose status is in the side band (the iPhone Duo closed, and open
 * like a book). The OS gives 0, but the logo's row would then run into the screen's rounded
 * corner (40pt), so the page starts this far down on both screens.
 */
const bandPageTop = 24

/**
 * Every screen the mock can be drawn on. `phone` is 393×852, the size the stage-flow shooter
 * takes by default: the iPhone 16 (the family's phone; the iPhone 15 and 15 Pro are the same).
 * The maker's own iPhone 16 Pro is 402×874 (`pro`). The iPhone Duo is measured on the simulator
 * (Xcode 27.2, iOS 27.2): the band where the OS puts the bars is 84pt; closed, the outer screen
 * leaves a page of 382pt; open like a book (951×669) the fold is a vertical 40pt band at x
 * 455–495; held upright (669×951) it runs across at y 455–495 and the status row is about 30pt.
 * With the status in the side band (closed, and open like a book), the OS gives the page no top
 * safe area; the page keeps bandPageTop anyway.
 */
export const devices = {
  phone: {
    label: 'iPhone 16',
    width: 393,
    height: 852,
    top: 59,
    bottom: 34,
    radius: 55,
    island: true,
  },
  pro: {
    label: 'iPhone 16 Pro',
    width: 402,
    height: 874,
    top: 62,
    bottom: 34,
    radius: 55,
    island: true,
  },
  se: {
    label: 'iPhone SE',
    width: 375,
    height: 667,
    top: 20,
    bottom: 0,
    radius: 0,
    homeButton: true,
  },
  max: {
    label: 'iPhone 16 Pro Max',
    width: 440,
    height: 956,
    top: 62,
    bottom: 34,
    radius: 62,
    island: true,
  },
  'duo-outer': {
    label: 'Duo 閉じた外の画面',
    width: 466,
    height: 678,
    top: bandPageTop,
    bottom: 34,
    radius: 40,
    band: 84,
  },
  'duo-open': {
    label: 'Duo 開いた内の画面・縦',
    width: 669,
    height: 951,
    top: 30,
    bottom: 34,
    radius: 40,
    fold: { axis: 'horizontal', start: 455, width: 40 },
  },
  'duo-book': {
    label: 'Duo 開いた内の画面・横',
    width: 951,
    height: 669,
    top: bandPageTop,
    bottom: 34,
    radius: 40,
    band: 84,
    fold: { axis: 'vertical', start: 455, width: 40 },
  },
} as const satisfies Readonly<Record<string, DeviceModel>>

/** Which screen to draw. */
export type DeviceKey = keyof typeof devices

/** The screen drawn when none is asked for: the size the shooter takes by default. */
export const defaultDevice: DeviceKey = 'phone'

/** Every device key, in the order of the switcher. */
export const deviceKeys = Object.keys(devices) as DeviceKey[]

/**
 * Whether a string names a device.
 * @param value - A device name, e.g. from the URL.
 * @returns True when it is a key of devices.
 */
export function isDeviceKey(value: string): value is DeviceKey {
  return value in devices
}

/**
 * The widest page the compact (iPhone) layout is drawn on: the iPhone Duo's closed outer screen.
 * A wider page (the Duo's inner screen held upright) puts the bars in a capsule in the middle.
 */
export const compactMaxWidth = 466
