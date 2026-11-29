import type { useRouter } from 'expo-router'
import type { FriendsLocal } from '../../mock/friends'

/** Which side of the QR exchange to open. */
export type QrSide = 'show' | 'scan'

/**
 * Opens the QR code (to show or to read). The first time the friend features are used, the name
 * is decided first (docs/ux/connect.md "名前").
 * @param router - The router.
 * @param local - Area state.
 * @param side - Show or read.
 */
export function openQr(
  router: ReturnType<typeof useRouter>,
  local: FriendsLocal,
  side: QrSide,
): void {
  if (!local.myName) {
    router.push({ pathname: '/friend-name', params: { next: side } })
    return
  }
  router.push(side === 'show' ? '/qr-show' : '/qr-scan')
}
