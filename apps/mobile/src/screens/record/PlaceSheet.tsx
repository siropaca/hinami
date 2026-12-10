import { ScrollView, View } from 'react-native'
import { TextLink } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { Rule } from '../../components/Screen'
import {
  GroupLabel,
  SheetHeading,
  SheetSearchField,
} from '../../components/SheetParts'
import { Text } from '../../components/Text'
import { useSpace } from '../../theme/theme'
import { ChoiceRow } from './parts'
import type { PlaceSheetVM } from './types'

/** Props of PlaceSheet. */
export interface PlaceSheetProps {
  readonly vm: PlaceSheetVM
  readonly onQuery?: (q: string) => void
  readonly onChoose?: (rowId: string) => void
  readonly onSearchBought?: () => void
  readonly onSettings?: () => void
}

/**
 * 場所を選ぶ: split into ここで食べた and 買ってきたもの, so it is plain to see that the shop
 * something was bought at goes into the same field. Candidates are ordered by nearness, by
 * having been there, and by whether the shop's trade fits the kind. Home is remembered.
 */
export function PlaceSheet({
  vm,
  onQuery,
  onChoose,
  onSearchBought,
  onSettings,
}: PlaceSheetProps) {
  const s = useSpace()
  const shops = vm.here.filter((r) => r.icon === 'shop')
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingBottom: s('space10'),
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <SheetHeading title="場所を選ぶ" />
      <View style={{ marginTop: s('space4') }}>
        <SheetSearchField
          value={vm.query}
          onChangeText={onQuery}
          placeholder={vm.boughtSearch ? '買った店を検索' : '店名で検索'}
          autoFocus={vm.boughtSearch}
        />
      </View>

      {vm.noLocation ? (
        <View style={{ marginTop: s('space5'), gap: s('space2') }}>
          <Text variant="subhead" color="inkSecondary">
            この記録には位置情報がないため、近くの店は出せません。店名で検索すると選べます。
          </Text>
          <TextLink onPress={onSettings} style={{ alignSelf: 'flex-end' }}>
            位置情報の設定を開く
          </TextLink>
        </View>
      ) : null}

      {vm.boughtSearch ? null : (
        <>
          <GroupLabel title="ここで食べた" />
          {vm.noMatch ? (
            <Text
              variant="subhead"
              color="inkSecondary"
              style={{ paddingBottom: s('space2') }}
            >
              {`「${vm.query}」という名前の店は、近くに見つかりませんでした。この名前で店を追加できます。`}
            </Text>
          ) : null}
          {vm.here.map((r, i) => (
            <FadeIn key={r.id} index={i}>
              {i > 0 ? <Rule /> : null}
              <ChoiceRow
                icon={r.icon}
                name={r.name}
                note={r.note}
                tag={r.tag}
                selected={r.selected}
                onPress={() => onChoose?.(r.id)}
              />
            </FadeIn>
          ))}
          {!vm.noLocation && !vm.atHome && shops.length === 0 && !vm.query ? (
            <Text
              variant="caption"
              color="inkSecondary"
              style={{ paddingTop: s('space2') }}
            >
              近くに店の候補はありません。店で食べたときは、店名で検索できます。
            </Text>
          ) : null}
        </>
      )}
      <GroupLabel title="買ってきたもの" note="買った店を選べます" />
      {vm.bought.map((r, i) => (
        <FadeIn key={r.id} index={vm.here.length + i}>
          {i > 0 ? <Rule /> : null}
          <ChoiceRow
            icon={r.icon}
            name={r.name}
            note={r.note}
            selected={r.selected}
            onPress={() => onChoose?.(r.id)}
          />
        </FadeIn>
      ))}
      {vm.boughtSearch ? (
        vm.query ? null : (
          <Text variant="subhead" color="inkSecondary">
            店名を入れると、買った店を選べます。旅先やほかの町の店も探せます。
          </Text>
        )
      ) : (
        <>
          {vm.bought.length > 0 ? <Rule /> : null}
          <ChoiceRow
            icon="search"
            name="買った店を検索"
            note={
              vm.boughtSearchOnly
                ? '旅先やほかの町で買ったものも選べます'
                : '近くにない店も選べます'
            }
            onPress={onSearchBought}
          />
        </>
      )}
      <Text
        variant="caption"
        color="inkSecondary"
        style={{ marginTop: s('space3') }}
      >
        買った店を選んでも、食事の場所は食べた所のままです。
      </Text>
    </ScrollView>
  )
}
