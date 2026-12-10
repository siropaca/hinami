import { screenMargin } from '@hinami/design'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { FadeIn, PressableScale } from '../../components/Motion'
import { useSideBand } from '../../components/PhoneFrame'
import { OriginalPhoto, Thumb } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import { PreviousLine } from '../../components/PreviousLine'
import { Slip } from '../../components/Slip'
import { Spread } from '../../components/Spread'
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
import { AnswerPage, PhotoPage } from './SpreadPages'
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
            ? '2枚目として追加しました。品は1つのままです。'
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
 * The photo as pasted on the page: the print uncut (or the slip for an item without a photo),
 * and under it, like a caption, the photo's date with 撮り直す beside it.
 * @returns Photo with its caption.
 */
function ConfirmPhoto({
  vm,
  width,
  maxHeight,
  onRetake,
}: {
  readonly vm: ConfirmVM
  readonly width: number
  readonly maxHeight: number
  readonly onRetake?: () => void
}) {
  const s = useSpace()
  const retake = vm.mode === 'kept' && vm.photo !== undefined
  return (
    <View>
      <FadeIn once={`confirm-photo-${vm.title}`}>
        {vm.photo ? (
          <OriginalPhoto photo={vm.photo} width={width} maxHeight={maxHeight} />
        ) : (
          <View style={{ alignItems: 'center' }}>
            <Slip
              name={vm.title}
              size={Math.min(width, 220)}
              group={vm.kindGroup}
            />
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
    </View>
  )
}

/**
 * What is answered on the card: the fields (種類, 場所, 見せ方), 前にも, 一緒に写っているもの,
 * and 名前 · メモ with the names read from the photos.
 * @returns The answers.
 */
export function ConfirmAnswers({
  vm,
  onAlsoIn,
  onKind,
  onPlace,
  onShare,
  onMemo,
  onCandidate,
  onPrevious,
}: ConfirmScreenProps) {
  const s = useSpace()
  return (
    <>
      <Fields>
        <FieldRow label="種類" field={vm.kind} onPress={onKind} large />
        <FieldRow label="場所" field={vm.place} onPress={onPlace} />
        {vm.share ? (
          <FieldRow label="見せ方" field={vm.share} onPress={onShare} />
        ) : null}
      </Fields>

      {vm.previous ? (
        <View style={{ marginTop: s('space2') }}>
          <PreviousLine
            text={vm.previous.text}
            onPress={() => vm.previous && onPrevious?.(vm.previous.itemId)}
          />
        </View>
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
                doneLabel="品に追加しました"
                a11yLabel={
                  a.added
                    ? `${a.name}を品に追加しました`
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
    </>
  )
}

/**
 * The card's top row: the meal it joins as a glass pill (it opens 食事の分け直し), × at the right.
 * @returns Bar.
 */
function ConfirmBar({
  vm,
  onClose,
  onMeal,
  closable,
}: {
  readonly vm: ConfirmVM
  readonly onClose?: () => void
  readonly onMeal?: () => void
  /** Draw ×: off on a spread, whose × is in the side band. */
  readonly closable?: boolean
}) {
  return (
    <CardBar
      onClose={onClose}
      closable={closable}
      center={
        <GlassPill
          label={vm.meal}
          onPress={onMeal}
          a11yHint="この食事のままにするか、新しい食事に分けるかを選べます"
        />
      }
    />
  )
}

/**
 * 残すときの画面 (the confirm card): opened only to fix things (撮ったら残る keeps the record
 * without it). It reads as a photo pasted on an album page: the print uncut, the date under it
 * like a caption, then the fields written as annotations on the ruled lines (no ⌄; the row is
 * pressed to change it), the names as thin paper tags, and 名前 · メモ whose first line, set in
 * mincho, is the item's name. One ink button at the bottom; everything else is a text link.
 */
export function ConfirmScreen(props: ConfirmScreenProps) {
  const {
    vm,
    dialog,
    onClose,
    onDone,
    onDiscard,
    onKeepEditing,
    onRetake,
    onNamePhoto,
    onMeal,
  } = props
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
        <ConfirmBar vm={vm} onClose={onClose} onMeal={onMeal} />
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
          <ConfirmPhoto
            vm={vm}
            width={width}
            maxHeight={Math.min(frame.height * 0.36, width)}
            onRetake={onRetake}
          />
          <View style={{ marginTop: s('space4') }}>
            <ConfirmAnswers {...props} />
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

/** Room under the photo on the left page of the spread: the date and the name photo's place. */
const photoCaptionRoom = 150

/**
 * 残すときの画面 across a spread (iPhone Duo, open like a book; direction.md "全面を覆う画面"):
 * what is shown on the left page, what is answered on the right. The left page holds the photo,
 * as large as the page allows, with its date under it and the place for the name photo; the right
 * page holds the meal's pill and × at its top, the fields and 名前 · メモ, and 完了 (残す) at its
 * bottom, under the right thumb. Nothing lies on the fold. The confirmation before closing is
 * centred on the whole screen.
 * @returns Spread.
 */
export function ConfirmSpread(props: ConfirmScreenProps) {
  const {
    vm,
    dialog,
    onClose,
    onDone,
    onDiscard,
    onKeepEditing,
    onRetake,
    onNamePhoto,
    onMeal,
  } = props
  const { colors } = useTheme()
  const band = useSideBand()
  const action = vm.mode === 'picked' ? '残す' : '完了'
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Spread
        left={
          <ConfirmPhotoPage
            vm={vm}
            onRetake={onRetake}
            onNamePhoto={onNamePhoto}
          />
        }
        right={
          <AnswerPage
            bar={<ConfirmBar vm={vm} onMeal={onMeal} closable={false} />}
            onClose={onClose}
            footer={<CardFooter label={action} onPress={onDone} />}
          >
            <ConfirmAnswers {...props} />
          </AnswerPage>
        }
      />
      {dialog ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            bottom: 0,
            right: -(band?.width ?? 0),
          }}
        >
          <CloseDialog
            vm={dialog}
            onDiscard={onDiscard}
            onKeep={onKeepEditing}
          />
        </View>
      ) : null}
    </View>
  )
}

/**
 * The left page of the confirm spread: the photo fitted to the page, its date, the name photo.
 * It stays when a sheet opened from the card is laid on the right page.
 * @returns Page.
 */
export function ConfirmPhotoPage({
  vm,
  onRetake,
  onNamePhoto,
}: {
  readonly vm: ConfirmVM
  readonly onRetake?: () => void
  readonly onNamePhoto?: () => void
}) {
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const width = frame.width - screenMargin * 2
  const top = insets.top + s('space4')
  const maxHeight = Math.max(
    width * 0.5,
    frame.height - top - insets.bottom - photoCaptionRoom,
  )
  return (
    <PhotoPage>
      <ConfirmPhoto
        vm={vm}
        width={width}
        maxHeight={maxHeight}
        onRetake={onRetake}
      />
      <View style={{ marginTop: s('space5') }}>
        <NamePhotoSlot vm={vm} onPress={onNamePhoto} />
      </View>
    </PhotoPage>
  )
}
