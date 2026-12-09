import { line, radius, stampSize } from '@hinami/design'
import { feelingLabel } from '@hinami/domain'
import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { SectionHeading, TextLink } from '../components/Controls'
import { ItemThumb } from '../components/ItemThumb'
import { NavBar } from '../components/NavBar'
import { Thumb } from '../components/Photo'
import { Rank } from '../components/Rank'
import { Screen, useContentWidth } from '../components/Screen'
import { Slip } from '../components/Slip'
import { AchievementStamp } from '../components/Stamp'
import { Text } from '../components/Text'
import { useSpace, useTheme } from '../theme/theme'
import type { KindPageVM, RankEntryVM, RankTierVM } from './types'

/** Fine-kind chips (すべて · 浅煎り · 深煎り). They change the view, not the ranking. */
export function SubKindChips({
  subKinds,
  value,
  onChange,
}: {
  readonly subKinds: readonly string[]
  readonly value?: string
  readonly onChange?: (sub?: string) => void
}) {
  const { colors } = useTheme()
  const all: (string | undefined)[] = [undefined, ...subKinds]
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
    >
      {all.map((sub) => {
        const on = sub === value
        return (
          <Pressable
            key={sub ?? 'all'}
            onPress={() => onChange?.(sub)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{
              height: 34,
              paddingHorizontal: 14,
              borderRadius: 17,
              borderWidth: 1,
              borderColor: on ? colors.gold : colors.rule,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              variant="footnote"
              color={on ? 'gold' : 'inkSecondary'}
              style={{ fontWeight: on ? '600' : '400' }}
            >
              {sub ?? 'すべて'}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

/**
 * One ranked line: 1位, the print, the name and where. The rank column is kept only when the
 * tier has a number to show (numbered); a tier of items not compared yet starts at the edge.
 */
export function RankRow({
  e,
  numbered = true,
  onPress,
}: {
  readonly e: RankEntryVM
  readonly numbered?: boolean
  readonly onPress?: (itemId: string) => void
}) {
  const s = useSpace()
  return (
    <Pressable
      onPress={() => onPress?.(e.itemId)}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        paddingVertical: s('space2'),
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {numbered ? <Rank rank={e.rank} size={32} width={52} /> : null}
      <ItemThumb t={e.thumb} size={54} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="name" numberOfLines={1}>
          {e.times && e.times > 1 ? `${e.name}  ×${e.times}` : e.name}
        </Text>
        <Text variant="caption" color="inkSecondary" numberOfLines={1}>
          {`${e.place} · ${e.date}`}
        </Text>
      </View>
    </Pressable>
  )
}

/** Entries shown before folding (top three of 大好き and 好き). */
const shownPerTier = 3

/**
 * Whether a tier has at least one item with a number (decided or tentative).
 * @param t - The tier.
 * @returns True when the tier needs the rank column.
 */
function hasNumber(t: RankTierVM): boolean {
  return t.entries.some((e) => e.rank.value !== undefined)
}

/**
 * 自分の順位: tiers by feeling, decided ranks in gold, tentative in pale ink, uncompared bare.
 * A tier with no number at all drops the rank column, so its prints start at the edge.
 * Only the top of 大好き and 好き shows; the rest folds.
 */
export function Ranking({
  tiers,
  onItem,
  initialOpen = false,
}: {
  readonly tiers: readonly RankTierVM[]
  readonly onItem?: (itemId: string) => void
  readonly initialOpen?: boolean
}) {
  const s = useSpace()
  const [open, setOpen] = useState(initialOpen)
  const head = tiers.filter((t) => t.feeling === 'love' || t.feeling === 'like')
  const rest = tiers.filter(
    (t) => !(t.feeling === 'love' || t.feeling === 'like'),
  )
  const hidden =
    head.reduce((n, t) => n + Math.max(0, t.entries.length - shownPerTier), 0) +
    rest.reduce((n, t) => n + t.entries.length, 0)
  const visible = open ? tiers : head
  if (!tiers.some((t) => t.feeling !== undefined)) return <RankingWaiting />
  // Nothing compared yet, though some tier has two items to compare: say how numbers appear.
  const unnumbered = !tiers.some(hasNumber)
  const comparable = tiers.some(
    (t) => t.feeling !== undefined && t.entries.length > 1,
  )
  return (
    <View style={{ gap: s('space4') }}>
      {unnumbered && comparable ? (
        <Text variant="footnote" color="inkSecondary">
          同じ好みの品どうしを比べると、1位から順位が付きます。
        </Text>
      ) : null}
      {visible.map((t) => (
        <View key={t.label} style={{ gap: s('space1') }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              gap: s('space2'),
            }}
          >
            <Text variant="name" accessibilityRole="header">
              {t.label}
            </Text>
            <Text
              variant="caption"
              color="inkSecondary"
            >{`${t.entries.length}品`}</Text>
          </View>
          {(open ? t.entries : t.entries.slice(0, shownPerTier)).map((e) => (
            <RankRow
              key={e.itemId}
              e={e}
              numbered={hasNumber(t)}
              onPress={onItem}
            />
          ))}
        </View>
      ))}
      {hidden > 0 && !open ? (
        <TextLink
          onPress={() => setOpen(true)}
          style={{ alignSelf: 'flex-end' }}
        >{`ほか${hidden}品を見る`}</TextLink>
      ) : null}
    </View>
  )
}

/**
 * 自分の順位 before any feeling: the page keeps its place, with ruled guides where the first
 * ranks will be printed, and one sentence on how they appear.
 * @returns Waiting ranking.
 */
export function RankingWaiting() {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ gap: s('space3') }}>
      {[1].map((n) => (
        <View
          key={n}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <Text
            variant="heading"
            color="rule"
            style={{ width: 52, textAlign: 'center' }}
          >
            {`${n}位`}
          </Text>
          <View
            style={{
              width: 54,
              height: 54,
              borderRadius: radius.radiusPhoto,
              borderWidth: 1,
              borderColor: colors.rule,
              borderStyle: 'dashed',
            }}
          />
          <View style={{ flex: 1, gap: 8 }}>
            <View
              style={{ height: 1, backgroundColor: colors.rule, width: '70%' }}
            />
            <View
              style={{ height: 1, backgroundColor: colors.rule, width: '45%' }}
            />
          </View>
        </View>
      ))}
      <Text variant="footnote" color="inkSecondary">
        好みを付けると、ここに順位が並びます。大好きや好きの品どうしを比べると、1位が決まります。
      </Text>
    </View>
  )
}

/** Props of KindPageScreen. */
export interface KindPageScreenProps {
  readonly vm: KindPageVM
  /** Start with every tier of the ranking unfolded. */
  readonly rankingOpen?: boolean
  readonly sub?: string
  readonly onSub?: (sub?: string) => void
  readonly onBack?: () => void
  readonly onMore?: () => void
  readonly onItem?: (itemId: string) => void
  readonly onPending?: () => void
  readonly onCompare?: () => void
  readonly onNotRight?: () => void
  readonly onStamp?: (id: string) => void
  /** Show the PHASE 2 sections (まえがき, 次に試す). Their place is decided; PHASE 1 does not build them. */
  readonly showLater?: boolean
}

/**
 * 種類のページ: one book of the user's taste for a kind. From the top: the cover (いまのいちばん),
 * fine kinds, items still waiting for a feeling, the preface, what to try next, the ranking,
 * this page's stamps, and every record (same names folded together).
 */
export function KindPageScreen(props: KindPageScreenProps) {
  const { vm } = props
  const { colors } = useTheme()
  const s = useSpace()
  const width = useContentWidth()
  // The cover spans the page's width, as every photo of a page opened to look at (direction.md
  // "写真").
  const cover = width
  // Before any feeling, what the person has kept comes first; the ranking waits in one line.
  const waiting = !vm.ranking.some((t) => t.feeling !== undefined)
  const records = (
    <View style={{ marginTop: s('space8') }}>
      <SectionHeading title="すべての記録" note={`${vm.count}品`} />
      <View style={{ gap: s('space1') }}>
        {vm.records.map((r) => (
          <Pressable
            key={r.key}
            onPress={() => props.onItem?.(r.itemId)}
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: s('space3'),
              paddingVertical: s('space2'),
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <ItemThumb t={r.thumb} size={46} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text variant="name" numberOfLines={1}>
                {r.count > 1 ? `${r.name}  ×${r.count}` : r.name}
              </Text>
              <Text variant="caption" color="inkSecondary" numberOfLines={1}>
                {r.feeling ? `${r.note} · ${feelingLabel[r.feeling]}` : r.note}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  )
  const ranking =
    vm.ranking.length > 0 ? (
      <View style={{ marginTop: s('space8') }}>
        <SectionHeading
          title="自分の順位"
          action="比べる"
          onAction={props.onCompare}
        />
        <Ranking
          tiers={vm.ranking}
          onItem={props.onItem}
          initialOpen={props.rankingOpen}
        />
      </View>
    ) : null
  return (
    <View style={{ flex: 1 }}>
      <NavBar onBack={props.onBack} onMore={props.onMore} />
      <Screen bar>
        <Text variant="titleLarge" accessibilityRole="header">
          {vm.name}
        </Text>
        {vm.subKinds.length > 0 ? (
          <View style={{ marginTop: s('space3') }}>
            <SubKindChips
              subKinds={vm.subKinds}
              value={props.sub}
              onChange={props.onSub}
            />
          </View>
        ) : null}

        {vm.cover ? (
          <Pressable
            onPress={() => vm.cover && props.onItem?.(vm.cover.itemId)}
            accessibilityRole="button"
            accessibilityLabel={`${vm.cover.label}、${vm.cover.name}、${vm.cover.place}`}
            style={{ marginTop: s('space5'), gap: s('space3') }}
          >
            <View style={{ alignItems: 'center' }}>
              {vm.cover.photo ? (
                <Thumb
                  photo={vm.cover.photo}
                  size={cover}
                  crop={vm.cover.crop}
                />
              ) : (
                <Slip name={vm.cover.name} size={cover} />
              )}
            </View>
            <View style={{ gap: 2 }}>
              <Text
                variant="caption"
                color="gold"
                style={{ fontWeight: '600' }}
              >
                {vm.cover.label}
              </Text>
              <Text variant="heading">{vm.cover.name}</Text>
              <Text
                variant="footnote"
                color="inkSecondary"
              >{`${vm.cover.place} · ${vm.cover.since}`}</Text>
            </View>
          </Pressable>
        ) : null}

        {vm.pending.length > 0 ? (
          <Pressable
            onPress={props.onPending}
            accessibilityRole="button"
            style={{
              marginTop: s('space6'),
              backgroundColor: colors.surface,
              borderRadius: radius.radiusSlip,
              padding: s('space3'),
              flexDirection: 'row',
              alignItems: 'center',
              gap: s('space3'),
            }}
          >
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {vm.pending.slice(0, 3).map((p) => (
                <ItemThumb key={p.itemId} t={p.thumb} size={36} />
              ))}
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="name">好みがまだの品</Text>
              <Text variant="caption" color="inkSecondary">
                この 7 日に残した品です
              </Text>
            </View>
            <Text variant="footnote" color="gold" style={{ fontWeight: '600' }}>
              続けて付ける
            </Text>
          </Pressable>
        ) : null}

        {props.showLater && vm.preface ? (
          <View style={{ marginTop: s('space8'), gap: s('space3') }}>
            <Text variant="caption" color="inkSecondary">
              まえがき
            </Text>
            <View
              style={{
                borderLeftWidth: line.noteRule,
                borderLeftColor: colors.ink,
                paddingLeft: s('space4'),
                gap: s('space2'),
              }}
            >
              {vm.preface.lines.map((l) => (
                <Text key={l} variant="heading">
                  {l}
                </Text>
              ))}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s('space2'),
                  marginTop: s('space1'),
                }}
              >
                {vm.preface.evidence.map((t) => (
                  <ItemThumb key={t.itemId} t={t} size={28} />
                ))}
                <Text
                  variant="caption"
                  color="inkSecondary"
                  style={{ flex: 1 }}
                >
                  {vm.preface.basis}
                </Text>
                <TextLink variant="caption" onPress={props.onNotRight}>
                  当てはまらない
                </TextLink>
              </View>
            </View>
          </View>
        ) : null}

        {props.showLater && vm.next.length > 0 ? (
          <View style={{ marginTop: s('space8') }}>
            <SectionHeading title="次に試す" note="記録からの方向" />
            <View style={{ gap: s('space4') }}>
              {vm.next.map((n) => (
                <View
                  key={n.title}
                  style={{ flexDirection: 'row', gap: s('space3') }}
                >
                  <View
                    style={{
                      borderWidth: 1,
                      borderColor: colors.rule,
                      borderRadius: 3,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      alignSelf: 'flex-start',
                    }}
                  >
                    <Text variant="caption2" color="inkSecondary">
                      {n.tag}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="name">{n.title}</Text>
                    <Text variant="caption" color="inkSecondary">
                      {n.reason}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {waiting ? records : null}
        {ranking}

        {vm.stamps.length > 0 ? (
          <View style={{ marginTop: s('space8') }}>
            <SectionHeading
              title="このページのしるし"
              note="獲得したしるし · 新しい順"
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: s('space5') }}
            >
              {vm.stamps.map((st) => (
                <Pressable
                  key={st.id}
                  onPress={() => props.onStamp?.(st.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${st.title}、${st.words}、${st.date}`}
                  style={{
                    width: stampSize.stampKindPage + 16,
                    alignItems: 'center',
                    gap: s('space2'),
                  }}
                >
                  <AchievementStamp
                    shape={st.shape}
                    size={stampSize.stampKindPage}
                    subject={st.subject}
                    date={st.date}
                    bottom={st.bottom}
                    tilt={st.tilt}
                  />
                  <Text variant="nameSmall" align="center" numberOfLines={2}>
                    {st.title}
                  </Text>
                  <Text variant="caption2" color="inkSecondary">
                    {st.date}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {waiting ? null : records}
      </Screen>
    </View>
  )
}
