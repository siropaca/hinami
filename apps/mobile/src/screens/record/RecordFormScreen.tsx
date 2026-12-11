import { emWidth, screenMargin } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { TextLink } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { OriginalPhoto, Thumb } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import { PreviousLine } from '../../components/PreviousLine'
import { Slip } from '../../components/Slip'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { CardBar, CardFooter, FieldRow, Fields, JoinPill } from './parts'
import { AnswerPage, PhotoPage } from './SpreadPages'
import type { RecordFormVM } from './types'

/** Props of RecordFormScreen. */
export interface RecordFormScreenProps {
  readonly vm: RecordFormVM
  readonly onName?: (name: string) => void
  readonly onKind?: () => void
  readonly onPlace?: () => void
  readonly onTime?: () => void
  readonly onPrevious?: (itemId: string) => void
  /** 選び直す under the photo: back to the picker (only with a photo). */
  readonly onPickAgain?: () => void
  readonly onKeep?: () => void
  readonly onClose?: () => void
  /** Open the keyboard at once (写真なしで記録; off in the gallery). */
  readonly autoFocus?: boolean
}

/** Size of the photo, or of the slip in its place. */
const slotSize = 104

/**
 * What stands left of the name: the photo picked, with 選び直す under it; else the slip as it will
 * stand in 日々, written while the name is typed. Before anything is typed its place waits the way
 * an album keeps an empty place: four photo corners and the symbol faintly between them. The
 * slip is never named on screen: the name filling the frame says what it is.
 * @returns Photo, slip or slot.
 */
function Slot({
  vm,
  onPickAgain,
}: {
  readonly vm: RecordFormVM
  readonly onPickAgain?: () => void
}) {
  const s = useSpace()
  if (vm.photo)
    return (
      <View style={{ alignItems: 'center', gap: s('space1') }}>
        <Thumb photo={vm.photo} size={slotSize} />
        <TextLink onPress={onPickAgain} style={{ minHeight: 28 }}>
          選び直す
        </TextLink>
      </View>
    )
  return (
    <View importantForAccessibility="no-hide-descendants">
      {vm.slipName ? (
        <Slip name={vm.slipName} size={slotSize} group={vm.kindGroup} />
      ) : (
        <PhotoCorners size={slotSize} />
      )}
    </View>
  )
}

/**
 * The name field: a mincho line ruled in ink, as tall as its lines, with the examples under it.
 * @returns Field.
 */
function NameField({
  vm,
  width,
  onName,
  autoFocus,
}: {
  readonly vm: RecordFormVM
  /** Width of the field, to size it to its lines. */
  readonly width: number
  readonly onName?: (name: string) => void
  readonly autoFocus?: boolean
}) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const nameSize = 20 * scale
  const nameLines = Math.min(
    4,
    Math.max(1, Math.ceil((emWidth(vm.name) * nameSize) / (width - 4))),
  )
  return (
    <View style={{ gap: s(2) }}>
      <Text variant="footnote" color="inkSecondary">
        名前
      </Text>
      <TextInput
        value={vm.name}
        onChangeText={onName}
        autoFocus={autoFocus}
        placeholder="何を口にしましたか？"
        placeholderTextColor={colors.inkPlaceholder}
        accessibilityLabel="名前"
        accessibilityHint={
          vm.photo ? undefined : '名前を入力すると、種類を推定します'
        }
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
          // The field is sized to its lines and never scrolls: no scroll bar on the web.
          overflow: 'hidden',
        }}
      />
      <Text variant="caption" color="inkSecondary">
        例: だし巻き、本日のブレンド、而今 純米吟醸
      </Text>
    </View>
  )
}

/**
 * The fields under the name (種類, 場所, 時刻) and 前にも when the name was kept before.
 * @returns Fields.
 */
function FormFields({
  vm,
  onKind,
  onPlace,
  onTime,
  onPrevious,
}: RecordFormScreenProps) {
  const s = useSpace()
  return (
    <>
      <FadeIn index={1} style={{ marginTop: s('space6') }}>
        <Fields>
          <FieldRow label="種類" field={vm.kind} onPress={onKind} large />
          <FieldRow label="場所" field={vm.place} onPress={onPlace} />
          <FieldRow label="時刻" field={vm.time} onPress={onTime} />
        </Fields>
      </FadeIn>

      {vm.previous ? (
        <FadeIn style={{ marginTop: s('space2') }}>
          <PreviousLine
            text={vm.previous.text}
            onPress={() => vm.previous && onPrevious?.(vm.previous.itemId)}
          />
        </FadeIn>
      ) : null}
    </>
  )
}

/**
 * The form's one action: 保存, with what is missing said above it until it can be saved.
 * @returns Footer.
 */
function KeepFooter({
  vm,
  onKeep,
}: {
  readonly vm: RecordFormVM
  readonly onKeep?: () => void
}) {
  return (
    <CardFooter
      label="保存"
      onPress={onKeep}
      disabled={!vm.canKeep}
      note={
        vm.canKeep
          ? undefined
          : '名前か種類を入れると、保存できるようになります'
      }
    />
  )
}

/**
 * The record form, where 写真を選択 (one photo) and 写真なしで記録 both land. It starts with what
 * is recorded, with no heading: the photo picked (選び直す under it) or, without one, the slip
 * written as the name is typed. With a photo, the kind comes from the photo, the place from where
 * it was taken and the time is when it was taken; the photo alone can be saved. Without one (forgot,
 * a dark bar, a counter, a dinner where a camera would be awkward), a name or a kind is enough;
 * the kind is guessed from the name, and place and time come from now and can be chosen again
 * after getting home.
 */
