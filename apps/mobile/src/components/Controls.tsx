import {
  buttonStackGap,
  type ColorName,
  type IconName,
  iconLabelGap,
  iconLabelRatio,
  type TextStyleName,
  textStyles,
} from '@hinami/design'
import type { ReactNode } from 'react'
import { Animated, Pressable, View, type ViewStyle } from 'react-native'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
import { Glass } from './Glass'
import { Icon } from './Icon'
import { useAnimatedTo } from './Motion'
import { Text } from './Text'
import { useControlMaxWidth } from './widePage'

/** A round glass button with an icon (navigation bar buttons). */
export function GlassIconButton({
  icon,
  label,
  onPress,
  size = 44,
}: {
  readonly icon: IconName
  readonly label: string
  readonly onPress?: () => void
  readonly size?: number
}) {
  return (
    <Glass
      interactive
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name={icon} size={20} color="ink" />
      </Pressable>
    </Glass>
  )
}

/**
 * The faint ground under a selected segment, and under a mark-only button that sits on the paper
 * (the 「…」 and × at a card's top right): ink at a low alpha, so it reads on both papers.
 * @returns The color.
 */
export function usePillColor(): string {
  const { appearance } = useTheme()
  return appearance === 'light'
    ? 'rgba(22, 19, 15, 0.07)'
    : 'rgba(255, 255, 255, 0.10)'
}

/** A segmented choice drawn on glass (日 · カレンダー · 地図). */
export function GlassSegments<K extends string>({
  items,
  value,
  onChange,
}: {
  readonly items: readonly { key: K; icon: IconName; label: string }[]
  readonly value: K
  readonly onChange?: (k: K) => void
}) {
  const pill = usePillColor()
  const index = Math.max(
    0,
    items.findIndex((it) => it.key === value),
  )
  const left = useAnimatedTo(index * 44)
  return (
    <Glass
      interactive
      accessibilityRole="tablist"
      style={{ height: 44, borderRadius: 22, flexDirection: 'row', padding: 3 }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 3,
          bottom: 3,
          left: Animated.add(left, 3),
          width: 44,
          borderRadius: 19,
          backgroundColor: pill,
        }}
      />
      {items.map((it) => {
        const on = it.key === value
        return (
          <Pressable
            key={it.key}
            onPress={() => onChange?.(it.key)}
            accessibilityRole="tab"
            accessibilityLabel={it.label}
            accessibilityState={{ selected: on }}
            style={{
              width: 44,
              borderRadius: 19,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon
              name={it.icon}
              size={19}
              color={on ? 'gold' : 'inkSecondary'}
            />
          </Pressable>
        )
      })}
    </Glass>
  )
}

/** A text link in gold (場所を変更, すべて見る); in shu when it removes something (消す). */
export function TextLink({
  children,
  onPress,
  variant = 'footnote',
  destructive,
  style,
}: {
  readonly children: string
  readonly onPress?: () => void
  readonly variant?: 'footnote' | 'subhead' | 'body' | 'caption'
  readonly destructive?: boolean
  readonly style?: ViewStyle
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      hitSlop={8}
      style={style}
    >
      <Text
        variant={variant}
        color={destructive ? 'shu' : 'gold'}
        style={{ fontWeight: '500' }}
      >
        {children}
      </Text>
    </Pressable>
  )
}

/**
 * A full-width button with the other way under it as a quiet button (閉じる / 続けて QR コードを
 * 表示, 消す / やめる, 受け取る / あとで). A quiet button rather than a text link, so the other way
 * does not look far less important than the button above it.
 */
export function ButtonStack({
  children,
  secondary,
  onSecondary,
}: {
  /** The main button (PrimaryButton, DestructiveButton ...). */
  readonly children: ReactNode
  /** The words of the other way; leave out for the main button alone. */
  readonly secondary?: string
  readonly onSecondary?: () => void
}) {
  const s = useSpace()
  const maxWidth = useControlMaxWidth()
  return (
    <View style={{ alignSelf: 'stretch', maxWidth, gap: s(buttonStackGap) }}>
      {children}
      {secondary ? (
        <SecondaryButton label={secondary} onPress={onSecondary} />
      ) : null}
    </View>
  )
}

/**
 * The word at the right of a page's running head (柱, its small first line) that puts the item
 * away: あとで on 好みがまだの品. Caption size in gold, with a hit area of 44pt or more around
 * the small word. The cards on 日々 are put away from their top right instead (CardShell).
 */
export function HeadAction({
  label,
  a11yLabel,
  onPress,
  hitSlop = { top: 14, bottom: 14, left: 16, right: 16 },
}: {
  readonly label: string
  /** A fuller label for VoiceOver (この楽しみを、もう出さない). */
  readonly a11yLabel?: string
  readonly onPress?: () => void
  readonly hitSlop?: {
    readonly top: number
    readonly bottom: number
    readonly left: number
    readonly right: number
  }
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      hitSlop={hitSlop}
    >
      <Text variant="caption" color="gold" style={{ fontWeight: '500' }}>
        {label}
      </Text>
    </Pressable>
  )
}

/** A section heading: the label framed by an ink rule (節の見出し), with an optional action. */
export function SectionHeading({
  title,
  action,
  onAction,
  note,
}: {
  readonly title: string
  readonly action?: string
  readonly onAction?: () => void
  readonly note?: string
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        borderBottomWidth: 1,
        borderBottomColor: colors.ink,
        paddingBottom: s(6),
        marginBottom: s('space4'),
        gap: s('space2'),
      }}
    >
      <Text variant="name" accessibilityRole="header" style={{ flexShrink: 1 }}>
        {title}
      </Text>
      {note ? (
        <Text
          variant="caption"
          color="inkSecondary"
          style={{ marginBottom: 2 }}
        >
          {note}
        </Text>
      ) : null}
      <View style={{ flex: 1 }} />
      {action ? <TextLink onPress={onAction}>{action}</TextLink> : null}
    </View>
  )
}

