import { breakName, line, radius } from '@hinami/design'
import { type ReactNode, useEffect, useState } from 'react'
import {
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native'
import { IconLabel, TextLink } from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { HorizontalLogo } from '../../components/Logo'
import { FadeIn } from '../../components/Motion'
import { OriginalPhoto } from '../../components/Photo'
import { Rule, useLaidOutHeight } from '../../components/Screen'
import { lineHeightOf, Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { curlFolioInset, curlTouch } from './AlbumTurn'
import { Binding } from './Binding'
import { MapCredit, MapStandIn } from './MapStandIn'
import { fitCamera, project } from './mapProjection'
import { Cloth, TitleSlip } from './TitleSlip'
import type { AlbumPageVM, AlbumPrintVM, GeoPoint } from './types'

/** Handlers of a page. */
export interface AlbumPageHandlers {
  readonly onSaveWords?: (pageId: string, words: string) => void
  readonly onHidePage?: (pageId: string) => void
  readonly onRestorePages?: () => void
}

/** Props of AlbumPage. */
export interface AlbumPageProps extends AlbumPageHandlers {
  readonly page: AlbumPageVM
  readonly albumTitle: string
  /** Page number (the cover has none). */
  readonly folio: number
  readonly width: number
  readonly height: number
  /**
   * Which side of an open book the page lies on. recto (the default): a right-hand page, bound
   * at its left edge, its number at the right. verso: a left-hand page of a spread, mirrored, so
   * the stitch holes stay at the binding and the number at the fore-edge. The cover is always
   * recto.
   */
  readonly side?: 'recto' | 'verso'
}

/**
 * Breaks a name into balanced lines at natural points (spaces, 「・」, script changes), so long
 * names do not split in the middle of a word.
 * @param name - The name.
 * @param width - Box width.
 * @param fontSize - Type size.
 * @returns The name with line breaks.
 */
function nameLines(name: string, width: number, fontSize: number): string {
  return (breakName(name, width / fontSize) ?? [name]).join('\n')
}

/** Width of the stitched margin at the left of every page. */
const spine = 26

/** The prints of a page never shrink below this to fit (the places' prints are this size). */
const printFloor = 72

/**
 * The page's foot: the bottom margin the corner curls in, with the page number. Nothing scrolls
 * through it.
 */
const foot = curlTouch

/**
 * The owner's words held at the bottom of a page, above its foot, on paper that fades in above them so the prints scroll under: on every page they show without
 * scrolling, so the page says it can be written on. In SwiftUI, a .safeAreaBar(edge: .bottom) on
 * the page's scroll view, whose soft scroll edge is the same fade.
 * @returns The fixed words.
 */
function PageFoot({
  onLayout,
  style,
  children,
}: {
  readonly onLayout: (e: LayoutChangeEvent) => void
  /** The page's side margins. */
  readonly style?: {
    readonly paddingLeft: number
    readonly paddingRight: number
  }
  readonly children: ReactNode
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      onLayout={onLayout}
      style={{
        ...style,
        marginBottom: foot,
        paddingTop: s('space3'),
        gap: s('space3'),
        backgroundColor: colors.paper,
        boxShadow: `0 -16px 16px ${colors.paper}`,
      }}
    >
      {children}
    </View>
  )
}

/**
 * Shrinks the prints of a page until its first row (the first prints with their words, or the
 * one large print) fits in the room under the page's heading, so every page shows at least one
 * whole row before it is scrolled (小さな画面の決まり). Narrower prints can wrap their words onto
 * more lines, so it measures again after each step; it only ever shrinks.
 * @param base - The size the layout would give (the column width, or the print's own size).
 * @param room - Height left for the first row (0 until known).
 * @returns The size to draw, the handler to put on the first row's onLayout, and whether the row
 * is still over at the floor (the page may then set its prints another way; it stays so).
 */
function useFirstRowFit(
  base: number,
  room: number,
): readonly [number, (e: LayoutChangeEvent) => void, boolean] {
  const [less, setLess] = useState(0)
  const [tight, setTight] = useState(false)
  const [measured, setMeasured] = useState<{
    readonly height: number
    readonly at: number
  }>()
  const size = Math.max(Math.min(base, printFloor), Math.floor(base - less))
  useEffect(() => {
    // Only a row measured at the size drawn now says how much is still over.
    if (!measured || measured.at !== size || room <= 0) return
    const over = measured.height - room
    if (over <= 0.5) return
    if (size > printFloor)
      setLess((l) => l + Math.min(Math.ceil(over), size - printFloor))
    else setTight(true)
  }, [measured, size, room])
  const onLayout = (e: LayoutChangeEvent) =>
    setMeasured({ height: e.nativeEvent.layout.height, at: size })
  return [size, onLayout, tight]
}

/**
 * One page of the album. The cover is the ink board; the other pages are paper with the
 * stitch holes at the spine, a running head, the page's title in mincho, and the owner's words.
 */
export function AlbumPage(props: AlbumPageProps) {
  if (props.page.type === 'cover') return <Cover {...props} page={props.page} />
  return <Leaf {...props} />
}

/**
 * The cover: the ink cloth (the same in both papers), the stitched spine, the gold title slip
 * holding only the title (「2026」「秋」), the album's name and months written on the cloth
 * under it, one pasted print, and the owner's line.
 */
function Cover(
  props: AlbumPageProps & {
    readonly page: Extract<AlbumPageVM, { type: 'cover' }>
  },
) {
  return (
    <Cloth>
      <CoverBody {...props} />
    </Cloth>
  )
}

/**
 * The cover drawn on the cloth (inside Cloth, `paper` is the cloth and `ink` the pale thread).
 * @returns Cover.
 */
function CoverBody({
  page,
  width,
  height,
  onSaveWords,
}: AlbumPageProps & {
  readonly page: Extract<AlbumPageVM, { type: 'cover' }>
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const inner = width - spine - s('space6') * 2
  const [title, onTitleLayout] = useLaidOutHeight()
  const [words, onWordsLayout] = useLaidOutHeight()
  // The print gives way, so the title and the owner's line under it show without scrolling: the
  // room under the top margin, the title, the space under it and the bottom margin.
  const heroRoom =
    title > 0 && words > 0
      ? height - foot - words - s('space8') - title - s('space6') * 2
      : height * 0.4
  // The print and its pale mount (5pt around it) shrink together, in the ratio it was taken.
  const mount = 5
  const photo = page.hero?.photo
  const heroHeight =
    Math.max(printFloor, Math.min(height * 0.4, heroRoom)) - mount * 2
  const heroWidth = photo
    ? Math.min(inner - mount * 2, heroHeight * (photo.width / photo.height))
    : 0
  return (
    <View
      style={{
        width,
        height,
        backgroundColor: colors.paper,
        borderRadius: radius.radiusPhoto,
        flexDirection: 'row',
        overflow: 'hidden',
      }}
    >
      <Binding height={height} width={spine} tone="cover" />
      <View style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: s('space6'),
            paddingTop: s('space8'),
            paddingBottom: s('space6'),
            gap: s('space6'),
            flexGrow: 1,
            justifyContent: 'space-between',
          }}
          showsVerticalScrollIndicator={false}
        >
          <FadeIn once={`cover-${page.year}-${page.season ?? ''}`}>
            <View
              onLayout={onTitleLayout}
              style={{ alignSelf: 'flex-start', gap: s('space3') }}
            >
              <TitleSlip
                size="roomy"
                style={{ alignSelf: 'flex-start', maxWidth: inner }}
              >
                <Text
                  variant="dateDisplay"
                  color="paper"
                  accessibilityRole="header"
                  accessibilityLabel={`${page.year} ${page.name}`}
                  style={{ fontVariant: ['lining-nums'] }}
                >
                  {page.year}
                </Text>
                {page.season ? (
                  <Text
                    variant="title"
                    color="paper"
                    bold
                    importantForAccessibility="no"
                  >
                    {page.season}
                  </Text>
                ) : null}
              </TitleSlip>
              <View style={{ gap: 2 }}>
                <Text variant="nameSmall" color="ink">
                  {page.name}
                </Text>
                <Text variant="caption" color="inkSecondary">
                  {page.span}
                </Text>
              </View>
            </View>
          </FadeIn>
          {page.hero && photo ? (
            <FadeIn index={2} once={`cover-hero-${page.hero.itemId}`}>
              <View
                style={{
                  alignSelf: 'center',
                  padding: mount,
                  backgroundColor: colors.ink,
                  borderRadius: radius.radiusPhoto,
                }}
              >
                <OriginalPhoto
                  photo={photo}
                  width={heroWidth}
                  maxHeight={heroHeight}
                />
              </View>
            </FadeIn>
          ) : null}
        </ScrollView>
        <PageFoot
          onLayout={onWordsLayout}
          style={{ paddingLeft: s('space6'), paddingRight: s('space6') }}
        >
          <Words
            pageId={page.id}
            words={page.words}
            onSave={onSaveWords}
            onCloth
            prompt="表紙にひとことを書く"
          />
        </PageFoot>
      </View>
    </View>
  )
}

/** An inner page (paper). */
function Leaf({
  page,
  albumTitle,
  folio,
  width,
  height,
  side = 'recto',
  onSaveWords,
  onRestorePages,
}: AlbumPageProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const verso = side === 'verso'
  const inner = width - spine - s('space4') - s('space5')
  // Above the page's heading: the top margin, the running head and the space under it.
  const head = s('space4') + lineHeightOf('caption2', scale) + s('space6')
  // The owner's words, held above the foot (0 until laid out).
  const [words, onWordsLayout] = useLaidOutHeight()
  const sides = {
    paddingLeft: verso ? s('space5') : s('space4'),
    paddingRight: verso ? s('space4') : s('space5'),
  }
  // The first row ends above the owner's words, with the space a row of prints keeps.
  const room = words > 0 ? height - head - s('space5') - words - foot : 0
  return (
    <View
      style={{
        width,
        height,
        backgroundColor: colors.paper,
        borderRadius: radius.radiusPhoto,
        flexDirection: verso ? 'row-reverse' : 'row',
        overflow: 'hidden',
      }}
    >
      <View style={verso ? { transform: [{ scaleX: -1 }] } : undefined}>
        <Binding height={height} width={spine} tone="page" />
      </View>
      <View
        style={{
          position: 'absolute',
          ...(verso ? { right: spine } : { left: spine }),
          top: 0,
          bottom: 0,
          width: 1,
          backgroundColor: colors.rule,
          opacity: 0.6,
        }}
      />
      <View style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            ...sides,
            paddingTop: s('space4'),
            paddingBottom: s('space5'),
          }}
          showsVerticalScrollIndicator={false}
        >
          <Text
            variant="caption2"
            color="inkSecondary"
            style={{ letterSpacing: 0.6 }}
          >
            {albumTitle}
          </Text>
          <View style={{ height: s('space6') }} />
          <PageBody
            page={page}
            albumTitle={albumTitle}
            width={inner}
            room={room}
            onRestorePages={onRestorePages}
          />
        </ScrollView>
        <PageFoot onLayout={onWordsLayout} style={sides}>
          <Words
            pageId={page.id}
            words={page.words}
            onSave={onSaveWords}
            prompt={
              page.type === 'colophon'
                ? 'あとがきを書く'
                : 'このページにひとことを書く'
            }
            label={
              page.type === 'colophon'
                ? 'あとがき'
                : 'このページに書く、ひとこと'
            }
          />
        </PageFoot>
      </View>
      {page.type !== 'colophon' ? (
        <Text
          variant="rank"
          color="inkSecondary"
          allowFontScaling={false}
          importantForAccessibility="no"
          style={{
            position: 'absolute',
            ...(verso ? { left: curlFolioInset } : { right: curlFolioInset }),
            bottom: s('space3'),
            fontSize: 15,
            lineHeight: 18,
          }}
        >
          {String(folio)}
        </Text>
      ) : null}
    </View>
  )
}

