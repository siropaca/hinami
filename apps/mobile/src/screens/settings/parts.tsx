import { radius, screenMargin } from '@hinami/design'
import { Children, Fragment, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import Svg, { Circle, Path } from 'react-native-svg'
import { SectionHeading } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { NavBar, useTitleUnderRow } from '../../components/NavBar'
import { useSideBand } from '../../components/PhoneFrame'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../../components/Ribbon'
import { Rule, Screen } from '../../components/Screen'
import { Text } from '../../components/Text'
import { UnreadDot } from '../../components/Unread'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { Toggle } from './Toggle'

/** Props of SettingsPage. */
export interface SettingsPageProps {
  readonly title: string
  /** A short paragraph under the title: what this page is for. */
  readonly lead?: string
  readonly onBack?: () => void
  readonly onClose?: () => void
  readonly children?: ReactNode
  /** Something drawn over the page (an OS alert stand-in). */
  readonly overlay?: ReactNode
  /** Leave room for the strip and the tab bar (pages inside the 日々 tab). */
  readonly withChrome?: boolean
}

/**
 * A page of settings on paper: the floating back button, the large mincho title, the lead,
 * then groups. No gray grouped boxes; groups are separated by space and rules.
 */
export function SettingsPage({
  title,
  lead,
  onBack,
  onClose,
  children,
  overlay,
  withChrome = true,
}: SettingsPageProps) {
  const s = useSpace()
  // The page's title: the row says it again only once it has scrolled away.
  const pageTitle = useTitleUnderRow()
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        onBack={onBack}
        onClose={onClose}
        scrolledTitle={{ text: title, shown: pageTitle.under }}
      />
      <Screen bar withChrome={withChrome} onScroll={pageTitle.onScroll}>
        <Text
          variant="titleLarge"
          accessibilityRole="header"
          onLayout={pageTitle.onTitleLayout}
        >
          {title}
        </Text>
        {lead ? (
          <Text
            variant="subhead"
            color="inkSecondary"
            style={{ marginTop: s('space3') }}
          >
            {lead}
          </Text>
        ) : null}
        <View style={{ gap: s('space8'), marginTop: s('space8') }}>
          {children}
        </View>
      </Screen>
      {overlay}
    </View>
  )
}

/** Props of SettingsGroup. */
export interface SettingsGroupProps {
  /** The section label, framed by the ink rule. Leave out for the first, untitled group. */
  readonly title?: string
  /** A footnote under the group (what the settings in it do). */
  readonly footnote?: string
  readonly children: ReactNode
}

/** A group of rows: the section heading, rows separated by hairlines, an optional footnote. */
export function SettingsGroup({
  title,
  footnote,
  children,
}: SettingsGroupProps) {
  const s = useSpace()
  const rows = Children.toArray(children).filter(Boolean)
  return (
    <View>
      {title ? (
        <View style={{ marginBottom: -s('space2') }}>
          <SectionHeading title={title} />
        </View>
      ) : null}
      {rows.map((row, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows keep their order
        <Fragment key={i}>
          {i > 0 ? <Rule /> : null}
          {row}
        </Fragment>
      ))}
      {footnote ? (
        <Text
          variant="footnote"
          color="inkSecondary"
          style={{ marginTop: s('space2') }}
        >
          {footnote}
        </Text>
      ) : null}
    </View>
  )
}

/**
 * How far a row's pressed tint reaches past the text into the page margin, so the text stays on
 * the margin's line.
 */
export const rowBleed = 8

/** From a row's right end to the page's edge: where the selection ribbon hangs. */
export const rowRibbonEdge = screenMargin - rowBleed

/** Props of SettingRow. */
export interface SettingRowProps {
  readonly label: string
  readonly value?: string
  /** A second line under the label. */
  readonly note?: string
  readonly onPress?: () => void
  /** Show the unread mark before the value. */
  readonly unread?: boolean
  /** Something at the right instead of the chevron (a switch). */
  readonly right?: ReactNode
  /** Read aloud instead of label + value. */
  readonly a11yLabel?: string
  /** Leads to something that cannot be undone (アカウントを削除): the label in shu. */
  readonly destructive?: boolean
  /**
   * What the row opens, as the left page of a spread knows it: the row open on the right page
   * gets the selection ribbon.
   */
  readonly id?: string
}

