import { View } from 'react-native'
import { Lockup } from '../../components/Logo'

/**
 * /launch: the launch screen. The horizontal lockup, still, in the middle of the paper across and
 * down (the whole screen, not the safe area), in the paper's gold; the paper follows light and
 * dark. It is shown while the app starts, and for no longer. Its wordmark is as large as the
 * logo at the top left of the first page, so the logo keeps its size as the page comes. The
 * status bar and the home indicator are the OS's.
 */
export default function LaunchRoute() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Lockup />
    </View>
  )
}
