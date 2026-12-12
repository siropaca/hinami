import { screenMargin } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import { useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type TextInputInstance,
  View,
} from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { type MenuItem, MenuPanel } from '../../components/Menu'
import { FadeIn, PressableScale } from '../../components/Motion'
import { OriginalPhoto, Thumb } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import { PreviousLine } from '../../components/PreviousLine'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../../components/Ribbon'
import { Rule } from '../../components/Screen'
import { Slip } from '../../components/Slip'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { NameField } from './NameField'
import {
  CardBar,
  CardFooter,
  FieldRow,
  Fields,
  JoinPill,
  PlaceLine,
} from './parts'
import { AnswerPage } from './SpreadPages'
import type {
  RecordFormVM,
  RecordItemAction,
  RecordItemVM,
  RecordMealVM,
} from './types'

/** Props of RecordFormScreen. */
export interface RecordFormScreenProps {
  readonly vm: RecordFormVM
  readonly onName?: (key: string, name: string) => void
  readonly onKind?: (key: string) => void
  /** 場所を変更 of a meal. */
  readonly onPlace?: (mealId: string) => void
  readonly onPrevious?: (itemId: string) => void
  /** Opens the photo large, to name it and go on to the next. */
  readonly onPhoto?: (key: string) => void
  /** 外す / 戻す. */
  readonly onToggle?: (key: string) => void
  /** An action of an item's 「…」 (ほかの品とまとめる opens 品を選ぶ). */
  readonly onAction?: (key: string, action: RecordItemAction) => void
  /** まとめる on 「よく似た写真です」: joins the item to the one its photo is much like. */
  readonly onJoinTo?: (key: string, toKey: string) => void
  /** 前の食事とまとめる of a meal. */
  readonly onJoinEarlier?: (mealId: string) => void
  /** 記録を見る on a photo already recorded: the meal it is in. */
  readonly onKept?: (mealId: string) => void
  /** 再選択 at the left of 保存: the picker, with the photos on the page still chosen. */
  readonly onPickAgain?: () => void
  readonly onKeep?: () => void
  readonly onClose?: () => void
  /** Open the keyboard at once (写真なしで記録; off in the gallery). */
  readonly autoFocus?: boolean
  /** A 「…」 menu open from the start (the gallery): an item's key, or meal:<id>. */
  readonly menu?: string
}

/** Size of the photo, or of the slip in its place. */
const slotSize = 104

/** Size of a photo that is not recorded (taken out, already recorded): it steps back. */
const quietSize = 56

/** How far each photo folded into an item stands out from under its photo. */
const stackStep = 6

/**
 * Whether an item will be saved.
 * @param i - The item.
 * @returns True unless taken out or already recorded.
 */
function saving(i: RecordItemVM): boolean {
  return !i.removed && i.keptIn === undefined
}

/**
 * The words of an item's 「…」.
 * @param action - The action.
 * @returns Its label, symbol and what it does.
 */
function actionItem(action: RecordItemAction): Omit<MenuItem, 'onPress'> {
  if (action === 'join')
    return {
      label: 'ほかの品とまとめる',
      icon: 'merge',
      hint: '同じ品の写真を、1品にまとめます',
    }
  if (action === 'cut')
    return {
      label: 'ここから新しい食事にする',
      icon: 'split',
      hint: 'この品から下を、別の食事にします',
    }
  if (action === 'unfold')
    return {
      label: '写真を別々の品にする',
      icon: 'photos',
      hint: 'まとめた写真を、1枚ずつの品に戻します',
    }
  return {
    label: '外す',
    icon: 'exclude',
    hint: 'この写真は記録しません',
    // The photo is not saved: destructive, in shu.
    destructive: true,
  }
}

/**
 * An item's 「…」, at the right of its name's label line, opening its glass menu under it (ほかの品
 * とまとめる, ここから新しい食事にする, 写真を別々の品にする, 外す). 外す is in it rather than a word
 * of its own beside it (2026-12-12, the maker: 外すは3点メニューのなかにいれる).
 * @returns Menu button.
 */
