import {
  brandGold,
  type IconName,
  palettes,
  screenMargin,
} from '@hinami/design'
import { Fragment } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PrimaryButton, SecondaryButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { SymbolMark } from '../../components/Logo'
import { FadeIn } from '../../components/Motion'
import { bottomEdge, Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { OsAlert, SwitchRow } from '../settings/parts'
import type { NotifyKind } from '../settings/types'
import type { NotifVM } from './types'

/** Icons of the kinds of notifications. */
const lineIcons: Readonly<Record<NotifyKind, IconName>> = {
  news: 'bell',
  friendAdded: 'person',
  reactions: 'message',
  friendMeals: 'photos',
}

/**
 * The app icon as it sits in a notification: the brand gold symbol on ink (logo/README.md
 * "アプリのアイコン"), the same in light and dark.
 */
export function AppIconMark({ size }: { readonly size: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.225,
        backgroundColor: palettes.dark.standard.paper,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <SymbolMark size={size * 0.72} color={brandGold.base} />
    </View>
  )
}

/**
 * A notification as it would arrive on the lock screen, drawn on glass (the OS's layer), so the
 * value is seen before the OS asks.
 */
export function SampleNotification({
  title,
  body,
  large = false,
}: {
  readonly title: string
  readonly body: string
  /** Drawn larger, alone on the left page of a spread (iPhone Duo, open like a book). */
  readonly large?: boolean
}) {
  const s = useSpace()
  const textVariant = large ? 'body' : 'footnote'
  return (
    <Glass
      accessible
      accessibilityLabel={`届く通知の例。${title}。${body}`}
      style={{
        borderRadius: large ? 30 : 24,
        padding: large ? s('space4') + 2 : s('space3') + 2,
        flexDirection: 'row',
        gap: s('space3'),
        alignItems: 'center',
      }}
    >
      <AppIconMark size={large ? 52 : 38} />
      <View style={{ flex: 1, gap: large ? 2 : 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text
            variant={textVariant}
            style={{ flex: 1, fontWeight: '600' }}
            numberOfLines={2}
          >
            {title}
          </Text>
          <Text variant={large ? 'footnote' : 'caption'} color="inkSecondary">
            今
          </Text>
        </View>
        <Text variant={textVariant} color="inkSecondary">
          {body}
        </Text>
      </View>
    </Glass>
  )
}

/**
 * The left page of 通知のお願い on a spread (iPhone Duo, open like a book): the notification that
 * would arrive, drawn large in the middle of the page, so it is seen before the question on the
 * right page (direction.md "広い画面").
 */
export function NotifSamplePage({ vm }: { readonly vm: NotifVM }) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.paper,
        justifyContent: 'center',
        paddingHorizontal: screenMargin,
        gap: s('space3'),
      }}
    >
      <Text variant="footnote" color="inkSecondary" align="center">
        届く通知の例
      </Text>
      <FadeIn delay={120}>
        <SampleNotification
          title={vm.sample.title}
          body={vm.sample.body}
          large
        />
      </FadeIn>
    </View>
  )
}

/** Props of NotifScreen. */
export interface NotifScreenProps {
  readonly vm: NotifVM
  readonly onReceive?: () => void
  readonly onLater?: () => void
  readonly onPromo?: (on: boolean) => void
  /** The OS prompt is showing (only after 受け取る; the mock draws a stand-in). */
  readonly asking?: boolean
  readonly onAnswer?: (allow: boolean) => void
  /**
   * The example notification is on the left page beside this one (NotifSamplePage), so it is
   * left out here.
   */
  readonly sampleBeside?: boolean
}

/**
 * 通知のお願い: HINAMI's own page first, showing what arrives and when; the OS asks only
 * after 「受け取る」, since it can ask only once. 「あとで」 asks nothing and can be undone in
 * settings. The two buttons stay pinned at the bottom while the page above scrolls.
 */
export function NotifScreen({
  vm,
  onReceive,
  onLater,
  onPromo,
  asking,
  onAnswer,
  sampleBeside,
}: NotifScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + s('space8'),
          paddingBottom: s('space6'),
          paddingHorizontal: screenMargin,
        }}
      >
        <Text variant="titleLarge" accessibilityRole="header">
          通知を受け取りますか？
        </Text>
        <Text
          variant="subhead"
          color="inkSecondary"
          style={{ marginTop: s('space2') }}
        >
          HINAMI
          から通知を送るのは、次のときだけです。記録をうながす通知は送りません。
        </Text>
        {sampleBeside ? null : (
          <FadeIn delay={120} style={{ marginTop: s('space6') }}>
            <SampleNotification title={vm.sample.title} body={vm.sample.body} />
          </FadeIn>
        )}
        <View style={{ marginTop: s('space6') }}>
          {vm.lines.map((l, i) => (
            <Fragment key={l.title}>
              {i > 0 ? <Rule /> : null}
              <FadeIn index={i} delay={200}>
                <View
                  accessible
                  accessibilityLabel={`${l.title}、${l.note}`}
                  style={{
                    flexDirection: 'row',
                    gap: s('space3'),
                    paddingVertical: s('space3'),
                  }}
                >
                  <View style={{ paddingTop: 2 }}>
                    <Icon
                      name={lineIcons[l.kind]}
                      size={20}
                      color="inkSecondary"
                    />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="body">{l.title}</Text>
                    <Text variant="footnote" color="inkSecondary">
                      {l.note}
                    </Text>
                  </View>
                </View>
              </FadeIn>
            </Fragment>
          ))}
        </View>
        {vm.promo !== undefined ? (
          <View style={{ marginTop: s('space4') }}>
            <Rule strong />
            <SwitchRow
              label="おすすめのお知らせも受け取る"
              note="催しや新しいサービスのご案内など、宣伝を含みます。受け取らなくても、大切なお知らせは届きます。"
              value={vm.promo}
              onChange={onPromo}
            />
          </View>
        ) : null}
      </ScrollView>
      <View
        style={{
          gap: s('space3'),
          paddingHorizontal: screenMargin,
          paddingTop: s('space3'),
          paddingBottom: bottomEdge(insets.bottom) + s('space3'),
          backgroundColor: colors.paper,
          boxShadow: `0 -16px 16px ${colors.paper}`,
        }}
      >
        <PrimaryButton label="受け取る" onPress={onReceive} />
        <SecondaryButton label="あとで" onPress={onLater} />
        <Text variant="caption" color="inkSecondary" align="center">
          あとからでも、設定の「通知」でオンにできます。
        </Text>
      </View>
      {asking ? (
        <OsAlert
          title="“HINAMI”は通知を送信します。よろしいですか？"
          message="通知方法は、テキスト、サウンド、アイコンバッジが利用できる可能性があります。通知方法は“設定”で設定できます。"
          actions={[
            { label: '許可しない', onPress: () => onAnswer?.(false) },
            { label: '許可', preferred: true, onPress: () => onAnswer?.(true) },
          ]}
        />
      ) : null}
    </View>
  )
}
