import { useLocalSearchParams, useRouter } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { Wordmark } from '../components/Logo'
import {
  type DeviceKey,
  type DeviceModel,
  devices,
  PhoneFrame,
} from '../components/PhoneFrame'
import { Strip } from '../components/Strip'
import { BottomChrome, type TabKey } from '../components/TabBarStandIn'
import { Text } from '../components/Text'
import { friendsBadge, initialFriendsLocal } from '../mock/friends'
import { selectStrip } from '../mock/selectors'
import { initialState, type MockState, MockStoreProvider } from '../mock/store'
import { ThemeProvider, useTheme } from '../theme/theme'
import { galleryEntries } from './registry'
import {
  areaTitles,
  type GalleryArea,
  type GalleryEntry,
  type GalleryVariant,
  movedToSpec,
} from './types'

const variantLabel: Readonly<Record<GalleryVariant, string>> = {
  light: '明るい紙面',
  dark: '暗い紙面',
  large: '文字を大きく (明)',
}

// The largest accessibility size (AX5) is not guaranteed, so it is not drawn (作り手の判断).
const allVariants: readonly GalleryVariant[] = ['light', 'dark', 'large']

/** The variants shown when ?v= is not given: both papers, without the larger text. */
const defaultVariants: readonly GalleryVariant[] = ['light', 'dark']

/** The sizes the frames can be drawn at. */
const zooms: readonly number[] = [0.45, 0.62, 0.8, 1]

/** The iPhones of one size class, then the iPhone Duo in its three postures. */
const iphoneKeys: readonly DeviceKey[] = ['standard', 'se', 'max']
const duoKeys: readonly DeviceKey[] = ['duo', 'duoOpen', 'duoTall']

/** Device names as chips: the iPhone Duo's postures sit under its name, so they drop it. */
const deviceChipLabel: Readonly<Record<DeviceKey, string>> = {
  standard: 'iPhone 17',
  se: 'iPhone SE',
  max: 'iPhone 17 Pro Max',
  duo: '閉じた外の画面',
  duoOpen: '開いた内の画面・横 (見開き)',
  duoTall: '開いた内の画面・縦',
}

/**
 * Reads ?v= into the variants to draw, in the gallery's order. Takes `all` or a comma list;
 * anything else (or nothing valid) falls back to both papers.
 * @param v - The ?v= parameter.
 * @returns Variants to draw, never empty.
 */
function variantsOf(v: string | undefined): readonly GalleryVariant[] {
  if (v === 'all') return allVariants
  const picked = (v ?? '').split(',')
  const shown = allVariants.filter((x) => picked.includes(x))
  return shown.length > 0 ? shown : defaultVariants
}

/**
 * Whether the device is the iPhone Duo opened like a book, where entries draw their spread.
 * @param model - Device.
 * @returns True with a vertical fold.
 */
function isBook(model: DeviceModel): boolean {
  return model.fold?.axis === 'vertical'
}

/**
 * The tab bar and the strip over a frame, placed as on the device.
 * @returns Chrome overlay.
 */
function Chrome({
  tab,
  entry,
  state,
}: {
  readonly tab?: TabKey
  readonly entry: GalleryEntry
  readonly state: MockState
}) {
  if (!tab) return null
  return (
    <BottomChrome
      strip={<Strip vm={selectStrip(state)} />}
      tabs={{
        active: tab,
        friendsBadge: entry.fresh
          ? 0
          : friendsBadge(state, initialFriendsLocal),
      }}
    />
  )
}

/**
 * One frame: the entry drawn on a stand-in device in one variant.
 * @returns Frame with its label.
 */
function Frame({
  entry,
  variant,
  zoom,
  model,
}: {
  readonly entry: GalleryEntry
  readonly variant: GalleryVariant
  readonly zoom: number
  readonly model: DeviceModel
}) {
  const state = entry.state ? entry.state(initialState) : initialState
  const appearance = variant === 'dark' ? 'dark' : 'light'
  const textScale = variant === 'large' ? 1.35 : 1
  const book = isBook(model)
  const spread = book ? entry.wide : undefined
  const tab =
    spread && entry.wideTab !== undefined
      ? (entry.wideTab ?? undefined)
      : entry.tab
  return (
    <View style={{ gap: 8 }}>
      <Text variant="caption" color="inkSecondary">
        {variantLabel[variant]}
      </Text>
      <View style={{ width: model.width * zoom, height: model.height * zoom }}>
        <FoldMarks model={model} zoom={zoom} />
        <View
          style={{ transform: [{ scale: zoom }], transformOrigin: 'top left' }}
        >
          <ThemeProvider
            appearance={appearance}
            textScale={textScale}
            reduceMotion
          >
            <MockStoreProvider initial={state}>
              <PhoneFrame lightStatus={entry.lightStatus} model={model}>
                <View style={{ flex: 1 }}>
                  {spread ? spread(state) : entry.render(state)}
                  <Chrome tab={tab} entry={entry} state={state} />
                </View>
              </PhoneFrame>
            </MockStoreProvider>
          </ThemeProvider>
        </View>
      </View>
      {book && !spread ? (
        <Text variant="caption" color="shu">
          見開きの組みはまだ (iPhone の画面を引き延ばしています)
        </Text>
      ) : null}
    </View>
  )
}

