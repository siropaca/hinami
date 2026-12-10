import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { ButtonStack, DestructiveButton, ListRow } from '../components/Controls'
import { BottomBar, HeadingGroup, Rule } from '../components/Screen'
import { Text } from '../components/Text'
import { useSpace } from '../theme/theme'
import { ChoiceRow } from './settings/parts'

/** Who sees a meal: only oneself, or friends too. */
export type MealShare = 'self' | 'friends'

/** How each answer of 見せる人 is said, in its row and in the choice. */
const shareLabel: Readonly<Record<MealShare, string>> = {
  self: '自分だけ',
  friends: '友だち',
}

/** Props of MealActionsSheet. */
export interface MealActionsSheetProps {
  readonly title: string
  readonly onEdit?: () => void
  /** Who sees this meal now. */
  readonly share: MealShare
  /** Changes who sees this meal (this meal only; the default is in the settings). */
  readonly onShareChange?: (share: MealShare) => void
  readonly onAddItem?: () => void
  readonly onSplit?: () => void
  readonly onDelete?: () => void
}

/**
 * The 「…」 of a meal: tending a record after the fact (編集する, who sees it, adding an item,
 * splitting the meal) and, last, deleting it with one calm confirmation. 見せる人 shows, faintly
 * at its right, who sees the meal now, so it is known without opening it (2026-12-10, the
 * maker: 見せる人にはここで現在の状態を薄く見たい). Opening it chooses for this meal, in the
 * same sheet; choosing comes back to the list with the new answer in the row.
 */
export function MealActionsSheet(props: MealActionsSheetProps) {
  const s = useSpace()
  const [view, setView] = useState<'list' | 'share' | 'confirm'>('list')
  if (view === 'share') {
    const choose = (share: MealShare) => {
      props.onShareChange?.(share)
      setView('list')
    }
    return (
      <ScrollView
        contentContainerStyle={{ padding: s('space5'), gap: s('space2') }}
      >
        <Text variant="caption" color="inkSecondary" numberOfLines={1}>
          {props.title}
        </Text>
        <Text variant="heading">見せる人</Text>
        <View style={{ height: s('space2') }} />
        <Rule />
        <ChoiceRow
          label={shareLabel.self}
          note="この食事は、ご自分にだけ見えます。"
          selected={props.share === 'self'}
          onPress={() => choose('self')}
        />
        <Rule />
        <ChoiceRow
          label={shareLabel.friends}
          note="品の写真とメモを、友だちにも見せます。好みと場所は見せません。"
          selected={props.share === 'friends'}
          onPress={() => choose('friends')}
        />
      </ScrollView>
    )
  }
  if (view === 'confirm') {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: s('space5') }}>
          <HeadingGroup>
            <Text variant="heading">この食事を消しますか？</Text>
            <Text variant="body" color="inkSecondary">
              写真と品の記録、付けた好みも消えます。元には戻せません。端末の写真アプリに保存した写真は、そのまま残ります。
            </Text>
          </HeadingGroup>
        </ScrollView>
        {/* Fixed to the sheet's bottom edge, whatever the text size. */}
        <BottomBar inset={s('space5')}>
          <ButtonStack secondary="やめる" onSecondary={() => setView('list')}>
            <DestructiveButton label="消す" onPress={props.onDelete} />
          </ButtonStack>
        </BottomBar>
      </View>
    )
  }
  return (
    <ScrollView
      contentContainerStyle={{ padding: s('space5'), gap: s('space2') }}
    >
      <Text variant="caption" color="inkSecondary">
        食事
      </Text>
      <Text variant="heading" numberOfLines={2}>
        {props.title}
      </Text>
      <View style={{ height: s('space2') }} />
      <Rule />
      <ListRow icon="edit" label="編集する" onPress={props.onEdit} />
      <Rule />
      <ListRow
        icon="friends"
        label="見せる人"
        value={shareLabel[props.share]}
        onPress={() => setView('share')}
      />
      <Rule />
      <ListRow icon="plus" label="品を足す" onPress={props.onAddItem} />
      <Rule />
      <ListRow icon="split" label="食事を分ける" onPress={props.onSplit} />
      <Rule />
      <ListRow
        icon="trash"
        label="この食事を消す"
        destructive
        chevron={false}
        onPress={() => setView('confirm')}
      />
    </ScrollView>
  )
}
