import { line } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ButtonStack,
  GlassIconButton,
  PrimaryButton,
} from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { Thumb } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import { HeadingGroup, Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'

/** Size of the print in the example. */
const printSize = 96

/**
 * The photo just taken, with what reading it would give written beside it the album's way:
 * a note in the margin (a thin ink line at the left) whose lines for 種類 and 名前 are still
 * blank. Nothing is shown as read, since nothing has been sent yet. The AI is not lit up.
 */
export function ReadingExample({ photo }: { readonly photo?: Photo }) {
  const { colors } = useTheme()
  const s = useSpace()
  const stacked = useTextScale() >= 1.3
  const blank = (label: string) => (
    <View style={{ gap: 2 }}>
      <Text variant="caption" color="inkSecondary">
        {label}
      </Text>
      <View style={{ height: s('space4') }} />
      <Rule />
    </View>
  )
  return (
    <View
      accessible
      accessibilityLabel="いま残した写真。送ると、この写真から種類と名前を読み取ります"
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'flex-start' : 'center',
        gap: s('space4'),
      }}
    >
      {photo ? (
        <Thumb photo={photo} size={printSize} />
      ) : (
        <PhotoCorners size={printSize} />
      )}
      <View
        style={{
          flex: stacked ? undefined : 1,
          alignSelf: stacked ? 'stretch' : undefined,
          borderLeftWidth: line.noteRule,
          borderLeftColor: colors.ink,
          paddingLeft: s('space3'),
          gap: s('space3'),
        }}
      >
        <Text variant="footnote" color="inkSecondary">
          写真から読み取るもの
        </Text>
        {blank('種類')}
        {blank('名前')}
      </View>
    </View>
  )
}

/** What the user agrees to by continuing: a short heading and what it means. */
const agreements = [
  {
    title: '写真を AI に送って、種類と名前を読み取ります',
    note: '送る前に、写真の位置の情報は消します。送った写真が、AI の会社の学習に使われることはありません。',
  },
  {
    title: '直した種類は、判定を良くするのにも使います',
    note: '直していただいた種類とその写真を、HINAMI の判定を良くするのに使います。顔と位置は外し、メモや友だちとのやりとりは使いません。',
  },
] as const

/** Props of ConsentScreen. */
export interface ConsentScreenProps {
  /** 続ける: agrees to both (sending photos to the AI, and using corrections to improve). */
  readonly onAgree?: () => void
  /** 送らずに続ける: neither; kinds and names are typed in by hand. */
  readonly onDecline?: () => void
  /** Close without deciding: the record stays with its kind later, and this is asked again. */
  readonly onClose?: () => void
  /** The photo just taken (the first record), shown as the example. */
  readonly photo?: Photo
}

/**
 * 写真を AI に送る同意, as a sheet right after the first record is kept (nothing is asked
 * before the first camera: the first shot is kept on the device with its kind left for later).
 * The photo just taken is the example. What happens is written as two plain lines, and
 * continuing agrees to both, as the welcome page does for the terms; the other way, without
 * sending, stays one tap away (data.md 「運営が使うとき」).
 */
export function ConsentScreen({
  onAgree,
  onDecline,
  onClose,
  photo,
}: ConsentScreenProps) {
  const s = useSpace()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: s('space3'),
        paddingBottom: insets.bottom + s('space6'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: s('space3'),
        }}
      >
        <View style={{ flex: 1, gap: s('space2'), paddingTop: 6 }}>
          <HeadingGroup>
            <Text variant="title" accessibilityRole="header">
              写真から、種類と名前を読み取れます
            </Text>
            <Text variant="footnote" color="inkSecondary">
              いま残した写真は、種類を「あとで」にしたまま、この端末に残しています。
            </Text>
          </HeadingGroup>
        </View>
        {onClose ? (
          <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
        ) : null}
      </View>
      <FadeIn once="consent-example" style={{ marginTop: s('space6') }}>
        <ReadingExample photo={photo} />
      </FadeIn>
      <View style={{ marginTop: s('space4') }}>
        {agreements.map((a, i) => (
          <View key={a.title}>
            {i > 0 ? <Rule /> : null}
            <View style={{ paddingVertical: s('space4'), gap: s('space1') }}>
              <Text variant="name">{a.title}</Text>
              <Text variant="footnote" color="inkSecondary">
                {a.note}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <View style={{ marginTop: s('space6'), gap: s('space3') }}>
        <ButtonStack secondary="送らずに続ける" onSecondary={onDecline}>
          <PrimaryButton label="続ける" onPress={onAgree} />
        </ButtonStack>
        <Text variant="caption" color="inkSecondary" align="center">
          続けると、この 2
          つに同意したことになります。どちらも、あとから設定で止められます。
        </Text>
      </View>
    </ScrollView>
  )
}
