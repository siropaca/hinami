import { radius } from '@hinami/design'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, PanResponder, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { NavBar, useNavBarSpace } from '../../components/NavBar'
import { bottomEdge } from '../../components/Screen'
import { useSpace, useTheme } from '../../theme/theme'
import { AlbumPage, type AlbumPageHandlers } from './AlbumPages'
import {
  type AlbumTurnStyle,
  albumPageLabel,
  BackStrip,
  buttonRow,
  curlFolioInset,
  curlTouch,
  nextLabel,
  PageCurl,
  PageEdges,
  SplitButtons,
  TurnCapsule,
} from './AlbumTurn'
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
  /** How the pages are turned besides swiping (the glass capsule unless given). */
  readonly turn?: AlbumTurnStyle
  /**
   * The album opens for the first time: with the corners, the cover's curl lifts once and settles
   * back, to show that the page turns there (never with Reduce Motion).
   */
  readonly firstOpen?: boolean
}

/**
 * 季節と年のアルバム, opened over everything: a bound book on the desk. It opens on its ink cloth
 * cover; swiping (or the control `turn` picks: the glass capsule below, the page's curling corner
 * and the strip at the left, or two buttons apart) turns the cover and then the pages around the
 * stitched spine, as a real album's leaves turn: the lifted page casts a growing shadow on the
 * binding side of the page below and darkens a little near edge-on. The page number is printed
 * once, at the foot of each page on the fore-edge side. With Reduce Motion the pages cross-fade
 * instead.
 */
export function AlbumScreen({
  vm,
  initialPage = 0,
  onClose,
  turn = 'glass',
  firstOpen,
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

  const corner = turn === 'corner'
  const top = insets.top + navBarHeight + s('space2')
  const edge = bottomEdge(insets.bottom)
  // With the corners the page reaches the bottom edge; else it ends above the row of buttons.
  const bottom = corner ? edge : edge + buttonRow + s('space3')
  const kind = vm.pages[page]?.type
  const ends = kind === 'cover' || kind === 'colophon'
  // With the corners, the turns are also actions of the page itself. In SwiftUI, also give the
  // page .accessibilityScrollAction, so VoiceOver's three-finger swipe turns it as well.
  const actions = corner
    ? [
        ...(page > 0 ? [{ name: 'previous', label: '前のページ' }] : []),
        ...(page < n - 1 ? [{ name: 'next', label: nextLabel(page) }] : []),
      ]
    : undefined
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View
        {...pan.panHandlers}
        accessibilityLabel={albumPageLabel(vm, [page])}
        accessibilityActions={actions}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'previous') turnTo(page - 1)
          if (e.nativeEvent.actionName === 'next') turnTo(page + 1)
        }}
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
        {corner && size.w > 0 ? (
          <>
            <PageEdges side="left" count={page} />
            <PageEdges side="right" count={n - 1 - page} end={page === n - 1} />
          </>
        ) : null}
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
                    footClear={corner ? curlTouch : undefined}
                    folioInset={corner ? curlFolioInset : undefined}
                    {...handlers}
                  />
                  {corner && i < n - 1 ? (
                    <PageCurl
                      at="right"
                      label={nextLabel(i)}
                      onCloth={pg.type === 'cover'}
                      lift={firstOpen && pg.type === 'cover'}
                      onPress={() => turnTo(i + 1)}
                    />
                  ) : null}
                  {reduceMotion ? null : (
                    <TurnShade pos={pos} index={i} width={size.w} />
                  )}
                </Animated.View>
              )
            })
          : null}
      </View>
      {corner && page > 0 ? (
        <BackStrip top={top} bottom={bottom} onPress={() => turnTo(page - 1)} />
      ) : null}
      <NavBar onClose={onClose} />
      {corner ? null : (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: turn === 'split' ? s('space3') : 0,
            right: turn === 'split' ? s('space3') : 0,
            bottom: edge + s('space1'),
            height: buttonRow,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {turn === 'split' ? (
            <SplitButtons page={page} count={n} onTurn={turnTo} />
          ) : (
            <TurnCapsule
              page={page}
              count={n}
              middle={
                ends ? (kind === 'cover' ? '表紙' : 'あとがき') : undefined
              }
              onTurn={turnTo}
            />
          )}
        </View>
      )}
    </View>
  )
}
