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
import { Icon } from '../../components/Icon'
import { SymbolMark } from '../../components/Logo'
import { bottomEdge } from '../../components/Screen'
import { Text } from '../../components/Text'
import { DarkTheme } from './parts'

/*
 * Stand-ins for surfaces the OS draws: the lock screen with HINAMI's control, Control Center,
 * and notifications. Their look belongs to iOS; only what HINAMI puts in them is designed here.
 * Production: a Locked Camera Capture extension and a ControlWidget (iOS 18+), an App Intent for
 * the Action button, and expo-notifications for the pushes.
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
 * A round control at the bottom of the lock screen.
 * @returns Control.
 */
function LockControl({
  children,
  label,
}: {
  readonly children: ReactNode
  readonly label: string
}) {
  return (
    <Glass
      accessible
      accessibilityLabel={label}
      style={{
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </Glass>
  )
}

/**
 * The lock screen with HINAMI's control in place of the flashlight: one press opens HINAMI's
 * camera without unlocking, and the shot is kept at once.
 */
export function LockScreenStandIn() {
  const insets = useSafeAreaInsets()
  return (
    <DarkTheme>
      <LockBase>
        <View
          style={{
            position: 'absolute',
            left: 44,
            right: 44,
            bottom: bottomEdge(insets.bottom) + 18,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
          }}
        >
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Glass
              style={{
                borderRadius: 14,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <Text variant="caption2" allowFontScaling={false}>
                HINAMI で撮る
              </Text>
            </Glass>
            <LockControl label="HINAMI で撮る">
              <SymbolMark size={30} color={brandGold.base} />
            </LockControl>
          </View>
          <LockControl label="カメラ">
            <Icon name="camera" size={22} color={osWhite} />
          </LockControl>
        </View>
      </LockBase>
    </DarkTheme>
  )
}

/** One generic Control Center tile, drawn as a quiet shape. */
function Tile({
  w = 1,
  h = 1,
  children,
}: {
  readonly w?: number
  readonly h?: number
  readonly children?: ReactNode
}) {
  const unit = 72
  const gap = 14
  return (
    <Glass
      style={{
        width: unit * w + gap * (w - 1),
        height: unit * h + gap * (h - 1),
        borderRadius: w === 1 && h === 1 ? unit / 2 : 26,
        padding: 14,
        justifyContent: 'space-between',
      }}
    >
      {children}
    </Glass>
  )
}

/**
 * Control Center with HINAMI's control, and the Action button set to it. Either opens HINAMI's
 * camera directly (コントロール → シャッター で終わる).
 */
export function ControlCenterStandIn() {
  const insets = useSafeAreaInsets()
  return (
    <DarkTheme>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <LockBase />
        <View
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.55)',
            paddingTop: insets.top + 40,
            alignItems: 'center',
            gap: 14,
          }}
        >
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Tile w={2} h={2} />
            <Tile w={2} h={2} />
          </View>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Tile w={2}>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
              >
                <SymbolMark size={34} color={brandGold.base} />
                <View>
                  <Text
                    variant="footnote"
                    color={osWhite}
                    allowFontScaling={false}
                    style={{ fontWeight: '600' }}
                  >
                    HINAMI
                  </Text>
                  <Text
                    variant="caption2"
                    color={osWhite}
                    allowFontScaling={false}
                  >
                    写真を撮る
                  </Text>
                </View>
              </View>
            </Tile>
            <Tile />
            <Tile />
          </View>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Tile />
            <Tile />
            <Tile w={2} />
          </View>
          <Glass
            style={{
              marginTop: 28,
              borderRadius: 22,
              paddingHorizontal: 18,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              width: 330,
            }}
          >
            <View
              style={{
                width: 10,
                height: 36,
                borderRadius: 5,
                backgroundColor: brandGold.base,
              }}
            />
            <View style={{ flex: 1 }}>
              <Text variant="caption2" color={osWhite} allowFontScaling={false}>
                アクションボタン
              </Text>
              <Text
                variant="footnote"
                color={osWhite}
                allowFontScaling={false}
                style={{ fontWeight: '600' }}
              >
                HINAMI で撮る
              </Text>
            </View>
          </Glass>
        </View>
      </View>
    </DarkTheme>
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
