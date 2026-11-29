import type { ReactNode } from 'react'

/** On iOS the app runs on the real device, so there is no frame. */
export function DeviceFrame({ children }: { readonly children: ReactNode }) {
  return children
}
