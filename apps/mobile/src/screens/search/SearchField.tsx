import { type IconName, screenMargin } from '@hinami/design'
import type { ReactNode } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { GlassIconButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { navBarHeight } from '../../components/NavBar'
import { type SideBand, useSideBand } from '../../components/PhoneFrame'
import {
  BottomChrome,
  chromeBottomSpace,
  stripFrame,
  stripGap,
  stripHeight,
  tabBarHeight,
} from '../../components/TabBarStandIn'
import { Text } from '../../components/Text'
import { compactMaxWidth } from '../../components/widePage'
import { fontOf, useTheme } from '../../theme/theme'

/*
 * Stand-ins for the iOS 26 search tab on web and in the gallery. On iOS the OS draws all of
 * this (UISearchTab + the stack's search bar, see routes/search/SearchRoute.tsx):
 * - selecting the tab morphs the tab bar: the other tabs fold into one round button on the
 *   left and the bar becomes the search field;
 * - the field is activated at once, so it rises above the keyboard with a round close button;
 * - いまの食事の帯 stays above the bar while the keyboard is down.
 * These values are not design tokens; the real glass and keyboard belong to the OS.
 */

/** Height of the search field capsule. */
export const fieldHeight = 52

/** Height of the keyboard stand-in, including the home indicator area. */
export const keyboardHeight = 304

/**
 * The words in the empty search field: a few words that fit at larger text sizes on the smallest
 * screens. What can be searched is told by the line under the title before typing (FieldHint).
 */
export const searchPlaceholder = '記録を探す'

/** The OS fixes the field's height, so its text grows only this far. */
const fieldTextCap = 1.25

/** Where the stand-in field is drawn. `native` draws nothing (iOS draws its own). */
export type SearchFieldMode = 'native' | 'tabBar' | 'keyboard' | 'aboveStrip'

/**
 * Where the OS puts the search field (measured on the iPhone Duo simulator, iOS 27.2). bottom:
 * an iPhone, in the tab bar's place. title: the Duo closed (the bars in the side band), at the
 * top of the page just under the large title, across the page. toolbar: the Duo open, at the top
 * right of the content area beside the large title (on the book, above the right page), while
 * the tab bar and the strip stay where they are.
 */
export type SearchFieldPlace = 'bottom' | 'title' | 'toolbar'

/** Width of the field at the top right of a wide content area (measured, iOS 27.2). */
export const toolbarFieldWidth = 240

/**
 * Where the search field goes on this screen (see SearchFieldPlace).
 * @returns The place.
 */
export function useSearchFieldPlace(): SearchFieldPlace {
  const band = useSideBand()
  const frame = useSafeAreaFrame()
  if (band) return band.content.width > compactMaxWidth ? 'toolbar' : 'title'
  return frame.width > compactMaxWidth ? 'toolbar' : 'bottom'
}

/**
 * Space the content must leave at the bottom for the field (and the chrome around it).
 * @param mode - Where the field is.
 * @param bottomInset - Safe area bottom.
 * @param band - The side band, if the bars are there (iPhone Duo).
 * @param place - Where the field goes; away from the bottom it takes no room there.
 * @returns Points to pad.
 */
export function fieldBottomSpace(
  mode: SearchFieldMode,
  bottomInset: number,
  band?: SideBand,
  place: SearchFieldPlace = 'bottom',
): number {
  const chrome = chromeBottomSpace(bottomInset, band)
  if (mode === 'keyboard')
    return keyboardHeight + (place === 'bottom' ? fieldHeight : 0) + 24
  if (mode === 'aboveStrip') return chrome + fieldHeight + stripGap
  return chrome
}

/** Props of SearchField. */
export interface SearchFieldProps {
  readonly query: string
  readonly placeholder?: string
  /** The field is active (cursor in it). */
  readonly focused?: boolean
  /** Leave out to draw a still field (gallery). */
  readonly onChangeText?: (q: string) => void
  readonly onSubmit?: () => void
  readonly onFocus?: () => void
  readonly onLabel?: () => void
  readonly autoFocus?: boolean
}

/**
 * The glass search field: the magnifier, the words, and on the right the label symbol (ラベルで
 * 探す) while empty, or the clear button once something is typed. This follows UIKit's search
 * bar, whose trailing button gives way to the clear button while there is text.
 */
export function SearchField({
  query,
  placeholder = searchPlaceholder,
  focused,
  onChangeText,
  onSubmit,
  onFocus,
  onLabel,
  autoFocus,
}: SearchFieldProps) {
  const { colors, platform, textScale } = useTheme()
  const scale = Math.min(textScale, fieldTextCap)
  const font = {
    ...fontOf('sans', platform),
    fontSize: 15 * scale,
    lineHeight: 20 * scale,
  }
  const empty = query.length === 0
  return (
    <Glass
      interactive
      style={{
        flex: 1,
        height: fieldHeight,
        borderRadius: fieldHeight / 2,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        paddingRight: 6,
        gap: 8,
      }}
    >
      <Icon name="search" size={19} color="inkSecondary" />
      {onChangeText ? (
        <TextInput
          value={query}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          onFocus={onFocus}
          autoFocus={autoFocus}
          placeholder={placeholder}
          placeholderTextColor={colors.inkPlaceholder}
          selectionColor={colors.gold}
          returnKeyType="search"
          autoCorrect={false}
          maxFontSizeMultiplier={fieldTextCap}
          accessibilityLabel="検索"
          style={{
            ...font,
            flex: 1,
            height: fieldHeight,
            color: colors.ink,
            // The caret shows the focus; the browser's ring would draw a box inside the glass.
            outlineStyle: 'solid',
            outlineWidth: 0,
            paddingVertical: 0,
          }}
        />
      ) : (
        <View
          accessible
          accessibilityRole="search"
          accessibilityLabel={empty ? `検索、${placeholder}` : `検索、${query}`}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
        >
          {empty ? null : (
            <Text
              variant="subhead"
              maxScale={fieldTextCap}
              numberOfLines={1}
              style={{ flexShrink: 1 }}
            >
              {query}
            </Text>
          )}
          {focused ? (
            <View
              style={{
                width: 2,
                height: 20 * scale,
                borderRadius: 1,
                marginLeft: empty ? 0 : 1,
                backgroundColor: colors.gold,
              }}
            />
          ) : null}
          {empty ? (
            <Text
              variant="subhead"
              color="inkSecondary"
              maxScale={fieldTextCap}
              numberOfLines={1}
              style={{ flexShrink: 1, marginLeft: focused ? 1 : 0 }}
            >
              {placeholder}
            </Text>
          ) : null}
        </View>
      )}
      {empty ? (
        <Pressable
          onPress={onLabel}
          accessibilityRole="button"
          accessibilityLabel="ラベルや袋を撮って探す"
          hitSlop={6}
          style={{
            width: 40,
            height: 40,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="labelScan" size={22} color="ink" />
        </Pressable>
      ) : (
        <Pressable
          onPress={() => onChangeText?.('')}
          accessibilityRole="button"
          accessibilityLabel="消去"
          hitSlop={8}
          style={{
            width: 40,
            height: 40,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: colors.rule,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="close" size={11} color="inkSecondary" />
          </View>
        </Pressable>
      )}
    </Glass>
  )
}

/** The tab the folded tab button returns to. */
export interface BackTab {
  readonly icon: IconName
  readonly label: string
}

/** Props of SearchBar. */
export interface SearchBarProps extends SearchFieldProps {
  readonly mode: Exclude<SearchFieldMode, 'native'>
  /** Shown in the folded tab button (the tab that was open before). */
  readonly backTab?: BackTab
  readonly onLeave?: () => void
  readonly onCancel?: () => void
  /** Conversion candidates above the keyboard (keyboard mode). */
  readonly candidates?: readonly string[]
  /** いまの食事の帯, drawn above the bar (tabBar mode in the gallery). */
  readonly strip?: ReactNode
}

/**
 * The search field placed as iOS 26 places it: in the tab bar's slot with the folded tabs on
 * the left (tabBar), above the keyboard with a close button (keyboard), or, on the web app where
 * the tab bar stand-in stays, just above the strip (aboveStrip).
 */
export function SearchBar({
  mode,
  backTab = { icon: 'days', label: '日々' },
  onLeave,
  onCancel,
  candidates,
  strip,
  ...field
}: SearchBarProps) {
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const place = useSearchFieldPlace()
  if (mode !== 'aboveStrip' && place !== 'bottom') {
    // iPhone Duo: the field is at the top (under the title, drawn by the screen, or at the top
    // right of the content area), and the tab bar keeps its place with search selected.
    return (
      <>
        {place === 'toolbar' ? (
          <ToolbarField {...field} focused={mode === 'keyboard'} />
        ) : null}
        {mode === 'keyboard' ? (
          <KeyboardAcross candidates={candidates} />
        ) : (
          <BottomChrome
            strip={strip ?? undefined}
            tabs={{ active: 'search', onSelect: () => onLeave?.() }}
          />
        )}
      </>
    )
  }
  if (mode === 'keyboard') {
    return (
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            marginHorizontal: 16,
            marginBottom: 10,
          }}
        >
          <SearchField {...field} focused />
          <GlassIconButton
            icon="close"
            label="検索をやめる"
            onPress={onCancel}
            size={fieldHeight}
          />
        </View>
        <KeyboardStandIn candidates={candidates} />
      </View>
    )
  }
  if (mode === 'aboveStrip') {
    const frame = stripFrame(band?.pageWidth ?? 0, insets.bottom, band)
    return (
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: frame.bottom + stripHeight + stripGap,
          flexDirection: 'row',
        }}
      >
        <SearchField {...field} />
      </View>
    )
  }
  return (
    <BottomChrome
      strip={strip ?? undefined}
      slot={
        <View
          style={{
            height: tabBarHeight,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <GlassIconButton
            icon={backTab.icon}
            label={`${backTab.label}に戻る`}
            onPress={onLeave}
            size={fieldHeight}
          />
          <SearchField {...field} />
        </View>
      }
    />
  )
}

/**
 * The search field at the top right of the content area (iPhone Duo, open), in the row of the
 * navigation buttons. On the book it lies above the right page, which keeps that row free.
 * @returns The field.
 */
function ToolbarField(props: SearchFieldProps) {
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const frame = useSafeAreaFrame()
  const content = band?.content ?? { left: 0, width: frame.width }
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + (navBarHeight - fieldHeight) / 2,
        left: content.left + content.width - screenMargin - toolbarFieldWidth,
        width: toolbarFieldWidth,
        flexDirection: 'row',
        zIndex: 30,
      }}
    >
      <SearchField {...props} />
    </View>
  )
}