/** How far the fold marks stand off the frame. */
const foldMarkLength = 6

/**
 * Marks outside a frame where the fold of a foldable screen lies (like the crop marks of a
 * print), so what sits on it can be checked. They are the gallery's, not the screen's.
 * @returns Marks, or nothing on a screen without a fold.
 */
function FoldMarks({
  model,
  zoom,
}: {
  readonly model: DeviceModel
  readonly zoom: number
}) {
  const { colors } = useTheme()
  const fold = model.fold
  if (!fold) return null
  const edges = [fold.start, fold.start + fold.width].map((v) => v * zoom)
  return (
    <>
      {edges.map((at) => (
        <View
          key={at}
          pointerEvents="none"
          style={
            fold.axis === 'vertical'
              ? {
                  position: 'absolute',
                  left: at,
                  top: -foldMarkLength - 2,
                  width: 1,
                  height: foldMarkLength,
                  backgroundColor: colors.inkSecondary,
                }
              : {
                  position: 'absolute',
                  top: at,
                  right: -foldMarkLength - 2,
                  width: foldMarkLength,
                  height: 1,
                  backgroundColor: colors.inkSecondary,
                }
          }
        />
      ))}
    </>
  )
}

/**
 * A chip that links within the gallery.
 * @returns Chip.
 */
function Chip({
  label,
  on,
  onPress,
  count,
  check,
}: {
  readonly label: string
  readonly on: boolean
  readonly onPress: () => void
  /** How many entries it holds, drawn quieter than the label. */
  readonly count?: number
  /** One of several that can be on together: a check mark shows which are. */
  readonly check?: boolean
}) {
  const { colors } = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={check ? 'checkbox' : 'link'}
      accessibilityState={check ? { checked: on } : { selected: on }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: on ? colors.gold : colors.rule,
      }}
    >
      {check ? (
        <Text variant="footnote" color={on ? 'gold' : 'rule'}>
          {on ? '✓' : '○'}
        </Text>
      ) : null}
      <Text
        variant="footnote"
        color={on ? 'gold' : 'inkSecondary'}
        style={{ fontWeight: on ? '600' : '400' }}
      >
        {label}
      </Text>
      {count !== undefined ? (
        <Text variant="caption" color={on ? 'gold' : 'inkSecondary'}>
          {count}
        </Text>
      ) : null}
    </Pressable>
  )
}

/**
 * One row of the filters: what it picks on the left, the chips on the right.
 * @returns Filter row.
 */
function FilterRow({
  label,
  hint,
  children,
}: {
  readonly label: string
  /** A quiet line after the chips (how they are picked). */
  readonly hint?: string
  readonly children: ReactNode
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 16 }}>
      <View style={{ width: 88, height: 34, justifyContent: 'center' }}>
        <Text variant="footnote" style={{ fontWeight: '600' }}>
          {label}
        </Text>
      </View>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {children}
        {hint ? (
          <Text
            variant="caption"
            color="inkSecondary"
            style={{ marginLeft: 4 }}
          >
            {hint}
          </Text>
        ) : null}
      </View>
    </View>
  )
}

/**
 * Chips that belong together inside a row (the iPhone Duo's postures), under a quiet name so
 * they wrap as one.
 * @returns Chip group.
 */
function ChipGroup({
  label,
  children,
}: {
  readonly label?: string
  readonly children: ReactNode
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
        marginRight: 12,
      }}
    >
      {label ? (
        <Text variant="caption" color="inkSecondary">
          {label}
        </Text>
      ) : null}
      {children}
    </View>
  )
}

/**
 * The gallery of every screen: each screen in light and dark paper and with larger text, drawn
 * from the same components as the app. The filters sit in labelled rows: ?area= picks the screens,
 * ?device= the iPhone (standard, se for the smallest screen, max for the widest, duo for the
 * iPhone Duo closed, duoOpen for it opened like a book, where entries draw their spread, and
 * duoTall for it open and upright), ?v= the papers and the text size as a comma list (light,dark
 * unless given; all for every one), ?zoom= the size (80% unless given).
 */
