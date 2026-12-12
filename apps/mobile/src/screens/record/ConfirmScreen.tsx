import { screenMargin } from '@hinami/design'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { TextLink } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { useSideBand } from '../../components/PhoneFrame'
import { OriginalPhoto } from '../../components/Photo'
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
  /** The photo pressed: it opens large, as on 食事の詳細. */
  readonly onPhoto?: () => void
  readonly onAlsoIn?: (name: string) => void
  readonly onMeal?: () => void
  readonly onKind?: () => void
  readonly onPlace?: () => void
  readonly onTime?: () => void
  readonly onShare?: () => void
  readonly onMemo?: (text: string) => void
  readonly onPrevious?: (itemId: string) => void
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
 * and under it, like a caption, the photo's date with 撮り直す beside it. Pressing the photo opens
 * it large, as on 食事の詳細, with the zoom mark at its bottom right to say so.
 * @returns Photo with its caption.
 */
function ConfirmPhoto({
  vm,
  width,
  maxHeight,
  onRetake,
  onPhoto,
}: {
  readonly vm: ConfirmVM
  readonly width: number
  readonly maxHeight: number
  readonly onRetake?: () => void
  readonly onPhoto?: () => void
}) {
  const s = useSpace()
  const retake = vm.photo !== undefined
  return (
    <View>
      <FadeIn once={`confirm-photo-${vm.title}`}>
        {vm.photo ? (
          <Pressable
            onPress={onPhoto}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${vm.title}の写真`}
            accessibilityHint="写真を大きく表示します"
          >
            <OriginalPhoto
              photo={vm.photo}
              width={width}
              maxHeight={maxHeight}
              zoomable
            />
          </Pressable>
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
            // The same space as under an item's photo on 食事の詳細 (2026-12-12, the maker: the
            // date and 撮り直す sat too close to the photo).
            marginTop: s('space3'),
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
 * What is answered on the card: the fields (種類, 場所, 時刻 on a kept item, 見せ方), 前にも,
 * 一緒に写っているもの, and 名前 · メモ.
 * @returns The answers.
 */
export function ConfirmAnswers({
  vm,
  onAlsoIn,
  onKind,
  onPlace,
  onTime,
  onShare,
  onMemo,
  onPrevious,
}: ConfirmScreenProps) {
  const s = useSpace()
  return (
    <>
      <Fields>
        <FieldRow label="種類" field={vm.kind} onPress={onKind} large />
        <FieldRow label="場所" field={vm.place} onPress={onPlace} />
        {vm.time ? (
          <FieldRow label="時刻" field={vm.time} onPress={onTime} />
        ) : null}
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
 * 確認カード (the confirm card): opened only to fix things (保存 on the preview makes the record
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
    onPhoto,
    onMeal,
  } = props
  const { colors } = useTheme()
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const width = frame.width - 40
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
            onPhoto={onPhoto}
          />
          <View style={{ marginTop: s('space4') }}>
            <ConfirmAnswers {...props} />
          </View>
        </ScrollView>
        <CardFooter label="完了" onPress={onDone} />
      </KeyboardAvoidingView>
      {dialog ? (
        <CloseDialog vm={dialog} onDiscard={onDiscard} onKeep={onKeepEditing} />
      ) : null}
    </View>
  )
}

/**
 * Room under the photo on the left page of the spread: the space over the caption (space3), the
 * date with 撮り直す beside it, and the page's bottom margin.
 */
const photoCaptionRoom = 68

/**
 * 確認カード across a spread (iPhone Duo, open like a book; direction.md "全面を覆う画面"):
 * what is shown on the left page, what is answered on the right. The left page holds the photo,
 * as large as the page allows, with its date under it; the right page holds the meal's pill and × at its top, the fields and 名前 · メモ, and 完了 (保存) at its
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
    onPhoto,
    onMeal,
  } = props
  const { colors } = useTheme()
  const band = useSideBand()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Spread
        left={
          <ConfirmPhotoPage vm={vm} onRetake={onRetake} onPhoto={onPhoto} />
        }
        right={
          <AnswerPage
            bar={<ConfirmBar vm={vm} onMeal={onMeal} closable={false} />}
            onClose={onClose}
            footer={<CardFooter label="完了" onPress={onDone} />}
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
 * The left page of the confirm spread: the photo fitted to the page, and its date. It stays when
 * a sheet opened from the card is laid on the right page.
 * @returns Page.
 */
export function ConfirmPhotoPage({
  vm,
  onRetake,
  onPhoto,
}: {
  readonly vm: ConfirmVM
  readonly onRetake?: () => void
  readonly onPhoto?: () => void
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
        onPhoto={onPhoto}
      />
    </PhotoPage>
  )
}
