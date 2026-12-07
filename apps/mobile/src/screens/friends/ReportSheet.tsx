import { printGap } from '@hinami/design'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import {
  DestructiveButton,
  GlassIconButton,
  ListRow,
} from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { BottomBar, Rule } from '../../components/Screen'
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
export type ReportStep = 'reason' | 'done'

/** Props of ReportSheet. */
export interface ReportSheetProps {
  readonly vm: ReportVM
  /** Sends the report. */
  readonly onReport?: (reason: ReportReason) => void
  /** After reporting: go on to block the friend. */
  readonly onBlock?: () => void
  /**
   * Close: × at the top right of the sheet. Left out where the sheet is laid on a page of a
   * spread, whose × is in the side band.
   */
  readonly onClose?: () => void
  /** Start at a step (the gallery). */
  readonly initialStep?: ReportStep
  readonly initialReason?: ReportReason
}

/**
 * 通報: from a friend's meal (its …) or one of the friend's messages (the … beside it). What is
 * reported disappears from the user's screens and reaches HINAMI, who checks it and acts
 * (removes it, stops the account). The friend is not told who reported it. App Store Review
 * Guideline 1.2.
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
  const [step, setStep] = useState<ReportStep>(initialStep ?? 'reason')
  const [reason, setReason] = useState<ReportReason | undefined>(initialReason)
  const noun = vm.target.type === 'meal' ? '食事' : 'メッセージ'
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        style={{ flex: 1 }}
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
          {onClose ? (
            <GlassIconButton
              icon="close"
              label="閉じる"
              onPress={onClose}
              size={38}
            />
          ) : null}
        </View>
        {step === 'reason' ? (
          <FadeIn key="reason" style={{ gap: s('space4') }}>
            <ReportSubject vm={vm} />
            <Text variant="footnote" color="inkSecondary">
              どれに当たりますか？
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
      {step === 'reason' ? (
        // Fixed to the sheet's bottom edge: the reasons scroll instead of pushing it out.
        <BottomBar inset={s('space5')}>
          <DestructiveButton
            label="通報する"
            disabled={!reason}
            onPress={() => {
              if (!reason) return
              onReport?.(reason)
              setStep('done')
            }}
          />
        </BottomBar>
      ) : null}
    </View>
  )
}

/** What is being reported (or acted on): the meal's prints, or the message quoted. */
export function ReportSubject({ vm }: { readonly vm: ReportVM }) {
  const { colors } = useTheme()
  const s = useSpace()
  const quote = vm.subject?.text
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
