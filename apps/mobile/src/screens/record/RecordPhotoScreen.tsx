import { screenMargin } from '@hinami/design'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  type TextInputInstance,
  View,
} from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { OriginalPhoto } from '../../components/Photo'
import { useSpace, useTheme } from '../../theme/theme'
import { NameField } from './NameField'
import { CardBar, DarkTheme, JoinPill } from './parts'
import type { RecordFormVM, RecordItemVM, RecordMealVM } from './types'

/** Props of RecordPhotoScreen. */
export interface RecordPhotoScreenProps {
  readonly vm: RecordFormVM
  /** The item pressed on the record form. */
  readonly openKey: string
  readonly onName?: (key: string, name: string) => void
  readonly onClose?: () => void
}

/**
 * One item, large: its photo in the ratio it was taken and the name under it.
 * @returns Page.
 */
function PhotoPage({
  item,
  width,
  height,
  last,
  inputRef,
  onName,
  onNext,
}: {
  readonly item: RecordItemVM
  readonly width: number
  /** Room for the photo. */
  readonly height: number
  readonly last: boolean
  readonly inputRef: (input: TextInputInstance | null) => void
  readonly onName?: (name: string) => void
  readonly onNext: () => void
}) {
  const s = useSpace()
  const inner = width - screenMargin * 2
  return (
    <ScrollView
      style={{ width }}
      contentContainerStyle={{
        paddingHorizontal: screenMargin,
        paddingBottom: s('space8'),
        gap: s('space5'),
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {item.photo ? (
        <View style={{ alignItems: 'center' }}>
          <OriginalPhoto photo={item.photo} width={inner} maxHeight={height} />
        </View>
      ) : null}
      <NameField
        item={item}
        width={inner}
        asking={!item.name.trim()}
        last={last}
        inputRef={inputRef}
        onName={onName}
        onNext={onNext}
      />
    </ScrollView>
  )
}

/**
 * A photo of the record form, large, on dark paper as the camera's and the preview's: the photo
 * and its name under it, to name it while seeing it. Swiping goes to the next item to save (in the
 * page's order), and so does the keyboard's 次へ; the capsule says which meal it is in. What is
 * written is the form's: × goes back to the page with it.
 */
export function RecordPhotoScreen({
  vm,
  openKey,
  onName,
  onClose,
}: RecordPhotoScreenProps) {
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const pages: { item: RecordItemVM; meal: RecordMealVM }[] = vm.meals.flatMap(
    (meal) =>
      meal.items
        .filter((i) => i.photo && !i.removed && i.keptIn === undefined)
        .map((item) => ({ item, meal })),
  )
  const start = Math.max(
    0,
    pages.findIndex((p) => p.item.key === openKey),
  )
  const [at, setAt] = useState(start)
  const pager = useRef<ScrollViewInstance>(null)
  const inputs = useRef(new Map<string, TextInputInstance>()).current
  const width = frame.width
  // biome-ignore lint/correctness/useExhaustiveDependencies: opens at the item pressed, once
  useEffect(() => {
    pager.current?.scrollTo({ x: start * width, animated: false })
  }, [])
  const current = pages[at] ?? pages[0]
  return (
    <DarkTheme>
      <Paper>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <CardBar
            onClose={onClose}
            center={current ? <JoinPill join={current.meal.join} /> : null}
          />
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            style={{ flex: 1, marginTop: s('space3') }}
            onScroll={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / width)
              if (i !== at && i >= 0 && i < pages.length) setAt(i)
            }}
          >
            {pages.map(({ item }, i) => {
              const next = pages[i + 1]
              return (
                <PhotoPage
                  key={item.key}
                  item={item}
                  width={width}
                  height={frame.height * 0.5}
                  last={next === undefined}
                  inputRef={(input) => {
                    if (input) inputs.set(item.key, input)
                    else inputs.delete(item.key)
                  }}
                  onName={(name) => onName?.(item.key, name)}
                  onNext={() => {
                    if (!next) return
                    pager.current?.scrollTo({ x: (i + 1) * width })
                    inputs.get(next.item.key)?.focus()
                  }}
                />
              )
            })}
          </ScrollView>
        </KeyboardAvoidingView>
      </Paper>
    </DarkTheme>
  )
}

/**
 * The dark paper behind the large photo.
 * @returns Paper.
 */
function Paper({ children }: { readonly children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>{children}</View>
  )
}
