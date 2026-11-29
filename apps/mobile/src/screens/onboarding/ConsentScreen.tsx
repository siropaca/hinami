import { line } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import { View } from 'react-native'
import { PrimaryButton, SectionHeading } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { Thumb } from '../../components/Photo'
import { Screen } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { ChoiceRow } from '../settings/parts'
import type { ConsentAnswers } from './types'

/**
 * What reading a photo gives, drawn in the album's manner: the print, and a note in the
 * margin (a thin ink line at the left) that says where it came from. The AI is not lit up.
 */
export function ReadingExample({ photo }: { readonly photo?: Photo }) {
  const { colors } = useTheme()
  const s = useSpace()
  const stacked = useTextScale() >= 1.3
  return (
    <View
      accessible
      accessibilityLabel="例: コーヒーの写真から、ブレンド、コーヒー、深煎りと読み取ります"
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'flex-start' : 'center',
        gap: s('space4'),
      }}
    >
      {photo ? <Thumb photo={photo} size={96} /> : null}
      <View
        style={{
          borderLeftWidth: line.noteRule,
          borderLeftColor: colors.ink,
          paddingLeft: s('space3'),
          gap: 2,
        }}
      >
        <Text variant="caption" color="inkSecondary">
          写真から
        </Text>
        <Text variant="heading">ブレンド</Text>
        <Text variant="footnote" color="inkSecondary">
          コーヒー · 深煎り
        </Text>
      </View>
    </View>
  )
}

/** Props of ConsentScreen. */
export interface ConsentScreenProps {
  readonly answers: ConsentAnswers
  readonly onAnswer?: (answers: ConsentAnswers) => void
  readonly onDone?: () => void
  /** Close without deciding (asked again next time). */
  readonly onClose?: () => void
  /** The print in the example. */
  readonly photo?: Photo
}

/**
 * 写真を AI に送る同意 and 判定の改善に使うか, asked once before the first photo is sent
 * (data.md 「運営が使うとき」). Two separate questions, each with two answers of the same weight,
 * and nothing chosen in advance. 続ける waits until both are answered.
 */
export function ConsentScreen({
  answers,
  onAnswer,
  onDone,
  onClose,
  photo,
}: ConsentScreenProps) {
  const s = useSpace()
  const done = answers.sendToAI !== undefined && answers.improve !== undefined
  return (
    <View style={{ flex: 1 }}>
      <NavBar onClose={onClose} />
      <Screen topSpace={navBarHeight} withChrome={false}>
        <Text variant="titleLarge" accessibilityRole="header">
          写真から、種類と名前を読み取ります
        </Text>
        <FadeIn style={{ marginTop: s('space6') }}>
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
                : '2 つとも選ぶと、続けられます。どちらも、あとから設定で変えられます。'}
            </Text>
          </View>
        </View>
      </Screen>
    </View>
  )
}
