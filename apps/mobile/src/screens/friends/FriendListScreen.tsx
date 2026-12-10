import { Pressable, View } from 'react-native'
import { ListRow, SectionHeading } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { FadeIn } from '../../components/Motion'
import { NavBar, useTitleUnderRow } from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import { Rule, Screen } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import type { FriendListVM, FriendRowVM } from './types'

/** Props of FriendListScreen. */
export interface FriendListScreenProps {
  readonly vm: FriendListVM
  readonly onBack?: () => void
  /** … on a friend: 友だちをやめる・ブロック. */
  readonly onFriendMenu?: (friendId: string) => void
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
}

/**
 * 友だちの一覧: each friend with the day the friendship began, the … to stop being friends or
 * to block, and the two ways to add someone (both in person, by QR).
 */
export function FriendListScreen({
  vm,
  onBack,
  onFriendMenu,
  onShowQr,
  onScanQr,
}: FriendListScreenProps) {
  const s = useSpace()
  const n = vm.friends.length
  // The page's title: the row says it again only once it has scrolled away.
  const pageTitle = useTitleUnderRow()
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        onBack={onBack}
        scrolledTitle={{ text: '友だち', shown: pageTitle.under }}
      />
      <Screen bar onScroll={pageTitle.onScroll}>
        <Text
          variant="titleLarge"
          accessibilityRole="header"
          onLayout={pageTitle.onTitleLayout}
        >
          友だち
        </Text>
        <Text
          variant="footnote"
          color="inkSecondary"
          style={{ marginTop: s('space2') }}
        >
          {n > 0 ? `${n}人` : 'まだいません'}
        </Text>
        <View style={{ height: s('space6') }} />
        {n > 0 ? (
          <View>
            <Rule />
            {vm.friends.map((f, i) => (
              <FadeIn key={f.friendId} index={i}>
                <FriendRow f={f} onMenu={onFriendMenu} />
                <Rule />
              </FadeIn>
            ))}
          </View>
        ) : null}
        {n === 1 ? (
          <Text
            variant="footnote"
            color="inkSecondary"
            style={{ marginTop: s('space3') }}
          >
            家族や、よく一緒に食べる人と友だちになると、ここに並びます。
          </Text>
        ) : null}
        <View style={{ marginTop: s('space8') }}>
          <SectionHeading title="友だちを追加" />
          <Text variant="footnote" color="inkSecondary">
            会っているときに、どちらかが QR
            コードを見せて、もう片方が読み取ります。
          </Text>
          <View style={{ marginTop: s('space2') }}>
            <ListRow icon="qr" label="QR コードを見せる" onPress={onShowQr} />
            <Rule />
            <ListRow
              icon="camera"
              label="QR コードを読み取る"
              onPress={onScanQr}
            />
          </View>
        </View>
        <Text
          variant="footnote"
          color="inkSecondary"
          style={{ marginTop: s('space8') }}
        >
          {vm.blockedCount > 0
            ? `ブロックした${vm.blockedCount}人は、設定の「ブロックした人」から解除できます。`
            : '友だちをやめても、ブロックしても、相手には知らせません。'}
        </Text>
      </Screen>
    </View>
  )
}

/** One friend: the mark, the name, since when, and the … menu. */
function FriendRow({
  f,
  onMenu,
}: {
  readonly f: FriendRowVM
  readonly onMenu?: (friendId: string) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        paddingVertical: s('space3'),
      }}
    >
      <PersonMark size={Math.round(40 * Math.min(scale, 1.3))} />
      <View
        style={{ flex: 1 }}
        accessible
        accessibilityLabel={`${f.name}、${f.since}友だち`}
      >
        <Text variant="name">{f.name}</Text>
        <Text variant="caption" color="inkSecondary">
          {`${f.since}友だち`}
        </Text>
      </View>
      <Pressable
        onPress={() => onMenu?.(f.friendId)}
        accessibilityRole="button"
        accessibilityLabel={`${f.name}さんの操作`}
        hitSlop={6}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? colors.surface : 'transparent',
        })}
      >
        <Icon name="more" size={20} color="inkSecondary" />
      </Pressable>
    </View>
  )
}
