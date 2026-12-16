import { copy } from '@honome/copy'
import { capsuleInset } from '@honome/design'
import { Pressable, View } from 'react-native'
import { Glass } from '../components/Glass'
import { Icon } from '../components/Icon'
import { Text } from '../components/Text'
import { useTheme } from '../theme/theme'

/** How much shorter the gold ＋ is than the strip it sits in: it keeps 6pt to the strip's edge. */
const addInset = 12

/** Least size of the place that takes a press on the ＋ (HIG: 44pt). */
const minTarget = 44

/** Gap between the words and the ＋. */
const wordsGap = 10

/**
 * The OS fixes the strip's height, so its words grow only this far with the text size
 * (navigation.md "いまの食事の帯": 帯の中の文字の拡大には上限をかけ).
 */
const stripTextCap = 1.25

/**
 * Leading of the strip's words. Where they take two lines (a narrow strip, larger text), the
 * running-text leading of the token would not fit the 47pt the OS gives the strip on the Duo.
 */
const stripLeading = 1.3

/**
 * The gold ＋, where every record starts (recording.md). Its size follows the strip's height
 * (54pt above the tab bar, 47pt on the iPhone Duo), and the place that takes a press grows past
 * it to 44pt. It opens the menu of the ways to record from 段 2; until then it does nothing when
 * pressed, but is still a button that reads out what it is for (段 0).
 * @returns The button.
 */
export function AddButton({ size }: { readonly size: number }) {
  const { colors } = useTheme()
  const slop = Math.max(0, Math.ceil((minTarget - size) / 2))
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copy.strip.add}
      accessibilityHint={copy.strip.addHint}
      hitSlop={slop}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.gold,
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow:
          '0 6px 16px rgba(22, 19, 15, 0.22), inset 0 0 0 0.75px rgba(255,255,255,0.3)',
      }}
    >
      <Icon name="plus" size={Math.round(size * 0.52)} color="onGold" />
    </Pressable>
  )
}

/**
 * いまの食事の帯, before the first record: the words that point to the gold ＋, and the ＋. The
 * words fill the strip and break onto a second line where the strip is narrow (SE, the Duo's
 * outer screen) or the text is large. VoiceOver skips them and reads the ＋ with its hint, which
 * says the same.
 */
export function Strip({ height }: { readonly height: number }) {
  const addSize = height - addInset
  return (
    <Glass
      style={{ height, borderRadius: height / 2, justifyContent: 'center' }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: wordsGap,
          paddingLeft: capsuleInset.regular,
          paddingRight: addInset / 2,
          height: '100%',
        }}
      >
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ flex: 1, minWidth: 0 }}
        >
          <Text
            variant="footnote"
            color="inkSecondary"
            maxScale={stripTextCap}
            leading={stripLeading}
            numberOfLines={2}
          >
            {copy.strip.empty}
          </Text>
        </View>
        <AddButton size={addSize} />
      </View>
    </Glass>
  )
}
