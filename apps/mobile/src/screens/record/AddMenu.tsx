import { Pressable, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { type MenuItem, MenuPanel } from '../../components/Menu'
import { useSideBand } from '../../components/PhoneFrame'
import {
  sideStripHeight,
  stripFrame,
  stripHeight,
} from '../../components/TabBarStandIn'

/** A way to record: the same three from the strip's ＋ and from ここで記録. */
export type RecordWay = 'shoot' | 'pick' | 'noPhoto'

/** What each way to record opens. */
export interface AddMenuActions {
  readonly onShoot: () => void
  readonly onPick: () => void
  readonly onNoPhoto: () => void
}

/**
 * The ways to record, as the strip's ＋ and ここで記録 offer them: 写真を撮る, 写真を選択,
 * 写真なしで記録. The camera only shoots, so choosing a photo and recording without one are
 * chosen here, before it opens (recording.md). 品を足す on a meal that is over offers the last
 * two only: the camera records now, not then. On iOS it is the OS menu (UIMenu), which keeps the
 * first item nearest the button: opening upward from the strip, 写真を撮る comes last.
 * @param actions - What each item opens; a way left out is not offered.
 * @param upward - The menu opens above its button (the strip), so the order is reversed.
 * @returns Menu items.
 */
export function addMenuItems(
  actions: Partial<AddMenuActions>,
  upward: boolean,
): MenuItem[] {
  const items: MenuItem[] = []
  if (actions.onShoot)
    items.push({
      label: '写真を撮る',
      icon: 'camera',
      onPress: actions.onShoot,
    })
  if (actions.onPick)
    items.push({ label: '写真を選択', icon: 'photos', onPress: actions.onPick })
  if (actions.onNoPhoto)
    items.push({
      label: '写真なしで記録',
      icon: 'edit',
      onPress: actions.onNoPhoto,
    })
  return upward ? items.reverse() : items
}

/** Room between the strip's top and the menu. */
const menuGap = 8

/** How far the menu stays in from the strip's right end (the ＋ sits there). */
const menuRightInset = 4

/** Props of AddMenuOverlay. */
export interface AddMenuOverlayProps extends AddMenuActions {
  /** Closes the menu (a press anywhere else, as on iOS). An item opens its screen in its place. */
  readonly onClose?: () => void
}

/**
 * The strip's ＋ menu, open: the OS menu rises from the ＋ at the strip's right end, over the
 * screen as it is (an OS menu does not dim what is behind it). A press anywhere else closes it.
 * @returns The menu over a clear layer that catches the press outside it.
 */
export function AddMenuOverlay({ onClose, ...actions }: AddMenuOverlayProps) {
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const strip = stripFrame(frame.width, insets.bottom, band)
  const height = band ? sideStripHeight : stripHeight
  return (
    <View style={{ position: 'absolute', inset: 0 }}>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="閉じる"
        style={{ position: 'absolute', inset: 0 }}
      />
      <MenuPanel
        items={addMenuItems(actions, true)}
        style={{
          bottom: strip.bottom + height + menuGap,
          right: frame.width - (strip.left + strip.width) + menuRightInset,
        }}
      />
    </View>
  )
}