/** The page's own content, by type. */
function PageBody({
  page,
  albumTitle,
  width,
  room,
  onRestorePages,
}: {
  readonly page: AlbumPageVM
  readonly albumTitle: string
  readonly width: number
  /** Height from the top of the body to where the first row must end. */
  readonly room: number
  readonly onRestorePages?: () => void
}) {
  const s = useSpace()
  const [heading, onHeadingLayout] = useLaidOutHeight()
  const gap = s('space6')
  // What is left for the first row once the heading is laid (0 until it is).
  const rowRoom = heading > 0 ? Math.max(0, room - heading - gap) : 0
  if (page.type === 'cover') return null
  if (page.type === 'colophon')
    return (
      <Colophon
        page={page}
        albumTitle={albumTitle}
        onRestorePages={onRestorePages}
      />
    )
  return (
    <View style={{ gap }}>
      <View onLayout={onHeadingLayout} style={{ gap: s('space2') }}>
        <Text variant="titleLarge" accessibilityRole="header">
          {page.title}
        </Text>
        {page.type !== 'note' ? (
          <Text variant="footnote" color="inkSecondary">
            {page.lead}
          </Text>
        ) : null}
      </View>
      {page.type === 'prints' ? (
        page.layout === 'grid' ? (
          <PrintGrid prints={page.prints} width={width} room={rowRoom} />
        ) : page.layout === 'feature' ? (
          <Feature prints={page.prints} width={width} room={rowRoom} />
        ) : (
          <PrintRows prints={page.prints} room={rowRoom} />
        )
      ) : null}
      {page.type === 'places' ? (
        <Places page={page} width={width} room={rowRoom} />
      ) : null}
      {page.type === 'note' ? (
        <MarginNote page={page} width={width} room={rowRoom} />
      ) : null}
    </View>
  )
}

