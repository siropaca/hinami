import type { HostInstance } from 'react-native'

/** A box on the screen, in window points. */
export interface WindowBox {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** The view that holds the strip's first print (the one the OS shows now). */
let printView: HostInstance | null = null

/**
 * Remembers the view of the strip's first print, so the camera can fly the shot exactly onto
 * it. Pass it as the `ref` of that view; React calls it with null when the view goes away.
 * @param view - The view, or null.
 */
export function setStripPrintView(view: HostInstance | null): void {
  printView = view
}

/**
 * Measures a view in window points.
 * @param view - The view (nothing is measured without one).
 * @returns Its box, or undefined when it cannot be measured in time.
 */
export function measureInWindow(
  view: HostInstance | null,
): Promise<WindowBox | undefined> {
  return new Promise((resolve) => {
    if (!view) {
      resolve(undefined)
      return
    }
    const late = setTimeout(() => resolve(undefined), 120)
    view.measureInWindow((x, y, width, height) => {
      clearTimeout(late)
      resolve(width > 0 ? { x, y, width, height } : undefined)
    })
  })
}

/**
 * Measures the strip's first print where it is now (the strip moves when the tab bar shrinks).
 * @returns Its box, or undefined when no strip is in view.
 */
export function measureStripPrint(): Promise<WindowBox | undefined> {
  return measureInWindow(printView)
}
