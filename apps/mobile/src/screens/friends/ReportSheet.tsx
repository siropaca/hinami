import { printGap } from '@hinami/design'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import {
  GlassIconButton,
  ListRow,
  PrimaryButton,
} from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { ChoiceRow } from './parts'
import type { ReportVM } from './types'

/** Reasons to report (the current draft). */
export const reportReasons = [
  {
    key: 'photo',
    label: '不快な写真',
    note: '食事と関係のない写真や、見たくない写真',
  },
  { key: 'words', label: '不快な言葉', note: '傷つける言葉や、いやがらせ' },
  {
    key: 'spam',
    label: 'しつこい・迷惑なやりとり',
    note: '宣伝や、くり返し送られてくるもの',
  },
  { key: 'other', label: 'そのほか', note: undefined },
] as const

/** Keys of the reasons. */
export type ReportReason = (typeof reportReasons)[number]['key']

/** Steps of the report sheet. */
export type ReportStep = 'pick' | 'reason' | 'done'

/** Props of ReportSheet. */
export interface ReportSheetProps {
  readonly vm: ReportVM
  /** Sends the report (the message id when it was picked in the sheet). */
  readonly onReport?: (reason: ReportReason, messageId?: string) => void
  /** After reporting: go on to block the friend. */
  readonly onBlock?: () => void
  readonly onClose?: () => void
  /** Start at a step (the gallery). */
  readonly initialStep?: ReportStep
  readonly initialReason?: ReportReason
}

/**
 * 通報: from a friend's meal or the thread. What is reported disappears from the user's screens
 * and reaches HINAMI, who checks it and acts (removes it, stops the account). The friend is not
 * told who reported it. App Store Review Guideline 1.2.
 */
export function ReportSheet({
  vm,
  onReport,
  onBlock,
  onClose,
  initialStep,
  initialReason,
}: ReportSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const [step, setStep] = useState<ReportStep>(
    initialStep ?? (vm.target.type === 'thread' ? 'pick' : 'reason'),
  )
  const [picked, setPicked] = useState<string | undefined>(vm.candidates[0]?.id)
  const [reason, setReason] = useState<ReportReason | undefined>(initialReason)
  const pickedText = vm.candidates.find((c) => c.id === picked)?.text
  const noun = vm.target.type === 'meal' ? '食事' : 'メッセージ'
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        padding: s('space5'),
        paddingTop: s('space6'),
        gap: s('space4'),
      }}
    >
      {/* The title and, as on every sheet, 閉じる at the top right. */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space3'),
        }}
      >
        <FadeIn key={step === 'done' ? 'done' : 'report'} style={{ flex: 1 }}>
          <Text variant="title" accessibilityRole="header">
            {step === 'done' ? '通報しました' : '通報する'}
          </Text>
        </FadeIn>
        <GlassIconButton
          icon="close"
          label="閉じる"
          onPress={onClose}
          size={38}
        />
      </View>
      {step === 'pick' ? (
        <FadeIn key="pick" style={{ gap: s('space4') }}>
          <Text variant="body" color="inkSecondary">
            {`${vm.name}さんから届いた、どのメッセージですか`}
          </Text>
          <View>
            <Rule />
            {vm.candidates.map((c) => (
              <View key={c.id}>
                <ChoiceRow
                  label={c.text}
                  note={c.note}
                  selected={picked === c.id}
                  onPress={() => setPicked(c.id)}
                />
                <Rule />
              </View>
            ))}
          </View>
          <PrimaryButton
            label="次へ"
            disabled={!picked}
            onPress={() => setStep('reason')}
          />
        </FadeIn>
      ) : null}

      {step === 'reason' ? (
        <FadeIn key="reason" style={{ gap: s('space4') }}>
          <Subject vm={vm} text={pickedText} />
          <Text variant="footnote" color="inkSecondary">
            どれに当たりますか
          </Text>
          <View>
            <Rule />
            {reportReasons.map((r) => (
              <View key={r.key}>
                <ChoiceRow
                  label={r.label}
                  note={r.note}
                  selected={reason === r.key}
                  onPress={() => setReason(r.key)}
                />
                <Rule />
              </View>
            ))}
          </View>
          <Text variant="footnote" color="inkSecondary">
            {`通報した${noun}は、あなたから見えなくなり、HINAMI に届きます。HINAMI が中身を確かめて対応します。${vm.name}さんに、あなたが通報したことは知らせません。`}
          </Text>
          <PrimaryButton
            label="通報する"
            disabled={!reason}
            onPress={() => {
              if (!reason) return
              onReport?.(
                reason,
                vm.target.type === 'thread' ? picked : undefined,
              )
              setStep('done')
            }}
          />
        </FadeIn>
      ) : null}

      {step === 'done' ? (
        <FadeIn key="done" style={{ gap: s('space4') }}>
          <Text variant="body" color="inkSecondary">
            {`知らせてくださって、ありがとうございます。この${noun}は、もう表示しません。HINAMI が中身を確かめて、必要な対応をします。`}
          </Text>
          <View>
            <Rule />
            <ListRow
              icon="block"
              label={`${vm.name}さんをブロックする`}
              destructive
              onPress={onBlock}
            />
            <Rule />
          </View>
        </FadeIn>
      ) : null}
    </ScrollView>
  )
}

/** What is being reported: the meal's prints, or the message quoted. */
function Subject({
  vm,
  text,
}: {
  readonly vm: ReportVM
  readonly text?: string
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const quote = text ?? vm.subject?.text
  return (
    <View style={{ gap: s('space2') }}>
      <Text variant="caption" color="inkSecondary">
        {vm.subject?.label ?? `${vm.name}さんのメッセージ`}
      </Text>
      {vm.subject?.thumbs ? (
        <View style={{ flexDirection: 'row', gap: s(printGap) }}>
          {vm.subject.thumbs.slice(0, 4).map((t) => (
            <ItemThumb key={t.itemId} t={t} size={56} />
          ))}
        </View>
      ) : null}
      {quote ? (
        <View
          style={{
            alignSelf: 'flex-start',
            maxWidth: '90%',
            backgroundColor: colors.surface,
            borderRadius: 6,
            paddingVertical: s('space2'),
            paddingHorizontal: s('space3'),
          }}
        >
          <Text variant="subhead">{quote}</Text>
        </View>
      ) : null}
    </View>
  )
}
