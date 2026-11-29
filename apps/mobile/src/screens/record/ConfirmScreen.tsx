import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { FadeIn, PressableScale } from '../../components/Motion'
import { OriginalPhoto, Thumb } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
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
  NameChip,
  NameMemoField,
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

/** Size of the name photo slot. */
const slotSize = 56

/**
 * The place for the name photo, kept the way an album keeps an empty place: photo corners
 * waiting for a print (or the name photo itself once it is added), with a text link beside it.
 * @returns Slot with its link.
 */
function NamePhotoSlot({
  vm,
  onPress,
}: {
  readonly vm: ConfirmVM
  readonly onPress?: () => void
}) {
  const s = useSpace()
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        vm.namePhoto ? '名前を読む写真を撮り直す' : '名前を読む写真を足す'
      }
      accessibilityHint="ラベル、札、包装を撮ると、名前の候補が出ます。品は1つのままです"
      style={{ flexDirection: 'row', alignItems: 'center', gap: s('space3') }}
    >
      {vm.namePhoto ? (
        <Thumb photo={vm.namePhoto} size={slotSize} />
      ) : (
        <PhotoCorners size={slotSize}>
          <Icon name="labelScan" size={20} color="inkSecondary" />
        </PhotoCorners>
      )}
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="footnote" color="gold" style={{ fontWeight: '500' }}>
          {vm.namePhoto ? '名前を読む写真を撮り直す' : '名前を読む写真を足す'}
        </Text>
        <Text variant="caption" color="inkSecondary">
          {vm.namePhoto
            ? '2枚目として付きました。品は1つのままです。'
            : 'ラベルや札、包装を撮ると、名前の候補が出ます。'}
        </Text>
      </View>
    </PressableScale>
  )
}

/**
 * A small heading over a part of the page (一緒に写っているもの, 名前 · メモ).
 * @returns Label.
 */
function PartLabel({ title }: { readonly title: string }) {
  return (
    <Text variant="caption" color="inkSecondary">
      {title}
    </Text>
  )
}

/**
 * 残すときの画面 (the confirm card): opened only to fix things (撮ったら残る keeps the record
 * without it). It reads as a photo pasted on an album page: the print uncut, the date under it
 * like a caption, then the fields written as annotations on the ruled lines (no ⌄; the row is
 * pressed to change it), the names as thin paper tags, and 名前 · メモ whose first line, set in
 * mincho, is the item's name. One ink button at the bottom; everything else is a text link.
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
  const retake = vm.mode === 'kept' && vm.photo !== undefined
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
              a11yHint="この食事のままにするか、新しい食事に分けるかを選べます"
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
          <FadeIn once={`confirm-photo-${vm.title}`}>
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
          </FadeIn>
          {vm.when || retake ? (
            <View
              style={{
                marginTop: s('space2'),
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                columnGap: s('space4'),
                rowGap: s('space1'),
              }}
            >
              {vm.when ? (
                <Text variant="nameSmall" color="inkSecondary">
                  {vm.when}
                </Text>
              ) : (
                <View />
              )}
              {retake ? (
                <TextLink onPress={onRetake} style={{ minHeight: 28 }}>
                  撮り直す
                </TextLink>
              ) : null}
            </View>
          ) : null}

          <View style={{ marginTop: s('space4') }}>
            <Fields>
              <FieldRow label="種類" field={vm.kind} onPress={onKind} large />
              <FieldRow label="場所" field={vm.place} onPress={onPlace} />
              {vm.share ? (
                <FieldRow label="見せ方" field={vm.share} onPress={onShare} />
              ) : null}
            </Fields>
          </View>

          {vm.previous ? (
            <Pressable
              onPress={() => vm.previous && onPrevious?.(vm.previous.itemId)}
              accessibilityRole="link"
              style={({ pressed }) => ({
                minHeight: 44,
                marginTop: s('space2'),
                paddingVertical: s('space2'),
                flexDirection: 'row',
                alignItems: 'center',
                gap: s('space3'),
                backgroundColor: pressed ? colors.surface : 'transparent',
              })}
            >
              <Icon name="previous" size={18} color="gold" />
              <Text variant="subhead" color="gold" style={{ flex: 1 }}>
                {vm.previous.text}
              </Text>
            </Pressable>
          ) : null}

          {vm.alsoIn.length > 0 ? (
            <View style={{ marginTop: s('space6'), gap: s('space2') }}>
              <PartLabel title="一緒に写っているもの" />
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
                押すと、同じ写真を分け合う品になります。
              </Text>
            </View>
          ) : null}

          <View style={{ marginTop: s('space6'), gap: s('space2') }}>
            <PartLabel title="名前 · メモ" />
            <NameMemoField value={vm.memo} onChangeText={onMemo} />
            <Text variant="caption" color="inkSecondary">
              1行目が、この品の名前になります。
            </Text>
            {vm.candidates.length > 0 ? (
              <View style={{ gap: s('space2'), marginTop: s('space2') }}>
                <PartLabel title="写真から読めた名前" />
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
                      a11yLabel={`${c}を名前に入れる`}
                      onPress={() => onCandidate?.(c)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
          <View style={{ marginTop: s('space6') }}>
            <NamePhotoSlot vm={vm} onPress={onNamePhoto} />
          </View>
        </ScrollView>
        <CardFooter label={action} onPress={onDone} />
      </KeyboardAvoidingView>
      {dialog ? (
        <CloseDialog vm={dialog} onDiscard={onDiscard} onKeep={onKeepEditing} />
      ) : null}
    </View>
  )
}
