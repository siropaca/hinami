import { View } from 'react-native'
import { Text } from '../components/Text'
import { useTheme } from '../theme/theme'

/** Shown when a mock link points at a record that no longer exists (for example, after 取り消す). */
export function NotFound() {
  const { colors } = useTheme()
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.paper,
        padding: 32,
      }}
    >
      <Text variant="body" color="inkSecondary" align="center">
        この記録は見つかりませんでした。取り消したか、消した記録かもしれません。
      </Text>
    </View>
  )
}
