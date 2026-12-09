import { radius } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import { Pressable, TextInput, View } from 'react-native'
import { PrimaryButton, SecondaryButton } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { FadeIn, PressableScale } from '../../components/Motion'
import { Thumb } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { SettingRow, SettingsGroup, SettingsPage } from './parts'
import type { ContactVM } from './types'

/** Props of ContactScreen. */
export interface ContactScreenProps {
  readonly vm: ContactVM
  /** The words typed so far. */
  readonly text: string
  readonly onChangeText?: (text: string) => void
  /** Images added so far, in the order they were chosen. */
  readonly images?: readonly Photo[]
  /** Opens the OS photo picker (no access to the library is asked for). */
  readonly onAddImage?: () => void
  readonly onRemoveImage?: (index: number) => void
  readonly onSend?: () => void
  /** Sent: the page thanks and says when the answer comes. */
  readonly sent?: boolean
  readonly onBack?: () => void
}

/** Size of an added image and of the empty place beside them, so both line up. */
const imageSize = 64

/**
 * The images under the box: each added one with a × to take it off, then the place to add
 * another, kept the way the confirm card keeps the name photo (photo corners and a gold link).
 * Once the limit is reached the place stays, dimmed, and says how to choose another.
 * @returns Images and the place to add one.
 */
function Attachments({
  images,
  limit,
  onAdd,
  onRemove,
}: {
  readonly images: readonly Photo[]
  readonly limit: number
  readonly onAdd?: () => void
  readonly onRemove?: (index: number) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const full = images.length >= limit
  return (
    <View style={{ gap: s('space4') }}>
      {images.length > 0 ? (
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s('space4') }}
        >
          {images.map((p, i) => (
            <View key={p.id}>
              <View accessible accessibilityLabel={`添えた画像、${i + 1}枚目`}>
                <Thumb photo={p} size={imageSize} />
              </View>
              <Pressable
                onPress={() => onRemove?.(i)}
                accessibilityRole="button"
                accessibilityLabel={`${i + 1}枚目の画像を外す`}
                hitSlop={10}
                style={{
                  position: 'absolute',
                  top: -8,
                  right: -8,
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: colors.ink,
                  borderWidth: 2,
                  borderColor: colors.paper,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="close" size={11} color="paper" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <PressableScale
        onPress={onAdd}
        disabled={full}
        accessibilityRole="button"
        accessibilityLabel="画像を添える"
        accessibilityState={{ disabled: full }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space3'),
          opacity: full ? 0.4 : 1,
        }}
      >
        <PhotoCorners size={imageSize}>
          <Icon name="plus" size={20} color="inkSecondary" />
        </PhotoCorners>
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="footnote" color="gold" style={{ fontWeight: '500' }}>
            画像を添える
          </Text>
          <Text variant="caption" color="inkSecondary">
            {full
              ? `${limit}枚まで添えられます。外すと、ほかの画像を選べます。`
              : `画面のスクリーンショットや写真があると、伝わりやすくなります。${limit}枚まで添えられます。`}
          </Text>
        </View>
      </PressableScale>
    </View>
  )
}

/**
 * お問い合わせ (設定 → HINAMI について): one box for anything, a problem, a wish or a question,
 * with no kind to choose first, so writing is the only step. Where the answer goes and what is
 * sent along are written under it, so nothing leaves unseen. Images (a screenshot of the
 * problem, the photo that was misread) can be added from the OS picker. Where it is sent (a
 * form on the server or a mail service) is decided in the technical phase.
 */
export function ContactScreen({
  vm,
  text,
  onChangeText,
  images = [],
  onAddImage,
  onRemoveImage,
  onSend,
  sent,
  onBack,
}: ContactScreenProps) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  if (sent)
    return (
      <SettingsPage title="お問い合わせ" onBack={onBack}>
        <FadeIn style={{ gap: s('space6') }}>
          <View style={{ gap: s('space2') }}>
            <Text variant="name" accessibilityRole="header">
              お問い合わせを受け付けました
            </Text>
            <Text variant="subhead" color="inkSecondary">
              {`送っていただき、ありがとうございます。内容を確かめて、${vm.replyTo} にお返事します。数日かかることがあります。`}
            </Text>
          </View>
          <SecondaryButton label="設定に戻る" onPress={onBack} />
        </FadeIn>
      </SettingsPage>
    )
  return (
    <SettingsPage
      title="お問い合わせ"
      lead="不具合やご意見、わからないことなど、なんでもお送りください。"
      onBack={onBack}
    >
      <TextInput
        multiline
        value={text}
        onChangeText={onChangeText}
        placeholder="お問い合わせの内容"
        placeholderTextColor={colors.inkPlaceholder}
        accessibilityLabel="お問い合わせの内容"
        style={{
          ...fontOf('sans', platform),
          fontSize: 15 * scale,
          lineHeight: 22 * scale,
          minHeight: 168,
          textAlignVertical: 'top',
          paddingHorizontal: s('space4'),
          paddingTop: s('space3'),
          paddingBottom: s('space3'),
          borderRadius: radius.radiusField,
          backgroundColor: colors.surface,
          color: colors.ink,
        }}
      />
      <Attachments
        images={images}
        limit={vm.imageLimit}
        onAdd={onAddImage}
        onRemove={onRemoveImage}
      />
      <SettingsGroup
        footnote={`一緒に、アプリのバージョン (${vm.version}) と、iPhone の機種と iOS のバージョンを送ります。不具合を確かめるのに使います。`}
      >
        <SettingRow label="お返事の送り先" value={vm.replyTo} />
      </SettingsGroup>
      <PrimaryButton
        label="送る"
        onPress={onSend}
        disabled={text.trim().length === 0}
      />
    </SettingsPage>
  )
}
