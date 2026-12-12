import { ScrollView, View } from 'react-native'
import { Rule } from '../components/Screen'
import { Text } from '../components/Text'
import { useSpace } from '../theme/theme'
import { ChoiceRow } from './settings/parts'

/** Who sees a meal: only oneself, or friends too. */
export type MealShare = 'self' | 'friends'

/** How each answer of 見せる人 is said, in its row and in the choice. */
export const shareLabel: Readonly<Record<MealShare, string>> = {
  self: '自分だけ',
  friends: '友だち',
}

/** Props of ShareChoices. */
export interface ShareChoicesProps {
  /** Whose choice it is, over the heading (the meal, or the item on the confirm card). */
  readonly title: string
  /** Who sees the meal now. */
  readonly share: MealShare
  readonly onChoose?: (share: MealShare) => void
}

/**
 * 見せる人: the two answers, each saying what friends see, with the one now checked. The meal's
 * 「…」 and the confirm card's 見せ方 open the same choice; neither flips the answer on a press,
 * so what friends will see is read before it changes (2026-12-12, the maker: 見せ方はトグルにしない).
 */
export function ShareChoices({ title, share, onChoose }: ShareChoicesProps) {
  const s = useSpace()
  return (
    <ScrollView
      contentContainerStyle={{ padding: s('space5'), gap: s('space2') }}
    >
      <Text variant="caption" color="inkSecondary" numberOfLines={1}>
        {title}
      </Text>
      <Text variant="heading">見せる人</Text>
      <View style={{ height: s('space2') }} />
      <Rule />
      <ChoiceRow
        label={shareLabel.self}
        note="この食事は、ご自分にだけ見えます。"
        selected={share === 'self'}
        onPress={() => onChoose?.('self')}
      />
      <Rule />
      <ChoiceRow
        label={shareLabel.friends}
        note="品の写真とメモを、友だちにも見せます。好みと場所は見せません。"
        selected={share === 'friends'}
        onPress={() => onChoose?.('friends')}
      />
    </ScrollView>
  )
}
