import { createContext, type ReactNode, useContext, useEffect } from 'react'
import { Platform, View } from 'react-native'
import {
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
} from 'react-native-safe-area-context'
import Svg, { Path, Rect } from 'react-native-svg'
import { useTheme } from '../theme/theme'
import { Text } from './Text'

/** A stand-in iPhone: screen size, safe areas and corner radius, in points. */
export interface DeviceModel {
  readonly name: string
  readonly width: number
  readonly height: number
  /** Safe area at the top (status bar, Dynamic Island). */
  readonly top: number
  /** Safe area at the bottom (home indicator). 0 on phones with a home button. */
  readonly bottom: number
  readonly radius: number
  /** A phone with a home button: a 20pt status bar with the time in the middle, no indicator. */
  readonly homeButton?: boolean
  /**
   * Width of the band at the right edge where the OS moves the status bar, the navigation
   * buttons and the tab bar (iPhone Duo, closed). The page gets what is left.
   */
  readonly band?: number
}

/**
 * The iPhones the design is checked on. The smallest screen iOS 26 and 27 run on is the iPhone SE
 * (2nd and 3rd generation), the widest the Pro Max. The iPhone Duo's closed outer screen is
 * measured from a screenshot on the device (ADR-0005): the band is about 76pt, the page about
 * 390pt, and the bars end about 24pt above the bottom edge.
 */
export const devices = {
  standard: {
    name: 'iPhone 17',
    width: 402,
    height: 874,
    top: 62,
    bottom: 34,
    radius: 55,
  },
  se: {
    name: 'iPhone SE',
    width: 375,
    height: 667,
    top: 20,
    bottom: 0,
    radius: 0,
    homeButton: true,
  },
  max: {
    name: 'iPhone 17 Pro Max',
    width: 440,
    height: 956,
    top: 62,
    bottom: 34,
    radius: 62,
  },
  duo: {
    name: 'iPhone Duo (閉じた外の画面)',
    width: 466,
    height: 678,
    top: 24,
    bottom: 24,
    radius: 40,
    band: 76,
  },
} as const satisfies Readonly<Record<string, DeviceModel>>

/** Which stand-in iPhone to draw. */
export type DeviceKey = keyof typeof devices

/** Size of the device the web mock and the gallery draw unless told otherwise (iPhone 17). */
export const device: DeviceModel = devices.standard

/** The band at the right edge where the bars go, and the width left for the page. */
export interface SideBand {
  readonly width: number
  readonly pageWidth: number
}

const SideBandContext = createContext<SideBand | undefined>(undefined)

/**
 * The band at the right edge where the OS puts the bars (iPhone Duo, closed), if the screen has
 * one. Parts that stand in for the OS bars (tab bar, navigation buttons) go there instead.
 * @returns The band, or undefined when the bars are at the top and the bottom.
 */
export function useSideBand(): SideBand | undefined {
  return useContext(SideBandContext)
}

/**
 * The status in the side band: the time and the battery, stacked at the top of the band.
 * @returns Status column.
 */
function BandStatusStandIn({
  light,
  time = '13:05',
  model,
}: {
  readonly light?: boolean
  readonly time?: string
  readonly model: DeviceModel
}) {
  const { colors } = useTheme()
  const ink = light ? '#FFFFFF' : colors.ink
  const band = model.band ?? 0
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 88,
        right: 0,
        width: band,
        alignItems: 'center',
        gap: 8,
        zIndex: 50,
      }}
    >
      <Text
        variant="subhead"
        color={ink}
        allowFontScaling={false}
        style={{ fontWeight: '600' }}
      >
        {time}
      </Text>
      <Svg width={26} height={13} viewBox="0 0 26 13" aria-hidden>
        <Rect
          x={0.5}
          y={0.5}
          width={23}
          height={12}
          rx={3.5}
          fill="none"
          stroke={ink}
          strokeOpacity={0.4}
        />
        <Rect x={2} y={2} width={17} height={9} rx={2} fill={ink} />
        <Path
          d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z"
          fill={ink}
          fillOpacity={0.45}
        />
      </Svg>
    </View>
  )
}

/**
 * The status bar of the stand-in device (time, signal, Wi-Fi, battery).
 * @returns Status bar row.
 */
