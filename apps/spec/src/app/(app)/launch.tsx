import { View } from 'react-native'

/**
 * /launch: the launch screen. The paper and nothing on it, as Apple asks (a launch screen is the
 * app's first screen without its content, not a splash). It follows the light and dark paper;
 * the status bar and the home indicator are the OS's.
 */
export default function LaunchRoute() {
  return <View style={{ flex: 1 }} />
}