/** Prints in columns, each with its name in mincho and a short note. */
function PrintGrid({
  prints,
  width,
  room,
}: {
  readonly prints: readonly AlbumPrintVM[]
  readonly width: number
  readonly room: number
}) {
  const s = useSpace()
  const scale = useTextScale()
  const { textScale } = useTheme()
  const cols = scale >= 1.3 ? 2 : prints.length <= 4 ? 2 : 3
  const gap = s('space3')
  const [size, onFirstRow] = useFirstRowFit(
    Math.floor((width - gap * (cols - 1)) / cols),
    room,
  )
  const rows: AlbumPrintVM[][] = []
  prints.forEach((p, i) => {
    if (i % cols === 0) rows.push([])
    rows[rows.length - 1]?.push(p)
  })
  return (
    <View style={{ gap: s('space5') }}>
      {rows.map((row, r) => (
        <View
          key={row[0]?.itemId}
          onLayout={r === 0 ? onFirstRow : undefined}
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            columnGap: gap,
          }}
        >
          {row.map((p, i) => (
            <PrintCell
              key={p.itemId}
              p={p}
              index={r * cols + i}
              size={size}
              textScale={textScale}
            />
          ))}
        </View>
      ))}
    </View>
  )
}

/** One print of the grid: the square, the name in mincho, a short note. */
function PrintCell({
  p,
  index,
  size,
  textScale,
}: {
  readonly p: AlbumPrintVM
  readonly index: number
  readonly size: number
  readonly textScale: number
}) {
  const s = useSpace()
  return (
    <FadeIn index={index} style={{ width: size, gap: s('space2') }}>
      <View
        accessible
        accessibilityLabel={`${p.name}、${p.note}、${p.place}`}
        style={{ gap: s('space2') }}
      >
        <ItemThumb t={p.thumb} size={size} showKind />
        <View style={{ gap: 2 }}>
          <Text variant="nameSmall" numberOfLines={3}>
            {nameLines(p.name, size, 13 * textScale)}
          </Text>
          <Text variant="caption2" color="inkSecondary" numberOfLines={3}>
            {p.note}
          </Text>
        </View>
      </View>
    </FadeIn>
  )
}