/**
 * The keyboard across the bottom of the content area, when the field is at the top.
 * @returns The keyboard.
 */
function KeyboardAcross({
  candidates,
}: {
  readonly candidates?: readonly string[]
}) {
  const band = useSideBand()
  const frame = useSafeAreaFrame()
  const content = band?.content ?? { left: 0, width: frame.width }
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: content.left,
        width: content.width,
        bottom: 0,
        zIndex: 30,
      }}
    >
      <KeyboardStandIn candidates={candidates} />
    </View>
  )
}

/** Keys of the kana keypad, row by row: left function, three kana, right function. */
const kanaRows: readonly (readonly string[])[] = [
  ['→', 'あ', 'か', 'さ', '⌫'],
  ['↺', 'た', 'な', 'は', '空白'],
  ['ABC', 'ま', 'や', 'ら', '検索'],
  ['☆123', '小゛゜', 'わ', '、。?!', ''],
]

/**
 * A quiet stand-in for the Japanese kana keyboard (12 keys), so the gallery shows the moment the
 * search tab opens with the cursor in the field. Production uses the OS keyboard.
 * @returns The keyboard.
 */
export function KeyboardStandIn({
  candidates = [],
}: {
  readonly candidates?: readonly string[]
}) {
  const { appearance } = useTheme()
  const light = appearance === 'light'
  const bg = light ? '#D6D2CB' : '#1E1B18'
  const key = light ? '#FBFAF7' : '#4B463F'
  const fn = light ? '#B9B4AB' : '#36322D'
  const gap = 6
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height: keyboardHeight,
        backgroundColor: bg,
        paddingHorizontal: 4,
      }}
    >
      <View
        style={{
          height: 42,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 12,
          gap: 22,
        }}
      >
        {candidates.map((c) => (
          <Text key={c} variant="body" maxScale={1} allowFontScaling={false}>
            {c}
          </Text>
        ))}
      </View>
      <View style={{ gap, paddingHorizontal: 2 }}>
        {kanaRows.map((row, r) => (
          <View
            key={row.join('')}
            style={{ flexDirection: 'row', gap, height: 46 }}
          >
            {row.map((label, c) => {
              const side = c === 0 || c === 4
              const tall = r === 2 && c === 4
              if (r === 3 && c === 4)
                return <View key="gap" style={{ flex: 1.1 }} />
              return (
                <View
                  key={label}
                  style={{
                    flex: side ? 1.1 : 1.4,
                    height: tall ? 46 * 2 + gap : 46,
                    zIndex: tall ? 1 : 0,
                    borderRadius: 7,
                    backgroundColor: side ? fn : key,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    variant={side ? 'footnote' : 'body'}
                    color="ink"
                    maxScale={1}
                    allowFontScaling={false}
                    style={{ fontWeight: tall ? '600' : '400' }}
                  >
                    {label}
                  </Text>
                </View>
              )
            })}
          </View>
        ))}
      </View>
    </View>
  )
}
