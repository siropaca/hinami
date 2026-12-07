import { radius } from '@hinami/design'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, PanResponder, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { GlassIconButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { NavBar, useNavBarSpace } from '../../components/NavBar'
import { bottomEdge } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { AlbumPage, type AlbumPageHandlers } from './AlbumPages'
import type { AlbumVM } from './types'

/** A page turns in this long (quiet motion, no vibration). */
const pageTurnMs = 380

/** The cover is a heavier board, so it opens a little slower. */
const coverTurnMs = 560

/** How dark the shadow by the binding gets on the page below, at its deepest. */
const bindingShadow = 0.26

/** How much the turning page darkens as it nears edge-on. */
const edgeDarken = 0.1

/**
 * The light on a page while the pages turn: the shadow the lifted page casts on the binding
 * side of the page below grows as it turns (and is gone once it has turned), and the turning
 * page itself darkens a little (~10%) as it nears edge-on. Decoration only; never with Reduce
 * Motion (the pages cross-fade then).
 * @returns Overlays that take no touches.
 */
function TurnShade({
  pos,
  index,
  width,
}: {
  readonly pos: Animated.Value
  readonly index: number
  readonly width: number
}) {
  const id = `turn-${index}`
  // This page lies under page index - 1 while that one turns (pos from index - 1 to index).
  const shadow = pos.interpolate({
    inputRange: [index - 1, index - 0.25, index],
    outputRange: [0, bindingShadow, 0],
    extrapolate: 'clamp',
  })
  // This page turns while pos goes from index to index + 1.
  const darken = pos.interpolate({
    inputRange: [index, index + 0.6, index + 1],
    outputRange: [0, edgeDarken, edgeDarken],
    extrapolate: 'clamp',
  })
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: width * 0.45,
          opacity: shadow,
        }}
      >
        <Svg width="100%" height="100%" aria-hidden>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#000" stopOpacity={1} />
              <Stop offset="0.35" stopColor="#000" stopOpacity={0.45} />
              <Stop offset="1" stopColor="#000" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: '#000',
          borderRadius: radius.radiusPhoto,
          opacity: darken,
        }}
      />
    </>
  )
}

/** Props of AlbumScreen. */
export interface AlbumScreenProps extends AlbumPageHandlers {
  readonly vm: AlbumVM
  /** Page to open at (0 is the cover). */
  readonly initialPage?: number
  readonly onClose?: () => void
}

/**
 * 季節と年のアルバム, opened over everything: a bound book on the desk. It opens on its ink cloth
 * cover; swiping (or the buttons below) turns the cover and then the pages around the stitched
 * spine, as a real album's leaves turn: the lifted page casts a growing shadow on the binding
 * side of the page below and darkens a little near edge-on. The page number is printed once, at
 * the foot of each page on the fore-edge side. With Reduce Motion the pages cross-fade instead.
 */
