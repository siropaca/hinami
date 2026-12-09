import { stampSize } from '@hinami/design'
import { Fragment } from 'react'
import { Pressable, View } from 'react-native'
import { Icon } from '../../components/Icon'
import { SymbolMark, Wordmark } from '../../components/Logo'
import { FadeIn } from '../../components/Motion'
import { NavBar, useTitleUnderRow } from '../../components/NavBar'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../../components/Ribbon'
import { Rule, Screen } from '../../components/Screen'
import { AchievementStamp } from '../../components/Stamp'
import { Text } from '../../components/Text'
import { UnreadDot } from '../../components/Unread'
import { useSpace, useTheme } from '../../theme/theme'
import { EmptyLine, rowBleed, rowRibbonEdge, SettingsPage } from './parts'
import type { NewsEntryVM, NewsVM, NoticeVM } from './types'

/**
 * One line of お知らせ: the date, the title in mincho, the first line of the body.
 * Achievements unlocked afterwards come as one line with their stamps.
 */
export function NewsRow({
  entry,
  onPress,
}: {
  readonly entry: NewsEntryVM
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const unread = entry.type === 'notice' && entry.unread
  const selected = useSpreadSelected(entry.id)
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[unread ? '未読' : undefined, entry.date, entry.title]
        .filter(Boolean)
        .join('、')}
      {...selectedA11y(selected)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: s('space3'),
        paddingVertical: s('space4'),
        marginHorizontal: -rowBleed,
        paddingHorizontal: rowBleed,
        borderRadius: 6,
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <View style={{ flex: 1, gap: s('space1') }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {unread ? <UnreadDot /> : null}
          <Text variant="caption" color={unread ? 'ink' : 'inkSecondary'}>
            {unread ? `${entry.date} · 未読` : entry.date}
          </Text>
        </View>
        <Text variant="name">{entry.title}</Text>
        <Text variant="footnote" color="inkSecondary" numberOfLines={2}>
          {entry.type === 'notice' ? entry.preview : entry.note}
        </Text>
        {entry.type === 'lateAchievements' ? (
          <View
            style={{
              flexDirection: 'row',
              gap: s('space2'),
              marginTop: s('space2'),
            }}
          >
            {entry.stamps.map((st) => (
              <AchievementStamp
                key={st.id}
                shape={st.shape}
                size={stampSize.stampCard}
                subject={st.subject}
                date={st.date}
                bottom={st.bottom}
                tilt={st.tilt}
              />
            ))}
          </View>
        ) : null}
      </View>
      <View style={{ justifyContent: 'center' }}>
        <Icon name="forward" size={14} color="inkSecondary" />
      </View>
      <SelectionRibbon selected={selected} edge={rowRibbonEdge} />
    </Pressable>
  )
}

/** Props of NewsScreen. */
export interface NewsScreenProps {
  readonly vm: NewsVM
  readonly onBack?: () => void
  /** Closes 設定 where it covers the screen (iPhone Duo, open like a book), beside back. */
  readonly onClose?: () => void
  readonly onOpen?: (entry: NewsEntryVM) => void
}

/**
 * お知らせ: HINAMI's notices, shown once as a card on 日々 and kept here to read again, and the
 * achievements unlocked afterwards, newest first. Friends' activity is not here (it has 友だち).
 */
export function NewsScreen({ vm, onBack, onClose, onOpen }: NewsScreenProps) {
  return (
    <SettingsPage title="お知らせ" onBack={onBack} onClose={onClose}>
      {vm.entries.length === 0 ? (
        <EmptyLine text="まだお知らせはありません。HINAMI からのお知らせは、届いたときに日々のいちばん上でお見せし、ここでいつでも読み返せます。" />
      ) : (
        <View>
          <Rule />
          {vm.entries.map((e, i) => (
            <Fragment key={e.id}>
              {i > 0 ? <Rule /> : null}
              <FadeIn index={i}>
                <NewsRow entry={e} onPress={() => onOpen?.(e)} />
              </FadeIn>
            </Fragment>
          ))}
          <Rule />
        </View>
      )}
    </SettingsPage>
  )
}

/** Props of NoticeScreen. */
export interface NoticeScreenProps {
  readonly vm: NoticeVM
  readonly onBack?: () => void
}

/**
 * One notice from HINAMI, set like a short letter: the date, the title, the body, and the
 * logo signed at the foot, as a letter ends with its sender.
 */
export function NoticeScreen({ vm, onBack }: NoticeScreenProps) {
  const s = useSpace()
  // The page's title: the row says it again only once it has scrolled away.
  const pageTitle = useTitleUnderRow()
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        onBack={onBack}
        scrolledTitle={{ text: vm.title, shown: pageTitle.under }}
      />
      <Screen bar onScroll={pageTitle.onScroll}>
        <View
          onLayout={pageTitle.onWrapperLayout('notice')}
          style={{ gap: s('space4'), paddingTop: s('space2') }}
        >
          <Text variant="footnote" color="inkSecondary">
            {`${vm.date} · HINAMI から`}
          </Text>
          <Text
            variant="title"
            accessibilityRole="header"
            onLayout={pageTitle.onTitleLayout}
          >
            {vm.title}
          </Text>
          <Rule />
          <Text variant="body">{vm.body}</Text>
          <View
            accessible
            accessibilityLabel="HINAMI より"
            style={{
              alignSelf: 'flex-end',
              alignItems: 'center',
              flexDirection: 'row',
              gap: s('space2'),
              marginTop: s('space6'),
            }}
          >
            <SymbolMark size={28} />
            <Wordmark height={14} />
          </View>
        </View>
      </Screen>
    </View>
  )
}