/** A print beside its words, one per row. */
function PrintRows({
  prints,
  room,
}: {
  readonly prints: readonly AlbumPrintVM[]
  readonly room: number
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  const [size, onFirstRow] = useFirstRowFit(96, room)
  return (
    <View style={{ gap: s('space6') }}>
      {prints.map((p, i) => (
        <FadeIn key={p.itemId} index={i}>
          <View
            accessible
            accessibilityLabel={`${p.name}、${p.note}、${p.place}`}
            onLayout={i === 0 ? onFirstRow : undefined}
            style={{
              flexDirection: stacked ? 'column' : 'row',
              gap: s('space4'),
              alignItems: stacked ? 'flex-start' : 'center',
            }}
          >
            <ItemThumb t={p.thumb} size={size} showKind />
            <View style={{ flex: stacked ? undefined : 1, gap: s('space1') }}>
              <Text variant="heading">{p.name}</Text>
              <Text variant="footnote" color="inkSecondary">
                {p.note}
              </Text>
              <Text variant="caption" color="inkSecondary">
                {p.place}
              </Text>
            </View>
          </View>
        </FadeIn>
      ))}
    </View>
  )
}

/** One print shown large, in the ratio it was taken. */
function Feature({
  prints,
  width,
  room,
}: {
  readonly prints: readonly AlbumPrintVM[]
  readonly width: number
  readonly room: number
}) {
  const s = useSpace()
  // The print's height gives way, so its name and note stay on the first view with it.
  const [height, onLayout] = useFirstRowFit(Math.round(width * 1.05), room)
  const p = prints[0]
  if (!p) return null
  return (
    <FadeIn style={{ gap: s('space3') }}>
      <View
        accessible
        accessibilityLabel={`${p.name}、${p.note}、${p.place}`}
        onLayout={onLayout}
        style={{ gap: s('space3') }}
      >
        {p.photo ? (
          <OriginalPhoto photo={p.photo} width={width} maxHeight={height} />
        ) : (
          <View style={{ width, alignItems: 'center' }}>
            <ItemThumb t={p.thumb} size={Math.min(width, height)} showKind />
          </View>
        )}
        <View style={{ gap: s('space1') }}>
          <Text variant="heading">{p.name}</Text>
          <Text variant="footnote" color="inkSecondary">
            {p.note}
          </Text>
          <Text variant="caption" color="inkSecondary">
            {p.place}
          </Text>
        </View>
      </View>
    </FadeIn>
  )
}

/**
 * 行った土地: a small paper map with a dot where each meal was, then each prefecture in mincho
 * with when and where, and one print.
 */
function Places({
  page,
  width,
  room,
}: {
  readonly page: Extract<AlbumPageVM, { type: 'places' }>
  readonly width: number
  readonly room: number
}) {
  const s = useSpace()
  const gap = s('space6')
  // The map gives way, so the first place is whole under it on the first view.
  const [first, onFirstLayout] = useLaidOutHeight()
  const mapBase = Math.round(width * 0.6)
  const mapHeight =
    room > 0 && first > 0
      ? Math.max(printFloor, Math.min(mapBase, room - gap - first))
      : mapBase
  return (
    <View style={{ gap }}>
      <FadeIn>
        <PlacesMap points={page.points} width={width} height={mapHeight} />
      </FadeIn>
      <View>
        {page.places.map((pl, i) => (
          <FadeIn key={pl.name} index={i + 1}>
            {i > 0 ? <Rule style={{ marginVertical: s('space5') }} /> : null}
            <View
              accessible
              accessibilityLabel={[pl.name, pl.when, pl.parts.join('、')]
                .filter(Boolean)
                .join('、')}
              onLayout={i === 0 ? onFirstLayout : undefined}
              style={{
                flexDirection: 'row',
                gap: s('space4'),
                alignItems: 'flex-start',
              }}
            >
              <View style={{ flex: 1, gap: s('space1') }}>
                <Text variant="title">{pl.name}</Text>
                {pl.when ? (
                  <Text variant="caption" color="inkSecondary">
                    {pl.when}
                  </Text>
                ) : null}
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    marginTop: s('space1'),
                  }}
                >
                  {pl.parts.map((part, pi) => (
                    <Text key={part} variant="footnote">
                      {pi === pl.parts.length - 1
                        ? part
                        : pl.parts[pi + 1] === 'ほか'
                          ? `${part} `
                          : `${part} · `}
                    </Text>
                  ))}
                </View>
              </View>
              {pl.thumb ? <ItemThumb t={pl.thumb} size={72} /> : null}
            </View>
          </FadeIn>
        ))}
      </View>
    </View>
  )
}

