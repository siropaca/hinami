import { useLocalSearchParams, useRouter } from 'expo-router'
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
} from './types'

const variantLabel: Readonly<Record<GalleryVariant, string>> = {
  light: '明るい紙面',
  dark: '暗い紙面',
  large: '文字を大きく (明)',
}

// The largest accessibility size (AX5) is not guaranteed, so it is not drawn (作り手の判断).
const allVariants: readonly GalleryVariant[] = ['light', 'dark', 'large']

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
}: {
  readonly label: string
  readonly on: boolean
  readonly onPress: () => void
}) {
  const { colors } = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={{
        paddingHorizontal: 14,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: on ? colors.gold : colors.rule,
        justifyContent: 'center',
      }}
    >
      <Text
        variant="footnote"
        color={on ? 'gold' : 'inkSecondary'}
        style={{ fontWeight: on ? '600' : '400' }}
      >
        {label}
      </Text>
    </Pressable>
  )
}

/**
 * The gallery of every screen: each screen in light and dark paper, with larger text and the
 * largest text, drawn from the same components as the app. ?area= picks an area, ?zoom= the size
 * (80% unless given), ?v= the papers (light and dark unless given; all for the larger text too),
 * ?device= the iPhone (standard, se for the smallest screen, max for the widest, duo for the
 * iPhone Duo closed, duoOpen for it opened like a book, where entries draw their spread, and
 * duoTall for it open and upright).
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
  // Opens at 80%, light and dark only; ?v=all adds the larger text.
  const zoom = Math.min(1, Math.max(0.3, Number(params.zoom ?? '0.8')))
  const shown = params.v ?? 'light,dark'
  const only =
    shown === 'all' ? undefined : (shown.split(',') as GalleryVariant[])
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
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ padding: 32, gap: 28 }}
    >
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 16 }}>
          <Wordmark height={26} />
          <Text variant="title">全画面</Text>
          <Text variant="footnote" color="inkSecondary">
            {`${galleryEntries.length} の画面と状態 · 同じ部品をアプリと共有`}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {areas.map((a) => (
            <Chip
              key={a}
              label={`${areaTitles[a]} ${galleryEntries.filter((e) => e.area === a).length}`}
              on={a === area}
              onPress={() => go({ area: a })}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {['0.45', '0.62', '0.8', '1'].map((z) => (
            <Chip
              key={z}
              label={`${Math.round(Number(z) * 100)}%`}
              on={Number(z) === zoom}
              onPress={() => go({ zoom: z })}
            />
          ))}
          <View style={{ width: 16 }} />
          <Chip
            label="3 通り"
            on={shown === 'all'}
            onPress={() => go({ v: 'all' })}
          />
          <Chip
            label="明暗だけ"
            on={shown === 'light,dark'}
            onPress={() => go({ v: 'light,dark' })}
          />
          <Chip
            label="明るいだけ"
            on={shown === 'light'}
            onPress={() => go({ v: 'light' })}
          />
          <View style={{ width: 16 }} />
          {(Object.keys(devices) as DeviceKey[]).map((k) => (
            <Chip
              key={k}
              label={devices[k].name}
              on={k === deviceKey}
              onPress={() => go({ device: k })}
            />
          ))}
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
            {(only ?? e.variants ?? allVariants)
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
