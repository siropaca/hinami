import { screenMargin } from '@hinami/design'
import type { ReactNode } from 'react'
import {
  ScrollView,
  type ScrollViewProps,
  View,
  type ViewStyle,
} from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { useTheme } from '../theme/theme'
import { chromeBottomSpace } from './TabBarStandIn'

/**
 * Width of the screen the component is drawn on (the device, not the browser window).
 * @returns Width in points.
 */
export function useScreenWidth(): number {
  return useSafeAreaFrame().width
}

/**
 * Width of the content between the side margins.
 * @returns Width in points.
 */
export function useContentWidth(): number {
  return useScreenWidth() - screenMargin * 2
}

/** Props of Screen. */
export interface ScreenProps extends ScrollViewProps {
  readonly children: ReactNode
  /** Leave room for the strip and the tab bar (screens inside tabs). */
  readonly withChrome?: boolean
  /** Extra space under the status bar (no navigation bar above). */
  readonly topSpace?: number
  readonly contentStyle?: ViewStyle
  /** Fixed parts that do not scroll (a header). */
  readonly header?: ReactNode
}

/**
 * A scrolling page of paper: side margins, the safe area on top, and room at the bottom for
 * the strip and the tab bar.
 */
export function Screen({
  children,
  withChrome = true,
  topSpace = 0,
  contentStyle,
  header,
  ...rest
}: ScreenProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      {header}
      <ScrollView
        {...rest}
        style={{ flex: 1 }}
        contentContainerStyle={[
          {
            paddingTop: header ? topSpace : insets.top + topSpace,
            paddingHorizontal: screenMargin,
            paddingBottom: withChrome
              ? chromeBottomSpace(insets.bottom)
              : insets.bottom + 24,
          },
          contentStyle,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  )
}

/** A thin rule (罫). */
export function Rule({
  strong,
  style,
}: {
  readonly strong?: boolean
  readonly style?: ViewStyle
}) {
  const { colors } = useTheme()
  return (
    <View
      style={[
        { height: 1, backgroundColor: strong ? colors.ink : colors.rule },
        style,
      ]}
    />
  )
}