/**
 * One row of settings: the label in the OS font, the value in pale ink, the chevron. With
 * large text the value moves under the label so nothing is cut.
 */
export function SettingRow({
  label,
  value,
  note,
  onPress,
  unread,
  right,
  a11yLabel,
  destructive,
  id,
}: SettingRowProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const stacked = useTextScale() >= 1.3
  const selected = useSpreadSelected(id)
  const valueText = value ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {unread ? <UnreadDot /> : null}
      <Text
        variant="subhead"
        color={unread ? 'ink' : 'inkSecondary'}
        style={{ flexShrink: 1 }}
      >
        {value}
      </Text>
    </View>
  ) : unread ? (
    <UnreadDot />
  ) : null
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={
        a11yLabel ?? [label, value, note].filter(Boolean).join('、')
      }
      {...selectedA11y(selected)}
      style={({ pressed }) => ({
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        paddingVertical: s('space3'),
        marginHorizontal: -rowBleed,
        paddingHorizontal: rowBleed,
        borderRadius: radius.radiusSlip,
        backgroundColor: pressed && onPress ? colors.surface : 'transparent',
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body" color={destructive ? 'shu' : 'ink'}>
          {label}
        </Text>
        {note ? (
          <Text variant="footnote" color="inkSecondary">
            {note}
          </Text>
        ) : null}
        {stacked ? valueText : null}
      </View>
      {!stacked ? (
        <View style={{ flexShrink: 1, maxWidth: '50%' }}>{valueText}</View>
      ) : null}
      {right}
      {onPress && !right ? (
        <Icon name="forward" size={14} color="inkSecondary" />
      ) : null}
      <SelectionRibbon selected={selected} edge={rowRibbonEdge} />
    </Pressable>
  )
}

/** Props of SwitchRow. */
export interface SwitchRowProps {
  readonly label: string
  readonly note?: string
  readonly value: boolean
  readonly onChange?: (on: boolean) => void
}

/** A setting that is on or off. */
export function SwitchRow({ label, note, value, onChange }: SwitchRowProps) {
  return (
    <SettingRow
      label={label}
      note={note}
      right={<Toggle value={value} onChange={onChange} label={label} />}
    />
  )
}

/** Props of ChoiceRow. */
export interface ChoiceRowProps {
  readonly label: string
  readonly note?: string
  readonly selected: boolean
  readonly onPress?: () => void
}

/**
 * One answer among a few, as iOS lists them: the label (and a note) at the left, and a gold
 * check at the right on the one chosen. Every answer has the same weight, and none is chosen
 * in advance where the person has to decide (the consent).
 */
export function ChoiceRow({ label, note, selected, onPress }: ChoiceRowProps) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[label, note].filter(Boolean).join('、')}
      style={({ pressed }) => ({
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        paddingVertical: s('space3'),
        marginHorizontal: -rowBleed,
        paddingHorizontal: rowBleed,
        borderRadius: radius.radiusSlip,
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body">{label}</Text>
        {note ? (
          <Text variant="footnote" color="inkSecondary">
            {note}
          </Text>
        ) : null}
      </View>
      <View style={{ width: 22, alignItems: 'center' }}>
        {selected ? <Icon name="check" size={18} color="gold" /> : null}
      </View>
    </Pressable>
  )
}

/** One button of an OS alert stand-in. */
export interface AlertAction {
  readonly label: string
  readonly onPress?: () => void
  /** The action the alert expects (filled with the app's tint). */
  readonly preferred?: boolean
  /** A destructive action (in shu here; the OS draws it in its own red). */
  readonly destructive?: boolean
}

/** Props of OsAlert. */
export interface OsAlertProps {
  readonly title: string
  readonly message?: string
  readonly actions: readonly AlertAction[]
}

/**
 * A stand-in for an iOS alert (permission prompts, the final check before deleting). In the app
 * these are drawn by the OS (Alert.alert, the permission APIs); the mock draws one so the flow
 * can be followed on web and in the gallery.
 */
export function OsAlert({ title, message, actions }: OsAlertProps) {
  const { appearance, colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  // The OS centers an alert on the whole screen: past this page's edges on a spread, and over
  // the side band (iPhone Duo).
  const frame = useSafeAreaFrame()
  const band = useSideBand()
  const overBand = band ? Math.max(0, band.left + band.width - frame.width) : 0
  const stacked = actions.length > 2 || scale >= 1.3
  const quiet =
    appearance === 'light' ? 'rgba(22,19,15,0.07)' : 'rgba(255,255,255,0.10)'
  return (
    <View
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        top: 0,
        left: -frame.x,
        right: -overBand,
        bottom: 0,
        zIndex: 60,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 36,
        backgroundColor:
          appearance === 'light' ? 'rgba(22,19,15,0.22)' : 'rgba(0,0,0,0.5)',
      }}
    >
      <Glass
        style={{
          width: '100%',
          maxWidth: 320,
          borderRadius: 32,
          padding: s('space5'),
          gap: s('space4'),
        }}
      >
        <View style={{ gap: s('space2') }}>
          <Text
            variant="body"
            align="center"
            accessibilityRole="header"
            style={{ fontWeight: '600' }}
          >
            {title}
          </Text>
          {message ? (
            <Text variant="footnote" align="center">
              {message}
            </Text>
          ) : null}
        </View>
        <View
          style={{
            flexDirection: stacked ? 'column' : 'row',
            gap: s('space2'),
          }}
        >
          {/* Side by side the action is at the right; stacked at large text it is on top and
              the way back at the bottom, as iOS stacks an alert's buttons. */}
          {(stacked ? [...actions].reverse() : actions).map((a) => (
            <Pressable
              key={a.label}
              onPress={a.onPress}
              accessibilityRole="button"
              style={({ pressed }) => ({
                flex: stacked ? undefined : 1,
                minHeight: 46,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 23,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: a.preferred ? colors.gold : quiet,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Text
                variant="body"
                color={a.preferred ? 'onGold' : a.destructive ? 'shu' : 'ink'}
                align="center"
                style={{ fontWeight: a.preferred ? '600' : '500' }}
              >
                {a.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Glass>
    </View>
  )
}

/**
 * A tiny deterministic random sequence for the drawn map.
 * @param seed - Seed.
 * @returns A function returning numbers in [0, 1).
 */
function seeded(seed: number): () => number {
  let x = (seed * 9301 + 49297) % 233280
  return () => {
    x = (x * 9301 + 49297) % 233280
    return x / 233280
  }
}

/**
 * A quiet map tile of a remembered place: streets as rules, the area as a soft ring. Only the
 * neighborhood is shown, never a point. Production draws a MapKit snapshot (expo-maps) with
 * the same paper tones and the ring on top.
 */
export function MapTile({
  seed,
  size,
}: {
  readonly seed: number
  readonly size: number
}) {
  const { colors } = useTheme()
  const rand = seeded(seed)
  const streets = Array.from({ length: 5 }, (_, i) => {
    const horizontal = i % 2 === 0
    const a = 8 + rand() * 84
    const b = 8 + rand() * 84
    return horizontal ? `M-4 ${a} L104 ${b}` : `M${a} -4 L${b} 104`
  })
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.radiusPhoto,
        overflow: 'hidden',
        backgroundColor: colors.surface,
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
        {streets.map((d, i) => (
          <Path
            key={d}
            d={d}
            stroke={colors.rule}
            strokeWidth={i === 0 ? 7 : 3}
            fill="none"
          />
        ))}
        <Circle
          cx={50}
          cy={50}
          r={22}
          fill={colors.ink}
          fillOpacity={0.07}
          stroke={colors.ink}
          strokeOpacity={0.55}
          strokeWidth={1.4}
          strokeDasharray="3 3"
        />
        <Circle cx={50} cy={50} r={3.2} fill={colors.ink} />
      </Svg>
    </View>
  )
}

/**
 * The empty state of a list, in the album's manner: one ruled line waiting to be filled, with a
 * sentence on what will appear here and when. No picture: a dashed print or a faint icon reads as
 * a placeholder of a blueprint (direction.md 「点線の箱は使わない」).
 */
export function EmptyLine({ text }: { readonly text: string }) {
  const s = useSpace()
  return (
    <View>
      <Rule />
      <Text
        variant="subhead"
        color="inkSecondary"
        style={{ paddingVertical: s('space4') }}
      >
        {text}
      </Text>
      <Rule />
    </View>
  )
}
