import { Pressable, ScrollView, View } from 'react-native'
import { TextLink } from '../../components/Controls'
import { FadeIn, PressableScale } from '../../components/Motion'
import { Thumb } from '../../components/Photo'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../../components/Ribbon'
import { Rule } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { ConfirmAnswers } from './ConfirmScreen'
import { CardBar, CardFooter, FieldRow } from './parts'
import { AnswerPage } from './SpreadPages'
import type { ConfirmVM, MultiConfirmVM, MultiItemVM } from './types'

/** Props of MultiConfirmScreen. */
export interface MultiConfirmScreenProps {
  readonly vm: MultiConfirmVM
  readonly onClose?: () => void
  readonly onKeep?: () => void
  readonly onItem?: (photoKey: string) => void
  readonly onKind?: (photoKey: string) => void
  readonly onPlace?: (photoKey: string) => void
  readonly onToggle?: (photoKey: string) => void
}

/** Size of the prints in the list. */
const printSize = 76

/**
 * One photo of the list: the print, the kind (▾), what else is in it, and 外す / 戻す.
 * @returns Row.
 */
function ItemRow({
  it,
  onItem,
  onKind,
  onToggle,
}: {
  readonly it: MultiItemVM
  readonly onItem?: () => void
  readonly onKind?: () => void
  readonly onToggle?: () => void
}) {
  const s = useSpace()
  const stack = useTextScale() >= 1.3
  const selected = useSpreadSelected(it.key)
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s('space3'),
        paddingVertical: s('space3'),
      }}
    >
      <PressableScale
        onPress={onItem}
        accessibilityRole="button"
        accessibilityLabel={`${it.kind.value}を編集する`}
        {...selectedA11y(selected)}
        style={{ opacity: it.removed ? 0.3 : 1 }}
      >
        <Thumb photo={it.photo} size={printSize} />
      </PressableScale>
      <View
        style={{
          flex: 1,
          gap: s(2),
          opacity: it.removed ? 0.45 : 1,
        }}
      >
        <Pressable
          onPress={onKind}
          disabled={it.removed}
          accessibilityRole="button"
          accessibilityLabel={`種類、${it.kind.value}`}
          accessibilityHint="種類を選び直せます"
          hitSlop={{ top: 10, bottom: 10 }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
        >
          <Text
            variant="name"
            color={it.kind.pending ? 'inkSecondary' : 'ink'}
            style={{ flexShrink: 1 }}
          >
            {it.kind.value}
          </Text>
        </Pressable>
        {it.removed ? (
          <Text variant="caption" color="inkSecondary">
            この写真は記録しません
          </Text>
        ) : it.alsoIn.length > 0 ? (
          <Text variant="caption" color="inkSecondary">
            {`${it.alsoIn.join('、')}も写っています`}
          </Text>
        ) : it.kind.note ? (
          <Text variant="caption" color="inkSecondary">
            {it.kind.note}
          </Text>
        ) : null}
        {stack ? (
          <TextLink
            onPress={onToggle}
            style={{ marginTop: s(4), alignSelf: 'flex-end' }}
          >
            {it.removed ? '戻す' : '外す'}
          </TextLink>
        ) : null}
      </View>
      {stack ? null : (
        <TextLink onPress={onToggle} style={{ paddingTop: 2 }}>
          {it.removed ? '戻す' : '外す'}
        </TextLink>
      )}
      <SelectionRibbon selected={selected} />
    </View>
  )
}

/**
 * The title of the card: how many photos and meals (5枚 · 3回の食事).
 * @returns Title.
 */
function MultiTitle({ vm }: { readonly vm: MultiConfirmVM }) {
  return (
    <Text
      variant="subhead"
      numberOfLines={2}
      align="center"
      style={{ fontWeight: '600' }}
    >
      {vm.title}
    </Text>
  )
}

/**
 * The photos grouped into meals: each meal's date, its place, and its photos with their kinds.
 * @returns List.
 */