export function GalleryPage() {
  const params = useLocalSearchParams<{
    area?: string
    zoom?: string
    v?: string
    device?: string
  }>()
  const router = useRouter()
  const { colors } = useTheme()
  const areas = (Object.keys(areaTitles) as GalleryArea[]).filter((a) =>
    galleryEntries.some((e) => e.area === a),
  )
  const area = (
    areas.includes(params.area as GalleryArea) ? params.area : areas[0]
  ) as GalleryArea
  const zoom = Math.min(1, Math.max(0.3, Number(params.zoom ?? '0.8')))
  const shown = variantsOf(params.v)
  const deviceKey: DeviceKey =
    params.device && params.device in devices
      ? (params.device as DeviceKey)
      : 'standard'
  const model = devices[deviceKey]
  const entries = galleryEntries.filter((e) => e.area === area)
  const go = (next: {
    area?: string
    zoom?: string
    v?: string
    device?: string
  }) =>
    router.setParams({
      area,
      zoom: String(zoom),
      v: params.v,
      device: params.device,
      ...next,
    })
  // Turns one variant on or off; the last one shown stays on.
  const toggle = (v: GalleryVariant) => {
    const next = shown.includes(v)
      ? shown.filter((x) => x !== v)
      : allVariants.filter((x) => x === v || shown.includes(x))
    if (next.length > 0) go({ v: next.join(',') })
  }
  const deviceChip = (k: DeviceKey) => (
    <Chip
      key={k}
      label={deviceChipLabel[k]}
      on={k === deviceKey}
      onPress={() => go({ device: k })}
    />
  )
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ padding: 32, gap: 28 }}
    >
      <View style={{ gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 16 }}>
          <Wordmark height={26} />
          <Text variant="title">全画面</Text>
          <Text variant="footnote" color="inkSecondary">
            {`${galleryEntries.length} の画面と状態 · 同じ部品をアプリと共有`}
          </Text>
        </View>
        {movedToSpec.map((m) => (
          <Text key={m.stage} variant="footnote" color="shu">
            {`仕様のモックに移った (段 ${m.stage}): ${m.parts}。正は仕様のモック (task spec) で、ここの姿は古い案です。`}
          </Text>
        ))}
        <View style={{ gap: 10 }}>
          <FilterRow label="画面">
            {areas.map((a) => (
              <Chip
                key={a}
                label={areaTitles[a]}
                count={galleryEntries.filter((e) => e.area === a).length}
                on={a === area}
                onPress={() => go({ area: a })}
              />
            ))}
          </FilterRow>
          <FilterRow label="端末">
            <ChipGroup>{iphoneKeys.map(deviceChip)}</ChipGroup>
            <ChipGroup label="iPhone Duo">{duoKeys.map(deviceChip)}</ChipGroup>
          </FilterRow>
          <FilterRow label="紙面と文字" hint="いくつでも重ねて選べます">
            {allVariants.map((v) => (
              <Chip
                key={v}
                check
                label={variantLabel[v]}
                on={shown.includes(v)}
                onPress={() => toggle(v)}
              />
            ))}
          </FilterRow>
          <FilterRow label="縮尺">
            {zooms.map((z) => (
              <Chip
                key={z}
                label={`${Math.round(z * 100)}%`}
                on={z === zoom}
                onPress={() => go({ zoom: String(z) })}
              />
            ))}
          </FilterRow>
        </View>
      </View>
      {entries.map((e) => (
        <View key={e.id} nativeID={e.id} style={{ gap: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              gap: 12,
              borderBottomWidth: 1,
              borderBottomColor: colors.ink,
              paddingBottom: 6,
            }}
          >
            <Text variant="heading">{e.title}</Text>
            <Text variant="caption" color="inkSecondary">{`#${e.id}`}</Text>
          </View>
          {e.note ? (
            <Text variant="footnote" color="inkSecondary">
              {e.note}
            </Text>
          ) : null}
          <ScrollView horizontal contentContainerStyle={{ gap: 24 }}>
            {shown
              .filter((v) => !e.variants || e.variants.includes(v))
              .map((v) => (
                <Frame
                  key={v}
                  entry={e}
                  variant={v}
                  zoom={zoom}
                  model={model}
                />
              ))}
          </ScrollView>
        </View>
      ))}
    </ScrollView>
  )
}