export function RecordFormScreen(props: RecordFormScreenProps) {
  const { vm, onName, onKeep, onClose, onPickAgain, autoFocus } = props
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const stack = scale >= 1.3
  const frame = useSafeAreaFrame()
  const fieldWidth = frame.width - 40 - (stack ? 0 : slotSize + 16)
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
          <FadeIn
            style={{
              flexDirection: stack ? 'column' : 'row',
              alignItems: stack ? 'flex-start' : 'center',
              gap: s('space4'),
            }}
          >
            <Slot vm={vm} onPickAgain={onPickAgain} />
            <View
              style={{
                flex: stack ? undefined : 1,
                alignSelf: 'stretch',
              }}
            >
              <NameField
                vm={vm}
                width={fieldWidth}
                onName={onName}
                autoFocus={autoFocus}
              />
            </View>
          </FadeIn>

          <FormFields {...props} />
        </ScrollView>
        <KeepFooter vm={vm} onKeep={onKeep} />
      </KeyboardAvoidingView>
    </View>
  )
}

/** Largest size of the photo or the slip on the left page of the spread. */
const spreadSlotMax = 280

/**
 * The record form across a spread (iPhone Duo, open like a book; direction.md "全面を覆う画面"):
 * on the left page the photo picked, or the name set in its place as large as a print (photo
 * corners waiting before a name is typed), with the meal it joins; on the right page the name
 * field, the fields and 保存 at its bottom, × at its top right. Nothing lies on the fold.
 * @returns Spread.
 */
export function RecordFormSpread(props: RecordFormScreenProps) {
  const { vm, onName, onKeep, onClose, onPickAgain, autoFocus } = props
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Spread
        left={<RecordFormPhotoPage vm={vm} onPickAgain={onPickAgain} />}
        right={
          <AnswerPage
            onClose={onClose}
            footer={<KeepFooter vm={vm} onKeep={onKeep} />}
          >
            <SpreadNameField vm={vm} onName={onName} autoFocus={autoFocus} />
            <FormFields {...props} />
          </AnswerPage>
        }
      />
    </View>
  )
}

/**
 * The left page of the form's spread: the meal the item joins, and the photo picked or the name
 * in the photo's place. It stays when a sheet opened from the form is laid on the right page.
 * @returns Page.
 */
export function RecordFormPhotoPage({
  vm,
  onPickAgain,
}: {
  readonly vm: RecordFormVM
  readonly onPickAgain?: () => void
}) {
  const s = useSpace()
  return (
    <PhotoPage>
      <JoinLine vm={vm} />
      <View style={{ marginTop: s('space6'), alignItems: 'center' }}>
        {vm.photo ? (
          <SpreadPhoto photo={vm.photo} onPickAgain={onPickAgain} />
        ) : (
          <SpreadSlip name={vm.slipName} group={vm.kindGroup} />
        )}
      </View>
    </PhotoPage>
  )
}

/**
 * Which meal the item joins, written on the left page above the photo (いまの食事 · 喫茶 ゆげ).
 * @returns Line.
 */
function JoinLine({ vm }: { readonly vm: RecordFormVM }) {
  const s = useSpace()
  return (
    <View style={{ gap: s(2) }}>
      <Text variant="caption" color="inkSecondary">
        {vm.join.label}
      </Text>
      {vm.join.title ? (
        <Text variant="name" numberOfLines={2}>
          {vm.join.title}
        </Text>
      ) : null}
    </View>
  )
}

/**
 * The photo picked on the left page, in the ratio it was taken, with 選び直す under it.
 * @returns Photo.
 */
function SpreadPhoto({
  photo,
  onPickAgain,
}: {
  readonly photo: Photo
  readonly onPickAgain?: () => void
}) {
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const width = frame.width - screenMargin * 2
  return (
    <View style={{ alignItems: 'center', gap: s('space2') }}>
      <OriginalPhoto
        photo={photo}
        width={width}
        maxHeight={Math.max(width * 0.5, frame.height * 0.6)}
      />
      <TextLink onPress={onPickAgain} style={{ minHeight: 28 }}>
        選び直す
      </TextLink>
    </View>
  )
}

/**
 * The name in the photo's place on the left page, at a print's size: the empty place (corners
 * and the faint symbol) until a name is typed.
 * @returns Slip or slot.
 */
function SpreadSlip({
  name,
  group,
}: {
  readonly name: string
  readonly group?: string
}) {
  const frame = useSafeAreaFrame()
  const size = Math.min(spreadSlotMax, frame.width - screenMargin * 2)
  return (
    <View importantForAccessibility="no-hide-descendants">
      {name ? (
        <Slip name={name} size={size} group={group} />
      ) : (
        <PhotoCorners size={size} />
      )}
    </View>
  )
}

/**
 * The name field across the right page of the spread.
 * @returns Field.
 */
function SpreadNameField({
  vm,
  onName,
  autoFocus,
}: {
  readonly vm: RecordFormVM
  readonly onName?: (name: string) => void
  readonly autoFocus?: boolean
}) {
  const frame = useSafeAreaFrame()
  return (
    <NameField
      vm={vm}
      width={frame.width - screenMargin * 2}
      onName={onName}
      autoFocus={autoFocus}
    />
  )
}
