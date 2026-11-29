import { Pressable, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { GoogleButton } from './GoogleButton'

/**
 * Apple's logo, as the Sign in with Apple button carries it. It is Apple's mark, drawn in the
 * button's own black or white (not HINAMI's paper colors).
 */
export function AppleMark({
  size = 18,
  color,
}: {
  readonly size?: number
  readonly color: string
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        fill={color}
        d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
      />
    </Svg>
  )
}

/**
 * 「Appleで続ける」, drawn as Apple's guidelines ask (Human Interface Guidelines, Sign in with
 * Apple): the black button on the light paper and the white one on the dark paper, the logo
 * and the localized title in the system font. In the app the OS draws it
 * (expo-apple-authentication's AppleAuthenticationButton, type CONTINUE).
 */
export function AppleButton({ onPress }: { readonly onPress?: () => void }) {
  const { appearance } = useTheme()
  const light = appearance === 'light'
  const fg = light ? '#FFFFFF' : '#000000'
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Appleで続ける"
      style={({ pressed }) => ({
        minHeight: 52,
        borderRadius: 26,
        backgroundColor: light ? '#000000' : '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
        paddingVertical: 12,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <AppleMark size={19} color={fg} />
        <Text variant="body" color={fg} style={{ fontWeight: '500' }}>
          Appleで続ける
        </Text>
      </View>
    </Pressable>
  )
}

/**
 * The ways to sign in, Apple first (App Store Review Guideline 4.8: an app that offers Google
 * sign-in offers Sign in with Apple as well), Google second.
 */
export function SignInButtons({
  onApple,
  onGoogle,
}: {
  readonly onApple?: () => void
  readonly onGoogle?: () => void
}) {
  const s = useSpace()
  return (
    <View style={{ gap: s('space3') }}>
      <AppleButton onPress={onApple} />
      <GoogleButton onPress={onGoogle} />
    </View>
  )
}