function MoreMenu({
  label,
  items,
  open,
  onToggle,
}: {
  /** Read aloud: whose menu it is. */
  readonly label: string
  readonly items: readonly MenuItem[]
  readonly open: boolean
  readonly onToggle: () => void
}) {
  return (
    <View>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={10}
        style={({ pressed }) => ({
          width: 32,
          height: 28,
          alignItems: 'flex-end',
          justifyContent: 'center',
          opacity: pressed ? 0.5 : 1,
        })}
      >
        <Icon name="more" size={20} color="inkSecondary" />
      </Pressable>
      {open ? (
        <MenuPanel
          items={items}
          onDone={onToggle}
          style={{ top: 34, right: 0 }}
        />
      ) : null}
    </View>
  )
}

/**
 * Which meal, as the capsule the camera and the preview use. When the meal can be joined to the
 * meal before, the capsule is its menu (▾, 前の食事とまとめる), opening under it. The topmost
 * meal's capsule stands in the top bar.
 * @returns Capsule.
 */
function MealCapsule({
  meal,
  menuOpen,
  onMenu,
  onJoinEarlier,
}: {
  readonly meal: RecordMealVM
  readonly menuOpen: boolean
  readonly onMenu: () => void
  readonly onJoinEarlier?: (mealId: string) => void
}) {
  return (
    <View style={{ maxWidth: '100%' }}>
      <JoinPill
        join={meal.join}
        onPress={meal.canJoinEarlier ? onMenu : undefined}
        a11yHint={meal.canJoinEarlier ? '食事の操作を開きます' : undefined}
      />
      {menuOpen && meal.canJoinEarlier ? (
        <MenuPanel
          items={[
            {
              label: '前の食事とまとめる',
              icon: 'merge',
              hint: 'この食事を、下の食事に入れます',
              onPress: () => onJoinEarlier?.(meal.id),
            },
          ]}
          onDone={onMenu}
          style={{ top: 48, left: 0 }}
        />
      ) : null}
    </View>
  )
}

/**
 * What stands left of the name: the photo picked (pressed, it opens large), with the photos folded
 * into it standing out from under it like a stack of prints; else the slip as it will stand in
 * 日々, written while the name is typed. Before anything is typed its place waits the way an album
 * keeps an empty place: four photo corners and the symbol faintly between them. The slip is never
 * named on screen: the name filling the frame says what it is.
 * @returns Photo, slip or slot.
 */
function Slot({
  item,
  onPhoto,
}: {
  readonly item: RecordItemVM
  readonly onPhoto?: () => void
}) {
  if (item.photo) {
    const stack = item.more.length
    return (
      <PressableScale
        onPress={onPhoto}
        accessibilityRole="button"
        accessibilityLabel={
          stack > 0 ? `写真${stack + 1}枚、大きく見る` : '写真を大きく見る'
        }
        style={{
          width: slotSize + stack * stackStep,
          height: slotSize + stack * stackStep,
        }}
      >
        {item.more
          .map((m, i) => ({ p: m.photo, key: m.key, i }))
          .reverse()
          .map(({ p, key, i }) => (
            <View
              key={key}
              style={{
                position: 'absolute',
                left: (i + 1) * stackStep,
                top: (i + 1) * stackStep,
              }}
            >
              <Thumb photo={p} size={slotSize} />
            </View>
          ))}
        <Thumb photo={item.photo} size={slotSize} zoomable />
      </PressableScale>
    )
  }
  return (
    <View importantForAccessibility="no-hide-descendants">
      {item.slipName ? (
        <Slip name={item.slipName} size={slotSize} group={item.kindGroup} />
      ) : (
        <PhotoCorners size={slotSize} />
      )}
    </View>
  )
}

/**
 * A photo that will not be saved, stepped back to a small print: taken out (この写真は記録しません,
 * 戻す) or already recorded (この写真はもう記録しています, 記録を見る). The OS picker cannot leave
 * recorded photos out, so they are told here and never saved twice.
 * @returns Row.
 */
