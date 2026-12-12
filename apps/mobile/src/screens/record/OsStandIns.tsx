import { brandGold } from '@hinami/design'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg'
import { Glass } from '../../components/Glass'
import { SymbolMark } from '../../components/Logo'
import { Text } from '../../components/Text'
import { DarkTheme } from './parts'

/*
 * Stand-ins for surfaces the OS draws: notifications on the lock screen. Their look belongs to
 * iOS; only what HINAMI puts in them is designed here. The entry from the lock screen, Control
 * Center and the Action button (a control that opens HINAMI's camera) was taken out of the spec
 * until after the release (2026-12-12, the maker).
 */

/** White of the OS lock screen text. */
const osWhite = '#FFFFFF'

/** One notification on the lock screen. */
export interface NotificationVM {
  readonly id: string
  readonly title: string
  readonly body: string
  readonly time: string
}

/**
 * The HINAMI app icon at notification size: the gold 皿と箸 on sumi.
 * @returns Icon.
 */
function AppIcon({ size = 38 }: { readonly size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.24,
        backgroundColor: '#16130F',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <SymbolMark size={size * 0.7} color={brandGold.base} />
    </View>
  )
}

/**
 * The wallpaper, the date and the clock of the lock screen.
 * @returns Background and clock.
 */
function LockBase({ children }: { readonly children?: ReactNode }) {
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Svg
        width={frame.width}
        height={frame.height}
        style={{ position: 'absolute' }}
        aria-hidden
      >
        <Defs>
          <LinearGradient id="lockWall" x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor="#3A322A" />
            <Stop offset="0.55" stopColor="#1C1814" />
            <Stop offset="1" stopColor="#0B0A08" />
          </LinearGradient>
          <RadialGradient id="lockGlow" cx="0.78" cy="0.22" r="0.6">
            <Stop offset="0" stopColor="#B8995F" stopOpacity="0.28" />
            <Stop offset="1" stopColor="#B8995F" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={frame.width} height={frame.height} fill="url(#lockWall)" />
        <Rect width={frame.width} height={frame.height} fill="url(#lockGlow)" />
      </Svg>
      <View style={{ paddingTop: insets.top + 6, alignItems: 'center' }}>
        <Text
          variant="body"
          color={osWhite}
          allowFontScaling={false}
          style={{ fontWeight: '600' }}
        >
          11月29日 日曜日
        </Text>
        <Text
          variant="body"
          color={osWhite}
          allowFontScaling={false}
          style={{ fontSize: 96, lineHeight: 104, fontWeight: '300' }}
        >
          13:05
        </Text>
      </View>
      {children}
    </View>
  )
}

/**
 * Notifications from HINAMI on the lock screen. Only things that happen while the app is closed
 * are pushed (friends, replies, notices); feelings and achievements are never pushed.
 */
export function NotificationsStandIn({
  list,
}: {
  readonly list: readonly NotificationVM[]
}) {
  return (
    <DarkTheme>
      <LockBase>
        <View
          style={{
            marginTop: 'auto',
            marginBottom: 120,
            paddingHorizontal: 10,
            gap: 8,
          }}
        >
          {list.map((n) => (
            <Glass
              key={n.id}
              style={{
                borderRadius: 24,
                paddingHorizontal: 14,
                paddingVertical: 12,
                flexDirection: 'row',
                gap: 12,
              }}
            >
              <AppIcon />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Text
                    variant="footnote"
                    color={osWhite}
                    style={{ fontWeight: '600', flex: 1 }}
                    numberOfLines={1}
                  >
                    {n.title}
                  </Text>
                  <Text variant="caption" color="rgba(255,255,255,0.7)">
                    {n.time}
                  </Text>
                </View>
                <Text variant="footnote" color={osWhite}>
                  {n.body}
                </Text>
              </View>
            </Glass>
          ))}
        </View>
      </LockBase>
    </DarkTheme>
  )
}
