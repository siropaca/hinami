import { emWidth, radius } from '@hinami/design'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { Icon } from '../../components/Icon'
import { FadeIn } from '../../components/Motion'
import { Slip } from '../../components/Slip'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { CardBar, CardFooter, FieldRow, Fields, JoinPill } from './parts'
import type { NoPhotoVM } from './types'

/** Props of NoPhotoScreen. */
export interface NoPhotoScreenProps {
  readonly vm: NoPhotoVM
  readonly onName?: (name: string) => void
  readonly onKind?: () => void
  readonly onPlace?: () => void
  readonly onTime?: () => void
  readonly onPrevious?: (itemId: string) => void
  readonly onKeep?: () => void
  readonly onClose?: () => void
  /** Open the keyboard at once (off in the gallery). */
  readonly autoFocus?: boolean
}

/** Size of the slip preview. */
const slipSize = 104

/**
 * The slip as it will stand in 日々, written while the name is typed. Before anything is typed
 * it is an empty print slot (a dashed outline), waiting like a page of the album.
 * @returns Slip or slot.
 */
function SlipPreview({ name }: { readonly name: string }) {
  const { colors } = useTheme()
  if (name)
    return (
      <View importantForAccessibility="no-hide-descendants">
        <Slip name={name} size={slipSize} />
      </View>
    )
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{
        width: slipSize,
        height: slipSize,
        borderRadius: radius.radiusPhoto,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.inkSecondary,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
      }}
    >
      <Text variant="nameSmall" color="inkSecondary">
        札
      </Text>
    </View>
  )
}

/**
 * 写真なしで残す: for the bites that were not photographed (forgot, a dark bar, a counter, a
 * dinner where a camera would be awkward). Either a name or a kind is enough. The slip that will
 * stand in for the photo is written as the name is typed; the kind is guessed from the name;
 * place and time come from now, and can be chosen again after getting home.
 */
export function NoPhotoScreen({
  vm,
  onName,
  onKind,
  onPlace,
  onTime,
  onPrevious,
  onKeep,
  onClose,
  autoFocus,
}: NoPhotoScreenProps) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const stack = scale >= 1.3
  const frame = useSafeAreaFrame()
  const fieldWidth = frame.width - 40 - (stack ? 0 : slipSize + 16)
  const nameSize = 20 * scale
  const nameLines = Math.min(
    4,
    Math.max(1, Math.ceil((emWidth(vm.name) * nameSize) / (fieldWidth - 4))),
  )
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <CardBar onClose={onClose} center={<JoinPill join={vm.join} />} />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: s('space3'),
            paddingBottom: s('space8'),
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text variant="title" accessibilityRole="header">
            写真なしで残す
          </Text>
          <Text
            variant="footnote"
            color="inkSecondary"
            style={{ marginTop: s(2) }}
          >
            名前か種類のどちらかで残せます。写真の代わりに、名前の札で並びます。
          </Text>

          <FadeIn
            style={{
              marginTop: s('space6'),
              flexDirection: stack ? 'column' : 'row',
              alignItems: stack ? 'flex-start' : 'center',
              gap: s('space4'),
            }}
          >
            <SlipPreview name={vm.slipName} />
            <View
              style={{
                flex: stack ? undefined : 1,
                alignSelf: 'stretch',
                gap: s(2),
              }}
            >
              <Text variant="footnote" color="inkSecondary">
                名前
              </Text>
              <TextInput
                value={vm.name}
                onChangeText={onName}
                autoFocus={autoFocus}
                placeholder="何を口にしましたか"
                placeholderTextColor={colors.inkSecondary}
                accessibilityLabel="名前"
                accessibilityHint="入れると、種類を名前から推します"
                returnKeyType="done"
                multiline
                scrollEnabled={false}
                blurOnSubmit
                style={{
                  ...fontOf('mincho', platform),
                  fontSize: nameSize,
                  lineHeight: 28 * scale,
                  height: nameLines * 28 * scale + 12,
                  color: colors.ink,
                  paddingVertical: 6,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.ink,
                }}
              />
              <Text variant="caption" color="inkSecondary">
                例: だし巻き、本日のブレンド、而今 純米吟醸
              </Text>
            </View>
          </FadeIn>

          <FadeIn index={1} style={{ marginTop: s('space6') }}>
            <Fields>
              <FieldRow label="種類" field={vm.kind} onPress={onKind} large />
              <FieldRow label="場所" field={vm.place} onPress={onPlace} />
              <FieldRow label="時刻" field={vm.time} onPress={onTime} />
            </Fields>
          </FadeIn>

          {vm.previous ? (
            <FadeIn>
              <Pressable
                onPress={() => vm.previous && onPrevious?.(vm.previous.itemId)}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  marginTop: s('space2'),
                  paddingVertical: s('space3'),
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s('space3'),
                  backgroundColor: pressed ? colors.surface : 'transparent',
                })}
              >
                <Icon name="previous" size={20} color="gold" />
                <Text variant="subhead" style={{ flex: 1 }}>
                  {vm.previous.text}
                </Text>
                <Icon name="forward" size={13} color="inkSecondary" />
              </Pressable>
            </FadeIn>
          ) : null}
        </ScrollView>
        <CardFooter
          label="残す"
          onPress={onKeep}
          disabled={!vm.canKeep}
          note={
            vm.canKeep
              ? undefined
              : '名前か種類を入れると、残せるようになります'
          }
        />
      </KeyboardAvoidingView>
    </View>
  )
}