function QuietRow({
  item,
  onToggle,
  onKept,
}: {
  readonly item: RecordItemVM
  readonly onToggle?: () => void
  readonly onKept?: () => void
}) {
  const s = useSpace()
  const kept = item.keptIn !== undefined
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: s('space4') }}
    >
      {item.photo ? (
        <View style={{ opacity: kept ? 0.55 : 0.35 }}>
          <Thumb photo={item.photo} size={quietSize} />
        </View>
      ) : null}
      <Text variant="footnote" color="inkSecondary" style={{ flex: 1 }}>
        {kept ? 'この写真はもう記録しています' : 'この写真は記録しません'}
      </Text>
      {kept ? (
        <TextLink onPress={onKept}>記録を見る</TextLink>
      ) : (
        <TextLink onPress={onToggle}>戻す</TextLink>
      )}
    </View>
  )
}

/**
 * Said over an item whose photo is much like another on the page (the same plate shot twice),
 * wherever that one is: its photo, small, so it is seen which one, and まとめる to join them.
 * @returns Line.
 */
function SimilarLine({
  photo,
  onJoin,
}: {
  readonly photo: Photo
  readonly onJoin?: () => void
}) {
  const s = useSpace()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        marginBottom: s('space3'),
      }}
    >
      <Thumb photo={photo} size={28} />
      <Text variant="caption" color="inkSecondary" style={{ flex: 1 }}>
        この写真とよく似ています
      </Text>
      <TextLink onPress={onJoin}>まとめる</TextLink>
    </View>
  )
}

/** What an item's block needs from the page. */
interface ItemProps extends RecordFormScreenProps {
  readonly item: RecordItemVM
  /** The next name to write after this one (次へ), if any. */
  readonly next?: string
  readonly inputs: Map<string, TextInputInstance>
  readonly openMenu?: string
  readonly setMenu: (menu: string | undefined) => void
}

/**
 * One item of the page, laid out as the record form always was: the photo (or the name in its
 * place) on the left, the name on the right, the kind under them, and 前にも when the name was
 * recorded before. The item's 「…」 (外す in it, last) stands at the right end. A photo much like another
 * one on the page says so, with that photo small and まとめる beside it.
 * @returns Item.
 */
function ItemBlock(props: ItemProps) {
  const {
    item,
    next,
    inputs,
    openMenu,
    setMenu,
    onName,
    onKind,
    onPrevious,
    onPhoto,
    onToggle,
    onAction,
    onJoinTo,
    onKept,
    autoFocus,
  } = props
  const s = useSpace()
  const stack = useTextScale() >= 1.3
  const frame = useSafeAreaFrame()
  const fieldWidth = frame.width - 40 - (stack ? 0 : slotSize + 16)
  if (!saving(item))
    return (
      <QuietRow
        item={item}
        onToggle={() => onToggle?.(item.key)}
        onKept={() => item.keptIn && onKept?.(item.keptIn)}
      />
    )
  const menuOpen = openMenu === item.key
  const trailing =
    item.actions.length > 0 ? (
      <MoreMenu
        label="品の操作"
        open={menuOpen}
        onToggle={() => setMenu(menuOpen ? undefined : item.key)}
        items={item.actions.map((a) => ({
          ...actionItem(a),
          onPress: () => onAction?.(item.key, a),
        }))}
      />
    ) : null
  return (
    <View>
      {item.similar ? (
        <SimilarLine
          photo={item.similar.photo}
          onJoin={() => item.similar && onJoinTo?.(item.key, item.similar.key)}
        />
      ) : null}
      <View
        style={{
          flexDirection: stack ? 'column' : 'row',
          alignItems: 'flex-start',
          gap: s('space4'),
          // The item's menu opens from here down over the kind's field.
          zIndex: menuOpen ? 1 : undefined,
        }}
      >
        <Slot item={item} onPhoto={() => onPhoto?.(item.key)} />
        <View style={{ flex: stack ? undefined : 1, alignSelf: 'stretch' }}>
          <NameField
            item={item}
            width={fieldWidth}
            last={next === undefined}
            trailing={trailing}
            autoFocus={autoFocus}
            inputRef={(input) => {
              if (input) inputs.set(item.key, input)
              else inputs.delete(item.key)
            }}
            onName={(name) => onName?.(item.key, name)}
            onNext={() => {
              if (next) inputs.get(next)?.focus()
            }}
          />
        </View>
      </View>
      <View style={{ marginTop: s('space4') }}>
        <Fields>
          <FieldRow
            label="種類"
            field={item.kind}
            onPress={() => onKind?.(item.key)}
            large
          />
        </Fields>
      </View>
      {item.previous ? (
        <View style={{ marginTop: s('space2') }}>
          <PreviousLine
            text={item.previous.text}
            onPress={() => item.previous && onPrevious?.(item.previous.itemId)}
          />
        </View>
      ) : null}
    </View>
  )
}