/** A small paper map of the season's places: the stand-in map with an ink dot per place. */
function PlacesMap({
  points,
  width,
  height,
}: {
  readonly points: readonly GeoPoint[]
  readonly width: number
  readonly height: number
}) {
  const { colors } = useTheme()
  const first = points[0]
  if (!first) return null
  const camera = fitCamera(points, width / height, first)
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        borderRadius: radius.radiusPhoto,
        borderWidth: 1,
        borderColor: colors.rule,
        overflow: 'hidden',
      }}
    >
      <MapStandIn camera={camera} width={width} height={height} />
      {points.map((p) => {
        const pt = project(p, camera, width, height)
        return (
          <View
            key={`${p.lat}-${p.lng}`}
            style={{
              position: 'absolute',
              left: pt.x - 4,
              top: pt.y - 4,
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: colors.ink,
              borderWidth: 1.5,
              borderColor: colors.paper,
            }}
          />
        )
      })}
      <View style={{ position: 'absolute', left: 6, bottom: 4 }}>
        <MapCredit small />
      </View>
    </View>
  )
}

/** 好みの移り変わり as a margin note (余白の書き込み): a thin ink line at the left, from the records. */
function MarginNote({
  page,
  width,
  room,
}: {
  readonly page: Extract<AlbumPageVM, { type: 'note' }>
  readonly width: number
  readonly room: number
}) {
  const { colors, textScale } = useTheme()
  const s = useSpace()
  const gap = s('space3')
  // The note and the row of prints it comes from are read together: the prints give way. When
  // a long note leaves too little room even at the floor (large text on a small screen), each
  // print goes on its own line with its words beside it, as a footnote.
  const [size, onLayout, tight] = useFirstRowFit(
    Math.floor((width - gap) / 2),
    room,
  )
  return (
    <View onLayout={onLayout} style={{ gap: s('space6') }}>
      <View
        style={{
          borderLeftWidth: line.noteRule,
          borderLeftColor: colors.ink,
          paddingLeft: s('space4'),
          gap: s('space2'),
        }}
      >
        {page.lines.map((l) => (
          <Text key={l} variant="heading">
            {l}
          </Text>
        ))}
        <Text variant="caption" color="inkSecondary">
          {page.basis}
        </Text>
      </View>
      <View style={{ flexDirection: tight ? 'column' : 'row', gap }}>
        {page.evidence.map((p, i) =>
          tight ? (
            <FadeIn
              key={p.itemId}
              index={i}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: s('space3'),
              }}
            >
              <ItemThumb t={p.thumb} size={size} showKind />
              <View style={{ flex: 1, gap: s('space1') }}>
                <Text variant="nameSmall" numberOfLines={2}>
                  {p.name}
                </Text>
                <Text variant="caption2" color="inkSecondary">
                  {`${p.note} · ${p.place}`}
                </Text>
              </View>
            </FadeIn>
          ) : (
            <FadeIn
              key={p.itemId}
              index={i}
              style={{ width: size, gap: s('space2') }}
            >
              <ItemThumb t={p.thumb} size={size} showKind />
              <Text variant="nameSmall" numberOfLines={2}>
                {nameLines(p.name, size, 13 * textScale)}
              </Text>
              <Text variant="caption2" color="inkSecondary">
                {`${p.note} · ${p.place}`}
              </Text>
            </FadeIn>
          ),
        )}
      </View>
    </View>
  )
}

