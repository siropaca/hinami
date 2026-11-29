import { Pressable, ScrollView, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { GlassIconButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Thumb } from '../../components/Photo'
import { Text } from '../../components/Text'
import { useTheme } from '../../theme/theme'
import type { PickerVM } from './types'

/** Props of PickerScreen. */
export interface PickerScreenProps {
  readonly vm: PickerVM
  readonly onToggle?: (key: string) => void
  readonly onDone?: () => void
  readonly onClose?: () => void
}

/**
 * A stand-in for the OS photo picker (the layout is the OS's, not HINAMI's): the library by day,
 * several can be chosen, 追加 finishes. Photos already kept in HINAMI are left out so nothing is
 * recorded twice; production needs PhotoKit with the person's chosen photos for that, since the
 * system picker (PHPicker) cannot hide photos.
 */
export function PickerScreen({
  vm,
  onToggle,
  onDone,
  onClose,
}: PickerScreenProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const gap = 2
  const size = Math.floor((frame.width - gap * 2) / 3)
  const count = vm.selectedCount
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 16,
          paddingBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <GlassIconButton icon="close" label="キャンセル" onPress={onClose} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="subhead" style={{ fontWeight: '600' }}>
            写真
          </Text>
          <Text variant="caption2" color="inkSecondary">
            {count > 0 ? `${count} 枚を選択中` : '残す写真を選んでください'}
          </Text>
        </View>
        <Glass interactive style={{ borderRadius: 22, minWidth: 44 }}>
          <Pressable
            onPress={onDone}
            disabled={count === 0}
            accessibilityRole="button"
            accessibilityLabel="追加"
            accessibilityState={{ disabled: count === 0 }}
            style={{
              height: 44,
              paddingHorizontal: 16,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: count === 0 ? 0.35 : 1,
            }}
          >
            <Text variant="subhead" color="gold" style={{ fontWeight: '600' }}>
              追加
            </Text>
          </Pressable>
        </Glass>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {vm.sections.map((sec) => (
          <View key={sec.title}>
            <Text
              variant="footnote"
              style={{
                fontWeight: '600',
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: 8,
              }}
            >
              {sec.title}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
              {sec.photos.map((p) => (
                <Pressable
                  key={p.key}
                  onPress={() => onToggle?.(p.key)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: p.order !== undefined }}
                  accessibilityLabel={`写真、${sec.title}`}
                >
                  <View style={{ opacity: p.order ? 0.78 : 1 }}>
                    <Thumb photo={p.photo} size={size} />
                  </View>
                  <View
                    style={{
                      position: 'absolute',
                      right: 6,
                      bottom: 6,
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      borderWidth: 1.5,
                      borderColor: '#FFFFFF',
                      backgroundColor: p.order
                        ? colors.gold
                        : 'rgba(0,0,0,0.18)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {p.order ? (
                      <Text
                        variant="caption2"
                        color="onGold"
                        allowFontScaling={false}
                        style={{ fontWeight: '700' }}
                      >
                        {String(p.order)}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  )
}
