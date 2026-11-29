import { View } from 'react-native'
import { TextLink } from '../../components/Controls'
import { NavBar } from '../../components/NavBar'
import { Text } from '../../components/Text'
import { useTheme } from '../../theme/theme'

/**
 * Shown where a friend's meal or thread used to be: after a report, after unfriending, or when
 * the link points at something no longer shared.
 */
export function Gone({
  message,
  onBack,
}: {
  readonly message: string
  readonly onBack?: () => void
}) {
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar onBack={onBack} />
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
          gap: 16,
        }}
      >
        <Text variant="body" color="inkSecondary" align="center">
          {message}
        </Text>
        <TextLink variant="subhead" onPress={onBack}>
          戻る
        </TextLink>
      </View>
    </View>
  )
}