function MultiList({
  vm,
  onItem,
  onKind,
  onPlace,
  onToggle,
}: MultiConfirmScreenProps) {
  const s = useSpace()
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: s('space2'),
        paddingBottom: s('space8'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text variant="footnote" color="inkSecondary">
        写真の日時と場所で、食事ごとにまとめました。いらない写真は外せます。
      </Text>
      {vm.groups.map((g, gi) => (
        <FadeIn
          key={g.id}
          index={gi}
          style={{ marginTop: gi === 0 ? s('space6') : s('space10') }}
        >
          <Text variant="title" accessibilityRole="header">
            {g.when}
          </Text>
          <View style={{ marginTop: s('space2') }}>
            <Rule />
            <FieldRow
              label="場所"
              field={g.place}
              onPress={() => onPlace?.(g.firstKey)}
            />
            <Rule />
          </View>
          {g.items.map((it, i) => (
            <View key={it.key}>
              {i > 0 ? <Rule /> : null}
              <ItemRow
                it={it}
                onItem={() => onItem?.(it.key)}
                onKind={() => onKind?.(it.key)}
                onToggle={() => onToggle?.(it.key)}
              />
            </View>
          ))}
        </FadeIn>
      ))}
    </ScrollView>
  )
}

/**
 * The card's one action: keep every photo not taken out.
 * @returns Footer.
 */
function KeepAllFooter({
  vm,
  onKeep,
}: {
  readonly vm: MultiConfirmVM
  readonly onKeep?: () => void
}) {
  return (
    <CardFooter
      label={vm.count > 0 ? `${vm.count}件を保存` : '保存する写真がありません'}
      onPress={onKeep}
      disabled={vm.count === 0}
    />
  )
}

/**
 * 確認 (複数枚): several photos from the library, grouped into meals by their time and place.
 * The place is fixed per meal; kinds are fixed in the list; a photo opens its own confirm card
 * for a memo. Photos can be taken out before keeping them all at once.
 */
export function MultiConfirmScreen(props: MultiConfirmScreenProps) {
  const { vm, onClose, onKeep } = props
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <CardBar onClose={onClose} center={<MultiTitle vm={vm} />} />
      <MultiList {...props} />
      <KeepAllFooter vm={vm} onKeep={onKeep} />
    </View>
  )
}

/** Props of MultiConfirmSpread. */
export interface MultiConfirmSpreadProps extends MultiConfirmScreenProps {
  /** The photo open on the right page (the first unless another was pressed). */
  readonly openKey?: string
  /** Its confirm card. */
  readonly open?: ConfirmVM
  readonly onOpenKind?: () => void
  readonly onOpenPlace?: () => void
  readonly onOpenShare?: () => void
}

/**
 * 確認 (複数枚) across a spread (iPhone Duo, open like a book): the photos grouped into meals on
 * the left page, as on an iPhone, with the ribbon at the photo open on the right page; on the
 * right page that photo's answers (種類, 場所, 見せ方, 名前 · メモ), opened beside the list instead of
 * over it, × at its top right, and 「N件を保存」 at its bottom, under the right thumb.
 * @returns Spread.
 */
export function MultiConfirmSpread(props: MultiConfirmSpreadProps) {
  const {
    vm,
    openKey,
    open,
    onClose,
    onKeep,
    onOpenKind,
    onOpenPlace,
    onOpenShare,
  } = props
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Spread
        selected={openKey}
        left={
          <View style={{ flex: 1, backgroundColor: colors.paper }}>
            <CardBar closable={false} center={<MultiTitle vm={vm} />} />
            <MultiList {...props} />
          </View>
        }
        right={
          <AnswerPage
            onClose={onClose}
            footer={<KeepAllFooter vm={vm} onKeep={onKeep} />}
          >
            {open ? (
              <>
                <Text variant="caption" color="inkSecondary">
                  {open.when}
                </Text>
                <Text
                  variant="title"
                  accessibilityRole="header"
                  style={{ marginTop: s(2), marginBottom: s('space4') }}
                >
                  {open.title}
                </Text>
                <ConfirmAnswers
                  vm={open}
                  onKind={onOpenKind}
                  onPlace={onOpenPlace}
                  onShare={onOpenShare}
                />
              </>
            ) : null}
          </AnswerPage>
        }
      />
    </View>
  )
}