export function StatusBarStandIn({
  time = '13:05',
  light,
  model = device,
}: {
  readonly time?: string
  readonly light?: boolean
  readonly model?: DeviceModel
}) {
  const { colors } = useTheme()
  const ink = light ? '#FFFFFF' : colors.ink
  if (model.homeButton) {
    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: model.top,
          paddingHorizontal: 6,
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
        }}
      >
        <Text
          variant="caption"
          color={ink}
          allowFontScaling={false}
          style={{ fontWeight: '600' }}
        >
          {time}
        </Text>
      </View>
    )
  }
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: model.top - 8,
        paddingTop: 14,
        paddingHorizontal: 34,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 50,
      }}
    >
      <Text
        variant="subhead"
        color={ink}
        allowFontScaling={false}
        style={{ fontWeight: '600', paddingLeft: 10 }}
      >
        {time}
      </Text>
      <Svg width={76} height={13} viewBox="0 0 76 13" aria-hidden>
        <Rect x={0} y={8} width={3} height={4} rx={1} fill={ink} />
        <Rect x={5} y={5.5} width={3} height={6.5} rx={1} fill={ink} />
        <Rect x={10} y={3} width={3} height={9} rx={1} fill={ink} />
        <Rect x={15} y={0} width={3} height={12} rx={1} fill={ink} />
        <Path
          d="M32 11.5 29.6 9a3.4 3.4 0 0 1 4.8 0zM27.4 6.8a6.6 6.6 0 0 1 9.2 0l-1.4 1.4a4.6 4.6 0 0 0-6.4 0zM25 4.4a10 10 0 0 1 14 0l-1.4 1.4a8 8 0 0 0-11.2 0z"
          fill={ink}
        />
        <Rect
          x={46.5}
          y={0.5}
          width={23}
          height={12}
          rx={3.5}
          fill="none"
          stroke={ink}
          strokeOpacity={0.4}
        />
        <Rect x={48} y={2} width={17} height={9} rx={2} fill={ink} />
        <Path
          d="M71 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z"
          fill={ink}
          fillOpacity={0.45}
        />
      </Svg>
    </View>
  )
}

/**
 * The home indicator of the stand-in device.
 * @returns Bar.
 */
export function HomeIndicator({ light }: { readonly light?: boolean }) {
  const { colors } = useTheme()
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 8,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 50,
      }}
    >
      <View
        style={{
          width: 140,
          height: 5,
          borderRadius: 3,
          backgroundColor: light ? '#FFFFFF' : colors.ink,
          opacity: 0.9,
        }}
      />
    </View>
  )
}

/** Props of PhoneFrame. */
export interface PhoneFrameProps {
  readonly children: ReactNode
  /** Draw the status bar in white (camera, photos). */
  readonly lightStatus?: boolean
  readonly time?: string
  readonly height?: number
  /** The iPhone to stand in for (iPhone 17 unless given). */
  readonly model?: DeviceModel
}

/** Marks the device's frame in the page, so the page's style can reach what is inside it. */
const frameData = { dataSet: { phone: 'frame' } } as object

/**
 * Hides the browser's scroll bars inside the stand-in device, as iOS draws none until a list is
 * scrolled (the web would show a bar beside every scrolling list and field). Lists still scroll.
 * Added to the page once.
 */
function useNoScrollBars() {
  useEffect(() => {
    if (Platform.OS !== 'web' || document.getElementById('phone-scrollbars'))
      return
    const style = document.createElement('style')
    style.id = 'phone-scrollbars'
    style.textContent =
      '[data-phone="frame"] * { scrollbar-width: none; } [data-phone="frame"] *::-webkit-scrollbar { display: none; }'
    document.head.appendChild(style)
  }, [])
}

/**
 * A stand-in iPhone for web: the screen size, the safe areas, the status bar and the home
 * indicator. Children see the device's safe area insets as if they ran on the phone.
 */
export function PhoneFrame({
  children,
  lightStatus,
  time,
  model = device,
  height = model.height,
}: PhoneFrameProps) {
  const { colors, appearance } = useTheme()
  const insets = { top: model.top, bottom: model.bottom, left: 0, right: 0 }
  const band = model.band ?? 0
  const pageWidth = model.width - band
  useNoScrollBars()
  return (
    <View
      {...frameData}
      style={{
        width: model.width,
        height,
        borderRadius: model.radius,
        overflow: 'hidden',
        // The band takes the page's ground: dark under the camera and the photos.
        backgroundColor: band > 0 && lightStatus ? '#000000' : colors.paper,
        boxShadow:
          appearance === 'light'
            ? '0 0 0 1px rgba(22,19,15,0.10), 0 24px 56px rgba(22,19,15,0.18), 0 4px 10px rgba(22,19,15,0.06)'
            : '0 0 0 1px rgba(255,255,255,0.10), 0 24px 56px rgba(0,0,0,0.5)',
      }}
    >
      <SideBandContext.Provider
        value={band > 0 ? { width: band, pageWidth } : undefined}
      >
        <SafeAreaFrameContext.Provider
          value={{ x: 0, y: 0, width: pageWidth, height }}
        >
          <SafeAreaInsetsContext.Provider value={insets}>
            {band > 0 ? (
              <View style={{ width: pageWidth, height }}>{children}</View>
            ) : (
              children
            )}
          </SafeAreaInsetsContext.Provider>
        </SafeAreaFrameContext.Provider>
      </SideBandContext.Provider>
      {band > 0 ? (
        <BandStatusStandIn light={lightStatus} time={time} model={model} />
      ) : (
        <StatusBarStandIn light={lightStatus} time={time} model={model} />
      )}
      {model.homeButton ? null : <HomeIndicator light={lightStatus} />}
    </View>
  )
}
