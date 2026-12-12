import { space } from '@hinami/design'
import { View } from 'react-native'
import { Glass } from './Glass'
import { Icon } from './Icon'

/** Props of ZoomMark. */
export interface ZoomMarkProps {
  /** On a small print (a thumbnail), where a full-size mark would cover too much of it. */
  readonly small?: boolean
}

/**
 * The mark of a photo that opens large when pressed: a small round glass at the photo's bottom
 * right with the zoom symbol, so which photos open is seen before pressing (2026-12-12, the
 * maker: そういった仕様のときは画像の右下に虫眼鏡のマークをだす). It is not a button of its own:
 * the whole photo is, and the photo's label says so, so the mark is not read aloud. Its size does
 * not follow the text size, like the photo it sits on.
 */
export function ZoomMark({ small }: ZoomMarkProps) {
  const size = small ? 22 : 28
  const inset = small ? space.space1 : space.space2
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', right: inset, bottom: inset }}
    >
      <Glass
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="zoom" size={small ? 13 : 16} color="ink" />
      </Glass>
    </View>
  )
}
