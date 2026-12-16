import { copy, type TabKey } from '@honome/copy'
import { screenMargin } from '@honome/design'
import { ScrollView, View } from 'react-native'
import { tabWordmarkHeight, Wordmark } from '../components/Logo'
import { ReadOutOnly } from '../components/ReadOutOnly'
import { Text } from '../components/Text'
import { listPage, useScreen } from '../frame/screen'
import { barsSpace } from '../shell/barLayout'
import { useSpace } from '../theme/theme'

/**
 * Height of the row at the top of a tab's page, where the logo sits at the left and the tab's
 * buttons will sit at the right (patterns.md "上の段"). The buttons come in later stages.
 */
const topRowHeight = 52

/**
 * The first page of a tab (段 0: the shell, with nothing in it yet). The logo stays at the top
 * left in the row of the buttons, the large title (好み, 友だち, 検索) is set under it and moves
 * with the page (navigation.md "上の段のボタン"). 日々 shows no title, but reads one out, so
 * VoiceOver users hear which page they are on as on the other tabs. On the iPhone Duo opened
 * like a book, the page is the left page of the spread; the right page stays empty, since
 * nothing can be opened on it yet.
 */
export function TabHomeScreen({ tab }: { readonly tab: TabKey }) {
  const screen = useScreen()
  const page = listPage(screen)
  const s = useSpace()
  const title = copy.titles[tab]
  const shown = tab !== 'days'
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: page.left,
          width: page.width,
        }}
        contentContainerStyle={{
          paddingTop: screen.top + topRowHeight + s('space4'),
          paddingHorizontal: screenMargin,
          paddingBottom: barsSpace(screen),
        }}
        showsVerticalScrollIndicator={false}
      >
        {shown ? (
          <Text variant="titleLarge" accessibilityRole="header">
            {title}
          </Text>
        ) : (
          <ReadOutOnly header>{title}</ReadOutOnly>
        )}
      </ScrollView>
      <View
        style={{
          position: 'absolute',
          top: screen.top,
          left: page.left + screenMargin,
          height: topRowHeight,
          justifyContent: 'center',
        }}
      >
        <Wordmark height={tabWordmarkHeight} />
      </View>
    </View>
  )
}
