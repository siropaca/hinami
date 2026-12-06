import { radius } from '@hinami/design'
import { Fragment } from 'react'
import { ScrollView, View } from 'react-native'
import {
  PrimaryButton,
  SecondaryButton,
  SectionHeading,
  TextLink,
} from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { PersonMark } from '../../components/PersonMark'
import { PlaceName } from '../../components/PlaceName'
import { HeadingGroup, Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { EmptyLine, MapTile, SettingsPage } from './parts'
import type { ListEntryVM, ListVisualVM, SettingsListVM } from './types'

/** Size of the picture at the left of a line. */
const visualSize = 52

/** The picture at the left of a line: a print, a quiet map, a month, a shop, a person. */
export function ListVisual({ visual }: { readonly visual: ListVisualVM }) {
  const { colors } = useTheme()
  if (visual.type === 'thumb')
    return <ItemThumb t={visual.thumb} size={visualSize} />
  if (visual.type === 'map')
    return <MapTile seed={visual.seed} size={visualSize} />
  if (visual.type === 'person') return <PersonMark size={visualSize} />
  const tile = {
    width: visualSize,
    height: visualSize,
    borderRadius: radius.radiusPhoto,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  }
  if (visual.type === 'shop')
    return (
      <View style={tile}>
        <Icon name="shop" size={22} color="inkSecondary" />
      </View>
    )
  return (
    <View style={tile}>
      <Text variant="name" allowFontScaling={false}>
        {visual.month}
      </Text>
    </View>
  )
}

/** One line: the picture, the title in mincho and its note, and the undo action. */
export function ListLine({
  entry,
  onAction,
}: {
  readonly entry: ListEntryVM
  readonly onAction?: (id: string) => void
}) {
  const s = useSpace()
  const stacked = useTextScale() >= 1.3
  const action = (
    <TextLink
      variant="subhead"
      destructive={entry.destructive}
      onPress={() => onAction?.(entry.id)}
    >
      {entry.action}
    </TextLink>
  )
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: stacked ? 'flex-start' : 'center',
        gap: s('space3'),
        paddingVertical: s('space3'),
      }}
    >
      <View
        accessible
        accessibilityLabel={entry.a11yLabel}
        style={{
          flex: 1,
          flexDirection: 'row',
          gap: s('space3'),
          alignItems: stacked ? 'flex-start' : 'center',
        }}
      >
        <ListVisual visual={entry.visual} />
        <View style={{ flex: 1, gap: 2 }}>
          {entry.titleIsPlace ? (
            <PlaceName name={entry.title} variant="name" />
          ) : (
            <Text variant="name">{entry.title}</Text>
          )}
          {entry.notePlace ? (
            <PlaceName
              name={entry.notePlace}
              lead={`${entry.note} · `}
              variant="caption"
              color="inkSecondary"
            />
          ) : (
            <Text variant="caption" color="inkSecondary">
              {entry.note}
            </Text>
          )}
          {stacked ? (
            <View style={{ marginTop: s('space2') }}>{action}</View>
          ) : null}
        </View>
      </View>
      {!stacked ? action : null}
    </View>
  )
}

/** Props of SettingsListScreen. */
export interface SettingsListScreenProps {
  readonly vm: SettingsListVM
  readonly onBack?: () => void
  /** The undo action of a line (戻す, 消す, 解除). */
  readonly onAction?: (id: string) => void
  readonly onAdd?: () => void
}

/**
 * The lists that are seen and undone in settings (覚えた家, 好みに入れない, 思い出に出さない,
 * ブロックした人): one screen each, one shape. Undoing is a single tap and needs no check,
 * since each can be set again where it was set.
 */
export function SettingsListScreen({
  vm,
  onBack,
  onAction,
  onAdd,
}: SettingsListScreenProps) {
  const s = useSpace()
  const empty = vm.groups.every((g) => g.entries.length === 0)
  return (
    <SettingsPage title={vm.title} lead={vm.lead} onBack={onBack}>
      {empty ? (
        <EmptyLine icon={vm.emptyIcon} text={vm.empty} />
      ) : (
        vm.groups.map((g) => (
          <View key={g.title ?? 'all'}>
            {g.title ? (
              <View style={{ marginBottom: -s('space2') }}>
                <SectionHeading title={g.title} />
              </View>
            ) : (
              <Rule />
            )}
            {g.entries.map((e, i) => (
              <Fragment key={e.id}>
                {i > 0 ? <Rule /> : null}
                <ListLine entry={e} onAction={onAction} />
              </Fragment>
            ))}
          </View>
        ))
      )}
      {vm.add || (vm.footnote && !empty) ? (
        <View style={{ gap: s('space4') }}>
          {vm.footnote && !empty ? (
            <Text variant="footnote" color="inkSecondary">
              {vm.footnote}
            </Text>
          ) : null}
          {vm.add ? <SecondaryButton label={vm.add} onPress={onAdd} /> : null}
        </View>
      ) : null}
    </SettingsPage>
  )
}

/** One day of a period: the label and the date picker's closed pill. */
export function DateRow({
  label,
  value,
  onPress,
}: {
  readonly label: string
  readonly value: string
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: s('space3'),
        paddingVertical: s('space3'),
      }}
    >
      <Text variant="body" style={{ flex: 1 }}>
        {label}
      </Text>
      <TextLink
        variant="body"
        onPress={onPress}
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.radiusSlip,
          paddingHorizontal: 12,
          paddingVertical: 6,
        }}
      >
        {value}
      </TextLink>
    </View>
  )
}

/** Props of AddPeriodSheet. */
export interface AddPeriodSheetProps {
  readonly from: string
  readonly to: string
  readonly onFrom?: () => void
  readonly onTo?: () => void
  readonly onAdd?: () => void
}

/**
 * 期間を足す (好みに入れない): the first and the last day, then 足す. The app uses the OS
 * date picker (compact style) for the two days; the mock shows the picker's closed pill.
 */
export function AddPeriodSheet({
  from,
  to,
  onFrom,
  onTo,
  onAdd,
}: AddPeriodSheetProps) {
  const s = useSpace()
  return (
    <ScrollView
      contentContainerStyle={{
        padding: s('space5'),
        paddingTop: s('space6'),
        gap: s('space4'),
      }}
    >
      <HeadingGroup>
        <Text variant="heading" accessibilityRole="header">
          期間を足す
        </Text>
        <Text variant="footnote" color="inkSecondary">
          この期間の記録を、好みに入れません。記録そのものは消えず、日々と検索に残ります。
        </Text>
      </HeadingGroup>
      <View>
        <Rule />
        <DateRow label="はじめ" value={from} onPress={onFrom} />
        <Rule />
        <DateRow label="おわり" value={to} onPress={onTo} />
        <Rule />
      </View>
      <PrimaryButton label="足す" onPress={onAdd} />
    </ScrollView>
  )
}
