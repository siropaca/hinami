import { emWidth, screenMargin } from '@hinami/design'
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
import { PhotoCorners } from '../../components/PhotoCorners'
import { Slip } from '../../components/Slip'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { CardBar, CardFooter, FieldRow, Fields, JoinPill } from './parts'
import { AnswerPage, PhotoPage } from './SpreadPages'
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
 * its place waits the way an album keeps an empty place: four photo corners and the symbol
 * faintly between them. The slip is never named on screen: the name filling the frame says what it is.
 * @returns Slip or slot.
 */
function SlipPreview({
  name,
  group,
}: {
  readonly name: string
  readonly group?: string
}) {
  if (name)
    return (
      <View importantForAccessibility="no-hide-descendants">
        <Slip name={name} size={slipSize} group={group} />
      </View>
    )
  return (
    <View importantForAccessibility="no-hide-descendants">
      <PhotoCorners size={slipSize} />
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
  readonly vm: NoPhotoVM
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
        accessibilityHint="名前を入力すると、種類を推定します"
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
 * The heading of the card: what it is for, and that a name or a kind is enough.
 * @returns Heading.
 */
function NoPhotoHeading() {
  const s = useSpace()
  return (
    <>
      <Text variant="title" accessibilityRole="header">
        写真なしで残す
      </Text>
      <Text variant="footnote" color="inkSecondary" style={{ marginTop: s(2) }}>
        名前か種類のどちらかで残せます。写真の代わりに、名前が並びます。
      </Text>
    </>
  )
}

/**
 * The fields under the name (種類, 場所, 時刻) and 前にも when the name was kept before.
 * @returns Fields.
 */
function NoPhotoFields({
  vm,
  onKind,
  onPlace,
  onTime,
  onPrevious,
}: NoPhotoScreenProps) {
  const { colors } = useTheme()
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
    </>
  )
}

/**
 * The card's one action: 残す, with what is missing said above it until it can be kept.
 * @returns Footer.
 */
function KeepFooter({
  vm,
  onKeep,
}: {
  readonly vm: NoPhotoVM
  readonly onKeep?: () => void
}) {
  return (
    <CardFooter
      label="残す"
      onPress={onKeep}
      disabled={!vm.canKeep}
      note={
        vm.canKeep ? undefined : '名前か種類を入れると、残せるようになります'
      }
    />
  )
}

/**
 * 写真なしで残す: for the bites that were not photographed (forgot, a dark bar, a counter, a
 * dinner where a camera would be awkward). Either a name or a kind is enough. The slip that will
 * stand in for the photo is written as the name is typed; the kind is guessed from the name;
 * place and time come from now, and can be chosen again after getting home.
 */
export function NoPhotoScreen(props: NoPhotoScreenProps) {
  const { vm, onName, onKeep, onClose, autoFocus } = props
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const stack = scale >= 1.3
  const frame = useSafeAreaFrame()
  const fieldWidth = frame.width - 40 - (stack ? 0 : slipSize + 16)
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
          <NoPhotoHeading />

          <FadeIn
            style={{
              marginTop: s('space6'),
              flexDirection: stack ? 'column' : 'row',
              alignItems: stack ? 'flex-start' : 'center',
              gap: s('space4'),
            }}
          >
            <SlipPreview name={vm.slipName} group={vm.kindGroup} />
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

          <NoPhotoFields {...props} />
        </ScrollView>
        <KeepFooter vm={vm} onKeep={onKeep} />
      </KeyboardAvoidingView>
    </View>
  )
}

/** Largest size of the slip on the left page of the spread. */
const spreadSlipMax = 280

/**
 * 写真なしで残す across a spread (iPhone Duo, open like a book; direction.md "全面を覆う画面"):
 * on the left page, where the photo would be, the name set in its place as large as a print
 * (photo corners waiting before a name is typed), with the meal it joins; on the right page the
 * heading, the name field, the fields and 残す at its bottom, × at its top right. Nothing lies on
 * the fold.
 * @returns Spread.
 */
export function NoPhotoSpread(props: NoPhotoScreenProps) {
  const { vm, onName, onKeep, onClose, autoFocus } = props
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Spread
        left={<NoPhotoSlipPage vm={vm} />}
        right={
          <AnswerPage
            onClose={onClose}
            footer={<KeepFooter vm={vm} onKeep={onKeep} />}
          >
            <NoPhotoHeading />
            <View style={{ marginTop: s('space6') }}>
              <SpreadNameField vm={vm} onName={onName} autoFocus={autoFocus} />
            </View>
            <NoPhotoFields {...props} />
          </AnswerPage>
        }
      />
    </View>
  )
}

/**
 * The left page of the no-photo spread: the meal the item joins, and the name in the photo's
 * place. It stays when a sheet opened from the card is laid on the right page.
 * @returns Page.
 */
export function NoPhotoSlipPage({ vm }: { readonly vm: NoPhotoVM }) {
  const s = useSpace()
  return (
    <PhotoPage>
      <JoinLine vm={vm} />
      <View style={{ marginTop: s('space6'), alignItems: 'center' }}>
        <SpreadSlip name={vm.slipName} group={vm.kindGroup} />
      </View>
    </PhotoPage>
  )
}

/**
 * Which meal the item joins, written on the left page above the name (いまの食事 · 喫茶 ゆげ).
 * @returns Line.
 */
function JoinLine({ vm }: { readonly vm: NoPhotoVM }) {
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
  const size = Math.min(spreadSlipMax, frame.width - screenMargin * 2)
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
  readonly vm: NoPhotoVM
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