export function AlbumScreen({
  vm,
  initialPage = 0,
  onClose,
  ...handlers
}: AlbumScreenProps) {
  const { colors, reduceMotion } = useTheme()
  const insets = useSafeAreaInsets()
  const navBarHeight = useNavBarSpace()
  const s = useSpace()
  const n = vm.pages.length
  const [page, setPage] = useState(Math.min(initialPage, n - 1))
  const [size, setSize] = useState({ w: 0, h: 0 })
  const pos = useRef(new Animated.Value(Math.min(initialPage, n - 1))).current
  const pageRef = useRef(page)
  pageRef.current = page
  const sizeRef = useRef(size)
  sizeRef.current = size

  // Pages taken out: stay on the same place in the book.
  useEffect(() => {
    if (page > n - 1) {
      setPage(n - 1)
      pos.setValue(n - 1)
    }
  }, [n, page, pos])

  /** Turns to a page with the page-turning motion. */
  function turnTo(target: number) {
    const to = Math.max(0, Math.min(n - 1, target))
    const from = pageRef.current
    const ms =
      Math.min(from, to) === 0 && from !== to ? coverTurnMs : pageTurnMs
    setPage(to)
    Animated.timing(pos, {
      toValue: to,
      duration: reduceMotion ? 220 : ms,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }

  const turnRef = useRef(turnTo)
  turnRef.current = turnTo
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
        onPanResponderMove: (_, g) => {
          const w = sizeRef.current.w || 1
          const start = pageRef.current
          const raw = start - g.dx / w
          const lo = Math.max(0, start - 1)
          const hi = Math.min(n - 1, start + 1)
          pos.setValue(Math.max(lo - 0.04, Math.min(hi + 0.04, raw)))
        },
        onPanResponderRelease: (_, g) => {
          const w = sizeRef.current.w || 1
          const start = pageRef.current
          const moved = -(g.dx + g.vx * 180) / w
          const step = moved > 0.22 ? 1 : moved < -0.22 ? -1 : 0
          turnRef.current(start + step)
        },
        onPanResponderTerminate: () => turnRef.current(pageRef.current),
      }),
    [n, pos],
  )

  const top = insets.top + navBarHeight + s('space2')
  const bottomBar = 56
  const edge = bottomEdge(insets.bottom)
  const bottom = edge + bottomBar + s('space3')
  const current = vm.pages[page]
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View
        {...pan.panHandlers}
        accessibilityLabel={`${vm.title}、${n}ページのうち${page + 1}ページ目`}
        onLayout={(e) =>
          setSize({
            w: Math.round(e.nativeEvent.layout.width),
            h: Math.round(e.nativeEvent.layout.height),
          })
        }
        style={{
          position: 'absolute',
          top,
          bottom,
          left: s('space3'),
          right: s('space3'),
        }}
      >
        {size.w > 0
          ? vm.pages.map((pg, i) => {
              if (Math.abs(i - page) > 1) return null
              const turned = pos.interpolate({
                inputRange: [i, i + 1],
                outputRange: ['0deg', '-90deg'],
                extrapolate: 'clamp',
              })
              const opacity = reduceMotion
                ? pos.interpolate({
                    inputRange: [i - 1, i, i + 1],
                    outputRange: [0, 1, 0],
                    extrapolate: 'clamp',
                  })
                : pos.interpolate({
                    inputRange: [i, i + 0.82, i + 1],
                    outputRange: [1, 1, 0],
                    extrapolate: 'clamp',
                  })
              const settle = pos.interpolate({
                inputRange: [i - 1, i],
                outputRange: [0.97, 1],
                extrapolate: 'clamp',
              })
              return (
                <Animated.View
                  key={pg.id}
                  pointerEvents={i === page ? 'auto' : 'none'}
                  accessibilityElementsHidden={i !== page}
                  importantForAccessibility={
                    i === page ? 'auto' : 'no-hide-descendants'
                  }
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: size.w,
                    height: size.h,
                    zIndex: n - i,
                    opacity,
                    backfaceVisibility: 'hidden',
                    transformOrigin: 'left center',
                    transform: reduceMotion
                      ? []
                      : [
                          { perspective: 1800 },
                          { rotateY: turned },
                          { scale: settle },
                        ],
                  }}
                >
                  <AlbumPage
                    page={pg}
                    albumTitle={vm.title}
                    folio={i}
                    width={size.w}
                    height={size.h}
                    {...handlers}
                  />
                  {reduceMotion ? null : (
                    <TurnShade pos={pos} index={i} width={size.w} />
                  )}
                </Animated.View>
              )
            })
          : null}
      </View>
      <NavBar onClose={onClose} />
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: edge + s('space1'),
          height: bottomBar,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Glass
          style={{
            height: 48,
            borderRadius: 24,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 4,
            gap: s('space2'),
          }}
        >
          <View style={{ opacity: page === 0 ? 0.35 : 1 }}>
            <GlassIconButton
              icon="back"
              label="前のページ"
              size={40}
              onPress={page === 0 ? undefined : () => turnTo(page - 1)}
            />
          </View>
          <View style={{ minWidth: 56, alignItems: 'center' }}>
            {/* The page number is printed once, on the page itself; here only the ends. */}
            {current?.type === 'cover' || current?.type === 'colophon' ? (
              <Text
                variant="caption"
                color="inkSecondary"
                numberOfLines={1}
                maxScale={1.3}
              >
                {current.type === 'cover' ? '表紙' : 'あとがき'}
              </Text>
            ) : null}
          </View>
          <View style={{ opacity: page === n - 1 ? 0.35 : 1 }}>
            <GlassIconButton
              icon="forward"
              label={page === 0 ? 'アルバムを開く' : '次のページ'}
              size={40}
              onPress={page === n - 1 ? undefined : () => turnTo(page + 1)}
            />
          </View>
        </Glass>
      </View>
    </View>
  )
}
