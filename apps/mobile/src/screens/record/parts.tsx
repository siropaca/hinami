import { type IconName, quietMotion, radius } from '@hinami/design'
import { type ReactNode, useEffect, useRef } from 'react'
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native'
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import {
  GlassIconButton,
  PrimaryButton,
  SecondaryButton,
  TextLink,
} from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { PressableScale } from '../../components/Motion'
import { BottomBar, Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import {
  fontOf,
  ThemeProvider,
  useSpace,
  useTextScale,
  useTheme,
} from '../../theme/theme'
import type { CloseDialogVM, FieldVM, JoinVM } from './types'

/* --------------------------------------------------------------- themes */

/**
 * Always-dark paper for the camera and the photo views (direction.md "明暗"), keeping the text
 * size, contrast and motion settings of the page around it.
 */
export function DarkTheme({ children }: { readonly children: ReactNode }) {
  const outer = useTheme()
  return (
    <ThemeProvider
      appearance="dark"
      highContrast={outer.highContrast}
      textScale={outer.textScale}
      reduceMotion={outer.reduceMotion}
    >
      {children}
    </ThemeProvider>
  )
}

/* --------------------------------------------------------------- card frame */

/** Corner radius of the page sheet stand-in (iOS 26 decides it on the device). */
const cardRadius = 34

/**
 * Stack.Screen options for a card that covers the screen (確認カード, 写真なしで記録, the picker).
 * iOS shows the OS page sheet; web shows a transparent modal so CardFrame can draw a stand-in.
 * @returns Options for <Stack.Screen options={...} />.
 */
export function cardOptions() {
  if (Platform.OS === 'web') {
    return {
      presentation: 'transparentModal' as const,
      animation: 'fade' as const,
      contentStyle: { backgroundColor: 'transparent' },
    }
  }
  return { presentation: 'modal' as const }
}

/**
 * The frame of a card's content. On iOS the OS draws the page sheet and this only fills it with
 * paper. On web (and in the gallery) it draws the stand-in: the screen behind dimmed at the top
 * and the card rising into place. Inside, the safe area starts at the card's top edge.
 */
export function CardFrame({ children }: { readonly children: ReactNode }) {
  const { colors, reduceMotion } = useTheme()
  const insets = useSafeAreaInsets()
  const v = useRef(new Animated.Value(0)).current
  const web = Platform.OS === 'web'
  // biome-ignore lint/correctness/useExhaustiveDependencies: plays once on mount
  useEffect(() => {
    if (!web) return
    Animated.timing(v, {
      toValue: 1,
      duration: quietMotion.enterMs + 60,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [])
  const inner = (
    <SafeAreaInsetsContext.Provider value={{ ...insets, top: 0 }}>
      {children}
    </SafeAreaInsetsContext.Provider>
  )
  if (!web)
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper }}>{inner}</View>
    )
  const translateY = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : 48, 0],
  })
  return (
    <View style={{ flex: 1 }}>
      <Animated.View
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.42)',
          opacity: v,
        }}
      />
      <Animated.View
        style={{
          flex: 1,
          marginTop: insets.top + 10,
          borderTopLeftRadius: cardRadius,
          borderTopRightRadius: cardRadius,
          backgroundColor: colors.paper,
          overflow: 'hidden',
          opacity: v,
          transform: [{ translateY }],
        }}
      >
        {inner}
      </Animated.View>
    </View>
  )
}

/* --------------------------------------------------------------- bars */

/** The top row of a card: something on the left, something in the middle, × on the right. */
export function CardBar({
  onClose,
  left,
  center,
  closable = true,
}: {
  readonly onClose?: () => void
  readonly left?: ReactNode
  readonly center?: ReactNode
  /**
   * Draw ×. Off on a spread (iPhone Duo, open like a book), where the OS moves × into the side
   * band (AnswerPage draws it there).
   */
  readonly closable?: boolean
}) {
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{
        paddingTop: insets.top + 12,
        paddingHorizontal: 16,
        paddingBottom: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
      }}
    >
      <View style={{ minWidth: 44 }}>{left}</View>
      <View style={{ flex: 1, alignItems: 'center' }}>{center}</View>
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>
        {closable ? (
          <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
        ) : null}
      </View>
    </View>
  )
}

