import { copy } from '@honome/copy'
import { Text as RNText } from 'react-native'
import { useTheme } from '../theme/theme'
import { Text } from './Text'

/** Which document a link opens. */
export type LegalDoc = 'terms' | 'privacy'

/**
 * The consent under the sign-in buttons, one for both (onboarding.md "同意"): signing in is agreeing to 利用規約
 * and プライバシーポリシー, photos go to an AI to judge their kind, and it can be stopped in 設定.
 * The two names are links in gold (patterns.md "リンク") that open the documents in the app,
 * with a thin underline so they are told from the words around them on the dark paper too.
 */
export function Consent({
  onOpen,
  align = 'center',
}: {
  readonly onOpen?: (doc: LegalDoc) => void
  readonly align?: 'center' | 'left'
}) {
  const { colors } = useTheme()
  const c = copy.welcome.consent
  const link = (doc: LegalDoc) => (
    <RNText
      accessibilityRole="link"
      onPress={() => onOpen?.(doc)}
      style={
        {
          color: colors.gold,
          textDecorationLine: 'underline',
          textDecorationColor: colors.gold,
          textDecorationThickness: 1,
          textUnderlineOffset: 3,
        } as object
      }
    >
      {copy.legal[doc].title}
    </RNText>
  )
  return (
    <Text variant="footnote" color="inkSecondary" align={align}>
      {c.before}
      {link('terms')}
      {c.and}
      {link('privacy')}
      {c.after}
    </Text>
  )
}
