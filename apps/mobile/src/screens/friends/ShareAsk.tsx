import { emWidth, textStyles } from '@hinami/design'
import { useState } from 'react'
import { View } from 'react-native'
import { SecondaryButton } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { Text } from '../../components/Text'
import { useSpace, useTextScale } from '../../theme/theme'
import type { ShareAskVM, ShareChoice } from './types'

/** Props of ShareAsk. */
export interface ShareAskProps {
  readonly vm: ShareAskVM
  readonly onAnswer?: (choice: ShareChoice) => void
  /** The step of the question: name under a card's heading, heading on a page. */
  readonly variant?: 'name' | 'heading'
}

/**
 * The one question right after becoming friends: show the meals kept from now on to the new
 * friend? Two equal choices, neither chosen beforehand, so 自分だけ is never taken from the
 * person by a default. Once answered, the answer is said in one sentence instead.
 */
export function ShareAsk({ vm, onAnswer, variant = 'heading' }: ShareAskProps) {
  const s = useSpace()
  const scale = useTextScale()
  const [width, setWidth] = useState(0)
  // Side by side only while いまは自分だけ fits on one line in half the width (a button's
  // words stay on one line); above each other in a narrow card and with large text.
  const need =
    Math.ceil(emWidth('いまは自分だけ') * textStyles.body.size * scale) + 48 + 2
  const stacked =
    scale >= 1.3 || (width > 0 && (width - s('space3')) / 2 < need)
  if (vm.answer) {
    return (
      <FadeIn>
        <Text
          variant="body"
          color="inkSecondary"
          align="center"
          accessibilityLiveRegion="polite"
        >
          {vm.answer === 'friends'
            ? 'これから記録する食事は、友だちにも見えます。これまでの記録は、自分だけのままです。'
            : `これから記録する食事も、自分だけのままです。見せたい食事は、食事ごとに「友だち」を選べます。`}
        </Text>
      </FadeIn>
    )
  }
  return (
    <View style={{ alignSelf: 'stretch', gap: s('space3') }}>
      <Text variant={variant} align="center" accessibilityRole="header">
        これから記録する食事を、友だちにも見せますか？
      </Text>
      <Text variant="footnote" color="inkSecondary" align="center">
        見せるのは、品の写真とメモだけです。好みや順位、場所は見せません。設定から、いつでも変えられます。
      </Text>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{
          flexDirection: stacked ? 'column' : 'row',
          gap: s('space3'),
          marginTop: s('space2'),
        }}
      >
        <View style={{ flex: stacked ? undefined : 1 }}>
          <SecondaryButton
            label="見せる"
            onPress={() => onAnswer?.('friends')}
          />
        </View>
        <View style={{ flex: stacked ? undefined : 1 }}>
          <SecondaryButton
            label="いまは自分だけ"
            onPress={() => onAnswer?.('self')}
          />
        </View>
      </View>
    </View>
  )
}