/**
 * The card's one action at the bottom (完了, 保存), on paper that fades in above it so the page
 * can scroll under. It rides above the keyboard.
 */
export function CardFooter({
  label,
  a11yLabel,
  onPress,
  disabled,
  note,
  secondary,
}: {
  readonly label: string
  /** Read aloud in place of the label (12品を保存: the count is heard, not shown). */
  readonly a11yLabel?: string
  readonly onPress?: () => void
  readonly disabled?: boolean
  readonly note?: string
  /** A quiet button at the main button's left, as wide as its words (再選択). */
  readonly secondary?: {
    readonly label: string
    readonly a11yHint?: string
    readonly onPress?: () => void
  }
}) {
  const s = useSpace()
  const primary = (
    <PrimaryButton
      label={label}
      a11yLabel={a11yLabel}
      onPress={onPress}
      disabled={disabled}
    />
  )
  return (
    <BottomBar>
      {note ? (
        <Text variant="caption" color="inkSecondary" align="center">
          {note}
        </Text>
      ) : null}
      {secondary ? (
        <View style={{ flexDirection: 'row', gap: s('space3') }}>
          <SecondaryButton
            label={secondary.label}
            a11yHint={secondary.a11yHint}
            onPress={secondary.onPress}
          />
          <View style={{ flex: 1 }}>{primary}</View>
        </View>
      ) : (
        primary
      )}
    </BottomBar>
  )
}

