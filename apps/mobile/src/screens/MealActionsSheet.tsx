import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { ButtonStack, DestructiveButton, ListRow } from '../components/Controls'
import { BottomBar, HeadingGroup, Rule } from '../components/Screen'
import { Text } from '../components/Text'
import { useSpace } from '../theme/theme'
import type { RecordWay } from './record/AddMenu'
import { type MealShare, ShareChoices, shareLabel } from './ShareChoices'

/** Props of MealActionsSheet. */
export interface MealActionsSheetProps {
  readonly title: string
  readonly onEdit?: () => void
  /** Who sees this meal now. */
  readonly share: MealShare
  /** Changes who sees this meal (this meal only; the default is in the settings). */
  readonly onShareChange?: (share: MealShare) => void
  /** 品を足す: the way chosen, which adds to this meal at its time and place. */
  readonly onAddItem?: (way: RecordWay) => void
  /** 写真を撮る is offered only on いまの食事: the camera records now. */
  readonly canShoot?: boolean
  /** The gallery opens one of the sheet's choices from the start. */
  readonly initialView?: MealActionsView
  /**
   * 品をすべて1品にまとめる (a course kept as one item): only when the meal has two items or
   * more. A meal-wide act, so it stands here and not in an item's 「…」, where ほかの品とまとめる
   * joins one item to another (2026-12-12, the maker: the two read alike side by side).
   */
  readonly onMergeAll?: () => void
  readonly onSplit?: () => void
  readonly onDelete?: () => void
}

/** What the 「…」 of a meal shows: its rows, or one of the choices opened from them. */
export type MealActionsView = 'list' | 'share' | 'add' | 'confirm'

/**
 * The 「…」 of a meal: tending a record after the fact (編集する, who sees it, adding an item,
 * keeping all its items as one, splitting the meal) and, last, deleting it with one calm confirmation. 見せる人 shows, faintly
 * at its right, who sees the meal now, so it is known without opening it (2026-12-10, the
 * maker: 見せる人にはここで現在の状態を薄く見たい). Opening it chooses for this meal, in the
 * same sheet; choosing comes back to the list with the new answer in the row. 品を足す, too,
 * chooses in the same sheet how to record: 写真を選択 or 写真なしで記録 (and 写真を撮る while
 * the meal is いまの食事), and what is recorded goes into this meal.
 */
export function MealActionsSheet(props: MealActionsSheetProps) {
  const s = useSpace()
  const [view, setView] = useState<MealActionsView>(props.initialView ?? 'list')
  if (view === 'add') {
    const choose = (way: RecordWay) => () => props.onAddItem?.(way)
    return (
      <ScrollView
        contentContainerStyle={{ padding: s('space5'), gap: s('space2') }}
      >
        <Text variant="caption" color="inkSecondary" numberOfLines={1}>
          {props.title}
        </Text>
        <Text variant="heading">品を足す</Text>
        <Text variant="body" color="inkSecondary">
          この食事の時刻と場所で記録します。
        </Text>
        <View style={{ height: s('space2') }} />
        <Rule />
        {props.canShoot ? (
          <>
            <ListRow
              icon="camera"
              label="写真を撮る"
              onPress={choose('shoot')}
            />
            <Rule />
          </>
        ) : null}
        <ListRow icon="photos" label="写真を選択" onPress={choose('pick')} />
        <Rule />
        <ListRow
          icon="edit"
          label="写真なしで記録"
          onPress={choose('noPhoto')}
        />
      </ScrollView>
    )
  }
  if (view === 'share') {
    return (
      <ShareChoices
        title={props.title}
        share={props.share}
        onChoose={(share) => {
          props.onShareChange?.(share)
          setView('list')
        }}
      />
    )
  }
  if (view === 'confirm') {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: s('space5') }}>
          <HeadingGroup>
            <Text variant="heading">この食事を消しますか？</Text>
            <Text variant="body" color="inkSecondary">
              写真と品の記録、付けた好みも消えます。元には戻せません。カメラロールに保存した写真は、そのまま残ります。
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
      <ListRow icon="plus" label="品を足す" onPress={() => setView('add')} />
      <Rule />
      {props.onMergeAll ? (
        <>
          <ListRow
            icon="merge"
            label="品をすべて1品にまとめる"
            onPress={props.onMergeAll}
          />
          <Rule />
        </>
      ) : null}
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
