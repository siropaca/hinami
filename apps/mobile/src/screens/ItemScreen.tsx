import { type Feeling, feelingLabel } from '@hinami/domain'
import { Pressable, View } from 'react-native'
import {
  GlassIconButton,
  SectionHeading,
  TextLink,
} from '../components/Controls'
import { FeelingRow } from '../components/FeelingStamp'
import { ItemThumb } from '../components/ItemThumb'
import { NavBar, navBarHeight } from '../components/NavBar'
import { OriginalPhoto } from '../components/Photo'
import { Rank } from '../components/Rank'
import { Screen, useContentWidth, useScreenWidth } from '../components/Screen'
import { Slip } from '../components/Slip'
import { Text } from '../components/Text'
import { useSpace } from '../theme/theme'
import type { ItemVM } from './types'

/** Props of ItemScreen. */
export interface ItemScreenProps {
  readonly vm: ItemVM
  readonly onBack?: () => void
  readonly onMore?: () => void
  /** 直す: opens the same page as when it was kept. */
  readonly onEdit?: () => void
  readonly onFeeling?: (f: Feeling) => void
  readonly onKind?: (kindId: string) => void
  readonly onMeal?: (mealId: string) => void
  readonly onItem?: (itemId: string) => void
}

/**
 * One item: the photo as taken, its name and kind, the feeling (changeable), where it ranks,
 * and the earlier records of the same item (前にも).
 */
export function ItemScreen({
  vm,
  onBack,
  onMore,
  onEdit,
  onFeeling,
  onKind,
  onMeal,
  onItem,
}: ItemScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const screen = useScreenWidth()
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        onBack={onBack}
        onMore={onMore}
        right={
          onEdit ? (
            <GlassIconButton icon="edit" label="直す" onPress={onEdit} />
          ) : null
        }
      />
      <Screen topSpace={navBarHeight + s('space2')}>
        {vm.photo ? (
          <OriginalPhoto
            photo={vm.photo}
            width={width}
            maxHeight={screen * 1.25}
          />
        ) : (
          <Slip
            name={vm.name ?? vm.kindName ?? ''}
            size={width}
            kind={vm.kindName}
          />
        )}
        <View style={{ marginTop: s('space4'), gap: 2 }}>
          <Text variant="title" accessibilityRole="header">
            {vm.name ?? vm.kindName}
          </Text>
          <Text variant="footnote" color="inkSecondary">
            {[vm.kindName, vm.subKind].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Pressable
          onPress={() => onMeal?.(vm.mealId)}
          accessibilityRole="link"
          style={{ marginTop: s('space2') }}
        >
          <Text variant="footnote" color="inkSecondary">
            {`${vm.place} · ${vm.when}`}
          </Text>
        </Pressable>

        <View style={{ marginTop: s('space6'), gap: s('space2') }}>
          <Text variant="footnote" color="inkSecondary">
            {vm.feeling ? '気持ち' : 'いかがでしたか'}
          </Text>
          <FeelingRow value={vm.feeling} onChange={onFeeling} />
        </View>

        {vm.rank && vm.kindId ? (
          <Pressable
            onPress={() => vm.kindId && onKind?.(vm.kindId)}
            accessibilityRole="button"
            style={{
              marginTop: s('space6'),
              flexDirection: 'row',
              alignItems: 'center',
              gap: s('space3'),
            }}
          >
            <Rank rank={vm.rank} size={30} />
            <View style={{ flex: 1 }}>
              <Text variant="name">{`${vm.kindName}の順位`}</Text>
              <Text variant="caption" color="inkSecondary">
                {vm.feeling ? `${feelingLabel[vm.feeling]}の中で` : ''}
              </Text>
            </View>
            <TextLink
              onPress={() => vm.kindId && onKind?.(vm.kindId)}
            >{`${vm.kindName}のページ`}</TextLink>
          </Pressable>
        ) : null}

        {vm.memo ? (
          <View style={{ marginTop: s('space6'), gap: s('space1') }}>
            <Text variant="footnote" color="inkSecondary">
              メモ
            </Text>
            <Text variant="subhead">{vm.memo}</Text>
          </View>
        ) : null}

        {vm.previous.length > 0 ? (
          <View style={{ marginTop: s('space8') }}>
            <SectionHeading title="前にも" note={`${vm.previous.length}回`} />
            {vm.previous.map((p) => (
              <Pressable
                key={p.itemId}
                onPress={() => onItem?.(p.itemId)}
                accessibilityRole="button"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s('space3'),
                  paddingVertical: s('space2'),
                }}
              >
                <ItemThumb t={p.thumb} size={46} />
                <View style={{ flex: 1 }}>
                  <Text variant="name">{p.date}</Text>
                  <Text variant="caption" color="inkSecondary">
                    {p.feeling
                      ? `${p.place} · ${feelingLabel[p.feeling]}`
                      : p.place}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
      </Screen>
    </View>
  )
}
