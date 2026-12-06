import { ScrollView, View } from 'react-native'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { Rule } from '../../components/Screen'
import { SheetHeading } from '../../components/SheetParts'
import { useSpace } from '../../theme/theme'
import { ChoiceRow } from './parts'
import type { SplitSheetVM } from './types'

/** Props of SplitSheet. */
export interface SplitSheetProps {
  readonly onClose?: () => void
  readonly vm: SplitSheetVM
  readonly onChoose?: (id: 'previous' | 'new') => void
}

/**
 * 食事の分け直し: meals are grouped by time and place on their own; this is for the times place
 * cannot tell them apart (breakfast and lunch at home). The previous meal shows its prints, so
 * the choice is made by sight.
 */
export function SplitSheet({ vm, onChoose, onClose }: SplitSheetProps) {
  const s = useSpace()
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingBottom: s('space8'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <SheetHeading
        onClose={onClose}
        title="どの食事に入れますか"
        note="時刻と場所で、自動でまとめています。違うときだけ選んでください。"
      />
      <View style={{ marginTop: s('space4') }}>
        {vm.options.map((o, i) => (
          <FadeIn key={o.id} index={i}>
            <Rule />
            <ChoiceRow
              name={o.title}
              place={o.place}
              note={o.note}
              selected={o.selected}
              disabled={o.disabled}
              onPress={() => onChoose?.(o.id)}
              trailing={
                o.thumbs.length > 0 ? (
                  <View style={{ flexDirection: 'row', gap: 3 }}>
                    {o.thumbs.map((t) => (
                      <ItemThumb key={t.itemId} t={t} size={36} />
                    ))}
                  </View>
                ) : undefined
              }
            />
          </FadeIn>
        ))}
        <Rule />
      </View>
    </ScrollView>
  )
}
