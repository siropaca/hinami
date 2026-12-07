import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { GlassIconButton, ListRow } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { Rule } from '../../components/Screen'
import { useSpace, useTheme } from '../../theme/theme'
import {
  type ReportReason,
  ReportSheet,
  type ReportStep,
  ReportSubject,
} from './ReportSheet'
import type { MessageSheetVM } from './types'

/** Props of MessageSheet. */
export interface MessageSheetProps {
  readonly vm: MessageSheetVM
  /** コピー: only for a message with words (not a stamp). */
  readonly onCopy?: (text: string) => void
  /** 通報する was chosen: the sheet goes on to the reasons (the route raises the sheet). */
  readonly onReportStart?: () => void
  readonly onReport?: (reason: ReportReason) => void
  readonly onBlock?: () => void
  /**
   * Close: × at the top right of the sheet. Left out where the sheet is laid on a page of a
   * spread, whose × is in the side band.
   */
  readonly onClose?: () => void
  /** Start at the report's step (the gallery). */
  readonly initialReport?: ReportStep
  readonly initialReason?: ReportReason
}

/**
 * The … beside one of the friend's messages (or a long press on it): the message quoted, then
 * コピー and 通報する, as messaging apps offer them. 通報する goes on to the reasons in the same
 * sheet, so a message is reported where it is read, without picking it again.
 */
export function MessageSheet({
  vm,
  onCopy,
  onReportStart,
  onReport,
  onBlock,
  onClose,
  initialReport,
  initialReason,
}: MessageSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const [reporting, setReporting] = useState(initialReport !== undefined)
  if (reporting) {
    return (
      <FadeIn style={{ flex: 1 }}>
        <ReportSheet
          vm={vm.report}
          onReport={onReport}
          onBlock={onBlock}
          onClose={onClose}
          initialStep={initialReport}
          initialReason={initialReason}
        />
      </FadeIn>
    )
  }
  const text = vm.text
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        padding: s('space5'),
        paddingTop: s('space6'),
        gap: s('space4'),
      }}
    >
      {/* The message quoted, and, as on every sheet, 閉じる at the top right. */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: s('space3'),
        }}
      >
        <View style={{ flex: 1 }}>
          <ReportSubject vm={vm.report} />
        </View>
        {onClose ? (
          <GlassIconButton
            icon="close"
            label="閉じる"
            onPress={onClose}
            size={38}
          />
        ) : null}
      </View>
      <View>
        <Rule />
        {text ? (
          <>
            <ListRow
              icon="copy"
              label="コピー"
              chevron={false}
              onPress={() => onCopy?.(text)}
            />
            <Rule />
          </>
        ) : null}
        <ListRow
          icon="report"
          label="通報する"
          destructive
          onPress={() => {
            setReporting(true)
            onReportStart?.()
          }}
        />
        <Rule />
      </View>
    </ScrollView>
  )
}
