import { breakName, line, radius } from '@hinami/design'
import { useState } from 'react'
import { Pressable, ScrollView, TextInput, View } from 'react-native'
import { TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { Wordmark } from '../../components/Logo'
import { FadeIn } from '../../components/Motion'
import { OriginalPhoto } from '../../components/Photo'
import { PlaceName } from '../../components/PlaceName'
import { Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { Binding } from './Binding'
import { MapStandIn } from './MapStandIn'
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
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: s('space6'),
          paddingTop: s('space8'),
          gap: s('space6'),
          minHeight: height,
        }}
        showsVerticalScrollIndicator={false}
      >
        <FadeIn once={`cover-${page.year}-${page.season ?? ''}`}>
          <View style={{ alignSelf: 'flex-start', gap: s('space3') }}>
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
        <View style={{ flex: 1 }} />
        {page.hero?.photo ? (
          <FadeIn index={2} once={`cover-hero-${page.hero.itemId}`}>
            <View
              style={{
                alignSelf: 'center',
                padding: 5,
                backgroundColor: colors.ink,
                borderRadius: radius.radiusPhoto,
              }}
            >
              <OriginalPhoto
                photo={page.hero.photo}
                width={inner - 10}
                maxHeight={height * 0.4}
              />
            </View>
          </FadeIn>
        ) : null}
        <View style={{ gap: s('space2') }}>
          <Words
            pageId={page.id}
            words={page.words}
            onSave={onSaveWords}
            onCloth
            prompt="表紙にひとことを書く"
          />
        </View>
      </ScrollView>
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
  onSaveWords,
  onHidePage,
  onRestorePages,
}: AlbumPageProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const inner = width - spine - s('space4') - s('space5')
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
      <Binding height={height} width={spine} tone="page" />
      <View
        style={{
          position: 'absolute',
          left: spine,
          top: 0,
          bottom: 0,
          width: 1,
          backgroundColor: colors.rule,
          opacity: 0.6,
        }}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingLeft: s('space4'),
          paddingRight: s('space5'),
          paddingTop: s('space4'),
          paddingBottom: s('space8'),
          minHeight: height,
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
          onRestorePages={onRestorePages}
        />
        <View style={{ flex: 1, minHeight: s('space8') }} />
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
            page.type === 'colophon' ? 'あとがき' : 'このページに書く、ひとこと'
          }
        />
        {page.removable ? (
          <Pressable
            onPress={() => onHidePage?.(page.id)}
            accessibilityRole="button"
            accessibilityHint="あとがきのページから戻せます"
            hitSlop={8}
            style={{ marginTop: s('space3'), alignSelf: 'flex-start' }}
          >
            <Text variant="footnote" color="inkSecondary">
              このページを外す
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
      {page.type !== 'colophon' ? (
        <Text
          variant="rank"
          color="inkSecondary"
          allowFontScaling={false}
          importantForAccessibility="no"
          style={{
            position: 'absolute',
            right: s('space5'),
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
  onRestorePages,
}: {
  readonly page: AlbumPageVM
  readonly albumTitle: string
  readonly width: number
  readonly onRestorePages?: () => void
}) {
  const s = useSpace()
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
    <View style={{ gap: s('space6') }}>
      <View style={{ gap: s('space2') }}>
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
          <PrintGrid prints={page.prints} width={width} />
        ) : page.layout === 'feature' ? (
          <Feature prints={page.prints} width={width} />
        ) : (
          <PrintRows prints={page.prints} />
        )
      ) : null}
      {page.type === 'places' ? <Places page={page} width={width} /> : null}
      {page.type === 'note' ? <MarginNote page={page} width={width} /> : null}
    </View>
  )
}

/** Prints in columns, each with its name in mincho and a short note. */
function PrintGrid({
  prints,
  width,
}: {
  readonly prints: readonly AlbumPrintVM[]
  readonly width: number
}) {
  const s = useSpace()
  const scale = useTextScale()
  const { textScale } = useTheme()
  const cols = scale >= 1.3 ? 2 : prints.length <= 4 ? 2 : 3
  const gap = s('space3')
  const size = Math.floor((width - gap * (cols - 1)) / cols)
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: gap,
        rowGap: s('space5'),
      }}
    >
      {prints.map((p, i) => (
        <FadeIn
          key={p.itemId}
          index={i}
          style={{ width: size, gap: s('space2') }}
        >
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
      ))}
    </View>
  )
}