/** A glass capsule button with a label and a ▾ (the meal of the confirm card). */
export function GlassPill({
  label,
  onPress,
  a11yHint,
}: {
  readonly label: string
  readonly onPress?: () => void
  readonly a11yHint?: string
}) {
  return (
    <Glass interactive style={{ borderRadius: 22, minHeight: 40 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={a11yHint}
        style={{
          minHeight: 40,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <Text
          variant="subhead"
          numberOfLines={1}
          maxFontSizeMultiplier={1.5}
          style={{ fontWeight: '600', flexShrink: 1 }}
        >
          {label}
        </Text>
        {onPress ? <Icon name="down" size={11} color="inkSecondary" /> : null}
      </Pressable>
    </Glass>
  )
}

/**
 * Which meal the next record joins, as a glass capsule, in words only: no prints of the meal.
 * They were too small to tell the meal by, and the place line under it already names it
 * (2026-12-12, the maker: 今日の食事にサムネはいらない).
 * Drawn on the camera (dark), the preview and the record form. With onPress it is the meal's menu
 * itself, with ▾ as the confirm card's meal capsule has (the record form: 前の食事とまとめる), not a
 * 「…」 beside it: the menu is of that meal, and a button beside it would read as a second thing.
 */
export function JoinPill({
  join,
  icon,
  onPress,
  a11yHint,
}: {
  readonly join: JoinVM
  readonly icon?: IconName
  readonly onPress?: () => void
  readonly a11yHint?: string
}) {
  const text = join.title ? `${join.label} · ${join.title}` : join.label
  const content = (
    <>
      {icon ? <Icon name={icon} size={14} color="ink" /> : null}
      <Text
        variant="footnote"
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={{ flexShrink: 1 }}
      >
        <Text variant="footnote" style={{ fontWeight: '600' }}>
          {join.label}
        </Text>
        {join.title ? (
          <Text variant="footnote" color="inkSecondary">
            {`  ${join.title}`}
          </Text>
        ) : null}
      </Text>
      {onPress ? <Icon name="down" size={11} color="inkSecondary" /> : null}
    </>
  )
  const row = {
    minHeight: 40,
    paddingLeft: 14,
    paddingRight: 14,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  }
  return (
    <Glass
      interactive={onPress !== undefined}
      style={{ borderRadius: 22, minHeight: 40, maxWidth: '100%' }}
    >
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={text}
          accessibilityHint={a11yHint}
          style={row}
        >
          {content}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={text} style={row}>
          {content}
        </View>
      )}
    </Glass>
  )
}

/* --------------------------------------------------------------- place */

/**
 * The place of a meal being recorded (the preview, the head of a meal on the record form): the
 * shop, 家 or the area in the shop's ink, the gold 場所を変更 at the right always (a shop found by
 * itself can be wrong, so the way to change it stays in sight), and under it what the value is.
 * Only 場所を変更 is pressed: it is a text button, and a text button is pressed on its words, not
 * on the row around it. Locked (photos already recorded, a meal added to), it is only read.
 * @returns Place line.
 */
export function PlaceLine({
  name,
  dim,
  notes,
  locked,
  onPress,
}: {
  readonly name: string
  /** Nothing in it yet (場所なし): drawn in the placeholder ink. */
  readonly dim?: boolean
  /** Lines under it: where the value came from, a hint. */
  readonly notes?: readonly string[]
  readonly locked?: boolean
  readonly onPress?: () => void
}) {
  const s = useSpace()
  const under = (notes ?? []).filter(Boolean)
  return (
    <View style={{ gap: 2 }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: s('space3') }}
      >
        <Text
          variant="heading"
          color={dim ? 'inkPlaceholder' : 'ink'}
          numberOfLines={2}
          style={{ flex: 1 }}
        >
          {name}
        </Text>
        {locked ? null : (
          <TextLink variant="subhead" onPress={onPress}>
            場所を変更
          </TextLink>
        )}
      </View>
      {under.map((t) => (
        <Text key={t} variant="caption" color="inkSecondary">
          {t}
        </Text>
      ))}
    </View>
  )
}

/* --------------------------------------------------------------- fields */

/**
 * One field of the page (種類, 場所, シェア), written like an annotation on the ruled line of an
 * album page: a small label in the margin, in the middle of the row's height, and the value in
 * mincho. There is no ⌄: the whole row is pressed to change it. With large text the label sits
 * above.
 */
export function FieldRow({
  label,
  field,
  onPress,
  large,
  hint,
}: {
  readonly label: string
  readonly field: FieldVM
  readonly onPress?: () => void
  /** The kind is the main thing the AI decides, so it is set a step larger. */
  readonly large?: boolean
  readonly hint?: string
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const stack = useTextScale() >= 1.3
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}、${field.value}`}
      accessibilityHint={
        hint ??
        [field.note, onPress ? '押すと変えられます' : undefined]
          .filter(Boolean)
          .join('。')
      }
      style={({ pressed }) => ({
        minHeight: 44,
        flexDirection: stack ? 'column' : 'row',
        // The label sits in the middle of the row, between its hairlines.
        alignItems: stack ? 'stretch' : 'center',
        gap: stack ? s(2) : s('space4'),
        paddingVertical: s('space3'),
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <Text
        variant="caption"
        color="inkSecondary"
        style={{ width: stack ? undefined : 48 }}
      >
        {label}
      </Text>
      <View style={{ flex: stack ? undefined : 1, gap: 1 }}>
        <Text
          variant={large ? 'heading' : 'name'}
          color={
            field.placeholder
              ? 'inkPlaceholder'
              : field.pending
                ? 'inkSecondary'
                : 'ink'
          }
        >
          {field.value}
        </Text>
        {field.note ? (
          <Text variant="caption" color="inkSecondary">
            {field.note}
          </Text>
        ) : null}
      </View>
    </Pressable>
  )
}

/** Fields written on the ruled lines of the page: each row sits on a rule. */
export function Fields({ children }: { readonly children: ReactNode }) {
  const list = (Array.isArray(children) ? children : [children]).filter(Boolean)
  return (
    <View>
      {list.map((c, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed order of fields
        <View key={i}>
          {c}
          <Rule />
        </View>
      ))}
    </View>
  )
}

/**
 * A name on a tag (一緒に写っているもの): square corners and a thin ink frame, like a small paper
 * tag, with ＋ (or a check once it is done). Pressed area ≥ 44pt.
 */
export function NameChip({
  name,
  done,
  doneLabel,
  onPress,
  a11yLabel,
}: {
  readonly name: string
  readonly done?: boolean
  readonly doneLabel?: string
  readonly onPress?: () => void
  readonly a11yLabel?: string
}) {
  const { colors } = useTheme()
  return (
    <PressableScale
      onPress={onPress}
      disabled={done}
      hitSlop={5}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? name}
      accessibilityState={{ disabled: done }}
      style={{
        minHeight: 34,
        paddingLeft: 9,
        paddingRight: 12,
        paddingVertical: 4,
        borderRadius: 1,
        borderWidth: 0.8,
        borderColor: done ? colors.rule : colors.ink,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <Icon
        name={done ? 'check' : 'plus'}
        size={12}
        color={done ? 'inkSecondary' : 'ink'}
      />
      <Text variant="name" color={done ? 'inkSecondary' : 'ink'}>
        {name}
        {done && doneLabel ? (
          <Text variant="caption" color="inkSecondary">
            {`  ${doneLabel}`}
          </Text>
        ) : null}
      </Text>
    </PressableScale>
  )
}

/** A text field for a memo (surface, field radius, sans 15). */
export function MemoField({
  style: _style,
  ...props
}: TextInputProps & { readonly placeholder: string }) {
  const { colors, platform } = useTheme()
  const scale = useTextScale()
  return (
    <TextInput
      multiline
      placeholderTextColor={colors.inkPlaceholder}
      accessibilityLabel={props.placeholder}
      {...props}
      style={{
        minHeight: 88,
        borderRadius: radius.radiusField,
        backgroundColor: colors.surface,
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 12,
        textAlignVertical: 'top',
        ...fontOf('sans', platform),
        fontSize: 15 * scale,
        lineHeight: 22 * scale,
        color: colors.ink,
      }}
    />
  )
}

/**
 * Joins the name line and the memo into the memo text (the first line is the item's name).
 * @param name - The first line.
 * @param memo - The rest.
 * @returns Memo text.
 */
function joinNameMemo(name: string, memo: string): string {
  return memo ? `${name}\n${memo}` : name
}

/**
 * 名前 · メモ: one field whose first line is the item's name, set in mincho as it is typed, and
 * whose next lines are the memo in the OS font. Return on the name line moves to the memo.
 * The two parts are two inputs drawn as one field, so each keeps its own type on every platform.
 */
export function NameMemoField({
  value,
  onChangeText,
}: {
  readonly value: string
  readonly onChangeText?: (text: string) => void
}) {
  const { colors, platform } = useTheme()
  const scale = useTextScale()
  const s = useSpace()
  const memoRef = useRef<TextInputInstance>(null)
  const [first = '', ...rest] = value.split('\n')
  const memo = rest.join('\n')
  return (
    <View
      style={{
        borderRadius: radius.radiusField,
        backgroundColor: colors.surface,
        paddingHorizontal: 14,
        paddingVertical: s('space2'),
      }}
    >
      <TextInput
        value={first}
        onChangeText={(t) =>
          onChangeText?.(joinNameMemo(t.replace(/\n/g, ' '), memo))
        }
        placeholder="名前"
        placeholderTextColor={colors.inkPlaceholder}
        accessibilityLabel="名前"
        accessibilityHint="1行目は品の名前になります"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => memoRef.current?.focus()}
        style={{
          ...fontOf('mincho', platform),
          fontSize: 18 * scale,
          lineHeight: 27 * scale,
          minHeight: 44,
          color: colors.ink,
          paddingVertical: 8,
        }}
      />
      <Rule />
      <TextInput
        ref={memoRef}
        multiline
        value={memo}
        onChangeText={(t) => onChangeText?.(joinNameMemo(first, t))}
        placeholder="覚えておきたいこと"
        placeholderTextColor={colors.inkPlaceholder}
        accessibilityLabel="メモ"
        style={{
          minHeight: 64,
          textAlignVertical: 'top',
          ...fontOf('sans', platform),
          fontSize: 15 * scale,
          lineHeight: 22 * scale,
          color: colors.ink,
          paddingTop: 10,
          paddingBottom: 6,
        }}
      />
    </View>
  )
}

/* --------------------------------------------------------------- sheets */

/** A row to choose in a sheet: an icon, a mincho name, a note, and a gold check when chosen. */
export function ChoiceRow({
  icon,
  name,
  note,
  tag,
  selected,
  disabled,
  onPress,
  trailing,
}: {
  readonly icon?: IconName
  readonly name: string
  readonly note?: string
  readonly tag?: string
  readonly selected?: boolean
  readonly disabled?: boolean
  readonly onPress?: () => void
  readonly trailing?: ReactNode
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={[name, tag, note].filter(Boolean).join('、')}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => ({
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        paddingVertical: s('space2') + 2,
        opacity: disabled ? 0.45 : 1,
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      {icon ? (
        <View style={{ width: 24, alignItems: 'center' }}>
          <Icon name={icon} size={20} color="inkSecondary" />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 1 }}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            columnGap: s('space2'),
          }}
        >
          <Text variant="name">{name}</Text>
          {tag ? (
            <Text variant="caption" color="gold" style={{ fontWeight: '600' }}>
              {tag}
            </Text>
          ) : null}
        </View>
        {note ? (
          <Text variant="caption" color="inkSecondary">
            {note}
          </Text>
        ) : null}
      </View>
      {trailing}
      <View style={{ width: 20, alignItems: 'center' }}>
        {selected ? <Icon name="check" size={18} color="gold" /> : null}
      </View>
    </Pressable>
  )
}

/* --------------------------------------------------------------- dialog */

/**
 * The confirmation before × throws something away, drawn as the OS alert on glass over the
 * dimmed card. Buttons stack with large text.
 */
export function CloseDialog({
  vm,
  onDiscard,
  onKeep,
}: {
  readonly vm: CloseDialogVM
  readonly onDiscard?: () => void
  readonly onKeep?: () => void
}) {
  const { colors, appearance } = useTheme()
  const stack = useTextScale() >= 1.3
  const fill =
    appearance === 'light' ? 'rgba(22,19,15,0.06)' : 'rgba(255,255,255,0.09)'
  const button = (
    label: string,
    color: 'shu' | 'ink',
    onPress?: () => void,
  ) => (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      style={{
        flex: stack ? undefined : 1,
        minHeight: 46,
        borderRadius: 23,
        backgroundColor: fill,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
      }}
    >
      <Text
        variant="subhead"
        color={color}
        align="center"
        style={{ fontWeight: '600' }}
      >
        {label}
      </Text>
    </PressableScale>
  )
  return (
    <View
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor:
          appearance === 'light' ? 'rgba(22,19,15,0.22)' : 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 28,
        zIndex: 40,
      }}
    >
      <Glass
        style={{
          width: '100%',
          maxWidth: 320,
          borderRadius: 30,
          padding: 20,
          gap: 16,
          backgroundColor:
            appearance === 'light'
              ? 'rgba(250,247,242,0.94)'
              : 'rgba(40,36,31,0.94)',
        }}
      >
        <View style={{ gap: 6 }}>
          <Text
            variant="body"
            align="center"
            accessibilityRole="header"
            style={{ fontWeight: '600' }}
          >
            {vm.title}
          </Text>
          <Text variant="footnote" color="inkSecondary" align="center">
            {vm.body}
          </Text>
        </View>
        <View
          style={{
            flexDirection: stack ? 'column' : 'row',
            gap: 8,
            borderTopWidth: 0,
            borderColor: colors.rule,
          }}
        >
          {/* The way back (書き続ける) at the left, closing at the right; stacked at large text,
              closing on top and the way back at the bottom, as iOS stacks an alert. */}
          {stack ? button(vm.discard, 'shu', onDiscard) : null}
          {button(vm.keep, 'ink', onKeep)}
          {stack ? null : button(vm.discard, 'shu', onDiscard)}
        </View>
      </Glass>
    </View>
  )
}
