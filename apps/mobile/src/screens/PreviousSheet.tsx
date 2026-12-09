import { ScrollView, View } from 'react-native'
import { FeelingStamp } from '../components/FeelingStamp'
import { ItemThumb } from '../components/ItemThumb'
import { FadeIn, PressableScale } from '../components/Motion'
import { Rule } from '../components/Screen'
import { SheetHeading } from '../components/SheetParts'
import { Text } from '../components/Text'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
import type { PreviousRecordVM, PreviousSheetVM } from './types'

/** Props of PreviousSheet. */
export interface PreviousSheetProps {
  readonly vm: PreviousSheetVM
  /** Opens 食事の詳細 of that time, at the item. */
  readonly onOpen?: (itemId: string) => void
  readonly onClose?: () => void
}

/**
 * これまでの記録: opened from 前にも (4回目です。前回は…). The name is the title, and every earlier
 * time is a row, newest first: the print, the day, the time and the place, the feeling of that
 * time and its memo. A row opens 食事の詳細 of that time. 前にも used to open only the last time;
 * with every time in one list, how it went each time can be seen before choosing one (作り手の
 * 指摘、2026-12-09).
 */
export function PreviousSheet({ vm, onOpen, onClose }: PreviousSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingHorizontal: s('space5'),
        paddingBottom: s('space10'),
      }}
    >
      <SheetHeading title={vm.title} note={vm.note} onClose={onClose} />
      <Rule style={{ marginTop: s('space4'), marginBottom: s('space2') }} />
      <View>
        {vm.records.map((r, i) => (
          <FadeIn key={r.itemId} index={i}>
            <PreviousRow record={r} onOpen={onOpen} />
          </FadeIn>
        ))}
      </View>
    </ScrollView>
  )
}

/**
 * One earlier time: the print on the left, then the day, the time and the place, and the memo;
 * the feeling of that time as its stamp on the right. At large text sizes the stamp goes under
 * the words, so the words keep the width.
 */
function PreviousRow({
  record,
  onOpen,
}: {
  readonly record: PreviousRecordVM
  readonly onOpen?: (itemId: string) => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  const size = scale >= 1.6 ? 64 : 56
  const stamp = record.feeling ? (
    <FeelingStamp feeling={record.feeling} pressed static />
  ) : null
  return (
    <PressableScale
      onPress={() => onOpen?.(record.itemId)}
      accessibilityRole="button"
      accessibilityLabel={record.a11yLabel}
      accessibilityHint="このときの食事の詳細が開きます"
      scaleTo={0.985}
      style={{
        flexDirection: 'row',
        alignItems: stacked ? 'flex-start' : 'center',
        gap: s('space3'),
        paddingVertical: s('space3'),
      }}
    >
      <ItemThumb t={record.thumb} size={size} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="name">{record.heading}</Text>
        <Text variant="caption" color="inkSecondary">
          {record.note}
        </Text>
        {record.memo ? (
          <Text variant="footnote" numberOfLines={2} style={{ marginTop: 2 }}>
            {record.memo}
          </Text>
        ) : null}
        {stacked && stamp ? (
          <View style={{ alignSelf: 'flex-start', marginTop: s('space2') }}>
            {stamp}
          </View>
        ) : null}
      </View>
      {stacked ? null : stamp}
    </PressableScale>
  )
}