/**
 * あとがき: how the album was made and the pages taken out, then the colophon (奥付) framed as in
 * a printed book: the title, the period, the day it was bound, and the imprint.
 */
function Colophon({
  page,
  albumTitle,
  onRestorePages,
}: {
  readonly page: Extract<AlbumPageVM, { type: 'colophon' }>
  readonly albumTitle: string
  readonly onRestorePages?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ gap: s('space6') }}>
      <Text variant="titleLarge" accessibilityRole="header">
        {page.title}
      </Text>
      <View style={{ gap: s('space3') }}>
        {page.lines.map((l) => (
          <Text key={l} variant="subhead">
            {l}
          </Text>
        ))}
      </View>
      {page.hidden > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            columnGap: s('space4'),
            rowGap: s('space1'),
          }}
        >
          <Text variant="footnote" color="inkSecondary">
            {`外したページが${page.hidden}つあります`}
          </Text>
          {/* At the right of the line, also when it wraps under the words. */}
          <TextLink onPress={onRestorePages} style={{ marginLeft: 'auto' }}>
            すべて戻す
          </TextLink>
        </View>
      ) : null}
      <FadeIn index={1} style={{ marginTop: s('space8') }}>
        <View
          accessible
          accessibilityLabel={`${albumTitle}、${page.span}、作成日 ${page.boundOn}。ひなみ`}
          style={{
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: colors.ink,
            paddingVertical: 3,
          }}
        >
          <View
            style={{
              borderTopWidth: 0.6,
              borderBottomWidth: 0.6,
              borderColor: colors.ink,
              paddingVertical: s('space4'),
              gap: s('space3'),
            }}
          >
            <Text variant="name">{albumTitle}</Text>
            <ColophonRow label="期間" value={page.span} />
            <ColophonRow label="作成日" value={page.boundOn} />
            <View style={{ alignItems: 'flex-start', marginTop: s('space2') }}>
              <HorizontalLogo cap={13} />
            </View>
          </View>
        </View>
      </FadeIn>
    </View>
  )
}