/**
 * A mark and its words side by side, the one way every button and link with a mark pairs them
 * (撮る, 編集する, 前にも): the mark in the words' color, iconLabelGap between them, and the mark
 * iconLabelRatio times the words' size. The mark grows with the words, so it stays their partner
 * at large text. Long words wrap beside the mark.
 */
export function IconLabel({
  icon,
  label,
  variant = 'body',
  color,
  weight,
  fill,
  textOpacity,
}: {
  readonly icon?: IconName
  readonly label: string
  readonly variant?: TextStyleName
  readonly color: ColorName
  readonly weight?: '400' | '500' | '600'
  /** Takes the rest of the row (a sentence that wraps, as 前にも). */
  readonly fill?: boolean
  readonly textOpacity?: number
}) {
  const s = useSpace()
  const size = Math.round(
    textStyles[variant].size * iconLabelRatio * Math.min(useTextScale(), 2),
  )
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(iconLabelGap),
        flexShrink: 1,
        flexGrow: fill ? 1 : 0,
      }}
    >
      {icon ? <Icon name={icon} size={size} color={color} /> : null}
      <Text
        variant={variant}
        color={color}
        style={{
          flexShrink: 1,
          flexGrow: fill ? 1 : 0,
          fontWeight: weight,
          opacity: textOpacity,
        }}
      >
        {label}
      </Text>
    </View>
  )
}

/**
 * The words of a button, with the mark of what it does before them when it has one (撮る,
 * 編集する).
 */
function ButtonLabel({
  label,
  icon,
  color,
  weight,
}: {
  readonly label: string
  readonly icon?: IconName
  readonly color: 'paper' | 'ink' | 'shu'
  readonly weight: '500' | '600'
}) {
  return <IconLabel icon={icon} label={label} color={color} weight={weight} />
}

