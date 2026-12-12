import { groupMarks, type IconName, icons, stampSize } from '@hinami/design'
import { View } from 'react-native'
import { FeelingRow, FeelingStamp } from '../../components/FeelingStamp'
import { Icon } from '../../components/Icon'
import { SymbolMark, Wordmark } from '../../components/Logo'
import { Rank } from '../../components/Rank'
import { Screen } from '../../components/Screen'
import { Slip } from '../../components/Slip'
import { AchievementStamp, DateStamp } from '../../components/Stamp'
import { Text } from '../../components/Text'
import type { GalleryEntry } from '../types'

/** A sample slip: the name, its kind and top kind (none while the item has no kind yet). */
interface SampleSlip {
  readonly name: string
  readonly kind?: string
  readonly group?: string
}

/** Names on the sample slips (the last has no kind yet). */
const slips: readonly SampleSlip[] = [
  { name: '味噌汁', kind: '汁物', group: '汁' },
  { name: 'だし巻き', kind: '卵料理', group: '卵' },
  { name: 'わが家のキーマカレー', kind: 'カレー', group: 'ご飯' },
  {
    name: '特製濃厚煮干し醤油らーめん 味玉のせ',
    kind: 'ラーメン',
    group: '麺',
  },
  {
    name: 'ブルゴーニュ ピノ・ノワール ヴィエイユ・ヴィーニュ 2019',
    kind: 'ワイン',
    group: '酒',
  },
  { name: 'Château Margaux 2015' },
]

/** The slip opened at full width (a long name). */
const openedSlip: SampleSlip = {
  name: 'ブルゴーニュ ピノ・ノワール ヴィエイユ・ヴィーニュ 2019',
  kind: 'ワイン',
  group: '酒',
}

/**
 * A labelled row in a parts sheet.
 * @returns Label and its contents.
 */
function Row({
  label,
  children,
}: {
  readonly label: string
  readonly children: React.ReactNode
}) {
  return (
    <View style={{ gap: 8, marginBottom: 24 }}>
      <Text variant="caption" color="inkSecondary">
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 6,
          alignItems: 'flex-end',
        }}
      >
        {children}
      </View>
    </View>
  )
}

