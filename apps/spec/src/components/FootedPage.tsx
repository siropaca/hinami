import { bottomEdgeMin, textStyles } from '@honome/design'
import { type ReactNode, useRef, useState } from 'react'
import {
  ScrollView,
  type ScrollViewInstance,
  View,
  type ViewStyle,
} from 'react-native'
import { useScreen } from '../frame/screen'
import { tokenScale } from '../theme/textSize'
import { useSpace, useTheme } from '../theme/theme'
import { controlMaxWidth } from './Buttons'
import { Rule } from './Rule'

/** From this text size on (the accessibility sizes), only what is pressed stays at the foot. */
const largeTextScale = 1.5

/**
 * The most of the page the held buttons may take. Past it (two buttons of two lines each at the
 * largest sizes on the SE), they would leave the page too little room to read, so they go to the
 * end of the page and scroll with it.
 */
const maxFootShare = 0.3

/**
 * Whether the text is at the accessibility sizes, where a page keeps only its buttons at the
 * foot and lets everything read scroll.
 * @returns True at the accessibility sizes.
 */
export function useLargeText(): boolean {
  const { textSize } = useTheme()
  return tokenScale(textStyles.body, textSize) >= largeTextScale
}

/** Props of FootedPage. */
export interface FootedPageProps {
  /** What the page says, scrolling. */
  readonly children: ReactNode
  /** Read first over the buttons: what they are for (why signing in). */
  readonly lead?: ReactNode
  /** Read just over the buttons: what just happened, the account the buttons are for. */
  readonly near?: ReactNode
  /** What is pressed, held at the bottom of the page. */
  readonly buttons?: ReactNode
  /** Read under the buttons: the consent, a line on the other way. */
  readonly after?: ReactNode
  /** Width of the column of words. */
  readonly column: number
  /** Room at the top of the scrolling part. */
  readonly top: number
  /** Where the scrolling part's column sits. */
  readonly align?: ViewStyle['alignItems']
}

/**
 * A page whose buttons are held at its bottom while what it says scrolls over them (ようこそ,
 * ログインが切れました, the update screen). At the usual text sizes the words that go with the
 * buttons stay with them at the foot (what they are for and what just happened over them, the
 * consent under them). At the accessibility sizes only the buttons stay, and those words go to
 * the end of the scrolling part, just over the buttons (what they are for first, what happened
 * last, nearest them), so the foot never takes the page: the page is then scrolled to its end
 * when something just happened, so it is seen. When even the buttons alone would take
 * too much of the page, they go to the end too, and the whole page scrolls. When the page runs
 * under the foot, a hairline marks where it goes on.
 */
export function FootedPage({
  children,
  lead,
  near,
  buttons,
  after,
  column,
  top,
  align = 'center',
}: FootedPageProps) {
  const screen = useScreen()
  const s = useSpace()
  const large = useLargeText()
  const scroll = useRef<ScrollViewInstance>(null)
  const [page, setPage] = useState(0)
  const [viewport, setViewport] = useState(0)
  const [content, setContent] = useState(0)
  const [buttonsHeight, setButtonsHeight] = useState(0)
  const runsOn = content > viewport + 1
  const wordsInScroll = large
  const buttonsInScroll =
    large && page > 0 && buttonsHeight > page * maxFootShare
  const measured = buttons ? (
    <View
      style={{ alignSelf: 'stretch' }}
      onLayout={(e) => setButtonsHeight(e.nativeEvent.layout.height)}
    >
      {buttons}
    </View>
  ) : null
  const footHeld = buttonsInScroll
    ? false
    : Boolean(buttons || (!wordsInScroll && (lead || near || after)))
  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => setPage(e.nativeEvent.layout.height)}
    >
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: top,
          paddingBottom: buttonsInScroll
            ? Math.max(screen.bottom, bottomEdgeMin) + s('space1')
            : s('space3'),
          alignItems: align,
        }}
        onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
        onContentSizeChange={(_, h) => {
          setContent(h)
          // What just happened is set at the end: bring it into sight.
          if (wordsInScroll && near)
            scroll.current?.scrollToEnd({ animated: false })
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: column, gap: s('space4') }}>
          {children}
          {wordsInScroll && (lead || near || after || buttonsInScroll) ? (
            <View style={{ gap: s('space3'), marginTop: s('space2') }}>
              {lead}
              {after}
              {near}
              {buttonsInScroll ? measured : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
      {runsOn && footHeld ? <Rule /> : null}
      {footHeld ? (
        <View
          style={{
            paddingTop: s('space3'),
            paddingBottom: Math.max(screen.bottom, bottomEdgeMin) + s('space1'),
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: column,
              maxWidth: controlMaxWidth,
              gap: s('space3'),
            }}
          >
            {wordsInScroll ? null : lead}
            {wordsInScroll ? null : near}
            {measured}
            {wordsInScroll ? null : after}
          </View>
        </View>
      ) : null}
    </View>
  )
}