/**
 * A row of the left page of the spread: the photo or the name in its place, the name and the
 * kind as text. Pressed, it opens on the right page, where it is written and its 「…」 is.
 * @returns Row.
 */
function IndexRow({
  item,
  onSelect,
  onToggle,
  onKept,
}: {
  readonly item: RecordItemVM
  readonly onSelect: () => void
  readonly onToggle?: () => void
  readonly onKept?: () => void
}) {
  const s = useSpace()
  const selected = useSpreadSelected(item.key)
  if (!saving(item))
    return <QuietRow item={item} onToggle={onToggle} onKept={onKept} />
  const size = quietSize + 16
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: s('space3') }}
    >
      <Pressable
        onPress={onSelect}
        accessibilityRole="button"
        accessibilityLabel={item.name || item.kind.value}
        {...selectedA11y(selected)}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space3'),
          opacity: pressed ? 0.6 : 1,
        })}
      >
        {item.photo ? (
          <Thumb photo={item.photo} size={size} />
        ) : (
          <View importantForAccessibility="no-hide-descendants">
            {item.slipName ? (
              <Slip name={item.slipName} size={size} group={item.kindGroup} />
            ) : (
              <PhotoCorners size={size} />
            )}
          </View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text
            variant="name"
            color={item.name ? 'ink' : 'inkPlaceholder'}
            numberOfLines={2}
          >
            {item.name || '名前'}
          </Text>
          <Text
            variant="caption"
            color={item.kind.placeholder ? 'inkPlaceholder' : 'inkSecondary'}
          >
            {item.kind.value}
          </Text>
        </View>
      </Pressable>
      <SelectionRibbon selected={selected} />
    </View>
  )
}

/** What the page needs to draw its meals. */
interface PageProps extends RecordFormScreenProps {
  /** On the left page of a spread: rows only, written on the right page. */
  readonly index?: boolean
  readonly onSelect?: (key: string) => void
}

/**
 * The page: the top bar with the topmost meal's capsule and ×, and under it the meals, newest
 * first, each with its capsule, its place and its items. The capsule in the top bar becomes the capsule of the meal scrolled under it, as a list's section header stays.
 * @returns Page.
 */