/** A print beside its words, one per row. */
function PrintRows({ prints }: { readonly prints: readonly AlbumPrintVM[] }) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  return (
    <View style={{ gap: s('space6') }}>
      {prints.map((p, i) => (
        <FadeIn key={p.itemId} index={i}>
          <View
            accessible
            accessibilityLabel={`${p.name}、${p.note}、${p.place}`}
            style={{
              flexDirection: stacked ? 'column' : 'row',
              gap: s('space4'),
              alignItems: stacked ? 'flex-start' : 'center',
            }}
          >
            <ItemThumb t={p.thumb} size={96} showKind />
            <View style={{ flex: stacked ? undefined : 1, gap: s('space1') }}>
              <Text variant="heading">{p.name}</Text>
              <Text variant="footnote" color="inkSecondary">
                {p.note}
              </Text>
              <PlaceName
                name={p.place}
                variant="caption"
                color="inkSecondary"
              />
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
}: {
  readonly prints: readonly AlbumPrintVM[]
  readonly width: number
}) {
  const s = useSpace()
  const p = prints[0]
  if (!p) return null
  return (
    <FadeIn style={{ gap: s('space3') }}>
      <View accessible accessibilityLabel={`${p.name}、${p.note}、${p.place}`}>
        {p.photo ? (
          <OriginalPhoto
            photo={p.photo}
            width={width}
            maxHeight={width * 1.05}
          />
        ) : (
          <ItemThumb t={p.thumb} size={width} showKind />
        )}
      </View>
      <View style={{ gap: s('space1') }}>
        <Text variant="heading">{p.name}</Text>
        <Text variant="footnote" color="inkSecondary">
          {p.note}
        </Text>
        <PlaceName name={p.place} variant="caption" color="inkSecondary" />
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
}: {
  readonly page: Extract<AlbumPageVM, { type: 'places' }>
  readonly width: number
}) {
  const s = useSpace()
  return (
    <View style={{ gap: s('space6') }}>
      <FadeIn>
        <PlacesMap points={page.points} width={width} />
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
}: {
  readonly points: readonly GeoPoint[]
  readonly width: number
}) {
  const { colors } = useTheme()
  const height = Math.round(width * 0.6)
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
    </View>
  )
}

/** 好みの移り変わり as a margin note (余白の書き込み): a thin ink line at the left, from the records. */
function MarginNote({
  page,
  width,
}: {
  readonly page: Extract<AlbumPageVM, { type: 'note' }>
  readonly width: number
}) {
  const { colors, textScale } = useTheme()
  const s = useSpace()
  const gap = s('space3')
  const size = Math.floor((width - gap) / 2)
  return (
    <View style={{ gap: s('space6') }}>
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
      <View style={{ flexDirection: 'row', gap }}>
        {page.evidence.map((p, i) => (
          <FadeIn
            key={p.itemId}
            index={i}
            style={{ width: size, gap: s('space2') }}
          >
            <ItemThumb t={p.thumb} size={size} showKind />
            <Text variant="nameSmall" numberOfLines={2}>
              {nameLines(p.name, size, 13 * textScale)}
            </Text>
            <PlaceName
              name={p.place}
              lead={`${p.note} · `}
              variant="caption2"
              color="inkSecondary"
            />
          </FadeIn>
        ))}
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
          <TextLink onPress={onRestorePages}>すべて戻す</TextLink>
        </View>
      ) : null}
      <FadeIn index={1} style={{ marginTop: s('space8') }}>
        <View
          accessible
          accessibilityLabel={`${albumTitle}、${page.span}、綴じた日 ${page.boundOn}`}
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
            <ColophonRow label="綴じた日" value={page.boundOn} />
            <ColophonRow label="綴じたもの" value="日々の記録" />
            <View style={{ alignItems: 'flex-start', marginTop: s('space2') }}>
              <Wordmark height={11} />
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
  const sub = colors.inkSecondary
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
          placeholderTextColor={sub}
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
        <View style={{ flexDirection: 'row', gap: s('space5') }}>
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
        accessibilityHint="書き直せます"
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
      style={{ flexDirection: 'row', alignItems: 'center', gap: s('space2') }}
    >
      <Icon name="edit" size={15} color={inverse ? 'ink' : 'gold'} />
      <Text
        variant="footnote"
        color={inverse ? 'ink' : 'gold'}
        style={{ fontWeight: '500', opacity: inverse ? 0.86 : 1 }}
      >
        {prompt}
      </Text>
    </Pressable>
  )
}
