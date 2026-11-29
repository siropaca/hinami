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
import { GlassIconButton, PrimaryButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { PressableScale } from '../../components/Motion'
import { Rule } from '../../components/Screen'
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
 * Stack.Screen options for a card that covers the screen (確認カード, 写真なしで残す, the picker).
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
}: {
  readonly onClose?: () => void
  readonly left?: ReactNode
  readonly center?: ReactNode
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
        <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
      </View>
    </View>
  )
}

/**
 * The card's one action at the bottom (完了, 残す), on paper that fades in above it so the page
 * can scroll under. It rides above the keyboard.
 */
export function CardFooter({
  label,
  onPress,
  disabled,
  note,
}: {
  readonly label: string
  readonly onPress?: () => void
  readonly disabled?: boolean
  readonly note?: string
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const s = useSpace()
  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingTop: s('space3'),
        paddingBottom: Math.max(insets.bottom, 12) + 4,
        backgroundColor: colors.paper,
        gap: s('space2'),
        boxShadow: `0 -16px 16px ${colors.paper}`,
      }}
    >
      {note ? (
        <Text variant="caption" color="inkSecondary" align="center">
          {note}
        </Text>
      ) : null}
      <PrimaryButton label={label} onPress={onPress} disabled={disabled} />
    </View>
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
 * Which meal the next record joins, as a glass capsule: the last prints and the label.
 * Drawn on the camera (dark) and at the top of 写真なしで残す.
 */
export function JoinPill({
  join,
  icon,
}: {
  readonly join: JoinVM
  readonly icon?: IconName
}) {
  const text = join.title ? `${join.label} · ${join.title}` : join.label
  return (
    <Glass style={{ borderRadius: 22, minHeight: 40, maxWidth: '100%' }}>
      <View
        accessible
        accessibilityLabel={text}
        style={{
          minHeight: 40,
          paddingLeft: join.thumbs.length > 0 ? 6 : 14,
          paddingRight: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {join.thumbs.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: 2 }}>
            {join.thumbs.map((t) => (
              <ItemThumb key={t.itemId} t={t} size={26} />
            ))}
          </View>
        ) : null}
        {icon ? <Icon name={icon} size={14} color="ink" /> : null}
        <Text variant="footnote" numberOfLines={1} maxFontSizeMultiplier={1.4}>
          <Text variant="footnote" style={{ fontWeight: '600' }}>
            {join.label}
          </Text>
          {join.title ? (
            <Text variant="footnote" color="inkSecondary">
              {`  ${join.title}`}
            </Text>
          ) : null}
        </Text>
      </View>
    </Glass>
  )
}

/* --------------------------------------------------------------- fields */

/**
 * One field of the page (種類, 場所, シェア), written like an annotation on the ruled line of an
 * album page: a small label in the margin and the value in mincho sitting on the rule below.
 * There is no ⌄: the whole row is pressed to change it. With large text the label sits above.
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
      accessibilityLabel={`${label}、${field.value}${field.badge ? `、${field.badge}` : ''}`}
      accessibilityHint={
        hint ??
        [field.note, onPress ? '押すと変えられます' : undefined]
          .filter(Boolean)
          .join('。')
      }
      style={({ pressed }) => ({
        minHeight: 44,
        flexDirection: stack ? 'column' : 'row',
        alignItems: stack ? 'stretch' : 'flex-end',
        gap: stack ? s(2) : s('space4'),
        paddingTop: s('space4'),
        paddingBottom: s('space2'),
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <Text
        variant="caption"
        color="inkSecondary"
        style={{
          width: stack ? undefined : 48,
          paddingBottom: stack ? 0 : large ? 4 : 2,
        }}
      >
        {label}
      </Text>
      <View style={{ flex: stack ? undefined : 1, gap: 1 }}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            columnGap: s('space2'),
          }}
        >
          <Text
            variant={large ? 'heading' : 'name'}
            color={field.pending ? 'inkSecondary' : 'ink'}
          >
            {field.value}
          </Text>
          {field.badge ? (
            <Text variant="caption" color="inkSecondary">
              {field.badge}
            </Text>
          ) : null}
        </View>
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
 * A name on a tag (一緒に写っているもの, names read from the photo): square corners and a thin ink
 * frame, like a small paper tag, with ＋ (or a check once it is done). Pressed area ≥ 44pt.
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

/** The search field of a sheet (surface, field radius). */
export function SearchField({
  value,
  onChangeText,
  placeholder,
  autoFocus,
}: {
  readonly value: string
  readonly onChangeText?: (t: string) => void
  readonly placeholder: string
  readonly autoFocus?: boolean
}) {
  const { colors, platform } = useTheme()
  const scale = useTextScale()
  return (
    <View
      style={{
        minHeight: 44,
        borderRadius: radius.radiusField,
        backgroundColor: colors.surface,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        gap: 8,
      }}
    >
      <Icon name="search" size={17} color="inkSecondary" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.inkSecondary}
        autoFocus={autoFocus}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        style={{
          flex: 1,
          ...fontOf('sans', platform),
          fontSize: 15 * scale,
          color: colors.ink,
          paddingVertical: 10,
        }}
      />
    </View>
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
      placeholderTextColor={colors.inkSecondary}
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
        placeholderTextColor={colors.inkSecondary}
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
        placeholderTextColor={colors.inkSecondary}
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

/** The heading row of a sheet: a mincho title, a note under it, and × at the right. */
export function SheetHeading({
  title,
  note,
  onClose,
}: {
  readonly title: string
  readonly note?: string
  readonly onClose?: () => void
}) {
  const s = useSpace()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s('space3'),
        paddingTop: s('space3'),
      }}
    >
      <View style={{ flex: 1, gap: s(2), paddingTop: 6 }}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {note ? (
          <Text variant="footnote" color="inkSecondary">
            {note}
          </Text>
        ) : null}
      </View>
      {onClose ? (
        <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
      ) : null}
    </View>
  )
}

/** A small label above a group of rows inside a sheet (ここで食べた). */
export function GroupLabel({
  title,
  note,
}: {
  readonly title: string
  readonly note?: string
}) {
  const s = useSpace()
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        columnGap: s('space2'),
        paddingTop: s('space6'),
        paddingBottom: s('space2'),
      }}
    >
      <Text variant="name" accessibilityRole="header">
        {title}
      </Text>
      {note ? (
        <Text variant="caption" color="inkSecondary">
          {note}
        </Text>
      ) : null}
    </View>
  )
}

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
          {button(vm.keep, 'ink', onKeep)}
          {button(vm.discard, 'shu', onDiscard)}
        </View>
      </Glass>
    </View>
  )
}
