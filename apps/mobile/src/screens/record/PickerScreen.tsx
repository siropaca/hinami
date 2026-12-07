import { Pressable, ScrollView, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { GlassIconButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Thumb } from '../../components/Photo'
import { Rule } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { CardFooter } from './parts'
import { AnswerPage } from './SpreadPages'
import type { PickerVM } from './types'

/** Props of PickerScreen. */
export interface PickerScreenProps {
  readonly vm: PickerVM
  readonly onToggle?: (key: string) => void
  readonly onDone?: () => void
  readonly onClose?: () => void
}

/**
 * A stand-in for the OS photo picker (the layout is the OS's, not HINAMI's): the library by day,
 * several can be chosen, 追加 finishes. Photos already kept in HINAMI are left out so nothing is
 * recorded twice; production needs PhotoKit with the person's chosen photos for that, since the
 * system picker (PHPicker) cannot hide photos.
 */
export function PickerScreen({
  vm,
  onToggle,
  onDone,
  onClose,
}: PickerScreenProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const count = vm.selectedCount
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 16,
          paddingBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <GlassIconButton icon="close" label="キャンセル" onPress={onClose} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="subhead" style={{ fontWeight: '600' }}>
            写真
          </Text>
          <Text variant="caption2" color="inkSecondary">
            {count > 0 ? `${count}枚を選択中` : '残す写真を選んでください'}
          </Text>
        </View>
        <Glass interactive style={{ borderRadius: 22, minWidth: 44 }}>
          <Pressable
            onPress={onDone}
            disabled={count === 0}
            accessibilityRole="button"
            accessibilityLabel="追加"
            accessibilityState={{ disabled: count === 0 }}
            style={{
              height: 44,
              paddingHorizontal: 16,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: count === 0 ? 0.35 : 1,
            }}
          >
            <Text variant="subhead" color="gold" style={{ fontWeight: '600' }}>
              追加
            </Text>
          </Pressable>
        </Glass>
      </View>
      <LibraryGrid vm={vm} onToggle={onToggle} />
    </View>
  )
}

/** Size of the chosen photos listed on the right page. */
const chosenSize = 64

/**
 * The OS photo picker across a spread (iPhone Duo, open like a book), drawn after the rule of the
 * full-cover screens (direction.md "全面を覆う画面"): the library on the left page, what was
 * chosen, in the order it was chosen, on the right page with 追加 at its bottom, under the right
 * thumb. The picker is the OS's; how it lays itself out on the open Duo is to be checked on the
 * device, and this stands in for it until then.
 * @returns Spread.
 */
export function PickerSpread({
  vm,
  onToggle,
  onDone,
  onClose,
}: PickerScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const count = vm.selectedCount
  const chosen = vm.sections
    .flatMap((sec) => sec.photos.map((p) => ({ ...p, day: sec.title })))
    .filter((p) => p.order !== undefined)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Spread
        left={<LibraryPage vm={vm} onToggle={onToggle} />}
        right={
          <AnswerPage
            onClose={onClose}
            footer={
              <CardFooter
                label="追加"
                onPress={onDone}
                disabled={count === 0}
              />
            }
          >
            <Text variant="title" accessibilityRole="header">
              {count > 0 ? `${count}枚を選択中` : '写真を選んでください'}
            </Text>
            <Text
              variant="footnote"
              color="inkSecondary"
              style={{ marginTop: s(2) }}
            >
              {count > 0
                ? '選んだ順に並びます。1枚なら残すときの画面、何枚もなら食事ごとにまとめて確かめます。'
                : '左の写真を押すと、ここに並びます。'}
            </Text>
            <View style={{ marginTop: s('space4') }}>
              {chosen.map((p, i) => (
                <View key={p.key}>
                  {i > 0 ? <Rule /> : null}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: s('space3'),
                      paddingVertical: s('space2'),
                    }}
                  >
                    <Thumb photo={p.photo} size={chosenSize} />
                    <Text variant="subhead" style={{ flex: 1 }}>
                      {p.day}
                    </Text>
                    <OrderBadge order={p.order} />
                  </View>
                </View>
              ))}
            </View>
          </AnswerPage>
        }
      />
    </View>
  )
}

/**
 * The left page of the picker spread: the library by day, under the picker's title.
 * @returns Page.
 */
function LibraryPage({
  vm,
  onToggle,
}: {
  readonly vm: PickerVM
  readonly onToggle?: (key: string) => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 16,
          paddingBottom: 10,
          minHeight: insets.top + 12 + 44 + 10,
          justifyContent: 'center',
        }}
      >
        <Text variant="subhead" align="center" style={{ fontWeight: '600' }}>
          写真
        </Text>
      </View>
      <LibraryGrid vm={vm} onToggle={onToggle} />
    </View>
  )
}

/**
 * The library by day, three photos to a row, each with its round mark.
 * @returns Scrolling grid.
 */
function LibraryGrid({
  vm,
  onToggle,
}: {
  readonly vm: PickerVM
  readonly onToggle?: (key: string) => void
}) {
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const gap = 2
  const size = Math.floor((frame.width - gap * 2) / 3)
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
    >
      {vm.sections.map((sec) => (
        <View key={sec.title}>
          <Text
            variant="footnote"
            style={{
              fontWeight: '600',
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 8,
            }}
          >
            {sec.title}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
            {sec.photos.map((p) => (
              <Pressable
                key={p.key}
                onPress={() => onToggle?.(p.key)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: p.order !== undefined }}
                accessibilityLabel={`写真、${sec.title}`}
              >
                <View style={{ opacity: p.order ? 0.78 : 1 }}>
                  <Thumb photo={p.photo} size={size} />
                </View>
                <View style={{ position: 'absolute', right: 6, bottom: 6 }}>
                  <OrderBadge order={p.order} />
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  )
}

/**
 * The picker's round mark on a photo: empty, or the order it was chosen in, on gold.
 * @returns Badge.
 */
function OrderBadge({ order }: { readonly order?: number }) {
  const { colors } = useTheme()
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: '#FFFFFF',
        backgroundColor: order ? colors.gold : 'rgba(0,0,0,0.18)',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {order ? (
        <Text
          variant="caption2"
          color="onGold"
          allowFontScaling={false}
          style={{ fontWeight: '700' }}
        >
          {String(order)}
        </Text>
      ) : null}
    </View>
  )
}
