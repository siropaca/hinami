import { radius } from '@hinami/design'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { FadeIn, PressableScale } from '../../components/Motion'
import { OriginalPhoto, Thumb } from '../../components/Photo'
import { Slip } from '../../components/Slip'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import {
  CardBar,
  CardFooter,
  CloseDialog,
  FieldRow,
  Fields,
  GlassPill,
  MemoField,
  NameChip,
} from './parts'
import type { CloseDialogVM, ConfirmVM } from './types'

/** Props of ConfirmScreen. */
export interface ConfirmScreenProps {
  readonly vm: ConfirmVM
  /** Shown when × would throw something away. */
  readonly dialog?: CloseDialogVM
  readonly onClose?: () => void
  readonly onDone?: () => void
  readonly onDiscard?: () => void
  readonly onKeepEditing?: () => void
  readonly onRetake?: () => void
  readonly onNamePhoto?: () => void
  readonly onAlsoIn?: (name: string) => void
  readonly onMeal?: () => void
  readonly onKind?: () => void
  readonly onPlace?: () => void
  readonly onShare?: () => void
  readonly onMemo?: (text: string) => void
  readonly onCandidate?: (name: string) => void
  readonly onPrevious?: (itemId: string) => void
}

/** Size of the name photo slot under the photo. */
const slotSize = 56

/**
 * The empty print slot for the name photo, drawn as a dashed outline like a space in an album
 * waiting for a print, or the name photo itself once it is added.
 * @returns Slot with its label.
 */
function NamePhotoSlot({
  vm,
  onPress,
}: {
  readonly vm: ConfirmVM
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        vm.namePhoto ? '名前を読む写真を撮り直す' : '名前を読む写真を足す'
      }
      accessibilityHint="ラベル、札、包装を撮ると、名前の候補が出ます。品は 1 つのままです"
      style={{ flexDirection: 'row', alignItems: 'center', gap: s('space3') }}
    >
      {vm.namePhoto ? (
        <Thumb photo={vm.namePhoto} size={slotSize} />
      ) : (
        <View
          style={{
            width: slotSize,
            height: slotSize,
            borderRadius: radius.radiusPhoto,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.inkSecondary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="labelScan" size={22} color="inkSecondary" />
        </View>
      )}
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="footnote" color="gold" style={{ fontWeight: '600' }}>
          {vm.namePhoto ? '名前を読む写真' : '名前を読む写真を足す'}
        </Text>
        <Text variant="caption" color="inkSecondary">
          {vm.namePhoto
            ? '2 枚目として付きました。品は 1 つのままです'
            : 'ラベル・札・包装を撮ると、名前の候補が出ます'}
        </Text>
      </View>
    </PressableScale>
  )
}

/**
 * 確認カード: opened only to fix things (撮ったら残る keeps the record without it). The photo as a
 * mounted print, uncut, with 撮り直す on glass; the name photo slot; 一緒に写っているもの; the
 * fields the AI and the location filled in (種類, 場所, シェア) and the memo with the names read
 * from the photos. 完了 (or 残す for a photo from the library) sits at the bottom.
 */
export function ConfirmScreen({
  vm,
  dialog,
  onClose,
  onDone,
  onDiscard,
  onKeepEditing,
  onRetake,
  onNamePhoto,
  onAlsoIn,
  onMeal,
  onKind,
  onPlace,
  onShare,
  onMemo,
  onCandidate,
  onPrevious,
}: ConfirmScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const width = frame.width - 40
  const action = vm.mode === 'picked' ? '残す' : '完了'
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <CardBar
          onClose={onClose}
          center={
            <GlassPill
              label={vm.meal}
              onPress={onMeal}
              a11yHint="新しい食事にするか、前の食事に入れるかを選べます"
            />
          }
        />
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
          <FadeIn>
            <View>
              {vm.photo ? (
                <OriginalPhoto
                  photo={vm.photo}
                  width={width}
                  maxHeight={Math.min(frame.height * 0.36, width)}
                />
              ) : (
                <View style={{ alignItems: 'center' }}>
                  <Slip name={vm.title} size={Math.min(width, 220)} />
                </View>
              )}
              {vm.mode === 'kept' && vm.photo ? (
                <View style={{ position: 'absolute', right: 10, bottom: 10 }}>
                  <Glass interactive style={{ borderRadius: 18 }}>
                    <Pressable
                      onPress={onRetake}
                      accessibilityRole="button"
                      accessibilityLabel="撮り直す"
                      style={{
                        minHeight: 36,
                        paddingHorizontal: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Icon name="camera" size={15} color="ink" />
                      <Text
                        variant="caption"
                        style={{ fontWeight: '600' }}
                        maxFontSizeMultiplier={1.3}
                      >
                        撮り直す
                      </Text>
                    </Pressable>
                  </Glass>
                </View>
              ) : null}
            </View>
          </FadeIn>
          {vm.when ? (
            <Text
              variant="nameSmall"
              color="inkSecondary"
              align="center"
              style={{ marginTop: s('space2') }}
            >
              {vm.when}
            </Text>
          ) : null}

          <FadeIn index={1} style={{ marginTop: s('space5') }}>
            <Fields>
              <FieldRow label="種類" field={vm.kind} onPress={onKind} large />
              <FieldRow label="場所" field={vm.place} onPress={onPlace} />
              {vm.share ? (
                <FieldRow label="シェア" field={vm.share} onPress={onShare} />
              ) : null}
            </Fields>
          </FadeIn>

          {vm.previous ? (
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
          ) : null}

          {vm.alsoIn.length > 0 ? (
            <FadeIn
              index={2}
              style={{ marginTop: s('space6'), gap: s('space2') }}
            >
              <Text variant="footnote" color="inkSecondary">
                一緒に写っているもの
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: s('space2'),
                }}
              >
                {vm.alsoIn.map((a) => (
                  <NameChip
                    key={a.name}
                    name={a.name}
                    done={a.added}
                    doneLabel="品にしました"
                    a11yLabel={
                      a.added
                        ? `${a.name}、品にしました`
                        : `${a.name}を品にする`
                    }
                    onPress={() => onAlsoIn?.(a.name)}
                  />
                ))}
              </View>
              <Text variant="caption" color="inkSecondary">
                押すと、同じ写真を分け合う品になります
              </Text>
            </FadeIn>
          ) : null}

          <FadeIn
            index={3}
            style={{ marginTop: s('space6'), gap: s('space2') }}
          >
            <Text variant="footnote" color="inkSecondary">
              メモ (任意)
            </Text>
            <MemoField
              value={vm.memo}
              onChangeText={onMemo}
              placeholder="名前や、覚えておきたいこと"
            />
            {vm.candidates.length > 0 ? (
              <View style={{ gap: s('space2'), marginTop: s('space1') }}>
                <Text variant="caption" color="inkSecondary">
                  写真から読めた名前
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: s('space2'),
                  }}
                >
                  {vm.candidates.map((c) => (
                    <NameChip
                      key={c}
                      name={c}
                      a11yLabel={`${c}をメモに入れる`}
                      onPress={() => onCandidate?.(c)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </FadeIn>
          <FadeIn index={4} style={{ marginTop: s('space5') }}>
            <NamePhotoSlot vm={vm} onPress={onNamePhoto} />
          </FadeIn>
        </ScrollView>
        <CardFooter label={action} onPress={onDone} />
      </KeyboardAvoidingView>
      {dialog ? (
        <CloseDialog vm={dialog} onDiscard={onDiscard} onKeep={onKeepEditing} />
      ) : null}
    </View>
  )
}