/** The filled primary button: ink with paper-colored words (金は帯のカメラと選んだものだけ). */
export function PrimaryButton({
  label,
  a11yLabel,
  a11yHint,
  icon,
  onPress,
  disabled,
}: {
  readonly label: string
  /** Read aloud in place of the label, when it says more than the label shows. */
  readonly a11yLabel?: string
  /** Read aloud after the label: what pressing it opens, when the label does not say. */
  readonly a11yHint?: string
  /** The mark of what it does (camera for 品を足す), before the words. */
  readonly icon?: IconName
  readonly onPress?: () => void
  readonly disabled?: boolean
}) {
  const { colors } = useTheme()
  const maxWidth = useControlMaxWidth()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityHint={a11yHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => ({
        minHeight: 52,
        maxWidth,
        paddingVertical: 12,
        borderRadius: 26,
        // Pressing is ink, as a pressed feeling stamp: gold stays for the camera and selection.
        backgroundColor: colors.ink,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        paddingHorizontal: 24,
      })}
    >
      <ButtonLabel label={label} icon={icon} color="paper" weight="600" />
    </Pressable>
  )
}

/**
 * A button for a destructive action, one that deletes something or cuts someone off (消す,
 * 通報する, ブロックする, 友だちをやめる, アカウントを削除する): shu words on a shu hairline, as the OS draws
 * destructive actions in red. Shu is also the red of caution in writing (朱書き).
 */
export function DestructiveButton({
  label,
  icon,
  onPress,
  disabled,
}: {
  readonly label: string
  readonly icon?: IconName
  readonly onPress?: () => void
  readonly disabled?: boolean
}) {
  const { colors } = useTheme()
  const maxWidth = useControlMaxWidth()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => ({
        minHeight: 52,
        maxWidth,
        paddingVertical: 12,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: colors.shu,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.surface : 'transparent',
        opacity: disabled ? 0.4 : 1,
        paddingHorizontal: 24,
      })}
    >
      <ButtonLabel label={label} icon={icon} color="shu" weight="600" />
    </Pressable>
  )
}

/** A quiet button with a hairline (次へ, あとで). */
export function SecondaryButton({
  label,
  icon,
  onPress,
  a11yHint,
}: {
  readonly label: string
  /** The mark of what it does (pencil for 編集する), before the words. */
  readonly icon?: IconName
  readonly onPress?: () => void
  /** Read aloud after the label, when the words alone do not say where it goes (再選択). */
  readonly a11yHint?: string
}) {
  const { colors } = useTheme()
  const maxWidth = useControlMaxWidth()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={a11yHint}
      style={({ pressed }) => ({
        minHeight: 52,
        maxWidth,
        paddingVertical: 12,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: colors.rule,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
        paddingHorizontal: 24,
      })}
    >
      <ButtonLabel label={label} icon={icon} color="ink" weight="500" />
    </Pressable>
  )
}

/** A row in a grouped list (settings, sheets): label, value, chevron. */
export function ListRow({
  label,
  value,
  icon,
  onPress,
  destructive,
  chevron = true,
  right,
}: {
  readonly label: string
  readonly value?: string
  readonly icon?: IconName
  readonly onPress?: () => void
  readonly destructive?: boolean
  readonly chevron?: boolean
  readonly right?: ReactNode
}) {
  const { colors } = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => ({
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        backgroundColor: pressed && onPress ? colors.surface : 'transparent',
      })}
    >
      {icon ? (
        <Icon
          name={icon}
          size={21}
          color={destructive ? 'shu' : 'inkSecondary'}
        />
      ) : null}
      <Text
        variant="body"
        color={destructive ? 'shu' : 'ink'}
        style={{ flex: 1 }}
      >
        {label}
      </Text>
      {value ? (
        <Text
          variant="subhead"
          color="inkSecondary"
          numberOfLines={1}
          style={{ flexShrink: 1 }}
        >
          {value}
        </Text>
      ) : null}
      {right}
      {chevron && onPress ? (
        <Icon name="forward" size={14} color="rule" />
      ) : null}
    </Pressable>
  )
}