/** Gallery entries of the shared parts, drawn at their real sizes on the device. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'parts-slip',
    area: 'parts',
    title: '札 (写真のない品)',
    note: '名前はどれも横に組む。長い名前は文字を縮めて 3 行 (小さな札は 2 行) に収め、それでも入らなければ切る。名前の後ろに、大分類の記号を罫の色でうっすら置く。60pt 以下は、大分類の記号を墨の細い枠に入れる。種類がまだの品は、記号の代わりにふたをした皿',
    render: () => (
      <Screen withChrome={false} topSpace={16}>
        <Row label="116pt (日々の一覧)">
          {slips.slice(0, 3).map((n) => (
            <Slip
              key={n.name}
              name={n.name}
              size={116}
              kind={n.kind}
              group={n.group}
            />
          ))}
        </Row>
        <Row label="116pt (長い名前、種類がまだの品)">
          {slips.slice(3).map((n) => (
            <Slip
              key={n.name}
              name={n.name}
              size={116}
              kind={n.kind}
              group={n.group}
            />
          ))}
        </Row>
        <Row label="54pt (順位) · 46pt (すべての記録) · 30pt (帯)">
          {[54, 46, 30].flatMap((size) =>
            slips.map((n) => (
              <Slip
                key={`${size}-${n.name}`}
                name={n.name}
                size={size}
                group={n.group}
              />
            )),
          )}
        </Row>
        <Row label="大分類の記号 (46pt)">
          {Object.keys(groupMarks).map((g) => (
            <View key={g} style={{ alignItems: 'center', gap: 4 }}>
              <Slip name={g} size={46} group={g} />
              <Text variant="caption" color="inkSecondary">
                {g}
              </Text>
            </View>
          ))}
        </Row>
        <Row label="362pt (開いたとき)">
          <Slip
            name={openedSlip.name}
            size={362}
            kind={openedSlip.kind}
            group={openedSlip.group}
          />
        </Row>
      </Screen>
    ),
  },
  {
    id: 'parts-stamps',
    area: 'parts',
    title: 'しるし (朱の印) と、保存したときの日付印',
    note: '形は3つ (丸 = 種類、角 = 店、小判 = 土地と場面)。まだのしるしは罫の色の輪郭に、朱の輪で進み具合を出す。上に日付、真ん中の帯に何を数えたか、下に回数。名前はいちばん広い帯に、入るかぎり大きく組む。小さくしても入らない長い名前は、横に詰める (長体、7割まで)',
    render: () => (
      <Screen withChrome={false} topSpace={16}>
        <Row label="獲得したしるし (92pt)">
          <AchievementStamp
            shape="circle"
            size={stampSize.stampAchievement}
            subject="コーヒー"
            date="26.11.25"
            bottom="5回"
            tilt={-4}
          />
          <AchievementStamp
            shape="square"
            size={stampSize.stampAchievement}
            subject="同じ店"
            date="26.11.25"
            bottom="3回"
            tilt={3}
          />
          <AchievementStamp
            shape="oval"
            size={stampSize.stampAchievement}
            subject="京都府"
            date="26.11.22"
            bottom="はじめて"
            tilt={-7}
          />
        </Row>
        <Row label="まだのしるし · シークレット">
          <AchievementStamp
            shape="circle"
            size={stampSize.stampAchievement}
            subject="日本酒"
            bottom=""
            progress={0.5}
            progressText="1/2"
          />
          <AchievementStamp
            shape="square"
            size={stampSize.stampAchievement}
            subject="店"
            bottom=""
            progress={0.7}
            progressText="17/20"
          />
          <AchievementStamp
            shape="oval"
            size={stampSize.stampAchievement}
            subject="夜更け"
            bottom=""
            secret
          />
        </Row>
        <Row label="名前の長さ: 4字 · 5字 · 6字 · 7字 (長いほど小さく組む)">
          {[
            { subject: 'ラーメン', tilt: -4 },
            { subject: 'ウイスキー', tilt: 2 },
            { subject: 'ハンバーガー', tilt: -6 },
            { subject: 'クラフトビール', tilt: 3 },
          ].map((st) => (
            <AchievementStamp
              key={st.subject}
              shape="circle"
              size={stampSize.stampAchievement}
              subject={st.subject}
              date="26.12.05"
              bottom="10回"
              tilt={st.tilt}
            />
          ))}
        </Row>
        <Row label="大きさ: 72 (種類のページ) · 68 (カード) · 34 (帯)">
          {[
            stampSize.stampKindPage,
            stampSize.stampCard,
            stampSize.stampStrip,
          ].map((sz) => (
            <AchievementStamp
              key={sz}
              shape="circle"
              size={sz}
              subject="パン"
              date="26.11.29"
              bottom="2回"
              tilt={-3}
            />
          ))}
          <DateStamp size={stampSize.stampCard} date="26.11.29" />
          <DateStamp size={stampSize.stampStrip} date="26.11.29" />
        </Row>
      </Screen>
    ),
  },
  {
    id: 'parts-feeling-rank',
    area: 'parts',
    title: '好みのボタンと順位',
    note: '好みの4つのボタンは行の幅いっぱいに割り付ける。1 行に収まらないときは 2 つずつ同じ幅で 2 行 (3 つと 1 つにはしない)。順位は「1位」。決まった順位は金、途中は薄い墨で同率、まだは「-位」 (半透明)',
    render: () => (
      <Screen withChrome={false} topSpace={16}>
        <Row label="答える所 (行の幅いっぱい)">
          <View style={{ width: '100%' }}>
            <FeelingRow />
          </View>
        </Row>
        <Row label="押したあと">
          <View style={{ width: '100%' }}>
            <FeelingRow value="like" />
          </View>
        </Row>
        <Row label="詳細に置く、選んだ好み">
          <FeelingStamp feeling="love" pressed static />
          <FeelingStamp feeling="notForMe" pressed static />
        </Row>
        <Row label="順位: 決まった · 途中まで (同率) · まだ">
          <Rank rank={{ state: 'decided', value: 1 }} />
          <Rank rank={{ state: 'decided', value: 12 }} />
          <Rank rank={{ state: 'tentative', value: 3 }} />
          <Rank rank={{ state: 'none' }} />
        </Row>
      </Screen>
    ),
  },
  {
    id: 'parts-icons-logo',
    area: 'parts',
    title: '記号とロゴ',
    note: '記号は iOS では SF Symbols (細め)、web と Android では同じ形の SVG。ロゴは 32pt 未満で簡略版に替わる',
    render: () => (
      <Screen withChrome={false} topSpace={16}>
        <Row label="記号 (SVG。iOS では右の名前の SF Symbol)">
          {(Object.keys(icons) as IconName[]).map((n) => (
            <View key={n} style={{ width: 70, alignItems: 'center', gap: 2 }}>
              <Icon name={n} size={24} color="ink" />
              <Text variant="caption2" color="inkSecondary" numberOfLines={1}>
                {n}
              </Text>
            </View>
          ))}
        </Row>
        <Row label="シンボル (64 · 40 · 24 · 16) とテキストロゴ">
          <SymbolMark size={64} />
          <SymbolMark size={40} />
          <SymbolMark size={24} />
          <SymbolMark size={16} />
          <Wordmark height={28} />
        </Row>
      </Screen>
    ),
  },
]
