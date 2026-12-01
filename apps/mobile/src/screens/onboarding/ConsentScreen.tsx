import { line } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  GlassIconButton,
  PrimaryButton,
  SectionHeading,
} from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { Thumb } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import { HeadingGroup, Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { ChoiceRow } from '../settings/parts'
import type { ConsentAnswers } from './types'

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

/** Props of ConsentScreen. */
export interface ConsentScreenProps {
  readonly answers: ConsentAnswers
  readonly onAnswer?: (answers: ConsentAnswers) => void
  readonly onDone?: () => void
  /** Close without deciding: the record stays with its kind later, and this is asked again. */
  readonly onClose?: () => void
  /** The photo just taken (the first record), shown as the example. */
  readonly photo?: Photo
}

/**
 * 写真を AI に送る同意 and 判定の改善に使うか, as a sheet right after the first record is kept
 * (nothing is asked before the first camera: the first shot is kept on the device with its kind
 * left for later). The photo just taken is the example. Two separate questions, each answered
 * with a check on one of two rows of the same weight, and nothing chosen in advance
 * (data.md 「運営が使うとき」). 続ける waits until both are answered.
 */
export function ConsentScreen({
  answers,
  onAnswer,
  onDone,
  onClose,
  photo,
}: ConsentScreenProps) {
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const done = answers.sendToAI !== undefined && answers.improve !== undefined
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
      <Text
        variant="subhead"
        color="inkSecondary"
        style={{ marginTop: s('space6') }}
      >
        撮った写真を AI
        の会社に送り、写っている種類と名前を読み取ります。送る前に、写真の位置の情報は消します。送った写真が、その会社の
        AI の学習に使われることはありません。
      </Text>
      <View style={{ marginTop: s('space8'), gap: s('space8') }}>
        <View>
          <View style={{ marginBottom: -s('space2') }}>
            <SectionHeading title="写真を AI に送りますか" />
          </View>
          <ChoiceRow
            label="送る"
            note="種類と名前が、自動で入ります。"
            selected={answers.sendToAI === true}
            onPress={() => onAnswer?.({ ...answers, sendToAI: true })}
          />
          <Rule />
          <ChoiceRow
            label="送らない"
            note="種類と名前は、ご自分で入れていただきます。"
            selected={answers.sendToAI === false}
            onPress={() => onAnswer?.({ ...answers, sendToAI: false })}
          />
        </View>
        <View>
          <SectionHeading title="判定を良くするのにも使ってよいですか" />
          <Text variant="footnote" color="inkSecondary">
            直していただいた種類と、その写真を、HINAMI
            の判定を良くするのに使います。顔と位置は外し、メモや友だちとのやりとりは使いません。
          </Text>
          <View style={{ marginTop: s('space2') }}>
            <ChoiceRow
              label="使ってよい"
              selected={answers.improve === true}
              onPress={() => onAnswer?.({ ...answers, improve: true })}
            />
            <Rule />
            <ChoiceRow
              label="使わない"
              selected={answers.improve === false}
              onPress={() => onAnswer?.({ ...answers, improve: false })}
            />
          </View>
        </View>
        <View style={{ gap: s('space3') }}>
          <PrimaryButton label="続ける" onPress={onDone} disabled={!done} />
          <Text variant="caption" color="inkSecondary" align="center">
            {done
              ? 'どちらも、あとから設定で変えられます。'
              : '2つとも選ぶと、続けられます。どちらも、あとから設定で変えられます。'}
          </Text>
        </View>
      </View>
    </ScrollView>
  )
}
