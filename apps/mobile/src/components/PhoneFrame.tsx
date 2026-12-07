import { createContext, type ReactNode, useContext, useEffect } from 'react'
import { Platform, View } from 'react-native'
import {
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
} from 'react-native-safe-area-context'
import Svg, { Path, Rect } from 'react-native-svg'
import { useTheme } from '../theme/theme'
import { Text } from './Text'
import { compactMaxWidth, ReadableMeasureContext } from './widePage'

/**
 * The fold of a foldable screen: a band across it that is kept free. On the iPhone Duo's open
 * inner screen it is about 40pt (measured on the simulator, iOS 27.1).
 */
export interface Fold {
  /**
   * vertical: the band runs from top to bottom (the screen opened like a book, a page on each
   * side). horizontal: it runs across (the screen turned upright, a half above and below).
   */
  readonly axis: 'vertical' | 'horizontal'
  /** From the left edge (vertical) or the top edge (horizontal) to the band. */
  readonly start: number
  /** Thickness of the band. */
  readonly width: number
}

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
  /** The fold (iPhone Duo, open). */
  readonly fold?: Fold
}

/**
 * The iPhones the design is checked on. The smallest screen iOS 26 and 27 run on is the iPhone SE
 * (2nd and 3rd generation), the widest the Pro Max. The iPhone Duo is measured on the simulator
 * (Xcode 27.2, iOS 27.2). The band where the OS puts the bars is 84pt in every case. Closed, the
 * outer screen leaves a page of 382pt and a safe area of 34pt at the bottom (the top is kept at
 * 24pt so the page clears the corner, though the OS gives 0). Open like a book (951×669) the
 * fold is a vertical 40pt band at x 455–495 and the safe area 0 at the top and 34pt at the
 * bottom. Turned upright (669×951) the fold runs across the middle (y 455–495), the bars are at
 * the top and the bottom, and the top safe area is 82pt: a status row of about 30pt, then the
 * row the navigation buttons take (our NavBar's 52pt). The corner radius of the inner screen is
 * not measured.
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
    bottom: 34,
    radius: 40,
    band: 84,
  },
  duoOpen: {
    name: 'iPhone Duo (開いた内の画面・横)',
    width: 951,
    height: 669,
    top: 0,
    bottom: 34,
    radius: 40,
    band: 84,
    fold: { axis: 'vertical', start: 455, width: 40 },
  },
  duoTall: {
    name: 'iPhone Duo (開いた内の画面・縦)',
    width: 669,
    height: 951,
    top: 30,
    bottom: 34,
    radius: 40,
    fold: { axis: 'horizontal', start: 455, width: 40 },
  },
} as const satisfies Readonly<Record<string, DeviceModel>>

/** Which stand-in iPhone to draw. */
export type DeviceKey = keyof typeof devices

/** Size of the device the web mock and the gallery draw unless told otherwise (iPhone 17). */
export const device: DeviceModel = devices.standard

/** A stretch of a page from left to right. */
export interface Span {
  /** From the page's left edge. */
  readonly left: number
  readonly width: number
}

/** The band at the right edge where the bars go, seen from one page. */
export interface SideBand {
  /** Width of the band. */
  readonly width: number
  /** Width of this page. */
  readonly pageWidth: number
  /** From this page's left edge to the band: the page's own width when the band adjoins it. */
  readonly left: number
  /**
   * The content area beside the band, from this page's left edge: the whole screen but the band.
   * On a spread it reaches past this page. The strip is centered in it, and the search field
   * goes to its top right when it is wider than any iPhone.
   */
  readonly content: Span
  /** Buttons another page already put in the band, above this page's (a spread's left page). */
  readonly buttonsBefore?: number
  /** Tells the spread how many buttons this page puts in the band. */
  readonly onButtons?: (count: number) => void
  /**
   * Keep the room of the navigation row at the top of the page, though its buttons are in the
   * band: the two pages of a spread then start on the same line.
   */
  readonly barRoom?: boolean
  /**
   * The page opened beside the list it came from (a spread's right page): it has no back button,
   * as the detail of a split view has none, since the list is there beside it.
   */
  readonly besideList?: boolean
}

const SideBandContext = createContext<SideBand | undefined>(undefined)

/**
 * The band at the right edge where the OS puts the bars (iPhone Duo), if the screen has one.
 * Parts that stand in for the OS bars (tab bar, navigation buttons) go there instead.
 * @returns The band, or undefined when the bars are at the top and the bottom.
 */
export function useSideBand(): SideBand | undefined {
  return useContext(SideBandContext)
}

const FoldContext = createContext<Fold | undefined>(undefined)

/**
 * The fold that crosses this page, measured from the page's own edges, if one does. A page of a
 * spread has none (the fold lies between the pages).
 * @returns The fold, or undefined.
 */
export function useFold(): Fold | undefined {
  return useContext(FoldContext)
}

/** How one page of a screen is laid out. */
export interface PageLayout {
  /** From the screen's left edge to the page. */
  readonly x: number
  readonly width: number
  readonly height: number
  /** Safe area at the top and the bottom of the page. */
  readonly top: number
  readonly bottom: number
  readonly band?: SideBand
  readonly fold?: Fold
}

/**
 * Lays out what is inside as one page: its width and height (useSafeAreaFrame), its safe area,
 * the side band and the fold as seen from it, and whether running text stops at the readable
 * measure (a page wider than any iPhone). The device frame gives one page, a spread two, and a
 * sheet on a wide screen its own.
 */
export function PageContext({
  layout,
  children,
}: {
  readonly layout: PageLayout
  readonly children: ReactNode
}) {
  return (
    <SideBandContext.Provider value={layout.band}>
      <FoldContext.Provider value={layout.fold}>
        <ReadableMeasureContext.Provider value={layout.width > compactMaxWidth}>
          <SafeAreaFrameContext.Provider
            value={{
              x: layout.x,
              y: 0,
              width: layout.width,
              height: layout.height,
            }}
          >
            <SafeAreaInsetsContext.Provider
              value={{
                top: layout.top,
                bottom: layout.bottom,
                left: 0,
                right: 0,
              }}
            >
              {children}
            </SafeAreaInsetsContext.Provider>
          </SafeAreaFrameContext.Provider>
        </ReadableMeasureContext.Provider>
      </FoldContext.Provider>
    </SideBandContext.Provider>
  )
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

/** A top safe area below this holds a slim status row, without the Dynamic Island's height. */
const slimStatusMax = 40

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
  // A slim status row (the iPhone Duo's inner screen held upright): the time and the icons in
  // the middle of its height, as on an iPad.
  const slim = model.top < slimStatusMax
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: slim ? model.top : model.top - 8,
        paddingTop: slim ? 0 : 14,
        paddingHorizontal: slim ? 24 : 34,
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
      <PageContext
        layout={{
          x: 0,
          width: pageWidth,
          height,
          top: model.top,
          bottom: model.bottom,
          band:
            band > 0
              ? {
                  width: band,
                  pageWidth,
                  left: pageWidth,
                  content: { left: 0, width: pageWidth },
                }
              : undefined,
          fold: model.fold,
        }}
      >
        {band > 0 ? (
          <View style={{ width: pageWidth, height }}>{children}</View>
        ) : (
          children
        )}
      </PageContext>
      {band > 0 ? (
        <BandStatusStandIn light={lightStatus} time={time} model={model} />
      ) : (
        <StatusBarStandIn light={lightStatus} time={time} model={model} />
      )}
      {model.homeButton ? null : <HomeIndicator light={lightStatus} />}
    </View>
  )
}