/** One line of the colophon: a small label and its value. */
function ColophonRow({
  label,
  value,
}: {
  readonly label: string
  readonly value: string
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  return (
    <View
      style={{
        flexDirection: stacked ? 'column' : 'row',
        gap: stacked ? 0 : s('space3'),
      }}
    >
      <Text
        variant="caption"
        color="inkSecondary"
        style={stacked ? undefined : { width: 64 }}
      >
        {label}
      </Text>
      <Text variant="caption" style={{ flexShrink: 1 }}>
        {value}
      </Text>
    </View>
  )
}

/**
 * The owner's own words on a page: shown in mincho when written, or a quiet link to write them.
 * Writing happens in place on the page.
 */
function Words({
  pageId,
  words,
  onSave,
  onCloth,
  prompt = 'このページにひとことを書く',
  label = 'このページに書く、ひとこと',
}: {
  readonly pageId: string
  readonly words?: string
  readonly onSave?: (pageId: string, words: string) => void
  /** On the cover's cloth (inside Cloth): the pale thread's ink, no gold. */
  readonly onCloth?: boolean
  readonly prompt?: string
  /** Read aloud for the field. */
  readonly label?: string
}) {
  const { colors, platform, textScale } = useTheme()
  const s = useSpace()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(words ?? '')
  const inverse = onCloth
  const fg = colors.ink
  if (editing) {
    return (
      <View style={{ gap: s('space3') }}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          autoFocus
          multiline
          maxLength={80}
          placeholder="ひとこと"
          placeholderTextColor={colors.inkPlaceholder}
          accessibilityLabel={label}
          style={{
            ...fontOf('mincho', platform),
            fontSize: 18 * textScale,
            lineHeight: 27 * textScale,
            color: fg,
            borderBottomWidth: 1,
            borderBottomColor: colors.rule,
            paddingVertical: s('space2'),
          }}
        />
        {/* The main word (書き終える) at the right, the way back at its left; both at the right,
            where the thumb is (direction.md, ボタンを並べるとき). */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            gap: s('space5'),
          }}
        >
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              setDraft(words ?? '')
              setEditing(false)
            }}
          >
            <Text variant="footnote" color="inkSecondary">
              やめる
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              onSave?.(pageId, draft.trim())
              setEditing(false)
            }}
          >
            <Text
              variant="footnote"
              color={inverse ? 'ink' : 'gold'}
              style={{ fontWeight: '600' }}
            >
              書き終える
            </Text>
          </Pressable>
        </View>
      </View>
    )
  }
  if (words) {
    return (
      <Pressable
        onPress={() => {
          setDraft(words)
          setEditing(true)
        }}
        accessibilityRole="button"
        accessibilityHint="編集できます"
      >
        <Text variant="heading" color={fg}>
          {words}
        </Text>
      </Pressable>
    )
  }
  return (
    <Pressable
      onPress={() => setEditing(true)}
      accessibilityRole="button"
      hitSlop={8}
      style={{ flexDirection: 'row' }}
    >
      <IconLabel
        icon="edit"
        label={prompt}
        variant="footnote"
        color={inverse ? 'ink' : 'gold'}
        weight="500"
        textOpacity={inverse ? 0.86 : 1}
      />
    </Pressable>
  )
}
