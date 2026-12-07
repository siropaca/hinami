import { phraseBreak, quietMotion, stampSize, textStyles } from '@hinami/design'
import { View } from 'react-native'
import { SectionHeading } from '../../components/Controls'
import { FadeIn, PressableScale } from '../../components/Motion'
import { NavBar } from '../../components/NavBar'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../../components/Ribbon'
import { Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale } from '../../theme/theme'
import { DrawnStamp } from './parts'
import type {
  AchievementListVM,
  AchievementOpens,
  AchievementTileVM,
  UnearnedStyle,
} from './types'

/** How the tiles are laid out: a grid of stamps, or rows (stamp beside the words) at large text. */
type TileLayout = 'grid' | 'rows'

/**
 * Delay before a tile's ring draws: after the tile has faded in.
 * @param index - Position among the tiles that appear together.
 * @returns Milliseconds.
 */
function ringDelay(index: number): number {
  return (
    Math.min(index, quietMotion.staggerMax) * quietMotion.staggerMs +
    quietMotion.enterMs
  )
}

/**
 * Where the selection ribbon lies beside a stamp in the grid: a little past its right edge, on the
 * fold side (measured out to the binding as SelectionRibbon does).
 */
const stampRibbonEdge = 17

/**
 * One achievement: the stamp (pressed, ring, or "?"), its name, and the count or date in words.
 * On the left page of a spread, the one open on the right page carries the selection ribbon
 * beside its stamp (at the row's end in rows).
 */
export function AchievementTile({
  tile,
  width,
  bleed = 0,
  layout,
  index,
  onPress,
  unearned,
}: {
  readonly tile: AchievementTileVM
  readonly width: number
  /** The names may use this much of the gap beside the cell (half on each side). */
  readonly bleed?: number
  readonly layout: TileLayout
  readonly index: number
  readonly onPress?: (id: string, opens: AchievementOpens) => void
  /** How a stamp not earned yet is drawn (a design option to compare). */
  readonly unearned?: UnearnedStyle
}) {
  const s = useSpace()
  const scale = useTextScale()
  const pressed = tile.state === 'pressed'
  const grid = layout === 'grid'
  const textWidth = grid
    ? width + bleed
    : width - stampSize.stampAchievement - s('space4')
  const perLine = Math.floor(textWidth / (textStyles.nameSmall.size * scale))
  const canOpen = tile.opens !== 'none'
  const selected = useSpreadSelected(tile.id)
  const words = (
    <View
      style={{
        gap: s(3),
        alignItems: layout === 'grid' ? 'center' : 'flex-start',
        flex: layout === 'rows' ? 1 : undefined,
      }}
    >
      <Text
        variant="nameSmall"
        align={grid ? 'center' : 'left'}
        color={pressed ? 'ink' : 'inkSecondary'}
        style={
          grid ? { width: textWidth, marginHorizontal: -bleed / 2 } : undefined
        }
      >
        {phraseBreak(tile.title, perLine)}
      </Text>
      {tile.note ? (
        <Text
          variant="caption2"
          color="inkSecondary"
          align={grid ? 'center' : 'left'}
          style={[
            { fontVariant: ['tabular-nums'] },
            grid ? { width: textWidth, marginHorizontal: -bleed / 2 } : null,
          ]}
        >
          {tile.note}
        </Text>
      ) : null}
    </View>
  )
  return (
    <FadeIn index={index}>
      <PressableScale
        disabled={!canOpen}
        onPress={() => onPress?.(tile.id, tile.opens)}
        accessible
        accessibilityRole={canOpen ? 'button' : undefined}
        accessibilityLabel={tile.a11yLabel}
        {...selectedA11y(selected)}
        accessibilityHint={
          canOpen
            ? tile.opens === 'prefectures'
              ? '都道府県の枠を開きます'
              : '段ごとのしるしを開きます'
            : undefined
        }
        style={
          layout === 'grid'
            ? { width, alignItems: 'center', gap: s('space2') }
            : { flexDirection: 'row', alignItems: 'center', gap: s('space4') }
        }
      >
        <View>
          <DrawnStamp
            stamp={tile.stamp}
            size={stampSize.stampAchievement}
            delay={ringDelay(index)}
            unearned={unearned}
          />
          {grid ? (
            <SelectionRibbon selected={selected} edge={stampRibbonEdge} />
          ) : null}
        </View>
        {words}
      </PressableScale>
      {grid ? null : <SelectionRibbon selected={selected} />}
    </FadeIn>
  )
}

/** Props of AchievementsScreen. */
export interface AchievementsScreenProps {
  readonly vm: AchievementListVM
  readonly onBack?: () => void
  readonly onOpen?: (id: string, opens: AchievementOpens) => void
  /**
   * The design option for stamps not earned yet (UnearnedStyle; build the vm with the same).
   * Not given, the list stays as it is.
   */
  readonly unearned?: UnearnedStyle
}

/**
 * しるしの一覧: every achievement drawn the same way, so the empty frames show what is left to fill.
 * 味わう / めぐる / シークレット; inside each, pressed newest first, then in progress, then the rest.
 * Stamps appear one after another and the red rings draw themselves.
 */
export function AchievementsScreen({
  vm,
  onBack,
  onOpen,
  unearned,
}: AchievementsScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const scale = useTextScale()
  const layout: TileLayout = scale >= 1.6 ? 'rows' : 'grid'
  const columns = scale >= 1.3 ? 2 : 3
  const gap = s('space3')
  const cell = Math.floor((width - gap * (columns - 1)) / columns)
  let index = 0
  return (
    <View style={{ flex: 1 }}>
      <NavBar onBack={onBack} />
      <Screen bar>
        <Text variant="titleLarge" accessibilityRole="header">
          しるし
        </Text>
        <Text
          variant="footnote"
          color="inkSecondary"
          style={{ marginTop: s('space2') }}
        >
          {vm.lead}
        </Text>
        {vm.groups.map((g) => (
          <View key={g.key} style={{ marginTop: s('space8') }}>
            {/* At the largest sizes the note goes under the heading, so the line keeps its width. */}
            <SectionHeading
              title={g.title}
              note={layout === 'rows' ? undefined : g.note}
            />
            {layout === 'rows' && g.note ? (
              <Text
                variant="caption"
                color="inkSecondary"
                style={{ marginTop: -s('space2'), marginBottom: s('space4') }}
              >
                {g.note}
              </Text>
            ) : null}
            <View
              style={
                layout === 'grid'
                  ? {
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      columnGap: gap,
                      rowGap: s('space6'),
                    }
                  : { gap: s('space5') }
              }
            >
              {g.tiles.map((t) => {
                const i = index
                index += 1
                return (
                  <AchievementTile
                    key={t.id}
                    tile={t}
                    width={layout === 'grid' ? cell : width}
                    bleed={gap}
                    layout={layout}
                    index={i}
                    onPress={onOpen}
                    unearned={unearned}
                  />
                )
              })}
            </View>
            {g.hidden ? (
              <Text
                variant="footnote"
                color="inkSecondary"
                style={g.tiles.length > 0 ? { marginTop: s('space6') } : null}
              >
                {g.hidden}
              </Text>
            ) : null}
          </View>
        ))}
      </Screen>
    </View>
  )
}