function FormPage(props: PageProps) {
  const { vm, index, onPlace, onSelect, onToggle, onKept } = props
  const s = useSpace()
  const [openMenu, setMenu] = useState<string | undefined>(props.menu)
  const [pinned, setPinned] = useState(0)
  const tops = useRef<number[]>([])
  const inputs = useRef(new Map<string, TextInputInstance>()).current
  const order = vm.meals.flatMap((m) => m.items).filter(saving)
  const nextOf = (key: string) =>
    order[order.findIndex((i) => i.key === key) + 1]?.key
  const top = vm.meals[pinned] ?? vm.meals[0]
  const capsule = (meal: RecordMealVM) => (
    <MealCapsule
      meal={meal}
      menuOpen={openMenu === `meal:${meal.id}`}
      onMenu={() =>
        setMenu(openMenu === `meal:${meal.id}` ? undefined : `meal:${meal.id}`)
      }
      onJoinEarlier={(id) => {
        setMenu(undefined)
        props.onJoinEarlier?.(id)
      }}
    />
  )
  return (
    <>
      <View style={{ zIndex: 10 }}>
        <CardBar
          closable={!index}
          onClose={props.onClose}
          center={top ? capsule(top) : null}
        />
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: s('space3'),
          paddingBottom: s('space8'),
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y
          const at = tops.current.reduce(
            (found, t, k) => (k > 0 && t <= y ? k : found),
            0,
          )
          if (at !== pinned) setPinned(at)
        }}
      >
        {vm.meals.map((meal, mi) => {
          const menuHere =
            openMenu === `meal:${meal.id}` ||
            meal.items.some((i) => i.key === openMenu)
          return (
            <View
              key={meal.id}
              onLayout={(e) => {
                tops.current[mi] = e.nativeEvent.layout.y
              }}
              style={{
                marginTop: mi === 0 ? 0 : s('space10'),
                zIndex: menuHere ? 20 : undefined,
              }}
            >
              <FadeIn index={mi}>
                {mi > 0 ? (
                  <View
                    style={{
                      alignItems: 'center',
                      marginBottom: s('space4'),
                      zIndex: 20,
                    }}
                  >
                    {capsule(meal)}
                  </View>
                ) : null}
                <PlaceLine
                  name={meal.place.value}
                  dim={meal.place.placeholder || meal.place.pending}
                  notes={meal.place.note ? [meal.place.note] : []}
                  locked={meal.placeLocked}
                  onPress={() => onPlace?.(meal.id)}
                />
                {/* The capsule and the place line are the meal's head, not a row to fill in: no rule
                    under them. A row written or chosen sits on its own rule (the name on its ink
                    line, the kind on the rule under it); items are parted by room. */}
                {meal.items.map((item, ii) => (
                  <View
                    key={item.key}
                    style={{
                      zIndex: openMenu === item.key ? 20 : undefined,
                      marginTop:
                        index || ii === 0
                          ? index
                            ? s('space3')
                            : s('space5')
                          : s('space8'),
                    }}
                  >
                    {index ? (
                      <IndexRow
                        item={item}
                        onSelect={() => onSelect?.(item.key)}
                        onToggle={() => onToggle?.(item.key)}
                        onKept={() => item.keptIn && onKept?.(item.keptIn)}
                      />
                    ) : (
                      <ItemBlock
                        {...props}
                        item={item}
                        next={nextOf(item.key)}
                        inputs={inputs}
                        openMenu={openMenu}
                        setMenu={setMenu}
                        onAction={(key, a) => {
                          setMenu(undefined)
                          props.onAction?.(key, a)
                        }}
                      />
                    )}
                    {/* A row without fields (the spread's index, a photo not saved) sits on a rule
                        of its own. */}
                    {index || !saving(item) ? (
                      <Rule style={{ marginTop: s('space3') }} />
                    ) : null}
                  </View>
                ))}
              </FadeIn>
            </View>
          )
        })}
      </ScrollView>
    </>
  )
}

/**
 * The page's foot: 保存, read with how many items it keeps (12品を保存), and what is missing said
 * above it until it can be saved. Photos picked have 再選択 at its left, back to the picker with
 * the photos on the page still chosen (2026-12-12, the maker: 写真を選び直すは保存の左において、
 * 再選択にして; before, a gold word at the page's end, found only by scrolling to it).
 * @returns Footer.
 */
function KeepFooter({
  vm,
  onKeep,
  onPickAgain,
}: {
  readonly vm: RecordFormVM
  readonly onKeep?: () => void
  readonly onPickAgain?: () => void
}) {
  return (
    <CardFooter
      label={vm.editing ? '完了' : '保存'}
      a11yLabel={
        !vm.editing && vm.count > 1 ? `${vm.count}品を保存` : undefined
      }
      onPress={onKeep}
      disabled={!vm.canKeep}
      note={vm.keepNote}
      secondary={
        vm.picked
          ? {
              label: '再選択',
              a11yHint: '写真の選択に戻ります',
              onPress: onPickAgain,
            }
          : undefined
      }
    />
  )
}

/**
 * The record form, where 写真を選択 (any number of photos) and 写真なしで記録 land: one page, with
 * no title. The photos fall into meals by when and where they were taken, newest first. Each meal
 * has its capsule (which meal: 新しい食事, 昨日の新しい食事, いまの食事, 昨日の食事に足す) and its
 * place at its head, and its items under it, laid out as one item always was: the photo on the
 * left, the name on the right, the kind under them. Time is never shown. The keyboard's 次へ goes
 * to the next name. A meal or an item fixes how they were grouped from its 「…」. One photo looks as
 * the form always did, with its place above the name; without a photo the name is set in the
 * photo's place.
 */
