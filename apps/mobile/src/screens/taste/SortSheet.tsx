import { Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from '../../components/Icon'
import { Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import type { SortSheetVM, TasteSort } from './types'

/** Props of SortSheet. */
export interface SortSheetProps {
  readonly vm: SortSheetVM
  readonly onChoose?: (sort: TasteSort) => void
}

/**
 * 並べ替え: how the shelf of 好み is ordered. 自分で並べる opens the page where the user arranges
 * the books by hand.
 */
export function SortSheet({ vm, onChoose }: SortSheetProps) {
  const s = useSpace()
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: s('space5'),
        paddingTop: s('space6'),
        paddingBottom: insets.bottom + s('space5'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text variant="heading" accessibilityRole="header">
        並べ替え
      </Text>
      <Text
        variant="footnote"
        color="inkSecondary"
        style={{ marginTop: s('space1'), marginBottom: s('space4') }}
      >
        好みのページを並べる順を選べます。
      </Text>
      <View accessibilityRole="radiogroup">
        {vm.options.map((o) => {
          const on = o.key === vm.value
          return (
            <View key={o.key}>
              <Rule />
              <Pressable
                onPress={() => onChoose?.(o.key)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${o.label}、${o.note}`}
                style={({ pressed }) => ({
                  minHeight: 60,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s('space3'),
                  paddingVertical: s('space3'),
                  backgroundColor: pressed ? colors.surface : 'transparent',
                })}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text
                    variant="body"
                    color={on ? 'gold' : 'ink'}
                    style={{ fontWeight: on ? '600' : '400' }}
                  >
                    {o.label}
                  </Text>
                  <Text variant="caption" color="inkSecondary">
                    {o.note}
                  </Text>
                </View>
                {on ? <Icon name="check" size={18} color="gold" /> : null}
                {o.key === 'manual' ? (
                  <Icon name="forward" size={14} color="rule" />
                ) : null}
              </Pressable>
            </View>
          )
        })}
        <Rule />
      </View>
    </ScrollView>
  )
}
