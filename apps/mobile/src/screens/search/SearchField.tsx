import { screenMargin } from '@hinami/design'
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
import { chromeBottomSpace } from '../../components/TabBarStandIn'
import { Text } from '../../components/Text'
import { compactMaxWidth } from '../../components/widePage'
import { fontOf, useTheme } from '../../theme/theme'

/*
 * The search field of 検索 and the stand-in for the keyboard. 検索 is a tab like the others: the
 * field is at the top of its page, under the large title, as a navigation stack's search field
 * is (2026-12-12, the maker: 検索ページのテキストボックスはページの上部に持っていく). Before, it
 * was the iOS 26 search tab, whose field took the tab bar's place at the bottom with the other
 * tabs folded into a round button on its left. The keyboard is the OS's; these values are not
 * design tokens.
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

/**
 * Where the search field goes. title: at the top of the page just under the large title, across
 * the page (an iPhone, and the iPhone Duo closed). toolbar: on a content area wider than any
 * iPhone (the Duo open), at its top right beside the large title (on the book, above the right
 * page), as the OS puts a search field there (measured on the Duo simulator, iOS 27.2).
 */
export type SearchFieldPlace = 'title' | 'toolbar'

/** Width of the field at the top right of a wide content area (measured, iOS 27.2). */
export const toolbarFieldWidth = 240

/**
 * Where the search field goes on this screen (see SearchFieldPlace).
 * @returns The place.
 */
export function useSearchFieldPlace(): SearchFieldPlace {
  const band = useSideBand()
  const frame = useSafeAreaFrame()
  const width = band ? band.content.width : frame.width
  return width > compactMaxWidth ? 'toolbar' : 'title'
}

/**
 * Space the content must leave at the bottom: for the keyboard while typing, else for the strip
 * and the tab bar.
 * @param keyboard - The keyboard is up.
 * @param bottomInset - Safe area bottom.
 * @param band - The side band, if the bars are there (iPhone Duo).
 * @returns Points to pad.
 */
export function fieldBottomSpace(
  keyboard: boolean,
  bottomInset: number,
  band?: SideBand,
): number {
  return keyboard ? keyboardHeight + 24 : chromeBottomSpace(bottomInset, band)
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
  readonly autoFocus?: boolean
}

/**
 * The glass search field: the magnifier, the words, and on the right the clear button once
 * something is typed, as UIKit's search bar shows it.
 */
export function SearchField({
  query,
  placeholder = searchPlaceholder,
  focused,
  onChangeText,
  onSubmit,
  onFocus,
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
        // The clear button brings its own room; without it the words end as far in as they start.
        paddingRight: empty ? 16 : 6,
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
      {empty ? null : (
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

/** Props of TitleField. */
export interface TitleFieldProps extends SearchFieldProps {
  /** Close (x) beside the active field: empties it and lowers the keyboard. */
  readonly onCancel?: () => void
}

/**
 * The field under the large title, across the page. While the keyboard is up (focused), a round
 * close button stands at its right, as the OS draws it beside an active search field.
 */
export function TitleField({ onCancel, ...field }: TitleFieldProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <SearchField {...field} />
      {field.focused ? (
        <GlassIconButton
          icon="close"
          label="検索をやめる"
          onPress={onCancel}
          size={fieldHeight}
        />
      ) : null}
    </View>
  )
}

/** Props of SearchOverlay. */
export interface SearchOverlayProps extends SearchFieldProps {
  /** Draw the keyboard stand-in (the gallery shows the moment of typing). */
  readonly keyboard?: boolean
  /** Conversion candidates above the keyboard. */
  readonly candidates?: readonly string[]
}

/**
 * What 検索 draws over its page: on a content area wider than any iPhone, the field at the top
 * right (under the title it is drawn by the page itself), and the keyboard stand-in while typing.
 * The strip and the tab bar are the tab layout's, with 検索 selected.
 */
export function SearchOverlay({
  keyboard,
  candidates,
  ...field
}: SearchOverlayProps) {
  const place = useSearchFieldPlace()
  return (
    <>
      {place === 'toolbar' ? (
        <ToolbarField {...field} focused={keyboard} />
      ) : null}
      {keyboard ? <KeyboardAcross candidates={candidates} /> : null}
    </>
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
 * The keyboard across the bottom of the content area, over the strip and the tab bar.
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