export function RecordFormScreen(props: RecordFormScreenProps) {
  const { vm, onKeep, onPickAgain } = props
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FormPage {...props} />
        <KeepFooter vm={vm} onKeep={onKeep} onPickAgain={onPickAgain} />
      </KeyboardAvoidingView>
    </View>
  )
}

/** Props of RecordFormSpread. */
export interface RecordFormSpreadProps extends RecordFormScreenProps {
  /** The item open on the right page (the next to write unless another was pressed). */
  readonly selectedKey?: string
}

/**
 * The record form across a spread (iPhone Duo, open like a book; direction.md "全面を覆う画面"):
 * the page on the left (meals, places, the items as rows), and on the right page the item pressed,
 * written there (its photo, the name, the kind), with 保存 at its bottom and × in the side band.
 * One photo has the same two pages.
 * @returns Spread.
 */
export function RecordFormSpread(props: RecordFormSpreadProps) {
  const {
    vm,
    onKeep,
    onPickAgain,
    onClose,
    onName,
    onKind,
    onPrevious,
    onAction,
    autoFocus,
  } = props
  const { colors } = useTheme()
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const items = vm.meals.flatMap((m) => m.items)
  const first = items.find((i) => i.ask) ?? items.find(saving)
  const [chosen, setChosen] = useState(props.selectedKey)
  const [menuOpen, setMenuOpen] = useState(false)
  const open = items.find((i) => i.key === chosen && saving(i)) ?? first
  const width = frame.width - screenMargin * 2
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Spread
        selected={open?.key}
        left={
          <View style={{ flex: 1, backgroundColor: colors.paper }}>
            <FormPage {...props} index onSelect={setChosen} />
          </View>
        }
        right={
          <AnswerPage
            onClose={onClose}
            footer={
              <KeepFooter vm={vm} onKeep={onKeep} onPickAgain={onPickAgain} />
            }
          >
            {open ? (
              <View key={open.key} style={{ gap: s('space5') }}>
                {open.photo ? (
                  <SpreadPhoto
                    photo={open.photo}
                    width={width}
                    maxHeight={frame.height * 0.4}
                  />
                ) : null}
                <View style={{ zIndex: menuOpen ? 1 : undefined }}>
                  <NameField
                    item={open}
                    width={width}
                    last
                    autoFocus={autoFocus}
                    onName={(name) => onName?.(open.key, name)}
                    trailing={
                      open.actions.length > 0 ? (
                        <MoreMenu
                          label="品の操作"
                          open={menuOpen}
                          onToggle={() => setMenuOpen(!menuOpen)}
                          items={open.actions.map((a) => ({
                            ...actionItem(a),
                            onPress: () => {
                              setMenuOpen(false)
                              onAction?.(open.key, a)
                            },
                          }))}
                        />
                      ) : null
                    }
                  />
                </View>
                <View>
                  <Fields>
                    <FieldRow
                      label="種類"
                      field={open.kind}
                      onPress={() => onKind?.(open.key)}
                      large
                    />
                  </Fields>
                  {open.previous ? (
                    <View style={{ marginTop: s('space2') }}>
                      <PreviousLine
                        text={open.previous.text}
                        onPress={() =>
                          open.previous && onPrevious?.(open.previous.itemId)
                        }
                      />
                    </View>
                  ) : null}
                </View>
              </View>
            ) : null}
          </AnswerPage>
        }
      />
    </View>
  )
}

/**
 * The photo of the item open on the right page, in the ratio it was taken.
 * @returns Photo.
 */
function SpreadPhoto({
  photo,
  width,
  maxHeight,
}: {
  readonly photo: Photo
  readonly width: number
  readonly maxHeight: number
}) {
  return (
    <View style={{ alignItems: 'center' }}>
      <OriginalPhoto photo={photo} width={width} maxHeight={maxHeight} />
    </View>
  )
}

/**
 * The left page of the form's spread on its own: it stays when a sheet opened from the form (種類,
 * 場所の変更) is laid on the right page.
 * @returns Page.
 */
export function RecordFormLeftPage({ vm }: { readonly vm: RecordFormVM }) {
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <FormPage vm={vm} index />
    </View>
  )
}
