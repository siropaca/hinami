import type { Feeling } from '@hinami/domain'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { TextLink } from '../components/Controls'
import { FeelingRow, FeelingStamp } from '../components/FeelingStamp'
import { FadeIn } from '../components/Motion'
import { NavBar, navBarHeight } from '../components/NavBar'
import { OriginalPhoto, Thumb } from '../components/Photo'
import {
  Rule,
  Screen,
  useContentWidth,
  useScreenWidth,
} from '../components/Screen'
import { Slip } from '../components/Slip'
import { Text } from '../components/Text'
import { useSpace } from '../theme/theme'
import type { MealVM } from './types'

/**
 * A feeling not given yet: one quiet line that opens the four stamps, so a meal of many items
 * is not a wall of frames.
 */
export function FeelingAsk({
  onChange,
}: {
  readonly onChange?: (f: Feeling) => void
}) {
  const s = useSpace()
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <TextLink variant="footnote" onPress={() => setOpen(true)}>
        気持ちを付ける
      </TextLink>
    )
  }
  return (
    <FadeIn style={{ gap: s('space2') }}>
      <Text variant="footnote" color="inkSecondary">
        いかがでしたか
      </Text>
      <FeelingRow onChange={onChange} />
    </FadeIn>
  )
}

/** Props of MealScreen. */
export interface MealScreenProps {
  readonly vm: MealVM
  readonly onBack?: () => void
  readonly onMore?: () => void
  readonly onItem?: (itemId: string) => void
  readonly onFeeling?: (itemId: string, f: Feeling) => void
  readonly onChooseShop?: () => void
  readonly onPhoto?: (photoId: string) => void
}

/**
 * The meal: when, where, and each item in the ratio it was taken, uncut. Items carry their
 * feeling as a pressed stamp, or the four stamps to answer.
 */
export function MealScreen({
  vm,
  onBack,
  onMore,
  onItem,
  onFeeling,
  onChooseShop,
  onPhoto,
}: MealScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const screen = useScreenWidth()
  return (
    <View style={{ flex: 1 }}>
      <NavBar onBack={onBack} onMore={onMore} />
      <Screen topSpace={navBarHeight + s('space2')}>
        <Text variant="footnote" color="inkSecondary">
          {vm.when}
        </Text>
        <Text
          variant="title"
          accessibilityRole="header"
          style={{ marginTop: s('space1') }}
        >
          {vm.title}
        </Text>
        {vm.area ? (
          <Text variant="footnote" color="inkSecondary">
            {vm.area}
          </Text>
        ) : null}
        {vm.placeType === 'area' ? (
          <TextLink onPress={onChooseShop} style={{ marginTop: s('space2') }}>
            店を選ぶ
          </TextLink>
        ) : null}
        {vm.memo ? (
          <Text variant="subhead" style={{ marginTop: s('space3') }}>
            {vm.memo}
          </Text>
        ) : null}

        <View style={{ marginTop: s('space6'), gap: s('space8') }}>
          {vm.items.map((it) => (
            <View key={it.id} style={{ gap: s('space3') }}>
              <Pressable
                onPress={() => onItem?.(it.id)}
                accessibilityRole="button"
                accessibilityLabel={`${it.name ?? it.kindName ?? ''}を開く`}
              >
                {it.photo ? (
                  <OriginalPhoto
                    photo={it.photo}
                    width={width}
                    maxHeight={screen * 1.25}
                  />
                ) : (
                  <Slip
                    name={it.name ?? it.kindName ?? ''}
                    size={width}
                    kind={it.kindName}
                  />
                )}
              </Pressable>
              <View style={{ gap: 2 }}>
                <Text variant="heading">{it.name ?? it.kindName}</Text>
                {it.name && it.kindName ? (
                  <Text variant="caption" color="inkSecondary">
                    {it.kindName}
                  </Text>
                ) : null}
              </View>
              {it.feeling ? (
                <View style={{ flexDirection: 'row' }}>
                  <FeelingStamp feeling={it.feeling} pressed static />
                </View>
              ) : (
                <FeelingAsk onChange={(f) => onFeeling?.(it.id, f)} />
              )}
              {it.memo ? <Text variant="subhead">{it.memo}</Text> : null}
            </View>
          ))}
        </View>

        {vm.mealPhotos.length > 0 ? (
          <View style={{ marginTop: s('space8'), gap: s('space3') }}>
            <Rule />
            <Text variant="footnote" color="inkSecondary">
              食事の写真 · お品書き、店の外観など
            </Text>
            <View style={{ flexDirection: 'row', gap: s('space1') + 2 }}>
              {vm.mealPhotos.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => onPhoto?.(p.id)}
                  accessibilityRole="imagebutton"
                >
                  <Thumb photo={p} size={76} />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </Screen>
    </View>
  )
}
