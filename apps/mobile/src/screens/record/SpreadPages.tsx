import { screenMargin } from '@hinami/design'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { NavBar } from '../../components/NavBar'
import { useSpace, useTheme } from '../../theme/theme'
import { CardBar } from './parts'

/*
 * The two pages of a full-cover screen of the record flow across a spread (iPhone Duo, open like
 * a book; direction.md "全面を覆う画面"): what is shown (the photo, the name in its place) on the
 * left page, what is answered (the fields, the one action) on the right page, under the right
 * thumb. Nothing lies on the fold.
 */

/**
 * The left page of a full-cover spread: what is shown (a photo, a slip), on paper, scrolling only
 * when the text is large.
 * @returns Page.
 */
export function PhotoPage({ children }: { readonly children: ReactNode }) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingTop: insets.top + s('space4'),
        paddingHorizontal: screenMargin,
        paddingBottom: insets.bottom + s('space6'),
      }}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  )
}

/**
 * The right page of a full-cover spread: the card's bar at its top, the answers scrolling under
 * it, and the one action fixed at its bottom. × is not on the page: the OS moves it into the side
 * band, as on every full-cover screen and sheet of a spread.
 * @returns Page.
 */
export function AnswerPage({
  bar = <CardBar closable={false} />,
  onClose,
  footer,
  children,
}: {
  /**
   * What the card's bar holds besides × (drawn with closable false). Left out, an empty bar keeps
   * the page's top in line with the left page's.
   */
  readonly bar?: ReactNode
  /** Closes the screen: × in the side band. */
  readonly onClose?: () => void
  readonly footer?: ReactNode
  readonly children: ReactNode
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar onClose={onClose} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {bar}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: screenMargin,
            paddingTop: s('space3'),
            paddingBottom: s('space8'),
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
        {footer}
      </KeyboardAvoidingView>
    </View>
  )
}
